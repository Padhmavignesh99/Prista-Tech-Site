using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using API.Data;
using API.Models;
using API.Presentation.Mcp;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Services;

/// <summary>Shared browser identity handoff, independent of an app's task capabilities.</summary>
public sealed class SoftwareSsoService(AppDbContext db, SoftwareEntitlementService entitlements,
    IOptions<PurchasedAppOptions> options, IConfiguration configuration, IHttpContextAccessor accessor,
    IDataProtectionProvider protection, TimeProvider clock)
{
    private readonly IDataProtector grants = protection.CreateProtector("PristaTech.AppSso.Session.v1");
    private sealed record SessionGrant(int AppId, long UserId, long SessionId, int TenantId,
        int? GroupId, string ContextKey, DateTimeOffset ExpiresAt);

    public bool UsesSso(int appId) => options.Value.Connectors.Any(x => x.SoftwareAppId == appId && x.SsoEnabled);

    public PurchasedAppConnectorOptions Connector(int appId, bool requireSso = false)
    {
        var matches = options.Value.Connectors.Where(x => x.SoftwareAppId == appId).ToArray();
        if (matches.Length != 1 || !matches[0].Enabled || requireSso && !matches[0].SsoEnabled)
            throw new InvalidOperationException("Single sign-on is not configured for this application.");
        var connector = matches[0];
        _ = PurchasedAppOptions.Origin(connector.ApiOrigin);
        _ = PurchasedAppOptions.Origin(connector.FrontendOrigin);
        if (string.IsNullOrWhiteSpace(options.Value.Issuer) || Secret(connector).Length < 32)
            throw new InvalidOperationException("The app connector credential or issuer is not configured.");
        return connector;
    }

    private string Secret(PurchasedAppConnectorOptions connector) => configuration[connector.SecretReference] ?? "";
    public bool AuthenticateConnector(int appId, string provided)
    {
        try
        {
            var expected = Encoding.UTF8.GetBytes(Secret(Connector(appId)));
            var actual = Encoding.UTF8.GetBytes(provided);
            return actual.Length == expected.Length && CryptographicOperations.FixedTimeEquals(actual, expected);
        }
        catch (InvalidOperationException) { return false; }
    }

    public (long UserId, long SessionId) Caller()
    {
        var user = accessor.HttpContext?.User;
        if (user?.Identity?.IsAuthenticated != true ||
            !long.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub"), out var id) ||
            !long.TryParse(user.FindFirstValue("sessionId"), out var session)) throw new UnauthorizedAccessException();
        return (id, session);
    }

    public Task<bool> ActiveSession(long userId, long sessionId, CancellationToken ct) =>
        db.LoginActivities.AsNoTracking().AnyAsync(x => x.LoginActivityId == sessionId && x.UserId == userId &&
            !x.IsRevoked && x.User.IsActive == true && !x.User.IsBlocked && x.User.DeletedAtUtc == null, ct);

    public async Task<SoftwareAppConnection> Connection(SoftwareEntitlement access, CancellationToken ct)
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
            return await db.SoftwareAppConnections.SingleAsync(x => x.TenantId == access.TenantId &&
                x.UserId == access.UserId && x.SoftwareAppId == access.SoftwareAppId && x.ContextKey == access.ContextKey, ct);
        }
    }

    public async Task<string> Ticket(SoftwareAppConnection row, Guid executionId, string purpose, CancellationToken ct)
    {
        var caller = Caller();
        if (row.UserId != caller.UserId || !await ActiveSession(caller.UserId, caller.SessionId, ct)) throw new UnauthorizedAccessException();
        var raw = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        db.SoftwareAppConnectionTickets.Add(new() { TokenHash = Hash(raw), ConnectionId = row.Id,
            LoginSessionId = caller.SessionId, ExecutionId = executionId, Purpose = purpose,
            ExpiresAtUtc = clock.GetUtcNow().UtcDateTime.AddMinutes(5) });
        await db.SaveChangesAsync(ct);
        return raw;
    }

    public async Task<string> Launch(int appId, int? groupId, CancellationToken ct)
    {
        var caller = Caller();
        if (!await ActiveSession(caller.UserId, caller.SessionId, ct)) throw new UnauthorizedAccessException();
        var access = await entitlements.Resolve(caller.UserId, appId, groupId, ct) ?? throw new UnauthorizedAccessException();
        var connector = Connector(appId, requireSso: true);
        var row = await Connection(access, ct);
        var ticket = await Ticket(row, Guid.NewGuid(), "sso", ct);
        return new Uri(PurchasedAppOptions.Origin(connector.FrontendOrigin), "prista/connect") +
            "#purpose=sso&ticket=" + Uri.EscapeDataString(ticket);
    }

    public async Task<AppTicketIdentity?> ConsumeTicket(int appId, string raw, string purpose, CancellationToken ct, bool consume = true)
    {
        if (raw.Length != 64 || purpose is not ("ensure_account" or "link" or "sso" or "status") || !consume && purpose != "link") return null;
        var hash = Hash(raw);
        var ticket = await db.SoftwareAppConnectionTickets.SingleOrDefaultAsync(x => x.TokenHash == hash && x.Purpose == purpose, ct);
        var now = clock.GetUtcNow();
        if (ticket is null || ticket.ConsumedAtUtc is not null || ticket.ExpiresAtUtc <= now.UtcDateTime) return null;
        var row = await db.SoftwareAppConnections.SingleOrDefaultAsync(x => x.Id == ticket.ConnectionId && x.SoftwareAppId == appId, ct);
        if (row is null || !await ActiveSession(row.UserId, ticket.LoginSessionId, ct)) return null;
        var access = await entitlements.Resolve(row.UserId, appId, row.GroupId, ct);
        if (access is null || access.TenantId != row.TenantId || access.ContextKey != row.ContextKey) return null;
        if (consume)
        {
            ticket.ConsumedAtUtc = now.UtcDateTime;
            try { await db.SaveChangesAsync(ct); }
            catch (DbUpdateConcurrencyException) { return null; }
        }
        var grant = consume && purpose is "sso" or "link"
            ? grants.Protect(JsonSerializer.Serialize(new SessionGrant(appId, row.UserId, ticket.LoginSessionId,
                access.TenantId, row.GroupId, access.ContextKey, now.AddHours(8)))) : null;
        return new(options.Value.Issuer, access.UserId, access.TenantId, appId, row.GroupId, access.ContextKey,
            access.Email, access.FullName, ticket.ExecutionId, ticket.Purpose, grant);
    }

    public async Task<AppSessionIdentity?> ValidateSession(int appId, string raw, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(raw) || raw.Length > 8192) return null;
        SessionGrant? grant;
        try { grant = JsonSerializer.Deserialize<SessionGrant>(grants.Unprotect(raw)); }
        catch (Exception e) when (e is CryptographicException or JsonException or ArgumentException) { return null; }
        if (grant is null || grant.AppId != appId || grant.ExpiresAt <= clock.GetUtcNow() ||
            !await ActiveSession(grant.UserId, grant.SessionId, ct)) return null;
        var access = await entitlements.Resolve(grant.UserId, appId, grant.GroupId, ct);
        return access is null || access.TenantId != grant.TenantId || access.ContextKey != grant.ContextKey ? null
            : new(options.Value.Issuer, access.UserId, access.TenantId, appId, access.GroupId, access.ContextKey, grant.ExpiresAt);
    }

    private static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}

public sealed record AppSessionIdentity(string Issuer, long UserId, int TenantId, int SoftwareAppId,
    int? GroupId, string ContextKey, DateTimeOffset ExpiresAt);

public sealed record AppTicketIdentity(string Issuer, long UserId, int TenantId, int SoftwareAppId, int? GroupId,
    string ContextKey, string Email, string FullName, Guid ExecutionId, string Purpose, string? SessionGrant = null);
