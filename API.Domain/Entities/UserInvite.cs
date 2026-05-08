namespace API.Models;

public partial class UserInvite
{
    public long UserInviteId { get; set; }
    public long UserId { get; set; }
    public string Email { get; set; } = null!;
    public string? InviteCode { get; set; }
    public DateTime CreatedOn { get; set; }
    public bool? IsAccepted { get; set; }

    public virtual TenantUser User { get; set; } = null!;
}
