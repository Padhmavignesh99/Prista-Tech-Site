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
    IReadOnlyCollection<WorkspaceChatEncryptedEnvelopeDto> EncryptedEnvelopes,
    long? EncryptionEpochId = null,
    string? EncryptedPayload = null,
    string? EncryptionNonce = null,
    int EncryptedPayloadVersion = 0,
    string? EncryptedAttachmentMetadata = null,
    bool IsTombstoned = false,
    DateTime? TombstonedAtUtc = null,
    DateTime? ExpiresAtUtc = null,
    long? ForwardedFromMessageId = null,
    bool IsSaved = false,
    long? AttachmentSizeBytes = null,
    string? AttachmentMimeType = null,
    double? AttachmentDurationSeconds = null,
    int? AttachmentWidth = null,
    int? AttachmentHeight = null,
    string? ThumbnailUrl = null);

public sealed record WorkspaceChatMessagePageDto(
    IReadOnlyCollection<WorkspaceChatMessageDto> Items,
    string? NextCursor,
    bool HasMore);

public sealed record WorkspaceChatSearchResultDto(
    WorkspaceChatMessageDto Message,
    string GroupName);

public sealed record WorkspaceChatSearchPageDto(
    IReadOnlyCollection<WorkspaceChatSearchResultDto> Items,
    string? NextCursor,
    bool HasMore,
    bool EncryptedContentExcluded = true);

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
    IReadOnlyCollection<WorkspaceChatEncryptedEnvelopeRequest>? EncryptedEnvelopes = null,
    long? EncryptionEpochId = null,
    string? EncryptedPayload = null,
    string? EncryptionNonce = null,
    int EncryptedPayloadVersion = 0,
    string? EncryptedAttachmentMetadata = null,
    DateTime? ExpiresAtUtc = null,
    long? AttachmentSizeBytes = null,
    string? AttachmentMimeType = null,
    double? AttachmentDurationSeconds = null,
    int? AttachmentWidth = null,
    int? AttachmentHeight = null,
    string? ThumbnailUrl = null,
    int? PlaintextLength = null,
    bool? EmojiOnly = null,
    bool MentionsEveryone = false);

public sealed record UpdateWorkspaceChatMessageRequest(string Body, string? AttachmentUrl = null, long? EncryptionEpochId = null, string? EncryptedPayload = null, string? EncryptionNonce = null, int EncryptedPayloadVersion = 0, IReadOnlyCollection<WorkspaceChatEncryptedEnvelopeRequest>? EncryptedEnvelopes = null);
public sealed record WorkspaceChatReactionRequest(string Emoji, bool RemoveOnly = false);
public sealed record WorkspaceChatReactionDto(string Emoji, int Count, bool Mine);
public sealed record WorkspaceChatPreferenceDto(bool IsMuted, bool IsArchived, bool IsPinned, DateTime? ClearBeforeUtc, int? DisappearingMessagesHours, string NotificationLevel, string NotificationSound, bool ShowNotificationPreview, string? BusinessLabel, bool IsHidden = false, bool IsDeletedLocally = false, DateTime? MarkedUnreadAtUtc = null, long? UnreadFromMessageId = null, string? Theme = null, string? Wallpaper = null, string MediaAutoDownload = "inherit", bool MediaVisible = true, bool IsChatLocked = false);
public sealed record WorkspaceChatConversationPreferenceDto(int GroupId, bool IsMuted, bool IsArchived, bool IsPinned, DateTime? ClearBeforeUtc, int? DisappearingMessagesHours, string NotificationLevel, string NotificationSound, bool ShowNotificationPreview, string? BusinessLabel, bool IsHidden = false, bool IsDeletedLocally = false, DateTime? MarkedUnreadAtUtc = null, long? UnreadFromMessageId = null, string? Theme = null, string? Wallpaper = null, string MediaAutoDownload = "inherit", bool MediaVisible = true, bool IsChatLocked = false);
public sealed record UpdateWorkspaceChatPreferenceRequest(bool? IsMuted, bool? IsArchived, bool? IsPinned, int? DisappearingMessagesHours, string? NotificationLevel = null, string? NotificationSound = null, bool? ShowNotificationPreview = null, string? BusinessLabel = null, bool? IsHidden = null, bool? IsDeletedLocally = null, bool? MarkAsUnread = null, long? UnreadFromMessageId = null, string? Theme = null, string? Wallpaper = null, string? MediaAutoDownload = null, bool? MediaVisible = null, bool? IsChatLocked = null);
public sealed record WorkspaceChatBusinessProfileDto(int GroupId, string BusinessName, string? Category, string? Description, string? Email, string? Website, string? Address, bool GreetingEnabled, string? GreetingMessage, bool AwayEnabled, string? AwayMessage, DateTime UpdatedAtUtc);
public sealed record SaveWorkspaceChatBusinessProfileRequest(int GroupId, string BusinessName, string? Category, string? Description, string? Email, string? Website, string? Address, bool GreetingEnabled, string? GreetingMessage, bool AwayEnabled, string? AwayMessage);
public sealed record WorkspaceChatReportRequest(long? MessageId, long ReportedUserId, string Reason);
public sealed record ForwardWorkspaceChatMessageRequest(int GroupId);
public sealed record CreateWorkspaceChatPollRequest(int GroupId, string Question, IReadOnlyCollection<string> Options, bool AllowsMultiple = false, bool IsAnonymous = false, DateTime? ClosesAtUtc = null, IReadOnlyCollection<WorkspaceChatEncryptedEnvelopeRequest>? EncryptedEnvelopes = null);
public sealed record WorkspaceChatPollDto(long Id, string Question, bool AllowsMultiple, IReadOnlyCollection<WorkspaceChatPollOptionDto> Options, bool IsAnonymous = false, DateTime? ClosesAtUtc = null, DateTime? ClosedAtUtc = null);
public sealed record WorkspaceChatPollOptionDto(long Id, string Text, int VoteCount, bool VotedByMe);
public sealed record UpdateWorkspaceChatPollRequest(string Question, IReadOnlyCollection<string> Options, DateTime? ClosesAtUtc = null);
public sealed record CreateWorkspaceChatTaskRequest(int GroupId, string Title, string? Description, DateTime? DueAtUtc, long? AssignedUserId, IReadOnlyCollection<WorkspaceChatEncryptedEnvelopeRequest>? EncryptedEnvelopes = null);
public sealed record CreateWorkspaceChatContactRequest(long RecipientUserId);
public sealed record WorkspaceChatDirectoryUserDto(long UserId, string DisplayName, string MaskedEmail, string? ProfileImageDataUrl, string RelationshipState, long? RequestId = null, int? DirectGroupId = null);
public sealed record WorkspaceChatContactRequestDto(long Id, long RequesterUserId, string RequesterName, string RequesterEmail, long RecipientUserId, string RecipientName, string RecipientEmail, string Status, string Direction, long OtherUserId, string OtherName, string OtherEmail, string RelationshipState, DateTime CreatedAtUtc, DateTime? RespondedAtUtc, int? DirectGroupId = null);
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

public sealed record WorkspaceChatUserSettingsDto(bool ShowPresence, bool SendReadReceipts, string ProfileVisibility, string GroupInviteEligibility, int? DefaultDisappearingMessagesHours, string DirectNotificationLevel, string GroupNotificationLevel, string CallNotificationLevel, string NotificationSound, bool NotificationVibration, bool ShowNotificationPreview, string Theme, string? Wallpaper, string Density, string FontSize, string WifiAutoDownload, string CellularAutoDownload, string RoamingAutoDownload, string UploadQuality, string Language, bool ReduceMotion, bool HighContrast, bool EndToEndEncryptionEnabled, DateTime UpdatedAtUtc);
public sealed record UpdateWorkspaceChatUserSettingsRequest(bool? ShowPresence = null, bool? SendReadReceipts = null, string? ProfileVisibility = null, string? GroupInviteEligibility = null, int? DefaultDisappearingMessagesHours = null, string? DirectNotificationLevel = null, string? GroupNotificationLevel = null, string? CallNotificationLevel = null, string? NotificationSound = null, bool? NotificationVibration = null, bool? ShowNotificationPreview = null, string? Theme = null, string? Wallpaper = null, string? Density = null, string? FontSize = null, string? WifiAutoDownload = null, string? CellularAutoDownload = null, string? RoamingAutoDownload = null, string? UploadQuality = null, string? Language = null, bool? ReduceMotion = null, bool? HighContrast = null, bool? EndToEndEncryptionEnabled = null);
public sealed record WorkspaceChatMessageReceiptDto(long UserId, string Name, DateTime? DeliveredAtUtc, DateTime? ReadAtUtc);
public sealed record WorkspaceChatMessageEditVersionDto(long Id, long EditedByUserId, long? EncryptionEpochId, string? EncryptedPayload, string? EncryptionNonce, string? LegacyBody, DateTime EditedAtUtc);
public sealed record WorkspaceChatPermissionSetDto(string SendMessages, string SendMedia, string EditInfo, string AddMembers, string PinMessages, string CreatePolls, string MentionEveryone, string RemoveMessages);
public sealed record UpdateWorkspaceChatPermissionSetRequest(string SendMessages, string SendMedia, string EditInfo, string AddMembers, string PinMessages, string CreatePolls, string MentionEveryone, string RemoveMessages);
public sealed record WorkspaceChatEpochEnvelopeRequest(long RecipientUserId, Guid RecipientDeviceKeyId, string WrappedKey, string EphemeralPublicKeyJwk);
public sealed record CreateWorkspaceChatEpochRequest(int GroupId, string Reason, IReadOnlyCollection<WorkspaceChatEpochEnvelopeRequest> Envelopes);
public sealed record WorkspaceChatEpochEnvelopeDto(long RecipientUserId, Guid RecipientDeviceKeyId, string WrappedKey, string EphemeralPublicKeyJwk);
public sealed record WorkspaceChatEncryptionEpochDto(long Id, int GroupId, int EpochNumber, string Reason, DateTime CreatedAtUtc, DateTime? RetiredAtUtc, IReadOnlyCollection<WorkspaceChatEpochEnvelopeDto> Envelopes);
public sealed record WorkspaceChatInviteDto(long Id, int GroupId, string InviteUrl, DateTime CreatedAtUtc, DateTime ExpiresAtUtc, DateTime? RevokedAtUtc, int UseCount, string? QrCodeDataUrl = null);
public sealed record CreateWorkspaceChatInviteRequest(int ExpiresInHours = 168);
public sealed record WorkspaceChatConversationMemberDto(long UserId, string DisplayName, string Email, string Role, bool IsExternal, DateTime JoinedAtUtc, DateTime? HistoryVisibleFromUtc, bool IsActive);
public sealed record UpdateWorkspaceChatMemberRoleRequest(string Role);

public sealed record WorkspaceChatReactionParticipantDto(long UserId, string Name, string Emoji);
