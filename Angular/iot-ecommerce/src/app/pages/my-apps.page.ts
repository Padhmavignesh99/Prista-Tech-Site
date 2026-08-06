import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiService } from '../core/api.service';
import { SoftwareAppsService } from '../core/software-apps.service';
import { AuthService } from '../core/auth.service';
import { AccountContextService } from '../core/account-context.service';
import { SoftwareApp } from '../core/models';
import { ToastService } from '../core/toast.service';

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
      @if (!isLoggedIn()) {
        <div class="login-gate" aria-live="polite">
          <div class="empty centered">
            <h2>Login to view your apps</h2>
            <p>Sign in to see your assigned apps, group apps, and license details here.</p>
            <a class="btn" routerLink="/login" [queryParams]="{ returnUrl: '/my-apps' }">Go to Login</a>
          </div>
        </div>
      } @else {
        <header class="my-header">
          <h1>{{ pageTitle() }}</h1>
          @if (!accountContext.isGroupAccount()) {
            <div class="my-actions">
              <a class="link" routerLink="/software">Browse Apps</a>
            </div>
          }
        </header>

        @if (installedApps().length === 0) {
          <div class="empty">
            <h2>{{ emptyTitle() }}</h2>
            <p>{{ emptyMessage() }}</p>
            <a class="btn" routerLink="/software">Go to Prista Apps</a>
          </div>
        } @else {
          <div class="plans-stack" aria-label="Installed apps">
            @for (section of planSections(); track section.title) {
              <section class="plan-section" [attr.aria-label]="section.title">
                @if (section.title) {
                  <h2 class="plan-heading">{{ section.title }}</h2>
                }
                <div class="grid">
                  @for (app of section.apps; track app.appPlanKey || app.softwareAppId + ':' + $index) {
                    <article class="card">
                      <div class="icon" [style.background]="app.iconBackground || '#eef2ff'" aria-hidden="true">
                        <span>{{ app.iconGlyph || 'A' }}</span>
                      </div>
                      <h3>{{ app.name }}</h3>
                      <p class="subtitle">{{ app.subtitle }}</p>
                      @if (!isGroupPlan(app) || showGroupPlanDetails()) {
                        <div class="plan-row">
                        <div class="pill-row">
                          <p class="plan-line" [class.group]="isGroupPlan(app)">
                            {{ resolvePlanType(app) }}
                          </p>
                          <span class="subscribed-pill">Subscribed</span>
                        </div>
                        </div>
                      }
                      @if (app.licenseEndOn && (!isGroupPlan(app) || showGroupPlanDetails())) {
                        <p class="license-line" [class.expired]="app.isLicenseExpired">
                          License valid until: {{ formatDate(app.licenseEndOn) }}
                        </p>
                      }
                      <div class="card-actions">
                        @if (canOpenApp(app)) {
                          <button
                            type="button"
                            class="btn"
                            [disabled]="launchingAppId() === app.softwareAppId"
                            (click)="openApp(app.softwareAppId)">
                            {{ launchingAppId() === app.softwareAppId ? 'Opening...' : 'Open' }}
                          </button>
                        }
                      </div>
                    </article>
                  }
                </div>
              </section>
            }
          </div>
        }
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
    .login-gate {
      min-height: calc(100vh - 11rem);
      display: grid;
      place-items: center;
      padding: 3rem 0 1rem;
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

    .plans-stack {
      display: grid;
      gap: 1.6rem;
    }
    .plan-section {
      display: grid;
      gap: .85rem;
    }
    .plan-heading {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 900;
      color: #111827;
      line-height: 1.2;
    }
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
    .plan-row {
      display: grid;
      gap: .35rem;
    }
    .pill-row {
      display: flex;
      align-items: center;
      gap: .45rem;
      flex-wrap: wrap;
    }
    .plan-line {
      width: fit-content;
      margin: 0;
      border: 1px solid #bfdbfe;
      border-radius: 999px;
      padding: .32rem .62rem;
      background: #eff6ff;
      color: #1d4ed8;
      font-size: .82rem;
      font-weight: 800;
      line-height: 1;
    }
    .plan-line.group {
      border-color: #bbf7d0;
      background: #ecfdf5;
      color: #047857;
    }
    .license-line { margin: 0; font-size: .9rem; color: #065f46; font-weight: 700; }
    .license-line.expired { color: #b91c1c; }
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
    .btn:disabled { cursor: wait; opacity: .7; transform: none; }
    .subscribed-pill {
      display: inline-flex;
      align-items: center;
      justify-self: start;
      width: fit-content;
      border-radius: 999px;
      padding: .22rem .55rem;
      font-size: .78rem;
      font-weight: 800;
      color: #065f46;
      background: rgba(236, 253, 243, 0.95);
      border: 1px solid #abefc6;
      line-height: 1.2;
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
    .empty.centered {
      width: min(100%, 620px);
      justify-self: center;
      text-align: center;
    }
    .empty.centered .btn {
      width: min(240px, 100%);
      margin-inline: auto;
    }

    @media (max-width: 1100px) { .grid { grid-template-columns: repeat(3, minmax(200px, 1fr)); } }
    @media (max-width: 860px) { .grid { grid-template-columns: repeat(2, minmax(180px, 1fr)); } }
    @media (max-width: 520px) {
      .my-shell { padding: 1.55rem 1.05rem 2.6rem; }
      .login-gate { min-height: calc(100vh - 9rem); padding-top: 2rem; }
      .grid { grid-template-columns: 1fr; }
      .card-actions { grid-template-columns: 1fr; }
      .breadcrumb { display: none; }
      .my-header { margin-bottom: 1.15rem; }
      h1 { font-size: 1.55rem; }
      .link { font-size: .9rem; }
      .plans-stack { gap: 1.25rem; }
      .plan-section { gap: .95rem; }
      .plan-heading { font-size: 1.25rem; }
      .card {
        border: 0;
        border-radius: 0;
        padding: .15rem 0 1.55rem;
        box-shadow: none;
        gap: .7rem;
        min-height: 0;
        border-bottom: 1px solid #edf0f4;
      }
      .icon {
        width: 103px;
        height: 103px;
        border-radius: 18px;
        margin: .3rem 0 .55rem;
        box-shadow: none;
      }
      .icon span { font-size: 2.45rem; }
      h3 { margin: 0; font-size: 1.25rem; }
      .subtitle { font-size: .95rem; line-height: 1.45; }
      .pill-row { gap: .5rem; }
      .plan-line, .subscribed-pill { padding: .32rem .72rem; font-size: .78rem; }
      .plan-line { color: #007c78; border-color: #b7f1e9; background: #f2fffd; }
      .plan-line.group { color: #007c78; border-color: #b7f1e9; background: #f2fffd; }
      .subscribed-pill { color: #007c78; border-color: #b7f1e9; background: #f2fffd; }
      .license-line { font-size: .9rem; font-weight: 500; color: #004d4b; }
      .card-actions {
        display: grid;
        margin-top: .45rem;
        gap: .65rem;
      }
      .card-actions .btn {
        min-height: 2.45rem;
        border-radius: .7rem;
        padding: .55rem 1rem;
        font-size: .95rem;
        box-shadow: 0 10px 18px rgba(255, 0, 0, .18);
      }
    }
  ` 
})
export class MyAppsPageComponent implements OnInit {
  readonly showAccountBreadcrumb = signal(false);
  readonly isLoggedIn = computed(() => this.auth.isAuthenticated());
  readonly launchingAppId = signal(0);

  constructor(
    readonly apps: SoftwareAppsService,
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly route: ActivatedRoute,
    readonly accountContext: AccountContextService,
    private readonly toast: ToastService
  ) {}

  readonly installedApps = computed(() =>
    this.accountContext.isGroupAccount()
      ? this.apps.groupSubscribedApps()
      : this.apps.subscribedApps()
  );
  readonly individualApps = computed(() => this.installedApps().filter((app) => !this.isGroupPlan(app)));
  readonly groupApps = computed(() => this.installedApps().filter((app) => this.isGroupPlan(app)));
  readonly planSections = computed(() => [
    { title: 'Individual Plan', apps: this.individualApps() },
    { title: this.showGroupPlanDetails() ? 'Group Plan' : '', apps: this.groupApps() }
  ].filter((section) => section.apps.length > 0));
  readonly pageTitle = computed(() =>
    this.accountContext.isGroupAccount()
      ? `${this.accountContext.selectedGroup()?.name || 'Group'} Applications`
      : 'My Applications'
  );
  readonly emptyTitle = computed(() =>
    this.accountContext.isGroupAccount() ? 'No group apps yet' : 'No apps yet'
  );
  readonly emptyMessage = computed(() =>
    this.accountContext.isGroupAccount()
      ? 'Apps assigned to this group will appear here.'
      : 'Add apps from the Prista Apps page and they will appear here.'
  );

  ngOnInit(): void {
    this.showAccountBreadcrumb.set(this.route.snapshot.queryParamMap.get('from') === 'account');
    void this.apps.refreshApps();
    if (this.isLoggedIn()) {
      void this.apps.refreshMyApps();
      const groupId = this.accountContext.selectedGroupId();
      if (groupId > 0) {
        void this.apps.refreshGroupApps(groupId);
      }
    }
  }

  openApp(softwareAppId: number): void {
    if (softwareAppId <= 0 || this.launchingAppId() > 0) {
      return;
    }

    // Mobile browsers may keep a blank `_blank` tab open when the async SSO
    // request finishes. Navigate the current page on mobile instead, so the
    // Open button always takes the user to the application in the same screen.
    const isMobile = window.innerWidth <= 700 ||
      (typeof window.matchMedia === 'function' &&
       window.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
    const launchWindow = isMobile ? null : window.open('about:blank', '_blank');
    if (launchWindow) {
      launchWindow.opener = null;
      launchWindow.document.title = 'Opening application...';
    }

    const groupId = this.accountContext.isGroupAccount()
      ? this.accountContext.selectedGroupId()
      : undefined;
    this.launchingAppId.set(softwareAppId);
    this.api.getSoftwareAppLaunchUrl(softwareAppId, groupId)
      .pipe(finalize(() => this.launchingAppId.set(0)))
      .subscribe({
        next: (launchUrl) => {
          if (!launchUrl) {
            launchWindow?.close();
            this.toast.show('This application does not have a launch URL configured.');
            return;
          }

          if (launchWindow) {
            launchWindow.location.replace(launchUrl);
          } else {
            window.location.assign(launchUrl);
          }
        },
        error: () => {
          launchWindow?.close();
          this.toast.show('Unable to open this application. Check your license and try again.');
        }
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

  resolvePlanType(app: { planType?: string; licenseCount?: number }): string {
    const planType = (app.planType || '').trim();
    if (planType) {
      return planType;
    }
    return Number(app.licenseCount || 0) > 1 ? 'Group Plan' : 'Individual Plan';
  }

  isGroupPlan(app: Pick<SoftwareApp, 'planType' | 'licenseCount'>): boolean {
    return this.resolvePlanType(app).toLowerCase().includes('group');
  }

  showGroupPlanDetails(): boolean {
    if (!this.accountContext.isGroupAccount()) {
      return this.apps.mySubscriptions().some((subscription) =>
        (subscription.planType || '').trim().toLowerCase() === 'group plan' ||
        Number(subscription.noOfLicenses || 0) > 1);
    }

    const group = this.accountContext.selectedGroup();
    return this.apps.mySubscriptions().some((subscription) =>
      (subscription.planType || '').trim().toLowerCase() === 'group plan' ||
      Number(subscription.noOfLicenses || 0) > 1) ||
      this.auth.isAdmin() ||
      (Number(group?.createdByUserId || 0) > 0 &&
       Number(group?.createdByUserId) === Number(this.auth.currentUserId()));
  }

  canOpenApp(app: { softwareAppId?: number; isLicenseExpired?: boolean; siteUrl?: string; launchUrl?: string; planType?: string; licenseCount?: number }): boolean {
    const softwareAppId = Number(app.softwareAppId || 0);
    if (softwareAppId <= 0) {
      return false;
    }

    // A group-plan buyer owns the subscription, so the app is visible in the
    // normal user account, but the license is opened only from a group account
    // after it has been assigned to the current group member.
    if (this.isGroupPlan(app) && !this.accountContext.isGroupAccount()) {
      return false;
    }

    // The app payload can be stale while subscriptions are refreshed. For
    // group accounts, an active subscription is authoritative after the API
    // has already restricted the app list to the current assigned member.
    if (this.apps.getActiveSubscriptionForProduct(softwareAppId)) {
      return true;
    }

    return app.isLicenseExpired !== true;
  }

}
