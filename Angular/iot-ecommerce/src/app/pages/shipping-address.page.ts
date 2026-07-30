import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-shipping-address-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="address-shell">
      <h2>{{ editingAddressId() ? 'Update Shipping Address' : 'Add Shipping Address' }}</h2>

      <div class="address-form-grid">
        <div class="field field-full">
          <label class="field-label">Address <span class="required">*</span></label>
          <textarea
            [(ngModel)]="addressForm.addressLine"
            placeholder="Address"></textarea>
        </div>

        <div class="field">
          <label class="field-label">Area <span class="required">*</span></label>
          <input [(ngModel)]="addressForm.area" placeholder="Area" />
        </div>

        <div class="field">
          <label class="field-label">Landmark <span class="required">*</span></label>
          <input [(ngModel)]="addressForm.landmark" placeholder="Landmark" />
        </div>

        <div class="field">
          <label class="field-label">Country <span class="required">*</span></label>
          <select [(ngModel)]="addressForm.countryId" (ngModelChange)="onCountryChange($event)">
            <option [ngValue]="0">Select Country</option>
            @for (country of countries(); track country.id) {
              <option [ngValue]="country.id">{{ country.name }}</option>
            }
          </select>
        </div>

        <div class="field">
          <label class="field-label">State <span class="required">*</span></label>
          <select [(ngModel)]="addressForm.stateId">
            <option [ngValue]="0">Select State</option>
            @for (state of states(); track state.id) {
              <option [ngValue]="state.id">{{ state.name }}</option>
            }
          </select>
        </div>

        <div class="field">
          <label class="field-label">Pincode <span class="required">*</span></label>
          <input [(ngModel)]="addressForm.pincode" placeholder="Pincode" />
        </div>
      </div>

      <label class="default-check">
        <input type="checkbox" [(ngModel)]="addressForm.isDefault" />
        <span>Save as default address</span>
      </label>

      <div class="actions">
        <button type="button" class="secondary" (click)="goBack()">Cancel</button>
        <button type="button" (click)="saveAddress()" [disabled]="busy()">
          {{ editingAddressId() ? 'Update Address' : 'Add Address' }}
        </button>
      </div>

      @if (message()) {
        <p class="message">{{ message() }}</p>
      }
    </section>
  `,
  styles: `
    .address-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; }
    h2 { margin: .2rem 0 .9rem; color: #173e4a; }
    .address-form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: .5rem; margin-bottom: .7rem; }
    .field { display: flex; flex-direction: column; gap: .25rem; }
    .field-full { grid-column: 1 / span 2; }
    .field-label { color: #4b2725; font-weight: 500; font-size: .9rem; }
    .required { color: #e30000; }
    .address-form-grid textarea { min-height: 80px; }
    textarea, input, select { width: 100%; box-sizing: border-box; border: 1px solid #f0aaa3; border-radius: .55rem; padding: .45rem .7rem; background: #fff; color: #261817; font: inherit; }
    .default-check { display: inline-flex; align-items: center; gap: .5rem; color: #1f4954; font-weight: 600; margin-bottom: .6rem; }
    .default-check input[type='checkbox'] { width: 14px; height: 14px; accent-color: #0f7589; }
    .actions { display: flex; gap: .6rem; flex-wrap: wrap; justify-content: flex-end; width: 100%; }
    button { background: #d60000; color: #fff; border: none; border-radius: .55rem; padding: .5rem .8rem; cursor: pointer; font-weight: 700; }
    button:disabled { opacity: .7; cursor: not-allowed; }
    .secondary { background: #fff; color: #d60000; border: 1px solid #f0aaa3; }
    .message { color: #0f5563; font-weight: 600; margin-top: .8rem; }
    @media (max-width: 900px) { .address-form-grid { grid-template-columns: 1fr; } .address-form-grid textarea { grid-column: auto; } }
    @media (max-width: 767px) {
      :host { display: block; background: #f5faff; }
      .address-shell { border: 0; border-radius: 0; padding: 1.55rem 1rem 4.4rem; background: #f5faff; }
      h2 { margin: 0 0 1.7rem; color: #0b0b0b; font-size: 1.15rem; font-weight: 700; }
      .address-form-grid { display: grid; gap: 1.75rem; margin-bottom: 1.35rem; }
      .field { gap: .5rem; }
      .field-label { font-size: .82rem; }
      .address-form-grid textarea { min-height: 103px; resize: none; }
      textarea, input, select { min-height: 47px; border-radius: .55rem; padding: .65rem .75rem; font-size: .82rem; }
      select { appearance: auto; }
      .default-check { margin-bottom: 1.55rem; font-size: .82rem; font-weight: 400; }
      .default-check input[type='checkbox'] { width: 20px; height: 20px; accent-color: #d60000; }
      .actions { display: flex; flex-direction: column; gap: .7rem; }
      .actions button { width: 100%; min-height: 47px; }
      .actions button:not(.secondary) { order: 1; }
      .actions .secondary { order: 2; }
      .message { font-size: .78rem; }
    }
  `
})
export class ShippingAddressPageComponent implements OnInit {
  private readonly maxAddressToast = '3 address want to add delete the one address';
  private returnUrl = '/checkout';
  readonly busy = signal(false);
  readonly message = signal('');
  readonly editingAddressId = signal<number | null>(null);
  readonly countries = signal<{ id: number; name: string }[]>([]);
  readonly states = signal<{ id: number; countryId: number; name: string }[]>([]);

  addressForm = {
    addressLine: '',
    area: '',
    landmark: '',
    countryId: 0,
    stateId: 0,
    pincode: '',
    isDefault: false
  };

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
    if (Number.isFinite(id) && id > 0) {
      this.editingAddressId.set(id);
      this.loadAddressForEdit(id);
    }
  }

  onCountryChange(countryId: number): void {
    this.addressForm.stateId = 0;
    if (!countryId) {
      this.states.set([]);
      return;
    }
    this.loadStates(countryId);
  }

  saveAddress(): void {
    if (
      !this.addressForm.addressLine.trim() ||
      !this.addressForm.area.trim() ||
      !this.addressForm.landmark.trim() ||
      !this.addressForm.pincode.trim() ||
      this.addressForm.countryId <= 0 ||
      this.addressForm.stateId <= 0
    ) {
      this.message.set('Address, area, landmark, country, state and pincode are required.');
      return;
    }

    this.busy.set(true);
    const editingId = this.editingAddressId();
    const request$ = editingId
      ? this.api.updateMyAddress(editingId, this.addressForm)
      : this.api.createMyAddress(this.addressForm);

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

  goBack(): void {
    void this.router.navigateByUrl(this.returnUrl);
  }

  private loadCountries(): void {
    this.api.getAddressCountries().subscribe({
      next: (countries) => {
        this.countries.set(countries);
      },
      error: () => {
        this.message.set('Unable to load country list.');
      }
    });
  }

  private loadStates(countryId: number): void {
    this.api.getAddressStates(countryId).subscribe({
      next: (states) => {
        this.states.set(states);
      },
      error: () => {
        this.message.set('Unable to load state list.');
      }
    });
  }

  private loadAddressForEdit(id: number): void {
    this.api.getMyAddresses().subscribe({
      next: (addresses) => {
        const address = addresses.find((item) => item.id === id);
        if (!address) {
          this.message.set('Address not found.');
          return;
        }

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
      error: () => {
        this.message.set('Unable to load address details.');
      }
    });
  }

  private getErrorMessage(err: any): string {
    if (!err) {
      return '';
    }

    if (typeof err.error === 'string') {
      return err.error;
    }

    if (typeof err.error?.message === 'string') {
      return err.error.message;
    }

    if (typeof err.message === 'string') {
      return err.message;
    }

    return '';
  }
}
