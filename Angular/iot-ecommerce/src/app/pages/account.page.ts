import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Subscription } from '../core/models';

type AccountTile = {
  title: string;
  icon: string;
  tint: string;
  route?: string;
  queryParams?: Record<string, string | number | boolean>;
  adminOnly?: boolean;
  requiresPaidSubscription?: boolean;
};

@Component({
  selector: 'app-account-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="account-shell">
      <h2>Account</h2>

      <div class="tiles-grid">
        @for (tile of tiles(); track tile.title) {
          @if (tile.route) {
            <a class="tile" [routerLink]="tile.route" [queryParams]="tile.queryParams">
              <div class="tile-media">
                <span class="tile-icon" [style.color]="tile.tint" [innerHTML]="tile.icon" aria-hidden="true"></span>
              </div>
              <p>{{ tile.title }}</p>
            </a>
          } @else {
            <div class="tile tile-disabled">
              <div class="tile-media">
                <span class="tile-icon" [style.color]="tile.tint" [innerHTML]="tile.icon" aria-hidden="true"></span>
              </div>
              <p>{{ tile.title }}</p>
            </div>
          }
        }
      </div>
    </section>
  `,
  styles: `
    .account-shell {
      max-width: 1680px;
      margin: 0 auto;
      padding: 1.2rem 1rem 2rem;
      color: #2f2f2f;
    }
    .account-shell h2 {
      margin: 0 0 1rem;
      font-size: 2rem;
      font-weight: 500;
    }
    .tiles-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: .8rem;
    }
    .tile {
      border: 1px solid #d7d7d7;
      border-radius: .85rem;
      background: #f5f5f5;
      padding: .95rem;
      text-decoration: none;
      color: inherit;
      display: grid;
      gap: .75rem;
      min-height: 234px;
      transition: transform .12s ease, box-shadow .12s ease, border-color .12s ease;
    }
    .tile:hover {
      transform: translateY(-2px);
      border-color: #c8c8c8;
      box-shadow: 0 10px 22px rgba(21, 39, 58, .08);
    }
    .tile-disabled {
      opacity: .94;
    }
    .tile-media {
      border-radius: .5rem;
      background: #ececec;
      display: grid;
      place-items: center;
      min-height: 170px;
    }
    .tile-icon {
      display: inline-flex;
      width: 88px;
      height: 88px;
      align-items: center;
      justify-content: center;
      font-size: 3rem;
      line-height: 1;
    }
    .tile-icon :is(svg) {
      width: 100%;
      height: 100%;
      fill: currentColor;
    }
    .tile p {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 500;
      color: #242424;
    }
    @media (max-width: 1200px) {
      .tiles-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 900px) {
      .tiles-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .tile { min-height: 212px; }
      .tile-media { min-height: 148px; }
      .tile-icon { width: 76px; height: 76px; }
    }
    @media (max-width: 560px) {
      .tiles-grid { grid-template-columns: 1fr; }
      .account-shell h2 { font-size: 1.6rem; }
    }
  `
})
export class AccountPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly hasPaidSubscription = signal(false);

  private readonly allTiles: AccountTile[] = [
    { title: 'My Orders', tint: '#1f9d83', icon: '&#128230;', route: '/my-orders' },
    { title: 'My Apps', tint: '#2f8ce6', icon: '&#128187;', route: '/my-apps' },
    { title: 'My Wishlist', tint: '#c64232', icon: '&#10084;', route: '/wishlist' },
    { title: 'Admin', tint: '#5d6d7e', icon: '&#9881;', route: '/admin', adminOnly: true },
    { title: 'Addresses', tint: '#69cf61', icon: '&#127968;', route: '/account/address' },
    { title: 'Purchased Licenses', tint: '#f2be1a', icon: '&#127915;', route: '/account/license', requiresPaidSubscription: true },
    { title: 'Sites', tint: '#c96f46', icon: '&#128205;', route: '/account/location', requiresPaidSubscription: true },
    { title: 'Departments', tint: '#ec3b76', icon: '&#127970;', route: '/account/department', requiresPaidSubscription: true },
    { title: 'Designations', tint: '#b8449a', icon: '&#127991;', route: '/account/designation', requiresPaidSubscription: true },
    { title: 'Employees', tint: '#3b19c7', icon: '&#128101;', route: '/account/employee', requiresPaidSubscription: true },
    { title: 'Assign Licenses', tint: '#2f8ce6', icon: '&#128273;', route: '/account/user', requiresPaidSubscription: true }
  ];

  readonly tiles = computed(() => this.allTiles.filter((tile) =>
    (!tile.adminOnly || this.auth.isAdmin())
    && (!tile.requiresPaidSubscription || this.hasPaidSubscription())
  ));

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.hasPaidSubscription.set(false);
      return;
    }

    this.api.getMySubscriptions().subscribe({
      next: (items) => this.hasPaidSubscription.set(this.containsSoftwarePurchase(items ?? [])),
      error: () => this.hasPaidSubscription.set(false)
    });
  }

  private containsSoftwarePurchase(items: Subscription[]): boolean {
    const now = Date.now();
    return items.some((item) => {
      const endMs = Date.parse(item.expiredOn);
      const notExpired = !Number.isFinite(endMs) || endMs >= now;
      const isPaid = !!item.paymentId || !!(item.razorPayPaymentId || '').trim();
      if (!notExpired || item.isExpired) {
        return false;
      }
      if (item.isActive !== false) {
        return true;
      }
      return isPaid;
    });
  }
}
