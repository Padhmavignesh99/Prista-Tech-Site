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
    <section class="my-shell" [class.has-apps]="installedApps().length > 0">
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

        @if (accountContext.isGroupAccount() && apps.groupAppsLoading()) {
          <div class="empty" aria-live="polite">
            <h2>Loading group apps...</h2>
            <p>Checking the licenses assigned to your account.</p>
          </div>
        } @else if (accountContext.isGroupAccount() && apps.groupAppsError()) {
          <div class="empty" role="alert">
            <h2>Unable to load group apps</h2>
            <p>{{ apps.groupAppsError() }}</p>
            <button type="button" class="btn" (click)="reloadGroupApps()">Try again</button>
          </div>
        } @else if (installedApps().length === 0) {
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
                    <article class="app-library-card">
                      <div class="app-card-main">
                        <div class="app-icon" [style.background]="app.iconBackground || '#eef2ff'" aria-hidden="true">
                          <span>{{ app.iconGlyph || app.name.charAt(0) || 'A' }}</span>
                        </div>
                        <div class="app-card-copy">
                          <h3>{{ app.name }}</h3>
                          <p class="subtitle">{{ app.subtitle }}</p>
                          @if (!isGroupPlan(app) || showGroupPlanDetails()) {
                            <div class="pill-row">
                              <span class="plan-line" [class.group]="isGroupPlan(app)">
                                {{ resolvePlanType(app) }}
                              </span>
                              <span class="subscribed-pill">
                                <span class="status-dot" aria-hidden="true"></span>
                                Subscribed
                              </span>
                            </div>
                          }
                          @if (app.licenseEndOn && (!isGroupPlan(app) || showGroupPlanDetails())) {
                            <p class="license-line" [class.expired]="app.isLicenseExpired">
                              <span aria-hidden="true">&#128197;</span>
                              License valid until {{ formatDate(app.licenseEndOn) }}
                            </p>
                          }
                        </div>
                      </div>
                      <div class="card-actions">
                        @if (canOpenApp(app)) {
                          <button
                            type="button"
                            class="btn open-button"
                            [disabled]="launchingAppId() === app.softwareAppId"
                            (click)="openApp(app.softwareAppId)">
                            <span>{{ launchingAppId() === app.softwareAppId ? 'Opening...' : 'Open app' }}</span>
                            @if (launchingAppId() !== app.softwareAppId) {
                              <span class="open-arrow" aria-hidden="true">&#8599;</span>
                            }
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
      background: transparent;
      min-height: calc(100vh - var(--header-height, 5.3rem));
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
      grid-template-columns: repeat(auto-fill, minmax(300px, 410px));
      gap: 1.35rem;
      align-items: stretch;
    }
    .app-library-card {
      position: relative;
      isolation: isolate;
      min-width: 0;
      min-height: 248px;
      padding: 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, .82);
      border-radius: 1.35rem;
      background: #fff !important;
      background-color: #fff !important;
      background-image: none !important;
      box-shadow: 0 14px 38px rgba(15, 23, 42, .16);
      transition: transform 180ms ease, box-shadow 180ms ease;
    }
    .app-library-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 20px 45px rgba(15, 23, 42, .2);
    }
    .app-card-main {
      display: grid;
      grid-template-columns: 104px minmax(0, 1fr);
      align-items: start;
      gap: 1rem;
    }
    .app-icon {
      width: 104px;
      height: 104px;
      border: 1px solid rgba(15, 23, 42, .08);
      border-radius: 22px;
      display: grid;
      place-items: center;
      overflow: hidden;
      box-shadow: 0 9px 20px rgba(15, 23, 42, .13);
    }
    .app-icon span {
      font-weight: 900;
      font-size: 2.65rem;
      color: rgba(15, 23, 42, .78);
    }
    .app-card-copy {
      display: grid;
      align-content: start;
      gap: .45rem;
      min-width: 0;
    }
    h3 {
      margin: 0;
      color: #111827;
      font-size: 1.2rem;
      line-height: 1.25;
      overflow-wrap: anywhere;
    }
    .subtitle {
      display: -webkit-box;
      margin: 0;
      overflow: hidden;
      color: #5f6368;
      font-size: .9rem;
      line-height: 1.4;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }
    .pill-row {
      display: flex;
      align-items: center;
      gap: .4rem;
      flex-wrap: wrap;
      margin-top: .15rem;
    }
    .plan-line {
      width: fit-content;
      margin: 0;
      border: 1px solid #c7d7fe;
      border-radius: 999px;
      padding: .28rem .58rem;
      background: #edf3ff;
      color: #315db5;
      font-size: .74rem;
      font-weight: 800;
      line-height: 1.1;
    }
    .plan-line.group {
      border-color: #bbf7d0;
      background: #ecfdf5;
      color: #047857;
    }
    .license-line {
      display: flex;
      align-items: center;
      gap: .32rem;
      margin: .1rem 0 0;
      color: #23735a;
      font-size: .78rem;
      font-weight: 700;
      line-height: 1.3;
    }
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
    .open-button {
      min-height: 44px;
      justify-content: space-between;
      border: 0 !important;
      border-radius: 999px;
      padding: .7rem 1.15rem;
      background: #d90000 !important;
      color: #fff !important;
      box-shadow: 0 9px 18px rgba(217, 0, 0, .22);
      font-size: .92rem;
    }
    .open-button:hover,
    .open-button:active {
      background: #b90000 !important;
      color: #fff !important;
    }
    .open-button > span { color: #fff !important; }
    .open-arrow {
      display: grid;
      width: 1.55rem;
      height: 1.55rem;
      place-items: center;
      border-radius: 50%;
      background: rgba(255, 255, 255, .18);
      color: #fff;
      font-size: .9rem;
    }
    .subscribed-pill {
      display: inline-flex;
      align-items: center;
      gap: .32rem;
      justify-self: start;
      width: fit-content;
      border-radius: 999px;
      padding: .28rem .58rem;
      font-size: .74rem;
      font-weight: 800;
      color: #065f46;
      background: rgba(236, 253, 243, 0.95);
      border: 1px solid #abefc6;
      line-height: 1.2;
    }
    .status-dot {
      width: .42rem;
      height: .42rem;
      border-radius: 50%;
      background: #16a34a;
      box-shadow: 0 0 0 3px rgba(22, 163, 74, .12);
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

    @media (max-width: 1100px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 700px) { .grid { grid-template-columns: 1fr; } }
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
      .app-library-card {
        min-height: 0;
        padding: 1rem;
        gap: .9rem;
        border-radius: 1.15rem;
        background: #fff !important;
        box-shadow: 0 12px 28px rgba(15, 23, 42, .16);
      }
      .app-library-card:hover { transform: none; }
      .app-card-main {
        grid-template-columns: 82px minmax(0, 1fr);
        gap: .85rem;
      }
      .app-icon {
        width: 82px;
        height: 82px;
        border-radius: 18px;
        box-shadow: 0 7px 16px rgba(15, 23, 42, .12);
      }
      .app-icon span { font-size: 2.1rem; }
      h3 { font-size: 1.08rem; }
      .subtitle { font-size: .86rem; }
      .pill-row { gap: .5rem; }
      .plan-line, .subscribed-pill { padding: .32rem .72rem; font-size: .78rem; }
      .plan-line { color: #007c78; border-color: #b7f1e9; background: #f2fffd; }
      .plan-line.group { color: #007c78; border-color: #b7f1e9; background: #f2fffd; }
      .subscribed-pill { color: #007c78; border-color: #b7f1e9; background: #f2fffd; }
      .license-line { font-size: .78rem; color: #004d4b; }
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

  reloadGroupApps(): void {
    const groupId = this.accountContext.selectedGroupId();
    if (groupId > 0) {
      void this.apps.refreshGroupApps(groupId);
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
