namespace API.Models;

public partial class OrganizationGroupMember
{
    public long OrganizationGroupMemberId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long EmpId { get; set; }
    public bool IsAdmin { get; set; }
    public bool IsMuted { get; set; }
    public bool? IsActive { get; set; }
    public long AddedByUserId { get; set; }
    public DateTime AddedOn { get; set; }

    public virtual OrganizationGroup OrganizationGroup { get; set; } = null!;
    public virtual Employee Employee { get; set; } = null!;
    public virtual TenantUser AddedByUser { get; set; } = null!;
}
