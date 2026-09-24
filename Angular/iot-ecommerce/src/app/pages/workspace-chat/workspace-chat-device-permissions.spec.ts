import { WorkspaceChatDevicePermissionStore } from './workspace-chat-device-permissions';

class MemoryStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

describe('WorkspaceChatDevicePermissionStore', () => {
  it('remembers grants for the same user', () => {
    const storage = new MemoryStorage();
    new WorkspaceChatDevicePermissionStore(() => 42, storage).grant('microphone', 'camera', 'files');
    const restored = new WorkspaceChatDevicePermissionStore(() => 42, storage);
    expect(restored.has('microphone')).toBe(true);
    expect(restored.has('camera')).toBe(true);
    expect(restored.has('files')).toBe(true);
  });

  it('does not share grants between users on the same device', () => {
    const storage = new MemoryStorage();
    new WorkspaceChatDevicePermissionStore(() => 42, storage).grant('microphone');
    expect(new WorkspaceChatDevicePermissionStore(() => 84, storage).has('microphone')).toBe(false);
  });

  it('recovers safely from malformed stored data', () => {
    const storage = new MemoryStorage();
    storage.setItem('workspace-chat-device-permissions:v1:user:42', 'not-json');
    expect(new WorkspaceChatDevicePermissionStore(() => 42, storage).has('camera')).toBe(false);
  });
});
