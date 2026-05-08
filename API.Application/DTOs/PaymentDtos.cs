using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public class CreateRazorpayOrderRequest
{
    [Range(1, int.MaxValue)]
    public int OrderId { get; set; }
}

public class VerifyPaymentRequest
{
    [Range(1, int.MaxValue)]
    public int OrderId { get; set; }

    [Required, StringLength(80)]
    public string RazorpayOrderId { get; set; } = string.Empty;

    [Required, StringLength(80)]
    public string RazorpayPaymentId { get; set; } = string.Empty;

    [Required, StringLength(200)]
    public string RazorpaySignature { get; set; } = string.Empty;
}
