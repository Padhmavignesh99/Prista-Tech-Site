using API.Data;
using API.Hubs;
using API.Services;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Services;

public sealed class WorkspaceChatRetentionService(IServiceScopeFactory scopeFactory, IHubContext<WorkspaceChatHub> hub, ILogger<WorkspaceChatRetentionService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                try { await ExpireMessages(stoppingToken); }
                catch (Exception exception) when (exception is not OperationCanceledException) { logger.LogError("Encrypted chat retention processing failed. Failure type {ErrorType}", exception.GetType().Name); }
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { }
    }

    private async Task ExpireMessages(CancellationToken cancellationToken)
    {
        await using var scope = scopeFactory.CreateAsyncScope(); var db = scope.ServiceProvider.GetRequiredService<AppDbContext>(); var now = DateTime.UtcNow;
        var dueIds = await db.WorkspaceChatMessages.AsNoTracking()
            .Where(x => !x.IsTombstoned && x.ExpiresAtUtc != null && x.ExpiresAtUtc <= now)
            .OrderBy(x => x.ExpiresAtUtc).Select(x => x.WorkspaceChatMessageId).Take(200).ToListAsync(cancellationToken);
        if (dueIds.Count == 0) return;
        var messages = await db.WorkspaceChatMessages.Include(x => x.EncryptedEnvelopes).AsSplitQuery()
            .Where(x => dueIds.Contains(x.WorkspaceChatMessageId)).ToListAsync(cancellationToken);
        if (messages.Count == 0) return;
        var objectStore = new DatabaseObjectStore(db);
        foreach (var message in messages)
        {
            if (!string.IsNullOrWhiteSpace(message.AttachmentUrl) && TryResolveAttachment(message.AttachmentUrl, message.OrganizationGroupId, out var key))
                await objectStore.DeleteAsync(DatabaseObjectStore.Chat(message.TenantId, message.OrganizationGroupId), key, cancellationToken);
            message.IsTombstoned = true; message.TombstonedAtUtc = now; message.TombstoneReason = "expired"; message.Body = "This message expired"; message.EncryptedPayload = null; message.EncryptionNonce = null; message.EncryptedAttachmentMetadata = null; message.AttachmentName = null; message.AttachmentUrl = null;
            db.WorkspaceChatEncryptedEnvelopes.RemoveRange(message.EncryptedEnvelopes);
        }
        await db.SaveChangesAsync(cancellationToken);
        foreach (var message in messages) await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId)).SendAsync("MessageUpdated", new { id = message.WorkspaceChatMessageId, groupId = message.OrganizationGroupId, isTombstoned = true, tombstonedAtUtc = now, tombstoneReason = "expired", body = "This message expired" }, cancellationToken);
    }

    private static bool TryResolveAttachment(string url, int groupId, out string path)
    {
        path = string.Empty; const string prefix = "/api/workspace-chat/files/"; var suffix = $"?groupId={groupId}";
        if (!url.StartsWith(prefix, StringComparison.Ordinal) || !url.EndsWith(suffix, StringComparison.Ordinal)) return false;
        var name = url[prefix.Length..^suffix.Length]; if (name != Path.GetFileName(name)) return false;
        path = name; return true;
    }
}
