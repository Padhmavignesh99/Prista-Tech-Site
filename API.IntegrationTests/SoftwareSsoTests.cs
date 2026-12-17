using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using API.Data;
using API.Models;
using API.Presentation.Mcp;
using API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Shared_connector_credentials_are_rejected_instead_of_allowing_cross_app_impersonation(bool otherSsoEnabled)
    {
        await using var host = await Host.Start(configure: builder => builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> {
            ["PurchasedApps:Connectors:0:SsoEnabled"] = "true",
            ["PurchasedApps:Connectors:1:SoftwareAppId"] = "7", ["PurchasedApps:Connectors:1:Enabled"] = "true",
            ["PurchasedApps:Connectors:1:SsoEnabled"] = otherSsoEnabled.ToString(), ["PurchasedApps:Connectors:1:SecretReference"] = "PurchasedAppSecrets:Maintenance"
        }));
        await LicenseMaintenance(host);
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/softwareapps/5/launch") { Content = JsonContent.Create(new { }) };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", host.UserToken);
        using var response = await host.Client.SendAsync(request);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("Test-Connector-Credential", body);
        await using var scope = host.App.Services.CreateAsyncScope();
        Assert.Empty(await scope.ServiceProvider.GetRequiredService<AppDbContext>().SoftwareAppConnectionTickets.ToListAsync());
    }

    [Fact]
    public async Task Direct_entry_requires_authentication_entitlement_and_the_original_pkce_verifier()
    {
        await using var host = await Host.Start(configure: builder => builder.Configuration.AddInMemoryCollection(
            new Dictionary<string, string?> { ["PurchasedApps:Connectors:0:SsoEnabled"] = "true",
                ["PurchasedApps:Connectors:0:FrontendOrigin"] = "https://maintenance.example" }));
        var state = new string('s', 43);
        var verifier = new string('v', 43);
        var challenge = Convert.ToBase64String(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.ASCII.GetBytes(verifier)))
            .TrimEnd('=').Replace('+', '-').Replace('/', '_');
        async Task<HttpResponseMessage> Authorize(bool authenticated, string suppliedState)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, "/api/sso/authorize") {
                Content = JsonContent.Create(new { appId = 5, state = suppliedState, codeChallenge = challenge, groupId = (int?)null }) };
            if (authenticated) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", host.UserToken);
            return await host.Client.SendAsync(request);
        }
        using var anonymous = await Authorize(false, state);
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        using var unlicensed = await Authorize(true, state);
        Assert.Equal(HttpStatusCode.Forbidden, unlicensed.StatusCode);
        await LicenseMaintenance(host);
        using var malformed = await Authorize(true, "unsafe&state");
        Assert.Equal(HttpStatusCode.BadRequest, malformed.StatusCode);
        using var authorized = await Authorize(true, state);
        Assert.Equal(HttpStatusCode.OK, authorized.StatusCode);
        var payload = await authorized.Content.ReadFromJsonAsync<JsonElement>();
        var destination = new Uri(payload.GetProperty("destination").GetString()!);
        Assert.Equal("https://maintenance.example", destination.GetLeftPart(UriPartial.Authority));
        Assert.Equal("/prista/connect", destination.AbsolutePath);
        Assert.Empty(destination.Query);
        Assert.Contains("state=" + state, destination.Fragment);
        var ticket = destination.Fragment.Split("ticket=")[1];
        async Task<HttpResponseMessage> Consume(string? proof, int appId = 5)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/software-app-connections/{appId}/tickets/consume") {
                Content = JsonContent.Create(new { ticket, purpose = "sso", codeVerifier = proof }) };
            request.Headers.Add("X-Prista-Connector-Key", "Test-Connector-Credential-Only-1234567890");
            return await host.Client.SendAsync(request);
        }
        using var missingProof = await Consume(null);
        Assert.Equal(HttpStatusCode.Unauthorized, missingProof.StatusCode);
        using var wrongProof = await Consume(new string('x', 43));
        Assert.Equal(HttpStatusCode.Unauthorized, wrongProof.StatusCode);
        using var wrongApp = await Consume(verifier, 6);
        Assert.Equal(HttpStatusCode.Unauthorized, wrongApp.StatusCode);
        using var valid = await Consume(verifier);
        Assert.Equal(HttpStatusCode.OK, valid.StatusCode);
        using var replay = await Consume(verifier);
        Assert.Equal(HttpStatusCode.Unauthorized, replay.StatusCode);
    }

    [Fact]
    public async Task My_apps_launch_uses_a_single_use_fragment_ticket_and_session_grant()
    {
        await using var host = await Host.Start(configure: builder => builder.Configuration.AddInMemoryCollection(
            new Dictionary<string, string?> { ["PurchasedApps:Connectors:0:SsoEnabled"] = "true" }));
        await LicenseMaintenance(host);
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/softwareapps/5/launch") { Content = JsonContent.Create(new { }) };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", host.UserToken);
        using var response = await host.Client.SendAsync(request);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("no-store", response.Headers.CacheControl!.ToString());
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var destination = new Uri(body.GetProperty("launchUrl").GetString()!);
        Assert.Equal("/prista/connect", destination.AbsolutePath);
        Assert.Empty(destination.Query);
        Assert.DoesNotContain("ssoToken", destination.ToString());
        var ticket = destination.Fragment.Split("ticket=")[1];
        await using var scope = host.App.Services.CreateAsyncScope();
        var sso = scope.ServiceProvider.GetRequiredService<SoftwareSsoService>();
        Assert.DoesNotContain(scope.ServiceProvider.GetRequiredService<ApplicationActionRegistry>().All(),
            action => action.Name.StartsWith("SoftwareApps.GetLaunchUrl", StringComparison.Ordinal));
        var identity = await sso.ConsumeTicket(5, ticket, "sso", default);
        Assert.Equal(2, identity!.UserId);
        Assert.NotNull(identity.SessionGrant);
        Assert.Null(await sso.ConsumeTicket(5, ticket, "sso", default));
        Assert.NotNull(await sso.ValidateSession(5, identity.SessionGrant!, default));
        Assert.Null(await sso.ValidateSession(6, identity.SessionGrant!, default));
        Assert.Null(await sso.ValidateSession(5, identity.SessionGrant! + "changed", default));
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var legacyToken = scope.ServiceProvider.GetRequiredService<ITokenService>().CreateSoftwareLaunchToken(
            await db.TenantUsers.SingleAsync(x => x.UserId == 2), 5, "https://maintenance.example", TimeSpan.FromMinutes(5));
        using var apiRequest = new HttpRequestMessage(HttpMethod.Get, "/api/auth/session");
        apiRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", legacyToken);
        using var apiResponse = await host.Client.SendAsync(apiRequest);
        Assert.Equal(HttpStatusCode.Unauthorized, apiResponse.StatusCode);
        using var legacyResponse = await host.Client.PostAsJsonAsync("/api/softwareapps/launch/validate",
            new { softwareAppId = 5, ssoToken = legacyToken });
        Assert.Equal(HttpStatusCode.Gone, legacyResponse.StatusCode);
        (await db.LoginActivities.SingleAsync(x => x.LoginActivityId == 22)).IsRevoked = true;
        await db.SaveChangesAsync();
        Assert.Null(await sso.ValidateSession(5, identity.SessionGrant!, default));
        Assert.DoesNotContain(ticket, (await db.SoftwareAppConnectionTickets.SingleAsync()).TokenHash);
    }

    [Theory]
    [InlineData(false, "http://localhost:4600")]
    [InlineData(true, "http://untrusted.example")]
    public async Task Unready_or_unsafe_apps_never_receive_a_launch_ticket(bool enabled, string origin)
    {
        await using var host = await Host.Start(configure: builder => builder.Configuration.AddInMemoryCollection(
            new Dictionary<string, string?> { ["PurchasedApps:Connectors:0:SsoEnabled"] = enabled.ToString(),
                ["PurchasedApps:Connectors:0:FrontendOrigin"] = origin }));
        await LicenseMaintenance(host);
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/softwareapps/5/launch") { Content = JsonContent.Create(new { }) };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", host.UserToken);
        using var response = await host.Client.SendAsync(request);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        await using var scope = host.App.Services.CreateAsyncScope();
        Assert.Empty(await scope.ServiceProvider.GetRequiredService<AppDbContext>().SoftwareAppConnectionTickets.ToListAsync());
    }

    [Fact]
    public async Task Session_backchannel_requires_connector_authentication_and_current_license()
    {
        await using var host = await Host.Start();
        await LicenseMaintenance(host);
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var connection = new SoftwareAppConnection { TenantId = 2, UserId = 2, SoftwareAppId = 5, ContextKey = "personal:2:2" };
        var ticket = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32));
        db.SoftwareAppConnections.Add(connection);
        db.SoftwareAppConnectionTickets.Add(new() { ConnectionId = connection.Id, LoginSessionId = 22, Purpose = "sso",
            ExecutionId = Guid.NewGuid(), ExpiresAtUtc = DateTime.UtcNow.AddMinutes(5), TokenHash = Convert.ToHexString(
                System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(ticket))) });
        await db.SaveChangesAsync();
        var sso = scope.ServiceProvider.GetRequiredService<SoftwareSsoService>();
        var identity = await sso.ConsumeTicket(5, ticket, "sso", default);
        using var anonymous = await host.Client.PostAsJsonAsync("/api/software-app-connections/5/sessions/validate", new { grant = identity!.SessionGrant });
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/software-app-connections/5/sessions/validate") {
            Content = JsonContent.Create(new { grant = identity.SessionGrant }) };
        request.Headers.Add("X-Prista-Connector-Key", "Test-Connector-Credential-Only-1234567890");
        using var valid = await host.Client.SendAsync(request);
        Assert.Equal(HttpStatusCode.OK, valid.StatusCode);
        var user = await db.TenantUsers.SingleAsync(x => x.UserId == 2);
        user.IsBlocked = true;
        await db.SaveChangesAsync();
        Assert.Null(await sso.ValidateSession(5, identity.SessionGrant!, default));
        user.IsBlocked = false;
        (await db.Subscriptions.SingleAsync()).ExpiredOn = DateTime.UtcNow.AddDays(-1);
        await db.SaveChangesAsync();
        Assert.Null(await sso.ValidateSession(5, identity.SessionGrant!, default));
    }

    [Fact]
    public async Task Ticket_expiry_grant_expiry_and_concurrent_redemption_are_enforced()
    {
        var clock = new SsoClock();
        await using var host = await Host.Start(configure: builder =>
        {
            builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> { ["PurchasedApps:Connectors:0:SsoEnabled"] = "true" });
            builder.Services.AddSingleton<TimeProvider>(clock);
        });
        await LicenseMaintenance(host);
        async Task<string> Launch()
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, "/api/softwareapps/5/launch") { Content = JsonContent.Create(new { }) };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", host.UserToken);
            using var response = await host.Client.SendAsync(request);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var payload = await response.Content.ReadFromJsonAsync<JsonElement>();
            return new Uri(payload.GetProperty("destination").GetString()!).Fragment.Split("ticket=")[1];
        }
        var expired = await Launch();
        clock.Now = clock.Now.AddMinutes(6);
        await using var first = host.App.Services.CreateAsyncScope();
        Assert.Null(await first.ServiceProvider.GetRequiredService<SoftwareSsoService>().ConsumeTicket(5, expired, "sso", default));
        var fresh = await Launch();
        async Task<AppTicketIdentity?> Consume()
        {
            await using var scope = host.App.Services.CreateAsyncScope();
            return await scope.ServiceProvider.GetRequiredService<SoftwareSsoService>().ConsumeTicket(5, fresh, "sso", default);
        }
        var attempts = await Task.WhenAll(Consume(), Consume());
        var identity = Assert.Single(attempts, x => x is not null)!;
        var sso = first.ServiceProvider.GetRequiredService<SoftwareSsoService>();
        Assert.NotNull(await sso.ValidateSession(5, identity.SessionGrant!, default));
        clock.Now = clock.Now.AddHours(9);
        Assert.Null(await sso.ValidateSession(5, identity.SessionGrant!, default));
    }

    private sealed class SsoClock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UtcNow;
        public override DateTimeOffset GetUtcNow() => Now;
    }
}
