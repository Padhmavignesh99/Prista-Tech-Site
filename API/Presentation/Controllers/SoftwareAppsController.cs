using API.Data;
using API.DTOs;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SoftwareAppsController(AppDbContext db, ITokenService tokenService) : ControllerBase
{
    private long? ResolveUserId()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(claim, out var userId) ? userId : null;
    }

    private async Task<int> ResolveTenantIdAsync(long? userId)
    {
        if (userId.HasValue)
        {
            var tenantId = await db.TenantUsers
                .AsNoTracking()
                .Where(x => x.UserId == userId.Value)
                .Select(x => x.TenantId)
                .FirstOrDefaultAsync();

            if (tenantId > 0)
            {
                return tenantId;
            }
        }

        return 1;
    }

    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult<List<SoftwareAppDto>>> GetApps()
    {
        var userId = ResolveUserId();
        var tenantId = await ResolveTenantIdAsync(userId);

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
                (p.IsApp == true || (p.ProductCategory.Type ?? string.Empty).ToLower() == "software"))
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
                null,
                null
            ))
            .ToListAsync();

        return Ok(apps);
    }

    [Authorize]
    [HttpGet("mine")]
    public async Task<ActionResult<List<SoftwareAppDto>>> GetMyApps()
    {
        var userId = ResolveUserId();
        if (!userId.HasValue)
        {
            return Unauthorized();
        }
        var tenantId = await ResolveTenantIdAsync(userId);
        var now = DateTime.UtcNow;

        var directApps = await db.UserApplications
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
                (p.Product.IsApp == true || (p.Product.ProductCategory.Type ?? string.Empty).ToLower() == "software"))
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
                !string.IsNullOrWhiteSpace(p.Subscription!.PlanType)
                    ? p.Subscription.PlanType
                    : (p.Subscription.AssignLicenses.Count > 0 ||
                       p.Subscription.NoOfLicenses > p.Subscription.ProductPlan.NoOfLicensesAssigned) ? "Group Plan" : "Individual Plan",
                p.Subscription.AssignLicenses.Count > 0
                    ? p.Subscription.AssignLicenses.Count
                    : Math.Max(1, p.Subscription.NoOfLicenses)
            ))
            .ToListAsync();

        // Defensive path: derive owned apps from active subscriptions as well, so
        // My Apps still works even if UserApplications rows are missing/outdated.
        var ownedSubscriptionApps = await db.Subscriptions
            .AsNoTracking()
            .Where(s =>
                s.TenantId == tenantId &&
                s.CreatedBy == userId.Value &&
                s.IsActive != false &&
                s.IsExpired == false &&
                s.ExpiredOn > now &&
                s.Product != null &&
                s.Product.IsActive != false &&
                (s.Product.IsApp == true || (s.Product.ProductCategory.Type ?? string.Empty).ToLower() == "software"))
            .OrderByDescending(s => s.ExpiredOn)
            .Select(s => new SoftwareAppDto(
                s.ProductId,
                s.Product.SoftwareDriveUrl ?? s.Product.SiteUrl ?? s.Product.ProductId.ToString(),
                s.Product.Title,
                s.Product.ShortDescription ?? string.Empty,
                s.Product.ProductDescription ?? s.Product.Whatisit,
                s.Product.ProductCategory.Title,
                db.ProductPlans
                    .Where(pl => pl.ProductId == s.Product.ProductId && pl.IsActive != false && pl.DurationInMonths > 0)
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.Price)
                    .FirstOrDefault(),
                s.Product.IsUpcoming,
                true,
                null,
                null,
                null,
                null,
                s.StartOn,
                s.ExpiredOn,
                s.IsExpired,
                s.Product.SiteUrl ?? s.Product.SoftwareDriveUrl,
                !string.IsNullOrWhiteSpace(s.PlanType)
                    ? s.PlanType
                    : (s.AssignLicenses.Count > 0 ||
                       s.NoOfLicenses > s.ProductPlan.NoOfLicensesAssigned) ? "Group Plan" : "Individual Plan",
                s.AssignLicenses.Count > 0
                    ? s.AssignLicenses.Count
                    : Math.Max(1, s.NoOfLicenses)
            ))
            .ToListAsync();

        var tenantUser = await db.TenantUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId.Value && x.TenantId == tenantId);

        var assignedApps = new List<SoftwareAppDto>();
        if (tenantUser is not null)
        {
            var normalizedEmail = tenantUser.UserName?.Trim().ToLowerInvariant();
            assignedApps = await db.AssignLicenses
                .AsNoTracking()
                .Where(x =>
                    x.IsActive != false &&
                    x.TenantUserId == tenantUser.UserId)
                .Select(x => x.Subscription)
                .Where(s =>
                    s != null &&
                    s.IsActive != false &&
                    s.IsExpired == false &&
                    s.ExpiredOn > now &&
                    s.Product != null &&
                    s.Product.IsActive != false &&
                    (s.Product.IsApp == true || (s.Product.ProductCategory.Type ?? string.Empty).ToLower() == "software"))
                .OrderByDescending(s => s!.ExpiredOn)
                .Select(s => new SoftwareAppDto(
                    s!.ProductId,
                    s.Product.SoftwareDriveUrl ?? s.Product.SiteUrl ?? s.Product.ProductId.ToString(),
                    s.Product.Title,
                    s.Product.ShortDescription ?? string.Empty,
                    s.Product.ProductDescription ?? s.Product.Whatisit,
                    s.Product.ProductCategory.Title,
                    db.ProductPlans
                        .Where(pl => pl.ProductId == s.Product.ProductId && pl.IsActive != false && pl.DurationInMonths > 0)
                        .OrderBy(pl => pl.DurationInMonths)
                        .Select(pl => pl.Price)
                        .FirstOrDefault(),
                    s.Product.IsUpcoming,
                    true,
                    null,
                    null,
                    null,
                    null,
                    s.StartOn,
                    s.ExpiredOn,
                    s.IsExpired,
                    s.Product.SiteUrl ?? s.Product.SoftwareDriveUrl,
                    !string.IsNullOrWhiteSpace(s.PlanType)
                        ? s.PlanType
                        : (s.AssignLicenses.Count > 0 ||
                           s.NoOfLicenses > s.ProductPlan.NoOfLicensesAssigned) ? "Group Plan" : "Individual Plan",
                    s.AssignLicenses.Count > 0
                        ? s.AssignLicenses.Count
                        : Math.Max(1, s.NoOfLicenses)
                ))
                .ToListAsync();
        }

        var userApplicationApps = await db.UserApplications
            .AsNoTracking()
            .Where(x =>
                x.TenantId == tenantId &&
                x.UserId == userId.Value &&
                x.IsActive &&
                x.Subscription != null &&
                x.Subscription.IsActive != false &&
                x.Subscription.IsExpired == false &&
                x.Subscription.ExpiredOn > now &&
                x.Product != null &&
                x.Product.IsActive != false &&
                (x.Product.IsApp == true || (x.Product.ProductCategory.Type ?? string.Empty).ToLower() == "software"))
            .OrderByDescending(x => x.Subscription!.ExpiredOn)
            .Select(x => new SoftwareAppDto(
                x.Product!.ProductId,
                x.Product.SoftwareDriveUrl ?? x.Product.SiteUrl ?? x.Product.ProductId.ToString(),
                x.Product.Title,
                x.Product.ShortDescription ?? string.Empty,
                x.Product.ProductDescription ?? x.Product.Whatisit,
                x.Product.ProductCategory.Title,
                db.ProductPlans
                    .Where(pl => pl.ProductId == x.Product.ProductId && pl.IsActive != false && pl.DurationInMonths > 0)
                    .OrderBy(pl => pl.DurationInMonths)
                    .Select(pl => pl.Price)
                    .FirstOrDefault(),
                x.Product.IsUpcoming,
                true,
                null,
                null,
                null,
                null,
                x.Subscription != null ? x.Subscription.StartOn : null,
                x.Subscription != null ? x.Subscription.ExpiredOn : null,
                x.Subscription != null ? x.Subscription.IsExpired : null,
                x.Product.SiteUrl ?? x.Product.SoftwareDriveUrl,
                x.Subscription != null && !string.IsNullOrWhiteSpace(x.Subscription.PlanType)
                    ? x.Subscription.PlanType
                    : (x.Subscription != null &&
                       (x.Subscription.AssignLicenses.Count > 0 ||
                        x.Subscription.NoOfLicenses > x.Subscription.ProductPlan.NoOfLicensesAssigned)) ? "Group Plan" : "Individual Plan",
                x.Subscription != null && x.Subscription.AssignLicenses.Count > 0
                    ? x.Subscription.AssignLicenses.Count
                    : Math.Max(1, x.Subscription != null ? x.Subscription.NoOfLicenses : 1)
            ))
            .ToListAsync();

        static bool IsGroupPlan(string? planType) =>
            string.Equals(planType?.Trim(), "Group Plan", StringComparison.OrdinalIgnoreCase);

        directApps = directApps
            .Select(app => IsGroupPlan(app.PlanType) ? app with { LaunchUrl = null } : app)
            .ToList();
        ownedSubscriptionApps = ownedSubscriptionApps
            .Select(app => IsGroupPlan(app.PlanType) ? app with { LaunchUrl = null } : app)
            .ToList();
        userApplicationApps = userApplicationApps
            .Select(app => IsGroupPlan(app.PlanType) ? app with { LaunchUrl = null } : app)
            .ToList();

        var apps = directApps
            .Concat(ownedSubscriptionApps)
            .Concat(userApplicationApps)
            .Concat(assignedApps)
            .ToList();

        // Final fallback: expose software bought in paid+confirmed orders even when
        // subscription/user-application rows are delayed or missing.
        var paidOrderApps = await db.OrderItems
            .AsNoTracking()
            .Where(i =>
                i.Order != null &&
                i.Order.UserId == userId.Value &&
                i.Order.PaymentStatus == PaymentStatus.Paid &&
                i.Order.Status == OrderStatus.Confirmed)
            .Join(
                db.Products.AsNoTracking(),
                i => i.ProductId,
                p => p.ProductId,
                (i, p) => new { Item = i, Product = p })
            .Where(x =>
                x.Product.IsActive != false &&
                (x.Product.IsApp == true || (x.Product.ProductCategory.Type ?? string.Empty).ToLower() == "software"))
            .GroupBy(x => x.Product.ProductId)
            .Select(g => g
                .OrderByDescending(x => x.Item.Order!.CreatedAtUtc)
                .Select(x => new SoftwareAppDto(
                    x.Product.ProductId,
                    x.Product.SoftwareDriveUrl ?? x.Product.SiteUrl ?? x.Product.ProductId.ToString(),
                    x.Product.Title,
                    x.Product.ShortDescription ?? string.Empty,
                    x.Product.ProductDescription ?? x.Product.Whatisit,
                    x.Product.ProductCategory.Title,
                    db.ProductPlans
                        .Where(pl => pl.ProductId == x.Product.ProductId && pl.IsActive != false && pl.DurationInMonths > 0)
                        .OrderBy(pl => pl.DurationInMonths)
                        .Select(pl => pl.Price)
                        .FirstOrDefault(),
                    x.Product.IsUpcoming,
                    true,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    false,
                    x.Product.SiteUrl ?? x.Product.SoftwareDriveUrl,
                    string.IsNullOrWhiteSpace(x.Item.PlanType) ? null : x.Item.PlanType,
                    null
                ))
                .First())
            .ToListAsync();

        apps = apps
            .Concat(paidOrderApps)
            .GroupBy(x => new { x.SoftwareAppId, PlanType = x.PlanType ?? string.Empty })
            .Select(g => g
                .OrderByDescending(x => !string.IsNullOrWhiteSpace(x.LaunchUrl))
                .ThenByDescending(x => x.LicenseEndOn ?? DateTime.MinValue)
                .First())
            .ToList();

        // Recalculate license windows from paid+confirmed orders only.
        // This prevents refunded/returned orders from extending My Apps licenses.
        var paidOrderItems = await db.OrderItems
            .AsNoTracking()
            .Where(i =>
                i.Order != null &&
                i.Order.UserId == userId.Value &&
                i.Order.PaymentStatus == PaymentStatus.Paid &&
                i.Order.Status == OrderStatus.Confirmed)
            .Join(
                db.Products.AsNoTracking(),
                i => i.ProductId,
                p => p.ProductId,
                (i, p) => new
                {
                    Item = i,
                    Product = p
                })
            .Where(x =>
                x.Product.IsActive != false &&
                (x.Product.IsApp == true || (x.Product.ProductCategory.Type ?? string.Empty).ToLower() == "software"))
            .Select(x => new
            {
                x.Item.ProductId,
                x.Item.UnitPrice,
                x.Item.PlanType,
                OrderedAt = x.Item.Order!.CreatedAtUtc
            })
            .ToListAsync();

        var softwareProductIds = paidOrderItems.Select(x => x.ProductId).Distinct().ToList();
        var plansByProduct = await db.ProductPlans
            .AsNoTracking()
            .Where(pl => softwareProductIds.Contains(pl.ProductId) && pl.IsActive != false && pl.DurationInMonths > 0)
            .GroupBy(pl => pl.ProductId)
            .ToDictionaryAsync(g => g.Key, g => g.ToList());

        var paidLicenseByProductPlan = new Dictionary<(int ProductId, bool IsGroupPlan), (DateTime startOn, DateTime endOn)>();
        var paidPlanByProductPlan = new Dictionary<(int ProductId, bool IsGroupPlan), (string planType, int licenseCount)>();
        foreach (var group in paidOrderItems.GroupBy(x => x.ProductId))
        {
            if (!plansByProduct.TryGetValue(group.Key, out var plans) || plans.Count == 0)
            {
                continue;
            }

            var matchedItems = group
                .Select(item => new
                {
                    Item = item,
                    MatchedPlan = ResolvePaidPlan(plans, item.UnitPrice, item.PlanType)
                })
                .Where(x => x.MatchedPlan.Plan is not null)
                .ToList();

            foreach (var planGroup in matchedItems.GroupBy(x => x.MatchedPlan.IsGroupPlan))
            {
                var ordered = planGroup.OrderBy(x => x.Item.OrderedAt).ToList();
                if (ordered.Count == 0)
                {
                    continue;
                }

                var startOn = ordered[0].Item.OrderedAt;
                var endOn = startOn;
                var licenseCount = 1;
                foreach (var item in ordered)
                {
                    endOn = endOn.AddMonths(Math.Max(1, item.MatchedPlan.DurationInMonths));
                    licenseCount = Math.Max(licenseCount, item.MatchedPlan.LicenseCount);
                }

                var key = (ProductId: group.Key, IsGroupPlan: planGroup.Key);
                paidLicenseByProductPlan[key] = (startOn, endOn);
                paidPlanByProductPlan[key] = (planGroup.Key ? "Group Plan" : "Individual Plan", licenseCount);
            }
        }

        var assignedIds = assignedApps
            .Select(x => x.SoftwareAppId)
            .ToHashSet();

        apps = apps
            .SelectMany(x =>
            {
                var canOpen = assignedIds.Contains(x.SoftwareAppId);
                var productPlanKeys = paidPlanByProductPlan.Keys
                    .Where(key => key.ProductId == x.SoftwareAppId)
                    .ToList();

                if (productPlanKeys.Count == 0)
                {
                    return new[]
                    {
                        x with
                        {
                            LaunchUrl = canOpen ? x.LaunchUrl : null
                        }
                    };
                }

                return productPlanKeys
                    .Select(key =>
                    {
                        var license = paidLicenseByProductPlan[key];
                        var isExpired = license.endOn <= now;
                        var paidPlan = paidPlanByProductPlan[key];
                        return x with
                        {
                            LicenseStartOn = license.startOn,
                            LicenseEndOn = license.endOn,
                            IsLicenseExpired = isExpired,
                            LaunchUrl = canOpen ? x.LaunchUrl : null,
                            PlanType = paidPlan.planType,
                            LicenseCount = paidPlan.licenseCount
                        };
                    });
            })
            .GroupBy(x => new { x.SoftwareAppId, PlanType = x.PlanType ?? string.Empty })
            .Select(g => g
                .OrderByDescending(x => !string.IsNullOrWhiteSpace(x.LaunchUrl))
                .ThenByDescending(x => x.LicenseEndOn ?? DateTime.MinValue)
                .First())
            .OrderBy(x => x.Name)
            .ThenBy(x => x.PlanType)
            .ToList();

        return Ok(apps);
    }

    [Authorize]
    [HttpGet("groups/{groupId:int}")]
    public async Task<ActionResult<List<SoftwareAppDto>>> GetGroupApps(int groupId)
    {
        var userId = ResolveUserId();
        if (!userId.HasValue)
        {
            return Unauthorized();
        }

        var tenantId = await ResolveTenantIdAsync(userId);
        var tenantUser = await db.TenantUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId.Value && x.TenantId == tenantId);
        if (tenantUser is null)
        {
            return Unauthorized();
        }

        var group = await db.OrganizationGroups
            .AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.OrganizationGroupId == groupId &&
                x.TenantId == tenantId &&
                x.IsActive != false);
        if (group is null)
        {
            return NotFound("Group not found.");
        }

        var normalizedEmail = (tenantUser.UserName ?? string.Empty).Trim().ToLowerInvariant();
        var currentEmployeeId = tenantUser.EmployeeId.GetValueOrDefault();
        if (currentEmployeeId <= 0 && !string.IsNullOrWhiteSpace(normalizedEmail))
        {
            currentEmployeeId = await db.Employees
                .AsNoTracking()
                .Where(x => x.PrimaryEmail.ToLower() == normalizedEmail)
                .Select(x => x.EmpId)
                .FirstOrDefaultAsync();
        }

        var canAccess = group.CreatedByUserId == tenantUser.UserId ||
            await db.OrganizationGroupMembers
                .AsNoTracking()
                .AnyAsync(x =>
                    x.OrganizationGroupId == groupId &&
                    x.TenantUserId == tenantUser.UserId &&
                    x.IsActive != false);
        if (!canAccess)
        {
            return Forbid();
        }

        var now = DateTime.UtcNow;
        var assignments = await db.AssignLicenses
            .AsNoTracking()
            .Include(x => x.Subscription)
                .ThenInclude(s => s.Product)
                    .ThenInclude(p => p.ProductCategory)
            .Include(x => x.Subscription)
                .ThenInclude(s => s.ProductPlan)
            .Where(x =>
                x.IsActive != false &&
                x.TenantUserId == tenantUser.UserId &&
                x.GroupId == groupId &&
                x.Subscription != null &&
                x.Subscription.IsActive != false &&
                x.Subscription.IsExpired == false &&
                x.Subscription.ExpiredOn > now &&
                x.Subscription.Product != null &&
                x.Subscription.Product.IsActive != false &&
                (x.Subscription.Product.IsApp == true ||
                 ((x.Subscription.Product.ProductCategory != null
                    ? x.Subscription.Product.ProductCategory.Type
                    : string.Empty) ?? string.Empty).ToLower() == "software"))
            .ToListAsync();

        var apps = assignments
            .GroupBy(x => x.Subscription.ProductId)
            .Select(g =>
            {
                var latest = g
                    .OrderByDescending(x => x.Subscription.ExpiredOn)
                    .ThenByDescending(x => x.AssignedOn)
                .First();
                var subscription = latest.Subscription;
                var product = subscription.Product;
                var assignedCount = g.Select(x => x.TenantUserId).Distinct().Count();

                return new SoftwareAppDto(
                    product.ProductId,
                    product.SoftwareDriveUrl ?? product.SiteUrl ?? product.ProductId.ToString(),
                    product.Title,
                    product.ShortDescription ?? string.Empty,
                    product.ProductDescription ?? product.Whatisit,
                    product.ProductCategory.Title,
                    db.ProductPlans
                        .Where(pl => pl.ProductId == product.ProductId && pl.IsActive != false && pl.DurationInMonths > 0)
                        .OrderBy(pl => pl.DurationInMonths)
                        .Select(pl => pl.Price)
                        .FirstOrDefault(),
                    product.IsUpcoming,
                    true,
                    null,
                    null,
                    null,
                    null,
                    subscription.StartOn,
                    subscription.ExpiredOn,
                    subscription.IsExpired,
                    product.SiteUrl ?? product.SoftwareDriveUrl,
                    "Group Plan",
                    Math.Max(1, assignedCount)
                );
            })
            .OrderBy(x => x.Name)
            .ToList();

        return Ok(apps);
    }

    private static (ProductPlan? Plan, bool IsGroupPlan, int DurationInMonths, int LicenseCount) ResolvePaidPlan(
        IEnumerable<ProductPlan> plans,
        decimal unitPrice,
        string? explicitPlanType = null)
    {
        var wantsGroupPlan = string.Equals(explicitPlanType?.Trim(), "Group Plan", StringComparison.OrdinalIgnoreCase);
        var wantsIndividualPlan = string.Equals(explicitPlanType?.Trim(), "Individual Plan", StringComparison.OrdinalIgnoreCase);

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
            .ThenByDescending(x => wantsGroupPlan && x.IsGroupPlan)
            .ThenByDescending(x => wantsIndividualPlan && !x.IsGroupPlan)
            .ThenByDescending(x => x.IsGroupPlan)
            .ThenBy(x => x.DurationInMonths)
            .Select(x => ((ProductPlan?)x.Plan, x.IsGroupPlan, x.DurationInMonths, x.LicenseCount))
            .FirstOrDefault();
    }

    [Authorize]
    [HttpPost("{softwareAppId:int}/launch")]
    public async Task<ActionResult<object>> GetLaunchUrl(int softwareAppId, [FromQuery] int? groupId = null)
    {
        var userId = ResolveUserId();
        if (!userId.HasValue)
        {
            return Unauthorized();
        }

        var tenantId = await ResolveTenantIdAsync(userId);
        var now = DateTime.UtcNow;

        var user = await db.TenantUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId.Value);
        if (user is null)
        {
            return Unauthorized();
        }

        var tenantUser = await db.TenantUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId.Value && x.TenantId == tenantId);
        if (tenantUser is null)
        {
            return Unauthorized();
        }

        var normalizedEmail = (tenantUser.UserName ?? user.UserName ?? string.Empty).Trim().ToLowerInvariant();
        var hasAssignedLicense = false;

        var requestedGroupId = groupId.GetValueOrDefault();
        if (requestedGroupId > 0)
        {
            var canAccessRequestedGroup = await db.OrganizationGroups
                .AsNoTracking()
                .Where(g =>
                    g.OrganizationGroupId == requestedGroupId &&
                    g.TenantId == tenantId &&
                    g.IsActive != false)
                .AnyAsync(g =>
                    g.CreatedByUserId == tenantUser.UserId ||
                    db.OrganizationGroupMembers.Any(m =>
                        m.OrganizationGroupId == g.OrganizationGroupId &&
                        m.TenantUserId == tenantUser.UserId &&
                        m.IsActive != false));

            if (!canAccessRequestedGroup)
            {
                return Forbid();
            }

            hasAssignedLicense = await db.AssignLicenses
                .AsNoTracking()
                .AnyAsync(x =>
                    x.Subscription != null &&
                    x.Subscription.ProductId == softwareAppId &&
                    x.Subscription.IsActive != false &&
                    x.Subscription.IsExpired == false &&
                    x.Subscription.ExpiredOn > now &&
                    x.IsActive != false &&
                    x.TenantUserId == tenantUser.UserId &&
                    x.GroupId == requestedGroupId);
        }

        if (!hasAssignedLicense && requestedGroupId <= 0)
        {
            hasAssignedLicense = await db.AssignLicenses
                .AsNoTracking()
                .Where(x =>
                    x.Subscription != null &&
                    x.Subscription.ProductId == softwareAppId &&
                    x.Subscription.IsActive != false &&
                    x.Subscription.IsExpired == false &&
                    x.Subscription.ExpiredOn > now &&
                    x.IsActive != false &&
                    x.TenantUserId == tenantUser.UserId &&
                    !x.GroupId.HasValue)
                .AnyAsync();
        }

        if (!hasAssignedLicense && requestedGroupId <= 0)
        {
            hasAssignedLicense = await db.UserApplications
                .AsNoTracking()
                .AnyAsync(x =>
                    x.TenantId == tenantId &&
                    x.UserId == userId.Value &&
                    x.ProductId == softwareAppId &&
                    x.IsActive &&
                    x.Subscription != null &&
                    x.Subscription.IsActive != false &&
                    x.Subscription.IsExpired == false &&
                    x.Subscription.ExpiredOn > now &&
                    !((x.Subscription.PlanType ?? string.Empty).ToLower().Contains("group")));
        }

        if (!hasAssignedLicense && requestedGroupId <= 0)
        {
            hasAssignedLicense = await db.Subscriptions
                .AsNoTracking()
                .AnyAsync(x =>
                    x.TenantId == tenantId &&
                    x.CreatedBy == userId.Value &&
                    x.ProductId == softwareAppId &&
                    x.IsActive != false &&
                    x.IsExpired == false &&
                    x.ExpiredOn > now &&
                    !((x.PlanType ?? string.Empty).ToLower().Contains("group")));
        }

        if (!hasAssignedLicense)
        {
            return Forbid();
        }

        var app = await db.Products
            .AsNoTracking()
            .Where(p => p.ProductId == softwareAppId && p.IsActive != false)
            .Select(p => new
            {
                LaunchUrl = p.SiteUrl ?? p.SoftwareDriveUrl
            })
            .FirstOrDefaultAsync();

        if (app is null || string.IsNullOrWhiteSpace(app.LaunchUrl))
        {
            return NotFound("Launch URL is not configured for this app.");
        }

        var launchToken = tokenService.CreateSoftwareLaunchToken(
            tenantUser,
            softwareAppId,
            app.LaunchUrl,
            TimeSpan.FromMinutes(5),
            requestedGroupId > 0 ? requestedGroupId : null);
        var finalUrl = AppendLaunchIdentity(
            app.LaunchUrl,
            normalizedEmail,
            launchToken,
            requestedGroupId > 0 ? requestedGroupId : null);
        return Ok(new { launchUrl = finalUrl });
    }

    private static string AppendLaunchIdentity(string rawLaunchUrl, string email, string token, int? groupId)
    {
        var fragmentIndex = rawLaunchUrl.IndexOf('#');
        var baseUrl = fragmentIndex >= 0 ? rawLaunchUrl[..fragmentIndex] : rawLaunchUrl;
        var fragment = fragmentIndex >= 0 ? rawLaunchUrl[fragmentIndex..] : string.Empty;
        var separator = baseUrl.Contains('?') ? "&" : "?";
        var launchGroupId = groupId.GetValueOrDefault();
        var groupContext = launchGroupId > 0
            ? $"&groupId={launchGroupId}"
            : string.Empty;
        return $"{baseUrl}{separator}email={Uri.EscapeDataString(email)}&ssoToken={Uri.EscapeDataString(token)}{groupContext}{fragment}";
    }

    [AllowAnonymous]
    [HttpPost("launch/validate")]
    public ActionResult<object> ValidateLaunchToken([FromBody] SoftwareLaunchTokenValidationRequest request)
    {
        if (request.SoftwareAppId <= 0 || string.IsNullOrWhiteSpace(request.SsoToken))
        {
            return BadRequest("A software app ID and SSO token are required.");
        }

        var principal = tokenService.ValidateSoftwareLaunchToken(request.SsoToken);
        if (principal is null)
        {
            return Unauthorized("The SSO launch token is invalid or expired.");
        }

        var tokenSoftwareAppId = principal.FindFirst("softwareAppId")?.Value;
        if (!int.TryParse(tokenSoftwareAppId, out var softwareAppId) || softwareAppId != request.SoftwareAppId)
        {
            return Unauthorized("The SSO launch token is not valid for this application.");
        }

        var userId = principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var email = principal.FindFirst(JwtRegisteredClaimNames.Email)?.Value
            ?? principal.FindFirst(ClaimTypes.Email)?.Value
            ?? principal.FindFirst(ClaimTypes.Name)?.Value;
        var tenantId = principal.FindFirst("tenantId")?.Value;
        var groupId = principal.FindFirst("groupId")?.Value;

        return Ok(new
        {
            userId,
            email,
            tenantId,
            softwareAppId,
            groupId = int.TryParse(groupId, out var parsedGroupId) ? parsedGroupId : (int?)null
        });
    }

    [Authorize]
    [HttpPost("mine/{softwareAppId:int}")]
    public async Task<IActionResult> Install(int softwareAppId)
    {
        var userId = ResolveUserId();
        if (!userId.HasValue)
        {
            return Unauthorized();
        }
        var tenantId = await ResolveTenantIdAsync(userId);

        var appExists = await db.Products
            .AsNoTracking()
            .AnyAsync(p =>
                p.ProductId == softwareAppId &&
                p.IsActive != false &&
                (p.IsApp == true || (p.ProductCategory.Type ?? string.Empty).ToLower() == "software"));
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
        var userId = ResolveUserId();
        if (!userId.HasValue)
        {
            return Unauthorized();
        }
        var tenantId = await ResolveTenantIdAsync(userId);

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
