namespace API.Models;

public class WorkspaceChatUserSettings
{
    public long WorkspaceChatUserSettingsId { get; set; }
    public long UserId { get; set; }
    public bool ShowPresence { get; set; } = true;
    public bool SendReadReceipts { get; set; } = true;
    public string ProfileVisibility { get; set; } = "contacts";
    public string GroupInviteEligibility { get; set; } = "everyone";
    public int? DefaultDisappearingMessagesHours { get; set; }
    public string DirectNotificationLevel { get; set; } = "all";
    public string GroupNotificationLevel { get; set; } = "highlights";
    public string CallNotificationLevel { get; set; } = "all";
    public string NotificationSound { get; set; } = "default";
    public bool NotificationVibration { get; set; } = true;
    public bool ShowNotificationPreview { get; set; }
    public string Theme { get; set; } = "system";
    public string? Wallpaper { get; set; }
    public string Density { get; set; } = "comfortable";
    public string FontSize { get; set; } = "medium";
    public string WifiAutoDownload { get; set; } = "all";
    public string CellularAutoDownload { get; set; } = "none";
    public string RoamingAutoDownload { get; set; } = "none";
    public string UploadQuality { get; set; } = "standard";
    public string Language { get; set; } = "en";
    public bool ReduceMotion { get; set; }
    public bool HighContrast { get; set; }
    public bool EndToEndEncryptionEnabled { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public virtual TenantUser User { get; set; } = null!;
}

public class WorkspaceChatMessageDeletion
{
    public long WorkspaceChatMessageDeletionId { get; set; }
    public long WorkspaceChatMessageId { get; set; }
    public long UserId { get; set; }
    public DateTime DeletedAtUtc { get; set; }
    public virtual WorkspaceChatMessage Message { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
}

public class WorkspaceChatSavedMessage
{
    public long WorkspaceChatSavedMessageId { get; set; }
    public long WorkspaceChatMessageId { get; set; }
    public long UserId { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public virtual WorkspaceChatMessage Message { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
}

public class WorkspaceChatMessageEditVersion
{
    public long WorkspaceChatMessageEditVersionId { get; set; }
    public long WorkspaceChatMessageId { get; set; }
    public long EditedByUserId { get; set; }
    public long? EncryptionEpochId { get; set; }
    public string? EncryptedPayload { get; set; }
    public string? EncryptionNonce { get; set; }
    public string? LegacyBody { get; set; }
    public DateTime EditedAtUtc { get; set; }
    public virtual WorkspaceChatMessage Message { get; set; } = null!;
}

public class WorkspaceChatEncryptionEpoch
{
    public long WorkspaceChatEncryptionEpochId { get; set; }
    public int OrganizationGroupId { get; set; }
    public int EpochNumber { get; set; }
    public long CreatedByUserId { get; set; }
    public string Reason { get; set; } = "created";
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? RetiredAtUtc { get; set; }
    public virtual OrganizationGroup Group { get; set; } = null!;
    public virtual ICollection<WorkspaceChatEncryptionEpochEnvelope> Envelopes { get; set; } = new List<WorkspaceChatEncryptionEpochEnvelope>();
}

public class WorkspaceChatEncryptionEpochEnvelope
{
    public long WorkspaceChatEncryptionEpochEnvelopeId { get; set; }
    public long WorkspaceChatEncryptionEpochId { get; set; }
    public long RecipientUserId { get; set; }
    public Guid RecipientDeviceKeyId { get; set; }
    public string WrappedKey { get; set; } = string.Empty;
    public string EphemeralPublicKeyJwk { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public virtual WorkspaceChatEncryptionEpoch Epoch { get; set; } = null!;
}

public class WorkspaceChatConversationInvite
{
    public long WorkspaceChatConversationInviteId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long CreatedByUserId { get; set; }
    public string TokenHash { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public DateTime? RevokedAtUtc { get; set; }
    public int UseCount { get; set; }
    public virtual OrganizationGroup Group { get; set; } = null!;
}
