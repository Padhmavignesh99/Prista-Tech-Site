using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using API.Data;
using API.Models;
using API.Presentation.Mcp;
using API.Services;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Prista.Sso;
using Prista.Sso.SampleApp;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Fact]
    public async Task Multiple_independent_apps_share_identity_but_isolate_databases_credentials_sessions_and_entitlements()
    {
        await using var environment = await MultiAppEnvironment.Start();
        var inventory = await environment.Central.Tool("list_purchased_apps", new { });
        var apps = inventory["apps"]!.AsArray();
        Assert.Equal(3, apps.Count);
        Assert.All(apps, app => { Assert.Equal("available", app!["availability"]!.GetValue<string>()); Assert.Empty(app["actions"]!.AsArray()); });
        Assert.DoesNotContain("Connector-Credential", inventory.ToJsonString());
        var localIds = new List<Guid>();
        foreach (var destination in environment.Destinations)
        {
            using var browser = destination.Browser();
            using var anonymous = await browser.GetAsync("/api/me");
            Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
            var first = await environment.Direct(destination, browser, null, "/api/notes?filter=Factory%20A");
            Assert.Equal("/api/notes?filter=Factory%20A", first.GetProperty("returnUrl").GetString());
            localIds.Add(first.GetProperty("auth").GetProperty("localUserId").GetGuid());
            using var me = await browser.GetAsync("/api/me");
            Assert.Equal(HttpStatusCode.OK, me.StatusCode);
            var identity = await me.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal(2, identity.GetProperty("subject").GetInt64());
            Assert.Equal("personal:2:2", identity.GetProperty("context").GetString());
            var again = await environment.Direct(destination, browser, null, "/api/me");
            Assert.Equal(localIds.Last(), again.GetProperty("auth").GetProperty("localUserId").GetGuid());
            await using var scope = destination.App.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<DestinationDatabase>();
            Assert.Equal(2, await db.Users.CountAsync()); // same-email legacy account remains separate
            Assert.Equal("legacy-password-hash", (await db.Users.SingleAsync(x => x.Issuer == "legacy")).PasswordHash);
            Assert.Null((await db.Users.SingleAsync(x => x.Issuer == "PristaTech")).PasswordHash);
            var membership = await db.Memberships.SingleAsync();
            db.Notes.Add(new() { MembershipId = membership.Id, Text = "private-to-app-" + destination.AppId });
            await db.SaveChangesAsync();
            using var notes = await browser.GetAsync("/api/notes");
            Assert.Equal(new[] { "private-to-app-" + destination.AppId }, await notes.Content.ReadFromJsonAsync<string[]>());
        }
        Assert.Equal(3, localIds.Distinct().Count());
        await using (var scope = environment.Central.App.Services.CreateAsyncScope())
            Assert.Equal(2, await scope.ServiceProvider.GetRequiredService<AppDbContext>().LoginActivities.CountAsync());
        // A portal launch works with the same adapter even when no app-specific task API is installed.
        foreach (var destination in environment.Destinations)
        {
            using var browser = destination.Browser();
            var ticket = await environment.PortalTicket(destination.AppId);
            using var wrongApp = await environment.Consume(ticket, environment.Destinations.First(x => x.AppId != destination.AppId));
            Assert.Equal(HttpStatusCode.Unauthorized, wrongApp.StatusCode);
            using var response = await browser.PostAsJsonAsync("/api/integrations/prista/exchange", new { ticket });
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            using var replay = await browser.PostAsJsonAsync("/api/integrations/prista/exchange", new { ticket });
            Assert.Equal(HttpStatusCode.Unauthorized, replay.StatusCode);
        }
        // Revoking one app license does not revoke another app's entitlement.
        var browsers = environment.Destinations.Select(x => x.Browser()).ToArray();
        try
        {
            for (var i = 0; i < browsers.Length; i++) await environment.Direct(environment.Destinations[i], browsers[i], null, "/api/me");
            await using var scope = environment.Central.App.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.Subscriptions.SingleAsync(x => x.ProductId == environment.Destinations[1].AppId)).IsActive = false;
            await db.SaveChangesAsync();
            for (var i = 0; i < browsers.Length; i++)
            {
                using var response = await browsers[i].GetAsync("/api/me");
                Assert.Equal(i == 1 ? HttpStatusCode.Unauthorized : HttpStatusCode.OK, response.StatusCode);
            }
            (await db.TenantUsers.SingleAsync(x => x.UserId == 2)).IsBlocked = true;
            await db.SaveChangesAsync();
            foreach (var browser in browsers)
            {
                using var denied = await browser.GetAsync("/api/me");
                Assert.Equal(HttpStatusCode.Unauthorized, denied.StatusCode);
            }
            (await db.TenantUsers.SingleAsync(x => x.UserId == 2)).IsBlocked = false;
            (await db.LoginActivities.SingleAsync(x => x.LoginActivityId == 22)).IsRevoked = true;
            await db.SaveChangesAsync();
            foreach (var browser in browsers)
            {
                using var denied = await browser.GetAsync("/api/me");
                Assert.Equal(HttpStatusCode.Unauthorized, denied.StatusCode);
            }
        }
        finally { foreach (var browser in browsers) browser.Dispose(); }
    }

    [Fact]
    public async Task All_apps_isolate_personal_and_group_workspaces_and_fail_closed_during_central_outage()
    {
        await using var environment = await MultiAppEnvironment.Start();
        await using (var scope = environment.Central.App.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.OrganizationGroups.Add(new() { OrganizationGroupId = 700, TenantId = 1, Name = "Factory", CreatedByUserId = 1, OwnerUserId = 1, IsActive = true });
            db.OrganizationGroupMembers.Add(new() { OrganizationGroupMemberId = 701, OrganizationGroupId = 700, TenantUserId = 2, AddedByUserId = 1, IsActive = true });
            foreach (var destination in environment.Destinations)
            {
                db.Subscriptions.Add(new() { SubscriptionId = destination.AppId * 100, TenantId = 1, ProductId = destination.AppId, ProductPlanId = 1,
                    CreatedBy = 1, PlanType = "Group Plan", IsActive = true, StartOn = DateTime.UtcNow.AddDays(-1), ExpiredOn = DateTime.UtcNow.AddDays(1), RazorPayPaymentId = "test" });
                db.AssignLicenses.Add(new() { AssignLicenseId = destination.AppId, SubscriptionId = destination.AppId * 100, TenantUserId = 2, GroupId = 700, IsActive = true });
            }
            await db.SaveChangesAsync();
        }
        var groupBrowsers = new List<HttpClient>();
        try
        {
            foreach (var destination in environment.Destinations)
            {
                using var personal = destination.Browser();
                var group = destination.Browser(); groupBrowsers.Add(group);
                using var request = new HttpRequestMessage(HttpMethod.Get, $"/api/sso/{destination.AppId}/workspaces");
                request.Headers.Authorization = new("Bearer", environment.Central.UserToken);
                using var response = await environment.Central.Client.SendAsync(request);
                var workspaces = await response.Content.ReadFromJsonAsync<JsonElement>();
                Assert.Equal(2, workspaces.GetArrayLength());
                var personalSession = await environment.Direct(destination, personal, null, "/api/me");
                var groupSession = await environment.Direct(destination, group, 700, "/api/me");
                using var directoryResponse = await group.GetAsync("/api/group");
                Assert.Equal(HttpStatusCode.OK, directoryResponse.StatusCode);
                var directory = await directoryResponse.Content.ReadFromJsonAsync<JsonElement>();
                Assert.Equal(700, directory.GetProperty("groupId").GetInt32());
                Assert.Equal(1L, directory.GetProperty("ownerId").GetInt64());
                Assert.Equal("group:1:700", directory.GetProperty("contextKey").GetString());
                var members = directory.GetProperty("members").EnumerateArray().ToArray();
                Assert.Equal(2, members.Length);
                Assert.True(Assert.Single(members, x => x.GetProperty("id").GetString() == "1").GetProperty("isAdmin").GetBoolean());
                Assert.False(Assert.Single(members, x => x.GetProperty("id").GetString() == "2").GetProperty("isAdmin").GetBoolean());
                using var personalDirectory = await personal.GetAsync("/api/group");
                Assert.Equal(HttpStatusCode.NotFound, personalDirectory.StatusCode);
                Assert.Equal(personalSession.GetProperty("auth").GetProperty("localUserId").GetGuid(), groupSession.GetProperty("auth").GetProperty("localUserId").GetGuid());
                Assert.NotEqual(personalSession.GetProperty("auth").GetProperty("membershipId").GetGuid(), groupSession.GetProperty("auth").GetProperty("membershipId").GetGuid());
                await using (var localScope = destination.App.Services.CreateAsyncScope())
                {
                    var db = localScope.ServiceProvider.GetRequiredService<DestinationDatabase>();
                    db.Notes.AddRange(new DestinationNote { MembershipId = personalSession.GetProperty("auth").GetProperty("membershipId").GetGuid(), Text = "personal-only" },
                        new DestinationNote { MembershipId = groupSession.GetProperty("auth").GetProperty("membershipId").GetGuid(), Text = "group-only" });
                    await db.SaveChangesAsync();
                }
                using var personalNotes = await personal.GetAsync("/api/notes");
                using var groupNotes = await group.GetAsync("/api/notes");
                Assert.Equal(new[] { "personal-only" }, await personalNotes.Content.ReadFromJsonAsync<string[]>());
                Assert.Equal(new[] { "group-only" }, await groupNotes.Content.ReadFromJsonAsync<string[]>());
                using var me = await group.GetAsync("/api/me");
                Assert.Equal("group:1:700", (await me.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("context").GetString());
            }
            await environment.Central.App.StopAsync();
            foreach (var browser in groupBrowsers)
            {
                using var denied = await browser.GetAsync("/api/me");
                Assert.Equal(HttpStatusCode.Unauthorized, denied.StatusCode);
            }
        }
        finally { foreach (var browser in groupBrowsers) browser.Dispose(); }
    }

    private sealed class DestinationHarness(int appId)
    {
        public int AppId => appId;
        public string Origin { get; set; } = "http://127.0.0.1:0";
        public string Secret => "Test-App-" + appId + "-Unique-Connector-Credential-Only";
        public string DatabasePath { get; } = Path.Combine(Path.GetTempPath(), "prista-app-contract-" + Guid.NewGuid().ToString("N") + ".db");
        public WebApplication App { get; set; } = null!;
        public HttpClient Browser() => new(new HttpClientHandler { AllowAutoRedirect = false }) { BaseAddress = new Uri(Origin) };
    }

    private sealed class MultiAppEnvironment(Host central, DestinationHarness[] destinations) : IAsyncDisposable
    {
        public Host Central => central;
        public DestinationHarness[] Destinations => destinations;
        public static async Task<MultiAppEnvironment> Start(string? postgresConnectionString = null, bool tasks = false,
            Action<WebApplicationBuilder>? configureDestination = null, Action<WebApplication>? configureDestinationApp = null)
        {
            var destinations = new[] { 101, 202, 303 }.Select(id => new DestinationHarness(id)).ToArray();
            var central = await Host.Start(configure: builder =>
            {
                var settings = new Dictionary<string, string?>();
                for (var index = 0; index < destinations.Length; index++)
                {
                    var app = destinations[index]; var prefix = $"PurchasedApps:Connectors:{index}:";
                    settings[prefix + "SoftwareAppId"] = app.AppId.ToString(); settings[prefix + "Adapter"] = tasks ? "prista-tasks-v1" : "prista-sso";
                    settings[prefix + "ApiOrigin"] = app.Origin; settings[prefix + "FrontendOrigin"] = app.Origin;
                    settings[prefix + "Enabled"] = "true"; settings[prefix + "SsoEnabled"] = "true";
                    settings[prefix + "SecretReference"] = "TestApps:" + app.AppId; settings["TestApps:" + app.AppId] = app.Secret;
                }
                builder.Configuration.AddInMemoryCollection(settings);
            }, postgresConnectionString: postgresConnectionString);
            await using (var scope = central.App.Services.CreateAsyncScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                foreach (var destination in destinations)
                {
                    db.Products.Add(new Product { ProductId = destination.AppId, Title = "Contract app " + destination.AppId, ProductCategoryId = 1,
                        IsApp = true, IsActive = true, Whatisit = "Test", Whereisused = "Test", KeyFeatures = "Test" });
                    db.Subscriptions.Add(new() { SubscriptionId = destination.AppId, TenantId = 2, ProductId = destination.AppId, ProductPlanId = 1,
                        CreatedBy = 2, PlanType = "Individual Plan", IsActive = true, StartOn = DateTime.UtcNow.AddDays(-1), ExpiredOn = DateTime.UtcNow.AddDays(1), RazorPayPaymentId = "test" });
                }
                await db.SaveChangesAsync();
            }
            foreach (var destination in destinations)
            {
                destination.App = DestinationApp.Build(["--environment", "Development"], builder =>
                {
                    builder.Logging.ClearProviders(); builder.WebHost.UseUrls(destination.Origin);
                    builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> {
                        ["ConnectionStrings:App"] = "Data Source=" + destination.DatabasePath,
                        ["PristaTasks:Enabled"] = tasks.ToString(),
                        ["PristaSso:Enabled"] = "true", ["PristaSso:SoftwareAppId"] = destination.AppId.ToString(),
                        ["PristaSso:Issuer"] = "PristaTech", ["PristaSso:ApiOrigin"] = central.Client.BaseAddress!.GetLeftPart(UriPartial.Authority),
                        ["PristaSso:FrontendOrigin"] = "http://localhost:4200", ["PristaSso:ConnectorSecret"] = destination.Secret });
                    builder.Services.AddDataProtection().UseEphemeralDataProtectionProvider();
                    configureDestination?.Invoke(builder);
                });
                configureDestinationApp?.Invoke(destination.App);
                await destination.App.StartAsync();
                // Let the actual server reserve its port. A probe listener followed by
                // rebinding leaves a race with other listeners and ephemeral clients.
                destination.Origin = destination.App.Urls.Single().TrimEnd('/');
                var registration = central.App.Services.GetRequiredService<IOptions<PurchasedAppOptions>>().Value.Connectors
                    .Single(x => x.SoftwareAppId == destination.AppId);
                registration.ApiOrigin = destination.Origin;
                registration.FrontendOrigin = destination.Origin;
                await using var scope = destination.App.Services.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<DestinationDatabase>();
                db.Users.Add(new() { Issuer = "legacy", Subject = 1, Email = "user@example.com", Name = "Legacy account", PasswordHash = "legacy-password-hash" });
                await db.SaveChangesAsync();
            }
            return new(central, destinations);
        }
        public async Task<JsonElement> Direct(DestinationHarness destination, HttpClient browser, int? groupId, string returnUrl)
        {
            using var start = await browser.PostAsJsonAsync("/api/integrations/prista/sign-in/start", new { returnUrl });
            Assert.True(start.IsSuccessStatusCode, await start.Content.ReadAsStringAsync());
            var authorize = new Uri((await start.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("destination").GetString()!);
            var query = QueryHelpers.ParseQuery(authorize.Query);
            using var request = new HttpRequestMessage(HttpMethod.Post, "/api/sso/authorize") {
                Content = JsonContent.Create(new { appId = destination.AppId, state = query["state"].ToString(), codeChallenge = query["codeChallenge"].ToString(), groupId }) };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", central.UserToken);
            using var response = await central.Client.SendAsync(request);
            Assert.True(response.IsSuccessStatusCode, await response.Content.ReadAsStringAsync());
            var callback = new Uri((await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("destination").GetString()!);
            Assert.Equal(destination.Origin, callback.GetLeftPart(UriPartial.Authority));
            var fragment = QueryHelpers.ParseQuery(callback.Fragment[1..]);
            using var complete = await browser.PostAsJsonAsync("/api/integrations/prista/sign-in/complete", new { ticket = fragment["ticket"].ToString(), state = fragment["state"].ToString() });
            Assert.True(complete.IsSuccessStatusCode, await complete.Content.ReadAsStringAsync());
            return await complete.Content.ReadFromJsonAsync<JsonElement>();
        }
        public async Task<string> PortalTicket(int appId)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/softwareapps/{appId}/launch") { Content = JsonContent.Create(new { }) };
            request.Headers.Authorization = new("Bearer", central.UserToken);
            using var response = await central.Client.SendAsync(request);
            Assert.True(response.IsSuccessStatusCode, await response.Content.ReadAsStringAsync());
            var callback = new Uri((await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("destination").GetString()!);
            return QueryHelpers.ParseQuery(callback.Fragment[1..])["ticket"].ToString();
        }
        public async Task<HttpResponseMessage> Consume(string ticket, DestinationHarness destination)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/software-app-connections/{destination.AppId}/tickets/consume") { Content = JsonContent.Create(new { ticket, purpose = "sso" }) };
            request.Headers.Add("X-Prista-Connector-Key", destination.Secret);
            return await central.Client.SendAsync(request);
        }
        public async ValueTask DisposeAsync()
        {
            foreach (var destination in destinations)
            {
                await destination.App.StopAsync(); await destination.App.DisposeAsync();
                Microsoft.Data.Sqlite.SqliteConnection.ClearAllPools();
                File.Delete(destination.DatabasePath);
                File.Delete(destination.DatabasePath + "-wal"); File.Delete(destination.DatabasePath + "-shm");
            }
            await central.DisposeAsync();
        }
    }
}
