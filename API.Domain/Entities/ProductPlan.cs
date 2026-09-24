namespace API.Models;

public class ProductPlan
{
    public int ProductPlanId { get; set; }
    public int ProductId { get; set; }
    public string PlanType { get; set; } = "Individual";
    public int DurationInMonths { get; set; }
    public int NoOfLicensesAssigned { get; set; } = 1;
    public decimal Price { get; set; }
    public decimal? OfferPrice { get; set; }
    public int? GroupPlanMonth { get; set; }
    public decimal? GroupPlanPrice { get; set; }
    public int? GroupNoOfLicenses { get; set; }
    public bool FreePlan { get; set; }
    public int? FreeMonth { get; set; }
    public string[] PlanPoints { get; set; } = [];
    public bool? IsActive { get; set; } = true;

    public virtual Product Product { get; set; } = null!;
    public virtual ICollection<Subscription> Subscriptions { get; } = new List<Subscription>();
}
