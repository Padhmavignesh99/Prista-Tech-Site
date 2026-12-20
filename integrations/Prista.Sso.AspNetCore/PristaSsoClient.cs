using System.Diagnostics.Metrics;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Options;

namespace Prista.Sso;

public sealed class PristaSsoClient(IHttpClientFactory clients, IOptions<PristaSsoOptions> options, TimeProvider clock)
{
    public const string HttpClientName = "Prista.Sso";
    private static readonly Meter Meter = new("Prista.Sso", "1.0.0");
    private static readonly Counter<long> Outcomes = Meter.CreateCounter<long>("prista.sso.requests");
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private async Task<T?> Send<T>(string path, object body, CancellationToken ct, int limit = 16384) where T : class
    {
        var settings = options.Value;
        settings.Validate();
        using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(PristaSsoOptions.Origin(settings.ApiOrigin),
            $"api/software-app-connections/{settings.SoftwareAppId}/{path}"));
        request.Headers.Add("X-Prista-Connector-Key", settings.ConnectorSecret);
        request.Content = JsonContent.Create(body);
        try
        {
            using var response = await clients.CreateClient(HttpClientName).SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            if (!response.IsSuccessStatusCode)
            {
                Outcomes.Add(1, new("app.id", settings.SoftwareAppId), new("operation", path), new("status", (int)response.StatusCode));
                return null;
            }
            if (response.Content.Headers.ContentLength > limit) throw new HttpRequestException("SSO response exceeded its size limit.");
            await using var input = await response.Content.ReadAsStreamAsync(ct);
            using var output = new MemoryStream();
            var buffer = new byte[4096];
            int count;
            while ((count = await input.ReadAsync(buffer, ct)) != 0)
            {
                if (output.Length + count > limit) throw new HttpRequestException("SSO response exceeded its size limit.");
                output.Write(buffer, 0, count);
            }
            var result = JsonSerializer.Deserialize<T>(output.ToArray(), Json);
            Outcomes.Add(1, new("app.id", settings.SoftwareAppId), new("operation", path), new("status", (int)response.StatusCode));
            return result;
        }
        catch (Exception e) when (e is HttpRequestException or IOException or OperationCanceledException or JsonException)
        {
            Outcomes.Add(1, new("app.id", settings.SoftwareAppId), new("operation", path), new("status", "unavailable"));
            throw;
        }
    }

    public async Task<PristaTicketIdentity> Consume(string ticket, string purpose, CancellationToken ct, string? codeVerifier = null, bool inspect = false)
    {
        if (ticket is null || ticket.Length != 64 || !ticket.All(Uri.IsHexDigit) ||
            purpose is not ("sso" or "link" or "status" or "ensure_account" or "task") || inspect && purpose != "link")
            throw new UnauthorizedAccessException("Invalid Prista sign-in ticket.");
        var identity = await Send<PristaTicketIdentity>(inspect ? "tickets/inspect" : "tickets/consume", new { ticket, purpose, codeVerifier }, ct);
        if (identity is null || identity.Issuer != options.Value.Issuer || identity.SoftwareAppId != options.Value.SoftwareAppId ||
            identity.Purpose != purpose || identity.UserId <= 0 || identity.TenantId <= 0 || identity.ExecutionId == Guid.Empty ||
            string.IsNullOrWhiteSpace(identity.Email) || identity.Email.Length > 256 || identity.FullName is null || identity.FullName.Length > 200 ||
            !ValidContext(identity.UserId, identity.TenantId, identity.GroupId, identity.ContextKey) ||
            !inspect && (purpose is "sso" or "link") && string.IsNullOrWhiteSpace(identity.SessionGrant))
            throw new UnauthorizedAccessException("The Prista sign-in ticket is invalid or its access has ended.");
        return identity;
    }

    public async Task<bool> Validate(PristaSessionBinding binding, CancellationToken ct)
    {
        if (binding.Issuer != options.Value.Issuer || binding.SoftwareAppId != options.Value.SoftwareAppId ||
            binding.UserId <= 0 || binding.TenantId <= 0 || string.IsNullOrWhiteSpace(binding.Grant) || binding.Grant.Length > 8192 ||
            !ValidContext(binding.UserId, binding.TenantId, binding.GroupId, binding.ContextKey)) return false;
        try
        {
            var identity = await Send<PristaSessionIdentity>("sessions/validate", new { grant = binding.Grant }, ct);
            return identity is not null && identity.Issuer == binding.Issuer && identity.UserId == binding.UserId &&
                identity.TenantId == binding.TenantId && identity.SoftwareAppId == binding.SoftwareAppId &&
                identity.GroupId == binding.GroupId && identity.ContextKey == binding.ContextKey && identity.ExpiresAt > clock.GetUtcNow();
        }
        catch (Exception e) when (e is HttpRequestException or IOException or OperationCanceledException or JsonException or InvalidOperationException) { return false; }
    }

    /// <summary>Read the current member list using only the verified local session binding.</summary>
    public async Task<PristaGroupDirectory?> GroupDirectory(PristaSessionBinding binding, CancellationToken ct)
    {
        if (binding.GroupId is null || !await Validate(binding, ct)) return null;
        var directory = await Send<PristaGroupDirectory>("sessions/group", new { grant = binding.Grant }, ct, limit: 1048576);
        return directory is not null && directory.GroupId == binding.GroupId &&
            directory.ContextKey == binding.ContextKey && directory.OwnerId > 0 && directory.Members is not null
            ? directory : null;
    }

    public static bool ValidContext(long userId, int tenantId, int? groupId, string? context)
    {
        if (context is null || context.Length > 120) return false;
        if (groupId is null) return context == $"personal:{tenantId}:{userId}";
        var parts = context.Split(':');
        return groupId > 0 && parts.Length == 3 && parts[0] == "group" &&
            int.TryParse(parts[1], out var licenseTenant) && licenseTenant > 0 && parts[2] == groupId.Value.ToString();
    }
}
