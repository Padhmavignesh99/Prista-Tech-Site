namespace API.Services;

public sealed record ChatBrainGatewayAttachment(string Name, string ContentType, byte[] Content);
public sealed record ChatBrainGatewayMessage(string Role, string Content, IReadOnlyCollection<ChatBrainGatewayAttachment>? Attachments = null);
public sealed record ChatBrainGatewayRequest(string ModelId, IReadOnlyCollection<ChatBrainGatewayMessage> Messages, bool EnableWebSearch, bool EnableImageGeneration, int MaxOutputTokens);
public sealed record ChatBrainGatewayEvent(string Type, string? Text = null, string? Url = null, string? Title = null, byte[]? Image = null, string? ImageContentType = null, string? RequestId = null, int InputTokens = 0, int OutputTokens = 0);

public interface IChatBrainGateway
{
    bool IsEnabled { get; }
    IAsyncEnumerable<ChatBrainGatewayEvent> StreamAsync(ChatBrainGatewayRequest request, CancellationToken cancellationToken = default);
}
