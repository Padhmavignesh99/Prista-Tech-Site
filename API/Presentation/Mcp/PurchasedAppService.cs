using System.Security.Claims;
using System.Text.Json;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Mcp;

/// <summary>Entitlement-aware routing. App-specific schemas, writes and receipts belong to adapters.</summary>
public sealed class PurchasedAppService(AppDbContext db, SoftwareEntitlementService entitlements,
    IHttpContextAccessor accessor, PurchasedAppAdapterRegistry registry, MaintenanceAppService maintenance)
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
        if (await entitlements.Resolve(caller.UserId, appId, groupId, ct) is null)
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
            var access = await entitlements.Resolve(caller.UserId, app.SoftwareAppId, group, ct);
            if (access is null) continue;
            var resolution = registry.Resolve(app.SoftwareAppId, app.Name);
            var diagnostic = resolution.Adapter is null
                ? new AppIntegrationDiagnostic(resolution.State, resolution.Message)
                : await Check(resolution.Adapter, app.SoftwareAppId, ct);
            var row = await db.SoftwareAppConnections.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == caller.UserId &&
                x.SoftwareAppId == app.SoftwareAppId && x.ContextKey == access.ContextKey && x.TenantId == access.TenantId, ct);
            var groupName = group.HasValue ? await db.OrganizationGroups.Where(x => x.OrganizationGroupId == group).Select(x => x.Name).SingleAsync(ct) : null;
            var connectionState = row?.State ?? "not_connected";
            apps.Add(new { softwareAppId = app.SoftwareAppId, groupId = group, groupName, name = app.Name,
                availability = diagnostic.State, integrationMessage = diagnostic.Message,
                authorizationRequired = connectionState != "connected",
                connectionState, connectionId = row?.Id,
                connectUrl = diagnostic.State == "available" ? resolution.Adapter?.ConnectUrl(app.SoftwareAppId, group, row?.Id) : null,
                actions = diagnostic.State == "available" ? resolution.Adapter!.ActionsFor(app.SoftwareAppId) : Array.Empty<string>() });
        }
        return new { apps };
    }

    private static async Task<AppIntegrationDiagnostic> Check(IPurchasedAppActions adapter, int appId, CancellationToken ct)
    {
        try { return await adapter.Check(appId, ct); }
        catch (InvalidOperationException) { return new("configuration_error", "The app adapter needs configuration. Check its origins and credential references."); }
        catch (Exception e) when (e is HttpRequestException or IOException || e is OperationCanceledException && !ct.IsCancellationRequested)
        { return new("app_unavailable", "The app service could not be reached. Reconnect it before assigning tasks."); }
    }

    private static void RequireAction(IPurchasedAppActions adapter, int appId, string action)
    {
        if (!adapter.ActionsFor(appId).Contains(action)) throw new ArgumentException("This action is not advertised by the app adapter.");
    }
    public async Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct)
    {
        var adapter = await RequireAdapter(appId, groupId, ct);
        RequireAction(adapter, appId, action);
        return await adapter.Inspect(appId, groupId, action, ct);
    }
    public async Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct)
    {
        var adapter = await RequireAdapter(appId, groupId, ct);
        RequireAction(adapter, appId, action);
        if (executionId == Guid.Empty) throw new ArgumentException("A new execution UUID is required.");
        return await adapter.Execute(appId, groupId, action, executionId, input, ct);
    }
    public async Task<PurchasedAppResult> GetExecution(Guid executionId, CancellationToken ct)
    {
        var caller = Caller();
        await RequireSession(caller.UserId, caller.SessionId, ct);
        var row = await db.ApplicationActionExecutions.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == caller.UserId && x.ExecutionId == executionId, ct)
            ?? throw new ArgumentException("Execution not found for this account.");
        var owners = registry.Adapters.Where(x => x.OwnsExecution(row.ActionName)).ToArray();
        if (owners.Length != 1) throw new InvalidOperationException("The adapter for this execution is missing or ambiguous.");
        return await owners[0].GetExecution(executionId, ct);
    }
    // Existing browser SSO and backchannel contracts remain compatible.
    public bool AuthenticateConnector(int appId, string provided) => maintenance.AuthenticateConnector(appId, provided);
    public Task<AppTicketIdentity?> ConsumeTicket(int appId, string raw, string purpose, CancellationToken ct, bool consume = true) =>
        maintenance.ConsumeTicket(appId, raw, purpose, ct, consume);
    private async Task<(SoftwareAppConnection Connection, IPurchasedAppActions Adapter)> OwnedConnection(Guid id, CancellationToken ct)
    {
        var caller = Caller();
        var row = await db.SoftwareAppConnections.SingleOrDefaultAsync(x => x.Id == id && x.UserId == caller.UserId, ct)
            ?? throw new UnauthorizedAccessException("Connection not found for this account.");
        var adapter = await RequireAdapter(row.SoftwareAppId, row.GroupId, ct);
        var access = await entitlements.Resolve(caller.UserId, row.SoftwareAppId, row.GroupId, ct);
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
