using API.Data;
using API.Models;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

/// <summary>Repairs legacy checkouts that queued a group plan behind the same order's individual plan.</summary>
public sealed class SubscriptionLicenseWindowRepair(AppDbContext db)
{
    public async Task<int> Repair(CancellationToken ct = default)
    {
        var subscriptions = await db.Subscriptions
            .Where(x => x.PaymentId > 0 && x.IsActive != false && !x.IsExpired)
            .ToListAsync(ct);
        var repaired = 0;
        var now = DateTime.UtcNow;
        foreach (var group in subscriptions.Where(x => IsGroup(x.PlanType)))
        {
            var individual = subscriptions.FirstOrDefault(x => !IsGroup(x.PlanType) &&
                x.SubscriptionId != group.SubscriptionId && x.PaymentId == group.PaymentId &&
                x.ProductId == group.ProductId && x.TenantId == group.TenantId &&
                x.CreatedBy == group.CreatedBy && x.ExpiredOn == group.StartOn && x.StartOn < group.StartOn);
            if (individual is null || group.DurationInMonths <= 0 ||
                group.ExpiredOn != group.StartOn.AddMonths(group.DurationInMonths)) continue;

            // Require purchase evidence for both plan types. Scheduled renewals,
            // unpaid/refunded orders and unrelated subscriptions are untouched.
            var items = await db.OrderItems.AsNoTracking().Where(x => x.OrderId == group.PaymentId &&
                x.ProductId == group.ProductId && x.Order != null && x.Order.UserId == group.CreatedBy &&
                x.Order.PaymentStatus == PaymentStatus.Paid && x.Order.Status == OrderStatus.Confirmed)
                .Select(x => x.PlanType).ToListAsync(ct);
            if (!items.Any(IsGroup) || !items.Any(x =>
                string.Equals(x?.Trim(), "Individual Plan", StringComparison.OrdinalIgnoreCase))) continue;

            group.StartOn = individual.StartOn;
            group.ExpiredOn = group.StartOn.AddMonths(group.DurationInMonths);
            group.IsExpired = group.ExpiredOn <= now;
            group.IsActive = !group.IsExpired;
            repaired++;
        }
        await db.SaveChangesAsync(ct);
        return repaired;
    }

    private static bool IsGroup(string? planType) =>
        string.Equals(planType?.Trim(), "Group Plan", StringComparison.OrdinalIgnoreCase) ||
        string.Equals(planType?.Trim(), "Group", StringComparison.OrdinalIgnoreCase);
}
