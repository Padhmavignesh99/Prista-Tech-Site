namespace API.Models;

public class ComboOffer
{
    public int Id { get; set; }
    public int HardwareProductId { get; set; }
    public int SoftwarePlanId { get; set; }
    public decimal HardwarePrice { get; set; }
    public decimal SoftwarePrice { get; set; }
    public decimal? DiscountPercent { get; set; }
    public DateTime OfferStartUtc { get; set; }
    public DateTime OfferEndUtc { get; set; }
    public bool IsActive { get; set; } = true;
}
