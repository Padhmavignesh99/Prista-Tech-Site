using System.ComponentModel.DataAnnotations;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

public sealed class ComboOfferUpsertRequest
{
    [Range(1, int.MaxValue)]
    public int HardwareProductId { get; init; }

    [Range(1, int.MaxValue)]
    public int SoftwarePlanId { get; init; }

    [Range(typeof(decimal), "0.01", "999999999")]
    public decimal HardwarePrice { get; init; }

    [Range(typeof(decimal), "0.01", "999999999")]
    public decimal SoftwarePrice { get; init; }

    [Range(typeof(decimal), "0.01", "100")]
    public decimal? DiscountPercent { get; init; }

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
    public async Task<IActionResult> Get([FromQuery] int? hardwareProductId, [FromQuery] int? softwareProductId,
        CancellationToken cancellationToken)
    {
        var isAdmin = User.IsInRole("Admin");
        var now = DateTime.UtcNow;
        var query = from offer in db.ComboOffers.AsNoTracking()
                    join hardware in db.Products.AsNoTracking() on offer.HardwareProductId equals hardware.ProductId
                    join plan in db.ProductPlans.AsNoTracking() on offer.SoftwarePlanId equals plan.ProductPlanId
                    join software in db.Products.AsNoTracking() on plan.ProductId equals software.ProductId
                    where (isAdmin || (offer.IsActive && offer.OfferStartUtc <= now && now < offer.OfferEndUtc &&
                        offer.HardwarePrice > 0 && offer.SoftwarePrice > 0 &&
                        hardware.IsActive == true && hardware.IsApp != true &&
                        software.IsActive == true && software.IsApp == true && plan.IsActive != false &&
                        plan.PlanType == "Individual" && plan.DurationInMonths > 0))
                       && (!hardwareProductId.HasValue || offer.HardwareProductId == hardwareProductId.Value)
                       && (!softwareProductId.HasValue || software.ProductId == softwareProductId.Value)
                    orderby hardware.Title, software.Title, plan.DurationInMonths
                    select new { offer.Id, offer.HardwareProductId, HardwareTitle = hardware.Title,
                        HardwareShippingPrice = hardware.ShippingPrice, HardwareGstTax = hardware.GstTax,
                        HardwareLogoFileName = hardware.LogoFileName,
                        offer.SoftwarePlanId, SoftwareProductId = software.ProductId, SoftwareTitle = software.Title,
                        plan.DurationInMonths, plan.PlanPoints, offer.HardwarePrice, offer.SoftwarePrice,
                        offer.DiscountPercent, offer.OfferStartUtc, offer.OfferEndUtc, offer.IsActive };
        var rows = await query.ToListAsync(cancellationToken);
        return Ok(rows.Select(x => new { x.Id, x.HardwareProductId, x.HardwareTitle, x.HardwareShippingPrice,
            x.HardwareGstTax, HardwareLogoFileNameBase64 = x.HardwareLogoFileName == null ? null : Convert.ToBase64String(x.HardwareLogoFileName), x.SoftwarePlanId,
            x.SoftwareProductId, x.SoftwareTitle, x.DurationInMonths, x.PlanPoints, x.DiscountPercent,
            x.OfferStartUtc, x.OfferEndUtc, x.IsActive,
            x.HardwarePrice, x.SoftwarePrice }));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public Task<IActionResult> Create(ComboOfferUpsertRequest request, CancellationToken cancellationToken) => Save(null, request, cancellationToken);

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public Task<IActionResult> Update(int id, ComboOfferUpsertRequest request, CancellationToken cancellationToken) => Save(id, request, cancellationToken);

    private async Task<IActionResult> Save(int? id, ComboOfferUpsertRequest request, CancellationToken cancellationToken)
    {
        var hardware = await db.Products.AsNoTracking().FirstOrDefaultAsync(x => x.ProductId == request.HardwareProductId, cancellationToken);
        var plan = await db.ProductPlans.AsNoTracking().FirstOrDefaultAsync(x => x.ProductPlanId == request.SoftwarePlanId, cancellationToken);
        var software = plan is null ? null : await db.Products.AsNoTracking().FirstOrDefaultAsync(x => x.ProductId == plan.ProductId, cancellationToken);
        if (hardware?.IsActive != true || hardware.IsApp == true || software?.IsActive != true || software.IsApp != true ||
            plan?.IsActive == false || plan?.PlanType != "Individual" || plan.DurationInMonths <= 0 ||
            request.HardwarePrice <= 0 || request.SoftwarePrice <= 0 ||
            request.DiscountPercent is <= 0 or > 100 || request.OfferStartUtc >= request.OfferEndUtc ||
            request.OfferEndUtc <= DateTime.UtcNow)
            return BadRequest("An active hardware product, active individual software plan, positive prices, an optional discount up to 100%, and a valid future offer end time are required.");

        var duplicate = await db.ComboOffers.AnyAsync(x => x.HardwareProductId == request.HardwareProductId &&
            x.SoftwarePlanId == request.SoftwarePlanId && x.Id != id, cancellationToken);
        if (duplicate) return Conflict("An offer already exists for this hardware and software plan.");
        var offer = id.HasValue ? await db.ComboOffers.FirstOrDefaultAsync(x => x.Id == id.Value, cancellationToken) : new ComboOffer();
        if (offer is null) return NotFound();
        offer.HardwareProductId = request.HardwareProductId;
        offer.SoftwarePlanId = request.SoftwarePlanId;
        offer.HardwarePrice = request.HardwarePrice;
        offer.SoftwarePrice = request.SoftwarePrice;
        offer.DiscountPercent = request.DiscountPercent;
        offer.OfferStartUtc = request.OfferStartUtc.ToUniversalTime();
        offer.OfferEndUtc = request.OfferEndUtc.ToUniversalTime();
        offer.IsActive = request.IsActive;
        if (!id.HasValue) db.ComboOffers.Add(offer);
        await db.SaveChangesAsync(cancellationToken);
        return Ok(offer);
    }
}
