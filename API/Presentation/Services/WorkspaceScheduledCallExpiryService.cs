using API.Data;
using API.Hubs;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Services;

public sealed class WorkspaceScheduledCallExpiryService(IServiceScopeFactory scopeFactory, IHubContext<WorkspaceChatHub> hub, ILogger<WorkspaceScheduledCallExpiryService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ExpireDueCalls(stoppingToken);
                await timer.WaitForNextTickAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { }
            catch (Exception exception)
            {
                logger.LogError(exception, "Scheduled workspace call expiry failed.");
                await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);
            }
        }
    }

    private async Task ExpireDueCalls(CancellationToken cancellationToken)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now = DateTime.UtcNow;
        var sessions = await db.WorkspaceChatCallSessions.Include(session => session.Participants)
            .Where(session => session.Status == "active" && session.ScheduledEndAtUtc != null && session.ScheduledEndAtUtc <= now)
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
