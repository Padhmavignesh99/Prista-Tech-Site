using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public class CartItemRequest
{
    [Range(1, int.MaxValue)]
    public int ProductId { get; set; }

    [Range(1, 100)]
    public int Quantity { get; set; }
}

public class CartUpsertRequest
{
    [Range(0, 1000000000)]
    public decimal ShippingPrice { get; set; }

    [Range(0, 1000000000)]
    public decimal DiscountPrice { get; set; }

    public List<CartItemRequest> Items { get; set; } = [];
}
