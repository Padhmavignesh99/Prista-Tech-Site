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
    public async Task Legacy_mixed_plan_purchase_is_repaired_and_assigned_member_can_launch()
    {
        await using var db = CreateContext();
        SeedGroupLicense(db);
        await db.SaveChangesAsync();
        var groupPlan = await db.Subscriptions.SingleAsync();
        var purchasedOn = DateTime.UtcNow.AddMonths(-2);
        groupPlan.PaymentId = 900;
        groupPlan.DurationInMonths = 3;
        groupPlan.StartOn = purchasedOn.AddMonths(3);
        groupPlan.ExpiredOn = groupPlan.StartOn.AddMonths(3);
        db.Subscriptions.Add(new Subscription
        {
            SubscriptionId = 901, TenantId = 1, CreatedBy = 10, ProductId = 300,
            ProductPlanId = 500, PlanType = "Individual Plan", PaymentId = 900,
            RazorPayPaymentId = "pay_test", DurationInMonths = 3,
            StartOn = purchasedOn, ExpiredOn = groupPlan.StartOn, IsActive = true
        });
        db.Orders.Add(new Order
        {
            Id = 900, UserId = 10, PaymentStatus = PaymentStatus.Paid, Status = OrderStatus.Confirmed,
            Items = [new OrderItem { ProductId = 300, PlanType = "Individual Plan" },
                new OrderItem { ProductId = 300, PlanType = "Group Plan" }]
        });
        await db.SaveChangesAsync();
        var controller = CreateController(db, 20);
        Assert.Empty(ReadApps(await controller.GetGroupApps(100)));
        Assert.IsType<ForbidResult>((await controller.GetLaunchUrl(300, 100)).Result);

        var repair = new SubscriptionLicenseWindowRepair(db);
        Assert.Equal(1, await repair.Repair());
        Assert.Equal(purchasedOn, groupPlan.StartOn);
        Assert.Equal(purchasedOn.AddMonths(3), groupPlan.ExpiredOn);
        Assert.Equal(0, await repair.Repair());
        var app = Assert.Single(ReadApps(await controller.GetGroupApps(100)));
        Assert.Equal(groupPlan.ExpiredOn, app.LicenseEndOn);
        Assert.IsType<OkObjectResult>((await controller.GetLaunchUrl(300, 100)).Result);
    }

    [Fact]
    public async Task Scheduled_group_subscription_without_mixed_purchase_evidence_stays_unavailable()
    {
        await using var db = CreateContext();
        SeedGroupLicense(db);
        await db.SaveChangesAsync();
        var subscription = await db.Subscriptions.SingleAsync();
        subscription.StartOn = DateTime.UtcNow.AddDays(10);
        subscription.ExpiredOn = subscription.StartOn.AddMonths(12);
        await db.SaveChangesAsync();
        Assert.Equal(0, await new SubscriptionLicenseWindowRepair(db).Repair());
        var controller = CreateController(db, 20);
        Assert.Empty(ReadApps(await controller.GetGroupApps(100)));
        Assert.IsType<ForbidResult>((await controller.GetLaunchUrl(300, 100)).Result);
    }

    [Fact]
    public async Task Launch_without_group_uses_assigned_members_identity_and_rechecks_membership()
    {
        await using var db = CreateContext();
        SeedGroupLicense(db);
        await db.SaveChangesAsync();
        var controller = CreateController(db, userId: 20);

        var launch = await controller.GetLaunchUrl(300);
        var ok = Assert.IsType<OkObjectResult>(launch.Result);
        var payload = System.Text.Json.JsonSerializer.SerializeToElement(ok.Value);
        var destination = new Uri(payload.GetProperty("launchUrl").GetString()!);
        var ticket = destination.Fragment.Split("ticket=")[1];
        var sso = CreateSso(db, new HttpContextAccessor());
        var identity = await sso.ConsumeTicket(300, ticket, "sso", default);
        Assert.NotNull(identity);
        Assert.Equal(20, identity.UserId);
        Assert.Equal("assigned@example.com", identity.Email);
        Assert.Equal(100, identity.GroupId);
        Assert.Equal(10L, identity.OwnerId);
        Assert.NotNull(await sso.ValidateSession(300, identity.SessionGrant!, default));
        var connection = Assert.Single(await db.SoftwareAppConnections.ToListAsync());
        Assert.Equal(20, connection.UserId);
        Assert.Equal(2, connection.TenantId);
        Assert.Equal(100, connection.GroupId);
        var access = await new SoftwareEntitlementService(db).Resolve(20, 300, null);
        Assert.NotNull(access);
        Assert.Equal("assigned@example.com", access.Email);
        Assert.Equal("group:1:100", access.ContextKey);
        Assert.Equal(10L, access.OwnerId);

        var membership = await db.OrganizationGroupMembers.SingleAsync(x => x.TenantUserId == 20);
        membership.IsActive = false;
        await db.SaveChangesAsync();
        Assert.IsType<ForbidResult>((await controller.GetLaunchUrl(300)).Result);
        Assert.Null(await sso.ValidateSession(300, identity.SessionGrant!, default));
    }

    [Fact]
    public async Task Bulk_assignment_includes_external_member_without_employee_and_launches_as_that_member()
    {
        await using var db = CreateContext();
        SeedGroupLicense(db);
        await db.SaveChangesAsync();
        db.AssignLicenses.RemoveRange(db.AssignLicenses);
        await db.SaveChangesAsync();
        var controller = new OrganizationController(db, Moq.Mock.Of<IUserEmailService>(),
            Moq.Mock.Of<Microsoft.AspNetCore.SignalR.IHubContext<API.Hubs.WorkspaceChatHub>>());
        controller.ControllerContext = CreateController(db, 10).ControllerContext;
        var request = new API.DTOs.GroupLicenseAssignRequest { GroupId = 100, SubscriptionId = 400 };

        Assert.IsType<OkObjectResult>((await controller.AssignLicenseToGroup(request)).Result);
        var assignments = await db.AssignLicenses.OrderBy(x => x.TenantUserId).ToListAsync();
        Assert.Equal(new long[] { 20, 30 }, assignments.Select(x => x.TenantUserId));
        Assert.All(assignments, x => Assert.Equal(100, x.GroupId));
        Assert.Equal(6, (await db.Subscriptions.SingleAsync()).NoOfLicenses);
        Assert.IsType<OkObjectResult>((await CreateController(db, 20).GetLaunchUrl(300)).Result);

        await controller.AssignLicenseToGroup(request);
        Assert.Equal(2, await db.AssignLicenses.CountAsync());
        Assert.Equal(6, (await db.Subscriptions.SingleAsync()).NoOfLicenses);
    }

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
        var service = CreateSso(db, http);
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

    private static SoftwareSsoService CreateSso(AppDbContext db, IHttpContextAccessor http) =>
        new SoftwareSsoService(db, new SoftwareEntitlementService(db), Options.Create(new PurchasedAppOptions {
            Connectors = [new() { SoftwareAppId = 300, Enabled = true, SsoEnabled = true, ApiOrigin = "https://api.example.test",
                FrontendOrigin = "https://apps.example.test", SecretReference = "PurchasedAppSecrets:Maintenance" }]
        }), new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> {
            ["PurchasedAppSecrets:Maintenance"] = "Group-Test-Connector-Key-1234567890"
        }).Build(), http, new EphemeralDataProtectionProvider(), TimeProvider.System);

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
