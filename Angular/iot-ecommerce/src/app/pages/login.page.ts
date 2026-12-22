import { Component, ElementRef, OnDestroy, OnInit, ViewChild, signal } from '@angular/core';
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
      <p class="auth-kicker">Prista Tech Industrial IoT</p>
      <form class="login-form" (ngSubmit)="login()">
        <label>Email</label>
        <input
          #emailInput
          [(ngModel)]="email"
          type="email"
          name="login_email"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          placeholder="engineer@prista.io"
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
          placeholder="Enter password"
        />
        <div class="action-row">
          <button type="button" class="home-btn" routerLink="/">Home</button>
          <button type="submit" class="login-btn" [disabled]="loading()">Login</button>
        </div>
      </form>
      <button type="button" class="qr-toggle" (click)="qrCodeDataUrl() ? cancelQrLogin() : startQrLogin()" [disabled]="qrLoading()">
        {{ qrCodeDataUrl() ? 'Cancel QR sign-in' : 'Sign in with QR code' }}
      </button>
      @if (qrCodeDataUrl()) {
        <section class="qr-panel" aria-live="polite">
          <img [src]="qrCodeDataUrl()" alt="QR code to approve sign-in on another device" />
          <div><strong>Scan with your signed-in phone</strong><span>{{ qrMessage() }}</span></div>
        </section>
      }
      <div class="alt-row bottom-row">
        <button type="button" class="text-link" (click)="openForgot()">Forgot password?</button>
        <button type="button" class="text-link register-link" routerLink="/register">New User? Register</button>
      </div>
      @if (message()) {
        <p class="message">{{ message() }}</p>
      }
      @if (awaitingTwoFactor()) {
        <div class="identity-backdrop" (click)="cancelTwoFactor()">
          <section class="identity-card" role="dialog" aria-modal="true" aria-labelledby="identity-title" (click)="$event.stopPropagation()">
            <button type="button" class="identity-close" aria-label="Close verification" (click)="cancelTwoFactor()">x</button>
            <h2 id="identity-title">Verify your identity</h2>
            @if (adminSetup(); as setup) {
              <p class="identity-copy">Add this administrator account to your authenticator app. Scan the QR code or enter the setup key, then enter the six-digit code below.</p>
              <img class="setup-image" [src]="setup.image" alt="Authenticator setup QR code" />
              <details class="setup-key"><summary>Show manual setup key</summary><code>{{ setup.key }}</code></details>
            } @else {
              <p class="identity-copy">{{ twoFactorInstruction() }}</p>
            }
            <label class="code-field">
              <span>One-time code</span>
              <input
                #twoFactorInput
                [(ngModel)]="twoFactorCode"
                type="text"
                name="login_two_factor_code"
                autocomplete="one-time-code"
                inputmode="numeric"
                autocapitalize="off"
                spellcheck="false"
                maxlength="12"
                (keydown.enter)="verifyTwoFactor()"
              />
            </label>
            @if (message()) {
              <p class="identity-message">{{ message() }}</p>
            }
            <button type="button" class="identity-continue" (click)="verifyTwoFactor()" [disabled]="loading()">
              {{ loading() ? 'Verifying...' : 'Continue' }}
            </button>
            <button type="button" class="identity-link" (click)="cancelTwoFactor()">Try another method</button>
          </section>
        </div>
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
    .auth-kicker { display: none; }
    .login-form { display: grid; gap: .42rem; }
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
    .qr-toggle { min-height: 40px; border: 1px solid rgba(255,255,255,.65); border-radius: .5rem; background: rgba(6,42,66,.35); color: #fff; font-weight: 800; cursor: pointer; }
    .qr-panel { display: grid; grid-template-columns: 112px 1fr; align-items: center; gap: .8rem; padding: .65rem; border-radius: .65rem; background: rgba(255,255,255,.94); color: #13253a; }
    .qr-panel img { width: 112px; height: 112px; border-radius: .3rem; }
    .qr-panel div { display: grid; gap: .35rem; font-size: .8rem; line-height: 1.35; }
    .qr-panel span { color: #52647b; }
    .identity-backdrop {
      position: fixed;
      inset: 0;
      z-index: 30;
      display: grid;
      place-items: center;
      background: rgba(255, 255, 255, .72);
      backdrop-filter: blur(3px);
      padding: 1.2rem;
    }
    .identity-card {
      position: relative;
      width: min(92vw, 470px);
      min-height: min(470px, 88dvh);
      max-height: 88dvh;
      overflow-y: auto;
      background: #fff;
      color: #111;
      border: 1px solid rgba(17, 17, 17, .08);
      border-radius: .45rem;
      box-shadow: 0 24px 60px rgba(0, 0, 0, .2);
      padding: 3.8rem 1.35rem 2rem;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .setup-image { width: min(200px, 65vw); flex-shrink: 0; }
    .setup-key { margin: .5rem 0; max-width: 100%; text-align: center; }
    .setup-key code { display: block; overflow-wrap: anywhere; padding: .5rem; }
    .identity-close {
      position: absolute;
      top: .85rem;
      right: .9rem;
      width: 2rem;
      height: 2rem;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: #111;
      font-size: 1.05rem;
      line-height: 1;
      cursor: pointer;
    }
    .identity-close:hover { background: #f2f2f2; }
    .identity-card h2 {
      margin: 0;
      max-width: 100%;
      color: #000;
      font-size: clamp(1.8rem, 4vw, 2.35rem);
      font-weight: 700;
      line-height: 1.15;
      text-align: center;
    }
    .identity-copy {
      width: min(100%, 340px);
      margin: 1.3rem 0 2.25rem;
      color: #4d5562;
      font-size: 1.05rem;
      line-height: 1.45;
      text-align: center;
    }
    .code-field {
      position: relative;
      width: min(100%, 425px);
      display: block;
      color: #315eff;
      font-size: .95rem;
      font-weight: 500;
    }
    .code-field span {
      position: absolute;
      left: 1.35rem;
      top: -.7rem;
      z-index: 1;
      background: #fff;
      padding: 0 .35rem;
    }
    .code-field input {
      width: 100%;
      height: 4.05rem;
      border: 1.5px solid #315eff;
      border-radius: 1.65rem;
      background: #fff;
      color: #111;
      font-size: 1.25rem;
      letter-spacing: 0;
      padding: 0 1.45rem;
      outline: none;
    }
    .code-field input:focus {
      border-color: #315eff;
      box-shadow: 0 0 0 3px rgba(49, 94, 255, .14);
    }
    .identity-message {
      width: min(100%, 425px);
      min-height: 1.35rem;
      margin: .8rem 0 0;
      color: #b42318;
      font-size: .95rem;
      font-weight: 600;
      text-align: center;
    }
    .identity-continue {
      width: min(100%, 425px);
      height: 4.05rem;
      margin-top: 1.9rem;
      border: 0;
      border-radius: 1.65rem;
      background: #111;
      color: #fff;
      font-size: 1rem;
      font-weight: 700;
      cursor: pointer;
    }
    .identity-continue:disabled {
      cursor: wait;
      opacity: .7;
    }
    .identity-link {
      margin-top: 1.7rem;
      border: 0;
      background: transparent;
      color: #111;
      font-size: 1rem;
      font-weight: 500;
      cursor: pointer;
    }
    .identity-link:hover { text-decoration: underline; text-underline-offset: 3px; }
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
        left: 50%; right: auto; top: 50%;
        width: min(calc(100vw - 2rem), 340px);
        transform: translate(-50%, -50%);
        border: 1px solid rgba(127,164,193,.2);
        border-radius: 10px;
        background: linear-gradient(150deg,rgba(8,24,46,.97),rgba(17,29,50,.96));
        box-shadow: 0 18px 42px rgba(0,0,0,.42);
        padding: 1.8rem 1.45rem 1.7rem;
        gap: .65rem;
      }
      h3 { margin:0; color:#e8eefb; text-align:center; font-size:1.7rem; }
      .auth-kicker { display:block; margin:-.1rem 0 .65rem; color:#aebbd0; text-align:center; text-transform:uppercase; letter-spacing:.12em; font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:.68rem; font-weight:800; }
      .login-form { gap:.6rem; }
      label { color:#afbdd1; letter-spacing:.06em; font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:.72rem; }
      input { width:100%; min-height:46px; border:1px solid #c8cdd5; border-radius:4px; background:#fff; color:#172033; padding:0 .8rem; font-size:.88rem; }
      input::placeholder { color:#9ba3af; }
      .action-row { gap:.75rem; margin-top:.85rem; }
      .action-row button { min-height:44px; border-radius:4px!important; font-size:.78rem; font-weight:800; }
      .home-btn { border:1px solid #e7edf6!important; background:transparent!important; color:#e7edf6!important; box-shadow:none!important; }
      .login-btn { border:1px solid #fff!important; background:#fff!important; color:#a70000!important; box-shadow:0 7px 15px rgba(255,255,255,.12)!important; }
      .bottom-row { display:grid; justify-items:center; gap:.9rem; margin-top:.9rem; }
      .text-link { color:#9fc8f2!important; text-decoration:none; letter-spacing:.05em; font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:.74rem; }
      .register-link { color:#e6eaf2!important; text-align:center; }
      .message { font-size:.72rem; text-align:center; }
      .qr-toggle { border-radius:4px; border-color:#7da2c8; background:#17324e; color:#e8f2ff; }
      .qr-panel { grid-template-columns:104px 1fr; }
      .qr-panel img { width:104px; height:104px; }
      .modal-backdrop { padding:.8rem; background:rgba(4,12,24,.7); }
      .modal-card { width:min(calc(100vw - 1.5rem),360px); border:1px solid rgba(111,143,174,.2); border-radius:8px; background:linear-gradient(150deg,#13253a,#101a2d); color:#e7edf6; padding:1.45rem; gap:.8rem; box-shadow:0 20px 48px rgba(0,0,0,.48); }
      .modal-card h4 { color:#e9effd; font-size:1.45rem; }
      .modal-text { color:#bdc8d8; line-height:1.45; }
      .modal-card label { color:#80b9e8; text-transform:uppercase; }
      .modal-card .action-row { margin-top:.65rem; }
      .modal-message { color:#9fe4ba; }
      .identity-card {
        min-height: 440px;
        padding-top: 3.4rem;
      }
    }
  `
})
export class LoginPageComponent implements OnInit, OnDestroy {
  @ViewChild('emailInput') private emailInput?: ElementRef<HTMLInputElement>;
  @ViewChild('passwordInput') private passwordInput?: ElementRef<HTMLInputElement>;
  @ViewChild('twoFactorInput') private twoFactorInput?: ElementRef<HTMLInputElement>;

  email = '';
  password = '';
  forgotEmail = '';
  readonly loading = signal(false);
  readonly message = signal('');
  readonly showForgot = signal(false);
  readonly forgotLoading = signal(false);
  readonly forgotMessage = signal('');
  readonly awaitingTwoFactor = signal(false);
  readonly adminSetup = signal<{image: string; key: string} | null>(null);
  readonly qrLoading = signal(false);
  readonly qrCodeDataUrl = signal('');
  readonly qrMessage = signal('Waiting for approval…');
  private qrChallengeId = '';
  private qrSecret = '';
  private qrPollHandle?: ReturnType<typeof setTimeout>;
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
    this.returnUrl = requestedReturnUrl.startsWith('/') && !requestedReturnUrl.startsWith('//') && !/[\\\x00-\x1f]/.test(requestedReturnUrl) ? requestedReturnUrl : '/';
  }

  ngAfterViewInit(): void { this.resetAutofilledValuesSoon(); }

  ngOnDestroy(): void { this.cancelQrLogin(); this.cancelTwoFactor(); }

  startQrLogin(): void {
    this.cancelQrLogin();
    this.qrLoading.set(true);
    this.message.set('');
    this.auth.startQrLogin().subscribe({
      next: (result) => {
        this.qrLoading.set(false);
        this.qrChallengeId = result.challengeId;
        this.qrSecret = result.secret;
        this.qrCodeDataUrl.set(result.qrCodeDataUrl);
        this.qrMessage.set('Waiting for approval…');
        this.scheduleQrPoll();
      },
      error: (err) => {
        this.qrLoading.set(false);
        this.message.set(this.qrErrorMessage(err, 'Unable to start QR sign-in.'));
      }
    });
  }

  cancelQrLogin(): void {
    if (this.qrPollHandle) clearTimeout(this.qrPollHandle);
    this.qrPollHandle = undefined;
    this.qrChallengeId = '';
    this.qrSecret = '';
    this.qrCodeDataUrl.set('');
    this.qrLoading.set(false);
  }

  private scheduleQrPoll(): void {
    if (!this.qrChallengeId || !this.qrSecret) return;
    this.qrPollHandle = setTimeout(() => {
      this.auth.pollQrLogin(this.qrChallengeId, this.qrSecret).subscribe({
        next: (result) => {
          if (result.status === 'approved' && result.auth) {
            this.cancelQrLogin();
            if (result.auth.requiresTwoFactor) {
              if (!result.auth.twoFactorToken) {
                this.message.set('Verification could not start. Try signing in again.');
                return;
              }
              this.awaitingTwoFactor.set(true);
              this.twoFactorToken = result.auth.twoFactorToken;
              this.twoFactorMethodLabel.set(this.formatTwoFactorMethod(result.auth.twoFactorMethod));
              this.message.set('');
              this.focusTwoFactorInputSoon();
              return;
            }
            this.qrMessage.set('Approved. Signing you in…');
            if (this.qrPollHandle) clearTimeout(this.qrPollHandle);
            if (this.auth.isAdmin() && !this.returnUrl.startsWith('/sso/authorize?')) void this.router.navigate(['/admin']);
            else void this.router.navigateByUrl(this.returnUrl);
            return;
          }
          this.scheduleQrPoll();
        },
        error: (err) => {
          this.qrMessage.set(this.qrErrorMessage(err, 'QR sign-in expired. Generate a new code.'));
          this.qrChallengeId = '';
          this.qrSecret = '';
        }
      });
    }, 1800);
  }

  private qrErrorMessage(error: any, fallback: string): string {
    if (typeof error?.error === 'string' && error.error.trim()) return error.error.trim();
    if (typeof error?.error?.message === 'string' && error.error.message.trim()) return error.error.message.trim();
    return fallback;
  }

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
          this.message.set('');
          this.focusTwoFactorInputSoon();
          return;
        }
        if (this.auth.isAdmin() && !this.returnUrl.startsWith('/sso/authorize?')) {
          void this.router.navigate(['/admin']);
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
        const loginMessage = this.resolveLoginErrorMessage(err);
        if (this.isBlockedAccountMessage(loginMessage)) {
          this.message.set('Your Account is blocked. Please contact PristaTech.');
          return;
        }
        this.message.set(loginMessage);
      }
    });
  }

  verifyTwoFactor(): void {
    const code = this.twoFactorCode.trim();
    if (this.loading()) return;
    if (!this.twoFactorToken || !code) {
      this.message.set('Enter the two-step verification code.');
      return;
    }

    this.loading.set(true);
    const submittedToken = this.twoFactorToken;
    this.auth.verifyTwoFactor(submittedToken, code).subscribe({
      next: result => {
        if (this.twoFactorToken !== submittedToken) return;
        this.loading.set(false);
        if (result.requiresTwoFactor) {
          this.twoFactorCode = '';
          if (result.twoFactorMethod !== 'admin_setup' || !result.twoFactorToken ||
              !result.setupQrCodeDataUrl?.startsWith('data:image/png;base64,') || !result.setupManualKey) {
            this.cancelTwoFactor();
            this.message.set('Authenticator setup could not start. Please sign in again.');
            return;
          }
          this.twoFactorToken = result.twoFactorToken;
          this.adminSetup.set({ image: result.setupQrCodeDataUrl, key: result.setupManualKey });
          this.message.set('');
          this.focusTwoFactorInputSoon();
          return;
        }
        this.adminSetup.set(null);
        this.awaitingTwoFactor.set(false);
        this.twoFactorToken = '';
        this.twoFactorCode = '';
        if (this.auth.isAdmin() && !this.returnUrl.startsWith('/sso/authorize?')) {
          void this.router.navigate(['/admin']);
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

  cancelTwoFactor(): void {
    this.adminSetup.set(null);
    this.awaitingTwoFactor.set(false);
    this.twoFactorToken = '';
    this.twoFactorCode = '';
    this.loading.set(false);
    this.message.set('');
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

  twoFactorInstruction(): string {
    const method = this.twoFactorMethodLabel();
    if (method === 'Send code to Gmail') {
      return 'Check your email for a one-time password code';
    }
    if (method === 'Google Authenticator' || method === 'Third-party app') {
      return 'Check your preferred one-time password application for a code';
    }
    return 'Enter your one-time password code to continue';
  }

  private focusTwoFactorInputSoon(): void {
    setTimeout(() => this.twoFactorInput?.nativeElement.focus(), 0);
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

  private isBlockedAccountMessage(message: string): boolean {
    const normalized = message.toLowerCase();
    return normalized.includes('account is blocked') || normalized.includes('account has been blocked');
  }
}
