using API.Data;
using API.Hubs;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Services;

public sealed class WorkspaceChatRetentionService(IServiceScopeFactory scopeFactory, IHubContext<WorkspaceChatHub> hub, IWebHostEnvironment environment, ILogger<WorkspaceChatRetentionService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        while (!stoppingToken.IsCancellationRequested)
        {
            try { await ExpireMessages(stoppingToken); await timer.WaitForNextTickAsync(stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { }
            catch (Exception exception) { logger.LogError(exception, "Encrypted chat retention processing failed."); await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken); }
        }
    }

    private async Task ExpireMessages(CancellationToken cancellationToken)
    {
        await using var scope = scopeFactory.CreateAsyncScope(); var db = scope.ServiceProvider.GetRequiredService<AppDbContext>(); var now = DateTime.UtcNow;
        var messages = await db.WorkspaceChatMessages.Include(x => x.EncryptedEnvelopes)
            .Where(x => !x.IsTombstoned && x.ExpiresAtUtc != null && x.ExpiresAtUtc <= now).OrderBy(x => x.ExpiresAtUtc).Take(200).ToListAsync(cancellationToken);
        if (messages.Count == 0) return;
        var files = new List<string>();
        foreach (var message in messages)
        {
            if (!string.IsNullOrWhiteSpace(message.AttachmentUrl) && TryResolveAttachment(message.TenantId, message.OrganizationGroupId, message.AttachmentUrl, out var file)) files.Add(file);
            message.IsTombstoned = true; message.TombstonedAtUtc = now; message.TombstoneReason = "expired"; message.Body = "This message expired"; message.EncryptedPayload = null; message.EncryptionNonce = null; message.EncryptedAttachmentMetadata = null; message.AttachmentName = null; message.AttachmentUrl = null;
            db.WorkspaceChatEncryptedEnvelopes.RemoveRange(message.EncryptedEnvelopes);
        }
        await db.SaveChangesAsync(cancellationToken);
        foreach (var file in files) { try { if (File.Exists(file)) File.Delete(file); } catch (IOException exception) { logger.LogWarning(exception, "Could not purge encrypted chat attachment {StoredFile}.", Path.GetFileName(file)); } }
        foreach (var message in messages) await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId)).SendAsync("MessageUpdated", new { id = message.WorkspaceChatMessageId, groupId = message.OrganizationGroupId, isTombstoned = true, tombstonedAtUtc = now, tombstoneReason = "expired", body = "This message expired" }, cancellationToken);
    }

    private bool TryResolveAttachment(int tenantId, int groupId, string url, out string path)
    {
        path = string.Empty; const string prefix = "/api/workspace-chat/files/"; var suffix = $"?groupId={groupId}";
        if (!url.StartsWith(prefix, StringComparison.Ordinal) || !url.EndsWith(suffix, StringComparison.Ordinal)) return false;
        var name = url[prefix.Length..^suffix.Length]; if (name != Path.GetFileName(name)) return false;
        var root = Path.GetFullPath(Path.Combine(environment.ContentRootPath, "App_Data", "workspace-chat", tenantId.ToString(), groupId.ToString()));
        var candidate = Path.GetFullPath(Path.Combine(root, name)); if (!candidate.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) return false; path = candidate; return true;
    }
}
