import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, finalize, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { SoftwareAppsService } from '../core/software-apps.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-my-apps-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="my-shell">
      @if (showAccountBreadcrumb()) {
        <p class="breadcrumb">
          <a routerLink="/account">Account</a>
          <span class="sep">/</span>
          <span class="active">My Apps</span>
        </p>
      }
      <header class="my-header">
        <h1>My Applications</h1>
        <div class="my-actions">
          <a class="link" routerLink="/software">Browse Apps</a>
        </div>
      </header>

      @if (installedApps().length === 0) {
        <div class="empty">
          <h2>No apps yet</h2>
          <p>Add apps from the Prista Apps page and they will appear here.</p>
          <a class="btn" routerLink="/software">Go to Prista Apps</a>
        </div>
      } @else {
        <div class="grid" aria-label="Installed apps">
          @for (app of installedApps(); track app.softwareAppId) {
            <article class="card">
              <div class="icon" [style.background]="app.iconBackground || '#eef2ff'" aria-hidden="true">
                <span>{{ app.iconGlyph || 'A' }}</span>
              </div>
              <h3>{{ app.name }}</h3>
              <p class="subtitle">{{ app.subtitle }}</p>
              @if (app.licenseEndOn) {
                <p class="license-line" [class.expired]="app.isLicenseExpired">
                  License valid until: {{ formatDate(app.licenseEndOn) }}
                </p>
              }
              @if (planTypeLabel(app.softwareAppId)) {
                <div class="plan-meta" aria-label="Plan details">
                  <span>{{ planTypeLabel(app.softwareAppId) }}</span>
                  @if (licenseCount(app.softwareAppId) !== null) {
                    <span>{{ licenseCount(app.softwareAppId) }} {{ licenseCount(app.softwareAppId) === 1 ? 'License' : 'Licenses' }}</span>
                  }
                </div>
              }
              @if (remainingLicenses(app.softwareAppId) !== null) {
                <p class="remaining-line">
                  Remaining Licenses: {{ remainingLicenses(app.softwareAppId) }}
                </p>
              }
              <div class="card-actions">
                @if (app.launchUrl) {
                  <button
                    type="button"
                    class="btn"
                    [disabled]="isOpening(app.softwareAppId)"
                    (click)="onOpen(app.softwareAppId)">
                    {{ isOpening(app.softwareAppId) ? 'Opening...' : 'Open' }}
                  </button>
                } @else {
                  <span class="btn subscribed" aria-disabled="true">Subscribed</span>
                }
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    :host { display: block; }
    .my-shell {
      padding: 1.6rem 2rem 2.6rem;
      font-family: 'Manrope', 'Segoe UI', sans-serif;
      background: #fff;
      min-height: 60vh;
    }
    .breadcrumb {
      margin: 0 0 .9rem;
      font-size: 1.28rem;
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
    .my-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.2rem;
    }
    h1 { margin: 0; font-size: 2rem; letter-spacing: -0.02em; }
    .link { color: #ff0000; font-weight: 800; text-decoration: none; }
    .link:hover { text-decoration: underline; }

    .grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(220px, 1fr));
      gap: 1.2rem;
    }
    .card {
      border: 1px solid rgba(15, 23, 42, 0.16);
      border-radius: 1.1rem;
      padding: 1.1rem 1rem 1.2rem;
      background: #fff;
      box-shadow: 0 16px 28px rgba(15, 23, 42, 0.08);
      display: grid;
      gap: .55rem;
      min-height: 300px;
    }
    .icon {
      width: 140px;
      height: 140px;
      border-radius: 28px;
      display: grid;
      place-items: center;
      margin: .2rem 0 .15rem;
      box-shadow: 0 16px 26px rgba(15, 23, 42, 0.14);
    }
    .icon span {
      font-weight: 900;
      font-size: 3.1rem;
      color: rgba(15, 23, 42, 0.78);
    }
    h3 { margin: .2rem 0 0; font-size: 1.15rem; }
    .subtitle { margin: 0; color: rgba(15, 23, 42, 0.68); line-height: 1.35; }
    .license-line { margin: 0; font-size: .9rem; color: #065f46; font-weight: 700; }
    .license-line.expired { color: #b91c1c; }
    .remaining-line { margin: 0; font-size: .9rem; color: #1d4ed8; font-weight: 700; }
    .plan-meta {
      display: flex;
      flex-wrap: wrap;
      gap: .45rem;
      align-items: center;
    }
    .plan-meta span {
      border: 1px solid #cbd5e1;
      border-radius: 999px;
      background: #f8fafc;
      color: #0f172a;
      padding: .24rem .55rem;
      font-size: .82rem;
      font-weight: 800;
      line-height: 1.2;
    }
    .card-actions {
      margin-top: auto;
      display: grid;
      grid-template-columns: 1fr;
      gap: .8rem;
    }
    .btn {
      border-radius: .75rem;
      border: 0;
      background: #ff0000;
      color: #fff;
      font-weight: 800;
      padding: .75rem 1rem;
      cursor: pointer;
      box-shadow: 0 14px 20px rgba(255, 0, 0, 0.22);
      text-decoration: none;
      display: inline-flex;
      justify-content: center;
      align-items: center;
    }
    .btn:hover { filter: brightness(0.96); transform: translateY(-1px); }
    .btn.subscribed {
      background: #fff5f5;
      color: #a30808;
      box-shadow: none;
      border: 1px solid #f4c7c7;
      cursor: default;
      pointer-events: none;
    }
    .btn.ghost {
      background: #fff;
      color: #ff0000;
      border: 1px solid rgba(255, 0, 0, 0.35);
      box-shadow: 0 12px 18px rgba(15, 23, 42, 0.06);
    }

    .empty {
      border: 1px dashed rgba(15, 23, 42, 0.22);
      border-radius: 1.2rem;
      padding: 2rem;
      max-width: 720px;
      background: linear-gradient(180deg, rgba(255,255,255,0.96), rgba(245, 247, 255, 0.92));
      box-shadow: 0 16px 28px rgba(15, 23, 42, 0.06);
    }
    .empty h2 { margin: 0 0 .35rem; }
    .empty p { margin: 0 0 1.1rem; color: rgba(15, 23, 42, 0.72); }

    @media (max-width: 1100px) { .grid { grid-template-columns: repeat(3, minmax(200px, 1fr)); } }
    @media (max-width: 860px) { .grid { grid-template-columns: repeat(2, minmax(180px, 1fr)); } }
    @media (max-width: 520px) {
      .my-shell { padding: 1.1rem 1rem 2rem; }
      .grid { grid-template-columns: 1fr; }
      .card-actions { grid-template-columns: 1fr; }
    }
  `
})
export class MyAppsPageComponent implements OnInit {
  readonly showAccountBreadcrumb = signal(false);
  readonly remainingByProductId = signal<Map<number, number>>(new Map<number, number>());
  readonly openingAppIds = signal<Set<number>>(new Set<number>());

  constructor(
    readonly apps: SoftwareAppsService,
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly route: ActivatedRoute
  ) {}

  readonly installedApps = computed(() => this.apps.subscribedApps());

  ngOnInit(): void {
    this.showAccountBreadcrumb.set(this.route.snapshot.queryParamMap.get('from') === 'account');
    void this.apps.refreshApps();
    if (this.auth.isAuthenticated()) {
      void this.apps.refreshMyApps();
      this.api.getAssignableSubscriptions()
        .pipe(catchError(() => of([])))
        .subscribe((subs: any) => {
          const map = new Map<number, number>();
          for (const sub of (subs ?? [])) {
            const productId = Number(sub?.productId || 0);
            if (productId <= 0) continue;
            map.set(productId, Math.max(0, Number(sub?.noOfLicenses || 0)));
          }
          this.remainingByProductId.set(map);
        });
    }
  }

  onOpen(softwareAppId: number): void {
    if ((softwareAppId || 0) <= 0 || this.isOpening(softwareAppId)) {
      return;
    }

    this.setOpening(softwareAppId, true);
    this.api.getSoftwareAppLaunchUrl(softwareAppId)
      .pipe(
        catchError(() => of('')),
        finalize(() => this.setOpening(softwareAppId, false))
      )
      .subscribe((launchUrl) => {
        if (!launchUrl) {
          return;
        }
        window.open(launchUrl, '_blank', 'noopener,noreferrer');
      });
  }

  formatDate(value?: string): string {
    if (!value) {
      return '-';
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: '2-digit' });
  }

  remainingLicenses(productId: number): number | null {
    const fromAssignable = this.remainingByProductId().get(productId);
    if (Number.isFinite(fromAssignable as number)) {
      return fromAssignable as number;
    }
    return this.apps.getRemainingLicensesForProduct(productId);
  }

  planTypeLabel(productId: number): string {
    const appPlan = this.installedApps().find((app) => app.softwareAppId === productId)?.planType?.trim();
    if (appPlan) {
      return appPlan;
    }
    const sub = this.apps.getActiveSubscriptionForProduct(productId);
    if (!sub) {
      return this.installedApps().some((app) => app.softwareAppId === productId) ? 'Individual Plan' : '';
    }
    return this.licenseCountFromSubscription(sub) > 1 ? 'Group Plan' : 'Individual Plan';
  }

  licenseCount(productId: number): number | null {
    const appLicenseCount = Number(this.installedApps().find((app) => app.softwareAppId === productId)?.licenseCount ?? 0);
    if (appLicenseCount > 0) {
      return appLicenseCount;
    }
    const sub = this.apps.getActiveSubscriptionForProduct(productId);
    if (!sub) {
      return this.installedApps().some((app) => app.softwareAppId === productId) ? 1 : null;
    }
    return this.licenseCountFromSubscription(sub);
  }

  isOpening(softwareAppId: number): boolean {
    return this.openingAppIds().has(softwareAppId);
  }

  private setOpening(softwareAppId: number, opening: boolean): void {
    this.openingAppIds.update((current) => {
      const next = new Set(current);
      if (opening) {
        next.add(softwareAppId);
      } else {
        next.delete(softwareAppId);
      }
      return next;
    });
  }

  private licenseCountFromSubscription(sub: { noOfLicenses?: number; noOfLicensesAssigned?: number }): number {
    return Math.max(1, Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0));
  }

}
