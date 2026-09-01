namespace API.Models;

public class WorkspaceChatMessage
{
    public long WorkspaceChatMessageId { get; set; }
    public int TenantId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long SenderUserId { get; set; }
    public Guid? ClientMessageId { get; set; }
    public bool IsEndToEndEncrypted { get; set; }
    public long? EncryptionEpochId { get; set; }
    public string? EncryptedPayload { get; set; }
    public string? EncryptionNonce { get; set; }
    public int EncryptedPayloadVersion { get; set; }
    public string Body { get; set; } = string.Empty;
    public string MessageType { get; set; } = "text";
    public string? AttachmentUrl { get; set; }
    public string? AttachmentName { get; set; }
    public long? AttachmentSizeBytes { get; set; }
    public string? AttachmentMimeType { get; set; }
    public double? AttachmentDurationSeconds { get; set; }
    public int? AttachmentWidth { get; set; }
    public int? AttachmentHeight { get; set; }
    public string? ThumbnailUrl { get; set; }
    public string? EncryptedAttachmentMetadata { get; set; }
    public Guid? AlbumId { get; set; }
    public Guid? FileThreadId { get; set; }
    public int FileVersion { get; set; } = 1;
    public long? PreviousVersionMessageId { get; set; }
    public string? CallType { get; set; }
    public string? CallStatus { get; set; }
    public long? ReplyToMessageId { get; set; }
    public string? ReplyPreview { get; set; }
    public string? ReplySenderName { get; set; }
    public bool IsPinned { get; set; }
    public DateTime? ScheduledForUtc { get; set; }
    public DateTime? DeliveredAtUtc { get; set; }
    public bool IsSilent { get; set; }
    public DateTime SentAtUtc { get; set; }
    public DateTime? EditedAtUtc { get; set; }
    public bool IsTombstoned { get; set; }
    public DateTime? TombstonedAtUtc { get; set; }
    public long? TombstonedByUserId { get; set; }
    public string? TombstoneReason { get; set; }
    public DateTime? ExpiresAtUtc { get; set; }
    public long? ForwardedFromMessageId { get; set; }
    public bool IsRead { get; set; }
    public virtual Tenant Tenant { get; set; } = null!;
    public virtual TenantUser Sender { get; set; } = null!;
    public virtual OrganizationGroup Group { get; set; } = null!;
    public virtual ICollection<WorkspaceChatReaction> Reactions { get; set; } = new List<WorkspaceChatReaction>();
    public virtual ICollection<WorkspaceChatReadReceipt> ReadReceipts { get; set; } = new List<WorkspaceChatReadReceipt>();
    public virtual ICollection<WorkspaceChatStar> Stars { get; set; } = new List<WorkspaceChatStar>();
    public virtual WorkspaceChatPoll? Poll { get; set; }
    public virtual WorkspaceChatTask? Task { get; set; }
    public virtual ICollection<WorkspaceChatEncryptedEnvelope> EncryptedEnvelopes { get; set; } = new List<WorkspaceChatEncryptedEnvelope>();
    public virtual ICollection<WorkspaceChatMessageDeletion> Deletions { get; set; } = new List<WorkspaceChatMessageDeletion>();
    public virtual ICollection<WorkspaceChatSavedMessage> Saves { get; set; } = new List<WorkspaceChatSavedMessage>();
    public virtual ICollection<WorkspaceChatMessageEditVersion> EditVersions { get; set; } = new List<WorkspaceChatMessageEditVersion>();
}

public class WorkspaceChatDeviceEncryptionKey
{
    public long WorkspaceChatDeviceEncryptionKeyId { get; set; }
    public int TenantId { get; set; }
    public long UserId { get; set; }
    public Guid DeviceKeyId { get; set; }
    public string PublicKeyJwk { get; set; } = string.Empty;
    public string DeviceName { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime LastUsedAtUtc { get; set; }
    public DateTime? RevokedAtUtc { get; set; }
    public virtual Tenant Tenant { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
}

public class WorkspaceChatEncryptedEnvelope
{
    public long WorkspaceChatEncryptedEnvelopeId { get; set; }
    public long WorkspaceChatMessageId { get; set; }
    public long RecipientUserId { get; set; }
    public Guid RecipientDeviceKeyId { get; set; }
    public string Ciphertext { get; set; } = string.Empty;
    public string Iv { get; set; } = string.Empty;
    public string WrappedKey { get; set; } = string.Empty;
    public string EphemeralPublicKeyJwk { get; set; } = string.Empty;
    public virtual WorkspaceChatMessage Message { get; set; } = null!;
    public virtual TenantUser RecipientUser { get; set; } = null!;
}

public class WorkspaceChatReaction
{
    public long WorkspaceChatReactionId { get; set; }
    public long WorkspaceChatMessageId { get; set; }
    public long UserId { get; set; }
    public string Emoji { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public virtual WorkspaceChatMessage Message { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
}

public class WorkspaceChatReadReceipt
{
    public long WorkspaceChatReadReceiptId { get; set; }
    public long WorkspaceChatMessageId { get; set; }
    public long UserId { get; set; }
    public DateTime ReadAtUtc { get; set; }
    public DateTime? DeliveredAtUtc { get; set; }
    public virtual WorkspaceChatMessage Message { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
}

public class WorkspaceChatStar
{
    public long WorkspaceChatStarId { get; set; }
    public long WorkspaceChatMessageId { get; set; }
    public long UserId { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public virtual WorkspaceChatMessage Message { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
}

public class WorkspaceChatPreference
{
    public long WorkspaceChatPreferenceId { get; set; }
    public int TenantId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long UserId { get; set; }
    public bool IsMuted { get; set; }
    public bool IsArchived { get; set; }
    public bool IsPinned { get; set; }
    public bool IsHidden { get; set; }
    public bool IsDeletedLocally { get; set; }
    public DateTime? MarkedUnreadAtUtc { get; set; }
    public long? UnreadFromMessageId { get; set; }
    public DateTime? ClearBeforeUtc { get; set; }
    public int? DisappearingMessagesHours { get; set; }
    public string NotificationLevel { get; set; } = "all";
    public string NotificationSound { get; set; } = "default";
    public bool ShowNotificationPreview { get; set; } = true;
    public string? BusinessLabel { get; set; }
    public string? Theme { get; set; }
    public string? Wallpaper { get; set; }
    public string MediaAutoDownload { get; set; } = "inherit";
    public bool MediaVisible { get; set; } = true;
    public bool IsChatLocked { get; set; }
    public virtual Tenant Tenant { get; set; } = null!;
    public virtual OrganizationGroup Group { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
}

public class WorkspaceChatBusinessProfile
{
    public long WorkspaceChatBusinessProfileId { get; set; }
    public int TenantId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long UpdatedByUserId { get; set; }
    public string BusinessName { get; set; } = string.Empty;
    public string? Category { get; set; }
    public string? Description { get; set; }
    public string? Email { get; set; }
    public string? Website { get; set; }
    public string? Address { get; set; }
    public bool GreetingEnabled { get; set; }
    public string? GreetingMessage { get; set; }
    public bool AwayEnabled { get; set; }
    public string? AwayMessage { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public virtual OrganizationGroup Group { get; set; } = null!;
    public virtual TenantUser UpdatedByUser { get; set; } = null!;
}

public class WorkspaceChatBlock
{
    public long WorkspaceChatBlockId { get; set; }
    public int TenantId { get; set; }
    public long UserId { get; set; }
    public long BlockedUserId { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}

public class WorkspaceChatReport
{
    public long WorkspaceChatReportId { get; set; }
    public int TenantId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long ReporterUserId { get; set; }
    public long ReportedUserId { get; set; }
    public long? WorkspaceChatMessageId { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = "open";
    public DateTime CreatedAtUtc { get; set; }
}

public class WorkspaceChatPoll
{
    public long WorkspaceChatPollId { get; set; }
    public long WorkspaceChatMessageId { get; set; }
    public string Question { get; set; } = string.Empty;
    public bool AllowsMultiple { get; set; }
    public bool IsAnonymous { get; set; }
    public DateTime? ClosesAtUtc { get; set; }
    public DateTime? ClosedAtUtc { get; set; }
    public long CreatedByUserId { get; set; }
    public virtual WorkspaceChatMessage Message { get; set; } = null!;
    public virtual ICollection<WorkspaceChatPollOption> Options { get; set; } = new List<WorkspaceChatPollOption>();
}

public class WorkspaceChatPollOption
{
    public long WorkspaceChatPollOptionId { get; set; }
    public long WorkspaceChatPollId { get; set; }
    public string Text { get; set; } = string.Empty;
    public int SortOrder { get; set; }
    public virtual WorkspaceChatPoll Poll { get; set; } = null!;
    public virtual ICollection<WorkspaceChatPollVote> Votes { get; set; } = new List<WorkspaceChatPollVote>();
}

public class WorkspaceChatPollVote
{
    public long WorkspaceChatPollVoteId { get; set; }
    public long WorkspaceChatPollOptionId { get; set; }
    public long UserId { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public virtual WorkspaceChatPollOption Option { get; set; } = null!;
}

public class WorkspaceChatTask
{
    public long WorkspaceChatTaskId { get; set; }
    public long WorkspaceChatMessageId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime? DueAtUtc { get; set; }
    public long? AssignedUserId { get; set; }
    public string Status { get; set; } = "open";
    public DateTime? CompletedAtUtc { get; set; }
    public virtual WorkspaceChatMessage Message { get; set; } = null!;
}

public class WorkspaceChatCallSession
{
    public long WorkspaceChatCallSessionId { get; set; }
    public int TenantId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long HostUserId { get; set; }
    public string CallType { get; set; } = "audio";
    public string MeetingMode { get; set; } = "meeting";
    public string Status { get; set; } = "active";
    public bool WaitingRoomEnabled { get; set; }
    public string? PasswordHash { get; set; }
    public string? BreakoutRoomsJson { get; set; }
    public string? DialInPhoneNumber { get; set; }
    public string? DialInAccessCode { get; set; }
    public string? TelephonyConferenceId { get; set; }
    public string? LiveStreamPlatform { get; set; }
    public string? LiveStreamStatus { get; set; }
    public string? LiveStreamPlaybackUrl { get; set; }
    public string? LiveStreamProviderId { get; set; }
    public DateTime StartedAtUtc { get; set; }
    public DateTime? EndedAtUtc { get; set; }
    public long? ScheduledCallMessageId { get; set; }
    public DateTime? ScheduledEndAtUtc { get; set; }
    public virtual ICollection<WorkspaceChatCallParticipant> Participants { get; set; } = new List<WorkspaceChatCallParticipant>();
}

public class WorkspaceChatContactRequest
{
    public long WorkspaceChatContactRequestId { get; set; }
    public int TenantId { get; set; }
    public long PairUserIdLow { get; set; }
    public long PairUserIdHigh { get; set; }
    public long RequesterUserId { get; set; }
    public long RecipientUserId { get; set; }
    public string Status { get; set; } = "pending";
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? RespondedAtUtc { get; set; }
    public virtual Tenant Tenant { get; set; } = null!;
    public virtual TenantUser RequesterUser { get; set; } = null!;
    public virtual TenantUser RecipientUser { get; set; } = null!;
}

public class WorkspaceChatCallParticipant
{
    public long WorkspaceChatCallParticipantId { get; set; }
    public long WorkspaceChatCallSessionId { get; set; }
    public long UserId { get; set; }
    public string ConnectionId { get; set; } = string.Empty;
    public bool IsCoHost { get; set; }
    public string AdmissionStatus { get; set; } = "admitted";
    public string RoomName { get; set; } = "main";
    public DateTime JoinedAtUtc { get; set; }
    public DateTime? LeftAtUtc { get; set; }
    public virtual WorkspaceChatCallSession Session { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
}

public class WorkspaceChatAutomation
{
    public long WorkspaceChatAutomationId { get; set; }
    public int TenantId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long CreatedByUserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string SecretHash { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; }
    public virtual OrganizationGroup Group { get; set; } = null!;
    public virtual TenantUser CreatedByUser { get; set; } = null!;
}

public class WorkspaceChatAuditEvent
{
    public long WorkspaceChatAuditEventId { get; set; }
    public int TenantId { get; set; }
    public int? OrganizationGroupId { get; set; }
    public long ActorUserId { get; set; }
    public long? WorkspaceChatMessageId { get; set; }
    public string Action { get; set; } = string.Empty;
    public string? Details { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}

public class WorkspaceChatWikiPage
{
    public long WorkspaceChatWikiPageId { get; set; }
    public int TenantId { get; set; }
    public int OrganizationGroupId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
    public int Version { get; set; } = 1;
    public long UpdatedByUserId { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public virtual OrganizationGroup Group { get; set; } = null!;
    public virtual TenantUser UpdatedByUser { get; set; } = null!;
}

public class WorkspaceChatCloudBackup
{
    public long WorkspaceChatCloudBackupId { get; set; }
    public int TenantId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long UserId { get; set; }
    public string EncryptedPayload { get; set; } = string.Empty;
    public string Salt { get; set; } = string.Empty;
    public string Iv { get; set; } = string.Empty;
    public DateTime UpdatedAtUtc { get; set; }
    public virtual OrganizationGroup Group { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
}
