namespace API.Models;

public class UserTwoFactorCode
{
    public long UserTwoFactorCodeId { get; set; }
    public long UserId { get; set; }
    public string ChallengeToken { get; set; } = string.Empty;
    public string Method { get; set; } = string.Empty;
    public string? Code { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public bool IsUsed { get; set; }
    public DateTime CreatedAtUtc { get; set; }

    public virtual TenantUser User { get; set; } = null!;
}
