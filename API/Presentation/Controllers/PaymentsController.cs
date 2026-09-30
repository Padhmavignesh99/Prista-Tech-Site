using API.Data;
using API.DTOs;
using API.Models;
using API.Security;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using System.Security.Cryptography;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.RateLimiting;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PaymentsController(
    AppDbContext dbContext,
    IHttpClientFactory httpClientFactory,
    IOptions<RazorpayOptions> razorpayOptions,
    IBackgroundTaskQueue backgroundTaskQueue,
    ILogger<PaymentsController> logger) : ControllerBase
{
    private readonly RazorpayOptions _razorpay = razorpayOptions.Value;
    private readonly IBackgroundTaskQueue _backgroundTaskQueue = backgroundTaskQueue;

    [HttpPost("razorpay/order")]
    public async Task<IActionResult> CreateRazorpayOrder(CreateRazorpayOrderRequest request, CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }

        if (!RazorpayCredentialsConfigured())
        {
            return Problem(
                statusCode: StatusCodes.Status503ServiceUnavailable,
                title: "Razorpay is not configured.",
                detail: "Configure Razorpay:KeyId and Razorpay:KeySecret in API user secrets or environment variables, then restart the API.");
        }

        var isAdmin = User.IsInRole("Admin");
        var order = await dbContext.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == request.OrderId, cancellationToken);
        if (order is null)
        {
            return NotFound("Order not found.");
        }

        if (!isAdmin && order.UserId != userId)
        {
            return Forbid();
        }

        if (order.PaymentStatus == PaymentStatus.Paid)
        {
            return BadRequest("Order already paid.");
        }

        if (!string.IsNullOrWhiteSpace(order.RazorpayOrderId))
        {
            return Ok(new RazorpayOrderResponseDto(_razorpay.KeyId, order.Id, order.RazorpayOrderId, order.TotalAmount, "INR"));
        }

        var amountPaise = checked((int)Math.Round(order.TotalAmount * 100m, MidpointRounding.AwayFromZero));
        if (amountPaise < 100)
        {
            return BadRequest(new ProblemDetails { Title = "Invalid payment amount.", Detail = "Razorpay requires an order amount of at least INR 1.00." });
        }

        var payload = JsonSerializer.Serialize(new
        {
            amount = amountPaise,
            currency = "INR",
            receipt = $"order_{order.Id}_{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}",
            payment_capture = 1
        });

        using var client = httpClientFactory.CreateClient();
        client.Timeout = TimeSpan.FromSeconds(20);
        var auth = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{_razorpay.KeyId}:{_razorpay.KeySecret}"));
        client.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", auth);

        HttpResponseMessage response;
        try
        {
            response = await client.PostAsync(
                "https://api.razorpay.com/v1/orders",
                new StringContent(payload, Encoding.UTF8, "application/json"),
                cancellationToken);
        }
        catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            return Problem(statusCode: StatusCodes.Status504GatewayTimeout, title: "Razorpay did not respond in time.", detail: "Please try the payment again.");
        }
        catch (HttpRequestException exception)
        {
            logger.LogWarning(exception, "Unable to contact Razorpay while creating payment order {OrderId}.", order.Id);
            return Problem(statusCode: StatusCodes.Status502BadGateway, title: "Unable to contact Razorpay.", detail: "Check the API server internet connection and try again.");
        }

        using (response)
        {
        if (!response.IsSuccessStatusCode)
        {
            var error = await response.Content.ReadAsStringAsync(cancellationToken);
            var providerMessage = ReadRazorpayError(error);
            logger.LogWarning("Razorpay rejected order {OrderId} with status {StatusCode}: {ProviderMessage}", order.Id, (int)response.StatusCode, providerMessage);
            return Problem(
                statusCode: StatusCodes.Status502BadGateway,
                title: "Razorpay order creation failed.",
                detail: providerMessage);
        }

        var raw = await response.Content.ReadAsStringAsync(cancellationToken);
        using var json = JsonDocument.Parse(raw);
        var razorpayOrderId = json.RootElement.GetProperty("id").GetString();

        if (string.IsNullOrWhiteSpace(razorpayOrderId))
        {
            return Problem(statusCode: StatusCodes.Status502BadGateway, title: "Razorpay returned an invalid order response.");
        }

        order.RazorpayOrderId = razorpayOrderId;
        order.UpdatedAtUtc = DateTime.UtcNow;

        dbContext.PaymentTransactions.Add(new PaymentTransaction
        {
            OrderId = order.Id,
            ProviderOrderId = razorpayOrderId,
            Amount = order.TotalAmount,
            Status = PaymentStatus.Unpaid
        });
        dbContext.PaymentAttempts.Add(new PaymentAttempt
        {
            OrderId = order.Id, ProviderOrderId = razorpayOrderId, Amount = order.TotalAmount,
            Currency = "INR", Status = "created", CreatedAtUtc = DateTime.UtcNow, UpdatedAtUtc = DateTime.UtcNow
        });

        await dbContext.SaveChangesAsync(cancellationToken);

        return Ok(new RazorpayOrderResponseDto(
            _razorpay.KeyId,
            order.Id,
            razorpayOrderId ?? string.Empty,
            order.TotalAmount,
            "INR"
        ));
        }
    }

    [HttpPost("razorpay/verify")]
    public async Task<IActionResult> VerifyPayment(VerifyPaymentRequest request)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }
        var isAdmin = User.IsInRole("Admin");
        var order = await dbContext.Orders.FirstOrDefaultAsync(o => o.Id == request.OrderId);
        if (order is null)
        {
            return NotFound("Order not found.");
        }

        if (!isAdmin && order.UserId != userId)
        {
            return Forbid();
        }

        if (order.PaymentStatus == PaymentStatus.Paid)
        {
            return string.Equals(order.RazorpayPaymentId, request.RazorpayPaymentId, StringComparison.Ordinal)
                ? Ok(new { message = "Payment was already verified." })
                : Conflict(new { code = "order_already_paid", message = "Order is already associated with another captured payment." });
        }

        if (!string.Equals(order.RazorpayOrderId, request.RazorpayOrderId, StringComparison.Ordinal))
        {
            return BadRequest("Razorpay order mismatch.");
        }

        var generated = ComputeRazorpaySignature(request.RazorpayOrderId, request.RazorpayPaymentId, _razorpay.KeySecret);
        if (!CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(generated), Encoding.UTF8.GetBytes(request.RazorpaySignature)))
        {
            order.PaymentStatus = PaymentStatus.Failed;
            await dbContext.SaveChangesAsync();
            return BadRequest("Invalid payment signature.");
        }

        await using var verificationTransaction = await dbContext.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);

        order.PaymentStatus = PaymentStatus.Paid;
        order.Status = OrderStatus.Confirmed;
        order.RazorpayPaymentId = request.RazorpayPaymentId;
        order.UpdatedAtUtc = DateTime.UtcNow;

        var paymentRow = await dbContext.PaymentTransactions
            .Where(t => t.OrderId == order.Id)
            .OrderByDescending(t => t.CreatedAtUtc)
            .FirstOrDefaultAsync();

        if (paymentRow is not null)
        {
            paymentRow.ProviderPaymentId = request.RazorpayPaymentId;
            paymentRow.Signature = request.RazorpaySignature;
            paymentRow.Status = PaymentStatus.Paid;
        }

        var attempt = await dbContext.PaymentAttempts.FirstOrDefaultAsync(x => x.ProviderOrderId == request.RazorpayOrderId);
        if (attempt is not null)
        {
            attempt.ProviderPaymentId = request.RazorpayPaymentId;
            attempt.Status = "captured";
            attempt.UpdatedAtUtc = DateTime.UtcNow;
        }

        await dbContext.SaveChangesAsync();
        await CommitInventoryForPaidOrder(order);
        await CommitPromotionForPaidOrder(order);
        await GrantSoftwareAccessForPaidOrder(order);
        dbContext.OutboxMessages.Add(new OutboxMessage { Type = "payments.payment-captured", AggregateId = order.Id.ToString(), PayloadJson = JsonSerializer.Serialize(new { order.Id, order.TotalAmount, Provider = "Razorpay" }), OccurredAtUtc = DateTime.UtcNow });
        await dbContext.SaveChangesAsync();
        await verificationTransaction.CommitAsync();
        // Send email in background so payment verification doesn't time out.
        _backgroundTaskQueue.Queue(async (sp, ct) =>
        {
            var svc = sp.GetRequiredService<IOrderEmailService>();
            await svc.SendOrderConfirmationIfNeededAsync(order.Id, ct);
        });

        return Ok(new { message = "Payment verified successfully." });
    }

    [AllowAnonymous]
    [HttpPost("razorpay/webhook")]
    [EnableRateLimiting("payment-webhook")]
    public async Task<IActionResult> RazorpayWebhook()
    {
        if (!Request.Headers.TryGetValue("X-Razorpay-Signature", out var signatureHeader))
        {
            return Unauthorized();
        }

        using var reader = new StreamReader(Request.Body);
        var body = await reader.ReadToEndAsync();
        var expected = ComputeWebhookSignature(body, _razorpay.WebhookSecret);
        var incomingSignature = signatureHeader.ToString();
        if (!CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(expected), Encoding.UTF8.GetBytes(incomingSignature)))
        {
            return Unauthorized();
        }

        using var payload = JsonDocument.Parse(body);
        var eventName = payload.RootElement.GetProperty("event").GetString() ?? "unknown";
        var eventKey = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(body))).ToLowerInvariant();
        if (await dbContext.WebhookReceipts.AnyAsync(x => x.Provider == "Razorpay" && x.EventKey == eventKey)) return Ok();

        var receipt = new WebhookReceipt { Provider = "Razorpay", EventKey = eventKey, EventType = eventName, ReceivedAtUtc = DateTime.UtcNow };
        dbContext.WebhookReceipts.Add(receipt);
        try { await dbContext.SaveChangesAsync(); }
        catch (DbUpdateException) { return Ok(); }

        if (eventName != "payment.captured")
        {
            receipt.ProcessedAtUtc = DateTime.UtcNow;
            await dbContext.SaveChangesAsync();
            return Ok();
        }

        var entity = payload.RootElement.GetProperty("payload").GetProperty("payment").GetProperty("entity");
        var razorpayOrderId = entity.GetProperty("order_id").GetString();
        var razorpayPaymentId = entity.GetProperty("id").GetString();
        var amountPaise = entity.GetProperty("amount").GetInt32();
        var order = await dbContext.Orders.FirstOrDefaultAsync(o => o.RazorpayOrderId == razorpayOrderId);
        if (order is null)
        {
            receipt.Failure = "Order not found.";
            await dbContext.SaveChangesAsync();
            return Ok();
        }
        if (amountPaise != checked((int)Math.Round(order.TotalAmount * 100m, MidpointRounding.AwayFromZero)))
        {
            receipt.Failure = "Captured amount did not match the server-owned order total.";
            await dbContext.SaveChangesAsync();
            return Ok();
        }
        if (order.PaymentStatus == PaymentStatus.Paid)
        {
            receipt.ProcessedAtUtc = DateTime.UtcNow;
            await dbContext.SaveChangesAsync();
            return Ok();
        }

        await using var paymentTransaction = await dbContext.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        order.PaymentStatus = PaymentStatus.Paid;
        order.Status = OrderStatus.Confirmed;
        order.RazorpayPaymentId = razorpayPaymentId;
        order.UpdatedAtUtc = DateTime.UtcNow;
        var attempt = await dbContext.PaymentAttempts.FirstOrDefaultAsync(x => x.ProviderOrderId == razorpayOrderId);
        if (attempt is not null) { attempt.ProviderPaymentId = razorpayPaymentId; attempt.Status = "captured"; attempt.UpdatedAtUtc = DateTime.UtcNow; }
        dbContext.PaymentTransactions.Add(new PaymentTransaction
        {
            OrderId = order.Id, ProviderOrderId = razorpayOrderId, ProviderPaymentId = razorpayPaymentId,
            Amount = amountPaise / 100m, Status = PaymentStatus.Paid, Signature = incomingSignature
        });
        await dbContext.SaveChangesAsync();
        await CommitInventoryForPaidOrder(order);
        await CommitPromotionForPaidOrder(order);
        await GrantSoftwareAccessForPaidOrder(order);
        receipt.ProcessedAtUtc = DateTime.UtcNow;
        dbContext.OutboxMessages.Add(new OutboxMessage { Type = "payments.payment-captured", AggregateId = order.Id.ToString(), PayloadJson = JsonSerializer.Serialize(new { order.Id, order.TotalAmount, Provider = "Razorpay" }), OccurredAtUtc = DateTime.UtcNow });
        await dbContext.SaveChangesAsync();
        await paymentTransaction.CommitAsync();
        _backgroundTaskQueue.Queue(async (sp, ct) =>
        {
            var svc = sp.GetRequiredService<IOrderEmailService>();
            await svc.SendOrderConfirmationIfNeededAsync(order.Id, ct);
        });
        return Ok();
    }

    private async Task CommitInventoryForPaidOrder(Order order)
    {
        if (!order.CheckoutQuoteId.HasValue) return;
        var reservations = await dbContext.InventoryReservations.Include(x => x.InventoryItem)
            .Where(x => x.CheckoutQuoteId == order.CheckoutQuoteId && x.Status == InventoryReservationStatus.Active).ToListAsync();
        foreach (var reservation in reservations)
        {
            if (reservation.InventoryItem.OnHand < reservation.Quantity) throw new InvalidOperationException("Reserved inventory is no longer available.");
            reservation.InventoryItem.OnHand -= reservation.Quantity;
            reservation.Status = InventoryReservationStatus.Committed;
            dbContext.StockMovements.Add(new StockMovement { InventoryItemId = reservation.InventoryItemId, QuantityDelta = -reservation.Quantity, Reason = "sale", Reference = $"order:{order.Id}", ActorUserId = order.UserId, CreatedAtUtc = DateTime.UtcNow });
        }
        await dbContext.SaveChangesAsync();
    }

    private async Task CommitPromotionForPaidOrder(Order order)
    {
        if (!order.CheckoutQuoteId.HasValue) return;
        var quote = await dbContext.CheckoutQuotes.AsNoTracking().FirstOrDefaultAsync(x => x.Id == order.CheckoutQuoteId.Value);
        if (quote is null || string.IsNullOrWhiteSpace(quote.CouponCode) || quote.DiscountAmount <= 0) return;
        if (await dbContext.PromotionRedemptions.AnyAsync(x => x.OrderId == order.Id)) return;
        var promotion = await dbContext.Promotions.FirstOrDefaultAsync(x => x.Code == quote.CouponCode);
        if (promotion is null) return;
        dbContext.PromotionRedemptions.Add(new PromotionRedemption
        {
            PromotionId = promotion.Id,
            UserId = order.UserId,
            OrderId = order.Id,
            DiscountAmount = quote.DiscountAmount,
            RedeemedAtUtc = DateTime.UtcNow
        });
        await dbContext.SaveChangesAsync();
    }

    private static string ComputeRazorpaySignature(string orderId, string paymentId, string keySecret)
    {
        var payload = $"{orderId}|{paymentId}";
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(keySecret));
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
        return Convert.ToHexString(hash).ToLowerInvariant();
    }

    private static string ComputeWebhookSignature(string payload, string webhookSecret)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(webhookSecret));
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
        return Convert.ToHexString(hash).ToLowerInvariant();
    }

    private async Task GrantSoftwareAccessForPaidOrder(Order order)
    {
        if (order.PaymentStatus != PaymentStatus.Paid)
        {
            return;
        }

        var context = await ResolveCurrentTenantUserContext(order.UserId);
        if (context is null)
        {
            return;
        }

        var orderItems = await dbContext.OrderItems
            .AsNoTracking()
            .Where(i => i.OrderId == order.Id)
            .ToListAsync();

        if (orderItems.Count == 0)
        {
            return;
        }

        var productIds = orderItems.Select(i => i.ProductId).Distinct().ToList();
        var softwareProducts = await dbContext.Products
            .AsNoTracking()
            .Where(p =>
                productIds.Contains(p.ProductId) &&
                p.IsActive != false &&
                (p.IsApp == true || (p.ProductCategory.Type ?? string.Empty).ToLower() == "software"))
            .ToDictionaryAsync(p => p.ProductId);

        if (softwareProducts.Count == 0)
        {
            return;
        }

        var allPlans = await dbContext.ProductPlans
            .AsNoTracking()
            .Where(p => productIds.Contains(p.ProductId) && p.IsActive != false && p.DurationInMonths > 0)
            .ToListAsync();

        var now = DateTime.UtcNow;
        var softwareSubscriptionCreated = false;
        foreach (var item in orderItems)
        {
            if (!softwareProducts.ContainsKey(item.ProductId))
            {
                continue;
            }

            var matchedPlan = ResolvePaidPlan(allPlans.Where(p => p.ProductId == item.ProductId &&
                (!item.ProductPlanId.HasValue || p.ProductPlanId == item.ProductPlanId.Value)), item.UnitPrice);

            if (matchedPlan.Plan is null)
            {
                continue;
            }

            var durationMonths = Math.Max(1, matchedPlan.DurationInMonths);
            var startOn = now;
            var expiredOn = now.AddMonths(durationMonths);

            var existingSubscription = await dbContext.Subscriptions
                .Where(s => s.TenantId == context.TenantId &&
                            s.ProductId == item.ProductId &&
                            s.CreatedBy == context.TenantUserId &&
                            s.IsActive != false)
                .OrderByDescending(s => s.ExpiredOn)
                .FirstOrDefaultAsync();

            if (existingSubscription is not null && existingSubscription.ExpiredOn > now)
            {
                startOn = existingSubscription.ExpiredOn;
                expiredOn = startOn.AddMonths(durationMonths);
            }

            var subscription = new Subscription
            {
                TenantId = context.TenantId,
                ProductId = item.ProductId,
                ProductPlanId = matchedPlan.Plan.ProductPlanId,
                PlanType = matchedPlan.IsGroupPlan ? "Group Plan" : "Individual Plan",
                PaymentId = order.Id,
                RazorPayPaymentId = order.RazorpayPaymentId ?? string.Empty,
                NoOfLicenses = Math.Max(1, matchedPlan.LicenseCount) * Math.Max(1, item.Quantity),
                DurationInMonths = durationMonths,
                StartOn = startOn,
                ExpiredOn = expiredOn,
                IsExpired = false,
                CreatedBy = context.TenantUserId,
                IsActive = true
            };

            dbContext.Subscriptions.Add(subscription);
            await dbContext.SaveChangesAsync();

            var userApp = await dbContext.UserApplications
                .FirstOrDefaultAsync(x => x.TenantId == context.TenantId && x.UserId == order.UserId && x.ProductId == item.ProductId);

            if (userApp is null)
            {
                dbContext.UserApplications.Add(new UserApplication
                {
                    TenantId = context.TenantId,
                    UserId = order.UserId,
                    ProductId = item.ProductId,
                    SubscriptionId = subscription.SubscriptionId,
                    IsActive = true,
                    InstalledAtUtc = now
                });
            }
            else
            {
                userApp.SubscriptionId = subscription.SubscriptionId;
                userApp.IsActive = true;
            }

            await dbContext.SaveChangesAsync();
            softwareSubscriptionCreated = true;
        }

        if (!softwareSubscriptionCreated)
        {
            return;
        }

    }

    private static (ProductPlan? Plan, bool IsGroupPlan, int DurationInMonths, int LicenseCount) ResolvePaidPlan(
        IEnumerable<ProductPlan> plans,
        decimal unitPrice)
    {
        return plans
            .SelectMany(plan =>
            {
                return new List<(ProductPlan Plan, bool IsGroupPlan, decimal Price, int DurationInMonths, int LicenseCount)>
                {
                    (plan, plan.PlanType == "Group", plan.Price, GetEffectiveDurationMonths(plan), Math.Max(1, plan.NoOfLicensesAssigned))
                };
            })
            .OrderBy(x => Math.Abs(x.Price - unitPrice))
            .ThenByDescending(x => x.IsGroupPlan)
            .ThenBy(x => x.DurationInMonths)
            .Select(x => ((ProductPlan?)x.Plan, x.IsGroupPlan, x.DurationInMonths, x.LicenseCount))
            .FirstOrDefault();
    }

    private bool RazorpayCredentialsConfigured() =>
        !string.IsNullOrWhiteSpace(_razorpay.KeyId) &&
        !string.IsNullOrWhiteSpace(_razorpay.KeySecret) &&
        _razorpay.KeyId.StartsWith("rzp_", StringComparison.Ordinal);

    private static string ReadRazorpayError(string raw)
    {
        try
        {
            using var json = JsonDocument.Parse(raw);
            if (json.RootElement.TryGetProperty("error", out var error) &&
                error.TryGetProperty("description", out var description) &&
                !string.IsNullOrWhiteSpace(description.GetString()))
            {
                return description.GetString()!;
            }
        }
        catch (JsonException) { }

        return "The payment provider rejected the order. Verify the Razorpay key ID, secret, account mode, and account status.";
    }

    // A free-month offer extends the purchased subscription; it is not a
    // separate plan or a second purchase.
    private static int GetEffectiveDurationMonths(ProductPlan plan) =>
        Math.Max(1, plan.DurationInMonths) +
        (plan.FreePlan ? Math.Max(0, plan.FreeMonth ?? 0) : 0);

    private async Task<CurrentTenantUserContext?> ResolveCurrentTenantUserContext(long identityUserId)
    {
        var tenantUser = await dbContext.TenantUsers
            .AsNoTracking()
            .Where(u => u.UserId == identityUserId)
            .Select(u => new { u.UserId, u.TenantId })
            .FirstOrDefaultAsync();

        if (tenantUser is null)
        {
            return null;
        }

        var tenantId = tenantUser.TenantId > 0 ? tenantUser.TenantId : 1;
        return new CurrentTenantUserContext(tenantId, tenantUser.UserId);
    }

    private sealed record CurrentTenantUserContext(int TenantId, long TenantUserId);
}
