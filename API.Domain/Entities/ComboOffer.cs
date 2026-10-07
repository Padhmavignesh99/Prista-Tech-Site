namespace API.Models;

public class ComboOffer
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    // Kept as primary-component snapshots for backwards compatibility with older clients.
    public int HardwareProductId { get; set; }
    public int SoftwarePlanId { get; set; }
    public decimal HardwarePrice { get; set; }
    public decimal SoftwarePrice { get; set; }
    public decimal? DiscountPercent { get; set; }
    public DateTime OfferStartUtc { get; set; }
    public DateTime OfferEndUtc { get; set; }
    public bool IsActive { get; set; } = true;
    public ICollection<ComboOfferHardwareItem> HardwareItems { get; set; } = new List<ComboOfferHardwareItem>();
    public ICollection<ComboOfferSoftwareItem> SoftwareItems { get; set; } = new List<ComboOfferSoftwareItem>();
}

public class ComboOfferHardwareItem
{
    public int Id { get; set; }
    public int ComboOfferId { get; set; }
    public int ProductId { get; set; }
    public decimal Price { get; set; }
    public ComboOffer ComboOffer { get; set; } = null!;
    public Product Product { get; set; } = null!;
}

public class ComboOfferSoftwareItem
{
    public int Id { get; set; }
    public int ComboOfferId { get; set; }
    public int ProductPlanId { get; set; }
    public decimal Price { get; set; }
    public ComboOffer ComboOffer { get; set; } = null!;
    public ProductPlan ProductPlan { get; set; } = null!;
}
