using System.Data;
using System.Text.Json;
using API.Data;
using API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace API.Services;

public sealed class EmailRecoveryService(AppDbContext db, IEmailSender sender, ILogger<EmailRecoveryService> logger)
{
    public const string WelcomeEmailType = "email.welcome";

    public async Task SendWelcomeAsync(long id, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);
        var pending = await db.OutboxMessages.FirstOrDefaultAsync(x => x.Id == id && x.Type == WelcomeEmailType, cancellationToken);
        if (pending is null || pending.ProcessedAtUtc.HasValue) return;

        pending.AttemptCount++;
        try
        {
            var message = JsonSerializer.Deserialize<EmailMessage>(pending.PayloadJson)
                ?? throw new InvalidOperationException("Welcome email payload is missing.");
            await sender.SendAsync(message, cancellationToken);
            pending.ProcessedAtUtc = DateTime.UtcNow;
            pending.LastError = null;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { throw; }
        catch (Exception exception)
        {
            pending.LastError = exception.GetType().Name;
            logger.LogWarning("Welcome email {MessageId} failed; it remains pending for retry. Failure type {ErrorType}", id, exception.GetType().Name);
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }
}

public sealed class EmailRecoveryWorker(
    IServiceScopeFactory scopeFactory,
    IOptions<EmailSettingsOptions> options,
    ILogger<EmailRecoveryWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var settings = options.Value;
        if (!settings.IsConfigured)
        {
            logger.LogWarning("Email delivery is not configured. Set EmailSettings From, SmtpServer, Username and Password using local settings, user secrets or environment variables, then restart the API. See API/EMAIL_SETUP.md. Pending welcome and order emails are retained; recovery is disabled until restart.");
            return;
        }

        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        try
        {
            do
            {
                try { await RecoverAsync(stoppingToken); }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { throw; }
                catch (ObjectDisposedException) when (stoppingToken.IsCancellationRequested) { return; }
                catch (Exception exception) { logger.LogError("Email recovery failed; retrying on the next cycle. Failure type {ErrorType}", exception.GetType().Name); }
            } while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { }
    }

    private async Task RecoverAsync(CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var welcomeIds = await db.OutboxMessages.AsNoTracking()
            .Where(x => x.Type == EmailRecoveryService.WelcomeEmailType && x.ProcessedAtUtc == null)
            .OrderBy(x => x.AttemptCount).ThenBy(x => x.OccurredAtUtc).Select(x => x.Id).Take(50)
            .ToListAsync(cancellationToken);
        foreach (var id in welcomeIds)
        {
            cancellationToken.ThrowIfCancellationRequested();
            await using var messageScope = scopeFactory.CreateAsyncScope();
            await messageScope.ServiceProvider.GetRequiredService<EmailRecoveryService>().SendWelcomeAsync(id, cancellationToken);
        }

        var orderIds = await db.Orders.AsNoTracking()
            .Where(x => x.PaymentStatus == PaymentStatus.Paid && x.OrderConfirmationEmailSentAtUtc == null &&
                (x.Status == OrderStatus.Confirmed || x.Status == OrderStatus.Shipped || x.Status == OrderStatus.Delivered))
            .OrderBy(x => x.Id).Select(x => x.Id).ToListAsync(cancellationToken);
        foreach (var id in orderIds)
        {
            cancellationToken.ThrowIfCancellationRequested();
            await using var orderScope = scopeFactory.CreateAsyncScope();
            await orderScope.ServiceProvider.GetRequiredService<IOrderEmailService>().SendOrderConfirmationIfNeededAsync(id, cancellationToken);
        }
    }
}
