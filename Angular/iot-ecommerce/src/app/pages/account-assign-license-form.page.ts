import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { AssignLicenseItem, EmployeeItem, Order, ProductPlan, SoftwareApp, Subscription } from '../core/models';

@Component({
  selector: 'app-account-assign-license-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="form-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a> / <a routerLink="/account/user">Assign Licenses</a> / <span>{{ isEdit ? 'Update' : 'Add' }}</span></p>
      <h2>{{ isEdit ? 'Update Assignment' : 'Add Assignment' }}</h2>
      <form (ngSubmit)="save()" class="form-card">
        <label>Employee
          <select [(ngModel)]="empId" name="empId" (ngModelChange)="onEmployeeChange()" required>
            <option [ngValue]="0">Select</option>
            @for (item of employeeOptions; track item.optionKey) {
              <option [ngValue]="item.empId" [disabled]="item.disabled">{{ item.label }}</option>
            }
          </select>
        </label>
        <label>Licenses
          <select [(ngModel)]="subscriptionId" name="subscriptionId" (ngModelChange)="onSubscriptionChange()" required>
            <option [ngValue]="0">Select</option>
            @for (item of subscriptionOptions; track item.optionKey) { <option [ngValue]="item.subscriptionId">{{ item.label }}</option> }
          </select>
        </label>
        <div class="actions"><button type="button" routerLink="/account/user">Cancel</button><button type="submit">{{ isEdit ? 'Update' : 'Create' }}</button></div>
        @if (error) { <p class="error">{{ error }}</p> }
      </form>
    </section>
  `,
  styles: [`.form-shell{max-width:760px;margin:0 auto;padding:1rem}.form-card{display:grid;gap:.8rem;padding:1rem;border:1px solid #d8dde3;border-radius:.5rem;background:#fff}label{display:grid;gap:.35rem}select,input{padding:.45rem;border:1px solid #c7ced8;border-radius:.3rem}.actions{display:flex;gap:.6rem}.actions button{padding:.45rem .8rem}.error{color:#b00020}`]
})
export class AccountAssignLicenseFormPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  assignLicenseId: number | null = null;
  empId = 0;
  subscriptionId = 0;
  employees: EmployeeItem[] = [];
  employeeOptions: Array<{ optionKey: string; empId: number; label: string; disabled: boolean }> = [];
  assignments: AssignLicenseItem[] = [];
  subscriptions: Subscription[] = [];
  realSubscriptions: Subscription[] = [];
  subscriptionOptions: Array<{ optionKey: string; subscriptionId: number; label: string }> = [];
  error = '';

  get isEdit(): boolean { return this.assignLicenseId !== null; }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('assignLicenseId'));
    const isEdit = Number.isFinite(id) && id > 0;
    this.assignLicenseId = isEdit ? id : null;

    if (isEdit) {
      forkJoin({
        employees: this.api.getEmployees().pipe(catchError(() => of([] as EmployeeItem[]))),
        subscriptions: this.api.getAssignableSubscriptions().pipe(catchError(() => of([] as Subscription[]))),
        mySubscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of([] as Subscription[]))),
        assignments: this.api.getAssignLicenses().pipe(catchError(() => of([] as AssignLicenseItem[]))),
        assignment: this.api.getAssignLicenseById(id).pipe(catchError(() => of(null))),
        myApps: this.api.getMySoftwareApps().pipe(catchError(() => of([] as SoftwareApp[]))),
        orders: this.api.getMyOrders().pipe(catchError(() => of([] as Order[])))
      })
        .pipe(
          switchMap((res) => {
            const activeAssignable = this.filterActiveSubscriptions(res.subscriptions ?? []);
            const activeMySubscriptions = this.filterActiveSubscriptions(res.mySubscriptions ?? []);
            const assignableWithIds = activeAssignable.filter((x) => (x.subscriptionId || 0) > 0);
            const myWithIds = activeMySubscriptions.filter((x) => (x.subscriptionId || 0) > 0);

            if (assignableWithIds.length > 0) {
              return of({ ...res, resolvedSubscriptions: assignableWithIds });
            }
            if (myWithIds.length > 0) {
              return of({ ...res, resolvedSubscriptions: myWithIds });
            }
            if (activeAssignable.length > 0) {
              return of({ ...res, resolvedSubscriptions: activeAssignable });
            }
            if (activeMySubscriptions.length > 0) {
              return of({ ...res, resolvedSubscriptions: activeMySubscriptions });
            }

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
            this.subscriptionOptions = this.buildSubscriptionOptions(this.subscriptions);
            if (res.assignment) {
              this.empId = res.assignment.empId;
              this.subscriptionId = res.assignment.subscriptionId;
            }
            this.refreshEmployeeOptions();
            if (this.subscriptionOptions.length === 0) {
              this.error = 'No licenses found for assignment.';
            } else if (this.employees.length === 0) {
              this.error = 'No employees found. Please add employee first.';
            } else {
              this.error = '';
            }
          },
          error: () => (this.error = 'Failed to load assignment.')
        });
      return;
    }

    forkJoin({
      employees: this.api.getEmployees().pipe(catchError(() => of([] as EmployeeItem[]))),
      subscriptions: this.api.getAssignableSubscriptions().pipe(catchError(() => of([] as Subscription[]))),
      mySubscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of([] as Subscription[]))),
      assignments: this.api.getAssignLicenses().pipe(catchError(() => of([] as AssignLicenseItem[]))),
      myApps: this.api.getMySoftwareApps().pipe(catchError(() => of([] as SoftwareApp[]))),
      orders: this.api.getMyOrders().pipe(catchError(() => of([] as Order[])))
    })
      .pipe(
        switchMap((res) => {
          const activeAssignable = this.filterActiveSubscriptions(res.subscriptions ?? []);
          const activeMySubscriptions = this.filterActiveSubscriptions(res.mySubscriptions ?? []);
          const assignableWithIds = activeAssignable.filter((x) => (x.subscriptionId || 0) > 0);
          const myWithIds = activeMySubscriptions.filter((x) => (x.subscriptionId || 0) > 0);

          if (assignableWithIds.length > 0) {
            return of({ ...res, resolvedSubscriptions: assignableWithIds });
          }
          if (myWithIds.length > 0) {
            return of({ ...res, resolvedSubscriptions: myWithIds });
          }
          if (activeAssignable.length > 0) {
            return of({ ...res, resolvedSubscriptions: activeAssignable });
          }
          if (activeMySubscriptions.length > 0) {
            return of({ ...res, resolvedSubscriptions: activeMySubscriptions });
          }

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
          this.subscriptionOptions = this.buildSubscriptionOptions(this.subscriptions);
          if (this.subscriptionOptions.length === 1) {
            this.subscriptionId = this.subscriptionOptions[0].subscriptionId;
          }
          this.refreshEmployeeOptions();
          if (this.subscriptionOptions.length === 0) {
            this.error = 'No licenses found for assignment.';
          } else if (this.employees.length === 0) {
            this.error = 'No employees found. Please add employee first.';
          } else {
            this.error = '';
          }
        },
        error: () => (this.error = 'Failed to load form data.')
      });
  }

  onSubscriptionChange(): void {
    this.error = '';
    this.refreshEmployeeOptions();
  }

  onEmployeeChange(): void {
    this.error = '';
  }

  save(): void {
    this.error = '';
    const selectedSubscriptionId = Number(this.subscriptionId);
    if (!this.empId || !Number.isFinite(selectedSubscriptionId) || selectedSubscriptionId === 0) {
      this.error = 'Please select employee and subscription.';
      return;
    }
    const payload = {
      empId: this.empId,
      subscriptionId: selectedSubscriptionId,
      isActive: true
    };
    const req = this.isEdit ? this.api.updateAssignLicense(this.assignLicenseId as number, payload) : this.api.createAssignLicense(payload);
    req.subscribe({
      next: () => this.router.navigateByUrl('/account/user'),
      error: (err) => {
        const apiMessage = typeof err?.error === 'string'
          ? err.error
          : (err?.error?.message || err?.error?.title || '');
        this.error = apiMessage || `Failed to ${this.isEdit ? 'update' : 'create'} assignment.`;
      }
    });
  }

  private refreshEmployeeOptions(): void {
    this.employeeOptions = this.buildEmployeeOptions(this.employees);
    if (this.empId > 0 && this.employeeOptions.some((x) => x.empId === this.empId && x.disabled)) {
      this.empId = 0;
    }
  }

  private buildEmployeeOptions(employees: EmployeeItem[]): Array<{ optionKey: string; empId: number; label: string; disabled: boolean }> {
    const accountName = (this.auth.currentUser() || '').trim().toLowerCase();
    const accountDisplayName = (this.auth.currentUser() || '').trim();
    const accountEmail = (this.auth.currentUserEmail?.() || '').trim().toLowerCase();
    const accountEmailLocal = accountEmail.includes('@') ? accountEmail.split('@')[0] : accountEmail;
    const accountNameTokens = accountName.split(/\s+/).filter(Boolean);

    const scoreEmployee = (employee: EmployeeItem): number => {
      const first = (employee.firstName || '').trim().toLowerCase();
      const last = (employee.lastName || '').trim().toLowerCase();
      const fullName = `${first} ${last}`.trim();
      const email = (employee.primaryEmail || '').trim().toLowerCase();
      const emailLocal = email.includes('@') ? email.split('@')[0] : email;
      if (accountEmail && email && email === accountEmail) {
        return 3;
      }
      if (accountName && fullName && fullName === accountName) {
        return 2;
      }
      if (accountName && first && first === accountName) {
        return 1;
      }
      if (accountEmailLocal && emailLocal && emailLocal === accountEmailLocal) {
        return 1;
      }
      if (accountNameTokens.length > 0) {
        const matchedTokens = accountNameTokens.filter((token) =>
          token.length >= 2 && (fullName.includes(token) || emailLocal.includes(token))
        ).length;
        if (matchedTokens > 0) {
          return Math.min(1, matchedTokens);
        }
      }
      return 0;
    };

    const assignedEmployeeIds = new Set(
      this.assignments
        .filter((x) => x.subscriptionId === this.subscriptionId)
        .filter((x) => this.isEdit ? x.assignLicenseId !== this.assignLicenseId : true)
        .map((x) => x.empId)
    );

    const mapped = (employees ?? []).map((employee) => {
      const score = scoreEmployee(employee);
      const name = [employee.firstName, employee.lastName].filter(Boolean).join(' ').trim();
      const baseName = name || employee.primaryEmail || `Employee #${employee.empId}`;
      const alreadyAssigned = assignedEmployeeIds.has(employee.empId);
      const label = score > 0
        ? `Licenses Admin - ${baseName}`
        : `${employee.empCode || `EMP-${employee.empId}`} - ${baseName}`;
      return {
        optionKey: `emp-${employee.empId}`,
        empId: employee.empId,
        label: alreadyAssigned ? `${label} (Already assigned)` : label,
        score,
        baseName,
        disabled: alreadyAssigned
      };
    });

    const sorted = mapped
      .sort((a, b) => b.score - a.score || a.baseName.localeCompare(b.baseName))
      .map((item) => ({ optionKey: item.optionKey, empId: item.empId, label: item.label, disabled: item.disabled }));

    const bestMatch = mapped.reduce<{ empId: number; score: number } | null>((best, item) => {
      if (item.score <= 0) return best;
      if (!best || item.score > best.score) return { empId: item.empId, score: item.score };
      return best;
    }, null);

    if (bestMatch) {
      return sorted.map((item) => {
        if (item.empId === bestMatch.empId && !item.label.startsWith('Licenses Admin -')) {
          const relabeled = item.label.includes(' - ') ? item.label.split(' - ').slice(1).join(' - ') : item.label;
          return { ...item, label: `Licenses Admin - ${relabeled}` };
        }
        return item;
      });
    }

    const fallbackLabelName = accountDisplayName || accountEmail || 'Current account';
    if (sorted.length > 0) {
      return sorted;
    }

    return [
      { optionKey: 'admin-fallback', empId: -1, label: `Licenses Admin - ${fallbackLabelName}`, disabled: true },
      ...sorted
    ];
  }

  private buildSubscriptionOptions(subscriptions: Subscription[]): Array<{ optionKey: string; subscriptionId: number; label: string }> {
    const now = Date.now();
    const active = (subscriptions ?? []).filter((sub) => {
      if (sub.isActive === false || sub.isExpired) {
        return false;
      }
      const end = Date.parse(sub.expiredOn);
      return Number.isFinite(end) ? end > now : true;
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

    const options: Array<{ optionKey: string; subscriptionId: number; label: string }> = [];
    const currentAssignment = (this.assignments ?? []).find((x) => x.assignLicenseId === this.assignLicenseId);
    const assignmentStats = new Map<number, { used: number; remainingFromAssignments: number }>();
    for (const row of this.assignments ?? []) {
      const current = assignmentStats.get(row.subscriptionId) ?? { used: 0, remainingFromAssignments: Number.MAX_SAFE_INTEGER };
      current.used += 1;
      current.remainingFromAssignments = Math.min(
        current.remainingFromAssignments,
        Math.max(0, Number(row.remainingLicenses || 0))
      );
      assignmentStats.set(row.subscriptionId, current);
    }

    for (const sub of latestByProduct.values()) {
      const remainingFromApi = Math.max(0, Number(sub.noOfLicenses || 0));
      let resolvedSubscriptionId = sub.subscriptionId;
      if (resolvedSubscriptionId <= 0) {
        const realMatch = this.realSubscriptions.find((x) => x.productId === sub.productId);
        resolvedSubscriptionId = realMatch?.subscriptionId ?? sub.subscriptionId;
      }
      const stats = assignmentStats.get(resolvedSubscriptionId);
      const used = stats?.used ?? 0;
      const totalCapacity = Math.max(0, Number(sub.noOfLicensesAssigned || 0));
      const remainingByUsed = totalCapacity > 0 ? Math.max(0, totalCapacity - used) : remainingFromApi;
      let normalizedRemaining = Math.min(remainingFromApi, remainingByUsed);
      if (stats && Number.isFinite(stats.remainingFromAssignments)) {
        normalizedRemaining = Math.min(normalizedRemaining, stats.remainingFromAssignments);
      }

      const isCurrentEditSubscription = this.isEdit
        && !!currentAssignment
        && currentAssignment.subscriptionId === resolvedSubscriptionId;
      const remaining = isCurrentEditSubscription ? normalizedRemaining + 1 : normalizedRemaining;
      if (remaining <= 0) {
        continue;
      }
      options.push({
        optionKey: `sub-${resolvedSubscriptionId}`,
        subscriptionId: resolvedSubscriptionId,
        label: `Licenses (${remaining}) - ${sub.productTitle}`
      });
    }
    return options;
  }

  private filterActiveSubscriptions(items: Subscription[]): Subscription[] {
    const now = Date.now();
    return (items ?? []).filter((sub) => {
      if (sub.isActive === false || sub.isExpired) return false;
      const end = Date.parse(sub.expiredOn);
      return Number.isFinite(end) ? end > now : true;
    });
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
            const matched = plans
              .slice()
              .sort((a, b) => {
                const da = Math.abs((a.price || 0) - (item.unitPrice || 0));
                const db = Math.abs((b.price || 0) - (item.unitPrice || 0));
                if (da !== db) return da - db;
                return (a.durationInMonths || 0) - (b.durationInMonths || 0);
              })[0];
            if (!matched) continue;

            const licensesPerPlan = Math.max(1, matched.noOfLicensesAssigned || 1);
            totalLicenses += licensesPerPlan * Math.max(1, item.quantity || 1);
            endDate = new Date(endDate);
            endDate.setMonth(endDate.getMonth() + Math.max(1, matched.durationInMonths || 1));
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
}
