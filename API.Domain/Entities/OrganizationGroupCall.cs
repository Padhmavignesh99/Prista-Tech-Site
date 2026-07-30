namespace API.Models;

public class OrganizationGroupCall
{
    public long OrganizationGroupCallId { get; set; }
    public int OrganizationGroupId { get; set; }
    public long CallerUserId { get; set; }
    public long ReceiverUserId { get; set; }
    public string CallType { get; set; } = "audio";
    public string Status { get; set; } = "ringing";
    public DateTime StartedAtUtc { get; set; }
    public DateTime? AnsweredAtUtc { get; set; }
    public DateTime? EndedAtUtc { get; set; }
    public int DurationSeconds { get; set; }
    public string? EndReason { get; set; }
}
