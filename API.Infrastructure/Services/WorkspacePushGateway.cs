using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;

namespace API.Services;

public sealed class WorkspacePushGateway(IHttpClientFactory httpClientFactory, IOptions<WorkspacePushGatewayOptions> options) : IWorkspacePushGateway
{
    private readonly WorkspacePushGatewayOptions _options = options.Value;
    public bool IsEnabled => _options.Enabled && Uri.TryCreate(_options.BaseUrl, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps && !string.IsNullOrWhiteSpace(_options.ApiKey);

    public async Task SendAsync(IReadOnlyCollection<WorkspacePushMessage> messages, CancellationToken cancellationToken = default)
    {
        if (!IsEnabled || messages.Count == 0) return;
        using var request = new HttpRequestMessage(HttpMethod.Post, _options.BaseUrl.Trim());
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey.Trim());
        request.Content = JsonContent.Create(new { notifications = messages });
        using var response = await httpClientFactory.CreateClient("SecureGateway").SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();
    }
}
