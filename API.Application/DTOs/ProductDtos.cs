using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace API.DTOs;

public record ProductCategoryResponseDto(
    int ProductCategoryId,
    string Title,
    string Type,
    int? SubcategoryId,
    string? WhatWeOffer,
    IReadOnlyList<string> WatchVideoLinks,
    IReadOnlyList<string> DownloadFiles,
    IReadOnlyList<string> SoftwareFiles,
    IReadOnlyList<string> Tools,
    string? ImageBase64,
    bool? IsActive
);

public record ProductSubcategoryResponseDto(
    int ProductSubcategoryId,
    string Title,
    int ProductCategoryId,
    string ProductCategoryName,
    bool? IsActive
);

public record ProductResponseDto(
    int ProductId,
    string Title,
    int ProductCategoryId,
    string ProductCategoryName,
    int? SubcategoryId,
    string? LogoFileNameBase64,
    IReadOnlyList<string> ProductPreviewImagesBase64,
    string? ProductPdfBase64,
    bool? IsApp,
    string? SiteUrl,
    string? SoftwareDriveUrl,
    string? ShortDescription,
    string? ProductDescription,
    string? Features,
    string? Uniformity,
    string? EnhancedPerformance,
    string? QualityImprovement,
    string? Efficiency,
    string? Scope,
    string Whatisit,
    string KeyFeatures,
    string Whereisused,
    string? YoutubeVideoLink,
    decimal ShippingPrice,
    decimal DiscountPrice,
    decimal GstTax,
    decimal Price,
    IReadOnlyList<string> SensorTypes,
    IReadOnlyList<string> InterfaceTypes,
    bool IsHomeBanner,
    bool IsSmallBanner,
    bool IsAdvertisement,
    DateTime? OfferStartUtc,
    DateTime? OfferEndUtc,
    bool IsOfferActive,
    bool ShowUserReviews,
    bool ShowUserReviewForm,
    bool IsUpcoming,
    bool? IsActive,
    IReadOnlyList<ProductPlanResponseDto> ProductPlans,
    string? LogoUrl = null,
    IReadOnlyList<string>? ProductPreviewImageUrls = null
);

public class UpsertProductRequest
{
    [Required, StringLength(160, MinimumLength = 2)]
    public string Title { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int ProductCategoryId { get; set; }

    public int? SubcategoryId { get; set; }

    public string? LogoFileNameBase64 { get; set; }
    public List<string> ProductPreviewImagesBase64 { get; set; } = [];

    public string? ProductPdfBase64 { get; set; }

    public bool? IsApp { get; set; }

    [StringLength(500)]
    public string? SiteUrl { get; set; }

    [StringLength(1000)]
    public string? SoftwareDriveUrl { get; set; }

    [StringLength(600)]
    public string? ShortDescription { get; set; }

    [StringLength(4000)]
    public string? ProductDescription { get; set; }

    [StringLength(4000)]
    public string? Features { get; set; }

    [StringLength(2000)]
    public string? Uniformity { get; set; }

    [StringLength(2000)]
    public string? EnhancedPerformance { get; set; }

    [StringLength(2000)]
    public string? QualityImprovement { get; set; }

    [StringLength(2000)]
    public string? Efficiency { get; set; }

    [StringLength(2000)]
    public string? Scope { get; set; }

    [Required, StringLength(2000, MinimumLength = 3)]
    public string Whatisit { get; set; } = string.Empty;

    [Required, StringLength(4000, MinimumLength = 3)]
    public string KeyFeatures { get; set; } = string.Empty;

    [Required, StringLength(2000, MinimumLength = 3)]
    public string Whereisused { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? YoutubeVideoLink { get; set; }

    [Range(typeof(decimal), "0", "999999999")]
    public decimal ShippingPrice { get; set; }

    [Range(typeof(decimal), "0", "100")]
    public decimal GstTax { get; set; }

    public List<string> SensorTypes { get; set; } = [];

    public List<string> InterfaceTypes { get; set; } = [];

    public bool IsUpcoming { get; set; }

    public bool IsAdvertisement { get; set; }

    public DateTime? OfferStartUtc { get; set; }

    public DateTime? OfferEndUtc { get; set; }

    public bool? IsActive { get; set; } = true;

}

public class UpsertProductCategoryRequest
{
    [Required, StringLength(120, MinimumLength = 2)]
    public string Title { get; set; } = string.Empty;

    [StringLength(20)]
    public string? Type { get; set; }

    // Backward-compatible alias for clients still sending `categoryType`.
    [JsonPropertyName("categoryType")]
    [StringLength(20)]
    public string? CategoryType
    {
        get => Type;
        set => Type = value;
    }

    public int? SubcategoryId { get; set; }

    [StringLength(4000)]
    public string? WhatWeOffer { get; set; }

    public List<string> WatchVideoLinks { get; set; } = [];

    public List<string> DownloadFiles { get; set; } = [];

    public List<string> SoftwareFiles { get; set; } = [];

    public List<string> Tools { get; set; } = [];

    public string? ImageBase64 { get; set; }

    public bool? IsActive { get; set; } = true;
}

public class UpsertProductSubcategoryRequest
{
    [Required, StringLength(120, MinimumLength = 2)]
    public string Title { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int ProductCategoryId { get; set; }

    public bool? IsActive { get; set; } = true;
}

public record ProductReviewResponseDto(
    int ProductReviewId,
    int ProductId,
    string Reviewer,
    int Rating,
    string Reason,
    DateTime CreatedAtUtc
);

public class CreateProductReviewRequest
{
    [Required, StringLength(160, MinimumLength = 2)]
    public string Reviewer { get; set; } = string.Empty;

    [Range(1, 5)]
    public int Rating { get; set; }

    [Required, StringLength(800, MinimumLength = 5)]
    public string Reason { get; set; } = string.Empty;
}
