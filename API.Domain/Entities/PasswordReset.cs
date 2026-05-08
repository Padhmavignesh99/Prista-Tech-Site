namespace API.Models;

public partial class PasswordReset
{
    public long PasswordResetId { get; set; }
    public long UserId { get; set; }
    public string Token { get; set; } = null!;
    public DateTime ExpiresAtUtc { get; set; }
    public bool IsUsed { get; set; }

    public virtual TenantUser User { get; set; } = null!;
}
