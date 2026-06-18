import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { TwoFactorSecurityStatus } from '../core/models';

@Component({
  selector: 'app-account-security-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="security-wrap">
      <p class="breadcrumb">
        <a routerLink="/account">Account</a>
        <span class="sep">/</span>
        <span class="active">Security</span>
      </p>

      @if (status(); as currentStatus) {
        @if (!currentStatus.twoFactorEnabled) {
          <article class="auth-modal">
            <header class="modal-head">
              <h1>Connect your authenticator app</h1>
              <button type="button" class="close-btn" (click)="goBackToAccount()" aria-label="Close">&times;</button>
            </header>

            <div class="modal-body">
              <p class="step-text">
                <strong>Step 1:</strong>
                Scan the QR code using your authenticator app, then enter the 6-digit code from the app.
              </p>

              <section class="qr-box">
                <div class="qr-stage">
                  @if (qrCodeDataUrl()) {
                    <img class="qr-image" [src]="qrCodeDataUrl()" alt="Authenticator QR code" />
                  } @else {
                    <div class="qr-placeholder">QR</div>
                  }
                </div>

                <button type="button" class="trouble-link" (click)="showManualKey = !showManualKey">
                  Trouble scanning?
                </button>

                @if (showManualKey && manualSecret()) {
                  <p class="manual-key"><strong>Manual key:</strong> {{ manualSecret() }}</p>
                }
              </section>

              <p class="step-text second"><strong>Step 2:</strong> Enter your 6-digit code</p>
              <input
                type="text"
                class="code-input"
                maxlength="6"
                inputmode="numeric"
                [(ngModel)]="verificationCode"
                placeholder="Enter your 6-digit code" />

              <div class="actions">
                <button type="button" class="cancel-btn" (click)="goBackToAccount()">Cancel</button>
                <button
                  type="button"
                  class="verify-btn"
                  (click)="enableAuthenticator()"
                  [disabled]="loading() || !canEnable()">
                  Verify
                </button>
              </div>
            </div>
          </article>
        } @else {
          <article class="status-card">
            <h2>Two-step authentication is enabled</h2>
            <p>Method: {{ friendlyMethod(currentStatus.twoFactorMethod) }}</p>
            <div class="status-actions">
              <button type="button" class="disable-btn" (click)="disableTwoFactor()" [disabled]="loading()">
                Disable 2FA
              </button>
              <a routerLink="/account" class="back-link">Back to account</a>
            </div>
          </article>
        }
      }
    </section>
  `,
  styles: `
    .security-wrap {
      min-height: calc(100vh - 110px);
      background: #fff;
      padding: .9rem .75rem 1.2rem;
      display: grid;
      grid-template-rows: auto 1fr;
      align-items: start;
      color: #2f2f2f;
    }
    .breadcrumb {
      margin: 0 0 .75rem;
      font-size: 1.24rem;
      font-weight: 500;
      color: #2f2f2f;
      line-height: 1.2;
    }
    .breadcrumb a {
      color: inherit;
      text-decoration: none;
    }
    .breadcrumb .sep {
      padding: 0 .45rem;
      color: #444;
      font-weight: 400;
    }
    .breadcrumb .active {
      color: #e30000;
    }
    .auth-modal {
      width: 100%;
      min-height: calc(100vh - 190px);
      background: #f7f8fa;
      border: 1px solid #e5e8ec;
      border-radius: .45rem;
      overflow: hidden;
      color: #1f1f1f;
      display: grid;
      grid-template-rows: auto 1fr;
    }
    .modal-head {
      padding: .75rem .9rem;
      border-bottom: 1px solid #e5e8ec;
      background: #f5f6f8;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .8rem;
    }
    .modal-head h1 {
      margin: 0;
      font-size: 1.4rem;
      line-height: 1.2;
      font-weight: 700;
      font-family: 'Segoe UI', Tahoma, sans-serif;
    }
    .close-btn {
      border: none;
      background: transparent;
      font-size: 1.8rem;
      line-height: 1;
      color: #e30000;
      cursor: pointer;
      width: 2.4rem;
      height: 2.4rem;
      border-radius: .4rem;
      display: grid;
      place-items: center;
    }
    .modal-body {
      padding: 1rem;
      display: grid;
      gap: .85rem;
      align-content: start;
      max-width: 980px;
    }
    .step-text {
      margin: 0;
      font-size: 1rem;
      line-height: 1.45;
      color: #2e2e2e;
      font-family: 'Segoe UI', Tahoma, sans-serif;
    }
    .step-text strong {
      font-weight: 700;
      color: #202020;
    }
    .step-text.second {
      margin-top: .15rem;
    }
    .qr-box {
      border: 1px solid #e1e5eb;
      border-radius: .45rem;
      background: #fff;
      padding: 1rem;
      display: grid;
      justify-items: center;
      gap: .75rem;
      width: min(100%, 340px);
    }
    .qr-stage {
      width: min(100%, 220px);
      aspect-ratio: 1/1;
      display: grid;
      place-items: center;
      background: #fff;
    }
    .qr-image {
      width: 100%;
      height: 100%;
      object-fit: contain;
      image-rendering: crisp-edges;
    }
    .qr-placeholder {
      font-family: Consolas, monospace;
      font-size: 1rem;
      color: #6b7280;
    }
    .trouble-link {
      border: none;
      background: transparent;
      color: #0b62d6;
      text-decoration: underline;
      font-size: .95rem;
      cursor: pointer;
      font-family: 'Segoe UI', Tahoma, sans-serif;
    }
    .manual-key {
      margin: 0;
      color: #343434;
      font-size: .95rem;
      word-break: break-all;
      text-align: center;
    }
    .code-input {
      width: 100%;
      box-sizing: border-box;
      border: 1px solid #cecece;
      border-radius: 12px;
      background: #f6f6f6;
      padding: .68rem .85rem;
      font-size: 1rem;
      color: #2b2b2b;
      outline: none;
      font-family: 'Segoe UI', Tahoma, sans-serif;
      max-width: 340px;
    }
    .code-input::placeholder {
      color: #8d8d8d;
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: .85rem;
      margin-top: .3rem;
    }
    .cancel-btn,
    .verify-btn {
      border-radius: 999px;
      padding: .55rem 1.2rem;
      font-size: .95rem;
      font-weight: 600;
      font-family: 'Segoe UI', Tahoma, sans-serif;
      cursor: pointer;
      border: 1px solid #c8c8c8;
    }
    .cancel-btn {
      color: #1f1f1f;
      background: #f3f3f3;
    }
    .verify-btn {
      color: #fff;
      background: #a9a9a9;
      border-color: #a9a9a9;
    }
    .verify-btn:disabled {
      opacity: .9;
      cursor: not-allowed;
    }
    .status-card {
      width: 100%;
      min-height: calc(100vh - 190px);
      background: #f7f8fa;
      border: 1px solid #e5e8ec;
      border-radius: .45rem;
      padding: 1.1rem;
      display: grid;
      align-content: start;
      gap: .65rem;
    }
    .status-card h2 {
      margin: 0;
      font-size: 1.35rem;
      font-family: 'Segoe UI', Tahoma, sans-serif;
    }
    .status-card p {
      margin: 0;
      color: #2f2f2f;
      font-size: 1rem;
    }
    .status-actions {
      display: flex;
      align-items: center;
      gap: .8rem;
    }
    .disable-btn {
      border: none;
      border-radius: 999px;
      padding: .5rem 1rem;
      background: #7e2020;
      color: #fff;
      cursor: pointer;
    }
    .back-link {
      color: #0b62d6;
      text-decoration: none;
      font-size: .95rem;
    }
    @media (max-width: 820px) {
      .security-wrap {
        min-height: calc(100vh - 110px);
        padding: .75rem .5rem 1rem;
      }
      .auth-modal {
        border-radius: 14px;
      }
      .modal-head {
        padding: 1rem;
      }
      .modal-head h1 {
        font-size: 1.2rem;
      }
      .modal-body {
        padding: 1rem;
      }
      .step-text,
      .trouble-link,
      .manual-key,
      .code-input,
      .cancel-btn,
      .verify-btn {
        font-size: 1.15rem;
      }
      .qr-stage {
        width: min(100%, 210px);
      }
    }
  `
})
export class AccountSecurityPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly status = signal<TwoFactorSecurityStatus | null>(null);
  readonly qrCodeDataUrl = signal('');
  readonly manualSecret = signal('');
  verificationCode = '';
  showManualKey = false;

  ngOnInit(): void {
    this.loadStatus();
    this.startSetup();
  }

  friendlyMethod(method?: string): string {
    const normalized = (method ?? '').trim().toLowerCase();
    if (normalized === 'google_authenticator') return 'Google Authenticator';
    if (normalized === 'third_party_app') return 'Authenticator App';
    if (normalized === 'email') return 'Email Code';
    return 'Unknown';
  }

  canEnable(): boolean {
    return this.manualSecret().length > 0 && this.verificationCode.trim().length === 6;
  }

  goBackToAccount(): void {
    this.router.navigateByUrl('/account');
  }

  startSetup(): void {
    const email = this.resolveCurrentEmail();
    if (!email) {
      this.toast.show('Unable to load your account email for 2FA setup.');
      return;
    }

    this.loading.set(true);
    this.auth.generate2FA(email)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.qrCodeDataUrl.set(res.qrCodeDataUrl);
          this.manualSecret.set(res.secretKey);
        },
        error: (err) => this.toast.show(this.extractError(err))
      });
  }

  enableAuthenticator(): void {
    const code = this.verificationCode.trim();
    if (code.length !== 6 || !this.manualSecret()) {
      this.toast.show('Enter a valid 6-digit code after scanning QR.');
      return;
    }

    this.loading.set(true);
    this.auth.verify2FA({
      secretKey: this.manualSecret(),
      code,
      email: this.resolveCurrentEmail() || undefined
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.show(res.message || 'Two-step authentication enabled.');
          this.verificationCode = '';
          this.loadStatus();
        },
        error: (err) => this.toast.show(this.extractError(err))
      });
  }

  disableTwoFactor(): void {
    this.loading.set(true);
    this.api.disableTwoFactor()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.show(res.message || 'Two-step authentication disabled.');
          this.manualSecret.set('');
          this.qrCodeDataUrl.set('');
          this.verificationCode = '';
          this.showManualKey = false;
          this.startSetup();
          this.loadStatus();
        },
        error: (err) => this.toast.show(this.extractError(err))
      });
  }

  private loadStatus(): void {
    this.api.getTwoFactorSecurityStatus().subscribe({
      next: (res) => this.status.set(res),
      error: () => this.status.set({ twoFactorEnabled: false, email: '', maskedEmail: '' })
    });
  }

  private resolveCurrentEmail(): string {
    const fromAuth = (this.auth.currentUserEmail() ?? '').trim().toLowerCase();
    if (fromAuth) return fromAuth;
    return (this.status()?.email ?? '').trim().toLowerCase();
  }

  private extractError(error: unknown): string {
    if (typeof error === 'object' && error && 'error' in error) {
      const err = (error as { error?: unknown }).error;
      if (typeof err === 'string' && err.trim()) return err.trim();
      if (typeof err === 'object' && err && 'message' in err) {
        const message = (err as { message?: unknown }).message;
        if (typeof message === 'string' && message.trim()) return message.trim();
      }
    }
    return 'Unable to complete two-step authentication action.';
  }
}
