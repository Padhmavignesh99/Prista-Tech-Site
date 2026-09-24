namespace API.Models;

public class ProductGroupPlan
{
    public int ProductGroupPlanId { get; set; }
    public int ProductId { get; set; }
    public int DurationInMonths { get; set; }
    public int NoOfLicenses { get; set; }
    public decimal Price { get; set; }
    public decimal? OfferPrice { get; set; }
    public bool FreePlan { get; set; }
    public int? FreeMonth { get; set; }
    public string[] PlanPoints { get; set; } = [];
    public bool? IsActive { get; set; } = true;
    public virtual Product Product { get; set; } = null!;
}
