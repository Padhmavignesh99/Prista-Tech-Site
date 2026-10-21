using System.ComponentModel.DataAnnotations;
using API.Data;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

public sealed class ComboHardwareItemRequest
{
    [Range(1, int.MaxValue)] public int ProductId { get; init; }
    [Range(typeof(decimal), "0.01", "999999999")] public decimal Price { get; init; }
}

public sealed class ComboSoftwareItemRequest
{
    [Range(1, int.MaxValue)] public int ProductPlanId { get; init; }
    [Range(typeof(decimal), "0.01", "999999999")] public decimal Price { get; init; }
}

public sealed class ComboOfferUpsertRequest
{
    [Required, StringLength(160, MinimumLength = 3)] public string Title { get; init; } = string.Empty;
    // Combo codes are assigned by the server from the database identity.
    public string? Code { get; init; }
    [MinLength(1)] public List<ComboHardwareItemRequest> HardwareItems { get; init; } = [];
    [MinLength(1)] public List<ComboSoftwareItemRequest> SoftwareItems { get; init; } = [];
    [Range(typeof(decimal), "0.01", "100")] public decimal? DiscountPercent { get; init; }
    public DateTime OfferStartUtc { get; init; }
    public DateTime OfferEndUtc { get; init; }
    public bool IsActive { get; init; }
}

[ApiController]
[Route("api/combo-offers")]
public sealed class ComboOffersController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> Get([FromQuery] int? hardwareProductId, [FromQuery] int? softwareProductId,
        [FromQuery] bool includeInactive, CancellationToken cancellationToken)
    {
        var isAdminView = includeInactive && User.IsInRole("Admin");
        var now = DateTime.UtcNow;
        var offers = await db.ComboOffers.AsNoTracking()
            .Include(x => x.HardwareItems).ThenInclude(x => x.Product)
            .Include(x => x.SoftwareItems).ThenInclude(x => x.ProductPlan).ThenInclude(x => x.Product)
            // Customer pages receive live and scheduled offers. Their clocks reveal
            // each offer at its exact start and hide it at its exact end without a reload.
            .Where(x => (isAdminView || (x.IsActive && now < x.OfferEndUtc)) &&
                (!hardwareProductId.HasValue || x.HardwareItems.Any(i => i.ProductId == hardwareProductId)) &&
                (!softwareProductId.HasValue || x.SoftwareItems.Any(i => i.ProductPlan.ProductId == softwareProductId)))
            .OrderBy(x => x.Title).ToListAsync(cancellationToken);

        var valid = offers.Where(x => isAdminView ||
            (x.HardwareItems.Count > 0 && x.SoftwareItems.Count > 0 &&
             x.HardwareItems.All(i => i.Price > 0 && i.Product.IsActive == true && i.Product.IsApp != true) &&
             x.SoftwareItems.All(i => i.Price > 0 && i.ProductPlan.IsActive != false &&
                 (i.ProductPlan.PlanType == "Individual" || i.ProductPlan.PlanType == "Group") &&
                 i.ProductPlan.DurationInMonths > 0 && i.ProductPlan.Product.IsActive == true && i.ProductPlan.Product.IsApp == true)));
        return Ok(valid.Select(ToResponse));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public Task<IActionResult> Create(ComboOfferUpsertRequest request, CancellationToken cancellationToken) => Save(null, request, cancellationToken);

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public Task<IActionResult> Update(int id, ComboOfferUpsertRequest request, CancellationToken cancellationToken) => Save(id, request, cancellationToken);

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var offer = await db.ComboOffers
            .Include(x => x.HardwareItems)
            .Include(x => x.SoftwareItems)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (offer is null) return NotFound();

        db.ComboOfferHardwareItems.RemoveRange(offer.HardwareItems);
        db.ComboOfferSoftwareItems.RemoveRange(offer.SoftwareItems);
        db.ComboOffers.Remove(offer);
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private async Task<IActionResult> Save(int? id, ComboOfferUpsertRequest request, CancellationToken cancellationToken)
    {
        var title = request.Title.Trim();
        if (request.HardwareItems.Count == 0 || request.SoftwareItems.Count == 0 ||
            request.HardwareItems.Select(x => x.ProductId).Distinct().Count() != request.HardwareItems.Count ||
            request.SoftwareItems.Select(x => x.ProductPlanId).Distinct().Count() != request.SoftwareItems.Count ||
            request.HardwareItems.Any(x => x.Price <= 0) || request.SoftwareItems.Any(x => x.Price <= 0) ||
            request.DiscountPercent is <= 0 or > 100 || request.OfferStartUtc >= request.OfferEndUtc ||
            request.OfferEndUtc <= DateTime.UtcNow)
            return BadRequest("Enter a title, select at least one hardware product and one software plan, use positive prices, and choose a valid future end time.");

        var hardwareIds = request.HardwareItems.Select(x => x.ProductId).ToArray();
        var planIds = request.SoftwareItems.Select(x => x.ProductPlanId).ToArray();
        var hardware = await db.Products.AsNoTracking().Where(x => hardwareIds.Contains(x.ProductId) && x.IsActive == true && x.IsApp != true).ToListAsync(cancellationToken);
        var plans = await db.ProductPlans.AsNoTracking().Include(x => x.Product).Where(x => planIds.Contains(x.ProductPlanId) && x.IsActive != false &&
            (x.PlanType == "Individual" || x.PlanType == "Group") && x.DurationInMonths > 0 &&
            x.Product.IsActive == true && x.Product.IsApp == true).ToListAsync(cancellationToken);
        if (hardware.Count != hardwareIds.Length || plans.Count != planIds.Length)
            return BadRequest("Every selected item must be an active hardware product or active individual or group software plan.");
        if (plans.GroupBy(x => new { x.ProductId, x.PlanType }).Any(group => group.Count() > 1))
            return BadRequest("Choose no more than one Individual plan and one Group plan for each software product.");
        var offer = id.HasValue
            ? await db.ComboOffers.Include(x => x.HardwareItems).Include(x => x.SoftwareItems).FirstOrDefaultAsync(x => x.Id == id, cancellationToken)
            : new ComboOffer();
        if (offer is null) return NotFound();
        if (id.HasValue)
        {
            db.ComboOfferHardwareItems.RemoveRange(offer.HardwareItems);
            db.ComboOfferSoftwareItems.RemoveRange(offer.SoftwareItems);
        }
        var firstHardware = request.HardwareItems[0]; var firstSoftware = request.SoftwareItems[0];
        offer.Title = title;
        offer.HardwareProductId = firstHardware.ProductId; offer.HardwarePrice = firstHardware.Price;
        offer.SoftwarePlanId = firstSoftware.ProductPlanId; offer.SoftwarePrice = firstSoftware.Price;
        offer.DiscountPercent = request.DiscountPercent;
        offer.OfferStartUtc = request.OfferStartUtc.ToUniversalTime();
        offer.OfferEndUtc = request.OfferEndUtc.ToUniversalTime(); offer.IsActive = request.IsActive;
        offer.HardwareItems = request.HardwareItems.Select(x => new ComboOfferHardwareItem { ProductId = x.ProductId, Price = x.Price }).ToList();
        offer.SoftwareItems = request.SoftwareItems.Select(x => new ComboOfferSoftwareItem { ProductPlanId = x.ProductPlanId, Price = x.Price }).ToList();
        if (!id.HasValue)
        {
            // A temporary value satisfies the non-null, unique column until the
            // database assigns the permanent auto-incrementing Id.
            offer.Code = $"PENDING-{Guid.NewGuid():N}";
            db.ComboOffers.Add(offer);
        }
        await db.SaveChangesAsync(cancellationToken);
        if (!id.HasValue)
        {
            offer.Code = $"COMBO-{offer.Id}";
            await db.SaveChangesAsync(cancellationToken);
        }
        var saved = await db.ComboOffers.AsNoTracking()
            .Include(x => x.HardwareItems).ThenInclude(x => x.Product)
            .Include(x => x.SoftwareItems).ThenInclude(x => x.ProductPlan).ThenInclude(x => x.Product)
            .SingleAsync(x => x.Id == offer.Id, cancellationToken);
        return Ok(ToResponse(saved));
    }

    private static object ToResponse(ComboOffer offer)
    {
        var hardware = offer.HardwareItems.OrderBy(x => x.Id).Select(x => new { productId = x.ProductId, title = x.Product.Title,
            price = x.Price, shippingPrice = x.Product.ShippingPrice, gstTax = x.Product.GstTax,
            logoFileNameBase64 = x.Product.LogoFileName == null ? null : Convert.ToBase64String(x.Product.LogoFileName) }).ToArray();
        var software = offer.SoftwareItems.OrderBy(x => x.Id).Select(x => new { productPlanId = x.ProductPlanId,
            productId = x.ProductPlan.ProductId, title = x.ProductPlan.Product.Title, durationInMonths = x.ProductPlan.DurationInMonths,
            planType = x.ProductPlan.PlanType, noOfLicensesAssigned = x.ProductPlan.NoOfLicensesAssigned,
            planPoints = x.ProductPlan.PlanPoints, price = x.Price }).ToArray();
        var primaryHardware = hardware.First(); var primarySoftware = software.First();
        return new { offer.Id, offer.Title, offer.Code, hardwareItems = hardware, softwareItems = software,
            hardwareProductId = primaryHardware.productId, hardwareTitle = primaryHardware.title,
            hardwareShippingPrice = primaryHardware.shippingPrice, hardwareGstTax = primaryHardware.gstTax,
            hardwareLogoFileNameBase64 = primaryHardware.logoFileNameBase64, softwarePlanId = primarySoftware.productPlanId,
            softwareProductId = primarySoftware.productId, softwareTitle = primarySoftware.title,
            durationInMonths = primarySoftware.durationInMonths, planType = primarySoftware.planType,
            noOfLicensesAssigned = primarySoftware.noOfLicensesAssigned, planPoints = primarySoftware.planPoints,
            hardwarePrice = hardware.Sum(x => x.price), softwarePrice = software.Sum(x => x.price), offer.DiscountPercent,
            offer.OfferStartUtc, offer.OfferEndUtc, offer.IsActive };
    }
}
