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
