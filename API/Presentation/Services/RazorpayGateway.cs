using System.Net.Http.Headers;
using System.Text;
using API.Security;

namespace API.Services;

internal static class RazorpayGateway
{
    public static bool Configured(RazorpayOptions options) =>
        !string.IsNullOrWhiteSpace(options.KeyId) && !string.IsNullOrWhiteSpace(options.KeySecret) &&
        options.KeyId.StartsWith("rzp_", StringComparison.Ordinal);

    public static bool ProviderId(string? id, string prefix) =>
        id is { Length: <= 80 } && id.Length > prefix.Length && id.StartsWith(prefix, StringComparison.Ordinal) &&
        id.All(c => char.IsAsciiLetterOrDigit(c) || c == '_');

    public static HttpClient Create(IHttpClientFactory factory, RazorpayOptions options)
    {
        var client = factory.CreateClient("SecureGateway");
        client.Timeout = TimeSpan.FromSeconds(20);
        client.MaxResponseContentBufferSize = 256 * 1024;
        var auth = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{options.KeyId}:{options.KeySecret}"));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", auth);
        return client;
    }
}
