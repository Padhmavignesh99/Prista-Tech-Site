using Microsoft.AspNetCore.Identity;
using System.Security.Cryptography;
using System.Text;

namespace API.Security;

public static class PasswordSecurity
{
    private const string Sha256Prefix = "sha256:";
    private static readonly PasswordHasher<object> Hasher = new();

    public static string Hash(string plainText)
    {
        return Hasher.HashPassword(new object(), plainText ?? string.Empty);
    }

    public static bool Verify(string? stored, string? plainText)
    {
        if (string.IsNullOrWhiteSpace(stored))
        {
            return false;
        }

        var rawInput = plainText ?? string.Empty;
        var normalizedStored = stored.Trim();
        if (normalizedStored.StartsWith(Sha256Prefix, StringComparison.OrdinalIgnoreCase))
        {
            var legacyHash = Sha256Prefix + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawInput.Trim()))).ToLowerInvariant();
            return CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(normalizedStored.ToLowerInvariant()), Encoding.ASCII.GetBytes(legacyHash));
        }

        if (normalizedStored.StartsWith("AQAAAA", StringComparison.Ordinal))
        {
            return Hasher.VerifyHashedPassword(new object(), normalizedStored, rawInput) != PasswordVerificationResult.Failed;
        }

        // Backward compatibility for legacy plain-text records.
        return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(normalizedStored), Encoding.UTF8.GetBytes(rawInput.Trim()));
    }

    public static bool NeedsRehash(string? stored) =>
        string.IsNullOrWhiteSpace(stored) || !stored.StartsWith("AQAAAA", StringComparison.Ordinal);
}
