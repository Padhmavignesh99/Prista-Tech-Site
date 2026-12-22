import { appHandoff } from '../core/handoff-url';
import { Component, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { appConfigValues } from '../core/config';

interface Workspace { groupId: number | null; name: string; }

@Component({
  standalone: true,
  template: `<main style="max-width:560px;margin:64px auto;padding:24px">
    <h1>Sign in with Prista</h1><p>{{ message() }}</p>
    @for (workspace of workspaces(); track workspace.groupId) {
      <button type="button" [disabled]="busy()" (click)="authorize(workspace)">{{ workspace.name }}</button>
    }
  </main>`
})
export class SsoAuthorizePage {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly query = this.route.snapshot.queryParamMap;
  private readonly appId = Number(this.query.get('appId'));
  private readonly state = this.query.get('state') ?? '';
  private readonly codeChallenge = this.query.get('codeChallenge') ?? '';
  readonly message = signal('Checking your Prista session…');
  readonly workspaces = signal<Workspace[]>([]);
  readonly busy = signal(false);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    if (!Number.isSafeInteger(this.appId) || this.appId <= 0 || !/^[A-Za-z0-9_-]{43,128}$/.test(this.state) || !/^[A-Za-z0-9_-]{43}$/.test(this.codeChallenge)) {
      this.message.set('Invalid sign-in request. Start again from the app.'); return;
    }
    this.auth.validateSession().subscribe({ next: () => this.load(), error: (error: HttpErrorResponse) => {
      if (error.status === 401) void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      else this.failure(error);
    } });
  }
  private load(): void {
    this.http.get<Workspace[]>(`${appConfigValues.apiBaseUrl}/sso/${this.appId}/workspaces`).subscribe({ next: values => {
      if (values.length === 1) this.authorize(values[0]);
      else { this.workspaces.set(values); this.message.set(values.length ? 'Choose a workspace to continue.' : 'You do not have access to this app. Contact your workspace administrator.'); }
    }, error: error => this.failure(error) });
  }
  authorize(workspace: Workspace): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.http.post<{ destination: string }>(`${appConfigValues.apiBaseUrl}/sso/authorize`, {
      appId: this.appId, state: this.state, codeChallenge: this.codeChallenge, groupId: workspace.groupId
    }).subscribe({ next: response => {
      const destination = appHandoff(response.destination, this.state);
      if (destination) window.location.replace(destination.toString());
      else { this.busy.set(false); this.message.set('Invalid app handoff. Start again from the app.'); }
    }, error: error => this.failure(error) });
  }
  private failure(error: HttpErrorResponse): void {
    this.busy.set(false);
    this.message.set(error.error?.message ?? 'Sign-in could not complete. Start again from the app.');
  }
}
