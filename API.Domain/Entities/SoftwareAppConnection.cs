namespace API.Models;

public sealed class SoftwareAppConnection
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public int TenantId { get; set; }
    public long UserId { get; set; }
    public int SoftwareAppId { get; set; }
    public int? GroupId { get; set; }
    public string ContextKey { get; set; } = "";
    public string State { get; set; } = "not_connected";
    public string? ExternalUserId { get; set; }
    public string? ExternalTenantId { get; set; }
    // Encrypted by ASP.NET Data Protection; never returned to browsers or agents.
    [System.Text.Json.Serialization.JsonIgnore]
    public string? ProtectedCredentials { get; set; }
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}

public sealed class SoftwareAppConnectionTicket
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string TokenHash { get; set; } = "";
    public Guid ConnectionId { get; set; }
    public long LoginSessionId { get; set; }
    public Guid ExecutionId { get; set; }
    public string Purpose { get; set; } = "";
    public string? CodeChallenge { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    [System.ComponentModel.DataAnnotations.ConcurrencyCheck]
    public DateTime? ConsumedAtUtc { get; set; }
}
