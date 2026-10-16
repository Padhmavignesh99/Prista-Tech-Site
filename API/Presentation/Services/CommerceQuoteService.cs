using System.Data;
using System.Text.Json;
using API.Data;
using API.DTOs;
using API.Models;
using API.Services;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Services;

public sealed record CommerceOperationResult<T>(T? Value, int StatusCode, string? Code = null, string? Message = null)
{
    public bool Succeeded => StatusCode is >= 200 and < 300;
    public static CommerceOperationResult<T> Ok(T value, int statusCode = 200) => new(value, statusCode);
    public static CommerceOperationResult<T> Fail(int statusCode, string code, string message) => new(default, statusCode, code, message);
}

public interface ICommerceQuoteService
{
    Task<CommerceOperationResult<CheckoutQuoteDto>> CreateQuote(long userId, CreateCheckoutQuoteRequest request, CancellationToken cancellationToken);
    Task<CommerceOperationResult<V2OrderCreatedDto>> CreateOrder(long userId, Guid quoteId, string idempotencyKey, CancellationToken cancellationToken);
}

public sealed class CommerceQuoteService(AppDbContext db) : ICommerceQuoteService
{
    private static readonly TimeSpan QuoteLifetime = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan PaymentReservationLifetime = TimeSpan.FromMinutes(30);

    public async Task<CommerceOperationResult<CheckoutQuoteDto>> CreateQuote(long userId, CreateCheckoutQuoteRequest request, CancellationToken cancellationToken)
    {
        if (request.Items.Count == 0)
            return CommerceOperationResult<CheckoutQuoteDto>.Fail(400, "empty_cart", "At least one item is required.");

        // Group licensing is intentionally isolated from commerce v2. Its established
        // purchase, subscription and assignment process remains the source of truth.
        if (request.Items.Any(x => x.IsGroupPlan))
            return CommerceOperationResult<CheckoutQuoteDto>.Fail(409, "group_license_flow_required", "Group plans must use the existing group-license checkout process.");

        if (request.Items.Any(x => x.ComboOfferId.HasValue != x.ComboLinkId.HasValue))
            return CommerceOperationResult<CheckoutQuoteDto>.Fail(400, "invalid_combo", "Combo offer and link must be provided together.");

        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);
        var now = DateTime.UtcNow;
        await ReleaseExpiredReservations(now, cancellationToken);

        var productIds = request.Items.Select(x => x.ProductId).Distinct().ToArray();
        var products = await db.Products.AsNoTracking()
            .Include(x => x.ProductCategory)
            .Include(x => x.ProductPlans)
            .Include(x => x.Variants).ThenInclude(x => x.Inventory)
            .Where(x => productIds.Contains(x.ProductId) && x.IsActive == true)
            .ToDictionaryAsync(x => x.ProductId, cancellationToken);

        if (products.Count != productIds.Length)
            return CommerceOperationResult<CheckoutQuoteDto>.Fail(400, "invalid_product", "One or more products are missing or inactive.");

        var comboGroups = request.Items.Where(x => x.ComboLinkId.HasValue).GroupBy(x => x.ComboLinkId!.Value).ToArray();
        var comboIds = comboGroups.Select(x => x.First().ComboOfferId!.Value).Distinct().ToArray();
        var comboOffers = await db.ComboOffers.AsNoTracking().Include(x => x.HardwareItems).Include(x => x.SoftwareItems)
            .Where(x => comboIds.Contains(x.Id) && x.IsActive &&
                x.OfferStartUtc <= now && now < x.OfferEndUtc)
            .ToDictionaryAsync(x => x.Id, cancellationToken);
        foreach (var group in comboGroups)
        {
            var lines = group.ToArray();
            if (!comboOffers.TryGetValue(lines[0].ComboOfferId!.Value, out var offer) ||
                lines.Length != offer.HardwareItems.Count + offer.SoftwareItems.Count ||
                lines.Any(x => x.ComboOfferId != lines[0].ComboOfferId) ||
                offer.HardwareItems.Any(x => x.Price <= 0) || offer.SoftwareItems.Any(x => x.Price <= 0) ||
                offer.DiscountPercent is <= 0 or > 100)
                return CommerceOperationResult<CheckoutQuoteDto>.Fail(400, "invalid_combo", "The combo offer is unavailable.");
            var quantity = lines[0].Quantity;
            var hardwareValid = offer.HardwareItems.All(component => lines.Count(x => x.ProductId == component.ProductId &&
                products[x.ProductId].IsApp != true && !x.ProductPlanId.HasValue && x.Quantity == quantity) == 1);
            var softwareValid = offer.SoftwareItems.All(component => lines.Count(x => x.ProductPlanId == component.ProductPlanId &&
                products[x.ProductId].IsApp == true && !x.ProductVariantId.HasValue && x.Quantity == quantity &&
                products[x.ProductId].ProductPlans.Any(p => p.ProductPlanId == component.ProductPlanId && p.IsActive != false && p.PlanType == "Individual" && p.DurationInMonths > 0)) == 1);
            if (!hardwareValid || !softwareValid)
                return CommerceOperationResult<CheckoutQuoteDto>.Fail(400, "invalid_combo", "The selected hardware and software plan do not match this offer.");
        }

        var hasPhysical = request.Items.Any(x => products[x.ProductId].IsApp != true);
        var shippingAddress = await ResolveShippingAddress(userId, request.ShippingAddressId, hasPhysical, cancellationToken);
        if (shippingAddress is null)
            return CommerceOperationResult<CheckoutQuoteDto>.Fail(400, "shipping_address_required", "A valid saved shipping address is required for physical products.");

        var quote = new CheckoutQuote
        {
            Id = Guid.NewGuid(), UserId = userId, ShippingAddressSnapshot = shippingAddress,
            CreatedAtUtc = now, ExpiresAtUtc = now.Add(QuoteLifetime), Currency = "INR"
        };

        foreach (var requestItem in request.Items)
        {
            var product = products[requestItem.ProductId];
            var kind = product.IsApp == true ? ProductKind.Software : ProductKind.Physical;
            var variant = ResolveVariant(product, requestItem.ProductVariantId, kind);
            if (requestItem.ProductVariantId.HasValue && variant is null)
                return CommerceOperationResult<CheckoutQuoteDto>.Fail(400, "invalid_variant", $"Variant is invalid for product {product.ProductId}.");

            var unitPrice = requestItem.ComboOfferId.HasValue
                ? ResolveComboPrice(comboOffers[requestItem.ComboOfferId.Value], product, requestItem.ProductPlanId, kind)
                : ResolveIndividualPrice(product, variant, requestItem.ProductPlanId, kind);
            if (unitPrice is null)
                return CommerceOperationResult<CheckoutQuoteDto>.Fail(400, "invalid_plan", $"An active individual plan is required for product {product.ProductId}.");

            var gstRate = variant?.GstRate ?? product.GstTax;
            var shipping = kind == ProductKind.Physical ? Money(product.ShippingPrice * requestItem.Quantity) : 0m;
            var subtotal = Money(unitPrice.Value * requestItem.Quantity);
            var item = new CheckoutQuoteItem
            {
                ProductId = product.ProductId,
                ComboOfferId = requestItem.ComboOfferId,
                ComboLinkId = requestItem.ComboLinkId,
                ProductVariantId = variant?.Id,
                ProductPlanId = requestItem.ProductPlanId,
                Quantity = requestItem.Quantity,
                ProductTitle = product.Title,
                Sku = variant?.Sku ?? $"PRISTA-{product.ProductId}",
                ProductKind = kind,
                PlanType = "Individual Plan",
                UnitPrice = unitPrice.Value,
                GstRate = gstRate,
                ShippingAmount = shipping
            };
            quote.Items.Add(item);
            quote.SubtotalAmount += subtotal;
            quote.ShippingAmount += shipping;

            if (kind == ProductKind.Physical && variant?.TrackInventory == true)
            {
                if (variant.Inventory is null)
                    return CommerceOperationResult<CheckoutQuoteDto>.Fail(409, "inventory_unavailable", $"Inventory is not configured for {product.Title}.");
                var reserved = await db.InventoryReservations
                    .Where(x => x.InventoryItemId == variant.Inventory.Id && x.Status == InventoryReservationStatus.Active && x.ExpiresAtUtc > now)
                    .SumAsync(x => (int?)x.Quantity, cancellationToken) ?? 0;
                if (variant.Inventory.OnHand - reserved < requestItem.Quantity)
                    return CommerceOperationResult<CheckoutQuoteDto>.Fail(409, "insufficient_stock", $"Not enough stock is available for {product.Title}.");
                quote.Reservations.Add(new InventoryReservation
                {
                    InventoryItemId = variant.Inventory.Id,
                    CheckoutQuoteId = quote.Id,
                    Quantity = requestItem.Quantity,
                    ExpiresAtUtc = quote.ExpiresAtUtc
                });
            }
        }

        var promotion = await ResolvePromotion(userId, request.CouponCode, quote, now, cancellationToken);
        if (!string.IsNullOrWhiteSpace(request.CouponCode) && promotion is null)
            return CommerceOperationResult<CheckoutQuoteDto>.Fail(400, "invalid_coupon", "The coupon is invalid, expired, ineligible, or has reached its usage limit.");

        quote.CouponCode = promotion?.Code;
        var comboDiscount = quote.Items.Where(x => x.ComboOfferId.HasValue)
            .Sum(x => Money(x.UnitPrice * x.Quantity * (comboOffers[x.ComboOfferId!.Value].DiscountPercent ?? 0m) / 100m));
        var couponBase = quote.Items.Where(x => !x.ComboOfferId.HasValue).Sum(x => Money(x.UnitPrice * x.Quantity));
        quote.DiscountAmount = comboDiscount + CalculateDiscount(couponBase, promotion);
        AllocateTotals(quote, comboOffers);

        db.CheckoutQuotes.Add(quote);
        db.OutboxMessages.Add(NewOutbox("checkout.quote-created", quote.Id.ToString(), new { quote.Id, quote.UserId, quote.TotalAmount, quote.ExpiresAtUtc }));
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return CommerceOperationResult<CheckoutQuoteDto>.Ok(ToDto(quote), 201);
    }

    public async Task<CommerceOperationResult<V2OrderCreatedDto>> CreateOrder(long userId, Guid quoteId, string idempotencyKey, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey) || idempotencyKey.Length > 100)
            return CommerceOperationResult<V2OrderCreatedDto>.Fail(400, "idempotency_key_required", "A valid Idempotency-Key header is required.");

        idempotencyKey = idempotencyKey.Trim();
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);
        var existing = await db.Orders.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == userId && x.IdempotencyKey == idempotencyKey, cancellationToken);
        if (existing is not null)
            return CommerceOperationResult<V2OrderCreatedDto>.Ok(new(existing.Id, existing.CheckoutQuoteId ?? quoteId, existing.TotalAmount, "INR", existing.Status.ToString()));

        var quote = await db.CheckoutQuotes.Include(x => x.Items).Include(x => x.Reservations)
            .FirstOrDefaultAsync(x => x.Id == quoteId && x.UserId == userId, cancellationToken);
        if (quote is null)
            return CommerceOperationResult<V2OrderCreatedDto>.Fail(404, "quote_not_found", "Checkout quote was not found.");
        if (quote.Status != CheckoutQuoteStatus.Active)
            return CommerceOperationResult<V2OrderCreatedDto>.Fail(409, "quote_not_active", "Checkout quote is no longer active.");
        if (quote.ExpiresAtUtc <= DateTime.UtcNow)
        {
            quote.Status = CheckoutQuoteStatus.Expired;
            foreach (var reservation in quote.Reservations) reservation.Status = InventoryReservationStatus.Released;
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return CommerceOperationResult<V2OrderCreatedDto>.Fail(409, "quote_expired", "Checkout quote has expired. Request a new quote.");
        }

        var offerIds = quote.Items.Where(x => x.ComboOfferId.HasValue).Select(x => x.ComboOfferId!.Value).Distinct().ToArray();
        var orderNow = DateTime.UtcNow;
        var activeOffers = await db.ComboOffers.AsNoTracking().Include(x => x.HardwareItems).Include(x => x.SoftwareItems)
            .Where(x => offerIds.Contains(x.Id) && x.IsActive &&
                x.OfferStartUtc <= orderNow && orderNow < x.OfferEndUtc)
            .ToDictionaryAsync(x => x.Id, cancellationToken);

        foreach (var quotedItem in quote.Items)
        {
            var currentProduct = await db.Products.AsNoTracking().Include(x => x.ProductPlans).Include(x => x.Variants)
                .FirstOrDefaultAsync(x => x.ProductId == quotedItem.ProductId && x.IsActive == true, cancellationToken);
            var currentVariant = currentProduct is null
                ? null
                : ResolveVariant(currentProduct, quotedItem.ProductVariantId, quotedItem.ProductKind);
            decimal? currentPrice;
            if (currentProduct is null)
                currentPrice = null;
            else if (quotedItem.ProductVariantId.HasValue && currentVariant is null)
                currentPrice = null;
            else if (quotedItem.ComboOfferId.HasValue && activeOffers.TryGetValue(quotedItem.ComboOfferId.Value, out var currentOffer))
                currentPrice = ResolveComboPrice(currentOffer, currentProduct, quotedItem.ProductPlanId, quotedItem.ProductKind);
            else
                currentPrice = ResolveIndividualPrice(currentProduct, currentVariant, quotedItem.ProductPlanId, quotedItem.ProductKind);
            if (!currentPrice.HasValue || Money(currentPrice.Value) != Money(quotedItem.UnitPrice))
            {
                quote.Status = CheckoutQuoteStatus.Cancelled;
                foreach (var reservation in quote.Reservations.Where(x => x.Status == InventoryReservationStatus.Active))
                    reservation.Status = InventoryReservationStatus.Released;
                await db.SaveChangesAsync(cancellationToken);
                await transaction.CommitAsync(cancellationToken);
                return CommerceOperationResult<V2OrderCreatedDto>.Fail(409, "price_changed", "A catalog price changed. Request a new quote before ordering.");
            }
        }

        if (offerIds.Length > 0)
        {
            if (activeOffers.Count != offerIds.Length || quote.Items.Where(x => x.ComboOfferId.HasValue).Any(x =>
                    Money(x.UnitPrice * x.Quantity * (activeOffers[x.ComboOfferId!.Value].DiscountPercent ?? 0m) / 100m) != x.DiscountAmount))
            {
                quote.Status = CheckoutQuoteStatus.Cancelled;
                foreach (var reservation in quote.Reservations.Where(x => x.Status == InventoryReservationStatus.Active))
                    reservation.Status = InventoryReservationStatus.Released;
                await db.SaveChangesAsync(cancellationToken);
                await transaction.CommitAsync(cancellationToken);
                return CommerceOperationResult<V2OrderCreatedDto>.Fail(409, "combo_changed", "A combo offer changed. Request a new quote.");
            }
        }

        var order = new Order
        {
            UserId = userId,
            CheckoutQuoteId = quote.Id,
            IdempotencyKey = idempotencyKey,
            ShippingAddress = quote.ShippingAddressSnapshot,
            SubtotalAmount = quote.SubtotalAmount,
            ShippingPrice = quote.ShippingAmount,
            DiscountPrice = quote.DiscountAmount,
            TotalAmount = quote.TotalAmount,
            Status = OrderStatus.Pending,
            PaymentStatus = PaymentStatus.Unpaid,
            Items = quote.Items.Select(x => new OrderItem
            {
                ProductId = x.ProductId,
                ProductPlanId = x.ProductPlanId,
                ComboOfferId = x.ComboOfferId,
                ComboLinkId = x.ComboLinkId,
                ProductVariantId = x.ProductVariantId,
                PlanType = x.PlanType,
                Quantity = x.Quantity,
                UnitPrice = x.UnitPrice,
                ProductTitle = x.ProductTitle,
                Sku = x.Sku,
                ProductKind = x.ProductKind,
                DiscountAmount = x.DiscountAmount,
                GstRate = x.GstRate,
                TaxAmount = x.TaxAmount,
                ShippingAmount = x.ShippingAmount
            }).ToList()
        };
        quote.Status = CheckoutQuoteStatus.Consumed;
        quote.ConsumedAtUtc = DateTime.UtcNow;
        foreach (var reservation in quote.Reservations) reservation.ExpiresAtUtc = DateTime.UtcNow.Add(PaymentReservationLifetime);
        db.Orders.Add(order);
        db.OutboxMessages.Add(NewOutbox("commerce.order-created", quote.Id.ToString(), new { quote.Id, quote.UserId, quote.TotalAmount }));
        await db.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);
        return CommerceOperationResult<V2OrderCreatedDto>.Ok(new(order.Id, quote.Id, order.TotalAmount, quote.Currency, order.Status.ToString()), 201);
    }

    private async Task ReleaseExpiredReservations(DateTime now, CancellationToken cancellationToken)
    {
        var expired = await db.InventoryReservations.Where(x => x.Status == InventoryReservationStatus.Active && x.ExpiresAtUtc <= now).ToListAsync(cancellationToken);
        foreach (var reservation in expired) reservation.Status = InventoryReservationStatus.Released;
        var quotes = await db.CheckoutQuotes.Where(x => x.Status == CheckoutQuoteStatus.Active && x.ExpiresAtUtc <= now).ToListAsync(cancellationToken);
        foreach (var quote in quotes) quote.Status = CheckoutQuoteStatus.Expired;
    }

    private async Task<string?> ResolveShippingAddress(long userId, int? addressId, bool required, CancellationToken cancellationToken)
    {
        if (!required) return string.Empty;
        if (!addressId.HasValue) return null;
        var address = await db.UserAddresses.AsNoTracking().Include(x => x.Country).Include(x => x.State)
            .FirstOrDefaultAsync(x => x.Id == addressId && x.UserId == userId, cancellationToken);
        return address is null ? null : $"{address.AddressLine}, {address.Area}, {address.Landmark}, {address.State?.Name}, {address.Country?.Name} - {address.Pincode}";
    }

    private static ProductVariant? ResolveVariant(Product product, int? variantId, ProductKind kind) =>
        variantId.HasValue
            ? product.Variants.FirstOrDefault(x => x.Id == variantId && x.IsActive && x.Kind == kind)
            : product.Variants.Where(x => x.IsActive && x.Kind == kind).OrderBy(x => x.Id).FirstOrDefault();

    private static decimal? ResolveIndividualPrice(Product product, ProductVariant? variant, int? planId, ProductKind kind)
    {
        if (kind == ProductKind.Physical)
        {
            var physicalPlan = product.ProductPlans.Where(x => x.IsActive != false && x.PlanType == "Individual").OrderBy(x => x.DurationInMonths).FirstOrDefault();
            return physicalPlan is not null ? ProductOfferPricing.EffectivePrice(product, physicalPlan, DateTime.UtcNow) : variant is { Price: > 0 } ? variant.Price : null;
        }
        var plans = product.ProductPlans.Where(x => x.IsActive != false && x.PlanType == "Individual" && x.DurationInMonths > 0);
        var plan = planId.HasValue ? plans.FirstOrDefault(x => x.ProductPlanId == planId) : plans.OrderBy(x => x.DurationInMonths).FirstOrDefault();
        return plan is null ? null : ProductOfferPricing.EffectivePrice(product, plan, DateTime.UtcNow);
    }

    private static decimal? ResolveComboPrice(ComboOffer offer, Product product, int? planId, ProductKind kind)
    {
        if (kind == ProductKind.Physical)
            return offer.HardwareItems.FirstOrDefault(x => x.ProductId == product.ProductId)?.Price;
        var component = offer.SoftwareItems.FirstOrDefault(x => x.ProductPlanId == planId);
        var hasValidPlan = component is not null && product.ProductPlans.Any(x => x.ProductPlanId == component.ProductPlanId && x.DurationInMonths > 0);
        return hasValidPlan ? component!.Price : null;
    }

    private async Task<Promotion?> ResolvePromotion(long userId, string? code, CheckoutQuote quote, DateTime now, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(code)) return null;
        var normalized = code.Trim().ToUpperInvariant();
        var promotion = await db.Promotions.Include(x => x.Redemptions).FirstOrDefaultAsync(x => x.Code == normalized && x.IsActive && x.StartsAtUtc <= now && x.EndsAtUtc > now, cancellationToken);
        var eligibleSubtotal = quote.Items.Where(x => !x.ComboOfferId.HasValue).Sum(x => x.UnitPrice * x.Quantity);
        if (promotion is null || eligibleSubtotal < promotion.MinimumOrderAmount) return null;
        if (promotion.GlobalUsageLimit.HasValue && promotion.Redemptions.Count >= promotion.GlobalUsageLimit) return null;
        if (promotion.Redemptions.Count(x => x.UserId == userId) >= promotion.PerCustomerUsageLimit) return null;
        if (promotion.ProductId.HasValue && quote.Items.All(x => x.ComboOfferId.HasValue || x.ProductId != promotion.ProductId)) return null;
        if (promotion.ProductCategoryId.HasValue)
        {
            var eligibleProductIds = await db.Products.Where(x => x.ProductCategoryId == promotion.ProductCategoryId).Select(x => x.ProductId).ToListAsync(cancellationToken);
            if (quote.Items.All(x => x.ComboOfferId.HasValue || !eligibleProductIds.Contains(x.ProductId))) return null;
        }
        return promotion;
    }

    private static decimal CalculateDiscount(decimal subtotal, Promotion? promotion)
    {
        if (promotion is null) return 0;
        var value = promotion.DiscountType.Equals("fixed", StringComparison.OrdinalIgnoreCase)
            ? promotion.DiscountValue
            : subtotal * promotion.DiscountValue / 100m;
        if (promotion.MaximumDiscountAmount.HasValue) value = Math.Min(value, promotion.MaximumDiscountAmount.Value);
        return Money(Math.Clamp(value, 0, subtotal));
    }

    private static void AllocateTotals(CheckoutQuote quote, IReadOnlyDictionary<int, ComboOffer> comboOffers)
    {
        decimal allocatedTax = 0;
        var items = quote.Items.ToList();
        var eligibleSubtotal = items.Where(x => !x.ComboOfferId.HasValue).Sum(x => Money(x.UnitPrice * x.Quantity));
        var comboTotal = items.Where(x => x.ComboOfferId.HasValue)
            .Sum(x => Money(x.UnitPrice * x.Quantity * (comboOffers[x.ComboOfferId!.Value].DiscountPercent ?? 0m) / 100m));
        var couponRemaining = quote.DiscountAmount - comboTotal;
        var eligibleItems = items.Where(x => !x.ComboOfferId.HasValue).ToArray();
        for (var index = 0; index < items.Count; index++)
        {
            var item = items[index];
            var gross = Money(item.UnitPrice * item.Quantity);
            var discount = item.ComboOfferId.HasValue
                ? Money(gross * (comboOffers[item.ComboOfferId.Value].DiscountPercent ?? 0m) / 100m)
                : ReferenceEquals(item, eligibleItems.LastOrDefault())
                    ? couponRemaining
                    : Money(eligibleSubtotal == 0 ? 0 : (quote.DiscountAmount - comboTotal) * gross / eligibleSubtotal);
            if (!item.ComboOfferId.HasValue) couponRemaining -= discount;
            item.DiscountAmount = discount;
            item.TaxAmount = Money((gross - discount) * item.GstRate / 100m);
            item.LineTotal = Money(gross - discount + item.TaxAmount + item.ShippingAmount);
            allocatedTax += item.TaxAmount;
        }
        quote.TaxAmount = Money(allocatedTax);
        quote.TotalAmount = Money(quote.SubtotalAmount - quote.DiscountAmount + quote.TaxAmount + quote.ShippingAmount);
    }

    private static CheckoutQuoteDto ToDto(CheckoutQuote quote) => new(
        quote.Id, quote.Currency, quote.ExpiresAtUtc, quote.SubtotalAmount, quote.DiscountAmount, quote.TaxAmount,
        quote.ShippingAmount, quote.TotalAmount, quote.CouponCode,
        quote.Items.Select(x => new CheckoutQuoteItemDto(x.ProductId, x.ProductVariantId, x.ProductPlanId, x.ProductTitle, x.Sku,
            x.ProductKind.ToString(), x.Quantity, x.UnitPrice, x.DiscountAmount, x.GstRate, x.TaxAmount, x.ShippingAmount, x.LineTotal)).ToList());

    private static OutboxMessage NewOutbox(string type, string aggregateId, object payload) => new()
    {
        Type = type, AggregateId = aggregateId, PayloadJson = JsonSerializer.Serialize(payload), OccurredAtUtc = DateTime.UtcNow
    };

    private static decimal Money(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
}
