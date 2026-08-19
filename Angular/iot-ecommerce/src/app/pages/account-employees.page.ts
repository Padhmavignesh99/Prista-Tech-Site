import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { DepartmentItem, DesignationItem, EmployeeItem, SiteItem } from '../core/models';

@Component({
  selector: 'app-account-employees-page',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <section class="employees-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a><span class="sep">/</span><span class="active">Employees</span></p>
      <div class="employees-card">
        <div class="employees-head">
          <h2>Employees</h2>
          <div class="head-actions">
            <div class="search-wrap"><input type="text" placeholder="Search" [(ngModel)]="search" /><button type="button" class="search-btn" aria-label="Search employees"><span class="material-symbols-outlined" aria-hidden="true">search</span></button></div>
            <button type="button" class="add-btn" (click)="addEmployee()">Add</button>
          </div>
        </div>
        <div class="employees-body">
          @for (emp of filtered; track emp.empId) {
            <article class="employee-item">
              <p class="emp-code">{{ emp.empCode }}</p>
              <div class="emp-content">
                <div class="avatar" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="18" stroke="#222" stroke-width="1.5"/><circle cx="20" cy="15" r="7" stroke="#222" stroke-width="1.5"/><path d="M7 33c2.5-6.5 8-10 13-10s10.5 3.5 13 10" stroke="#222" stroke-width="1.5" stroke-linecap="round"/></svg></div>
                <div class="emp-text"><h3>{{ emp.firstName }} {{ emp.lastName ?? '' }}</h3><p>{{ emp.primaryEmail }}</p></div>
                <div class="emp-actions">
                  <button type="button" class="action-btn edit-btn" (click)="editEmployee(emp)" aria-label="Edit employee">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path d="M3 17.25V21h3.75L18.81 8.94l-3.75-3.75L3 17.25Zm17.71-10.04a1 1 0 0 0 0-1.41l-2.5-2.5a1 1 0 0 0-1.41 0l-1.29 1.29 3.75 3.75 1.45-1.13Z"></path>
                    </svg>
                  </button>
                  <button type="button" class="action-btn delete-btn" (click)="deleteEmployee(emp)" aria-label="Delete employee">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm1 6h2v9h-2V9Zm4 0h2v9h-2V9ZM7 9h2v9H7V9Zm-1 12h12a2 2 0 0 0 2-2V7H4v12a2 2 0 0 0 2 2Z"></path>
                    </svg>
                  </button>
                </div>
              </div>
            </article>
          }
          @if (!loading && !error && filtered.length === 0) { <p class="status">No employees found.</p> }
          @if (loading) { <p class="status">Loading employees...</p> }
          @if (error) { <p class="status error">{{ error }}</p> }
        </div>
      </div>
    </section>
  `,
  styles: [`:host{display:block}.employees-shell{max-width:1680px;margin:0 auto;padding:.9rem .75rem 1.2rem;color:#2f2f2f}.breadcrumb{margin:0 0 .75rem;font-size:1.24rem;font-weight:500}.breadcrumb a{color:inherit;text-decoration:none}.sep{padding:0 .45rem;color:#444}.active{color:#e30000}.employees-card{border:1px solid #e5e8ec;border-radius:.45rem;background:#f7f8fa;min-height:430px;display:grid;grid-template-rows:auto 1fr;overflow:hidden}.employees-head{display:flex;justify-content:space-between;align-items:center;gap:.7rem;border-bottom:1px solid #e5e8ec;background:#f5f6f8;padding:.62rem .8rem}.head-actions{display:flex;align-items:center;gap:.75rem;width:min(700px,100%)}.search-wrap{display:grid;grid-template-columns:1fr 56px;border:1px solid #d8dde3;background:#fff;border-radius:.3rem;overflow:hidden;flex:1}.search-wrap input{border:none;outline:none;font-size:.95rem;padding:.45rem .65rem}.search-btn{border:none;border-left:1px solid #d8dde3;background:#fff}.add-btn{border:none;border-radius:.3rem;min-width:70px;padding:.38rem .65rem;background:#11a247;color:#fff}.employees-body{padding:.8rem;display:flex;flex-wrap:wrap;gap:.8rem}.employee-item{width:min(360px,100%);border:1px solid #d8dde3;border-radius:.35rem;background:#f5f6f8;overflow:visible}.emp-code{margin:0;padding:.42rem .55rem;font-size:.9rem;border-bottom:1px solid #e0e5ea;background:#f5f6f8;color:#0f2033}.emp-content{display:grid;grid-template-columns:auto 1fr auto;gap:.55rem;align-items:center;padding:.5rem .55rem}.avatar{width:50px;height:50px;border:1px solid #222;border-radius:.35rem;display:grid;place-items:center;background:#fff}.avatar svg{width:38px;height:38px}.emp-text h3{margin:0 0 .1rem;font-size:1rem;font-weight:500;color:#111}.emp-text p{margin:0;font-size:.9rem}.emp-actions{display:flex;gap:.45rem;align-items:center;justify-content:flex-end}.action-btn{display:inline-flex;align-items:center;justify-content:center;border:1px solid #d0d7de;background:#fff;border-radius:999px;width:34px;height:34px;padding:0;line-height:1;cursor:pointer}.action-btn svg{width:16px;height:16px;fill:currentColor;display:block}.action-btn:hover{background:#f3f6f9}.action-btn:focus-visible{outline:2px solid #8db4ff;outline-offset:1px}.edit-btn{color:#0f4f9c;border-color:#b9d2f4}.delete-btn{color:#b42318;border-color:#f0c7c2;background:#fff7f6}.delete-btn:hover{background:#fdeceb}.status{margin:.4rem}.error{color:#b00020}`]
})
export class AccountEmployeesPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmDialogService);
  employees: EmployeeItem[] = [];
  departments: DepartmentItem[] = [];
  designations: DesignationItem[] = [];
  sites: SiteItem[] = [];
  search = '';
  loading = false;
  error = '';

  get filtered(): EmployeeItem[] {
    const q = this.search.trim().toLowerCase();
    return q ? this.employees.filter((x) => (`${x.empCode} ${x.firstName} ${x.lastName ?? ''} ${x.primaryEmail}`).toLowerCase().includes(q)) : this.employees;
  }

  ngOnInit(): void {
    this.loading = true;
    this.error = '';
    forkJoin({
      departments: this.api.getDepartments(),
      designations: this.api.getDesignations(),
      sites: this.api.getSites(),
      employees: this.api.getEmployees()
    }).subscribe({
      next: (res) => {
        this.departments = res.departments;
        this.designations = res.designations;
        this.sites = res.sites;
        this.employees = res.employees;
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load employees.';
        this.loading = false;
      }
    });
  }

  addEmployee(): void { this.router.navigateByUrl('/account/employee/add'); }

  editEmployee(emp: EmployeeItem): void {
    this.router.navigateByUrl(`/account/employee/${emp.empId}/edit`);
  }

  async deleteEmployee(emp: EmployeeItem): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete Employee', message: `Delete employee ${emp.empCode}?`, confirmText: 'Delete', cancelText: 'Cancel', destructive: true });
    if (!ok) return;
    this.api.deleteEmployee(emp.empId).subscribe({
      next: () => {
        this.employees = this.employees.filter((x) => x.empId !== emp.empId);
      }
    });
  }
}
