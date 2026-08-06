namespace API.DTOs;

public record NotificationDto(
    long Id,
    string Title,
    string Message,
    string Category,
    bool Unread,
    DateTime CreatedAtUtc,
    string? ActionLabel,
    string? ActionUrl,
    long? GroupInviteId = null,
    int? GroupId = null,
    string? GroupName = null,
    string? InvitedBy = null,
    bool IsGroupInviteRequest = false);

public record RegisterPushDeviceRequest(string Token, string Platform, string? DeviceName);
public record PushDeviceDto(long Id, string Platform, string? DeviceName, DateTime RegisteredAtUtc, DateTime LastSeenAtUtc, bool IsCurrentSession);
