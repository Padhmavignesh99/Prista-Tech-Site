import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { UserAddress } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="profile-card">
      <div class="title-row">
        <h2>Profile</h2>
        <button type="button" class="btn-view btn-home" routerLink="/">Home</button>
      </div>
      <label>Email</label>
      <input [value]="email()" disabled />
      <label>Full Name</label>
      <input [(ngModel)]="fullName" />
      <label>Profile Picture</label>
      <input type="file" accept="image/*" (change)="onImageSelected($event)" />
      @if (profileImageDataUrl) {
        <img class="preview" [src]="profilePreviewSrc()" alt="Profile preview" />
      }
      <div class="address-head">
        <h3>Shipping Addresses</h3>
        <button
          type="button"
          class="btn-view btn-add-address"
          [routerLink]="['/shipping-address']"
          [queryParams]="{ returnUrl: '/profile' }">
          Add Address
        </button>
      </div>
      @if (addresses().length === 0) {
        <p class="helper-note">No shipping addresses found.</p>
      } @else {
        <div class="address-list">
          @for (address of addresses(); track address.id) {
            <div class="address-item">
              <label class="address-select">
                <input
                  type="checkbox"
                  [checked]="selectedShippingAddressId() === address.id"
                  (change)="selectShippingAddress(address.id)" />
                <span>{{ formatAddress(address) }}</span>
              </label>
              <div class="address-actions">
                <button
                  type="button"
                  class="btn-view"
                  [routerLink]="['/shipping-address', address.id]"
                  [queryParams]="{ returnUrl: '/profile' }"
                  title="Update address"
                  aria-label="Update address">
                  &#9998;
                </button>
                <button
                  type="button"
                  class="icon-btn danger"
                  (click)="deleteAddress(address)"
                  title="Delete address"
                  aria-label="Delete address">
                  &#128465;
                </button>
              </div>
            </div>
          }
        </div>
      }
      <div class="save-actions">
        <button class="btn-save" (click)="save()" [disabled]="loading()">Save</button>
      </div>
    </section>
  `,
  styles: `
    .profile-card { max-width: 560px; margin: 1.2rem auto; background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; display: grid; gap: .45rem; }
    .title-row { display: flex; align-items: center; justify-content: space-between; gap: .8rem; flex-wrap: nowrap; }
    h2 { margin: 0; color: #173e4a; }
    label { font-weight: 600; color: #2d5763; }
    input { border: 1px solid #bcd1da; border-radius: .55rem; padding: .5rem; }
    .preview { width: 96px; height: 96px; object-fit: cover; border-radius: 999px; border: 1px solid #bcd1da; }
    .helper-note { margin: 0; color: #5b7480; }
    h3 { margin: .75rem 0 .1rem; color: #173e4a; }
    .address-head { display: flex; align-items: center; justify-content: space-between; gap: .6rem; margin-top: .2rem; }
    :host {
      --color-red: #ff0000;
      --color-white: #ffffff;
    }
    .btn-view {
      display: inline-block;
      text-decoration: none;
      text-align: center;
      color: var(--color-red);
      background-color: #ffffff;
      font-weight: 600;
      margin: 40px 0 0 0;
      padding: 5px;
      box-shadow: 0 5px 10px #4846461f;
      border: none;
      border-radius: 5px;
      width: 110px;
      cursor: pointer;
      font: inherit;
    }
    .btn-view:hover {
      color: var(--color-white);
      background-color: var(--color-red);
    }
    .title-row .btn-view { margin: 0; }
    .address-head .btn-view { margin: 0; }
    @media (max-width: 767px) {
      .btn-view {
        font-size: 0.85rem;
        padding: 5px 0;
        width: 100%;
      }
      .btn-home,
      .btn-add-address { width: auto; padding: 6px 10px; }
      .save-actions { justify-content: flex-end; }
      .save-actions .btn-save { width: auto; padding: 6px 12px; font-size: .85rem; margin-top: .25rem; }
    }
    .address-list { display: grid; gap: .45rem; }
    .address-item {
      border: 1px solid #d4e4eb;
      border-radius: .55rem;
      padding: .45rem .55rem;
      display: flex;
      justify-content: space-between;
      gap: .5rem;
      align-items: flex-start;
      color: #244c58;
      font-weight: 500;
    }
    .address-select { display: flex; gap: .5rem; align-items: flex-start; flex: 1; font-weight: 500; }
    .address-item input[type='checkbox'] { width: auto; margin-top: .15rem; accent-color: #111827; }
    .address-actions { display: flex; gap: .35rem; }
    .address-actions .btn-view {
      width: 2.4rem;
      min-width: 2.4rem;
      height: 2.4rem;
      margin: 0;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .icon-btn {
      min-width: 2rem;
      padding: .28rem .45rem;
      border: 1px solid #0f5563;
      color: #0f5563;
      border-radius: .45rem;
      text-decoration: none;
      background: #fff;
      margin-top: 0;
      transition: background-color .2s ease, color .2s ease;
      cursor: pointer;
    }
    .address-actions .icon-btn {
      width: 2.4rem;
      min-width: 2.4rem;
      height: 2.4rem;
      margin: 0;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .icon-btn:hover { background-color: #0f5563; color: #fff; }
    .icon-btn.edit-btn {
      border-color: #111827;
      background-color: #fff;
      color: #111827;
    }
    .icon-btn.edit-btn:hover {
      background-color: #111827;
      color: #fff;
    }
    .icon-btn.danger {
      border-color: #111827;
      color: #111827;
    }
    .icon-btn.danger:hover {
      background-color: #111827;
      color: #fff;
    }
    .save-actions { display: flex; justify-content: flex-end; }
    button {
      margin-top: .5rem;
      background-color: #fff;
      color: #111827;
      border: 1px solid #111827;
      border-radius: .55rem;
      padding: .55rem;
      cursor: pointer;
      transition: background-color .2s ease, color .2s ease;
    }
    button:hover {
      background-color: #111827;
      color: #fff;
    }
  `
})
export class ProfilePageComponent implements OnInit {
  readonly loading = signal(false);
  readonly email = signal('');
  readonly addresses = signal<UserAddress[]>([]);
  readonly selectedShippingAddressId = signal<number | null>(null);
  fullName = '';
  profileImageDataUrl = '';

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

    this.api.getMyProfile().subscribe({
      next: (user: any) => {
        this.email.set(user?.email ?? user?.Email ?? '');
        this.fullName = user?.fullName ?? user?.FullName ?? '';
        this.profileImageDataUrl = user?.profileImageDataUrl ?? user?.ProfileImageDataUrl ?? '';
      },
      error: () => this.toast.show('Unable to load profile.')
    });

    this.loadAddresses();
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.profileImageDataUrl = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  save(): void {
    if (!this.fullName.trim()) {
      this.toast.show('Full name is required.');
      return;
    }

    this.loading.set(true);
    this.api.updateMyProfile({
      fullName: this.fullName.trim(),
      profileImageDataUrl: this.profileImageDataUrl || undefined
    }).subscribe({
      next: () => {
        this.loading.set(false);
        this.auth.setCurrentUserName(this.fullName.trim());
        this.auth.setCurrentUserImage(this.profileImageDataUrl || '');
        this.toast.show('Profile updated.');
        void this.router.navigateByUrl('/');
      },
      error: () => {
        this.loading.set(false);
        this.toast.show('Failed to update profile.');
      }
    });
  }

  selectShippingAddress(addressId: number): void {
    this.selectedShippingAddressId.update((currentId) => (currentId === addressId ? null : addressId));
  }

  formatAddress(address: UserAddress): string {
    return `${address.addressLine}, ${address.area}, ${address.landmark}, ${address.stateName}, ${address.countryName} - ${address.pincode}`;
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
        const deletedSelected = this.selectedShippingAddressId() === address.id;
        this.loadAddresses(deletedSelected ? null : this.selectedShippingAddressId());
      },
      error: () => {
        this.toast.show('Unable to delete address.');
      }
    });
  }

  private loadAddresses(preferredAddressId: number | null = null): void {
    this.api.getMyAddresses().subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);
        const defaultAddress = addresses.find((item) => item.isDefault);
        const preferred = preferredAddressId ? addresses.find((item) => item.id === preferredAddressId) : null;
        this.selectedShippingAddressId.set(preferred?.id ?? defaultAddress?.id ?? addresses[0]?.id ?? null);
      },
      error: () => {
        this.toast.show('Unable to load shipping addresses.');
      }
    });
  }

  profilePreviewSrc(): string {
    const trimmed = this.profileImageDataUrl.trim();
    if (!trimmed) {
      return '';
    }

    if (trimmed.startsWith('data:image/')) {
      return trimmed;
    }

    return `data:${this.inferImageMimeFromBase64(trimmed)};base64,${trimmed}`;
  }

  private inferImageMimeFromBase64(base64: string): string {
    if (base64.startsWith('/9j/')) {
      return 'image/jpeg';
    }
    if (base64.startsWith('iVBORw0KGgo')) {
      return 'image/png';
    }
    if (base64.startsWith('R0lGOD')) {
      return 'image/gif';
    }
    if (base64.startsWith('UklGR')) {
      return 'image/webp';
    }
    if (base64.startsWith('Qk')) {
      return 'image/bmp';
    }

    return 'image/*';
  }

}
