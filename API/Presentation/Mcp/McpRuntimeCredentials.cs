using System.Collections.Concurrent;
using System.Security.Cryptography;
using API.Services;

namespace API.Presentation.Mcp;

public sealed record McpRuntimeGrant(HarnessAccess Access, string AccessToken);

/// <summary>Process-local credentials accepted exclusively by the /mcp transport.</summary>
public sealed class McpRuntimeCredentials(TimeProvider clock)
{
    private readonly ConcurrentDictionary<string, McpRuntimeGrant> _grants = new();
    public string Issue(HarnessAccess access, string accessToken)
    {
        foreach (var pair in _grants.Where(x => x.Value.Access.ExpiresAtUtc <= clock.GetUtcNow().UtcDateTime))
            _grants.TryRemove(pair.Key, out _);
        var token = "pmcp_" + Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        _grants[token] = new(access, accessToken);
        return token;
    }
    public McpRuntimeGrant? Resolve(string token) => _grants.TryGetValue(token, out var grant) &&
        grant.Access.ExpiresAtUtc > clock.GetUtcNow().UtcDateTime ? grant : null;
    public void RevokeRuntime(string runtimeId)
    {
        foreach (var pair in _grants.Where(x => x.Value.Access.RuntimeId == runtimeId)) _grants.TryRemove(pair.Key, out _);
    }
}
