using API.Data;
using API.DTOs;
using API.Mappers;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProductsController(AppDbContext dbContext) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll(
        [FromQuery] bool includeInactive = false,
        [FromQuery] bool? isApp = null,
        [FromQuery] bool? upcoming = null,
        [FromQuery] bool? homeBannerOnly = null,
        [FromQuery] bool? smallBannerOnly = null)
    {
        var canViewInactive = includeInactive && User.IsInRole("Admin");

        var query = dbContext.Products
            .AsNoTracking()
            .Include(p => p.ProductCategory)
            .AsQueryable();

        if (!canViewInactive)
        {
            query = query.Where(p => p.IsActive == true);
        }

        // Filtering:
        // - isApp=true  => software/apps only
        // - isApp=false => products only
        // - isApp=null  => return all
        if (isApp.HasValue)
        {
            query = isApp.Value
                ? query.Where(p => p.IsApp == true)
                : query.Where(p => p.IsApp != true);
        }

        if (upcoming.HasValue)
        {
            query = query.Where(p => p.IsUpcoming == upcoming.Value);
        }

        if (homeBannerOnly == true)
        {
            query = query.Where(p => p.IsHomeBanner);
        }
        if (smallBannerOnly == true)
        {
            query = query.Where(p => p.IsSmallBanner);
        }

        var products = await query
            .OrderBy(p => p.Title)
            .Select(p => new
            {
                p.ProductId,
                p.Title,
                p.ProductCategoryId,
                ProductCategoryName = p.ProductCategory.Title,
                p.SubcategoryId,
                // Checking byte[].Length makes EF materialize the entire varbinary(max)
                // value for every product. A null check translates fully to SQL and keeps
                // the collection query free of large logo blobs.
                HasLogo = p.LogoFileName != null,
                p.IsApp,
                p.SiteUrl,
                p.SoftwareDriveUrl,
                p.ShortDescription,
                p.ProductDescription,
                p.Features,
                p.Uniformity,
                p.EnhancedPerformance,
                p.QualityImprovement,
                p.Efficiency,
                p.Scope,
                p.Whatisit,
                p.KeyFeatures,
                p.Whereisused,
                p.YoutubeVideoLink,
                p.ShippingPrice,
                p.GstTax,
                p.SensorTypes,
                p.InterfaceTypes,
                p.IsHomeBanner,
                p.IsSmallBanner,
                p.IsAdvertisement,
                p.OfferStartUtc,
                p.OfferEndUtc,
                p.ShowUserReviews,
                p.ShowUserReviewForm,
                p.IsUpcoming,
                p.IsActive,
                AppDisplayPrice = p.ProductPlans
                    .Where(pl => pl.IsActive != false && pl.PlanType == "Individual" && pl.DurationInMonths > 0)
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.Price)
                    .FirstOrDefault(),
                AppDisplayDiscount = p.ProductPlans
                    .Where(pl => pl.IsActive != false && pl.PlanType == "Individual" && pl.DurationInMonths > 0)
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.OfferPrice ?? 0m)
                    .FirstOrDefault(),
                ProductDurationZeroPrice = p.ProductPlans
                    .Where(pl => pl.IsActive != false && pl.PlanType == "Individual" && pl.DurationInMonths == 0)
                    .OrderBy(pl => pl.ProductPlanId)
                    .Select(pl => pl.Price)
                    .FirstOrDefault(),
                ProductDurationZeroDiscount = p.ProductPlans
                    .Where(pl => pl.IsActive != false && pl.PlanType == "Individual" && pl.DurationInMonths == 0)
                    .OrderBy(pl => pl.ProductPlanId)
                    .Select(pl => pl.OfferPrice ?? 0m)
                    .FirstOrDefault(),
                ProductFallbackPrice = p.ProductPlans
                    .Where(pl => pl.IsActive != false && pl.PlanType == "Individual")
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.Price)
                    .FirstOrDefault(),
                ProductFallbackDiscount = p.ProductPlans
                    .Where(pl => pl.IsActive != false && pl.PlanType == "Individual")
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.OfferPrice ?? 0m)
                    .FirstOrDefault(),
                ProductPlans = p.ProductPlans
                    .Where(pl => pl.IsActive != false)
                    .OrderBy(pl => pl.DurationInMonths)
                    .ThenBy(pl => pl.ProductPlanId)
                    .Select(pl => new ProductPlanResponseDto(
                        pl.ProductPlanId,
                        pl.ProductId,
                        pl.PlanType,
                        pl.DurationInMonths,
                        p.IsApp == true && pl.PlanType == "Individual" ? 1 : pl.NoOfLicensesAssigned,
                        pl.Price,
                        pl.OfferPrice,
                        pl.Price,
                        false,
                        pl.GroupPlanMonth,
                        pl.GroupPlanPrice,
                        pl.GroupNoOfLicenses,
                        pl.FreePlan,
                        pl.FreeMonth,
                        pl.PlanPoints,
                        pl.IsActive
                    ))
                    .ToList()
            })
            .ToListAsync();

        var result = products.Select(p =>
        {
            var isSoftware = p.IsApp == true;
            var normalPrice = isSoftware
                ? p.AppDisplayPrice
                : (p.ProductDurationZeroPrice > 0 ? p.ProductDurationZeroPrice : p.ProductFallbackPrice);
            var offerPrice = isSoftware
                ? p.AppDisplayDiscount
                : (p.ProductDurationZeroPrice > 0 ? p.ProductDurationZeroDiscount : p.ProductFallbackDiscount);
            var offerActive = p.IsAdvertisement && p.OfferStartUtc.HasValue && p.OfferEndUtc.HasValue && p.OfferStartUtc.Value <= DateTime.UtcNow && DateTime.UtcNow < p.OfferEndUtc.Value;
            var price = offerActive && offerPrice < normalPrice ? offerPrice : normalPrice;

            return new ProductResponseDto(
                p.ProductId,
                p.Title,
                p.ProductCategoryId,
                p.ProductCategoryName ?? string.Empty,
                p.SubcategoryId,
                p.HasLogo ? $"/api/products/{p.ProductId}/logo" : null,
                // Collection cards use the product logo. Full preview media is intentionally
                // returned only by GET /api/products/{id}; embedding every large image here
                // made the initial Angular products request tens of megabytes.
                Array.Empty<string>(),
                null,
                p.IsApp,
                p.SiteUrl,
                p.SoftwareDriveUrl,
                p.ShortDescription,
                p.ProductDescription,
                p.Features,
                p.Uniformity,
                p.EnhancedPerformance,
                p.QualityImprovement,
                p.Efficiency,
                p.Scope,
                p.Whatisit,
                p.KeyFeatures,
                p.Whereisused,
                p.YoutubeVideoLink,
                p.ShippingPrice,
                0,
                p.GstTax,
                price,
                p.SensorTypes,
                p.InterfaceTypes,
                p.IsHomeBanner,
                p.IsSmallBanner,
                p.IsAdvertisement,
                p.OfferStartUtc,
                p.OfferEndUtc,
                offerActive,
                p.ShowUserReviews,
                p.ShowUserReviewForm,
                p.IsUpcoming,
                p.IsActive,
                p.ProductPlans.Select(pl => pl with { EffectivePrice = offerActive && pl.OfferPrice.HasValue ? pl.OfferPrice.Value : pl.Price, IsOfferActive = offerActive && pl.OfferPrice.HasValue }).ToList()
            );
        });

        return Ok(result);
    }

    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetById(int id, [FromQuery] bool includeInactive = false)
    {
        var canViewInactive = includeInactive && User.IsInRole("Admin");

        var product = await dbContext.Products
            .AsNoTracking()
            .Include(p => p.ProductCategory)
            .Include(p => p.ProductPlans)
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        if (!canViewInactive && product.IsActive != true)
        {
            return NotFound();
        }

        var response = product.ToDto();
        if (!canViewInactive)
        {
            // Public detail pages consume dedicated media URLs. Avoid embedding
            // multi-megabyte Base64 blobs in the JSON response; admin edit still
            // requests includeInactive=true and receives the original values.
            response = response with
            {
                LogoFileNameBase64 = null,
                ProductPreviewImagesBase64 = Array.Empty<string>()
            };
        }

        return Ok(response);
    }

    [HttpGet("{id:int}/logo")]
    [AllowAnonymous]
    [ResponseCache(Duration = 86400, Location = ResponseCacheLocation.Any)]
    public async Task<IActionResult> GetProductLogo(int id)
    {
        var product = await dbContext.Products
            .AsNoTracking()
            .Select(p => new { p.ProductId, p.LogoFileName, p.IsActive })
            .FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null || (product.IsActive != true && !User.IsInRole("Admin")))
        {
            return NotFound();
        }

        if (product.LogoFileName is null || product.LogoFileName.Length == 0)
        {
            return NotFound("Product logo not found.");
        }

        return File(product.LogoFileName, DetectImageContentType(product.LogoFileName));
    }

    [HttpGet("{id:int}/preview-images/{imageId:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetProductPreviewImage(int id, int imageId)
    {
        var image = await dbContext.ProductImages
            .AsNoTracking()
            .Where(item => item.ProductId == id && item.ProductImageId == imageId)
            .Select(item => new
            {
                item.ImageData,
                item.IsActive,
                ProductIsActive = item.Product.IsActive
            })
            .FirstOrDefaultAsync();

        if (image is null
            || image.IsActive == false
            || (image.ProductIsActive != true && !User.IsInRole("Admin")))
        {
            return NotFound();
        }

        if (image.ImageData.Length == 0)
        {
            return NotFound("Product preview image not found.");
        }

        return File(image.ImageData, DetectImageContentType(image.ImageData));
    }

    [HttpGet("{id:int}/pdf")]
    [AllowAnonymous]
    public async Task<IActionResult> GetProductPdf(int id, [FromQuery] bool includeInactive = false)
    {
        var canViewInactive = includeInactive && User.IsInRole("Admin");

        var product = await dbContext.Products
            .AsNoTracking()
            .Select(p => new
            {
                p.ProductId,
                p.Title,
                p.ProductPdf,
                p.IsActive,
                p.ProductCategoryId
            })
            .FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        if (!canViewInactive && product.IsActive != true)
        {
            return NotFound();
        }

        if (product.ProductPdf is null || product.ProductPdf.Length == 0)
        {
            return NotFound("Product PDF not found.");
        }

        Response.Headers.ContentDisposition = "inline";
        return File(product.ProductPdf, "application/pdf", enableRangeProcessing: true);
    }

    private static string DetectImageContentType(byte[] data)
    {
        if (data.Length >= 8 && data[0] == 0x89 && data[1] == 0x50 && data[2] == 0x4E && data[3] == 0x47)
        {
            return "image/png";
        }
        if (data.Length >= 3 && data[0] == 0xFF && data[1] == 0xD8 && data[2] == 0xFF)
        {
            return "image/jpeg";
        }
        if (data.Length >= 6 && data[0] == 0x47 && data[1] == 0x49 && data[2] == 0x46)
        {
            return "image/gif";
        }
        if (data.Length >= 12 && data[0] == 0x52 && data[1] == 0x49 && data[2] == 0x46 && data[8] == 0x57 && data[9] == 0x45 && data[10] == 0x42 && data[11] == 0x50)
        {
            return "image/webp";
        }
        return "application/octet-stream";
    }

    [HttpGet("{id:int}/reviews")]
    [AllowAnonymous]
    public async Task<IActionResult> GetReviews(int id)
    {
        var product = await dbContext.Products
            .AsNoTracking()
            .Select(p => new { p.ProductId, p.IsActive, p.ShowUserReviews })
            .FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null || product.IsActive != true)
        {
            return NotFound();
        }

        if (!product.ShowUserReviews)
        {
            return Ok(Array.Empty<ProductReviewResponseDto>());
        }

        var reviews = await dbContext.ProductReviews
            .AsNoTracking()
            .Where(r => r.ProductId == id)
            .OrderByDescending(r => r.CreatedAtUtc)
            .Take(50)
            .Select(r => r.ToDto())
            .ToListAsync();

        return Ok(reviews);
    }

    [HttpPost("{id:int}/reviews")]
    [AllowAnonymous]
    public async Task<IActionResult> CreateReview(int id, CreateProductReviewRequest request)
    {
        var product = await dbContext.Products
            .AsNoTracking()
            .Select(p => new { p.ProductId, p.IsActive, p.ShowUserReviewForm })
            .FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null || product.IsActive != true)
        {
            return NotFound();
        }

        if (!product.ShowUserReviewForm)
        {
            return BadRequest("User reviews are disabled for this product.");
        }

        var review = new ProductReview
        {
            ProductId = id,
            Reviewer = request.Reviewer.Trim(),
            Rating = request.Rating,
            Reason = request.Reason.Trim(),
            CreatedAtUtc = DateTime.UtcNow
        };

        dbContext.ProductReviews.Add(review);
        await dbContext.SaveChangesAsync();

        return CreatedAtAction(nameof(GetReviews), new { id }, review.ToDto());
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(UpsertProductRequest request)
    {
        if (!ValidOffer(request, out var offerError)) return BadRequest(offerError);
        var categoryExists = await dbContext.ProductCategories
            .AsNoTracking()
            .AnyAsync(c => c.ProductCategoryId == request.ProductCategoryId);
        if (!categoryExists)
        {
            return BadRequest("Invalid product category.");
        }

        var logoBytesResult = TryDecodeBase64(request.LogoFileNameBase64);
        if (!logoBytesResult.Success)
        {
            return BadRequest("Invalid product logo format.");
        }

        var productPdfBytesResult = TryDecodeBase64(request.ProductPdfBase64);
        if (!productPdfBytesResult.Success)
        {
            return BadRequest("Invalid product PDF format.");
        }
        var productPreviewImageBytesResult = TryDecodeBase64List(request.ProductPreviewImagesBase64);
        if (!productPreviewImageBytesResult.Success)
        {
            return BadRequest("Invalid product preview image format.");
        }

        var product = new Product
        {
            Title = request.Title.Trim(),
            ProductCategoryId = request.ProductCategoryId,
            SubcategoryId = request.SubcategoryId,
            LogoFileName = logoBytesResult.Value,
            ProductPdf = productPdfBytesResult.Value,
            IsApp = request.IsApp ?? false,
            SiteUrl = string.IsNullOrWhiteSpace(request.SiteUrl) ? null : request.SiteUrl.Trim(),
            SoftwareDriveUrl = string.IsNullOrWhiteSpace(request.SoftwareDriveUrl) ? null : request.SoftwareDriveUrl.Trim(),
            ShortDescription = string.IsNullOrWhiteSpace(request.ShortDescription) ? null : request.ShortDescription.Trim(),
            ProductDescription = string.IsNullOrWhiteSpace(request.ProductDescription) ? null : request.ProductDescription.Trim(),
            Features = string.IsNullOrWhiteSpace(request.Features) ? null : request.Features.Trim(),
            Uniformity = string.IsNullOrWhiteSpace(request.Uniformity) ? null : request.Uniformity.Trim(),
            EnhancedPerformance = string.IsNullOrWhiteSpace(request.EnhancedPerformance) ? null : request.EnhancedPerformance.Trim(),
            QualityImprovement = string.IsNullOrWhiteSpace(request.QualityImprovement) ? null : request.QualityImprovement.Trim(),
            Efficiency = string.IsNullOrWhiteSpace(request.Efficiency) ? null : request.Efficiency.Trim(),
            Scope = string.IsNullOrWhiteSpace(request.Scope) ? null : request.Scope.Trim(),
            Whatisit = request.Whatisit.Trim(),
            KeyFeatures = request.KeyFeatures.Trim(),
            Whereisused = request.Whereisused.Trim(),
            YoutubeVideoLink = string.IsNullOrWhiteSpace(request.YoutubeVideoLink) ? null : request.YoutubeVideoLink.Trim(),
            ShippingPrice = request.ShippingPrice,
            GstTax = request.GstTax,
            SensorTypes = NormalizeList(request.SensorTypes),
            InterfaceTypes = NormalizeList(request.InterfaceTypes),
            IsUpcoming = request.IsUpcoming,
            IsAdvertisement = request.IsAdvertisement,
            OfferStartUtc = request.IsAdvertisement ? request.OfferStartUtc : null,
            OfferEndUtc = request.IsAdvertisement ? request.OfferEndUtc : null,
            IsActive = request.IsActive ?? true,
            ShowUserReviews = false,
            ShowUserReviewForm = false
        };

        dbContext.Products.Add(product);
        foreach (var (imageData, index) in productPreviewImageBytesResult.Values.Select((value, index) => (value, index)))
        {
            dbContext.ProductImages.Add(new ProductImage
            {
                Product = product,
                ImageData = imageData,
                SortOrder = index + 1,
                IsActive = true
            });
        }
        await dbContext.SaveChangesAsync();

        var created = await dbContext.Products
            .AsNoTracking()
            .Include(p => p.ProductCategory)
            .Include(p => p.ProductPlans)
            .Include(p => p.ProductImages)
            .FirstAsync(p => p.ProductId == product.ProductId);

        return CreatedAtAction(nameof(GetById), new { id = created.ProductId }, created.ToDto());
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, UpsertProductRequest request)
    {
        if (!ValidOffer(request, out var offerError)) return BadRequest(offerError);
        var categoryExists = await dbContext.ProductCategories
            .AsNoTracking()
            .AnyAsync(c => c.ProductCategoryId == request.ProductCategoryId);
        if (!categoryExists)
        {
            return BadRequest("Invalid product category.");
        }

        var product = await dbContext.Products
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        var logoBytesResult = TryDecodeBase64(request.LogoFileNameBase64);
        if (!logoBytesResult.Success)
        {
            return BadRequest("Invalid product logo format.");
        }

        var productPdfBytesResult = TryDecodeBase64(request.ProductPdfBase64);
        if (!productPdfBytesResult.Success)
        {
            return BadRequest("Invalid product PDF format.");
        }
        var productPreviewImageBytesResult = TryDecodeBase64List(request.ProductPreviewImagesBase64);
        if (!productPreviewImageBytesResult.Success)
        {
            return BadRequest("Invalid product preview image format.");
        }

        product.Title = request.Title.Trim();
        product.ProductCategoryId = request.ProductCategoryId;
        product.SubcategoryId = request.SubcategoryId;
        product.LogoFileName = logoBytesResult.Value;
        product.ProductPdf = productPdfBytesResult.Value;
        product.IsApp = request.IsApp ?? product.IsApp ?? false;
        product.SiteUrl = string.IsNullOrWhiteSpace(request.SiteUrl) ? null : request.SiteUrl.Trim();
        product.SoftwareDriveUrl = string.IsNullOrWhiteSpace(request.SoftwareDriveUrl) ? null : request.SoftwareDriveUrl.Trim();
        product.ShortDescription = string.IsNullOrWhiteSpace(request.ShortDescription) ? null : request.ShortDescription.Trim();
        product.ProductDescription = string.IsNullOrWhiteSpace(request.ProductDescription) ? null : request.ProductDescription.Trim();
        product.Features = string.IsNullOrWhiteSpace(request.Features) ? null : request.Features.Trim();
        product.Uniformity = string.IsNullOrWhiteSpace(request.Uniformity) ? null : request.Uniformity.Trim();
        product.EnhancedPerformance = string.IsNullOrWhiteSpace(request.EnhancedPerformance) ? null : request.EnhancedPerformance.Trim();
        product.QualityImprovement = string.IsNullOrWhiteSpace(request.QualityImprovement) ? null : request.QualityImprovement.Trim();
        product.Efficiency = string.IsNullOrWhiteSpace(request.Efficiency) ? null : request.Efficiency.Trim();
        product.Scope = string.IsNullOrWhiteSpace(request.Scope) ? null : request.Scope.Trim();
        product.Whatisit = request.Whatisit.Trim();
        product.KeyFeatures = request.KeyFeatures.Trim();
        product.Whereisused = request.Whereisused.Trim();
        product.YoutubeVideoLink = string.IsNullOrWhiteSpace(request.YoutubeVideoLink) ? null : request.YoutubeVideoLink.Trim();
        product.ShippingPrice = request.ShippingPrice;
        product.GstTax = request.GstTax;
        product.SensorTypes = NormalizeList(request.SensorTypes);
        product.InterfaceTypes = NormalizeList(request.InterfaceTypes);
        product.IsUpcoming = request.IsUpcoming;
        product.IsAdvertisement = request.IsAdvertisement;
        product.OfferStartUtc = request.IsAdvertisement ? request.OfferStartUtc : null;
        product.OfferEndUtc = request.IsAdvertisement ? request.OfferEndUtc : null;
        product.IsActive = request.IsActive ?? true;
        product.ProductImages.Clear();
        foreach (var (imageData, index) in productPreviewImageBytesResult.Values.Select((value, index) => (value, index)))
        {
            product.ProductImages.Add(new ProductImage
            {
                ProductId = product.ProductId,
                ImageData = imageData,
                SortOrder = index + 1,
                IsActive = true
            });
        }

        await dbContext.SaveChangesAsync();

        var updated = await dbContext.Products
            .AsNoTracking()
            .Include(p => p.ProductCategory)
            .Include(p => p.ProductPlans)
            .Include(p => p.ProductImages)
            .FirstAsync(p => p.ProductId == product.ProductId);

        return Ok(updated.ToDto());
    }

    private static bool ValidOffer(UpsertProductRequest request, out string error)
    {
        error = string.Empty;
        if (!request.IsAdvertisement) return true;
        if (!request.OfferStartUtc.HasValue || !request.OfferEndUtc.HasValue)
        {
            error = "Advertisement offer start and end times are required.";
            return false;
        }
        if (request.OfferStartUtc.Value.Kind != DateTimeKind.Utc || request.OfferEndUtc.Value.Kind != DateTimeKind.Utc || request.OfferEndUtc <= request.OfferStartUtc)
        {
            error = "Advertisement offer times must be UTC and the end must be after the start.";
            return false;
        }
        return true;
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await dbContext.Products.FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        dbContext.Products.Remove(product);
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("{id:int}/home-banner")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetHomeBanner(int id, [FromQuery] bool enabled)
    {
        var product = await dbContext.Products.FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        product.IsHomeBanner = enabled;
        await dbContext.SaveChangesAsync();

        return Ok(product.ToDto());
    }

    [HttpPut("{id:int}/small-banner")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetSmallBanner(int id, [FromQuery] bool enabled)
    {
        var product = await dbContext.Products.FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        product.IsSmallBanner = enabled;
        await dbContext.SaveChangesAsync();

        return Ok(product.ToDto());
    }

    [HttpPut("{id:int}/user-reviews")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetUserReviewsVisibility(int id, [FromQuery] bool enabled)
    {
        var product = await dbContext.Products.FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        product.ShowUserReviews = enabled;
        await dbContext.SaveChangesAsync();

        return Ok(product.ToDto());
    }

    [HttpPut("{id:int}/user-review-form")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetUserReviewFormVisibility(int id, [FromQuery] bool enabled)
    {
        var product = await dbContext.Products.FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        product.ShowUserReviewForm = enabled;
        await dbContext.SaveChangesAsync();

        return Ok(product.ToDto());
    }

    private static (bool Success, byte[]? Value) TryDecodeBase64(string? base64)
    {
        if (string.IsNullOrWhiteSpace(base64))
        {
            return (true, null);
        }

        var value = base64.Trim();
        var commaIndex = value.IndexOf(',');
        if (commaIndex >= 0)
        {
            value = value[(commaIndex + 1)..];
        }

        try
        {
            return (true, Convert.FromBase64String(value));
        }
        catch (FormatException)
        {
            return (false, null);
        }
    }

    private static (bool Success, List<byte[]> Values) TryDecodeBase64List(IEnumerable<string>? values)
    {
        var result = new List<byte[]>();
        if (values is null)
        {
            return (true, result);
        }

        foreach (var value in values)
        {
            var decode = TryDecodeBase64(value);
            if (!decode.Success)
            {
                return (false, new List<byte[]>());
            }

            if (decode.Value is { Length: > 0 })
            {
                result.Add(decode.Value);
            }
        }

        return (true, result);
    }

    private static string[] NormalizeList(IEnumerable<string> values) =>
        values
            .Select(v => v?.Trim() ?? string.Empty)
            .Where(v => !string.IsNullOrWhiteSpace(v))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();
}
