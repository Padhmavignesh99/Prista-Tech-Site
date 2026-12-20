using System.Security.Claims;

namespace Prista.Sso;

public sealed record PristaTicketIdentity(string Issuer, long UserId, int TenantId, int SoftwareAppId,
    int? GroupId, string ContextKey, string Email, string FullName, Guid ExecutionId, string Purpose, string? SessionGrant = null, long? OwnerId = null);
public sealed record PristaSessionIdentity(string Issuer, long UserId, int TenantId, int SoftwareAppId,
    int? GroupId, string ContextKey, DateTimeOffset ExpiresAt, long? OwnerId = null);
public sealed record PristaGroupMember(string Id, string Name, bool IsAdmin);
public sealed record PristaGroupDirectory(string ContextKey, string Name, IReadOnlyList<PristaGroupMember> Members,
    int GroupId, long OwnerId);
public sealed record PristaSessionBinding(string Issuer, long UserId, int TenantId, int SoftwareAppId,
    int? GroupId, string ContextKey, string Grant);
public sealed record PristaLoginTransaction(int SoftwareAppId, string StateHash, string BrowserHash,
    string ProtectedPayload, DateTime ExpiresAtUtc);
public sealed record PristaSignInStart(string Destination);
public sealed record PristaSignInProof(string CodeVerifier, string ReturnUrl);

/// <summary>Persist only hashes and encrypted payloads. Consume must atomically return the payload once,
/// only when app, state, browser binding and expiration match. No in-memory production fallback.</summary>
public interface IPristaLoginTransactionStore
{
    Task Save(PristaLoginTransaction transaction, CancellationToken ct);
    Task<string?> Consume(int appId, string stateHash, string browserHash, DateTime nowUtc, CancellationToken ct);
}

/// <summary>Use (issuer,userId) as the unique external account key. Create passwordless standard users;
/// isolate workspace memberships, never merge by email, preserve local authorization. Return the app's
/// own signed session containing the verified context and grant; never issue an independent SSO refresh token.</summary>
public interface IPristaSsoSessionIssuer
{
    Task<object> Issue(PristaTicketIdentity identity, CancellationToken ct);
}

/// <summary>Resolve only from a verified local session and current local membership records.
/// A malformed or unavailable SSO binding must return null, never fall back to legacy authentication.</summary>
public interface IPristaSsoSessionResolver
{
    bool IsSsoSession(ClaimsPrincipal principal);
    Task<PristaSessionBinding?> Resolve(ClaimsPrincipal principal, CancellationToken ct);
}
