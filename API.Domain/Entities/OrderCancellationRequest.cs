namespace API.Models;

public enum CancellationStatus
{
    Requested = 1,
    Approved = 2,
    Rejected = 3
}

public class OrderCancellationRequest
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order? Order { get; set; }
    public long UserId { get; set; }
    public TenantUser? User { get; set; }
    public string Reason { get; set; } = string.Empty;
    public CancellationStatus Status { get; set; } = CancellationStatus.Requested;
    public long? ReviewedByUserId { get; set; }
    public TenantUser? ReviewedByUser { get; set; }
    public string? ReviewComment { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAtUtc { get; set; }
}
