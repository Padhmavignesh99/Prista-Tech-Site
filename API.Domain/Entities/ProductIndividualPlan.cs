namespace API.Models;

public class ProductIndividualPlan
{
    public int ProductIndividualPlanId { get; set; }
    public int ProductId { get; set; }
    public int DurationInMonths { get; set; }
    public int NoOfLicensesAssigned { get; set; } = 1;
    public decimal Price { get; set; }
    public decimal? OfferPrice { get; set; }
    public bool FreePlan { get; set; }
    public int? FreeMonth { get; set; }
    public string[] PlanPoints { get; set; } = [];
    public bool? IsActive { get; set; } = true;
    public virtual Product Product { get; set; } = null!;
}
