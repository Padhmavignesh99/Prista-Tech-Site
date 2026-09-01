using API.Data;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using API.Services;

namespace API.Hubs;

public sealed record WorkspaceCallParticipantInfo(string ConnectionId, long UserId, string Name, bool IsCoHost, string RoomName);
public sealed record WorkspaceCallJoinResult(bool Admitted, bool Waiting, bool IsModerator, string? AccessCode, string? Error, IReadOnlyCollection<WorkspaceCallParticipantInfo> ExistingParticipants, string MeetingMode);
public sealed record WorkspaceCallMergeResult(int PrimaryGroupId, int SecondaryGroupId, string PrimaryGroupName, string CallType, string MeetingMode, IReadOnlyCollection<WorkspaceCallParticipantInfo> Participants);

[Authorize]
public sealed class WorkspaceChatHub(AppDbContext db, IWorkspaceMeetingGateway meetingGateway) : Hub
{
    private static readonly ConcurrentDictionary<int, ConcurrentDictionary<string, byte>> ConnectionsByGroup = new();
    private static readonly ConcurrentDictionary<int, ConcurrentDictionary<string, byte>> CallConnectionsByGroup = new();
    private static readonly ConcurrentDictionary<int, long> CallSessionByGroup = new();
    private static readonly ConcurrentDictionary<int, ConcurrentDictionary<string, byte>> WaitingConnectionsByGroup = new();
    private static readonly ConcurrentDictionary<int, string> CallAccessCodeByGroup = new();
    private static readonly ConcurrentDictionary<string, string> CallRoomByParticipant = new();
    private static readonly SemaphoreSlim CallMergeLock = new(1, 1);

    public static string GroupName(int groupId) => $"workspace-chat:{groupId}";

    public static void ClearCallState(int groupId)
    {
        CallConnectionsByGroup.TryRemove(groupId, out _);
        CallSessionByGroup.TryRemove(groupId, out _);
        WaitingConnectionsByGroup.TryRemove(groupId, out _);
        CallAccessCodeByGroup.TryRemove(groupId, out _);
        foreach (var key in CallRoomByParticipant.Keys.Where(key => key.StartsWith($"{groupId}:", StringComparison.Ordinal)))
            CallRoomByParticipant.TryRemove(key, out _);
    }

    public async Task JoinGroup(int groupId)
    {
        var userIdValue = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? Context.User?.FindFirstValue("sub");
        if (!long.TryParse(userIdValue, out var userId)) throw new HubException("Invalid user session.");

        var user = await db.TenantUsers.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == userId && x.IsActive != false);
        if (user is null) throw new HubException("Invalid user session.");

        var canAccess = await db.OrganizationGroups.AsNoTracking().AnyAsync(group =>
            group.OrganizationGroupId == groupId &&
            group.IsActive != false &&
            (group.Privacy == "direct" || group.TenantId == user.TenantId) &&
            (group.CreatedByUserId == user.UserId || db.OrganizationGroupMembers.Any(member =>
                member.OrganizationGroupId == groupId && member.TenantUserId == user.UserId && member.IsActive != false)));
        if (!canAccess) throw new HubException("You cannot access this conversation.");

        await Groups.AddToGroupAsync(Context.ConnectionId, GroupName(groupId));
        var connections = ConnectionsByGroup.GetOrAdd(groupId, _ => new ConcurrentDictionary<string, byte>());
        var showPresence = await db.WorkspaceChatUserSettings.AsNoTracking().Where(x => x.UserId == userId).Select(x => (bool?)x.ShowPresence).FirstOrDefaultAsync() ?? true;
        if (showPresence) connections[Context.ConnectionId] = 0;
        await Clients.Group(GroupName(groupId)).SendAsync("PresenceChanged", new { groupId, onlineCount = connections.Count });
    }

    public async Task LeaveGroup(int groupId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, GroupName(groupId));
        await RemovePresence(groupId);
    }

    public async Task SendTyping(int groupId, bool isTyping)
    {
        if (!ConnectionsByGroup.TryGetValue(groupId, out var connections) || !connections.ContainsKey(Context.ConnectionId))
            throw new HubException("Join the conversation before typing.");
        var userIdValue = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? Context.User?.FindFirstValue("sub");
        if (!long.TryParse(userIdValue, out var userId)) return;
        var name = await db.TenantUsers.AsNoTracking().Where(x => x.UserId == userId).Select(x => x.DisplayName).FirstOrDefaultAsync();
        await Clients.OthersInGroup(GroupName(groupId)).SendAsync("UserTyping", new { groupId, userId, name, isTyping });
    }

    public async Task<WorkspaceCallJoinResult> JoinCall(int groupId, string callType = "audio", string? accessCode = null, bool enableWaitingRoom = true, string meetingMode = "meeting", long? scheduledCallMessageId = null)
    {
        if (!ConnectionsByGroup.TryGetValue(groupId, out var chatConnections) || !chatConnections.ContainsKey(Context.ConnectionId))
            await JoinGroup(groupId);
        var userIdValue = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? Context.User?.FindFirstValue("sub");
        if (!long.TryParse(userIdValue, out var userId)) throw new HubException("Invalid user session.");
        DateTime? scheduledEndAtUtc = null;
        if (scheduledCallMessageId.HasValue)
        {
            var invitation = await db.WorkspaceChatMessages.AsNoTracking().FirstOrDefaultAsync(message =>
                message.WorkspaceChatMessageId == scheduledCallMessageId.Value &&
                message.OrganizationGroupId == groupId &&
                message.MessageType == "call" &&
                message.ScheduledForUtc != null &&
                message.CallStatus != null && message.CallStatus.Contains("|scheduled"));
            if (invitation is null) return RejectedCall("This scheduled meeting is unavailable.");
            var durationMinutes = ParseScheduledDuration(invitation.CallStatus);
            var startAtUtc = invitation.ScheduledForUtc!.Value;
            scheduledEndAtUtc = startAtUtc.AddMinutes(durationMinutes);
            if (DateTime.UtcNow < startAtUtc) return RejectedCall("This meeting has not started yet.");
            if (DateTime.UtcNow >= scheduledEndAtUtc) return RejectedCall("Meeting expired.");
        }

        var callGroup = await db.OrganizationGroups.AsNoTracking().FirstAsync(x => x.OrganizationGroupId == groupId);
        if (callGroup.Privacy == "direct")
        {
            var otherUserIds = await db.OrganizationGroupMembers.AsNoTracking().Where(x => x.OrganizationGroupId == groupId && x.IsActive != false && x.TenantUserId != userId).Select(x => x.TenantUserId).ToListAsync();
            if (await db.WorkspaceChatBlocks.AsNoTracking().AnyAsync(x => (x.UserId == userId && otherUserIds.Contains(x.BlockedUserId)) || (x.BlockedUserId == userId && otherUserIds.Contains(x.UserId)))) return RejectedCall("This call is unavailable because a participant is blocked.");
        }

        var callConnections = CallConnectionsByGroup.GetOrAdd(groupId, _ => new ConcurrentDictionary<string, byte>());
        var existingConnectionIds = callConnections.Keys.ToArray();
        var hasSession = CallSessionByGroup.TryGetValue(groupId, out var sessionId);
        var isHost = existingConnectionIds.Length == 0 || !hasSession;
        WorkspaceChatCallSession session;
        string? generatedCode = null;
        if (isHost)
        {
            var canStart = callGroup.SendMessagesPermission == "all-members" || callGroup.CreatedByUserId == userId || callGroup.OwnerUserId == userId || await db.OrganizationGroupMembers.AsNoTracking().AnyAsync(x => x.OrganizationGroupId == groupId && x.TenantUserId == userId && x.IsActive != false && x.IsAdmin);
            if (!canStart) return RejectedCall("Only group administrators can start a call in this conversation.");
            var staleSessions = await db.WorkspaceChatCallSessions.Where(x => x.OrganizationGroupId == groupId && x.Status == "active").ToListAsync();
            foreach (var stale in staleSessions) { await StopExternalBroadcast(stale); stale.Status = "ended"; stale.EndedAtUtc = DateTime.UtcNow; }
            generatedCode = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
            var normalizedMode = meetingMode == "webinar" ? "webinar" : "meeting";
            session = new WorkspaceChatCallSession { TenantId = callGroup.TenantId, OrganizationGroupId = groupId, HostUserId = userId, CallType = callType == "video" ? "video" : "audio", MeetingMode = normalizedMode, Status = "active", WaitingRoomEnabled = scheduledCallMessageId.HasValue ? false : enableWaitingRoom, PasswordHash = HashAccessCode(generatedCode), BreakoutRoomsJson = "[]", StartedAtUtc = DateTime.UtcNow, ScheduledCallMessageId = scheduledCallMessageId, ScheduledEndAtUtc = scheduledEndAtUtc };
            db.WorkspaceChatCallSessions.Add(session); await db.SaveChangesAsync(); sessionId = session.WorkspaceChatCallSessionId; CallSessionByGroup[groupId] = sessionId;
            CallAccessCodeByGroup[groupId] = generatedCode;
        }
        else
        {
            session = await db.WorkspaceChatCallSessions.FirstAsync(x => x.WorkspaceChatCallSessionId == sessionId);
            if (session.Status != "active" || (session.ScheduledEndAtUtc.HasValue && session.ScheduledEndAtUtc <= DateTime.UtcNow))
            {
                session.Status = "ended"; session.EndedAtUtc ??= DateTime.UtcNow;
                await db.SaveChangesAsync();
                ClearCallState(groupId);
                await Clients.Group(GroupName(groupId)).SendAsync("ScheduledCallExpired", new { groupId });
                return RejectedCall("Meeting expired.");
            }
            if (scheduledCallMessageId.HasValue && session.ScheduledCallMessageId != scheduledCallMessageId)
                return RejectedCall("This scheduled meeting is unavailable.");
            if (session.ScheduledCallMessageId != scheduledCallMessageId && !string.Equals(session.PasswordHash, HashAccessCode(accessCode ?? string.Empty), StringComparison.Ordinal))
                return new WorkspaceCallJoinResult(false, false, false, null, "Invalid meeting access code.", [], session.MeetingMode);
        }

        var userName = await db.TenantUsers.AsNoTracking().Where(x => x.UserId == userId).Select(x => x.DisplayName).FirstAsync();
        var admissionStatus = !isHost && session.WaitingRoomEnabled ? "waiting" : "admitted";
        db.WorkspaceChatCallParticipants.Add(new WorkspaceChatCallParticipant { WorkspaceChatCallSessionId = sessionId, UserId = userId, ConnectionId = Context.ConnectionId, IsCoHost = isHost, AdmissionStatus = admissionStatus, RoomName = "main", JoinedAtUtc = DateTime.UtcNow });
        await db.SaveChangesAsync();
        if (admissionStatus == "waiting")
        {
            WaitingConnectionsByGroup.GetOrAdd(groupId, _ => new ConcurrentDictionary<string, byte>())[Context.ConnectionId] = 0;
            await Clients.Group(CallRoomName(groupId, "main")).SendAsync("WaitingParticipant", new { groupId, connectionId = Context.ConnectionId, userId, name = userName });
            return new WorkspaceCallJoinResult(false, true, false, null, null, [], session.MeetingMode);
        }

        var existingParticipants = await db.WorkspaceChatCallParticipants.AsNoTracking().Include(x => x.User)
            .Where(x => x.WorkspaceChatCallSessionId == sessionId && existingConnectionIds.Contains(x.ConnectionId) && x.LeftAtUtc == null && x.AdmissionStatus == "admitted" && x.RoomName == "main")
            .Select(x => new WorkspaceCallParticipantInfo(x.ConnectionId, x.UserId, x.User.DisplayName, x.IsCoHost, x.RoomName)).ToListAsync();
        callConnections[Context.ConnectionId] = 0;
        CallRoomByParticipant[CallParticipantKey(groupId, Context.ConnectionId)] = "main";
        await Groups.AddToGroupAsync(Context.ConnectionId, CallRoomName(groupId, "main"));
        await Groups.AddToGroupAsync(Context.ConnectionId, CallChatGroupName(groupId));
        await Clients.OthersInGroup(CallRoomName(groupId, "main")).SendAsync("CallParticipantJoined", new { groupId, connectionId = Context.ConnectionId, userId, name = userName, isCoHost = isHost, roomName = "main" });
        return new WorkspaceCallJoinResult(true, false, isHost, generatedCode, null, existingParticipants, session.MeetingMode);
    }

    private static int ParseScheduledDuration(string? callStatus) => Math.Max(1, int.TryParse(callStatus?.Split('|')[0], out var value) ? value : 30);
    private static WorkspaceCallJoinResult RejectedCall(string error) => new(false, false, false, null, error, [], "meeting");

    public async Task LeaveCall(int groupId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, CallRoomName(groupId, CurrentCallRoom(groupId)));
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, CallChatGroupName(groupId));
        if (WaitingConnectionsByGroup.TryGetValue(groupId, out var waiting) && waiting.ContainsKey(Context.ConnectionId)) await RemoveWaitingPresence(groupId, "left");
        else await RemoveCallPresence(groupId);
    }

    public async Task SendInCallMessage(int groupId, string body, long? encryptionEpochId = null, string? encryptedPayload = null, string? encryptionNonce = null, int encryptedPayloadVersion = 0)
    {
        if (!CallSessionByGroup.TryGetValue(groupId, out var sessionId)) throw new HubException("The call is unavailable.");
        var userIdValue = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? Context.User?.FindFirstValue("sub");
        if (!long.TryParse(userIdValue, out var userId)) throw new HubException("Invalid user session.");
        var participant = await db.WorkspaceChatCallParticipants.AsNoTracking().FirstOrDefaultAsync(x =>
            x.WorkspaceChatCallSessionId == sessionId && x.ConnectionId == Context.ConnectionId && x.UserId == userId &&
            x.LeftAtUtc == null && x.AdmissionStatus == "admitted");
        if (participant is null) throw new HubException("Join the call before sending an in-call message.");
        body = body?.Trim() ?? string.Empty;
        var encrypted = encryptionEpochId.HasValue || !string.IsNullOrWhiteSpace(encryptedPayload) || !string.IsNullOrWhiteSpace(encryptionNonce);
        if (encrypted)
        {
            if (!encryptionEpochId.HasValue || encryptedPayloadVersion < 1 || !IsValidBase64(encryptedPayload, 1, 16_384) || !IsValidBase64(encryptionNonce, 12, 12))
                throw new HubException("The encrypted in-call message payload is invalid.");
            var epochIsActive = await db.WorkspaceChatEncryptionEpochs.AsNoTracking().AnyAsync(x =>
                x.WorkspaceChatEncryptionEpochId == encryptionEpochId.Value && x.OrganizationGroupId == groupId && x.RetiredAtUtc == null);
            if (!epochIsActive) throw new HubException("The conversation encryption key changed. Refresh keys and try again.");
            body = "End-to-end encrypted message";
        }
        else if (body.Length is < 1 or > 4000) throw new HubException("In-call messages must contain between 1 and 4,000 characters.");
        var senderName = await db.TenantUsers.AsNoTracking().Where(x => x.UserId == userId).Select(x => x.DisplayName).FirstAsync();
        await Clients.Group(CallChatGroupName(groupId)).SendAsync("InCallMessage", new { groupId, senderUserId = userId, senderName, body, sentAtUtc = DateTime.UtcNow, encryptionEpochId, encryptedPayload, encryptionNonce, encryptedPayloadVersion });
    }

    public async Task AdmitWaitingParticipant(int groupId, string targetConnectionId)
    {
        await RequireModerator(groupId);
        if (!CallSessionByGroup.TryGetValue(groupId, out var sessionId) || !WaitingConnectionsByGroup.TryGetValue(groupId, out var waiting) || !waiting.TryRemove(targetConnectionId, out _))
            throw new HubException("The waiting participant is no longer available.");
        var participant = await db.WorkspaceChatCallParticipants.Include(x => x.User).FirstOrDefaultAsync(x => x.WorkspaceChatCallSessionId == sessionId && x.ConnectionId == targetConnectionId && x.LeftAtUtc == null && x.AdmissionStatus == "waiting")
            ?? throw new HubException("The waiting participant is no longer available.");
        var callConnections = CallConnectionsByGroup.GetOrAdd(groupId, _ => new ConcurrentDictionary<string, byte>());
        var existingIds = callConnections.Keys.ToArray();
        var existingParticipants = await db.WorkspaceChatCallParticipants.AsNoTracking().Include(x => x.User)
            .Where(x => x.WorkspaceChatCallSessionId == sessionId && existingIds.Contains(x.ConnectionId) && x.LeftAtUtc == null && x.AdmissionStatus == "admitted" && x.RoomName == "main")
            .Select(x => new WorkspaceCallParticipantInfo(x.ConnectionId, x.UserId, x.User.DisplayName, x.IsCoHost, x.RoomName)).ToListAsync();
        participant.AdmissionStatus = "admitted"; await db.SaveChangesAsync();
        callConnections[targetConnectionId] = 0;
        CallRoomByParticipant[CallParticipantKey(groupId, targetConnectionId)] = "main";
        await Groups.AddToGroupAsync(targetConnectionId, CallRoomName(groupId, "main"));
        await Groups.AddToGroupAsync(targetConnectionId, CallChatGroupName(groupId));
        await Clients.Client(targetConnectionId).SendAsync("CallAdmissionChanged", new { groupId, admitted = true, isModerator = participant.IsCoHost, existingParticipants });
        await Clients.GroupExcept(CallRoomName(groupId, "main"), [targetConnectionId]).SendAsync("CallParticipantJoined", new { groupId, connectionId = targetConnectionId, userId = participant.UserId, name = participant.User.DisplayName, isCoHost = participant.IsCoHost, roomName = "main" });
    }

    public async Task RejectWaitingParticipant(int groupId, string targetConnectionId)
    {
        await RequireModerator(groupId);
        if (WaitingConnectionsByGroup.TryGetValue(groupId, out var waiting)) waiting.TryRemove(targetConnectionId, out _);
        var sessionId = CallSessionByGroup.GetValueOrDefault(groupId);
        var participant = await db.WorkspaceChatCallParticipants.FirstOrDefaultAsync(x => x.WorkspaceChatCallSessionId == sessionId && x.ConnectionId == targetConnectionId && x.LeftAtUtc == null && x.AdmissionStatus == "waiting");
        if (participant is not null) { participant.AdmissionStatus = "rejected"; participant.LeftAtUtc = DateTime.UtcNow; await db.SaveChangesAsync(); }
        await Clients.Client(targetConnectionId).SendAsync("CallAdmissionChanged", new { groupId, admitted = false, rejected = true, error = "The meeting host declined your request." });
    }

    public async Task SetCoHost(int groupId, string targetConnectionId, bool enabled)
    {
        await RequireModerator(groupId);
        if (!CallSessionByGroup.TryGetValue(groupId, out var sessionId)) throw new HubException("The call is unavailable.");
        var participant = await db.WorkspaceChatCallParticipants.Include(x => x.User).FirstOrDefaultAsync(x => x.WorkspaceChatCallSessionId == sessionId && x.ConnectionId == targetConnectionId && x.LeftAtUtc == null && x.AdmissionStatus == "admitted")
            ?? throw new HubException("The participant is unavailable.");
        participant.IsCoHost = enabled; await db.SaveChangesAsync();
        await Clients.Group(CallRoomName(groupId, "main")).SendAsync("CoHostChanged", new { groupId, connectionId = targetConnectionId, userId = participant.UserId, name = participant.User.DisplayName, isCoHost = enabled, roomName = participant.RoomName });
    }

    public async Task<IReadOnlyCollection<string>> ConfigureBreakoutRooms(int groupId, IReadOnlyCollection<string> requestedRooms)
    {
        await RequireModerator(groupId);
        if (!CallSessionByGroup.TryGetValue(groupId, out var sessionId)) throw new HubException("The call is unavailable.");
        var rooms = requestedRooms.Select(value => new string((value ?? string.Empty).Trim().Where(character => char.IsLetterOrDigit(character) || character is ' ' or '-' or '_').ToArray()))
            .Where(value => value.Length is > 0 and <= 60 && !string.Equals(value, "main", StringComparison.OrdinalIgnoreCase)).Distinct(StringComparer.OrdinalIgnoreCase).Take(20).ToArray();
        if (rooms.Length == 0) throw new HubException("Provide at least one breakout room name.");
        var session = await db.WorkspaceChatCallSessions.FirstAsync(x => x.WorkspaceChatCallSessionId == sessionId);
        session.BreakoutRoomsJson = JsonSerializer.Serialize(rooms); await db.SaveChangesAsync();
        await Clients.Group(CallRoomName(groupId, "main")).SendAsync("BreakoutRoomsChanged", new { groupId, rooms });
        return rooms;
    }

    public async Task MoveParticipantToBreakout(int groupId, string targetConnectionId, string requestedRoom)
    {
        await RequireModerator(groupId);
        if (!CallSessionByGroup.TryGetValue(groupId, out var sessionId)) throw new HubException("The call is unavailable.");
        var session = await db.WorkspaceChatCallSessions.FirstAsync(x => x.WorkspaceChatCallSessionId == sessionId);
        var rooms = string.IsNullOrWhiteSpace(session.BreakoutRoomsJson) ? [] : JsonSerializer.Deserialize<string[]>(session.BreakoutRoomsJson) ?? [];
        var room = string.Equals(requestedRoom?.Trim(), "main", StringComparison.OrdinalIgnoreCase) ? "main" : rooms.FirstOrDefault(value => string.Equals(value, requestedRoom?.Trim(), StringComparison.OrdinalIgnoreCase));
        if (room is null) throw new HubException("Choose a configured breakout room.");
        var participant = await db.WorkspaceChatCallParticipants.Include(x => x.User).FirstOrDefaultAsync(x => x.WorkspaceChatCallSessionId == sessionId && x.ConnectionId == targetConnectionId && x.LeftAtUtc == null && x.AdmissionStatus == "admitted")
            ?? throw new HubException("The participant is unavailable.");
        var participantKey = CallParticipantKey(groupId, targetConnectionId);
        var oldRoom = CallRoomByParticipant.GetValueOrDefault(participantKey, participant.RoomName);
        if (string.Equals(oldRoom, room, StringComparison.OrdinalIgnoreCase)) return;
        await Clients.Group(CallRoomName(groupId, oldRoom)).SendAsync("CallParticipantLeft", new { groupId, connectionId = targetConnectionId, movedToRoom = room });
        await Groups.RemoveFromGroupAsync(targetConnectionId, CallRoomName(groupId, oldRoom));
        participant.RoomName = room; CallRoomByParticipant[participantKey] = room; await db.SaveChangesAsync();
        var existingIds = CallConnectionsByGroup.TryGetValue(groupId, out var connections) ? connections.Keys.Where(id => id != targetConnectionId).ToArray() : [];
        var existingParticipants = await db.WorkspaceChatCallParticipants.AsNoTracking().Include(x => x.User)
            .Where(x => x.WorkspaceChatCallSessionId == sessionId && existingIds.Contains(x.ConnectionId) && x.LeftAtUtc == null && x.AdmissionStatus == "admitted" && x.RoomName == room)
            .Select(x => new WorkspaceCallParticipantInfo(x.ConnectionId, x.UserId, x.User.DisplayName, x.IsCoHost, x.RoomName)).ToListAsync();
        await Groups.AddToGroupAsync(targetConnectionId, CallRoomName(groupId, room));
        await Clients.Client(targetConnectionId).SendAsync("BreakoutAssignment", new { groupId, roomName = room, existingParticipants });
        await Clients.GroupExcept(CallRoomName(groupId, room), [targetConnectionId]).SendAsync("CallParticipantJoined", new { groupId, connectionId = targetConnectionId, userId = participant.UserId, name = participant.User.DisplayName, isCoHost = participant.IsCoHost, roomName = room });
        await Clients.Group(CallRoomName(groupId, "main")).SendAsync("BreakoutParticipantMoved", new { groupId, connectionId = targetConnectionId, userId = participant.UserId, name = participant.User.DisplayName, isCoHost = participant.IsCoHost, roomName = room });
    }

    public Task SendCallOffer(int groupId, string targetConnectionId, string sdp) =>
        RelayCallSignal(groupId, targetConnectionId, "CallOffer", new { groupId, fromConnectionId = Context.ConnectionId, sdp });

    public Task SendCallAnswer(int groupId, string targetConnectionId, string sdp) =>
        RelayCallSignal(groupId, targetConnectionId, "CallAnswer", new { groupId, fromConnectionId = Context.ConnectionId, sdp });

    public Task SendIceCandidate(int groupId, string targetConnectionId, string candidate, string? sdpMid, int? sdpMLineIndex) =>
        RelayCallSignal(groupId, targetConnectionId, "IceCandidate", new { groupId, fromConnectionId = Context.ConnectionId, candidate, sdpMid, sdpMLineIndex });

    public async Task SendCallControl(int groupId, string action, bool enabled)
    {
        if (!CallConnectionsByGroup.TryGetValue(groupId, out var connections) || !connections.ContainsKey(Context.ConnectionId))
            throw new HubException("Join the call before using meeting controls.");
        var userIdValue = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? Context.User?.FindFirstValue("sub");
        if (!long.TryParse(userIdValue, out var userId)) return;
        var name = await db.TenantUsers.AsNoTracking().Where(x => x.UserId == userId).Select(x => x.DisplayName).FirstOrDefaultAsync();
        await Clients.Group(CallRoomName(groupId, CurrentCallRoom(groupId))).SendAsync("CallControlChanged", new { groupId, userId, name, action, enabled });
    }

    public async Task SendLiveCaption(int groupId, string text, string language)
    {
        EnsureCallParticipant(groupId);
        text = text?.Trim() ?? string.Empty;
        if (text.Length is < 1 or > 500) throw new HubException("Live captions must contain between 1 and 500 characters.");
        var userIdValue = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? Context.User?.FindFirstValue("sub");
        if (!long.TryParse(userIdValue, out var userId)) throw new HubException("Invalid user session.");
        var name = await db.TenantUsers.AsNoTracking().Where(x => x.UserId == userId).Select(x => x.DisplayName).FirstAsync();
        var normalizedLanguage = string.IsNullOrWhiteSpace(language) || language.Length > 16 ? "auto" : language;
        await Clients.OthersInGroup(CallRoomName(groupId, CurrentCallRoom(groupId))).SendAsync("LiveCaption", new { groupId, userId, name, text, language = normalizedLanguage });
    }

    public async Task<WorkspaceCallMergeResult> MergeCalls(int primaryGroupId, int secondaryGroupId)
    {
        if (primaryGroupId == secondaryGroupId) throw new HubException("Choose two different calls to merge.");
        await CallMergeLock.WaitAsync();
        try
        {
            await RequireModerator(primaryGroupId); await RequireModerator(secondaryGroupId);
            if (!CallSessionByGroup.TryGetValue(primaryGroupId, out var primarySessionId) || !CallSessionByGroup.TryGetValue(secondaryGroupId, out var secondarySessionId) ||
                !CallConnectionsByGroup.TryGetValue(primaryGroupId, out var primaryConnections) || !CallConnectionsByGroup.TryGetValue(secondaryGroupId, out var secondaryConnections))
                throw new HubException("Both calls must still be active.");
            if (WaitingConnectionsByGroup.TryGetValue(secondaryGroupId, out var waiting) && !waiting.IsEmpty)
                throw new HubException("Admit or decline everyone in the second waiting room before merging calls.");

            var primarySession = await db.WorkspaceChatCallSessions.FirstAsync(x => x.WorkspaceChatCallSessionId == primarySessionId);
            var secondarySession = await db.WorkspaceChatCallSessions.FirstAsync(x => x.WorkspaceChatCallSessionId == secondarySessionId);
            var primaryGroupName = await db.OrganizationGroups.AsNoTracking().Where(x => x.OrganizationGroupId == primaryGroupId).Select(x => x.Name).FirstAsync();
            var secondaryParticipants = await db.WorkspaceChatCallParticipants.Include(x => x.User)
                .Where(x => x.WorkspaceChatCallSessionId == secondarySessionId && x.LeftAtUtc == null && x.AdmissionStatus == "admitted").ToListAsync();
            var primaryConnectionIds = primaryConnections.Keys.ToHashSet(StringComparer.Ordinal);
            foreach (var participant in secondaryParticipants)
            {
                var oldRoom = CallRoomByParticipant.GetValueOrDefault(CallParticipantKey(secondaryGroupId, participant.ConnectionId), participant.RoomName);
                await Groups.RemoveFromGroupAsync(participant.ConnectionId, CallRoomName(secondaryGroupId, oldRoom));
                await Groups.AddToGroupAsync(participant.ConnectionId, CallRoomName(primaryGroupId, "main"));
                await Groups.RemoveFromGroupAsync(participant.ConnectionId, CallChatGroupName(secondaryGroupId));
                await Groups.AddToGroupAsync(participant.ConnectionId, CallChatGroupName(primaryGroupId));
                CallRoomByParticipant.TryRemove(CallParticipantKey(secondaryGroupId, participant.ConnectionId), out _);
                CallRoomByParticipant[CallParticipantKey(primaryGroupId, participant.ConnectionId)] = "main";
                primaryConnections[participant.ConnectionId] = 0; participant.LeftAtUtc = DateTime.UtcNow;
                if (primaryConnectionIds.Add(participant.ConnectionId)) db.WorkspaceChatCallParticipants.Add(new WorkspaceChatCallParticipant { WorkspaceChatCallSessionId = primarySessionId, UserId = participant.UserId, ConnectionId = participant.ConnectionId, IsCoHost = participant.IsCoHost, AdmissionStatus = "admitted", RoomName = "main", JoinedAtUtc = DateTime.UtcNow });
            }
            secondarySession.Status = "merged"; secondarySession.EndedAtUtc = DateTime.UtcNow; await StopExternalBroadcast(secondarySession); await db.SaveChangesAsync();
            CallConnectionsByGroup.TryRemove(secondaryGroupId, out _); CallSessionByGroup.TryRemove(secondaryGroupId, out _); CallAccessCodeByGroup.TryRemove(secondaryGroupId, out _); WaitingConnectionsByGroup.TryRemove(secondaryGroupId, out _);
            var allConnectionIds = primaryConnections.Keys.ToArray();
            var participants = await db.WorkspaceChatCallParticipants.AsNoTracking().Include(x => x.User)
                .Where(x => x.WorkspaceChatCallSessionId == primarySessionId && allConnectionIds.Contains(x.ConnectionId) && x.LeftAtUtc == null && x.AdmissionStatus == "admitted")
                .Select(x => new WorkspaceCallParticipantInfo(x.ConnectionId, x.UserId, x.User.DisplayName, x.IsCoHost, x.RoomName)).ToListAsync();
            var result = new WorkspaceCallMergeResult(primaryGroupId, secondaryGroupId, primaryGroupName, primarySession.CallType, primarySession.MeetingMode, participants);
            await Clients.Clients(allConnectionIds).SendAsync("CallMerged", result);
            return result;
        }
        finally { CallMergeLock.Release(); }
    }

    public Task SendWhiteboardStroke(int groupId, double fromX, double fromY, double toX, double toY, string color)
    {
        EnsureCallParticipant(groupId);
        return Clients.OthersInGroup(CallRoomName(groupId, CurrentCallRoom(groupId))).SendAsync("WhiteboardStroke", new { groupId, fromX, fromY, toX, toY, color = color?.Length <= 16 ? color : "#111827" });
    }

    public Task ClearWhiteboard(int groupId)
    {
        EnsureCallParticipant(groupId);
        return Clients.Group(CallRoomName(groupId, CurrentCallRoom(groupId))).SendAsync("WhiteboardCleared", new { groupId });
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        foreach (var groupId in ConnectionsByGroup.Keys) await RemovePresence(groupId);
        foreach (var groupId in WaitingConnectionsByGroup.Keys) await RemoveWaitingPresence(groupId, "disconnected");
        foreach (var groupId in CallConnectionsByGroup.Keys) await RemoveCallPresence(groupId);
        await base.OnDisconnectedAsync(exception);
    }

    private async Task RemovePresence(int groupId)
    {
        if (!ConnectionsByGroup.TryGetValue(groupId, out var connections) || !connections.TryRemove(Context.ConnectionId, out _)) return;
        if (connections.IsEmpty) ConnectionsByGroup.TryRemove(groupId, out _);
        await Clients.Group(GroupName(groupId)).SendAsync("PresenceChanged", new { groupId, onlineCount = connections.Count });
    }

    private static string CallRoomName(int groupId, string roomName) => $"workspace-call:{groupId}:{roomName.ToLowerInvariant()}";
    private static string CallChatGroupName(int groupId) => $"workspace-call-chat:{groupId}";
    private static string CallParticipantKey(int groupId, string connectionId) => $"{groupId}:{connectionId}";
    private string CurrentCallRoom(int groupId) => CallRoomByParticipant.GetValueOrDefault(CallParticipantKey(groupId, Context.ConnectionId), "main");

    private Task RelayCallSignal(int groupId, string targetConnectionId, string eventName, object payload)
    {
        if (!CallConnectionsByGroup.TryGetValue(groupId, out var connections) ||
            !connections.ContainsKey(Context.ConnectionId) || !connections.ContainsKey(targetConnectionId) ||
            !string.Equals(CurrentCallRoom(groupId), CallRoomByParticipant.GetValueOrDefault(CallParticipantKey(groupId, targetConnectionId), "main"), StringComparison.OrdinalIgnoreCase))
            throw new HubException("The call participant is unavailable.");
        return Clients.Client(targetConnectionId).SendAsync(eventName, payload);
    }

    private void EnsureCallParticipant(int groupId)
    {
        if (!CallConnectionsByGroup.TryGetValue(groupId, out var connections) || !connections.ContainsKey(Context.ConnectionId))
            throw new HubException("Join the call before using the whiteboard.");
    }

    private static string HashAccessCode(string value) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));

    private static bool IsValidBase64(string? value, int minimumBytes, int maximumBytes)
    {
        if (string.IsNullOrWhiteSpace(value)) return false;
        try { var bytes = Convert.FromBase64String(value); return bytes.Length >= minimumBytes && bytes.Length <= maximumBytes; }
        catch (FormatException) { return false; }
    }

    private async Task RequireModerator(int groupId)
    {
        if (!CallSessionByGroup.TryGetValue(groupId, out var sessionId)) throw new HubException("The call is unavailable.");
        var userIdValue = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? Context.User?.FindFirstValue("sub");
        if (!long.TryParse(userIdValue, out var userId)) throw new HubException("Invalid user session.");
        var session = await db.WorkspaceChatCallSessions.AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatCallSessionId == sessionId);
        var participant = await db.WorkspaceChatCallParticipants.AsNoTracking().FirstOrDefaultAsync(x =>
            x.WorkspaceChatCallSessionId == sessionId && x.ConnectionId == Context.ConnectionId &&
            x.LeftAtUtc == null && x.AdmissionStatus == "admitted");
        if (session is null || participant is null || (session.HostUserId != userId && !participant.IsCoHost))
            throw new HubException("Only the host or a co-host can manage participants.");
    }

    private async Task RemoveWaitingPresence(int groupId, string status)
    {
        if (!WaitingConnectionsByGroup.TryGetValue(groupId, out var waiting) || !waiting.TryRemove(Context.ConnectionId, out _)) return;
        if (waiting.IsEmpty) WaitingConnectionsByGroup.TryRemove(groupId, out _);
        var sessionId = CallSessionByGroup.GetValueOrDefault(groupId);
        var participant = await db.WorkspaceChatCallParticipants.FirstOrDefaultAsync(x => x.WorkspaceChatCallSessionId == sessionId && x.ConnectionId == Context.ConnectionId && x.LeftAtUtc == null && x.AdmissionStatus == "waiting");
        if (participant is not null) { participant.AdmissionStatus = status; participant.LeftAtUtc = DateTime.UtcNow; await db.SaveChangesAsync(); }
        await Clients.Group(CallRoomName(groupId, "main")).SendAsync("WaitingParticipantLeft", new { groupId, connectionId = Context.ConnectionId });
    }

    private async Task RemoveCallPresence(int groupId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, CallChatGroupName(groupId));
        if (!CallConnectionsByGroup.TryGetValue(groupId, out var connections) || !connections.TryRemove(Context.ConnectionId, out _)) return;
        var participantKey = CallParticipantKey(groupId, Context.ConnectionId);
        var roomName = CallRoomByParticipant.GetValueOrDefault(participantKey, "main");
        CallRoomByParticipant.TryRemove(participantKey, out _);
        var sessionForGroup = CallSessionByGroup.GetValueOrDefault(groupId);
        var participant = await db.WorkspaceChatCallParticipants.FirstOrDefaultAsync(x => x.WorkspaceChatCallSessionId == sessionForGroup && x.ConnectionId == Context.ConnectionId && x.LeftAtUtc == null);
        if (participant is not null) { participant.LeftAtUtc = DateTime.UtcNow; await db.SaveChangesAsync(); }
        if (connections.IsEmpty)
        {
            CallConnectionsByGroup.TryRemove(groupId, out _);
            if (CallSessionByGroup.TryRemove(groupId, out var sessionId))
            {
                var session = await db.WorkspaceChatCallSessions.FirstOrDefaultAsync(x => x.WorkspaceChatCallSessionId == sessionId);
                if (session is not null) { await StopExternalBroadcast(session); session.Status = "ended"; session.EndedAtUtc = DateTime.UtcNow; await db.SaveChangesAsync(); }
                if (WaitingConnectionsByGroup.TryRemove(groupId, out var waiting))
                {
                    var waitingIds = waiting.Keys.ToArray();
                    var waitingParticipants = await db.WorkspaceChatCallParticipants.Where(x => x.WorkspaceChatCallSessionId == sessionId && waitingIds.Contains(x.ConnectionId) && x.LeftAtUtc == null).ToListAsync();
                    foreach (var waitingParticipant in waitingParticipants) { waitingParticipant.AdmissionStatus = "rejected"; waitingParticipant.LeftAtUtc = DateTime.UtcNow; }
                    await db.SaveChangesAsync();
                    foreach (var waitingId in waitingIds) await Clients.Client(waitingId).SendAsync("CallAdmissionChanged", new { groupId, admitted = false, rejected = true, error = "The meeting has ended." });
                }
            }
            CallAccessCodeByGroup.TryRemove(groupId, out _);
        }
        else if (CallSessionByGroup.TryGetValue(groupId, out var activeSessionId))
        {
            var hasModerator = await db.WorkspaceChatCallParticipants.AnyAsync(x => x.WorkspaceChatCallSessionId == activeSessionId && x.LeftAtUtc == null && x.AdmissionStatus == "admitted" && x.IsCoHost);
            if (!hasModerator)
            {
                var nextModerator = await db.WorkspaceChatCallParticipants.Include(x => x.User).FirstOrDefaultAsync(x => x.WorkspaceChatCallSessionId == activeSessionId && x.LeftAtUtc == null && x.AdmissionStatus == "admitted");
                if (nextModerator is not null)
                {
                    nextModerator.IsCoHost = true; await db.SaveChangesAsync();
                    await Clients.Group(CallRoomName(groupId, "main")).SendAsync("CoHostChanged", new { groupId, connectionId = nextModerator.ConnectionId, userId = nextModerator.UserId, name = nextModerator.User.DisplayName, isCoHost = true, roomName = nextModerator.RoomName });
                }
            }
        }
        await Clients.Group(CallRoomName(groupId, roomName)).SendAsync("CallParticipantLeft", new { groupId, connectionId = Context.ConnectionId });
    }

    private async Task StopExternalBroadcast(WorkspaceChatCallSession session)
    {
        if (session.LiveStreamStatus is not ("starting" or "live") || string.IsNullOrWhiteSpace(session.LiveStreamProviderId)) return;
        try { await meetingGateway.StopLiveStreamAsync(session.LiveStreamProviderId); session.LiveStreamStatus = "stopped"; }
        catch (Exception ex) when (ex is HttpRequestException or InvalidOperationException) { session.LiveStreamStatus = "failed"; }
    }
}
