namespace API.DTOs;

public record OrderItemResponseDto(
    int Id,
    int OrderId,
    int ProductId,
    string? PlanType,
    int Quantity,
    decimal UnitPrice,
    string? ProductTitle = null,
    string? Sku = null,
    string? ProductKind = null,
    string? ProductLogoUrl = null,
    decimal DiscountAmount = 0,
    decimal GstRate = 0,
    decimal TaxAmount = 0,
    decimal ShippingAmount = 0
);

public record OrderShipmentResponseDto(
    long Id,
    string Carrier,
    string TrackingNumber,
    string Status,
    DateTime? DispatchedAtUtc,
    DateTime? DeliveredAtUtc,
    DateTime UpdatedAtUtc
);

public record OrderResponseDto(
    int Id,
    string UserId,
    string ShippingAddress,
    decimal SubtotalAmount,
    decimal ShippingPrice,
    decimal DiscountPrice,
    decimal TotalAmount,
    int Status,
    int PaymentStatus,
    string? RazorpayOrderId,
    string? RazorpayPaymentId,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc,
    IReadOnlyList<OrderItemResponseDto> Items,
    IReadOnlyList<OrderShipmentResponseDto>? Shipments = null
);

public record CartItemResponseDto(
    int Id,
    int CartId,
    int ProductId,
    int Quantity,
    decimal UnitPrice
);

public record CartResponseDto(
    int Id,
    string UserId,
    decimal SubtotalAmount,
    decimal ShippingPrice,
    decimal DiscountPrice,
    decimal TotalAmount,
    DateTime UpdatedAtUtc,
    IReadOnlyList<CartItemResponseDto> Items
);

public record UserResponseDto(
    string Id,
    long? EmployeeId,
    string Email,
    string? AlternateEmailId,
    string FullName,
    string? ProfileImageDataUrl,
    bool IsActive,
    bool IsBlocked,
    DateTime? LastLoginAtUtc,
    DateTime? BlockedAtUtc,
    string? BlockReason,
    DateTime? DeleteRequestedAtUtc,
    DateTime? DeleteScheduledAtUtc,
    DateTime? DeletedAtUtc,
    bool DeleteConfirm,
    DateTime? DeactivatedAtUtc,
    DateTime CreatedAtUtc,
    IReadOnlyList<string> Roles
);

public record UserAddressResponseDto(
    int Id,
    string UserId,
    string AddressLine,
    string Area,
    string Landmark,
    int CountryId,
    string CountryName,
    int StateId,
    string StateName,
    string Pincode,
    bool IsDefault,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc
);

public record AddressCountryResponseDto(
    int Id,
    string Name
);

public record AddressStateResponseDto(
    int Id,
    int CountryId,
    string Name
);

public record OrderCancellationResponseDto(
    int Id,
    int OrderId,
    string UserId,
    string Reason,
    int Status,
    string? ReviewedByUserId,
    string? ReviewComment,
    DateTime CreatedAtUtc,
    DateTime? ReviewedAtUtc,
    OrderResponseDto? Order,
    UserResponseDto? User
);

public record RazorpayOrderResponseDto(
    string Key,
    int OrderId,
    string RazorpayOrderId,
    decimal Amount,
    string Currency
);
