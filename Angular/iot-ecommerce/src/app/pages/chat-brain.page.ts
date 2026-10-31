import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { appConfigValues } from '../core/config';

@Component({
  selector: 'app-chat-brain-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './chat-brain.page.html',
  styleUrl: './chat-brain.page.css'
})
export class ChatBrainPageComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly platform = inject(PLATFORM_ID);
  readonly frameUrl = signal<SafeResourceUrl | null>(null);
  readonly launching = signal(false);
  readonly error = signal('');
  readonly needsLogin = signal(false);

  ngOnInit(): void {
    if (isPlatformBrowser(this.platform)) void this.launch();
  }

  async launch(restart = false): Promise<void> {
    if (this.launching()) return;
    this.launching.set(true);
    this.error.set('');
    this.needsLogin.set(false);
    this.frameUrl.set(null);
    try {
      const result = await firstValueFrom(this.http.post<{ state: string; entryUrl: string }>(
        `${appConfigValues.apiBaseUrl}/chat-brain/runtime/${restart ? 'restart' : 'launch'}`, {}));
      const url = new URL(result.entryUrl);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid Harness gateway address.');
      this.frameUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(url.toString()));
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
