import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ApiUser, UserAddress } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-admin-user-view-page',
  standalone: true,
  imports: [],
  template: `
    <section class="view-shell">
      <header class="top-row">
        <div>
          <h2>User Details</h2>
          @if (user()) {
            <p class="sub">ID: {{ user()!.id }}</p>
          }
        </div>
        <div class="top-actions">
          <button type="button" class="secondary" (click)="goBack()">Back to Users</button>
          <button type="button" (click)="editUser()" [disabled]="loading()">Edit User</button>
          <button type="button" class="secondary" (click)="manageAddresses()" [disabled]="loading()">Manage Addresses</button>
        </div>
      </header>

      @if (loading()) {
        <p class="message">Loading user...</p>
      } @else if (!user()) {
        <p class="message error">User not found.</p>
      } @else {
        <div class="details-grid">
          <div class="detail">
            <span>Name</span>
            <strong>{{ user()!.fullName }}</strong>
          </div>
          <div class="detail">
            <span>Email</span>
            <strong>{{ user()!.email }}</strong>
          </div>
          <div class="detail">
            <span>Role</span>
            <strong>{{ user()!.roles.includes('Admin') ? 'Admin' : 'User' }}</strong>
          </div>
          <div class="detail">
            <span>Status</span>
            <strong>{{ user()!.isActive ? 'Active' : 'Inactive' }}</strong>
          </div>
          <div class="detail">
            <span>Delete Confirm</span>
            <strong>{{ user()!.deleteConfirm ? 1 : 0 }}</strong>
          </div>
        </div>

        <section class="address-section">
          <div class="address-header">
            <h3>Shipping Addresses</h3>
          </div>

          @if (addresses().length === 0) {
            <p class="address-empty">No shipping addresses for this user.</p>
          } @else {
            <div class="table-wrap">
              <table class="address-table">
                <thead>
                  <tr>
                    <th>Default</th>
                    <th>Address</th>
                    <th>Area</th>
                    <th>Landmark</th>
                    <th>State</th>
                    <th>Country</th>
                    <th>Pincode</th>
                  </tr>
                </thead>
                <tbody>
                  @for (addr of addresses(); track addr.id) {
                    <tr>
                      <td>{{ addr.isDefault ? 'Yes' : 'No' }}</td>
                      <td class="address-cell">{{ addr.addressLine }}</td>
                      <td>{{ addr.area }}</td>
                      <td>{{ addr.landmark }}</td>
                      <td>{{ addr.stateName }}</td>
                      <td>{{ addr.countryName }}</td>
                      <td>{{ addr.pincode }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    </section>
  `,
  styles: `
    .view-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; max-width: 1100px; width: 100%; margin: 0 auto; }
    .top-row { display: flex; align-items: flex-start; justify-content: space-between; gap: .8rem; flex-wrap: wrap; }
    h2 { margin: .2rem 0 .15rem; color: #173e4a; }
    .sub { margin: 0; color: #476773; font-weight: 600; font-size: .9rem; }
    .top-actions { display: flex; gap: .6rem; flex-wrap: wrap; }
    button { background: #0f7589; color: #fff; border: none; border-radius: .45rem; padding: .45rem .8rem; cursor: pointer; }
    button:disabled { opacity: .75; cursor: not-allowed; }
    .secondary { background: #edf6f9; color: #0e5b6c; border: 1px solid #b7d3dd; }
    .danger { background: #b11f2c; }
    .message { margin: .8rem 0 0; color: #1f4954; font-weight: 700; }
    .error { color: #a62d2d; }

    .details-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .6rem; margin-top: .8rem; }
    .detail { border: 1px solid #d8e7ee; background: #f8fcfd; border-radius: .75rem; padding: .6rem; }
    .detail span { display: block; color: #4f6d79; font-weight: 700; font-size: .85rem; margin-bottom: .2rem; }
    .detail strong { color: #173e4a; }

    .address-section { margin-top: 1rem; border-top: 1px dashed #cfe1e8; padding-top: 1rem; }
    .address-header { display: flex; align-items: center; justify-content: space-between; gap: .6rem; flex-wrap: wrap; margin-bottom: .6rem; }
    h3 { margin: 0; color: #173e4a; font-size: 1.05rem; }
    .address-empty { margin: 0; color: #385a64; }
    .table-wrap { overflow-x: auto; }
    .address-table { width: 100%; border-collapse: collapse; margin-top: .6rem; }
    .address-table th, .address-table td { border: 1px solid #d8e7ee; padding: .45rem; text-align: left; vertical-align: top; }
    .address-table thead th { background: #f4fafc; color: #143c46; font-weight: 800; }
    .address-cell { max-width: 260px; white-space: pre-wrap; word-break: break-word; }
    @media (max-width: 900px) {
      .details-grid { grid-template-columns: 1fr; }
    }
  `
})
export class AdminUserViewPageComponent implements OnInit {
  readonly loading = signal(false);
  readonly user = signal<ApiUser | null>(null);
  readonly addresses = signal<UserAddress[]>([]);

  userId = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly api: ApiService,
    private readonly toast: ToastService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    if (!id) {
      this.user.set(null);
      return;
    }

    this.userId = id;
    this.loading.set(true);
    this.api.getUserById(id).subscribe({
      next: (user) => {
        this.user.set(user);
        this.loading.set(false);
        this.loadUserAddresses();
      },
      error: () => {
        this.loading.set(false);
        this.user.set(null);
      }
    });
  }

  goBack(): void {
    void this.router.navigate(['/admin'], { queryParams: { tab: 'users' } });
  }

  editUser(): void {
    if (!this.userId) {
      return;
    }
    void this.router.navigate(['/admin/users', this.userId]);
  }

  manageAddresses(): void {
    if (!this.userId) {
      return;
    }
    void this.router.navigate(['/admin/users', this.userId, 'addresses'], { queryParams: { returnUrl: `/admin/users/${this.userId}/view` } });
  }

  private loadUserAddresses(): void {
    this.api.getUserAddresses(this.userId).subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);
      },
      error: () => {
        this.toast.show('Unable to load shipping addresses.');
      }
    });
  }
}
