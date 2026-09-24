using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public class UpsertProductPlanRequest
{
    public int? ProductPlanId { get; set; }

    public string PlanType { get; set; } = "Individual";

    // Products use duration=0 (one-time price). Software uses duration>=1 (subscription price).
    [Range(0, 120)]
    public int DurationInMonths { get; set; }

    [Range(1, 100000)]
    public int NoOfLicensesAssigned { get; set; } = 1;

    [Range(typeof(decimal), "0", "999999999")]
    public decimal Price { get; set; }

    [Range(typeof(decimal), "0", "999999999")]
    public decimal? OfferPrice { get; set; }

    [Range(1, 120)]
    public int? GroupPlanMonth { get; set; }

    [Range(typeof(decimal), "0", "999999999")]
    public decimal? GroupPlanPrice { get; set; }

    [Range(1, 100000)]
    public int? GroupNoOfLicenses { get; set; }

    public bool FreePlan { get; set; }

    [Range(1, 120)]
    public int? FreeMonth { get; set; }

    public List<string> PlanPoints { get; set; } = [];

    public bool? IsActive { get; set; } = true;
}
