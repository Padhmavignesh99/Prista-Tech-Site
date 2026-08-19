namespace API.Models;

public class Subscription
{
    public long SubscriptionId { get; set; }
    public int TenantId { get; set; }
    public int ProductId { get; set; }
    public int ProductPlanId { get; set; }
    public string? PlanType { get; set; }
    public string? LicenseBundleName { get; set; }
    public long PaymentId { get; set; }
    public string RazorPayPaymentId { get; set; } = null!;
    public int NoOfLicenses { get; set; }
    public int DurationInMonths { get; set; }
    public DateTime StartOn { get; set; }
    public DateTime ExpiredOn { get; set; }
    public bool IsExpired { get; set; }
    // Cancellation stops future renewal only. The paid subscription remains
    // usable until ExpiredOn, matching the common subscription experience.
    public bool CancelAtPeriodEnd { get; set; }
    public DateTime? CancelledOn { get; set; }
    public long CreatedBy { get; set; }
    public bool? IsActive { get; set; } = true;

    public virtual TenantUser CreatedByNavigation { get; set; } = null!;
    public virtual Product Product { get; set; } = null!;
    public virtual ProductPlan ProductPlan { get; set; } = null!;
    public virtual Tenant Tenant { get; set; } = null!;
    public virtual ICollection<UserApplication> UserApplications { get; } = new List<UserApplication>();
    public virtual ICollection<AssignLicense> AssignLicenses { get; } = new List<AssignLicense>();
}
