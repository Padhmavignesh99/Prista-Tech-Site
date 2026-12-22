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
    SoftwareSsoService sso, IHttpClientFactory clients, ExecutionReceiptProtection receipts)
{
    public static readonly IReadOnlyList<string> Actions = Array.AsReadOnly(new[]
        { "list_clients", "get_client", "create_client", "update_client", "delete_client",
          "list_departments", "get_department", "create_department", "update_department", "delete_department" });

    public Task<bool> OwnsExecution(Guid executionId, CancellationToken ct)
    {
        var caller = sso.Caller();
        return db.ApplicationActionExecutions.AnyAsync(x => x.UserId == caller.UserId && x.ExecutionId == executionId &&
            x.ActionName.StartsWith("maintenance:"), ct);
    }

    private static bool IsDepartment(string action) => action.EndsWith("_department", StringComparison.Ordinal) || action == "list_departments";
    private static string Resource(string action) => IsDepartment(action) ? "department" : "client";
    private static string Operation(string action) => action.Split('_')[0];
    private static JsonObject GuidSchema() => new() { ["type"] = "string", ["pattern"] = "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$" };

    private static JsonObject Schema(string action)
    {
        var operation = Operation(action);
        var properties = new JsonObject();
        var required = new JsonArray();
        void Field(string name, JsonObject schema, bool mandatory = true)
        { properties[name] = schema; if (mandatory) required.Add(name); }
        if (operation is "get" or "update" or "delete")
            Field("id", GuidSchema());
        if (operation == "list")
        {
            Field("page", new() { ["type"] = "integer", ["minimum"] = 1, ["maximum"] = 100000 }, false);
            Field("pageSize", new() { ["type"] = "integer", ["minimum"] = 1, ["maximum"] = 100 }, false);
            Field("search", new() { ["type"] = "string", ["maxLength"] = 200 }, false);
            Field("isActive", new() { ["type"] = "boolean" }, false);
        }
        if (operation is "create" or "update")
        {
            if (IsDepartment(action)) Field("clientId", GuidSchema());
            foreach (var (name, length) in IsDepartment(action) ? new[] { ("name", 200), ("description", 500) } : new[] { ("name", 200), ("contactPerson", 200), ("email", 256), ("phone", 50), ("address", 500) })
                Field(name, new() { ["type"] = "string", ["minLength"] = 1, ["maxLength"] = length });
            Field("isActive", new() { ["type"] = "boolean" }, operation == "update");
        }
        if (IsDepartment(action) && operation == "list") Field("clientId", GuidSchema(), false);
        return new() { ["type"] = "object", ["properties"] = properties, ["required"] = required, ["additionalProperties"] = false };
    }

    private static List<string> ValidateInput(JsonObject schema, Guid executionId, JsonElement input)
    {
        var errors = new List<string>();
        if (executionId == Guid.Empty) errors.Add("executionId must be a non-empty UUID.");
        if (input.ValueKind != JsonValueKind.Object)
        {
            errors.Add("input must be a JSON object matching inputSchema.");
            return errors;
        }
        if (input.GetRawText().Length > 8192)
        {
            errors.Add("input must not exceed 8192 characters.");
            return errors;
        }
        var properties = schema["properties"]!.AsObject();
        foreach (var required in schema["required"]!.AsArray())
        {
            var field = required!.GetValue<string>();
            if (!input.TryGetProperty(field, out _)) errors.Add($"Missing required field '{field}'.");
        }
        foreach (var field in input.EnumerateObject())
        {
            if (!properties.TryGetPropertyValue(field.Name, out var fieldSchema))
            {
                errors.Add($"Unsupported field '{field.Name}'. Use only fields declared in inputSchema.");
                continue;
            }
            if (!JsonSchema.FromText(fieldSchema!.ToJsonString()).Evaluate(field.Value).IsValid)
                errors.Add($"Field '{field.Name}' does not match its declared type, length or format in inputSchema.");
            else if (field.Name != "search" && field.Value.ValueKind == JsonValueKind.String && string.IsNullOrWhiteSpace(field.Value.GetString()))
                errors.Add($"Field '{field.Name}' cannot be blank.");
            else if (field.Name is "id" or "clientId" && Guid.TryParse(field.Value.GetString(), out var id) && id == Guid.Empty)
                errors.Add($"Field '{field.Name}' must be a non-empty UUID.");
        }
        return errors;
    }

    private async Task<SoftwareEntitlement> Access(int appId, int? groupId, CancellationToken ct)
    {
        var caller = sso.Caller();
        if (!await sso.ActiveSession(caller.UserId, caller.SessionId, ct)) throw new UnauthorizedAccessException();
        return await entitlements.Resolve(caller.UserId, appId, groupId, ct, allowGroupFallback: false)
            ?? throw new UnauthorizedAccessException("An active app license is required in this account context.");
    }

    public async Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct)
    {
        await Access(appId, groupId, ct);
        if (!Actions.Contains(action)) throw new ArgumentException("Unsupported Maintenance action.");
        return new { softwareAppId = appId, groupId, actionName = action, inputSchema = Schema(action),
            description = "Execute in Maintenance using the signed-in user's SSO identity and app permissions. " +
                "Writes are completed only after independent API read-back. Updates replace all record fields; read the record first. " +
                "Use get_app_execution to recover an uncertain result without repeating a write." };
    }

    public async Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct)
    {
        var access = await Access(appId, groupId, ct);
        var operation = Operation(action);
        var resource = Resource(action);
        var basePath = "api/v1/" + resource + "s";
        if (!Actions.Contains(action)) throw new ArgumentException("Unsupported Maintenance action.");
        var schema = Schema(action);
        var errors = ValidateInput(schema, executionId, input);
        if (errors.Count > 0)
            return new(executionId, appId, groupId, action, "failed", "invalid_input",
                "Maintenance rejected the input before recording an execution or dispatching a write. " + string.Join(" ", errors),
                Result: new { errors, inputSchema = schema, executionRecorded = false, writeDispatched = false,
                    nextStep = "Use inspect_app_action and correct the fields to match inputSchema. Do not invent fields or missing values. This validation rejection has no execution to recover." });
        JsonElement id;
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
            var recordId = input.TryGetProperty("id", out id) ? Guid.Parse(id.GetString()!).ToString() : null;
            if (operation is "list" or "get")
            {
                var path = operation == "list" ? basePath + Query(input) : basePath + "/" + recordId;
                var data = await Send(appId, token, HttpMethod.Get, path, null, executionId, deadline.Token);
                result = Result("completed", "confirmed", "Maintenance returned the requested record data.", data);
            }
            else
            {
                JsonObject? expected = operation == "delete" ? null : JsonNode.Parse(input.GetRawText())!.AsObject();
                if (expected is not null)
                {
                    if (recordId is not null) expected["id"] = recordId;
                    foreach (var field in IsDepartment(action) ? new[] { "name", "description" } : new[] { "name", "contactPerson", "email", "phone", "address" })
                    {
                        var value = expected[field]!.GetValue<string>().Trim();
                        if (value.Length == 0) throw new ArgumentException("Record fields cannot be blank.");
                        expected[field] = value;
                    }
                    if (IsDepartment(action)) expected["clientId"] = Guid.Parse(expected["clientId"]!.GetValue<string>()).ToString();
                    expected["isActive"] ??= true;
                }
                // Establish the requested record exists in this user's app context before a delete.
                if (operation == "delete")
                    await Send(appId, token, HttpMethod.Get, basePath + "/" + recordId, null, executionId, deadline.Token);
                // Preserve a bounded recovery target before dispatch; create needs its returned ID first.
                receipt = new() { [resource + "Id"] = recordId, ["expected" + (IsDepartment(action) ? "Department" : "Client")] = expected?.DeepClone(), ["verified"] = false };
                deadline.Token.ThrowIfCancellationRequested();
                writeDispatched = true;
                var response = await Send(appId, token, operation == "create" ? HttpMethod.Post : operation == "update" ? HttpMethod.Put : HttpMethod.Delete,
                    basePath + (recordId is null ? "" : "/" + recordId), expected, executionId, deadline.Token);
                if (operation == "create")
                {
                    if (!Guid.TryParse(response?["id"]?.GetValue<string>(), out var createdId) || createdId == Guid.Empty)
                        throw new IOException("Maintenance did not return the created record ID.");
                    receipt[resource + "Id"] = createdId.ToString();
                }
                // Save the acknowledged write before read-back, so cancellation/crash recovery never resends it.
                row.Status = "indeterminate";
                row.ResultJson = receipts.Seal(row, JsonSerializer.Serialize(Result("indeterminate", "verification_pending", "Record write is awaiting read-back.", receipt), PurchasedAppService.Json));
                await Save();
                var verified = await Verify(appId, token, action, receipt, executionId, deadline.Token);
                result = Result("completed", "confirmed", "Maintenance confirmed and verified the record operation.", verified);
            }
        }
        catch (AppRequestException e)
        {
            var uncertain = writeDispatched && (e.IsReadback || (int)e.Status >= 500 || e.Status == HttpStatusCode.RequestTimeout);
            result = Result(uncertain ? "indeterminate" : "failed", uncertain ? "no_confirmed_result" : "app_rejected",
                (uncertain ? "The record write has no verified outcome. Recover this execution; do not repeat the write." :
                $"Maintenance rejected the request (HTTP {(int)e.Status}). Check app permissions and inputs.") +
                (e.AppMessage is null ? "" : " App reported: " + e.AppMessage), uncertain ? receipt : null);
        }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or IOException or JsonException or InvalidOperationException or ArgumentException)
        {
            result = Result(writeDispatched ? "indeterminate" : "failed", "no_confirmed_result",
                writeDispatched ? "The record write has no verified outcome. Recover this execution; do not repeat the write." :
                "Maintenance could not execute this operation. No record write was dispatched.", receipt);
        }
        row.Status = result.Status; row.ResultJson = receipts.Seal(row, JsonSerializer.Serialize(result, PurchasedAppService.Json)); row.CompletedAtUtc = DateTime.UtcNow;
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
        if (parts.Length != 6 || parts[0] != "maintenance" || !Actions.Contains(parts[^1])) throw new ArgumentException("Not a Maintenance record execution.");
        var appId = int.Parse(parts[1]); var groupId = parts[2] == "group" ? (int?)int.Parse(parts[4]) : null;
        var access = await Access(appId, groupId, ct);
        if (access.TenantId != row.TenantId || row.ActionName != $"maintenance:{appId}:{access.ContextKey}:{parts[^1]}") throw new UnauthorizedAccessException();
        var result = Replay(row, row.InputHash, appId, groupId, parts[^1]);
        if (result.Status != "indeterminate" || result.Result is null) return result;
        var receipt = JsonSerializer.SerializeToNode(result.Result)!.AsObject();
        if (!Guid.TryParse(receipt[Resource(parts[^1]) + "Id"]?.GetValue<string>(), out _)) return result;
        try
        {
            var token = await SignIn(access, ct);
            var verified = await Verify(appId, token, parts[^1], receipt, executionId, ct);
            result = new(executionId, appId, groupId, parts[^1], "completed", "confirmed",
                "Maintenance verified the original record operation without repeating the write.", Result: verified);
            row.Status = result.Status; row.ResultJson = receipts.Seal(row, JsonSerializer.Serialize(result, PurchasedAppService.Json)); row.CompletedAtUtc = DateTime.UtcNow;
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
        if (!response.IsSuccessStatusCode) throw new AppRequestException(response.StatusCode, appMessage: await ReadFailure(response, ct));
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
        var resource = Resource(action);
        var operation = Operation(action);
        if (!Guid.TryParse(receipt[resource + "Id"]?.GetValue<string>(), out var id) || id == Guid.Empty) throw new IOException("Missing recovery target.");
        JsonNode? actual;
        try { actual = await Send(appId, token, HttpMethod.Get, "api/v1/" + resource + "s/" + id, null, executionId, ct); }
        catch (AppRequestException e) when (operation == "delete" && e.Status == HttpStatusCode.NotFound)
        { return new() { [resource + "Id"] = id.ToString(), ["deleted"] = true, ["verified"] = true }; }
        catch (AppRequestException e) { throw new AppRequestException(e.Status, isReadback: true, appMessage: e.AppMessage); }
        if (operation == "delete" || actual is not JsonObject record || receipt["expected" + (IsDepartment(action) ? "Department" : "Client")] is not JsonObject expected ||
            !Guid.TryParse(record["id"]?.GetValue<string>(), out var actualId) || actualId != id ||
            expected.Any(field => !JsonNode.DeepEquals(field.Value, record[field.Key])))
            throw new IOException("Record read-back did not match the requested operation.");
        return new() { [resource + "Id"] = id.ToString(), [resource] = record.DeepClone(), ["verified"] = true };
    }

    private async Task<JsonNode?> Send(int appId, string token, HttpMethod method, string path, JsonNode? body, Guid executionId, CancellationToken ct)
    {
        var connector = sso.Connector(appId, requireSso: true);
        using var request = new HttpRequestMessage(method, new Uri(PurchasedAppOptions.Origin(connector.ApiOrigin), path));
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Headers.Add("X-Correlation-ID", executionId.ToString());
        if (body is not null) request.Content = JsonContent.Create(body);
        using var response = await clients.CreateClient("PurchasedApps").SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!response.IsSuccessStatusCode) throw new AppRequestException(response.StatusCode, appMessage: await ReadFailure(response, ct));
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
    private static async Task<string?> ReadFailure(HttpResponseMessage response, CancellationToken ct)
    {
        // Surface bounded client-facing errors, not headers or server exception/debug payloads.
        if ((int)response.StatusCode is < 400 or >= 500) return null;
        try
        {
            if (await Read(response, ct) is not JsonObject body) return null;
            var parts = new List<string>();
            if (body["message"] is JsonValue message && message.TryGetValue<string>(out var text) && !string.IsNullOrWhiteSpace(text))
                parts.Add(text[..Math.Min(text.Length, 1000)]);
            if (body["errors"] is { } errors)
            {
                var detail = errors.ToJsonString();
                parts.Add(detail[..Math.Min(detail.Length, 1500)]);
            }
            return parts.Count == 0 ? null : string.Join(" ", parts);
        }
        catch (Exception error) when (error is IOException or HttpRequestException or JsonException or OperationCanceledException or InvalidOperationException)
        { return null; }
    }
    private async Task Save()
    { using var persist = new CancellationTokenSource(TimeSpan.FromSeconds(10)); await db.SaveChangesAsync(persist.Token); }
    private sealed class AppRequestException(HttpStatusCode status, bool isReadback = false, string? appMessage = null) : Exception
    { public HttpStatusCode Status => status; public bool IsReadback => isReadback; public string? AppMessage => appMessage; }
    private static string Query(JsonElement input) => input.EnumerateObject().Any() ? "?" + string.Join('&', input.EnumerateObject().Select(p =>
        Uri.EscapeDataString(p.Name) + "=" + Uri.EscapeDataString(p.Value.ValueKind == JsonValueKind.String ? p.Value.GetString()! : p.Value.GetRawText()))) : "";
    private static string Canonical(JsonElement input) => "{" + string.Join(',', input.EnumerateObject().OrderBy(p => p.Name, StringComparer.Ordinal)
        .Select(p => JsonSerializer.Serialize(p.Name) + ":" + p.Value.GetRawText())) + "}";
    private PurchasedAppResult Replay(ApplicationActionExecution row, string hash, int appId, int? groupId, string action)
    {
        if (row.InputHash != hash) return new(row.ExecutionId, appId, groupId, action, "failed", "execution_id_conflict",
            "This execution UUID already identifies a different operation. Each new action, including list/get/update/delete, requires a new UUID. " +
            "Use get_app_execution with this UUID only to recover its original operation. No new operation was dispatched.");
        return row.Status == "running" ? new(row.ExecutionId, appId, groupId, action, "indeterminate", "execution_reserved",
            "This execution is reserved and will not dispatch again. Inspect application state before another write.") :
            JsonSerializer.Deserialize<PurchasedAppResult>(receipts.Read(row), PurchasedAppService.Json)!;
    }
}
