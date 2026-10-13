namespace API.Models;

public sealed class UserLoginHistory
{
    public long UserLoginHistoryId { get; set; }
    public long? UserId { get; set; }
    public int? TenantId { get; set; }
    public string? LoginIdentifier { get; set; }
    public string LoginStatus { get; set; } = "Failed";
    public string? FailureReasonCode { get; set; }
    public string LoginMethod { get; set; } = "Password";
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public string? DeviceType { get; set; }
    public string? BrowserName { get; set; }
    public string? OperatingSystem { get; set; }
    public string? RequestId { get; set; }
    public DateTime CreatedAtUtc { get; set; }

    public TenantUser? User { get; set; }
}

public sealed class SecurityAuditLog
{
    public long SecurityAuditLogId { get; set; }
    public long? UserId { get; set; }
    public int? TenantId { get; set; }
    public string EventType { get; set; } = null!;
    public string Severity { get; set; } = "Information";
    public string ActionResult { get; set; } = "Success";
    public string? FailureReasonCode { get; set; }
    public string? ResourceType { get; set; }
    public string? ResourceId { get; set; }
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public string? RequestId { get; set; }
    public DateTime OccurredAtUtc { get; set; }
    public DateTime? RetentionUntilUtc { get; set; }

    public TenantUser? User { get; set; }
}

public sealed class UserRefreshToken
{
    public long UserRefreshTokenId { get; set; }
    public long UserId { get; set; }
    public long SessionId { get; set; }
    public byte[] TokenHash { get; set; } = null!;
    public Guid FamilyId { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public DateTime? UsedAtUtc { get; set; }
    public DateTime? RevokedAtUtc { get; set; }
    public string? RevokedReason { get; set; }
    public long? ReplacedByTokenId { get; set; }

    public TenantUser User { get; set; } = null!;
    public LoginActivity Session { get; set; } = null!;
}
