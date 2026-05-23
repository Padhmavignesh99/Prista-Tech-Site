import { AfterViewInit, Component, ElementRef, OnInit, ViewChild, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { appConfigValues } from '../core/config';
import { GoogleIdentityService } from '../core/google-identity.service';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mini-box">
      <h3>Register</h3>
      <!-- Prevent browser autofill from injecting stale credentials -->
      <input type="text" name="fake_user" autocomplete="username" style="position:absolute;left:-9999px;opacity:0;height:0;width:0" />
      <input type="password" name="fake_pass" autocomplete="current-password" style="position:absolute;left:-9999px;opacity:0;height:0;width:0" />
      <label>Full Name</label>
      <input
        #fullNameInput
        [(ngModel)]="fullName"
        type="text"
        name="register_full_name"
        autocomplete="off"
        autocapitalize="words"
        spellcheck="false"
        (input)="markUserInteracted()"
        (focus)="markUserInteracted()"
      />
      <label>Email</label>
      <input
        #emailInput
        [(ngModel)]="email"
        type="email"
        name="register_email"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        (input)="markUserInteracted()"
        (focus)="markUserInteracted()"
      />
      <label>Alternate Email Id</label>
      <input
        [(ngModel)]="alternateEmailId"
        type="email"
        name="register_alternate_email"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        (input)="markUserInteracted()"
        (focus)="markUserInteracted()"
      />
      <label>Password</label>
      <input
        #passwordInput
        [(ngModel)]="password"
        type="password"
        name="register_password"
        autocomplete="new-password"
        autocapitalize="off"
        spellcheck="false"
        (focus)="markUserInteracted()"
        (input)="onPasswordInput()"
      />
      @if (showPasswordHint()) {
        <p class="hint">
          Password must be at least 8 characters and include uppercase, lowercase, number, and special character.
        </p>
      }
      <label>Profile Picture</label>
      <input type="file" accept="image/*" (change)="onImageSelected($event)" />
      @if (profileImageDataUrl) {
        <img class="preview" [src]="profileImageDataUrl" alt="Profile preview" />
      }
      <button type="button" class="save-btn" (click)="register()" [disabled]="loading()">Save</button>
      <div class="oauth-divider"><span>or</span></div>
      <div id="google-register-button" class="google-btn-wrap"></div>
      <div class="alt-row alt-row-right">
        <button type="button" class="text-link" routerLink="/login">Already have an account? Login</button>
      </div>
      @if (message()) {
        <p class="message">{{ message() }}</p>
      }
    </div>
  `,
  styles: `
    .mini-box {
      position: fixed;
      right: 2.6rem;
      top: 50%;
      transform: translateY(-50%);
      width: min(92vw, 380px);
      max-height: calc(100vh - 2rem);
      overflow: auto;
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
    .hint { margin: 0; font-size: .78rem; line-height: 1.25; color: rgba(240, 251, 255, .9); }
    .preview { width: 74px; height: 74px; object-fit: cover; border-radius: 999px; border: 1px solid rgba(197, 232, 252, .84); }
    button { margin-top: .3rem; }
    .save-btn {
      justify-self: end;
      width: 136px;
      padding: .38rem .75rem;
      font-size: .96rem;
    }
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
    .alt-row-right { justify-content: flex-end; }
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
    .text-link:hover { color: #ffffff !important; text-decoration-thickness: 2px; }
    .message { margin: 0; font-weight: 600; color: #f6feff; }
    @media (max-width: 700px) {
      .mini-box {
        right: .8rem;
        left: .8rem;
        width: auto;
      }
    }
  `
})
export class RegisterPageComponent implements AfterViewInit, OnInit {
  @ViewChild('fullNameInput') private fullNameInput?: ElementRef<HTMLInputElement>;
  @ViewChild('emailInput') private emailInput?: ElementRef<HTMLInputElement>;
  @ViewChild('passwordInput') private passwordInput?: ElementRef<HTMLInputElement>;

  fullName = '';
  email = '';
  alternateEmailId = '';
  password = '';
  profileImageDataUrl = '';
  readonly loading = signal(false);
  readonly message = signal('');
  readonly passwordTouched = signal(false);
  readonly userInteracted = signal(false);
  readonly canSubmit = computed(() => {
    const fullName = this.fullName.trim();
    const email = this.email.trim();
    const password = this.password.trim();
    return !!fullName && !!email && !!password && this.isPasswordStrong(password);
  });

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly googleIdentity: GoogleIdentityService
  ) {}

  ngOnInit(): void {
    this.resetForm();
  }

  ngAfterViewInit(): void {
    this.clearAutofillOnce();
    void this.googleIdentity
      .renderButton('google-register-button', appConfigValues.googleClientId, (credential) => this.googleLogin(credential))
      .catch(() => {
        this.message.set('Google login is not configured.');
      });
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.profileImageDataUrl = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  }

  register(): void {
    const fullName = this.fullName.trim();
    const email = this.email.trim();
    const password = this.password.trim();

    if (!fullName || !email || !password) {
      this.message.set('Please fill all required fields.');
      return;
    }

    if (/\s/.test(password)) {
      this.message.set('Password cannot contain spaces.');
      return;
    }

    if (!this.isPasswordStrong(password)) {
      this.message.set('Password does not meet requirements.');
      return;
    }

    this.loading.set(true);
    this.message.set('');
    this.auth.register(fullName, email, this.alternateEmailId || undefined, password, this.profileImageDataUrl || undefined).subscribe({
      next: () => {
        this.loading.set(false);
        this.message.set('Registration successful. Check your email. Redirecting...');
        setTimeout(() => void this.router.navigateByUrl('/login'), 600);
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 0) {
          this.message.set(`API unreachable on ${appConfigValues.apiBaseUrl}.`);
          return;
        }

        const msg = this.formatApiError(err?.error) || this.formatApiError(err);
        this.message.set(msg || `Registration failed (HTTP ${err?.status ?? 'unknown'}).`);
      }
    });
  }

  private googleLogin(idToken: string): void {
    this.loading.set(true);
    this.message.set('');
    this.auth.googleLogin(idToken).subscribe({
      next: () => {
        this.loading.set(false);
        this.message.set('Google account connected. Redirecting...');
        setTimeout(() => void this.router.navigateByUrl('/'), 400);
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 0) {
          this.message.set(`API unreachable on ${appConfigValues.apiBaseUrl}.`);
          return;
        }

        this.message.set('Google registration failed.');
      }
    });
  }

  private isPasswordStrong(value: string): boolean {
    const password = value.trim();
    if (password.length < 8) {
      return false;
    }
    if (/\s/.test(password)) {
      return false;
    }
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasDigit = /\d/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);
    return hasUpper && hasLower && hasDigit && hasSpecial;
  }

  private formatApiError(error: unknown): string {
    if (!error) {
      return '';
    }

    if (typeof error === 'string') {
      return error;
    }

    if (Array.isArray(error)) {
      return error.filter((v) => typeof v === 'string').join(' ');
    }

    if (typeof error === 'object') {
      const obj = error as Record<string, unknown>;
      const message = obj['message'];
      if (typeof message === 'string') {
        return message;
      }

      const nestedError = obj['error'];
      if (nestedError) {
        const nestedMessage = this.formatApiError(nestedError);
        if (nestedMessage) {
          return nestedMessage;
        }
      }

      const directErrors = obj['errors'];
      if (Array.isArray(directErrors)) {
        const text = directErrors.filter((v) => typeof v === 'string').join(' ');
        if (text) {
          return text;
        }
      }

      const title = obj['title'];
      const errors = obj['errors'];
      if (typeof errors === 'object' && errors) {
        const values = Object.values(errors as Record<string, unknown>);
        const flattened = values.flatMap((v) => (Array.isArray(v) ? v : [v]));
        const text = flattened.filter((v) => typeof v === 'string').join(' ');
        if (text) {
          return text;
        }
      }

      if (typeof title === 'string') {
        return title;
      }

      const fallbackMessage = obj['Message'];
      if (typeof fallbackMessage === 'string') {
        return fallbackMessage;
      }
    }

    return '';
  }

  private resetForm(): void {
    this.fullName = '';
    this.email = '';
    this.alternateEmailId = '';
    this.password = '';
    this.profileImageDataUrl = '';
    this.loading.set(false);
    this.message.set('');
    this.passwordTouched.set(false);
    this.userInteracted.set(false);
  }

  markUserInteracted(): void {
    this.userInteracted.set(true);
  }

  onPasswordInput(): void {
    if (!this.passwordTouched()) {
      this.passwordTouched.set(true);
    }
    this.markUserInteracted();
  }

  showPasswordHint(): boolean {
    const pwd = this.password.trim();
    return this.passwordTouched() && pwd.length > 0 && !this.isPasswordStrong(pwd);
  }

  private clearAutofillOnce(): void {
    setTimeout(() => this.forceClearInputsIfAutofilled(), 0);
  }

  private forceClearInputsIfAutofilled(): void {
    if (this.userInteracted()) {
      return;
    }

    const fullNameEl = this.fullNameInput?.nativeElement;
    const emailEl = this.emailInput?.nativeElement;
    const passwordEl = this.passwordInput?.nativeElement;

    const hasAutofill =
      (fullNameEl && fullNameEl.value) ||
      (emailEl && emailEl.value) ||
      (passwordEl && passwordEl.value) ||
      this.fullName ||
      this.email ||
      this.password;

    if (!hasAutofill) {
      return;
    }

    if (fullNameEl) {
      fullNameEl.value = '';
      fullNameEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (emailEl) {
      emailEl.value = '';
      emailEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (passwordEl) {
      passwordEl.value = '';
      passwordEl.setAttribute('readonly', '');
      passwordEl.dispatchEvent(new Event('input', { bubbles: true }));
    }

    this.resetForm();
  }
}
