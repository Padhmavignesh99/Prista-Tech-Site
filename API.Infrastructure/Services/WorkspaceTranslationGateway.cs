using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;

namespace API.Services;

public sealed class WorkspaceTranslationGateway(IHttpClientFactory httpClientFactory, IOptions<WorkspaceTranslationGatewayOptions> options) : IWorkspaceTranslationGateway
{
    private readonly WorkspaceTranslationGatewayOptions _options = options.Value;
    public bool IsEnabled => _options.Enabled && Uri.TryCreate(_options.BaseUrl, UriKind.Absolute, out _) && !string.IsNullOrWhiteSpace(_options.ApiKey);

    public async Task<WorkspaceTranslationResult> TranslateAsync(WorkspaceTranslationRequest request, CancellationToken cancellationToken = default)
    {
        if (!IsEnabled) throw new InvalidOperationException("Translation is not configured.");
        using var client = httpClientFactory.CreateClient("SecureGateway");
        client.BaseAddress = new Uri(_options.BaseUrl.TrimEnd('/') + "/");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey);
        using var response = await client.PostAsJsonAsync("v1/translate", request, cancellationToken);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<WorkspaceTranslationResult>(cancellationToken: cancellationToken)
            ?? throw new InvalidOperationException("The translation gateway returned an empty response.");
    }
}
