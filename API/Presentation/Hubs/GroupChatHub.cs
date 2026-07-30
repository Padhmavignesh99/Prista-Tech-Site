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
    private static readonly ConcurrentDictionary<long, long> BusyUsers = new();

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
        ConnectionUsers.TryRemove(Context.ConnectionId, out var disconnectedUserId);
        if (disconnectedUserId > 0 &&
            !ConnectionUsers.Values.Any(x => x == disconnectedUserId) &&
            BusyUsers.TryRemove(disconnectedUserId, out var disconnectedCallId))
        {
            foreach (var entry in BusyUsers.Where(x => x.Value == disconnectedCallId).ToList())
            {
                BusyUsers.TryRemove(entry.Key, out _);
            }
            var call = await db.OrganizationGroupCalls.FirstOrDefaultAsync(x => x.OrganizationGroupCallId == disconnectedCallId);
            if (call is not null && call.EndedAtUtc is null)
            {
                var now = DateTime.UtcNow;
                call.Status = call.AnsweredAtUtc.HasValue ? "ended" : "missed";
                call.EndedAtUtc = now;
                call.EndReason = "participant-disconnected";
                call.DurationSeconds = call.AnsweredAtUtc.HasValue ? Math.Max(0, (int)(now - call.AnsweredAtUtc.Value).TotalSeconds) : 0;
                await db.SaveChangesAsync();
            }
        }
        if (ConnectionGroups.TryRemove(Context.ConnectionId, out var groups))
        {
            foreach (var groupId in groups)
            {
                await Clients.Group(GroupName(groupId)).SendAsync("GroupOnlineUsersChanged", await OnlineUserIdsForGroupAsync(groupId));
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
        await Clients.Group(GroupName(groupId)).SendAsync("GroupOnlineUsersChanged", await OnlineUserIdsForGroupAsync(groupId));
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
        await Clients.Group(GroupName(groupId)).SendAsync("GroupOnlineUsersChanged", await OnlineUserIdsForGroupAsync(groupId));
    }

    public async Task<long[]> GetOnlineUsers(int groupId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null || !await CanAccessGroupAsync(groupId, currentTenantUser))
        {
            throw new HubException("You do not have access to this group.");
        }
        return await OnlineUserIdsForGroupAsync(groupId);
    }

    public async Task<object> StartGroupCall(int groupId, string callType)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) throw new HubException("Call failed: login session was not found.");
        if (!await CanAccessGroupAsync(groupId, currentTenantUser))
            throw new HubException("Call failed: you do not have access to this group.");
        if (BusyUsers.ContainsKey(currentTenantUser.UserId))
            throw new HubException("You are already in another call.");

        var group = await db.OrganizationGroups.AsNoTracking()
            .FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.IsActive != false);
        if (group is null) throw new HubException("Call failed: group was not found.");

        var normalizedCallType = string.Equals(callType, "video", StringComparison.OrdinalIgnoreCase) ? "video" : "audio";
        var existingWaitingCall = await db.OrganizationGroupCalls.AnyAsync(x =>
            x.OrganizationGroupId == groupId && x.CallerUserId == currentTenantUser.UserId &&
            x.ReceiverUserId == 0 && x.Status == "ringing" && x.EndedAtUtc == null);
        if (existingWaitingCall) throw new HubException("You already have a group call waiting for someone to join.");

        var call = new OrganizationGroupCall
        {
            OrganizationGroupId = groupId,
            CallerUserId = currentTenantUser.UserId,
            ReceiverUserId = 0,
            CallType = normalizedCallType,
            Status = "ringing",
            StartedAtUtc = DateTime.UtcNow
        };
        db.OrganizationGroupCalls.Add(call);
        await db.SaveChangesAsync();

        var invitation = $"__group_call_invite__:{System.Text.Json.JsonSerializer.Serialize(new
        {
            callId = call.OrganizationGroupCallId,
            callType = normalizedCallType,
            callerUserId = currentTenantUser.UserId
        })}";
        var chatMessage = new OrganizationGroupChatMessage
        {
            OrganizationGroupId = groupId,
            SenderUserId = currentTenantUser.UserId,
            Message = invitation,
            CreatedAtUtc = DateTime.UtcNow,
            IsActive = true
        };
        db.OrganizationGroupChatMessages.Add(chatMessage);
        await db.SaveChangesAsync();
        await Clients.Group(GroupName(groupId)).SendAsync("GroupMessageReceived", new
        {
            messageId = chatMessage.OrganizationGroupChatMessageId,
            groupId,
            senderUserId = currentTenantUser.UserId,
            senderName = currentTenantUser.DisplayName,
            message = invitation,
            createdAtUtc = chatMessage.CreatedAtUtc,
            mine = false,
            edited = false
        });

        return new
        {
            callId = call.OrganizationGroupCallId,
            groupId,
            groupName = group.Name,
            callType = normalizedCallType,
            callerUserId = currentTenantUser.UserId,
            callerName = currentTenantUser.DisplayName,
            targetUserId = 0,
            targetName = string.Empty,
            isOnline = true,
            status = "ringing",
            createdAtUtc = call.StartedAtUtc
        };
    }

    public async Task<object> JoinGroupCall(long callId, int groupId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) throw new HubException("Call failed: login session was not found.");
        if (!await CanAccessGroupAsync(groupId, currentTenantUser))
            throw new HubException("Call failed: you do not have access to this group.");

        var call = await db.OrganizationGroupCalls.FirstOrDefaultAsync(x =>
            x.OrganizationGroupCallId == callId && x.OrganizationGroupId == groupId);
        if (call is null || call.Status != "ringing" || call.EndedAtUtc.HasValue || call.ReceiverUserId != 0)
            throw new HubException("This group call is no longer available.");
        if (call.CallerUserId == currentTenantUser.UserId)
            throw new HubException("You already started this group call.");
        if (BusyUsers.ContainsKey(currentTenantUser.UserId) || BusyUsers.ContainsKey(call.CallerUserId))
            throw new HubException("This group call is currently busy.");

        var caller = await db.TenantUsers.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == call.CallerUserId);
        var group = await db.OrganizationGroups.AsNoTracking().FirstAsync(x => x.OrganizationGroupId == groupId);
        if (caller is null) throw new HubException("The call host is no longer available.");

        var claimed = await db.OrganizationGroupCalls
            .Where(x => x.OrganizationGroupCallId == callId && x.OrganizationGroupId == groupId &&
                x.ReceiverUserId == 0 && x.Status == "ringing" && x.EndedAtUtc == null)
            .ExecuteUpdateAsync(update => update.SetProperty(x => x.ReceiverUserId, currentTenantUser.UserId));
        if (claimed == 0) throw new HubException("This group call is no longer available.");
        BusyUsers[call.CallerUserId] = call.OrganizationGroupCallId;
        BusyUsers[currentTenantUser.UserId] = call.OrganizationGroupCallId;

        return new
        {
            callId = call.OrganizationGroupCallId,
            groupId,
            groupName = group.Name,
            callType = call.CallType,
            callerUserId = call.CallerUserId,
            callerName = caller.DisplayName,
            targetUserId = currentTenantUser.UserId,
            targetName = currentTenantUser.DisplayName,
            isOnline = true,
            status = call.Status,
            createdAtUtc = call.StartedAtUtc
        };
    }

    public async Task CancelGroupCall(long callId, int groupId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) throw new HubException("Call failed: login session was not found.");
        var call = await db.OrganizationGroupCalls.FirstOrDefaultAsync(x =>
            x.OrganizationGroupCallId == callId && x.OrganizationGroupId == groupId &&
            x.CallerUserId == currentTenantUser.UserId && x.ReceiverUserId == 0 && x.EndedAtUtc == null);
        if (call is null) return;
        call.Status = "ended";
        call.EndedAtUtc = DateTime.UtcNow;
        call.EndReason = "cancelled";
        await db.SaveChangesAsync();
        await Clients.Group(GroupName(groupId)).SendAsync("GroupCallEnded", new
        {
            callId = call.OrganizationGroupCallId,
            groupId,
            callType = call.CallType,
            callerUserId = call.CallerUserId,
            callerName = currentTenantUser.DisplayName,
            targetUserId = 0,
            targetName = string.Empty,
            isOnline = true,
            status = "ended",
            createdAtUtc = call.StartedAtUtc
        });
    }

    public async Task RequestCall(int groupId, long targetUserId, string callType)
    {
        var (currentTenantUser, targetUser, group, normalizedCallType) = await ValidateCallAsync(groupId, targetUserId, callType);

        var online = ConnectionUsers.Values.Any(x => x == targetUserId);
        var busy = online && (BusyUsers.ContainsKey(targetUserId) || BusyUsers.ContainsKey(currentTenantUser.UserId));
        var call = new OrganizationGroupCall
        {
            OrganizationGroupId = groupId,
            CallerUserId = currentTenantUser.UserId,
            ReceiverUserId = targetUserId,
            CallType = normalizedCallType,
            Status = busy ? "busy" : online ? "ringing" : "missed",
            StartedAtUtc = DateTime.UtcNow,
            EndedAtUtc = busy || !online ? DateTime.UtcNow : null,
            EndReason = busy ? "receiver-busy" : !online ? "receiver-offline" : null
        };
        db.OrganizationGroupCalls.Add(call);
        await db.SaveChangesAsync();

        if (online && !busy)
        {
            BusyUsers[currentTenantUser.UserId] = call.OrganizationGroupCallId;
            BusyUsers[targetUserId] = call.OrganizationGroupCallId;
        }
        var payload = new
        {
            callId = call.OrganizationGroupCallId,
            groupId,
            groupName = group.Name,
            callType = normalizedCallType,
            callerUserId = currentTenantUser.UserId,
            callerName = currentTenantUser.DisplayName,
            targetUserId,
            targetName = targetUser.DisplayName,
            isOnline = online,
            status = call.Status,
            createdAtUtc = DateTime.UtcNow
        };

        if (online && !busy)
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

    public async Task AcceptCall(long callId, int groupId, long targetUserId, string callType)
    {
        var payload = await CreateCallPayloadAsync(callId, groupId, targetUserId, callType, "connected");
        await Clients.User(targetUserId.ToString()).SendAsync("GroupCallAccepted", payload);
    }

    public async Task RejectCall(long callId, int groupId, long targetUserId, string callType)
    {
        var payload = await CreateCallPayloadAsync(callId, groupId, targetUserId, callType, "rejected");
        await Clients.Group(GroupName(groupId)).SendAsync("GroupCallRejected", payload);
    }

    public async Task EndCall(long callId, int groupId, long targetUserId, string callType)
    {
        var payload = await CreateCallPayloadAsync(callId, groupId, targetUserId, callType, "ended");
        await Clients.Group(GroupName(groupId)).SendAsync("GroupCallEnded", payload);
    }

    public async Task SendCallControl(long callId, int groupId, long targetUserId, string callType, string controlType, bool enabled)
    {
        var (currentTenantUser, _, _, normalizedCallType) = await ValidateCallAsync(groupId, targetUserId, callType);
        if (!await IsActiveCallParticipantAsync(callId, groupId, currentTenantUser.UserId, targetUserId))
        {
            throw new HubException("Call session is not active.");
        }
        var normalizedControl = controlType.Trim().ToLowerInvariant();
        if (normalizedControl is not ("muted" or "camera" or "sharing" or "hold" or "hand" or "low-bandwidth"))
        {
            throw new HubException("Unknown call control type.");
        }
        await Clients.User(targetUserId.ToString()).SendAsync("GroupCallControl", new
        {
            callId,
            groupId,
            callType = normalizedCallType,
            fromUserId = currentTenantUser.UserId,
            targetUserId,
            controlType = normalizedControl,
            enabled,
            createdAtUtc = DateTime.UtcNow
        });
    }

    public async Task SendCallSignal(long callId, int groupId, long targetUserId, string callType, string signalType, string data)
    {
        var (currentTenantUser, _, _, normalizedCallType) = await ValidateCallAsync(groupId, targetUserId, callType);
        if (!await IsActiveCallParticipantAsync(callId, groupId, currentTenantUser.UserId, targetUserId))
        {
            throw new HubException("Call session is not active.");
        }
        var normalizedSignalType = signalType.Trim().ToLowerInvariant();
        if (normalizedSignalType is not ("offer" or "answer" or "ice"))
        {
            throw new HubException("Unknown call signal type.");
        }

        await Clients.User(targetUserId.ToString()).SendAsync("GroupCallSignal", new
        {
            callId,
            groupId,
            callType = normalizedCallType,
            signalType = normalizedSignalType,
            fromUserId = currentTenantUser.UserId,
            targetUserId,
            data = data ?? string.Empty
        });
    }

    public static string GroupName(int groupId) => $"group-chat-{groupId}";

    private Task<bool> IsActiveCallParticipantAsync(long callId, int groupId, long currentUserId, long peerUserId)
    {
        return db.OrganizationGroupCalls.AsNoTracking().AnyAsync(x =>
            x.OrganizationGroupCallId == callId &&
            x.OrganizationGroupId == groupId &&
            (x.Status == "ringing" || x.Status == "connected") &&
            ((x.CallerUserId == currentUserId && x.ReceiverUserId == peerUserId) ||
             (x.CallerUserId == peerUserId && x.ReceiverUserId == currentUserId)));
    }

    private async Task<long[]> OnlineUserIdsForGroupAsync(int groupId)
    {
        var onlineIds = ConnectionUsers.Values.Distinct().ToArray();
        if (onlineIds.Length == 0) return [];
        var group = await db.OrganizationGroups.AsNoTracking()
            .Where(x => x.OrganizationGroupId == groupId && x.IsActive != false)
            .Select(x => new { x.CreatedByUserId })
            .FirstOrDefaultAsync();
        if (group is null) return [];
        var memberIds = await db.OrganizationGroupMembers.AsNoTracking()
            .Where(x => x.OrganizationGroupId == groupId && x.IsActive != false)
            .Select(x => x.TenantUserId)
            .ToListAsync();
        memberIds.Add(group.CreatedByUserId);
        var allowedIds = memberIds.ToHashSet();
        return onlineIds.Where(allowedIds.Contains).ToArray();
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
            .FirstOrDefaultAsync(x => x.UserId == targetUserId && x.IsActive != false && x.DeletedAtUtc == null && !x.IsBlocked);
        if (targetUser is null)
        {
            throw new HubException("Call failed: selected user was not found or is inactive.");
        }
        if (!await CanAccessGroupAsync(groupId, targetUser))
        {
            throw new HubException("Call failed: selected user is not an active member of this group.");
        }

        var group = await db.OrganizationGroups.AsNoTracking()
            .FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.IsActive != false);
        if (group is null)
        {
            throw new HubException("Call failed: group was not found.");
        }

        return (currentTenantUser, targetUser, group, normalizedCallType);
    }

    private async Task<object> CreateCallPayloadAsync(long callId, int groupId, long targetUserId, string callType, string status)
    {
        var (currentTenantUser, targetUser, group, normalizedCallType) = await ValidateCallAsync(groupId, targetUserId, callType);
        var call = await db.OrganizationGroupCalls.FirstOrDefaultAsync(x => x.OrganizationGroupCallId == callId && x.OrganizationGroupId == groupId);
        if (call is null || (call.CallerUserId != currentTenantUser.UserId && call.ReceiverUserId != currentTenantUser.UserId))
        {
            throw new HubException("Call session was not found.");
        }
        var now = DateTime.UtcNow;
        call.Status = status;
        if (status == "connected") call.AnsweredAtUtc ??= now;
        if (status is "rejected" or "ended")
        {
            call.EndedAtUtc = now;
            call.EndReason = status;
            call.DurationSeconds = call.AnsweredAtUtc.HasValue
                ? Math.Max(0, (int)(now - call.AnsweredAtUtc.Value).TotalSeconds)
                : 0;
            BusyUsers.TryRemove(call.CallerUserId, out _);
            BusyUsers.TryRemove(call.ReceiverUserId, out _);
        }
        await db.SaveChangesAsync();
        return new
        {
            callId,
            groupId,
            groupName = group.Name,
            callType = normalizedCallType,
            callerUserId = currentTenantUser.UserId,
            callerName = currentTenantUser.DisplayName,
            targetUserId,
            targetName = targetUser.DisplayName,
            isOnline = ConnectionUsers.Values.Any(x => x == targetUserId),
            status,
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
                x.IsActive != false);
        if (group is null)
        {
            return false;
        }
        if (group.CreatedByUserId == currentTenantUser.UserId)
        {
            return true;
        }

        return await db.OrganizationGroupMembers.AsNoTracking()
            .AnyAsync(x =>
                x.OrganizationGroupId == group.OrganizationGroupId &&
                x.TenantUserId == currentTenantUser.UserId &&
                x.IsActive != false);
    }
}
