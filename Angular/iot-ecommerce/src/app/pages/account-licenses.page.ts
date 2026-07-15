import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { SoftwareAppsService } from '../core/software-apps.service';
import { SoftwareApp, Subscription } from '../core/models';

type LicenseRow = Subscription & {
  synthetic?: boolean;
  appLicenseCount?: number;
  appPlanType?: string;
};

@Component({
  selector: 'app-account-licenses-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="license-shell">
      <p class="breadcrumb">
        <a routerLink="/account">Account</a>
        <span class="sep">/</span>
        <span class="active">Purchase License</span>
      </p>

      <div class="license-card">
        <table class="license-table" aria-label="Purchased licenses">
          <thead>
            <tr>
              <th>USER</th>
              <th>SUBSCRIPTION</th>
              <th>LICENSE ID</th>
              <th>NO OF LICENSES</th>
              <th>START DATE</th>
              <th>END DATE</th>
              <th>STATUS</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="8" class="empty-state">Loading subscriptions...</td>
              </tr>
            } @else if (error()) {
              <tr>
                <td colspan="8" class="empty-state error">{{ error() }}</td>
              </tr>
            } @else if (rows().length === 0) {
              <tr>
                <td colspan="8" class="empty-state">No subscriptions found for this user.</td>
              </tr>
            } @else {
              @for (row of rows(); track row.subscriptionId || row.productId) {
                <tr>
                  <td>{{ currentUserLabel() }}</td>
                  <td>{{ subscriptionLabel(row) }}</td>
                  <td>{{ licenseBundleLabel(row) }}</td>
                  <td>{{ licenseCount(row) }}</td>
                  <td>{{ formatDate(row.startOn) }}</td>
                  <td>{{ formatDate(row.expiredOn) }}</td>
                  <td>
                    @if (!isExpired(row)) {
                      <span class="status active">Subscribed</span>
                    } @else {
                      <span class="status expired">Expired</span>
                    }
                  </td>
                  <td>
                    @if (isExpired(row)) {
                      <a class="buy-btn" [routerLink]="['/products', row.productId]">Buy Plan</a>
                    } @else if (!row.synthetic && canCancel(row)) {
                      <button type="button" class="cancel-btn" [disabled]="cancellingSubscriptionId() === row.subscriptionId" (click)="cancel(row)">
                        {{ cancellingSubscriptionId() === row.subscriptionId ? 'Cancelling...' : 'Cancel Subscription' }}
                      </button>
                    } @else if (row.synthetic) {
                      <span class="na">Managed from My Apps</span>
                    } @else {
                      <span class="na">Cancellation period ended</span>
                    }
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>

        @if (actionError()) {
          <p class="action-text error">{{ actionError() }}</p>
        }
        @if (actionMessage()) {
          <p class="action-text success">{{ actionMessage() }}</p>
        }

        <div class="pager" aria-label="Pagination">
          <button type="button" disabled>1</button>
        </div>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    .license-shell {
      max-width: 1680px;
      margin: 0 auto;
      padding: 1rem .85rem 1.4rem;
      color: #2f2f2f;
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
    .license-card {
      border: 1px solid #e5e8ec;
      border-radius: .45rem;
      background: #f7f8fa;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: .8rem;
    }
    .license-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    .license-table th {
      text-align: left;
      font-size: .92rem;
      line-height: 1.2;
      font-weight: 600;
      color: #101010;
      padding: .6rem .55rem .7rem;
      border-bottom: 1px solid #d9dde2;
      white-space: nowrap;
    }
    .license-table td {
      font-size: .9rem;
      color: #1f2937;
      padding: .75rem .55rem;
      border-bottom: 1px solid #e3e7ec;
      vertical-align: middle;
    }
    .empty-state {
      text-align: center;
      color: #4b5563;
      padding: 2rem .7rem;
      border-bottom: none;
    }
    .empty-state.error {
      color: #b42318;
    }
    .status {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: .22rem .58rem;
      font-size: .8rem;
      font-weight: 600;
      letter-spacing: .01em;
    }
    .status.active {
      color: #067647;
      background: #ecfdf3;
      border: 1px solid #abefc6;
    }
    .status.expired {
      color: #b42318;
      background: #fff1f3;
      border: 1px solid #fecdca;
    }
    .buy-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: .35rem;
      padding: .35rem .65rem;
      font-size: .84rem;
      font-weight: 600;
      color: #fff;
      background: #16a34a;
      text-decoration: none;
    }
    .buy-btn:hover {
      filter: brightness(0.96);
    }
    .cancel-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: .35rem;
      padding: .35rem .65rem;
      font-size: .84rem;
      font-weight: 600;
      color: #fff;
      background: #dc2626;
      border: none;
      cursor: pointer;
    }
    .cancel-btn:disabled {
      opacity: 0.7;
      cursor: wait;
    }
    .na {
      color: #6b7280;
      font-size: .82rem;
    }
    .action-text {
      margin: 0;
      font-size: .86rem;
      font-weight: 600;
    }
    .action-text.error {
      color: #b42318;
    }
    .action-text.success {
      color: #067647;
    }
    .pager {
      display: inline-flex;
      gap: .25rem;
      margin-top: 1rem;
      margin-left: auto;
      margin-right: auto;
      width: fit-content;
      border: 1px solid #e0e5ea;
      border-radius: .35rem;
      background: #f0f3f7;
      padding: .4rem .55rem;
    }
    .pager button {
      width: 34px;
      height: 26px;
      border: none;
      border-radius: .2rem;
      background: transparent;
      color: #8392a4;
      font-size: .86rem;
      cursor: not-allowed;
    }
    .pager button:disabled {
      opacity: 1;
    }
    @media (max-width: 1400px) {
      .breadcrumb {
        font-size: 1.14rem;
      }
      .license-table th {
        font-size: .85rem;
      }
    }
    @media (max-width: 980px) {
      .license-shell {
        padding: 1rem .7rem 1.4rem;
      }
      .license-card {
        padding: .7rem;
      }
      .license-table {
        display: block;
        overflow-x: auto;
      }
      .license-table thead,
      .license-table tbody,
      .license-table tr {
        display: table;
        width: 100%;
        table-layout: fixed;
      }
      .license-table th {
        min-width: 170px;
        font-size: .78rem;
        padding: .5rem .4rem .55rem;
      }
      .license-table td {
        min-width: 170px;
        font-size: .8rem;
        padding: .55rem .4rem;
      }
      .pager {
        margin-top: .85rem;
        padding: .3rem .45rem;
      }
      .pager button {
        width: 30px;
        height: 24px;
      }
    }
  `
})
export class AccountLicensesPageComponent implements OnInit {
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly actionMessage = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly cancellingSubscriptionId = signal<number | null>(null);
  readonly rows = signal<LicenseRow[]>([]);
  readonly currentUserLabel = computed(() => {
    const name = this.auth.currentUser().trim();
    if (name) {
      return name;
    }

    const email = this.auth.currentUserEmail().trim();
    return email || 'Current User';
  });

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly confirm: ConfirmDialogService,
    private readonly apps: SoftwareAppsService
  ) {}

  ngOnInit(): void {
    this.loadSubscriptions();
  }

  isExpired(item: LicenseRow): boolean {
    if (item.isExpired) {
      return true;
    }

    const end = Date.parse(item.expiredOn);
    return Number.isFinite(end) && end < Date.now();
  }

  canCancel(item: LicenseRow): boolean {
    if (item.synthetic) {
      return false;
    }

    if (this.isExpired(item) || item.isActive === false) {
      return false;
    }

    const start = Date.parse(item.startOn);
    if (!Number.isFinite(start)) {
      return false;
    }

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    return Date.now() <= (start + sevenDaysMs);
  }

  async cancel(item: LicenseRow): Promise<void> {
    if (!this.canCancel(item) || this.cancellingSubscriptionId() !== null) {
      return;
    }

    const confirmed = await this.confirm.confirm({
      title: 'Cancel Subscription',
      message: 'Are you sure you want to cancel this subscription?',
      confirmText: 'Yes',
      cancelText: 'No',
      destructive: true
    });
    if (!confirmed) {
      return;
    }

    this.actionMessage.set(null);
    this.actionError.set(null);
    this.cancellingSubscriptionId.set(item.subscriptionId);

    this.api.cancelSubscription(item.subscriptionId).subscribe({
      next: (res) => {
        this.actionMessage.set(res.message || 'Subscription cancelled successfully.');
        this.loadSubscriptions();
      },
      error: (err) => {
        const message = typeof err?.error === 'string'
          ? err.error
          : (err?.error?.message || 'Unable to cancel subscription right now.');
        this.actionError.set(message);
      },
      complete: () => this.cancellingSubscriptionId.set(null)
    });
  }

  formatDate(value: string): string {
    if (!value) {
      return '-';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '-';
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  }

  licenseCount(item: LicenseRow): number {
    if (this.isGroupPlan(item)) {
      return Math.max(0, Number(item.noOfLicenses || 0));
    }
    return Math.max(1, item.appLicenseCount || item.noOfLicensesAssigned || item.noOfLicenses || 1);
  }

  subscriptionLabel(item: LicenseRow): string {
    const title = item.productTitle?.trim() || `Plan #${item.productPlanId || item.productId}`;
    const planType = this.resolvePlanType(item);
    return planType ? `${title} (${planType})` : title;
  }

  licenseBundleLabel(item: LicenseRow): string {
    const apiValue = item.licenseBundleName?.trim();
    if (apiValue) {
      return apiValue;
    }
    if (!this.isGroupPlan(item)) {
      return '-';
    }
    const title = item.productTitle?.trim() || `Plan #${item.productPlanId || item.productId}`;
    return `${title}'s Licenses`;
  }

  private loadSubscriptions(): void {
    if (!this.auth.isAuthenticated()) {
      this.rows.set([]);
      this.error.set('Please login to view subscriptions.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    Promise.all([
      this.apps.refreshApps(),
      this.apps.refreshMyApps()
    ])
      .then(() => {
        this.rows.set(this.buildRowsFromMyApps());
      })
      .catch(() => {
        this.rows.set([]);
        this.error.set('Unable to load subscriptions right now.');
      })
      .finally(() => this.loading.set(false));
  }

  private buildRowsFromMyApps(): LicenseRow[] {
    const rowsByKey = new Map<string, LicenseRow>();
    for (const sub of this.apps.mySubscriptions()) {
      if ((sub.subscriptionId || 0) > 0) {
        rowsByKey.set(this.rowKey(sub.productId, this.resolvePlanType(sub), sub.subscriptionId), sub);
      }
    }

    for (const app of this.apps.subscribedApps()) {
      // Group-plan assignments are visible only from the group account My Apps
      // page. They are not purchases made by the assigned user and must not be
      // converted into rows on Purchase License.
      if (this.isGroupPlan(app)) {
        continue;
      }
      const row = this.rowFromApp(app);
      if (!row) {
        continue;
      }
      const key = this.rowKey(row.productId, this.resolvePlanType(row), row.subscriptionId);
      if (!rowsByKey.has(key)) {
        rowsByKey.set(key, row);
      }
    }

    return Array.from(rowsByKey.values())
      .sort((a, b) => this.dateMs(b.startOn) - this.dateMs(a.startOn));
  }

  private rowKey(productId: number, planType?: string, subscriptionId?: number): string {
    const normalizedPlan = (planType || '').trim().toLowerCase().replace(/\s+/g, '-');
    return `${Number(productId || 0)}:${normalizedPlan || Number(subscriptionId || 0)}`;
  }

  private resolvePlanType(item: Pick<LicenseRow, 'planType' | 'appPlanType' | 'noOfLicenses' | 'noOfLicensesAssigned' | 'appLicenseCount'>): string {
    const explicit = item.planType?.trim() || item.appPlanType?.trim();
    if (explicit) return explicit;
    return this.isGroupPlan(item) ? 'Group Plan' : 'Individual Plan';
  }

  private isGroupPlan(item: {
    planType?: string;
    appPlanType?: string;
    noOfLicenses?: number;
    noOfLicensesAssigned?: number;
    appLicenseCount?: number;
    licenseCount?: number;
  }): boolean {
    const explicit = (item.planType?.trim() || item.appPlanType?.trim() || '').toLowerCase();
    if (explicit === 'group plan') return true;
    if (explicit === 'individual plan') return false;
    return Math.max(
      Number(item.noOfLicensesAssigned || 0),
      Number(item.appLicenseCount || 0),
      Number(item.noOfLicenses || 0),
      Number(item.licenseCount || 0)
    ) > 1;
  }

  private dateMs(value: string): number {
    const ms = Date.parse(value || '');
    return Number.isFinite(ms) ? ms : 0;
  }

  private rowFromApp(app: SoftwareApp): LicenseRow | null {
    if ((app.softwareAppId || 0) <= 0) {
      return null;
    }

    return {
      synthetic: true,
      subscriptionId: -app.softwareAppId,
      tenantId: 0,
      productId: app.softwareAppId,
      productTitle: app.name,
      productPlanId: 0,
      durationInMonths: 0,
      noOfLicenses: Math.max(1, Number(app.licenseCount || 1)),
      noOfLicensesAssigned: Math.max(1, Number(app.licenseCount || 1)),
      startOn: app.licenseStartOn || '',
      expiredOn: app.licenseEndOn || '',
      isExpired: app.isLicenseExpired ?? false,
      isActive: app.isLicenseExpired === true ? false : true,
      appLicenseCount: app.licenseCount,
      appPlanType: app.planType,
      planType: app.planType
    };
  }
}
