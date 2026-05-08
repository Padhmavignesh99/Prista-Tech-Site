using System;

namespace API.Models;

public class ProductReview
{
    public int ProductReviewId { get; set; }
    public int ProductId { get; set; }
    public string Reviewer { get; set; } = string.Empty;
    public int Rating { get; set; }
    public string Reason { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }

    public virtual Product Product { get; set; } = null!;
}
