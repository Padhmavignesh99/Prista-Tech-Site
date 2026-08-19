import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { DesignationItem } from '../core/models';

@Component({
  selector: 'app-account-designations-page',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <section class="designations-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a><span class="sep">/</span><span class="active">Designations</span></p>
      <div class="designations-card">
        <div class="designations-head">
          <h2>Designations</h2>
          <div class="head-actions">
            <div class="search-wrap"><input type="text" placeholder="Search" [(ngModel)]="search" /><button type="button" class="search-btn" aria-label="Search designations"><span class="material-symbols-outlined" aria-hidden="true">search</span></button></div>
            <button type="button" class="add-btn" (click)="addDesignation()">Add</button>
          </div>
        </div>
        <div class="designations-body">
          @for (item of filtered; track item.designationId) {
            <article class="item-card">
              <p>{{ item.name }}</p>
              <div class="item-actions">
                <button type="button" class="icon-btn edit-btn" (click)="editDesignation(item)" aria-label="Edit designation"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button>
                <button type="button" class="icon-btn delete-btn" (click)="deleteDesignation(item)" aria-label="Delete designation"><span class="material-symbols-outlined" aria-hidden="true">delete</span></button>
              </div>
            </article>
          }
          @if (!loading && !error && filtered.length === 0) { <p class="status">No designations found.</p> }
          @if (loading) { <p class="status">Loading designations...</p> }
          @if (error) { <p class="status error">{{ error }}</p> }
        </div>
      </div>
    </section>
  `,
  styles: [`:host{display:block}.designations-shell{max-width:1680px;margin:0 auto;padding:.9rem .75rem 1.2rem;color:#2f2f2f}.breadcrumb{margin:0 0 .75rem;font-size:1.24rem;font-weight:500}.breadcrumb a{color:inherit;text-decoration:none}.sep{padding:0 .45rem;color:#444}.active{color:#e30000}.designations-card{border:1px solid #e5e8ec;border-radius:.45rem;background:#f7f8fa;min-height:320px;display:grid;grid-template-rows:auto 1fr;overflow:hidden}.designations-head{display:flex;justify-content:space-between;align-items:center;gap:.7rem;border-bottom:1px solid #e5e8ec;background:#f5f6f8;padding:.62rem .8rem}.head-actions{display:flex;align-items:center;gap:.75rem;width:min(700px,100%)}.search-wrap{display:grid;grid-template-columns:1fr 56px;border:1px solid #d8dde3;background:#fff;border-radius:.3rem;overflow:hidden;flex:1}.search-wrap input{border:none;outline:none;font-size:.95rem;padding:.45rem .65rem}.search-btn{border:none;border-left:1px solid #d8dde3;background:#fff}.add-btn{border:none;border-radius:.3rem;min-width:70px;padding:.38rem .65rem;background:#11a247;color:#fff}.designations-body{padding:.8rem;display:flex;flex-wrap:wrap;gap:.8rem;align-content:flex-start}.item-card{width:min(290px,100%);border:1px solid #d8dde3;border-radius:.35rem;background:#f5f6f8;padding:.6rem .75rem;display:flex;justify-content:space-between;align-items:center}.item-card p{margin:0}.item-actions{display:flex;gap:.55rem}.icon-btn{border:none;border-radius:.35rem;width:30px;height:30px}.edit-btn{background:#ececec}.delete-btn{background:#f9e7eb}.status{margin:.4rem}.error{color:#b00020}`]
})
export class AccountDesignationsPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmDialogService);
  designations: DesignationItem[] = [];
  search = '';
  loading = false;
  error = '';

  get filtered(): DesignationItem[] {
    const q = this.search.trim().toLowerCase();
    return q ? this.designations.filter((x) => x.name.toLowerCase().includes(q)) : this.designations;
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = '';
    this.api.getDesignations().subscribe({ next: (res) => { this.designations = res; this.loading = false; }, error: () => { this.error = 'Failed to load designations.'; this.loading = false; } });
  }

  addDesignation(): void { this.router.navigateByUrl('/account/designation/add'); }

  editDesignation(item: DesignationItem): void { this.router.navigateByUrl(`/account/designation/${item.designationId}/edit`); }

  async deleteDesignation(item: DesignationItem): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete Designation', message: `Delete designation "${item.name}"?`, confirmText: 'Delete', cancelText: 'Cancel', destructive: true });
    if (!ok) return;
    this.api.deleteDesignation(item.designationId).subscribe({
      next: () => {
        this.designations = this.designations.filter((x) => x.designationId !== item.designationId);
      }
    });
  }
}
