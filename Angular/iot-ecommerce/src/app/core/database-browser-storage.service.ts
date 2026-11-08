import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { appConfigValues } from './config';
import { applicationStorageRestored, connectApplicationStorage, isApplicationKey } from './application-storage';
import { decryptApplicationState, encryptApplicationState, isPrivateApplicationKey, privateLocalKey, stateDeviceId } from './private-application-state';

interface State { scope: string; values: Record<string, string>; }
type Pending = Record<string, string | null>;

@Injectable({ providedIn: 'root' })
export class DatabaseBrowserStorageService {
  private readonly http = inject(HttpClient);
  private scope = '';
  private generation = 0;
  private queue: Promise<void> = Promise.resolve();
  private readonly endpoint = `${appConfigValues.apiBaseUrl}/client-state`;

  async initialize(): Promise<void> {
    if (typeof window === 'undefined') return;
    connectApplicationStorage(change => this.enqueue(change.key, change.value), () => this.restore(), () => { this.scope = ''; this.generation++; });
    window.addEventListener('online', () => { void this.restore(); });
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
      this.scope = state.scope;
      const pending = this.pending();
      for (const key of Object.keys(localStorage).filter(isApplicationKey)) {
        const legacy = localStorage.getItem(key);
        if (!previous && values[key] === undefined && legacy !== null) pending[key] = legacy;
        localStorage.removeItem(key);
      }
      for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
      localStorage.setItem('prista:storage-owner', state.scope);
      for (const [key, value] of Object.entries(pending)) {
        if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
        this.enqueue(key, value);
      }
      applicationStorageRestored();
    } catch (error) {
      // Preserve the working cache and pending writes while the API is unavailable.
      console.error('Application state could not be restored from the database.', error);
    }
  }

  private pending(): Pending {
    try { return JSON.parse(localStorage.getItem(`prista:pending-state:${this.scope}`) || '{}'); } catch { return {}; }
  }

  private enqueue(key: string, value: string | null): void {
    if (!this.scope || !isApplicationKey(key)) return;
    const scope = this.scope;
    const pending = this.pending(); pending[key] = value;
    localStorage.setItem(`prista:pending-state:${scope}`, JSON.stringify(pending));
    this.queue = this.queue.then(async () => {
      try {
        const serverKey = isPrivateApplicationKey(key) ? `${key}:device:${stateDeviceId()}` : key;
        const stored = value !== null && isPrivateApplicationKey(key) ? await encryptApplicationState(scope, serverKey, value) : value;
        await firstValueFrom(this.http.put(`${this.endpoint}/${encodeURIComponent(serverKey)}`, { scope, value: stored }, { withCredentials: true }).pipe(timeout(10000)));
        const current: Pending = JSON.parse(localStorage.getItem(`prista:pending-state:${scope}`) || '{}');
        if (current[key] === value) { delete current[key]; localStorage.setItem(`prista:pending-state:${scope}`, JSON.stringify(current)); }
      } catch (error) { console.error('Application state is waiting to be saved to the database.', error); }
    });
  }
}
