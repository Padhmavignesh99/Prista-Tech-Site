using API.Data;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class EmailController(AppDbContext dbContext, IEmailSender emailSender, IOrderEmailService orderEmailService) : ControllerBase
{
    [HttpPost("test"), Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("authentication")]
    public async Task<IActionResult> SendTestEmail(CancellationToken cancellationToken)
    {
        var toEmail =
            User.FindFirstValue(JwtRegisteredClaimNames.Email) ??
            User.FindFirstValue(ClaimTypes.Email);

        if (string.IsNullOrWhiteSpace(toEmail))
        {
            return BadRequest("User email claim is missing.");
        }

        try
        {
            await emailSender.SendAsync(
                new EmailMessage(
                    ToEmail: toEmail,
                    Subject: "Prista Tech - Test Email",
                    HtmlBody: "<p>Email configuration looks OK.</p>",
                    TextBody: "Email configuration looks OK."),
                cancellationToken);

            return Ok(new { message = "Test email sent." });
        }
        catch (Exception)
        {
            return BadRequest(new { message = "The test email could not be delivered." });
        }
    }

    [HttpPost("order-confirmation/{orderId:int}")]
    public async Task<IActionResult> SendOrderConfirmation(int orderId, CancellationToken cancellationToken)
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var isAdmin = User.IsInRole("Admin");

        var order = await dbContext.Orders.AsNoTracking().FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken);
        if (order is null)
        {
            return NotFound("Order not found.");
        }

        if (!isAdmin && order.UserId != userId)
        {
            return Forbid();
        }

        var result = await orderEmailService.SendOrderConfirmationIfNeededAsync(orderId, cancellationToken);

        // Avoid leaking SMTP/provider details to non-admin users.
        if (!isAdmin && result.Error is not null)
        {
            result = result with { Error = "Email send failed. Please contact support or try again later." };
        }

        return Ok(result);
    }
}
