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
        <div class="license-toolbar">
          <div>
            <h1>Purchased licenses</h1>
            <p>Group plans are organized by group and software. Individual plans are organized by software.</p>
          </div>
          <div class="license-filters" aria-label="License filters">
            <label>
              <span>Group</span>
              <select [value]="groupFilter()" (change)="setGroupFilter($any($event.target).value)">
                <option value="all">All groups</option>
                @for (group of groupOptions(); track group.id) {
                  <option [value]="group.id">{{ group.name }}</option>
                }
              </select>
            </label>
            <label>
              <span>Software</span>
              <select [value]="softwareFilter()" (change)="setSoftwareFilter($any($event.target).value)">
                <option value="all">All software</option>
                @for (software of softwareOptions(); track software.id) {
                  <option [value]="software.id">{{ software.name }}</option>
                }
              </select>
            </label>
            @if (hasActiveFilters()) {
              <button type="button" class="clear-filters" (click)="clearFilters()">Clear filters</button>
            }
          </div>
        </div>

        <div class="plan-summary" aria-label="Plan summary">
          <span><strong>{{ groupPlanCount() }}</strong> Group plans</span>
          <span><strong>{{ individualPlanCount() }}</strong> Individual plans</span>
          <span><strong>{{ filteredRows().length }}</strong> Results</span>
        </div>

        <table class="license-table" aria-label="Purchased licenses">
          <thead>
            <tr>
              <th>USER</th>
              <th>PLAN TYPE</th>
              <th>GROUP</th>
              <th>SOFTWARE</th>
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
                <td colspan="10" class="empty-state">Loading subscriptions...</td>
              </tr>
            } @else if (error()) {
              <tr>
                <td colspan="10" class="empty-state error">{{ error() }}</td>
              </tr>
            } @else if (filteredRows().length === 0) {
              <tr>
                <td colspan="10" class="empty-state">{{ rows().length ? 'No licenses match the selected filters.' : 'No subscriptions found for this user.' }}</td>
              </tr>
            } @else {
              @for (row of pagedRows(); track row.viewKey || row.subscriptionId || row.productId) {
                <tr>
                  <td>{{ currentUserLabel() }}</td>
                  <td><span class="plan-type" [class.group]="isGroupPlan(row)">{{ resolvePlanType(row) }}</span></td>
                  <td>{{ isGroupPlan(row) ? (row.groupName || 'Not assigned') : '—' }}</td>
                  <td><strong class="software-name">{{ softwareLabel(row) }}</strong></td>
                  <td>{{ licenseBundleLabel(row) }}</td>
                  <td>{{ licenseCount(row) }}</td>
                  <td>{{ formatDate(row.startOn) }}</td>
                  <td>{{ formatDate(row.expiredOn) }}</td>
                  <td>
                    @if (!isExpired(row) && row.cancelAtPeriodEnd) {
                      <span class="status expired">Ends {{ formatDate(row.expiredOn) }}</span>
                    } @else if (!isExpired(row)) {
                      <span class="status active">Subscribed</span>
                    } @else {
                      <span class="status expired">Expired</span>
                    }
                  </td>
                  <td>
                    @if (isExpired(row)) {
                      <a class="buy-btn" [routerLink]="['/products', row.productId]">Buy Plan</a>
                    } @else if (!row.synthetic && row.cancelAtPeriodEnd) {
                      <span class="na">Cancellation scheduled</span>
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

        <div class="license-mobile-list" aria-label="Purchased licenses">
          @if (loading()) {
            <p class="empty-state">Loading subscriptions...</p>
          } @else if (error()) {
            <p class="empty-state error">{{ error() }}</p>
          } @else if (filteredRows().length === 0) {
            <p class="empty-state">{{ rows().length ? 'No licenses match the selected filters.' : 'No subscriptions found for this user.' }}</p>
          } @else {
            @for (row of pagedRows(); track row.viewKey || row.subscriptionId || row.productId) {
              <article class="license-mobile-card">
                <div class="mobile-card-top">
                  <div>
                    <span class="mobile-label">SOFTWARE</span>
                    <strong>{{ softwareLabel(row) }}</strong>
                  </div>
                  @if (!isExpired(row) && row.cancelAtPeriodEnd) {
                    <span class="status expired">Ends {{ formatDate(row.expiredOn) }}</span>
                  } @else if (!isExpired(row)) {
                    <span class="status active"><i aria-hidden="true"></i>Subscribed</span>
                  } @else {
                    <span class="status expired">Expired</span>
                  }
                </div>

                <div class="mobile-card-grid mobile-card-divider">
                  <div>
                    <span class="mobile-label">PLAN TYPE</span>
                    <strong>{{ resolvePlanType(row) }}</strong>
                  </div>
                  <div>
                    <span class="mobile-label">{{ isGroupPlan(row) ? 'GROUP' : 'USER' }}</span>
                    <strong>{{ isGroupPlan(row) ? (row.groupName || 'Not assigned') : currentUserLabel() }}</strong>
                  </div>
                </div>

                <div class="mobile-card-grid mobile-card-divider">
                  <div>
                    <span class="mobile-label">LICENSES</span>
                    <strong>{{ licenseCount(row) }} Total</strong>
                  </div>
                  <div>
                    <span class="mobile-label">SUBSCRIPTION</span>
                    <strong>{{ subscriptionLabel(row) }}</strong>
                  </div>
                </div>

                <div class="mobile-license-id mobile-card-divider">
                  <span class="mobile-label">LICENSE ID</span>
                  <span><span class="document-icon material-symbols-outlined" aria-hidden="true">description</span>{{ licenseBundleLabel(row) }}</span>
                </div>

                <div class="mobile-card-grid mobile-card-divider">
                  <div>
                    <span class="mobile-label">START DATE</span>
                    <span>{{ formatDate(row.startOn) }}</span>
                  </div>
                  <div>
                    <span class="mobile-label">END DATE</span>
                    <span>{{ formatDate(row.expiredOn) }}</span>
                  </div>
                </div>

                <div class="mobile-action mobile-card-divider">
                  <span class="mobile-label">ACTION</span>
                  @if (isExpired(row)) {
                    <a class="buy-btn" [routerLink]="['/products', row.productId]">Buy Plan</a>
                  } @else if (!row.synthetic && row.cancelAtPeriodEnd) {
                    <em>Cancellation scheduled</em>
                  } @else if (!row.synthetic && canCancel(row)) {
                    <button type="button" class="cancel-btn" [disabled]="cancellingSubscriptionId() === row.subscriptionId" (click)="cancel(row)">
                      {{ cancellingSubscriptionId() === row.subscriptionId ? 'Cancelling...' : 'Cancel Subscription' }}
                    </button>
                  } @else if (row.synthetic) {
                    <em>Managed from My Apps</em>
                  } @else {
                    <em>Cancellation period ended</em>
                  }
                </div>
              </article>
            }
          }
        </div>

        <section class="enterprise-security" aria-label="Enterprise security">
          <div class="shield-icon" aria-hidden="true"></div>
          <strong>Enterprise Security Active</strong>
          <p>Your licenses are managed under<br /> corporate policy. Contact support for<br /> additional seat requests.</p>
          <button type="button">Contact Support</button>
        </section>

        @if (actionError()) {
          <p class="action-text error">{{ actionError() }}</p>
        }
        @if (actionMessage()) {
          <p class="action-text success">{{ actionMessage() }}</p>
        }

        <div class="pager" aria-label="Pagination">
          <button type="button" class="pager-control" [disabled]="currentPage() === 1" (click)="previousPage()" aria-label="Previous page">Prev</button>
          @for (page of pageNumbers(); track page) {
            <button type="button" [class.current]="currentPage() === page" (click)="goToPage(page)">{{ page }}</button>
          }
          <button type="button" class="pager-control" [disabled]="currentPage() === totalPages()" (click)="nextPage()" aria-label="Next page">Next</button>
          <span class="pager-size">Page size: 5</span>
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
    .license-toolbar {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1.25rem;
      padding: .15rem .15rem .65rem;
    }
    .license-toolbar h1 {
      margin: 0;
      color: #111827;
      font-size: 1.35rem;
      font-weight: 700;
    }
    .license-toolbar p {
      margin: .3rem 0 0;
      color: #64748b;
      font-size: .85rem;
    }
    .license-filters {
      display: flex;
      align-items: flex-end;
      gap: .65rem;
    }
    .license-filters label {
      display: grid;
      gap: .3rem;
      min-width: 180px;
      color: #334155;
      font-size: .75rem;
      font-weight: 700;
    }
    .license-filters select {
      min-height: 2.45rem;
      border: 1px solid #cbd5e1;
      border-radius: .4rem;
      background: #fff;
      padding: 0 2rem 0 .7rem;
      color: #172033;
      font: inherit;
      font-size: .86rem;
      font-weight: 500;
    }
    .clear-filters {
      min-height: 2.45rem;
      border: 1px solid #fecaca;
      border-radius: .4rem;
      background: #fff;
      padding: 0 .8rem;
      color: #c90000;
      font-weight: 700;
      cursor: pointer;
    }
    .plan-summary {
      display: flex;
      gap: .55rem;
      flex-wrap: wrap;
      padding: 0 .15rem .35rem;
    }
    .plan-summary span {
      border: 1px solid #dbe2ea;
      border-radius: 999px;
      background: #fff;
      padding: .34rem .68rem;
      color: #526174;
      font-size: .78rem;
    }
    .plan-summary strong {
      color: #172033;
    }
    .license-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    .license-mobile-list,
    .enterprise-security {
      display: none;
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
    .plan-type {
      display: inline-flex;
      border: 1px solid #bfdbfe;
      border-radius: 999px;
      background: #eff6ff;
      padding: .22rem .5rem;
      color: #1d4ed8;
      font-size: .75rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .plan-type.group {
      border-color: #e9d5ff;
      background: #faf5ff;
      color: #7e22ce;
    }
    .software-name {
      color: #172033;
      font-weight: 650;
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
      display: flex;
      align-items: center;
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
      min-width: 34px;
      height: 26px;
      border: 1px solid #e0e5ea;
      border-radius: .2rem;
      background: #fff;
      color: #475569;
      font-size: .86rem;
      cursor: pointer;
    }
    .pager button.current {
      border-color: #e00000;
      background: #e00000;
      color: #fff;
      font-weight: 700;
    }
    .pager button:disabled {
      opacity: .5;
      cursor: not-allowed;
    }
    .pager .pager-control {
      padding: 0 .55rem;
    }
    .pager-size {
      margin-left: .5rem;
      color: #64748b;
      font-size: .78rem;
      white-space: nowrap;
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
      .license-toolbar {
        align-items: stretch;
        flex-direction: column;
      }
      .license-filters {
        width: 100%;
      }
      .license-filters label {
        min-width: 0;
        flex: 1;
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
        min-width: 30px;
        height: 24px;
      }
    }
    @media (max-width: 767px) {
      :host {
        background: #f6f8fa;
      }
      .license-shell {
        min-height: calc(100vh - 4.3rem);
        padding: 2.85rem 1.3rem 8.6rem;
        background: #f6f8fa;
      }
      .breadcrumb {
        margin: 0 0 2.85rem;
        font-size: 1.1rem;
        color: #5b3b35;
      }
      .breadcrumb .sep {
        padding: 0 .4rem;
        color: #e3aaa0;
      }
      .breadcrumb .active {
        color: #bc0000;
        font-weight: 700;
      }
      .license-card {
        display: block;
        border: 0;
        border-radius: 0;
        background: transparent;
        padding: 0;
      }
      .license-toolbar {
        gap: 1rem;
        padding: 0 0 1rem;
      }
      .license-toolbar h1 {
        font-size: 1.3rem;
      }
      .license-toolbar p {
        line-height: 1.45;
      }
      .license-filters {
        display: grid;
        grid-template-columns: 1fr 1fr;
      }
      .license-filters .clear-filters {
        grid-column: 1 / -1;
      }
      .license-filters select {
        width: 100%;
      }
      .plan-summary {
        margin-bottom: 1rem;
        padding: 0;
      }
      .license-table {
        display: none;
      }
      .license-mobile-list {
        display: block;
      }
      .license-mobile-card {
        display: block;
        border: 1px solid #f0aaa1;
        border-radius: .7rem;
        background: #fff;
        padding: 1.95rem 2rem 1.65rem;
        color: #151515;
      }
      .mobile-card-top,
      .mobile-card-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 1.5rem;
      }
      .mobile-card-top {
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: start;
      }
      .mobile-card-top strong,
      .mobile-card-grid strong {
        display: block;
        margin-top: .55rem;
        font-size: 1.12rem;
      }
      .mobile-label {
        display: block;
        color: #5d342e;
        font-size: .9rem;
        font-weight: 700;
        letter-spacing: .06em;
      }
      .status {
        border: 0;
        padding: .62rem .9rem;
        color: #197b2d;
        background: #e6f3e8;
        font-size: .94rem;
        white-space: nowrap;
      }
      .status.active i {
        display: inline-block;
        width: .65rem;
        height: .65rem;
        margin-right: .25rem;
        border-radius: 50%;
        background: #238b35;
      }
      .mobile-card-divider {
        margin-top: 1.85rem;
        padding-top: 1.85rem;
        border-top: 1px solid #f0b0a8;
      }
      .mobile-license-id > span:last-child,
      .mobile-card-grid > div > span:last-child {
        display: block;
        margin-top: .6rem;
        font-size: 1rem;
      }
      .document-icon {
        display: inline-block;
        margin: 0 .8rem 0 .25rem;
        color: #1c4d80;
        font-size: 1.4rem;
      }
      .mobile-action em {
        display: block;
        margin-top: .85rem;
        color: #5d342e;
        font-size: 1rem;
      }
      .mobile-action .buy-btn,
      .mobile-action .cancel-btn {
        margin-top: .75rem;
      }
      .enterprise-security {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 21rem;
        margin-top: 1.35rem;
        border: 1px dashed #efaaa0;
        border-radius: .7rem;
        background: #f0f1f2;
        color: #111;
        text-align: center;
      }
      .shield-icon {
        position: relative;
        width: 2rem;
        height: 2.35rem;
        margin-bottom: 1.25rem;
      }
      .shield-icon::before {
        content: '';
        position: absolute;
        inset: 0;
        background: #9b746c;
        clip-path: polygon(50% 0, 100% 15%, 94% 65%, 78% 88%, 50% 100%, 22% 88%, 6% 65%, 0 15%);
      }
      .shield-icon::after {
        content: '✓';
        position: absolute;
        inset: .25rem .35rem .35rem;
        display: grid;
        place-items: center;
        color: #f0f1f2;
        font-size: 1.25rem;
        font-weight: 900;
      }
      .enterprise-security strong {
        font-size: 1.05rem;
        font-weight: 500;
      }
      .enterprise-security p {
        margin: 1rem 0 1.8rem;
        color: #5d342e;
        font-size: 1rem;
        line-height: 1.45;
      }
      .enterprise-security button {
        min-width: 13.4rem;
        border: 0;
        border-radius: .6rem;
        padding: .8rem 1.1rem;
        background: #d40000;
        color: #fff;
        font-size: 1rem;
        font-weight: 800;
      }
      .action-text {
        margin-top: .8rem;
      }
      .pager {
        margin-top: 3.35rem;
        flex-wrap: nowrap;
        justify-content: center;
        max-width: 100%;
        border: 0;
        border-radius: .35rem;
        background: transparent;
        padding: 0;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .pager::-webkit-scrollbar {
        display: none;
      }
      .pager button {
        min-width: 2.65rem;
        height: 2.65rem;
        border-radius: .35rem;
        background: #e00000;
        color: #fff;
        font-size: 1.1rem;
        font-weight: 700;
      }
      .pager .pager-control {
        min-width: 3.6rem;
        padding: 0 .45rem;
        font-size: .82rem;
      }
      .pager-size {
        flex: 0 0 auto;
        margin: 0 0 0 .35rem;
        font-size: .7rem;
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
  readonly groupFilter = signal('all');
  readonly softwareFilter = signal('all');
  readonly currentPage = signal(1);
  readonly pageSize = 5;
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
  readonly filteredRows = computed(() => {
    const groupId = this.groupFilter() === 'all' ? 0 : Number(this.groupFilter());
    const softwareId = this.softwareFilter() === 'all' ? 0 : Number(this.softwareFilter());
    return this.rows()
      .filter((row) => !groupId || Number(row.groupId || 0) === groupId)
      .filter((row) => !softwareId || Number(row.productId || 0) === softwareId)
      .sort((a, b) => {
        const typeOrder = Number(this.isGroupPlan(b)) - Number(this.isGroupPlan(a));
        if (typeOrder) return typeOrder;
        const groupOrder = (a.groupName || '').localeCompare(b.groupName || '');
        if (groupOrder) return groupOrder;
        const softwareOrder = this.softwareLabel(a).localeCompare(this.softwareLabel(b));
        return softwareOrder || this.dateMs(b.startOn) - this.dateMs(a.startOn);
      });
  });
  readonly groupPlanCount = computed(() => this.filteredRows().filter((row) => this.isGroupPlan(row)).length);
  readonly individualPlanCount = computed(() => this.filteredRows().filter((row) => !this.isGroupPlan(row)).length);
  readonly hasActiveFilters = computed(() => this.groupFilter() !== 'all' || this.softwareFilter() !== 'all');
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredRows().length / this.pageSize)));
  readonly pagedRows = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredRows().slice(start, start + this.pageSize);
  });
  readonly pageNumbers = computed(() => Array.from({ length: this.totalPages() }, (_, index) => index + 1));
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

  goToPage(page: number): void {
    this.currentPage.set(Math.min(Math.max(1, page), this.totalPages()));
  }

  previousPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }

  setGroupFilter(value: string): void {
    this.groupFilter.set(value || 'all');
    this.currentPage.set(1);
  }

  setSoftwareFilter(value: string): void {
    this.softwareFilter.set(value || 'all');
    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.groupFilter.set('all');
    this.softwareFilter.set('all');
    this.currentPage.set(1);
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

    return item.cancelAtPeriodEnd !== true;
  }

  async cancel(item: LicenseRow): Promise<void> {
    if (!this.canCancel(item) || this.cancellingSubscriptionId() !== null) {
      return;
    }

    const confirmed = await this.confirm.confirm({
      title: 'Cancel Subscription',
      message: `This stops future renewals. You will keep access until ${this.formatDate(item.expiredOn)}. Cancellation does not issue a refund.`,
      confirmText: 'Cancel subscription',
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
      if (item.groupLicenseCount !== undefined) return Math.max(0, Number(item.groupLicenseCount || 0));
      return Math.max(0, Number(item.noOfLicenses || 0));
    }
    return Math.max(1, item.appLicenseCount || item.noOfLicensesAssigned || item.noOfLicenses || 1);
  }

  subscriptionLabel(item: LicenseRow): string {
    const title = item.productTitle?.trim() || `Plan #${item.productPlanId || item.productId}`;
    const planType = this.resolvePlanType(item);
    return planType ? `${title} (${planType})` : title;
  }

  softwareLabel(item: LicenseRow): string {
    return item.productTitle?.trim() || `Software #${item.productId}`;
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
      this.currentPage.set(1);
      this.error.set('Please login to view subscriptions.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    Promise.all([
      this.apps.refreshApps(),
      this.apps.refreshMyApps(),
      firstValueFrom(this.api.getAssignLicenses().pipe(catchError(() => of([] as AssignLicenseItem[])))),
      firstValueFrom(this.api.getOrganizationGroups(true).pipe(catchError(() => of([] as GroupItem[]))))
    ])
      .then(([, , assignments, groups]) => {
        this.rows.set(this.buildRowsFromMyApps(assignments, groups));
        this.currentPage.set(1);
      })
      .catch(() => {
        this.rows.set([]);
        this.currentPage.set(1);
        this.error.set('Unable to load subscriptions right now.');
      })
      .finally(() => this.loading.set(false));
  }

  private buildRowsFromMyApps(assignments: AssignLicenseItem[], groups: GroupItem[]): LicenseRow[] {
    const rowsByKey = new Map<string, LicenseRow>();
    const groupNames = new Map(groups.map((group) => [Number(group.groupId), group.name?.trim() || `Group ${group.groupId}`]));
    for (const sub of this.apps.mySubscriptions()) {
      if ((sub.subscriptionId || 0) > 0) {
        if (this.isGroupPlan(sub)) {
          const assignedByGroup = new Map<number, AssignLicenseItem[]>();
          for (const assignment of assignments) {
            if (assignment.isActive === false || assignment.subscriptionId !== sub.subscriptionId || Number(assignment.groupId || 0) <= 0) continue;
            const groupId = Number(assignment.groupId);
            assignedByGroup.set(groupId, [...(assignedByGroup.get(groupId) || []), assignment]);
          }
          if (assignedByGroup.size === 0) {
            const key = `${this.rowKey(sub.productId, this.resolvePlanType(sub), sub.subscriptionId)}:unassigned`;
            rowsByKey.set(key, { ...sub, viewKey: key, groupId: 0, groupName: 'Not assigned' });
          } else {
            for (const [groupId, groupAssignments] of assignedByGroup) {
              const key = `${this.rowKey(sub.productId, this.resolvePlanType(sub), sub.subscriptionId)}:group:${groupId}`;
              const assignedUsers = new Set(groupAssignments.map((item) => item.tenantUserId).filter((id) => Number(id) > 0)).size;
              rowsByKey.set(key, {
                ...sub,
                viewKey: key,
                groupId,
                groupName: groupNames.get(groupId) || `Group ${groupId}`,
                groupLicenseCount: assignedUsers || groupAssignments.length
              });
            }
          }
        } else {
          const key = this.rowKey(sub.productId, this.resolvePlanType(sub), sub.subscriptionId);
          rowsByKey.set(key, { ...sub, viewKey: key });
        }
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
        rowsByKey.set(key, { ...row, viewKey: key });
      }
    }

    return Array.from(rowsByKey.values())
      .sort((a, b) => this.dateMs(b.startOn) - this.dateMs(a.startOn));
  }

  private rowKey(productId: number, planType?: string, subscriptionId?: number): string {
    const normalizedPlan = (planType || '').trim().toLowerCase().replace(/\s+/g, '-');
    return `${Number(productId || 0)}:${normalizedPlan || Number(subscriptionId || 0)}`;
  }

  resolvePlanType(item: Pick<LicenseRow, 'planType' | 'appPlanType' | 'noOfLicenses' | 'noOfLicensesAssigned' | 'appLicenseCount'>): string {
    const explicit = item.planType?.trim() || item.appPlanType?.trim();
    if (explicit) return explicit;
    return this.isGroupPlan(item) ? 'Group Plan' : 'Individual Plan';
  }

  isGroupPlan(item: {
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
