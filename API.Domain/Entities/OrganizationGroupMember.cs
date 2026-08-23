namespace API.Models;

public partial class OrganizationGroupMember
{
    public long OrganizationGroupMemberId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long TenantUserId { get; set; }
    public bool IsAdmin { get; set; }
    public string Role { get; set; } = "member";
    public bool IsExternal { get; set; }
    public bool IsMuted { get; set; }
    public bool? IsActive { get; set; }
    public long AddedByUserId { get; set; }
    public DateTime AddedOn { get; set; }
    public DateTime? ChatHistoryVisibleFromUtc { get; set; }

    public virtual OrganizationGroup OrganizationGroup { get; set; } = null!;
    public virtual TenantUser TenantUser { get; set; } = null!;
    public virtual TenantUser AddedByUser { get; set; } = null!;
}
