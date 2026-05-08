namespace API.Models;

public class ProductCategory
{
    public int ProductCategoryId { get; set; }
    public string Title { get; set; } = null!;
    public string Type { get; set; } = "Product";
    public int? SubcategoryId { get; set; }
    public byte[]? Image { get; set; }
    public string? WhatWeOffer { get; set; }
    public string[]? WatchVideoLinks { get; set; }
    public string[]? DownloadFiles { get; set; }
    public string[]? SoftwareFiles { get; set; }
    public string[]? Tools { get; set; }
    public bool? IsActive { get; set; }
    public virtual ICollection<ProductSubcategory> Subcategories { get; } = new List<ProductSubcategory>();
    public virtual ICollection<Product> Products { get; } = new List<Product>();
}
