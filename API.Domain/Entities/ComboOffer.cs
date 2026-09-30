namespace API.Models;

public class ComboOffer
{
    public int Id { get; set; }
    public int HardwareProductId { get; set; }
    public int SoftwarePlanId { get; set; }
    public decimal DiscountPercent { get; set; }
    public bool IsActive { get; set; } = true;
}
