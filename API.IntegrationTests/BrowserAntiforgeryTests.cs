using System.Net;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Security.Claims;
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
        (await host.Client.PostAsJsonAsync("/api/auth/refresh", new { })).EnsureSuccessStatusCode();
        using var response = await host.Mutate(host.RequestToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("1", await response.Content.ReadAsStringAsync());
    }

    private sealed class Host(WebApplication app, HttpClient client, CookieContainer cookies) : IAsyncDisposable
    {
        public HttpClient Client => client;
        public CookieContainer Cookies => cookies;
        public int Writes;
        public string RequestToken => Uri.UnescapeDataString(cookies.GetCookies(client.BaseAddress!)["XSRF-TOKEN"]!.Value);
        public async Task Login(string email) => (await client.PostAsJsonAsync("/api/auth/login", new { email, password = "Test-password-123!" })).EnsureSuccessStatusCode();
        public Task<HttpResponseMessage> Mutate(string? token)
        {
            var request = new HttpRequestMessage(HttpMethod.Post, "/api/antiforgery-test");
            if (token is not null) request.Headers.Add("X-XSRF-TOKEN", token);
            return client.SendAsync(request);
        }
        public static async Task<Host> Start(IEmailSender? emailSender = null)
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
