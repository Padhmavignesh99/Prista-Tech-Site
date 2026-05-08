namespace API.Models;

public class UserApplication
{
    public int UserApplicationId { get; set; }

    public long UserId { get; set; }
    public TenantUser? User { get; set; }

    public int TenantId { get; set; }
    public Tenant? Tenant { get; set; }

    public int ProductId { get; set; }
    public Product? Product { get; set; }

    public long? SubscriptionId { get; set; }
    public Subscription? Subscription { get; set; }

    public bool IsActive { get; set; } = true;
    public DateTime InstalledAtUtc { get; set; } = DateTime.UtcNow;
}
