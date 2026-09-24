namespace API.Models;

public partial class Product
{
    public int ProductId { get; set; }
    public string Title { get; set; } = null!;
    public int ProductCategoryId { get; set; }
    public int? SubcategoryId { get; set; }
    public byte[]? LogoFileName { get; set; }
    public string? SiteUrl { get; set; }
    public string? SoftwareDriveUrl { get; set; }
    public string? ShortDescription { get; set; }
    public string? ProductDescription { get; set; }
    public string? Features { get; set; }
    public string? Uniformity { get; set; }
    public string? EnhancedPerformance { get; set; }
    public string? QualityImprovement { get; set; }
    public string? Efficiency { get; set; }
    public string? Scope { get; set; }
    public byte[]? ProductPdf { get; set; }
    public string Whatisit { get; set; } = null!;
    public string KeyFeatures { get; set; } = null!;
    public string Whereisused { get; set; } = null!;
    public string? YoutubeVideoLink { get; set; }
    public decimal ShippingPrice { get; set; }
    public decimal GstTax { get; set; }
    public string[] SensorTypes { get; set; } = [];
    public string[] InterfaceTypes { get; set; } = [];
    public bool IsHomeBanner { get; set; }
    public bool IsSmallBanner { get; set; }
    public bool IsUpcoming { get; set; }
    public bool IsAdvertisement { get; set; }
    public DateTime? OfferStartUtc { get; set; }
    public DateTime? OfferEndUtc { get; set; }
    public bool? IsActive { get; set; }
    public bool? IsApp { get; set; }
    public bool ShowUserReviews { get; set; }
    public bool ShowUserReviewForm { get; set; }
    public virtual ProductCategory ProductCategory { get; set; } = null!;
    public virtual ProductSubcategory? Subcategory { get; set; }
    public virtual ICollection<ProductReview> ProductReviews { get; } = new List<ProductReview>();
    public virtual ICollection<ProductPlan> ProductPlans { get; } = new List<ProductPlan>();
    public virtual ICollection<ProductIndividualPlan> ProductIndividualPlans { get; } = new List<ProductIndividualPlan>();
    public virtual ICollection<ProductGroupPlan> ProductGroupPlans { get; } = new List<ProductGroupPlan>();
    public virtual ICollection<ProductImage> ProductImages { get; } = new List<ProductImage>();
    public virtual ICollection<Subscription> Subscriptions { get; } = new List<Subscription>();
    public virtual ICollection<UserApplication> UserApplications { get; } = new List<UserApplication>();
    public virtual ICollection<ProductVariant> Variants { get; } = new List<ProductVariant>();
}
