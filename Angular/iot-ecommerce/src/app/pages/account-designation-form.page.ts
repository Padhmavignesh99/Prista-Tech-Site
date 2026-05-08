import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-account-designation-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="form-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a> / <a routerLink="/account/designation">Designations</a> / <span>{{ isEdit ? 'Update' : 'Add' }}</span></p>
      <h2>{{ isEdit ? 'Update Designation' : 'Add Designation' }}</h2>
      <form (ngSubmit)="save()" class="form-card">
        <label>Designation Name <input [(ngModel)]="name" name="name" required /></label>
        <div class="actions"><button type="button" routerLink="/account/designation">Cancel</button><button type="submit">{{ isEdit ? 'Update' : 'Create' }}</button></div>
        @if (error) { <p class="error">{{ error }}</p> }
      </form>
    </section>
  `,
  styles: [`.form-shell{max-width:760px;margin:0 auto;padding:1rem}.form-card{display:grid;gap:.8rem;padding:1rem;border:1px solid #d8dde3;border-radius:.5rem;background:#fff}label{display:grid;gap:.35rem}input{padding:.45rem;border:1px solid #c7ced8;border-radius:.3rem}.actions{display:flex;gap:.6rem}.actions button{padding:.45rem .8rem}.error{color:#b00020}`]
})
export class AccountDesignationFormPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  designationId: number | null = null;
  name = '';
  error = '';

  get isEdit(): boolean { return this.designationId !== null; }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('designationId'));
    if (Number.isFinite(id) && id > 0) {
      this.designationId = id;
      this.api.getDesignationById(id).subscribe({ next: (item) => this.name = item.name, error: () => this.error = 'Failed to load designation.' });
    }
  }

  save(): void {
    this.error = '';
    const payload = { name: this.name.trim(), isActive: true };
    const req = this.isEdit ? this.api.updateDesignation(this.designationId as number, payload) : this.api.createDesignation(payload);
    req.subscribe({ next: () => this.router.navigateByUrl('/account/designation'), error: () => this.error = `Failed to ${this.isEdit ? 'update' : 'create'} designation.` });
  }
}
