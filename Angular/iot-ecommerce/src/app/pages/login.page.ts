import { AfterViewInit, Component, ElementRef, OnInit, ViewChild, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { appConfigValues } from '../core/config';
import { GoogleIdentityService } from '../core/google-identity.service';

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
      <div class="oauth-divider"><span>or</span></div>
      <div id="google-login-button" class="google-btn-wrap"></div>
      <div class="action-row">
        <button type="button" class="home-btn" routerLink="/">Home</button>
        <button type="button" class="login-btn" (click)="login()" [disabled]="loading()">Login</button>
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
    .oauth-divider {
      margin: .2rem 0 0;
      display: grid;
      place-items: center;
      color: rgba(240, 251, 255, .85);
      font-weight: 700;
      font-size: .85rem;
    }
    .google-btn-wrap {
      justify-self: center;
      min-height: 40px;
    }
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
export class LoginPageComponent implements AfterViewInit, OnInit {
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
  private returnUrl = '/';

  constructor(
    private readonly auth: AuthService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly googleIdentity: GoogleIdentityService
  ) {}

  ngOnInit(): void {
    this.resetForm();
    const requestedReturnUrl = this.route.snapshot.queryParamMap.get('returnUrl')?.trim() ?? '';
    this.returnUrl = requestedReturnUrl.startsWith('/') ? requestedReturnUrl : '/';
  }

  ngAfterViewInit(): void {
    this.resetAutofilledValuesSoon();
    void this.googleIdentity
      .renderButton('google-login-button', appConfigValues.googleClientId, (credential) => this.googleLogin(credential))
      .catch(() => {
        this.message.set('Google login is not configured.');
      });
  }

  login(): void {
    this.loading.set(true);
    this.message.set('');
    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.loading.set(false);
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

        this.message.set('Login failed.');
      }
    });
  }

  private googleLogin(idToken: string): void {
    this.loading.set(true);
    this.message.set('');
    this.auth.googleLogin(idToken).subscribe({
      next: () => {
        this.loading.set(false);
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

        this.message.set('Google login failed.');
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
    this.loading.set(false);
    this.message.set('');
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
}
