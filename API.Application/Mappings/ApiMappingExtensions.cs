using API.DTOs;
using API.Models;

namespace API.Mappers;

public static class ApiMappingExtensions
{
    public static OrderItemResponseDto ToDto(this OrderItem item) =>
        new(
            item.Id,
            item.OrderId,
            item.ProductId,
            item.PlanType,
            item.Quantity,
            item.UnitPrice,
            item.ProductTitle,
            item.Sku,
            item.ProductKind.ToString(),
            $"/api/products/{item.ProductId}/logo",
            item.DiscountAmount,
            item.GstRate,
            item.TaxAmount,
            item.ShippingAmount
        );

    public static OrderResponseDto ToDto(this Order order) =>
        new(
            order.Id,
            order.UserId.ToString(),
            order.ShippingAddress,
            order.SubtotalAmount,
            order.ShippingPrice,
            order.DiscountPrice,
            order.TotalAmount,
            (int)order.Status,
            (int)order.PaymentStatus,
            order.RazorpayOrderId,
            order.RazorpayPaymentId,
            order.CreatedAtUtc,
            order.UpdatedAtUtc,
            order.Items.Select(i => i.ToDto()).ToList(),
            order.Shipments
                .OrderByDescending(shipment => shipment.UpdatedAtUtc)
                .Select(shipment => new OrderShipmentResponseDto(
                    shipment.Id,
                    shipment.Carrier,
                    shipment.TrackingNumber,
                    shipment.Status.ToString(),
                    shipment.DispatchedAtUtc,
                    shipment.DeliveredAtUtc,
                    shipment.UpdatedAtUtc
                ))
                .ToList()
        );

    public static CartItemResponseDto ToDto(this CartItem item) =>
        new(
            item.Id,
            item.CartId,
            item.ProductId,
            item.Quantity,
            item.UnitPrice
        );

    public static CartResponseDto ToDto(this Cart cart)
    {
        var subtotal = cart.Items.Sum(i => i.UnitPrice * i.Quantity);
        var total = subtotal + cart.ShippingPrice - cart.DiscountPrice;
        return new(
            cart.Id,
            cart.UserId.ToString(),
            subtotal,
            cart.ShippingPrice,
            cart.DiscountPrice,
            total,
            cart.UpdatedAtUtc,
            cart.Items.Select(i => i.ToDto()).ToList()
        );
    }

    public static UserResponseDto ToDto(this TenantUser user, IEnumerable<string> roles) =>
        new(
            user.UserId.ToString(),
            user.EmployeeId,
            user.UserName,
            user.AlternateEmailId,
            user.DisplayName,
            user.Photo is null ? null : $"data:image/png;base64,{Convert.ToBase64String(user.Photo)}",
            user.IsActive == true,
            user.IsBlocked,
            user.LastLoginAtUtc,
            user.BlockedAtUtc,
            user.BlockReason,
            user.DeleteRequestedAtUtc,
            user.DeleteScheduledAtUtc,
            user.DeletedAtUtc,
            user.DeleteConfirm,
            user.DeactivatedAtUtc,
            user.CreatedOn,
            roles.ToList()
        );

    public static UserAddressResponseDto ToDto(this UserAddress address) =>
        new(
            address.Id,
            address.UserId.ToString(),
            address.AddressLine,
            address.Area,
            address.Landmark,
            address.CountryId,
            string.IsNullOrWhiteSpace(address.CountryName) ? address.Country?.Name ?? string.Empty : address.CountryName,
            address.StateId,
            string.IsNullOrWhiteSpace(address.StateName) ? address.State?.Name ?? string.Empty : address.StateName,
            address.Pincode,
            address.IsDefault,
            address.CreatedAtUtc,
            address.UpdatedAtUtc
        );

    public static AddressCountryResponseDto ToDto(this AddressCountry country) =>
        new(country.Id, country.Name);

    public static AddressStateResponseDto ToDto(this AddressState state) =>
        new(state.Id, state.CountryId, state.Name);

    public static AddressCountryResponseDto ToDto(this Country country) =>
        new(country.CountryId, country.Name);

    public static AddressStateResponseDto ToDto(this State state) =>
        new(state.StateId, state.CountryId, state.Name);

    public static ProductCategoryResponseDto ToDto(this ProductCategory category) =>
        new(
            category.ProductCategoryId,
            category.Title,
            category.Type,
            category.SubcategoryId,
            category.WhatWeOffer,
            category.WatchVideoLinks ?? Array.Empty<string>(),
            category.DownloadFiles ?? Array.Empty<string>(),
            category.SoftwareFiles ?? Array.Empty<string>(),
            category.Tools ?? Array.Empty<string>(),
            category.Image is null ? null : Convert.ToBase64String(category.Image),
            category.IsActive
        );

    public static ProductSubcategoryResponseDto ToDto(this ProductSubcategory subcategory) =>
        new(
            subcategory.ProductSubcategoryId,
            subcategory.Title,
            subcategory.ProductCategoryId,
            subcategory.ProductCategory?.Title ?? string.Empty,
            subcategory.IsActive
        );

    public static ProductResponseDto ToDto(this Product product) =>
        new(
            product.ProductId,
            product.Title,
            product.ProductCategoryId,
            product.ProductCategory?.Title ?? string.Empty,
            product.SubcategoryId,
            product.LogoFileName is null ? null : Convert.ToBase64String(product.LogoFileName),
            product.ProductImages
                .Where(i => i.IsActive != false && i.ImageData != null && i.ImageData.Length > 0)
                .OrderBy(i => i.SortOrder)
                .ThenBy(i => i.ProductImageId)
                .Select(i => Convert.ToBase64String(i.ImageData))
                .ToList(),
            product.ProductPdf is null ? null : Convert.ToBase64String(product.ProductPdf),
            product.IsApp,
            product.SiteUrl,
            product.SoftwareDriveUrl,
            product.ShortDescription,
            product.ProductDescription,
            product.Features,
            product.Uniformity,
            product.EnhancedPerformance,
            product.QualityImprovement,
            product.Efficiency,
            product.Scope,
            product.Whatisit,
            product.KeyFeatures,
            product.Whereisused,
            product.YoutubeVideoLink,
            product.ShippingPrice,
            ResolveDisplayDiscountPercent(product),
            product.GstTax,
            ResolveDisplayPrice(product),
            product.SensorTypes,
            product.InterfaceTypes,
            product.IsHomeBanner,
            product.IsSmallBanner,
            product.ShowUserReviews,
            product.ShowUserReviewForm,
            product.IsUpcoming,
            product.IsActive,
            product.ProductPlans
                .Where(p => p.IsActive != false)
                .OrderBy(p => p.DurationInMonths)
                .ThenBy(p => p.ProductPlanId)
                .Select(p => new ProductPlanResponseDto(
                    p.ProductPlanId,
                    p.ProductId,
                    p.PlanType,
                    p.DurationInMonths,
                    product.IsApp == true && p.PlanType == "Individual" ? 1 : p.NoOfLicensesAssigned,
                    p.Price,
                    p.Discount,
                    p.GroupPlanMonth,
                    p.GroupPlanPrice,
                    p.GroupNoOfLicenses,
                    p.FreePlan,
                    p.FreeMonth,
                    p.PlanPoints,
                    p.IsActive
                ))
                .ToList(),
            product.LogoFileName is { Length: > 0 }
                ? $"/api/products/{product.ProductId}/logo"
                : null,
            product.ProductImages
                .Where(i => i.IsActive != false && i.ImageData != null && i.ImageData.Length > 0)
                .OrderBy(i => i.SortOrder)
                .ThenBy(i => i.ProductImageId)
                .Select(i => $"/api/products/{product.ProductId}/preview-images/{i.ProductImageId}")
                .ToList()
        );

    private static decimal ResolveDisplayPrice(Product product)
    {
        var plans = product.ProductPlans
            .Where(p => p.IsActive != false && p.PlanType == "Individual")
            .ToList();

        if (plans.Count == 0)
        {
            return 0;
        }

        if (product.IsApp == true)
        {
            var match = plans
                .Where(p => p.DurationInMonths > 0)
                .OrderBy(p => p.DurationInMonths)
                .Select(p => p.Price)
                .FirstOrDefault();
            return match;
        }

        var duration0 = plans
            .Where(p => p.DurationInMonths == 0)
            .OrderBy(p => p.ProductPlanId)
            .Select(p => p.Price)
            .FirstOrDefault();

        if (duration0 > 0)
        {
            return duration0;
        }

        return plans.OrderBy(p => p.DurationInMonths).Select(p => p.Price).FirstOrDefault();
    }

    private static decimal ResolveDisplayDiscountPercent(Product product)
    {
        var plans = product.ProductPlans
            .Where(p => p.IsActive != false && p.PlanType == "Individual")
            .ToList();

        if (plans.Count == 0)
        {
            return 0;
        }

        if (product.IsApp == true)
        {
            var match = plans
                .Where(p => p.DurationInMonths > 0)
                .OrderBy(p => p.DurationInMonths)
                .Select(p => p.Discount ?? 0)
                .FirstOrDefault();
            return match;
        }

        var duration0 = plans
            .Where(p => p.DurationInMonths == 0)
            .OrderBy(p => p.ProductPlanId)
            .Select(p => p.Discount ?? 0)
            .FirstOrDefault();

        if (duration0 > 0)
        {
            return duration0;
        }

        return plans.OrderBy(p => p.DurationInMonths).Select(p => p.Discount ?? 0).FirstOrDefault();
    }

    public static OrderCancellationResponseDto ToDto(this OrderCancellationRequest cancellation, UserResponseDto? user = null) =>
        new(
            cancellation.Id,
            cancellation.OrderId,
            cancellation.UserId.ToString(),
            cancellation.Reason,
            (int)cancellation.Status,
            cancellation.ReviewedByUserId?.ToString(),
            cancellation.ReviewComment,
            cancellation.CreatedAtUtc,
            cancellation.ReviewedAtUtc,
            cancellation.Order?.ToDto(),
            user
        );

    public static ProductReviewResponseDto ToDto(this ProductReview review) =>
        new(
            review.ProductReviewId,
            review.ProductId,
            review.Reviewer,
            review.Rating,
            review.Reason,
            review.CreatedAtUtc
        );
}
