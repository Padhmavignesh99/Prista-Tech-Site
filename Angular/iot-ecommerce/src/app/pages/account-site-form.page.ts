import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-account-site-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="form-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a> / <a routerLink="/account/location">Sites</a> / <span>{{ isEdit ? 'Update' : 'Add' }}</span></p>
      <h2>{{ isEdit ? 'Update Site' : 'Add Site' }}</h2>
      <form (ngSubmit)="save()" class="form-card">
        <label>Site Name <input [(ngModel)]="name" name="name" required /></label>
        <label>Address Line 1 <input [(ngModel)]="addressLine1" name="addressLine1" required /></label>
        <label>City <input [(ngModel)]="city" name="city" /></label>
        <div class="actions"><button type="button" routerLink="/account/location">Cancel</button><button type="submit">{{ isEdit ? 'Update' : 'Create' }}</button></div>
        @if (error) { <p class="error">{{ error }}</p> }
      </form>
    </section>
  `,
  styles: [`.form-shell{max-width:760px;margin:0 auto;padding:1rem}.form-card{display:grid;gap:.8rem;padding:1rem;border:1px solid #d8dde3;border-radius:.5rem;background:#fff}label{display:grid;gap:.35rem}input{padding:.45rem;border:1px solid #c7ced8;border-radius:.3rem}.actions{display:flex;gap:.6rem}.actions button{padding:.45rem .8rem}.error{color:#b00020}`]
})
export class AccountSiteFormPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  siteId: number | null = null;
  name = '';
  addressLine1 = '';
  city = '';
  error = '';

  get isEdit(): boolean { return this.siteId !== null; }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('siteId'));
    if (Number.isFinite(id) && id > 0) {
      this.siteId = id;
      this.api.getSiteById(id).subscribe({
        next: (item) => { this.name = item.name; this.addressLine1 = item.addressLine1; this.city = item.city ?? ''; },
        error: () => { this.error = 'Failed to load site.'; }
      });
    }
  }

  save(): void {
    this.error = '';
    const payload = { name: this.name.trim(), addressLine1: this.addressLine1.trim(), city: this.city.trim() || undefined, isActive: true };
    const req = this.isEdit ? this.api.updateSite(this.siteId as number, payload) : this.api.createSite(payload);
    req.subscribe({
      next: () => this.router.navigateByUrl('/account/location'),
      error: (err: HttpErrorResponse) => {
        const apiMessage = typeof err.error === 'string'
          ? err.error
          : (err.error?.message as string | undefined);
        this.error = apiMessage?.trim() || `Failed to ${this.isEdit ? 'update' : 'create'} site.`;
      }
    });
  }
}
