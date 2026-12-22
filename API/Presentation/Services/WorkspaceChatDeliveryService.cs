using API.Data;
using API.Hubs;
using API.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;
using System.Security.Cryptography;
using API.Services;

namespace API.Presentation.Services;

public sealed class WorkspaceChatDeliveryService(IServiceScopeFactory scopeFactory, IHubContext<WorkspaceChatHub> hub, ILogger<WorkspaceChatDeliveryService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(15));
        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await DeliverDueMessages(stoppingToken);
                }
                catch (Exception exception) when (exception is not OperationCanceledException)
                {
                    logger.LogError("Scheduled workspace chat delivery failed. Failure type {ErrorType}", exception.GetType().Name);
                }
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { }
    }

    private async Task DeliverDueMessages(CancellationToken cancellationToken)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var pushGateway = scope.ServiceProvider.GetRequiredService<IWorkspacePushGateway>();
        var pushTokenProtector = scope.ServiceProvider.GetRequiredService<IDataProtectionProvider>().CreateProtector("PristaTech.WorkspacePushToken.v1");
        var now = DateTime.UtcNow;
        var dueIds = await db.WorkspaceChatMessages
            .AsNoTracking()
            .Where(x => x.DeliveredAtUtc == null && x.ScheduledForUtc != null && x.ScheduledForUtc <= now &&
                !(x.MessageType == "call" && x.CallStatus != null && x.CallStatus.Contains("|scheduled")))
            .OrderBy(x => x.ScheduledForUtc)
            .Select(x => x.WorkspaceChatMessageId)
            .Take(100)
            .ToListAsync(cancellationToken);
        if (dueIds.Count == 0) return;

        var due = await db.WorkspaceChatMessages
            .Include(x => x.Sender)
            .Where(x => dueIds.Contains(x.WorkspaceChatMessageId))
            .OrderBy(x => x.ScheduledForUtc)
            .ToListAsync(cancellationToken);
        if (due.Count == 0) return;
        foreach (var message in due) { message.DeliveredAtUtc = now; message.SentAtUtc = message.ScheduledForUtc!.Value; }
        await db.SaveChangesAsync(cancellationToken);

        var pushTargets = new List<(long UserId, string Title, string Body, int GroupId, long MessageId)>();
        foreach (var message in due.Where(x => !x.IsSilent))
        {
            var group = await db.OrganizationGroups.AsNoTracking().Where(x => x.OrganizationGroupId == message.OrganizationGroupId)
                .Select(x => new { x.Name, x.CreatedByUserId }).FirstAsync(cancellationToken);
            var memberIds = await db.OrganizationGroupMembers.AsNoTracking()
                .Where(x => x.OrganizationGroupId == message.OrganizationGroupId && x.IsActive != false && !x.IsMuted && x.TenantUserId != message.SenderUserId)
                .Select(x => x.TenantUserId).ToListAsync(cancellationToken);
            if (group.CreatedByUserId != message.SenderUserId && !memberIds.Contains(group.CreatedByUserId)) memberIds.Add(group.CreatedByUserId);
            var preferences = await db.WorkspaceChatPreferences.AsNoTracking().Where(x => x.OrganizationGroupId == message.OrganizationGroupId && memberIds.Contains(x.UserId)).ToDictionaryAsync(x => x.UserId, cancellationToken);
            var blocked = await db.WorkspaceChatBlocks.AsNoTracking().Where(x => x.BlockedUserId == message.SenderUserId && memberIds.Contains(x.UserId)).Select(x => x.UserId).ToListAsync(cancellationToken);
            foreach (var userId in memberIds.Except(blocked))
            {
                preferences.TryGetValue(userId, out var preference);
                if (preference?.IsMuted == true || preference?.NotificationLevel == "none") continue;
                var title = $"Scheduled message in {group.Name}";
                var body = message.IsEndToEndEncrypted || preference?.ShowNotificationPreview == false ? $"{message.Sender.DisplayName} sent an encrypted scheduled message" : $"{message.Sender.DisplayName}: {message.Body[..Math.Min(message.Body.Length, 450)]}";
                var actionUrl = $"/chat?groupId={message.OrganizationGroupId}";
                db.UserNotifications.Add(new UserNotification { UserId = userId, Title = title, Message = body, Category = "Chat", ActionLabel = "Open chat", ActionUrl = actionUrl, CreatedAtUtc = now });
                pushTargets.Add((userId, title, body, message.OrganizationGroupId, message.WorkspaceChatMessageId));
            }
        }
        await db.SaveChangesAsync(cancellationToken);
        if (pushGateway.IsEnabled && pushTargets.Count > 0)
        {
            var ids = pushTargets.Select(x => x.UserId).Distinct().ToArray();
            var devices = await db.WorkspacePushDevices.AsNoTracking().Where(x => ids.Contains(x.UserId) && x.IsActive).ToListAsync(cancellationToken);
            var targetsByUser = pushTargets.GroupBy(x => x.UserId).ToDictionary(x => x.Key, x => x.ToArray());
            var deliveries = new List<WorkspacePushMessage>();
            foreach (var device in devices)
            {
                if (!targetsByUser.TryGetValue(device.UserId, out var targets)) continue;
                try
                {
                    var token = pushTokenProtector.Unprotect(device.ProtectedToken);
                    deliveries.AddRange(targets.Select(target => new WorkspacePushMessage(token, device.Platform, target.Title, target.Body,
                        $"/chat?groupId={target.GroupId}", target.GroupId, target.MessageId)));
                }
                catch (CryptographicException) { }
            }
            try { await pushGateway.SendAsync(deliveries, cancellationToken); }
            catch (HttpRequestException exception) { logger.LogWarning("Scheduled chat push delivery failed. Failure type {ErrorType}", exception.GetType().Name); }
            catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested) { logger.LogWarning("Scheduled chat push delivery timed out."); }
        }
        foreach (var groupId in due.Select(x => x.OrganizationGroupId).Distinct())
            await hub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("MessagesChanged", new { groupId }, cancellationToken);
    }
}
