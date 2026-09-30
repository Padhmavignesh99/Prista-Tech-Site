using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public sealed class CreateCheckoutQuoteRequest
{
    [Required, MinLength(1), MaxLength(50)]
    public List<CreateCheckoutQuoteItemRequest> Items { get; set; } = [];
    public int? ShippingAddressId { get; set; }
    [StringLength(80)] public string? CouponCode { get; set; }
}

public sealed class CreateCheckoutQuoteItemRequest
{
    public int? ComboOfferId { get; set; }
    public Guid? ComboLinkId { get; set; }
    [Range(1, int.MaxValue)] public int ProductId { get; set; }
    public int? ProductVariantId { get; set; }
    public int? ProductPlanId { get; set; }
    public bool IsGroupPlan { get; set; }
    [Range(1, 100)] public int Quantity { get; set; }
}

public sealed record CheckoutQuoteItemDto(
    int ProductId,
    int? ProductVariantId,
    int? ProductPlanId,
    string ProductTitle,
    string Sku,
    string ProductKind,
    int Quantity,
    decimal UnitPrice,
    decimal DiscountAmount,
    decimal GstRate,
    decimal TaxAmount,
    decimal ShippingAmount,
    decimal LineTotal);

public sealed record CheckoutQuoteDto(
    Guid QuoteId,
    string Currency,
    DateTime ExpiresAtUtc,
    decimal SubtotalAmount,
    decimal DiscountAmount,
    decimal TaxAmount,
    decimal ShippingAmount,
    decimal TotalAmount,
    string? CouponCode,
    IReadOnlyList<CheckoutQuoteItemDto> Items);

public sealed class CreateV2OrderRequest
{
    public Guid QuoteId { get; set; }
}

public sealed record V2OrderCreatedDto(int OrderId, Guid QuoteId, decimal TotalAmount, string Currency, string Status);

public sealed record CatalogVariantDto(
    int VariantId,
    string Sku,
    string Slug,
    string Kind,
    decimal Price,
    decimal GstRate,
    bool InStock,
    int? AvailableQuantity,
    IReadOnlyDictionary<string, object?> Specifications);

public sealed record CatalogProductDto(
    int ProductId,
    string Title,
    string Category,
    string? ShortDescription,
    IReadOnlyList<string> SensorTypes,
    IReadOnlyList<string> InterfaceTypes,
    IReadOnlyList<CatalogVariantDto> Variants);

public sealed record CatalogPageDto(IReadOnlyList<CatalogProductDto> Items, string? NextCursor);

public sealed class CommerceEventRequest
{
    public Guid EventId { get; set; }
    [Required, StringLength(80)] public string EventType { get; set; } = string.Empty;
    [StringLength(80)] public string? SessionId { get; set; }
    public int? ProductId { get; set; }
    public DateTime OccurredAtUtc { get; set; }
    public Dictionary<string, object?> Properties { get; set; } = [];
}

public sealed class UpsertShipmentRequest
{
    [Required, StringLength(120)] public string Carrier { get; set; } = string.Empty;
    [Required, StringLength(160)] public string TrackingNumber { get; set; } = string.Empty;
    [Required, StringLength(30)] public string Status { get; set; } = string.Empty;
    [StringLength(160)] public string? Location { get; set; }
    [StringLength(500)] public string? Message { get; set; }
    public DateTime? OccurredAtUtc { get; set; }
}

public sealed record ShipmentEventDto(string Status, string? Location, string Message, DateTime OccurredAtUtc);
public sealed record ShipmentDto(long ShipmentId, string Carrier, string TrackingNumber, string Status, DateTime? DispatchedAtUtc, DateTime? DeliveredAtUtc, IReadOnlyList<ShipmentEventDto> Events);

public sealed class AdjustInventoryRequest
{
    [Range(-1000000, 1000000)] public int QuantityDelta { get; set; }
    [Required, StringLength(40)] public string Reason { get; set; } = string.Empty;
    [StringLength(100)] public string? Reference { get; set; }
}

public sealed class UpsertPromotionRequest
{
    [Required, StringLength(80)] public string Code { get; set; } = string.Empty;
    [Required, StringLength(160)] public string Name { get; set; } = string.Empty;
    [Required, RegularExpression("percentage|fixed")] public string DiscountType { get; set; } = "percentage";
    [Range(0.01, 10000000)] public decimal DiscountValue { get; set; }
    [Range(0, 10000000)] public decimal MinimumOrderAmount { get; set; }
    [Range(0.01, 10000000)] public decimal? MaximumDiscountAmount { get; set; }
    public int? ProductId { get; set; }
    public int? ProductCategoryId { get; set; }
    [Range(1, int.MaxValue)] public int? GlobalUsageLimit { get; set; }
    [Range(1, 10000)] public int PerCustomerUsageLimit { get; set; } = 1;
    public DateTime StartsAtUtc { get; set; }
    public DateTime EndsAtUtc { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class CreateRefundRequest
{
    [Range(0.01, 10000000)] public decimal Amount { get; set; }
    [Required, StringLength(500)] public string Reason { get; set; } = string.Empty;
}
