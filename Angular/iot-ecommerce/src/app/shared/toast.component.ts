import { Component } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    @if (toast.visible()) {
      <section class="toast" role="status" aria-live="polite" aria-atomic="true">
        <span class="toast-icon" aria-hidden="true">i</span>
        <p>{{ toast.message() }}</p>
        <button type="button" (click)="toast.hide()" aria-label="Close message">&times;</button>
      </section>
    }
  `,
  styles: `
    .toast {
      position: fixed;
      top: calc(var(--header-height, 5.3rem) + 0.85rem);
      right: 1rem;
      display: grid;
      grid-template-columns: 1.75rem minmax(0, 1fr) 2rem;
      align-items: start;
      gap: .7rem;
      background: #fff;
      color: #172033;
      padding: .85rem .75rem .85rem .9rem;
      border: 1px solid #cbd9e8;
      border-left: 4px solid #0f7589;
      border-radius: .75rem;
      z-index: 4100;
      box-shadow: 0 14px 36px rgba(15, 23, 42, .22);
      width: min(calc(100vw - 2rem), 480px);
      box-sizing: border-box;
      animation: toast-in .18s ease-out;
    }
    .toast-icon {
      display: grid;
      place-items: center;
      width: 1.75rem;
      height: 1.75rem;
      border-radius: 50%;
      background: #0f7589;
      color: #fff;
      font: 700 1rem/1 Arial, sans-serif;
    }
    p {
      margin: .2rem 0 0;
      color: inherit;
      font: 600 .9rem/1.45 Arial, sans-serif;
      white-space: pre-line;
      overflow-wrap: anywhere;
    }
    button {
      display: grid;
      place-items: center;
      width: 2rem;
      height: 2rem;
      padding: 0;
      border: 0;
      border-radius: .45rem;
      background: transparent;
      color: #526273;
      font: 400 1.45rem/1 Arial, sans-serif;
      cursor: pointer;
    }
    button:hover { background: #edf2f7; color: #172033; }
    button:focus-visible { outline: 3px solid rgba(15, 117, 137, .25); outline-offset: 1px; }
    @keyframes toast-in {
      from { opacity: 0; transform: translateY(-8px) scale(.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    @media (max-width: 600px) {
      .toast { top: auto; right: 1rem; bottom: 1rem; }
    }
    @media (prefers-reduced-motion: reduce) {
      .toast { animation: none; }
    }
  `
})
export class ToastComponent {
  constructor(readonly toast: ToastService) {}
}
