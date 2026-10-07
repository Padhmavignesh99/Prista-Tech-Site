namespace API.Models;

public class ChatBrainThread
{
    public long ChatBrainThreadId { get; set; }
    public int TenantId { get; set; }
    public long UserId { get; set; }
    public string Title { get; set; } = "New chat";
    public string ModelId { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public virtual Tenant Tenant { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
    public virtual ICollection<ChatBrainMessage> Messages { get; set; } = new List<ChatBrainMessage>();
    public virtual ICollection<ChatBrainAttachment> Attachments { get; set; } = new List<ChatBrainAttachment>();
}

public class ChatBrainMessage
{
    public long ChatBrainMessageId { get; set; }
    public long ChatBrainThreadId { get; set; }
    public long? ParentUserMessageId { get; set; }
    public string Role { get; set; } = "user";
    public string Content { get; set; } = string.Empty;
    public string Status { get; set; } = "completed";
    public string? ModelId { get; set; }
    public bool UsedWebSearch { get; set; }
    public string? CitationsJson { get; set; }
    public string? ProviderRequestId { get; set; }
    public int InputTokens { get; set; }
    public int OutputTokens { get; set; }
    public int VariantIndex { get; set; } = 1;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
    public virtual ChatBrainThread Thread { get; set; } = null!;
    public virtual ICollection<ChatBrainAttachment> Attachments { get; set; } = new List<ChatBrainAttachment>();
    public virtual ICollection<ChatBrainFeedback> Feedback { get; set; } = new List<ChatBrainFeedback>();
}

public class ChatBrainAttachment
{
    public long ChatBrainAttachmentId { get; set; }
    public long ChatBrainThreadId { get; set; }
    public long? ChatBrainMessageId { get; set; }
    public string OriginalName { get; set; } = string.Empty;
    public string StoredName { get; set; } = string.Empty;
    public string ContentType { get; set; } = "application/octet-stream";
    public long SizeBytes { get; set; }
    public bool IsGenerated { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public virtual ChatBrainThread Thread { get; set; } = null!;
    public virtual ChatBrainMessage? Message { get; set; }
}

public class ChatBrainFeedback
{
    public long ChatBrainFeedbackId { get; set; }
    public long ChatBrainMessageId { get; set; }
    public long UserId { get; set; }
    public int Rating { get; set; }
    public string? Comment { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public virtual ChatBrainMessage Message { get; set; } = null!;
    public virtual TenantUser User { get; set; } = null!;
}
