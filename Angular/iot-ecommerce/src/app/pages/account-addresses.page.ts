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
            <div class="empty-state">
              <div class="empty-icon material-symbols-outlined" aria-hidden="true">location_on</div>
              <p>No addresses found. Click <button type="button" (click)="goToAddAddress()">Add</button><br />to create one.</p>
              <div class="empty-illustration" aria-hidden="true"></div>
            </div>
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
                  <button type="button" aria-label="Edit address" (click)="goToEditAddress(address.id)"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button>
                  <button type="button" aria-label="Delete address" (click)="deleteAddress(address)"><span class="material-symbols-outlined" aria-hidden="true">delete</span></button>
                </div>
              </article>
            }
          }
          @if (pageMessage()) {
            <p class="status-text error">{{ pageMessage() }}</p>
          }
        </div>
      </div>

      <div class="support-cards" aria-label="Account support">
        <article><span class="support-icon">?</span><div><strong>Help Center</strong><small>Need help with delivery?</small></div></article>
        <article><span class="support-icon shield material-symbols-outlined" aria-hidden="true">shield</span><div><strong>Security</strong><small>Manage your data</small></div></article>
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
      background: #e30000;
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
    .empty-state { width: 100%; display: grid; place-items: center; gap: 1rem; padding: 4rem 1rem 1rem; text-align: center; }
    .empty-icon { width: 6.5rem; height: 6.5rem; border-radius: 50%; display: grid; place-items: center; background: #e8f2fc; color: #e5bfc3; font-size: 2.3rem; transform: rotate(45deg); }
    .empty-state p { margin: 1rem 0 1.2rem; color: #4b2725; font-size: 1.05rem; line-height: 1.5; }
    .empty-state p button { border: 0; padding: 0; background: none; color: #e30000; font: inherit; font-weight: 700; cursor: pointer; }
    .empty-illustration { width: min(360px, 90%); height: 205px; border-radius: 1rem; background: linear-gradient(180deg, rgba(217,229,238,.85), rgba(255,255,255,.98)), url('/1.jpg') center / cover; opacity: .72; }
    .support-cards { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.2rem; margin-top: 1.8rem; }
    .support-cards article { min-height: 6.5rem; padding: 1.15rem 1.2rem; border: 1px solid #f0aaa3; border-radius: 1rem; background: #eef7ff; display: flex; gap: .8rem; align-items: flex-start; }
    .support-cards article div { display: grid; gap: .25rem; }
    .support-cards strong { font-size: 1.05rem; font-weight: 500; }
    .support-cards small { color: #5c302d; font-size: .84rem; }
    .support-icon { width: 1.6rem; height: 1.6rem; border: 2px solid #df0000; border-radius: 50%; display: grid; place-items: center; color: #df0000; font-weight: 800; font-size: 1.1rem; }
    .support-icon.shield { border-radius: .3rem .3rem .8rem .8rem; }
    @media (max-width: 767px) {
      .addresses-shell { padding: 1.15rem 0 .7rem; }
      .breadcrumb { padding: 0 1rem; margin-bottom: 1.6rem; font-size: 1rem; }
      .addresses-card { margin: 0; min-height: 695px; border-radius: 1rem; border-color: #f1aaa3; background: #fff; }
      .addresses-head { padding: 1.25rem 1.3rem; background: #fff; border-color: #f1aaa3; }
      .addresses-head h2 { font-size: 1.45rem; font-weight: 500; }
      .add-btn { min-width: 106px; padding: .65rem .85rem; font-size: 1rem; font-weight: 700; }
      .add-btn::before { content: '+'; margin-right: .6rem; font-size: 1.35rem; }
      .empty-state { padding-top: 5.2rem; gap: .7rem; }
      .empty-icon { width: 6.5rem; height: 6.5rem; }
      .empty-state p { font-size: 1.05rem; }
      .empty-illustration { height: 205px; }
      .support-cards { gap: 1.2rem; margin: 1.9rem 0 1.2rem; padding: 0 0; }
      .support-cards article { padding: 1.15rem 1rem; }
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
