using API.Data;
using API.Models;
using API.Security;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace API.IntegrationTests;

public sealed class AuthenticationSecurityTests
{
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
