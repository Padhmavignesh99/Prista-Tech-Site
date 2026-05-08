import { Component } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    @if (toast.visible()) {
      <div class="toast">{{ toast.message() }}</div>
    }
  `,
  styles: `
    .toast {
      position: fixed;
      top: calc(var(--header-height, 5.3rem) + 0.85rem);
      right: 1rem;
      background: #0f7589;
      color: #fff;
      padding: .65rem .85rem;
      border-radius: .6rem;
      z-index: 4100;
      box-shadow: 0 8px 20px rgba(0, 0, 0, .18);
      font-weight: 600;
      max-width: min(92vw, 440px);
    }
  `
})
export class ToastComponent {
  constructor(readonly toast: ToastService) {}
}
