import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { ChatBrainPageComponent } from './chat-brain.page';

describe('Chat Brain official Harness host', () => {
  function create() {
    TestBed.configureTestingModule({ imports: [ChatBrainPageComponent], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(ChatBrainPageComponent);
    fixture.detectChanges();
    return { fixture, http: TestBed.inject(HttpTestingController) };
  }
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('launches once and embeds the official gateway document', async () => {
    const { fixture, http } = create();
    expect(fixture.nativeElement.querySelector('.harness-brand')?.textContent).toContain('PristaTech Harness');
    expect(fixture.nativeElement.querySelector('.harness-logo')?.getAttribute('src')).toBe('/nav-logo.svg');
    expect(fixture.nativeElement.textContent).toContain('Starting PristaTech Harness.');
    expect(fixture.nativeElement.textContent).not.toContain('DeepSeek Harness');
    void fixture.componentInstance.launch();
    const request = http.expectOne('/api/chat-brain/runtime/launch');
    expect(request.request.method).toBe('POST');
    request.flush({ state: 'ready', entryUrl: 'http://localhost:5300/s/example/?ticket=bootstrap' });
    await fixture.whenStable(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('iframe')?.title).toBe('PristaTech Harness workspace');
    expect(fixture.nativeElement.querySelector('.brain-composer')).toBeNull();
  });

  it('shows actionable failure without an iframe or fake Ready state', async () => {
    const { fixture, http } = create();
    http.expectOne('/api/chat-brain/runtime/launch').flush({ message: 'Install the local Harness runtime.' }, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable(); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Install the local Harness runtime.');
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
  });

  it('offers sign in when the application session has expired', async () => {
    const { fixture, http } = create();
    http.expectOne('/api/chat-brain/runtime/launch').flush({}, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[href="/login?returnUrl=%2Fchat-brain"]')).not.toBeNull();
  });

  it('reopens automatically after the network reconnects', async () => {
    const { fixture, http } = create();
    http.expectOne('/api/chat-brain/runtime/launch').flush({}, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    window.dispatchEvent(new Event('online'));
    http.expectOne('/api/chat-brain/runtime/launch').flush({ state: 'ready', entryUrl: 'http://localhost:5300/s/reconnected/?ticket=fresh' });
    await fixture.whenStable(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('iframe')).not.toBeNull();
    fixture.destroy();
  });

  it('does not confuse an available Harness frame with a working application connection', async () => {
    const { fixture, http } = create();
    http.expectOne('/api/chat-brain/runtime/launch').flush({ state: 'ready', entryUrl: 'http://localhost:5300/s/example/?ticket=bootstrap',
      applicationConnection: { state: 'reauth_required', message: 'Sign in again to connect your applications.' } });
    await fixture.whenStable(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('iframe')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.application-connection').getAttribute('data-state')).toBe('reauth_required');
    expect(fixture.nativeElement.textContent).toContain('Reconnect apps');
    fixture.componentInstance.checkConnection();
    http.expectOne('/api/chat-brain/runtime/application-connection').flush({ state: 'connected', message: 'PristaTech applications connected' });
    await fixture.whenStable(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.application-connection').getAttribute('data-state')).toBe('connected');
    fixture.destroy();
  });

  it('retries a temporary gateway failure without requiring a Retry click', async () => {
    vi.useFakeTimers();
    const { fixture, http } = create();
    try {
      http.expectOne('/api/chat-brain/runtime/launch').flush({}, { status: 502, statusText: 'Bad Gateway' });
      expect(fixture.componentInstance.launching()).toBe(true);
      await vi.advanceTimersByTimeAsync(1000);
      http.expectOne('/api/chat-brain/runtime/launch').flush({ state: 'ready', entryUrl: 'http://localhost:5300/s/retried/?ticket=fresh' });
      await vi.advanceTimersByTimeAsync(0);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('iframe')).not.toBeNull();
      expect(fixture.componentInstance.error()).toBe('');
    } finally {
      fixture.destroy();
      vi.useRealTimers();
    }
  });
});
