namespace API.Services;

public readonly record struct HarnessOwner(int TenantId, long UserId);
public sealed record HarnessRuntimeStatus(string State, string? Error = null);

// Runtime authentication is private to the gateway, never serialized by MVC.
public interface IHarnessRuntimeProvider
{
    HarnessRuntimeStatus Status(HarnessOwner owner);
    Task<HarnessRuntimeConnection> StartAsync(HarnessOwner owner, CancellationToken cancellationToken);
    Task StopAsync(HarnessOwner owner, CancellationToken cancellationToken);
    IDisposable Touch(HarnessOwner owner);
    Task PersistAsync(HarnessOwner owner, CancellationToken cancellationToken) => Task.CompletedTask;
    Task ConfigureApplicationMcpAsync(HarnessOwner owner, long loginSessionId, DateTime expiresAtUtc, string accessToken, CancellationToken cancellationToken) => Task.CompletedTask;
}

public sealed record HarnessRuntimeConnection(string Id, Uri Address, HttpClient Client,
    System.Net.CookieContainer Cookies);
