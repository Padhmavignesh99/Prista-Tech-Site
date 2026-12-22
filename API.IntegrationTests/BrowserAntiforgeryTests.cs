using System.Net;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Security.Claims;
using System.Text.Json;
using API.Application.Composition;
using API.Controllers;
using API.Data;
using API.Infrastructure.Composition;
using API.Models;
using API.Presentation.Composition;
using API.Security;
using API.Services;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public sealed class BrowserAntiforgeryTests
{
    [Fact]
    public async Task Registration_request_delivers_a_welcome_email_through_the_background_worker()
    {
        var delivered = new TaskCompletionSource<EmailMessage>(TaskCreationOptions.RunContinuationsAsynchronously);
        var sender = new Mock<IEmailSender>();
        sender.Setup(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()))
            .Callback<EmailMessage, CancellationToken>((message, _) => delivered.TrySetResult(message))
            .Returns(Task.CompletedTask);
        await using var host = await Host.Start(sender.Object);
        host.Client.DefaultRequestHeaders.Add("X-Prista-Client", "capacitor");
        var registration = new { email = " NEW.Customer@example.test ", fullName = "New Customer", password = "Test-password-123!" };
        using var response = await host.Client.PostAsJsonAsync("/api/auth/register", registration);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var email = await delivered.Task.WaitAsync(TimeSpan.FromSeconds(10));
        Assert.Equal("new.customer@example.test", email.ToEmail);
        Assert.Equal("New Customer", email.ToName);
        Assert.Equal("Welcome to PristaTech", email.Subject);

        using var duplicate = await host.Client.PostAsJsonAsync("/api/auth/register", registration);
        Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
        sender.Verify(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Login_and_account_switch_issue_tokens_for_the_new_user_and_reject_old_tokens()
    {
        await using var host = await Host.Start();
        await host.Login("first@example.test");
        var firstToken = host.RequestToken;
        using var first = await host.Mutate(firstToken);
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal("1", await first.Content.ReadAsStringAsync());

        await host.Login("second@example.test");
        using var switched = await host.Mutate(host.RequestToken);
        Assert.Equal(HttpStatusCode.OK, switched.StatusCode);
        Assert.Equal("2", await switched.Content.ReadAsStringAsync());
        using var stale = await host.Mutate(firstToken);
        Assert.Equal(HttpStatusCode.BadRequest, stale.StatusCode);
        Assert.Contains("invalid-antiforgery-token", await stale.Content.ReadAsStringAsync());
        using var missing = await host.Mutate(null);
        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
        Assert.Equal(2, host.Writes);
        // A safe authenticated request repairs an old browser token.
        (await host.Client.GetAsync("/api/auth/session")).EnsureSuccessStatusCode();
        using var repaired = await host.Mutate(host.RequestToken);
        Assert.Equal(HttpStatusCode.OK, repaired.StatusCode);
    }

    [Fact]
    public async Task Refresh_after_access_cookie_expires_issues_a_token_for_the_restored_user()
    {
        await using var host = await Host.Start();
        await host.Login("first@example.test");
        host.Cookies.Add(host.Client.BaseAddress!, new Cookie("prista_access", "", "/api") { Expires = DateTime.UtcNow.AddDays(-1) });
        Assert.Equal(HttpStatusCode.Forbidden, (await host.Client.PostAsJsonAsync("/api/auth/refresh", new { })).StatusCode);
        host.Client.DefaultRequestHeaders.Add("X-Prista-Refresh", "1");
        host.Client.DefaultRequestHeaders.Add("X-Prista-Client", "capacitor");
        Assert.Equal(HttpStatusCode.Forbidden, (await host.Client.PostAsJsonAsync("/api/auth/refresh", new { })).StatusCode);
        host.Client.DefaultRequestHeaders.Remove("X-Prista-Client");
        (await host.Client.PostAsJsonAsync("/api/auth/refresh", new { })).EnsureSuccessStatusCode();
        using var response = await host.Mutate(host.RequestToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("1", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Browser_rejects_untrusted_origins_and_does_not_fall_back_to_cookies_for_bad_bearers()
    {
        await using var host = await Host.Start();
        await host.Login("first@example.test");
        using var session = await host.Client.GetAsync("/api/auth/session");
        Assert.True(session.Headers.CacheControl?.NoStore);
        using var refresh = new HttpRequestMessage(HttpMethod.Post, "/api/auth/refresh") { Content = JsonContent.Create(new { }) };
        refresh.Headers.Add("Origin", "https://untrusted.example");
        using var rejected = await host.Client.SendAsync(refresh);
        Assert.Equal(HttpStatusCode.Forbidden, rejected.StatusCode);
        host.Client.DefaultRequestHeaders.Authorization = new("Bearer", "invalid");
        using var invalid = await host.Client.GetAsync("/api/auth/session");
        Assert.Equal(HttpStatusCode.Unauthorized, invalid.StatusCode);
    }

    [Fact]
    public async Task Authentication_throttles_requests_and_rejects_forwarded_address_spoofing()
    {
        await using var host = await Host.Start(authLimit: 1);
        await host.Login("first@example.test");
        host.Client.DefaultRequestHeaders.Add("X-Forwarded-For", "192.0.2.1");
        using var denied = await host.Client.PostAsJsonAsync("/api/auth/login", new { email = "first@example.test", password = "Test-password-123!" });
        Assert.Equal(HttpStatusCode.TooManyRequests, denied.StatusCode);
    }

    [Fact]
    public async Task Users_cannot_enroll_an_authenticator_for_another_account()
    {
        await using var host = await Host.Start();
        await host.Login("first@example.test");
        using var own = await host.Client.GetAsync("/api/auth/generate-2fa?email=first@example.test");
        Assert.Equal(HttpStatusCode.OK, own.StatusCode);
        var secret = (await own.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>()).GetProperty("secretKey").GetString()!;
        async Task<HttpStatusCode> Verify(string key)
        {
            var code = new OtpNet.Totp(OtpNet.Base32Encoding.ToBytes(key)).ComputeTotp();
            using var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/verify-2fa")
                { Content = JsonContent.Create(new { email = "first@example.test", secretKey = key, code }) };
            request.Headers.Add("X-XSRF-TOKEN", host.RequestToken);
            using var response = await host.Client.SendAsync(request);
            return response.StatusCode;
        }
        Assert.Equal(HttpStatusCode.BadRequest, await Verify(TotpUtility.GenerateBase32Secret()));
        Assert.Equal(HttpStatusCode.OK, await Verify(secret));
        Assert.Equal(HttpStatusCode.BadRequest, await Verify(secret));
        using var other = await host.Client.GetAsync("/api/auth/generate-2fa?email=second@example.test");
        Assert.Equal(HttpStatusCode.NotFound, other.StatusCode);
    }

    [Fact]
    public async Task Changing_an_authenticator_requires_current_proof_and_revokes_other_sessions_and_pending_approvals()
    {
        await using var host = await Host.Start(authLimit: 30);
        await host.Login("first@example.test");
        await host.Login("first@example.test");
        await using var scope = host.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now = DateTime.UtcNow;
        var qr = new AuthQrLoginChallenge { AuthQrLoginChallengeId = Guid.NewGuid(), ApprovedByUserId = 1,
            ApprovedAtUtc = now, CreatedAtUtc = now, ExpiresAtUtc = now.AddMinutes(1) };
        db.AuthQrLoginChallenges.Add(qr);
        await db.SaveChangesAsync();

        var setup = await host.Client.GetFromJsonAsync<JsonElement>("/api/auth/generate-2fa");
        var secret = setup.GetProperty("secretKey").GetString()!;
        var totp = new OtpNet.Totp(OtpNet.Base32Encoding.ToBytes(secret));
        var used = totp.ComputeTotp();
        using var enabled = await host.Post("/api/auth/verify-2fa", new { secretKey = secret, code = used });
        Assert.Equal(HttpStatusCode.OK, enabled.StatusCode);
        db.ChangeTracker.Clear();
        Assert.Equal(1, await db.LoginActivities.CountAsync(x => x.IsRevoked));
        Assert.Equal(1, await db.UserRefreshTokens.CountAsync(x => x.RevokedAtUtc != null));
        Assert.NotNull((await db.AuthQrLoginChallenges.SingleAsync()).ClaimedAtUtc);
        Assert.Equal(HttpStatusCode.BadRequest, (await host.Client.GetAsync("/api/auth/generate-2fa")).StatusCode);
        using var overwrite = await host.Post("/api/users/me/security/enable", new { method = "google_authenticator",
            challengeToken = secret, code = totp.ComputeTotp() });
        Assert.Equal(HttpStatusCode.BadRequest, overwrite.StatusCode);
        using var missing = await host.Post("/api/users/me/security/disable", new { });
        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
        var invalid = Enumerable.Range(0, 10).Select(n => n.ToString("D6")).First(c => !TotpUtility.ValidateCode(secret, c));
        using var wrong = await host.Post("/api/users/me/security/disable", new { code = invalid });
        Assert.Equal(HttpStatusCode.BadRequest, wrong.StatusCode);
        Assert.True((await db.TenantUsers.AsNoTracking().SingleAsync(x => x.UserId == 1)).TwoFactorEnabled);
        using var replay = await host.Post("/api/users/me/security/disable", new { code = used });
        Assert.Equal(HttpStatusCode.BadRequest, replay.StatusCode);
        var next = new[] { 30, -30, 60 }.Select(offset => totp.ComputeTotp(DateTime.UtcNow.AddSeconds(offset))).First(c => c != used);
        using var removed = await host.Post("/api/users/me/security/disable", new { code = next });
        Assert.Equal(HttpStatusCode.OK, removed.StatusCode);
        var user = await db.TenantUsers.AsNoTracking().SingleAsync(x => x.UserId == 1);
        Assert.False(user.TwoFactorEnabled);
        Assert.Null(user.TwoFactorSecret);
        Assert.Equal(4, await db.SecurityAuditLogs.CountAsync(x => x.EventType.StartsWith("SecondFactor")));
        Assert.Equal(HttpStatusCode.OK, (await host.Client.GetAsync("/api/auth/session")).StatusCode);
    }

    [Fact]
    public async Task Email_removal_is_bound_to_its_own_purpose_and_session()
    {
        await using var host = await Host.Start(authLimit: 30);
        var email = Mock.Get(host.Services.GetRequiredService<IUserEmailService>());
        string? code = null;
        email.Setup(m => m.QueueTwoFactorCodeEmail("first@example.test", It.IsAny<string>(), It.IsAny<string?>()))
            .Callback<string, string, string?>((_, sent, _) => code = sent);
        await host.Login("first@example.test");
        async Task<string> Challenge()
        {
            using var start = await host.Post("/api/users/me/security/email/start", new { });
            return (await start.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("challengeToken").GetString()!;
        }
        var challengeToken = await Challenge();
        var enrollmentCode = code;
        using var enrollment = await host.Post("/api/users/me/security/enable", new { method = "email", challengeToken, code });
        Assert.Equal(HttpStatusCode.OK, enrollment.StatusCode);
        using var replay = await host.Post("/api/users/me/security/disable", new { challengeToken, code = enrollmentCode });
        Assert.Equal(HttpStatusCode.BadRequest, replay.StatusCode);
        var token = await Challenge();
        await using var scope = host.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var session = (await db.LoginActivities.SingleAsync()).LoginActivityId;
        var proof = await db.UserTwoFactorCodes.SingleAsync(x => !x.IsUsed);
        Assert.Equal(FactorChangesForTest(session), proof.ChallengeToken);
        string FactorChangesForTest(long id) => SecondFactor.Digest($"remove:{id}", token);
        proof.ChallengeToken = FactorChangesForTest(session + 1);
        await db.SaveChangesAsync();
        using var foreign = await host.Post("/api/users/me/security/disable", new { challengeToken = token, code });
        Assert.Equal(HttpStatusCode.BadRequest, foreign.StatusCode);
        proof.ChallengeToken = FactorChangesForTest(session);
        await db.SaveChangesAsync();
        using var valid = await host.Post("/api/users/me/security/disable", new { challengeToken = token, code });
        Assert.Equal(HttpStatusCode.OK, valid.StatusCode);
    }

    [Fact]
    public async Task Admin_password_and_approved_QR_require_a_second_proof_before_issuing_a_session()
    {
        await using var host = await Host.Start(adminMfa: true);
        var email = Mock.Get(host.Services.GetRequiredService<IUserEmailService>());
        string? code = null;
        email.Setup(m => m.QueueTwoFactorCodeEmail("first@example.test", It.IsAny<string>(), It.IsAny<string?>()))
            .Callback<string, string, string?>((_, sent, _) => code = sent);
        await using var scope = host.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = await db.TenantUsers.SingleAsync(x => x.UserId == 1);
        user.IsAdmin = true;
        await db.SaveChangesAsync();
        using var login = await host.Client.PostAsJsonAsync("/api/auth/login", new { email = user.UserName, password = "Test-password-123!" });
        var challenge = await login.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(challenge.GetProperty("requiresTwoFactor").GetBoolean());
        Assert.Empty(db.LoginActivities);
        Assert.Empty(db.UserRefreshTokens);
        var token = challenge.GetProperty("twoFactorToken").GetString();
        using var verified = await host.Client.PostAsJsonAsync("/api/auth/twofactor/verify", new { twoFactorToken = token, code });
        Assert.Equal(HttpStatusCode.OK, verified.StatusCode);
        var setup = await verified.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("admin_setup", setup.GetProperty("twoFactorMethod").GetString());
        Assert.True(setup.GetProperty("requiresTwoFactor").GetBoolean());
        Assert.Empty(db.LoginActivities);
        Assert.Empty(db.UserRefreshTokens);
        Assert.Equal(HttpStatusCode.Unauthorized, (await host.Client.GetAsync("/api/auth/session")).StatusCode);
        var setupProof = setup.GetProperty("twoFactorToken").GetString();
        var setupKey = setup.GetProperty("setupManualKey").GetString()!;
        var totp = new OtpNet.Totp(OtpNet.Base32Encoding.ToBytes(setupKey));
        var enrollmentCode = totp.ComputeTotp();
        using var enrollment = await host.Client.PostAsJsonAsync("/api/auth/twofactor/verify",
            new { twoFactorToken = setupProof, code = enrollmentCode });
        Assert.Equal(HttpStatusCode.OK, enrollment.StatusCode);
        email.Verify(m => m.QueueFactorChangeNotice("first@example.test", true), Times.Once);
        Assert.Equal("TwoFactor", (await db.LoginActivities.SingleAsync()).LoginMethod);
        Assert.Equal(HttpStatusCode.OK, (await host.Client.GetAsync("/api/auth/session")).StatusCode);
        var id = Guid.NewGuid();
        var secret = Guid.NewGuid().ToString("N");
        db.AuthQrLoginChallenges.Add(new AuthQrLoginChallenge { AuthQrLoginChallengeId = id, ApprovedByUserId = 1,
            SecretHash = System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(secret)),
            ApprovedAtUtc = DateTime.UtcNow, CreatedAtUtc = DateTime.UtcNow, ExpiresAtUtc = DateTime.UtcNow.AddMinutes(1) });
        await db.SaveChangesAsync();
        using var other = new HttpClient { BaseAddress = host.Client.BaseAddress };
        using var approval = await other.PostAsJsonAsync("/api/auth/qr/status", new { challengeId = id, secret });
        var pending = (await approval.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("auth");
        Assert.True(pending.GetProperty("requiresTwoFactor").GetBoolean());
        Assert.Equal(HttpStatusCode.Unauthorized, (await other.GetAsync("/api/auth/session")).StatusCode);
        Assert.Equal(1, await db.LoginActivities.CountAsync());
        Assert.Equal("google_authenticator", pending.GetProperty("twoFactorMethod").GetString());
        code = new[] { 30, -30, 60 }.Select(offset => totp.ComputeTotp(DateTime.UtcNow.AddSeconds(offset))).First(c => c != enrollmentCode);
        using var completed = await other.PostAsJsonAsync("/api/auth/twofactor/verify",
            new { twoFactorToken = pending.GetProperty("twoFactorToken").GetString(), code });
        Assert.Equal(HttpStatusCode.OK, completed.StatusCode);
        Assert.Equal(2, await db.LoginActivities.CountAsync(x => x.LoginMethod == "TwoFactor"));
    }

    [Fact]
    public async Task A_changed_role_or_tenant_invalidates_existing_credentials()
    {
        await using var host = await Host.Start();
        await host.Login("first@example.test");
        await using var scope = host.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = await db.TenantUsers.SingleAsync(x => x.UserId == 1);
        user.IsAdmin = true;
        await db.SaveChangesAsync();
        Assert.Equal(HttpStatusCode.Unauthorized, (await host.Client.GetAsync("/api/auth/session")).StatusCode);
        user.IsAdmin = false;
        user.TenantId++;
        await db.SaveChangesAsync();
        Assert.Equal(HttpStatusCode.Unauthorized, (await host.Client.GetAsync("/api/auth/session")).StatusCode);
    }

    private sealed class Host(WebApplication app, HttpClient client, CookieContainer cookies) : IAsyncDisposable
    {
        public IServiceProvider Services => app.Services;
        public HttpClient Client => client;
        public CookieContainer Cookies => cookies;
        public int Writes;
        public string RequestToken => Uri.UnescapeDataString(cookies.GetCookies(client.BaseAddress!)["XSRF-TOKEN"]!.Value);
        public async Task Login(string email) => (await client.PostAsJsonAsync("/api/auth/login", new { email, password = "Test-password-123!" })).EnsureSuccessStatusCode();
        public async Task<HttpResponseMessage> Post(string path, object body)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = JsonContent.Create(body) };
            request.Headers.Add("X-XSRF-TOKEN", RequestToken);
            return await client.SendAsync(request);
        }
        public Task<HttpResponseMessage> Mutate(string? token)
        {
            var request = new HttpRequestMessage(HttpMethod.Post, "/api/antiforgery-test");
            if (token is not null) request.Headers.Add("X-XSRF-TOKEN", token);
            return client.SendAsync(request);
        }
        public static async Task<Host> Start(IEmailSender? emailSender = null, int authLimit = 10, bool adminMfa = false)
        {
            var listener = new TcpListener(IPAddress.Loopback, 0);
            listener.Start();
            var port = ((IPEndPoint)listener.LocalEndpoint).Port;
            listener.Stop();
            var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Development" });
            builder.WebHost.UseUrls($"http://127.0.0.1:{port}");
            builder.Logging.ClearProviders();
            builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Security:AuthRequestsPerMinute"] = authLimit.ToString(),
                ["Security:RequireAdminMfa"] = adminMfa.ToString(),
                ["Jwt:Issuer"] = "csrf-tests", ["Jwt:Audience"] = "csrf-tests", ["Jwt:Secret"] = "AntiforgeryTestsOnly-SigningKey-1234567890",
                ["ConnectionStrings:PostgreSql"] = "Host=localhost;Database=unused;Username=test;Password=test",
                ["DeepSeekHarness:Enabled"] = "false", ["ApplicationMcp:Enabled"] = "false"
            });
            builder.Services.AddApplication().AddInfrastructure(builder.Configuration).AddPresentation(builder.Configuration, builder.Environment);
            builder.Services.AddControllers().AddApplicationPart(typeof(AuthController).Assembly);
            builder.Services.RemoveAll<IHostedService>();
            var options = new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString())
                .ConfigureWarnings(x => x.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options;
            builder.Services.AddScoped(_ => new AppDbContext(options));
            if (emailSender is null) builder.Services.AddSingleton(Mock.Of<IUserEmailService>());
            else
            {
                builder.Services.AddSingleton(emailSender);
                builder.Services.AddHostedService<QueuedHostedService>();
            }
            var app = builder.Build();
            app.UsePresentation();
            var cookies = new CookieContainer();
            var host = new Host(app, new HttpClient(new HttpClientHandler { CookieContainer = cookies }) { BaseAddress = new Uri($"http://127.0.0.1:{port}") }, cookies);
            app.MapPost("/api/antiforgery-test", (ClaimsPrincipal user) =>
            {
                Interlocked.Increment(ref host.Writes);
                return Results.Text(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
            }).RequireAuthorization();
            await using (var scope = app.Services.CreateAsyncScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                db.TenantTypes.Add(new TenantType { Code = "USER", Name = "User", IsActive = true });
                foreach (var (id, email) in new[] { (1, "first@example.test"), (2, "second@example.test") })
                    db.TenantUsers.Add(new TenantUser { UserId = id, TenantId = id, UserName = email, FirstName = "Test", DisplayName = "Test", IsActive = true, IsEmailVerified = true, Password = PasswordSecurity.Hash("Test-password-123!"), CreatedOn = DateTime.UtcNow, LastLoginAtUtc = DateTime.UtcNow });
                await db.SaveChangesAsync();
            }
            await app.StartAsync();
            return host;
        }
        public async ValueTask DisposeAsync() { client.Dispose(); await app.StopAsync(); await app.DisposeAsync(); }
    }
}
