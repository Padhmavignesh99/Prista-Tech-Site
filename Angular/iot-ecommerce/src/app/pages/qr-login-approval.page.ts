import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

const QR_APPROVAL_KEY = 'prista_qr_login_approval';

@Component({
  selector: 'app-qr-login-approval-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="approval-shell">
      <section class="approval-card">
        <div class="device-icon" aria-hidden="true">▣</div>
        <p class="eyebrow">SECURE DEVICE SIGN-IN</p>
        <h1>Approve QR sign-in?</h1>
        <p class="copy">Only approve if you just scanned a code shown on a device you trust. This grants that device access to your account.</p>
        @if (message()) { <p class="message" [class.error]="isError()">{{ message() }}</p> }
        <div class="actions">
          <button type="button" class="cancel" routerLink="/">Cancel</button>
          <button type="button" class="approve" (click)="approve()" [disabled]="loading() || !challengeId || !secret">
            {{ loading() ? 'Approving…' : 'Approve sign-in' }}
          </button>
        </div>
      </section>
    </main>
  `,
  styles: `
    :host { display:block; min-height:100dvh; background:radial-gradient(circle at 50% 10%,#17395c,#091526 68%); color:#e9f2ff; }
    .approval-shell { min-height:100dvh; display:grid; place-items:center; padding:1rem; }
    .approval-card { width:min(100%,430px); padding:2rem; border:1px solid rgba(143,185,225,.25); border-radius:16px; background:rgba(12,29,49,.94); box-shadow:0 24px 70px rgba(0,0,0,.42); text-align:center; }
    .device-icon { width:68px; height:68px; margin:0 auto 1rem; display:grid; place-items:center; border-radius:18px; background:#e8f4ff; color:#0b5ea8; font-size:2rem; }
    .eyebrow { margin:0; color:#7fc4ff; letter-spacing:.13em; font:800 .7rem ui-monospace,monospace; }
    h1 { margin:.7rem 0; font-size:clamp(1.7rem,7vw,2.25rem); }
    .copy { margin:0; color:#bdcada; line-height:1.55; }
    .message { margin:1rem 0 0; padding:.7rem; border-radius:8px; background:#123c2d; color:#a9f0ca; font-weight:700; }
    .message.error { background:#4b1f28; color:#ffd2d8; }
    .actions { display:grid; grid-template-columns:1fr 1.4fr; gap:.75rem; margin-top:1.5rem; }
    button { min-height:48px; border-radius:8px; font-weight:800; cursor:pointer; }
    .cancel { border:1px solid #8191a5; background:transparent; color:#dbe7f5; }
    .approve { border:0; background:#eef7ff; color:#064f8e; }
    button:disabled { opacity:.55; cursor:not-allowed; }
    @media (max-width:420px) { .approval-card{padding:1.35rem}.actions{grid-template-columns:1fr} }
  `
})
export class QrLoginApprovalPageComponent implements OnInit {
  challengeId = '';
  secret = '';
  readonly loading = signal(false);
  readonly message = signal('');
  readonly isError = signal(false);

  constructor(private readonly auth: AuthService, private readonly route: ActivatedRoute, private readonly router: Router) {}

  ngOnInit(): void {
    const fragment = new URLSearchParams(this.route.snapshot.fragment ?? '');
    this.challengeId = fragment.get('challenge')?.trim() ?? '';
    this.secret = fragment.get('secret')?.trim() ?? '';
    if (this.challengeId && this.secret) {
      sessionStorage.setItem(QR_APPROVAL_KEY, JSON.stringify({ challengeId: this.challengeId, secret: this.secret }));
    } else {
      try {
        const saved = JSON.parse(sessionStorage.getItem(QR_APPROVAL_KEY) ?? '{}') as { challengeId?: string; secret?: string };
        this.challengeId = saved.challengeId?.trim() ?? '';
        this.secret = saved.secret?.trim() ?? '';
      } catch { sessionStorage.removeItem(QR_APPROVAL_KEY); }
    }

    if (!this.challengeId || !this.secret) {
      this.isError.set(true);
      this.message.set('This QR link is incomplete. Scan a new code.');
      return;
    }
    if (!this.auth.isAuthenticated()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/qr-login' }, replaceUrl: true });
    }
  }

  approve(): void {
    if (!this.challengeId || !this.secret || this.loading()) return;
    this.loading.set(true);
    this.message.set('');
    this.auth.approveQrLogin(this.challengeId, this.secret).subscribe({
      next: (result) => {
        this.loading.set(false);
        this.isError.set(false);
        this.message.set(result.message || 'Sign-in approved.');
        sessionStorage.removeItem(QR_APPROVAL_KEY);
        this.challengeId = '';
        this.secret = '';
      },
      error: (error) => {
        this.loading.set(false);
        this.isError.set(true);
        this.message.set(typeof error?.error?.message === 'string' ? error.error.message : 'Unable to approve this sign-in. Scan a new code.');
      }
    });
  }
}
