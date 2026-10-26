import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { GroupItem, GroupLicenseAssignResult, Subscription } from '../core/models';

type SubscriptionOption = {
  subscriptionId: number;
  productTitle: string;
  remaining: number;
  total: number;
  expiresOn: string;
};

@Component({
  selector: 'app-account-assign-group-license-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="assign-group-shell">
      <p class="breadcrumb">
        <a routerLink="/account">Account</a>
        <span class="sep">/</span>
        <a routerLink="/account/groups">Groups</a>
        <span class="sep">/</span>
        <span class="active">Assign Group License</span>
      </p>

      <div class="assign-panel">
        <header class="panel-head">
          <div>
            <h1>Assign Group License</h1>
            <p>Select a group and app license to assign access to group members.</p>
          </div>
          <button type="button" class="back-btn" routerLink="/account/groups">Back</button>
        </header>

        <form class="assign-form" (ngSubmit)="assignLicense()">
          <label>
            <span>Group</span>
            <select name="selectedGroupId" [(ngModel)]="selectedGroupId" (ngModelChange)="result = null">
              @for (group of groups; track group.groupId) {
                <option [ngValue]="group.groupId">{{ group.name }} ({{ group.employeeCount }} members)</option>
              }
            </select>
          </label>

          <label>
            <span>License</span>
            <select name="selectedSubscriptionId" [(ngModel)]="selectedSubscriptionId" (ngModelChange)="result = null">
              @for (item of subscriptionOptions; track item.subscriptionId) {
                <option [ngValue]="item.subscriptionId">
                  {{ item.productTitle }} - {{ item.remaining }} remaining
                </option>
              }
            </select>
          </label>

          <label class="check-row">
            <input type="checkbox" name="includeInactiveEmployees" [(ngModel)]="includeInactiveEmployees" />
            <span>Include inactive employees</span>
          </label>

          <div class="summary-grid">
            <article>
              <small>Selected Group</small>
              <strong>{{ selectedGroup?.name || '-' }}</strong>
            </article>
            <article>
              <small>Members</small>
              <strong>{{ selectedGroup?.employeeCount || 0 }}</strong>
            </article>
            <article>
              <small>Remaining Licenses</small>
              <strong>{{ selectedSubscription?.remaining || 0 }}</strong>
            </article>
          </div>

          <div class="actions">
            <button type="button" routerLink="/account/groups">Cancel</button>
            <button type="submit" [disabled]="loading || saving || !selectedGroupId || !selectedSubscriptionId">
              {{ saving ? 'Assigning...' : 'Assign License' }}
            </button>
          </div>
        </form>

        @if (loading) {
          <p class="status">Loading group license details...</p>
        }
        @if (!loading && groups.length === 0) {
          <p class="status error">No manageable groups found.</p>
        }
        @if (!loading && subscriptionOptions.length === 0) {
          <p class="status error">No group license plan found.</p>
        }
        @if (error) {
          <p class="status error">{{ error }}</p>
        }
        @if (result) {
          <section class="result-card" aria-live="polite">
            <h2>{{ result.groupName }}</h2>
            <div class="result-grid">
              <span><strong>{{ result.requestedUsers }}</strong> Requested</span>
              <span><strong>{{ result.assignedUsers }}</strong> Assigned</span>
              <span><strong>{{ result.skippedUsers }}</strong> Skipped</span>
              <span><strong>{{ result.remainingLicenses }}</strong> Remaining</span>
            </div>
          </section>
        }
      </div>
    </section>
  `,
  styles: [`
    :host{display:block}.assign-group-shell{max-width:1120px;margin:0 auto;padding:1rem;color:#172033}.breadcrumb{margin:0 0 1rem;font-size:1.12rem;font-weight:500}.breadcrumb a{color:inherit;text-decoration:none}.sep{padding:0 .45rem;color:#64748b}.active{color:#e30000}.assign-panel{border:1px solid #d8dde3;border-radius:.5rem;background:#fff;box-shadow:0 14px 32px rgba(15,23,42,.07);overflow:hidden}.panel-head{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;padding:1.25rem 1.35rem;border-bottom:1px solid #e5e8ec;background:#f8fafc}.panel-head h1{margin:0;font-size:1.8rem;font-weight:650;color:#0f172a}.panel-head p{margin:.25rem 0 0;color:#526579}.back-btn{border:1px solid #cbd5e1;border-radius:.45rem;background:#fff;color:#0f49b8;padding:.6rem .95rem;font-weight:700;cursor:pointer}.assign-form{display:grid;gap:1rem;padding:1.35rem}label{display:grid;gap:.45rem;font-weight:700}select{min-height:3rem;border:1px solid #abc0d1;border-radius:.45rem;background:#fff;padding:0 .75rem;font-size:1rem;color:#0f172a}.check-row{display:flex;align-items:center;gap:.55rem;font-weight:600;color:#334155}.check-row input{width:18px;height:18px}.summary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.8rem}.summary-grid article{border:1px solid #e2e8f0;border-radius:.45rem;background:#fbfcfe;padding:.9rem}.summary-grid small{display:block;color:#64748b;font-weight:700}.summary-grid strong{display:block;margin-top:.3rem;font-size:1.2rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.actions{display:flex;justify-content:flex-end;gap:.75rem}.actions button{border:0;border-radius:.4rem;padding:.7rem 1.1rem;background:#fff;color:#e30000;box-shadow:0 8px 20px rgba(15,23,42,.09);font-weight:700;cursor:pointer}.actions button[type=submit]{background:#0f49b8;color:#fff}.actions button:disabled{opacity:.55;cursor:not-allowed}.status{margin:0;padding:0 1.35rem 1rem;color:#526579}.error{color:#b00020}.result-card{margin:0 1.35rem 1.35rem;border:1px solid #bbf7d0;border-radius:.5rem;background:#f0fdf4;padding:1rem}.result-card h2{margin:0 0 .75rem;font-size:1.25rem;color:#14532d}.result-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.65rem}.result-grid span{border:1px solid #dcfce7;border-radius:.4rem;background:#fff;padding:.65rem;color:#166534}.result-grid strong{display:block;font-size:1.3rem;color:#052e16}@media(max-width:760px){.panel-head{display:grid}.summary-grid,.result-grid{grid-template-columns:1fr}.actions{justify-content:flex-start;flex-wrap:wrap}}
  `]
})
export class AccountAssignGroupLicensePageComponent implements OnInit {
  private readonly api = inject(ApiService);

  groups: GroupItem[] = [];
  subscriptionOptions: SubscriptionOption[] = [];
  selectedGroupId = 0;
  selectedSubscriptionId = 0;
  includeInactiveEmployees = false;
  loading = true;
  saving = false;
  error = '';
  result: GroupLicenseAssignResult | null = null;

  ngOnInit(): void {
    forkJoin({
      groups: this.api.getOrganizationGroups(true).pipe(catchError(() => of([] as GroupItem[]))),
      subscriptions: this.api.getAssignableSubscriptions().pipe(catchError(() => of([] as Subscription[])))
    }).subscribe({
      next: ({ groups, subscriptions }) => {
        this.groups = (groups ?? []).filter((group) => group.canManageMembers);
        this.subscriptionOptions = this.buildSubscriptionOptions(subscriptions ?? []);
        this.selectedGroupId = this.groups[0]?.groupId ?? 0;
        this.selectedSubscriptionId = this.subscriptionOptions[0]?.subscriptionId ?? 0;
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load group license details.';
        this.loading = false;
      }
    });
  }

  get selectedGroup(): GroupItem | undefined {
    return this.groups.find((group) => group.groupId === Number(this.selectedGroupId));
  }

  get selectedSubscription(): SubscriptionOption | undefined {
    return this.subscriptionOptions.find((item) => item.subscriptionId === Number(this.selectedSubscriptionId));
  }

  assignLicense(): void {
    this.error = '';
    this.result = null;
    if (!this.selectedGroupId) {
      this.error = 'Please select a group.';
      return;
    }
    if (!this.selectedSubscriptionId) {
      this.error = 'Please select a license.';
      return;
    }

    this.saving = true;
    this.api.assignLicenseToGroup({
      groupId: Number(this.selectedGroupId),
      subscriptionId: Number(this.selectedSubscriptionId),
      isActive: true,
      includeInactiveEmployees: this.includeInactiveEmployees
    }).subscribe({
      next: (result) => {
        this.result = result;
        this.saving = false;
        this.refreshSubscriptions();
      },
      error: (err) => {
        this.error = this.formatApiError(err?.error) || 'Failed to assign group license.';
        this.saving = false;
      }
    });
  }

  private refreshSubscriptions(): void {
    this.api.getAssignableSubscriptions().pipe(catchError(() => of([] as Subscription[]))).subscribe({
      next: (subscriptions) => {
        this.subscriptionOptions = this.buildSubscriptionOptions(subscriptions ?? []);
        if (!this.subscriptionOptions.some((item) => item.subscriptionId === Number(this.selectedSubscriptionId))) {
          this.selectedSubscriptionId = this.subscriptionOptions[0]?.subscriptionId ?? 0;
        }
      }
    });
  }

  private buildSubscriptionOptions(subscriptions: Subscription[]): SubscriptionOption[] {
    return (subscriptions ?? [])
      .filter((sub) => this.isActiveSubscription(sub))
      .filter((sub) => Math.max(Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0)) > 1)
      .map((sub) => ({
        subscriptionId: sub.subscriptionId,
        productTitle: sub.productTitle || `App #${sub.productId}`,
        remaining: Math.max(0, Number(sub.noOfLicenses || 0)),
        total: Math.max(Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0)),
        expiresOn: sub.expiredOn
      }))
      .sort((a, b) => a.productTitle.localeCompare(b.productTitle));
  }

  private isActiveSubscription(sub: Subscription): boolean {
    if (sub.isActive === false || sub.isExpired) return false;
    const end = Date.parse(sub.expiredOn);
    return Number.isFinite(end) ? end > Date.now() : true;
  }

  private formatApiError(error: unknown): string {
    if (typeof error === 'string') return error;
    if (error && typeof error === 'object') {
      const message = (error as Record<string, unknown>)['message'];
      const title = (error as Record<string, unknown>)['title'];
      if (typeof message === 'string') return message;
      if (typeof title === 'string') return title;
    }
    return '';
  }
}
