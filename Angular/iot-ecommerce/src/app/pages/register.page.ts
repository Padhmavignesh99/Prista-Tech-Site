import { AfterViewInit, Component, ElementRef, OnInit, ViewChild, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { appConfigValues } from '../core/config';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="mini-box">
      <h3>Register</h3>
      <p class="auth-kicker">Initialize User Profile v4.0.1</p>
      <!-- Prevent browser autofill from injecting stale credentials -->
      <input type="text" name="fake_user" aria-label="Hidden username field" title="Hidden username field" autocomplete="username" tabindex="-1" style="position:absolute;left:-9999px;opacity:0;height:0;width:0" />
      <input type="password" name="fake_pass" aria-label="Hidden password field" title="Hidden password field" autocomplete="current-password" tabindex="-1" style="position:absolute;left:-9999px;opacity:0;height:0;width:0" />
      <label for="registerFullName">Full Name</label>
      <input
        id="registerFullName"
        #fullNameInput
        [(ngModel)]="fullName"
        type="text"
        name="register_full_name"
        title="Full Name"
        placeholder="Enter full name"
        autocomplete="off"
        autocapitalize="words"
        spellcheck="false"
        (input)="markUserInteracted()"
        (focus)="markUserInteracted()"
      />
      <label for="registerEmail">Email</label>
      <input
        id="registerEmail"
        #emailInput
        [(ngModel)]="email"
        type="email"
        name="register_email"
        title="Email"
        placeholder="Enter email"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        (input)="markUserInteracted()"
        (focus)="markUserInteracted()"
        [class.invalid]="showEmailAlternateMismatch()"
      />
      <label for="registerAlternateEmail">Alternate Email Id</label>
      <input
        id="registerAlternateEmail"
        [(ngModel)]="alternateEmailId"
        type="email"
        name="register_alternate_email"
        title="Alternate Email Id"
        placeholder="Enter alternate email"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        (input)="markUserInteracted()"
        (focus)="markUserInteracted()"
        [class.invalid]="showEmailAlternateMismatch()"
      />
      @if (showEmailAlternateMismatch()) {
        <p class="hint error">Email and alternate email id cannot be the same.</p>
      }
      @if (recoveryChallenge) {
        <label for="recoveryCode">Email verification code</label>
        <input id="recoveryCode" name="recoveryCode" [(ngModel)]="recoveryCode"
          autocomplete="one-time-code" inputmode="numeric" maxlength="6" />
        <button type="button" (click)="recoveryChallenge = ''; recoveryCode = ''">Start again</button>
      }
      <label for="registerPassword">Password</label>
      <input
        id="registerPassword"
        #passwordInput
        [(ngModel)]="password"
        type="password"
        name="register_password"
        title="Password"
        placeholder="Enter password"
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
      <label for="registerConfirmPassword">Confirm Password</label>
      <input
        id="registerConfirmPassword"
        #confirmPasswordInput
        [(ngModel)]="confirmPassword"
        type="password"
        name="register_confirm_password"
        title="Confirm Password"
        placeholder="Re-enter password"
        autocomplete="new-password"
        autocapitalize="off"
        spellcheck="false"
        (focus)="markUserInteracted()"
        (input)="onConfirmPasswordInput()"
        [class.invalid]="showConfirmPasswordMismatch()"
      />
      @if (showConfirmPasswordMismatch()) {
        <p class="hint error">Password and confirm password must match.</p>
      }
      <label for="registerProfilePicture">Profile Picture</label>
      <input id="registerProfilePicture" name="register_profile_picture" title="Profile Picture" type="file" accept="image/*" (change)="onImageSelected($event)" />
      @if (profileImageDataUrl) {
        <img class="preview" [src]="profileImageDataUrl" alt="Profile preview" />
      }
      @if (message()) {
        <p class="message" [class.error]="messageType() === 'error'" [class.success]="messageType() === 'success'" aria-live="polite">
          {{ message() }}
        </p>
      }
      <button type="button" class="save-btn" (click)="register()" [disabled]="loading()">
        {{ loading() ? 'Saving...' : 'Save' }}
      </button>
      <div class="alt-row alt-row-right">
        <button type="button" class="text-link" routerLink="/login">Already have an account? Login</button>
      </div>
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
    .auth-kicker { display: none; }
    label { font-weight: 700; font-size: .92rem; color: #fff; }
    input {
      border: 1px solid rgba(197, 232, 252, .84);
      border-radius: .55rem;
      padding: .52rem;
      background: rgba(229, 245, 255, .88);
      color: #0a2636;
    }
    input.invalid { border-color: #ff6b6b; box-shadow: 0 0 0 2px rgba(255, 107, 107, .22); }
    .hint { margin: 0; font-size: .78rem; line-height: 1.25; color: rgba(240, 251, 255, .9); }
    .hint.error { color: #ffe5e5; font-weight: 700; }
    .preview { width: 74px; height: 74px; object-fit: cover; border-radius: 999px; border: 1px solid rgba(197, 232, 252, .84); }
    button { margin-top: .3rem; }
    .save-btn {
      justify-self: end;
      width: 136px;
      padding: .38rem .75rem;
      font-size: .96rem;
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
    .message {
      margin: .1rem 0 0;
      border-radius: .45rem;
      padding: .48rem .6rem;
      background: rgba(7, 34, 53, .58);
      font-weight: 700;
      color: #f6feff;
    }
    .message.error { background: rgba(127, 29, 29, .72); color: #fff1f2; }
    .message.success { background: rgba(20, 83, 45, .72); color: #ecfdf5; }
    @media (max-width: 700px) {
      .mini-box {
        left:50%; right:auto; top:.75rem;
        width:min(calc(100vw - 1.25rem),360px);
        max-height:calc(100svh - 1.5rem);
        transform:translateX(-50%);
        border:1px solid rgba(127,164,193,.22);
        border-radius:10px;
        background:linear-gradient(155deg,rgba(11,31,51,.98),rgba(13,23,42,.98));
        box-shadow:0 18px 45px rgba(0,0,0,.45);
        padding:1.45rem 1.25rem 1.2rem;
        gap:.62rem;
        scrollbar-width:thin;
        scrollbar-color:#60758d transparent;
      }
      h3 { margin:0; color:#94cfff; font-size:1.65rem; }
      .auth-kicker { display:block; margin:-.25rem 0 .75rem; color:#b4c0d2; letter-spacing:.06em; font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:.76rem; font-weight:700; }
      label { color:#aebbcf; text-transform:uppercase; letter-spacing:.08em; font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:.68rem; }
      label::before { color:#8396ad; margin-right:.35rem; }
      label[for="registerFullName"]::before { content:"♙"; }
      label[for="registerEmail"]::before { content:"@"; }
      label[for="registerAlternateEmail"]::before { content:"✉"; }
      label[for="registerPassword"]::before { content:"♙"; }
      label[for="registerConfirmPassword"]::before { content:"♢"; }
      label[for="registerProfilePicture"]::before { content:"▣"; }
      input { width:100%; min-height:46px; border:1px solid #c7ccd4; border-radius:6px; background:#fff; color:#172033; padding:0 .8rem; font-size:.84rem; }
      input::placeholder { color:#9aa3af; }
      input[type="file"] { padding:.48rem .65rem; color:#606b78; font-size:.72rem; }
      input[type="file"]::file-selector-button { margin-right:.75rem; border:0; border-radius:999px; background:#183453; color:#d7e9ff; padding:.35rem .65rem; font-size:.65rem; font-weight:700; }
      .hint { color:#c9d4e2; font-size:.64rem; }
      .preview { width:58px; height:58px; }
      .save-btn { justify-self:stretch; width:100%; min-height:46px; margin-top:.9rem; border:0!important; border-radius:7px!important; background:#fff!important; color:#db2635!important; box-shadow:none!important; font-size:.78rem; font-weight:800; }
      .save-btn::after { content:"  ›"; font-size:1.6rem; line-height:.5; vertical-align:-.15rem; }
      .alt-row-right { justify-content:center; margin-top:.75rem; }
      .text-link { color:#c0c9d7!important; text-decoration:none; font-size:.72rem; }
      .message { font-size:.68rem; }
    }
  `
})
export class RegisterPageComponent implements AfterViewInit, OnInit {
  @ViewChild('fullNameInput') private fullNameInput?: ElementRef<HTMLInputElement>;
  @ViewChild('emailInput') private emailInput?: ElementRef<HTMLInputElement>;
  @ViewChild('passwordInput') private passwordInput?: ElementRef<HTMLInputElement>;
  @ViewChild('confirmPasswordInput') private confirmPasswordInput?: ElementRef<HTMLInputElement>;

  fullName = '';
  email = '';
  alternateEmailId = '';
  password = '';
  confirmPassword = '';
  profileImageDataUrl = '';
  readonly loading = signal(false);
  readonly message = signal('');
  readonly messageType = signal<'error' | 'success' | 'info'>('info');
  readonly passwordTouched = signal(false);
  readonly confirmPasswordTouched = signal(false);
  readonly userInteracted = signal(false);
  readonly canSubmit = computed(() => {
    const fullName = this.fullName.trim();
    const email = this.email.trim();
    const password = this.password.trim();
    const confirmPassword = this.confirmPassword.trim();
    return !!fullName && !!email && !!password && password === confirmPassword && this.isPasswordStrong(password) && !this.emailsMatch();
  });

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.resetForm();
  }

  ngAfterViewInit(): void {
    this.clearAutofillOnce();
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.profileImageDataUrl = '';
      input.value = '';
      this.setError('Profile picture cannot exceed 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.profileImageDataUrl = typeof reader.result === 'string' ? reader.result : '';
      this.message.set('');
    };
    reader.readAsDataURL(file);
  }

  register(): void {
    const fullName = this.fullName.trim();
    const email = this.email.trim();
    const password = this.password.trim();
    const confirmPassword = this.confirmPassword.trim();

    if (!fullName || !email || !password || !confirmPassword) {
      this.setError('Please fill all required fields.');
      return;
    }

    if (!this.isValidEmail(email)) {
      this.setError('Please enter a valid email address.');
      return;
    }

    if (this.alternateEmailId.trim() && !this.isValidEmail(this.alternateEmailId.trim())) {
      this.setError('Please enter a valid alternate email address.');
      return;
    }

    if (this.emailsMatch()) {
      this.setError('Email and alternate email id cannot be the same.');
      return;
    }

    if (/\s/.test(password)) {
      this.setError('Password cannot contain spaces.');
      return;
    }

    if (!this.isPasswordStrong(password)) {
      this.setError('Password must be at least 8 characters and include uppercase, lowercase, number, and special character.');
      return;
    }

    if (password !== confirmPassword) {
      this.setError('Password and confirm password do not match.');
      return;
    }

    this.loading.set(true);
    this.message.set('');
    this.messageType.set('info');
    this.auth.register(fullName, email, this.alternateEmailId || undefined, password, this.profileImageDataUrl || undefined,
      this.recoveryChallenge || undefined, this.recoveryCode || undefined).subscribe({
      next: (result) => {
        this.loading.set(false);
        if (result.requiresTwoFactor && result.twoFactorToken) {
          this.recoveryChallenge = result.twoFactorToken;
          this.message.set('Enter the code sent to your email to restore your account.');
          return;
        }
        this.messageType.set('success');
        this.message.set('Registration successful. Check your email. Redirecting...');
        setTimeout(() => void this.router.navigateByUrl('/login'), 600);
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 0) {
          this.setError(`API unreachable on ${appConfigValues.apiBaseUrl}.`);
          return;
        }

        const msg = this.formatApiError(err?.error) || this.formatApiError(err);
        this.setError(msg || `Registration failed (HTTP ${err?.status ?? 'unknown'}).`);
      }
    });
  }

  recoveryChallenge = '';
  recoveryCode = '';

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
    this.confirmPassword = '';
    this.profileImageDataUrl = '';
    this.loading.set(false);
    this.message.set('');
    this.messageType.set('info');
    this.passwordTouched.set(false);
    this.confirmPasswordTouched.set(false);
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

  onConfirmPasswordInput(): void {
    if (!this.confirmPasswordTouched()) {
      this.confirmPasswordTouched.set(true);
    }
    this.markUserInteracted();
  }

  showPasswordHint(): boolean {
    const pwd = this.password.trim();
    return this.passwordTouched() && pwd.length > 0 && !this.isPasswordStrong(pwd);
  }

  showConfirmPasswordMismatch(): boolean {
    const password = this.password.trim();
    const confirmPassword = this.confirmPassword.trim();
    return this.confirmPasswordTouched() && !!password && !!confirmPassword && password !== confirmPassword;
  }

  showEmailAlternateMismatch(): boolean {
    return this.userInteracted() && this.emailsMatch();
  }

  private emailsMatch(): boolean {
    const email = this.email.trim().toLowerCase();
    const alternateEmail = this.alternateEmailId.trim().toLowerCase();
    return !!email && !!alternateEmail && email === alternateEmail;
  }

  private isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  }

  private setError(message: string): void {
    this.messageType.set('error');
    this.message.set(message);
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
    const confirmPasswordEl = this.confirmPasswordInput?.nativeElement;

    const hasAutofill =
      (fullNameEl && fullNameEl.value) ||
      (emailEl && emailEl.value) ||
      (passwordEl && passwordEl.value) ||
      (confirmPasswordEl && confirmPasswordEl.value) ||
      this.fullName ||
      this.email ||
      this.password ||
      this.confirmPassword;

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
    if (confirmPasswordEl) {
      confirmPasswordEl.value = '';
      confirmPasswordEl.setAttribute('readonly', '');
      confirmPasswordEl.dispatchEvent(new Event('input', { bubbles: true }));
    }

    this.resetForm();
  }
}
