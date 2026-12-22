using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;

namespace API.Services;

public sealed class WorkspaceMeetingGateway(IHttpClientFactory httpClientFactory, IOptions<WorkspaceMeetingGatewayOptions> options) : IWorkspaceMeetingGateway
{
    private readonly WorkspaceMeetingGatewayOptions _options = options.Value;
    public bool DialInEnabled => _options.DialInEnabled && IsConfigured;
    public bool LiveStreamingEnabled => _options.LiveStreamingEnabled && IsConfigured;
    public string PublicAppBaseUrl => _options.PublicAppBaseUrl;
    private bool IsConfigured => Uri.TryCreate(_options.BaseUrl, UriKind.Absolute, out _) && !string.IsNullOrWhiteSpace(_options.ApiKey);

    public Task<WorkspaceMeetingDialInResult> CreateDialInAsync(WorkspaceMeetingDialInRequest request, CancellationToken cancellationToken = default)
    {
        if (!DialInEnabled) throw new InvalidOperationException("Meeting dial-in is not configured.");
        return Post<WorkspaceMeetingDialInRequest, WorkspaceMeetingDialInResult>("v1/conferences/dial-in", request, cancellationToken);
    }

    public Task<WorkspaceMeetingLiveStreamResult> StartLiveStreamAsync(WorkspaceMeetingLiveStreamRequest request, CancellationToken cancellationToken = default)
    {
        if (!LiveStreamingEnabled) throw new InvalidOperationException("Meeting live streaming is not configured.");
        return Post<WorkspaceMeetingLiveStreamRequest, WorkspaceMeetingLiveStreamResult>("v1/broadcasts", request, cancellationToken);
    }

    public async Task StopLiveStreamAsync(string providerBroadcastId, CancellationToken cancellationToken = default)
    {
        if (!LiveStreamingEnabled) throw new InvalidOperationException("Meeting live streaming is not configured.");
        using var client = CreateClient();
        using var response = await client.DeleteAsync($"v1/broadcasts/{Uri.EscapeDataString(providerBroadcastId)}", cancellationToken);
        response.EnsureSuccessStatusCode();
    }

    private async Task<TResponse> Post<TRequest, TResponse>(string path, TRequest request, CancellationToken cancellationToken)
    {
        using var client = CreateClient();
        using var response = await client.PostAsJsonAsync(path, request, cancellationToken);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<TResponse>(cancellationToken: cancellationToken)
            ?? throw new InvalidOperationException("The meeting gateway returned an empty response.");
    }

    private HttpClient CreateClient()
    {
        var client = httpClientFactory.CreateClient("SecureGateway");
        client.BaseAddress = new Uri(_options.BaseUrl.TrimEnd('/') + "/");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey);
        return client;
    }
}
