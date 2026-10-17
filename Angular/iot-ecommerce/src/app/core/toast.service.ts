import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly message = signal('');
  readonly visible = signal(false);
  private dismissTimer: number | undefined;

  show(message: string, durationMs?: number): void {
    if (this.dismissTimer !== undefined) {
      window.clearTimeout(this.dismissTimer);
    }

    this.message.set(message);
    this.visible.set(true);
    const readableDuration = durationMs ?? Math.min(12000, Math.max(3500, 2200 + message.length * 35));
    this.dismissTimer = window.setTimeout(() => this.hide(), readableDuration);
  }

  hide(): void {
    if (this.dismissTimer !== undefined) {
      window.clearTimeout(this.dismissTimer);
      this.dismissTimer = undefined;
    }
    this.visible.set(false);
  }
}
