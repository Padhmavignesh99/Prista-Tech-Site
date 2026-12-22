using API.Data;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

public sealed record SoftwareEntitlement(int SoftwareAppId, long UserId, int TenantId, int LicenseTenantId,
    int? GroupId, string Email, string FullName, long? OwnerId = null)
{
    public string ContextKey => GroupId.HasValue ? $"group:{LicenseTenantId}:{GroupId}" : $"personal:{TenantId}:{UserId}";
}

/// <summary>The same current license check is used by launch, MCP and SSO ticket consumption.</summary>
public sealed class SoftwareEntitlementService(API.Data.AppDbContext db)
{
    public async Task<SoftwareEntitlement?> Resolve(long userId, int softwareAppId, int? groupId, CancellationToken ct = default, bool allowGroupFallback = true)
    {
        var user = await db.TenantUsers.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == userId &&
            x.IsActive == true && !x.IsBlocked && x.DeletedAtUtc == null, ct);
        if (user is null || softwareAppId <= 0 || (groupId.HasValue && groupId.Value <= 0)) return null;
        if (!await db.Products.AnyAsync(x => x.ProductId == softwareAppId && x.IsActive != false &&
            (x.IsApp == true || (x.ProductCategory.Type ?? "").ToLower() == "software"), ct)) return null;
        var now = DateTime.UtcNow;
        var subscriptions = db.Subscriptions.Where(x => x.ProductId == softwareAppId && x.IsActive != false &&
            !x.IsExpired && x.StartOn <= now && x.ExpiredOn > now);
        var assignments = db.AssignLicenses.Where(x => x.IsActive != false && x.TenantUserId == userId &&
            subscriptions.Any(s => s.SubscriptionId == x.SubscriptionId));
        int licenseTenant;
        long? ownerId = null;
        if (groupId.HasValue)
        {
            var group = await db.OrganizationGroups.AsNoTracking().SingleOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.IsActive != false, ct);
            if (group is null) return null;
            if (group.CreatedByUserId != userId && group.OwnerUserId != userId &&
                !await db.OrganizationGroupMembers.AnyAsync(x => x.OrganizationGroupId == groupId && x.TenantUserId == userId && x.IsActive != false, ct)) return null;
            if (!await assignments.AnyAsync(x => x.GroupId == groupId && x.Subscription.TenantId == group.TenantId, ct)) return null;
            licenseTenant = group.TenantId;
            ownerId = group.OwnerUserId ?? group.CreatedByUserId;
        }
        else
        {
            var assigned = await assignments.Where(x => x.GroupId == null).Select(x => (int?)x.Subscription.TenantId).FirstOrDefaultAsync(ct);
            var owned = subscriptions.Where(x => x.TenantId == user.TenantId && x.CreatedBy == userId && !(x.PlanType ?? "").ToLower().Contains("group"));
            var installed = db.UserApplications.Where(x => x.UserId == userId && x.TenantId == user.TenantId &&
                x.ProductId == softwareAppId && x.IsActive && x.Subscription != null &&
                subscriptions.Any(s => s.SubscriptionId == x.SubscriptionId) && !(x.Subscription.PlanType ?? "").ToLower().Contains("group"));
            if (assigned is null && !await owned.AnyAsync(ct) && !await installed.AnyAsync(ct))
            {
                if (!allowGroupFallback) return null;
                // My Apps can launch an assignment without an explicit group.
                // Recheck membership and the license in each candidate context.
                var assignedGroupIds = await assignments.Where(x => x.GroupId != null)
                    .Select(x => x.GroupId!.Value).Distinct().OrderBy(x => x).ToListAsync(ct);
                foreach (var assignedGroupId in assignedGroupIds)
                {
                    var groupAccess = await Resolve(userId, softwareAppId, assignedGroupId, ct);
                    if (groupAccess is not null) return groupAccess;
                }
                return null;
            }
            licenseTenant = assigned ?? user.TenantId;
        }
        return new(softwareAppId, userId, user.TenantId, licenseTenant, groupId, user.UserName.Trim().ToLowerInvariant(), user.DisplayName, ownerId);
    }
}
