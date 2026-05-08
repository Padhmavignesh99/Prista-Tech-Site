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
                ? query.Where(p => p.IsApp == true || p.ProductCategory.Type == "Software")
                : query.Where(p => p.IsApp != true && p.ProductCategory.Type != "Software");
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
                p.LogoFileName,
                p.SmallBannerImage,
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
                p.ShowUserReviews,
                p.ShowUserReviewForm,
                p.IsUpcoming,
                p.IsActive,
                AppDisplayPrice = p.ProductPlans
                    .Where(pl => pl.IsActive != false && pl.DurationInMonths > 0)
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.Price)
                    .FirstOrDefault(),
                AppDisplayDiscount = p.ProductPlans
                    .Where(pl => pl.IsActive != false && pl.DurationInMonths > 0)
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.Discount ?? 0m)
                    .FirstOrDefault(),
                ProductDurationZeroPrice = p.ProductPlans
                    .Where(pl => pl.IsActive != false && pl.DurationInMonths == 0)
                    .OrderBy(pl => pl.ProductPlanId)
                    .Select(pl => pl.Price)
                    .FirstOrDefault(),
                ProductDurationZeroDiscount = p.ProductPlans
                    .Where(pl => pl.IsActive != false && pl.DurationInMonths == 0)
                    .OrderBy(pl => pl.ProductPlanId)
                    .Select(pl => pl.Discount ?? 0m)
                    .FirstOrDefault(),
                ProductFallbackPrice = p.ProductPlans
                    .Where(pl => pl.IsActive != false)
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.Price)
                    .FirstOrDefault(),
                ProductFallbackDiscount = p.ProductPlans
                    .Where(pl => pl.IsActive != false)
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.Discount ?? 0m)
                    .FirstOrDefault()
            })
            .ToListAsync();

        var result = products.Select(p =>
        {
            var isSoftware = p.IsApp == true;
            var price = isSoftware
                ? p.AppDisplayPrice
                : (p.ProductDurationZeroPrice > 0 ? p.ProductDurationZeroPrice : p.ProductFallbackPrice);
            var discount = isSoftware
                ? p.AppDisplayDiscount
                : (p.ProductDurationZeroPrice > 0 ? p.ProductDurationZeroDiscount : p.ProductFallbackDiscount);

            return new ProductResponseDto(
                p.ProductId,
                p.Title,
                p.ProductCategoryId,
                p.ProductCategoryName ?? string.Empty,
                p.SubcategoryId,
                p.LogoFileName is null ? null : Convert.ToBase64String(p.LogoFileName),
                p.SmallBannerImage is null ? null : Convert.ToBase64String(p.SmallBannerImage),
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
                discount,
                p.GstTax,
                price,
                p.SensorTypes,
                p.InterfaceTypes,
                p.IsHomeBanner,
                p.IsSmallBanner,
                p.ShowUserReviews,
                p.ShowUserReviewForm,
                p.IsUpcoming,
                p.IsActive,
                Array.Empty<ProductImageResponseDto>()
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
            .Include(p => p.ProductImages)
            .Include(p => p.ProductPlans)
            .FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        if (!canViewInactive && product.IsActive != true)
        {
            return NotFound();
        }

        return Ok(product.ToDto());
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
        var creatingApp = request.IsApp == true;
        if (!creatingApp && (request.ProductImageBase64 is null || request.ProductImageBase64.Count < 3))
        {
            return BadRequest("At least 3 product preview images are required.");
        }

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

        var productImageBytes = new List<byte[]>();
        if (!creatingApp && request.ProductImageBase64 is not null)
        {
            foreach (var image in request.ProductImageBase64)
            {
                var imageResult = TryDecodeBase64(image);
                if (!imageResult.Success || imageResult.Value is null)
                {
                    return BadRequest("One or more product preview images are invalid.");
                }

                productImageBytes.Add(imageResult.Value);
            }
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
            IsActive = request.IsActive ?? true,
            ShowUserReviews = true,
            ShowUserReviewForm = true
        };

        foreach (var imageBytes in productImageBytes)
        {
            product.ProductImages.Add(new ProductImage { FileName = imageBytes });
        }

        dbContext.Products.Add(product);
        await dbContext.SaveChangesAsync();

        var created = await dbContext.Products
            .AsNoTracking()
            .Include(p => p.ProductCategory)
            .Include(p => p.ProductImages)
            .Include(p => p.ProductPlans)
            .FirstAsync(p => p.ProductId == product.ProductId);

        return CreatedAtAction(nameof(GetById), new { id = created.ProductId }, created.ToDto());
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, UpsertProductRequest request)
    {
        var updatingApp = request.IsApp == true;
        if (!updatingApp && (request.ProductImageBase64 is null || request.ProductImageBase64.Count < 3))
        {
            return BadRequest("At least 3 product preview images are required.");
        }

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

        var productImageBytes = new List<byte[]>();
        if (!updatingApp && request.ProductImageBase64 is not null)
        {
            foreach (var image in request.ProductImageBase64)
            {
                var imageResult = TryDecodeBase64(image);
                if (!imageResult.Success || imageResult.Value is null)
                {
                    return BadRequest("One or more product preview images are invalid.");
                }

                productImageBytes.Add(imageResult.Value);
            }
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
        product.IsActive = request.IsActive ?? true;

        if (!updatingApp)
        {
            product.ProductImages.Clear();
            foreach (var imageBytes in productImageBytes)
            {
                product.ProductImages.Add(new ProductImage { FileName = imageBytes });
            }
        }

        await dbContext.SaveChangesAsync();

        var updated = await dbContext.Products
            .AsNoTracking()
            .Include(p => p.ProductCategory)
            .Include(p => p.ProductImages)
            .Include(p => p.ProductPlans)
            .FirstAsync(p => p.ProductId == product.ProductId);

        return Ok(updated.ToDto());
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await dbContext.Products
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.ProductId == id);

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
        var product = await dbContext.Products
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.ProductId == id);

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
        var product = await dbContext.Products
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.ProductId == id);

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
        var product = await dbContext.Products
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.ProductId == id);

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
        var product = await dbContext.Products
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        product.ShowUserReviewForm = enabled;
        await dbContext.SaveChangesAsync();

        return Ok(product.ToDto());
    }

    [HttpPut("{id:int}/small-banner/image")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetSmallBannerImage(int id, UpdateSmallBannerImageRequest request)
    {
        var product = await dbContext.Products
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.ProductId == id);

        if (product is null)
        {
            return NotFound();
        }

        var imageBytesResult = TryDecodeBase64(request.SmallBannerImageBase64);
        if (!imageBytesResult.Success)
        {
            return BadRequest("Invalid small banner image format.");
        }

        product.SmallBannerImage = imageBytesResult.Value;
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

    private static string[] NormalizeList(IEnumerable<string> values) =>
        values
            .Select(v => v?.Trim() ?? string.Empty)
            .Where(v => !string.IsNullOrWhiteSpace(v))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();
}
