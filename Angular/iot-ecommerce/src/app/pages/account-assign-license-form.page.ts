import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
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
            @for (item of employees; track item.empId) { <option [ngValue]="item.empId">{{ item.empCode }} - {{ item.firstName }}</option> }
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
  styles: [`.form-shell{max-width:760px;margin:0 auto;padding:1rem}.form-card{display:grid;gap:.8rem;padding:1rem;border:1px solid #d8dde3;border-radius:.5rem;background:#fff}label{display:grid;gap:.35rem}select{padding:.45rem;border:1px solid #c7ced8;border-radius:.3rem}.actions{display:flex;gap:.6rem}.actions button{padding:.45rem .8rem}.error{color:#b00020}`]
})
export class AccountAssignLicenseFormPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  assignLicenseId: number | null = null;
  empId = 0;
  subscriptionId = 0;
  employees: EmployeeItem[] = [];
  subscriptions: Subscription[] = [];
  error = '';

  get isEdit(): boolean { return this.assignLicenseId !== null; }

  ngOnInit(): void {
    this.api.getEmployees().subscribe({ next: (x) => this.employees = x });
    this.api.getMySubscriptions().subscribe({ next: (x) => this.subscriptions = x });

    const id = Number(this.route.snapshot.paramMap.get('assignLicenseId'));
    if (Number.isFinite(id) && id > 0) {
      this.assignLicenseId = id;
      this.api.getAssignLicenseById(id).subscribe({
        next: (item) => {
          this.empId = item.empId;
          this.subscriptionId = item.subscriptionId;
        },
        error: () => this.error = 'Failed to load assignment.'
      });
    }
  }

  save(): void {
    this.error = '';
    if (!this.empId || !this.subscriptionId) {
      this.error = 'Please select employee and subscription.';
      return;
    }
    const payload = { empId: this.empId, subscriptionId: this.subscriptionId, isActive: true };
    const req = this.isEdit ? this.api.updateAssignLicense(this.assignLicenseId as number, payload) : this.api.createAssignLicense(payload);
    req.subscribe({ next: () => this.router.navigateByUrl('/account/user'), error: () => this.error = `Failed to ${this.isEdit ? 'update' : 'create'} assignment.` });
  }
}
