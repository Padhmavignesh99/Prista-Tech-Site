using System.ComponentModel.DataAnnotations;

namespace API.Models;

public class CareerSubmission
{
    public int CareerSubmissionId { get; set; }

    [MaxLength(160)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(200)]
    public string Email { get; set; } = string.Empty;

    [MaxLength(30)]
    public string? Phone { get; set; }

    [MaxLength(160)]
    public string Position { get; set; } = string.Empty;

    public decimal ExperienceYears { get; set; }

    [MaxLength(2000)]
    public string? Message { get; set; }

    [MaxLength(260)]
    public string? ResumeFileName { get; set; }

    public byte[] ResumePdf { get; set; } = [];

    public bool IsRead { get; set; }

    public DateTime? ReadAtUtc { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public DateTime UpdatedAtUtc { get; set; }
}

