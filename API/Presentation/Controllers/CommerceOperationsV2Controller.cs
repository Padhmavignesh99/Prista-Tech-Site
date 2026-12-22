using System.Security.Claims;
using System.Text;
using System.Text.Json;
using API.Data;
using API.DTOs;
using API.Models;
using API.Services;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

[ApiController]
[Route("api/v2/catalog/products")]
public sealed class CatalogV2Controller(AppDbContext db) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    [OutputCache(PolicyName = "public-catalog")]
    public async Task<ActionResult<CatalogPageDto>> Search(
        [FromQuery] string? query,
        [FromQuery] int? categoryId,
        [FromQuery] string? kind,
        [FromQuery] decimal? minPrice,
        [FromQuery] decimal? maxPrice,
        [FromQuery] string? sensor,
        [FromQuery] string? interfaceType,
        [FromQuery] bool? inStock,
        [FromQuery] string sort = "title",
        [FromQuery] string? cursor = null,
        [FromQuery] int limit = 24,
        CancellationToken cancellationToken = default)
    {
        limit = Math.Clamp(limit, 1, 50);
        var afterId = DecodeCursor(cursor);
        var products = db.Products.AsNoTracking().Include(x => x.ProductCategory)
            .Include(x => x.Variants).ThenInclude(x => x.Inventory)
            .Where(x => x.IsActive == true && x.ProductId > afterId);

        if (!string.IsNullOrWhiteSpace(query))
        {
            var term = query.Trim();
            products = products.Where(x => EF.Functions.Like(x.Title, $"%{term}%") ||
                (x.ShortDescription != null && EF.Functions.Like(x.ShortDescription, $"%{term}%")) ||
                (x.Features != null && EF.Functions.Like(x.Features, $"%{term}%")));
        }
        if (categoryId.HasValue) products = products.Where(x => x.ProductCategoryId == categoryId);
        if (Enum.TryParse<ProductKind>(kind, true, out var parsedKind)) products = products.Where(x => x.Variants.Any(v => v.IsActive && v.Kind == parsedKind));
        if (minPrice.HasValue) products = products.Where(x => x.Variants.Any(v => v.IsActive && v.Price >= minPrice));
        if (maxPrice.HasValue) products = products.Where(x => x.Variants.Any(v => v.IsActive && v.Price <= maxPrice));
        if (!string.IsNullOrWhiteSpace(sensor)) products = products.Where(x => x.SensorTypes.Contains(sensor));
        if (!string.IsNullOrWhiteSpace(interfaceType)) products = products.Where(x => x.InterfaceTypes.Contains(interfaceType));
        if (inStock == true) products = products.Where(x => x.Variants.Any(v => v.IsActive && (!v.TrackInventory || v.Inventory != null && v.Inventory.OnHand > 0)));

        products = sort.ToLowerInvariant() switch
        {
            "price-asc" => products.OrderBy(x => x.Variants.Where(v => v.IsActive).Min(v => v.Price)).ThenBy(x => x.ProductId),
            "price-desc" => products.OrderByDescending(x => x.Variants.Where(v => v.IsActive).Max(v => v.Price)).ThenBy(x => x.ProductId),
            _ => products.OrderBy(x => x.ProductId)
        };

        var rows = await products.Take(limit + 1).ToListAsync(cancellationToken);
        var hasMore = rows.Count > limit;
        if (hasMore) rows.RemoveAt(rows.Count - 1);
        var reservedByInventory = await ActiveReservations(rows, cancellationToken);
        var response = rows.Select(x => ToDto(x, reservedByInventory)).ToList();
        return Ok(new CatalogPageDto(response, hasMore && rows.Count > 0 ? EncodeCursor(rows[^1].ProductId) : null));
    }

    [AllowAnonymous]
    [HttpGet("{slug}")]
    [OutputCache(PolicyName = "public-catalog")]
    public async Task<ActionResult<CatalogProductDto>> GetBySlug(string slug, CancellationToken cancellationToken)
    {
        var product = await db.Products.AsNoTracking().Include(x => x.ProductCategory)
            .Include(x => x.Variants).ThenInclude(x => x.Inventory)
            .FirstOrDefaultAsync(x => x.IsActive == true && x.Variants.Any(v => v.IsActive && v.Slug == slug), cancellationToken);
        if (product is null) return NotFound(Problem("catalog_product_not_found", "Product was not found.", 404));
        var reserved = await ActiveReservations([product], cancellationToken);
        return Ok(ToDto(product, reserved));
    }

    private async Task<Dictionary<int, int>> ActiveReservations(IEnumerable<Product> products, CancellationToken cancellationToken)
    {
        var inventoryIds = products.SelectMany(x => x.Variants).Where(x => x.Inventory != null).Select(x => x.Inventory!.Id).ToArray();
        return await db.InventoryReservations.AsNoTracking()
            .Where(x => inventoryIds.Contains(x.InventoryItemId) && x.Status == InventoryReservationStatus.Active && x.ExpiresAtUtc > DateTime.UtcNow)
            .GroupBy(x => x.InventoryItemId).Select(x => new { x.Key, Quantity = x.Sum(y => y.Quantity) })
            .ToDictionaryAsync(x => x.Key, x => x.Quantity, cancellationToken);
    }

    private static CatalogProductDto ToDto(Product product, IReadOnlyDictionary<int, int> reserved) => new(
        product.ProductId, product.Title, product.ProductCategory.Title, product.ShortDescription, product.SensorTypes, product.InterfaceTypes,
        product.Variants.Where(x => x.IsActive).Select(x =>
        {
            var available = x.Inventory is null ? (int?)null : Math.Max(0, x.Inventory.OnHand - reserved.GetValueOrDefault(x.Inventory.Id));
            return new CatalogVariantDto(x.Id, x.Sku, x.Slug, x.Kind.ToString(), x.Price, x.GstRate,
                !x.TrackInventory || available > 0, x.TrackInventory ? available : null, ParseSpecifications(x.SpecificationsJson));
        }).ToList());

    private static IReadOnlyDictionary<string, object?> ParseSpecifications(string json)
    {
        try { return JsonSerializer.Deserialize<Dictionary<string, object?>>(json) ?? new Dictionary<string, object?>(); }
        catch (JsonException) { return new Dictionary<string, object?>(); }
    }

    private static int DecodeCursor(string? cursor)
    {
        if (string.IsNullOrWhiteSpace(cursor)) return 0;
        try { return int.TryParse(Encoding.UTF8.GetString(Convert.FromBase64String(cursor)), out var id) ? Math.Max(0, id) : 0; }
        catch (FormatException) { return 0; }
    }
    private static string EncodeCursor(int id) => Convert.ToBase64String(Encoding.UTF8.GetBytes(id.ToString()));
    private ProblemDetails Problem(string code, string title, int status) => new() { Status = status, Title = title, Type = $"https://pristatech.example/problems/{code}", Extensions = { ["code"] = code, ["traceId"] = HttpContext.TraceIdentifier } };
}

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/v2/admin/inventory")]
public sealed class InventoryAdminV2Controller(AppDbContext db) : ControllerBase
{
    [HttpPost("{variantId:int}/adjustments")]
    public async Task<IActionResult> Adjust(int variantId, AdjustInventoryRequest request, CancellationToken cancellationToken)
    {
        if (request.QuantityDelta == 0) return BadRequest(new { code = "zero_adjustment", message = "Quantity delta cannot be zero." });
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, cancellationToken);
        var item = await db.InventoryItems.Include(x => x.ProductVariant).FirstOrDefaultAsync(x => x.ProductVariantId == variantId, cancellationToken);
        if (item is null) return NotFound(new { code = "inventory_not_found", message = "Inventory was not found." });
        if (item.OnHand + request.QuantityDelta < 0) return Conflict(new { code = "negative_inventory", message = "Adjustment would make on-hand inventory negative." });
        item.OnHand += request.QuantityDelta;
        db.StockMovements.Add(new StockMovement
        {
            InventoryItemId = item.Id, QuantityDelta = request.QuantityDelta, Reason = request.Reason.Trim(),
            Reference = request.Reference?.Trim(), ActorUserId = UserId(), CreatedAtUtc = DateTime.UtcNow
        });
        db.OutboxMessages.Add(new OutboxMessage { Type = "catalog.inventory-changed", AggregateId = variantId.ToString(), PayloadJson = JsonSerializer.Serialize(new { variantId, item.OnHand }), OccurredAtUtc = DateTime.UtcNow });
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return Ok(new { variantId, item.OnHand, item.RowVersion });
    }
    private long? UserId() => long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
}

[ApiController]
[Authorize]
[Route("api/v2/orders/{orderId:int}/shipments")]
public sealed class ShipmentsV2Controller(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ShipmentDto>>> Get(int orderId, CancellationToken cancellationToken)
    {
        if (!TryUser(out var userId)) return Unauthorized();
        var order = await db.Orders.AsNoTracking().FirstOrDefaultAsync(x => x.Id == orderId, cancellationToken);
        if (order is null) return NotFound();
        if (!User.IsInRole("Admin") && order.UserId != userId) return Forbid();
        var shipments = await db.Shipments.AsNoTracking().Include(x => x.Events).Where(x => x.OrderId == orderId).ToListAsync(cancellationToken);
        return Ok(shipments.Select(ToDto).ToList());
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<ShipmentDto>> Upsert(int orderId, UpsertShipmentRequest request, CancellationToken cancellationToken)
    {
        if (!Enum.TryParse<ShipmentStatus>(request.Status, true, out var status)) return BadRequest(new { code = "invalid_shipment_status" });
        var order = await db.Orders.FirstOrDefaultAsync(x => x.Id == orderId, cancellationToken);
        if (order is null) return NotFound();
        var shipment = await db.Shipments.Include(x => x.Events).FirstOrDefaultAsync(x => x.OrderId == orderId && x.TrackingNumber == request.TrackingNumber, cancellationToken);
        shipment ??= new Shipment { OrderId = orderId, Carrier = request.Carrier.Trim(), TrackingNumber = request.TrackingNumber.Trim() };
        if (shipment.Id == 0) db.Shipments.Add(shipment);
        shipment.Carrier = request.Carrier.Trim(); shipment.Status = status; shipment.UpdatedAtUtc = DateTime.UtcNow;
        if (status == ShipmentStatus.Shipped && !shipment.DispatchedAtUtc.HasValue) shipment.DispatchedAtUtc = request.OccurredAtUtc ?? DateTime.UtcNow;
        if (status == ShipmentStatus.Delivered) shipment.DeliveredAtUtc = request.OccurredAtUtc ?? DateTime.UtcNow;
        shipment.Events.Add(new ShipmentEvent { Status = status, Location = request.Location?.Trim(), Message = request.Message?.Trim() ?? status.ToString(), OccurredAtUtc = request.OccurredAtUtc ?? DateTime.UtcNow });
        db.OutboxMessages.Add(new OutboxMessage { Type = "fulfillment.shipment-updated", AggregateId = orderId.ToString(), PayloadJson = JsonSerializer.Serialize(new { orderId, shipment.TrackingNumber, status }), OccurredAtUtc = DateTime.UtcNow });
        await db.SaveChangesAsync(cancellationToken);
        return Ok(ToDto(shipment));
    }
    private static ShipmentDto ToDto(Shipment x) => new(x.Id, x.Carrier, x.TrackingNumber, x.Status.ToString(), x.DispatchedAtUtc, x.DeliveredAtUtc, x.Events.OrderBy(e => e.OccurredAtUtc).Select(e => new ShipmentEventDto(e.Status.ToString(), e.Location, e.Message, e.OccurredAtUtc)).ToList());
    private bool TryUser(out long id) => long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out id);
}

[ApiController]
[AllowAnonymous]
[Route("api/v2/events")]
public sealed class CommerceEventsV2Controller(AppDbContext db) : ControllerBase
{
    private static readonly HashSet<string> AllowedEvents = new(StringComparer.OrdinalIgnoreCase)
    {
        "product_viewed", "search_performed", "search_result_clicked", "cart_item_added", "cart_item_removed",
        "checkout_started", "quote_rejected", "payment_succeeded", "payment_failed", "subscription_changed", "return_requested"
    };
    private static readonly HashSet<string> SensitiveKeys = new(StringComparer.OrdinalIgnoreCase)
    { "email", "phone", "name", "address", "card", "cvv", "token", "password", "signature", "message" };

    [HttpPost("batch")]
    public async Task<IActionResult> Batch([FromBody] List<CommerceEventRequest> events, CancellationToken cancellationToken)
    {
        if (!Request.Headers.TryGetValue("X-Analytics-Consent", out var consent) || !string.Equals(consent, "granted", StringComparison.OrdinalIgnoreCase)) return NoContent();
        if (events.Count is < 1 or > 50) return BadRequest(new { code = "invalid_event_batch" });
        var userId = long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var parsed) ? parsed : (long?)null;
        var now = DateTime.UtcNow;
        foreach (var incoming in events)
        {
            if (!AllowedEvents.Contains(incoming.EventType) || incoming.EventId == Guid.Empty || incoming.Properties.Keys.Any(SensitiveKeys.Contains))
                return BadRequest(new { code = "invalid_analytics_event" });
            var occurred = incoming.OccurredAtUtc.Kind == DateTimeKind.Utc ? incoming.OccurredAtUtc : incoming.OccurredAtUtc.ToUniversalTime();
            if (occurred < now.AddDays(-7) || occurred > now.AddMinutes(5)) return BadRequest(new { code = "invalid_event_time" });
            db.CommerceAnalyticsEvents.Add(new CommerceAnalyticsEvent { EventId = incoming.EventId, UserId = userId, EventType = incoming.EventType.ToLowerInvariant(), SessionId = incoming.SessionId, ProductId = incoming.ProductId, PropertiesJson = JsonSerializer.Serialize(incoming.Properties), OccurredAtUtc = occurred, ReceivedAtUtc = now });
        }
        try { await db.SaveChangesAsync(cancellationToken); }
        catch (DbUpdateException) { return Ok(new { accepted = events.Count, duplicateSafe = true }); }
        return Accepted(new { accepted = events.Count });
    }
}

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/v2/admin/promotions")]
public sealed class PromotionsAdminV2Controller(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<Promotion>>> Get(CancellationToken cancellationToken) =>
        Ok(await db.Promotions.AsNoTracking().OrderByDescending(x => x.StartsAtUtc).ToListAsync(cancellationToken));

    [HttpPost]
    public async Task<ActionResult<Promotion>> Create(UpsertPromotionRequest request, CancellationToken cancellationToken)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        if (request.EndsAtUtc <= request.StartsAtUtc) return BadRequest(new { code = "invalid_promotion_window" });
        if (request.DiscountType == "percentage" && request.DiscountValue > 100) return BadRequest(new { code = "invalid_percentage" });
        if (await db.Promotions.AnyAsync(x => x.Code == code, cancellationToken)) return Conflict(new { code = "promotion_code_exists" });
        var promotion = new Promotion();
        Apply(promotion, request, code);
        db.Promotions.Add(promotion);
        db.OutboxMessages.Add(Audit("promotion.created", code, new { code, actorUserId = UserId() }));
        await db.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = promotion.Id }, promotion);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<Promotion>> Update(int id, UpsertPromotionRequest request, CancellationToken cancellationToken)
    {
        var promotion = await db.Promotions.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (promotion is null) return NotFound();
        var code = request.Code.Trim().ToUpperInvariant();
        if (request.EndsAtUtc <= request.StartsAtUtc) return BadRequest(new { code = "invalid_promotion_window" });
        if (request.DiscountType == "percentage" && request.DiscountValue > 100) return BadRequest(new { code = "invalid_percentage" });
        if (await db.Promotions.AnyAsync(x => x.Id != id && x.Code == code, cancellationToken)) return Conflict(new { code = "promotion_code_exists" });
        Apply(promotion, request, code);
        db.OutboxMessages.Add(Audit("promotion.updated", id.ToString(), new { id, code, actorUserId = UserId() }));
        await db.SaveChangesAsync(cancellationToken);
        return Ok(promotion);
    }

    private static void Apply(Promotion target, UpsertPromotionRequest source, string code)
    {
        target.Code = code; target.Name = source.Name.Trim(); target.DiscountType = source.DiscountType;
        target.DiscountValue = source.DiscountValue; target.MinimumOrderAmount = source.MinimumOrderAmount;
        target.MaximumDiscountAmount = source.MaximumDiscountAmount; target.ProductId = source.ProductId;
        target.ProductCategoryId = source.ProductCategoryId; target.GlobalUsageLimit = source.GlobalUsageLimit;
        target.PerCustomerUsageLimit = source.PerCustomerUsageLimit; target.StartsAtUtc = source.StartsAtUtc.ToUniversalTime();
        target.EndsAtUtc = source.EndsAtUtc.ToUniversalTime(); target.IsActive = source.IsActive;
    }
    private long? UserId() => long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
    private static OutboxMessage Audit(string type, string id, object payload) => new() { Type = $"audit.{type}", AggregateId = id, PayloadJson = JsonSerializer.Serialize(payload), OccurredAtUtc = DateTime.UtcNow };
}

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/v2/orders/{orderId:int}/refunds")]
public sealed class RefundsV2Controller(AppDbContext db, IHttpClientFactory clients, Microsoft.Extensions.Options.IOptions<API.Security.RazorpayOptions> options) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CommerceRefund>>> Get(int orderId, CancellationToken cancellationToken) =>
        Ok(await db.CommerceRefunds.AsNoTracking().Where(x => x.OrderId == orderId).OrderByDescending(x => x.CreatedAtUtc).ToListAsync(cancellationToken));

    [HttpPost]
    public async Task<ActionResult<CommerceRefund>> Create(int orderId, CreateRefundRequest request, CancellationToken cancellationToken)
    {
        var razorpay = options.Value;
        if (!RazorpayGateway.Configured(razorpay)) return StatusCode(503, new { code = "refund_unavailable" });
        if (request.Amount is < 0.01m or > 10000000m || decimal.Round(request.Amount, 2) != request.Amount)
            return BadRequest(new { code = "invalid_refund_amount" });

        // Reserve the amount before dispatch. Do not hold database locks across a provider call.
        var refund = new CommerceRefund { OrderId = orderId, Amount = request.Amount, Reason = request.Reason.Trim(), Status = "processing" };
        string paymentId;
        await using (var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, cancellationToken))
        {
            var order = await db.Orders.AsNoTracking().FirstOrDefaultAsync(x => x.Id == orderId, cancellationToken);
            if (order is null) return NotFound();
            if (order.PaymentStatus != PaymentStatus.Paid || !RazorpayGateway.ProviderId(order.RazorpayPaymentId, "pay_"))
                return Conflict(new { code = "payment_not_refundable" });
            paymentId = order.RazorpayPaymentId!;
            var reserved = await db.CommerceRefunds.Where(x => x.OrderId == orderId && x.Status != "failed")
                .SumAsync(x => (decimal?)x.Amount, cancellationToken) ?? 0;
            if (request.Amount > order.TotalAmount - reserved) return Conflict(new { code = "refund_exceeds_remaining_amount" });
            db.CommerceRefunds.Add(refund);
            await db.SaveChangesAsync(cancellationToken);
            await tx.CommitAsync(cancellationToken);
        }

        var amount = checked((int)(request.Amount * 100));
        var payload = JsonSerializer.Serialize(new { amount, speed = "normal", notes = new { orderId, refundId = refund.Id } });
        ProviderRefund? result;
        try
        {
            using var client = RazorpayGateway.Create(clients, razorpay);
            using var response = await client.PostAsync($"https://api.razorpay.com/v1/payments/{paymentId}/refund",
                new StringContent(payload, Encoding.UTF8, "application/json"), cancellationToken);
            if ((int)response.StatusCode is 400 or 401 or 403 or 404 or 422)
            {
                refund.Status = "failed";
                refund.UpdatedAtUtc = DateTime.UtcNow;
                await db.SaveChangesAsync(cancellationToken);
                return StatusCode(502, new { code = "refund_provider_failed" });
            }
            result = response.IsSuccessStatusCode
                ? await response.Content.ReadFromJsonAsync<ProviderRefund>(cancellationToken) : null;
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException or NotSupportedException ||
            ex is TaskCanceledException && !cancellationToken.IsCancellationRequested)
        {
            result = null;
        }

        // A lost or ambiguous response may represent an issued refund. Keep its reservation until reconciliation.
        if (result is null || !RazorpayGateway.ProviderId(result.Id, "rfnd_") || result.PaymentId != paymentId ||
            result.Amount != amount || result.Currency != "INR" || result.Status is not ("pending" or "processed" or "failed"))
            return StatusCode(502, new { code = "refund_requires_reconciliation", refundId = refund.Id });
        refund.ProviderRefundId = result.Id;
        refund.Status = result.Status;
        refund.UpdatedAtUtc = DateTime.UtcNow;
        db.OutboxMessages.Add(new OutboxMessage { Type = "payments.refund-created", AggregateId = orderId.ToString(), PayloadJson = JsonSerializer.Serialize(new { orderId, refund.Id, refund.Amount, refund.ProviderRefundId, actorUserId = UserId() }), OccurredAtUtc = DateTime.UtcNow });
        await db.SaveChangesAsync(cancellationToken);
        return Ok(refund);
    }

    private sealed record ProviderRefund(
        [property: JsonPropertyName("id")] string? Id,
        [property: JsonPropertyName("payment_id")] string? PaymentId,
        [property: JsonPropertyName("amount")] long Amount,
        [property: JsonPropertyName("currency")] string? Currency,
        [property: JsonPropertyName("status")] string? Status);

    private long? UserId() => long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
}
