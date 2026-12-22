import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { ChatBrainPageComponent } from './chat-brain.page';

describe('Chat Brain official Harness host', () => {
  const entryUrl = 'http://localhost:5300/s/' + 'a'.repeat(32) + '/?ticket=' + 'b'.repeat(64);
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
    request.flush({ state: 'ready', entryUrl });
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
    http.expectOne('/api/chat-brain/runtime/launch').flush({ state: 'ready', entryUrl });
    await fixture.whenStable(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('iframe')).not.toBeNull();
    fixture.destroy();
  });

  it('does not confuse an available Harness frame with a working application connection', async () => {
    const { fixture, http } = create();
    http.expectOne('/api/chat-brain/runtime/launch').flush({ state: 'ready', entryUrl,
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
      http.expectOne('/api/chat-brain/runtime/launch').flush({ state: 'ready', entryUrl });
      await vi.advanceTimersByTimeAsync(0);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('iframe')).not.toBeNull();
      expect(fixture.componentInstance.error()).toBe('');
    } finally {
      fixture.destroy();
      vi.useRealTimers();
    }
  });

  it('opens and closes only on button clicks, even when polling returns new outcomes or an in-flight response', async () => {
    vi.useFakeTimers();
    const { fixture, http } = create();
    try {
      http.expectOne('/api/chat-brain/runtime/launch').flush({ state: 'ready', entryUrl });
      await vi.advanceTimersByTimeAsync(0);
      fixture.detectChanges();
      const button: HTMLButtonElement = fixture.nativeElement.querySelector('[aria-controls="app-execution-status"]');
      const expectOpen = (open: boolean) => {
        fixture.detectChanges();
        expect(button.getAttribute('aria-expanded')).toBe(String(open));
        expect(!!fixture.nativeElement.querySelector('.execution-panel')).toBe(open);
      };
      const flushStatus = (status: string) => {
        http.expectOne('/api/chat-brain/runtime/executions').flush({ activities: [
          { id: 'new-operation', actionName: 'create_client', status, message: status, startedAtUtc: '2026-12-20T12:00:00Z' }
        ], receipts: [] });
      };
      expectOpen(false);
      await vi.advanceTimersByTimeAsync(3000);
      http.expectNone('/api/chat-brain/runtime/executions');
      expectOpen(false);
      button.click();
      expectOpen(true);
      flushStatus('failed');
      expectOpen(true);
      expect(fixture.nativeElement.querySelector('.execution-panel').textContent).toContain('failed');
      await vi.advanceTimersByTimeAsync(3000);
      button.click();
      expectOpen(false);
      flushStatus('completed');
      expectOpen(false);
      await vi.advanceTimersByTimeAsync(3000);
      http.expectNone('/api/chat-brain/runtime/executions');
      expectOpen(false);
      button.click();
      flushStatus('completed');
      expectOpen(true);
      button.click();
      expectOpen(false);
    } finally {
      fixture.destroy();
      vi.useRealTimers();
    }
  });

  it('shows recorded execution outcomes and validation errors without treating a response as app completion', async () => {
    const { fixture, http } = create();
    http.expectOne('/api/chat-brain/runtime/launch').flush({ state: 'ready', entryUrl });
    await fixture.whenStable();
    fixture.componentInstance.toggleOperations();
    http.expectOne('/api/chat-brain/runtime/executions').flush({ activities: [
      { id: 'validation', executionId: 'rejected', actionName: 'create_client', status: 'failed', message: 'Missing contactPerson', startedAtUtc: '2026-12-20T12:00:00Z', outcome: { reasonCode: 'invalid_input' } },
      { id: 'lookup', executionId: 'verified', tool: 'get_app_execution', status: 'failed', message: 'Recovery access denied', startedAtUtc: '2026-12-20T12:01:00Z' }
    ], receipts: [
      { executionId: 'uncertain', actionName: 'create_department', status: 'indeterminate', message: 'Read-back pending', startedAtUtc: '2026-12-20T11:59:00Z', appName: 'Maintenance', groupId: 700, groupName: 'Factory', result: { verified: false } },
      { executionId: 'verified', actionName: 'get_client', status: 'completed', message: 'Maintenance returned data', startedAtUtc: '2026-12-20T11:58:00Z', appName: 'Maintenance', softwareAppId: 5, groupId: null, result: { name: 'Verified Client' } }
    ] });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.execution-panel article')).toHaveLength(4);
    expect(fixture.nativeElement.querySelector('.execution-panel').textContent).toContain('Missing contactPerson');
    expect(fixture.nativeElement.querySelector('.execution-panel').textContent).toContain('Recovery access denied');
    expect(fixture.nativeElement.querySelector('[data-status="indeterminate"]').textContent).toContain('Read-back pending');
    expect(fixture.nativeElement.querySelector('[data-status="completed"]').textContent).toContain('Verified Client');
    expect(fixture.nativeElement.querySelector('[data-status="completed"]').textContent).toContain('Maintenance');
    expect(fixture.nativeElement.querySelector('[data-status="completed"]').textContent).toContain('Personal workspace');
    expect(fixture.nativeElement.querySelector('[data-status="indeterminate"]').textContent).toContain('Factory');
    expect(fixture.nativeElement.textContent).toContain('A finished chat response does not prove an app task succeeded');
    fixture.destroy();
  });
});
