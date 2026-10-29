using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

[ApiController]
[Route("api/home-carousel")]
public class HomeCarouselController(AppDbContext db) : ControllerBase
{
    private const int MaxImageBytes = 8 * 1024 * 1024;
    private const int MaxVideoBytes = 25 * 1024 * 1024;
    private static readonly HashSet<string> ImageTypes = new(StringComparer.OrdinalIgnoreCase)
        { "image/jpeg", "image/png", "image/webp" };
    private static readonly HashSet<string> VideoTypes = new(StringComparer.OrdinalIgnoreCase)
        { "video/mp4", "video/webm" };

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<HomeCarouselSlideDto>>> GetActive()
    {
        var slides = await SlideQuery().Where(x => x.IsActive && x.Product.IsActive != false)
            .OrderBy(x => x.SortOrder).ThenBy(x => x.HomeCarouselSlideId).ToListAsync();
        return Ok(slides.Select(ToDto).ToList());
    }

    [HttpGet("admin")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IReadOnlyList<HomeCarouselSlideDto>>> GetAdmin()
    {
        var slides = await SlideQuery().OrderBy(x => x.SortOrder).ThenBy(x => x.HomeCarouselSlideId).ToListAsync();
        return Ok(slides.Select(ToDto).ToList());
    }

    [HttpGet("{id:int}/media")]
    [AllowAnonymous]
    public async Task<IActionResult> GetMedia(int id)
    {
        var slide = await db.HomeCarouselSlides.AsNoTracking().FirstOrDefaultAsync(x => x.HomeCarouselSlideId == id);
        return slide is null
            ? NotFound()
            : File(slide.MediaData, slide.MediaContentType, enableRangeProcessing: slide.MediaContentType.StartsWith("video/", StringComparison.OrdinalIgnoreCase));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    [RequestSizeLimit(36 * 1024 * 1024)]
    public async Task<ActionResult<HomeCarouselSlideDto>> Create(UpsertHomeCarouselSlideRequest request)
    {
        var validation = await Validate(request, requireMedia: true);
        if (validation.Error is not null) return BadRequest(validation.Error);

        var slide = new HomeCarouselSlide();
        Apply(slide, request, validation.Media!);
        db.HomeCarouselSlides.Add(slide);
        await db.SaveChangesAsync();
        await db.Entry(slide).Reference(x => x.Product).LoadAsync();
        return CreatedAtAction(nameof(GetMedia), new { id = slide.HomeCarouselSlideId }, ToDto(slide));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    [RequestSizeLimit(36 * 1024 * 1024)]
    public async Task<ActionResult<HomeCarouselSlideDto>> Update(int id, UpsertHomeCarouselSlideRequest request)
    {
        var slide = await db.HomeCarouselSlides.Include(x => x.Product).FirstOrDefaultAsync(x => x.HomeCarouselSlideId == id);
        if (slide is null) return NotFound();
        var validation = await Validate(request, requireMedia: false);
        if (validation.Error is not null) return BadRequest(validation.Error);

        Apply(slide, request, validation.Media);
        slide.Product = (await db.Products.FindAsync(request.ProductId))!;
        await db.SaveChangesAsync();
        return Ok(ToDto(slide));
    }

    [HttpPut("reorder")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Reorder(ReorderHomeCarouselSlidesRequest request)
    {
        var ids = request.SlideIds.Distinct().ToArray();
        var slides = await db.HomeCarouselSlides.Where(x => ids.Contains(x.HomeCarouselSlideId)).ToListAsync();
        if (slides.Count != ids.Length) return BadRequest("One or more carousel slides do not exist.");
        var byId = slides.ToDictionary(x => x.HomeCarouselSlideId);
        for (var index = 0; index < request.SlideIds.Count; index++)
        {
            var slide = byId[request.SlideIds[index]];
            slide.SortOrder = index + 1;
            slide.UpdatedAtUtc = DateTime.UtcNow;
        }
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var slide = await db.HomeCarouselSlides.FindAsync(id);
        if (slide is null) return NotFound();
        db.HomeCarouselSlides.Remove(slide);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private IQueryable<HomeCarouselSlide> SlideQuery() => db.HomeCarouselSlides.AsNoTracking().Include(x => x.Product);

    private async Task<(string? Error, MediaUpload? Media)> Validate(UpsertHomeCarouselSlideRequest request, bool requireMedia)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Trim().Length > 180)
            return ("A title of up to 180 characters is required.", null);
        if (request.Subtitle?.Trim().Length > 500 || request.ButtonLabel?.Trim().Length > 60)
            return ("The subtitle or button label is too long.", null);
        var durationUnit = (request.DisplayDurationUnit ?? string.Empty).Trim().ToLowerInvariant();
        if (durationUnit is not ("seconds" or "minutes"))
            return ("Display duration must use seconds or minutes.", null);
        var maximumDuration = durationUnit == "minutes" ? 60 : 3600;
        if (request.DisplayDurationValue < 1 || request.DisplayDurationValue > maximumDuration)
            return ($"Display duration must be between 1 and {maximumDuration} {durationUnit}.", null);
        if (!await db.Products.AnyAsync(x => x.ProductId == request.ProductId))
            return ("Select a valid product or software item.", null);

        var hasAnyMedia = !string.IsNullOrWhiteSpace(request.MediaBase64) || !string.IsNullOrWhiteSpace(request.MediaFileName) || !string.IsNullOrWhiteSpace(request.MediaContentType);
        if (!hasAnyMedia) return requireMedia ? ("An image or video is required.", null) : (null, null);
        if (string.IsNullOrWhiteSpace(request.MediaBase64) || string.IsNullOrWhiteSpace(request.MediaFileName) || string.IsNullOrWhiteSpace(request.MediaContentType))
            return ("File name, content type, and media data must be supplied together.", null);

        var contentType = request.MediaContentType.Trim().ToLowerInvariant();
        if (!ImageTypes.Contains(contentType) && !VideoTypes.Contains(contentType))
            return ("Upload a JPEG, PNG, WebP, MP4, or WebM file.", null);
        byte[] data;
        try
        {
            var encoded = request.MediaBase64.Contains(',') ? request.MediaBase64[(request.MediaBase64.IndexOf(',') + 1)..] : request.MediaBase64;
            data = Convert.FromBase64String(encoded);
        }
        catch { return ("The uploaded media is not valid base64 data.", null); }
        var maxBytes = VideoTypes.Contains(contentType) ? MaxVideoBytes : MaxImageBytes;
        if (data.Length == 0 || data.Length > maxBytes)
            return ($"{(VideoTypes.Contains(contentType) ? "Videos" : "Images")} must be no larger than {maxBytes / 1024 / 1024} MB.", null);
        if (!MatchesSignature(contentType, data)) return ("The file contents do not match the selected media type.", null);
        return (null, new MediaUpload(Path.GetFileName(request.MediaFileName), contentType, data));
    }

    private static bool MatchesSignature(string contentType, byte[] data) => contentType switch
    {
        "image/png" => data.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),
        "image/jpeg" => data.AsSpan().StartsWith(new byte[] { 255, 216, 255 }),
        "image/webp" => data.Length >= 12 && System.Text.Encoding.ASCII.GetString(data, 0, 4) == "RIFF" && System.Text.Encoding.ASCII.GetString(data, 8, 4) == "WEBP",
        "video/mp4" => data.Length >= 12 && System.Text.Encoding.ASCII.GetString(data, 4, 4) == "ftyp",
        "video/webm" => data.AsSpan().StartsWith(new byte[] { 26, 69, 223, 163 }),
        _ => false
    };

    private static void Apply(HomeCarouselSlide slide, UpsertHomeCarouselSlideRequest request, MediaUpload? media)
    {
        slide.Title = request.Title.Trim();
        slide.Subtitle = string.IsNullOrWhiteSpace(request.Subtitle) ? null : request.Subtitle.Trim();
        slide.ButtonLabel = string.IsNullOrWhiteSpace(request.ButtonLabel) ? "View details" : request.ButtonLabel.Trim();
        slide.ProductId = request.ProductId;
        slide.SortOrder = Math.Max(0, request.SortOrder);
        slide.IsActive = request.IsActive;
        slide.DisplayDurationValue = request.DisplayDurationValue;
        slide.DisplayDurationUnit = request.DisplayDurationUnit.Trim().ToLowerInvariant();
        slide.UpdatedAtUtc = DateTime.UtcNow;
        if (media is not null)
        {
            slide.MediaFileName = media.FileName;
            slide.MediaContentType = media.ContentType;
            slide.MediaData = media.Data;
        }
    }

    private static HomeCarouselSlideDto ToDto(HomeCarouselSlide slide) => new(
        slide.HomeCarouselSlideId, slide.Title, slide.Subtitle, slide.ButtonLabel,
        slide.MediaFileName, slide.MediaContentType, $"/api/home-carousel/{slide.HomeCarouselSlideId}/media",
        slide.ProductId, slide.Product.Title, slide.Product.IsApp == true, slide.SortOrder, slide.IsActive,
        slide.DisplayDurationValue, slide.DisplayDurationUnit,
        slide.CreatedAtUtc, slide.UpdatedAtUtc);

    private sealed record MediaUpload(string FileName, string ContentType, byte[] Data);
}
