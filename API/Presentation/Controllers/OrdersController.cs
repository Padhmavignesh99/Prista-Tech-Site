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
public class OrdersController(AppDbContext dbContext, IBackgroundTaskQueue backgroundTaskQueue) : ControllerBase
{
    [HttpPost("checkout")]
    public async Task<IActionResult> Checkout(CheckoutRequest request)
    {
        if (request.Items.Count == 0)
        {
            return BadRequest("Order items are required.");
        }

        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        await using var transaction = await dbContext.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);

        var productIds = request.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await dbContext.Products
            .AsNoTracking()
            .Include(p => p.ProductPlans)
            .Where(p => productIds.Contains(p.ProductId) && p.IsActive == true)
            .ToDictionaryAsync(p => p.ProductId);

        if (products.Count != productIds.Count)
        {
            return BadRequest("One or more products are invalid or inactive.");
        }

        var hasPhysicalProducts = request.Items.Any(i =>
            products.TryGetValue(i.ProductId, out var product) && product.IsApp != true);

        string shippingAddress;
        if (hasPhysicalProducts)
        {
            if (request.ShippingAddressId.HasValue)
            {
                var address = await dbContext.UserAddresses
                    .AsNoTracking()
                    .Include(a => a.Country)
                    .Include(a => a.State)
                    .FirstOrDefaultAsync(a => a.Id == request.ShippingAddressId.Value && a.UserId == userId);

                if (address is null)
                {
                    return BadRequest("Selected shipping address is invalid.");
                }

                shippingAddress = $"{address.AddressLine}, {address.Area}, {address.Landmark}, {address.State?.Name}, {address.Country?.Name} - {address.Pincode}";
            }
            else
            {
                shippingAddress = request.ShippingAddress?.Trim() ?? string.Empty;
                if (shippingAddress.Length < 10)
                {
                    return BadRequest("Shipping address is required.");
                }
            }
        }
        else
        {
            shippingAddress = string.Empty;
        }

        decimal subtotal = 0;
        var orderItems = new List<OrderItem>(request.Items.Count);

        foreach (var item in request.Items)
        {
            if (item.Quantity <= 0)
            {
                return BadRequest("Quantity should be greater than zero.");
            }

            var unitPrice = ResolveCheckoutUnitPrice(products[item.ProductId], item.ProductPlanId, item.IsGroupPlan);
            if (unitPrice < 0)
            {
                return BadRequest($"Invalid product plan selected for productId {item.ProductId}.");
            }
            subtotal += unitPrice * item.Quantity;

            orderItems.Add(new OrderItem
            {
                ProductId = item.ProductId,
                PlanType = item.IsGroupPlan ? "Group Plan" : "Individual Plan",
                Quantity = item.Quantity,
                UnitPrice = unitPrice,
                ProductTitle = products[item.ProductId].Title,
                Sku = $"PRISTA-{item.ProductId}",
                ProductKind = products[item.ProductId].IsApp == true
                    ? ProductKind.Software
                    : ProductKind.Physical
            });
        }

        var isProtectedGroupLicenseCheckout = request.Items.Any(i => i.IsGroupPlan);
        // Keep the established group-license checkout contract untouched. All other
        // legacy callers now receive server-owned shipping and cannot submit a discount.
        // New clients should use /api/v2/checkout/quotes.
        var shippingPrice = isProtectedGroupLicenseCheckout
            ? Math.Max(0, request.ShippingPrice)
            : request.Items.Sum(i => products[i.ProductId].IsApp == true ? 0 : products[i.ProductId].ShippingPrice * i.Quantity);
        var discountPrice = isProtectedGroupLicenseCheckout ? Math.Max(0, request.DiscountPrice) : 0m;
        var total = subtotal + shippingPrice - discountPrice;
        if (total < 0)
        {
            return BadRequest("Discount price cannot exceed subtotal plus shipping.");
        }

        var order = new Order
        {
            UserId = userId,
            ShippingAddress = shippingAddress,
            SubtotalAmount = subtotal,
            ShippingPrice = shippingPrice,
            DiscountPrice = discountPrice,
            TotalAmount = total,
            Status = OrderStatus.Pending,
            PaymentStatus = PaymentStatus.Unpaid,
            Items = orderItems
        };

        dbContext.Orders.Add(order);
        await dbContext.SaveChangesAsync();
        await transaction.CommitAsync();

        Response.Headers.TryAdd("Deprecation", "true");
        Response.Headers.TryAdd("Sunset", "Wed, 31 Dec 2026 23:59:59 GMT");
        Response.Headers.TryAdd("Link", "</api/v2/checkout/quotes>; rel=\"successor-version\"");
        return Ok(order.ToDto());
    }

    private static decimal ResolveCheckoutUnitPrice(Product product, int? selectedProductPlanId, bool isGroupPlan)
    {
        var plans = product.ProductPlans.Where(p => p.IsActive != false).ToList();
        if (plans.Count == 0)
        {
            return 0;
        }

        if (product.IsApp == true)
        {
            if (selectedProductPlanId.HasValue && selectedProductPlanId.Value > 0)
            {
                var selectedPlan = plans.FirstOrDefault(p =>
                    p.ProductPlanId == selectedProductPlanId.Value &&
                    p.DurationInMonths > 0 &&
                    (isGroupPlan ? p.PlanType == "Group" : p.PlanType == "Individual"));
                if (selectedPlan is null)
                {
                    return -1;
                }
                return ProductOfferPricing.EffectivePrice(product, selectedPlan, DateTime.UtcNow);
            }

            return plans
                .Where(p => p.PlanType == "Individual" && p.DurationInMonths > 0)
                .OrderBy(p => p.DurationInMonths)
                .Select(p => ProductOfferPricing.EffectivePrice(product, p, DateTime.UtcNow))
                .FirstOrDefault();
        }

        var duration0 = plans
            .Where(p => p.PlanType == "Individual" && p.DurationInMonths == 0)
            .OrderBy(p => p.ProductPlanId)
            .Select(p => ProductOfferPricing.EffectivePrice(product, p, DateTime.UtcNow))
            .FirstOrDefault();

        if (duration0 > 0)
        {
            return duration0;
        }

        return plans
            .Where(p => p.PlanType == "Individual" && p.DurationInMonths > 0)
            .OrderBy(p => p.DurationInMonths)
            .Select(p => ProductOfferPricing.EffectivePrice(product, p, DateTime.UtcNow))
            .FirstOrDefault();
    }

    [HttpGet("mine")]
    public async Task<IActionResult> GetMyOrders()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var orders = await dbContext.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Shipments)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAtUtc)
            .ToListAsync();

        return Ok(orders.Select(o => o.ToDto()));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var isAdmin = User.IsInRole("Admin");

        var order = await dbContext.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Shipments)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
        {
            return NotFound();
        }

        if (!isAdmin && order.UserId != userId)
        {
            return Forbid();
        }

        return Ok(order.ToDto());
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAll()
    {
        var orders = await dbContext.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.Shipments)
            .OrderByDescending(o => o.CreatedAtUtc)
            .ToListAsync();
        return Ok(orders.Select(o => o.ToDto()));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateOrder(int id, CheckoutRequest request)
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var order = await dbContext.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id && o.UserId == userId);

        if (order is null)
        {
            return NotFound();
        }

        if (order.Status != OrderStatus.Pending || order.PaymentStatus == PaymentStatus.Paid)
        {
            return BadRequest("Only unpaid pending orders can be updated.");
        }

        order.ShippingAddress = request.ShippingAddress?.Trim() ?? order.ShippingAddress;
        order.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();
        return Ok(order.ToDto());
    }

    [HttpPut("{id:int}/shipping-address")]
    public async Task<IActionResult> UpdateShippingAddress(int id, UpdateOrderShippingAddressRequest request)
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var order = await dbContext.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id && o.UserId == userId);

        if (order is null)
        {
            return NotFound();
        }

        if (order.Status is OrderStatus.Shipped or OrderStatus.Delivered or OrderStatus.Cancelled or OrderStatus.Returned)
        {
            return BadRequest("Shipping address cannot be updated for this order status.");
        }

        string shippingAddress;
        if (request.ShippingAddressId.HasValue)
        {
            var address = await dbContext.UserAddresses
                .AsNoTracking()
                .Include(a => a.Country)
                .Include(a => a.State)
                .FirstOrDefaultAsync(a => a.Id == request.ShippingAddressId.Value && a.UserId == userId);

            if (address is null)
            {
                return BadRequest("Selected shipping address is invalid.");
            }

            shippingAddress = $"{address.AddressLine}, {address.Area}, {address.Landmark}, {address.State?.Name}, {address.Country?.Name} - {address.Pincode}";
        }
        else
        {
            shippingAddress = request.ShippingAddress?.Trim() ?? string.Empty;
            if (shippingAddress.Length < 10)
            {
                return BadRequest("Shipping address is required.");
            }
        }

        order.ShippingAddress = shippingAddress;
        order.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();
        return Ok(order.ToDto());
    }

    [HttpPut("{id:int}/status")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateStatus(int id, [FromQuery] OrderStatus status)
    {
        var order = await dbContext.Orders.FindAsync(id);
        if (order is null)
        {
            return NotFound();
        }

        if (status == OrderStatus.Delivered && order.Status != OrderStatus.Shipped)
        {
            return BadRequest("Only shipped orders can be marked as delivered.");
        }

        var previousStatus = order.Status;
        order.Status = status;
        order.UpdatedAtUtc = DateTime.UtcNow;

        if (status == OrderStatus.Cancelled)
        {
            if (order.PaymentStatus == PaymentStatus.Paid)
            {
                order.PaymentStatus = PaymentStatus.Refunded;
            }
        }
        else if (status == OrderStatus.Returned)
        {
            if (order.PaymentStatus == PaymentStatus.Paid)
            {
                order.PaymentStatus = PaymentStatus.Refunded;
            }
        }

        await dbContext.SaveChangesAsync();

        if (previousStatus != order.Status && order.Status is OrderStatus.Shipped or OrderStatus.Delivered or OrderStatus.Cancelled or OrderStatus.Returned)
        {
            QueueStatusEmail(order.Id);
        }

        return Ok(order.ToDto());
    }

    [HttpPost("{id:int}/cancel")]
    public async Task<IActionResult> RequestCancellation(int id, CancellationRequestDto request)
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var order = await dbContext.Orders.FirstOrDefaultAsync(o => o.Id == id && o.UserId == userId);
        if (order is null)
        {
            return NotFound();
        }

        if (order.Status is OrderStatus.Shipped or OrderStatus.Delivered)
        {
            return BadRequest("Cancellation is not allowed for shipped/delivered orders.");
        }

        if (order.Status is OrderStatus.Cancelled or OrderStatus.Returned)
        {
            return BadRequest("Order is already closed.");
        }

        var existing = await dbContext.OrderCancellationRequests
            .OrderByDescending(c => c.CreatedAtUtc)
            .FirstOrDefaultAsync(c => c.OrderId == id && c.UserId == userId);
        if (existing is not null)
        {
            if (existing.Status == CancellationStatus.Requested)
            {
                existing.Status = CancellationStatus.Approved;
                existing.ReviewComment = "Cancelled by user before shipment.";
                existing.ReviewedAtUtc = DateTime.UtcNow;
                existing.ReviewedByUserId = userId;
            }
            else
            {
                return BadRequest("Order cancellation has already been processed.");
            }
        }

        // Customer can cancel only before shipment; apply cancellation immediately.
        var previousStatus = order.Status;
        order.Status = OrderStatus.Returned;
        order.UpdatedAtUtc = DateTime.UtcNow;
        if (order.PaymentStatus == PaymentStatus.Paid)
        {
            order.PaymentStatus = PaymentStatus.Refunded;
        }

        if (existing is null)
        {
            var cancellation = new OrderCancellationRequest
            {
                OrderId = order.Id,
                UserId = userId,
                Reason = request.Reason,
                Status = CancellationStatus.Approved,
                ReviewComment = "Cancelled by user before shipment.",
                ReviewedAtUtc = DateTime.UtcNow,
                ReviewedByUserId = userId
            };

            dbContext.OrderCancellationRequests.Add(cancellation);
            existing = cancellation;
        }

        await dbContext.SaveChangesAsync();

        if (previousStatus != order.Status && order.Status is OrderStatus.Returned or OrderStatus.Cancelled)
        {
            QueueStatusEmail(order.Id);
        }

        return Ok(existing.ToDto());
    }

    [HttpPost("{id:int}/return")]
    public async Task<IActionResult> RequestReturn(int id, CancellationRequestDto request)
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var order = await dbContext.Orders.FirstOrDefaultAsync(o => o.Id == id && o.UserId == userId);
        if (order is null)
        {
            return NotFound();
        }

        if (order.Status != OrderStatus.Delivered)
        {
            return BadRequest("Return is allowed only for delivered orders.");
        }

        var deliveredAtUtc = order.UpdatedAtUtc;
        if (DateTime.UtcNow > deliveredAtUtc.AddDays(7))
        {
            return BadRequest("Return window is closed. Returns are allowed within 7 days of delivery.");
        }

        var existing = await dbContext.OrderCancellationRequests
            .OrderByDescending(c => c.CreatedAtUtc)
            .FirstOrDefaultAsync(c => c.OrderId == id && c.UserId == userId);
        if (existing is not null)
        {
            if (existing.Status == CancellationStatus.Requested)
            {
                existing.Status = CancellationStatus.Approved;
                existing.ReviewComment = "Returned by user within 7-day delivery window.";
                existing.ReviewedAtUtc = DateTime.UtcNow;
                existing.ReviewedByUserId = userId;
            }
            else
            {
                return BadRequest("Order return has already been processed.");
            }
        }

        var previousStatus = order.Status;
        order.Status = OrderStatus.Cancelled;
        order.UpdatedAtUtc = DateTime.UtcNow;
        if (order.PaymentStatus == PaymentStatus.Paid)
        {
            order.PaymentStatus = PaymentStatus.Refunded;
        }

        if (existing is null)
        {
            var cancellation = new OrderCancellationRequest
            {
                OrderId = order.Id,
                UserId = userId,
                Reason = request.Reason,
                Status = CancellationStatus.Approved,
                ReviewComment = "Returned by user within 7-day delivery window.",
                ReviewedAtUtc = DateTime.UtcNow,
                ReviewedByUserId = userId
            };
            dbContext.OrderCancellationRequests.Add(cancellation);
            existing = cancellation;
        }

        await dbContext.SaveChangesAsync();

        if (previousStatus != order.Status && order.Status is OrderStatus.Returned or OrderStatus.Cancelled)
        {
            QueueStatusEmail(order.Id);
        }

        return Ok(existing.ToDto());
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var order = await dbContext.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id);
        if (order is null)
        {
            return NotFound();
        }

        dbContext.Orders.Remove(order);
        await dbContext.SaveChangesAsync();
        return NoContent();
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
