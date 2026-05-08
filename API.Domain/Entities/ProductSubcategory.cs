namespace API.Models;

public class ProductSubcategory
{
    public int ProductSubcategoryId { get; set; }
    public string Title { get; set; } = null!;
    public int ProductCategoryId { get; set; }
    public bool? IsActive { get; set; }
    public virtual ProductCategory ProductCategory { get; set; } = null!;
    public virtual ICollection<Product> Products { get; } = new List<Product>();
}
