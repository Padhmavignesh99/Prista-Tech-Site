using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace API.Controllers;

[ApiController]
[Route("api/cms")]
[Authorize]
public partial class CmsController(AppDbContext db, IServiceProvider services) : ControllerBase
{
    private static readonly HashSet<string> BlockTypes = new(StringComparer.OrdinalIgnoreCase) { "hero", "richText", "imageText", "featureCards", "stats", "faq", "resources", "cta", "pageContent" };
    private static readonly HashSet<string> Regions = new(StringComparer.OrdinalIgnoreCase) { "main", "before-main", "after-main" };
    private static readonly HashSet<string> Audiences = new(StringComparer.OrdinalIgnoreCase) { "public", "authenticated", "admin" };
    private static readonly HashSet<string> RenderModes = new(StringComparer.OrdinalIgnoreCase) { "builder", "hybrid" };
    private static readonly HashSet<string> Locations = new(StringComparer.OrdinalIgnoreCase) { "header", "footer" };

    [HttpGet("pages/by-key/{routeKey}")]
    [AllowAnonymous]
    public async Task<ActionResult<CmsPageDto>> GetPublishedByKey(string routeKey)
    {
        var page = await PageQuery().FirstOrDefaultAsync(x => x.RouteKey == routeKey && x.DeletedAtUtc == null);
        return PublicPageResult(page);
    }

    [HttpGet("pages/by-path")]
    [AllowAnonymous]
    public async Task<ActionResult<CmsPageDto>> GetPublishedByPath([FromQuery] string path)
    {
        var normalized = NormalizePath(path);
        var page = await PageQuery().FirstOrDefaultAsync(x => x.Path == normalized && x.DeletedAtUtc == null);
        return PublicPageResult(page);
    }

    [HttpGet("navigation")]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<CmsNavigationItemDto>>> GetNavigation()
    {
        var items = await db.CmsNavigationItems.AsNoTracking().Include(x => x.Page)
            .Where(x => x.IsVisible && x.Page.IsPublished && x.Page.DeletedAtUtc == null)
            .OrderBy(x => x.Location).ThenBy(x => x.GroupKey).ThenBy(x => x.SortOrder).ToListAsync();
        return Ok(items.Where(x => CanRead(x.Audience)).Select(ToDto).ToList());
    }

    [HttpGet("admin/all")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CmsAdminDataDto>> GetAdminData()
    {
        var pages = await PageQuery().OrderBy(x => x.Path).ToListAsync();
        var navigation = pages.SelectMany(x => x.NavigationItems).OrderBy(x => x.Location).ThenBy(x => x.GroupKey).ThenBy(x => x.SortOrder).Select(ToDto).ToList();
        return Ok(new CmsAdminDataDto(pages.Select(ToSummary).ToList(), navigation));
    }

    [HttpGet("admin/pages/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CmsPageDto>> GetAdminPage(int id, [FromQuery] bool preview = true)
    {
        var page = await PageQuery().FirstOrDefaultAsync(x => x.CmsPageId == id);
        if (page is null) return NotFound();
        var revision = preview ? Draft(page) ?? Published(page) : Published(page);
        return Ok(new CmsPageDto(ToSummary(page), revision is null ? null : ToDto(revision)));
    }

    [HttpPost("admin/pages")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CmsPageDto>> CreatePage(CreateCmsPageRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || !Audiences.Contains(request.Audience) || !RenderModes.Contains(request.RenderMode)) return BadRequest("Title, audience, and render mode are required.");
        var slug = Slug(string.IsNullOrWhiteSpace(request.Slug) ? request.Title : request.Slug);
        var path = NormalizePath(string.IsNullOrWhiteSpace(request.Path) ? $"/pages/{slug}" : request.Path);
        if (string.IsNullOrWhiteSpace(slug) || !IsCustomPath(path) || await db.CmsPages.AnyAsync(x => x.Path == path)) return Conflict("The page path is invalid, reserved, or already in use.");
        var page = new CmsPage { RouteKey = $"custom:{Guid.NewGuid():N}", Path = path, Title = request.Title.Trim(), Slug = slug, Audience = request.Audience.ToLowerInvariant(), RenderMode = request.RenderMode.ToLowerInvariant(), IsProtected = false, IsPublished = false };
        page.Revisions.Add(new CmsPageRevision { Status = "draft", Version = 1 });
        db.CmsPages.Add(page); await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAdminPage), new { id = page.CmsPageId }, new CmsPageDto(ToSummary(page), ToDto(page.Revisions.Single())));
    }

    [HttpPut("admin/pages/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CmsPageSummaryDto>> UpdatePage(int id, UpdateCmsPageRequest request)
    {
        var page = await db.CmsPages.Include(x => x.Revisions).Include(x => x.NavigationItems).FirstOrDefaultAsync(x => x.CmsPageId == id);
        if (page is null) return NotFound();
        var path = NormalizePath(request.Path);
        if (string.IsNullOrWhiteSpace(request.Title) || !Audiences.Contains(request.Audience) || !RenderModes.Contains(request.RenderMode) || (!page.IsProtected && !IsCustomPath(path)) || await db.CmsPages.AnyAsync(x => x.CmsPageId != id && x.Path == path)) return BadRequest("Page metadata is invalid or the path is already in use.");
        page.Title = request.Title.Trim(); page.Audience = request.Audience.ToLowerInvariant(); page.RenderMode = request.RenderMode.ToLowerInvariant(); page.IsPublished = request.IsPublished; page.UpdatedAtUtc = DateTime.UtcNow;
        if (!page.IsProtected)
        {
            page.Path = path; page.Slug = Slug(path.Split('/', StringSplitOptions.RemoveEmptyEntries).LastOrDefault() ?? page.Title);
            if (page.RouteKey.StartsWith("content:", StringComparison.Ordinal))
            {
                var parts = page.RouteKey.Split(':');
                if (parts.Length != 3 || !path.StartsWith($"/{parts[1]}/", StringComparison.Ordinal)) return BadRequest("Seeded menu pages must remain in their original section.");
                var topic = await db.SiteMenuTopics.Include(x => x.Group).FirstOrDefaultAsync(x => x.Slug == parts[2] && x.Group.SectionKey == parts[1]);
                if (topic is not null) { topic.Title = page.Title; topic.Slug = page.Slug; }
                page.RouteKey = $"content:{parts[1]}:{page.Slug}";
            }
        }
        await db.SaveChangesAsync(); return Ok(ToSummary(page));
    }

    [HttpDelete("admin/pages/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeletePage(int id)
    {
        var page = await db.CmsPages.Include(x => x.NavigationItems).FirstOrDefaultAsync(x => x.CmsPageId == id);
        if (page is null) return NotFound();
        if (page.IsProtected) return Conflict("System pages are protected and cannot be deleted.");
        page.DeletedAtUtc = DateTime.UtcNow; page.IsPublished = false;
        await SetLegacyTopicActive(page, false);
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPost("admin/pages/{id:int}/restore")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> RestorePage(int id)
    {
        var page = await db.CmsPages.FirstOrDefaultAsync(x => x.CmsPageId == id);
        if (page is null) return NotFound();
        page.DeletedAtUtc = null; page.UpdatedAtUtc = DateTime.UtcNow; await SetLegacyTopicActive(page, true); await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPut("admin/pages/{id:int}/blocks")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CmsBlockDto>> UpsertBlock(int id, UpsertCmsBlockRequest request)
    {
        var page = await PageQuery().FirstOrDefaultAsync(x => x.CmsPageId == id);
        if (page is null) return NotFound();
        var validation = ValidateBlock(request);
        if (validation is not null) return BadRequest(validation);
        var draft = Draft(page) ?? CreateDraft(page);
        CmsBlock? block = null;
        if (request.CmsBlockId is int blockId) block = draft.Blocks.FirstOrDefault(x => x.CmsBlockId == blockId);
        if (request.CmsBlockId is not null && block is null) return NotFound();
        if (block is null) { block = new CmsBlock(); draft.Blocks.Add(block); }
        block.BlockType = request.BlockType; block.Region = request.Region; block.SortOrder = request.SortOrder; block.ContentJson = request.Content.GetRawText();
        page.UpdatedAtUtc = DateTime.UtcNow; await db.SaveChangesAsync(); return Ok(ToDto(block));
    }

    [HttpDelete("admin/pages/{pageId:int}/blocks/{blockId:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteBlock(int pageId, int blockId)
    {
        var block = await db.CmsBlocks.Include(x => x.Revision).FirstOrDefaultAsync(x => x.CmsBlockId == blockId && x.Revision.CmsPageId == pageId && x.Revision.Status == "draft");
        if (block is null) return NotFound(); db.CmsBlocks.Remove(block); await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPut("admin/pages/{id:int}/blocks/reorder")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ReorderBlocks(int id, ReorderCmsBlocksRequest request)
    {
        if (!Regions.Contains(request.Region)) return BadRequest("Invalid block region.");
        var draft = await db.CmsPageRevisions.Include(x => x.Blocks).FirstOrDefaultAsync(x => x.CmsPageId == id && x.Status == "draft");
        if (draft is null) return NotFound();
        var selected = draft.Blocks.Where(x => request.BlockIds.Contains(x.CmsBlockId)).ToDictionary(x => x.CmsBlockId);
        if (selected.Count != request.BlockIds.Distinct().Count()) return BadRequest("One or more blocks do not belong to this draft.");
        for (var index = 0; index < request.BlockIds.Count; index++) { var block = selected[request.BlockIds[index]]; block.Region = request.Region; block.SortOrder = index + 1; }
        await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPost("admin/pages/{id:int}/publish")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CmsPageDto>> Publish(int id)
    {
        var page = await PageQuery().FirstOrDefaultAsync(x => x.CmsPageId == id && x.DeletedAtUtc == null);
        if (page is null) return NotFound();
        var draft = Draft(page); if (draft is null) return BadRequest("There is no draft to publish.");
        foreach (var revision in page.Revisions.Where(x => x.Status == "published")) revision.Status = "archived";
        draft.Status = "published"; draft.PublishedAtUtc = DateTime.UtcNow; page.IsPublished = true; page.UpdatedAtUtc = DateTime.UtcNow;
        var nextDraft = new CmsPageRevision { Status = "draft", Version = draft.Version + 1 };
        foreach (var block in draft.Blocks.OrderBy(x => x.Region).ThenBy(x => x.SortOrder)) nextDraft.Blocks.Add(new CmsBlock { BlockType = block.BlockType, Region = block.Region, SortOrder = block.SortOrder, ContentJson = block.ContentJson });
        page.Revisions.Add(nextDraft); await db.SaveChangesAsync();
        return Ok(new CmsPageDto(ToSummary(page), ToDto(draft)));
    }

    [HttpPost("admin/navigation")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CmsNavigationItemDto>> UpsertNavigation(UpsertCmsNavigationRequest request)
    {
        if (!Locations.Contains(request.Location) || !Audiences.Contains(request.Audience) || string.IsNullOrWhiteSpace(request.Label) || string.IsNullOrWhiteSpace(request.GroupKey)) return BadRequest("Navigation settings are invalid.");
        var page = await db.CmsPages.FirstOrDefaultAsync(x => x.CmsPageId == request.CmsPageId && x.DeletedAtUtc == null); if (page is null) return NotFound();
        CmsNavigationItem? item = request.CmsNavigationItemId is int navId ? await db.CmsNavigationItems.FirstOrDefaultAsync(x => x.CmsNavigationItemId == navId) : null;
        if (request.CmsNavigationItemId is not null && item is null) return NotFound();
        if (item is null) { item = new CmsNavigationItem { CmsPageId = page.CmsPageId, Page = page }; db.CmsNavigationItems.Add(item); }
        item.Location = request.Location.ToLowerInvariant(); item.GroupKey = Slug(request.GroupKey); item.Label = request.Label.Trim(); item.Audience = request.Audience.ToLowerInvariant(); item.SortOrder = request.SortOrder; item.IsVisible = request.IsVisible;
        await db.SaveChangesAsync(); return Ok(ToDto(item));
    }

    [HttpDelete("admin/navigation/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteNavigation(int id)
    {
        var item = await db.CmsNavigationItems.FindAsync(id); if (item is null) return NotFound(); db.CmsNavigationItems.Remove(item); await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPost("admin/media")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CmsMediaDto>> UploadMedia(UploadCmsMediaRequest request)
    {
        if (request.AltText?.Length > 300 || string.IsNullOrWhiteSpace(request.FileName) || request.FileName.Length > 260 || request.ContentType is not ("image/jpeg" or "image/png" or "image/webp")) return BadRequest("JPEG, PNG, or WebP images with a valid file name are required; optional alternative text can contain up to 300 characters.");
        byte[] bytes; try { var value = request.Base64Data.Contains(',') ? request.Base64Data[(request.Base64Data.IndexOf(',') + 1)..] : request.Base64Data; bytes = Convert.FromBase64String(value); } catch { return BadRequest("Invalid image data."); }
        if (bytes.Length == 0 || bytes.Length > 5 * 1024 * 1024) return BadRequest("Images must be no larger than 5 MB.");
        var validSignature = request.ContentType switch
        {
            "image/png" => bytes.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),
            "image/jpeg" => bytes.AsSpan().StartsWith(new byte[] { 255, 216, 255 }),
            "image/webp" => bytes.Length >= 12 && System.Text.Encoding.ASCII.GetString(bytes, 0, 4) == "RIFF" && System.Text.Encoding.ASCII.GetString(bytes, 8, 4) == "WEBP",
            _ => false
        };
        if (!validSignature) return BadRequest("The file contents do not match the selected image type.");
        var asset = new CmsMediaAsset { FileName = Path.GetFileName(request.FileName), ContentType = request.ContentType, Data = bytes, AltText = request.AltText?.Trim() ?? string.Empty }; db.CmsMediaAssets.Add(asset); await db.SaveChangesAsync(); return Ok(ToDto(asset));
    }

    [HttpGet("media/{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetMedia(int id)
    {
        var asset = await db.CmsMediaAssets.AsNoTracking().FirstOrDefaultAsync(x => x.CmsMediaAssetId == id); return asset is null ? NotFound() : File(asset.Data, asset.ContentType);
    }

    [HttpDelete("admin/media/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteMedia(int id)
    {
        var asset = await db.CmsMediaAssets.FindAsync(id); if (asset is null) return NotFound();
        var marker = $"\"mediaId\":{id}";
        if (await db.CmsBlocks.AnyAsync(x => x.ContentJson.Replace(" ", "").Contains(marker))) return Conflict("Remove this image from page blocks before deleting it.");
        db.CmsMediaAssets.Remove(asset); await db.SaveChangesAsync(); return NoContent();
    }

    [HttpPost("admin/seed")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Seed()
    {
        await DataSeeder.SeedCmsContentAsync(services); return NoContent();
    }

    private IQueryable<CmsPage> PageQuery() => db.CmsPages.AsSplitQuery().Include(x => x.NavigationItems).Include(x => x.Revisions).ThenInclude(x => x.Blocks);
    private ActionResult<CmsPageDto> PublicPageResult(CmsPage? page)
    {
        if (page is null || !CanRead(page.Audience)) return NotFound();
        var revision = page.IsPublished ? Published(page) : null;
        if (revision is null && page.RenderMode == "builder") return NotFound();
        return Ok(new CmsPageDto(ToSummary(page), revision is null ? null : ToDto(revision)));
    }
    private bool CanRead(string audience) => audience == "public" || (User.Identity?.IsAuthenticated == true && (audience != "admin" || User.IsInRole("Admin")));
    private static CmsPageRevision? Draft(CmsPage page) => page.Revisions.Where(x => x.Status == "draft").OrderByDescending(x => x.Version).FirstOrDefault();
    private static CmsPageRevision? Published(CmsPage page) => page.Revisions.Where(x => x.Status == "published").OrderByDescending(x => x.Version).FirstOrDefault();
    private static CmsPageRevision CreateDraft(CmsPage page) { var draft = new CmsPageRevision { Status = "draft", Version = page.Revisions.Select(x => x.Version).DefaultIfEmpty().Max() + 1 }; page.Revisions.Add(draft); return draft; }
    private static CmsPageSummaryDto ToSummary(CmsPage page) => new(page.CmsPageId, page.RouteKey, page.Path, page.Title, page.Slug, page.Audience, page.RenderMode, page.IsProtected, page.IsPublished, page.DeletedAtUtc, Draft(page)?.CmsPageRevisionId, Published(page)?.CmsPageRevisionId, page.NavigationItems.OrderBy(x => x.SortOrder).Select(ToDto).ToList());
    private static CmsRevisionDto ToDto(CmsPageRevision revision) => new(revision.CmsPageRevisionId, revision.Status, revision.Version, revision.CreatedAtUtc, revision.PublishedAtUtc, revision.Blocks.OrderBy(x => x.Region).ThenBy(x => x.SortOrder).Select(ToDto).ToList());
    private static CmsBlockDto ToDto(CmsBlock block) => new(block.CmsBlockId, block.BlockType, block.Region, block.SortOrder, JsonDocument.Parse(block.ContentJson).RootElement.Clone());
    private static CmsNavigationItemDto ToDto(CmsNavigationItem item) => new(item.CmsNavigationItemId, item.CmsPageId, item.Location, item.GroupKey, item.Label, item.Audience, item.SortOrder, item.IsVisible, item.Page.Path);
    private static CmsMediaDto ToDto(CmsMediaAsset asset) => new(asset.CmsMediaAssetId, asset.FileName, asset.ContentType, asset.AltText, $"data:{asset.ContentType};base64,{Convert.ToBase64String(asset.Data)}");
    private static string NormalizePath(string? value) { var path = "/" + string.Join('/', (value ?? string.Empty).Split('?', '#')[0].Split('/', StringSplitOptions.RemoveEmptyEntries)); return path.Length > 1 ? path.TrimEnd('/').ToLowerInvariant() : "/"; }
    private static bool IsCustomPath(string path) => Regex.IsMatch(path, @"^/(pages|solutions|support|technologies)/[a-z0-9][a-z0-9-]*$");
    private static string Slug(string? value) => Regex.Replace((value ?? string.Empty).Trim().ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
    private async Task SetLegacyTopicActive(CmsPage page, bool active)
    {
        if (!page.RouteKey.StartsWith("content:", StringComparison.Ordinal) || string.IsNullOrWhiteSpace(page.Slug)) return;
        var parts = page.RouteKey.Split(':'); if (parts.Length != 3) return;
        var topic = await db.SiteMenuTopics.Include(x => x.Group).FirstOrDefaultAsync(x => x.Slug == page.Slug && x.Group.SectionKey == parts[1]);
        if (topic is not null) topic.IsActive = active;
    }
    private static string? ValidateBlock(UpsertCmsBlockRequest request)
    {
        if (!BlockTypes.Contains(request.BlockType) || !Regions.Contains(request.Region) || request.Content.ValueKind != JsonValueKind.Object) return "Invalid block type, region, or content.";
        var raw = request.Content.GetRawText(); if (raw.Length > 100_000) return "Block content is too large.";
        if (Regex.IsMatch(raw, @"<\s*script|javascript\s*:|data\s*:\s*text/html", RegexOptions.IgnoreCase)) return "Block content contains unsafe markup or URLs.";
        if (request.Content.EnumerateObject().Any(x => x.Name.Length > 80)) return "Block content contains an invalid field.";
        var valid = request.BlockType switch
        {
            "pageContent" => request.Region == "main" && IsValidPageContentBlock(request.Content),
            "hero" => HasText(request.Content, "title", "summary") && (!HasImage(request.Content) || HasText(request.Content, "imageAlt")),
            "richText" => HasText(request.Content, "heading", "body"),
            "imageText" => HasText(request.Content, "heading", "body") && (!HasImage(request.Content) || HasText(request.Content, "imageAlt")),
            "featureCards" => HasText(request.Content, "heading") && HasArray(request.Content, "cards"),
            "stats" => HasText(request.Content, "heading") && HasArray(request.Content, "items"),
            "faq" => HasText(request.Content, "heading") && HasArray(request.Content, "items"),
            "resources" => HasText(request.Content, "heading") && HasArray(request.Content, "items"),
            "cta" => HasText(request.Content, "title", "text"),
            _ => false
        };
        return valid ? null : $"The {request.BlockType} block is missing required content or image alt text.";
    }
    private static bool HasText(JsonElement content, params string[] names) => names.All(name => content.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(value.GetString()));
    private static bool HasArray(JsonElement content, string name) => content.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Array && value.GetArrayLength() > 0;
    private static bool HasImage(JsonElement content) => (content.TryGetProperty("mediaId", out var media) && media.TryGetInt32(out var id) && id > 0) || (content.TryGetProperty("imageUrl", out var image) && image.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(image.GetString()));
}
