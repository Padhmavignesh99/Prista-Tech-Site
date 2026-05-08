import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-admin-login-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="login-card">
      <h2>Admin Login</h2>
      <p>Use an account with Admin role.</p>
      <label>Email</label>
      <input [(ngModel)]="email" type="email" />
      <label>Password</label>
      <input [(ngModel)]="password" type="password" />
      <button (click)="login()" [disabled]="loading()">Login</button>
      @if (message()) {
        <p class="message">{{ message() }}</p>
      }
    </section>
  `,
  styles: `
    .login-card { width: min(460px, 100%); margin: 1.2rem auto; background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; display: grid; gap: .45rem; }
    h2 { margin: 0; color: #173e4a; }
    p { margin: 0 0 .5rem; color: #55727d; }
    label { font-weight: 600; color: #2d5763; }
    input { border: 1px solid #bcd1da; border-radius: .55rem; padding: .5rem; }
    button { margin-top: .6rem; background: #0f7589; color: #fff; border: none; border-radius: .55rem; padding: .55rem; cursor: pointer; }
    .message { color: #0f5563; font-weight: 600; }

    @media (max-width: 767px) {
      .login-card { margin: .75rem auto; padding: .85rem; }
    }
  `
})
export class AdminLoginPageComponent {
  email = 'admin@pristatech.com';
  password = 'Admin@12345';
  readonly loading = signal(false);
  readonly message = signal('');

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  login(): void {
    this.loading.set(true);
    this.message.set('');
    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.loading.set(false);
        if (!this.auth.isAdmin()) {
          this.message.set('This account does not have admin access.');
          return;
        }
        void this.router.navigate(['/admin'], { queryParams: { tab: 'products' } });
      },
      error: () => {
        this.loading.set(false);
        this.message.set('Invalid credentials or no admin role.');
      }
    });
  }
}
