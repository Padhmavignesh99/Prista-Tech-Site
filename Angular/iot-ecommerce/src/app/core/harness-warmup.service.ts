import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { appConfigValues } from './config';

@Injectable({ providedIn: 'root' })
export class HarnessWarmupService {
  private readonly http = inject(HttpClient);

  // One lease per signed-in account. The application root owns its lifetime,
  // so navigating between pages does not cancel a workspace that is starting.
  keepWarm(): () => void {
    let request: Subscription | undefined;
    const warm = () => {
      if (document.visibilityState === 'hidden' || !navigator.onLine || (request && !request.closed)) return;
      request = this.http.post(`${appConfigValues.apiBaseUrl}/chat-brain/runtime/warmup`, {})
        .subscribe({ error: () => { /* The page owns actionable startup errors. */ } });
    };
    warm();
    const timer = window.setInterval(warm, 5 * 60 * 1000);
    window.addEventListener('online', warm);
    document.addEventListener('visibilitychange', warm);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', warm);
      document.removeEventListener('visibilitychange', warm);
      request?.unsubscribe();
    };
  }
}
