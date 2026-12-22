import { Injectable, inject } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import { Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { appConfigValues } from './config';
import { WorkspaceChatMessage } from './models';

export interface WorkspaceCallParticipantInfo {
  connectionId: string;
  userId: number;
  name: string;
  isCoHost: boolean;
  roomName: string;
}

export interface WorkspaceCallJoinResult {
  relay?: RTCIceServer;
  admitted: boolean;
  waiting: boolean;
  isModerator: boolean;
  accessCode?: string;
  error?: string;
  existingParticipants: WorkspaceCallParticipantInfo[];
  meetingMode: 'meeting' | 'webinar';
}

export interface WorkspaceCallMergeResult {
  primaryGroupId: number;
  secondaryGroupId: number;
  primaryGroupName: string;
  callType: 'audio' | 'video';
  meetingMode: 'meeting' | 'webinar';
  participants: WorkspaceCallParticipantInfo[];
}

export interface WorkspaceInCallMessage {
  groupId: number;
  senderUserId: number;
  senderName: string;
  body: string;
  sentAtUtc: string;
  encryptionEpochId?: number;
  encryptedPayload?: string;
  encryptionNonce?: string;
  encryptedPayloadVersion?: number;
}

export interface WorkspaceInCallMessageRequest {
  body: string;
  encryptionEpochId?: number;
  encryptedPayload?: string;
  encryptionNonce?: string;
  encryptedPayloadVersion?: number;
}

@Injectable({ providedIn: 'root' })
export class WorkspaceChatRealtimeService {
  private readonly auth = inject(AuthService);
  private connection?: HubConnection;
  private connectionStart?: Promise<void>;
  private readonly joinedGroupIds = new Set<number>();
  private readonly confirmedGroupIds = new Set<number>();

  readonly messageCreated = new Subject<WorkspaceChatMessage>();
  readonly messageUpdated = new Subject<WorkspaceChatMessage>();
  readonly messageDeleted = new Subject<number>();
  readonly messageRead = new Subject<{ messageId: number; readCount: number }>();
  readonly presenceChanged = new Subject<{ groupId: number; onlineCount: number }>();
  readonly userTyping = new Subject<{ groupId: number; userId: number; name: string; isTyping: boolean }>();
  readonly callParticipantJoined = new Subject<WorkspaceCallParticipantInfo & { groupId: number }>();
  readonly callParticipantLeft = new Subject<{ groupId: number; connectionId: string; movedToRoom?: string }>();
  readonly waitingParticipant = new Subject<WorkspaceCallParticipantInfo & { groupId: number }>();
  readonly waitingParticipantLeft = new Subject<{ groupId: number; connectionId: string }>();
  readonly callAdmissionChanged = new Subject<{ groupId: number; relay?: RTCIceServer; admitted: boolean; rejected?: boolean; isModerator?: boolean; error?: string; existingParticipants?: WorkspaceCallParticipantInfo[] }>();
  readonly coHostChanged = new Subject<WorkspaceCallParticipantInfo & { groupId: number }>();
  readonly breakoutRoomsChanged = new Subject<{ groupId: number; rooms: string[] }>();
  readonly breakoutAssignment = new Subject<{ groupId: number; roomName: string; existingParticipants: WorkspaceCallParticipantInfo[] }>();
  readonly breakoutParticipantMoved = new Subject<WorkspaceCallParticipantInfo & { groupId: number }>();
  readonly callOffer = new Subject<{ groupId: number; fromConnectionId: string; sdp: string }>();
  readonly callAnswer = new Subject<{ groupId: number; fromConnectionId: string; sdp: string }>();
  readonly iceCandidate = new Subject<{ groupId: number; fromConnectionId: string; candidate: string; sdpMid?: string; sdpMLineIndex?: number }>();
  readonly messagesChanged = new Subject<number>();
  readonly callControlChanged = new Subject<{ groupId: number; userId: number; name: string; action: string; enabled: boolean }>();
  readonly whiteboardStroke = new Subject<{ groupId: number; fromX: number; fromY: number; toX: number; toY: number; color: string }>();
  readonly whiteboardCleared = new Subject<number>();
  readonly liveCaption = new Subject<{ groupId: number; userId: number; name: string; text: string; language: string }>();
  readonly callMerged = new Subject<WorkspaceCallMergeResult>();
  readonly inCallMessage = new Subject<WorkspaceInCallMessage>();
  readonly scheduledCallExpired = new Subject<{ groupId: number }>();
  readonly groupReconnected = new Subject<number>();
  readonly groupMembershipChanged = new Subject<{ groupId: number; userId?: number; action: string; requiresKeyRotation?: boolean }>();
  readonly encryptionEpochChanged = new Subject<{ groupId: number; epochId?: number; requiresKeyRotation?: boolean }>();
  readonly contactStatusChanged = new Subject<{ requestId: number; action: string; requesterUserId: number; recipientUserId: number; directGroupId?: number }>();

  async connect(): Promise<void> {
    if (this.connection?.state === HubConnectionState.Connected) return;
    if (this.connection?.state === HubConnectionState.Connecting && this.connectionStart) {
      await this.connectionStart;
      return;
    }
    if (this.connection?.state === HubConnectionState.Reconnecting) return;

    this.connection = new HubConnectionBuilder()
      .withUrl(`${appConfigValues.apiBaseUrl}/hubs/workspace-chat`, { accessTokenFactory: () => this.auth.getToken() ?? '' })
      .withAutomaticReconnect([0, 1500, 5000, 10000])
      .configureLogging(LogLevel.Warning)
      .build();

    this.connection.on('MessageCreated', raw => this.messageCreated.next(this.normalize(raw)));
    this.connection.on('MessageUpdated', raw => this.messageUpdated.next(this.normalize(raw)));
    this.connection.on('MessageDeleted', raw => this.messageDeleted.next(Number(raw?.messageId ?? 0)));
    this.connection.on('MessageRead', raw => this.messageRead.next({ messageId: Number(raw?.messageId ?? 0), readCount: Number(raw?.readCount ?? 0) }));
    this.connection.on('PresenceChanged', raw => this.presenceChanged.next({ groupId: Number(raw?.groupId), onlineCount: Number(raw?.onlineCount) }));
    this.connection.on('UserTyping', raw => this.userTyping.next({ groupId: Number(raw?.groupId), userId: Number(raw?.userId), name: String(raw?.name || 'Someone'), isTyping: Boolean(raw?.isTyping) }));
    this.connection.on('CallParticipantJoined', raw => this.callParticipantJoined.next(raw));
    this.connection.on('CallParticipantLeft', raw => this.callParticipantLeft.next(raw));
    this.connection.on('WaitingParticipant', raw => this.waitingParticipant.next(raw));
    this.connection.on('WaitingParticipantLeft', raw => this.waitingParticipantLeft.next(raw));
    this.connection.on('CallAdmissionChanged', raw => this.callAdmissionChanged.next(raw));
    this.connection.on('CoHostChanged', raw => this.coHostChanged.next(raw));
    this.connection.on('BreakoutRoomsChanged', raw => this.breakoutRoomsChanged.next({ groupId: Number(raw?.groupId), rooms: Array.isArray(raw?.rooms) ? raw.rooms.map(String) : [] }));
    this.connection.on('BreakoutAssignment', raw => this.breakoutAssignment.next(raw));
    this.connection.on('BreakoutParticipantMoved', raw => this.breakoutParticipantMoved.next(raw));
    this.connection.on('CallOffer', raw => this.callOffer.next(raw));
    this.connection.on('CallAnswer', raw => this.callAnswer.next(raw));
    this.connection.on('IceCandidate', raw => this.iceCandidate.next(raw));
    this.connection.on('MessagesChanged', raw => this.messagesChanged.next(Number(raw?.groupId ?? 0)));
    this.connection.on('CallControlChanged', raw => this.callControlChanged.next(raw));
    this.connection.on('WhiteboardStroke', raw => this.whiteboardStroke.next(raw));
    this.connection.on('WhiteboardCleared', raw => this.whiteboardCleared.next(Number(raw?.groupId ?? 0)));
    this.connection.on('LiveCaption', raw => this.liveCaption.next({ groupId: Number(raw?.groupId), userId: Number(raw?.userId), name: String(raw?.name || 'Participant'), text: String(raw?.text || ''), language: String(raw?.language || 'auto') }));
    this.connection.on('CallMerged', raw => this.callMerged.next({ primaryGroupId: Number(raw?.primaryGroupId), secondaryGroupId: Number(raw?.secondaryGroupId), primaryGroupName: String(raw?.primaryGroupName || 'Merged call'), callType: raw?.callType === 'video' ? 'video' : 'audio', meetingMode: raw?.meetingMode === 'webinar' ? 'webinar' : 'meeting', participants: Array.isArray(raw?.participants) ? raw.participants : [] }));
    this.connection.on('InCallMessage', raw => this.inCallMessage.next({
      groupId: Number(raw?.groupId), senderUserId: Number(raw?.senderUserId), senderName: String(raw?.senderName || 'Participant'),
      body: String(raw?.body || ''), sentAtUtc: String(raw?.sentAtUtc || new Date().toISOString()),
      encryptionEpochId: Number(raw?.encryptionEpochId) || undefined, encryptedPayload: raw?.encryptedPayload ? String(raw.encryptedPayload) : undefined,
      encryptionNonce: raw?.encryptionNonce ? String(raw.encryptionNonce) : undefined, encryptedPayloadVersion: Number(raw?.encryptedPayloadVersion) || undefined
    }));
    this.connection.on('ScheduledCallExpired', raw => this.scheduledCallExpired.next({ groupId: Number(raw?.groupId ?? 0) }));
    this.connection.on('GroupMembershipChanged', raw => this.groupMembershipChanged.next({ groupId: Number(raw?.groupId), userId: Number(raw?.userId) || undefined, action: String(raw?.action || ''), requiresKeyRotation: Boolean(raw?.requiresKeyRotation) }));
    this.connection.on('EncryptionEpochChanged', raw => this.encryptionEpochChanged.next({ groupId: Number(raw?.groupId), epochId: Number(raw?.epochId) || undefined, requiresKeyRotation: Boolean(raw?.requiresKeyRotation) }));
    this.connection.on('ContactStatusChanged', raw => this.contactStatusChanged.next({ requestId: Number(raw?.requestId), action: String(raw?.action || ''), requesterUserId: Number(raw?.requesterUserId), recipientUserId: Number(raw?.recipientUserId), directGroupId: Number(raw?.directGroupId) || undefined }));
    this.connection.onreconnecting(() => this.confirmedGroupIds.clear());
    this.connection.onreconnected(async () => {
      this.confirmedGroupIds.clear();
      for (const groupId of this.joinedGroupIds) {
        try {
          await this.connection?.invoke('JoinGroup', groupId);
          if (this.joinedGroupIds.has(groupId)) this.confirmedGroupIds.add(groupId);
          this.groupReconnected.next(groupId);
        } catch {
          // The HTTP history request remains the fallback if a group can no longer be joined.
        }
      }
    });
    this.connection.onclose(() => this.confirmedGroupIds.clear());
    const start = this.connection.start();
    this.connectionStart = start;
    try {
      await start;
    } finally {
      if (this.connectionStart === start) this.connectionStart = undefined;
    }
  }

  async joinGroup(groupId: number): Promise<void> {
    this.joinedGroupIds.add(groupId);
    await this.connect();
    if (this.connection?.state === HubConnectionState.Connected && this.joinedGroupIds.has(groupId)) {
      await this.connection.invoke('JoinGroup', groupId);
      if (this.joinedGroupIds.has(groupId)) this.confirmedGroupIds.add(groupId);
    }
  }

  async leaveGroup(groupId: number): Promise<void> {
    this.joinedGroupIds.delete(groupId);
    this.confirmedGroupIds.delete(groupId);
    if (this.connection?.state === HubConnectionState.Connected) await this.connection.invoke('LeaveGroup', groupId);
  }

  async sendTyping(groupId: number, isTyping: boolean): Promise<void> {
    if (this.connection?.state !== HubConnectionState.Connected || !this.confirmedGroupIds.has(groupId)) return;
    try {
      await this.connection.invoke('SendTyping', groupId, isTyping);
    } catch {
      // Typing indicators are best-effort. Avoid surfacing a stale group-membership race to the composer.
      this.confirmedGroupIds.delete(groupId);
    }
  }

  async joinCall(groupId: number, callType: 'audio' | 'video', accessCode?: string, enableWaitingRoom = true, meetingMode: 'meeting' | 'webinar' = 'meeting', scheduledCallMessageId?: number): Promise<WorkspaceCallJoinResult> {
    await this.connect();
    return this.connection?.state === HubConnectionState.Connected
      ? await this.connection.invoke<WorkspaceCallJoinResult>('JoinCall', groupId, callType, accessCode || null, enableWaitingRoom, meetingMode, scheduledCallMessageId || null)
      : { admitted: false, waiting: false, isModerator: false, error: 'Realtime connection is unavailable.', existingParticipants: [], meetingMode };
  }

  async leaveCall(groupId: number): Promise<void> {
    if (this.connection?.state === HubConnectionState.Connected) await this.connection.invoke('LeaveCall', groupId);
  }

  async admitWaitingParticipant(groupId: number, connectionId: string): Promise<void> {
    await this.connection?.invoke('AdmitWaitingParticipant', groupId, connectionId);
  }

  async rejectWaitingParticipant(groupId: number, connectionId: string): Promise<void> {
    await this.connection?.invoke('RejectWaitingParticipant', groupId, connectionId);
  }

  async setCoHost(groupId: number, connectionId: string, enabled: boolean): Promise<void> {
    await this.connection?.invoke('SetCoHost', groupId, connectionId, enabled);
  }

  async configureBreakoutRooms(groupId: number, rooms: string[]): Promise<string[]> {
    return await this.connection?.invoke<string[]>('ConfigureBreakoutRooms', groupId, rooms) || [];
  }

  async moveParticipantToBreakout(groupId: number, connectionId: string, roomName: string): Promise<void> {
    await this.connection?.invoke('MoveParticipantToBreakout', groupId, connectionId, roomName);
  }

  currentConnectionId(): string | null { return this.connection?.connectionId || null; }

  async sendCallOffer(groupId: number, targetConnectionId: string, sdp: string): Promise<void> {
    await this.connection?.invoke('SendCallOffer', groupId, targetConnectionId, sdp);
  }

  async sendCallAnswer(groupId: number, targetConnectionId: string, sdp: string): Promise<void> {
    await this.connection?.invoke('SendCallAnswer', groupId, targetConnectionId, sdp);
  }

  async sendIceCandidate(groupId: number, targetConnectionId: string, candidate: RTCIceCandidate): Promise<void> {
    await this.connection?.invoke('SendIceCandidate', groupId, targetConnectionId, candidate.candidate, candidate.sdpMid, candidate.sdpMLineIndex);
  }

  async sendCallControl(groupId: number, action: string, enabled: boolean): Promise<void> {
    await this.connection?.invoke('SendCallControl', groupId, action, enabled);
  }

  async sendInCallMessage(groupId: number, request: WorkspaceInCallMessageRequest): Promise<void> {
    await this.connection?.invoke('SendInCallMessage', groupId, request.body, request.encryptionEpochId, request.encryptedPayload, request.encryptionNonce, request.encryptedPayloadVersion || 0);
  }

  async sendWhiteboardStroke(groupId: number, fromX: number, fromY: number, toX: number, toY: number, color: string): Promise<void> {
    await this.connection?.invoke('SendWhiteboardStroke', groupId, fromX, fromY, toX, toY, color);
  }

  async clearWhiteboard(groupId: number): Promise<void> { await this.connection?.invoke('ClearWhiteboard', groupId); }

  async sendLiveCaption(groupId: number, text: string, language: string): Promise<void> { await this.connection?.invoke('SendLiveCaption', groupId, text, language); }

  async mergeCalls(primaryGroupId: number, secondaryGroupId: number): Promise<WorkspaceCallMergeResult> {
    return await this.connection!.invoke<WorkspaceCallMergeResult>('MergeCalls', primaryGroupId, secondaryGroupId);
  }

  async disconnect(): Promise<void> {
    await this.connection?.stop();
    this.connection = undefined;
    this.connectionStart = undefined;
    this.confirmedGroupIds.clear();
  }

  private normalize(raw: WorkspaceChatMessage): WorkspaceChatMessage {
    return { ...raw, isMine: Number(raw.senderUserId) === Number(this.auth.currentUserId()) };
  }
}
