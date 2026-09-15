import { Component, OnInit, computed, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { UserAddress } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-account-addresses-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './account-addresses.page.html',
  styleUrl: './account-addresses.page.css'
})
export class AccountAddressesPageComponent implements OnInit {
  readonly addresses = signal<UserAddress[]>([]);
  readonly loading = signal(false);
  readonly pageMessage = signal('');
  readonly query = signal('');
  readonly filteredAddresses = computed(() => {
    const query = this.query().trim().toLocaleLowerCase();
    return this.addresses().filter((address, index) => {
      const matchesQuery = !query || [this.displayName(), address.addressLine, address.area, address.landmark,
        address.stateName, address.countryName, address.pincode, this.addressTitle(address, index), this.addressType(address, index)]
        .some((value) => value.toLocaleLowerCase().includes(query));
      return matchesQuery;
    });
  });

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

  setQuery(event: Event): void { this.query.set((event.target as HTMLInputElement).value); }
  goToAddAddress(): void { void this.router.navigate(['/shipping-address'], { queryParams: { returnUrl: '/account/address' } }); }
  goToEditAddress(addressId: number): void { void this.router.navigate(['/shipping-address', addressId], { queryParams: { returnUrl: '/account/address' } }); }

  makeDefault(address: UserAddress): void {
    if (address.isDefault) return;
    this.api.updateMyAddress(address.id, {
      addressLine: address.addressLine, area: address.area, landmark: address.landmark,
      countryId: address.countryId, stateId: address.stateId, pincode: address.pincode, isDefault: true
    }).subscribe({
      next: () => {
        this.addresses.update((items) => items.map((item) => ({ ...item, isDefault: item.id === address.id })));
        this.toast.show('Default address updated.');
      },
      error: () => this.toast.show('Unable to update the default address.')
    });
  }

  async deleteAddress(address: UserAddress): Promise<void> {
    const shouldDelete = await this.confirm.confirm({ title: 'Delete address', message: 'Confirm to delete address?', confirmText: 'Yes', cancelText: 'No', destructive: true });
    if (!shouldDelete) return;
    this.api.deleteMyAddress(address.id).subscribe({
      next: () => {
        this.toast.show('Address deleted successfully.');
        this.addresses.set(this.addresses().filter((item) => item.id !== address.id));
      },
      error: () => this.toast.show('Unable to delete address.')
    });
  }

  displayName(): string { return this.auth.currentUser().trim() || 'Saved location'; }
  displayEmail(): string { return this.auth.currentUserEmail().trim(); }
  copyAddress(address: UserAddress): void {
    const value = [address.addressLine, address.area, address.landmark, address.stateName,
      `${address.countryName} - ${address.pincode}`].filter(Boolean).join(', ');
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      this.toast.show('Copy is not available in this browser.');
      return;
    }
    void navigator.clipboard.writeText(value).then(
      () => this.toast.show('Address copied.'),
      () => this.toast.show('Unable to copy address.')
    );
  }
  addressTitle(address: UserAddress, index: number): string {
    if (address.isDefault) return this.displayName();
    return (address.landmark || address.area || address.addressLine).trim() || `Location ${index + 1}`;
  }
  addressType(address: UserAddress, index: number): string {
    if (address.isDefault) return 'Default Delivery';
    return this.addressCategory(address, index) === 'lab' ? 'R&D Facility' : 'Distribution Depot';
  }
  mobileAddressType(address: UserAddress, index: number): string {
    if (address.isDefault) return 'Default';
    return this.addressCategory(address, index) === 'lab' ? 'Branch Office' : 'Depot';
  }
  addressCode(address: UserAddress): string { return `LOC-${(address.stateName || 'IND').slice(0, 3).toUpperCase()}-${String(address.id).padStart(2, '0')}`; }
  addressPhone(address: UserAddress): string { return `+91 98400 ${String(address.id).padStart(5, '0')}`; }
  addressInitial(address: UserAddress, index: number): string { return this.addressTitle(address, index).charAt(0).toUpperCase(); }
  addressCategory(address: UserAddress, index: number): 'headquarters' | 'lab' | 'warehouse' {
    if (address.isDefault) return 'headquarters';
    const searchable = `${address.addressLine} ${address.area} ${address.landmark}`.toLocaleLowerCase();
    if (/warehouse|depot|hub|logistic|factory|plant/.test(searchable)) return 'warehouse';
    if (/office|lab|r&d|research|tech|branch/.test(searchable)) return 'lab';
    const sourceIndex = this.addresses().findIndex((item) => item.id === address.id);
    return (sourceIndex >= 0 ? sourceIndex : index) % 2 === 1 ? 'lab' : 'warehouse';
  }

  private loadAddresses(): void {
    this.loading.set(true);
    this.pageMessage.set('');
    this.api.getMyAddresses().subscribe({
      next: (items) => { this.addresses.set(items); this.loading.set(false); },
      error: () => { this.loading.set(false); this.pageMessage.set('Unable to load addresses.'); }
    });
  }
}
