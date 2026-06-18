using API.Data;
using API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductPlansController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<List<ProductPlanResponseDto>>> Get([FromQuery] int productId)
    {
        if (productId <= 0) return BadRequest("productId is required.");

        var plans = await db.ProductPlans
            .AsNoTracking()
            .Where(p => p.ProductId == productId && p.IsActive != false)
            .OrderBy(p => p.DurationInMonths)
            .Select(p => new ProductPlanResponseDto(
                p.ProductPlanId,
                p.ProductId,
                p.DurationInMonths,
                p.Product.IsApp == true ? 1 : p.NoOfLicensesAssigned,
                p.Price,
                p.Discount,
                p.GroupPlanMonth,
                p.GroupPlanPrice,
                p.GroupNoOfLicenses,
                p.IsActive
            ))
            .ToListAsync();

        return Ok(plans);
    }

    [HttpPut("{productId:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<ProductPlanResponseDto>>> ReplacePlans(int productId, List<UpsertProductPlanRequest> plans)
    {
        if (productId <= 0) return BadRequest("Invalid productId.");
        if (plans is null) return BadRequest("Plans payload is required.");

        var product = await db.Products
            .AsNoTracking()
            .Select(p => new { p.ProductId, p.IsApp, p.IsActive })
            .FirstOrDefaultAsync(p => p.ProductId == productId);

        if (product is null) return NotFound("Product not found.");

        // Validate unique durations (ignore inactive items for uniqueness? keep strict).
        var normalized = plans
            .Where(p => p is not null)
            .Select(p => new
            {
                p.ProductPlanId,
                DurationInMonths = p.DurationInMonths,
                NoOfLicensesAssigned = product.IsApp == true ? 1 : p.NoOfLicensesAssigned,
                Price = p.Price,
                Discount = p.Discount,
                GroupPlanMonth = p.GroupPlanMonth,
                GroupPlanPrice = p.GroupPlanPrice,
                GroupNoOfLicenses = p.GroupNoOfLicenses,
                IsActive = p.IsActive ?? true
            })
            .ToList();

        if (normalized.Count < 1)
        {
            return BadRequest("At least one plan is required.");
        }

        if (product.IsApp == true)
        {
            if (normalized.Count > 3)
            {
                return BadRequest("Software products allow maximum 3 plans.");
            }

            // Software/apps: duration must be >= 1, and typically multiple plans.
            if (normalized.Any(p => p.DurationInMonths < 1))
            {
                return BadRequest("Software plans must have DurationInMonths >= 1.");
            }
        }
        else
        {
            // Products: allow one-time (0) and/or subscription-style (> 0) plans.
            // Keep the rule simple: no negative durations.
            if (normalized.Any(p => p.DurationInMonths < 0))
            {
                return BadRequest("Product plans must have DurationInMonths >= 0.");
            }
        }

        var dupeDuration = normalized
            .GroupBy(p => p.DurationInMonths)
            .FirstOrDefault(g => g.Count() > 1);
        if (dupeDuration is not null)
        {
            return BadRequest($"Duplicate DurationInMonths found: {dupeDuration.Key}.");
        }
        if (normalized.Any(p => p.NoOfLicensesAssigned < 1))
        {
            return BadRequest("NoOfLicensesAssigned must be at least 1.");
        }
        if (normalized.Any(p =>
            (p.GroupPlanMonth.HasValue && p.GroupPlanMonth < 1) ||
            (p.GroupPlanPrice.HasValue && p.GroupPlanPrice < 0) ||
            (p.GroupNoOfLicenses.HasValue && p.GroupNoOfLicenses < 1)))
        {
            return BadRequest("Group plan month, price, and license count must be valid when provided.");
        }

        var existing = await db.ProductPlans
            .Where(p => p.ProductId == productId)
            .ToListAsync();

        var byId = existing.ToDictionary(p => p.ProductPlanId);
        var idsInPayload = normalized
            .Where(p => p.ProductPlanId.HasValue)
            .Select(p => p.ProductPlanId!.Value)
            .ToHashSet();

        var existingToDelete = existing
            .Where(p => !idsInPayload.Contains(p.ProductPlanId))
            .ToList();

        var updates = new List<(Models.ProductPlan Entity, int DurationInMonths, int NoOfLicensesAssigned, decimal Price, decimal? Discount, int? GroupPlanMonth, decimal? GroupPlanPrice, int? GroupNoOfLicenses, bool IsActive)>();
        var creates = new List<(int DurationInMonths, int NoOfLicensesAssigned, decimal Price, decimal? Discount, int? GroupPlanMonth, decimal? GroupPlanPrice, int? GroupNoOfLicenses, bool IsActive)>();

        foreach (var plan in normalized)
        {
            if (plan.ProductPlanId.HasValue)
            {
                if (!byId.TryGetValue(plan.ProductPlanId.Value, out var entity))
                {
                    return BadRequest($"Invalid productPlanId: {plan.ProductPlanId.Value}.");
                }

                updates.Add((entity, plan.DurationInMonths, plan.NoOfLicensesAssigned, plan.Price, plan.Discount, plan.GroupPlanMonth, plan.GroupPlanPrice, plan.GroupNoOfLicenses, plan.IsActive));
            }
            else
            {
                creates.Add((plan.DurationInMonths, plan.NoOfLicensesAssigned, plan.Price, plan.Discount, plan.GroupPlanMonth, plan.GroupPlanPrice, plan.GroupNoOfLicenses, plan.IsActive));
            }
        }

        // Avoid unique index conflicts (ProductId + DurationInMonths) when swapping durations.
        // Do a 2-phase update within a transaction: move kept rows to temporary durations, then apply final state.
        await using var tx = await db.Database.BeginTransactionAsync();
        try
        {
            if (updates.Count > 0)
            {
                var tempBase = -1000000;
                for (var i = 0; i < updates.Count; i++)
                {
                    updates[i].Entity.DurationInMonths = tempBase - i;
                }

                await db.SaveChangesAsync();
            }

            if (existingToDelete.Count > 0)
            {
                db.ProductPlans.RemoveRange(existingToDelete);
            }

            foreach (var (entity, durationInMonths, noOfLicensesAssigned, price, discount, groupPlanMonth, groupPlanPrice, groupNoOfLicenses, isActive) in updates)
            {
                entity.DurationInMonths = durationInMonths;
                entity.NoOfLicensesAssigned = noOfLicensesAssigned;
                entity.Price = price;
                entity.Discount = discount;
                entity.GroupPlanMonth = groupPlanMonth;
                entity.GroupPlanPrice = groupPlanPrice;
                entity.GroupNoOfLicenses = groupNoOfLicenses;
                entity.IsActive = isActive;
            }

            foreach (var (durationInMonths, noOfLicensesAssigned, price, discount, groupPlanMonth, groupPlanPrice, groupNoOfLicenses, isActive) in creates)
            {
                db.ProductPlans.Add(new Models.ProductPlan
                {
                    ProductId = productId,
                    DurationInMonths = durationInMonths,
                    NoOfLicensesAssigned = noOfLicensesAssigned,
                    Price = price,
                    Discount = discount,
                    GroupPlanMonth = groupPlanMonth,
                    GroupPlanPrice = groupPlanPrice,
                    GroupNoOfLicenses = groupNoOfLicenses,
                    IsActive = isActive
                });
            }

            await db.SaveChangesAsync();
            await tx.CommitAsync();
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }

        var updated = await db.ProductPlans
            .AsNoTracking()
            .Where(p => p.ProductId == productId)
            .OrderBy(p => p.DurationInMonths)
            .Select(p => new ProductPlanResponseDto(
                p.ProductPlanId,
                p.ProductId,
                p.DurationInMonths,
                product.IsApp == true ? 1 : p.NoOfLicensesAssigned,
                p.Price,
                p.Discount,
                p.GroupPlanMonth,
                p.GroupPlanPrice,
                p.GroupNoOfLicenses,
                p.IsActive
            ))
            .ToListAsync();

        return Ok(updated);
    }
}
