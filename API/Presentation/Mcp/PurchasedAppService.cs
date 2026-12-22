using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Mcp;

/// <summary>Entitlement-aware routing. App-specific schemas, writes and receipts belong to adapters.</summary>
public sealed class PurchasedAppService(AppDbContext db, SoftwareEntitlementService entitlements,
    IHttpContextAccessor accessor, PurchasedAppAdapterRegistry registry, SoftwareSsoService sso)
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    private (long UserId, long SessionId) Caller()
    {
        var user = accessor.HttpContext?.User;
        if (user?.Identity?.IsAuthenticated != true ||
            !long.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub"), out var id) ||
            !long.TryParse(user.FindFirstValue("sessionId"), out var session)) throw new UnauthorizedAccessException();
        return (id, session);
    }
    private async Task<IPurchasedAppActions> RequireAdapter(int appId, int? groupId, CancellationToken ct)
    {
        var caller = Caller();
        await RequireSession(caller.UserId, caller.SessionId, ct);
        if (await entitlements.Resolve(caller.UserId, appId, groupId, ct, allowGroupFallback: false) is null)
            throw new UnauthorizedAccessException("An active purchased or assigned license is required in this account context.");
        var name = await db.Products.Where(x => x.ProductId == appId).Select(x => x.Title).SingleAsync(ct);
        var resolution = registry.Resolve(appId, name);
        if (resolution.Adapter is null) throw new InvalidOperationException(resolution.Message);
        return resolution.Adapter;
    }
    private async Task RequireSession(long userId, long sessionId, CancellationToken ct)
    {
        if (!await db.LoginActivities.AnyAsync(x => x.LoginActivityId == sessionId && x.UserId == userId && !x.IsRevoked &&
            x.User.IsActive == true && !x.User.IsBlocked && x.User.DeletedAtUtc == null, ct)) throw new UnauthorizedAccessException("Sign in again to connect your apps.");
    }
    public async Task<object> List(CancellationToken ct)
    {
        var caller = Caller();
        await RequireSession(caller.UserId, caller.SessionId, ct);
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
            var access = await entitlements.Resolve(caller.UserId, app.SoftwareAppId, group, ct, allowGroupFallback: false);
            if (access is null) continue;
            var resolution = registry.Resolve(app.SoftwareAppId, app.Name);
            var diagnostic = resolution.Adapter is null
                ? new AppIntegrationDiagnostic(resolution.State, resolution.Message)
                : await Check(resolution.Adapter, app.SoftwareAppId, ct);
            IReadOnlyList<string> actions = Array.Empty<string>();
            if (diagnostic.State == "available")
            {
                try { actions = await resolution.Adapter!.Discover(app.SoftwareAppId, group, ct); }
                catch (UnauthorizedAccessException) { diagnostic = new("authorization_required", "The app denied this workspace. Check the destination account and permissions."); }
                catch (Exception e) when (e is HttpRequestException or IOException or System.Text.Json.JsonException or InvalidOperationException || e is OperationCanceledException && !ct.IsCancellationRequested)
                { diagnostic = new("app_unavailable", "The app's task capabilities could not be loaded. Check its task API and deployment."); }
            }
            var row = await db.SoftwareAppConnections.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == caller.UserId &&
                x.SoftwareAppId == app.SoftwareAppId && x.ContextKey == access.ContextKey && x.TenantId == access.TenantId, ct);
            var groupName = group.HasValue ? await db.OrganizationGroups.Where(x => x.OrganizationGroupId == group).Select(x => x.Name).SingleAsync(ct) : null;
            var connectionState = row?.State ?? "not_connected";
            var authorizationRequired = diagnostic.State == "authorization_required" ||
                connectionState != "connected" && resolution.Adapter?.ConnectsDuringExecution != true;
            apps.Add(new { softwareAppId = app.SoftwareAppId, groupId = group, groupName, name = app.Name,
                adapter = resolution.Adapter?.Adapter,
                availability = diagnostic.State, integrationMessage = diagnostic.Message,
                authorizationRequired,
                connectionMode = resolution.Adapter?.ConnectsDuringExecution == true ? "automatic_sso" : "user_authorization",
                taskState = diagnostic.State != "available" ? diagnostic.State : actions.Count == 0 ? "no_task_actions" : authorizationRequired ? "authorization_required" : "ready",
                connectionState, connectionId = row?.Id,
                connectUrl = diagnostic.State == "available" ? resolution.Adapter?.ConnectUrl(app.SoftwareAppId, group, row?.Id) : null,
                actions });
        }
        return new { apps };
    }

    private static async Task<AppIntegrationDiagnostic> Check(IPurchasedAppActions adapter, int appId, CancellationToken ct)
    {
        try { return await adapter.Check(appId, ct); }
        catch (UnauthorizedAccessException) { return new("authorization_required", "The app rejected the connector's health check. Check its credentials and destination permissions."); }
        catch (InvalidOperationException) { return new("configuration_error", "The app adapter needs configuration. Check its origins and credential references."); }
        catch (JsonException) { return new("configuration_error", "The app returned an invalid task capability response."); }
        catch (Exception e) when (e is HttpRequestException or IOException || e is OperationCanceledException && !ct.IsCancellationRequested)
        { return new("app_unavailable", "The app service could not be reached. Reconnect it before assigning tasks."); }
    }

    public sealed record UnsupportedAction(int SoftwareAppId, int? GroupId, string ActionName, string Adapter,
        IReadOnlyList<string> SupportedActions)
    {
        public string Status => "failed";
        public string ReasonCode => "action_not_advertised";
        public string Message => SupportedActions.Count == 0
            ? "This app advertises no task actions in this workspace. Check its task integration and your app permissions, then call list_purchased_apps again."
            : "The requested action is not advertised in this workspace. Use an exact action name from supportedActions and inspect its schema before execution.";
    }
    private static async Task<UnsupportedAction?> ValidateAction(IPurchasedAppActions adapter, int appId, int? groupId, string action, CancellationToken ct)
    {
        var actions = await adapter.Discover(appId, groupId, ct);
        return actions.Contains(action, StringComparer.Ordinal) ? null : new(appId, groupId, action, adapter.Adapter, actions);
    }
    public async Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct)
    {
        var adapter = await RequireAdapter(appId, groupId, ct);
        var error = await ValidateAction(adapter, appId, groupId, action, ct);
        if (error is not null) return error;
        var inspection = JsonSerializer.SerializeToNode(await adapter.Inspect(appId, groupId, action, ct), Json) as JsonObject
            ?? throw new InvalidOperationException("The adapter did not return an action inspection object.");
        inspection["executionId"] = Guid.NewGuid().ToString("D");
        inspection["executionIdUsage"] = "Copy this exact UUID into execute_app_action for this action. It is not reserved until execution. Inspect again for each new operation to obtain a fresh UUID. Never use placeholders such as uuid-1. Recover a dispatched operation using its original UUID.";
        return inspection;
    }
    public async Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct)
    {
        var adapter = await RequireAdapter(appId, groupId, ct);
        var error = await ValidateAction(adapter, appId, groupId, action, ct);
        if (error is not null)
            return new(executionId, appId, groupId, action, error.Status, error.ReasonCode, error.Message, Result: error);
        if (executionId == Guid.Empty)
            return new(executionId, appId, groupId, action, "failed", "invalid_input", "executionId must be a new, non-empty UUID. No execution was recorded or write dispatched.");
        return await adapter.Execute(appId, groupId, action, executionId, input, ct);
    }
    public sealed record MissingExecution(Guid ExecutionId)
    {
        public string Status => "failed";
        public string ReasonCode => "execution_not_found";
        public string Message => "No execution is recorded for this UUID in your account. Input validation rejections are not recorded. Check the original tool result; do not assume a timed-out write failed or repeat it automatically.";
    }
    // Scoped to this HTTP request. An entitlement or destination permission may change
    // between polls. Never recover or re-dispatch a write to populate the history panel.
    private sealed record HistoryAccess(SoftwareEntitlement License, IPurchasedAppActions Adapter,
        IReadOnlyList<string> Actions, bool Connected);
    private readonly Dictionary<(long UserId, int AppId, int? GroupId), HistoryAccess?> history = new();

    public async Task<bool> CanReadHistory(int appId, int? groupId, string? action, string? storedName, CancellationToken ct, bool requiresConnection = false)
    {
        var caller = Caller();
        var key = (caller.UserId, appId, groupId);
        if (!history.TryGetValue(key, out var access))
        {
            history[key] = null;
            var license = await entitlements.Resolve(caller.UserId, appId, groupId, ct, allowGroupFallback: false);
            if (license is null) return false;
            var name = await db.Products.Where(x => x.ProductId == appId).Select(x => x.Title).SingleOrDefaultAsync(ct);
            if (name is null || registry.Resolve(appId, name).Adapter is not { } adapter) return false;
            try
            {
                var actions = await adapter.Discover(appId, groupId, ct);
                var connected = adapter.ConnectsDuringExecution || await db.SoftwareAppConnections.AnyAsync(x =>
                    x.TenantId == license.TenantId && x.UserId == caller.UserId && x.SoftwareAppId == appId &&
                    x.ContextKey == license.ContextKey && x.State == "connected", ct);
                history[key] = access = new(license, adapter, actions, connected);
            }
            catch (Exception e) when (e is UnauthorizedAccessException or InvalidOperationException or IOException or
                HttpRequestException or JsonException || e is OperationCanceledException && !ct.IsCancellationRequested)
            {
                return false;
            }
        }
        if (access is null || action is null || !access.Actions.Contains(action, StringComparer.Ordinal)) return false;
        if (storedName is null) return !requiresConnection || access.Connected;
        return access.Connected && access.Adapter.OwnsExecution(storedName) &&
            storedName.EndsWith($":{appId}:{access.License.ContextKey}:{action}", StringComparison.Ordinal);
    }

    public async Task<object> GetExecution(Guid executionId, CancellationToken ct)
    {
        var caller = Caller();
        await RequireSession(caller.UserId, caller.SessionId, ct);
        var row = await db.ApplicationActionExecutions.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == caller.UserId && x.ExecutionId == executionId, ct);
        if (row is null) return new MissingExecution(executionId);
        var parts = row.ActionName.Split(':');
        if (parts.Length != 6 || !int.TryParse(parts[1], out var appId) ||
            !int.TryParse(parts[4], out var subject) && parts[2] == "group")
            throw new UnauthorizedAccessException();
        var context = await entitlements.Resolve(caller.UserId, appId, parts[2] == "group" ? subject : null, ct, allowGroupFallback: false);
        if (context is null || row.TenantId != context.TenantId ||
            row.ActionName != $"{parts[0]}:{appId}:{context.ContextKey}:{parts[^1]}") throw new UnauthorizedAccessException();
        var title = await db.Products.Where(p => p.ProductId == appId).Select(p => p.Title).SingleAsync(ct);
        var owners = registry.Adapters.Where(x => x.OwnsExecution(row.ActionName)).ToArray();
        if (owners.Length != 1) throw new InvalidOperationException("The adapter for this execution is missing or ambiguous.");
        if (registry.Resolve(appId, title).Adapter != owners[0]) throw new UnauthorizedAccessException();
        return await owners[0].GetExecution(executionId, ct);
    }
    // Existing browser SSO and backchannel contracts remain compatible.
    public bool AuthenticateConnector(int appId, string provided) => sso.AuthenticateConnector(appId, provided);
    public Task<AppTicketIdentity?> ConsumeTicket(int appId, string raw, string purpose, CancellationToken ct, bool consume = true) =>
        sso.ConsumeTicket(appId, raw, purpose, ct, consume);
    private async Task<(SoftwareAppConnection Connection, IPurchasedAppActions Adapter)> OwnedConnection(Guid id, CancellationToken ct)
    {
        var caller = Caller();
        var row = await db.SoftwareAppConnections.SingleOrDefaultAsync(x => x.Id == id && x.UserId == caller.UserId, ct)
            ?? throw new UnauthorizedAccessException("Connection not found for this account.");
        var adapter = await RequireAdapter(row.SoftwareAppId, row.GroupId, ct);
        var access = await entitlements.Resolve(caller.UserId, row.SoftwareAppId, row.GroupId, ct, allowGroupFallback: false);
        if (access is null || access.TenantId != row.TenantId || access.ContextKey != row.ContextKey) throw new UnauthorizedAccessException();
        return (row, adapter);
    }
    public async Task<object> GetConnection(Guid id, CancellationToken ct)
    {
        var owned = await OwnedConnection(id, ct);
        return await owned.Adapter.ReadConnection(owned.Connection, ct);
    }
    public async Task<object> Open(Guid id, CancellationToken ct)
    {
        var owned = await OwnedConnection(id, ct);
        return await owned.Adapter.OpenConnection(id, ct);
    }
}
