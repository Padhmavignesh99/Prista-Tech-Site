using API.Data;
using API.Models;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Services;

/// <summary>
/// Releases checkout stock holds that are no longer valid. This deliberately
/// performs no group-license work; those purchases retain their existing lifecycle.
/// </summary>
public sealed class CommerceMaintenanceService(
    IServiceScopeFactory scopeFactory,
    ILogger<CommerceMaintenanceService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await ReleaseExpiredQuotes(stoppingToken);
                }
                catch (Exception exception) when (exception is not OperationCanceledException)
                {
                    logger.LogError("Failed to release expired commerce quotes Failure type {ErrorType}", exception.GetType().Name);
                }
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { }
    }

    private async Task ReleaseExpiredQuotes(CancellationToken cancellationToken)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now = DateTime.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var expired = await db.CheckoutQuotes
            .Include(x => x.Reservations)
            .Where(x => x.Status == CheckoutQuoteStatus.Active && x.ExpiresAtUtc <= now)
            .OrderBy(x => x.ExpiresAtUtc)
            .Take(200)
            .ToListAsync(cancellationToken);

        foreach (var quote in expired)
        {
            quote.Status = CheckoutQuoteStatus.Expired;
            foreach (var reservation in quote.Reservations.Where(x => x.Status == InventoryReservationStatus.Active))
            {
                reservation.Status = InventoryReservationStatus.Released;
            }

            db.OutboxMessages.Add(new OutboxMessage
            {
                Type = "checkout.quote-expired",
                AggregateId = quote.Id.ToString(),
                PayloadJson = System.Text.Json.JsonSerializer.Serialize(new { quote.Id, quote.UserId }),
                OccurredAtUtc = now
            });
        }

        if (expired.Count == 0) return;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        logger.LogInformation("Released {QuoteCount} expired checkout quotes", expired.Count);
    }
}
