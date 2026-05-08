using System.Security.Cryptography;
using System.Text;

namespace API.Security;

public static class PasswordSecurity
{
    private const string Sha256Prefix = "sha256:";

    public static string Hash(string plainText)
    {
        var value = (plainText ?? string.Empty).Trim();
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(value));
        return Sha256Prefix + Convert.ToHexString(bytes).ToLowerInvariant();
    }

    public static bool Verify(string? stored, string? plainText)
    {
        if (string.IsNullOrWhiteSpace(stored))
        {
            return false;
        }

        var rawInput = (plainText ?? string.Empty).Trim();
        var normalizedStored = stored.Trim();
        if (normalizedStored.StartsWith(Sha256Prefix, StringComparison.OrdinalIgnoreCase))
        {
            return string.Equals(normalizedStored, Hash(rawInput), StringComparison.OrdinalIgnoreCase);
        }

        // Backward compatibility for legacy plain-text records.
        return string.Equals(normalizedStored, rawInput, StringComparison.Ordinal);
    }
}
