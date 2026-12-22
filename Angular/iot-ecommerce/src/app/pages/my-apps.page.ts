import { appHandoff } from '../core/handoff-url';
import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AccountContextService } from '../core/account-context.service';
import { ApiService, PurchasedAppConnection } from '../core/api.service';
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
  readonly appConnections = signal<PurchasedAppConnection[]>([]);
  readonly connectionsLoading = signal(false);
  readonly connectionError = signal('');
  readonly connectingAppId = signal(0);
  readonly suggestedConnectAppId = signal(0);
  readonly suggestedGroupId = signal<number | null>(null);
  readonly failedLogoSources = signal<ReadonlySet<string>>(new Set());
  private connectionsRequestVersion = 0;
  readonly suggestedConnection = computed(() => this.appConnections().find(value => value.softwareAppId === this.suggestedConnectAppId()
    && (value.groupId ?? null) === this.suggestedGroupId()));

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
    this.route.queryParamMap.subscribe(params => {
      this.showAccountBreadcrumb.set(params.get('from') === 'account');
      this.suggestedConnectAppId.set(Number(params.get('connectApp')) || 0);
      this.suggestedGroupId.set(Number(params.get('groupId')) || null);
    });
    void this.apps.refreshApps();
    if (this.isLoggedIn()) {
      void this.apps.refreshMyApps();
      this.refreshConnections();
      this.finishGoogleConnection();
      const groupId = this.accountContext.selectedGroupId();
      if (groupId > 0) void this.apps.refreshGroupApps(groupId);
    }
  }

  refreshConnections(): void {
    const version = ++this.connectionsRequestVersion;
    this.connectionsLoading.set(true);
    this.connectionError.set('');
    this.api.getPurchasedAppConnections().pipe(finalize(() => { if (version === this.connectionsRequestVersion) this.connectionsLoading.set(false); })).subscribe({
      next: value => { if (version === this.connectionsRequestVersion) this.appConnections.set(value.apps); },
      error: () => { if (version === this.connectionsRequestVersion) this.connectionError.set('Unable to check app connections. Try again.'); }
    });
  }

  connectionFor(app: SoftwareApp): PurchasedAppConnection | undefined {
    const groupId = this.accountContext.isGroupAccount() ? this.accountContext.selectedGroupId() : null;
    return this.appConnections().find(value => value.softwareAppId === app.softwareAppId && (value.groupId ?? null) === groupId);
  }

  connectionLabel(connection?: PurchasedAppConnection): string {
    if (!connection) return this.connectionsLoading() ? 'Checking task connection...' : 'Task connection not checked';
    if (connection.availability === 'connector_not_configured') return 'Task connector not available';
    if (connection.availability === 'connector_disabled') return 'Task connector disabled';
    if (connection.availability === 'adapter_not_registered') return 'App integration required';
    if (connection.availability === 'configuration_error') return 'Connector setup required';
    if (connection.availability === 'app_unavailable') return 'App service unavailable';
    if (connection.availability === 'authorization_required') return 'App permission required';
    if (connection.taskState === 'no_task_actions') return 'Sign-in available; task actions unavailable';
    if (connection.taskState === 'ready' && connection.connectionState === 'connected') return `${connection.actions.length} task actions available`;
    if (connection.connectionState === 'connected') return 'Connected to Chat Brain';
    if (connection.connectionState === 'reauth_required') return 'Reconnect your account';
    return 'Connect your account for tasks';
  }

  connectGoogleApp(app: SoftwareApp): void {
    const connection = this.connectionFor(app);
    if (connection) this.connectGoogleConnection(connection);
  }

  isGoogleConnection(connection: PurchasedAppConnection): boolean {
    return connection.adapter === 'google-sheets' || (!connection.adapter && connection.actions.includes('append_rows'));
  }

  connectGoogleConnection(connection: PurchasedAppConnection): void {
    if (this.connectingAppId()) return;
    this.connectingAppId.set(connection.softwareAppId);
    this.api.authorizeGoogleApp(connection.softwareAppId, connection.groupId ?? undefined).pipe(finalize(() => this.connectingAppId.set(0))).subscribe({
      next: result => {
        const url = new URL(result.destination);
        if (url.origin === 'https://accounts.google.com') window.location.assign(url.toString());
        else this.toast.show('Google authorization returned an invalid address.');
      },
      error: error => this.toast.show(error.error?.message || 'Unable to connect Google Sheets. Try again.')
    });
  }

  private finishGoogleConnection(): void {
    if (typeof window === 'undefined') return;
    const values = new URLSearchParams(window.location.hash.slice(1));
    const state = values.get('googleState'); const code = values.get('googleCode'); const error = values.get('googleError');
    if (!state && !code && !error) return;
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    if (error) { this.toast.show(error); return; }
    if (!state || !code) { this.toast.show('Google connection was incomplete. Connect again.'); return; }
    this.api.completeGoogleApp(state, code).subscribe({
      next: () => { this.toast.show('Google Sheets connected. Return to Chat Brain to run your task.'); this.refreshConnections(); },
      error: error => this.toast.show(error.error?.message || 'Google Sheets could not connect. Try again.')
    });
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
        const destination = appHandoff(launchUrl);
        if (!destination) {
          launchWindow?.close();
          this.toast.show('This application does not have a launch URL configured.');
        } else if (launchWindow) {
          launchWindow.location.replace(destination.toString());
        } else {
          window.location.assign(destination.toString());
        }
      },
      error: error => {
        launchWindow?.close();
        this.toast.show(error.error?.message || 'Unable to open this application. Check your license and try again.');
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

  isExpired(app: Pick<SoftwareApp, 'isLicenseExpired' | 'licenseEndOn'>): boolean {
    const end = app.licenseEndOn ? Date.parse(app.licenseEndOn) : NaN;
    return app.isLicenseExpired === true || (Number.isFinite(end) && end <= Date.now());
  }

  canOpenApp(app: Pick<SoftwareApp, 'softwareAppId' | 'isLicenseExpired' | 'licenseEndOn' | 'siteUrl' | 'launchUrl' | 'planType' | 'licenseCount'>): boolean {
    const softwareAppId = Number(app.softwareAppId || 0);
    if (softwareAppId <= 0) return false;
    if (this.isGroupPlan(app) && !this.accountContext.isGroupAccount()) return false;
    return !this.isExpired(app);
  }

  appLogo(app: Pick<SoftwareApp, 'softwareAppId' | 'logoFileNameBase64'>): string {
    // Purchased app responses omit image blobs; use the same product logo
    // endpoint as the store without fetching the full product catalog.
    const source = toImageDataUrl(app.logoFileNameBase64 || (app.softwareAppId > 0 ? `/api/products/${app.softwareAppId}/logo` : ''));
    return this.failedLogoSources().has(source) ? '' : source;
  }

  onLogoError(source: string): void {
    this.failedLogoSources.update(sources => new Set([...sources, source]));
  }
}
