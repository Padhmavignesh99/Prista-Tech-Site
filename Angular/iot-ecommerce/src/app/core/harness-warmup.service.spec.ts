import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HarnessWarmupService } from './harness-warmup.service';

describe('Harness warmup', () => {
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('warms on entry, deduplicates pending startup and stops when the session ends', () => {
    vi.useFakeTimers();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const stop = TestBed.inject(HarnessWarmupService).keepWarm();
    const first = http.expectOne('/api/chat-brain/runtime/warmup');
    window.dispatchEvent(new Event('online'));
    vi.advanceTimersByTime(5 * 60 * 1000);
    http.expectNone('/api/chat-brain/runtime/warmup');
    first.flush({ state: 'ready' });
    vi.advanceTimersByTime(5 * 60 * 1000);
    const pending = http.expectOne('/api/chat-brain/runtime/warmup');
    stop();
    expect(pending.cancelled).toBe(true);
    window.dispatchEvent(new Event('online'));
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(10 * 60 * 1000);
    http.verify();
  });

  it('waits offline, retries on reconnect and tolerates an unavailable API', () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const stop = TestBed.inject(HarnessWarmupService).keepWarm();
    http.expectNone('/api/chat-brain/runtime/warmup');
    online.mockReturnValue(true);
    window.dispatchEvent(new Event('online'));
    http.expectOne('/api/chat-brain/runtime/warmup').flush({}, { status: 503, statusText: 'Unavailable' });
    document.dispatchEvent(new Event('visibilitychange'));
    http.expectOne('/api/chat-brain/runtime/warmup').flush({ state: 'ready' });
    stop();
    http.verify();
  });
});
