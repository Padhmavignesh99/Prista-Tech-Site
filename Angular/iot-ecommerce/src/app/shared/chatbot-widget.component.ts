import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-chatbot-widget',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="chatbot">
      @if (!open()) {
        <button class="toggle" (click)="open.set(true)">Help Bot</button>
      }
      @if (open()) {
        <div class="open-shell">
          <button type="button" class="close-btn external-close" (click)="closeBot()" aria-label="Close help bot">X</button>
          <div class="panel">
            <div class="panel-head">
              <h4>E-commerce Assistant</h4>
            </div>
            <p class="bot">{{ botMessage() }}</p>
            <input [(ngModel)]="message" placeholder="Ask about order, return, payment..." />
            <button type="button" class="send-btn" (click)="reply()">Send</button>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .chatbot { position: fixed; right: 1rem; bottom: calc(env(safe-area-inset-bottom, 0px) + 1rem); z-index: 3500; }
    .open-shell { position: relative; width: fit-content; }
    .toggle {
      background-color: #fff;
      color: #111827;
      border: 1px solid #111827;
      border-radius: .6rem;
      padding: .5rem .8rem;
      cursor: pointer;
      transition: background-color .2s ease, color .2s ease;
    }
    .toggle:hover {
      background-color: #111827;
      color: #fff;
    }
    .send-btn {
      background-color: #fff;
      color: #111827;
      border: 1px solid #111827;
      border-radius: .6rem;
      padding: .5rem .8rem;
      cursor: pointer;
      transition: background-color .2s ease, color .2s ease;
    }
    .send-btn:hover {
      background-color: #111827;
      color: #fff;
    }
    .panel { margin-top: .5rem; width: 280px; background: #fff; border: 1px solid #d1e3ea; border-radius: .8rem; padding: .8rem; display: grid; gap: .5rem; }
    .panel-head { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
    .panel h4 { margin: 0; color: #173e4a; }
    .close-btn {
      width: 1.8rem;
      height: 1.8rem;
      border-radius: 999px;
      border: 1px solid #111827;
      background-color: #fff;
      color: #111827;
      font-weight: 700;
      line-height: 1;
      cursor: pointer;
      padding: 0;
      transition: background-color .2s ease, color .2s ease;
    }
    .close-btn:hover { background-color: #111827; color: #fff; }
    .external-close {
      position: absolute;
      right: 0;
      bottom: calc(100% + .45rem);
    }
    .bot { margin: 0; color: #40616d; font-size: .92rem; }
    input { border: 1px solid #bcd1da; border-radius: .45rem; padding: .45rem; }
    @media (max-width: 900px) {
      .chatbot { bottom: calc(env(safe-area-inset-bottom, 0px) + 0.8rem); right: .75rem; }
      .panel { width: min(280px, calc(100vw - 1.5rem)); }
    }
  `
})
export class ChatbotWidgetComponent implements OnInit, OnDestroy {
  readonly open = signal(false);
  readonly botMessage = signal('Hi, I can help with products, order tracking, cancellations, and payments.');
  message = '';
  private readonly openHelpHandler = () => this.open.set(true);

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('open-help-bot', this.openHelpHandler);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('open-help-bot', this.openHelpHandler);
    }
  }

  closeBot(): void {
    this.open.set(false);
    this.message = '';
  }

  reply(): void {
    const q = this.message.trim().toLowerCase();
    if (!q) {
      return;
    }

    if (q.includes('cancel')) {
      this.botMessage.set('Go to your orders and request cancellation before shipped/delivered status.');
    } else if (q.includes('payment') || q.includes('razorpay')) {
      this.botMessage.set('Checkout creates an order, then Razorpay confirms payment securely with signature verification.');
    } else if (q.includes('admin')) {
      this.botMessage.set('Admins can manage products, users, and order statuses in the Admin Dashboard.');
    } else {
      this.botMessage.set('For support, share your order ID and issue in the contact section or chat with admin.');
    }
    this.message = '';
  }
}

