namespace API.Models;

public partial class OrganizationGroup
{
    public int OrganizationGroupId { get; set; }
    public int TenantId { get; set; }
    public int? ParentOrganizationGroupId { get; set; }
    public string Name { get; set; } = null!;
    public string? About { get; set; }
    public string Privacy { get; set; } = "closed";
    public string? Color { get; set; }
    public byte[]? Photo { get; set; }
    public bool RequireAdminApproval { get; set; } = true;
    public bool MuteByDefault { get; set; }
    public string MessagePermission { get; set; } = "all-members";
    public bool? IsActive { get; set; }
    public long CreatedByUserId { get; set; }
    public long? OwnerUserId { get; set; }
    public string SendMessagesPermission { get; set; } = "all-members";
    public string SendMediaPermission { get; set; } = "all-members";
    public string EditInfoPermission { get; set; } = "admins-only";
    public string AddMembersPermission { get; set; } = "admins-only";
    public string PinMessagesPermission { get; set; } = "admins-only";
    public string CreatePollsPermission { get; set; } = "all-members";
    public string MentionEveryonePermission { get; set; } = "admins-only";
    public string RemoveMessagesPermission { get; set; } = "admins-only";
    public int? DisappearingMessagesHours { get; set; }
    public bool RequireEndToEndEncryption { get; set; } = true;
    public DateTime CreatedOn { get; set; }
    public long? ModifiedByUserId { get; set; }
    public DateTime? ModifiedOn { get; set; }

    public virtual Tenant Tenant { get; set; } = null!;
    public virtual OrganizationGroup? ParentOrganizationGroup { get; set; }
    public virtual ICollection<OrganizationGroup> ChildGroups { get; } = new List<OrganizationGroup>();
    public virtual TenantUser CreatedByUser { get; set; } = null!;
    public virtual ICollection<OrganizationGroupMember> Members { get; } = new List<OrganizationGroupMember>();
}
