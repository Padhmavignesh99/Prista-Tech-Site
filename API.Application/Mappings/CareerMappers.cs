using API.DTOs;
using API.Models;

namespace API.Mappers;

public static class CareerMappers
{
    public static CareerSubmissionResponseDto ToDto(this CareerSubmission submission)
    {
        return new CareerSubmissionResponseDto(
            CareerSubmissionId: submission.CareerSubmissionId,
            FullName: submission.FullName,
            Email: submission.Email,
            Phone: submission.Phone,
            Position: submission.Position,
            ExperienceYears: submission.ExperienceYears,
            Message: submission.Message,
            IsRead: submission.IsRead,
            ReadAtUtc: submission.ReadAtUtc,
            CreatedAtUtc: submission.CreatedAtUtc,
            ResumeFileName: submission.ResumeFileName
        );
    }
}

