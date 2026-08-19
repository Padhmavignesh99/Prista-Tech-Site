import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { DepartmentItem } from '../core/models';

@Component({
  selector: 'app-account-departments-page',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <section class="departments-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a><span class="sep">/</span><span class="active">Departments</span></p>
      <div class="departments-card">
        <div class="departments-head">
          <h2>Departments</h2>
          <div class="departments-actions">
            <div class="search-wrap"><input type="text" placeholder="Search" [(ngModel)]="search" /><button type="button" class="search-btn" aria-label="Search departments"><span class="material-symbols-outlined" aria-hidden="true">search</span></button></div>
            <button type="button" class="add-btn" (click)="addDepartment()">Add</button>
          </div>
        </div>
        <div class="departments-body">
          @for (item of filtered; track item.departmentId) {
            <article class="department-item">
              <p>{{ item.name }}</p>
              <div class="department-item-actions">
                <button type="button" class="icon-btn edit-btn" (click)="editDepartment(item)" aria-label="Edit department"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button>
                <button type="button" class="icon-btn delete-btn" (click)="deleteDepartment(item)" aria-label="Delete department"><span class="material-symbols-outlined" aria-hidden="true">delete</span></button>
              </div>
            </article>
          }
          @if (!loading && !error && filtered.length === 0) { <p class="status">No departments found.</p> }
          @if (loading) { <p class="status">Loading departments...</p> }
          @if (error) { <p class="status error">{{ error }}</p> }
        </div>
      </div>
    </section>
  `,
  styles: [`:host{display:block}.departments-shell{max-width:1680px;margin:0 auto;padding:.9rem .75rem 1.2rem;color:#2f2f2f}.breadcrumb{margin:0 0 .75rem;font-size:1.24rem;font-weight:500}.breadcrumb a{color:inherit;text-decoration:none}.sep{padding:0 .45rem;color:#444}.active{color:#e30000}.departments-card{border:1px solid #e5e8ec;border-radius:.45rem;background:#f7f8fa;min-height:320px;display:grid;grid-template-rows:auto 1fr;overflow:hidden}.departments-head{display:flex;justify-content:space-between;align-items:center;gap:.7rem;border-bottom:1px solid #e5e8ec;padding:.62rem .8rem;background:#f5f6f8}.departments-actions{display:flex;align-items:center;gap:.75rem;width:min(700px,100%)}.search-wrap{display:grid;grid-template-columns:1fr 56px;border:1px solid #d8dde3;background:#fff;border-radius:.3rem;overflow:hidden;flex:1}.search-wrap input{border:none;outline:none;font-size:.95rem;padding:.45rem .65rem}.search-btn{border:none;background:#fff;border-left:1px solid #d8dde3}.add-btn{border:none;border-radius:.3rem;min-width:70px;padding:.38rem .65rem;background:#11a247;color:#fff}.departments-body{padding:.8rem;display:flex;flex-wrap:wrap;gap:.8rem;align-content:flex-start}.department-item{width:min(290px,100%);border:1px solid #d8dde3;border-radius:.35rem;background:#f5f6f8;padding:.6rem .75rem;display:flex;justify-content:space-between;align-items:center}.department-item p{margin:0}.department-item-actions{display:flex;gap:.55rem}.icon-btn{border:none;border-radius:.35rem;width:30px;height:30px}.edit-btn{background:#ececec}.delete-btn{background:#f9e7eb}.status{margin:.4rem}.error{color:#b00020}`]
})
export class AccountDepartmentsPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmDialogService);
  departments: DepartmentItem[] = [];
  search = '';
  loading = false;
  error = '';

  get filtered(): DepartmentItem[] {
    const q = this.search.trim().toLowerCase();
    return q ? this.departments.filter((x) => x.name.toLowerCase().includes(q)) : this.departments;
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = '';
    this.api.getDepartments().subscribe({ next: (res) => { this.departments = res; this.loading = false; }, error: () => { this.error = 'Failed to load departments.'; this.loading = false; } });
  }

  addDepartment(): void { this.router.navigateByUrl('/account/department/add'); }

  editDepartment(item: DepartmentItem): void { this.router.navigateByUrl(`/account/department/${item.departmentId}/edit`); }

  async deleteDepartment(item: DepartmentItem): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete Department', message: `Delete department "${item.name}"?`, confirmText: 'Delete', cancelText: 'Cancel', destructive: true });
    if (!ok) return;
    this.api.deleteDepartment(item.departmentId).subscribe({
      next: () => {
        this.departments = this.departments.filter((x) => x.departmentId !== item.departmentId);
      }
    });
  }
}
