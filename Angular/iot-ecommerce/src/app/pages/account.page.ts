import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { AccountContextService } from '../core/account-context.service';
import { Order, SoftwareApp, Subscription } from '../core/models';

type AccountTile = {
  title: string;
  icon: string;
  tint: string;
  imageUrl?: string;
  route?: string;
  queryParams?: Record<string, string | number | boolean>;
  adminOnly?: boolean;
  requiresPurchasedSubscription?: boolean;
  requiresBusinessSubscription?: boolean;
};

@Component({
  selector: 'app-account-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="account-shell">
      <div class="account-head">
        <h2>Account</h2>
        <a class="create-group-btn" routerLink="/account/groups/create">
          <span aria-hidden="true">+</span>
          Create Group
        </a>
      </div>

      <div class="tiles-grid">
        @for (tile of tiles(); track tile.title) {
          @if (tile.route) {
            <a class="tile" [class.group-menu-tile]="tile.title === 'Group'" [routerLink]="tile.route" [queryParams]="tile.queryParams">
              <div class="tile-media">
                @if (tile.title === 'Group') {
                  <span class="tile-icon material-groups-icon" [style.color]="tile.tint" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3Zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13Zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.93 1.97 3.45V19h5v-2.5C21 14.17 18.33 13 16 13Z"></path></svg></span>
                } @else if (tile.imageUrl) {
                  <img class="tile-image" [src]="tile.imageUrl" [alt]="tile.title" />
                } @else {
                  <span class="tile-icon" [style.color]="tile.tint" [innerHTML]="tile.icon" aria-hidden="true"></span>
                }
              </div>
              <div class="tile-copy">
                <p>{{ tile.title }}</p>
              </div>
            </a>
          } @else {
            <div class="tile tile-disabled">
              <div class="tile-media">
                @if (tile.title === 'Group') {
                  <span class="tile-icon material-groups-icon" [style.color]="tile.tint" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3Zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13Zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.93 1.97 3.45V19h5v-2.5c0-2.33-3.67-3.5-6-3.5Z"></path></svg></span>
                } @else if (tile.imageUrl) {
                  <img class="tile-image" [src]="tile.imageUrl" [alt]="tile.title" />
                } @else {
                  <span class="tile-icon" [style.color]="tile.tint" [innerHTML]="tile.icon" aria-hidden="true"></span>
                }
              </div>
              <div class="tile-copy">
                <p>{{ tile.title }}</p>
              </div>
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
      margin: 0;
      font-size: 2rem;
      font-weight: 500;
    }
    .account-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin: 0 0 1rem;
    }
    .create-group-btn {
      display: inline-flex;
      align-items: center;
      gap: .45rem;
      border: 1px solid #0d9488;
      border-radius: .45rem;
      background: #0d9488;
      color: #fff;
      padding: .7rem 1rem;
      text-decoration: none;
      font-size: 1rem;
      font-weight: 700;
      line-height: 1;
      white-space: nowrap;
      transition: background .12s ease, border-color .12s ease, transform .12s ease;
    }
    .create-group-btn:hover {
      background: #0f766e;
      border-color: #0f766e;
      transform: translateY(-1px);
    }
    .create-group-btn span {
      display: grid;
      place-items: center;
      width: 1.25rem;
      height: 1.25rem;
      border-radius: 999px;
      background: rgba(255, 255, 255, .18);
      font-size: 1.2rem;
      line-height: 1;
    }
    .tiles-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: .8rem;
    }
    .tile {
      position: relative;
      border: 1px solid #d7d7d7;
      border-radius: .85rem;
      background: #f5f5f5;
      padding: .95rem;
      text-decoration: none;
      color: inherit;
      display: grid;
      gap: .75rem;
      min-height: 234px;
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
    .tile-image {
      width: 158px;
      height: 132px;
      object-fit: contain;
      object-position: center;
      display: block;
      mix-blend-mode: multiply;
      border-radius: .45rem;
      filter: saturate(1.04);
    }
    .account-shell .tile-icon,
    .account-shell .tile-icon:hover,
    .account-shell .tile-image,
    .account-shell .tile-image:hover {
      transform: none !important;
      box-shadow: none !important;
      transition: none !important;
    }
    .account-shell .tile-image:hover {
      filter: saturate(1.04) !important;
    }
    .tile-image[src="/account-my-orders.png"] {
      width: 150px;
      height: 150px;
      border-radius: 0;
      filter: none !important;
      mix-blend-mode: normal;
    }
    .tile-image[src="/account-my-orders.png"]:hover {
      filter: none !important;
    }
    .tile-image[src="/account-wishlist-icon.png"] {
      width: 150px;
      height: 150px;
      border-radius: 0;
      filter: none !important;
      mix-blend-mode: normal;
    }
    .tile-image[src="/account-wishlist-icon.png"]:hover {
      filter: none !important;
    }
    .tile-image[src="/account-my-apps-laptop-icon.png"] {
      width: 185px;
      height: 150px;
      border-radius: 0;
      filter: none !important;
      mix-blend-mode: normal;
    }
    .tile-image[src="/account-my-apps-laptop-icon.png"]:hover {
      filter: none !important;
    }
    .tile-image[src="/account-notifications-bell-icon.png"] {
      width: 150px;
      height: 158px;
      border-radius: 0;
      filter: none !important;
      mix-blend-mode: normal;
    }
    .tile-image[src="/account-notifications-bell-icon.png"]:hover {
      filter: none !important;
    }
    .tile-image[src="/account-security-icon.png"] {
      width: 150px;
      height: 160px;
      border-radius: 0;
      filter: none !important;
      mix-blend-mode: normal;
    }
    .tile-image[src="/account-security-icon.png"]:hover {
      filter: none !important;
    }
    .tile-image[src="/account-address-icon.png"] {
      width: 170px;
      height: 160px;
      border-radius: 0;
      filter: none !important;
      mix-blend-mode: normal;
    }
    .tile-image[src="/account-address-icon.png"]:hover {
      filter: none !important;
    }
    .tile-image[src="/account-groups-icon.png"] {
      width: 145px;
      height: 160px;
      border-radius: 0;
      filter: none !important;
      mix-blend-mode: normal;
    }
    .tile-image[src="/account-groups-icon.png"]:hover {
      filter: none !important;
    }
    .tile p {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 500;
      color: #242424;
    }
    .group-menu-tile { border-color: #b9cde5; background: #f6faff; }
    .group-menu-tile .tile-media { background: #e5f0ff; }
    .group-menu-tile .tile-copy { display: grid; gap: .28rem; }
    .material-groups-icon svg { width: 100%; height: 100%; fill: currentColor; }
    .tile-subtitle { color: #64748b; font-size: .78rem; line-height: 1.25; }
    .group-menu-links { display: flex; flex-wrap: wrap; gap: .45rem; margin-top: .15rem; }
    .group-menu-links a { border: 1px solid #b7cbe3; border-radius: 999px; background: #fff; color: #175a97; padding: .3rem .58rem; font-size: .72rem; font-weight: 700; line-height: 1; text-decoration: none; }
    .group-menu-links a:hover, .group-menu-links a:focus-visible { border-color: #1769b0; background: #1769b0; color: #fff; }
    @media (max-width: 1200px) {
      .tiles-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 900px) {
      .tiles-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .tile { min-height: 212px; }
      .tile-media { min-height: 148px; }
      .tile-icon { width: 76px; height: 76px; }
      .tile-image { width: 136px; height: 114px; }
    }
    @media (max-width: 560px) {
      .account-shell { padding: 1.15rem .65rem 7rem; background: #f8f8ff; min-height: calc(100vh - 4rem); }
      .account-head { align-items: center; margin: 0 .25rem 1rem; }
      .account-shell h2 { font-size: 1.35rem; color: #111827; }
      .create-group-btn { justify-content: center; padding: .45rem .7rem; border-radius: .3rem; font-size: .62rem; }
      .create-group-btn span { display: none; }
      .tiles-grid { grid-template-columns: 1fr; gap: .5rem; }
      .tile { grid-template-columns: 3rem minmax(0, 1fr); align-items: center; min-height: 56px; gap: .65rem; padding: .45rem .6rem; border: 1px solid #cbd5e1; border-radius: .45rem; background: #fff; box-shadow: none; }
      .tile-media { width: 3rem; min-height: 3rem; height: 3rem; border-radius: .25rem; background: #f1f5f9; }
      .tile-icon {
        width: 2.35rem;
        height: 2.35rem;
        max-width: 2.35rem;
        max-height: 2.35rem;
        overflow: hidden;
        font-size: 1.45rem;
        line-height: 1;
      }
      .tile-icon :is(svg) { width: 100%; height: 100%; }
      .tile-image, .tile-image[src="/account-my-orders.png"], .tile-image[src="/account-wishlist-icon.png"], .tile-image[src="/account-my-apps-laptop-icon.png"], .tile-image[src="/account-notifications-bell-icon.png"], .tile-image[src="/account-security-icon.png"], .tile-image[src="/account-address-icon.png"], .tile-image[src="/account-groups-icon.png"] { width: 2.35rem; height: 2.35rem; object-fit: contain; border-radius: .15rem; }
      .tile-copy { min-width: 0; }
      .tile p { font-size: .72rem; line-height: 1.1; color: #111827; }
    }
  `
})
export class AccountPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  readonly accountContext = inject(AccountContextService);

  private readonly hasPurchasedSoftwareAccess = signal(false);
  private readonly hasBusinessLicenseAccess = signal(false);
  private readonly standardUserTiles = new Set([
    'My Orders',
    'My Apps',
    'My Wishlist',
    'Account Profile',
    'Chat',
    'Notifications',
    'Security',
    'Purchased Licenses',
    'Addresses',
    'Group',
  ]);

  private readonly allTiles: AccountTile[] = [
    { title: 'My Orders', tint: '#1f9d83', icon: '', imageUrl: '/account-my-orders.png', route: '/my-orders' },
    { title: 'My Apps', tint: '#2f8ce6', icon: '', imageUrl: '/account-my-apps-laptop-icon.png', route: '/my-apps', queryParams: { from: 'account' } },
    { title: 'My Wishlist', tint: '#c64232', icon: '', imageUrl: '/account-wishlist-icon.png', route: '/wishlist' },
    { title: 'Account Profile', tint: '#0f7589', icon: '&#128100;', route: '/profile', queryParams: { from: 'account' } },
    { title: 'Notifications', tint: '#ef0000', icon: '', imageUrl: '/account-notifications-bell-icon.png', route: '/notifications' },
    { title: 'Security', tint: '#0f7589', icon: '', imageUrl: '/account-security-icon.png', route: '/account/security' },
    { title: 'Admin', tint: '#5d6d7e', icon: '&#9881;', route: '/admin', adminOnly: true },
    { title: 'Addresses', tint: '#69cf61', icon: '', imageUrl: '/account-address-icon.png', route: '/account/address' },
    { title: 'Group', tint: '#1769b0', icon: '', route: '/account/groups', queryParams: { from: 'account' } },
    { title: 'Chat', tint: '#c90018', icon: '&#128172;', route: '/chat' },
    { title: 'Purchased Licenses', tint: '#f2be1a', icon: '&#127915;', route: '/account/license' },
    { title: 'Sites', tint: '#c96f46', icon: '&#128205;', route: '/account/location', requiresBusinessSubscription: true },
    { title: 'Departments', tint: '#ec3b76', icon: '&#127970;', route: '/account/department', requiresBusinessSubscription: true },
    { title: 'Designations', tint: '#b8449a', icon: '&#127991;', route: '/account/designation', requiresBusinessSubscription: true },
    { title: 'Employees', tint: '#3b19c7', icon: '&#128101;', route: '/account/employee', requiresBusinessSubscription: true },
    { title: 'Assign Licenses', tint: '#2f8ce6', icon: '&#128273;', route: '/account/user', requiresPurchasedSubscription: true }
  ];

  readonly tiles = computed(() => {
    const selectedGroupId = this.accountContext.selectedGroupId();
    if (selectedGroupId > 0) {
      return [
        { title: 'My Apps', tint: '#2f8ce6', icon: '', imageUrl: '/account-my-apps-laptop-icon.png', route: '/my-apps', queryParams: { from: 'account' } },
        { title: 'Group', tint: '#1769b0', icon: '', route: '/account/groups', queryParams: { from: 'account' } },
        { title: 'Chat', tint: '#c90018', icon: '&#128172;', route: '/chat' },
      ] satisfies AccountTile[];
    }

    return this.allTiles.filter((tile) => {
    if (this.standardUserTiles.has(tile.title)) {
      return true;
    }

    if (tile.requiresPurchasedSubscription) {
      return this.hasPurchasedSoftwareAccess();
    }

    const isNormalUser = !this.auth.isAdmin() && !this.hasBusinessLicenseAccess();
    if (isNormalUser) {
      return false;
    }

    return (!tile.adminOnly || this.auth.isAdmin())
      && (!tile.requiresBusinessSubscription || this.hasBusinessLicenseAccess());
    });
  });

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.hasPurchasedSoftwareAccess.set(false);
      this.hasBusinessLicenseAccess.set(false);
      return;
    }

    forkJoin({
      subscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of([] as Subscription[]))),
      myApps: this.api.getMySoftwareApps().pipe(catchError(() => of([] as SoftwareApp[]))),
      allApps: this.api.getSoftwareApps().pipe(catchError(() => of([] as SoftwareApp[]))),
      orders: this.api.getMyOrders().pipe(catchError(() => of([] as Order[])))
    }).subscribe({
      next: (res) => {
        const ownedSubscriptions = this.ownedSubscriptions(res.subscriptions ?? []);
        const hasSoftwarePurchase = this.hasSoftwarePurchaseByOwnership(ownedSubscriptions, res.allApps ?? [], res.orders ?? []);
        this.hasPurchasedSoftwareAccess.set(hasSoftwarePurchase);
        this.hasBusinessLicenseAccess.set(hasSoftwarePurchase && this.hasBusinessLicensePlan(ownedSubscriptions));
      },
      error: () => {
        this.hasPurchasedSoftwareAccess.set(false);
        this.hasBusinessLicenseAccess.set(false);
      }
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

  private ownedSubscriptions(subscriptions: Subscription[]): Subscription[] {
    const currentUserId = this.auth.currentUserId();
    return (subscriptions ?? []).filter((x) => {
      const createdBy = Number(x.createdBy || 0);
      return currentUserId > 0 && createdBy > 0 && createdBy === currentUserId;
    });
  }

  private hasSoftwarePurchaseByOwnership(
    ownedSubscriptions: Subscription[],
    allApps: SoftwareApp[],
    orders: Order[]
  ): boolean {
    if (this.containsSoftwarePurchase(ownedSubscriptions)) {
      return true;
    }

    const softwareIds = new Set((allApps ?? []).map((x) => x.softwareAppId).filter((x) => x > 0));
    if (softwareIds.size === 0) {
      return false;
    }

    return (orders ?? []).some((order) =>
      order.status === 2 &&
      order.paymentStatus === 2 &&
      (order.items ?? []).some((item) => softwareIds.has(item.productId))
    );
  }

  private hasBusinessLicensePlan(subscriptions: Subscription[]): boolean {
    const now = Date.now();
    return subscriptions.some((item) => {
      const endMs = Date.parse(item.expiredOn);
      const notExpired = !Number.isFinite(endMs) || endMs >= now;
      if (!notExpired || item.isExpired || item.isActive === false) {
        return false;
      }
      return Math.max(Number(item.noOfLicensesAssigned || 0), Number(item.noOfLicenses || 0)) > 1;
    });
  }
}
