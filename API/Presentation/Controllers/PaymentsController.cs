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

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PaymentsController(
    AppDbContext dbContext,
    IHttpClientFactory httpClientFactory,
    IOptions<RazorpayOptions> razorpayOptions,
    IBackgroundTaskQueue backgroundTaskQueue) : ControllerBase
{
    private readonly RazorpayOptions _razorpay = razorpayOptions.Value;
    private readonly IBackgroundTaskQueue _backgroundTaskQueue = backgroundTaskQueue;

    [HttpPost("razorpay/order")]
    public async Task<IActionResult> CreateRazorpayOrder(CreateRazorpayOrderRequest request)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }
        var isAdmin = User.IsInRole("Admin");
        var order = await dbContext.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == request.OrderId);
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

        var payload = JsonSerializer.Serialize(new
        {
            amount = (int)(order.TotalAmount * 100),
            currency = "INR",
            receipt = $"order_{order.Id}_{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}",
            payment_capture = 1
        });

        using var client = httpClientFactory.CreateClient();
        var auth = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{_razorpay.KeyId}:{_razorpay.KeySecret}"));
        client.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", auth);

        var response = await client.PostAsync("https://api.razorpay.com/v1/orders", new StringContent(payload, Encoding.UTF8, "application/json"));
        if (!response.IsSuccessStatusCode)
        {
            var error = await response.Content.ReadAsStringAsync();
            return BadRequest(new { message = "Razorpay order creation failed.", error });
        }

        var raw = await response.Content.ReadAsStringAsync();
        using var json = JsonDocument.Parse(raw);
        var razorpayOrderId = json.RootElement.GetProperty("id").GetString();

        order.RazorpayOrderId = razorpayOrderId;
        order.UpdatedAtUtc = DateTime.UtcNow;

        dbContext.PaymentTransactions.Add(new PaymentTransaction
        {
            OrderId = order.Id,
            ProviderOrderId = razorpayOrderId,
            Amount = order.TotalAmount,
            Status = PaymentStatus.Unpaid
        });

        await dbContext.SaveChangesAsync();

        return Ok(new RazorpayOrderResponseDto(
            _razorpay.KeyId,
            order.Id,
            razorpayOrderId ?? string.Empty,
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

        order.PaymentStatus = PaymentStatus.Paid;
        order.Status = OrderStatus.Confirmed;
        order.RazorpayPaymentId = request.RazorpayPaymentId;
        order.UpdatedAtUtc = DateTime.UtcNow;

        var transaction = await dbContext.PaymentTransactions
            .Where(t => t.OrderId == order.Id)
            .OrderByDescending(t => t.CreatedAtUtc)
            .FirstOrDefaultAsync();

        if (transaction is not null)
        {
            transaction.ProviderPaymentId = request.RazorpayPaymentId;
            transaction.Signature = request.RazorpaySignature;
            transaction.Status = PaymentStatus.Paid;
        }

        await dbContext.SaveChangesAsync();
        await GrantSoftwareAccessForPaidOrder(order);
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
        var eventName = payload.RootElement.GetProperty("event").GetString();
        if (eventName == "payment.captured")
        {
            var entity = payload.RootElement.GetProperty("payload").GetProperty("payment").GetProperty("entity");
            var razorpayOrderId = entity.GetProperty("order_id").GetString();
            var razorpayPaymentId = entity.GetProperty("id").GetString();
            var amountPaise = entity.GetProperty("amount").GetInt32();

            var order = await dbContext.Orders.FirstOrDefaultAsync(o => o.RazorpayOrderId == razorpayOrderId);
            if (order is not null && order.PaymentStatus != PaymentStatus.Paid)
            {
                order.PaymentStatus = PaymentStatus.Paid;
                order.Status = OrderStatus.Confirmed;
                order.RazorpayPaymentId = razorpayPaymentId;
                order.UpdatedAtUtc = DateTime.UtcNow;

                dbContext.PaymentTransactions.Add(new PaymentTransaction
                {
                    OrderId = order.Id,
                    ProviderOrderId = razorpayOrderId,
                    ProviderPaymentId = razorpayPaymentId,
                    Amount = amountPaise / 100m,
                    Status = PaymentStatus.Paid,
                    Signature = incomingSignature
                });

                await dbContext.SaveChangesAsync();
                await GrantSoftwareAccessForPaidOrder(order);
                _backgroundTaskQueue.Queue(async (sp, ct) =>
                {
                    var svc = sp.GetRequiredService<IOrderEmailService>();
                    await svc.SendOrderConfirmationIfNeededAsync(order.Id, ct);
                });
            }
        }

        return Ok();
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

            var matchedPlan = ResolvePaidPlan(allPlans.Where(p => p.ProductId == item.ProductId), item.UnitPrice);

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
                var choices = new List<(ProductPlan Plan, bool IsGroupPlan, decimal Price, int DurationInMonths, int LicenseCount)>
                {
                    (plan, false, plan.Price, Math.Max(1, plan.DurationInMonths), Math.Max(1, plan.NoOfLicensesAssigned))
                };

                if (plan.GroupPlanMonth.GetValueOrDefault() > 0 &&
                    plan.GroupPlanPrice.HasValue &&
                    plan.GroupNoOfLicenses.GetValueOrDefault() > 0)
                {
                    choices.Add((
                        plan,
                        true,
                        plan.GroupPlanPrice.Value,
                        Math.Max(1, plan.GroupPlanMonth.GetValueOrDefault()),
                        Math.Max(1, plan.GroupNoOfLicenses.GetValueOrDefault())));
                }

                return choices;
            })
            .OrderBy(x => Math.Abs(x.Price - unitPrice))
            .ThenByDescending(x => x.IsGroupPlan)
            .ThenBy(x => x.DurationInMonths)
            .Select(x => ((ProductPlan?)x.Plan, x.IsGroupPlan, x.DurationInMonths, x.LicenseCount))
            .FirstOrDefault();
    }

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
