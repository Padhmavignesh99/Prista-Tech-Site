using System.Security.Claims;
using API.Data;
using API.DTOs;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SubscriptionsController(
    AppDbContext db,
    ITenantDatabaseProvisioner tenantDatabaseProvisioner,
    ILogger<SubscriptionsController> logger) : ControllerBase
{
    [HttpGet("mine")]
    public async Task<ActionResult<List<SubscriptionResponseDto>>> GetMine()
    {
        var context = await ResolveCurrentTenantUserContext();
        if (context is null)
        {
            return Unauthorized();
        }
        var now = DateTime.UtcNow;
        var paidConfirmedOrderIds = await db.Orders
            .AsNoTracking()
            .Where(o =>
                o.UserId == context.IdentityUserId &&
                o.PaymentStatus == PaymentStatus.Paid &&
                o.Status == OrderStatus.Confirmed)
            .Select(o => (long)o.Id)
            .ToListAsync();

        var directSubs = await db.Subscriptions
            .AsNoTracking()
            .Where(s =>
                s.TenantId == context.TenantId &&
                (
                    s.CreatedBy == context.TenantUserId ||
                    paidConfirmedOrderIds.Contains(s.PaymentId)
                ) &&
                s.IsActive != false &&
                s.IsExpired == false &&
                s.ExpiredOn > now)
            .Include(s => s.Product)
            .Include(s => s.ProductPlan)
            .OrderByDescending(s => s.StartOn)
            .Select(s => new SubscriptionResponseDto(
                s.SubscriptionId,
                s.TenantId,
                s.ProductId,
                s.Product.Title,
                s.ProductPlanId,
                s.DurationInMonths,
                s.NoOfLicenses,
                Math.Max(Math.Max(1, s.NoOfLicenses), Math.Max(1, s.ProductPlan.NoOfLicensesAssigned)),
                s.StartOn,
                s.ExpiredOn,
                s.IsExpired,
                s.IsActive,
                s.PaymentId,
                s.RazorPayPaymentId,
                s.CreatedBy
            ))
            .ToListAsync();

        var assignedSubs = new List<SubscriptionResponseDto>();
        var currentTenantUser = await db.TenantUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == context.IdentityUserId && x.TenantId == context.TenantId);

        if (currentTenantUser is not null && !string.IsNullOrWhiteSpace(currentTenantUser.UserName))
        {
            var normalizedEmail = currentTenantUser.UserName.Trim().ToLower();
            var employeeIds = await db.Employees
                .AsNoTracking()
                .Where(e => e.PrimaryEmail.ToLower() == normalizedEmail)
                .Select(e => e.EmpId)
                .ToListAsync();

            if (employeeIds.Count > 0)
            {
                assignedSubs = await db.AssignLicenses
                    .AsNoTracking()
                    .Where(x => employeeIds.Contains(x.EmpId) && x.IsActive != false)
                    .Select(x => x.Subscription)
                    .Where(s =>
                        s != null &&
                        s.TenantId == context.TenantId &&
                        s.IsActive != false &&
                        s.IsExpired == false &&
                        s.ExpiredOn > now)
                    .Include(s => s!.Product)
                    .Include(s => s!.ProductPlan)
                    .OrderByDescending(s => s!.StartOn)
                    .Select(s => new SubscriptionResponseDto(
                        s!.SubscriptionId,
                        s.TenantId,
                        s.ProductId,
                        s.Product.Title,
                        s.ProductPlanId,
                        s.DurationInMonths,
                        s.NoOfLicenses,
                        Math.Max(Math.Max(1, s.NoOfLicenses), Math.Max(1, s.ProductPlan.NoOfLicensesAssigned)),
                        s.StartOn,
                        s.ExpiredOn,
                        s.IsExpired,
                        s.IsActive,
                        s.PaymentId,
                        s.RazorPayPaymentId,
                        s.CreatedBy
                    ))
                    .ToListAsync();
            }
        }

        var subs = directSubs
            .Concat(assignedSubs)
            .GroupBy(s => s.SubscriptionId)
            .Select(g => g.First())
            .OrderByDescending(s => s.StartOn)
            .ToList();

        if (subs.Count == 0 && paidConfirmedOrderIds.Count > 0)
        {
            var existingProductIds = await db.Subscriptions
                .AsNoTracking()
                .Where(s => s.TenantId == context.TenantId)
                .Select(s => s.ProductId)
                .Distinct()
                .ToListAsync();
            var existingProductIdSet = existingProductIds.ToHashSet();

            var paidItems = await db.OrderItems
                .AsNoTracking()
                .Where(i => paidConfirmedOrderIds.Contains((long)i.OrderId))
                .Join(
                    db.Products.AsNoTracking(),
                    i => i.ProductId,
                    p => p.ProductId,
                    (i, p) => new
                    {
                        Item = i,
                        Product = p,
                        OrderedOn = i.Order!.CreatedAtUtc
                    })
                .Where(x =>
                    !existingProductIdSet.Contains(x.Product.ProductId) &&
                    x.Product.IsActive != false &&
                    (x.Product.IsApp == true || string.Equals(x.Product.ProductCategory.Type, "Software", StringComparison.OrdinalIgnoreCase)))
                .ToListAsync();

            var grouped = paidItems.GroupBy(x => x.Product.ProductId).ToList();
            var createdAny = false;
            foreach (var group in grouped)
            {
                var plans = await db.ProductPlans
                    .AsNoTracking()
                    .Where(p => p.ProductId == group.Key && p.IsActive != false && p.DurationInMonths > 0)
                    .ToListAsync();
                if (plans.Count == 0) continue;

                var ordered = group.OrderBy(x => x.OrderedOn).ToList();
                var startOn = ordered.First().OrderedOn;
                var totalLicenses = 0;
                var totalMonths = 0;

                foreach (var row in ordered)
                {
                    var matchedPlan = plans
                        .OrderBy(p => Math.Abs((double)(p.Price - row.Item.UnitPrice)))
                        .ThenBy(p => p.DurationInMonths)
                        .First();

                    var quantity = Math.Max(1, row.Item.Quantity);
                    var licensesPerPlan = Math.Max(1, matchedPlan.NoOfLicensesAssigned);
                    totalLicenses += licensesPerPlan * quantity;
                    totalMonths += Math.Max(1, matchedPlan.DurationInMonths);
                }

                var durationMonths = Math.Max(1, totalMonths);
                var expiredOn = startOn.AddMonths(durationMonths);
                var nowUtc = DateTime.UtcNow;

                db.Subscriptions.Add(new Subscription
                {
                    TenantId = context.TenantId,
                    ProductId = group.Key,
                    ProductPlanId = plans.OrderBy(p => p.DurationInMonths).ThenBy(p => p.ProductPlanId).First().ProductPlanId,
                    PaymentId = 0,
                    RazorPayPaymentId = string.Empty,
                    NoOfLicenses = Math.Max(1, totalLicenses),
                    DurationInMonths = durationMonths,
                    StartOn = startOn,
                    ExpiredOn = expiredOn,
                    IsExpired = expiredOn <= nowUtc,
                    IsActive = expiredOn > nowUtc,
                    CreatedBy = context.TenantUserId
                });
                createdAny = true;
            }

            if (createdAny)
            {
                await db.SaveChangesAsync();
                directSubs = await db.Subscriptions
                    .AsNoTracking()
                    .Where(s =>
                        s.TenantId == context.TenantId &&
                        (
                            s.CreatedBy == context.TenantUserId ||
                            paidConfirmedOrderIds.Contains(s.PaymentId)
                        ) &&
                        s.IsActive != false &&
                        s.IsExpired == false &&
                        s.ExpiredOn > now)
                    .Include(s => s.Product)
                    .Include(s => s.ProductPlan)
                    .OrderByDescending(s => s.StartOn)
                    .Select(s => new SubscriptionResponseDto(
                        s.SubscriptionId,
                        s.TenantId,
                        s.ProductId,
                        s.Product.Title,
                        s.ProductPlanId,
                        s.DurationInMonths,
                        s.NoOfLicenses,
                        Math.Max(Math.Max(1, s.NoOfLicenses), Math.Max(1, s.ProductPlan.NoOfLicensesAssigned)),
                        s.StartOn,
                        s.ExpiredOn,
                        s.IsExpired,
                        s.IsActive,
                        s.PaymentId,
                        s.RazorPayPaymentId,
                        s.CreatedBy
                    ))
                    .ToListAsync();

                subs = directSubs
                    .Concat(assignedSubs)
                    .GroupBy(s => s.SubscriptionId)
                    .Select(g => g.First())
                    .OrderByDescending(s => s.StartOn)
                    .ToList();
            }
        }

        return Ok(subs);
    }

    [HttpPost]
    public async Task<ActionResult<SubscriptionResponseDto>> Create(CreateSubscriptionRequest request)
    {
        var context = await ResolveCurrentTenantUserContext();
        if (context is null)
        {
            return Unauthorized();
        }

        var plan = await db.ProductPlans
            .AsNoTracking()
            .Include(p => p.Product)
            .ThenInclude(p => p.ProductCategory)
            .FirstOrDefaultAsync(p => p.ProductPlanId == request.ProductPlanId && p.IsActive != false);

        if (plan is null)
        {
            return NotFound("Plan not found.");
        }

        // Only allow subscriptions for software/apps.
        var isSoftware = plan.Product.IsApp == true || plan.Product.ProductCategory.Type == "Software";
        if (!isSoftware)
        {
            return BadRequest("Subscriptions are only supported for software/apps.");
        }

        var now = DateTime.UtcNow;
        var expires = now.AddMonths(plan.DurationInMonths);
        var planLicenseLimit = Math.Max(1, plan.NoOfLicensesAssigned);

        var sub = new Subscription
        {
            TenantId = context.TenantId,
            ProductId = plan.ProductId,
            ProductPlanId = plan.ProductPlanId,
            PaymentId = 0,
            RazorPayPaymentId = string.Empty,
            NoOfLicenses = Math.Min(Math.Max(1, request.NoOfLicenses), planLicenseLimit),
            DurationInMonths = plan.DurationInMonths,
            StartOn = now,
            ExpiredOn = expires,
            IsExpired = false,
            CreatedBy = context.TenantUserId,
            IsActive = true
        };

        db.Subscriptions.Add(sub);
        await db.SaveChangesAsync();

        try
        {
            await tenantDatabaseProvisioner.ProvisionTenantDatabaseAsync(context.TenantId, context.TenantUserId, HttpContext.RequestAborted);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Tenant DB provisioning failed for tenant {TenantId} after subscription {SubscriptionId}.", context.TenantId, sub.SubscriptionId);
            return StatusCode(500, "Subscription created, but tenant database provisioning failed.");
        }

        // Also mark the app as installed for the current user.
        var exists = await db.UserApplications
            .AnyAsync(x => x.TenantId == context.TenantId && x.UserId == context.IdentityUserId && x.ProductId == plan.ProductId);
        if (!exists)
        {
            db.UserApplications.Add(new UserApplication
            {
                TenantId = context.TenantId,
                UserId = context.IdentityUserId,
                ProductId = plan.ProductId,
                SubscriptionId = sub.SubscriptionId,
                IsActive = true,
                InstalledAtUtc = now
            });
            await db.SaveChangesAsync();
        }

        var dto = new SubscriptionResponseDto(
            sub.SubscriptionId,
            sub.TenantId,
            sub.ProductId,
            plan.Product.Title,
            sub.ProductPlanId,
            sub.DurationInMonths,
            sub.NoOfLicenses,
            planLicenseLimit,
            sub.StartOn,
            sub.ExpiredOn,
            sub.IsExpired,
            sub.IsActive,
            sub.PaymentId,
            sub.RazorPayPaymentId,
            sub.CreatedBy
        );

        return Ok(dto);
    }

    [HttpPut("{subscriptionId:long}/cancel")]
    public async Task<ActionResult> Cancel(long subscriptionId)
    {
        var context = await ResolveCurrentTenantUserContext();
        if (context is null)
        {
            return Unauthorized();
        }

        var subscription = await db.Subscriptions
            .Include(s => s.Product)
            .ThenInclude(p => p.ProductCategory)
            .FirstOrDefaultAsync(s =>
                s.SubscriptionId == subscriptionId &&
                s.TenantId == context.TenantId &&
                s.CreatedBy == context.TenantUserId);

        if (subscription is null)
        {
            return NotFound("Subscription not found.");
        }

        var isSoftwareSubscription =
            subscription.Product is not null &&
            (subscription.Product.IsApp == true ||
             string.Equals(subscription.Product.ProductCategory.Type, "Software", StringComparison.OrdinalIgnoreCase));

        if (!isSoftwareSubscription)
        {
            return BadRequest("Only software subscriptions can be cancelled.");
        }

        if (subscription.IsActive == false || subscription.IsExpired || subscription.ExpiredOn <= DateTime.UtcNow)
        {
            return BadRequest("Subscription is already inactive or expired.");
        }

        var cancellationWindowEndsOn = subscription.StartOn.AddDays(7);
        if (DateTime.UtcNow > cancellationWindowEndsOn)
        {
            return BadRequest("Cancellation is allowed only within 7 days from subscription start date.");
        }

        subscription.IsActive = false;
        subscription.IsExpired = true;
        subscription.ExpiredOn = DateTime.UtcNow;

        var userApp = await db.UserApplications
            .FirstOrDefaultAsync(x =>
                x.TenantId == context.TenantId &&
                x.UserId == context.IdentityUserId &&
                x.ProductId == subscription.ProductId &&
                x.SubscriptionId == subscription.SubscriptionId);

        if (userApp is not null)
        {
            userApp.IsActive = false;
        }

        await db.SaveChangesAsync();
        return Ok(new { message = "Subscription cancelled successfully." });
    }

    private async Task<CurrentTenantUserContext?> ResolveCurrentTenantUserContext()
    {
        var identityUserId = ResolveUserId();
        if (!identityUserId.HasValue)
        {
            return null;
        }

        var tenantUser = await db.TenantUsers
            .AsNoTracking()
            .Where(u => u.UserId == identityUserId.Value)
            .Select(u => new { u.UserId, u.TenantId })
            .FirstOrDefaultAsync();

        if (tenantUser is null)
        {
            return null;
        }

        // Always anchor tenant context to the authenticated user's DB record.
        // JWT tenant claim can become stale after DB resets/migrations.
        var tenantId = tenantUser.TenantId > 0 ? tenantUser.TenantId : 1;

        return new CurrentTenantUserContext(tenantId, tenantUser.UserId, tenantUser.UserId);
    }

    private long? ResolveUserId()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(claim, out var id) ? id : null;
    }
    private static string Truncate(string value, int maxLength) =>
        value.Length <= maxLength ? value : value[..maxLength];

    private sealed record CurrentTenantUserContext(int TenantId, long IdentityUserId, long TenantUserId);
}
