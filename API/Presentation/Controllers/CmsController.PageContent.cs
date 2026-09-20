using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace API.Controllers;

public partial class CmsController
{
    private static readonly JsonSerializerOptions ContentJsonOptions = new(JsonSerializerDefaults.Web);

    [HttpGet("admin/page-content/pages")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IReadOnlyList<PageContentOptionDto>>> GetPageContentOptions()
    {
        var topics = await EditableTopics().OrderBy(x => x.Group.Section.SortOrder)
            .ThenBy(x => x.Group.SortOrder).ThenBy(x => x.SortOrder).ToListAsync();
        var options = topics.Select(x => new PageContentOptionDto(x.Group.SectionKey, x.Group.Title, x.Title, $"/{x.Group.SectionKey}/{x.Slug}")).ToList();
        options.Add(new("blog", "Blog", "Blog", "/blog"));
        return Ok(options);
    }

    [HttpGet("admin/page-content")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<PageContentEditorDto>> GetPageContentEditor([FromQuery] string path)
    {
        path = NormalizePath(path);
        if (!await IsEditableContentPath(path)) return NotFound();
        var page = await PageQuery().AsNoTracking().FirstOrDefaultAsync(x => x.Path == path);
        if (page?.DeletedAtUtc is not null) return Conflict("Restore this page before editing its content.");
        return Ok(new PageContentEditorDto(path, ContentRevisionToken(page), ReadPageContent(page is null ? null : Published(page))));
    }

    [HttpGet("page-content")]
    [AllowAnonymous]
    public async Task<ActionResult<PageContentDocumentDto?>> GetPublishedPageContent([FromQuery] string path)
    {
        path = NormalizePath(path);
        if (!await IsEditableContentPath(path)) return NotFound();
        var page = await PageQuery().AsNoTracking().FirstOrDefaultAsync(x => x.Path == path && x.DeletedAtUtc == null && x.IsPublished && x.Audience == "public");
        // No replacement has been published: the client retains its original page layout.
        return Ok(page is null ? null : ReadPageContent(Published(page)));
    }

    [HttpPut("admin/page-content")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<PageContentEditorDto>> SavePageContent(SavePageContentRequest request)
    {
        var path = NormalizePath(request.Path);
        if (!await IsEditableContentPath(path)) return BadRequest("Choose an existing Solutions, Support, Technologies submenu page or Blog.");
        var validation = ValidatePageContent(request.Content, path == "/blog");
        if (validation is not null) return BadRequest(validation);
        // The serializable transaction coordinates writers, including the
        // first save of a missing record. One SaveChanges publishes the complete document.
        return await db.Database.CreateExecutionStrategy().ExecuteAsync<ActionResult<PageContentEditorDto>>(async () =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = db.Database.IsRelational()
                ? await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable) : null;
            var page = await PageQuery().FirstOrDefaultAsync(x => x.Path == path);
            if (page?.DeletedAtUtc is not null) return Conflict("Restore this page before editing its content.");
            if (ContentRevisionToken(page) != request.RevisionToken)
                return Conflict("This page changed since you opened it. Reload the saved content before saving again.");
            var mediaIds = request.Content.Sections.SelectMany(x => x.Images).Select(x => x.MediaId).Distinct().ToArray();
            if (await db.CmsMediaAssets.CountAsync(x => mediaIds.Contains(x.CmsMediaAssetId)) != mediaIds.Length)
                return BadRequest("One or more images are unavailable. Upload them again before saving.");

            if (page is null)
            {
                var parts = path.Split('/', StringSplitOptions.RemoveEmptyEntries);
                page = new CmsPage { Path = path, RouteKey = path == "/blog" ? "blog" : $"content:{parts[0]}:{parts[1]}", Title = request.Content.Title.Trim(), Slug = parts.Last(), Audience = "public", RenderMode = path == "/blog" ? "hybrid" : "builder", IsProtected = path == "/blog" };
                db.CmsPages.Add(page);
            }
            var published = Published(page);
            var draft = Draft(page);
            var nextVersion = page.Revisions.Select(x => x.Version).DefaultIfEmpty().Max() + 1;
            var content = new PageContentDocumentDto(request.Content.Title.Trim(), request.Content.Sections.Select(section =>
                new PageContentSectionDto(section.Heading?.Trim(), section.Text.Trim(), section.Images.Select(image => new PageContentImageDto(image.MediaId, image.AltText.Trim())).ToArray(),
                    path == "/blog" ? section.PublishedOn : null)).ToArray());
            var json = JsonSerializer.Serialize(content, ContentJsonOptions);
            var replacement = new CmsPageRevision { Status = "published", Version = nextVersion, PublishedAtUtc = DateTime.UtcNow };
            foreach (var block in published?.Blocks.Where(x => x.Region != "main") ?? []) replacement.Blocks.Add(CloneContentBlock(block));
            replacement.Blocks.Add(new CmsBlock { BlockType = "pageContent", Region = "main", SortOrder = 1, ContentJson = json });
            foreach (var old in page.Revisions.Where(x => x.Status == "published")) old.Status = "archived";
            page.Revisions.Add(replacement);

            // Keep unpublished surrounding regions in the draft; never promote them here.
            var nextDraft = new CmsPageRevision { Status = "draft", Version = nextVersion + 1 };
            foreach (var block in (draft ?? published)?.Blocks.Where(x => x.Region != "main") ?? []) nextDraft.Blocks.Add(CloneContentBlock(block));
            nextDraft.Blocks.Add(new CmsBlock { BlockType = "pageContent", Region = "main", SortOrder = 1, ContentJson = json });
            foreach (var old in page.Revisions.Where(x => x.Status == "draft")) old.Status = "archived";
            page.Revisions.Add(nextDraft);
            page.Title = content.Title; page.IsPublished = true; page.Audience = "public"; page.UpdatedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync();
            if (transaction is not null) await transaction.CommitAsync();
            return Ok(new PageContentEditorDto(path, ContentRevisionToken(page), content));
        });
    }

    [HttpDelete("admin/page-content")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<PageContentEditorDto>> DeletePageContent([FromQuery] string path, [FromQuery] string revisionToken)
    {
        path = NormalizePath(path);
        if (!await IsEditableContentPath(path)) return BadRequest("Choose an existing Solutions, Support, Technologies submenu page or Blog.");
        return await db.Database.CreateExecutionStrategy().ExecuteAsync<ActionResult<PageContentEditorDto>>(async () =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = db.Database.IsRelational()
                ? await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable) : null;
            var page = await PageQuery().FirstOrDefaultAsync(x => x.Path == path);
            if (page is null) return Ok(new PageContentEditorDto(path, "new", null));
            if (page.DeletedAtUtc is not null) return Conflict("Restore this page before deleting its content.");
            if (ContentRevisionToken(page) != revisionToken)
                return Conflict("This page changed since you opened it. Reload the saved content before deleting it.");
            var published = Published(page);
            if (ReadPageContent(published) is null)
                return Ok(new PageContentEditorDto(path, ContentRevisionToken(page), null));

            var draft = Draft(page);
            var archivedWithoutReplacement = page.Revisions.Where(x => x.Status == "archived" &&
                !x.Blocks.Any(block => block.Region == "main" && block.BlockType == "pageContent"));
            var priorPublishedRevision = archivedWithoutReplacement.Where(x => x.PublishedAtUtc != null)
                .OrderByDescending(x => x.Version).FirstOrDefault()
                ?? archivedWithoutReplacement.OrderBy(x => x.Version).FirstOrDefault();
            var priorPublishedMain = priorPublishedRevision?.Blocks.Where(x => x.Region == "main") ?? [];
            var priorDraftMain = archivedWithoutReplacement.OrderByDescending(x => x.Version)
                .FirstOrDefault()?.Blocks.Where(x => x.Region == "main") ?? [];
            var nextVersion = page.Revisions.Select(x => x.Version).DefaultIfEmpty().Max() + 1;

            var replacement = new CmsPageRevision { Status = "published", Version = nextVersion, PublishedAtUtc = DateTime.UtcNow };
            foreach (var block in published?.Blocks.Where(x => x.Region != "main") ?? []) replacement.Blocks.Add(CloneContentBlock(block));
            foreach (var block in priorPublishedMain) replacement.Blocks.Add(CloneContentBlock(block));
            foreach (var old in page.Revisions.Where(x => x.Status == "published")) old.Status = "archived";
            page.Revisions.Add(replacement);

            var nextDraft = new CmsPageRevision { Status = "draft", Version = nextVersion + 1 };
            foreach (var block in (draft ?? published)?.Blocks.Where(x => x.Region != "main") ?? []) nextDraft.Blocks.Add(CloneContentBlock(block));
            foreach (var block in priorDraftMain) nextDraft.Blocks.Add(CloneContentBlock(block));
            foreach (var old in page.Revisions.Where(x => x.Status == "draft")) old.Status = "archived";
            page.Revisions.Add(nextDraft);
            page.UpdatedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync();
            if (transaction is not null) await transaction.CommitAsync();
            return Ok(new PageContentEditorDto(path, ContentRevisionToken(page), null));
        });
    }

    private IQueryable<SiteMenuTopic> EditableTopics() => db.SiteMenuTopics.AsNoTracking().Include(x => x.Group).ThenInclude(x => x.Section)
        .Where(x => x.IsActive && x.Group.IsActive && x.Group.Section.IsActive &&
            (x.Group.SectionKey == "solutions" || x.Group.SectionKey == "support" || x.Group.SectionKey == "technologies"));

    private async Task<bool> IsEditableContentPath(string path)
    {
        if (path == "/blog") return true;
        var parts = path.Split('/', StringSplitOptions.RemoveEmptyEntries);
        return parts.Length == 2 && await EditableTopics().AnyAsync(x => x.Group.SectionKey == parts[0] && x.Slug == parts[1]);
    }

    private static CmsBlock CloneContentBlock(CmsBlock block) => new() { BlockType = block.BlockType, Region = block.Region, SortOrder = block.SortOrder, ContentJson = block.ContentJson };
    private static PageContentDocumentDto? ReadPageContent(CmsPageRevision? revision)
    {
        var block = revision?.Blocks.FirstOrDefault(x => x.Region == "main" && x.BlockType == "pageContent");
        return block is null ? null : JsonSerializer.Deserialize<PageContentDocumentDto>(block.ContentJson, ContentJsonOptions);
    }

    private static string ContentRevisionToken(CmsPage? page)
    {
        if (page is null) return "new";
        var snapshot = JsonSerializer.Serialize(new { page.CmsPageId, page.UpdatedAtUtc, page.Title, page.Audience, page.IsPublished,
            revisions = page.Revisions.Where(x => x.Status is "draft" or "published").OrderBy(x => x.CmsPageRevisionId)
                .Select(x => new { x.CmsPageRevisionId, x.Status, blocks = x.Blocks.OrderBy(b => b.CmsBlockId).Select(b => new { b.CmsBlockId, b.Region, b.SortOrder, b.ContentJson }) }) });
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(snapshot)));
    }

    private static string? ValidatePageContent(PageContentDocumentDto? content, bool requirePublishDate = false)
    {
        if (content is null || string.IsNullOrWhiteSpace(content.Title) || content.Title.Length > 180) return "Enter a page title of up to 180 characters.";
        if (content.Sections is null || content.Sections.Count is < 1 or > 50 || !content.Sections.Any(x => x is not null && !string.IsNullOrWhiteSpace(x.Text))) return "Add at least one section containing text (up to 50 sections).";
        foreach (var section in content.Sections)
        {
            if (section is null || section.Text is null || section.Heading?.Length > 200 || section.Images is null || section.Images.Count > 100) return "A section has invalid text, heading, or images.";
            if (string.IsNullOrWhiteSpace(section.Text) && section.Images.Count == 0) return "Each section needs text or an image.";
            if (requirePublishDate && section.PublishedOn is null) return "Choose a publish or upload date for every Blog content item.";
            if (section.Images.Any(x => x is null || x.MediaId <= 0 || x.AltText?.Length > 300)) return "Every image needs a valid upload; optional alternative text can contain up to 300 characters.";
        }
        return JsonSerializer.Serialize(content, ContentJsonOptions).Length > 100_000 ? "The page content is too large (maximum 100,000 characters)." : null;
    }

    private static bool IsValidPageContentBlock(JsonElement content)
    {
        try { return ValidatePageContent(content.Deserialize<PageContentDocumentDto>(ContentJsonOptions)) is null; }
        catch (JsonException) { return false; }
    }
}
