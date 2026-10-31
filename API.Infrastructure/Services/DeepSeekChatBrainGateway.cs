using System.Net.Http.Headers;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Options;

namespace API.Services;

/// <summary>
/// Stateless DeepSeek Responses API adapter used by Chat Brain. The application
/// owns conversation history and sends only the current private thread context.
/// </summary>
public sealed class DeepSeekChatBrainGateway(
    IHttpClientFactory httpClientFactory,
    IOptions<ChatBrainGatewayOptions> options) : IChatBrainGateway
{
    private readonly ChatBrainGatewayOptions _options = options.Value;

    public bool IsEnabled =>
        _options.Enabled &&
        Uri.TryCreate(_options.BaseUrl, UriKind.Absolute, out var uri) &&
        uri.Scheme == Uri.UriSchemeHttps &&
        !string.IsNullOrWhiteSpace(_options.ApiKey);

    public async IAsyncEnumerable<ChatBrainGatewayEvent> StreamAsync(
        ChatBrainGatewayRequest request,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        if (!IsEnabled) throw new InvalidOperationException("DeepSeek Harness is not configured.");

        using var client = httpClientFactory.CreateClient();
        client.BaseAddress = new Uri(_options.BaseUrl.TrimEnd('/') + "/");
        client.Timeout = TimeSpan.FromSeconds(Math.Clamp(_options.TimeoutSeconds, 15, 600));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey.Trim());

        var input = request.Messages.Select(message => new
        {
            role = message.Role,
            content = BuildContent(message)
        }).ToArray();
        var tools = request.EnableWebSearch
            ? new object[] { new { type = "web_search" } }
            : [];
        var effort = NormalizeReasoningEffort(_options.ReasoningEffort);
        var payload = new
        {
            model = request.ModelId,
            instructions = "You are Chat Brain, a precise and practical assistant inside PristaTech. Use tools when useful, distinguish facts from assumptions, and never reveal hidden chain-of-thought. Give concise reasoning summaries when they help the user.",
            input,
            tools,
            reasoning = new { effort },
            max_output_tokens = request.MaxOutputTokens,
            stream = true
        };

        using var httpRequest = new HttpRequestMessage(HttpMethod.Post, "responses")
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        using var response = await client.SendAsync(httpRequest, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            var detail = await response.Content.ReadAsStringAsync(cancellationToken);
            throw new HttpRequestException($"DeepSeek returned {(int)response.StatusCode}: {SafeProviderError(detail)}", null, response.StatusCode);
        }

        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        using var reader = new StreamReader(stream);
        while (!reader.EndOfStream && !cancellationToken.IsCancellationRequested)
        {
            var line = await reader.ReadLineAsync(cancellationToken);
            if (string.IsNullOrWhiteSpace(line) || !line.StartsWith("data:", StringComparison.Ordinal)) continue;
            var json = line[5..].Trim();
            if (json == "[DONE]") break;
            ChatBrainGatewayEvent[] mapped = [];
            try
            {
                using var document = JsonDocument.Parse(json);
                mapped = MapEvents(document.RootElement).ToArray();
            }
            catch (JsonException) { }

            foreach (var item in mapped) yield return item;
        }
    }

    private static object[] BuildContent(ChatBrainGatewayMessage message)
    {
        var content = new List<object>();
        if (!string.IsNullOrWhiteSpace(message.Content))
            content.Add(new { type = message.Role == "assistant" ? "output_text" : "input_text", text = message.Content });

        foreach (var file in message.Attachments ?? [])
        {
            if (!file.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("DeepSeek Responses supports image attachments only.");
            var dataUrl = $"data:{file.ContentType};base64,{Convert.ToBase64String(file.Content)}";
            content.Add(new { type = "input_image", image_url = dataUrl, detail = "auto" });
        }
        return content.ToArray();
    }

    private static IEnumerable<ChatBrainGatewayEvent> MapEvents(JsonElement root)
    {
        var type = root.TryGetProperty("type", out var typeNode) ? typeNode.GetString() : null;
        if (type == "response.output_text.delta")
        {
            yield return new("delta", root.TryGetProperty("delta", out var delta) ? delta.GetString() : string.Empty);
            yield break;
        }
        if (type == "response.reasoning_text.delta")
        {
            yield return new("tool", "Deep thinking…");
            yield break;
        }
        if (type is "response.web_search_call.in_progress" or "response.web_search_call.searching")
        {
            yield return new("tool", "Searching the web…");
            yield break;
        }
        if (type == "response.output_text.annotation.added" && root.TryGetProperty("annotation", out var annotation))
        {
            var citation = CitationEvent(annotation);
            if (citation is not null) yield return citation;
            yield break;
        }
        if (type == "response.completed" && root.TryGetProperty("response", out var completed))
        {
            foreach (var citation in CompletedCitations(completed)) yield return citation;
            var requestId = completed.TryGetProperty("id", out var id) ? id.GetString() : null;
            var inputTokens = 0;
            var outputTokens = 0;
            if (completed.TryGetProperty("usage", out var usage) && usage.ValueKind == JsonValueKind.Object)
            {
                if (usage.TryGetProperty("input_tokens", out var input)) inputTokens = input.GetInt32();
                if (usage.TryGetProperty("output_tokens", out var output)) outputTokens = output.GetInt32();
            }
            yield return new("completed", RequestId: requestId, InputTokens: inputTokens, OutputTokens: outputTokens);
            yield break;
        }
        if (type == "response.incomplete")
        {
            yield return new("error", "DeepSeek reached the response limit before finishing.");
            yield break;
        }
        if (type is "error" or "response.failed")
            yield return new("error", ProviderEventError(root));
    }

    private static IEnumerable<ChatBrainGatewayEvent> CompletedCitations(JsonElement response)
    {
        if (!response.TryGetProperty("output", out var output) || output.ValueKind != JsonValueKind.Array) yield break;
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var item in output.EnumerateArray())
        {
            if (!item.TryGetProperty("content", out var content) || content.ValueKind != JsonValueKind.Array) continue;
            foreach (var part in content.EnumerateArray())
            {
                if (!part.TryGetProperty("annotations", out var annotations) || annotations.ValueKind != JsonValueKind.Array) continue;
                foreach (var annotation in annotations.EnumerateArray())
                {
                    var citation = CitationEvent(annotation);
                    if (citation?.Url is not { Length: > 0 } url || !seen.Add(url)) continue;
                    yield return citation;
                }
            }
        }
    }

    private static ChatBrainGatewayEvent? CitationEvent(JsonElement annotation)
    {
        if (!annotation.TryGetProperty("url", out var urlNode)) return null;
        var url = urlNode.GetString();
        if (!Uri.TryCreate(url, UriKind.Absolute, out var parsed) ||
            (parsed.Scheme != Uri.UriSchemeHttp && parsed.Scheme != Uri.UriSchemeHttps)) return null;
        var title = annotation.TryGetProperty("title", out var titleNode) ? titleNode.GetString() : url;
        return new("citation", Url: url, Title: string.IsNullOrWhiteSpace(title) ? url : title);
    }

    private static string ProviderEventError(JsonElement root)
    {
        if (root.TryGetProperty("response", out var response) &&
            response.TryGetProperty("error", out var error) &&
            error.TryGetProperty("message", out var message))
            return message.GetString() ?? "DeepSeek could not complete this response.";
        return "DeepSeek could not complete this response.";
    }

    private static string NormalizeReasoningEffort(string? value) => value?.Trim().ToLowerInvariant() switch
    {
        "none" => "none",
        "low" => "low",
        "max" => "max",
        _ => "high"
    };

    private static string SafeProviderError(string value)
    {
        if (string.IsNullOrWhiteSpace(value)) return "request failed";
        try
        {
            using var json = JsonDocument.Parse(value);
            if (json.RootElement.TryGetProperty("error", out var error) &&
                error.TryGetProperty("message", out var message))
            {
                var text = message.GetString() ?? "request failed";
                return text[..Math.Min(text.Length, 300)];
            }
        }
        catch (JsonException) { }
        return "request failed";
    }
}
