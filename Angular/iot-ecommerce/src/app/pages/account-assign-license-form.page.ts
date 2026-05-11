import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { EmployeeItem, Subscription } from '../core/models';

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
          <select [(ngModel)]="empId" name="empId" required>
            <option [ngValue]="0">Select</option>
            @for (item of employeeOptions; track item.optionKey) {
              <option [ngValue]="item.empId" [disabled]="item.disabled">{{ item.label }}</option>
            }
          </select>
        </label>
        <label>Subscription
          <select [(ngModel)]="subscriptionId" name="subscriptionId" required>
            <option [ngValue]="0">Select</option>
            @for (item of subscriptions; track item.subscriptionId) { <option [ngValue]="item.subscriptionId">#{{ item.subscriptionId }} - {{ item.productTitle }}</option> }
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
  subscriptions: Subscription[] = [];
  error = '';

  get isEdit(): boolean { return this.assignLicenseId !== null; }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('assignLicenseId'));
    const isEdit = Number.isFinite(id) && id > 0;
    this.assignLicenseId = isEdit ? id : null;

    if (isEdit) {
      forkJoin({
        employees: this.api.getEmployees(),
        subscriptions: this.api.getMySubscriptions(),
        assignment: this.api.getAssignLicenseById(id)
      }).subscribe({
        next: (res) => {
          this.employees = res.employees;
          this.employeeOptions = this.buildEmployeeOptions(res.employees);
          this.subscriptions = res.subscriptions;
          this.empId = res.assignment.empId;
          this.subscriptionId = res.assignment.subscriptionId;
        },
        error: () => (this.error = 'Failed to load assignment.')
      });
      return;
    }

    forkJoin({
      employees: this.api.getEmployees(),
      subscriptions: this.api.getMySubscriptions()
    }).subscribe({
      next: (res) => {
        this.employees = res.employees;
        this.employeeOptions = this.buildEmployeeOptions(res.employees);
        this.subscriptions = res.subscriptions;
      },
      error: () => (this.error = 'Failed to load form data.')
    });
  }

  save(): void {
    this.error = '';
    if (!this.empId || !this.subscriptionId) {
      this.error = 'Please select employee and subscription.';
      return;
    }
    const payload = {
      empId: this.empId,
      subscriptionId: this.subscriptionId,
      isActive: true
    };
    const req = this.isEdit ? this.api.updateAssignLicense(this.assignLicenseId as number, payload) : this.api.createAssignLicense(payload);
    req.subscribe({ next: () => this.router.navigateByUrl('/account/user'), error: () => this.error = `Failed to ${this.isEdit ? 'update' : 'create'} assignment.` });
  }

  private buildEmployeeOptions(employees: EmployeeItem[]): Array<{ optionKey: string; empId: number; label: string; disabled: boolean }> {
    const accountName = (this.auth.currentUser() || '').trim().toLowerCase();
    const accountDisplayName = (this.auth.currentUser() || '').trim();
    const accountEmail = (this.auth.currentUserEmail?.() || '').trim().toLowerCase();

    const scoreEmployee = (employee: EmployeeItem): number => {
      const first = (employee.firstName || '').trim().toLowerCase();
      const last = (employee.lastName || '').trim().toLowerCase();
      const fullName = `${first} ${last}`.trim();
      const email = (employee.primaryEmail || '').trim().toLowerCase();
      if (accountEmail && email && email === accountEmail) {
        return 3;
      }
      if (accountName && fullName && fullName === accountName) {
        return 2;
      }
      if (accountName && first && first === accountName) {
        return 1;
      }
      return 0;
    };

    const mapped = (employees ?? []).map((employee) => {
      const score = scoreEmployee(employee);
      const name = [employee.firstName, employee.lastName].filter(Boolean).join(' ').trim();
      const baseName = name || employee.primaryEmail || `Employee #${employee.empId}`;
      const label = score > 0
        ? `You (Admin) - ${baseName}${employee.empCode ? ` (${employee.empCode})` : ''}`
        : `${employee.empCode || `EMP-${employee.empId}`} - ${baseName}`;
      return { optionKey: `emp-${employee.empId}`, empId: employee.empId, label, score, baseName, disabled: false };
    });

    const sorted = mapped
      .sort((a, b) => b.score - a.score || a.baseName.localeCompare(b.baseName))
      .map((item) => ({ optionKey: item.optionKey, empId: item.empId, label: item.label, disabled: item.disabled }));

    const hasMatchedAdmin = mapped.some((item) => item.score > 0);
    if (hasMatchedAdmin) {
      return sorted;
    }

    const fallbackLabelName = accountDisplayName || accountEmail || 'Current account';
    return [
      { optionKey: 'admin-fallback', empId: -1, label: `You (Admin) - ${fallbackLabelName}`, disabled: true },
      ...sorted
    ];
  }
}
