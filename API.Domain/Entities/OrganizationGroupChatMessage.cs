namespace API.Models;

public partial class OrganizationGroupChatMessage
{
    public long OrganizationGroupChatMessageId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long SenderUserId { get; set; }
    public string Message { get; set; } = null!;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? EditedAtUtc { get; set; }
    public bool? IsActive { get; set; }

    public virtual OrganizationGroup OrganizationGroup { get; set; } = null!;
    public virtual TenantUser SenderUser { get; set; } = null!;
}
