namespace API.DTOs;

public record SiteMenuTopicDto(int SiteMenuTopicId, int SiteMenuGroupId, string Slug, string Title, string? MenuSummary, bool IsActive, int SortOrder);
public record SiteMenuGroupDto(int SiteMenuGroupId, string SectionKey, string Title, bool ShowTitle, bool IsActive, int SortOrder, IReadOnlyList<SiteMenuTopicDto> Topics);
public record SiteMenuSectionDto(string SectionKey, string DisplayName, string SpotlightEyebrow, string SpotlightTitle, string SpotlightSummary, string SpotlightCtaLabel, string? SpotlightTopicSlug, bool IsActive, int SortOrder, IReadOnlyList<SiteMenuGroupDto> Groups);
public record SiteContentEntryDto(int SiteContentEntryId, string SectionKey, int? SiteMenuTopicId, string Track, string Eyebrow, string HeroTitle, string Summary, string? HeroImageBase64, string? HeroImageContentType, string[] Highlights, string[] UseCases, string[] Resources, string? CtaLabel, string? CtaUrl, bool IsPublished);
public record SiteContentPageDto(SiteMenuSectionDto Section, SiteMenuTopicDto? Topic, IReadOnlyList<SiteContentEntryDto> Entries);
public record SiteContentAdminDto(IReadOnlyList<SiteMenuSectionDto> Sections, IReadOnlyList<SiteContentEntryDto> Entries);

public record UpdateSiteMenuSectionRequest(string DisplayName, string SpotlightEyebrow, string SpotlightTitle, string SpotlightSummary, string SpotlightCtaLabel, string? SpotlightTopicSlug, bool IsActive, int SortOrder);
public record UpsertSiteMenuGroupRequest(string SectionKey, string Title, bool ShowTitle, bool IsActive, int SortOrder);
public record UpsertSiteMenuTopicRequest(int SiteMenuGroupId, string Slug, string Title, string? MenuSummary, bool IsActive, int SortOrder);
public record UpsertSiteContentEntryRequest(string SectionKey, int? SiteMenuTopicId, string Track, string Eyebrow, string HeroTitle, string Summary, string? HeroImageBase64, string? HeroImageContentType, string[]? Highlights, string[]? UseCases, string[]? Resources, string? CtaLabel, string? CtaUrl, bool IsPublished);
