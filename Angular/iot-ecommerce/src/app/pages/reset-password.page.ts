import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-reset-password-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mini-box">
      <img src="/nav-logo.svg" alt="PristaTech logo" class="brand-mark" />
      <h3>Reset Password</h3>
      <p class="hint">Choose a new password for your account.</p>
      <label>Email</label>
      <input [(ngModel)]="email" type="email" name="reset_email" autocomplete="off" readonly />
      <label>New password</label>
      <input
        [(ngModel)]="newPassword"
        type="password"
        name="reset_new_password"
        autocomplete="new-password"
        autocapitalize="off"
        spellcheck="false"
      />
      <label>Confirm password</label>
      <input
        [(ngModel)]="confirmPassword"
        type="password"
        name="reset_confirm_password"
        autocomplete="new-password"
        autocapitalize="off"
        spellcheck="false"
      />
      <div class="action-row single">
        <button type="button" class="login-btn" (click)="save()" [disabled]="loading()">Save &amp; Close</button>
      </div>
      @if (error()) {
        <p class="error">{{ error() }}</p>
      }
      @if (message()) {
        <p class="success">{{ message() }}</p>
      }
    </div>
  `,
  styles: `
    .mini-box {
      position: relative;
      margin: 3rem auto;
      width: min(92vw, 400px);
      border-radius: 1rem;
      background: rgba(6, 37, 61, .9);
      border: 1px solid rgba(189, 231, 255, .78);
      box-shadow: 0 14px 26px rgba(7, 34, 53, .32);
      padding: 1rem;
      display: grid;
      gap: .55rem;
      color: #f0fbff;
    }
    .brand-mark {
      width: 74px;
      height: 74px;
      border-radius: 18px;
      box-shadow: 0 10px 24px rgba(0,0,0,.3);
      align-self: center;
    }
    h3 { margin: 0; font-size: 1.5rem; color: #f4fcff; text-align: center; }
    .hint { margin: 0; color: #d3e9f7; font-size: .9rem; }
    label { font-weight: 700; font-size: .92rem; color: #fff; }
    input {
      border: 1px solid rgba(197, 232, 252, .84);
      border-radius: .55rem;
      padding: .52rem;
      background: rgba(229, 245, 255, .88);
      color: #0a2636;
    }
    input[readonly] { background: rgba(229, 245, 255, .6); }
    .action-row { margin-top: .3rem; display: grid; gap: .55rem; }
    .action-row.single { grid-template-columns: 1fr; }
    .action-row button { margin: 0; }
    .error { margin: 0; color: #ffb2b2; font-weight: 700; }
    .success { margin: 0; color: #b6ffd0; font-weight: 700; }
    @media (max-width: 700px) {
      .mini-box {
        position: fixed;
        left: 50%;
        top: 50%;
        width: min(calc(100vw - 1.5rem), 360px);
        margin: 0;
        padding: 2rem 1.5rem 1.5rem;
        transform: translate(-50%, -50%);
        border: 1px solid rgba(148, 163, 184, .24);
        border-radius: 10px;
        background: linear-gradient(145deg, rgba(20, 37, 61, .98), rgba(10, 22, 40, .98));
        box-shadow: 0 18px 45px rgba(2, 10, 25, .45);
      }
      .brand-mark { display: none; }
      h3 {
        margin: 0 0 .35rem;
        text-align: left;
        color: #dce9ff;
        font-size: 1.65rem;
      }
      .hint {
        margin: 0 0 1rem;
        color: #bdc9d9;
        line-height: 1.5;
      }
      label {
        color: #8ec5e8;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: .75rem;
        letter-spacing: .08em;
        text-transform: uppercase;
      }
      input {
        min-height: 46px;
        border-color: #cbd5e1;
        border-radius: 6px;
        background: #fff;
        color: #172033;
      }
      input[readonly] { background: #eef2f7; }
      .action-row { margin-top: 1rem; }
      .login-btn {
        width: 100%;
        min-height: 44px;
        border-color: #fff;
        border-radius: 6px;
        background: #fff;
        color: #c92734;
        box-shadow: 0 5px 16px rgba(255, 255, 255, .12);
      }
    }
  `
})
export class ResetPasswordPageComponent implements OnInit {
  email = '';
  token = '';
  newPassword = '';
  confirmPassword = '';
  readonly loading = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  constructor(
    private readonly route: ActivatedRoute,
    private readonly auth: AuthService
  ) {}

  ngOnInit(): void {
    const params = this.route.snapshot.fragment
      ? new URLSearchParams(typeof window === 'undefined' ? this.route.snapshot.fragment : window.location.hash.slice(1)) : this.route.snapshot.queryParamMap;
    this.email = params.get('email')?.trim().toLowerCase() ?? '';
    this.token = params.get('token')?.trim() ?? '';
    if (this.token && typeof window !== 'undefined') history.replaceState(history.state, '', window.location.pathname);

    if (!this.email || !this.token) {
      this.error.set('Reset link is invalid. Please request a new one.');
    }
  }

  save(): void {
    if (this.loading()) {
      return;
    }

    this.error.set('');
    this.message.set('');

    if (!this.email || !this.token) {
      this.error.set('Reset link is invalid. Please request a new one.');
      return;
    }

    if (!this.newPassword || this.newPassword.length < 8) {
      this.error.set('Password must be at least 8 characters.');
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.error.set('New password and confirm password is not match.');
      return;
    }

    this.loading.set(true);
    this.auth.resetPasswordWithToken(this.email, this.token, this.newPassword).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.message.set(res.message || 'Password reset successfully. You can login now.');
        setTimeout(() => {
          window.close();
        }, 300);
      },
      error: (err) => {
        this.loading.set(false);
        const msg = typeof err?.error === 'string' ? err.error : 'Unable to reset password.';
        this.error.set(msg);
      }
    });
  }
}
