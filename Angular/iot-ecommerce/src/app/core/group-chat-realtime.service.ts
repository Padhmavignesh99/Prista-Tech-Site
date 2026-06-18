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
  private connection: HubConnection | null = null;
  private joinedGroupId = 0;

  readonly incomingMessages$: Observable<GroupChatMessageItem> = this.incomingSubject.asObservable();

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
    await connection.stop();
  }

  private async joinGroup(groupId: number): Promise<void> {
    if (!this.connection || this.connection.state !== HubConnectionState.Connected) return;
    await this.connection.invoke('JoinGroup', groupId);
    this.joinedGroupId = groupId;
  }
}
