using API.Data;
using API.DTOs;
using API.Mappers;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrderCancellationsController(AppDbContext dbContext, IBackgroundTaskQueue backgroundTaskQueue) : ControllerBase
{
    [HttpGet("mine")]
    public async Task<IActionResult> MyRequests()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var requests = await dbContext.OrderCancellationRequests
            .AsNoTracking()
            .Include(c => c.Order)
            .ThenInclude(o => o!.Items)
            .Include(c => c.User)
            .Where(c => c.UserId == userId)
            .OrderByDescending(c => c.CreatedAtUtc)
            .ToListAsync();
        return Ok(requests.Select(c => c.ToDto(c.User is null ? null : c.User.ToDto([]))));
    }

    [Authorize(Roles = "Admin")]
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var requests = await dbContext.OrderCancellationRequests
            .AsNoTracking()
            .Include(c => c.Order)
            .ThenInclude(o => o!.Items)
            .Include(c => c.User)
            .OrderByDescending(c => c.CreatedAtUtc)
            .ToListAsync();
        return Ok(requests.Select(c => c.ToDto(c.User is null ? null : c.User.ToDto([]))));
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}/review")]
    public async Task<IActionResult> Review(int id, CancellationReviewDto request)
    {
        var cancellation = await dbContext.OrderCancellationRequests
            .Include(c => c.Order)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (cancellation is null)
        {
            return NotFound();
        }

        if (cancellation.Status != CancellationStatus.Requested)
        {
            return BadRequest("Request is already processed.");
        }

        cancellation.Status = request.Approve ? CancellationStatus.Approved : CancellationStatus.Rejected;
        cancellation.ReviewComment = request.Comment;
        cancellation.ReviewedAtUtc = DateTime.UtcNow;
        var reviewerClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        cancellation.ReviewedByUserId = long.TryParse(reviewerClaim, out var reviewerId) ? reviewerId : null;

        var previousStatus = cancellation.Order?.Status;

        if (request.Approve && cancellation.Order is not null)
        {
            cancellation.Order.Status = OrderStatus.Cancelled;
            if (cancellation.Order.PaymentStatus == PaymentStatus.Paid)
            {
                cancellation.Order.PaymentStatus = PaymentStatus.Refunded;
            }
            cancellation.Order.UpdatedAtUtc = DateTime.UtcNow;
        }

        await dbContext.SaveChangesAsync();

        if (previousStatus != cancellation.Order?.Status && cancellation.Order?.Status is OrderStatus.Cancelled or OrderStatus.Returned)
        {
            QueueStatusEmail(cancellation.Order.Id);
        }

        return Ok(cancellation.ToDto());
    }

    private void QueueStatusEmail(int orderId)
    {
        backgroundTaskQueue.Queue(async (sp, ct) =>
        {
            var svc = sp.GetRequiredService<IOrderEmailService>();
            await svc.SendOrderStatusEmailAsync(orderId, ct);
        });
    }
}
