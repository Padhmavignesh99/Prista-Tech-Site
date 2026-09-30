namespace API.Models;

public class OrderItem
{
    public int? ComboOfferId { get; set; }
    public Guid? ComboLinkId { get; set; }
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order? Order { get; set; }
    public int ProductId { get; set; }
    public int? ProductPlanId { get; set; }
    public string? PlanType { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public int? ProductVariantId { get; set; }
    public string ProductTitle { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public ProductKind ProductKind { get; set; } = ProductKind.Physical;
    public decimal DiscountAmount { get; set; }
    public decimal GstRate { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal ShippingAmount { get; set; }
}
