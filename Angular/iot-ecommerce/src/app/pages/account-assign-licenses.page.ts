import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { AssignLicenseItem, EmployeeItem, GroupItem, Subscription } from '../core/models';

@Component({
  selector: 'app-account-assign-licenses-page',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <section class="assign-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a><span class="sep">/</span><span class="active">Assign Licenses</span></p>
      <div class="assign-card">
        <div class="assign-head">
          <h2>Assign Licenses</h2>
          <div class="head-actions">
            @if (!loading && totalApps > 0 && remainingLicenses > 0) {
              <button type="button" class="add-btn" routerLink="/account/user/add">Add Licenses</button>
            }
            <select class="filter-select" aria-label="Filter by group" [(ngModel)]="groupFilter">
              <option [ngValue]="0">All Groups</option>
              @for (group of groups; track group.groupId) { <option [ngValue]="group.groupId">{{ group.name }}</option> }
            </select>
            <select class="filter-select" aria-label="Filter by license" [(ngModel)]="licenseFilter">
              <option [ngValue]="0">All Licenses</option>
              @for (sub of subscribedAppWiseSubscriptions(); track sub.subscriptionId) { <option [ngValue]="sub.subscriptionId">{{ getSubscriptionFilterLabel(sub) }}</option> }
            </select>
            <div class="search-wrap"><input type="text" placeholder="Search" [(ngModel)]="search" /><button type="button" class="search-btn" aria-label="Search assignments"><span class="material-symbols-outlined" aria-hidden="true">search</span></button></div>
          </div>
        </div>
        @if (!loading) {
          <p class="license-summary">
            Total Licenses: {{ totalAllowedLicenses }} | Apps: {{ totalApps }} | Assigned: {{ totalAssignedLicenses }} | Remaining: {{ remainingLicenses }}
          </p>
        }

        <div class="assign-body">
          @for (section of appSections; track section.subscriptionId) {
            <section class="app-section">
              <div class="app-section-head">
                <div><h3>{{ section.name }}</h3><p>{{ section.bundle }} · {{ section.assigned }} assigned · {{ section.remaining }} remaining · {{ section.total }} total</p></div>
                <span>{{ section.groupCount }} {{ section.groupCount === 1 ? 'group' : 'groups' }}</span>
              </div>
              <div class="app-section-list">
                @for (item of section.items; track item.assignLicenseId) {
                  <article class="user-item">
                    <div class="avatar" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="18" stroke="#222" stroke-width="1.5"/><circle cx="20" cy="15" r="7" stroke="#222" stroke-width="1.5"/><path d="M7 33c2.5-6.5 8-10 13-10s10.5 3.5 13 10" stroke="#222" stroke-width="1.5" stroke-linecap="round"/></svg></div>
                    <div class="user-text"><h4>{{ getEmployeeLabel(item) }}</h4><p>Group: {{ getGroupLabel(item) }}</p><p class="bundle-line">{{ getLicenseBundleName(item) }}</p></div>
                    <div class="user-actions"><button type="button" (click)="editAssign(item)" aria-label="Edit assignment"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button><button type="button" (click)="deleteAssign(item)" aria-label="Delete assignment"><span class="material-symbols-outlined" aria-hidden="true">delete</span></button></div>
                  </article>
                }
                @if (section.items.length === 0) {
                  <p class="empty-section">No licenses from this app have been assigned yet.</p>
                }
              </div>
            </section>
          }
          @if (!loading && !error && appSections.length === 0) { <p class="status">No apps or license assignments match the selected filters.</p> }
          @if (loading) { <p class="status">Loading assignments...</p> }
          @if (error) { <p class="status error">{{ error }}</p> }
        </div>
      </div>
    </section>
  `,
  styles: [`:host{display:block}.assign-shell{max-width:1680px;margin:0 auto;padding:.9rem .75rem 1.2rem;color:#2f2f2f;min-height:calc(100vh - 110px)}.breadcrumb{margin:0 0 .75rem;font-size:1.24rem;font-weight:500}.breadcrumb a{color:inherit;text-decoration:none}.sep{padding:0 .45rem;color:#444}.active{color:#e30000}.assign-card{border:1px solid #e5e8ec;border-radius:.45rem;background:#f7f8fa;min-height:calc(100vh - 250px);display:grid;grid-template-rows:auto auto 1fr;overflow:hidden}.assign-head{display:flex;justify-content:space-between;align-items:center;gap:.7rem;border-bottom:1px solid #e5e8ec;background:#f5f6f8;padding:.62rem .8rem}.head-actions{display:flex;align-items:center;gap:.55rem;width:min(1050px,100%)}.filter-select{height:2.35rem;border:1px solid #d8dde3;border-radius:.3rem;background:#fff;padding:0 .55rem;color:#27364a;min-width:125px}.search-wrap{display:grid;grid-template-columns:1fr 56px;border:1px solid #d8dde3;background:#fff;border-radius:.3rem;overflow:hidden;flex:1}.search-wrap input{border:none;outline:none;font-size:.95rem;padding:.45rem .65rem}.search-btn{border:none;border-left:1px solid #d8dde3;background:#fff}.add-btn{border:none;border-radius:.3rem;min-width:120px;padding:.6rem .65rem;background:#e30000;color:#fff}.license-summary{margin:0;padding:.5rem .8rem;border-bottom:1px solid #e5e8ec;background:#fff;font-size:.92rem;color:#223}.assign-body{padding:1rem;display:grid;gap:1.2rem;align-content:start}.app-section{border:1px solid #d8dde3;border-radius:.5rem;background:#fff;overflow:hidden}.app-section-head{display:flex;justify-content:space-between;align-items:center;padding:.7rem .9rem;border-bottom:1px solid #e5e8ec;background:#f5f6f8}.app-section-head h3{margin:0;color:#172b45;font-size:1.08rem}.app-section-head p{margin:.2rem 0 0;color:#53657a;font-size:.87rem}.app-section-head>span{color:#e30000;font-weight:700}.app-section-list{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.8rem;padding:.8rem}.user-item{border:1px solid #d8dde3;border-radius:.35rem;background:#f9fafb;display:grid;grid-template-columns:auto 1fr auto;gap:.55rem;align-items:center;padding:.5rem .55rem}.avatar{width:50px;height:50px;border:1px solid #222;border-radius:.35rem;display:grid;place-items:center;background:#fff}.avatar svg{width:38px;height:38px}.user-text h4{margin:0 0 .1rem;font-size:1rem;font-weight:500;color:#111}.user-text p{margin:0;font-size:.82rem}.bundle-line{font-size:.82rem;color:#4b5563}.user-actions{display:flex;gap:.45rem}.user-actions button{border:none;background:#fff;color:#e30000;font-size:.95rem;cursor:pointer}.status{margin:.4rem}.error{color:#b00020}@media(max-width:1000px){.head-actions{flex-wrap:wrap}.search-wrap{min-width:220px}.app-section-list{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.assign-shell{padding:.8rem .6rem 1rem}.breadcrumb{font-size:1rem}.assign-head{align-items:flex-start;flex-direction:column}.head-actions{width:100%;display:grid;grid-template-columns:1fr 1fr}.add-btn,.search-wrap{grid-column:1/-1}.filter-select{width:100%}.assign-body{padding:.65rem}.app-section-list{grid-template-columns:1fr}.user-item{grid-template-columns:auto 1fr auto}.assign-card{min-height:0}}`]
})
export class AccountAssignLicensesPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmDialogService);
  private readonly cdr = inject(ChangeDetectorRef);
  items: AssignLicenseItem[] = [];
  employees: EmployeeItem[] = [];
  subscriptions: Subscription[] = [];
  groups: GroupItem[] = [];
  search = '';
  groupFilter = 0;
  licenseFilter = 0;
  loading = false;
  error = '';

  get filtered(): AssignLicenseItem[] {
    const q = this.search.trim().toLowerCase();
    const visibleItems = this.groupPlanItems().filter((item) =>
      (!this.groupFilter || Number(item.groupId) === Number(this.groupFilter)) &&
      (!this.licenseFilter || Number(item.subscriptionId) === Number(this.licenseFilter))
    );
    return q
      ? visibleItems.filter((x) =>
          (`${x.assignLicenseId} ${x.tenantUserId} ${x.empId || ''} ${x.subscriptionId} ${this.getEmployeeLabel(x)} ${this.getAssignedAppName(x)} ${this.getLicenseBundleName(x)} ${this.getSubscriptionLabel(x)}`)
            .toLowerCase()
            .includes(q))
      : visibleItems;
  }

  get appSections(): Array<{ subscriptionId: number; name: string; bundle: string; total: number; assigned: number; remaining: number; groupCount: number; items: AssignLicenseItem[] }> {
    const q = this.search.trim().toLowerCase();
    return this.subscribedAppWiseSubscriptions()
      .filter((sub) => !this.licenseFilter || Number(sub.subscriptionId) === Number(this.licenseFilter))
      .map((sub) => {
        const name = this.getSubscriptionAppName(sub);
        const subscriptionItems = this.groupPlanItems().filter((item) => Number(item.subscriptionId) === Number(sub.subscriptionId));
        const items = subscriptionItems.filter((item) => {
          if (this.groupFilter && Number(item.groupId) !== Number(this.groupFilter)) return false;
          if (!q || name.toLowerCase().includes(q)) return true;
          return (`${this.getEmployeeLabel(item)} ${this.getGroupLabel(item)} ${this.getLicenseBundleName(item)}`).toLowerCase().includes(q);
        });
        return {
          subscriptionId: sub.subscriptionId,
          name,
          bundle: sub.licenseBundleName?.trim() || this.planTypeLabel(sub),
          total: this.subscriptionTotalLicenses(sub),
          assigned: this.subscriptionAssignedLicenses(sub, subscriptionItems.length),
          remaining: this.subscriptionRemainingLicenses(sub, subscriptionItems.length),
          groupCount: new Set(subscriptionItems.map((item) => Number(item.groupId)).filter((id) => id > 0)).size,
          items
        };
      })
      .filter((section) => {
        if (this.groupFilter && section.items.length === 0) return false;
        return !q || section.name.toLowerCase().includes(q) || section.items.length > 0;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  get totalAllowedLicenses(): number {
    return this.subscribedAppWiseSubscriptions().reduce((sum, sub) => sum + this.subscriptionTotalLicenses(sub), 0);
  }

  get totalAssignedLicenses(): number {
    return this.subscribedAppWiseSubscriptions().reduce((sum, sub) => {
      const itemCount = this.groupPlanItems().filter((item) => Number(item.subscriptionId) === Number(sub.subscriptionId)).length;
      return sum + this.subscriptionAssignedLicenses(sub, itemCount);
    }, 0);
  }

  get totalApps(): number {
    return new Set(this.subscribedAppWiseSubscriptions().map((sub) => Number(sub.productId))).size;
  }

  get remainingLicenses(): number {
    return this.subscribedAppWiseSubscriptions().reduce((sum, sub) => {
      const itemCount = this.groupPlanItems().filter((item) => Number(item.subscriptionId) === Number(sub.subscriptionId)).length;
      return sum + this.subscriptionRemainingLicenses(sub, itemCount);
    }, 0);
  }

  private groupPlanItems(): AssignLicenseItem[] {
    const groupSubscriptionIds = new Set(this.subscribedAppWiseSubscriptions().map((sub) => Number(sub.subscriptionId)));
    return this.items.filter((item) =>
      item.isActive !== false &&
      (groupSubscriptionIds.has(Number(item.subscriptionId)) || (item.planType || '').trim().toLowerCase() === 'group plan')
    );
  }

  subscribedAppWiseSubscriptions(): Subscription[] {
    const now = Date.now();
    const active = this.subscriptions.filter((sub) => {
      if (sub.isActive === false || sub.isExpired) {
        return false;
      }
      const end = Date.parse(sub.expiredOn);
      return (Number.isFinite(end) ? end > now : true) && this.isGroupPlanSubscription(sub);
    });

    // Each active subscription is a distinct license pool. Collapsing by app
    // hides additional purchases of the same app and produces incorrect totals.
    return active.sort((a, b) => Date.parse(b.startOn) - Date.parse(a.startOn));
  }

  ngOnInit(): void {
    this.loading = true;
    this.error = '';
    this.api.getAssignLicensePageData()
      .subscribe({
        next: (pageData) => {
          this.employees = pageData.members ?? [];
          this.subscriptions = this.filterActiveSubscriptions(pageData.licenses ?? []);
          this.items = pageData.assignments ?? [];
          this.groups = pageData.groups ?? [];
          this.loading = false;
          if (this.subscriptions.length === 0) {
            this.error = 'No purchased group-plan app licenses are available for assignment.';
          }
          // Angular's zoneless runtime does not schedule a render for plain
          // component fields changed inside an HttpClient subscription.
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.error = Number(error?.status || 0) === 401
            ? 'Your session expired. Please sign in again, then reopen Assign Licenses.'
            : 'Unable to load purchased apps, groups, and licenses. Confirm the API is running and reload the page.';
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
  }

  editAssign(item: AssignLicenseItem): void { this.router.navigateByUrl(`/account/user/${item.assignLicenseId}/edit`); }

  getEmployeeLabel(item: AssignLicenseItem): string {
    const apiName = item.employeeName?.trim();
    if (apiName) {
      return item.empCode?.trim() ? `${item.empCode.trim()} - ${apiName}` : apiName;
    }
    const emp = this.employees.find((x) => x.empId === item.empId);
    if (!emp) return item.employeeName || item.employeeEmail || `Tenant User #${item.tenantUserId}`;
    const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
    const base = fullName || emp.primaryEmail || item.employeeName || `Tenant User #${item.tenantUserId}`;
    return `${emp.empCode || `EMP-${emp.empId}`} - ${base}`;
  }

  getAssignedAppName(item: AssignLicenseItem): string {
    const apiTitle = item.productTitle?.trim();
    if (apiTitle) return apiTitle;
    const sub = this.subscriptions.find((x) => x.subscriptionId === item.subscriptionId);
    const subscriptionTitle = sub?.productTitle?.trim();
    if (subscriptionTitle) return subscriptionTitle;
    if (this.subscriptions.length === 1) {
      const onlySub = this.subscriptions[0];
      const onlyTitle = onlySub.productTitle?.trim();
      if (onlyTitle) return onlyTitle;
    }
    return `App subscription #${item.subscriptionId}`;
  }

  getSubscriptionAppName(sub: Subscription): string {
    return sub.productTitle?.trim() || `License #${sub.subscriptionId}`;
  }

  getSubscriptionFilterLabel(sub: Subscription): string {
    const total = this.subscriptionTotalLicenses(sub);
    const remaining = Math.max(0, Number(sub.noOfLicenses || 0));
    const bundle = sub.licenseBundleName?.trim() || this.planTypeLabel(sub);
    return `${this.getSubscriptionAppName(sub)} — ${bundle} (${remaining}/${total} remaining)`;
  }

  getGroupLabel(item: AssignLicenseItem): string {
    return this.groups.find((group) => Number(group.groupId) === Number(item.groupId))?.name
      || (item.groupId ? `Group #${item.groupId}` : 'No group');
  }

  getSubscriptionLabel(item: AssignLicenseItem): string {
    const sub = this.subscriptions.find((x) => x.subscriptionId === item.subscriptionId);
    const sameSubscription = this.items
      .filter((x) => x.subscriptionId === item.subscriptionId)
      .sort((a, b) => a.assignLicenseId - b.assignLicenseId);
    const position = sameSubscription.findIndex((x) => x.assignLicenseId === item.assignLicenseId) + 1;
    const planType = item.planType?.trim() || (sub ? this.planTypeLabel(sub) : 'License Plan');
    return `${planType} - License ${Math.max(1, position)}`;
  }

  getLicenseBundleName(item: AssignLicenseItem): string {
    const apiValue = item.licenseBundleName?.trim();
    if (apiValue) {
      return apiValue;
    }
    const sub = this.subscriptions.find((x) => x.subscriptionId === item.subscriptionId);
    const subscriptionValue = sub?.licenseBundleName?.trim();
    if (subscriptionValue) {
      return subscriptionValue;
    }
    const fallback = this.getAssignedAppName(item).trim();
    return fallback ? `${fallback}'s Licenses` : `Subscription #${item.subscriptionId}`;
  }

  async deleteAssign(item: AssignLicenseItem): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete Assignment', message: `Delete assignment #${item.assignLicenseId}?`, confirmText: 'Delete', cancelText: 'Cancel', destructive: true });
    if (!ok) return;
    this.api.deleteAssignLicense(item.assignLicenseId, item.groupId).subscribe({
      next: () => {
        this.items = this.items.filter((x) => x.assignLicenseId !== item.assignLicenseId);
        this.ngOnInit();
      }
    });
  }

  private filterActiveSubscriptions(items: Subscription[]): Subscription[] {
    const now = Date.now();
    return (items ?? []).filter((sub) => {
      if (sub.isActive === false || sub.isExpired) return false;
      const end = Date.parse(sub.expiredOn);
      return (Number.isFinite(end) ? end > now : true) && this.isGroupPlanSubscription(sub);
    });
  }

  private isGroupPlanSubscription(sub: Subscription): boolean {
    const planType = (sub.planType || '').trim().toLowerCase();
    if (planType === 'group plan') return true;
    if (planType === 'individual plan') return false;
    return Math.max(Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0)) > 1;
  }

  private planTypeLabel(sub: { noOfLicenses?: number; noOfLicensesAssigned?: number }): string {
    const licenseCount = Math.max(1, Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0));
    return licenseCount > 1 ? 'Group Plan' : 'Individual Plan';
  }

  private subscriptionTotalLicenses(sub: Subscription): number {
    return Math.max(0, Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0));
  }

  private subscriptionAssignedLicenses(sub: Subscription, assignmentCount: number): number {
    const total = this.subscriptionTotalLicenses(sub);
    const remaining = Math.max(0, Number(sub.noOfLicenses || 0));
    return Math.min(total, Math.max(assignmentCount, total - remaining));
  }

  private subscriptionRemainingLicenses(sub: Subscription, assignmentCount: number): number {
    return Math.max(0, this.subscriptionTotalLicenses(sub) - this.subscriptionAssignedLicenses(sub, assignmentCount));
  }

}
