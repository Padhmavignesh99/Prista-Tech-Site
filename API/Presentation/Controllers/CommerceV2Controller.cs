using System.Security.Claims;
using API.DTOs;
using API.Presentation.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace API.Controllers;

[ApiController]
[Authorize]
[EnableRateLimiting("checkout")]
public sealed class CheckoutV2Controller(ICommerceQuoteService commerce) : ControllerBase
{
    [HttpPost("api/v2/checkout/quotes")]
    public async Task<IActionResult> CreateQuote(CreateCheckoutQuoteRequest request, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var result = await commerce.CreateQuote(userId, request, cancellationToken);
        return ToActionResult(result);
    }

    [HttpPost("api/v2/orders")]
    public async Task<IActionResult> CreateOrder(CreateV2OrderRequest request, [FromHeader(Name = "Idempotency-Key")] string? idempotencyKey, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var result = await commerce.CreateOrder(userId, request.QuoteId, idempotencyKey ?? string.Empty, cancellationToken);
        return ToActionResult(result);
    }

    private bool TryGetUserId(out long userId) => long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);
    private ObjectResult ToActionResult<T>(CommerceOperationResult<T> result) =>
        StatusCode(result.StatusCode, result.Succeeded ? result.Value : new ProblemDetails
        {
            Status = result.StatusCode, Title = result.Message, Type = $"https://pristatech.example/problems/{result.Code}",
            Extensions = { ["code"] = result.Code, ["traceId"] = HttpContext.TraceIdentifier }
        });
}
