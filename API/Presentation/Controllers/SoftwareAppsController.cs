using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SoftwareAppsController(AppDbContext db) : ControllerBase
{
    private int ResolveTenantId()
    {
        var raw = User.FindFirstValue("tenantId");
        return int.TryParse(raw, out var tenantId) && tenantId > 0 ? tenantId : 1;
    }

    private long? ResolveUserId()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(claim, out var userId) ? userId : null;
    }

    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult<List<SoftwareAppDto>>> GetApps()
    {
        var tenantId = ResolveTenantId();
        var userId = ResolveUserId();

        var installedIds = userId is null
            ? new HashSet<int>()
            : (await db.UserApplications
                .AsNoTracking()
                .Where(x => x.TenantId == tenantId && x.UserId == userId.Value && x.IsActive)
                .Select(x => x.ProductId)
                .ToListAsync()).ToHashSet();

        var apps = await db.Products
            .AsNoTracking()
            .Where(p =>
                p.IsActive != false &&
                p.IsApp == true)
            .Include(p => p.ProductCategory)
            .OrderByDescending(p => p.IsUpcoming)
            .ThenBy(p => p.ProductCategory.Title)
            .ThenBy(p => p.Title)
            .Select(p => new SoftwareAppDto(
                p.ProductId,
                p.SoftwareDriveUrl ?? p.SiteUrl ?? p.ProductId.ToString(),
                p.Title,
                p.ShortDescription ?? string.Empty,
                p.ProductDescription ?? p.Whatisit,
                p.ProductCategory.Title,
                db.ProductPlans
                    .Where(pl => pl.ProductId == p.ProductId && pl.IsActive != false && pl.DurationInMonths > 0)
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.Price)
                    .FirstOrDefault(),
                p.IsUpcoming,
                installedIds.Contains(p.ProductId),
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                p.SiteUrl ?? p.SoftwareDriveUrl,
                p.LogoFileName == null ? null : Convert.ToBase64String(p.LogoFileName)
            ))
            .ToListAsync();

        return Ok(apps);
    }

    [Authorize]
    [HttpGet("mine")]
    public async Task<ActionResult<List<SoftwareAppDto>>> GetMyApps()
    {
        var tenantId = ResolveTenantId();
        var userId = ResolveUserId();
        if (!userId.HasValue)
        {
            return Unauthorized();
        }
        var now = DateTime.UtcNow;

        var apps = await db.UserApplications
            .AsNoTracking()
            .Where(x => x.TenantId == tenantId && x.UserId == userId.Value && x.IsActive)
            .Select(x => new
            {
                x.Product,
                x.Subscription
            })
            .Where(x => x.Subscription != null)
            .Where(x => x.Subscription!.IsActive != false)
            .Where(x => x.Subscription!.IsExpired == false)
            .Where(x => x.Subscription!.ExpiredOn > now)
            .Where(x => x.Product != null)
            .Where(p =>
                p.Product!.IsActive != false &&
                p.Product.IsApp == true)
            .OrderBy(p => p.Product!.Title)
            .Select(p => new SoftwareAppDto(
                p.Product!.ProductId,
                p.Product.SoftwareDriveUrl ?? p.Product.SiteUrl ?? p.Product.ProductId.ToString(),
                p.Product.Title,
                p.Product.ShortDescription ?? string.Empty,
                p.Product.ProductDescription ?? p.Product.Whatisit,
                p.Product.ProductCategory.Title,
                db.ProductPlans
                    .Where(pl => pl.ProductId == p.Product.ProductId && pl.IsActive != false && pl.DurationInMonths > 0)
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.Price)
                    .FirstOrDefault(),
                p.Product.IsUpcoming,
                true,
                null,
                null,
                null,
                null,
                p.Subscription != null ? p.Subscription.StartOn : null,
                p.Subscription != null ? p.Subscription.ExpiredOn : null,
                p.Subscription != null ? p.Subscription.IsExpired : null,
                p.Product.SiteUrl ?? p.Product.SoftwareDriveUrl,
                p.Product.LogoFileName == null ? null : Convert.ToBase64String(p.Product.LogoFileName)
            ))
            .ToListAsync();

        return Ok(apps);
    }

    [Authorize]
    [HttpPost("mine/{softwareAppId:int}")]
    public async Task<IActionResult> Install(int softwareAppId)
    {
        var tenantId = ResolveTenantId();
        var userId = ResolveUserId();
        if (!userId.HasValue)
        {
            return Unauthorized();
        }

        var appExists = await db.Products
            .AsNoTracking()
            .AnyAsync(p =>
                p.ProductId == softwareAppId &&
                p.IsActive != false &&
                p.IsApp == true);
        if (!appExists)
        {
            return NotFound("Software not found.");
        }

        var exists = await db.UserApplications
            .AnyAsync(x => x.TenantId == tenantId && x.UserId == userId.Value && x.ProductId == softwareAppId);
        if (exists)
        {
            return Ok(new { message = "Already installed." });
        }

        db.UserApplications.Add(new UserApplication
        {
            TenantId = tenantId,
            UserId = userId.Value,
            ProductId = softwareAppId,
            IsActive = true,
            InstalledAtUtc = DateTime.UtcNow
        });
        await db.SaveChangesAsync();
        return Ok(new { message = "Installed." });
    }

    [Authorize]
    [HttpDelete("mine/{softwareAppId:int}")]
    public async Task<IActionResult> Uninstall(int softwareAppId)
    {
        var tenantId = ResolveTenantId();
        var userId = ResolveUserId();
        if (!userId.HasValue)
        {
            return Unauthorized();
        }

        var existing = await db.UserApplications
            .FirstOrDefaultAsync(x => x.TenantId == tenantId && x.UserId == userId.Value && x.ProductId == softwareAppId);
        if (existing is null)
        {
            return Ok(new { message = "Not installed." });
        }

        db.UserApplications.Remove(existing);
        await db.SaveChangesAsync();
        return Ok(new { message = "Removed." });
    }
}
