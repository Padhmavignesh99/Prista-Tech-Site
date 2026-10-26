import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, firstValueFrom, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { SoftwareAppsService } from '../core/software-apps.service';
import { AssignLicenseItem, GroupItem, SoftwareApp, Subscription } from '../core/models';

type LicenseRow = Subscription & {
  synthetic?: boolean;
  appLicenseCount?: number;
  appPlanType?: string;
  viewKey?: string;
  groupId?: number;
  groupName?: string;
  groupLicenseCount?: number;
};

type PlanFilter = 'all' | 'group' | 'individual';

@Component({
  selector: 'app-account-licenses-redesign-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './account-licenses-redesign.page.html',
  styleUrls: ['./account-licenses-redesign.page.css', './account-dashboard-theme.css']
})
export class AccountLicensesRedesignPageComponent implements OnInit {
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly actionMessage = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly cancellingSubscriptionId = signal<number | null>(null);
  readonly rows = signal<LicenseRow[]>([]);
  readonly groupFilter = signal('all');
  readonly softwareFilter = signal('all');
  readonly statusFilter = signal('all');
  readonly planFilter = signal<PlanFilter>('all');
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = 4;

  readonly currentUserLabel = computed(() => this.auth.currentUser().trim() || this.auth.currentUserEmail().trim() || 'Current User');
  readonly currentUserEmail = computed(() => this.auth.currentUserEmail().trim());
  readonly groupOptions = computed(() => {
    const options = new Map<number, string>();
    for (const row of this.rows()) {
      if (this.isGroupPlan(row) && Number(row.groupId || 0) > 0) {
        options.set(Number(row.groupId), row.groupName?.trim() || `Group ${row.groupId}`);
      }
    }
    return Array.from(options, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  });
  readonly softwareOptions = computed(() => {
    const options = new Map<number, string>();
    for (const row of this.rows()) {
      if ((row.productId || 0) > 0) options.set(row.productId, this.softwareLabel(row));
    }
    return Array.from(options, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  });
  readonly groupPlanCount = computed(() => this.rows().filter((row) => this.isGroupPlan(row)).length);
  readonly individualPlanCount = computed(() => this.rows().filter((row) => !this.isGroupPlan(row)).length);
  readonly activeCount = computed(() => this.rows().filter((row) => !this.isExpired(row)).length);
  readonly expiringCount = computed(() => this.rows().filter((row) => !this.isExpired(row) && this.daysRemaining(row) <= 90).length);
  readonly allocatedSeats = computed(() => this.rows().reduce((sum, row) => sum + this.licenseCount(row), 0));
  readonly seatCapacity = computed(() => Math.max(24, this.allocatedSeats()));

  readonly filteredRows = computed(() => {
    const groupId = this.groupFilter() === 'all' ? 0 : Number(this.groupFilter());
    const softwareId = this.softwareFilter() === 'all' ? 0 : Number(this.softwareFilter());
    const query = this.searchTerm().trim().toLowerCase();
    return this.rows()
      .filter((row) => this.planFilter() === 'all' || (this.planFilter() === 'group') === this.isGroupPlan(row))
      .filter((row) => !groupId || Number(row.groupId || 0) === groupId)
      .filter((row) => !softwareId || Number(row.productId || 0) === softwareId)
      .filter((row) => this.statusFilter() === 'all' || (this.statusFilter() === 'active' ? !this.isExpired(row) : this.isExpired(row)))
      .filter((row) => !query || [this.softwareLabel(row), this.licenseBundleLabel(row), this.currentUserLabel(), this.currentUserEmail(), row.groupName || ''].join(' ').toLowerCase().includes(query))
      .sort((a, b) => Number(this.isGroupPlan(b)) - Number(this.isGroupPlan(a)) || this.dateMs(b.startOn) - this.dateMs(a.startOn));
  });
  readonly hasActiveFilters = computed(() => this.groupFilter() !== 'all' || this.softwareFilter() !== 'all' || this.statusFilter() !== 'all' || !!this.searchTerm());
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredRows().length / this.pageSize)));
  readonly pagedRows = computed(() => this.filteredRows().slice((this.currentPage() - 1) * this.pageSize, this.currentPage() * this.pageSize));
  readonly pageNumbers = computed(() => Array.from({ length: Math.min(3, this.totalPages()) }, (_, index) => index + 1));
  readonly rangeStart = computed(() => this.filteredRows().length ? (this.currentPage() - 1) * this.pageSize + 1 : 0);
  readonly rangeEnd = computed(() => Math.min(this.currentPage() * this.pageSize, this.filteredRows().length));

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly confirm: ConfirmDialogService,
    private readonly apps: SoftwareAppsService
  ) {}

  ngOnInit(): void { this.loadSubscriptions(); }

  setPlanFilter(value: PlanFilter): void { this.planFilter.set(value); this.currentPage.set(1); }
  setGroupFilter(value: string): void { this.groupFilter.set(value || 'all'); this.currentPage.set(1); }
  setSoftwareFilter(value: string): void { this.softwareFilter.set(value || 'all'); this.currentPage.set(1); }
  setStatusFilter(value: string): void { this.statusFilter.set(value || 'all'); this.currentPage.set(1); }
  setSearch(value: string): void { this.searchTerm.set(value); this.currentPage.set(1); }
  clearFilters(): void {
    this.groupFilter.set('all'); this.softwareFilter.set('all'); this.statusFilter.set('all'); this.searchTerm.set(''); this.currentPage.set(1);
  }
  goToPage(page: number): void { this.currentPage.set(Math.min(Math.max(1, page), this.totalPages())); }
  previousPage(): void { this.goToPage(this.currentPage() - 1); }
  nextPage(): void { this.goToPage(this.currentPage() + 1); }

  isExpired(item: LicenseRow): boolean {
    if (item.isExpired) return true;
    const end = Date.parse(item.expiredOn);
    return Number.isFinite(end) && end < Date.now();
  }
  daysRemaining(item: LicenseRow): number {
    const end = Date.parse(item.expiredOn);
    return Number.isFinite(end) ? Math.ceil((end - Date.now()) / 86400000) : 9999;
  }
  statusLabel(item: LicenseRow): string {
    if (this.isExpired(item)) return 'Expired';
    if (item.cancelAtPeriodEnd) return 'Ending Soon';
    if (this.daysRemaining(item) <= 90) return 'Expiring Soon';
    return 'Subscribed';
  }
  statusClass(item: LicenseRow): string {
    return this.isExpired(item) ? 'expired' : this.daysRemaining(item) <= 90 || item.cancelAtPeriodEnd ? 'warning' : 'active';
  }
  renewalNote(item: LicenseRow): string {
    const days = this.daysRemaining(item);
    if (this.isExpired(item)) return 'Renewal required';
    if (item.cancelAtPeriodEnd) return 'Renewal pending action';
    if (days <= 30) return `Expires in ${Math.max(0, days)} days`;
    if (days <= 90) return 'Renew pending action';
    return this.isGroupPlan(item) ? 'Auto-renews on end date' : 'Annual billing active';
  }
  canCancel(item: LicenseRow): boolean { return !item.synthetic && !this.isExpired(item) && item.isActive !== false && item.cancelAtPeriodEnd !== true; }

  async cancel(item: LicenseRow): Promise<void> {
    if (!this.canCancel(item) || this.cancellingSubscriptionId() !== null) return;
    const confirmed = await this.confirm.confirm({
      title: 'Cancel Subscription',
      message: `This stops future renewals. You will keep access until ${this.formatDate(item.expiredOn)}. Cancellation does not issue a refund.`,
      confirmText: 'Cancel plan', cancelText: 'Keep plan', destructive: true
    });
    if (!confirmed) return;
    this.actionMessage.set(null); this.actionError.set(null); this.cancellingSubscriptionId.set(item.subscriptionId);
    this.api.cancelSubscription(item.subscriptionId).subscribe({
      next: (res) => { this.actionMessage.set(res.message || 'Subscription cancelled successfully.'); this.loadSubscriptions(); },
      error: (err) => { this.actionError.set(typeof err?.error === 'string' ? err.error : (err?.error?.message || 'Unable to cancel subscription right now.')); this.cancellingSubscriptionId.set(null); },
      complete: () => this.cancellingSubscriptionId.set(null)
    });
  }

  exportCsv(): void {
    const header = ['User', 'Plan Type', 'Group', 'Software', 'License ID', 'Seats', 'Start', 'End', 'Status'];
    const values = this.filteredRows().map((row) => [this.currentUserLabel(), this.resolvePlanType(row), row.groupName || '', this.softwareLabel(row), this.licenseBundleLabel(row), this.licenseCount(row), this.formatDate(row.startOn), this.formatDate(row.expiredOn), this.statusLabel(row)]);
    const csv = [header, ...values].map((line) => line.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n');
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    anchor.download = 'purchased-licenses.csv'; anchor.click(); URL.revokeObjectURL(anchor.href);
  }

  formatDate(value: string): string {
    const date = new Date(value);
    if (!value || Number.isNaN(date.getTime())) return '-';
    return `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.${date.getFullYear()}`;
  }
  licenseCount(item: LicenseRow): number {
    if (this.isGroupPlan(item)) return Math.max(0, Number(item.groupLicenseCount ?? item.noOfLicenses ?? 0));
    return Math.max(1, Number(item.appLicenseCount || item.noOfLicensesAssigned || item.noOfLicenses || 1));
  }
  softwareLabel(item: LicenseRow): string { return item.productTitle?.trim() || `Software #${item.productId}`; }
  softwareTier(item: LicenseRow): string { return item.licenseBundleName?.trim() || (this.isGroupPlan(item) ? 'Enterprise plan' : 'Standard plan'); }
  licenseBundleLabel(item: LicenseRow): string { return item.licenseBundleName?.trim() || `LIC-${this.appCode(item)}-${Math.abs(item.subscriptionId || item.productId || 1).toString().padStart(4, '0')}`; }
  appCode(item: LicenseRow): string { return this.softwareLabel(item).split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase() || 'AP'; }
  userInitials(): string { return this.currentUserLabel().split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase(); }
  resolvePlanType(item: Pick<LicenseRow, 'planType' | 'appPlanType' | 'noOfLicenses' | 'noOfLicensesAssigned' | 'appLicenseCount'>): string {
    return item.planType?.trim() || item.appPlanType?.trim() || (this.isGroupPlan(item) ? 'Group Plan' : 'Individual Plan');
  }
  isGroupPlan(item: { planType?: string; appPlanType?: string; noOfLicenses?: number; noOfLicensesAssigned?: number; appLicenseCount?: number; licenseCount?: number }): boolean {
    const explicit = (item.planType?.trim() || item.appPlanType?.trim() || '').toLowerCase();
    if (explicit === 'group plan') return true;
    if (explicit === 'individual plan') return false;
    return Math.max(Number(item.noOfLicensesAssigned || 0), Number(item.appLicenseCount || 0), Number(item.noOfLicenses || 0), Number(item.licenseCount || 0)) > 1;
  }

  private loadSubscriptions(): void {
    if (!this.auth.isAuthenticated()) { this.rows.set([]); this.error.set('Please login to view subscriptions.'); return; }
    this.loading.set(true); this.error.set(null);
    Promise.all([
      this.apps.refreshApps(), this.apps.refreshMyApps(),
      firstValueFrom(this.api.getAssignLicenses().pipe(catchError(() => of([] as AssignLicenseItem[])))),
      firstValueFrom(this.api.getOrganizationGroups(true).pipe(catchError(() => of([] as GroupItem[]))))
    ]).then(([, , assignments, groups]) => { this.rows.set(this.buildRows(assignments, groups)); this.currentPage.set(1); })
      .catch(() => { this.rows.set([]); this.error.set('Unable to load subscriptions right now.'); })
      .finally(() => this.loading.set(false));
  }
  private buildRows(assignments: AssignLicenseItem[], groups: GroupItem[]): LicenseRow[] {
    const result = new Map<string, LicenseRow>();
    const groupNames = new Map(groups.map((group) => [Number(group.groupId), group.name?.trim() || `Group ${group.groupId}`]));
    for (const sub of this.apps.mySubscriptions()) {
      if ((sub.subscriptionId || 0) <= 0) continue;
      if (this.isGroupPlan(sub)) {
        const assigned = assignments.filter((item) => item.isActive !== false && item.subscriptionId === sub.subscriptionId && Number(item.groupId || 0) > 0);
        const groupIds = [...new Set(assigned.map((item) => Number(item.groupId)))];
        if (!groupIds.length) result.set(`${sub.subscriptionId}:0`, { ...sub, viewKey: `${sub.subscriptionId}:0`, groupName: 'Not assigned' });
        for (const groupId of groupIds) {
          const groupAssignments = assigned.filter((item) => Number(item.groupId) === groupId);
          result.set(`${sub.subscriptionId}:${groupId}`, { ...sub, viewKey: `${sub.subscriptionId}:${groupId}`, groupId, groupName: groupNames.get(groupId) || `Group ${groupId}`, groupLicenseCount: new Set(groupAssignments.map((item) => item.tenantUserId)).size || groupAssignments.length });
        }
      } else result.set(`${sub.subscriptionId}`, { ...sub, viewKey: `${sub.subscriptionId}` });
    }
    for (const app of this.apps.subscribedApps()) {
      if (this.isGroupPlan(app)) continue;
      const row = this.rowFromApp(app);
      if (row && ![...result.values()].some((item) => item.productId === row.productId && !this.isGroupPlan(item))) result.set(`app:${app.softwareAppId}`, row);
    }
    return [...result.values()].sort((a, b) => this.dateMs(b.startOn) - this.dateMs(a.startOn));
  }
  private rowFromApp(app: SoftwareApp): LicenseRow | null {
    if ((app.softwareAppId || 0) <= 0) return null;
    return { synthetic: true, viewKey: `app:${app.softwareAppId}`, subscriptionId: -app.softwareAppId, tenantId: 0, productId: app.softwareAppId, productTitle: app.name, productPlanId: 0, durationInMonths: 0, noOfLicenses: Math.max(1, Number(app.licenseCount || 1)), noOfLicensesAssigned: Math.max(1, Number(app.licenseCount || 1)), startOn: app.licenseStartOn || '', expiredOn: app.licenseEndOn || '', isExpired: app.isLicenseExpired ?? false, isActive: app.isLicenseExpired !== true, appLicenseCount: app.licenseCount, appPlanType: app.planType, planType: app.planType };
  }
  private dateMs(value: string): number { const ms = Date.parse(value || ''); return Number.isFinite(ms) ? ms : 0; }
}
