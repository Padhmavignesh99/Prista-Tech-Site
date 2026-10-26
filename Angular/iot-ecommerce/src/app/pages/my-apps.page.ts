import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AccountContextService } from '../core/account-context.service';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { toImageDataUrl } from '../core/image-data-url';
import { SoftwareApp } from '../core/models';
import { SoftwareAppsService } from '../core/software-apps.service';
import { ToastService } from '../core/toast.service';

type AppFilter = 'all' | 'individual' | 'group';

@Component({
  selector: 'app-my-apps-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './my-apps.page.html',
  styleUrls: ['./my-apps.page.css', './account-dashboard-theme.css']
})
export class MyAppsPageComponent implements OnInit {
  readonly showAccountBreadcrumb = signal(false);
  readonly isLoggedIn = computed(() => this.auth.isAuthenticated());
  readonly launchingAppId = signal(0);
  readonly searchTerm = signal('');
  readonly activeFilter = signal<AppFilter>('all');

  constructor(
    readonly apps: SoftwareAppsService,
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly route: ActivatedRoute,
    readonly accountContext: AccountContextService,
    private readonly toast: ToastService
  ) {}

  readonly installedApps = computed(() =>
    this.accountContext.isGroupAccount() ? this.apps.groupSubscribedApps() : this.apps.subscribedApps()
  );
  readonly individualApps = computed(() => this.installedApps().filter(app => !this.isGroupPlan(app)));
  readonly groupApps = computed(() => this.installedApps().filter(app => this.isGroupPlan(app)));
  readonly filteredApps = computed(() => {
    const filter = this.activeFilter();
    const query = this.searchTerm().trim().toLocaleLowerCase();
    return this.installedApps().filter(app => {
      const matchesPlan = filter === 'all' || (filter === 'group') === this.isGroupPlan(app);
      const matchesSearch = !query || [app.name, app.subtitle, app.code, this.resolvePlanType(app)]
        .some(value => (value || '').toLocaleLowerCase().includes(query));
      return matchesPlan && matchesSearch;
    });
  });
  readonly filteredPlanSections = computed(() => [
    { key: 'individual', title: 'Individual Plan', apps: this.filteredApps().filter(app => !this.isGroupPlan(app)) },
    { key: 'group', title: 'Group Plan', apps: this.filteredApps().filter(app => this.isGroupPlan(app)) }
  ].filter(section => section.apps.length > 0));
  readonly pageTitle = computed(() => this.accountContext.isGroupAccount()
    ? `${this.accountContext.selectedGroup()?.name || 'Group'} Applications`
    : 'My Applications');
  readonly emptyTitle = computed(() => this.accountContext.isGroupAccount() ? 'No group apps yet' : 'No apps yet');
  readonly emptyMessage = computed(() => this.accountContext.isGroupAccount()
    ? 'Apps assigned to this group will appear here.'
    : 'Add apps from the Prista Apps page and they will appear here.');
  readonly showEmptyState = computed(() => this.installedApps().length === 0
    && (!this.accountContext.isGroupAccount()
      || (!this.apps.groupAppsLoading() && !this.apps.groupAppsError())));

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => this.showAccountBreadcrumb.set(params.get('from') === 'account'));
    void this.apps.refreshApps();
    if (this.isLoggedIn()) {
      void this.apps.refreshMyApps();
      const groupId = this.accountContext.selectedGroupId();
      if (groupId > 0) void this.apps.refreshGroupApps(groupId);
    }
  }

  setSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  setPlanFilter(filter: AppFilter): void {
    this.activeFilter.set(filter);
  }

  resetFilters(): void {
    this.searchTerm.set('');
    this.activeFilter.set('all');
  }

  reloadGroupApps(): void {
    const groupId = this.accountContext.selectedGroupId();
    if (groupId > 0) void this.apps.refreshGroupApps(groupId);
  }

  openApp(softwareAppId: number): void {
    if (softwareAppId <= 0 || this.launchingAppId() > 0) return;
    const isMobile = window.innerWidth <= 700 || (typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
    const launchWindow = isMobile ? null : window.open('about:blank', '_blank');
    if (launchWindow) {
      launchWindow.opener = null;
      launchWindow.document.title = 'Opening application...';
    }
    const groupId = this.accountContext.isGroupAccount() ? this.accountContext.selectedGroupId() : undefined;
    this.launchingAppId.set(softwareAppId);
    this.api.getSoftwareAppLaunchUrl(softwareAppId, groupId).pipe(finalize(() => this.launchingAppId.set(0))).subscribe({
      next: launchUrl => {
        if (!launchUrl) {
          launchWindow?.close();
          this.toast.show('This application does not have a launch URL configured.');
        } else if (launchWindow) {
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
    if (!value) return '-';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: '2-digit' });
  }

  resolvePlanType(app: { planType?: string; licenseCount?: number }): string {
    const planType = (app.planType || '').trim();
    return planType || (Number(app.licenseCount || 0) > 1 ? 'Group Plan' : 'Individual Plan');
  }

  isGroupPlan(app: Pick<SoftwareApp, 'planType' | 'licenseCount'>): boolean {
    return this.resolvePlanType(app).toLowerCase().includes('group');
  }

  canOpenApp(app: Pick<SoftwareApp, 'softwareAppId' | 'isLicenseExpired' | 'siteUrl' | 'launchUrl' | 'planType' | 'licenseCount'>): boolean {
    const softwareAppId = Number(app.softwareAppId || 0);
    if (softwareAppId <= 0) return false;
    if (this.isGroupPlan(app) && !this.accountContext.isGroupAccount()) return false;
    return Boolean(this.apps.getActiveSubscriptionForProduct(softwareAppId)) || app.isLicenseExpired !== true;
  }

  appLogo(app: Pick<SoftwareApp, 'logoFileNameBase64'>): string {
    return toImageDataUrl(app.logoFileNameBase64);
  }
}
