namespace API.DTOs;

public sealed record WorkspaceChatMessageDto(
    long Id,
    int GroupId,
    long SenderUserId,
    string SenderName,
    string? SenderInitials,
    string Body,
    string MessageType,
    string? AttachmentUrl,
    string? AttachmentName,
    string? CallType,
    string? CallStatus,
    long? ReplyToMessageId,
    string? ReplyPreview,
    string? ReplySenderName,
    bool IsPinned,
    IReadOnlyCollection<WorkspaceChatReactionDto> Reactions,
    int ReadCount,
    bool IsStarred,
    WorkspaceChatPollDto? Poll,
    WorkspaceChatTaskDto? Task,
    DateTime? ScheduledForUtc,
    DateTime? DeliveredAtUtc,
    bool IsSilent,
    DateTime SentAtUtc,
    DateTime? EditedAtUtc,
    bool IsRead,
    bool IsMine,
    Guid? AlbumId,
    Guid? FileThreadId,
    int FileVersion,
    long? PreviousVersionMessageId,
    bool IsEndToEndEncrypted,
    IReadOnlyCollection<WorkspaceChatEncryptedEnvelopeDto> EncryptedEnvelopes);

public sealed record WorkspaceChatEncryptedEnvelopeDto(Guid RecipientDeviceKeyId, string Ciphertext, string Iv, string WrappedKey, string EphemeralPublicKeyJwk);
public sealed record WorkspaceChatEncryptedEnvelopeRequest(long RecipientUserId, Guid RecipientDeviceKeyId, string Ciphertext, string Iv, string WrappedKey, string EphemeralPublicKeyJwk);
public sealed record WorkspaceChatDeviceEncryptionKeyDto(long UserId, string UserName, Guid DeviceKeyId, string PublicKeyJwk, string DeviceName);
public sealed record RegisterWorkspaceChatDeviceKeyRequest(Guid DeviceKeyId, string PublicKeyJwk, string DeviceName);

public sealed record SendWorkspaceChatMessageRequest(
    int GroupId,
    string Body,
    string MessageType = "text",
    string? AttachmentUrl = null,
    string? AttachmentName = null,
    string? CallType = null,
    string? CallStatus = null,
    long? ReplyToMessageId = null,
    DateTime? ScheduledForUtc = null,
    bool IsSilent = false,
    Guid? AlbumId = null,
    long? PreviousVersionMessageId = null,
    Guid? ClientMessageId = null,
    IReadOnlyCollection<WorkspaceChatEncryptedEnvelopeRequest>? EncryptedEnvelopes = null);

public sealed record UpdateWorkspaceChatMessageRequest(string Body, string? AttachmentUrl = null);
public sealed record WorkspaceChatReactionRequest(string Emoji);
public sealed record WorkspaceChatReactionDto(string Emoji, int Count, bool Mine);
public sealed record WorkspaceChatPreferenceDto(bool IsMuted, bool IsArchived, bool IsPinned, DateTime? ClearBeforeUtc, int? DisappearingMessagesHours, string NotificationLevel, string NotificationSound, bool ShowNotificationPreview, string? BusinessLabel);
public sealed record WorkspaceChatConversationPreferenceDto(int GroupId, bool IsMuted, bool IsArchived, bool IsPinned, DateTime? ClearBeforeUtc, int? DisappearingMessagesHours, string NotificationLevel, string NotificationSound, bool ShowNotificationPreview, string? BusinessLabel);
public sealed record UpdateWorkspaceChatPreferenceRequest(bool? IsMuted, bool? IsArchived, bool? IsPinned, int? DisappearingMessagesHours, string? NotificationLevel = null, string? NotificationSound = null, bool? ShowNotificationPreview = null, string? BusinessLabel = null);
public sealed record WorkspaceChatBusinessProfileDto(int GroupId, string BusinessName, string? Category, string? Description, string? Email, string? Website, string? Address, bool GreetingEnabled, string? GreetingMessage, bool AwayEnabled, string? AwayMessage, DateTime UpdatedAtUtc);
public sealed record SaveWorkspaceChatBusinessProfileRequest(int GroupId, string BusinessName, string? Category, string? Description, string? Email, string? Website, string? Address, bool GreetingEnabled, string? GreetingMessage, bool AwayEnabled, string? AwayMessage);
public sealed record WorkspaceChatReportRequest(long? MessageId, long ReportedUserId, string Reason);
public sealed record ForwardWorkspaceChatMessageRequest(int GroupId);
public sealed record CreateWorkspaceChatPollRequest(int GroupId, string Question, IReadOnlyCollection<string> Options, bool AllowsMultiple = false);
public sealed record WorkspaceChatPollDto(long Id, string Question, bool AllowsMultiple, IReadOnlyCollection<WorkspaceChatPollOptionDto> Options);
public sealed record WorkspaceChatPollOptionDto(long Id, string Text, int VoteCount, bool VotedByMe);
public sealed record CreateWorkspaceChatTaskRequest(int GroupId, string Title, string? Description, DateTime? DueAtUtc, long? AssignedUserId);
public sealed record CreateWorkspaceChatContactRequest(string Email);
public sealed record WorkspaceChatContactRequestDto(long Id, long RequesterUserId, string RequesterName, string RequesterEmail, long RecipientUserId, string RecipientName, string Status, DateTime CreatedAtUtc, DateTime? RespondedAtUtc, int? DirectGroupId = null);
public sealed record WorkspaceChatContactDto(long UserId, string DisplayName, string Email, DateTime AcceptedAtUtc, int DirectGroupId);
public sealed record WorkspaceChatTaskDto(long Id, string Title, string? Description, DateTime? DueAtUtc, long? AssignedUserId, string Status, DateTime? CompletedAtUtc);
public sealed record WorkspaceChatCallSessionDto(long Id, int GroupId, long HostUserId, string CallType, string Status, DateTime StartedAtUtc, DateTime? EndedAtUtc, IReadOnlyCollection<WorkspaceChatCallParticipantDto> Participants, IReadOnlyCollection<string> BreakoutRooms, string MeetingMode, string? DialInPhoneNumber, string? DialInAccessCode, string? LiveStreamPlatform, string? LiveStreamStatus, string? LiveStreamPlaybackUrl);
public sealed record WorkspaceChatCallParticipantDto(long UserId, string Name, bool IsCoHost, DateTime JoinedAtUtc, DateTime? LeftAtUtc, string RoomName);
public sealed record WorkspaceMeetingIntegrationDto(bool DialInAvailable, bool LiveStreamingAvailable, long? SessionId, string? DialInPhoneNumber, string? DialInAccessCode, string? LiveStreamPlatform, string? LiveStreamStatus, string? LiveStreamPlaybackUrl);
public sealed record StartWorkspaceMeetingLiveStreamRequest(int GroupId, string Platform, string? DestinationId);
public sealed record WorkspaceMeetingGroupRequest(int GroupId);
public sealed record CreateWorkspaceChatAutomationRequest(int GroupId, string Name);
public sealed record WorkspaceChatAutomationDto(long Id, int GroupId, string Name, bool IsActive, DateTime CreatedAtUtc, string? WebhookUrl = null);
public sealed record WorkspaceChatWebhookRequest(string Text);
public sealed record WorkspaceChatAssistantRequest(int GroupId, string Mode, string? Text = null);
public sealed record WorkspaceChatAssistantDto(string Summary, IReadOnlyCollection<string> ActionItems, IReadOnlyCollection<string> Decisions, IReadOnlyCollection<string> SmartReplies);
public sealed record WorkspaceChatAuditEventDto(long Id, int? GroupId, long ActorUserId, long? MessageId, string Action, string? Details, DateTime CreatedAtUtc);
public sealed record WorkspaceChatWikiPageDto(long Id, int GroupId, string Title, string Body, int Version, long UpdatedByUserId, string UpdatedByName, DateTime CreatedAtUtc, DateTime UpdatedAtUtc);
public sealed record SaveWorkspaceChatWikiPageRequest(int GroupId, long? Id, string Title, string Body, int? ExpectedVersion = null);
public sealed record WorkspaceChatContactCardDto(long UserId, string DisplayName, string? Initials, string DeepLink, string QrCodeDataUrl);
public sealed record SaveWorkspaceChatCloudBackupRequest(int GroupId, string EncryptedPayload, string Salt, string Iv);
public sealed record WorkspaceChatCloudBackupDto(int GroupId, string EncryptedPayload, string Salt, string Iv, DateTime UpdatedAtUtc);
