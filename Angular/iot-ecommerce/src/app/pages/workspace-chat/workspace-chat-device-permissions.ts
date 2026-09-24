export type WorkspaceChatDeviceCapability =
  | 'microphone'
  | 'camera'
  | 'files'
  | 'contacts'
  | 'location'
  | 'notifications';

interface StoredWorkspaceChatPermissions {
  version: 1;
  granted: Partial<Record<WorkspaceChatDeviceCapability, true>>;
}

const STORAGE_PREFIX = 'workspace-chat-device-permissions:v1:user:';

export class WorkspaceChatDevicePermissionStore {
  constructor(
    private readonly userId: () => number,
    private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage
  ) {}

  has(capability: WorkspaceChatDeviceCapability): boolean {
    return this.read().granted[capability] === true;
  }

  grant(...capabilities: WorkspaceChatDeviceCapability[]): void {
    if (!this.storage || !capabilities.length) return;
    const current = this.read();
    capabilities.forEach(capability => current.granted[capability] = true);
    try { this.storage.setItem(this.key(), JSON.stringify(current)); }
    catch { /* Permission memory is optional in storage-restricted browsers. */ }
  }

  private read(): StoredWorkspaceChatPermissions {
    if (!this.storage) return { version: 1, granted: {} };
    try {
      const parsed = JSON.parse(this.storage.getItem(this.key()) || '') as Partial<StoredWorkspaceChatPermissions>;
      if (parsed.version === 1 && parsed.granted && typeof parsed.granted === 'object') {
        return { version: 1, granted: parsed.granted };
      }
    } catch { /* Ignore missing, malformed, or inaccessible storage. */ }
    return { version: 1, granted: {} };
  }

  private key(): string {
    const id = Number(this.userId());
    return `${STORAGE_PREFIX}${Number.isFinite(id) && id > 0 ? id : 'anonymous'}`;
  }
}
