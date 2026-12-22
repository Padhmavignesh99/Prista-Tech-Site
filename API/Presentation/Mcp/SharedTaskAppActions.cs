using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using API.Data;
using API.Models;
using API.Services;
using Json.Schema;
using Microsoft.EntityFrameworkCore;
using Prista.Tasks;

namespace API.Presentation.Mcp;

/// <summary>One adapter for every app implementing the versioned destination contract.
/// Endpoints and identity always come from trusted configuration and the current license.</summary>
public sealed class SharedTaskAppActions(AppDbContext db, SoftwareEntitlementService entitlements,
    SoftwareSsoService sso, IHttpClientFactory clients, McpAttachments attachments, ILogger<SharedTaskAppActions> logger, ExecutionReceiptProtection receipts) : IPurchasedAppActions
{
    // The shared contract uses JSON Schema 2020-12, including extension annotations.
    // JsonSchema.Net 9 defaults to a newer dialect that rejects these annotations.
    private static JsonSchema Schema(JsonElement value)
    {
        try { return JsonSchema.FromText(value.GetRawText(), new BuildOptions { Dialect = Dialect.Draft202012 }); }
        catch (JsonSchemaException) { throw new IOException("The app advertised an invalid task schema."); }
    }
    public string Adapter => "prista-tasks-v1";
    public bool ConnectsDuringExecution => true;
    public IReadOnlyList<string> Actions => Array.Empty<string>();
    public bool OwnsExecution(string actionName) => actionName.StartsWith("tasks-v1:", StringComparison.Ordinal);

    private async Task<SoftwareEntitlement> Access(int appId, int? groupId, CancellationToken ct)
    {
        var caller = sso.Caller();
        if (!await sso.ActiveSession(caller.UserId, caller.SessionId, ct)) throw new UnauthorizedAccessException();
        _ = sso.Connector(appId, requireSso: true);
        return await entitlements.Resolve(caller.UserId, appId, groupId, ct, allowGroupFallback: false) ?? throw new UnauthorizedAccessException();
    }

    public async Task<AppIntegrationDiagnostic> Check(int appId, CancellationToken ct)
    {
        var connector = sso.Connector(appId, requireSso: true);
        using var request = new HttpRequestMessage(HttpMethod.Get, new Uri(PurchasedAppOptions.Origin(connector.ApiOrigin), PristaTaskProtocol.Prefix + "/health"));
        using var response = await clients.CreateClient("PurchasedApps").SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("App {AppId} task health returned HTTP {HttpStatus}.", appId, (int)response.StatusCode);
            return new(response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden ? "authorization_required" : "app_unavailable",
                $"The app task health API returned HTTP {(int)response.StatusCode}. Check the destination's task API deployment and access policy.");
        }
        var health = await Read<JsonElement>(response, ct);
        return health.ValueKind == JsonValueKind.Object && health.TryGetProperty("protocolVersion", out var version) &&
            version.ValueKind == JsonValueKind.Number && version.TryGetInt32(out var protocolVersion) && protocolVersion == 1
            ? new("available", "Shared task API is reachable. Actions are discovered using your app permissions.")
            : new("configuration_error", "The app task API version is unsupported.");
    }

    private sealed record ActionCatalog(int ProtocolVersion, PristaTaskAction[] Actions);
    private async Task<IReadOnlyList<PristaTaskAction>> Catalog(int appId, int? groupId, CancellationToken ct)
    {
        var access = await Access(appId, groupId, ct);
        var catalog = await Send<ActionCatalog>(access, HttpMethod.Get, "/actions", Guid.NewGuid(), null, ct);
        if (catalog.ProtocolVersion != 1 || catalog.Actions is null || catalog.Actions.Length > 1000 ||
            catalog.Actions.Any(x => x is null || !System.Text.RegularExpressions.Regex.IsMatch(x.Name ?? "", "^[a-z][a-z0-9_.-]{0,99}$") ||
                string.IsNullOrWhiteSpace(x.Description) || x.RequiredPermissions is null || x.InputSchema.ValueKind != JsonValueKind.Object || x.OutputSchema.ValueKind != JsonValueKind.Object) ||
            catalog.Actions.GroupBy(x => x.Name).Any(g => g.Count() > 1)) throw new IOException("Invalid task capability catalog.");
        var connection = await sso.Connection(access, ct);
        connection.State = "connected"; connection.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return catalog.Actions;
    }

    public async Task<IReadOnlyList<string>> Discover(int appId, int? groupId, CancellationToken ct) =>
        (await Catalog(appId, groupId, ct)).Select(x => x.Name).ToArray();
    public string? ConnectUrl(int appId, int? groupId, Guid? connectionId) => null;
    public async Task<object> ReadConnection(SoftwareAppConnection connection, CancellationToken ct) => new {
        connection.Id, connection.SoftwareAppId, connection.GroupId, connection.State,
        actions = await Discover(connection.SoftwareAppId, connection.GroupId, ct) };
    public async Task<object> OpenConnection(Guid connectionId, CancellationToken ct)
    {
        var caller = sso.Caller();
        var connection = await db.SoftwareAppConnections.AsNoTracking().SingleOrDefaultAsync(x => x.Id == connectionId && x.UserId == caller.UserId, ct)
            ?? throw new UnauthorizedAccessException();
        _ = await Access(connection.SoftwareAppId, connection.GroupId, ct);
        return new { destination = await sso.Launch(connection.SoftwareAppId, connection.GroupId, ct) };
    }

    public async Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct)
    {
        var definition = (await Catalog(appId, groupId, ct)).SingleOrDefault(x => x.Name == action) ?? throw new ArgumentException("Action not advertised.");
        return new { softwareAppId = appId, groupId, actionName = action, definition.Description, definition.InputSchema,
            definition.OutputSchema, definition.RequiredPermissions, definition.ChangesData };
    }

    public async Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct)
    {
        var access = await Access(appId, groupId, ct);
        if (executionId == Guid.Empty || input.ValueKind != JsonValueKind.Object || input.GetRawText().Length > 65536)
            throw new ArgumentException("Provide an execution UUID and an object matching the action schema.");
        var name = $"tasks-v1:{appId}:{access.ContextKey}:{action}";
        var definition = (await Catalog(appId, groupId, ct)).SingleOrDefault(x => x.Name == action) ?? throw new ArgumentException("Action not advertised.");
        if (!Schema(definition.InputSchema).Evaluate(input).IsValid)
            return InvalidInput(executionId, appId, groupId, action, definition.InputSchema, "Input does not match the inspected action schema. Correct the fields using inputSchema.");
        IReadOnlyList<McpTaskFile> files;
        try { files = await McpTaskFiles.Read(definition, input, attachments, ct); }
        catch (ArgumentException error) { return InvalidInput(executionId, appId, groupId, action, definition.InputSchema, error.Message); }
        var hash = PristaTaskProtocol.Hash(name, McpTaskFiles.HashInput(input, files));
        var previous = await db.ApplicationActionExecutions.AsNoTracking().SingleOrDefaultAsync(x =>
            x.TenantId == access.TenantId && x.UserId == access.UserId && x.ExecutionId == executionId, ct);
        if (previous is not null) return Replay(previous, hash);
        var pending = new PurchasedAppResult(executionId, appId, groupId, action, "indeterminate", "execution_reserved",
            "Execution reserved. Recover this UUID before requesting another write.");
        var row = new ApplicationActionExecution { TenantId = access.TenantId, UserId = access.UserId, ExecutionId = executionId,
            ActionName = name, InputHash = hash, StartedAtUtc = DateTime.UtcNow };
        row.ResultJson = receipts.Seal(row, JsonSerializer.Serialize(pending, PurchasedAppService.Json));
        db.ApplicationActionExecutions.Add(row);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException)
        {
            db.Entry(row).State = EntityState.Detached;
            return Replay(await db.ApplicationActionExecutions.AsNoTracking().SingleAsync(x => x.TenantId == access.TenantId &&
                x.UserId == access.UserId && x.ExecutionId == executionId, ct), hash);
        }
        PurchasedAppResult result;
        try
        {
            var receipt = await Send<PristaTaskReceipt>(access, HttpMethod.Post, "/executions", executionId,
                new PristaTaskRequest(executionId, action, input), ct, files);
            result = Validate(receipt, access, executionId, action, definition);
        }
        catch (UnauthorizedAccessException)
        {
            logger.LogWarning("App {AppId} execution {ExecutionId} was denied by the destination.", appId, executionId);
            result = pending with { Status = "failed", ReasonCode = "destination_access_denied", Message = "The destination app denied the operation. Check app permissions." };
        }
        catch (Exception e) when (e is HttpRequestException or IOException or OperationCanceledException or JsonException or InvalidOperationException)
        {
            result = Failure(pending, e, "execute");
        }
        return await Save(row, result);
    }

    private static PurchasedAppResult InvalidInput(Guid id, int appId, int? groupId, string action, JsonElement schema, string message) =>
        new(id, appId, groupId, action, "failed", "invalid_input", message,
            Result: new { inputSchema = schema, executionRecorded = false, writeDispatched = false });

    public async Task<PurchasedAppResult> GetExecution(Guid executionId, CancellationToken ct)
    {
        var caller = sso.Caller();
        var row = await db.ApplicationActionExecutions.SingleOrDefaultAsync(x => x.UserId == caller.UserId && x.ExecutionId == executionId, ct)
            ?? throw new ArgumentException("Execution not found.");
        if (!OwnsExecution(row.ActionName)) throw new ArgumentException("Execution belongs to another adapter.");
        var result = JsonSerializer.Deserialize<PurchasedAppResult>(receipts.Read(row), PurchasedAppService.Json)!;
        var access = await Access(result.SoftwareAppId, result.GroupId, ct);
        if (row.TenantId != access.TenantId || row.ActionName != $"tasks-v1:{result.SoftwareAppId}:{access.ContextKey}:{result.Action}")
            throw new UnauthorizedAccessException();
        // A stored receipt may outlive the permission that originally authorized it.
        var definition = (await Catalog(result.SoftwareAppId, result.GroupId, ct)).SingleOrDefault(x => x.Name == result.Action)
            ?? throw new UnauthorizedAccessException();
        if (result.Status is not ("running" or "indeterminate")) return result;
        try
        {
            var receipt = await Send<PristaTaskReceipt>(access, HttpMethod.Get, "/executions/" + executionId, executionId, null, ct);
            result = Validate(receipt, access, executionId, result.Action, definition);
            result = await Save(row, result);
        }
        catch (Exception e) when (e is HttpRequestException or IOException or OperationCanceledException or JsonException or InvalidOperationException)
        { return Failure(result, e, "recover"); }
        return result;
    }

    private static PurchasedAppResult Validate(PristaTaskReceipt receipt, SoftwareEntitlement access, Guid id, string action, PristaTaskAction definition)
    {
        if (receipt.ExecutionId != id || receipt.SoftwareAppId != access.SoftwareAppId || receipt.UserId != access.UserId ||
            receipt.TenantId != access.TenantId || receipt.ContextKey != access.ContextKey || receipt.ActionName != action ||
            receipt.Message is null ||
            receipt.Status is not ("completed" or "running" or "failed" or "cancelled" or "indeterminate") ||
            receipt.Status == "completed" && (!receipt.Result.HasValue || !Schema(definition.OutputSchema).Evaluate(receipt.Result.Value).IsValid ||
                definition.ChangesData && !receipt.Verified)) throw new IOException("Invalid or unverified destination receipt.");
        return new(id, access.SoftwareAppId, access.GroupId, action, receipt.Status,
            receipt.Status == "completed" ? "confirmed" : "destination_" + receipt.Status,
            receipt.Message.Length > 2000 ? receipt.Message[..2000] + " [message truncated]" : receipt.Message,
            Result: new { receipt.Verified, data = receipt.Result.HasValue
                ? ApplicationActionExecutor.Sanitize(JsonNode.Parse(receipt.Result.Value.GetRawText())) : null });
    }

    private PurchasedAppResult Failure(PurchasedAppResult result, Exception error, string stage)
    {
        var status = error is HttpRequestException { StatusCode: { } code } ? (int?)code : null;
        logger.LogWarning("App {AppId} execution {ExecutionId} {Stage} was not confirmed: {FailureType}, HTTP {HttpStatus}.",
            result.SoftwareAppId, result.ExecutionId, stage, error.GetType().Name, status);
        var detail = status.HasValue ? $"The destination API returned HTTP {status}. " : error is OperationCanceledException
            ? "The destination API timed out or its connection was cancelled. " : "The destination API response could not be confirmed. ";
        return result with { ReasonCode = stage == "recover" ? "destination_recovery_unconfirmed" : "destination_unconfirmed",
            Message = detail + (stage == "recover" ? "No write was repeated. " : "") +
                $"Recover the original execution UUID {result.ExecutionId}; do not repeat the write.",
            Result = new { previousResult = result.Result, diagnostic = new { stage, httpStatus = status,
                failureType = error.GetType().Name, diagnosticId = result.ExecutionId } } };
    }

    private async Task<T> Send<T>(SoftwareEntitlement access, HttpMethod method, string suffix, Guid id, object? body, CancellationToken ct,
        IReadOnlyList<McpTaskFile>? files = null)
    {
        var connector = sso.Connector(access.SoftwareAppId, requireSso: true);
        var ticket = await sso.Ticket(await sso.Connection(access, ct), id, "task", ct);
        using var request = new HttpRequestMessage(method, new Uri(PurchasedAppOptions.Origin(connector.ApiOrigin), PristaTaskProtocol.Prefix + suffix));
        request.Headers.Add(PristaTaskProtocol.TicketHeader, ticket);
        request.Headers.Add("X-Correlation-ID", id.ToString());
        if (body is not null) request.Content = McpTaskFiles.Content(body, files ?? Array.Empty<McpTaskFile>());
        using var response = await clients.CreateClient("PurchasedApps").SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!response.IsSuccessStatusCode)
            logger.LogWarning("App {AppId} task API {Method} {Route} execution {ExecutionId} returned HTTP {HttpStatus}.",
                access.SoftwareAppId, method.Method, suffix, id, (int)response.StatusCode);
        if (response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden) throw new UnauthorizedAccessException("The destination app denied task access.");
        response.EnsureSuccessStatusCode();
        return await Read<T>(response, ct);
    }

    private static async Task<T> Read<T>(HttpResponseMessage response, CancellationToken ct)
    {
        await response.Content.LoadIntoBufferAsync(262144, ct);
        return JsonSerializer.Deserialize<T>(await response.Content.ReadAsStringAsync(ct), PristaTaskProtocol.Json) ?? throw new IOException("Empty task response.");
    }
    private PurchasedAppResult Replay(ApplicationActionExecution row, string hash)
    {
        if (row.InputHash != hash) throw new ArgumentException("This execution UUID belongs to different input, app or context.");
        return JsonSerializer.Deserialize<PurchasedAppResult>(receipts.Read(row), PurchasedAppService.Json)!;
    }
    private async Task<PurchasedAppResult> Save(ApplicationActionExecution row, PurchasedAppResult result, bool mergeCompletion = true)
    {
        var original = row.ResultJson;
        var json = JsonSerializer.Serialize(result, PurchasedAppService.Json);
        DateTime? completed = result.Status is "running" or "indeterminate" ? null : DateTime.UtcNow;
        using var persist = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        db.Entry(row).Property(x => x.ResultJson).OriginalValue = original;
        row.Status = result.Status; row.ResultJson = receipts.Seal(row, json); row.CompletedAtUtc = completed;
        try
        {
            await db.SaveChangesAsync(persist.Token);
            logger.LogInformation("App {AppId} execution {ExecutionId} status {Status}.", result.SoftwareAppId, result.ExecutionId, result.Status);
            return result;
        }
        catch (DbUpdateConcurrencyException) { }
        db.Entry(row).State = EntityState.Detached;
        var current = await db.ApplicationActionExecutions.AsNoTracking().SingleAsync(x => x.TenantId == row.TenantId &&
            x.UserId == row.UserId && x.ExecutionId == row.ExecutionId, persist.Token);
        if (mergeCompletion && (current.Status is "running" or "indeterminate") && (result.Status is "completed" or "failed" or "cancelled"))
        {
            db.Attach(current);
            return await Save(current, result, mergeCompletion: false);
        }
        return JsonSerializer.Deserialize<PurchasedAppResult>(receipts.Read(current), PurchasedAppService.Json)!;
    }
}
