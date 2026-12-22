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
using System.Text.Json.Serialization;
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

        if (!RazorpayGateway.Configured(_razorpay))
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

        if (Closed(order)) return Conflict("This order cannot accept a payment.");
        if (!string.IsNullOrWhiteSpace(order.RazorpayOrderId))
        {
            return Ok(new RazorpayOrderResponseDto(_razorpay.KeyId, order.Id, order.RazorpayOrderId, order.TotalAmount, "INR"));
        }

        if (order.TotalAmount > int.MaxValue / 100m || order.TotalAmount <= 0) return BadRequest("Invalid payment amount.");
        var amountPaise = (int)Paise(order.TotalAmount);
        if (amountPaise < 100)
        {
            return BadRequest(new ProblemDetails { Title = "Invalid payment amount.", Detail = "Razorpay requires an order amount of at least INR 1.00." });
        }

        var receipt = $"order_{order.Id}_{Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(10))}";
        var payload = JsonSerializer.Serialize(new
        {
            amount = amountPaise,
            currency = "INR",
            receipt,
            payment_capture = 1
        });

        using var client = RazorpayGateway.Create(httpClientFactory, _razorpay);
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
            logger.LogWarning("Unable to contact Razorpay while creating payment order {OrderId}. Failure type {ErrorType}", order.Id, exception.GetType().Name);
            return Problem(statusCode: StatusCodes.Status502BadGateway, title: "Unable to contact Razorpay.", detail: "Check the API server internet connection and try again.");
        }

        using var providerResponse = response;
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Razorpay rejected order {OrderId} with status {StatusCode}.", order.Id, (int)response.StatusCode);
            return Problem(statusCode: StatusCodes.Status502BadGateway, title: "Razorpay order creation failed.");
        }

        ProviderOrder? created;
        try { created = await response.Content.ReadFromJsonAsync<ProviderOrder>(cancellationToken); }
        catch (Exception ex) when (ex is JsonException or NotSupportedException) { created = null; }
        if (created is null || !RazorpayGateway.ProviderId(created.Id, "order_") || created.Amount != amountPaise ||
            created.Currency != "INR" || created.Receipt != receipt || created.Status != "created")
            return Problem(statusCode: 502, title: "Razorpay returned an invalid order response.");
        var razorpayOrderId = created.Id!;
        // Do not bind a provider response to an order that changed during the network round trip.
        await using var binding = await dbContext.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, cancellationToken);
        await dbContext.Entry(order).ReloadAsync(cancellationToken);
        if (dbContext.Entry(order).State == EntityState.Detached) return NotFound();
        if (!isAdmin && order.UserId != userId) return Forbid();
        if (Closed(order) || order.PaymentStatus == PaymentStatus.Paid || Paise(order.TotalAmount) != amountPaise)
            return Conflict("Order changed during checkout.");
        if (!string.IsNullOrWhiteSpace(order.RazorpayOrderId))
            return Ok(new RazorpayOrderResponseDto(_razorpay.KeyId, order.Id, order.RazorpayOrderId, order.TotalAmount, "INR"));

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
        await binding.CommitAsync(cancellationToken);

        return Ok(new RazorpayOrderResponseDto(
            _razorpay.KeyId,
            order.Id,
            razorpayOrderId,
            order.TotalAmount,
            "INR"
        ));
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

        if (Closed(order)) return Conflict("This order cannot accept a payment.");
        if (order.RazorpayOrderId != request.RazorpayOrderId || !RazorpayGateway.ProviderId(request.RazorpayPaymentId, "pay_"))
            return BadRequest("Razorpay payment reference mismatch.");

        if (!RazorpayGateway.Configured(_razorpay) || string.IsNullOrWhiteSpace(order.RazorpayOrderId))
            return Problem(statusCode: 503, title: "Payment verification is unavailable.");
        var generated = ComputeRazorpaySignature(request.RazorpayOrderId, request.RazorpayPaymentId, _razorpay.KeySecret);
        if (!CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(generated), Encoding.UTF8.GetBytes(request.RazorpaySignature)))
        {
            return BadRequest("Invalid payment signature.");
        }

        if (order.PaymentStatus == PaymentStatus.Paid)
        {
            return string.Equals(order.RazorpayPaymentId, request.RazorpayPaymentId, StringComparison.Ordinal)
                ? Ok(new { message = "Payment was already verified." })
                : Conflict(new { code = "order_already_paid", message = "Order is already associated with another captured payment." });
        }

        // A valid checkout signature proves the IDs, but funds can still be awaiting capture.
        ProviderPayment? payment;
        try
        {
            using var client = RazorpayGateway.Create(httpClientFactory, _razorpay);
            using var response = await client.GetAsync("https://api.razorpay.com/v1/payments/" + request.RazorpayPaymentId, HttpContext.RequestAborted);
            payment = response.IsSuccessStatusCode
                ? await response.Content.ReadFromJsonAsync<ProviderPayment>(HttpContext.RequestAborted) : null;
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException or NotSupportedException ||
            ex is TaskCanceledException && !HttpContext.RequestAborted.IsCancellationRequested)
        {
            payment = null;
        }
        if (payment is null)
        {
            logger.LogWarning("Razorpay verification unavailable for order {OrderId}.", order.Id);
            return Problem(statusCode: 502, title: "Payment confirmation is temporarily unavailable.");
        }
        if (payment.Id != request.RazorpayPaymentId || payment.OrderId != order.RazorpayOrderId)
            return BadRequest("Payment does not match this order.");
        if (payment.Status == "authorized")
            return Conflict(new { code = "payment_pending", message = "Payment capture is pending." });

        return await RecordCapture(payment, userId, isAdmin, null);
    }

    private sealed record ProviderOrder(
        [property: JsonPropertyName("id")] string? Id,
        [property: JsonPropertyName("amount")] long Amount,
        [property: JsonPropertyName("currency")] string? Currency,
        [property: JsonPropertyName("receipt")] string? Receipt,
        [property: JsonPropertyName("status")] string? Status);

    private sealed record ProviderPayment(
        [property: JsonPropertyName("id")] string? Id,
        [property: JsonPropertyName("order_id")] string? OrderId,
        [property: JsonPropertyName("amount")] long Amount,
        [property: JsonPropertyName("currency")] string? Currency,
        [property: JsonPropertyName("status")] string? Status,
        [property: JsonPropertyName("captured")] bool Captured,
        [property: JsonPropertyName("amount_refunded")] long? Refunded);

    private static bool Closed(Order order) => order.Status is OrderStatus.Cancelled or OrderStatus.Returned ||
        order.PaymentStatus == PaymentStatus.Refunded;

    private static decimal Paise(decimal amount) => Math.Round(amount * 100m, MidpointRounding.AwayFromZero);

    [AllowAnonymous]
    [HttpPost("razorpay/webhook")]
    [EnableRateLimiting("payment-webhook")]
    [RequestSizeLimit(1024 * 1024)]
    public async Task<IActionResult> RazorpayWebhook()
    {
        if (string.IsNullOrWhiteSpace(_razorpay.WebhookSecret) ||
            !Request.Headers.TryGetValue("X-Razorpay-Signature", out var header) || header.Count != 1)
            return Unauthorized();

        using var buffer = new MemoryStream();
        await Request.Body.CopyToAsync(buffer, HttpContext.RequestAborted);
        var body = buffer.ToArray();
        var expected = HMACSHA256.HashData(Encoding.UTF8.GetBytes(_razorpay.WebhookSecret), body);
        if (!CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(Convert.ToHexStringLower(expected)), Encoding.ASCII.GetBytes(header.ToString())))
            return Unauthorized();

        string? eventName;
        ProviderPayment? payment = null;
        try
        {
            using var payload = JsonDocument.Parse(body);
            var root = payload.RootElement;
            eventName = root.GetProperty("event").GetString();
            if (eventName is not { Length: > 0 and <= 80 } || !eventName.All(c => char.IsAsciiLetterOrDigit(c) || c is '.' or '_'))
                return BadRequest();
            if (eventName == "payment.captured")
            {
                payment = root.GetProperty("payload").GetProperty("payment").GetProperty("entity").Deserialize<ProviderPayment>();
                if (payment is null) return BadRequest();
            }
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException)
        {
            return BadRequest();
        }

        var eventKey = Convert.ToHexStringLower(SHA256.HashData(body));
        if (payment is not null) return await RecordCapture(payment, null, false, eventKey);
        if (!await dbContext.WebhookReceipts.AnyAsync(x => x.Provider == "Razorpay" && x.EventKey == eventKey))
        {
            dbContext.WebhookReceipts.Add(new WebhookReceipt { Provider = "Razorpay", EventKey = eventKey, EventType = eventName,
                ReceivedAtUtc = DateTime.UtcNow, ProcessedAtUtc = DateTime.UtcNow });
            await dbContext.SaveChangesAsync();
        }
        return Ok();
    }

    private async Task<IActionResult> RecordCapture(ProviderPayment payment, long? buyer, bool isAdmin, string? eventKey)
    {
        if (!RazorpayGateway.ProviderId(payment.OrderId, "order_") || !RazorpayGateway.ProviderId(payment.Id, "pay_") ||
            payment.Status != "captured" || !payment.Captured || payment.Currency != "INR" ||
            payment.Amount < 100 || payment.Refunded is not 0)
            return BadRequest("Invalid captured payment.");

        // Read current state inside the transaction. A concurrent verified webhook
        // and checkout callback must never both commit inventory or licenses.
        await using var tx = await dbContext.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        WebhookReceipt? receipt = null;
        if (eventKey is not null)
        {
            receipt = await dbContext.WebhookReceipts.SingleOrDefaultAsync(x => x.Provider == "Razorpay" && x.EventKey == eventKey);
            if (receipt?.ProcessedAtUtc is not null) return Ok();
        }

        var order = await dbContext.Orders.SingleOrDefaultAsync(x => x.RazorpayOrderId == payment.OrderId);
        if (order is null) return NotFound();
        await dbContext.Entry(order).ReloadAsync();
        if (dbContext.Entry(order).State == EntityState.Detached) return NotFound();
        if (buyer.HasValue && !isAdmin && order.UserId != buyer.Value) return Forbid();
        if (order.RazorpayOrderId != payment.OrderId || Closed(order) || Paise(order.TotalAmount) != payment.Amount)
            return BadRequest("Captured payment does not match the current order.");

        if (order.PaymentStatus == PaymentStatus.Paid && order.RazorpayPaymentId != payment.Id) return Conflict();

        if (eventKey is not null)
        {
            if (receipt is null)
            {
                receipt = new WebhookReceipt { Provider = "Razorpay", EventKey = eventKey, EventType = "payment.captured", ReceivedAtUtc = DateTime.UtcNow };
                dbContext.WebhookReceipts.Add(receipt);
            }
            receipt.ProcessedAtUtc = DateTime.UtcNow;
            receipt.Failure = null;
        }

        if (order.PaymentStatus == PaymentStatus.Paid)
        {
            await dbContext.SaveChangesAsync();
            await tx.CommitAsync();
            return Ok(new { message = "Payment was already verified." });
        }

        order.PaymentStatus = PaymentStatus.Paid;
        order.Status = OrderStatus.Confirmed;
        order.RazorpayPaymentId = payment.Id;
        order.UpdatedAtUtc = DateTime.UtcNow;

        var attempt = await dbContext.PaymentAttempts.FirstOrDefaultAsync(x => x.OrderId == order.Id && x.ProviderOrderId == payment.OrderId);
        if (attempt is not null)
        {
            attempt.ProviderPaymentId = payment.Id;
            attempt.Status = "captured";
            attempt.UpdatedAtUtc = DateTime.UtcNow;
        }

        var paymentRow = await dbContext.PaymentTransactions.Where(x => x.OrderId == order.Id && x.ProviderOrderId == payment.OrderId)
            .OrderByDescending(x => x.CreatedAtUtc).FirstOrDefaultAsync();
        if (paymentRow is null)
        {
            paymentRow = new PaymentTransaction { OrderId = order.Id, ProviderOrderId = payment.OrderId, Amount = order.TotalAmount };
            dbContext.PaymentTransactions.Add(paymentRow);
        }
        paymentRow.ProviderPaymentId = payment.Id;
        paymentRow.Status = PaymentStatus.Paid;
        await dbContext.SaveChangesAsync();
        await CommitInventoryForPaidOrder(order);
        await CommitPromotionForPaidOrder(order);
        await GrantSoftwareAccessForPaidOrder(order);
        dbContext.OutboxMessages.Add(new OutboxMessage { Type = "payments.payment-captured", AggregateId = order.Id.ToString(),
            PayloadJson = JsonSerializer.Serialize(new { order.Id, order.TotalAmount, Provider = "Razorpay" }), OccurredAtUtc = DateTime.UtcNow });
        await dbContext.SaveChangesAsync();
        await tx.CommitAsync();
        _backgroundTaskQueue.Queue(async (sp, ct) =>
        {
            var svc = sp.GetRequiredService<IOrderEmailService>();
            await svc.SendOrderConfirmationIfNeededAsync(order.Id, ct);
        });
        return Ok(new { message = "Payment verified successfully." });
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
