using System.Net;
using System.Net.Http.Headers;
using API.Data;
using API.Security;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Xunit;

namespace API.IntegrationTests;

public sealed class LocalPostgresSsoFactAttribute : FactAttribute
{
    public LocalPostgresSsoFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("PRISTA_TEST_POSTGRES")))
            Skip = "Set PRISTA_TEST_POSTGRES to a local PostgreSQL connection with CREATE DATABASE permission.";
    }
}

public sealed partial class ApplicationMcpTests
{
    [LocalPostgresSsoFact]
    public async Task Real_postgres_accepts_a_totp_step_only_once_across_two_API_instances()
    {
        await using var database = await PostgresTestDatabase.Create(Environment.GetEnvironmentVariable("PRISTA_TEST_POSTGRES")!);
        var options = new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(database.ConnectionString).Options;
        await using var first = new AppDbContext(options);
        await using var second = new AppDbContext(options);
        await first.Database.EnsureCreatedAsync();
        var factors = new SecondFactor(new EphemeralDataProtectionProvider());
        var secret = TotpUtility.GenerateBase32Secret();
        var owner = await first.TenantUsers.SingleAsync(x => x.UserId == 1);
        owner.TwoFactorSecret = factors.Protect(owner.UserId, secret);
        owner.TwoFactorEnabled = true;
        owner.TwoFactorMethod = "google_authenticator";
        await first.SaveChangesAsync();
        var other = await second.TenantUsers.SingleAsync(x => x.UserId == owner.UserId);
        var code = new OtpNet.Totp(OtpNet.Base32Encoding.ToBytes(secret)).ComputeTotp();
        // Both validators read before either API instance commits its successful request.
        Assert.True(await factors.VerifyAuthenticatorAsync(first, owner, code));
        Assert.True(await factors.VerifyAuthenticatorAsync(second, other, code));
        await first.SaveChangesAsync();
        var rejected = await Assert.ThrowsAsync<DbUpdateException>(() => second.SaveChangesAsync());
        Assert.Equal(PostgresErrorCodes.UniqueViolation, Assert.IsType<PostgresException>(rejected.InnerException).SqlState);
        Assert.Contains(rejected.Entries, entry => entry.Entity is API.Models.UserTwoFactorCode { Method: "totp_used" });
        second.ChangeTracker.Clear();
        Assert.False(await factors.VerifyAuthenticatorAsync(second, other, code));
        Assert.Equal(1, await second.UserTwoFactorCodes.CountAsync(x => x.Method == "totp_used" && x.IsUsed));
    }

    [LocalPostgresSsoFact]
    public async Task Real_postgres_central_logout_endpoint_revokes_all_independent_app_sessions()
    {
        await using var database = await PostgresTestDatabase.Create(Environment.GetEnvironmentVariable("PRISTA_TEST_POSTGRES")!);
        await using var environment = await MultiAppEnvironment.Start(database.ConnectionString);
        var browsers = environment.Destinations.Select(destination => destination.Browser()).ToArray();
        try
        {
            for (var index = 0; index < browsers.Length; index++)
            {
                await environment.Direct(environment.Destinations[index], browsers[index], null, "/api/me");
                using var allowed = await browsers[index].GetAsync("/api/me");
                Assert.Equal(HttpStatusCode.OK, allowed.StatusCode);
            }
            using var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/logout");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", environment.Central.UserToken);
            using var logout = await environment.Central.Client.SendAsync(request);
            Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
            await using var scope = environment.Central.App.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.True((await db.LoginActivities.SingleAsync(x => x.LoginActivityId == 22)).IsRevoked);
            foreach (var browser in browsers)
            {
                using var denied = await browser.GetAsync("/api/me");
                Assert.Equal(HttpStatusCode.Unauthorized, denied.StatusCode);
            }
        }
        finally { foreach (var browser in browsers) browser.Dispose(); }
    }

    private sealed class PostgresTestDatabase(string adminConnection, string connectionString, string name) : IAsyncDisposable
    {
        public string ConnectionString => connectionString;
        public static async Task<PostgresTestDatabase> Create(string source)
        {
            var settings = new NpgsqlConnectionStringBuilder(source);
            var host = settings.Host ?? "";
            if (!host.Equals("localhost", StringComparison.OrdinalIgnoreCase) &&
                !(IPAddress.TryParse(host, out var address) && IPAddress.IsLoopback(address)))
                throw new InvalidOperationException("Disposable database verification is restricted to a local PostgreSQL server.");
            var name = "prista_sso_test_" + Guid.NewGuid().ToString("N");
            settings.Database = "postgres"; settings.Pooling = false; settings.IncludeErrorDetail = false;
            var adminConnection = settings.ConnectionString;
            await using var admin = new NpgsqlConnection(adminConnection);
            await admin.OpenAsync();
            await using var create = new NpgsqlCommand($"CREATE DATABASE \"{name}\"", admin);
            await create.ExecuteNonQueryAsync();
            settings.Database = name;
            return new(adminConnection, settings.ConnectionString, name);
        }
        public async ValueTask DisposeAsync()
        {
            if (!System.Text.RegularExpressions.Regex.IsMatch(name, "^prista_sso_test_[a-f0-9]{32}$"))
                throw new InvalidOperationException("Refusing to remove an unexpected database name.");
            await using var admin = new NpgsqlConnection(adminConnection);
            await admin.OpenAsync();
            await using var drop = new NpgsqlCommand($"DROP DATABASE \"{name}\" WITH (FORCE)", admin);
            await drop.ExecuteNonQueryAsync();
        }
    }
}
