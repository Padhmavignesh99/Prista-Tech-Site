using API.Data;
using API.DTOs;
using API.Mappers;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CareersController(AppDbContext dbContext) : ControllerBase
{
    private const int MaxResumeBytes = 5 * 1024 * 1024;

    [HttpPost]
    [AllowAnonymous]
    [RequestSizeLimit(MaxResumeBytes + 256_000)]
    public async Task<IActionResult> Create([FromForm] CreateCareerSubmissionRequest request)
    {
        var file = request.ResumePdf;
        if (file is null || file.Length == 0)
        {
            return BadRequest("Resume PDF is required.");
        }

        if (file.Length > MaxResumeBytes)
        {
            return BadRequest("Resume PDF must be 5MB or smaller.");
        }

        var fileName = (file.FileName ?? string.Empty).Trim();
        if (!fileName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest("Resume must be a PDF file.");
        }

        if (!string.Equals(file.ContentType, "application/pdf", StringComparison.OrdinalIgnoreCase)
            && !string.Equals(file.ContentType, "application/octet-stream", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest("Invalid resume content type.");
        }

        byte[] pdfBytes;
        await using (var stream = new MemoryStream())
        {
            await file.CopyToAsync(stream);
            pdfBytes = stream.ToArray();
        }

        if (pdfBytes.Length == 0)
        {
            return BadRequest("Resume PDF is empty.");
        }

        var now = DateTime.UtcNow;
        var submission = new CareerSubmission
        {
            FullName = request.FullName.Trim(),
            Email = request.Email.Trim().ToLowerInvariant(),
            Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
            Position = request.Position.Trim(),
            ExperienceYears = request.ExperienceYears,
            Message = string.IsNullOrWhiteSpace(request.Message) ? null : request.Message.Trim(),
            ResumeFileName = string.IsNullOrWhiteSpace(fileName) ? "resume.pdf" : fileName,
            ResumePdf = pdfBytes,
            IsRead = false,
            ReadAtUtc = null,
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };

        dbContext.CareerSubmissions.Add(submission);
        await dbContext.SaveChangesAsync();

        return Ok(submission.ToDto());
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAll()
    {
        var items = await dbContext.CareerSubmissions
            .AsNoTracking()
            .OrderByDescending(c => c.CreatedAtUtc)
            .Select(c => c.ToDto())
            .ToListAsync();

        return Ok(items);
    }

    [HttpGet("{id:int}/resume")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetResume(int id)
    {
        var data = await dbContext.CareerSubmissions
            .AsNoTracking()
            .Where(c => c.CareerSubmissionId == id)
            .Select(c => new { c.ResumePdf, c.ResumeFileName })
            .FirstOrDefaultAsync();

        if (data is null)
        {
            return NotFound();
        }

        if (data.ResumePdf is null || data.ResumePdf.Length == 0)
        {
            return NotFound("Resume not found.");
        }

        Response.Headers.ContentDisposition = "inline";
        return File(data.ResumePdf, "application/pdf", fileDownloadName: data.ResumeFileName ?? "resume.pdf", enableRangeProcessing: true);
    }

    [HttpPut("{id:int}/read")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetRead(int id, [FromQuery] bool isRead)
    {
        var submission = await dbContext.CareerSubmissions.FirstOrDefaultAsync(c => c.CareerSubmissionId == id);
        if (submission is null)
        {
            return NotFound();
        }

        submission.IsRead = isRead;
        submission.ReadAtUtc = isRead ? DateTime.UtcNow : null;
        submission.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();

        return Ok(submission.ToDto());
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var submission = await dbContext.CareerSubmissions.FirstOrDefaultAsync(c => c.CareerSubmissionId == id);
        if (submission is null)
        {
            return NotFound();
        }

        dbContext.CareerSubmissions.Remove(submission);
        await dbContext.SaveChangesAsync();
        return NoContent();
    }
}
