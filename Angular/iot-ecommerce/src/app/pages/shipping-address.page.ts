import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { UserAddress } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-shipping-address-page',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './shipping-address.page.html',
  styleUrl: './shipping-address.page.css'
})
export class ShippingAddressPageComponent implements OnInit {
  private readonly maxAddressToast = '3 address want to add delete the one address';
  private returnUrl = '/checkout';
  readonly busy = signal(false);
  readonly message = signal('');
  readonly editingAddressId = signal<number | null>(null);
  readonly countries = signal<{ id: number; name: string }[]>([]);
  readonly states = signal<{ id: number; countryId: number; name: string }[]>([]);
  readonly configuredAddresses = signal<UserAddress[]>([]);

  companyName = '';
  attentionTo = '';
  city = '';
  workingHours = true;
  loadingBayAccess = true;
  securityPass = false;
  syncBillingProfile = false;
  addressForm = { addressLine: '', area: '', landmark: '', countryId: 0, stateId: 0, pincode: '', isDefault: false };

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly toast: ToastService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login is required.');
      void this.router.navigateByUrl('/login');
      return;
    }
    this.loadCountries();
    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/checkout';
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const editingId = Number.isFinite(id) && id > 0 ? id : null;
    this.editingAddressId.set(editingId);
    this.loadConfiguredAddresses(editingId);
  }

  onCountryChange(countryId: number): void {
    this.addressForm.stateId = 0;
    if (!countryId) { this.states.set([]); return; }
    this.loadStates(countryId);
  }

  saveAddress(): void {
    if (!this.addressForm.addressLine.trim() || !this.addressForm.area.trim() || !this.addressForm.landmark.trim() ||
        !this.addressForm.pincode.trim() || this.addressForm.countryId <= 0 || this.addressForm.stateId <= 0) {
      this.message.set('Address, area, landmark, country, state and pincode are required.');
      return;
    }
    this.busy.set(true);
    const editingId = this.editingAddressId();
    const request$ = editingId ? this.api.updateMyAddress(editingId, this.addressForm) : this.api.createMyAddress(this.addressForm);
    request$.subscribe({
      next: (saved) => {
        this.busy.set(false);
        this.toast.show(editingId ? 'Address updated successfully.' : 'Address added successfully.');
        if (this.returnUrl === '/checkout') {
          void this.router.navigateByUrl(`/checkout?selectedAddressId=${saved.id}`);
          return;
        }
        void this.router.navigateByUrl(this.returnUrl);
      },
      error: (err) => {
        this.busy.set(false);
        const apiMessage = this.getErrorMessage(err);
        if (!editingId && apiMessage === this.maxAddressToast) {
          this.toast.show(this.maxAddressToast);
          this.message.set(this.maxAddressToast);
          return;
        }
        this.message.set(apiMessage || (editingId ? 'Unable to update address.' : 'Unable to add address.'));
      }
    });
  }

  saveDraft(): void {
    this.message.set('Address draft saved for this session.');
    this.toast.show('Address draft saved.');
  }

  useCurrentLocation(): void {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.toast.show('Current location is not available on this device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => this.toast.show('Current location detected.'),
      () => this.toast.show('Unable to access current location.')
    );
  }

  goBack(): void { void this.router.navigateByUrl(this.returnUrl); }
  previousPageText(): string {
    if (this.returnUrl.startsWith('/account/address')) return 'Addresses';
    if (this.returnUrl.startsWith('/profile')) return 'Profile';
    if (this.returnUrl.startsWith('/checkout')) return 'Checkout';
    return 'Previous Page';
  }
  contactLogistics(): void { void this.router.navigateByUrl('/contact'); }
  locationTitle(address: UserAddress): string { return address.addressLine || 'Configured delivery location'; }
  locationDetail(address: UserAddress): string {
    return [address.area, address.landmark, address.stateName, address.countryName, address.pincode].filter(Boolean).join(', ');
  }

  private loadCountries(): void {
    this.api.getAddressCountries().subscribe({
      next: (countries) => this.countries.set(countries),
      error: () => this.message.set('Unable to load country list.')
    });
  }

  private loadStates(countryId: number): void {
    this.api.getAddressStates(countryId).subscribe({
      next: (states) => this.states.set(states),
      error: () => this.message.set('Unable to load state list.')
    });
  }

  private loadConfiguredAddresses(editingId: number | null): void {
    this.api.getMyAddresses().subscribe({
      next: (addresses) => {
        this.configuredAddresses.set(addresses);
        if (!editingId) return;
        const address = addresses.find((item) => item.id === editingId);
        if (!address) { this.message.set('Address not found.'); return; }
        this.addressForm = {
          addressLine: address.addressLine,
          area: address.area,
          landmark: address.landmark,
          countryId: address.countryId,
          stateId: address.stateId,
          pincode: address.pincode,
          isDefault: address.isDefault
        };
        this.loadStates(address.countryId);
      },
      error: () => { if (editingId) this.message.set('Unable to load address details.'); }
    });
  }

  private getErrorMessage(err: any): string {
    if (!err) return '';
    if (typeof err.error === 'string') return err.error;
    if (typeof err.error?.message === 'string') return err.error.message;
    if (typeof err.message === 'string') return err.message;
    return '';
  }
}
