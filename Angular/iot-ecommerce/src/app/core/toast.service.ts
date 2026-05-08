import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly message = signal('');
  readonly visible = signal(false);

  show(message: string, durationMs = 2500): void {
    this.message.set(message);
    this.visible.set(true);
    window.setTimeout(() => this.visible.set(false), durationMs);
  }
}
