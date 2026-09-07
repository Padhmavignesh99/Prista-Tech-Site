using API.Data;
using API.Models;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

/// <summary>
/// Centralizes group authorization. Group membership is intentionally allowed
/// across tenant boundaries because accepted invitees keep their own tenant.
/// </summary>
public static class OrganizationGroupAccess
{
    public static IQueryable<OrganizationGroup> ForUser(AppDbContext db, long userId) =>
        db.OrganizationGroups.AsNoTracking().Where(group =>
            group.IsActive != false &&
            (group.CreatedByUserId == userId ||
             group.OwnerUserId == userId ||
             db.OrganizationGroupMembers.Any(member =>
                 member.OrganizationGroupId == group.OrganizationGroupId &&
                 member.TenantUserId == userId &&
                 member.IsActive != false)));

    public static Task<bool> CanAccessAsync(
        AppDbContext db,
        long userId,
        int groupId,
        CancellationToken cancellationToken = default) =>
        ForUser(db, userId).AnyAsync(
            group => group.OrganizationGroupId == groupId,
            cancellationToken);

    public static Task<bool> CanManageAsync(
        AppDbContext db,
        long userId,
        int groupId,
        CancellationToken cancellationToken = default) =>
        db.OrganizationGroups.AsNoTracking().AnyAsync(group =>
            group.OrganizationGroupId == groupId &&
            group.IsActive != false &&
            (group.CreatedByUserId == userId ||
             group.OwnerUserId == userId ||
             db.OrganizationGroupMembers.Any(member =>
                 member.OrganizationGroupId == group.OrganizationGroupId &&
                 member.TenantUserId == userId &&
                 member.IsAdmin &&
                 member.IsActive != false)),
            cancellationToken);
}
