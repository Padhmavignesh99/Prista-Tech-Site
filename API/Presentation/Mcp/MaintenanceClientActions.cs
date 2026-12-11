using System.Net;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using API.Data;
using API.Models;
using API.Services;
using Json.Schema;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Mcp;

/// <summary>Calls Maintenance's normal API as the SSO user; its permissions and tenant filters still apply.</summary>
public sealed class MaintenanceClientActions(AppDbContext db, SoftwareEntitlementService entitlements,
    SoftwareSsoService sso, IHttpClientFactory clients)
{
    public static readonly IReadOnlyList<string> Actions = Array.AsReadOnly(new[]
        { "list_clients", "get_client", "create_client", "update_client", "delete_client" });

    public Task<bool> OwnsExecution(Guid executionId, CancellationToken ct)
    {
        var caller = sso.Caller();
        return db.ApplicationActionExecutions.AnyAsync(x => x.UserId == caller.UserId && x.ExecutionId == executionId &&
            x.ActionName.StartsWith("maintenance:"), ct);
    }

    private static JsonObject Schema(string action)
    {
        var properties = new JsonObject();
        var required = new JsonArray();
        void Field(string name, JsonObject schema, bool mandatory = true)
        { properties[name] = schema; if (mandatory) required.Add(name); }
        if (action is "get_client" or "update_client" or "delete_client")
            Field("id", new() { ["type"] = "string", ["pattern"] = "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$" });
        if (action == "list_clients")
        {
            Field("page", new() { ["type"] = "integer", ["minimum"] = 1, ["maximum"] = 100000 }, false);
            Field("pageSize", new() { ["type"] = "integer", ["minimum"] = 1, ["maximum"] = 100 }, false);
            Field("search", new() { ["type"] = "string", ["maxLength"] = 200 }, false);
            Field("isActive", new() { ["type"] = "boolean" }, false);
        }
        if (action is "create_client" or "update_client")
        {
            foreach (var (name, length) in new[] { ("name", 200), ("contactPerson", 200), ("email", 256), ("phone", 50), ("address", 500) })
                Field(name, new() { ["type"] = "string", ["minLength"] = 1, ["maxLength"] = length });
            Field("isActive", new() { ["type"] = "boolean" }, action == "update_client");
        }
        return new() { ["type"] = "object", ["properties"] = properties, ["required"] = required, ["additionalProperties"] = false };
    }

    private async Task<SoftwareEntitlement> Access(int appId, int? groupId, CancellationToken ct)
    {
        var caller = sso.Caller();
        if (!await sso.ActiveSession(caller.UserId, caller.SessionId, ct)) throw new UnauthorizedAccessException();
        return await entitlements.Resolve(caller.UserId, appId, groupId, ct)
            ?? throw new UnauthorizedAccessException("An active app license is required in this account context.");
    }

    public async Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct)
    {
        await Access(appId, groupId, ct);
        if (!Actions.Contains(action)) throw new ArgumentException("Unsupported Maintenance action.");
        return new { softwareAppId = appId, groupId, actionName = action, inputSchema = Schema(action),
            description = "Execute in Maintenance using the signed-in user's SSO identity and app permissions. " +
                "Client writes are completed only after independent API read-back. Updates replace all client fields; read the client first. " +
                "Use get_app_execution to recover an uncertain result without repeating a write." };
    }

    public async Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct)
    {
        var access = await Access(appId, groupId, ct);
        if (!Actions.Contains(action) || executionId == Guid.Empty || input.GetRawText().Length > 8192 ||
            !JsonSchema.FromText(Schema(action).ToJsonString()).Evaluate(input).IsValid)
            throw new ArgumentException("Use the inspected Maintenance action schema and a non-empty execution UUID.");
        if (input.TryGetProperty("id", out var id) && Guid.Parse(id.GetString()!) == Guid.Empty)
            throw new ArgumentException("Provide a non-empty client ID.");
        var name = $"maintenance:{appId}:{access.ContextKey}:{action}";
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(name + "\n" + Canonical(input))));
        var previous = await db.ApplicationActionExecutions.AsNoTracking().SingleOrDefaultAsync(x =>
            x.TenantId == access.TenantId && x.UserId == access.UserId && x.ExecutionId == executionId, ct);
        if (previous is not null) return Replay(previous, hash, appId, groupId, action);
        // Validate trusted configuration before reserving or dispatching anything.
        _ = sso.Connector(appId, requireSso: true);
        var row = new ApplicationActionExecution { TenantId = access.TenantId, UserId = access.UserId,
            ExecutionId = executionId, ActionName = name, InputHash = hash, StartedAtUtc = DateTime.UtcNow };
        db.ApplicationActionExecutions.Add(row);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException)
        {
            db.Entry(row).State = EntityState.Detached;
            return Replay(await db.ApplicationActionExecutions.AsNoTracking().SingleAsync(x => x.TenantId == access.TenantId &&
                x.UserId == access.UserId && x.ExecutionId == executionId, ct), hash, appId, groupId, action);
        }
        var writeDispatched = false;
        JsonObject? receipt = null;
        PurchasedAppResult result;
        try
        {
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
            deadline.CancelAfter(TimeSpan.FromSeconds(55));
            var token = await SignIn(access, deadline.Token);
            var clientId = input.TryGetProperty("id", out id) ? Guid.Parse(id.GetString()!).ToString() : null;
            if (action is "list_clients" or "get_client")
            {
                var path = action == "list_clients" ? "api/v1/clients" + Query(input) : "api/v1/clients/" + clientId;
                var data = await Send(appId, token, HttpMethod.Get, path, null, executionId, deadline.Token);
                result = Result("completed", "confirmed", "Maintenance returned the requested client data.", data);
            }
            else
            {
                JsonObject? expected = action == "delete_client" ? null : JsonNode.Parse(input.GetRawText())!.AsObject();
                if (expected is not null)
                {
                    if (clientId is not null) expected["id"] = clientId;
                    foreach (var field in new[] { "name", "contactPerson", "email", "phone", "address" })
                    {
                        var value = expected[field]!.GetValue<string>().Trim();
                        if (value.Length == 0) throw new ArgumentException("Client fields cannot be blank.");
                        expected[field] = value;
                    }
                    expected["isActive"] ??= true;
                }
                // Establish the requested record exists in this user's app context before a delete.
                if (action == "delete_client")
                    await Send(appId, token, HttpMethod.Get, "api/v1/clients/" + clientId, null, executionId, deadline.Token);
                // Preserve a bounded recovery target before dispatch; create needs its returned ID first.
                receipt = new() { ["clientId"] = clientId, ["expectedClient"] = expected?.DeepClone(), ["verified"] = false };
                deadline.Token.ThrowIfCancellationRequested();
                writeDispatched = true;
                var response = await Send(appId, token, action == "create_client" ? HttpMethod.Post : action == "update_client" ? HttpMethod.Put : HttpMethod.Delete,
                    "api/v1/clients" + (clientId is null ? "" : "/" + clientId), expected, executionId, deadline.Token);
                if (action == "create_client")
                {
                    if (!Guid.TryParse(response?["id"]?.GetValue<string>(), out var createdId) || createdId == Guid.Empty)
                        throw new IOException("Maintenance did not return the created client ID.");
                    receipt["clientId"] = createdId.ToString();
                }
                // Save the acknowledged write before read-back, so cancellation/crash recovery never resends it.
                row.Status = "indeterminate";
                row.ResultJson = JsonSerializer.Serialize(Result("indeterminate", "verification_pending", "Client write is awaiting read-back.", receipt), PurchasedAppService.Json);
                await Save();
                var verified = await Verify(appId, token, action, receipt, executionId, deadline.Token);
                result = Result("completed", "confirmed", "Maintenance confirmed and verified the client operation.", verified);
            }
        }
        catch (AppRequestException e)
        {
            var uncertain = writeDispatched && (e.IsReadback || (int)e.Status >= 500 || e.Status == HttpStatusCode.RequestTimeout);
            result = Result(uncertain ? "indeterminate" : "failed", uncertain ? "no_confirmed_result" : "app_rejected",
                uncertain ? "The client write has no verified outcome. Recover this execution; do not repeat the write." :
                $"Maintenance rejected the request (HTTP {(int)e.Status}). Check app permissions and inputs.", uncertain ? receipt : null);
        }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or IOException or JsonException or InvalidOperationException or ArgumentException)
        {
            result = Result(writeDispatched ? "indeterminate" : "failed", "no_confirmed_result",
                writeDispatched ? "The client write has no verified outcome. Recover this execution; do not repeat the write." :
                "Maintenance could not execute this operation. No client write was dispatched.", receipt);
        }
        row.Status = result.Status; row.ResultJson = JsonSerializer.Serialize(result, PurchasedAppService.Json); row.CompletedAtUtc = DateTime.UtcNow;
        await Save();
        return result;

        PurchasedAppResult Result(string status, string reason, string message, object? data) =>
            new(executionId, appId, groupId, action, status, reason, message, Result: data);
    }

    public async Task<PurchasedAppResult> GetExecution(Guid executionId, CancellationToken ct)
    {
        var caller = sso.Caller();
        var row = await db.ApplicationActionExecutions.SingleOrDefaultAsync(x => x.UserId == caller.UserId && x.ExecutionId == executionId, ct)
            ?? throw new ArgumentException("Execution not found.");
        var parts = row.ActionName.Split(':');
        if (parts.Length != 6 || parts[0] != "maintenance" || !Actions.Contains(parts[^1])) throw new ArgumentException("Not a Maintenance client execution.");
        var appId = int.Parse(parts[1]); var groupId = parts[2] == "group" ? (int?)int.Parse(parts[4]) : null;
        var access = await Access(appId, groupId, ct);
        if (access.TenantId != row.TenantId || row.ActionName != $"maintenance:{appId}:{access.ContextKey}:{parts[^1]}") throw new UnauthorizedAccessException();
        var result = Replay(row, row.InputHash, appId, groupId, parts[^1]);
        if (result.Status != "indeterminate" || result.Result is null) return result;
        var receipt = JsonSerializer.SerializeToNode(result.Result)!.AsObject();
        if (!Guid.TryParse(receipt["clientId"]?.GetValue<string>(), out _)) return result;
        try
        {
            var token = await SignIn(access, ct);
            var verified = await Verify(appId, token, parts[^1], receipt, executionId, ct);
            result = new(executionId, appId, groupId, parts[^1], "completed", "confirmed",
                "Maintenance verified the original client operation without repeating the write.", Result: verified);
            row.Status = result.Status; row.ResultJson = JsonSerializer.Serialize(result, PurchasedAppService.Json); row.CompletedAtUtc = DateTime.UtcNow;
            await Save();
        }
        catch (Exception e) when (e is AppRequestException or HttpRequestException or OperationCanceledException or IOException or JsonException or InvalidOperationException) { }
        return result;
    }

    private async Task<string> SignIn(SoftwareEntitlement access, CancellationToken ct)
    {
        var connector = sso.Connector(access.SoftwareAppId, requireSso: true);
        var connection = await sso.Connection(access, ct);
        var ticket = await sso.Ticket(connection, Guid.NewGuid(), "sso", ct);
        using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(PurchasedAppOptions.Origin(connector.ApiOrigin), "api/v1/integrations/prista/exchange"));
        request.Content = JsonContent.Create(new { ticket });
        using var response = await clients.CreateClient("PurchasedApps").SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!response.IsSuccessStatusCode) throw new AppRequestException(response.StatusCode);
        var body = await Read(response, ct);
        var token = body?["accessToken"]?.GetValue<string>();
        if (string.IsNullOrWhiteSpace(token)) throw new IOException("Maintenance did not return an app session.");
        // The short-lived destination token is never saved in an MCP receipt or returned to the model.
        connection.State = "connected"; connection.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return token;
    }

    private async Task<JsonObject> Verify(int appId, string token, string action, JsonObject receipt, Guid executionId, CancellationToken ct)
    {
        if (!Guid.TryParse(receipt["clientId"]?.GetValue<string>(), out var id) || id == Guid.Empty) throw new IOException("Missing recovery target.");
        JsonNode? actual;
        try { actual = await Send(appId, token, HttpMethod.Get, "api/v1/clients/" + id, null, executionId, ct); }
        catch (AppRequestException e) when (action == "delete_client" && e.Status == HttpStatusCode.NotFound)
        { return new() { ["clientId"] = id.ToString(), ["deleted"] = true, ["verified"] = true }; }
        catch (AppRequestException e) { throw new AppRequestException(e.Status, isReadback: true); }
        if (action == "delete_client" || actual is not JsonObject record || receipt["expectedClient"] is not JsonObject expected ||
            !Guid.TryParse(record["id"]?.GetValue<string>(), out var actualId) || actualId != id ||
            expected.Any(field => !JsonNode.DeepEquals(field.Value, record[field.Key])))
            throw new IOException("Client read-back did not match the requested operation.");
        return new() { ["clientId"] = id.ToString(), ["client"] = record.DeepClone(), ["verified"] = true };
    }

    private async Task<JsonNode?> Send(int appId, string token, HttpMethod method, string path, JsonNode? body, Guid executionId, CancellationToken ct)
    {
        var connector = sso.Connector(appId, requireSso: true);
        using var request = new HttpRequestMessage(method, new Uri(PurchasedAppOptions.Origin(connector.ApiOrigin), path));
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Headers.Add("X-Correlation-ID", executionId.ToString());
        if (body is not null) request.Content = JsonContent.Create(body);
        using var response = await clients.CreateClient("PurchasedApps").SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!response.IsSuccessStatusCode) throw new AppRequestException(response.StatusCode);
        var envelope = await Read(response, ct);
        if (envelope?["success"]?.GetValue<bool>() != true) throw new IOException("Maintenance did not confirm success.");
        // Keep pagination metadata for list results.
        return envelope["meta"] is not null ? envelope : envelope["data"]?.DeepClone();
    }

    private static async Task<JsonNode?> Read(HttpResponseMessage response, CancellationToken ct)
    {
        await response.Content.LoadIntoBufferAsync(262144, ct);
        return JsonNode.Parse(await response.Content.ReadAsStringAsync(ct));
    }
    private async Task Save()
    { using var persist = new CancellationTokenSource(TimeSpan.FromSeconds(10)); await db.SaveChangesAsync(persist.Token); }
    private sealed class AppRequestException(HttpStatusCode status, bool isReadback = false) : Exception
    { public HttpStatusCode Status => status; public bool IsReadback => isReadback; }
    private static string Query(JsonElement input) => input.EnumerateObject().Any() ? "?" + string.Join('&', input.EnumerateObject().Select(p =>
        Uri.EscapeDataString(p.Name) + "=" + Uri.EscapeDataString(p.Value.ValueKind == JsonValueKind.String ? p.Value.GetString()! : p.Value.GetRawText()))) : "";
    private static string Canonical(JsonElement input) => "{" + string.Join(',', input.EnumerateObject().OrderBy(p => p.Name, StringComparer.Ordinal)
        .Select(p => JsonSerializer.Serialize(p.Name) + ":" + p.Value.GetRawText())) + "}";
    private static PurchasedAppResult Replay(ApplicationActionExecution row, string hash, int appId, int? groupId, string action)
    {
        if (row.InputHash != hash) throw new ArgumentException("This execution ID belongs to different input, app or context.");
        return row.Status == "running" ? new(row.ExecutionId, appId, groupId, action, "indeterminate", "execution_reserved",
            "This execution is reserved and will not dispatch again. Inspect application state before another write.") :
            JsonSerializer.Deserialize<PurchasedAppResult>(row.ResultJson, PurchasedAppService.Json)!;
    }
}
