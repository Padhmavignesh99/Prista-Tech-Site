using System.Net.Http.Json;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Presentation.Mcp;

public sealed record PurchasedAppResult(Guid ExecutionId, int SoftwareAppId, int? GroupId, string Action,
    string Status, string ReasonCode, string Message, string? ConnectUrl = null, object? Result = null);
public sealed record AppTicketIdentity(string Issuer, long UserId, int TenantId, int SoftwareAppId, int? GroupId,
    string ContextKey, string Email, string FullName, Guid ExecutionId, string Purpose);
public sealed record MaintenanceAccountReceipt(Guid ExecutionId, string State, string? UserId = null, string? TenantId = null,
    long PristaUserId = 0, string? ContextKey = null);

public sealed class PurchasedAppService(AppDbContext db, SoftwareEntitlementService entitlements,
    IOptions<PurchasedAppOptions> options, IConfiguration configuration, IHttpContextAccessor accessor, IHttpClientFactory clients,
    IEnumerable<IPurchasedAppConnector> adapters, GoogleSheetsAppService sheets)
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    private (long UserId, long SessionId) Caller()
    {
        var user = accessor.HttpContext?.User ?? throw new UnauthorizedAccessException();
        if (user.Identity?.IsAuthenticated != true ||
            !long.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub"), out var id) ||
            !long.TryParse(user.FindFirstValue("sessionId"), out var session)) throw new UnauthorizedAccessException();
        return (id, session);
    }
    public PurchasedAppConnectorOptions Connector(int appId)
    {
        var connector = options.Value.Connectors.SingleOrDefault(x => x.SoftwareAppId == appId && x.Enabled)
            ?? throw new InvalidOperationException("This app connector is not enabled.");
        _ = Adapter(connector);
        _ = PurchasedAppOptions.Origin(connector.ApiOrigin);
        _ = PurchasedAppOptions.Origin(connector.FrontendOrigin);
        if (string.IsNullOrWhiteSpace(connector.SecretReference) || Secret(connector).Length < 32)
            throw new InvalidOperationException("The app connector credential is not configured.");
        return connector;
    }
    private IPurchasedAppConnector Adapter(PurchasedAppConnectorOptions connector) =>
        adapters.SingleOrDefault(x => x.Adapter == connector.Adapter)
        ?? throw new InvalidOperationException("The configured app adapter is unsupported.");
    private string Secret(PurchasedAppConnectorOptions connector) => configuration[connector.SecretReference] ?? "";
    public bool AuthenticateConnector(int appId, string provided)
    {
        try
        {
            var expected = Encoding.UTF8.GetBytes(Secret(Connector(appId)));
            var actual = Encoding.UTF8.GetBytes(provided);
            return expected.Length == actual.Length && CryptographicOperations.FixedTimeEquals(expected, actual);
        }
        catch (InvalidOperationException) { return false; }
    }
    private async Task<bool> ActiveSession(long userId, long sessionId, CancellationToken ct) =>
        await db.LoginActivities.AnyAsync(x => x.LoginActivityId == sessionId && x.UserId == userId && !x.IsRevoked &&
            x.User.IsActive == true && !x.User.IsBlocked && x.User.DeletedAtUtc == null, ct);
    private async Task<SoftwareEntitlement> RequireEntitlement(int appId, int? groupId, CancellationToken ct)
    {
        var caller = Caller();
        if (!await ActiveSession(caller.UserId, caller.SessionId, ct)) throw new UnauthorizedAccessException("Sign in again to connect the app.");
        return await entitlements.Resolve(caller.UserId, appId, groupId, ct)
            ?? throw new UnauthorizedAccessException("An active purchased or assigned license is required in this account context.");
    }
    private async Task<SoftwareAppConnection> Connection(SoftwareEntitlement access, CancellationToken ct)
    {
        var row = await db.SoftwareAppConnections.SingleOrDefaultAsync(x => x.TenantId == access.TenantId &&
            x.UserId == access.UserId && x.SoftwareAppId == access.SoftwareAppId && x.ContextKey == access.ContextKey, ct);
        if (row is not null) return row;
        row = new() { TenantId = access.TenantId, UserId = access.UserId, SoftwareAppId = access.SoftwareAppId,
            GroupId = access.GroupId, ContextKey = access.ContextKey };
        db.SoftwareAppConnections.Add(row);
        try { await db.SaveChangesAsync(ct); return row; }
        catch (DbUpdateException)
        {
            db.Entry(row).State = EntityState.Detached;
            return await db.SoftwareAppConnections.SingleAsync(x => x.TenantId == access.TenantId && x.UserId == access.UserId &&
                x.SoftwareAppId == access.SoftwareAppId && x.ContextKey == access.ContextKey, ct);
        }
    }
    private string ConnectUrl(Guid id) => new Uri(PurchasedAppOptions.Origin(options.Value.FrontendOrigin), $"software-connections/{id}").ToString();
    private async Task<string> Ticket(SoftwareAppConnection row, Guid executionId, string purpose, CancellationToken ct)
    {
        var caller = Caller();
        var raw = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        db.SoftwareAppConnectionTickets.Add(new() { TokenHash = Hash(raw), ConnectionId = row.Id, LoginSessionId = caller.SessionId,
            ExecutionId = executionId, Purpose = purpose, ExpiresAtUtc = DateTime.UtcNow.AddMinutes(5) });
        await db.SaveChangesAsync(ct);
        return raw;
    }
    public async Task<AppTicketIdentity?> ConsumeTicket(int appId, string raw, string purpose, CancellationToken ct, bool consume = true)
    {
        if (raw.Length != 64 || purpose is not ("ensure_account" or "link" or "sso" or "status")) return null;
        var hash = Hash(raw);
        var ticket = await db.SoftwareAppConnectionTickets.SingleOrDefaultAsync(x => x.TokenHash == hash && x.Purpose == purpose, ct);
        if (ticket is null || ticket.ConsumedAtUtc is not null || ticket.ExpiresAtUtc <= DateTime.UtcNow) return null;
        var row = await db.SoftwareAppConnections.SingleOrDefaultAsync(x => x.Id == ticket.ConnectionId && x.SoftwareAppId == appId, ct);
        if (row is null || !await ActiveSession(row.UserId, ticket.LoginSessionId, ct)) return null;
        var access = await entitlements.Resolve(row.UserId, appId, row.GroupId, ct);
        if (access is null || access.TenantId != row.TenantId || access.ContextKey != row.ContextKey) return null;
        if (consume)
        {
            ticket.ConsumedAtUtc = DateTime.UtcNow;
            try { await db.SaveChangesAsync(ct); }
            catch (DbUpdateConcurrencyException) { return null; }
        }
        return new(options.Value.Issuer, access.UserId, access.TenantId, appId, row.GroupId, access.ContextKey,
            access.Email, access.FullName, ticket.ExecutionId, ticket.Purpose);
    }
    public async Task<object> List(CancellationToken ct)
    {
        var caller = Caller();
        var groups = await db.OrganizationGroups.Where(x => x.IsActive != false && (x.OwnerUserId == caller.UserId ||
            x.CreatedByUserId == caller.UserId || db.OrganizationGroupMembers.Any(m => m.OrganizationGroupId == x.OrganizationGroupId &&
                m.TenantUserId == caller.UserId && m.IsActive != false))).Select(x => (int?)x.OrganizationGroupId).ToListAsync(ct);
        groups.Insert(0, null);
        var apps = new List<object>();
        var products = await db.Products.Where(x => x.IsActive != false && (x.IsApp == true || (x.ProductCategory.Type ?? "").ToLower() == "software"))
            .Select(x => new { SoftwareAppId = x.ProductId, Name = x.Title }).ToListAsync(ct);
        foreach (var app in products)
        foreach (var group in groups)
        {
            var access = await entitlements.Resolve(caller.UserId, app.SoftwareAppId, group, ct);
            if (access is null) continue;
            string availability;
            var connector = options.Value.Connectors.FirstOrDefault(x => x.SoftwareAppId == app.SoftwareAppId && x.Enabled);
            var isSheets = sheets.Matches(app.SoftwareAppId, app.Name);
            try { availability = isSheets ? sheets.Availability : connector is null ? "connector_not_configured" : await Available(Connector(app.SoftwareAppId), ct) ? "available" : "app_unavailable"; }
            catch (InvalidOperationException) { availability = "configuration_error"; }
            var row = await db.SoftwareAppConnections.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == caller.UserId &&
                x.SoftwareAppId == app.SoftwareAppId && x.ContextKey == access.ContextKey && x.TenantId == access.TenantId, ct);
            var groupName = group.HasValue ? await db.OrganizationGroups.Where(x => x.OrganizationGroupId == group).Select(x => x.Name).SingleAsync(ct) : null;
            apps.Add(new { softwareAppId = app.SoftwareAppId, groupId = group, groupName, name = app.Name, availability,
                connectionState = row?.State ?? "not_connected", connectionId = row?.Id,
                connectUrl = isSheets ? sheets.ConnectUrl(app.SoftwareAppId, group) : row is not null ? ConnectUrl(row.Id) : null,
                actions = isSheets ? GoogleSheetsAppService.Actions : connector is null ? Array.Empty<string>() : adapters.FirstOrDefault(x => x.Adapter == connector.Adapter)?.Actions ?? Array.Empty<string>() });
        }
        return new { apps };
    }
    public async Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct)
    {
        if (await sheets.Handles(appId, ct)) return await sheets.Inspect(appId, groupId, action, ct);
        _ = await RequireEntitlement(appId, groupId, ct);
        _ = Connector(appId);
        if (action != "ensure_account") throw new ArgumentException("This connector only supports ensure_account.");
        return new { softwareAppId = appId, groupId, actionName = action,
            description = "Connect the signed-in user's purchased Maintenance app. Provision a passwordless account or return a verified account-link step. Never supply passwords or another person's identity.",
            inputSchema = new { type = "object", properties = new { }, additionalProperties = false } };
    }
    public async Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct)
    {
        if (await sheets.Handles(appId, ct)) return await sheets.Execute(appId, groupId, action, executionId, input, ct);
        if (executionId == Guid.Empty || action != "ensure_account" || input.ValueKind != JsonValueKind.Object || input.EnumerateObject().Any())
            throw new ArgumentException("Provide ensure_account, a new execution UUID and an empty input object. Identity comes from the signed-in session.");
        var access = await RequireEntitlement(appId, groupId, ct);
        var name = $"purchased:{appId}:{access.ContextKey}:{action}";
        var hash = Hash(name);
        var old = await db.ApplicationActionExecutions.AsNoTracking().SingleOrDefaultAsync(x => x.TenantId == access.TenantId &&
            x.UserId == access.UserId && x.ExecutionId == executionId, ct);
        if (old is not null)
        {
            var replay = Replay(old, hash, appId, groupId);
            return replay.Status == "requires_user_action" ? await GetExecution(executionId, ct) : replay;
        }
        var connector = Connector(appId);
        try
        {
            if (!await Available(connector, ct)) return new(executionId, appId, groupId, action, "failed", "app_unavailable",
                "Maintenance is unavailable. No account request was dispatched.");
        }
        catch (InvalidOperationException) { return new(executionId, appId, groupId, action, "failed", "configuration_error", "The Maintenance connector endpoint or credential is not configured correctly. No account request was dispatched."); }
        var connection = await Connection(access, ct);
        var row = new ApplicationActionExecution { TenantId = access.TenantId, UserId = access.UserId, ExecutionId = executionId,
            ActionName = name, InputHash = hash, StartedAtUtc = DateTime.UtcNow };
        db.ApplicationActionExecutions.Add(row);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException)
        {
            db.Entry(row).State = EntityState.Detached;
            old = await db.ApplicationActionExecutions.AsNoTracking().SingleAsync(x => x.TenantId == access.TenantId && x.UserId == access.UserId && x.ExecutionId == executionId, ct);
            return Replay(old, hash, appId, groupId);
        }
        PurchasedAppResult result;
        var dispatched = false;
        try
        {
            var ticket = await Ticket(connection, executionId, action, ct);
            using var request = Adapter(connector).EnsureAccount(connector, ticket);
            ct.ThrowIfCancellationRequested();
            dispatched = true;
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
            deadline.CancelAfter(TimeSpan.FromSeconds(30));
            using var response = await clients.CreateClient("PurchasedApps").SendAsync(request, deadline.Token);
            row.HttpStatus = (int)response.StatusCode;
            if (!response.IsSuccessStatusCode)
            {
                result = new(executionId, appId, groupId, action, (int)response.StatusCode >= 500 ? "indeterminate" : "failed",
                    "app_rejected", "Maintenance did not confirm account setup. Inspect the execution before repeating any write.");
            }
            else
            {
                var receipt = await Receipt(response, deadline.Token);
                if (receipt.State == "connected")
                {
                    using var verifyRequest = Adapter(connector).ReadExecution(connector, executionId);
                    using var verify = await clients.CreateClient("PurchasedApps").SendAsync(verifyRequest, deadline.Token);
                    verify.EnsureSuccessStatusCode();
                    receipt = await Receipt(verify, deadline.Token);
                    Confirm(connection, receipt, access, executionId);
                    result = new(executionId, appId, groupId, action, "completed", "connected", "Maintenance confirmed your account is connected.", ConnectUrl(connection.Id));
                }
                else if (receipt.State == "requires_link" && receipt.ExecutionId == executionId && receipt.PristaUserId == access.UserId && receipt.ContextKey == access.ContextKey)
                {
                    connection.State = "requires_link";
                    result = new(executionId, appId, groupId, action, "requires_user_action", "account_link_required",
                        "An existing Maintenance account needs your approval. Open the connection page, sign into Maintenance and approve the link. Your password and existing data are preserved.", ConnectUrl(connection.Id));
                }
                else throw new IOException("Maintenance did not return a valid account receipt.");
            }
        }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or IOException or JsonException)
        {
            result = new(executionId, appId, groupId, action, dispatched ? "indeterminate" : "cancelled", "no_confirmed_result",
                dispatched ? "Account setup has no confirmed outcome. Retrieve this execution; do not automatically repeat the write." : "No account request was dispatched.");
        }
        row.Status = result.Status;
        row.ResultJson = JsonSerializer.Serialize(result, Json);
        row.CompletedAtUtc = DateTime.UtcNow;
        connection.UpdatedAtUtc = DateTime.UtcNow;
        using var persist = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        await db.SaveChangesAsync(persist.Token);
        return result;
    }
    private static PurchasedAppResult Replay(ApplicationActionExecution row, string hash, int appId, int? groupId)
    {
        if (row.InputHash != hash) throw new ArgumentException("This execution ID belongs to a different app action or context.");
        return row.Status == "running" ? new(row.ExecutionId, appId, groupId, "ensure_account", "indeterminate", "execution_reserved",
            "This execution is already reserved. It will not be dispatched again; inspect its result.") : JsonSerializer.Deserialize<PurchasedAppResult>(row.ResultJson, Json)!;
    }
    public async Task<PurchasedAppResult> GetExecution(Guid executionId, CancellationToken ct)
    {
        var caller = Caller();
        var row = await db.ApplicationActionExecutions.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == caller.UserId && x.ExecutionId == executionId, ct)
            ?? throw new ArgumentException("Execution not found for this account.");
        if (row.ActionName.StartsWith("sheets:", StringComparison.Ordinal)) return await sheets.GetExecution(executionId, ct);
        if (!row.ActionName.StartsWith("purchased:", StringComparison.Ordinal)) throw new ArgumentException("This is not a purchased-app execution.");
        var parts = row.ActionName.Split(':');
        var appId = int.Parse(parts[1]);
        var groupId = parts[2] == "group" ? (int?)int.Parse(parts[4]) : null;
        var currentAccess = await RequireEntitlement(appId, groupId, ct);
        if (currentAccess.TenantId != row.TenantId) throw new UnauthorizedAccessException("This execution belongs to a different tenant context.");
        var result = Replay(row, row.InputHash, appId, groupId);
        if (result.Status is not ("running" or "indeterminate" or "requires_user_action")) return result;
        var connector = Connector(appId);
        try
        {
            var pendingConnection = result.Status == "requires_user_action" ? await Connection(currentAccess, ct) : null;
            var statusTicket = pendingConnection is null ? null : await Ticket(pendingConnection, executionId, "status", ct);
            using var request = statusTicket is null ? Adapter(connector).ReadExecution(connector, executionId) : Adapter(connector).AccountStatus(connector, statusTicket);
            using var response = await clients.CreateClient("PurchasedApps").SendAsync(request, ct);
            if (!response.IsSuccessStatusCode) return result;
            var receipt = await Receipt(response, ct);
            var access = await RequireEntitlement(appId, groupId, ct);
            var connection = await Connection(access, ct);
            if (receipt.State == "connected")
            {
                Confirm(connection, receipt, access, executionId);
                result = new(executionId, appId, groupId, "ensure_account", "completed", "connected", "Maintenance confirmed the original account setup.", ConnectUrl(connection.Id));
            }
            else if (receipt.State == "requires_link" && receipt.ExecutionId == executionId && receipt.PristaUserId == access.UserId && receipt.ContextKey == access.ContextKey)
            {
                connection.State = "requires_link";
                result = new(executionId, appId, groupId, "ensure_account", "requires_user_action", "account_link_required", "Maintenance confirmed that your existing account needs verified linking. Open the connection page to approve it.", ConnectUrl(connection.Id));
            }
            else return result;
            var tracked = await db.ApplicationActionExecutions.SingleAsync(x => x.TenantId == row.TenantId && x.UserId == row.UserId && x.ExecutionId == executionId, ct);
            tracked.Status = result.Status; tracked.ResultJson = JsonSerializer.Serialize(result, Json); tracked.CompletedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
        }
        catch (Exception e) when (e is HttpRequestException or IOException or JsonException) { }
        return result;
    }
    public async Task<object> GetConnection(Guid id, CancellationToken ct)
    {
        var row = await OwnedConnection(id, ct);
        if (await sheets.Handles(row.SoftwareAppId, ct))
            return new { row.Id, row.SoftwareAppId, row.GroupId, row.State, availability = sheets.Availability };
        string availability;
        try { availability = await Available(Connector(row.SoftwareAppId), ct) ? "available" : "app_unavailable"; }
        catch (InvalidOperationException) { availability = "configuration_error"; }
        if (availability == "available")
        {
            try
            {
                var access = await RequireEntitlement(row.SoftwareAppId, row.GroupId, ct);
                var executionId = Guid.NewGuid();
                var ticket = await Ticket(row, executionId, "status", ct);
                var connector = Connector(row.SoftwareAppId);
                using var request = Adapter(connector).AccountStatus(connector, ticket);
                using var response = await clients.CreateClient("PurchasedApps").SendAsync(request, ct);
                if (response.IsSuccessStatusCode)
                {
                    var receipt = await Receipt(response, ct);
                    if (receipt.State == "connected")
                    {
                        Confirm(row, receipt, access, executionId);
                        row.UpdatedAtUtc = DateTime.UtcNow;
                        await db.SaveChangesAsync(ct);
                    }
                    else if (receipt.ExecutionId == executionId && receipt.PristaUserId == access.UserId && receipt.ContextKey == access.ContextKey)
                    {
                        row.State = "requires_link";
                        await db.SaveChangesAsync(ct);
                    }
                }
            }
            catch (Exception e) when (e is HttpRequestException or IOException or JsonException) { availability = "app_unavailable"; }
        }
        return new { row.Id, row.SoftwareAppId, row.GroupId, row.State, availability };
    }
    public async Task<object> Open(Guid id, CancellationToken ct)
    {
        var row = await OwnedConnection(id, ct);
        var connector = Connector(row.SoftwareAppId);
        if (!await Available(connector, ct)) throw new InvalidOperationException("Maintenance is unavailable. Start or reconnect its API first.");
        var purpose = row.State == "connected" ? "sso" : "link";
        var ticket = await Ticket(row, Guid.NewGuid(), purpose, ct);
        // Browser-only response. Never return this ticket through an MCP action.
        return new { destination = Adapter(connector).BrowserHandoff(connector, purpose, ticket) };
    }
    private async Task<SoftwareAppConnection> OwnedConnection(Guid id, CancellationToken ct)
    {
        var caller = Caller();
        var row = await db.SoftwareAppConnections.SingleOrDefaultAsync(x => x.Id == id && x.UserId == caller.UserId, ct)
            ?? throw new UnauthorizedAccessException("Connection not found for this account.");
        var access = await RequireEntitlement(row.SoftwareAppId, row.GroupId, ct);
        if (access.ContextKey != row.ContextKey || access.TenantId != row.TenantId) throw new UnauthorizedAccessException();
        return row;
    }
    private static void Confirm(SoftwareAppConnection connection, MaintenanceAccountReceipt receipt, SoftwareEntitlement access, Guid executionId)
    {
        if (receipt.State != "connected" || receipt.ExecutionId != executionId || receipt.PristaUserId != access.UserId || receipt.ContextKey != access.ContextKey ||
            !Guid.TryParse(receipt.UserId, out _) || !Guid.TryParse(receipt.TenantId, out _)) throw new IOException("Account receipt did not match this execution and identity.");
        connection.State = "connected"; connection.ExternalUserId = receipt.UserId; connection.ExternalTenantId = receipt.TenantId;
    }
    private static async Task<MaintenanceAccountReceipt> Receipt(HttpResponseMessage response, CancellationToken ct)
    {
        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        using var buffer = new MemoryStream();
        var bytes = new byte[4096]; int read;
        while ((read = await stream.ReadAsync(bytes, ct)) > 0)
        {
            if (buffer.Length + read > 16384) throw new IOException("Account receipt exceeded the size limit.");
            buffer.Write(bytes, 0, read);
        }
        return JsonSerializer.Deserialize<MaintenanceAccountReceipt>(buffer.ToArray(), Json) ?? throw new IOException("Missing account receipt.");
    }
    private async Task<bool> Available(PurchasedAppConnectorOptions connector, CancellationToken ct)
    {
        try
        {
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
            deadline.CancelAfter(TimeSpan.FromSeconds(3));
            using var request = Adapter(connector).Health(connector);
            using var response = await clients.CreateClient("PurchasedApps").SendAsync(request, deadline.Token);
            if (response.StatusCode is System.Net.HttpStatusCode.Unauthorized or System.Net.HttpStatusCode.Forbidden or System.Net.HttpStatusCode.NotFound)
                throw new InvalidOperationException("Maintenance connector credentials or endpoint are not configured correctly.");
            return response.IsSuccessStatusCode;
        }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException) { return false; }
    }
    private static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}
