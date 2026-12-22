import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { appConfigValues } from './config';
import { applicationStorageRestored, clearPrivateValues, connectApplicationStorage, isApplicationKey, updateApplicationCache } from './application-storage';
import { decryptApplicationState, encryptApplicationState, isPrivateApplicationKey, privateLocalKey, stateDeviceId } from './private-application-state';

interface State { scope: string; values: Record<string, string>; }
type Pending = Record<string, string | null>;

@Injectable({ providedIn: 'root' })
export class DatabaseBrowserStorageService {
  private readonly http = inject(HttpClient);
  private scope = '';
  private generation = 0;
  private queue: Promise<void> = Promise.resolve();
  private sealing: Promise<void> = Promise.resolve();
  private readonly endpoint = `${appConfigValues.apiBaseUrl}/client-state`;

  private disconnect?: () => void;
  private readonly onOnline = () => { void this.restore(); };

  ngOnDestroy(): void {
    if (this.disconnect) clearPrivateValues();
    this.disconnect?.();
    if (typeof window !== 'undefined') window.removeEventListener('online', this.onOnline);
    this.generation++;
    this.scope = '';
  }

  async initialize(): Promise<void> {
    if (typeof window === 'undefined') return;
    this.disconnect = connectApplicationStorage(change => this.enqueue(change.key, change.value), () => this.restore(), () => { this.scope = ''; this.generation++; });
    window.addEventListener('online', this.onOnline);
    await this.restore();
  }

  private async restore(): Promise<void> {
    const generation = ++this.generation;
    try {
      const state = await firstValueFrom(this.http.get<State>(this.endpoint, { withCredentials: true }).pipe(timeout(10000)));
      const values: Record<string, string> = {};
      for (const [key, value] of Object.entries(state.values)) {
        const localKey = privateLocalKey(key);
        if (localKey) values[localKey] = await decryptApplicationState(state.scope, key, value);
        else if (isApplicationKey(key) && !key.includes(':device:') && !isPrivateApplicationKey(key)) values[key] = value;
      }
      if (generation !== this.generation) return;
      const previous = localStorage.getItem('prista:storage-owner');
      // Wait only for local encryption, never for a pending network retry.
      await this.sealing;
      const pending = this.pending(state.scope);
      for (const [key, value] of Object.entries(pending)) {
        if (isPrivateApplicationKey(key) && value?.startsWith('encrypted:v1:')) {
          pending[key] = await decryptApplicationState(state.scope, this.deviceKey(key), value);
        }
      }
      if (generation !== this.generation) return;
      this.scope = state.scope;
      clearPrivateValues();
      for (const key of Object.keys(localStorage).filter(isApplicationKey)) {
        const legacy = localStorage.getItem(key);
        if (!previous && values[key] === undefined && legacy !== null) pending[key] = legacy;
        localStorage.removeItem(key);
      }
      for (const [key, value] of Object.entries(values)) updateApplicationCache(key, value);
      localStorage.setItem('prista:storage-owner', state.scope);
      for (const [key, value] of Object.entries(pending)) {
        updateApplicationCache(key, value);
        this.enqueue(key, value);
      }
      applicationStorageRestored();
    } catch {
      // Preserve the working cache and pending writes while the API is unavailable.
      console.error('Application state could not be restored from the database.');
    }
  }

  private deviceKey(key: string): string { return key + ':device:' + stateDeviceId(); }

  private pending(scope: string): Pending {
    try {
      const raw = JSON.parse(localStorage.getItem('prista:pending-state:' + scope) || '{}');
      return Object.fromEntries(Object.entries(raw).filter(([key, value]) =>
        isApplicationKey(key) && !key.includes(':device:') && (value === null || typeof value === 'string'))) as Pending;
    } catch { return {}; }
  }

  private enqueue(key: string, value: string | null): void {
    if (!this.scope || !isApplicationKey(key)) return;
    const scope = this.scope;
    if (!isPrivateApplicationKey(key)) {
      this.persist(scope, key, key, value);
      return;
    }
    this.sealing = this.sealing.then(async () => {
      const serverKey = this.deviceKey(key);
      const sealed = value === null ? null : await encryptApplicationState(scope, serverKey, value);
      this.persist(scope, key, serverKey, sealed);
    }).catch(() => { console.error('Private application state could not be saved on this device.'); });
  }

  private persist(scope: string, key: string, serverKey: string, value: string | null): void {
    const storageKey = 'prista:pending-state:' + scope;
    const pending = this.pending(scope);
    pending[key] = value;
    localStorage.setItem(storageKey, JSON.stringify(pending));
    this.queue = this.queue.then(async () => {
      if (this.scope !== scope || this.pending(scope)[key] !== value) return;
      try {
        await firstValueFrom(this.http.put(this.endpoint + '/' + encodeURIComponent(serverKey),
          { scope, value }, { withCredentials: true }).pipe(timeout(10000)));
        const current = this.pending(scope);
        if (current[key] === value) {
          delete current[key];
          localStorage.setItem(storageKey, JSON.stringify(current));
        }
      } catch { console.error('Application state is waiting to be saved to the database.'); }
    });
  }
}
