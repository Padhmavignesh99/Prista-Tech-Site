using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Prista.Sso;

namespace Prista.Tasks;

public sealed record PristaTaskAction(string Name, string Description, JsonElement InputSchema,
    JsonElement OutputSchema, string[] RequiredPermissions, [property: JsonRequired] bool ChangesData);
public sealed record PristaTaskRequest(Guid ExecutionId, string ActionName, JsonElement Input);
/// <summary>Multipart transport metadata. Bytes travel in the corresponding form part, never inside model JSON.</summary>
public sealed record PristaTaskAttachment(string Field, string Name, string ContentType, int SizeBytes, string Sha256);
public sealed record PristaTaskOutcome(string Status, string Message, JsonElement? Result = null, bool Verified = false);
public sealed record PristaTaskReceipt(Guid ExecutionId, int SoftwareAppId, long UserId, int TenantId,
    string ContextKey, string ActionName, string Status, string Message, JsonElement? Result = null, bool Verified = false);

/// <summary>Map verified central identity to the app's local account/workspace and normal permissions.
/// Never grant administrator privileges merely because the user owns an app license.</summary>
public interface IPristaTaskAuthorization
{
    Task<ClaimsPrincipal> Resolve(PristaTicketIdentity identity, CancellationToken ct);
    Task<bool> Permitted(ClaimsPrincipal principal, PristaTaskAction action, CancellationToken ct);
}

public interface IPristaTaskHandler
{
    PristaTaskAction Action { get; }
    Task<PristaTaskOutcome> Execute(ClaimsPrincipal principal, Guid executionId, JsonElement input, CancellationToken ct);
    // Only inspect/read back the original operation; never dispatch the write again.
    Task<PristaTaskOutcome> Recover(ClaimsPrincipal principal, PristaTaskReceipt receipt, CancellationToken ct) =>
        Task.FromResult(new PristaTaskOutcome("indeterminate", "Inspect the original operation before requesting another write.", receipt.Result));
}

public sealed record PristaStoredTask(string Scope, Guid ExecutionId, string InputHash, PristaTaskReceipt Receipt, string Revision);
/// <summary>Reservation must be atomic across replicas and durable before dispatch. Never expire a
/// reservation in a way that lets a duplicate UUID dispatch again. Updates must preserve input hash.</summary>
public interface IPristaTaskStore
{
    Task<bool> Reserve(PristaStoredTask execution, CancellationToken ct);
    Task<PristaStoredTask?> Read(string scope, Guid executionId, CancellationToken ct);
    Task<bool> Save(PristaStoredTask execution, CancellationToken ct);
}

public static class PristaTaskProtocol
{
    public const string Prefix = "/api/integrations/prista/tasks/v1";
    public const string TicketHeader = "X-Prista-Task-Ticket";
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    public static string Scope(PristaTicketIdentity identity) => JsonSerializer.Serialize(new object[]
        { identity.Issuer, identity.SoftwareAppId, identity.UserId, identity.TenantId, identity.ContextKey });
    public static string Hash(string action, JsonElement input) => Convert.ToHexString(SHA256.HashData(
        Encoding.UTF8.GetBytes(action + "\n" + Canonical(input))));
    private static string Canonical(JsonElement value) => value.ValueKind switch
    {
        JsonValueKind.Object => "{" + string.Join(',', value.EnumerateObject().OrderBy(p => p.Name, StringComparer.Ordinal)
            .Select(p => JsonSerializer.Serialize(p.Name) + ":" + Canonical(p.Value))) + "}",
        JsonValueKind.Array => "[" + string.Join(',', value.EnumerateArray().Select(Canonical)) + "]",
        _ => value.GetRawText()
    };
}
