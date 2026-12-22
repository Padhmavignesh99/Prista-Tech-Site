using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;

namespace API.Services;

public sealed class WorkspaceImageGenerationGateway(IHttpClientFactory httpClientFactory, IOptions<WorkspaceImageGenerationGatewayOptions> options) : IWorkspaceImageGenerationGateway
{
    private sealed record GatewayResponse(string ImageBase64, string? MimeType, string? FileName);
    private readonly WorkspaceImageGenerationGatewayOptions _options = options.Value;
    public bool IsEnabled => _options.Enabled && Uri.TryCreate(_options.BaseUrl, UriKind.Absolute, out _) && !string.IsNullOrWhiteSpace(_options.ApiKey);

    public async Task<WorkspaceImageGenerationResult> GenerateAsync(WorkspaceImageGenerationRequest request, CancellationToken cancellationToken = default)
    {
        if (!IsEnabled) throw new InvalidOperationException("AI image generation is not configured.");
        using var client = httpClientFactory.CreateClient("SecureGateway");
        client.BaseAddress = new Uri(_options.BaseUrl.TrimEnd('/') + "/");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey);
        using var response = await client.PostAsJsonAsync("v1/images/generations", request, cancellationToken);
        response.EnsureSuccessStatusCode();
        var generated = await response.Content.ReadFromJsonAsync<GatewayResponse>(cancellationToken: cancellationToken)
            ?? throw new InvalidOperationException("The image gateway returned an empty response.");
        var content = Convert.FromBase64String(generated.ImageBase64);
        if (content.Length is 0 or > 25 * 1024 * 1024) throw new InvalidOperationException("The generated image has an invalid size.");
        var contentType = generated.MimeType is "image/jpeg" or "image/webp" ? generated.MimeType : "image/png";
        var extension = contentType == "image/jpeg" ? ".jpg" : contentType == "image/webp" ? ".webp" : ".png";
        return new(content, contentType, string.IsNullOrWhiteSpace(generated.FileName) ? $"ai-image-{DateTime.UtcNow:yyyyMMdd-HHmmss}{extension}" : Path.GetFileName(generated.FileName));
    }
}
