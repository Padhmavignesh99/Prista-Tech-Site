using API.Data;
using API.Hubs;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Services;

public sealed class WorkspaceScheduledCallExpiryService(IServiceScopeFactory scopeFactory, IHubContext<WorkspaceChatHub> hub, ILogger<WorkspaceScheduledCallExpiryService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Do not compete with startup/API traffic. Scheduled-call expiry does not
        // require a five-second full join when there is normally no work to do.
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(30));
        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await ExpireDueCalls(stoppingToken);
                }
                catch (Exception exception) when (exception is not OperationCanceledException)
                {
                    logger.LogError("Scheduled workspace call expiry failed. Failure type {ErrorType}", exception.GetType().Name);
                }
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { }
    }

    private async Task ExpireDueCalls(CancellationToken cancellationToken)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now = DateTime.UtcNow;
        var dueSessionIds = await db.WorkspaceChatCallSessions
            .AsNoTracking()
            .Where(session => session.Status == "active" && session.ScheduledEndAtUtc != null && session.ScheduledEndAtUtc <= now)
            .OrderBy(session => session.ScheduledEndAtUtc)
            .Select(session => session.WorkspaceChatCallSessionId)
            .Take(100)
            .ToListAsync(cancellationToken);
        if (dueSessionIds.Count == 0) return;

        var sessions = await db.WorkspaceChatCallSessions
            .Include(session => session.Participants)
            .AsSplitQuery()
            .Where(session => dueSessionIds.Contains(session.WorkspaceChatCallSessionId))
            .ToListAsync(cancellationToken);
        if (sessions.Count == 0) return;

        foreach (var session in sessions)
        {
            session.Status = "ended";
            session.EndedAtUtc = now;
            foreach (var participant in session.Participants.Where(participant => participant.LeftAtUtc == null)) participant.LeftAtUtc = now;
        }
        await db.SaveChangesAsync(cancellationToken);

        foreach (var groupId in sessions.Select(session => session.OrganizationGroupId).Distinct())
        {
            WorkspaceChatHub.ClearCallState(groupId);
            await hub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("ScheduledCallExpired", new { groupId }, cancellationToken);
        }
    }
}
