using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductPlansController(AppDbContext db) : ControllerBase
{
    private const int GroupIdOffset = 1_000_000_000;

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<List<ProductPlanResponseDto>>> Get([FromQuery] int productId)
    {
        if (productId <= 0) return BadRequest("productId is required.");
        var individual = await db.ProductIndividualPlans.AsNoTracking().Where(x => x.ProductId == productId && x.IsActive != false).ToListAsync();
        var group = await db.ProductGroupPlans.AsNoTracking().Where(x => x.ProductId == productId && x.IsActive != false).ToListAsync();
        return Ok(individual.Select(ToResponse).Concat(group.Select(ToResponse)).OrderBy(x => x.PlanType).ThenBy(x => x.DurationInMonths).ToList());
    }

    [HttpPut("{productId:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<ProductPlanResponseDto>>> ReplacePlans(int productId, List<UpsertProductPlanRequest> plans)
    {
        if (productId <= 0 || plans is null) return BadRequest("Invalid product plan payload.");
        var product = await db.Products.AsNoTracking().Where(x => x.ProductId == productId).Select(x => new { x.ProductId, x.IsApp }).FirstOrDefaultAsync();
        if (product is null) return NotFound("Product not found.");

        var normalized = plans.Select(p => new Normalized(
            p.ProductPlanId,
            string.Equals(p.PlanType, "Group", StringComparison.OrdinalIgnoreCase) ? "Group" : "Individual",
            p.DurationInMonths,
            product.IsApp == true && !string.Equals(p.PlanType, "Group", StringComparison.OrdinalIgnoreCase) ? 1 : p.NoOfLicensesAssigned,
            p.Price, p.Discount, product.IsApp == true && p.FreePlan, product.IsApp == true ? p.FreeMonth : null,
            product.IsApp == true ? (p.PlanPoints ?? []).Where(x => !string.IsNullOrWhiteSpace(x)).Select(x => x.Trim()).ToArray() : [], p.IsActive ?? true)).ToList();

        if (normalized.Count == 0) return BadRequest("At least one plan is required.");
        if (product.IsApp == true)
        {
            if (normalized.Count(x => x.Type == "Individual") > 3 || normalized.Count(x => x.Type == "Group") > 3) return BadRequest("Software products allow maximum 3 plans of each type.");
            if (normalized.Any(x => x.Duration < 1)) return BadRequest("Software plans must have duration of at least 1 month.");
        }
        else if (normalized.Count != 1 || normalized[0].Type != "Individual" || normalized[0].Duration != 0) return BadRequest("Products must have exactly one individual price.");
        if (normalized.GroupBy(x => new { x.Type, x.Duration }).Any(x => x.Count() > 1)) return BadRequest("Duplicate plan duration found.");
        if (normalized.Any(x => x.Licenses < 1 || x.Price < 0 || x.Discount < 0 || x.FreeMonth < 0)) return BadRequest("Plan values must be valid.");

        await using var tx = await db.Database.BeginTransactionAsync();
        var individual = await db.ProductIndividualPlans.Where(x => x.ProductId == productId).ToListAsync();
        var group = await db.ProductGroupPlans.Where(x => x.ProductId == productId).ToListAsync();
        var individualIds = normalized.Where(x => x.Type == "Individual" && x.Id.HasValue).Select(x => x.Id!.Value).ToHashSet();
        var groupIds = normalized.Where(x => x.Type == "Group" && x.Id.HasValue).Select(x => x.Id!.Value - GroupIdOffset).ToHashSet();
        db.ProductIndividualPlans.RemoveRange(individual.Where(x => !individualIds.Contains(x.ProductIndividualPlanId)));
        db.ProductGroupPlans.RemoveRange(group.Where(x => !groupIds.Contains(x.ProductGroupPlanId)));

        foreach (var item in normalized)
        {
            if (item.Type == "Individual")
            {
                var entity = item.Id.HasValue ? individual.FirstOrDefault(x => x.ProductIndividualPlanId == item.Id.Value) : null;
                if (item.Id.HasValue && entity is null) return BadRequest("Invalid individual plan id.");
                entity ??= new ProductIndividualPlan { ProductId = productId, NoOfLicensesAssigned = 1 };
                Apply(entity, item);
                if (entity.ProductIndividualPlanId == 0) db.ProductIndividualPlans.Add(entity);
            }
            else
            {
                var entity = item.Id.HasValue ? group.FirstOrDefault(x => x.ProductGroupPlanId == item.Id.Value - GroupIdOffset) : null;
                if (item.Id.HasValue && entity is null) return BadRequest("Invalid group plan id.");
                entity ??= new ProductGroupPlan { ProductId = productId };
                Apply(entity, item);
                if (entity.ProductGroupPlanId == 0) db.ProductGroupPlans.Add(entity);
            }
        }
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return await Get(productId);
    }

    private static void Apply(ProductIndividualPlan e, Normalized x) { e.DurationInMonths = x.Duration; e.NoOfLicensesAssigned = 1; e.Price = x.Price; e.Discount = x.Discount; e.FreePlan = x.FreePlan; e.FreeMonth = x.FreeMonth; e.PlanPoints = x.Points; e.IsActive = x.Active; }
    private static void Apply(ProductGroupPlan e, Normalized x) { e.DurationInMonths = x.Duration; e.NoOfLicenses = x.Licenses; e.Price = x.Price; e.Discount = x.Discount; e.FreePlan = x.FreePlan; e.FreeMonth = x.FreeMonth; e.PlanPoints = x.Points; e.IsActive = x.Active; }
    private static ProductPlanResponseDto ToResponse(ProductIndividualPlan x) => new(x.ProductIndividualPlanId, x.ProductId, "Individual", x.DurationInMonths, 1, x.Price, x.Discount, null, null, null, x.FreePlan, x.FreeMonth, x.PlanPoints, x.IsActive);
    private static ProductPlanResponseDto ToResponse(ProductGroupPlan x) => new(GroupIdOffset + x.ProductGroupPlanId, x.ProductId, "Group", x.DurationInMonths, x.NoOfLicenses, x.Price, x.Discount, null, null, null, x.FreePlan, x.FreeMonth, x.PlanPoints, x.IsActive);
    private record Normalized(int? Id, string Type, int Duration, int Licenses, decimal Price, decimal? Discount, bool FreePlan, int? FreeMonth, string[] Points, bool Active);
}
