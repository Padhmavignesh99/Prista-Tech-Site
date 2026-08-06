namespace API.Models;

public sealed class WorkspacePushDevice
{
    public long WorkspacePushDeviceId { get; set; }
    public long UserId { get; set; }
    public long? SessionId { get; set; }
    public string Platform { get; set; } = string.Empty;
    public string TokenHash { get; set; } = string.Empty;
    public string ProtectedToken { get; set; } = string.Empty;
    public string? DeviceName { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime RegisteredAtUtc { get; set; }
    public DateTime LastSeenAtUtc { get; set; }

    public TenantUser User { get; set; } = null!;
    public LoginActivity? Session { get; set; }
}
