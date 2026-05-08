import { Component } from '@angular/core';

@Component({
  selector: 'app-contact-page',
  standalone: true,
  template: `
    <section class="page-shell">
      <h2>Contact</h2>
      <p><strong>Prista Tech Support</strong></p>
      <p>Email: support@pristatech.com</p>
      <p>Phone: +91 90000 00000</p>
      <p>Hours: Monday - Saturday, 9:00 AM to 6:00 PM</p>

      <div class="social-block" aria-label="Social links">
        <div class="social-title">Connect With Us</div>
        <div class="social-links">
          <a [href]="gmailComposeHref" target="_blank" rel="noopener noreferrer" aria-label="Gmail">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z" />
            </svg>
          </a>
          <a [href]="whatsappHref" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
            <svg viewBox="0 0 448 512" aria-hidden="true" focusable="false">
              <path
                d="M380.9 97.1C339 55.2 283.2 32 223.9 32 101.3 32 1.5 131.8 1.5 254.4c0 39.2 10.2 77.4 29.7 111.1L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.6 0 222.4-99.8 222.4-222.4 0-59.3-23.1-115-65.4-156.6zM223.9 438.7h-.1c-33.2 0-65.7-8.9-94.1-25.7l-6.7-4-69.9 18.3 18.7-68.2-4.4-7c-18.6-29.5-28.5-63.6-28.5-98.5 0-101.2 82.4-183.6 183.7-183.6 49.1 0 95.2 19.2 129.9 53.9 34.7 34.7 53.8 80.8 53.8 129.9 0 101.3-82.4 183.6-183.4 183.6zm101-137.7c-5.5-2.8-32.5-16-37.6-17.8-5-1.9-8.7-2.8-12.3 2.8s-14.1 17.8-17.3 21.4c-3.2 3.7-6.4 4.1-11.9 1.4-32.5-16.3-53.8-29.1-75.2-66.1-5.7-9.8 5.7-9.1 16.3-30.2 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.3-29.6-16.9-40.6-4.5-10.8-9.1-9.3-12.3-9.5-3.2-.2-6.9-.2-10.5-.2s-9.7 1.4-14.8 6.9-19.4 18.9-19.4 46.1 19.8 53.5 22.6 57.2c2.8 3.7 39 59.5 94.5 83.5 13.2 5.7 23.5 9.1 31.6 11.7 13.3 4.2 25.3 3.6 34.8 2.2 10.6-1.6 32.5-13.3 37.1-26.2 4.6-12.8 4.6-23.8 3.2-26.2-1.4-2.4-5-3.7-10.5-6.5z" />
            </svg>
          </a>
          <a href="https://www.facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.6 1.6-1.6h1.7V4.8c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H8v3h2.3v8h3.2z" />
            </svg>
          </a>
          <a href="https://www.instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9zm9.8 1.5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
            </svg>
          </a>
          <a href="https://www.youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M23 8.2a3 3 0 0 0-2.1-2.1C19 5.5 12 5.5 12 5.5s-7 0-8.9.6A3 3 0 0 0 1 8.2 31 31 0 0 0 .5 12c0 1.3.2 2.5.5 3.8a3 3 0 0 0 2.1 2.1c1.9.6 8.9.6 8.9.6s7 0 8.9-.6a3 3 0 0 0 2.1-2.1c.3-1.3.5-2.5.5-3.8s-.2-2.5-.5-3.8zM9.8 15.3V8.7l5.7 3.3-5.7 3.3z" />
            </svg>
          </a>
          <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18.9 2H22l-6.8 7.7L23 22h-6.2l-4.9-6.4L6.3 22H3.2l7.2-8.2L1 2h6.3l4.4 5.9L18.9 2zm-1.1 18h1.7L6.4 3.9H4.6L17.8 20z" />
            </svg>
          </a>
        </div>
      </div>

      <a href="#" class="help-link" (click)="openHelpBot($event)">Open Help Bot</a>
    </section>
  `,
  styles: `
    .page-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; color: #214b57; }
    h2 { margin: .2rem 0 .7rem; color: #173e4a; }
    p { margin: .45rem 0; }
    .social-block { margin-top: 1rem; display: grid; gap: .55rem; }
    .social-title { font-weight: 800; color: #173e4a; }
    .social-links { display: flex; flex-wrap: wrap; gap: .55rem; }
    .social-links a {
      color: #ff0000;
      background-color: #ffffff;
      font-weight: 600;
      padding: 5px;
      box-shadow: 0 5px 10px rgba(72, 70, 70, 0.12);
      border: none;
      border-radius: 5px;
      width: 44px;
      height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
    }
    .social-links a:hover { color: #ffffff; background-color: #ff0000; }
    .social-links svg { width: 1rem; height: 1rem; fill: currentColor; }
    .help-link { display: inline-block; margin-top: .7rem; color: #111827; font-weight: 700; text-decoration: none; }
    .help-link:hover { text-decoration: underline; }
    @media (max-width: 767px) { .social-links a { width: 100%; justify-content: flex-start; padding: 8px 10px; } }
  `
})
export class ContactPageComponent {
  readonly whatsappNumber = '919000000000';
  readonly supportEmail = 'support@pristatech.com';
  readonly supportEmailSubject = 'PristaTech - Product catalogue request';
  readonly firstMessageTemplate =
    'Hi PristaTech,'
    + '\n\nCould you please share the product catalogue, price list, and ordering details?'
    + '\n\nThanks,';
  readonly whatsappHref = `https://wa.me/${this.whatsappNumber}?text=${encodeURIComponent(this.firstMessageTemplate)}`;
  readonly gmailComposeHref =
    `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(this.supportEmail)}`
    + `&su=${encodeURIComponent(this.supportEmailSubject)}`
    + `&body=${encodeURIComponent(this.firstMessageTemplate)}`;

  openHelpBot(event: Event): void {
    event.preventDefault();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('open-help-bot'));
    }
  }
}

