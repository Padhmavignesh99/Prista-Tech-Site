using System.Collections.Concurrent;
using System.Security.Cryptography;
using API.Services;

namespace API.Presentation.Mcp;

public sealed record McpRuntimeGrant(HarnessAccess Access, string AccessToken);

/// <summary>Process-local credentials accepted exclusively by the /mcp transport.</summary>
public sealed class McpRuntimeCredentials(TimeProvider clock)
{
    private readonly ConcurrentDictionary<string, McpRuntimeGrant> _grants = new();
    private readonly object _gate = new();
    private readonly ConcurrentDictionary<string, DateTime> _synchronized = new();
    public string Issue(HarnessAccess access, string accessToken)
    {
        lock (_gate)
        {
        foreach (var pair in _grants.Where(x => x.Value.Access.ExpiresAtUtc <= clock.GetUtcNow().UtcDateTime))
            if (pair.Value.Access.RuntimeId != access.RuntimeId)
            { _grants.TryRemove(pair.Key, out _); _synchronized.TryRemove(pair.Key, out _); }
        var existing = _grants.FirstOrDefault(x => x.Value.Access.RuntimeId == access.RuntimeId &&
            x.Value.Access.Owner == access.Owner && x.Value.Access.LoginSessionId == access.LoginSessionId);
        if (existing.Key is not null)
        {
            if (existing.Value.Access.ExpiresAtUtc <= clock.GetUtcNow().UtcDateTime) _synchronized.TryRemove(existing.Key, out _);
            _grants[existing.Key] = new(access, accessToken);
            return existing.Key;
        }
        RevokeRuntime(access.RuntimeId);
        var token = "pmcp_" + Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        _grants[token] = new(access, accessToken);
        return token;
        }
    }
    public McpRuntimeGrant? Resolve(string token) => _grants.TryGetValue(token, out var grant) &&
        grant.Access.ExpiresAtUtc > clock.GetUtcNow().UtcDateTime ? grant : null;
    public void MarkToolsSynchronized(string token)
    {
        if (Resolve(token) is not null) _synchronized[token] = clock.GetUtcNow().UtcDateTime;
    }
    public void ClearToolsSynchronization(string token) => _synchronized.TryRemove(token, out _);
    public bool HasSynchronizedTools(HarnessOwner owner, long loginSessionId) => _grants.Any(x =>
        x.Value.Access.Owner == owner && x.Value.Access.LoginSessionId == loginSessionId &&
        x.Value.Access.ExpiresAtUtc > clock.GetUtcNow().UtcDateTime && _synchronized.ContainsKey(x.Key));
    public void MarkDisconnected(HarnessOwner owner, long loginSessionId)
    {
        foreach (var pair in _grants.Where(x => x.Value.Access.Owner == owner && x.Value.Access.LoginSessionId == loginSessionId))
            _synchronized.TryRemove(pair.Key, out _);
    }
    public void RevokeRuntime(string runtimeId)
    {
        lock (_gate)
        {
        foreach (var pair in _grants.Where(x => x.Value.Access.RuntimeId == runtimeId))
        { _grants.TryRemove(pair.Key, out _); _synchronized.TryRemove(pair.Key, out _); }
        }
    }
    public void RevokeSession(long sessionId)
    {
        lock (_gate)
        {
            foreach (var pair in _grants.Where(x => x.Value.Access.LoginSessionId == sessionId))
            { _grants.TryRemove(pair.Key, out _); _synchronized.TryRemove(pair.Key, out _); }
        }
    }
}
