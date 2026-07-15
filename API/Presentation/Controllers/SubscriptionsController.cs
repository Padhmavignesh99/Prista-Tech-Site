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
    private static bool IsGroupPlanSubscription(Subscription subscription)
    {
        if (string.Equals(subscription.PlanType?.Trim(), "Group Plan", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        if (string.Equals(subscription.PlanType?.Trim(), "Individual Plan", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        return Math.Max(
            subscription.ProductPlan?.GroupNoOfLicenses.GetValueOrDefault() ?? 0,
            subscription.ProductPlan?.NoOfLicensesAssigned ?? 0) > 1;
    }

    private static (int Total, int Assigned, int Remaining) CalculateLicenseState(Subscription subscription, int assigned)
    {
        var planLimit = Math.Max(
            1,
            Math.Max(
                subscription.ProductPlan?.GroupNoOfLicenses.GetValueOrDefault() ?? 0,
                subscription.ProductPlan?.NoOfLicensesAssigned ?? 0));
        var storedRemaining = Math.Max(0, subscription.NoOfLicenses);
        var looksLikeUndecrementedTotal = assigned > 0 && planLimit > 0 && storedRemaining > 0 && storedRemaining % planLimit == 0;
        var total = looksLikeUndecrementedTotal
            ? storedRemaining
            : storedRemaining + assigned;
        total = Math.Max(planLimit, total);
        var remaining = Math.Max(0, total - assigned);
        return (total, assigned, remaining);
    }

    private static SubscriptionResponseDto ToSubscriptionDto(Subscription subscription, bool isUserTenant)
    {
        var assigned = subscription.AssignLicenses.Count(x => x.IsActive != false);
        var licenseState = CalculateLicenseState(subscription, assigned);
        return new SubscriptionResponseDto(
            subscription.SubscriptionId,
            subscription.TenantId,
            subscription.ProductId,
            subscription.Product.Title,
            subscription.ProductPlanId,
            subscription.DurationInMonths,
            isUserTenant ? 1 : licenseState.Remaining,
            isUserTenant ? 1 : licenseState.Total,
            subscription.PlanType,
            subscription.LicenseBundleName,
            subscription.StartOn,
            subscription.ExpiredOn,
            subscription.IsExpired,
            subscription.IsActive,
            subscription.PaymentId,
            subscription.RazorPayPaymentId,
            subscription.CreatedBy
        );
    }

    [HttpGet("mine")]
    public async Task<ActionResult<List<SubscriptionResponseDto>>> GetMine()
    {
        var context = await ResolveCurrentTenantUserContext();
        if (context is null)
        {
            return Unauthorized();
        }
        var isUserTenant = await IsUserTenantAsync(context.TenantId);
        var now = DateTime.UtcNow;
        var paidConfirmedOrderIds = await db.Orders
            .AsNoTracking()
            .Where(o =>
                o.UserId == context.IdentityUserId &&
                o.PaymentStatus == PaymentStatus.Paid &&
                o.Status == OrderStatus.Confirmed)
            .Select(o => (long)o.Id)
            .ToListAsync();

        var directSubscriptionEntities = await db.Subscriptions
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
            .Include(s => s.AssignLicenses)
            .OrderByDescending(s => s.StartOn)
            .ToListAsync();
        var directSubs = directSubscriptionEntities
            .Select(s => ToSubscriptionDto(s, isUserTenant))
            .ToList();

        var assignedSubs = new List<SubscriptionResponseDto>();
        var currentTenantUser = await db.TenantUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == context.IdentityUserId && x.TenantId == context.TenantId);

        if (currentTenantUser is not null)
        {
            var assignedSubscriptionEntities = await db.Subscriptions
                .AsNoTracking()
                .Where(s =>
                    s.TenantId == context.TenantId &&
                    s.IsActive != false &&
                    s.IsExpired == false &&
                    s.ExpiredOn > now &&
                    s.AssignLicenses.Any(x =>
                        x.TenantUserId == currentTenantUser.UserId && x.IsActive != false))
                .Include(s => s.Product)
                .Include(s => s.ProductPlan)
                .Include(s => s.AssignLicenses)
                .OrderByDescending(s => s!.StartOn)
                .ToListAsync();
            assignedSubs = assignedSubscriptionEntities
                .Where(s => s is not null)
                // A group-plan assignment is managed by the purchaser/license
                // administrator. It must not appear as a purchased subscription
                // in the assigned user's Purchase License page.
                .Where(s => !IsGroupPlanSubscription(s!))
                .Select(s => ToSubscriptionDto(s!, isUserTenant))
                .ToList();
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
                    (x.Product.IsApp == true || (x.Product.ProductCategory.Type ?? "").ToLower() == "software"))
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
                    var matchedPlan = ResolvePaidPlan(plans, row.Item.UnitPrice);
                    if (matchedPlan.Plan is null)
                    {
                        continue;
                    }

                    var quantity = Math.Max(1, row.Item.Quantity);
                    var licensesPerPlan = isUserTenant ? 1 : Math.Max(1, matchedPlan.LicenseCount);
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
                    NoOfLicenses = isUserTenant ? 1 : Math.Max(1, totalLicenses),
                    PlanType = totalLicenses > 1 ? "Group Plan" : "Individual Plan",
                    LicenseBundleName = BuildLicenseBundleName(currentTenantUser?.DisplayName, totalLicenses > 1),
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
                directSubscriptionEntities = await db.Subscriptions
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
                    .Include(s => s.AssignLicenses)
                    .OrderByDescending(s => s.StartOn)
                    .ToListAsync();
                directSubs = directSubscriptionEntities
                    .Select(s => ToSubscriptionDto(s, isUserTenant))
                    .ToList();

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
        var isUserTenant = await IsUserTenantAsync(context.TenantId);
        var planLicenseLimit = isUserTenant ? 1 : Math.Max(1, plan.NoOfLicensesAssigned);
        var tenantUser = await db.TenantUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == context.IdentityUserId && x.TenantId == context.TenantId);
        var displayName = tenantUser?.DisplayName ?? tenantUser?.FirstName ?? tenantUser?.UserName;
        var isGroupPlan = !isUserTenant && request.NoOfLicenses > 1;

        var sub = new Subscription
        {
            TenantId = context.TenantId,
            ProductId = plan.ProductId,
            ProductPlanId = plan.ProductPlanId,
            PaymentId = 0,
            RazorPayPaymentId = string.Empty,
            NoOfLicenses = isUserTenant ? 1 : Math.Min(Math.Max(1, request.NoOfLicenses), planLicenseLimit),
            PlanType = isUserTenant || request.NoOfLicenses <= 1 ? "Individual Plan" : "Group Plan",
            LicenseBundleName = BuildLicenseBundleName(displayName, isGroupPlan),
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

        var dto = new SubscriptionResponseDto(
            sub.SubscriptionId,
            sub.TenantId,
            sub.ProductId,
            plan.Product.Title,
            sub.ProductPlanId,
            sub.DurationInMonths,
            sub.NoOfLicenses,
            planLicenseLimit,
            sub.PlanType,
            sub.LicenseBundleName,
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

    private static string? BuildLicenseBundleName(string? displayName, bool isGroupPlan)
    {
        if (!isGroupPlan)
        {
            return null;
        }

        var name = Truncate((displayName ?? string.Empty).Trim(), 100);
        if (string.IsNullOrWhiteSpace(name))
        {
            return "Group Licenses";
        }

        return $"{name}'s Licenses";
    }

    private static (ProductPlan? Plan, bool IsGroupPlan, int DurationInMonths, int LicenseCount) ResolvePaidPlan(
        IEnumerable<ProductPlan> plans,
        decimal unitPrice)
    {
        return plans
            .SelectMany(plan =>
            {
                var choices = new List<(ProductPlan Plan, bool IsGroupPlan, decimal Price, int DurationInMonths, int LicenseCount)>
                {
                    (plan, false, plan.Price, Math.Max(1, plan.DurationInMonths), Math.Max(1, plan.NoOfLicensesAssigned))
                };

                if (plan.GroupPlanMonth.GetValueOrDefault() > 0 &&
                    plan.GroupPlanPrice.HasValue &&
                    plan.GroupNoOfLicenses.GetValueOrDefault() > 0)
                {
                    choices.Add((
                        plan,
                        true,
                        plan.GroupPlanPrice.Value,
                        Math.Max(1, plan.GroupPlanMonth.GetValueOrDefault()),
                        Math.Max(1, plan.GroupNoOfLicenses.GetValueOrDefault())));
                }

                return choices;
            })
            .OrderBy(x => Math.Abs(x.Price - unitPrice))
            .ThenByDescending(x => x.IsGroupPlan)
            .ThenBy(x => x.DurationInMonths)
            .Select(x => ((ProductPlan?)x.Plan, x.IsGroupPlan, x.DurationInMonths, x.LicenseCount))
            .FirstOrDefault();
    }

    private async Task<bool> IsUserTenantAsync(int tenantId)
    {
        var tenantTypeCode = await db.Tenants
            .AsNoTracking()
            .Where(t => t.TenantId == tenantId)
            .Join(
                db.TenantTypes.AsNoTracking(),
                t => t.TenantTypeId,
                tt => tt.TenantTypeId,
                (t, tt) => tt.Code)
            .FirstOrDefaultAsync();

        return string.Equals(tenantTypeCode, "USER", StringComparison.OrdinalIgnoreCase);
    }

    private sealed record CurrentTenantUserContext(int TenantId, long IdentityUserId, long TenantUserId);
}
