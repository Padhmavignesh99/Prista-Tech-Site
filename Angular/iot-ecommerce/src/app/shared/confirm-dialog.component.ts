import { Component, HostListener } from '@angular/core';
import { ConfirmDialogService } from '../core/confirm-dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (confirm.dialog(); as dialog) {
      <div class="overlay" (click)="confirm.close(false)">
        <div class="panel" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          @if (dialog.title) {
            <h3 class="title">{{ dialog.title }}</h3>
          }
          <p class="message">{{ dialog.message }}</p>

          <div class="actions">
            <button type="button" class="secondary" (click)="confirm.close(false)" autofocus>
              {{ dialog.cancelText }}
            </button>
            <button type="button" class="primary" [class.danger]="dialog.destructive" (click)="confirm.close(true)">
              {{ dialog.confirmText }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .overlay {
      position: fixed;
      inset: 0;
      display: grid;
      place-items: center;
      background: rgba(15, 23, 42, 0.35);
      backdrop-filter: blur(4px);
      z-index: 4200;
      padding: 1rem;
    }
    .panel {
      width: min(520px, 96vw);
      background: linear-gradient(170deg, rgba(255, 255, 255, 0.98), rgba(239, 250, 255, 0.92));
      border: 1px solid rgba(96, 126, 151, 0.35);
      border-radius: 0.9rem;
      box-shadow: 0 20px 34px rgba(20, 54, 77, 0.20), 0 8px 14px rgba(27, 52, 72, 0.14);
      padding: 1rem;
    }
    .title {
      margin: 0 0 0.45rem;
      color: #0f2631;
      font-weight: 900;
      letter-spacing: -0.01em;
    }
    .message {
      margin: 0;
      color: #173e4a;
      font-weight: 700;
      line-height: 1.45;
      white-space: pre-wrap;
    }
    .actions {
      margin-top: 1rem;
      display: flex;
      justify-content: flex-end;
      gap: 0.6rem;
      flex-wrap: wrap;
    }
    button {
      border: 1px solid transparent;
      border-radius: 0.6rem;
      padding: 0.55rem 0.95rem;
      cursor: pointer;
      font-weight: 900;
      min-width: 92px;
    }
    .secondary {
      background: #fff;
      color: #111827;
      border-color: rgba(17, 24, 39, 0.4);
    }
    .primary {
      background: #0f6f83;
      color: #fff;
      border-color: #0f6f83;
    }
    .primary.danger {
      background: #b11f2c;
      border-color: #b11f2c;
    }
  `
})
export class ConfirmDialogComponent {
  constructor(readonly confirm: ConfirmDialogService) {}

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.confirm.dialog()) {
      this.confirm.close(false);
    }
  }
}

