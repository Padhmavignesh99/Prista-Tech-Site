import { HubConnection, HubConnectionState } from '@microsoft/signalr';
import { describe, expect, it, vi } from 'vitest';
import { WorkspaceChatRealtimeService } from './workspace-chat-realtime.service';

function createService(connection: Pick<HubConnection, 'state' | 'invoke'>): WorkspaceChatRealtimeService {
  const service = Object.create(WorkspaceChatRealtimeService.prototype) as WorkspaceChatRealtimeService;
  Object.defineProperties(service, {
    connection: { value: connection, writable: true },
    joinedGroupIds: { value: new Set<number>() },
    confirmedGroupIds: { value: new Set<number>() }
  });
  (service as any).connect = vi.fn().mockResolvedValue(undefined);
  return service;
}

describe('WorkspaceChatRealtimeService typing membership', () => {
  it('waits for an in-progress connection before allowing a group join to continue', async () => {
    let completeConnection!: () => void;
    const connectionPending = new Promise<void>(resolve => { completeConnection = resolve; });
    const service = Object.create(WorkspaceChatRealtimeService.prototype) as WorkspaceChatRealtimeService;
    Object.defineProperties(service, {
      connection: { value: { state: HubConnectionState.Connecting }, writable: true },
      connectionStart: { value: connectionPending, writable: true }
    });
    let connected = false;

    const connecting = service.connect().then(() => { connected = true; });
    await Promise.resolve();
    expect(connected).toBe(false);

    completeConnection();
    await connecting;
    expect(connected).toBe(true);
  });

  it('does not notify typing until joining the conversation has completed', async () => {
    let completeJoin!: () => void;
    const joinPending = new Promise<void>(resolve => { completeJoin = resolve; });
    const invoke = vi.fn((method: string) => method === 'JoinGroup' ? joinPending : Promise.resolve());
    const service = createService({ state: HubConnectionState.Connected, invoke } as Pick<HubConnection, 'state' | 'invoke'>);

    const joining = service.joinGroup(11);
    await Promise.resolve();
    await service.sendTyping(11, true);

    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith('JoinGroup', 11);

    completeJoin();
    await joining;
    await service.sendTyping(11, true);

    expect(invoke).toHaveBeenLastCalledWith('SendTyping', 11, true);
  });

  it('keeps a rejected typing notification from escaping to the composer', async () => {
    const invoke = vi.fn().mockRejectedValue(new Error('Join the conversation before typing.'));
    const service = createService({ state: HubConnectionState.Connected, invoke } as Pick<HubConnection, 'state' | 'invoke'>);
    (service as any).confirmedGroupIds.add(11);

    await expect(service.sendTyping(11, true)).resolves.toBeUndefined();
    expect((service as any).confirmedGroupIds.has(11)).toBe(false);
  });
});
