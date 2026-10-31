using System.Collections.Concurrent;
using System.Security.Cryptography;

namespace API.Services;

public sealed record HarnessAccess(HarnessOwner Owner, long LoginSessionId, DateTime ExpiresAtUtc, string RuntimeId);

/// <summary>Opaque process-local grants. Restarting the API revokes all browser grants.</summary>
public sealed class HarnessAccessStore(TimeProvider clock)
{
    private readonly ConcurrentDictionary<string, (HarnessAccess Access, DateTime Deadline)> _tickets = new();
    private readonly ConcurrentDictionary<string, HarnessAccess> _sessions = new();
    private DateTime Now => clock.GetUtcNow().UtcDateTime;
    private static string Token() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));

    public string Issue(HarnessAccess access)
    {
        Prune();
        var ticket = Token();
        _tickets[ticket] = (access, Now.AddSeconds(60));
        return ticket;
    }

    public string? Exchange(string ticket, string runtimeId)
    {
        if (!_tickets.TryRemove(ticket, out var grant) || grant.Deadline <= Now ||
            grant.Access.ExpiresAtUtc <= Now || grant.Access.RuntimeId != runtimeId) return null;
        var session = Token();
        _sessions[session] = grant.Access;
        return session;
    }

    public HarnessAccess? Resolve(string? session, string runtimeId) =>
        session is not null && _sessions.TryGetValue(session, out var access) &&
        access.ExpiresAtUtc > Now && access.RuntimeId == runtimeId ? access : null;

    public void Revoke(long loginSessionId)
    {
        foreach (var pair in _tickets.Where(x => x.Value.Access.LoginSessionId == loginSessionId)) _tickets.TryRemove(pair.Key, out _);
        foreach (var pair in _sessions.Where(x => x.Value.LoginSessionId == loginSessionId)) _sessions.TryRemove(pair.Key, out _);
    }

    private void Prune()
    {
        foreach (var pair in _tickets.Where(x => x.Value.Deadline <= Now)) _tickets.TryRemove(pair.Key, out _);
        foreach (var pair in _sessions.Where(x => x.Value.ExpiresAtUtc <= Now)) _sessions.TryRemove(pair.Key, out _);
    }
}
