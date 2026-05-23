import { Component, ElementRef, OnInit, ViewChild, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { appConfigValues } from '../core/config';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mini-box">
      <h3>Login</h3>
      <label>Email</label>
      <input
        #emailInput
        [(ngModel)]="email"
        type="email"
        name="login_email"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
      />
      <label>Password</label>
      <input
        #passwordInput
        [(ngModel)]="password"
        type="password"
        name="login_password"
        autocomplete="new-password"
        autocapitalize="off"
        spellcheck="false"
      />
      @if (awaitingTwoFactor()) {
        <label>Two-step verification code</label>
        <input
          [(ngModel)]="twoFactorCode"
          type="text"
          name="login_two_factor_code"
          autocomplete="one-time-code"
          autocapitalize="off"
          spellcheck="false"
          placeholder="Enter 6-digit code"
        />
        <p class="message">Method: {{ twoFactorMethodLabel() }}</p>
      }
      <div class="action-row">
        <button type="button" class="home-btn" routerLink="/">Home</button>
        @if (!awaitingTwoFactor()) {
          <button type="button" class="login-btn" (click)="login()" [disabled]="loading()">Login</button>
        } @else {
          <button type="button" class="login-btn" (click)="verifyTwoFactor()" [disabled]="loading()">Verify</button>
        }
      </div>
      <div class="alt-row bottom-row">
        <button type="button" class="text-link" (click)="openForgot()">Forgot password?</button>
        <button type="button" class="text-link register-link" routerLink="/register">New User? Register</button>
      </div>
      @if (message()) {
        <p class="message">{{ message() }}</p>
      }
      @if (showForgot()) {
        <div class="modal-backdrop" (click)="closeForgot()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <h4>Reset password</h4>
            <p class="modal-text">Enter your account email to get a reset link.</p>
            <label>Email</label>
            <input
              [(ngModel)]="forgotEmail"
              type="email"
              name="forgot_email"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
            />
            @if (forgotMessage()) {
              <p class="message modal-message">{{ forgotMessage() }}</p>
            }
            <div class="action-row">
              <button type="button" class="home-btn" (click)="closeForgot()">Close</button>
              <button type="button" class="login-btn" (click)="sendResetLink()" [disabled]="forgotLoading()">Send link</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .mini-box {
      position: fixed;
      right: 2.6rem;
      top: 50%;
      transform: translateY(-50%);
      width: min(92vw, 360px);
      border-radius: .9rem;
      background: rgba(59, 158, 215, .34);
      border: 1px solid rgba(189, 231, 255, .78);
      backdrop-filter: blur(8px);
      box-shadow: 0 14px 26px rgba(7, 34, 53, .32);
      padding: .8rem;
      display: grid;
      gap: .42rem;
      color: #f0fbff;
    }
    h3 { margin: 0 0 .15rem; font-size: 1.45rem; color: #f4fcff; }
    label { font-weight: 700; font-size: .92rem; color: #fff; }
    input {
      border: 1px solid rgba(197, 232, 252, .84);
      border-radius: .55rem;
      padding: .52rem;
      background: rgba(229, 245, 255, .88);
      color: #0a2636;
    }
    .action-row {
      margin-top: .3rem;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: .55rem;
    }
    .action-row button { margin: 0; }
    .alt-row { display: flex; align-items: center; margin-top: .35rem; }
    .bottom-row { justify-content: space-between; gap: 1rem; margin-top: .65rem; }
    .text-link {
      width: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      border-radius: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
      border: 0 !important;
      color: #ffffff !important;
      font-weight: 700;
      cursor: pointer;
      text-decoration: underline;
      text-underline-offset: 3px;
    }
    .register-link { text-align: right; }
    .text-link:hover { color: #ffffff !important; text-decoration-thickness: 2px; }
    .message { margin: 0; font-weight: 600; color: #f6feff; }
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(3, 22, 35, .65);
      backdrop-filter: blur(3px);
      display: grid;
      place-items: center;
      z-index: 20;
    }
    .modal-card {
      width: min(92vw, 420px);
      background: #f6fbff;
      color: #0a2636;
      border-radius: .9rem;
      box-shadow: 0 16px 30px rgba(0,0,0,.25);
      padding: 1rem;
      display: grid;
      gap: .55rem;
    }
    .modal-card h4 { margin: 0; font-size: 1.2rem; }
    .modal-text { margin: 0; color: #1f455d; }
    .modal-message { color: #0c5a2a; }
    @media (max-width: 700px) {
      .mini-box {
        right: .8rem;
        left: .8rem;
        width: auto;
      }
    }
  `
})
export class LoginPageComponent implements OnInit {
  @ViewChild('emailInput') private emailInput?: ElementRef<HTMLInputElement>;
  @ViewChild('passwordInput') private passwordInput?: ElementRef<HTMLInputElement>;

  email = '';
  password = '';
  forgotEmail = '';
  readonly loading = signal(false);
  readonly message = signal('');
  readonly showForgot = signal(false);
  readonly forgotLoading = signal(false);
  readonly forgotMessage = signal('');
  readonly awaitingTwoFactor = signal(false);
  readonly twoFactorMethodLabel = signal('');
  private twoFactorToken = '';
  twoFactorCode = '';
  private returnUrl = '/';

  constructor(
    private readonly auth: AuthService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.resetForm();
    const requestedReturnUrl = this.route.snapshot.queryParamMap.get('returnUrl')?.trim() ?? '';
    this.returnUrl = requestedReturnUrl.startsWith('/') ? requestedReturnUrl : '/';
  }

  ngAfterViewInit(): void { this.resetAutofilledValuesSoon(); }

  login(): void {
    const email = this.email.trim();
    if (!email || !this.password) {
      this.message.set('Please enter email and password.');
      return;
    }

    this.loading.set(true);
    this.message.set('');
    this.auth.login(email, this.password).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.requiresTwoFactor && res.twoFactorToken) {
          this.awaitingTwoFactor.set(true);
          this.twoFactorToken = res.twoFactorToken;
          this.twoFactorMethodLabel.set(this.formatTwoFactorMethod(res.twoFactorMethod));
          this.message.set('Enter the verification code to continue.');
          return;
        }
        if (this.auth.isAdmin()) {
          void this.router.navigate(['/admin'], { queryParams: { tab: 'products' } });
          return;
        }
        void this.router.navigateByUrl(this.returnUrl);
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 0) {
          this.message.set(`API unreachable on ${appConfigValues.apiBaseUrl}.`);
          return;
        }
        this.message.set(this.resolveLoginErrorMessage(err));
      }
    });
  }

  verifyTwoFactor(): void {
    const code = this.twoFactorCode.trim();
    if (!this.twoFactorToken || !code) {
      this.message.set('Enter the two-step verification code.');
      return;
    }

    this.loading.set(true);
    this.auth.verifyTwoFactor(this.twoFactorToken, code).subscribe({
      next: () => {
        this.loading.set(false);
        this.awaitingTwoFactor.set(false);
        this.twoFactorToken = '';
        this.twoFactorCode = '';
        if (this.auth.isAdmin()) {
          void this.router.navigate(['/admin'], { queryParams: { tab: 'products' } });
          return;
        }
        void this.router.navigateByUrl(this.returnUrl);
      },
      error: (err) => {
        this.loading.set(false);
        this.message.set(typeof err?.error === 'string' ? err.error : 'Invalid verification code.');
      }
    });
  }

  openForgot(): void {
    this.forgotEmail = this.email.trim();
    this.forgotMessage.set('');
    this.showForgot.set(true);
  }

  closeForgot(): void {
    this.showForgot.set(false);
    this.forgotLoading.set(false);
  }

  sendResetLink(): void {
    const email = this.forgotEmail.trim();
    if (!email) {
      this.forgotMessage.set('Please enter your account email.');
      return;
    }

    this.forgotLoading.set(true);
    this.forgotMessage.set('');

    this.auth.requestPasswordReset(email).subscribe({
      next: (res) => {
        this.forgotLoading.set(false);
        this.forgotMessage.set(res.message || 'If the account exists, a reset link has been emailed.');
      },
      error: (err) => {
        this.forgotLoading.set(false);
        const msg = typeof err?.error === 'string' ? err.error : 'Unable to send reset link.';
        this.forgotMessage.set(msg);
      }
    });
  }

  private resetForm(): void {
    this.email = '';
    this.password = '';
    this.twoFactorCode = '';
    this.awaitingTwoFactor.set(false);
    this.twoFactorMethodLabel.set('');
    this.twoFactorToken = '';
    this.loading.set(false);
    this.message.set('');
  }

  private formatTwoFactorMethod(method?: string): string {
    const value = (method ?? '').toLowerCase();
    if (value === 'email') return 'Send code to Gmail';
    if (value === 'third_party_app') return 'Third-party app';
    if (value === 'google_authenticator') return 'Google Authenticator';
    return 'Two-step authentication';
  }

  private resetAutofilledValuesSoon(): void {
    setTimeout(() => {
      if (this.email || this.password) {
        return;
      }

      if (this.emailInput?.nativeElement) {
        this.emailInput.nativeElement.value = '';
      }
      if (this.passwordInput?.nativeElement) {
        this.passwordInput.nativeElement.value = '';
      }

      this.resetForm();
    }, 0);
  }

  private resolveLoginErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Login failed. Please try again.';
    }

    const raw = error.error;
    if (typeof raw === 'string' && raw.trim()) {
      return raw.trim();
    }

    if (raw && typeof raw === 'object') {
      const errorObject = raw as { message?: unknown; errors?: Record<string, unknown> };
      if (typeof errorObject.message === 'string' && errorObject.message.trim()) {
        return errorObject.message.trim();
      }

      const validation = errorObject.errors;
      if (validation && typeof validation === 'object') {
        const firstList = Object.values(validation).find((v) => Array.isArray(v) && v.length > 0) as unknown[] | undefined;
        const firstMessage = firstList?.find((item) => typeof item === 'string') as string | undefined;
        if (firstMessage?.trim()) {
          return firstMessage.trim();
        }
      }
    }

    return 'Login failed. Please verify your credentials.';
  }
}
