namespace API.Models;

public class UserNotification
{
    public long UserNotificationId { get; set; }
    public long UserId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Category { get; set; } = "License";
    public string? ActionLabel { get; set; }
    public string? ActionUrl { get; set; }
    public bool IsRead { get; set; }
    public DateTime CreatedAtUtc { get; set; }

    public virtual TenantUser User { get; set; } = null!;
}
