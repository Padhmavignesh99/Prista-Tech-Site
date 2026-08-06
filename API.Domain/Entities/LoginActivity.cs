namespace API.Models;

public partial class LoginActivity
{
    public long LoginActivityId { get; set; }
    public long UserId { get; set; }
    public DateTime LoginAtUtc { get; set; }
    public string LoginMethod { get; set; } = "Password";
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public bool IsRevoked { get; set; }
    public DateTime? RevokedAtUtc { get; set; }
    public DateTime? LastSeenAtUtc { get; set; }

    public virtual TenantUser User { get; set; } = null!;
}
