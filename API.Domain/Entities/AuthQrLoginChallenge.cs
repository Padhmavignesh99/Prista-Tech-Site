namespace API.Models;

public sealed class AuthQrLoginChallenge
{
    public Guid AuthQrLoginChallengeId { get; set; }
    public byte[] SecretHash { get; set; } = [];
    public DateTime CreatedAtUtc { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public string? RequesterIpAddress { get; set; }
    public string? RequesterUserAgent { get; set; }
    public long? ApprovedByUserId { get; set; }
    public DateTime? ApprovedAtUtc { get; set; }
    public DateTime? ClaimedAtUtc { get; set; }
    public byte[] RowVersion { get; set; } = [];

    public TenantUser? ApprovedByUser { get; set; }
}
