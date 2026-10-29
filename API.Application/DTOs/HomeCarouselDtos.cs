namespace API.DTOs;

public record HomeCarouselSlideDto(
    int HomeCarouselSlideId,
    string Title,
    string? Subtitle,
    string ButtonLabel,
    string MediaFileName,
    string MediaContentType,
    string MediaUrl,
    int ProductId,
    string ProductTitle,
    bool IsSoftware,
    int SortOrder,
    bool IsActive,
    int DisplayDurationValue,
    string DisplayDurationUnit,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc);

public record UpsertHomeCarouselSlideRequest(
    string Title,
    string? Subtitle,
    string? ButtonLabel,
    int ProductId,
    int SortOrder,
    bool IsActive,
    int DisplayDurationValue,
    string DisplayDurationUnit,
    string? MediaFileName,
    string? MediaContentType,
    string? MediaBase64);

public record ReorderHomeCarouselSlidesRequest(IReadOnlyList<int> SlideIds);
