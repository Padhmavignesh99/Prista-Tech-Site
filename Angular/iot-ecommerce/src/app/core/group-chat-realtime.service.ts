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
    await connection.stop();
  }

  async requestCall(groupId: number, targetUserId: number, callType: 'audio' | 'video'): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      await this.connect(groupId);
    }
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke('RequestCall', groupId, targetUserId, callType);
  }

  async acceptCall(call: GroupCallEvent): Promise<void> {
    await this.invokeCallMethod('AcceptCall', call.groupId, call.callerUserId, call.callType);
  }

  async rejectCall(call: GroupCallEvent): Promise<void> {
    await this.invokeCallMethod('RejectCall', call.groupId, call.callerUserId, call.callType);
  }

  async endCall(groupId: number, peerUserId: number, callType: 'audio' | 'video'): Promise<void> {
    await this.invokeCallMethod('EndCall', groupId, peerUserId, callType);
  }

  async sendCallSignal(groupId: number, targetUserId: number, callType: 'audio' | 'video', signalType: GroupCallSignalType, data: unknown): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      await this.connect(groupId);
    }
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke('SendCallSignal', groupId, targetUserId, callType, signalType, JSON.stringify(data));
  }

  private async joinGroup(groupId: number): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke('JoinGroup', groupId);
    this.joinedGroupId = groupId;
    const onlineUsers = await this.connection.invoke<unknown>('GetOnlineUsers');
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
      groupId: readNumber('groupId'),
      groupName: readString('groupName'),
      callType: readString('callType') === 'video' ? 'video' : 'audio',
      callerUserId: readNumber('callerUserId'),
      callerName: readString('callerName', 'Member'),
      targetUserId: readNumber('targetUserId'),
      targetName: readString('targetName', 'Member'),
      isOnline: obj['isOnline'] === true,
      createdAtUtc: readString('createdAtUtc')
    };
  }

  private async invokeCallMethod(method: string, groupId: number, targetUserId: number, callType: 'audio' | 'video'): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) {
      await this.connect(groupId);
    }
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke(method, groupId, targetUserId, callType);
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
      groupId: readNumber('groupId'),
      callType: readString('callType') === 'video' ? 'video' : 'audio',
      signalType: signalType === 'answer' || signalType === 'ice' ? signalType : 'offer',
      fromUserId: readNumber('fromUserId'),
      targetUserId: readNumber('targetUserId'),
      data
    };
  }
}

export type GroupCallSignalType = 'offer' | 'answer' | 'ice';

export interface GroupCallEvent {
  groupId: number;
  groupName: string;
  callType: 'audio' | 'video';
  callerUserId: number;
  callerName: string;
  targetUserId: number;
  targetName: string;
  isOnline: boolean;
  createdAtUtc: string;
}

export interface GroupCallSignalEvent {
  groupId: number;
  callType: 'audio' | 'video';
  signalType: GroupCallSignalType;
  fromUserId: number;
  targetUserId: number;
  data: string;
}
