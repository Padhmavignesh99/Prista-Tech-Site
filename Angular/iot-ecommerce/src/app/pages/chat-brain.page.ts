import { harnessHandoff } from '../core/handoff-url';
import { DatePipe, JsonPipe, isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, HostListener, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom, retry, throwError, timer } from 'rxjs';
import { appConfigValues } from '../core/config';

interface AppOperation {
  id?: string; executionId?: string; actionName?: string; tool?: string; status: string; message: string;
  startedAtUtc: string; outcome?: unknown; result?: unknown; reasonCode?: string;
  softwareAppId?: number | null; appName?: string | null; groupId?: number | null; groupName?: string | null;
}

@Component({
  selector: 'app-chat-brain-page',
  standalone: true,
  imports: [RouterLink, DatePipe, JsonPipe],
  templateUrl: './chat-brain.page.html',
  styleUrl: './chat-brain.page.css'
})
export class ChatBrainPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly platform = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  readonly frameUrl = signal<SafeResourceUrl | null>(null);
  readonly launching = signal(false);
  readonly error = signal('');
  readonly needsLogin = signal(false);
  readonly operations = signal<AppOperation[]>([]);
  readonly operationsError = signal('');
  readonly operationsLoaded = signal(false);
  readonly showOperations = signal(false);
  private checkingOperations = false;
  readonly applicationConnection = signal({ state: 'checking', message: 'Checking application connection…' });

  ngOnInit(): void {
    if (isPlatformBrowser(this.platform)) {
      void this.launch();
      const poll = window.setInterval(() => { if (this.frameUrl() && document.visibilityState !== 'hidden') this.checkConnection(); }, 30000);
      this.destroyRef.onDestroy(() => window.clearInterval(poll));
      const operationsPoll = window.setInterval(() => {
        if (this.showOperations() && this.frameUrl() && document.visibilityState !== 'hidden') this.checkOperations();
      }, 3000);
      this.destroyRef.onDestroy(() => window.clearInterval(operationsPoll));
    }
  }

  checkOperations(): void {
    if (this.checkingOperations) return;
    this.checkingOperations = true;
    this.http.get<{ activities: AppOperation[]; receipts: AppOperation[] }>(`${appConfigValues.apiBaseUrl}/chat-brain/runtime/executions`)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: result => {
          // Current MCP outcomes include validation errors; saved receipts survive API restarts.
          const receipts = new Map(result.receipts.map(x => [x.executionId, x]));
          const activities = result.activities.filter(x => {
            const saved = receipts.get(x.executionId);
            return x.tool !== 'get_app_execution' || !saved || x.status !== saved.status || x.message !== saved.message;
          });
          // A failed recovery lookup does not turn a previously completed operation into a failure.
          const executed = new Set(activities.filter(x => x.executionId && x.tool !== 'get_app_execution').map(x => x.executionId));
          this.operations.set([...activities, ...result.receipts.filter(x => !executed.has(x.executionId))]
            .sort((a, b) => b.startedAtUtc.localeCompare(a.startedAtUtc)).slice(0, 30));
          this.operationsError.set('');
          this.operationsLoaded.set(true);
          this.checkingOperations = false;
        },
        error: () => {
          this.operationsError.set('Execution status could not be refreshed. Previously displayed results may be out of date.');
          this.checkingOperations = false;
        }
      });
  }

  toggleOperations(): void {
    this.showOperations.update(value => !value);
    if (this.showOperations()) this.checkOperations();
  }

  checkConnection(): void {
    this.http.get<{ state: string; message: string }>(`${appConfigValues.apiBaseUrl}/chat-brain/runtime/application-connection`)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: status => this.applicationConnection.set(status),
        error: error => this.applicationConnection.set({ state: error.status === 401 ? 'reauth_required' : 'prista_unavailable',
          message: error.status === 401 ? 'Sign in again to connect your applications.' : 'PristaTech application connection is unavailable.' })
      });
  }

  @HostListener('window:online')
  reconnect(): void {
    if (this.error() && !this.needsLogin()) void this.launch();
  }

  async launch(restart = false): Promise<void> {
    if (this.launching()) return;
    this.launching.set(true);
    this.error.set('');
    this.needsLogin.set(false);
    this.frameUrl.set(null);
    try {
      const result = await firstValueFrom(this.http.post<{ state: string; entryUrl: string; applicationConnection?: { state: string; message: string } }>(
        `${appConfigValues.apiBaseUrl}/chat-brain/runtime/${restart ? 'restart' : 'launch'}`, {}).pipe(
          // A restart is an explicit action: never repeat it automatically.
          retry({ count: restart ? 0 : 2, delay: (error, attempt) =>
            error instanceof HttpErrorResponse && [0, 502, 504].includes(error.status)
              ? timer(attempt * 1000) : throwError(() => error) }),
          takeUntilDestroyed(this.destroyRef)
        ));
      const url = harnessHandoff(result.entryUrl);
      if (!url) throw new Error('Invalid Harness gateway address.');
      this.frameUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(url.toString()));
      this.applicationConnection.set(result.applicationConnection ?? { state: 'checking', message: 'Checking application connection…' });
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        this.needsLogin.set(error.status === 401);
        this.error.set(error.status === 401 ? 'Sign in to open your private Harness workspace.'
          : error.error?.message || error.error?.title || 'Harness could not start. Check that the API is running and the local runtime is installed.');
      } else {
        this.error.set(error instanceof Error ? error.message : 'Harness could not start.');
      }
    } finally {
      this.launching.set(false);
    }
  }
}
