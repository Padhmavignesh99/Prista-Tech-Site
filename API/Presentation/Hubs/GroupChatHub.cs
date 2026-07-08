using API.Data;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Collections.Concurrent;
using System.Security.Claims;

namespace API.Presentation.Hubs;

[Authorize]
public class GroupChatHub(AppDbContext db) : Hub
{
    private static readonly ConcurrentDictionary<string, long> ConnectionUsers = new();
    private static readonly ConcurrentDictionary<string, HashSet<int>> ConnectionGroups = new();

    public override async Task OnConnectedAsync()
    {
        var userId = CurrentUserId();
        if (userId.HasValue)
        {
            ConnectionUsers[Context.ConnectionId] = userId.Value;
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        ConnectionUsers.TryRemove(Context.ConnectionId, out _);
        if (ConnectionGroups.TryRemove(Context.ConnectionId, out var groups))
        {
            foreach (var groupId in groups)
            {
                await Clients.Group(GroupName(groupId)).SendAsync("GroupOnlineUsersChanged", OnlineUserIds());
            }
        }

        await base.OnDisconnectedAsync(exception);
    }

    public async Task JoinGroup(int groupId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null || !await CanAccessGroupAsync(groupId, currentTenantUser))
        {
            throw new HubException("You do not have access to this group.");
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, GroupName(groupId));
        var groups = ConnectionGroups.GetOrAdd(Context.ConnectionId, _ => new HashSet<int>());
        lock (groups)
        {
            groups.Add(groupId);
        }
        await Clients.Group(GroupName(groupId)).SendAsync("GroupOnlineUsersChanged", OnlineUserIds());
    }

    public async Task LeaveGroup(int groupId)
    {
        if (ConnectionGroups.TryGetValue(Context.ConnectionId, out var groups))
        {
            lock (groups)
            {
                groups.Remove(groupId);
            }
        }

        await Groups.RemoveFromGroupAsync(Context.ConnectionId, GroupName(groupId));
        await Clients.Group(GroupName(groupId)).SendAsync("GroupOnlineUsersChanged", OnlineUserIds());
    }

    public Task<long[]> GetOnlineUsers()
    {
        return Task.FromResult(OnlineUserIds());
    }

    public async Task RequestCall(int groupId, long targetUserId, string callType)
    {
        var (currentTenantUser, targetUser, group, normalizedCallType) = await ValidateCallAsync(groupId, targetUserId, callType);

        var online = ConnectionUsers.Values.Any(x => x == targetUserId);
        var payload = new
        {
            groupId,
            groupName = group.Name,
            callType = normalizedCallType,
            callerUserId = currentTenantUser.UserId,
            callerName = currentTenantUser.DisplayName,
            targetUserId,
            targetName = targetUser.DisplayName,
            isOnline = online,
            createdAtUtc = DateTime.UtcNow
        };

        if (online)
        {
            await Clients.User(targetUserId.ToString()).SendAsync("IncomingGroupCall", payload);
        }
        else
        {
            db.UserNotifications.Add(new UserNotification
            {
                UserId = targetUserId,
                Title = $"{normalizedCallType.ToUpperInvariant()} call missed",
                Message = $"{currentTenantUser.DisplayName} called you in {group.Name}.",
                Category = "Group",
                ActionLabel = "Open group",
                ActionUrl = $"/account/groups/{groupId}/chat",
                IsRead = false,
                CreatedAtUtc = DateTime.UtcNow
            });
            await db.SaveChangesAsync();
        }

        await Clients.Caller.SendAsync("CallerGroupCallStatus", payload);
    }

    public async Task AcceptCall(int groupId, long targetUserId, string callType)
    {
        var payload = await CreateCallPayloadAsync(groupId, targetUserId, callType);
        await Clients.User(targetUserId.ToString()).SendAsync("GroupCallAccepted", payload);
    }

    public async Task RejectCall(int groupId, long targetUserId, string callType)
    {
        var payload = await CreateCallPayloadAsync(groupId, targetUserId, callType);
        await Clients.User(targetUserId.ToString()).SendAsync("GroupCallRejected", payload);
    }

    public async Task EndCall(int groupId, long targetUserId, string callType)
    {
        var payload = await CreateCallPayloadAsync(groupId, targetUserId, callType);
        await Clients.User(targetUserId.ToString()).SendAsync("GroupCallEnded", payload);
    }

    public async Task SendCallSignal(int groupId, long targetUserId, string callType, string signalType, string data)
    {
        var (currentTenantUser, _, _, normalizedCallType) = await ValidateCallAsync(groupId, targetUserId, callType);
        var normalizedSignalType = signalType.Trim().ToLowerInvariant();
        if (normalizedSignalType is not ("offer" or "answer" or "ice"))
        {
            throw new HubException("Unknown call signal type.");
        }

        await Clients.User(targetUserId.ToString()).SendAsync("GroupCallSignal", new
        {
            groupId,
            callType = normalizedCallType,
            signalType = normalizedSignalType,
            fromUserId = currentTenantUser.UserId,
            targetUserId,
            data = data ?? string.Empty
        });
    }

    public static string GroupName(int groupId) => $"group-chat-{groupId}";

    private static long[] OnlineUserIds()
    {
        return ConnectionUsers.Values.Distinct().ToArray();
    }

    private async Task<(TenantUser CurrentTenantUser, TenantUser TargetUser, OrganizationGroup Group, string CallType)> ValidateCallAsync(
        int groupId,
        long targetUserId,
        string callType)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null)
        {
            throw new HubException("Call failed: login session was not found.");
        }
        if (!await CanAccessGroupAsync(groupId, currentTenantUser))
        {
            throw new HubException("Call failed: you do not have access to this group.");
        }
        if (targetUserId <= 0 || targetUserId == currentTenantUser.UserId)
        {
            throw new HubException("Call failed: select another group member.");
        }

        var normalizedCallType = string.Equals(callType, "video", StringComparison.OrdinalIgnoreCase)
            ? "video"
            : "audio";
        var targetUser = await db.TenantUsers.AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == targetUserId && x.TenantId == currentTenantUser.TenantId && x.IsActive != false);
        if (targetUser is null)
        {
            throw new HubException("Call failed: selected user was not found or is inactive.");
        }

        var group = await db.OrganizationGroups.AsNoTracking()
            .FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.TenantId == currentTenantUser.TenantId && x.IsActive != false);
        if (group is null)
        {
            throw new HubException("Call failed: group was not found.");
        }

        return (currentTenantUser, targetUser, group, normalizedCallType);
    }

    private async Task<object> CreateCallPayloadAsync(int groupId, long targetUserId, string callType)
    {
        var (currentTenantUser, targetUser, group, normalizedCallType) = await ValidateCallAsync(groupId, targetUserId, callType);
        return new
        {
            groupId,
            groupName = group.Name,
            callType = normalizedCallType,
            callerUserId = currentTenantUser.UserId,
            callerName = currentTenantUser.DisplayName,
            targetUserId,
            targetName = targetUser.DisplayName,
            isOnline = ConnectionUsers.Values.Any(x => x == targetUserId),
            createdAtUtc = DateTime.UtcNow
        };
    }

    private long? CurrentUserId()
    {
        var id = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(id, out var parsed) ? parsed : null;
    }

    private int CurrentTenantId()
    {
        var raw = Context.User?.FindFirstValue("tenantId");
        return int.TryParse(raw, out var tenantId) && tenantId > 0 ? tenantId : 0;
    }

    private async Task<TenantUser?> GetCurrentTenantUserAsync()
    {
        var userId = CurrentUserId();
        if (userId.HasValue)
        {
            var byUserId = await db.TenantUsers.FirstOrDefaultAsync(x => x.UserId == userId.Value);
            if (byUserId is not null)
            {
                return byUserId;
            }
        }

        var tenantId = CurrentTenantId();
        if (tenantId <= 0)
        {
            return null;
        }

        var currentEmail = (Context.User?.FindFirstValue(ClaimTypes.Name) ?? Context.User?.FindFirstValue(ClaimTypes.Email) ?? string.Empty)
            .Trim()
            .ToLowerInvariant();
        if (!string.IsNullOrWhiteSpace(currentEmail))
        {
            return await db.TenantUsers.FirstOrDefaultAsync(x =>
                x.TenantId == tenantId &&
                x.UserName == currentEmail);
        }

        return null;
    }

    private async Task<long> ResolveCurrentEmployeeIdAsync(TenantUser currentTenantUser)
    {
        var linkedEmployeeId = currentTenantUser.EmployeeId.GetValueOrDefault();
        if (linkedEmployeeId > 0)
        {
            return await db.Employees.AsNoTracking()
                .Where(x => x.EmpId == linkedEmployeeId && x.IsActive != false)
                .Select(x => x.EmpId)
                .FirstOrDefaultAsync();
        }

        var currentEmail = currentTenantUser.UserName.Trim().ToLowerInvariant();
        return await db.Employees.AsNoTracking()
            .Where(x => x.PrimaryEmail.ToLower() == currentEmail && x.IsActive != false)
            .Select(x => x.EmpId)
            .FirstOrDefaultAsync();
    }

    private async Task<bool> CanAccessGroupAsync(int groupId, TenantUser currentTenantUser)
    {
        var group = await db.OrganizationGroups.AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.OrganizationGroupId == groupId &&
                x.TenantId == currentTenantUser.TenantId &&
                x.IsActive != false);
        if (group is null)
        {
            return false;
        }
        if (group.CreatedByUserId == currentTenantUser.UserId)
        {
            return true;
        }

        var currentEmployeeId = await ResolveCurrentEmployeeIdAsync(currentTenantUser);
        return currentEmployeeId > 0 && await db.OrganizationGroupMembers.AsNoTracking()
            .AnyAsync(x =>
                x.OrganizationGroupId == group.OrganizationGroupId &&
                x.EmpId == currentEmployeeId &&
                x.IsActive != false);
    }
}
