using API.Data;
using API.Presentation.Composition;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.Http;
using API.Models;
using API.Security;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace API.IntegrationTests;

public sealed class AuthenticationSecurityTests
{
    [Theory]
    [InlineData("disabled", true)]
    [InlineData("complete", true)]
    [InlineData("missing", false)]
    [InlineData("short", false)]
    [InlineData("duplicate", false)]
    [InlineData("jwt", false)]
    [InlineData("connector", false)]
    public void Production_payment_and_connector_secrets_must_be_distinct_before_loading_a_certificate(string scenario, bool accepted)
    {
        var builder = Microsoft.AspNetCore.Builder.WebApplication.CreateBuilder(
            new Microsoft.AspNetCore.Builder.WebApplicationOptions { EnvironmentName = "Production" });
        builder.Configuration.Sources.Clear();
        var jwt = Guid.NewGuid().ToString("N");
        var key = Guid.NewGuid().ToString("N");
        var webhook = Guid.NewGuid().ToString("N");
        builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["DatabaseSettings:DBProvider"] = "SqlServer",
            ["ConnectionStrings:SqlServer"] = "Server=example.test;Encrypt=True;TrustServerCertificate=False",
            ["AllowedHosts"] = "api.example.test",
            ["ApplicationMcp:Enabled"] = "false",
            ["PurchasedApps:FrontendOrigin"] = "https://shop.example.test",
            ["Jwt:Secret"] = jwt,
            ["Razorpay:KeyId"] = scenario == "disabled" ? "" : "rzp_test_fixture",
            ["Razorpay:KeySecret"] = scenario == "disabled" ? "" : key,
            ["Razorpay:WebhookSecret"] = scenario switch
            {
                "disabled" or "missing" => "", "short" => "short", "duplicate" => key, "jwt" => jwt, _ => webhook
            },
            ["PurchasedApps:Connectors:0:Enabled"] = "true",
            ["PurchasedApps:Connectors:0:ApiOrigin"] = "https://app.example.test",
            ["PurchasedApps:Connectors:0:FrontendOrigin"] = "https://app.example.test",
            ["PurchasedApps:Connectors:0:SecretReference"] = "PurchasedAppSecrets:Test",
            ["PurchasedAppSecrets:Test"] = scenario == "connector" ? webhook : Guid.NewGuid().ToString("N")
        });
        // The absent certificate stops successful validation before any data or network access.
        var failure = Assert.Throws<InvalidOperationException>(() => builder.ConfigureSecurity(migration: false));
        Assert.Contains(accepted ? "DataProtection:CertificatePath" : scenario == "connector" ? "Enabled connectors" : "Configure Razorpay", failure.Message);
        foreach (var value in new[] { jwt, key, webhook }) Assert.DoesNotContain(value, failure.Message);
    }

    [Fact]
    public void Second_factor_verifiers_are_purpose_bound_and_lock_after_five_failures()
    {
        var token = Guid.NewGuid().ToString("N");
        var challenge = new UserTwoFactorCode { Code = SecondFactor.Verifier(token, "123456") };
        Assert.NotEqual("123456", challenge.Code);
        Assert.True(SecondFactor.Matches(challenge, token, "123456"));
        Assert.False(SecondFactor.Matches(challenge, token, "123457"));
        Assert.False(SecondFactor.Matches(challenge, "different", "123456"));
        Assert.NotEqual(SecondFactor.Digest("login", token), SecondFactor.Digest("enroll", token));
        for (var attempt = 0; attempt < 5; attempt++) SecondFactor.Fail(challenge);
        Assert.True(challenge.IsUsed);
    }

    [Fact]
    public async Task Encrypted_authenticator_secrets_are_bound_to_their_owner_and_codes_are_single_use()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var service = new SecondFactor(new EphemeralDataProtectionProvider());
        var key = TotpUtility.GenerateBase32Secret();
        var user = new TenantUser { UserId = 42, TwoFactorSecret = key };
        var code = new OtpNet.Totp(OtpNet.Base32Encoding.ToBytes(key)).ComputeTotp();
        Assert.True(await service.VerifyAuthenticatorAsync(db, user, code));
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
        Assert.DoesNotContain(key, user.TwoFactorSecret);
        Assert.False(await service.VerifyAuthenticatorAsync(db, user, code));
        user.UserId++;
        await Assert.ThrowsAnyAsync<System.Security.Cryptography.CryptographicException>(() => service.VerifyAuthenticatorAsync(db, user, code));
    }

    [Theory]
    [InlineData("PostgreSql", "Host=example.test;SSL Mode=VerifyFull", true)]
    [InlineData("PostgreSql", "Host=example.test;SSL Mode=Require", false)]
    [InlineData("SqlServer", "Server=example.test;Encrypt=True;TrustServerCertificate=False", true)]
    [InlineData("SqlServer", "Server=example.test;Encrypt=True;TrustServerCertificate=True", false)]
    [InlineData("SqlServer", "Server=example.test;Encrypt=False", false)]
    public void Database_transport_requires_certificate_verification(string provider, string connection, bool valid)
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        { ["DatabaseSettings:DBProvider"] = provider, ["ConnectionStrings:" + provider] = connection }).Build();
        if (valid) SecurityConfiguration.ValidateDatabase(config);
        else Assert.Throws<InvalidOperationException>(() => SecurityConfiguration.ValidateDatabase(config));
    }

    [Theory]
    [InlineData("https://untrusted.example", 0, 403)]
    [InlineData("null", 1, 403)]
    [InlineData("https://store.example", 1048577, 413)]
    [InlineData("https://store.example", 32, 204)]
    public async Task Mcp_validates_origins_and_body_size_before_dispatch(string origin, long length, int expected)
    {
        var context = new DefaultHttpContext();
        context.Request.Path = "/mcp";
        context.Request.Method = "POST";
        context.Request.Headers.Origin = origin;
        context.Request.ContentLength = length;
        await new RequestSecurity(["https://store.example"]).Validate(context, c =>
        {
            c.Response.StatusCode = 204;
            return Task.CompletedTask;
        });
        Assert.Equal(expected, context.Response.StatusCode);
    }

    [Fact]
    public void Passwords_use_identity_v3_hashes_and_verify_without_plaintext()
    {
        const string password = "Correct horse battery staple!";
        var hash = PasswordSecurity.Hash(password);

        Assert.StartsWith("AQAAAA", hash);
        Assert.DoesNotContain(password, hash, StringComparison.Ordinal);
        Assert.True(PasswordSecurity.Verify(hash, password));
        Assert.False(PasswordSecurity.Verify(hash, "wrong password"));
        Assert.False(PasswordSecurity.NeedsRehash(hash));
    }

    [Fact]
    public void Legacy_sha256_hashes_can_be_verified_only_for_upgrade()
    {
        const string legacy = "sha256:ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f";

        Assert.True(PasswordSecurity.Verify(legacy, "password123"));
        Assert.True(PasswordSecurity.NeedsRehash(legacy));
    }

    [Fact]
    public void Security_tables_have_bounded_fields_and_required_indexes()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=(localdb)\\mssqllocaldb;Database=AuthenticationSecurityModel;Trusted_Connection=True")
            .Options;
        using var db = new AppDbContext(options);

        var history = db.Model.FindEntityType(typeof(UserLoginHistory));
        var audit = db.Model.FindEntityType(typeof(SecurityAuditLog));
        var refresh = db.Model.FindEntityType(typeof(UserRefreshToken));

        Assert.NotNull(history);
        Assert.Equal(256, history.FindProperty(nameof(UserLoginHistory.LoginIdentifier))?.GetMaxLength());
        Assert.Equal(1000, history.FindProperty(nameof(UserLoginHistory.UserAgent))?.GetMaxLength());
        Assert.Contains(history.GetIndexes(), x => x.Properties.Select(p => p.Name).SequenceEqual([nameof(UserLoginHistory.UserId), nameof(UserLoginHistory.CreatedAtUtc)]));
        Assert.NotNull(audit);
        Assert.Equal(80, audit.FindProperty(nameof(SecurityAuditLog.EventType))?.GetMaxLength());
        Assert.NotNull(refresh);
        Assert.Equal(32, refresh.FindProperty(nameof(UserRefreshToken.TokenHash))?.GetMaxLength());
        Assert.Contains(refresh.GetIndexes(), x => x.IsUnique && x.Properties.Single().Name == nameof(UserRefreshToken.TokenHash));
    }
}
