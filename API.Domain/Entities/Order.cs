namespace API.Models;

public enum OrderStatus
{
    Pending = 1,
    Confirmed = 2,
    Shipped = 3,
    Delivered = 4,
    Cancelled = 5,
    Returned = 6
}

public enum PaymentStatus
{
    Unpaid = 1,
    Paid = 2,
    Failed = 3,
    Refunded = 4
}

public class Order
{
    public int Id { get; set; }
    public long UserId { get; set; }
    public TenantUser? User { get; set; }
    public string ShippingAddress { get; set; } = string.Empty;
    public decimal SubtotalAmount { get; set; }
    public decimal ShippingPrice { get; set; }
    public decimal DiscountPrice { get; set; }
    public decimal TotalAmount { get; set; }
    public OrderStatus Status { get; set; } = OrderStatus.Pending;
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Unpaid;
    public string? RazorpayOrderId { get; set; }
    public string? RazorpayPaymentId { get; set; }
    public DateTime? OrderConfirmationEmailSentAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public Guid? CheckoutQuoteId { get; set; }
    public CheckoutQuote? CheckoutQuote { get; set; }
    public string? IdempotencyKey { get; set; }
    public List<OrderItem> Items { get; set; } = [];
    public List<Shipment> Shipments { get; set; } = [];
}
