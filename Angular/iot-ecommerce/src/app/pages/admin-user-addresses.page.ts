import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminUserAddressDraftService } from '../core/admin-user-address-draft.service';
import { ApiService } from '../core/api.service';
import { UserAddress } from '../core/models';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-admin-user-addresses-page',
  standalone: true,
  template: `
    <section class="shell">
      <header class="top">
        <div>
          <h2>Shipping Addresses</h2>
          <p class="sub">{{ isDraftMode() ? 'Draft addresses (before creating user)' : 'Manage addresses for this user' }}</p>
        </div>
        <div class="top-actions">
          <button type="button" class="secondary" (click)="goBack()" [disabled]="busy()">Back</button>
          <button type="button" (click)="openAdd()" [disabled]="busy()">Add Address</button>
        </div>
      </header>

      @if (message()) {
        <p class="message">{{ message() }}</p>
      }

      @if (addresses().length === 0) {
        <p class="empty">No shipping addresses.</p>
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Default</th>
                <th>Address</th>
                <th>Area</th>
                <th>Landmark</th>
                <th>State</th>
                <th>Country</th>
                <th>Pincode</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (addr of addresses(); track addr.id) {
                <tr>
                  <td>{{ addr.isDefault ? 'Yes' : 'No' }}</td>
                  <td class="cell">{{ addr.addressLine }}</td>
                  <td>{{ addr.area }}</td>
                  <td>{{ addr.landmark }}</td>
                  <td>{{ addr.stateName }}</td>
                  <td>{{ addr.countryName }}</td>
                  <td>{{ addr.pincode }}</td>
                  <td class="row-actions">
                    <button type="button" class="secondary small" (click)="openEdit(addr.id)" [disabled]="busy()">Edit</button>
                    <button type="button" class="danger small" (click)="delete(addr.id)" [disabled]="busy()">Delete</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

    </section>
  `,
  styles: `
    .shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; max-width: 1100px; width: 100%; margin: 0 auto; }
    .top { display: flex; align-items: flex-start; justify-content: space-between; gap: .8rem; flex-wrap: wrap; }
    h2 { margin: .2rem 0 .15rem; color: #173e4a; }
    .sub { margin: 0; color: #476773; font-weight: 700; font-size: .9rem; }
    .top-actions { display: flex; gap: .6rem; flex-wrap: wrap; }
    button { background: #0f7589; color: #fff; border: none; border-radius: .45rem; padding: .45rem .8rem; cursor: pointer; }
    button:disabled { opacity: .75; cursor: not-allowed; }
    .secondary { background: #edf6f9; color: #0e5b6c; border: 1px solid #b7d3dd; }
    .danger { background: #b11f2c; }
    .small { padding: .28rem .55rem; font-size: .9rem; }
    .message { margin: .8rem 0 0; color: #0f5563; font-weight: 800; }
    .empty { margin: .8rem 0 0; color: #385a64; font-weight: 700; }
    .table-wrap { overflow-x: auto; margin-top: .8rem; }
    .table { width: 100%; border-collapse: collapse; }
    .table th, .table td { border: 1px solid #d8e7ee; padding: .45rem; text-align: left; vertical-align: top; }
    .table thead th { background: #f4fafc; color: #143c46; font-weight: 900; }
    .cell { max-width: 320px; white-space: pre-wrap; word-break: break-word; }
    .row-actions { display: flex; gap: .4rem; flex-wrap: wrap; }

    @media (max-width: 767px) {
      .shell { padding: .85rem; }
      .top-actions { width: 100%; }
      .top-actions button { width: 100%; }
    }
  `
})
export class AdminUserAddressesPageComponent implements OnInit {
  private readonly maxAddressToast = '3 address want to add delete the one address';
  readonly busy = signal(false);
  readonly message = signal('');
  readonly isDraftMode = signal(false);

  private routeUserId = 'new';
  private userId = '';
  private returnUrl = '/admin?tab=users';

  readonly addresses = computed(() => {
    if (this.isDraftMode()) {
      return this.drafts.items();
    }
    return this.liveAddresses();
  });

  private readonly liveAddresses = signal<UserAddress[]>([]);

  constructor(
    private readonly api: ApiService,
    private readonly drafts: AdminUserAddressDraftService,
    private readonly toast: ToastService,
    private readonly confirm: ConfirmDialogService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnUrl) {
      this.returnUrl = returnUrl;
    }

    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.isDraftMode.set(id === 'new' || !id);
    this.routeUserId = id || 'new';
    this.userId = id === 'new' ? '' : id;

    if (this.isDraftMode()) {
      return;
    }
    this.loadUserAddresses();
  }

  goBack(): void {
    void this.router.navigateByUrl(this.returnUrl);
  }

  openAdd(): void {
    const currentCount = this.addresses().length;
    if (currentCount >= 3) {
      this.toast.show(this.maxAddressToast);
      return;
    }
    void this.router.navigate(['/admin/users', this.routeUserId, 'addresses', 'add'], { queryParams: { returnUrl: this.returnUrl } });
  }

  openEdit(id: number): void {
    void this.router.navigate(['/admin/users', this.routeUserId, 'addresses', id, 'edit'], { queryParams: { returnUrl: this.returnUrl } });
  }

  async delete(id: number): Promise<void> {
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

    if (this.isDraftMode()) {
      this.drafts.remove(id);
      return;
    }

    this.busy.set(true);
    this.message.set('');
    this.api.deleteUserAddress(this.userId, id).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.show('Address deleted.');
        this.loadUserAddresses();
      },
      error: () => {
        this.busy.set(false);
        this.toast.show('Unable to delete address.');
      }
    });
  }

  private loadUserAddresses(): void {
    this.api.getUserAddresses(this.userId).subscribe({
      next: (addresses) => {
        this.liveAddresses.set(addresses);
      },
      error: () => {
        this.message.set('Unable to load shipping addresses.');
        this.liveAddresses.set([]);
      }
    });
  }
}
