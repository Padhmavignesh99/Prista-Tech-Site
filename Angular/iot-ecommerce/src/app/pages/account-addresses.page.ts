import { Component, OnInit, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { UserAddress } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-account-addresses-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="addresses-shell">
      <p class="breadcrumb">
        <a routerLink="/account">Account</a>
        <span class="sep">/</span>
        <span class="active">Addresses</span>
      </p>

      <div class="addresses-card">
        <div class="addresses-head">
          <h2>Addresses</h2>
          <button type="button" class="add-btn" (click)="goToAddAddress()">Add</button>
        </div>

        <div class="addresses-body">
          @if (loading()) {
            <p class="status-text">Loading addresses...</p>
          } @else if (addresses().length === 0) {
            <p class="status-text">No addresses found. Click Add to create one.</p>
          } @else {
            @for (address of addresses(); track address.id) {
              <article class="address-item">
                <h3>
                  {{ displayName() }}
                  @if (defaultAddressId() === address.id) {
                    <span class="default-badge">Default</span>
                  }
                </h3>
                <p>
                  <span>{{ address.addressLine }}</span><br />
                  <span>{{ address.area }}</span><br />
                  <span>{{ address.landmark }}</span><br />
                  <span>{{ address.stateName }}</span><br />
                  <span>{{ address.countryName }} - {{ address.pincode }}</span>
                </p>
                <div class="address-actions">
                  <button type="button" aria-label="Edit address" (click)="goToEditAddress(address.id)">&#9998;</button>
                  <button type="button" aria-label="Delete address" (click)="deleteAddress(address)">&#128465;</button>
                </div>
              </article>
            }
          }
          @if (pageMessage()) {
            <p class="status-text error">{{ pageMessage() }}</p>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; }
    .addresses-shell {
      max-width: 1680px;
      margin: 0 auto;
      padding: .9rem .75rem 1.2rem;
      color: #2f2f2f;
    }
    .breadcrumb { margin: 0 0 .75rem; font-size: 1.24rem; font-weight: 500; }
    .breadcrumb a { color: inherit; text-decoration: none; }
    .sep { padding: 0 .45rem; color: #444; font-weight: 400; }
    .active { color: #e30000; }
    .addresses-card {
      border: 1px solid #e5e8ec;
      border-radius: .45rem;
      background: #f7f8fa;
      min-height: 430px;
      display: grid;
      grid-template-rows: auto 1fr;
      overflow: hidden;
    }
    .addresses-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: .7rem;
      border-bottom: 1px solid #e5e8ec;
      background: #f5f6f8;
      padding: .62rem .8rem;
    }
    .addresses-head h2 { margin: 0; font-size: 1.1rem; font-weight: 500; }
    .add-btn {
      border: none;
      border-radius: .3rem;
      min-width: 70px;
      padding: .38rem .65rem;
      background: #11a247;
      color: #fff;
      font-size: .95rem;
      font-weight: 500;
      cursor: pointer;
    }
    .addresses-body {
      padding: .8rem;
      display: flex;
      flex-wrap: wrap;
      gap: .8rem;
      align-content: flex-start;
    }
    .status-text {
      margin: 0;
      color: #3e4f62;
      font-size: .9rem;
      padding: .25rem 0;
    }
    .status-text.error {
      color: #aa2d2d;
    }
    .address-item {
      width: min(300px, 100%);
      border: 1px solid #d8dde3;
      border-radius: .35rem;
      background: #f5f6f8;
      padding: .65rem .75rem .45rem;
      display: grid;
      grid-template-rows: auto 1fr auto;
      min-height: 160px;
    }
    .address-item h3 {
      margin: 0 0 .3rem;
      font-size: 1rem;
      font-weight: 600;
      color: #171717;
    }
    .default-badge {
      margin-left: .45rem;
      font-size: .7rem;
      font-weight: 600;
      color: #117a45;
    }
    .address-item p {
      margin: 0;
      font-size: .86rem;
      font-style: italic;
      line-height: 1.2;
      color: #2d2f33;
    }
    .address-actions {
      display: flex;
      gap: .35rem;
      justify-content: flex-end;
      align-self: end;
      margin-top: .35rem;
    }
    .address-actions button {
      border: none;
      background: transparent;
      font-size: .9rem;
      color: #2f0d14;
      cursor: pointer;
      padding: 0;
      line-height: 1;
    }
  `
})
export class AccountAddressesPageComponent implements OnInit {
  readonly addresses = signal<UserAddress[]>([]);
  readonly loading = signal(false);
  readonly pageMessage = signal('');
  readonly defaultAddressId = computed(() => this.addresses().find((item) => item.isDefault)?.id ?? null);

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly toast: ToastService,
    private readonly confirm: ConfirmDialogService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login is required.');
      void this.router.navigateByUrl('/login');
      return;
    }

    this.loadAddresses();
  }

  goToAddAddress(): void {
    void this.router.navigate(['/shipping-address'], { queryParams: { returnUrl: '/account/address' } });
  }

  goToEditAddress(addressId: number): void {
    void this.router.navigate(['/shipping-address', addressId], { queryParams: { returnUrl: '/account/address' } });
  }

  async deleteAddress(address: UserAddress): Promise<void> {
    const shouldDelete = await this.confirm.confirm({
      title: 'Delete address',
      message: 'Confirm to delete address?',
      confirmText: 'Yes',
      cancelText: 'No',
      destructive: true
    });

    if (!shouldDelete) {
      return;
    }

    this.api.deleteMyAddress(address.id).subscribe({
      next: () => {
        this.toast.show('Address deleted successfully.');
        this.addresses.set(this.addresses().filter((x) => x.id !== address.id));
      },
      error: () => {
        this.toast.show('Unable to delete address.');
      }
    });
  }

  displayName(): string {
    return this.auth.currentUser().trim() || 'Address';
  }

  private loadAddresses(): void {
    this.loading.set(true);
    this.pageMessage.set('');
    this.api.getMyAddresses().subscribe({
      next: (items) => {
        this.addresses.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.pageMessage.set('Unable to load addresses.');
      }
    });
  }
}
