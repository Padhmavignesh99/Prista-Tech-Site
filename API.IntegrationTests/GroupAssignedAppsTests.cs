using API.Controllers;
using API.Presentation.Mcp;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Options;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Xunit;

namespace API.IntegrationTests;

public sealed class GroupAssignedAppsTests
{
    [Fact]
    public async Task Cross_tenant_assigned_member_can_list_and_launch_group_app()
    {
        await using var db = CreateContext();
        SeedGroupLicense(db);
        await db.SaveChangesAsync();

        var controller = CreateController(db, userId: 20);

        var listResult = await controller.GetGroupApps(groupId: 100);
        var apps = ReadApps(listResult);
        var app = Assert.Single(apps);
        Assert.Equal(300, app.SoftwareAppId);
        Assert.Equal("SPC", app.Name);
        Assert.Equal("Group Plan", app.PlanType);

        var launchResult = await controller.GetLaunchUrl(softwareAppId: 300, groupId: 100);
        Assert.IsType<OkObjectResult>(launchResult.Result);
        var connection = Assert.Single(await db.SoftwareAppConnections.ToListAsync());
        Assert.Equal(20, connection.UserId);
        Assert.Equal(100, connection.GroupId);
        Assert.Equal("group:1:100", connection.ContextKey);
    }

    [Fact]
    public async Task Unassigned_group_member_cannot_see_or_launch_group_app()
    {
        await using var db = CreateContext();
        SeedGroupLicense(db);
        await db.SaveChangesAsync();

        var controller = CreateController(db, userId: 30);

        var listResult = await controller.GetGroupApps(groupId: 100);
        var apps = ReadApps(listResult);
        Assert.Empty(apps);

        var launchResult = await controller.GetLaunchUrl(softwareAppId: 300, groupId: 100);
        Assert.IsType<ForbidResult>(launchResult.Result);
    }

    [Fact]
    public async Task Expired_assignment_is_hidden_and_cannot_launch()
    {
        await using var db = CreateContext();
        SeedGroupLicense(db, expired: true);
        await db.SaveChangesAsync();

        var controller = CreateController(db, userId: 20);

        var listResult = await controller.GetGroupApps(groupId: 100);
        Assert.Empty(ReadApps(listResult));

        var launchResult = await controller.GetLaunchUrl(softwareAppId: 300, groupId: 100);
        Assert.IsType<ForbidResult>(launchResult.Result);
    }

    private static AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"group-assigned-apps-{Guid.NewGuid():N}")
            .Options;
        return new AppDbContext(options);
    }

    private static List<API.DTOs.SoftwareAppDto> ReadApps(
        ActionResult<List<API.DTOs.SoftwareAppDto>> result)
    {
        var ok = Assert.IsType<OkObjectResult>(result.Result);
        return Assert.IsType<List<API.DTOs.SoftwareAppDto>>(ok.Value);
    }

    private static SoftwareAppsController CreateController(AppDbContext db, long userId)
    {
        var http = new HttpContextAccessor();
        var service = new SoftwareSsoService(db, new SoftwareEntitlementService(db), Options.Create(new PurchasedAppOptions {
            Connectors = [new() { SoftwareAppId = 300, Enabled = true, SsoEnabled = true, FrontendOrigin = "https://apps.example.test" }]
        }), new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> {
            ["PurchasedAppSecrets:Maintenance"] = "Group-Test-Connector-Key-1234567890"
        }).Build(), http, new EphemeralDataProtectionProvider(), TimeProvider.System);
        var controller = new SoftwareAppsController(db, new StubTokenService(), sso: service);
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(new ClaimsIdentity(
                [new Claim(ClaimTypes.NameIdentifier, userId.ToString()), new Claim("sessionId", "1")],
                authenticationType: "test"))
            }
        };
        http.HttpContext = controller.HttpContext;
        return controller;
    }

    private static void SeedGroupLicense(AppDbContext db, bool expired = false)
    {
        var owner = User(10, tenantId: 1, "owner@example.com");
        var assignedMember = User(20, tenantId: 2, "assigned@example.com");
        var unassignedMember = User(30, tenantId: 3, "unassigned@example.com");
        var group = new OrganizationGroup
        {
            OrganizationGroupId = 100,
            TenantId = 1,
            Name = "Developer Team",
            CreatedByUserId = owner.UserId,
            OwnerUserId = owner.UserId,
            CreatedByUser = owner,
            IsActive = true,
            CreatedOn = DateTime.UtcNow
        };
        var category = new ProductCategory
        {
            ProductCategoryId = 200,
            Title = "Software",
            Type = "Software",
            IsActive = true
        };
        var product = new Product
        {
            ProductId = 300,
            ProductCategoryId = category.ProductCategoryId,
            ProductCategory = category,
            Title = "SPC",
            Whatisit = "Statistical process control",
            KeyFeatures = "Control charts",
            Whereisused = "Manufacturing",
            SiteUrl = "https://apps.example.test/spc",
            IsApp = true,
            IsActive = true
        };
        var productPlan = new ProductPlan
        {
            ProductPlanId = 500,
            ProductId = product.ProductId,
            Product = product,
            PlanType = "Group",
            DurationInMonths = 12,
            NoOfLicensesAssigned = 10,
            Price = 1000,
            IsActive = true
        };
        var subscription = new Subscription
        {
            SubscriptionId = 400,
            TenantId = group.TenantId,
            ProductId = product.ProductId,
            Product = product,
            ProductPlanId = productPlan.ProductPlanId,
            ProductPlan = productPlan,
            PlanType = "Group Plan",
            RazorPayPaymentId = "pay_test",
            NoOfLicenses = 8,
            DurationInMonths = 12,
            StartOn = DateTime.UtcNow.AddDays(-1),
            ExpiredOn = expired ? DateTime.UtcNow.AddMinutes(-1) : DateTime.UtcNow.AddMonths(1),
            IsExpired = expired,
            IsActive = true,
            CreatedBy = owner.UserId
        };

        db.AddRange(owner, assignedMember, unassignedMember, group, category, product, productPlan, subscription);
        db.LoginActivities.Add(new LoginActivity { LoginActivityId = 1, User = assignedMember });
        db.OrganizationGroupMembers.AddRange(
            Membership(group, assignedMember, owner),
            Membership(group, unassignedMember, owner));
        db.AssignLicenses.Add(new AssignLicense
        {
            AssignLicenseId = 600,
            TenantUserId = assignedMember.UserId,
            TenantUser = assignedMember,
            SubscriptionId = subscription.SubscriptionId,
            Subscription = subscription,
            GroupId = group.OrganizationGroupId,
            IsActive = true,
            AssignedOn = DateTime.UtcNow
        });
    }

    private static TenantUser User(long userId, int tenantId, string email) => new()
    {
        UserId = userId,
        TenantId = tenantId,
        FirstName = email.Split('@')[0],
        DisplayName = email.Split('@')[0],
        UserName = email,
        IsActive = true,
        CreatedOn = DateTime.UtcNow
    };

    private static OrganizationGroupMember Membership(
        OrganizationGroup group,
        TenantUser member,
        TenantUser owner) => new()
    {
        OrganizationGroupId = group.OrganizationGroupId,
        OrganizationGroup = group,
        TenantUserId = member.UserId,
        TenantUser = member,
        AddedByUserId = owner.UserId,
        AddedByUser = owner,
        IsExternal = member.TenantId != group.TenantId,
        IsActive = true,
        AddedOn = DateTime.UtcNow
    };

    private sealed class StubTokenService : ITokenService
    {
        public string CreateToken(TenantUser user, IEnumerable<string> roles, long sessionId) => "test-token";

        public string CreateSoftwareLaunchToken(
            TenantUser user,
            int softwareAppId,
            string launchUrl,
            TimeSpan validFor,
            int? groupId = null) => "test-launch-token";

        public ClaimsPrincipal? ValidateSoftwareLaunchToken(string token) =>
            new(new ClaimsIdentity([new Claim(JwtRegisteredClaimNames.Sub, "20")], "test"));
    }
}
