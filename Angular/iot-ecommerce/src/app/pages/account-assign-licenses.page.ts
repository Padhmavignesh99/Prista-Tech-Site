import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { AssignLicenseItem, EmployeeItem, GroupItem, Order, ProductPlan, SoftwareApp, Subscription } from '../core/models';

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
              @for (sub of subscribedAppWiseSubscriptions(); track sub.subscriptionId) { <option [ngValue]="sub.subscriptionId">{{ getSubscriptionAppName(sub) }}</option> }
            </select>
            <div class="search-wrap"><input type="text" placeholder="Search" [(ngModel)]="search" /><button type="button" class="search-btn">&#128269;</button></div>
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
              <div class="app-section-head"><div><h3>{{ section.name }}</h3><p>{{ section.items.length }} licenses assigned</p></div><span>{{ section.items.length }} assigned</span></div>
              <div class="app-section-list">
                @for (item of section.items; track item.assignLicenseId) {
                  <article class="user-item">
                    <div class="avatar" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="18" stroke="#222" stroke-width="1.5"/><circle cx="20" cy="15" r="7" stroke="#222" stroke-width="1.5"/><path d="M7 33c2.5-6.5 8-10 13-10s10.5 3.5 13 10" stroke="#222" stroke-width="1.5" stroke-linecap="round"/></svg></div>
                    <div class="user-text"><h4>{{ getEmployeeLabel(item) }}</h4><p>Group: {{ getGroupLabel(item) }}</p><p class="bundle-line">{{ getLicenseBundleName(item) }}</p></div>
                    <div class="user-actions"><button type="button" (click)="editAssign(item)" aria-label="Edit assignment">&#9998;</button><button type="button" (click)="deleteAssign(item)" aria-label="Delete assignment">&#128465;</button></div>
                  </article>
                }
              </div>
            </section>
          }
          @if (!loading && !error && filtered.length === 0) { <p class="status">No license assignments found.</p> }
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
  items: AssignLicenseItem[] = [];
  employees: EmployeeItem[] = [];
  subscriptions: Subscription[] = [];
  apps: SoftwareApp[] = [];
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

  get appSections(): { subscriptionId: number; name: string; items: AssignLicenseItem[] }[] {
    const sections = new Map<number, { subscriptionId: number; name: string; items: AssignLicenseItem[] }>();
    for (const item of this.filtered) {
      const subscriptionId = Number(item.subscriptionId);
      const existing = sections.get(subscriptionId);
      if (existing) existing.items.push(item);
      else sections.set(subscriptionId, { subscriptionId, name: this.getAssignedAppName(item), items: [item] });
    }
    return [...sections.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  get totalAllowedLicenses(): number {
    return this.subscribedAppWiseSubscriptions().reduce((sum, sub) => sum + this.subscriptionTotalLicenses(sub), 0);
  }

  get totalAssignedLicenses(): number {
    return Math.max(
      this.groupPlanItems().length,
      ...this.groupPlanItems().map((item) => Math.max(0, Number(item.assignedLicenses || 0)))
    );
  }

  get totalApps(): number {
    return this.subscribedAppWiseSubscriptions().length;
  }

  get remainingLicenses(): number {
    const remainingFromAssignments = this.groupPlanItems()
      .map((item) => Math.max(0, Number(item.remainingLicenses || 0)))
      .filter((value) => Number.isFinite(value));
    if (remainingFromAssignments.length > 0) {
      const remaining = Math.min(...remainingFromAssignments);
      if (remaining >= this.totalAllowedLicenses && this.groupPlanItems().length > 0) {
        return Math.max(0, this.totalAllowedLicenses - this.groupPlanItems().length);
      }
      return remaining;
    }
    return Math.max(0, this.totalAllowedLicenses - this.totalAssignedLicenses);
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

    const latestByProduct = new Map<number, Subscription>();
    for (const sub of active) {
      const current = latestByProduct.get(sub.productId);
      if (!current) {
        latestByProduct.set(sub.productId, sub);
        continue;
      }
      const currentStart = Date.parse(current.startOn);
      const nextStart = Date.parse(sub.startOn);
      if (!Number.isFinite(currentStart) || (Number.isFinite(nextStart) && nextStart > currentStart)) {
        latestByProduct.set(sub.productId, sub);
      }
    }

    return [...latestByProduct.values()];
  }

  ngOnInit(): void {
    this.loading = true;
    this.error = '';
    forkJoin({
      employees: this.api.getEmployees().pipe(catchError(() => of([] as EmployeeItem[]))),
      assignableSubscriptions: this.api.getAssignableSubscriptions().pipe(catchError(() => of([] as Subscription[]))),
      subscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of([] as Subscription[]))),
      items: this.api.getAssignLicenses().pipe(catchError(() => of([] as AssignLicenseItem[]))),
      groups: this.api.getGroups(true).pipe(catchError(() => of([] as GroupItem[]))),
      myApps: this.api.getMySoftwareApps().pipe(catchError(() => of([] as SoftwareApp[]))),
      orders: this.api.getMyOrders().pipe(catchError(() => of([] as Order[])))
    })
      .pipe(
        switchMap((res) => {
          const hasValidSubscriptions = this.filterActiveSubscriptions(res.subscriptions ?? []).length > 0;
          const activeAssignable = this.filterActiveSubscriptions(res.assignableSubscriptions ?? []);
          // The assignable-subscriptions endpoint returns the authoritative
          // group-plan total/remaining license state. Put the user's generic
          // subscription response first so it cannot overwrite that state.
          const mergedActive = [...(res.subscriptions ?? []), ...activeAssignable];
          if (mergedActive.length > 0) {
            const byId = new Map<number, Subscription>();
            for (const sub of mergedActive) {
              if ((sub.subscriptionId || 0) > 0) {
                byId.set(sub.subscriptionId, sub);
              }
            }
            return of({
              employees: res.employees ?? [],
              subscriptions: byId.size > 0 ? Array.from(byId.values()) : mergedActive,
              items: res.items ?? [],
              groups: res.groups ?? [],
              apps: res.myApps ?? []
            });
          }

          if (hasValidSubscriptions) {
            return of({
              employees: res.employees ?? [],
              subscriptions: res.subscriptions ?? [],
              items: res.items ?? [],
              groups: res.groups ?? [],
              apps: res.myApps ?? []
            });
          }

          const fallbackProductIds = Array.from(new Set((res.myApps ?? [])
            .map((x) => x.softwareAppId)
            .filter((x) => Number.isFinite(Number(x)) && Number(x) > 0)));
          if (fallbackProductIds.length === 0) {
            return of({
              employees: res.employees ?? [],
              subscriptions: [] as Subscription[],
              items: res.items ?? [],
              groups: res.groups ?? [],
              apps: res.myApps ?? []
            });
          }

          return this.buildFallbackSubscriptionsFromOrders(res.orders ?? [], fallbackProductIds, res.myApps ?? []).pipe(
            map((fallbackSubscriptions) => ({
              employees: res.employees ?? [],
              subscriptions: fallbackSubscriptions,
              items: res.items ?? [],
              groups: res.groups ?? [],
              apps: res.myApps ?? []
            }))
          );
        })
      )
      .subscribe({
        next: (res) => {
          this.employees = res.employees;
          this.subscriptions = res.subscriptions;
          this.items = res.items;
          this.groups = res.groups;
          this.apps = res.apps;
          this.loading = false;
          if (this.subscriptions.length === 0) {
            this.error = 'No active software subscriptions found.';
          } else if (this.items.length === 0) {
            this.error = '';
          }
        },
        error: () => {
          this.error = 'Failed to load license assignments.';
          this.loading = false;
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
    const appBySubscriptionProduct = sub ? this.apps.find((x) => x.softwareAppId === sub.productId)?.name?.trim() : '';
    if (appBySubscriptionProduct) return appBySubscriptionProduct;
    if (this.subscriptions.length === 1) {
      const onlySub = this.subscriptions[0];
      const onlyTitle = onlySub.productTitle?.trim() || this.apps.find((x) => x.softwareAppId === onlySub.productId)?.name?.trim();
      if (onlyTitle) return onlyTitle;
    }
    if (this.apps.length === 1) return this.apps[0].name;
    return `App subscription #${item.subscriptionId}`;
  }

  getSubscriptionAppName(sub: Subscription): string {
    return sub.productTitle?.trim() || this.apps.find((app) => app.softwareAppId === sub.productId)?.name?.trim() || `License #${sub.subscriptionId}`;
  }

  getGroupLabel(item: AssignLicenseItem): string {
    return this.groups.find((group) => Number(group.groupId) === Number(item.groupId))?.name || `Group #${item.groupId || '—'}`;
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

  private buildFallbackSubscriptionsFromOrders(
    orders: Order[],
    productIds: number[],
    myApps: SoftwareApp[]
  ) {
    const paidConfirmed = (orders ?? []).filter((o) => o.status === 2 && o.paymentStatus === 2);
    const relevantItems = paidConfirmed
      .flatMap((o) => (o.items ?? []).map((item) => ({ ...item, createdAtUtc: o.createdAtUtc })))
      .filter((x) => productIds.includes(x.productId));

    if (relevantItems.length === 0) {
      return of([] as Subscription[]);
    }

    const uniqueIds = Array.from(new Set(relevantItems.map((x) => x.productId)));
    return forkJoin(
      uniqueIds.map((productId) =>
        this.api.getProductPlans(productId).pipe(
          catchError(() => of([] as ProductPlan[])),
          map((plans) => ({ productId, plans: (plans ?? []).filter((p) => (p.durationInMonths ?? 0) > 0) }))
        )
      )
    ).pipe(
      map((planRows) => {
        const plansByProduct = new Map<number, ProductPlan[]>(planRows.map((x) => [x.productId, x.plans]));
        const appNameById = new Map<number, string>((myApps ?? []).map((x) => [x.softwareAppId, x.name]));
        const rows: Subscription[] = [];

        for (const pid of uniqueIds) {
          const itemsForProduct = relevantItems
            .filter((x) => x.productId === pid)
            .sort((a, b) => Date.parse(a.createdAtUtc) - Date.parse(b.createdAtUtc));
          const plans = plansByProduct.get(pid) ?? [];
          if (itemsForProduct.length === 0 || plans.length === 0) {
            continue;
          }

          const startDate = new Date(itemsForProduct[0].createdAtUtc);
          if (Number.isNaN(startDate.getTime())) {
            continue;
          }

          let endDate = new Date(startDate);
          let totalLicenses = 0;
          for (const item of itemsForProduct) {
            const matched = this.resolvePurchasedPlan(plans, item.unitPrice || 0);
            if (!matched) continue;

            if (matched.licenseCount <= 1) continue;
            totalLicenses += matched.licenseCount * Math.max(1, item.quantity || 1);
            endDate = new Date(endDate);
            endDate.setMonth(endDate.getMonth() + matched.durationInMonths);
          }

          if (totalLicenses <= 1) {
            continue;
          }

          rows.push({
            subscriptionId: -pid,
            tenantId: 0,
            productId: pid,
            productTitle: appNameById.get(pid) || `App #${pid}`,
            productPlanId: 0,
            durationInMonths: 0,
            noOfLicenses: totalLicenses,
            noOfLicensesAssigned: totalLicenses,
            startOn: startDate.toISOString(),
            expiredOn: endDate.toISOString(),
            isExpired: endDate.getTime() <= Date.now(),
            isActive: true,
            paymentId: 0,
            razorPayPaymentId: '',
            createdBy: 0
          });
        }

        return rows;
      })
    );
  }

  private resolvePurchasedPlan(plans: ProductPlan[], unitPrice: number): { durationInMonths: number; licenseCount: number } | null {
    const choices = (plans ?? []).flatMap((plan) => {
      const rows = [{
        price: Number(plan.price || 0),
        durationInMonths: Math.max(1, Number(plan.durationInMonths || 1)),
        licenseCount: Math.max(1, Number(plan.noOfLicensesAssigned || 1)),
        isGroup: false
      }];
      if (Number(plan.groupPlanMonth || 0) > 0 && Number(plan.groupPlanPrice || 0) >= 0 && Number(plan.groupNoOfLicenses || 0) > 0) {
        rows.push({
          price: Number(plan.groupPlanPrice || 0),
          durationInMonths: Math.max(1, Number(plan.groupPlanMonth || 1)),
          licenseCount: Math.max(1, Number(plan.groupNoOfLicenses || 1)),
          isGroup: true
        });
      }
      return rows;
    });

    return choices
      .sort((a, b) => {
        const priceDiff = Math.abs(a.price - unitPrice) - Math.abs(b.price - unitPrice);
        if (priceDiff !== 0) return priceDiff;
        if (a.isGroup !== b.isGroup) return a.isGroup ? -1 : 1;
        return a.durationInMonths - b.durationInMonths;
      })[0] ?? null;
  }
}
