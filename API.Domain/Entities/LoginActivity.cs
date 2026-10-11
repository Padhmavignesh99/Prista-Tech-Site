namespace API.Models;

public partial class LoginActivity
{
    public long LoginActivityId { get; set; }
    public long UserId { get; set; }
    public DateTime LoginAtUtc { get; set; }
    public string LoginMethod { get; set; } = "Password";
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public string? DeviceName { get; set; }
    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }
    public decimal? LocationAccuracyMeters { get; set; }
    public string? TimeZone { get; set; }
    public bool IsRevoked { get; set; }
    public DateTime? RevokedAtUtc { get; set; }
    public DateTime? LastSeenAtUtc { get; set; }

    public virtual TenantUser User { get; set; } = null!;
}
