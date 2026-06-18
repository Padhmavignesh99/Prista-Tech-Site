using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public class CheckoutItemRequest
{
    [Range(1, int.MaxValue)]
    public int ProductId { get; set; }

    public int? ProductPlanId { get; set; }

    public bool IsGroupPlan { get; set; }

    [Range(1, 100)]
    public int Quantity { get; set; }
}

public class CheckoutRequest
{
    [StringLength(600, MinimumLength = 10)]
    public string? ShippingAddress { get; set; }

    public int? ShippingAddressId { get; set; }

    [Range(0, 1000000000)]
    public decimal ShippingPrice { get; set; }

    [Range(0, 1000000000)]
    public decimal DiscountPrice { get; set; }

    [MinLength(1)]
    public List<CheckoutItemRequest> Items { get; set; } = [];
}

public class CancellationRequestDto
{
    [Required, StringLength(500, MinimumLength = 5)]
    public string Reason { get; set; } = string.Empty;
}

public class CancellationReviewDto
{
    public bool Approve { get; set; }

    [StringLength(500)]
    public string? Comment { get; set; }
}

public class UpdateOrderShippingAddressRequest
{
    [StringLength(600, MinimumLength = 10)]
    public string? ShippingAddress { get; set; }

    public int? ShippingAddressId { get; set; }
}
