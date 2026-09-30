using System.ComponentModel.DataAnnotations;

namespace API.Models;

public enum ProductKind
{
    Physical = 1,
    Software = 2
}

public enum CheckoutQuoteStatus
{
    Active = 1,
    Consumed = 2,
    Expired = 3,
    Cancelled = 4
}

public enum InventoryReservationStatus
{
    Active = 1,
    Committed = 2,
    Released = 3
}

public enum ShipmentStatus
{
    Pending = 1,
    ReadyToShip = 2,
    Shipped = 3,
    InTransit = 4,
    Delivered = 5,
    DeliveryFailed = 6,
    Returned = 7,
    Cancelled = 8
}

public class ProductVariant
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    [MaxLength(80)] public string Sku { get; set; } = string.Empty;
    [MaxLength(180)] public string Slug { get; set; } = string.Empty;
    public ProductKind Kind { get; set; }
    public decimal Price { get; set; }
    public decimal GstRate { get; set; }
    [MaxLength(80)] public string TaxCategory { get; set; } = "standard";
    public decimal WeightKg { get; set; }
    public decimal LengthCm { get; set; }
    public decimal WidthCm { get; set; }
    public decimal HeightCm { get; set; }
    public bool TrackInventory { get; set; }
    public bool IsActive { get; set; } = true;
    public string SpecificationsJson { get; set; } = "{}";
    public InventoryItem? Inventory { get; set; }
}

public class InventoryItem
{
    public int Id { get; set; }
    public int ProductVariantId { get; set; }
    public ProductVariant ProductVariant { get; set; } = null!;
    public int OnHand { get; set; }
    public int ReorderThreshold { get; set; }
    public byte[] RowVersion { get; set; } = [];
    public ICollection<InventoryReservation> Reservations { get; } = new List<InventoryReservation>();
}

public class StockMovement
{
    public long Id { get; set; }
    public int InventoryItemId { get; set; }
    public InventoryItem InventoryItem { get; set; } = null!;
    public int QuantityDelta { get; set; }
    [MaxLength(40)] public string Reason { get; set; } = string.Empty;
    [MaxLength(100)] public string? Reference { get; set; }
    public long? ActorUserId { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class CheckoutQuote
{
    public Guid Id { get; set; }
    public long UserId { get; set; }
    public TenantUser User { get; set; } = null!;
    public CheckoutQuoteStatus Status { get; set; } = CheckoutQuoteStatus.Active;
    public string ShippingAddressSnapshot { get; set; } = string.Empty;
    [MaxLength(40)] public string Currency { get; set; } = "INR";
    [MaxLength(80)] public string? CouponCode { get; set; }
    public decimal SubtotalAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal ShippingAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAtUtc { get; set; }
    public DateTime? ConsumedAtUtc { get; set; }
    public ICollection<CheckoutQuoteItem> Items { get; } = new List<CheckoutQuoteItem>();
    public ICollection<InventoryReservation> Reservations { get; } = new List<InventoryReservation>();
}

public class CheckoutQuoteItem
{
    public int? ComboOfferId { get; set; }
    public Guid? ComboLinkId { get; set; }
    public long Id { get; set; }
    public Guid CheckoutQuoteId { get; set; }
    public CheckoutQuote CheckoutQuote { get; set; } = null!;
    public int ProductId { get; set; }
    public int? ProductVariantId { get; set; }
    public int? ProductPlanId { get; set; }
    public int Quantity { get; set; }
    [MaxLength(180)] public string ProductTitle { get; set; } = string.Empty;
    [MaxLength(80)] public string Sku { get; set; } = string.Empty;
    public ProductKind ProductKind { get; set; }
    [MaxLength(40)] public string PlanType { get; set; } = "Individual Plan";
    public decimal UnitPrice { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal GstRate { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal ShippingAmount { get; set; }
    public decimal LineTotal { get; set; }
}

public class InventoryReservation
{
    public long Id { get; set; }
    public int InventoryItemId { get; set; }
    public InventoryItem InventoryItem { get; set; } = null!;
    public Guid CheckoutQuoteId { get; set; }
    public CheckoutQuote CheckoutQuote { get; set; } = null!;
    public int Quantity { get; set; }
    public InventoryReservationStatus Status { get; set; } = InventoryReservationStatus.Active;
    public DateTime ExpiresAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class Promotion
{
    public int Id { get; set; }
    [MaxLength(80)] public string Code { get; set; } = string.Empty;
    [MaxLength(160)] public string Name { get; set; } = string.Empty;
    [MaxLength(20)] public string DiscountType { get; set; } = "percentage";
    public decimal DiscountValue { get; set; }
    public decimal MinimumOrderAmount { get; set; }
    public decimal? MaximumDiscountAmount { get; set; }
    public int? ProductId { get; set; }
    public int? ProductCategoryId { get; set; }
    public int? GlobalUsageLimit { get; set; }
    public int PerCustomerUsageLimit { get; set; } = 1;
    public DateTime StartsAtUtc { get; set; }
    public DateTime EndsAtUtc { get; set; }
    public bool IsActive { get; set; } = true;
    public ICollection<PromotionRedemption> Redemptions { get; } = new List<PromotionRedemption>();
}

public class PromotionRedemption
{
    public long Id { get; set; }
    public int PromotionId { get; set; }
    public Promotion Promotion { get; set; } = null!;
    public long UserId { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public decimal DiscountAmount { get; set; }
    public DateTime RedeemedAtUtc { get; set; } = DateTime.UtcNow;
}

public class PaymentAttempt
{
    public long Id { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    [MaxLength(40)] public string Provider { get; set; } = "Razorpay";
    [MaxLength(100)] public string? ProviderOrderId { get; set; }
    [MaxLength(100)] public string? ProviderPaymentId { get; set; }
    [MaxLength(40)] public string Status { get; set; } = "created";
    public decimal Amount { get; set; }
    [MaxLength(8)] public string Currency { get; set; } = "INR";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class WebhookReceipt
{
    public long Id { get; set; }
    [MaxLength(40)] public string Provider { get; set; } = "Razorpay";
    [MaxLength(128)] public string EventKey { get; set; } = string.Empty;
    [MaxLength(80)] public string EventType { get; set; } = string.Empty;
    public DateTime ReceivedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? ProcessedAtUtc { get; set; }
    [MaxLength(1000)] public string? Failure { get; set; }
}

public class CommerceRefund
{
    public long Id { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    [MaxLength(100)] public string? ProviderRefundId { get; set; }
    public decimal Amount { get; set; }
    [MaxLength(40)] public string Status { get; set; } = "requested";
    [MaxLength(500)] public string Reason { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class OutboxMessage
{
    public long Id { get; set; }
    [MaxLength(120)] public string Type { get; set; } = string.Empty;
    [MaxLength(120)] public string AggregateId { get; set; } = string.Empty;
    public string PayloadJson { get; set; } = "{}";
    public DateTime OccurredAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? ProcessedAtUtc { get; set; }
    public int AttemptCount { get; set; }
    [MaxLength(1000)] public string? LastError { get; set; }
}

public class Shipment
{
    public long Id { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    [MaxLength(120)] public string Carrier { get; set; } = string.Empty;
    [MaxLength(160)] public string TrackingNumber { get; set; } = string.Empty;
    public ShipmentStatus Status { get; set; } = ShipmentStatus.Pending;
    public DateTime? DispatchedAtUtc { get; set; }
    public DateTime? DeliveredAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public ICollection<ShipmentEvent> Events { get; } = new List<ShipmentEvent>();
}

public class ShipmentEvent
{
    public long Id { get; set; }
    public long ShipmentId { get; set; }
    public Shipment Shipment { get; set; } = null!;
    public ShipmentStatus Status { get; set; }
    [MaxLength(160)] public string? Location { get; set; }
    [MaxLength(500)] public string Message { get; set; } = string.Empty;
    public DateTime OccurredAtUtc { get; set; } = DateTime.UtcNow;
}

public class CommerceAnalyticsEvent
{
    public long Id { get; set; }
    public Guid EventId { get; set; }
    public long? UserId { get; set; }
    [MaxLength(80)] public string EventType { get; set; } = string.Empty;
    [MaxLength(80)] public string? SessionId { get; set; }
    public int? ProductId { get; set; }
    public string PropertiesJson { get; set; } = "{}";
    public DateTime OccurredAtUtc { get; set; }
    public DateTime ReceivedAtUtc { get; set; } = DateTime.UtcNow;
}
