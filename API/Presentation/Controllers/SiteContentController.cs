using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

namespace API.Controllers;

[ApiController]
[Route("api/sitecontent")]
[Authorize]
public class SiteContentController(AppDbContext dbContext) : ControllerBase
{
    private static readonly HashSet<string> ValidSections = new(StringComparer.OrdinalIgnoreCase) { "solutions", "support", "technologies" };
    private static readonly HashSet<string> ValidTracks = new(StringComparer.OrdinalIgnoreCase) { "hardware", "software" };

    [HttpGet("navigation")]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<SiteMenuSectionDto>>> GetNavigation()
    {
        var sections = await LoadSections(includeInactive: false);
        return Ok(sections.Select(x => ToDto(x, includeInactive: false)).ToList());
    }

    [HttpGet("{sectionKey}")]
    [AllowAnonymous]
    public async Task<ActionResult<SiteContentPageDto>> GetPage(string sectionKey, [FromQuery] string? topic = null)
    {
        sectionKey = NormalizeSection(sectionKey);
        if (!ValidSections.Contains(sectionKey)) return NotFound();

        var section = await dbContext.SiteMenuSections
            .AsNoTracking()
            .Include(x => x.Groups).ThenInclude(x => x.Topics)
            .FirstOrDefaultAsync(x => x.SectionKey == sectionKey && x.IsActive);
        if (section is null) return NotFound();

        SiteMenuTopic? selectedTopic = null;
        if (!string.IsNullOrWhiteSpace(topic))
        {
            var slug = NormalizeSlug(topic);
            selectedTopic = section.Groups
                .Where(x => x.IsActive)
                .SelectMany(x => x.Topics)
                .FirstOrDefault(x => x.IsActive && x.Slug == slug);
            if (selectedTopic is null) return NotFound(new { message = "The requested content topic is not available." });
        }

        var entries = await dbContext.SiteContentEntries
            .AsNoTracking()
            .Where(x => x.SectionKey == sectionKey && x.SiteMenuTopicId == (selectedTopic == null ? null : selectedTopic.SiteMenuTopicId) && x.IsPublished)
            .OrderBy(x => x.Track)
            .ToListAsync();

        return Ok(new SiteContentPageDto(
            ToDto(section, includeInactive: false),
            selectedTopic is null ? null : ToDto(selectedTopic),
            entries.Select(ToDto).ToList()));
    }

    [HttpGet("admin/all")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<SiteContentAdminDto>> GetAdminContent()
    {
        var sections = await LoadSections(includeInactive: true);
        var entries = await dbContext.SiteContentEntries.AsNoTracking()
            .OrderBy(x => x.SectionKey).ThenBy(x => x.SiteMenuTopicId).ThenBy(x => x.Track).ToListAsync();
        return Ok(new SiteContentAdminDto(sections.Select(x => ToDto(x, true)).ToList(), entries.Select(ToDto).ToList()));
    }

    [HttpPut("admin/sections/{sectionKey}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<SiteMenuSectionDto>> UpdateSection(string sectionKey, UpdateSiteMenuSectionRequest request)
    {
        sectionKey = NormalizeSection(sectionKey);
        if (!ValidSections.Contains(sectionKey)) return BadRequest("Invalid site content section.");
        var section = await dbContext.SiteMenuSections.Include(x => x.Groups).ThenInclude(x => x.Topics)
            .FirstOrDefaultAsync(x => x.SectionKey == sectionKey);
        if (section is null) return NotFound();
        if (!HasText(request.DisplayName, request.SpotlightEyebrow, request.SpotlightTitle, request.SpotlightSummary, request.SpotlightCtaLabel))
            return BadRequest("Section and spotlight fields are required.");

        var spotlightSlug = string.IsNullOrWhiteSpace(request.SpotlightTopicSlug) ? null : NormalizeSlug(request.SpotlightTopicSlug);
        if (spotlightSlug is not null && !section.Groups.SelectMany(x => x.Topics).Any(x => x.Slug == spotlightSlug))
            return BadRequest("Spotlight topic must belong to this section.");

        section.DisplayName = request.DisplayName.Trim();
        section.SpotlightEyebrow = request.SpotlightEyebrow.Trim();
        section.SpotlightTitle = request.SpotlightTitle.Trim();
        section.SpotlightSummary = request.SpotlightSummary.Trim();
        section.SpotlightCtaLabel = request.SpotlightCtaLabel.Trim();
        section.SpotlightTopicSlug = spotlightSlug;
        section.IsActive = request.IsActive;
        section.SortOrder = request.SortOrder;
        await dbContext.SaveChangesAsync();
        return Ok(ToDto(section, true));
    }

    [HttpPost("admin/groups")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<SiteMenuGroupDto>> CreateGroup(UpsertSiteMenuGroupRequest request)
    {
        var validation = await ValidateGroupRequest(request);
        if (validation is not null) return BadRequest(validation);
        var group = new SiteMenuGroup
        {
            SectionKey = NormalizeSection(request.SectionKey), Title = request.Title.Trim(), ShowTitle = request.ShowTitle,
            IsActive = request.IsActive, SortOrder = request.SortOrder
        };
        dbContext.SiteMenuGroups.Add(group);
        await dbContext.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAdminContent), ToDto(group, true));
    }

    [HttpPut("admin/groups/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<SiteMenuGroupDto>> UpdateGroup(int id, UpsertSiteMenuGroupRequest request)
    {
        var validation = await ValidateGroupRequest(request);
        if (validation is not null) return BadRequest(validation);
        var group = await dbContext.SiteMenuGroups.Include(x => x.Topics).FirstOrDefaultAsync(x => x.SiteMenuGroupId == id);
        if (group is null) return NotFound();
        if (!string.Equals(group.SectionKey, NormalizeSection(request.SectionKey), StringComparison.Ordinal))
            return BadRequest("A menu group cannot be moved between sections.");
        group.Title = request.Title.Trim(); group.ShowTitle = request.ShowTitle; group.IsActive = request.IsActive; group.SortOrder = request.SortOrder;
        await dbContext.SaveChangesAsync();
        return Ok(ToDto(group, true));
    }

    [HttpDelete("admin/groups/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteGroup(int id)
    {
        var group = await dbContext.SiteMenuGroups.Include(x => x.Topics).FirstOrDefaultAsync(x => x.SiteMenuGroupId == id);
        if (group is null) return NotFound();
        if (group.Topics.Count > 0) return Conflict("Remove or move the group's topics before deleting it.");
        dbContext.SiteMenuGroups.Remove(group);
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("admin/topics")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<SiteMenuTopicDto>> CreateTopic(UpsertSiteMenuTopicRequest request)
    {
        var (error, group, slug) = await ValidateTopicRequest(request, null);
        if (error is not null) return BadRequest(error);
        var topic = new SiteMenuTopic { SiteMenuGroupId = group!.SiteMenuGroupId, Slug = slug!, Title = request.Title.Trim(), MenuSummary = Clean(request.MenuSummary), IsActive = request.IsActive, SortOrder = request.SortOrder };
        dbContext.SiteMenuTopics.Add(topic);
        await dbContext.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAdminContent), ToDto(topic));
    }

    [HttpPut("admin/topics/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<SiteMenuTopicDto>> UpdateTopic(int id, UpsertSiteMenuTopicRequest request)
    {
        var topic = await dbContext.SiteMenuTopics.Include(x => x.Group).FirstOrDefaultAsync(x => x.SiteMenuTopicId == id);
        if (topic is null) return NotFound();
        var (error, group, slug) = await ValidateTopicRequest(request, id);
        if (error is not null) return BadRequest(error);
        if (!string.Equals(topic.Group.SectionKey, group!.SectionKey, StringComparison.Ordinal)) return BadRequest("A topic cannot be moved between sections.");
        topic.SiteMenuGroupId = group.SiteMenuGroupId; topic.Slug = slug!; topic.Title = request.Title.Trim(); topic.MenuSummary = Clean(request.MenuSummary); topic.IsActive = request.IsActive; topic.SortOrder = request.SortOrder;
        await dbContext.SaveChangesAsync();
        return Ok(ToDto(topic));
    }

    [HttpDelete("admin/topics/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteTopic(int id)
    {
        var topic = await dbContext.SiteMenuTopics.FirstOrDefaultAsync(x => x.SiteMenuTopicId == id);
        if (topic is null) return NotFound();
        dbContext.SiteMenuTopics.Remove(topic);
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("admin/entries")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<SiteContentEntryDto>> UpsertEntry(UpsertSiteContentEntryRequest request)
    {
        var section = NormalizeSection(request.SectionKey);
        var track = request.Track.Trim().ToLowerInvariant();
        if (!ValidSections.Contains(section) || !ValidTracks.Contains(track)) return BadRequest("Invalid section or track.");
        if (!HasText(request.Eyebrow, request.HeroTitle, request.Summary)) return BadRequest("Eyebrow, hero title, and summary are required.");
        if (!await dbContext.SiteMenuSections.AnyAsync(x => x.SectionKey == section)) return BadRequest("Section does not exist.");
        if (request.SiteMenuTopicId is int topicId && !await dbContext.SiteMenuTopics.AnyAsync(x => x.SiteMenuTopicId == topicId && x.Group.SectionKey == section))
            return BadRequest("Topic does not belong to this section.");

        var imageResult = DecodeImage(request.HeroImageBase64);
        if (!imageResult.Success) return BadRequest("Invalid hero image format.");
        var entry = await dbContext.SiteContentEntries.FirstOrDefaultAsync(x => x.SectionKey == section && x.SiteMenuTopicId == request.SiteMenuTopicId && x.Track == track);
        if (entry is null)
        {
            entry = new SiteContentEntry { SectionKey = section, SiteMenuTopicId = request.SiteMenuTopicId, Track = track };
            dbContext.SiteContentEntries.Add(entry);
        }
        entry.Eyebrow = request.Eyebrow.Trim(); entry.HeroTitle = request.HeroTitle.Trim(); entry.Summary = request.Summary.Trim();
        if (request.HeroImageBase64 is not null) { entry.HeroImage = imageResult.Value; entry.HeroImageContentType = imageResult.Value is null ? null : Clean(request.HeroImageContentType) ?? "image/png"; }
        entry.Highlights = Sanitize(request.Highlights); entry.UseCases = Sanitize(request.UseCases); entry.Resources = Sanitize(request.Resources);
        entry.CtaLabel = Clean(request.CtaLabel); entry.CtaUrl = Clean(request.CtaUrl); entry.IsPublished = request.IsPublished;
        await dbContext.SaveChangesAsync();
        return Ok(ToDto(entry));
    }

    private async Task<List<SiteMenuSection>> LoadSections(bool includeInactive)
    {
        var query = dbContext.SiteMenuSections.AsNoTracking().Include(x => x.Groups).ThenInclude(x => x.Topics).AsQueryable();
        if (!includeInactive) query = query.Where(x => x.IsActive);
        return await query.OrderBy(x => x.SortOrder).ToListAsync();
    }

    private async Task<string?> ValidateGroupRequest(UpsertSiteMenuGroupRequest request)
    {
        var section = NormalizeSection(request.SectionKey);
        if (!ValidSections.Contains(section) || !await dbContext.SiteMenuSections.AnyAsync(x => x.SectionKey == section)) return "Invalid site content section.";
        return string.IsNullOrWhiteSpace(request.Title) ? "Group title is required." : null;
    }

    private async Task<(string? Error, SiteMenuGroup? Group, string? Slug)> ValidateTopicRequest(UpsertSiteMenuTopicRequest request, int? currentId)
    {
        var group = await dbContext.SiteMenuGroups.AsNoTracking().FirstOrDefaultAsync(x => x.SiteMenuGroupId == request.SiteMenuGroupId);
        if (group is null) return ("Menu group does not exist.", null, null);
        if (string.IsNullOrWhiteSpace(request.Title)) return ("Topic title is required.", null, null);
        var slug = NormalizeSlug(string.IsNullOrWhiteSpace(request.Slug) ? request.Title : request.Slug);
        if (string.IsNullOrWhiteSpace(slug)) return ("A valid topic slug is required.", null, null);
        var duplicate = await dbContext.SiteMenuTopics.AnyAsync(x => x.SiteMenuTopicId != currentId && x.Slug == slug && x.Group.SectionKey == group.SectionKey);
        return duplicate ? ("Topic slug already exists in this section.", null, null) : (null, group, slug);
    }

    private static SiteMenuSectionDto ToDto(SiteMenuSection x, bool includeInactive) => new(
        x.SectionKey, x.DisplayName, x.SpotlightEyebrow, x.SpotlightTitle, x.SpotlightSummary, x.SpotlightCtaLabel,
        includeInactive || x.Groups.Where(g => g.IsActive).SelectMany(g => g.Topics).Any(t => t.IsActive && t.Slug == x.SpotlightTopicSlug) ? x.SpotlightTopicSlug : null,
        x.IsActive, x.SortOrder,
        x.Groups.Where(g => includeInactive || g.IsActive).OrderBy(g => g.SortOrder).Select(g => ToDto(g, includeInactive)).ToList());
    private static SiteMenuGroupDto ToDto(SiteMenuGroup x, bool includeInactive) => new(x.SiteMenuGroupId, x.SectionKey, x.Title, x.ShowTitle, x.IsActive, x.SortOrder,
        x.Topics.Where(t => includeInactive || t.IsActive).OrderBy(t => t.SortOrder).Select(ToDto).ToList());
    private static SiteMenuTopicDto ToDto(SiteMenuTopic x) => new(x.SiteMenuTopicId, x.SiteMenuGroupId, x.Slug, x.Title, x.MenuSummary, x.IsActive, x.SortOrder);
    private static SiteContentEntryDto ToDto(SiteContentEntry x) => new(x.SiteContentEntryId, x.SectionKey, x.SiteMenuTopicId, x.Track, x.Eyebrow, x.HeroTitle, x.Summary,
        x.HeroImage is null ? null : Convert.ToBase64String(x.HeroImage), x.HeroImageContentType, x.Highlights, x.UseCases, x.Resources, x.CtaLabel, x.CtaUrl, x.IsPublished);
    private static string NormalizeSection(string value) => (value ?? string.Empty).Trim().ToLowerInvariant();
    private static string NormalizeSlug(string value) => Regex.Replace((value ?? string.Empty).Trim().ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    private static bool HasText(params string?[] values) => values.All(x => !string.IsNullOrWhiteSpace(x));
    private static string[] Sanitize(IEnumerable<string>? values) => values?.Select(x => x?.Trim()).Where(x => !string.IsNullOrWhiteSpace(x)).Cast<string>().ToArray() ?? [];
    private static (bool Success, byte[]? Value) DecodeImage(string? base64)
    {
        if (base64 is null) return (true, null);
        if (string.IsNullOrWhiteSpace(base64)) return (true, null);
        var value = base64.Trim(); var comma = value.IndexOf(','); if (comma >= 0) value = value[(comma + 1)..];
        try { return (true, Convert.FromBase64String(value)); } catch (FormatException) { return (false, null); }
    }
}
