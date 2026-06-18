import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AssignLicenseItem, EmployeeItem, Order, ProductPlan, SoftwareApp, Subscription } from '../core/models';

type EmployeeOption = {
  optionKey: string;
  empId: number;
  label: string;
  meta: string;
};

type SubscriptionOption = {
  optionKey: string;
  subscriptionId: number;
  productId: number;
  productTitle: string;
  label: string;
  remaining: number;
  total: number;
  expiresOn: string;
  disabled: boolean;
  disabledReason: string;
};

@Component({
  selector: 'app-account-assign-license-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="form-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a> / <a routerLink="/account/user">Assign Licenses</a> / <span>{{ isEdit ? 'Update' : 'Add' }}</span></p>
      <div class="title-row">
        <div>
          <h2>{{ isEdit ? 'Update Assignment' : 'Add Assignment' }}</h2>
          <p>Select a user, then check the app licenses to assign.</p>
        </div>
        <div class="count-panel" aria-live="polite">
          <strong>{{ selectedSubscriptionIds.length }}</strong>
          <span>{{ selectedSubscriptionIds.length === 1 ? 'app selected' : 'apps selected' }}</span>
        </div>
      </div>

      <form (ngSubmit)="save()" class="form-card">
        <div class="field-block">
          <label for="employeeSearch">User <span class="required">*</span></label>
          <div class="search-select" [class.open]="employeeDropdownOpen">
            <input
              id="employeeSearch"
              type="text"
              name="employeeSearch"
              autocomplete="off"
              placeholder="Search users by name, email, or employee code"
              [(ngModel)]="employeeSearch"
              (ngModelChange)="onEmployeeSearchChange()"
              (focus)="employeeDropdownOpen = true"
              (input)="employeeDropdownOpen = true"
            />
            <button type="button" class="toggle-btn" (click)="employeeDropdownOpen = !employeeDropdownOpen" aria-label="Toggle user list">⌄</button>
          </div>
          @if (employeeDropdownOpen) {
            <div class="option-list" role="listbox">
              @for (item of filteredEmployeeOptions; track item.optionKey) {
                <button type="button" role="option" [class.selected]="item.empId === empId" (click)="selectEmployee(item)">
                  <span>{{ item.label }}</span>
                  <small>{{ item.meta }}</small>
                </button>
              }
              @if (filteredEmployeeOptions.length === 0) {
                <p class="empty-options">No users match your search.</p>
              }
            </div>
          }
        </div>

        <div class="field-block">
          <div class="section-label">
            <label>Apps / Licenses <span class="required">*</span></label>
            <span>{{ availableSubscriptionOptions.length }} available</span>
          </div>
          <div class="app-grid">
            @for (item of subscriptionOptions; track item.optionKey) {
              <label class="app-option" [class.checked]="isSubscriptionSelected(item.subscriptionId)" [class.disabled]="item.disabled">
                <input
                  type="checkbox"
                  name="subscription-{{ item.subscriptionId }}"
                  [checked]="isSubscriptionSelected(item.subscriptionId)"
                  [disabled]="item.disabled"
                  (change)="toggleSubscription(item.subscriptionId, $any($event.target).checked)"
                />
                <span class="checkmark" aria-hidden="true"></span>
                <span class="app-text">
                  <strong>{{ item.productTitle }}</strong>
                  <small>{{ item.total > 1 ? 'Group Plan' : 'Individual Plan' }}</small>
                  <small>{{ item.remaining }} remaining of {{ item.total }} licenses</small>
                  <small>Expires {{ formatDate(item.expiresOn) }}</small>
                  @if (item.disabledReason) { <em>{{ item.disabledReason }}</em> }
                </span>
              </label>
            }
            @if (subscriptionOptions.length === 0) {
              <p class="empty-apps">No licenses found for assignment.</p>
            }
          </div>
        </div>

        <div class="actions">
          <button type="button" routerLink="/account/user">Cancel</button>
          <button type="submit" [disabled]="saving || subscriptionOptions.length === 0 || employeeOptions.length === 0">
            {{ saving ? 'Saving...' : (isEdit ? 'Update' : 'Create') }}
          </button>
        </div>
        @if (error) { <p class="error">{{ error }}</p> }
      </form>
    </section>
  `,
  styles: [`
    .form-shell{max-width:980px;margin:0 auto;padding:1.25rem;color:#0f2033}
    .breadcrumb{margin:0 0 1rem;font-size:1rem}.breadcrumb a{color:#007c9f}.breadcrumb span{color:#333}
    .title-row{display:flex;justify-content:space-between;gap:1rem;align-items:flex-end;margin-bottom:1rem}
    h2{margin:.1rem 0;font-size:1.8rem;color:#091d2f}.title-row p{margin:.25rem 0 0;color:#4f6475}
    .count-panel{min-width:130px;border:1px solid #d8dde3;border-radius:.5rem;padding:.65rem .8rem;background:#f8fbff;text-align:right}
    .count-panel strong{display:block;font-size:1.5rem}.count-panel span{font-size:.85rem;color:#526579}
    .form-card{display:grid;gap:1.2rem;padding:1.15rem;border:1px solid #d8dde3;border-radius:.5rem;background:#fff;box-shadow:0 10px 28px rgba(15,32,51,.06)}
    .field-block{display:grid;gap:.45rem;position:relative}label{font-weight:600}.required{color:#c20000}
    .search-select{display:grid;grid-template-columns:1fr 44px;border:1px solid #abc0d1;border-radius:.4rem;background:#fff;overflow:hidden}
    .search-select.open{border-color:#49a8c1;box-shadow:0 0 0 3px rgba(73,168,193,.18)}
    .search-select input{border:0;outline:0;padding:.72rem .8rem;font-size:1rem}.toggle-btn{border:0;border-left:1px solid #d8dde3;background:#f7fafc;font-size:1.1rem}
    .option-list{position:absolute;top:100%;left:0;right:0;z-index:5;margin-top:.25rem;max-height:260px;overflow:auto;border:1px solid #c7d4df;border-radius:.4rem;background:#fff;box-shadow:0 12px 28px rgba(15,32,51,.14)}
    .option-list button{width:100%;display:grid;gap:.15rem;text-align:left;border:0;border-bottom:1px solid #eef2f5;background:#fff;padding:.65rem .8rem;color:#0f2033}
    .option-list button:hover,.option-list button.selected{background:#edf8fb}.option-list small{font-size:.8rem;color:#607384}.empty-options,.empty-apps{margin:.5rem;color:#6b7785}
    .section-label{display:flex;justify-content:space-between;gap:.75rem;align-items:center}.section-label span{font-size:.9rem;color:#64748b}
    .app-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:.75rem}
    .app-option{display:grid;grid-template-columns:auto auto 1fr;gap:.65rem;align-items:flex-start;border:1px solid #d7e0e8;border-radius:.5rem;background:#f8fafc;padding:.75rem;cursor:pointer;font-weight:400}
    .app-option.checked{border-color:#189ab4;background:#edfaff}.app-option.disabled{opacity:.62;cursor:not-allowed}.app-option input{margin-top:.25rem}
    .checkmark{width:34px;height:34px;border-radius:.35rem;border:1px solid #b9c8d5;background:#fff;display:grid;place-items:center}
    .app-option.checked .checkmark{border-color:#189ab4;background:#189ab4}.app-option.checked .checkmark::after{content:'✓';color:#fff;font-weight:700}
    .app-text{display:grid;gap:.15rem}.app-text strong{font-size:1rem;color:#102337}.app-text small{font-size:.84rem;color:#536879}.app-text em{font-style:normal;color:#a00000;font-size:.82rem}
    .actions{display:flex;gap:.65rem;justify-content:flex-end}.actions button{border:0;border-radius:.35rem;padding:.58rem 1rem;background:#fff;color:#f00;box-shadow:0 8px 20px rgba(15,32,51,.09)}
    .actions button[type=submit]{background:#f00;color:#fff}.actions button:disabled{opacity:.55;cursor:not-allowed}.error{margin:0;color:#b00020;font-weight:500}
    @media (max-width:680px){.title-row{display:grid}.count-panel{text-align:left}.actions{justify-content:flex-start;flex-wrap:wrap}}
  `]
})
export class AccountAssignLicenseFormPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  assignLicenseId: number | null = null;
  empId = 0;
  employeeSearch = '';
  employeeDropdownOpen = false;
  selectedSubscriptionIds: number[] = [];
  employees: EmployeeItem[] = [];
  employeeOptions: EmployeeOption[] = [];
  assignments: AssignLicenseItem[] = [];
  subscriptions: Subscription[] = [];
  realSubscriptions: Subscription[] = [];
  subscriptionOptions: SubscriptionOption[] = [];
  error = '';
  saving = false;

  get isEdit(): boolean { return this.assignLicenseId !== null; }

  get filteredEmployeeOptions(): EmployeeOption[] {
    const q = this.employeeSearch.trim().toLowerCase();
    if (!q || this.empId > 0) {
      return this.employeeOptions;
    }
    return this.employeeOptions.filter((item) => (`${item.label} ${item.meta}`).toLowerCase().includes(q));
  }

  get availableSubscriptionOptions(): SubscriptionOption[] {
    return this.subscriptionOptions.filter((item) => !item.disabled);
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('assignLicenseId'));
    const isEdit = Number.isFinite(id) && id > 0;
    this.assignLicenseId = isEdit ? id : null;
    this.loadFormData(isEdit ? id : null);
  }

  selectEmployee(item: EmployeeOption): void {
    this.empId = item.empId;
    this.employeeSearch = item.label;
    this.employeeDropdownOpen = false;
    this.error = '';
    this.refreshSubscriptionOptions();
  }

  onEmployeeSearchChange(): void {
    const selected = this.employeeOptions.find((item) => item.empId === this.empId);
    if (selected && this.employeeSearch !== selected.label) {
      this.empId = 0;
      this.selectedSubscriptionIds = [];
      this.refreshSubscriptionOptions();
    }
  }

  toggleSubscription(subscriptionId: number, checked: boolean): void {
    this.error = '';
    if (this.isEdit) {
      this.selectedSubscriptionIds = checked ? [subscriptionId] : [];
      return;
    }
    const selected = new Set(this.selectedSubscriptionIds);
    checked ? selected.add(subscriptionId) : selected.delete(subscriptionId);
    this.selectedSubscriptionIds = this.subscriptionOptions
      .filter((item) => selected.has(item.subscriptionId))
      .map((item) => item.subscriptionId);
  }

  isSubscriptionSelected(subscriptionId: number): boolean {
    return this.selectedSubscriptionIds.includes(subscriptionId);
  }

  save(): void {
    this.error = '';
    const selectedIds = this.selectedSubscriptionIds.filter((id) => Number.isFinite(id) && id !== 0);
    if (!this.empId || this.empId <= 0) {
      this.error = 'Please select a user.';
      return;
    }
    if (selectedIds.length === 0) {
      this.error = 'Please check at least one app license.';
      return;
    }

    this.saving = true;
    if (this.isEdit) {
      this.api.updateAssignLicense(this.assignLicenseId as number, { empId: this.empId, subscriptionId: selectedIds[0], isActive: true })
        .subscribe({
          next: () => this.router.navigateByUrl('/account/user'),
          error: (err) => this.handleSaveError(err, 'update')
        });
      return;
    }

    const requests: Observable<AssignLicenseItem>[] = selectedIds.map((subscriptionId) =>
      this.api.createAssignLicense({ empId: this.empId, subscriptionId, isActive: true })
    );
    forkJoin(requests).subscribe({
      next: () => this.router.navigateByUrl('/account/user'),
      error: (err) => this.handleSaveError(err, 'create')
    });
  }

  formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString();
  }

  private loadFormData(assignmentId: number | null): void {
    const baseRequests = {
      employees: this.api.getEmployees().pipe(catchError(() => of([] as EmployeeItem[]))),
      subscriptions: this.api.getAssignableSubscriptions().pipe(catchError(() => of([] as Subscription[]))),
      mySubscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of([] as Subscription[]))),
      assignments: this.api.getAssignLicenses().pipe(catchError(() => of([] as AssignLicenseItem[]))),
      myApps: this.api.getMySoftwareApps().pipe(catchError(() => of([] as SoftwareApp[]))),
      orders: this.api.getMyOrders().pipe(catchError(() => of([] as Order[])))
    };

    const requests = assignmentId
      ? { ...baseRequests, assignment: this.api.getAssignLicenseById(assignmentId).pipe(catchError(() => of(null))) }
      : { ...baseRequests, assignment: of(null) };

    forkJoin(requests)
      .pipe(
        switchMap((res) => {
          const activeAssignable = this.filterActiveSubscriptions(res.subscriptions ?? []);
          const activeMySubscriptions = this.filterActiveSubscriptions(res.mySubscriptions ?? []);
          const assignableWithIds = activeAssignable.filter((x) => (x.subscriptionId || 0) > 0);
          const myWithIds = activeMySubscriptions.filter((x) => (x.subscriptionId || 0) > 0);

          if (assignableWithIds.length > 0) return of({ ...res, resolvedSubscriptions: assignableWithIds });
          if (myWithIds.length > 0) return of({ ...res, resolvedSubscriptions: myWithIds });
          if (activeAssignable.length > 0) return of({ ...res, resolvedSubscriptions: activeAssignable });
          if (activeMySubscriptions.length > 0) return of({ ...res, resolvedSubscriptions: activeMySubscriptions });

          const fallbackProductIds = Array.from(new Set((res.myApps ?? [])
            .map((x) => x.softwareAppId)
            .filter((x) => Number.isFinite(Number(x)) && Number(x) > 0)));
          if (fallbackProductIds.length === 0) {
            return of({ ...res, resolvedSubscriptions: [] as Subscription[] });
          }

          return this.buildFallbackSubscriptionsFromOrders(res.orders ?? [], fallbackProductIds, res.myApps ?? []).pipe(
            map((fallbackSubscriptions) => ({ ...res, resolvedSubscriptions: fallbackSubscriptions }))
          );
        })
      )
      .subscribe({
        next: (res) => {
          this.employees = res.employees ?? [];
          this.subscriptions = res.resolvedSubscriptions ?? [];
          this.realSubscriptions = this.filterActiveSubscriptions([
            ...(res.subscriptions ?? []),
            ...(res.mySubscriptions ?? [])
          ]).filter((x) => (x.subscriptionId || 0) > 0);
          this.assignments = res.assignments ?? [];

          if (res.assignment) {
            this.empId = res.assignment.empId;
            this.selectedSubscriptionIds = [res.assignment.subscriptionId];
          }

          this.refreshEmployeeOptions();
          this.refreshSubscriptionOptions();

          if (this.empId > 0) {
            const selected = this.employeeOptions.find((x) => x.empId === this.empId);
            this.employeeSearch = selected?.label ?? '';
          }
          if (!this.isEdit && this.availableSubscriptionOptions.length === 1) {
            this.selectedSubscriptionIds = [this.availableSubscriptionOptions[0].subscriptionId];
          }

          if (this.subscriptionOptions.length === 0) {
            this.error = 'No licenses found for assignment.';
          } else if (this.employeeOptions.length === 0) {
            this.error = 'No users found. Please add users first.';
          } else {
            this.error = '';
          }
        },
        error: () => (this.error = 'Failed to load form data.')
      });
  }

  private refreshEmployeeOptions(): void {
    this.employeeOptions = this.buildEmployeeOptions(this.employees);
  }

  private refreshSubscriptionOptions(): void {
    this.subscriptionOptions = this.buildSubscriptionOptions(this.subscriptions);
    this.selectedSubscriptionIds = this.selectedSubscriptionIds.filter((id) =>
      this.subscriptionOptions.some((item) => item.subscriptionId === id && !item.disabled)
    );
  }

  private buildEmployeeOptions(employees: EmployeeItem[]): EmployeeOption[] {
    return (employees ?? [])
      .filter((employee) => employee.isActive !== false)
      .map((employee) => {
        const name = [employee.firstName, employee.lastName].filter(Boolean).join(' ').trim();
        const baseName = name || employee.primaryEmail || `User #${employee.empId}`;
        return {
          optionKey: `emp-${employee.empId}`,
          empId: employee.empId,
          label: `${employee.empCode || `EMP-${employee.empId}`} - ${baseName}`,
          meta: employee.primaryEmail || 'No email'
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  private buildSubscriptionOptions(subscriptions: Subscription[]): SubscriptionOption[] {
    const active = this.filterActiveSubscriptions(subscriptions);
    const latestByProduct = new Map<number, Subscription>();
    for (const sub of active) {
      const current = latestByProduct.get(sub.productId);
      if (!current || this.parseDate(sub.startOn) > this.parseDate(current.startOn)) {
        latestByProduct.set(sub.productId, sub);
      }
    }

    const currentAssignment = (this.assignments ?? []).find((x) => x.assignLicenseId === this.assignLicenseId);
    const options: SubscriptionOption[] = [];
    for (const sub of latestByProduct.values()) {
      let resolvedSubscriptionId = sub.subscriptionId;
      if (resolvedSubscriptionId <= 0) {
        const realMatch = this.realSubscriptions.find((x) => x.productId === sub.productId);
        resolvedSubscriptionId = realMatch?.subscriptionId ?? sub.subscriptionId;
      }

      const assignedRows = (this.assignments ?? []).filter((x) => x.subscriptionId === resolvedSubscriptionId);
      const alreadyAssignedToSelectedUser = this.empId > 0 && assignedRows.some((x) =>
        x.empId === this.empId && (this.isEdit ? x.assignLicenseId !== this.assignLicenseId : true)
      );
      const isCurrentEditSubscription = this.isEdit && currentAssignment?.subscriptionId === resolvedSubscriptionId;
      const remainingFromApi = Math.max(0, Number(sub.noOfLicenses || 0));
      const total = Math.max(remainingFromApi + assignedRows.length, Number(sub.noOfLicensesAssigned || 0), remainingFromApi);
      const remaining = isCurrentEditSubscription ? remainingFromApi + 1 : remainingFromApi;
      const noRemaining = remaining <= 0;

      options.push({
        optionKey: `sub-${resolvedSubscriptionId}`,
        subscriptionId: resolvedSubscriptionId,
        productId: sub.productId,
        productTitle: sub.productTitle || `App #${sub.productId}`,
        label: `Licenses (${remaining}) - ${sub.productTitle}`,
        remaining,
        total,
        expiresOn: sub.expiredOn,
        disabled: alreadyAssignedToSelectedUser || noRemaining,
        disabledReason: alreadyAssignedToSelectedUser
          ? 'Already assigned to selected user'
          : (noRemaining ? 'No remaining licenses' : '')
      });
    }

    return options.sort((a, b) => a.productTitle.localeCompare(b.productTitle));
  }

  private filterActiveSubscriptions(items: Subscription[]): Subscription[] {
    const now = Date.now();
    return (items ?? []).filter((sub) => {
      if (sub.isActive === false || sub.isExpired) return false;
      const end = Date.parse(sub.expiredOn);
      return Number.isFinite(end) ? end > now : true;
    });
  }

  private parseDate(value: string): number {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private handleSaveError(err: unknown, action: 'create' | 'update'): void {
    const error = err as { error?: string | { message?: string; title?: string } };
    const apiMessage = typeof error?.error === 'string'
      ? error.error
      : (error?.error?.message || error?.error?.title || '');
    this.error = apiMessage || `Failed to ${action} assignment.`;
    this.saving = false;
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

            totalLicenses += matched.licenseCount * Math.max(1, item.quantity || 1);
            endDate = new Date(endDate);
            endDate.setMonth(endDate.getMonth() + matched.durationInMonths);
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
