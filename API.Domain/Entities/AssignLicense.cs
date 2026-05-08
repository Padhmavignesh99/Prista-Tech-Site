namespace API.Models;

public class AssignLicense
{
    public long AssignLicenseId { get; set; }
    public long EmpId { get; set; }
    public long SubscriptionId { get; set; }
    public bool? IsActive { get; set; } = true;
    public DateTime AssignedOn { get; set; } = DateTime.UtcNow;

    public virtual Employee Employee { get; set; } = null!;
    public virtual Subscription Subscription { get; set; } = null!;
}
