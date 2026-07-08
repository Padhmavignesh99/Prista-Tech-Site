using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public record ProductPlanResponseDto(
    int ProductPlanId,
    int ProductId,
    int DurationInMonths,
    int NoOfLicensesAssigned,
    decimal Price,
    decimal? Discount,
    int? GroupPlanMonth,
    decimal? GroupPlanPrice,
    int? GroupNoOfLicenses,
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
    long CreatedBy
);

public class CreateSubscriptionRequest
{
    [Range(1, int.MaxValue)]
    public int ProductPlanId { get; set; }

    [Range(1, 100000)]
    public int NoOfLicenses { get; set; } = 1;
}
