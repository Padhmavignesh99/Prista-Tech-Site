namespace API.Models;

public sealed class ApplicationActionExecution
{
    public int TenantId { get; set; }
    public long UserId { get; set; }
    public Guid ExecutionId { get; set; }
    public string ActionName { get; set; } = "";
    public string InputHash { get; set; } = "";
    public string Status { get; set; } = "running";
    public int? HttpStatus { get; set; }
    public string ResultJson { get; set; } = "{}";
    public DateTime StartedAtUtc { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
}
