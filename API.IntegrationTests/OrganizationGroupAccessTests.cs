using API.Data;
using API.Models;
using API.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace API.IntegrationTests;

public sealed class OrganizationGroupAccessTests
{
    [Fact]
    public async Task Active_external_member_can_access_cross_tenant_group()
    {
        await using var db = CreateContext();
        var owner = User(10, 1, "owner@example.com");
        var externalMember = User(20, 2, "member@example.com");
        var outsider = User(30, 3, "outsider@example.com");
        var group = new OrganizationGroup
        {
            OrganizationGroupId = 100,
            TenantId = owner.TenantId,
            Name = "Developer Team",
            Privacy = "closed",
            CreatedByUserId = owner.UserId,
            OwnerUserId = owner.UserId,
            CreatedByUser = owner,
            IsActive = true,
            CreatedOn = DateTime.UtcNow
        };
        db.AddRange(owner, externalMember, outsider, group);
        db.OrganizationGroupMembers.Add(new OrganizationGroupMember
        {
            OrganizationGroupId = group.OrganizationGroupId,
            OrganizationGroup = group,
            TenantUserId = externalMember.UserId,
            TenantUser = externalMember,
            AddedByUserId = owner.UserId,
            AddedByUser = owner,
            IsExternal = true,
            IsActive = true,
            AddedOn = DateTime.UtcNow
        });
        await db.SaveChangesAsync();

        Assert.True(await OrganizationGroupAccess.CanAccessAsync(db, externalMember.UserId, group.OrganizationGroupId));
        Assert.Equal(group.OrganizationGroupId,
            (await OrganizationGroupAccess.ForUser(db, externalMember.UserId).SingleAsync()).OrganizationGroupId);
        Assert.False(await OrganizationGroupAccess.CanAccessAsync(db, outsider.UserId, group.OrganizationGroupId));
        Assert.False(await OrganizationGroupAccess.CanManageAsync(db, externalMember.UserId, group.OrganizationGroupId));
    }

    [Fact]
    public async Task Inactive_external_membership_does_not_grant_access()
    {
        await using var db = CreateContext();
        var owner = User(10, 1, "owner@example.com");
        var externalMember = User(20, 2, "member@example.com");
        var group = new OrganizationGroup
        {
            OrganizationGroupId = 100,
            TenantId = owner.TenantId,
            Name = "Developer Team",
            CreatedByUserId = owner.UserId,
            CreatedByUser = owner,
            IsActive = true,
            CreatedOn = DateTime.UtcNow
        };
        db.AddRange(owner, externalMember, group);
        db.OrganizationGroupMembers.Add(new OrganizationGroupMember
        {
            OrganizationGroupId = group.OrganizationGroupId,
            OrganizationGroup = group,
            TenantUserId = externalMember.UserId,
            TenantUser = externalMember,
            AddedByUserId = owner.UserId,
            AddedByUser = owner,
            IsExternal = true,
            IsActive = false,
            AddedOn = DateTime.UtcNow
        });
        await db.SaveChangesAsync();

        Assert.False(await OrganizationGroupAccess.CanAccessAsync(db, externalMember.UserId, group.OrganizationGroupId));
    }

    private static AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"organization-group-access-{Guid.NewGuid():N}")
            .Options;
        return new AppDbContext(options);
    }

    private static TenantUser User(long id, int tenantId, string email) => new()
    {
        UserId = id,
        TenantId = tenantId,
        FirstName = email.Split('@')[0],
        DisplayName = email.Split('@')[0],
        UserName = email,
        IsActive = true,
        CreatedOn = DateTime.UtcNow
    };
}
