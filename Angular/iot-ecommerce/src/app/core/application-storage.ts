import { isPrivateApplicationKey } from './private-application-state';

// Application data is mirrored locally for synchronous UI reads; SQL is its persistent store.
// Authentication and device encryption material never pass through this facade.
type Change = { key: string; value: string | null };
let save: ((change: Change) => void) | undefined;
let reload: (() => Promise<void>) | undefined;
let reset: (() => void) | undefined;
// Chat drafts and queued messages are synchronous in memory only. The storage
// service seals them with a device key before persisting even an offline edit.
const privateValues = new Map<string, string>();
export function clearPrivateValues(): void { privateValues.clear(); }

export function updateApplicationCache(key: string, value: string | null): void {
  if (typeof localStorage === 'undefined') return;
  if (isPrivateApplicationKey(key)) {
    if (value === null) privateValues.delete(key);
    else privateValues.set(key, value);
    localStorage.removeItem(key);
  } else if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
}

const listeners = new Set<() => void>();

export function isApplicationKey(key: string): boolean {
  return ['cart:v1', 'wishlist:v1', 'prista:selected-group-account', 'group-sidebar-collapsed', 'app-mobile-font-scale'].includes(key)
    || key.startsWith('pristatech.displayedInviteReads.')
    || (key.startsWith('workspace-chat-') && !key.includes('passcode') && !key.includes('biometric') && !key.startsWith('workspace-chat-device-permissions:'));
}

export const applicationStorage = {
  getItem(key: string): string | null {
    if (isPrivateApplicationKey(key)) return privateValues.get(key) ?? null;
    try { return typeof localStorage === 'undefined' ? null : localStorage.getItem(key); } catch { return null; }
  },
  setItem(key: string, value: string): void {
    try { updateApplicationCache(key, value); } catch { /* The database write still runs. */ }
    if (isApplicationKey(key)) save?.({ key, value });
  },
  removeItem(key: string): void {
    try { updateApplicationCache(key, null); } catch { /* The database write still runs. */ }
    if (isApplicationKey(key)) save?.({ key, value: null });
  },
  onRestore(listener: () => void): () => void {
    if (typeof window === 'undefined') return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  reload(): Promise<void> { return reload?.() ?? Promise.resolve(); },
  clearCache(): void {
    clearPrivateValues();
    if (typeof localStorage !== 'undefined') for (const key of Object.keys(localStorage).filter(isApplicationKey)) localStorage.removeItem(key);
    reset?.();
    applicationStorageRestored();
  }
};

export function connectApplicationStorage(write: (change: Change) => void, restore: () => Promise<void>, resetScope: () => void): () => void {
  save = write;
  reload = restore;
  reset = resetScope;
  return () => {
    if (save !== write) return;
    save = reload = reset = undefined;
  };
}
export function applicationStorageRestored(): void { for (const listener of listeners) listener(); }
