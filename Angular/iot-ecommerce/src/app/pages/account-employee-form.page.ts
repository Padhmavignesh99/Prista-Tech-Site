import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { DepartmentItem, DesignationItem, SiteItem } from '../core/models';

@Component({
  selector: 'app-account-employee-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="form-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a> / <a routerLink="/account/employee">Employees</a> / <span>{{ isEdit ? 'Update' : 'Add' }}</span></p>
      <h2>{{ isEdit ? 'Update Employee' : 'Add Employee' }}</h2>
      <p class="note">Employee login user will be created only after app license assignment.</p>
      <form (ngSubmit)="save()" class="form-card">
        <label>Employee Code <input [(ngModel)]="empCode" name="empCode" required /></label>
        <label>First Name <input [(ngModel)]="firstName" name="firstName" required /></label>
        <label>Last Name <input [(ngModel)]="lastName" name="lastName" /></label>
        <label>Primary Email <input [(ngModel)]="primaryEmail" name="primaryEmail" required /></label>
        <label>Password <input type="password" [(ngModel)]="password" name="password" required (ngModelChange)="onPasswordChanged()" /></label>
        <label>Confirm Password <input type="password" [(ngModel)]="confirmPassword" name="confirmPassword" required (ngModelChange)="onConfirmPasswordChanged()" /></label>
        @if (showConfirmPasswordMismatch) { <p class="error">Password not match</p> }
        <label>Department
          <select [(ngModel)]="departmentId" name="departmentId" required>
            <option [ngValue]="0">Select</option>
            @for (item of departments; track item.departmentId) { <option [ngValue]="item.departmentId">{{ item.name }}</option> }
          </select>
        </label>
        <label>Designation
          <select [(ngModel)]="designationId" name="designationId" required>
            <option [ngValue]="0">Select</option>
            @for (item of designations; track item.designationId) { <option [ngValue]="item.designationId">{{ item.name }}</option> }
          </select>
        </label>
        <label>Site
          <select [(ngModel)]="siteId" name="siteId" required>
            <option [ngValue]="0">Select</option>
            @for (item of sites; track item.siteId) { <option [ngValue]="item.siteId">{{ item.name }}</option> }
          </select>
        </label>
        <div class="actions"><button type="button" routerLink="/account/employee">Cancel</button><button type="submit">{{ isEdit ? 'Update' : 'Create' }}</button></div>
        @if (error) { <p class="error">{{ error }}</p> }
      </form>
    </section>
  `,
  styles: [`.form-shell{max-width:760px;margin:0 auto;padding:1rem}.note{margin:.25rem 0 .85rem;color:#425466;font-size:.92rem}.form-card{display:grid;gap:.8rem;padding:1rem;border:1px solid #d8dde3;border-radius:.5rem;background:#fff}label{display:grid;gap:.35rem}input,select{padding:.45rem;border:1px solid #c7ced8;border-radius:.3rem}.actions{display:flex;gap:.6rem}.actions button{padding:.45rem .8rem}.error{color:#b00020}`]
})
export class AccountEmployeeFormPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  employeeId: number | null = null;
  empCode = '';
  firstName = '';
  lastName = '';
  primaryEmail = '';
  password = '';
  confirmPassword = '';
  departmentId = 0;
  designationId = 0;
  siteId = 0;
  departments: DepartmentItem[] = [];
  designations: DesignationItem[] = [];
  sites: SiteItem[] = [];
  error = '';
  showConfirmPasswordMismatch = false;

  get isEdit(): boolean { return this.employeeId !== null; }
  passwordsMatch(): boolean {
    return this.password === this.confirmPassword;
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('employeeId'));
    const isEdit = Number.isFinite(id) && id > 0;
    this.employeeId = isEdit ? id : null;
    if (isEdit) {
      forkJoin({
        departments: this.api.getDepartments(),
        designations: this.api.getDesignations(),
        sites: this.api.getSites(),
        employee: this.api.getEmployeeById(id)
      }).subscribe({
        next: (res) => {
          this.departments = res.departments;
          this.designations = res.designations;
          this.sites = res.sites;
          const item = res.employee;
          this.empCode = item.empCode;
          this.firstName = item.firstName;
          this.lastName = item.lastName ?? '';
          this.primaryEmail = item.primaryEmail;
          this.password = item.password ?? '';
          this.confirmPassword = item.confirmPassword ?? '';
          this.departmentId = item.departmentId;
          this.designationId = item.designationId;
          this.siteId = item.siteId;
        },
        error: () => {
          this.error = 'Failed to load employee.';
        }
      });
      return;
    }

    forkJoin({
      departments: this.api.getDepartments(),
      designations: this.api.getDesignations(),
      sites: this.api.getSites()
    }).subscribe({
      next: (res) => {
        this.departments = res.departments;
        this.designations = res.designations;
        this.sites = res.sites;
      },
      error: () => {
        this.error = 'Failed to load form data.';
      }
    });
  }

  save(): void {
    this.error = '';
    if (!this.password.trim() || !this.confirmPassword.trim()) {
      this.error = 'Password and confirm password are required.';
      return;
    }
    if (!this.passwordsMatch()) {
      this.showConfirmPasswordMismatch = true;
      this.error = 'Password not match';
      return;
    }
    this.showConfirmPasswordMismatch = false;
    if (!this.departmentId || !this.designationId || !this.siteId) {
      this.error = 'Please select department, designation and site.';
      return;
    }
    const payload = {
      empCode: this.empCode.trim(),
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim() || undefined,
      primaryEmail: this.primaryEmail.trim(),
      password: this.password.trim(),
      confirmPassword: this.confirmPassword.trim(),
      departmentId: this.departmentId,
      designationId: this.designationId,
      siteId: this.siteId,
      isActive: true
    };
    const req = this.isEdit ? this.api.updateEmployee(this.employeeId as number, payload) : this.api.createEmployee(payload);
    req.subscribe({ next: () => this.router.navigateByUrl('/account/employee'), error: () => this.error = `Failed to ${this.isEdit ? 'update' : 'create'} employee.` });
  }

  onPasswordChanged(): void {
    this.showConfirmPasswordMismatch = this.confirmPassword.trim().length > 0 && !this.passwordsMatch();
    if (this.showConfirmPasswordMismatch) {
      this.error = 'Password not match';
      return;
    }
    if (this.error === 'Password not match' && this.passwordsMatch()) {
      this.error = '';
    }
  }

  onConfirmPasswordChanged(): void {
    this.showConfirmPasswordMismatch = this.confirmPassword.trim().length > 0 && !this.passwordsMatch();
    if (this.showConfirmPasswordMismatch) {
      this.error = 'Password not match';
      return;
    }
    if (this.error === 'Password not match') {
      this.error = '';
    }
  }
}
