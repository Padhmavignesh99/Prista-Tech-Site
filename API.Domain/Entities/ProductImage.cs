namespace API.Models;

public partial class ProductImage
{
    public long ProductImageId { get; set; }
    public int ProductId { get; set; }
    public byte[]? FileName { get; set; }
    public virtual Product Product { get; set; } = null!;
}
