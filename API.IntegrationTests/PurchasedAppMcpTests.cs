using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using API.Data;
using API.Models;
using API.Presentation.Mcp;
using API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Fact]
    public void Runtime_credential_refresh_preserves_the_opaque_token_and_revokes_a_different_login()
    {
        var credentials = new McpRuntimeCredentials(TimeProvider.System);
        var access = new HarnessAccess(new(2, 2), 22, DateTime.UtcNow.AddMinutes(1), "stable-runtime");
        var first = credentials.Issue(access, "first-access-token");
        var refreshed = credentials.Issue(access with { ExpiresAtUtc = DateTime.UtcNow.AddHours(1) }, "renewed-access-token");
        Assert.Equal(first, refreshed);
        Assert.Equal("renewed-access-token", credentials.Resolve(first)!.AccessToken);
        var otherLogin = credentials.Issue(access with { LoginSessionId = 23 }, "different-login-token");
        Assert.NotEqual(first, otherLogin);
        Assert.Null(credentials.Resolve(first));
        var unrelated = credentials.Issue(access with { RuntimeId = "another-runtime", LoginSessionId = 24 }, "unrelated-session-token");
        credentials.RevokeSession(23);
        Assert.Null(credentials.Resolve(otherLogin));
        Assert.NotNull(credentials.Resolve(unrelated));
        credentials.RevokeRuntime(access.RuntimeId);
        Assert.Null(credentials.Resolve(otherLogin));
    }

    [Fact]
    public async Task Purchased_app_account_setup_uses_owned_tickets_and_is_not_dispatched_twice()
    {
        var maintenance = new FakeMaintenanceHandler();
        await using var host = await Host.Start(purchasedHandler: maintenance);
        await LicenseMaintenance(host);
        var apps = await host.Tool("list_purchased_apps", new { });
        Assert.Contains("Maintance", apps.ToJsonString());
        Assert.False(await host.ToolFailed("inspect_app_action", new { softwareAppId = 5, actionName = "ensure_account" }));
        var execution = Guid.NewGuid();
        var args = new { softwareAppId = 5, actionName = "ensure_account", executionId = execution, input = new { } };
        var first = await host.Tool("execute_app_action", args);
        Assert.Equal("completed", first["status"]!.GetValue<string>());
        Assert.Contains("/software-connections/", first["connectUrl"]!.GetValue<string>());
        var replay = await host.Tool("execute_app_action", args);
        Assert.Equal(first.ToJsonString(), replay.ToJsonString());
        Assert.Equal(1, maintenance.EnsureCalls);
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal("connected", (await db.SoftwareAppConnections.SingleAsync()).State);
        using var foreign = new HttpRequestMessage(HttpMethod.Get, $"/api/software-app-connections/{(await db.SoftwareAppConnections.SingleAsync()).Id}");
        foreign.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", host.AdminToken);
        Assert.Equal(HttpStatusCode.Forbidden, (await host.Client.SendAsync(foreign)).StatusCode);
        Assert.True((await db.SoftwareAppConnectionTickets.SingleAsync()).ConsumedAtUtc.HasValue);
        Assert.DoesNotContain(maintenance.LastTicket!, await db.ApplicationActionExecutions.Select(x => x.ResultJson).SingleAsync());
        Assert.DoesNotContain(host.UserToken, first.ToJsonString());
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "convert_pdf", executionId = Guid.NewGuid(), input = new { } }));
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "ensure_account", executionId = Guid.NewGuid(), input = new { password = "not-accepted" } }));
        Assert.Equal(1, maintenance.EnsureCalls);
    }

    [Fact]
    public async Task Indeterminate_account_setup_recovers_the_app_receipt_without_repeating_the_write()
    {
        var maintenance = new FakeMaintenanceHandler { LoseEnsureResponse = true };
        await using var host = await Host.Start(purchasedHandler: maintenance);
        await LicenseMaintenance(host);
        var execution = Guid.NewGuid();
        var args = new { softwareAppId = 5, actionName = "ensure_account", executionId = execution, input = new { } };
        var first = await host.Tool("execute_app_action", args);
        Assert.Equal("indeterminate", first["status"]!.GetValue<string>());
        var recovered = await host.Tool("get_app_execution", new { executionId = execution });
        Assert.Equal("completed", recovered["status"]!.GetValue<string>());
        var replay = await host.Tool("execute_app_action", args);
        Assert.Equal("completed", replay["status"]!.GetValue<string>());
        Assert.Equal(1, maintenance.EnsureCalls);
    }

    [Fact]
    public async Task Unpurchased_expired_and_revoked_sessions_cannot_consume_connection_tickets()
    {
        await using var host = await Host.Start(purchasedHandler: new FakeMaintenanceHandler());
        Assert.True(await host.ToolFailed("inspect_app_action", new { softwareAppId = 5, actionName = "ensure_account" }));
        await LicenseMaintenance(host);
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var connection = new SoftwareAppConnection { TenantId = 2, UserId = 2, SoftwareAppId = 5, ContextKey = "personal:2:2" };
        var raw = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var ticket = new SoftwareAppConnectionTicket { ConnectionId = connection.Id, TokenHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw))),
            ExecutionId = Guid.NewGuid(), LoginSessionId = 22, Purpose = "sso", ExpiresAtUtc = DateTime.UtcNow.AddMinutes(5) };
        db.SoftwareAppConnections.Add(connection); db.SoftwareAppConnectionTickets.Add(ticket); await db.SaveChangesAsync();
        var apps = scope.ServiceProvider.GetRequiredService<PurchasedAppService>();
        Assert.Null(await apps.ConsumeTicket(5, raw, "link", default));
        Assert.Null(await apps.ConsumeTicket(6, raw, "sso", default));
        ticket.ExpiresAtUtc = DateTime.UtcNow.AddMinutes(-1); await db.SaveChangesAsync();
        Assert.Null(await apps.ConsumeTicket(5, raw, "sso", default));
        ticket.ExpiresAtUtc = DateTime.UtcNow.AddMinutes(5); await db.SaveChangesAsync();
        (await db.Subscriptions.SingleAsync()).ExpiredOn = DateTime.UtcNow.AddDays(-1); await db.SaveChangesAsync();
        Assert.Null(await apps.ConsumeTicket(5, raw, "sso", default));
        (await db.Subscriptions.SingleAsync()).ExpiredOn = DateTime.UtcNow.AddDays(1);
        (await db.LoginActivities.SingleAsync(x => x.LoginActivityId == 22)).IsRevoked = true; await db.SaveChangesAsync();
        Assert.Null(await apps.ConsumeTicket(5, raw, "sso", default));
        (await db.LoginActivities.SingleAsync(x => x.LoginActivityId == 22)).IsRevoked = false; await db.SaveChangesAsync();
        var identity = await apps.ConsumeTicket(5, raw, "sso", default);
        Assert.Equal(2, identity!.UserId);
        Assert.Null(await apps.ConsumeTicket(5, raw, "sso", default));
        Assert.False(apps.AuthenticateConnector(5, "wrong-key"));
    }

    [Fact]
    public async Task A_lost_existing_account_response_recovers_a_verified_link_without_dispatching_again()
    {
        var maintenance = new FakeMaintenanceHandler { LoseEnsureResponse = true, Outcome = "requires_link" };
        await using var host = await Host.Start(purchasedHandler: maintenance);
        await LicenseMaintenance(host);
        var execution = Guid.NewGuid();
        var first = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "ensure_account", executionId = execution, input = new { } });
        Assert.Equal("indeterminate", first["status"]!.GetValue<string>());
        var recovered = await host.Tool("get_app_execution", new { executionId = execution });
        Assert.Equal("requires_user_action", recovered["status"]!.GetValue<string>());
        Assert.Contains("/software-connections/", recovered["connectUrl"]!.GetValue<string>());
        Assert.Equal(1, maintenance.EnsureCalls);
    }

    [Fact]
    public async Task Harness_confirms_a_user_approved_account_link_by_reading_status_without_creating_again()
    {
        var maintenance = new FakeMaintenanceHandler { Outcome = "requires_link" };
        await using var host = await Host.Start(purchasedHandler: maintenance);
        await LicenseMaintenance(host);
        var execution = Guid.NewGuid();
        var args = new { softwareAppId = 5, actionName = "ensure_account", executionId = execution, input = new { } };
        var first = await host.Tool("execute_app_action", args);
        Assert.Equal("requires_user_action", first["status"]!.GetValue<string>());
        maintenance.Outcome = "connected"; // The user completed Maintenance's authenticated approval flow.
        var confirmed = await host.Tool("get_app_execution", new { executionId = execution });
        Assert.Equal("completed", confirmed["status"]!.GetValue<string>());
        Assert.Equal(1, maintenance.EnsureCalls);
        var replay = await host.Tool("execute_app_action", args);
        Assert.Equal("completed", replay["status"]!.GetValue<string>());
        Assert.Equal(1, maintenance.EnsureCalls);
    }

    private static async Task LicenseMaintenance(Host host)
    {
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.Products.Add(new Product { ProductId = 5, Title = "Maintance", ProductCategoryId = 1, IsApp = true, IsActive = true,
            Whatisit = "Maintenance", KeyFeatures = "Test", Whereisused = "Test" });
        db.Subscriptions.Add(new Subscription { SubscriptionId = 51, TenantId = 2, ProductId = 5, ProductPlanId = 1,
            PlanType = "Individual Plan", CreatedBy = 2, IsActive = true, StartOn = DateTime.UtcNow.AddDays(-1), ExpiredOn = DateTime.UtcNow.AddDays(1), RazorPayPaymentId = "test" });
        await db.SaveChangesAsync();
    }

    [Fact]
    public async Task Group_entitlement_requires_membership_current_assignment_and_matching_license_tenant()
    {
        await using var host = await Host.Start(purchasedHandler: new FakeMaintenanceHandler());
        await LicenseMaintenance(host);
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.OrganizationGroups.Add(new OrganizationGroup { OrganizationGroupId = 700, TenantId = 1, Name = "Licensed group", CreatedByUserId = 1, OwnerUserId = 1, IsActive = true });
        var member = new OrganizationGroupMember { OrganizationGroupMemberId = 701, OrganizationGroupId = 700, TenantUserId = 2, AddedByUserId = 1, IsActive = true };
        db.OrganizationGroupMembers.Add(member);
        var license = new Subscription { SubscriptionId = 52, TenantId = 1, ProductId = 5, ProductPlanId = 1, CreatedBy = 1,
            PlanType = "Group Plan", IsActive = true, StartOn = DateTime.UtcNow.AddDays(-1), ExpiredOn = DateTime.UtcNow.AddDays(1), RazorPayPaymentId = "test" };
        db.Subscriptions.Add(license);
        var assignment = new AssignLicense { AssignLicenseId = 53, SubscriptionId = 52, TenantUserId = 2, GroupId = 700, IsActive = true };
        db.AssignLicenses.Add(assignment); await db.SaveChangesAsync();
        var entitlements = scope.ServiceProvider.GetRequiredService<SoftwareEntitlementService>();
        Assert.Equal("group:1:700", (await entitlements.Resolve(2, 5, 700))!.ContextKey);
        Assert.Null(await entitlements.Resolve(2, 5, 701));
        (await db.Subscriptions.SingleAsync(s => s.SubscriptionId == 51)).IsActive = false;
        await db.SaveChangesAsync();
        Assert.Equal(700, (await entitlements.Resolve(2, 5, null))!.GroupId);
        var apps = (await host.Tool("list_purchased_apps", new { }))["apps"]!.AsArray();
        Assert.Equal(700, Assert.Single(apps)!["groupId"]!.GetValue<int>());
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "ensure_account",
            executionId = Guid.NewGuid(), input = new { } }));
        Assert.False(await db.ApplicationActionExecutions.AnyAsync());
        member.IsActive = false; await db.SaveChangesAsync();
        Assert.Null(await entitlements.Resolve(2, 5, 700));
        member.IsActive = true; assignment.IsActive = false; await db.SaveChangesAsync();
        Assert.Null(await entitlements.Resolve(2, 5, 700));
        assignment.IsActive = true; license.TenantId = 2; await db.SaveChangesAsync();
        Assert.Null(await entitlements.Resolve(2, 5, 700));
        license.TenantId = 1; license.ExpiredOn = DateTime.UtcNow.AddDays(-1); await db.SaveChangesAsync();
        Assert.Null(await entitlements.Resolve(2, 5, 700));
    }

    private sealed class FakeMaintenanceHandler : HttpMessageHandler
    {
        public Func<string, Task<AppTicketIdentity?>> Consume = _ => Task.FromResult<AppTicketIdentity?>(null);
        public int EnsureCalls;
        public HttpStatusCode HealthStatus = HttpStatusCode.OK;
        public bool LoseEnsureResponse;
        public string Outcome = "connected";
        public string? LastTicket;
        private MaintenanceAccountReceipt? _receipt;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            if (request.RequestUri!.AbsolutePath == "/api/v1/integrations/prista/health") return new(HealthStatus);
            if (request.RequestUri.AbsolutePath.EndsWith("ensure-account"))
            {
                Interlocked.Increment(ref EnsureCalls);
                var body = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(ct));
                LastTicket = body.RootElement.GetProperty("ticket").GetString();
                var identity = await Consume(LastTicket!) ?? throw new InvalidOperationException("Ticket was not valid.");
                _receipt = new(identity.ExecutionId, Outcome, Guid.NewGuid().ToString(), Guid.NewGuid().ToString(), identity.UserId, identity.ContextKey);
                if (LoseEnsureResponse) throw new HttpRequestException("Simulated response loss after account commit.");
            }
            if (request.RequestUri.AbsolutePath.EndsWith("account-status"))
            {
                var body = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(ct));
                var identity = await Consume(body.RootElement.GetProperty("ticket").GetString()!) ?? throw new InvalidOperationException("Status ticket was not valid.");
                return new(HttpStatusCode.OK) { Content = JsonContent.Create(new MaintenanceAccountReceipt(identity.ExecutionId, Outcome,
                    _receipt?.UserId, _receipt?.TenantId, identity.UserId, identity.ContextKey)) };
            }
            return _receipt is null ? new(HttpStatusCode.NotFound) : new(HttpStatusCode.OK) { Content = JsonContent.Create(_receipt) };
        }
    }
}
