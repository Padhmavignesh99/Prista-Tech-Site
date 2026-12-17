using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;

namespace Prista.Sso.SampleApp;

public sealed class DestinationSessions(DestinationDatabase db, IHttpContextAccessor accessor) : IPristaSsoSessionIssuer, IPristaSsoSessionResolver
{
    public async Task<object> Issue(PristaTicketIdentity identity, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        // Email is profile information, never the identity lookup or an automatic legacy-account link.
        var user = await db.Users.SingleOrDefaultAsync(x => x.Issuer == identity.Issuer && x.Subject == identity.UserId, ct);
        if (user is null)
        {
            user = new() { Issuer = identity.Issuer, Subject = identity.UserId };
            db.Users.Add(user);
        }
        user.CentralTenantId = identity.TenantId; user.Email = identity.Email; user.Name = identity.FullName;
        var membership = await db.Memberships.SingleOrDefaultAsync(x => x.UserId == user.Id && x.SoftwareAppId == identity.SoftwareAppId && x.ContextKey == identity.ContextKey, ct);
        if (membership is null)
        {
            membership = new() { UserId = user.Id, SoftwareAppId = identity.SoftwareAppId, GroupId = identity.GroupId, ContextKey = identity.ContextKey };
            db.Memberships.Add(membership);
        }
        if (!membership.IsActive) throw new UnauthorizedAccessException();
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        var principal = new ClaimsPrincipal(new ClaimsIdentity(new[] {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()), new Claim("prista_membership", membership.Id.ToString()),
            new Claim("prista_grant", identity.SessionGrant!), new Claim(ClaimTypes.Role, "User")
        }, "app"));
        await accessor.HttpContext!.SignInAsync("app", principal, new AuthenticationProperties {
            IsPersistent = false, AllowRefresh = false, ExpiresUtc = DateTimeOffset.UtcNow.AddHours(8)
        });
        return new { localUserId = user.Id, membershipId = membership.Id };
    }
    public bool IsSsoSession(ClaimsPrincipal principal) => principal.HasClaim(c => c.Type == "prista_membership");
    public async Task<PristaSessionBinding?> Resolve(ClaimsPrincipal principal, CancellationToken ct)
    {
        if (!Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) ||
            !Guid.TryParse(principal.FindFirstValue("prista_membership"), out var membershipId)) return null;
        var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(x => x.Id == userId, ct);
        var membership = await db.Memberships.AsNoTracking().SingleOrDefaultAsync(x => x.Id == membershipId && x.UserId == userId && x.IsActive, ct);
        return user is null || membership is null ? null : new(user.Issuer, user.Subject, user.CentralTenantId, membership.SoftwareAppId,
            membership.GroupId, membership.ContextKey, principal.FindFirstValue("prista_grant") ?? "");
    }
}
