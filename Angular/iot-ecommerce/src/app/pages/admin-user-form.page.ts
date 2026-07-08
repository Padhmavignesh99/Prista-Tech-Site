import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminUserAddressDraftService, DraftUserAddress } from '../core/admin-user-address-draft.service';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import {
  TENANT_TYPE_ADMIN_CODE,
  TENANT_TYPE_BUSINESS_CODE,
  TENANT_TYPE_USER_CODE,
  TenantTypeItem,
  UserAddress
} from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-admin-user-form-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="form-shell">
      <h2>{{ isEdit() ? 'Update User' : 'Add User' }}</h2>

      <div class="form-grid">
        <input [(ngModel)]="fullName" placeholder="Full name" />
        <input [(ngModel)]="email" placeholder="Email" [disabled]="isEdit()" />
        <input [(ngModel)]="alternateEmailId" placeholder="Alternate Email Id" />
        @if (!isEdit()) {
          <input [(ngModel)]="password" type="password" placeholder="Password" />
        }
        <select [(ngModel)]="role">
          @for (tenantType of tenantTypeOptions(); track tenantType.code) {
            <option [value]="tenantType.code">{{ tenantType.name }}</option>
          }
        </select>
        <select [(ngModel)]="blockStatus">
          <option value="unblocked">Unblocked user</option>
          <option value="blocked">Blocked user</option>
        </select>
        @if (blockStatus === 'blocked') {
          <textarea
            [(ngModel)]="blockReason"
            rows="3"
            maxlength="300"
            placeholder="Reason for blocking this user"></textarea>
        }
        @if (isEdit()) {
          <label class="check-row">
            <input type="checkbox" [(ngModel)]="isActive" />
            <span>Active user</span>
          </label>
        }
      </div>

      <div class="address-link">
        <h3>Shipping Addresses</h3>
        <p class="hint">
          @if (isEdit()) {
            Add / edit shipping addresses for this user.
          } @else {
            Add draft shipping addresses before creating the user. ({{ draftCount() }} drafted)
          }
        </p>

        <div class="address-actions">
          <button type="button" (click)="openAddAddress()" [disabled]="loading() || addressesLoading() || addressCount() >= 3">
            Add Address
          </button>
        </div>

        @if (isEdit()) {
          @if (addressesLoading()) {
            <p class="address-note">Loading addresses...</p>
          } @else if (userAddresses().length === 0) {
            <p class="address-note">No shipping addresses added yet.</p>
          } @else {
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th>Default</th>
                    <th>Address</th>
                    <th>Area</th>
                    <th>State</th>
                    <th>Country</th>
                    <th>Pincode</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (addr of userAddresses(); track addr.id) {
                    <tr>
                      <td>{{ addr.isDefault ? 'Yes' : 'No' }}</td>
                      <td class="cell">{{ addr.addressLine }}</td>
                      <td>{{ addr.area }}</td>
                      <td>{{ addr.stateName }}</td>
                      <td>{{ addr.countryName }}</td>
                      <td>{{ addr.pincode }}</td>
                      <td class="row-actions">
                        <button type="button" class="secondary small" (click)="openEditAddress(addr.id)" [disabled]="loading() || addressesLoading()">
                          Edit
                        </button>
                        <button type="button" class="danger small" (click)="deleteAddress(addr.id)" [disabled]="loading() || addressesLoading()">
                          Delete
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        } @else {
          @if (draftAddresses().length === 0) {
            <p class="address-note">No draft addresses added yet.</p>
          } @else {
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th>Default</th>
                    <th>Address</th>
                    <th>Area</th>
                    <th>State</th>
                    <th>Country</th>
                    <th>Pincode</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (addr of draftAddresses(); track addr.id) {
                    <tr>
                      <td>{{ addr.isDefault ? 'Yes' : 'No' }}</td>
                      <td class="cell">{{ addr.addressLine }}</td>
                      <td>{{ addr.area }}</td>
                      <td>{{ addr.stateName }}</td>
                      <td>{{ addr.countryName }}</td>
                      <td>{{ addr.pincode }}</td>
                      <td class="row-actions">
                        <button type="button" class="secondary small" (click)="openEditAddress(addr.id)" [disabled]="loading() || addressesLoading()">
                          Edit
                        </button>
                        <button type="button" class="danger small" (click)="deleteAddress(addr.id)" [disabled]="loading() || addressesLoading()">
                          Delete
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }
      </div>

      <div class="page-actions">
        <button type="button" class="secondary" (click)="goBack()">Back to Users</button>
        <button type="button" (click)="save()" [disabled]="loading()">
          {{ isEdit() ? 'Update User' : 'Create User' }}
        </button>
      </div>
    </section>
  `,
  styles: `
    .form-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; max-width: 1100px; width: 100%; margin: 0 auto; }
    h2 { margin: .2rem 0 .8rem; color: #173e4a; }
    .form-grid { display: grid; grid-template-columns: 1fr; gap: .5rem; }
    input, select { width: 100%; border: 1px solid #bcd1da; border-radius: .45rem; padding: .42rem; }
    textarea { border: 1px solid #bcd1da; border-radius: .45rem; padding: .42rem; resize: vertical; }
    button { background: #0f7589; color: #fff; border: none; border-radius: .45rem; padding: .45rem .8rem; cursor: pointer; }
    .check-row { display: inline-flex; align-items: center; gap: .5rem; font-weight: 600; color: #1f4954; }
    .page-actions { margin-top: 1rem; display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
    .secondary { background: #edf6f9; color: #0e5b6c; border: 1px solid #b7d3dd; }
    .danger { background: #b11f2c; }
    .address-link { margin-top: 1rem; border-top: 1px dashed #cfe1e8; padding-top: 1rem; display: grid; gap: .35rem; }
    h3 { margin: 0; color: #173e4a; font-size: 1.05rem; }
    .hint { margin: 0; color: #385a64; font-weight: 600; }
    .address-actions { display: flex; gap: .6rem; flex-wrap: wrap; align-items: center; justify-content: flex-end; width: 100%; margin-top: .2rem; }
    .address-note { margin: .35rem 0 0; color: #385a64; font-weight: 700; }
    .table-wrap { overflow-x: auto; margin-top: .6rem; }
    .table { width: 100%; border-collapse: collapse; }
    .table th, .table td { border: 1px solid #d8e7ee; padding: .45rem; text-align: left; vertical-align: top; }
    .table thead th { background: #f4fafc; color: #143c46; font-weight: 900; }
    .cell { max-width: 360px; white-space: pre-wrap; word-break: break-word; }
    .row-actions { display: flex; gap: .4rem; flex-wrap: wrap; }
    .small { padding: .28rem .55rem; font-size: .9rem; }

    @media (max-width: 767px) {
      .form-shell { padding: .85rem; }
      .page-actions { flex-direction: column; align-items: stretch; }
      .page-actions button { width: 100%; }
      .address-actions { justify-content: stretch; }
      .address-actions button { width: 100%; }
    }
  `
})
export class AdminUserFormPageComponent implements OnInit {
  readonly loading = signal(false);
  readonly addressesLoading = signal(false);
  readonly isEdit = signal(false);
  readonly draftCount = computed(() => this.drafts.items().length);
  readonly draftAddresses = computed(() => this.drafts.items());
  readonly userAddresses = signal<UserAddress[]>([]);
  readonly addressCount = computed(() => (this.isEdit() ? this.userAddresses().length : this.draftAddresses().length));
  readonly tenantTypes = signal<TenantTypeItem[]>([]);
  readonly tenantTypeOptions = computed(() => {
    const activeTenantTypes = this.tenantTypes().filter((item) => item.isActive !== false);
    return activeTenantTypes.length ? activeTenantTypes : this.defaultTenantTypes;
  });
  private readonly defaultTenantTypes: TenantTypeItem[] = [
    { tenantTypeId: 1, code: TENANT_TYPE_ADMIN_CODE, name: 'Admin', isActive: true },
    { tenantTypeId: 2, code: TENANT_TYPE_USER_CODE, name: 'User', isActive: true },
    { tenantTypeId: 3, code: TENANT_TYPE_BUSINESS_CODE, name: 'Business', isActive: true }
  ];
  userId = '';
  fullName = '';
  email = '';
  alternateEmailId = '';
  password = '';
  role = TENANT_TYPE_USER_CODE;
  blockStatus: 'unblocked' | 'blocked' = 'unblocked';
  blockReason = '';
  isActive = true;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly api: ApiService,
    private readonly toast: ToastService,
    private readonly drafts: AdminUserAddressDraftService,
    private readonly confirm: ConfirmDialogService
  ) {}

  ngOnInit(): void {
    this.loadTenantTypes();
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    if (!id) {
      this.isEdit.set(false);
      return;
    }

    this.userId = id;
    this.isEdit.set(true);
    this.loading.set(true);
    this.api.getUserById(id).subscribe({
      next: (user) => {
        this.fullName = user.fullName;
        this.email = user.email;
        this.alternateEmailId = user.alternateEmailId ?? '';
        this.role = user.roles.includes('Admin') ? TENANT_TYPE_ADMIN_CODE : TENANT_TYPE_USER_CODE;
        this.blockStatus = user.isBlocked ? 'blocked' : 'unblocked';
        this.blockReason = user.blockReason ?? '';
        this.isActive = user.isActive;
        this.loading.set(false);
        this.loadUserAddresses();
      },
      error: () => {
        this.loading.set(false);
        this.toast.show('Unable to load user.');
        void this.router.navigate(['/admin'], { queryParams: { tab: 'users' } });
      }
    });
  }

  save(): void {
    if (!this.fullName.trim()) {
      this.toast.show('Full name is required.');
      return;
    }

    if (!this.isEdit()) {
      if (!this.email.trim()) {
        this.toast.show('Email is required.');
        return;
      }
      if (!this.password || this.password.length < 8) {
        this.toast.show('Password must be at least 8 characters.');
        return;
      }
    }

    if (this.roleForApi() === 'Admin' && this.blockStatus === 'blocked') {
      this.toast.show('Admin accounts cannot be blocked from this screen.');
      return;
    }

    this.loading.set(true);

    if (this.isEdit()) {
      this.api.updateUser(this.userId, {
        fullName: this.fullName.trim(),
        alternateEmailId: this.alternateEmailId.trim() || undefined,
        isActive: this.isActive,
        role: this.roleForApi(),
        isBlocked: this.blockStatus === 'blocked',
        blockReason: this.blockStatus === 'blocked' ? this.blockReason.trim() || undefined : undefined
      }).subscribe({
        next: () => {
          this.loading.set(false);
          this.toast.show('User updated successfully.');
          void this.router.navigate(['/admin'], { queryParams: { tab: 'users' } });
        },
        error: () => {
          this.loading.set(false);
          this.toast.show('Failed to update user.');
        }
      });
      return;
    }

    this.api
      .createUser({
        fullName: this.fullName.trim(),
        email: this.email.trim(),
        alternateEmailId: this.alternateEmailId.trim() || undefined,
        password: this.password,
        role: this.roleForApi(),
        isBlocked: this.blockStatus === 'blocked',
        blockReason: this.blockStatus === 'blocked' ? this.blockReason.trim() || undefined : undefined
      })
      .subscribe({
        next: (res: any) => {
          const createdId = String(res?.id ?? '').trim();
          if (!createdId) {
            this.loading.set(false);
            this.toast.show('User created but response was missing id.');
            void this.router.navigate(['/admin'], { queryParams: { tab: 'users' } });
            return;
          }

          const drafts = this.drafts.items();
          if (drafts.length === 0) {
            this.loading.set(false);
            this.toast.show('User added successfully.');
            void this.router.navigate(['/admin/users', createdId, 'view']);
            return;
          }

          this.createDraftAddresses(createdId, drafts, 0);
        },
        error: () => {
          this.loading.set(false);
          this.toast.show('Failed to add user.');
        }
      });
  }

  goBack(): void {
    if (!this.isEdit()) {
      this.drafts.clear();
    }
    void this.router.navigate(['/admin'], { queryParams: { tab: 'users' } });
  }

  openAddAddress(): void {
    if (this.addressCount() >= 3) {
      this.toast.show('3 address want to add delete the one address');
      return;
    }

    if (this.isEdit() && this.userId) {
      void this.router.navigate(['/admin/users', this.userId, 'addresses', 'add'], { queryParams: { returnUrl: `/admin/users/${this.userId}` } });
      return;
    }

    void this.router.navigate(['/admin/users', 'new', 'addresses', 'add'], { queryParams: { returnUrl: '/admin/users/new' } });
  }

  openEditAddress(addressId: number): void {
    if (this.isEdit() && this.userId) {
      void this.router.navigate(['/admin/users', this.userId, 'addresses', addressId, 'edit'], { queryParams: { returnUrl: `/admin/users/${this.userId}` } });
      return;
    }

    void this.router.navigate(['/admin/users', 'new', 'addresses', addressId, 'edit'], { queryParams: { returnUrl: '/admin/users/new' } });
  }

  async deleteAddress(addressId: number): Promise<void> {
    const shouldDelete = await this.confirm.confirm({
      title: 'Delete address',
      message: 'Delete this shipping address?',
      confirmText: 'Yes',
      cancelText: 'No',
      destructive: true
    });
    if (!shouldDelete) {
      return;
    }

    if (!this.isEdit()) {
      this.drafts.remove(addressId);
      this.toast.show('Address deleted.');
      return;
    }

    if (!this.userId) {
      return;
    }

    this.addressesLoading.set(true);
    this.api.deleteUserAddress(this.userId, addressId).subscribe({
      next: () => {
        this.addressesLoading.set(false);
        this.toast.show('Address deleted.');
        this.loadUserAddresses();
      },
      error: () => {
        this.addressesLoading.set(false);
        this.toast.show('Unable to delete address.');
      }
    });
  }

  private loadUserAddresses(): void {
    if (!this.userId) {
      return;
    }
    this.addressesLoading.set(true);
    this.api.getUserAddresses(this.userId).subscribe({
      next: (addresses) => {
        this.addressesLoading.set(false);
        this.userAddresses.set(addresses);
      },
      error: () => {
        this.addressesLoading.set(false);
        this.userAddresses.set([]);
      }
    });
  }

  private loadTenantTypes(): void {
    this.api.getTenantTypes().subscribe({
      next: (tenantTypes) => {
        this.tenantTypes.set(tenantTypes);
        if (!this.tenantTypeOptions().some((item) => item.code === this.role)) {
          this.role = TENANT_TYPE_USER_CODE;
        }
      },
      error: () => this.tenantTypes.set([])
    });
  }

  private roleForApi(): string {
    return this.role.toUpperCase() === TENANT_TYPE_ADMIN_CODE ? 'Admin' : 'User';
  }

  private createDraftAddresses(createdUserId: string, drafts: DraftUserAddress[], index: number): void {
    if (index >= drafts.length) {
      this.loading.set(false);
      this.toast.show('User added successfully.');
      this.drafts.clear();
      void this.router.navigate(['/admin/users', createdUserId, 'view']);
      return;
    }

    const addr = drafts[index];
    this.api
      .createUserAddress(createdUserId, {
        addressLine: addr.addressLine,
        area: addr.area,
        landmark: addr.landmark,
        countryId: addr.countryId,
        stateId: addr.stateId,
        pincode: addr.pincode,
        isDefault: addr.isDefault
      })
      .subscribe({
        next: () => {
          this.createDraftAddresses(createdUserId, drafts, index + 1);
        },
        error: () => {
          this.loading.set(false);
          this.toast.show('User created but failed to add one or more addresses.');
          this.drafts.clear();
          void this.router.navigate(['/admin/users', createdUserId, 'view']);
        }
      });
  }
}
