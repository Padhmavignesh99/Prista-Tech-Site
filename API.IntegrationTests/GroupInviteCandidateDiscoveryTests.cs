using System.Collections;
using System.Security.Claims;
using API.Controllers;
using API.Data;
using API.DTOs;
using API.Hubs;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public class GroupInviteCandidateDiscoveryTests
{
    [Fact]
    public async Task Group_search_returns_regular_tenant_users_and_hides_only_MyAdmin_identities()
    {
        await using var db = CreateContext();
        db.TenantTypes.AddRange(
            new TenantType { TenantTypeId = 1, Code = "ADMIN", Name = "Admin", IsActive = true },
            new TenantType { TenantTypeId = 2, Code = "USER", Name = "User", IsActive = true });
        db.Tenants.AddRange(
            Tenant(1, 1, "MyAdmin"),
            Tenant(2, 2, "Priya User"),
            Tenant(3, 2, "Existing Member"));

        var owner = User(1, 1, "Group Owner", "owner@pristatech.com", isAdmin: true);
        var expected = User(2, 2, "Priya Vignesh", "priya@example.com");
        var adminRole = User(3, 2, "User Tenant Admin", "user-admin@example.com", isAdmin: true);
        // This guards the tenant boundary independently from IsAdmin. Legacy
        // MyAdmin rows can exist without the flag even though they are admin IDs.
        var myAdminIdentity = User(4, 1, "MyAdmin Operator", "operator@pristatech.com");
        var existingMember = User(5, 3, "Existing Member", "member@example.com");
        var blocked = User(6, 2, "Blocked User", "blocked@example.com");
        blocked.IsBlocked = true;
        var inactive = User(7, 2, "Inactive User", "inactive@example.com");
        inactive.IsActive = false;
        db.TenantUsers.AddRange(owner, expected, adminRole, myAdminIdentity, existingMember, blocked, inactive);

        var group = new OrganizationGroup
        {
            TenantId = owner.TenantId,
            Name = "Developer Team",
            Privacy = "closed",
            CreatedByUserId = owner.UserId,
            IsActive = true,
            CreatedOn = DateTime.UtcNow
        };
        group.Members.Add(new OrganizationGroupMember
        {
            TenantUserId = existingMember.UserId,
            AddedByUserId = owner.UserId,
            IsActive = true,
            AddedOn = DateTime.UtcNow
        });
        db.OrganizationGroups.Add(group);
        await db.SaveChangesAsync();

        var result = Assert.IsType<OkObjectResult>(await Controller(db, owner.UserId)
            .GetGroupInviteCandidates(group.OrganizationGroupId));
        var candidates = Assert.IsAssignableFrom<IEnumerable>(result.Value).Cast<object>().ToArray();
        Assert.Equal(2, candidates.Length);
        var expectedCandidate = Assert.Single(candidates, candidate => Property<string>(candidate, "id") == expected.UserId.ToString());
        Assert.Equal(expected.UserName, Property<string>(expectedCandidate, "email"));
        Assert.Equal(expected.DisplayName, Property<string>(expectedCandidate, "fullName"));
        Assert.Equal(["User"], Property<string[]>(expectedCandidate, "roles"));

        var regularTenantAdmin = Assert.Single(candidates, candidate => Property<string>(candidate, "id") == adminRole.UserId.ToString());
        Assert.Equal(["Admin"], Property<string[]>(regularTenantAdmin, "roles"));

        var inviteResult = await Controller(db, owner.UserId).CreateGroupInvite(group.OrganizationGroupId, new CreateGroupInviteRequest
        {
            TenantUserId = expected.UserId,
            Email = expected.UserName
        });
        var invite = Assert.IsType<GroupInviteDto>(Assert.IsType<OkObjectResult>(inviteResult.Result).Value);
        Assert.Equal(expected.UserName, invite.Email);
        Assert.Equal(expected.UserName, Assert.Single(db.UserInvites).Email);
    }

    [Fact]
    public async Task Invite_submission_rejects_a_MyAdmin_tenant_user_even_when_the_admin_flag_is_false()
    {
        await using var db = CreateContext();
        db.TenantTypes.Add(new TenantType { TenantTypeId = 1, Code = "ADMIN", Name = "Admin", IsActive = true });
        db.Tenants.Add(Tenant(1, 1, "MyAdmin"));
        var owner = User(1, 1, "Group Owner", "owner@pristatech.com", isAdmin: true);
        var hiddenAdminIdentity = User(2, 1, "MyAdmin Operator", "operator@pristatech.com");
        db.TenantUsers.AddRange(owner, hiddenAdminIdentity);
        var group = new OrganizationGroup
        {
            TenantId = owner.TenantId,
            Name = "Developer Team",
            Privacy = "closed",
            CreatedByUserId = owner.UserId,
            IsActive = true,
            CreatedOn = DateTime.UtcNow
        };
        db.OrganizationGroups.Add(group);
        await db.SaveChangesAsync();

        var result = await Controller(db, owner.UserId).CreateGroupInvite(group.OrganizationGroupId, new CreateGroupInviteRequest
        {
            TenantUserId = hiddenAdminIdentity.UserId,
            Email = hiddenAdminIdentity.UserName
        });

        var rejected = Assert.IsType<BadRequestObjectResult>(result.Result);
        Assert.Equal("MyAdmin accounts cannot be invited to group chat.", rejected.Value);
        Assert.Empty(db.UserInvites);
    }

    private static T Property<T>(object value, string name) =>
        Assert.IsType<T>(value.GetType().GetProperty(name)!.GetValue(value));

    private static AppDbContext CreateContext() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase($"group-invite-candidates-{Guid.NewGuid():N}").Options);

    private static Tenant Tenant(int id, int tenantTypeId, string name) => new()
    {
        TenantId = id,
        TenantTypeId = tenantTypeId,
        TenantGuid = Guid.NewGuid(),
        ContactName = name,
        Email = $"tenant-{id}@example.com",
        CountryId = 1,
        Dbserver = "localhost",
        Dbname = "test",
        Dbusername = "test",
        Dbpassword = "test",
        IsActive = true,
        Name = name,
        Slug = $"tenant-{id}"
    };

    private static TenantUser User(long id, int tenantId, string name, string email, bool isAdmin = false) => new()
    {
        UserId = id,
        TenantId = tenantId,
        FirstName = name.Split(' ')[0],
        LastName = name.Contains(' ') ? name[(name.IndexOf(' ') + 1)..] : null,
        DisplayName = name,
        UserName = email,
        IsAdmin = isAdmin,
        IsActive = true,
        CreatedOn = DateTime.UtcNow
    };

    private static OrganizationController Controller(AppDbContext db, long userId)
    {
        var controller = new OrganizationController(db, Mock.Of<IUserEmailService>(), Mock.Of<IHubContext<WorkspaceChatHub>>());
        var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, userId.ToString())], "test");
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(identity) }
        };
        return controller;
    }
}
