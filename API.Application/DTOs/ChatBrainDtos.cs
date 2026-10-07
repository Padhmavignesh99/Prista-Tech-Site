namespace API.DTOs;

public sealed record ChatBrainModelDto(string Id, bool SupportsImages, bool SupportsFiles, bool SupportsWebSearch, bool SupportsImageGeneration);
public sealed record ChatBrainStatusDto(bool Enabled, string? DefaultModel, IReadOnlyCollection<ChatBrainModelDto> Models, bool WebSearchEnabled, bool ImageGenerationEnabled, int MaxPromptCharacters, int MaxAttachments, long MaxAttachmentBytes);
public sealed record ChatBrainThreadDto(long Id, string Title, string ModelId, DateTime CreatedAtUtc, DateTime UpdatedAtUtc, string? Preview = null);
public sealed record CreateChatBrainThreadRequest(string? ModelId = null);
public sealed record UpdateChatBrainThreadRequest(string? Title = null, string? ModelId = null);
public sealed record ChatBrainCitationDto(string Url, string Title, int? StartIndex = null, int? EndIndex = null);
public sealed record ChatBrainAttachmentDto(long Id, long ThreadId, long? MessageId, string Name, string ContentType, long SizeBytes, bool IsGenerated, string Url, DateTime CreatedAtUtc);
public sealed record ChatBrainMessageDto(long Id, long ThreadId, long? ParentUserMessageId, string Role, string Content, string Status, string? ModelId, bool UsedWebSearch, IReadOnlyCollection<ChatBrainCitationDto> Citations, IReadOnlyCollection<ChatBrainAttachmentDto> Attachments, int InputTokens, int OutputTokens, int VariantIndex, int? MyFeedback, DateTime CreatedAtUtc, DateTime? CompletedAtUtc);
public sealed record ChatBrainMessagePageDto(IReadOnlyCollection<ChatBrainMessageDto> Items, long? BeforeId);
public sealed record CreateChatBrainResponseRequest(string Prompt, string? ModelId, bool WebSearch, IReadOnlyCollection<long>? AttachmentIds = null);
public sealed record ChatBrainFeedbackRequest(int Rating, string? Comment = null);
