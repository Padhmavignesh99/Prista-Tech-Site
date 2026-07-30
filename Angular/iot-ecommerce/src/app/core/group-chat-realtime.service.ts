import { Injectable, inject } from '@angular/core';
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel
} from '@microsoft/signalr';
import { Observable, Subject } from 'rxjs';
import { appConfigValues } from './config';
import { AuthService } from './auth.service';
import { GroupChatMessageItem } from './models';
import { mapGroupChatMessage } from './api.mappers';

@Injectable({ providedIn: 'root' })
export class GroupChatRealtimeService {
  private readonly auth = inject(AuthService);
  private readonly incomingSubject = new Subject<GroupChatMessageItem>();
  private readonly deletedSubject = new Subject<{ groupId: number; messageId: number }>();
  private readonly onlineUsersSubject = new Subject<number[]>();
  private readonly incomingCallSubject = new Subject<GroupCallEvent>();
  private readonly callStatusSubject = new Subject<GroupCallEvent>();
  private readonly callAcceptedSubject = new Subject<GroupCallEvent>();
  private readonly callRejectedSubject = new Subject<GroupCallEvent>();
  private readonly callEndedSubject = new Subject<GroupCallEvent>();
  private readonly callSignalSubject = new Subject<GroupCallSignalEvent>();
  private readonly callControlSubject = new Subject<GroupCallControlEvent>();
  private connection: HubConnection | null = null;
  private joinedGroupId = 0;

  readonly incomingMessages$: Observable<GroupChatMessageItem> = this.incomingSubject.asObservable();
  readonly deletedMessages$: Observable<{ groupId: number; messageId: number }> = this.deletedSubject.asObservable();
  readonly onlineUsers$: Observable<number[]> = this.onlineUsersSubject.asObservable();
  readonly incomingCalls$: Observable<GroupCallEvent> = this.incomingCallSubject.asObservable();
  readonly callStatuses$: Observable<GroupCallEvent> = this.callStatusSubject.asObservable();
  readonly callAccepted$: Observable<GroupCallEvent> = this.callAcceptedSubject.asObservable();
  readonly callRejected$: Observable<GroupCallEvent> = this.callRejectedSubject.asObservable();
  readonly callEnded$: Observable<GroupCallEvent> = this.callEndedSubject.asObservable();
  readonly callSignals$: Observable<GroupCallSignalEvent> = this.callSignalSubject.asObservable();
  readonly callControls$: Observable<GroupCallControlEvent> = this.callControlSubject.asObservable();

  async connect(groupId: number): Promise<void> {
    if (!groupId) return;
    if (this.connection?.state === HubConnectionState.Connected && this.joinedGroupId === groupId) {
      return;
    }

    await this.disconnect();

    this.connection = new HubConnectionBuilder()
      .withUrl(`${appConfigValues.apiBaseUrl}/organization/chat-hub`, {
        accessTokenFactory: () => this.auth.getToken() || ''
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    this.connection.on('GroupMessageReceived', (message: unknown) => {
      this.incomingSubject.next(mapGroupChatMessage(message));
    });
    this.connection.on('GroupMessageDeleted', (groupId: unknown, messageId: unknown) => {
      this.deletedSubject.next({ groupId: Number(groupId), messageId: Number(messageId) });
    });
    this.connection.on('GroupOnlineUsersChanged', (userIds: unknown) => {
      this.onlineUsersSubject.next(this.toNumberArray(userIds));
    });
    this.connection.on('IncomingGroupCall', (payload: unknown) => {
      this.incomingCallSubject.next(this.toGroupCallEvent(payload));
    });
    this.connection.on('CallerGroupCallStatus', (payload: unknown) => {
      this.callStatusSubject.next(this.toGroupCallEvent(payload));
    });
    this.connection.on('GroupCallAccepted', (payload: unknown) => {
      this.callAcceptedSubject.next(this.toGroupCallEvent(payload));
    });
    this.connection.on('GroupCallRejected', (payload: unknown) => {
      this.callRejectedSubject.next(this.toGroupCallEvent(payload));
    });
    this.connection.on('GroupCallEnded', (payload: unknown) => {
      this.callEndedSubject.next(this.toGroupCallEvent(payload));
    });
    this.connection.on('GroupCallSignal', (payload: unknown) => {
      this.callSignalSubject.next(this.toGroupCallSignalEvent(payload));
    });
    this.connection.on('GroupCallControl', (payload: unknown) => {
      this.callControlSubject.next(this.toGroupCallControlEvent(payload));
    });
    this.connection.onreconnected(() => {
      void this.joinGroup(groupId);
    });

    await this.connection.start();
    await this.joinGroup(groupId);
  }

  async disconnect(): Promise<void> {
    const connection = this.connection;
    if (!connection) return;

    const groupId = this.joinedGroupId;
    this.joinedGroupId = 0;
    this.connection = null;

    try {
      if (groupId > 0 && connection.state === HubConnectionState.Connected) {
        await connection.invoke('LeaveGroup', groupId);
      }
    } catch {
      // The connection may already be closing; stopping it is enough.
    }

    connection.off('GroupMessageReceived');
    connection.off('GroupMessageDeleted');
    connection.off('GroupOnlineUsersChanged');
    connection.off('IncomingGroupCall');
    connection.off('CallerGroupCallStatus');
    connection.off('GroupCallAccepted');
    connection.off('GroupCallRejected');
    connection.off('GroupCallEnded');
    connection.off('GroupCallSignal');
    connection.off('GroupCallControl');
    await connection.stop();
  }

  async requestCall(groupId: number, targetUserId: number, callType: 'audio' | 'video'): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      await this.connect(groupId);
    }
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke('RequestCall', groupId, targetUserId, callType);
  }

  async startGroupCall(groupId: number, callType: 'audio' | 'video'): Promise<GroupCallEvent> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      await this.connect(groupId);
    }
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      throw new Error('The group call service is not connected.');
    }
    const payload = await this.connection.invoke<unknown>('StartGroupCall', groupId, callType);
    return this.toGroupCallEvent(payload);
  }

  async joinGroupCall(callId: number, groupId: number): Promise<GroupCallEvent> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      await this.connect(groupId);
    }
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      throw new Error('The group call service is not connected.');
    }
    const payload = await this.connection.invoke<unknown>('JoinGroupCall', callId, groupId);
    return this.toGroupCallEvent(payload);
  }

  async cancelGroupCall(callId: number, groupId: number): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      await this.connect(groupId);
    }
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke('CancelGroupCall', callId, groupId);
  }

  async acceptCall(call: GroupCallEvent): Promise<void> {
    await this.invokeCallMethod('AcceptCall', call.callId, call.groupId, call.callerUserId, call.callType);
  }

  async rejectCall(call: GroupCallEvent): Promise<void> {
    await this.invokeCallMethod('RejectCall', call.callId, call.groupId, call.callerUserId, call.callType);
  }

  async endCall(callId: number, groupId: number, peerUserId: number, callType: 'audio' | 'video'): Promise<void> {
    await this.invokeCallMethod('EndCall', callId, groupId, peerUserId, callType);
  }

  async sendCallControl(call: GroupCallEvent, targetUserId: number, controlType: GroupCallControlType, enabled: boolean): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) await this.connect(call.groupId);
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke('SendCallControl', call.callId, call.groupId, targetUserId, call.callType, controlType, enabled);
  }

  async sendCallSignal(callId: number, groupId: number, targetUserId: number, callType: 'audio' | 'video', signalType: GroupCallSignalType, data: unknown): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      await this.connect(groupId);
    }
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke('SendCallSignal', callId, groupId, targetUserId, callType, signalType, JSON.stringify(data));
  }

  private async joinGroup(groupId: number): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke('JoinGroup', groupId);
    this.joinedGroupId = groupId;
    const onlineUsers = await this.connection.invoke<unknown>('GetOnlineUsers', groupId);
    this.onlineUsersSubject.next(this.toNumberArray(onlineUsers));
  }

  private toNumberArray(value: unknown): number[] {
    if (!Array.isArray(value)) return [];
    return value.map((item) => Number(item)).filter((item) => Number.isFinite(item) && item > 0);
  }

  private toGroupCallEvent(value: unknown): GroupCallEvent {
    const obj = value && typeof value === 'object' ? value as Record<string, unknown> : {};
    const readString = (key: string, fallback = '') => typeof obj[key] === 'string' ? obj[key] as string : fallback;
    const readNumber = (key: string) => {
      const parsed = Number(obj[key]);
      return Number.isFinite(parsed) ? parsed : 0;
    };
    return {
      callId: readNumber('callId'),
      groupId: readNumber('groupId'),
      groupName: readString('groupName'),
      callType: readString('callType') === 'video' ? 'video' : 'audio',
      callerUserId: readNumber('callerUserId'),
      callerName: readString('callerName', 'Member'),
      targetUserId: readNumber('targetUserId'),
      targetName: readString('targetName', 'Member'),
      isOnline: obj['isOnline'] === true,
      status: readString('status', 'ringing'),
      createdAtUtc: readString('createdAtUtc')
    };
  }

  private async invokeCallMethod(method: string, callId: number, groupId: number, targetUserId: number, callType: 'audio' | 'video'): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      await this.connect(groupId);
    }
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke(method, callId, groupId, targetUserId, callType);
  }

  private toGroupCallSignalEvent(value: unknown): GroupCallSignalEvent {
    const obj = value && typeof value === 'object' ? value as Record<string, unknown> : {};
    const readString = (key: string, fallback = '') => typeof obj[key] === 'string' ? obj[key] as string : fallback;
    const readNumber = (key: string) => {
      const parsed = Number(obj[key]);
      return Number.isFinite(parsed) ? parsed : 0;
    };
    const signalType = readString('signalType');
    const data = readString('data');
    return {
      callId: readNumber('callId'),
      groupId: readNumber('groupId'),
      callType: readString('callType') === 'video' ? 'video' : 'audio',
      signalType: signalType === 'answer' || signalType === 'ice' ? signalType : 'offer',
      fromUserId: readNumber('fromUserId'),
      targetUserId: readNumber('targetUserId'),
      data
    };
  }

  private toGroupCallControlEvent(value: unknown): GroupCallControlEvent {
    const obj = value && typeof value === 'object' ? value as Record<string, unknown> : {};
    return {
      callId: Number(obj['callId']) || 0,
      groupId: Number(obj['groupId']) || 0,
      fromUserId: Number(obj['fromUserId']) || 0,
      targetUserId: Number(obj['targetUserId']) || 0,
      controlType: String(obj['controlType'] || '') as GroupCallControlType,
      enabled: obj['enabled'] === true
    };
  }
}

export type GroupCallSignalType = 'offer' | 'answer' | 'ice';

export interface GroupCallEvent {
  callId: number;
  groupId: number;
  groupName: string;
  callType: 'audio' | 'video';
  callerUserId: number;
  callerName: string;
  targetUserId: number;
  targetName: string;
  isOnline: boolean;
  status: string;
  createdAtUtc: string;
}

export type GroupCallControlType = 'muted' | 'camera' | 'sharing' | 'hold' | 'hand' | 'low-bandwidth';

export interface GroupCallControlEvent {
  callId: number;
  groupId: number;
  fromUserId: number;
  targetUserId: number;
  controlType: GroupCallControlType;
  enabled: boolean;
}

export interface GroupCallSignalEvent {
  callId: number;
  groupId: number;
  callType: 'audio' | 'video';
  signalType: GroupCallSignalType;
  fromUserId: number;
  targetUserId: number;
  data: string;
}
