using System.ComponentModel.DataAnnotations;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

public sealed record ComboOfferUpsertRequest(
    [property: Range(1, int.MaxValue)] int HardwareProductId,
    [property: Range(1, int.MaxValue)] int SoftwarePlanId,
    [property: Range(typeof(decimal), "0.01", "100")] decimal DiscountPercent,
    bool IsActive);

[ApiController]
[Route("api/combo-offers")]
public sealed class ComboOffersController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Get([FromQuery] int? hardwareProductId, CancellationToken cancellationToken)
    {
        var isAdmin = User.IsInRole("Admin");
        var query = from offer in db.ComboOffers.AsNoTracking()
                    join hardware in db.Products.AsNoTracking() on offer.HardwareProductId equals hardware.ProductId
                    join plan in db.ProductPlans.AsNoTracking() on offer.SoftwarePlanId equals plan.ProductPlanId
                    join software in db.Products.AsNoTracking() on plan.ProductId equals software.ProductId
                    where (isAdmin || (offer.IsActive && hardware.IsActive == true && hardware.IsApp != true &&
                        software.IsActive == true && software.IsApp == true && plan.IsActive != false &&
                        plan.PlanType == "Individual" && plan.DurationInMonths > 0))
                       && (!hardwareProductId.HasValue || offer.HardwareProductId == hardwareProductId.Value)
                    orderby hardware.Title, software.Title, plan.DurationInMonths
                    select new { offer.Id, offer.HardwareProductId, HardwareTitle = hardware.Title,
                        offer.SoftwarePlanId, SoftwareProductId = software.ProductId, SoftwareTitle = software.Title,
                        plan.DurationInMonths, plan.PlanPoints, plan.Price, plan.OfferPrice,
                        software.IsAdvertisement, software.OfferStartUtc, software.OfferEndUtc,
                        offer.DiscountPercent, offer.IsActive };
        var rows = await query.ToListAsync(cancellationToken);
        return Ok(rows.Select(x => new { x.Id, x.HardwareProductId, x.HardwareTitle, x.SoftwarePlanId,
            x.SoftwareProductId, x.SoftwareTitle, x.DurationInMonths, x.PlanPoints, x.DiscountPercent, x.IsActive,
            SoftwarePrice = x.IsAdvertisement && x.OfferStartUtc <= DateTime.UtcNow && DateTime.UtcNow < x.OfferEndUtc && x.OfferPrice.HasValue
                ? x.OfferPrice.Value : x.Price }));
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
            request.DiscountPercent <= 0 || request.DiscountPercent > 100)
            return BadRequest("An active hardware product, active individual software plan and discount from 0 to 100% are required.");

        var duplicate = await db.ComboOffers.AnyAsync(x => x.HardwareProductId == request.HardwareProductId &&
            x.SoftwarePlanId == request.SoftwarePlanId && x.Id != id, cancellationToken);
        if (duplicate) return Conflict("An offer already exists for this hardware and software plan.");
        var offer = id.HasValue ? await db.ComboOffers.FirstOrDefaultAsync(x => x.Id == id.Value, cancellationToken) : new ComboOffer();
        if (offer is null) return NotFound();
        offer.HardwareProductId = request.HardwareProductId;
        offer.SoftwarePlanId = request.SoftwarePlanId;
        offer.DiscountPercent = request.DiscountPercent;
        offer.IsActive = request.IsActive;
        if (!id.HasValue) db.ComboOffers.Add(offer);
        await db.SaveChangesAsync(cancellationToken);
        return Ok(offer);
    }
}
