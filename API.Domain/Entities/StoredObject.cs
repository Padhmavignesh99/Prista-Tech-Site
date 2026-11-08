namespace API.Models;

/// <summary>Tenant-scoped application objects. Payloads are kept out of metadata queries.</summary>
public sealed class StoredObject
{
    public Guid StoredObjectId { get; set; }
    public int TenantId { get; set; }
    public long OwnerId { get; set; }
    public string Area { get; set; } = "";
    public string ObjectKey { get; set; } = "";
    public string KeyHash { get; set; } = "";
    public string ContentHash { get; set; } = "";
    public byte[] Content { get; set; } = [];
    public long SizeBytes { get; set; }
    public bool IsDirectory { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
}
