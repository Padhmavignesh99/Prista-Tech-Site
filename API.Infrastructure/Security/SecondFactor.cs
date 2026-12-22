using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Configuration;
using API.Models;
using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;

namespace API.Security;

public sealed class SecondFactor(IDataProtectionProvider protection)
{
    public static bool RequireAdminProof(IHostEnvironment environment, IConfiguration configuration) =>
        !environment.IsDevelopment() || configuration.GetValue<bool>("Security:RequireAdminMfa");

    public static bool HasAuthenticator(bool enabled, string? method) =>
        enabled && method is "google_authenticator" or "third_party_app";

    private IDataProtector AdminSetup(long owner) => protection.CreateProtector("Prista.AdminEnrollment.v1",
        owner.ToString(System.Globalization.CultureInfo.InvariantCulture));

    public string CreateAdminSetup(long owner, string secret) => AdminSetup(owner).Protect(secret);

    public async Task<bool> EnrollAdminAsync(AppDbContext db, TenantUser user, string proof, string code)
    {
        if (!user.IsAdmin || !user.IsEmailVerified || HasAuthenticator(user.TwoFactorEnabled, user.TwoFactorMethod)) return false;
        string secret;
        try { secret = AdminSetup(user.UserId).Unprotect(proof); }
        catch (CryptographicException) { return false; }
        if (!await ReserveCodeAsync(db, user.UserId, secret, code)) return false;
        user.TwoFactorEnabled = true;
        user.TwoFactorMethod = "google_authenticator";
        user.TwoFactorSecret = Protect(user.UserId, secret);
        return true;
    }

    private const string Prefix = "dp1:";
    private IDataProtector Protector(long userId) =>
        protection.CreateProtector("Prista.Totp.v1", userId.ToString(System.Globalization.CultureInfo.InvariantCulture));

    public string Protect(long userId, string secret) => Prefix + Protector(userId).Protect(secret);

    public async Task<bool> VerifyAuthenticatorAsync(AppDbContext db, TenantUser user, string code)
    {
        if (string.IsNullOrWhiteSpace(user.TwoFactorSecret)) return false;
        var legacy = !user.TwoFactorSecret.StartsWith(Prefix, StringComparison.Ordinal);
        var secret = legacy ? user.TwoFactorSecret : Protector(user.UserId).Unprotect(user.TwoFactorSecret[Prefix.Length..]);
        if (!await ReserveCodeAsync(db, user.UserId, secret, code)) return false;
        if (legacy) user.TwoFactorSecret = Protect(user.UserId, secret);
        return true;
    }

    private static async Task<bool> ReserveCodeAsync(AppDbContext db, long userId, string secret, string code)
    {
        if (!TotpUtility.TryMatchCode(secret, code, out var step)) return false;
        // One marker per account, authenticator and time step across every verification path.
        // The unique challenge index arbitrates simultaneous requests on different API instances.
        var marker = Digest(FormattableString.Invariant($"totp:{userId}:{step}"), secret);
        if (db.UserTwoFactorCodes.Local.Any(x => x.ChallengeToken == marker) ||
            await db.UserTwoFactorCodes.AnyAsync(x => x.ChallengeToken == marker)) return false;
        var now = DateTime.UtcNow;
        db.UserTwoFactorCodes.Add(new UserTwoFactorCode
        {
            UserId = userId, Method = "totp_used", ChallengeToken = marker, Code = "0",
            IsUsed = true, CreatedAtUtc = now, ExpiresAtUtc = now.AddMinutes(10)
        });
        return true;
    }

    public static async Task IssueEnrollment(AppDbContext db, long userId, long sessionId, string secret)
    {
        var now = DateTime.UtcNow;
        db.UserTwoFactorCodes.Add(new UserTwoFactorCode
        {
            UserId = userId, Method = "totp_setup", CreatedAtUtc = now, ExpiresAtUtc = now.AddMinutes(10),
            ChallengeToken = Digest($"setup:{sessionId}", secret), Code = "0"
        });
        await db.SaveChangesAsync();
    }

    public static async Task<bool> ConfirmEnrollment(AppDbContext db, long userId, long sessionId, string secret, string code)
    {
        if (secret.Length != 32) return false;
        var digest = Digest($"setup:{sessionId}", secret);
        var challenge = await db.UserTwoFactorCodes.SingleOrDefaultAsync(x => x.UserId == userId &&
            x.ChallengeToken == digest && x.Method == "totp_setup" && !x.IsUsed);
        if (challenge is null || challenge.ExpiresAtUtc <= DateTime.UtcNow) return false;
        if (await ReserveCodeAsync(db, userId, secret, code))
        {
            // The caller saves the consumed challenge and the protected secret together.
            challenge.IsUsed = true;
            return true;
        }
        Fail(challenge);
        await db.SaveChangesAsync();
        return false;
    }

    public static string Digest(string purpose, string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(purpose + ":" + token)));

    // The random challenge is held by the client. Only its digest and an
    // attempt counter plus an 8-byte verifier fit the existing database fields.
    public static string Verifier(string token, string? code) => "0" + (code is null ? "" :
        Convert.ToBase64String(HMACSHA256.HashData(Encoding.UTF8.GetBytes(token), Encoding.UTF8.GetBytes(code)), 0, 8).TrimEnd('='));

    public static bool Matches(UserTwoFactorCode challenge, string token, string code) =>
        challenge.Code is { Length: 12 } stored && CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(stored[1..]), Encoding.ASCII.GetBytes(Verifier(token, code)[1..]));

    public static void Fail(UserTwoFactorCode challenge)
    {
        if (challenge.Code is not { Length: > 0 } stored || stored[0] is < '0' or >= '4') challenge.IsUsed = true;
        else challenge.Code = (char)(stored[0] + 1) + stored[1..];
    }
}
