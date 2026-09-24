using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public record ProductPlanResponseDto(
    int ProductPlanId,
    int ProductId,
    string PlanType,
    int DurationInMonths,
    int NoOfLicensesAssigned,
    decimal Price,
    decimal? OfferPrice,
    decimal EffectivePrice,
    bool IsOfferActive,
    int? GroupPlanMonth,
    decimal? GroupPlanPrice,
    int? GroupNoOfLicenses,
    bool FreePlan,
    int? FreeMonth,
    IReadOnlyList<string> PlanPoints,
    bool? IsActive
);

public record SubscriptionResponseDto(
    long SubscriptionId,
    int TenantId,
    int ProductId,
    string ProductTitle,
    int ProductPlanId,
    int DurationInMonths,
    int NoOfLicenses,
    int NoOfLicensesAssigned,
    string? PlanType,
    string? LicenseBundleName,
    DateTime StartOn,
    DateTime ExpiredOn,
    bool IsExpired,
    bool? IsActive,
    long PaymentId,
    string RazorPayPaymentId,
    long CreatedBy,
    bool CancelAtPeriodEnd = false,
    DateTime? CancelledOn = null,
    string? LogoUrl = null
);

public class CreateSubscriptionRequest
{
    [Range(1, int.MaxValue)]
    public int ProductPlanId { get; set; }

    [Range(1, 100000)]
    public int NoOfLicenses { get; set; } = 1;
}
