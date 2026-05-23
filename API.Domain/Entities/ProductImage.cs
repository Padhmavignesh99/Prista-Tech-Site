namespace API.Models;

public class ProductImage
{
    public int ProductImageId { get; set; }
    public int ProductId { get; set; }
    public byte[] ImageData { get; set; } = [];
    public int SortOrder { get; set; }
    public bool? IsActive { get; set; }

    public virtual Product Product { get; set; } = null!;
}
