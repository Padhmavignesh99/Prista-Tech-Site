using System.Text.Json;

namespace API.DTOs;

public record CmsBlockDto(int CmsBlockId, string BlockType, string Region, int SortOrder, JsonElement Content);
public record CmsRevisionDto(int CmsPageRevisionId, string Status, int Version, DateTime CreatedAtUtc, DateTime? PublishedAtUtc, IReadOnlyList<CmsBlockDto> Blocks);
public record CmsNavigationItemDto(int CmsNavigationItemId, int CmsPageId, string Location, string GroupKey, string Label, string Audience, int SortOrder, bool IsVisible, string Path);
public record CmsPageSummaryDto(int CmsPageId, string RouteKey, string Path, string Title, string? Slug, string Audience, string RenderMode, bool IsProtected, bool IsPublished, DateTime? DeletedAtUtc, int? DraftRevisionId, int? PublishedRevisionId, IReadOnlyList<CmsNavigationItemDto> Navigation);
public record CmsPageDto(CmsPageSummaryDto Page, CmsRevisionDto? Revision);
public record CmsAdminDataDto(IReadOnlyList<CmsPageSummaryDto> Pages, IReadOnlyList<CmsNavigationItemDto> Navigation);

public record CreateCmsPageRequest(string Title, string? Slug, string? Path, string Audience, string RenderMode);
public record UpdateCmsPageRequest(string Title, string Path, string Audience, string RenderMode, bool IsPublished);
public record UpsertCmsBlockRequest(int? CmsBlockId, string BlockType, string Region, int SortOrder, JsonElement Content);
public record ReorderCmsBlocksRequest(IReadOnlyList<int> BlockIds, string Region);
public record UpsertCmsNavigationRequest(int? CmsNavigationItemId, int CmsPageId, string Location, string GroupKey, string Label, string Audience, int SortOrder, bool IsVisible);
public record UploadCmsMediaRequest(string FileName, string ContentType, string Base64Data, string? AltText);
public record CmsMediaDto(int CmsMediaAssetId, string FileName, string ContentType, string AltText, string DataUrl);

public record PageContentImageDto(int MediaId, string AltText);
public record PageContentSectionDto(string? Heading, string Text, IReadOnlyList<PageContentImageDto> Images, DateOnly? PublishedOn = null);
public record PageContentDocumentDto(string Title, IReadOnlyList<PageContentSectionDto> Sections);
public record PageContentOptionDto(string SectionKey, string GroupTitle, string Label, string Path);
public record PageContentEditorDto(string Path, string RevisionToken, PageContentDocumentDto? Content);
public record SavePageContentRequest(string Path, string RevisionToken, PageContentDocumentDto Content);
