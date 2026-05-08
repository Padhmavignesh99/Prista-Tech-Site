namespace API.Models;

public class Cart
{
    public int Id { get; set; }
    public long UserId { get; set; }
    public TenantUser? User { get; set; }
    public decimal ShippingPrice { get; set; }
    public decimal DiscountPrice { get; set; }
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public List<CartItem> Items { get; set; } = [];
}
