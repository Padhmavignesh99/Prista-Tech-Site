using API.Data;
using API.DTOs;
using API.Mappers;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProductSubcategoriesController(AppDbContext dbContext) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll([FromQuery] int? categoryId = null, [FromQuery] bool includeInactive = false)
    {
        var query = dbContext.ProductSubcategories
            .AsNoTracking()
            .Include(s => s.ProductCategory)
            .AsQueryable();

        if (categoryId.HasValue)
        {
            query = query.Where(s => s.ProductCategoryId == categoryId.Value);
        }

        if (!includeInactive)
        {
            query = query.Where(s => s.IsActive == true);
        }

        var items = await query
            .OrderBy(s => s.Title)
            .Select(s => s.ToDto())
            .ToListAsync();

        return Ok(items);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(UpsertProductSubcategoryRequest request)
    {
        var title = request.Title.Trim();
        if (string.IsNullOrWhiteSpace(title))
        {
            return BadRequest("Subcategory title is required.");
        }

        var categoryExists = await dbContext.ProductCategories
            .AsNoTracking()
            .AnyAsync(c => c.ProductCategoryId == request.ProductCategoryId);
        if (!categoryExists)
        {
            return BadRequest("Invalid product category.");
        }

        var duplicate = await dbContext.ProductSubcategories
            .AsNoTracking()
            .AnyAsync(s => s.ProductCategoryId == request.ProductCategoryId && s.Title == title);
        if (duplicate)
        {
            return BadRequest("Subcategory already exists.");
        }

        var subcategory = new ProductSubcategory
        {
            Title = title,
            ProductCategoryId = request.ProductCategoryId,
            IsActive = request.IsActive ?? true
        };

        dbContext.ProductSubcategories.Add(subcategory);
        await dbContext.SaveChangesAsync();

        var created = await dbContext.ProductSubcategories
            .AsNoTracking()
            .Include(s => s.ProductCategory)
            .FirstAsync(s => s.ProductSubcategoryId == subcategory.ProductSubcategoryId);

        return CreatedAtAction(nameof(GetAll), new { id = created.ProductSubcategoryId }, created.ToDto());
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, UpsertProductSubcategoryRequest request)
    {
        var subcategory = await dbContext.ProductSubcategories.FirstOrDefaultAsync(s => s.ProductSubcategoryId == id);
        if (subcategory is null)
        {
            return NotFound();
        }

        var title = request.Title.Trim();
        if (string.IsNullOrWhiteSpace(title))
        {
            return BadRequest("Subcategory title is required.");
        }

        var categoryExists = await dbContext.ProductCategories
            .AsNoTracking()
            .AnyAsync(c => c.ProductCategoryId == request.ProductCategoryId);
        if (!categoryExists)
        {
            return BadRequest("Invalid product category.");
        }

        var duplicate = await dbContext.ProductSubcategories
            .AsNoTracking()
            .AnyAsync(s => s.ProductSubcategoryId != id
                && s.ProductCategoryId == request.ProductCategoryId
                && s.Title == title);
        if (duplicate)
        {
            return BadRequest("Subcategory already exists.");
        }

        subcategory.Title = title;
        subcategory.ProductCategoryId = request.ProductCategoryId;
        subcategory.IsActive = request.IsActive ?? true;

        await dbContext.SaveChangesAsync();

        var updated = await dbContext.ProductSubcategories
            .AsNoTracking()
            .Include(s => s.ProductCategory)
            .FirstAsync(s => s.ProductSubcategoryId == subcategory.ProductSubcategoryId);

        return Ok(updated.ToDto());
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var subcategory = await dbContext.ProductSubcategories.FirstOrDefaultAsync(s => s.ProductSubcategoryId == id);
        if (subcategory is null)
        {
            return NotFound();
        }

        var inUseByProducts = await dbContext.Products.AnyAsync(p => p.SubcategoryId == id);
        if (inUseByProducts)
        {
            return BadRequest("Cannot delete subcategory that is in use by products.");
        }

        var inUseByCategories = await dbContext.ProductCategories.AnyAsync(c => c.SubcategoryId == id);
        if (inUseByCategories)
        {
            return BadRequest("Cannot delete subcategory that is used by product categories.");
        }

        dbContext.ProductSubcategories.Remove(subcategory);
        await dbContext.SaveChangesAsync();
        return NoContent();
    }
}
