using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace API.Services;

public class AccountDeletionCleanupService(
    IServiceScopeFactory scopeFactory,
    ILogger<AccountDeletionCleanupService> logger) : BackgroundService
{
    private static readonly TimeSpan CleanupInterval = TimeSpan.FromHours(6);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await FinalizeExpiredDeletionsAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError("Account deletion cleanup failed. Failure type {ErrorType}", ex.GetType().Name);
            }

            try
            {
                await Task.Delay(CleanupInterval, stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
        }
    }

    private async Task FinalizeExpiredDeletionsAsync(CancellationToken cancellationToken)
    {
        using var scope = scopeFactory.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now = DateTime.UtcNow;

        var users = await dbContext.TenantUsers
            .Where(user => user.DeletedAtUtc == null &&
                user.DeleteScheduledAtUtc != null &&
                user.DeleteScheduledAtUtc <= now)
            .ToListAsync(cancellationToken);

        foreach (var user in users)
        {
            user.IsActive = false;
            user.IsBlocked = true;
            user.BlockedAtUtc ??= now;
            user.BlockReason = "Account deleted after 1 month recovery period.";
            user.DeleteConfirm = true;
            user.DeletedAtUtc = now;
            user.DeactivatedAtUtc = null;
            user.DeactivationReason = null;
            user.DisplayName = "Deleted account";
            user.FirstName = "Deleted";
            user.LastName = "Account";
            user.Photo = null;
            user.TwoFactorEnabled = false;
            user.TwoFactorMethod = null;
            user.TwoFactorSecret = null;
            user.Password = null;

            var addresses = await dbContext.UserAddresses.Where(x => x.UserId == user.UserId).ToListAsync(cancellationToken);
            dbContext.UserAddresses.RemoveRange(addresses);

            var notifications = await dbContext.UserNotifications.Where(x => x.UserId == user.UserId).ToListAsync(cancellationToken);
            dbContext.UserNotifications.RemoveRange(notifications);

            var apps = await dbContext.UserApplications.Where(x => x.UserId == user.UserId && x.IsActive).ToListAsync(cancellationToken);
            foreach (var app in apps)
            {
                app.IsActive = false;
            }

            var subscriptions = await dbContext.Subscriptions.Where(x => x.CreatedBy == user.UserId && x.IsActive != false).ToListAsync(cancellationToken);
            foreach (var subscription in subscriptions)
            {
                subscription.IsActive = false;
                subscription.IsExpired = true;
            }
        }

        if (users.Count > 0)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            logger.LogInformation("Finalized {Count} expired account deletion request(s).", users.Count);
        }
    }
}
