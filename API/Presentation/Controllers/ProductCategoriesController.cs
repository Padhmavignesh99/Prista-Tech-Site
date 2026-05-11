using API.Data;
using API.DTOs;
using API.Mappers;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProductCategoriesController(AppDbContext dbContext) : ControllerBase
{
    private static readonly string[] SoftwareCategoryTitles = ["Healthcare", "Manufacturing"];
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll([FromQuery] bool includeInactive = false)
    {
        var query = dbContext.ProductCategories
            .AsNoTracking()
            .AsQueryable();

        if (!includeInactive)
        {
            query = query.Where(c => c.IsActive == true);
        }

        var categories = await query
            .OrderBy(c => c.Title)
            .Select(c => c.ToDto())
            .ToListAsync();

        return Ok(categories);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(UpsertProductCategoryRequest request)
    {
        var title = request.Title.Trim();
        if (string.IsNullOrWhiteSpace(title))
        {
            return BadRequest("Category title is required.");
        }
        var type = NormalizeTypeByTitle(title, request.Type);

        var exists = await dbContext.ProductCategories
            .AsNoTracking()
            .AnyAsync(c => c.Title == title);
        if (exists)
        {
            return BadRequest("Category already exists.");
        }

        var imageBytesResult = TryDecodeBase64(request.ImageBase64);
        if (!imageBytesResult.Success)
        {
            return BadRequest("Invalid category image format.");
        }

        var category = new ProductCategory
        {
            Title = title,
            Type = type,
            Image = imageBytesResult.Value,
            SubcategoryId = request.SubcategoryId,
            WhatWeOffer = request.WhatWeOffer?.Trim(),
            WatchVideoLinks = SanitizeList(request.WatchVideoLinks),
            DownloadFiles = SanitizeList(request.DownloadFiles),
            SoftwareFiles = SanitizeList(request.SoftwareFiles),
            Tools = SanitizeList(request.Tools),
            IsActive = request.IsActive ?? true
        };

        dbContext.ProductCategories.Add(category);
        await dbContext.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { id = category.ProductCategoryId }, category.ToDto());
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, UpsertProductCategoryRequest request)
    {
        var category = await dbContext.ProductCategories.FirstOrDefaultAsync(c => c.ProductCategoryId == id);
        if (category is null)
        {
            return NotFound();
        }

        var title = request.Title.Trim();
        if (string.IsNullOrWhiteSpace(title))
        {
            return BadRequest("Category title is required.");
        }
        var type = NormalizeTypeByTitle(title, request.Type);

        var duplicate = await dbContext.ProductCategories
            .AsNoTracking()
            .AnyAsync(c => c.ProductCategoryId != id && c.Title == title);
        if (duplicate)
        {
            return BadRequest("Category already exists.");
        }

        var imageBytesResult = TryDecodeBase64(request.ImageBase64);
        if (!imageBytesResult.Success)
        {
            return BadRequest("Invalid category image format.");
        }

        category.Title = title;
        category.Type = type;
        category.Image = imageBytesResult.Value;
        category.SubcategoryId = request.SubcategoryId;
        category.WhatWeOffer = request.WhatWeOffer?.Trim();
        category.WatchVideoLinks = SanitizeList(request.WatchVideoLinks);
        category.DownloadFiles = SanitizeList(request.DownloadFiles);
        category.SoftwareFiles = SanitizeList(request.SoftwareFiles);
        category.Tools = SanitizeList(request.Tools);
        category.IsActive = request.IsActive ?? true;

        await dbContext.SaveChangesAsync();

        var updated = await dbContext.ProductCategories
            .AsNoTracking()
            .FirstAsync(c => c.ProductCategoryId == id);

        return Ok(updated.ToDto());
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var category = await dbContext.ProductCategories.FirstOrDefaultAsync(c => c.ProductCategoryId == id);
        if (category is null)
        {
            return NotFound();
        }

        var inUse = await dbContext.Products.AnyAsync(p => p.ProductCategoryId == id);
        if (inUse)
        {
            return BadRequest("Cannot delete category that is in use by products.");
        }

        dbContext.ProductCategories.Remove(category);
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    private static (bool Success, byte[]? Value) TryDecodeBase64(string? base64)
    {
        if (string.IsNullOrWhiteSpace(base64))
        {
            return (true, null);
        }

        var value = base64.Trim();
        var commaIndex = value.IndexOf(',');
        if (commaIndex >= 0)
        {
            value = value[(commaIndex + 1)..];
        }

        try
        {
            return (true, Convert.FromBase64String(value));
        }
        catch (FormatException)
        {
            return (false, null);
        }
    }

    private static string[] SanitizeList(IEnumerable<string>? values)
    {
        if (values is null)
        {
            return [];
        }

        return values
            .Select(value => value?.Trim())
            .Where(value => !string.IsNullOrWhiteSpace(value))
            .ToArray()!;
    }

    private static string NormalizeTypeByTitle(string title, string? requestedType)
    {
        var isSoftwareCategoryTitle = SoftwareCategoryTitles.Any(x => string.Equals(x, title, StringComparison.OrdinalIgnoreCase));
        if (isSoftwareCategoryTitle)
        {
            return "Software";
        }

        var normalizedType = (requestedType ?? string.Empty).Trim();
        return normalizedType.Equals("Software", StringComparison.OrdinalIgnoreCase) ? "Software" : "Product";
    }
}
