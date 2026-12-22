using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace API.Services;

public sealed record TurnAccess(string[] Urls, string Username, string Credential);

// Coturn REST credentials are delivered only to the admitted connection.
// The opaque per-issuance suffix keeps account identities out of relay logs.
public sealed class WorkspaceTurn(IConfiguration config, TimeProvider clock)
{
    public TurnAccess? Issue()
    {
        var urls = config.GetSection("WorkspaceTurn:Urls").Get<string[]>() ?? [];
        if (urls.Length == 0) return null;
        var secret = config["WorkspaceTurn:SharedSecret"];
        if (string.IsNullOrWhiteSpace(secret) || Encoding.UTF8.GetByteCount(secret) < 32 ||
            urls.Any(url => !ValidUrl(url)))
            throw new InvalidOperationException("WorkspaceTurn requires trusted TURN URLs and a server-only shared secret of at least 32 bytes.");
        var ttl = Math.Clamp(config.GetValue("WorkspaceTurn:LifetimeSeconds", 3600), 300, 14400);
        var expires = clock.GetUtcNow().ToUnixTimeSeconds() + ttl;
        var username = FormattableString.Invariant($"{expires}:{Convert.ToHexString(RandomNumberGenerator.GetBytes(16))}");
        var mac = HMACSHA1.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(username));
        return new(urls, username, Convert.ToBase64String(mac));
    }

    private static bool ValidUrl(string url)
    {
        if (string.IsNullOrWhiteSpace(url) || url.Length > 512) return false;
        var match = Regex.Match(url, @"\Aturns?:(?<host>\[[a-fA-F0-9:]+\]|[A-Za-z0-9.-]+)(?::(?<port>[0-9]{1,5}))?(?:\?transport=(tcp|udp))?\z", RegexOptions.CultureInvariant);
        return match.Success && Uri.CheckHostName(match.Groups["host"].Value) != UriHostNameType.Unknown &&
            (!match.Groups["port"].Success || int.Parse(match.Groups["port"].Value) is > 0 and <= 65535);
    }
}
