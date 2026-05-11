import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { AssignLicenseItem, EmployeeItem, Subscription } from '../core/models';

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
            <div class="search-wrap"><input type="text" placeholder="Search" [(ngModel)]="search" /><button type="button" class="search-btn">&#128269;</button></div>
            @if (canAddAssignment) {
              <button type="button" class="add-btn" (click)="addAssign()">Add</button>
            }
          </div>
        </div>
        @if (!loading) {
          <p class="license-summary">
            Total Licenses: {{ totalAllowedLicenses }} | Assigned: {{ totalAssignedLicenses }} | Remaining: {{ remainingLicenses }}
          </p>
        }

        <div class="assign-body">
          @for (item of filtered; track item.assignLicenseId) {
            <article class="user-item">
              <div class="avatar" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="18" stroke="#222" stroke-width="1.5"/><circle cx="20" cy="15" r="7" stroke="#222" stroke-width="1.5"/><path d="M7 33c2.5-6.5 8-10 13-10s10.5 3.5 13 10" stroke="#222" stroke-width="1.5" stroke-linecap="round"/></svg></div>
              <div class="user-text"><h3>{{ getEmployeeLabel(item.empId) }}</h3><p>{{ getSubscriptionLabel(item.subscriptionId) }}</p></div>
              <div class="user-actions"><button type="button" (click)="editAssign(item)">&#9998;</button><button type="button" (click)="deleteAssign(item)">&#128465;</button></div>
            </article>
          }
          @if (!loading && !error && filtered.length === 0) { <p class="status">No license assignments found.</p> }
          @if (loading) { <p class="status">Loading assignments...</p> }
          @if (error) { <p class="status error">{{ error }}</p> }
        </div>
      </div>
    </section>
  `,
  styles: [`:host{display:block}.assign-shell{max-width:1680px;margin:0 auto;padding:.9rem .75rem 1.2rem;color:#2f2f2f}.breadcrumb{margin:0 0 .75rem;font-size:1.24rem;font-weight:500}.breadcrumb a{color:inherit;text-decoration:none}.sep{padding:0 .45rem;color:#444}.active{color:#e30000}.assign-card{border:1px solid #e5e8ec;border-radius:.45rem;background:#f7f8fa;min-height:430px;display:grid;grid-template-rows:auto auto 1fr;overflow:hidden}.assign-head{display:flex;justify-content:space-between;align-items:center;gap:.7rem;border-bottom:1px solid #e5e8ec;background:#f5f6f8;padding:.62rem .8rem}.head-actions{display:flex;align-items:center;gap:.75rem;width:min(700px,100%)}.search-wrap{display:grid;grid-template-columns:1fr 56px;border:1px solid #d8dde3;background:#fff;border-radius:.3rem;overflow:hidden;flex:1}.search-wrap input{border:none;outline:none;font-size:.95rem;padding:.45rem .65rem}.search-btn{border:none;border-left:1px solid #d8dde3;background:#fff}.add-btn{border:none;border-radius:.3rem;min-width:70px;padding:.38rem .65rem;background:#11a247;color:#fff}.license-summary{margin:0;padding:.5rem .8rem;border-bottom:1px solid #e5e8ec;background:#fff;font-size:.92rem;color:#223}.assign-body{padding:.8rem;display:flex;flex-wrap:wrap;gap:.8rem}.user-item{width:min(300px,100%);border:1px solid #d8dde3;border-radius:.35rem;background:#f5f6f8;display:grid;grid-template-columns:auto 1fr auto;gap:.55rem;align-items:center;padding:.5rem .55rem}.avatar{width:50px;height:50px;border:1px solid #222;border-radius:.35rem;display:grid;place-items:center;background:#fff}.avatar svg{width:38px;height:38px}.user-text h3{margin:0 0 .1rem;font-size:1rem;font-weight:500;color:#111}.user-text p{margin:0;font-size:.9rem}.user-actions{display:flex;gap:.45rem}.user-actions button{border:none;background:transparent;font-size:.95rem}.status{margin:.4rem}.error{color:#b00020}`]
})
export class AccountAssignLicensesPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmDialogService);
  items: AssignLicenseItem[] = [];
  employees: EmployeeItem[] = [];
  subscriptions: Subscription[] = [];
  search = '';
  loading = false;
  error = '';

  get filtered(): AssignLicenseItem[] {
    const q = this.search.trim().toLowerCase();
    return q
      ? this.items.filter((x) =>
          (`${x.assignLicenseId} ${x.empId} ${x.subscriptionId} ${this.getEmployeeLabel(x.empId)} ${this.getSubscriptionLabel(x.subscriptionId)}`)
            .toLowerCase()
            .includes(q))
      : this.items;
  }

  get totalAllowedLicenses(): number {
    return this.subscriptions.reduce((sum, sub) => sum + Math.max(0, sub.noOfLicensesAssigned || sub.noOfLicenses || 0), 0);
  }

  get totalAssignedLicenses(): number {
    return this.items.length;
  }

  get remainingLicenses(): number {
    return Math.max(0, this.totalAllowedLicenses - this.totalAssignedLicenses);
  }

  get canAddAssignment(): boolean {
    return this.remainingLicenses > 0;
  }

  ngOnInit(): void {
    this.loading = true;
    this.error = '';
    forkJoin({
      employees: this.api.getEmployees(),
      subscriptions: this.api.getMySubscriptions(),
      items: this.api.getAssignLicenses()
    }).subscribe({
      next: (res) => {
        this.employees = res.employees;
        this.subscriptions = res.subscriptions;
        this.items = res.items;
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load license assignments.';
        this.loading = false;
      }
    });
  }

  addAssign(): void {
    if (!this.canAddAssignment) return;
    this.router.navigateByUrl('/account/user/add');
  }

  editAssign(item: AssignLicenseItem): void { this.router.navigateByUrl(`/account/user/${item.assignLicenseId}/edit`); }

  getEmployeeLabel(empId: number): string {
    const emp = this.employees.find((x) => x.empId === empId);
    if (!emp) return `Employee #${empId}`;
    const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
    const base = fullName || emp.primaryEmail || `Employee #${empId}`;
    const isAdminLike = (emp.empCode || '').toUpperCase().startsWith('ADM-');
    return isAdminLike
      ? `You (Admin) - ${base}${emp.empCode ? ` (${emp.empCode})` : ''}`
      : `${emp.empCode || `EMP-${emp.empId}`} - ${base}`;
  }

  getSubscriptionLabel(subscriptionId: number): string {
    const sub = this.subscriptions.find((x) => x.subscriptionId === subscriptionId);
    if (!sub) return `Subscription #${subscriptionId}`;
    return `#${sub.subscriptionId} - ${sub.productTitle}`;
  }

  async deleteAssign(item: AssignLicenseItem): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete Assignment', message: `Delete assignment #${item.assignLicenseId}?`, confirmText: 'Delete', cancelText: 'Cancel', destructive: true });
    if (!ok) return;
    this.api.deleteAssignLicense(item.assignLicenseId).subscribe({
      next: () => {
        this.items = this.items.filter((x) => x.assignLicenseId !== item.assignLicenseId);
      }
    });
  }
}
