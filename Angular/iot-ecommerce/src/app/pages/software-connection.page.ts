import { appHandoff } from '../core/handoff-url';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, PLATFORM_ID, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { appConfigValues } from '../core/config';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `<section class="connection-card">
    <h1>Connect your purchased app</h1>
    <p>{{ message() }}</p>
    @if (needsLogin()) { <a routerLink="/login" [queryParams]="{ returnUrl: returnUrl }">Sign in to PristaTech</a> }
    @else if (available()) { <button type="button" [disabled]="busy()" (click)="open()">{{ state() === 'connected' ? 'Open Maintenance' : 'Verify and link my existing account' }}</button> }
    <p><a routerLink="/chat-brain">Return to Chat Brain</a></p>
  </section>`,
  styles: [`.connection-card { max-width: 620px; margin: 48px auto; padding: 28px; border: 1px solid #ddd; border-radius: 12px; }`]
})
export class SoftwareConnectionPage {
  private readonly http = inject(HttpClient);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  readonly returnUrl = '/software-connections/' + this.id;
  private readonly base = `${appConfigValues.apiBaseUrl}/software-app-connections/${encodeURIComponent(this.id)}`;
  readonly message = signal('Checking your purchased app connection…');
  readonly state = signal('');
  readonly available = signal(false);
  readonly needsLogin = signal(false);
  readonly busy = signal(false);
  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) this.http.get<{ state: string; availability: string }>(this.base).subscribe({
      next: result => {
        this.state.set(result.state);
        this.available.set(result.availability === 'available');
        this.message.set(result.availability === 'app_unavailable' ? 'Maintenance is unavailable. Start or reconnect its API, then refresh this page.' :
          result.availability === 'configuration_error' ? 'The Maintenance connector needs configuration. Contact your application administrator.' :
          result.state === 'connected' ? 'Your purchased Maintenance account is connected. Open it with your PristaTech sign-in.' :
          'An account already exists in Maintenance. Sign in there and explicitly approve linking it to PristaTech. Your existing password and data will be preserved.');
      }, error: error => this.failure(error)
    });
  }
  open(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.http.post<{ destination: string }>(this.base + '/open', {}).subscribe({
      next: result => {
        const destination = appHandoff(result.destination, undefined, true);
        if (!destination) {
          this.busy.set(false); this.message.set('The app connection address is invalid.'); return;
        }
        window.location.assign(destination.toString());
      }, error: error => { this.busy.set(false); this.failure(error); }
    });
  }
  private failure(error: HttpErrorResponse): void {
    this.needsLogin.set(error.status === 401);
    this.message.set(error.status === 401 ? 'Sign in to connect your purchased app.' : error.status === 403 ?
      'This connection is unavailable for your account or its license is no longer active.' : error.error?.message ?? 'The app connection is unavailable. Try again later.');
  }
}
