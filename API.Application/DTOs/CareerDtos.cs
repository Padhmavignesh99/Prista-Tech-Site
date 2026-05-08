using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public record CareerSubmissionResponseDto(
    int CareerSubmissionId,
    string FullName,
    string Email,
    string? Phone,
    string Position,
    decimal ExperienceYears,
    string? Message,
    bool IsRead,
    DateTime? ReadAtUtc,
    DateTime CreatedAtUtc,
    string? ResumeFileName
);

public class CreateCareerSubmissionRequest
{
    [Required, StringLength(160, MinimumLength = 2)]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress, StringLength(200, MinimumLength = 3)]
    public string Email { get; set; } = string.Empty;

    [StringLength(30)]
    public string? Phone { get; set; }

    [Required, StringLength(160, MinimumLength = 2)]
    public string Position { get; set; } = string.Empty;

    [Range(typeof(decimal), "0", "80")]
    public decimal ExperienceYears { get; set; }

    [StringLength(2000)]
    public string? Message { get; set; }

    public IFormFile? ResumePdf { get; set; }
}

