import { IDBFactory } from 'fake-indexeddb';
import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DatabaseBrowserStorageService } from './database-browser-storage.service';
import { applicationStorage, connectApplicationStorage } from './application-storage';

describe('Database browser storage', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    TestBed.inject(HttpTestingController).verify();
    connectApplicationStorage(() => {}, async () => {}, () => {});
  });

  it('restores database values and sends edits with their account scope', async () => {
    const service = TestBed.inject(DatabaseBrowserStorageService);
    const http = TestBed.inject(HttpTestingController);
    const ready = service.initialize();
    http.expectOne('/api/client-state').flush({ scope: 'user:1:7', values: { 'wishlist:v1': '[{"productId":9}]' } });
    await ready;
    expect(applicationStorage.getItem('wishlist:v1')).toContain('9');
    applicationStorage.setItem('workspace-chat-profile-about', 'Available');
    await Promise.resolve();
    const write = http.expectOne('/api/client-state/workspace-chat-profile-about');
    expect(write.request.body).toEqual({ scope: 'user:1:7', value: 'Available' });
    write.flush(null, { status: 204, statusText: 'No Content' });
    await Promise.resolve();
    applicationStorage.setItem('workspace-chat-passcode-hash', 'device-only');
    http.expectNone(request => request.url.includes('passcode'));
  });

  it('adopts legacy application values without uploading authentication credentials', async () => {
    localStorage.setItem('cart:v1', '[{"productId":3}]');
    localStorage.setItem('prista_refresh_token', 'device-secret');
    const service = TestBed.inject(DatabaseBrowserStorageService);
    const http = TestBed.inject(HttpTestingController);
    const ready = service.initialize();
    http.expectOne('/api/client-state').flush({ scope: 'guest:abc', values: {} });
    await ready;
    const migration = http.expectOne('/api/client-state/cart%3Av1');
    expect(migration.request.body.value).toContain('3');
    migration.flush(null, { status: 204, statusText: 'No Content' });
    http.expectNone(request => request.url.includes('refresh_token'));
    expect(localStorage.getItem('prista_refresh_token')).toBe('device-secret');
  });

  it('persists only encrypted private edits and retries them only for the original account', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const service = TestBed.inject(DatabaseBrowserStorageService);
    const http = TestBed.inject(HttpTestingController);
    const key = 'workspace-chat-offline-outbox';
    const message = 'Pending private message';
    const scope = 'user:1:7';
    const ready = service.initialize();
    http.expectOne('/api/client-state').flush({ scope, values: {} });
    await ready;
    applicationStorage.setItem(key, message);
    expect(applicationStorage.getItem(key)).toBe(message);
    expect(localStorage.getItem(key)).toBeNull();
    const match = () => http.expectOne(req => req.method === 'PUT' && req.url.includes(key));
    const write = await vi.waitFor(match);
    expect(write.request.body.value).toMatch(/^encrypted:v1:/);
    expect(localStorage.getItem('prista:pending-state:' + scope)).toContain(write.request.body.value);
    expect(JSON.stringify(localStorage)).not.toContain(message);
    write.flush({ detail: message }, { status: 503, statusText: 'Offline' });
    await vi.waitFor(() => expect(errors).toHaveBeenCalled());
    expect(JSON.stringify(errors.mock.calls)).not.toContain(message);

    const switchTo = async (owner: string) => {
      applicationStorage.clearCache();
      expect(applicationStorage.getItem(key)).toBeNull();
      const restore = applicationStorage.reload();
      http.expectOne('/api/client-state').flush({ scope: owner, values: {} });
      await restore;
    };
    await switchTo('user:2:8');
    expect(applicationStorage.getItem(key)).toBeNull();
    http.expectNone(req => req.method === 'PUT');
    await switchTo(scope);
    expect(applicationStorage.getItem(key)).toBe(message);
    const retry = await vi.waitFor(match);
    expect(retry.request.body.scope).toBe(scope);
    expect(retry.request.body.value).toMatch(/^encrypted:v1:/);
    retry.flush(null, { status: 204, statusText: 'No Content' });
    await vi.waitFor(() => expect(localStorage.getItem('prista:pending-state:' + scope)).toBe('{}'));
    expect(JSON.stringify(localStorage)).not.toContain(message);
  });

  it('does not restore device credentials from pending application edits', async () => {
    localStorage.setItem('prista:pending-state:user:1:7', JSON.stringify({ prista_refresh_token: 'stale' }));
    const ready = TestBed.inject(DatabaseBrowserStorageService).initialize();
    TestBed.inject(HttpTestingController).expectOne('/api/client-state').flush({ scope: 'user:1:7', values: {} });
    await ready;
    expect(localStorage.getItem('prista_refresh_token')).toBeNull();
  });

  it('ignores a stale restore response after the account changes', async () => {
    const service = TestBed.inject(DatabaseBrowserStorageService);
    const http = TestBed.inject(HttpTestingController);
    const oldReady = service.initialize();
    const oldRead = http.expectOne('/api/client-state');
    applicationStorage.clearCache();
    const newReady = applicationStorage.reload();
    http.expectOne('/api/client-state').flush({ scope: 'user:2:8', values: { 'wishlist:v1': '[8]' } });
    await newReady;
    oldRead.flush({ scope: 'user:1:7', values: { 'wishlist:v1': '[7]' } });
    await oldReady;
    expect(applicationStorage.getItem('wishlist:v1')).toBe('[8]');
  });
});
