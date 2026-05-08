import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminUserAddressDraftService, DraftUserAddress } from '../core/admin-user-address-draft.service';
import { ApiService } from '../core/api.service';
import { AddressCountry, AddressState, UserAddress } from '../core/models';
import { ToastService } from '../core/toast.service';

type AddressForm = {
  addressLine: string;
  area: string;
  landmark: string;
  countryId: number;
  stateId: number;
  pincode: string;
  isDefault: boolean;
};

@Component({
  selector: 'app-admin-user-address-form-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="shell">
      <header class="top">
        <div>
          <h2>{{ mode() === 'edit' ? 'Edit Address' : 'Add Address' }}</h2>
          <p class="sub">{{ isDraftMode() ? 'Draft addresses (before creating user)' : 'Update shipping address details' }}</p>
        </div>
        <div class="top-actions">
          <button type="button" class="secondary" (click)="goBack()" [disabled]="busy()">Back</button>
        </div>
      </header>

      @if (message()) {
        <p class="message">{{ message() }}</p>
      }

      <div class="editor">
        <div class="grid">
          <textarea [(ngModel)]="form.addressLine" placeholder="Address"></textarea>
          <input [(ngModel)]="form.area" placeholder="Area" />
          <input [(ngModel)]="form.landmark" placeholder="Landmark" />
          <select [(ngModel)]="form.countryId" (ngModelChange)="onCountryChange($event)">
            <option [ngValue]="0">Select Country</option>
            @for (country of countries(); track country.id) {
              <option [ngValue]="country.id">{{ country.name }}</option>
            }
          </select>
          <select [(ngModel)]="form.stateId">
            <option [ngValue]="0">Select State</option>
            @for (state of states(); track state.id) {
              <option [ngValue]="state.id">{{ state.name }}</option>
            }
          </select>
          <input [(ngModel)]="form.pincode" placeholder="Pincode" />
        </div>

        <label class="default-check">
          <input type="checkbox" [(ngModel)]="form.isDefault" />
          <span>Set as default</span>
        </label>

        <div class="actions">
          <button type="button" (click)="save()" [disabled]="busy()">
            {{ mode() === 'edit' ? 'Update Address' : 'Add Address' }}
          </button>
          <button type="button" class="secondary" (click)="goBack()" [disabled]="busy()">Cancel</button>
        </div>
      </div>
    </section>
  `,
  styles: `
    .shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
    h2 { margin: 0; color: #173e4a; }
    .sub { margin: .2rem 0 0; color: #385a65; font-weight: 700; }
    .top-actions { display: flex; gap: .6rem; align-items: center; }
    .message { margin: .8rem 0 0; color: #b42318; font-weight: 700; }
    button { border: 1px solid transparent; border-radius: .55rem; padding: .55rem .9rem; cursor: pointer; background: #0f6f83; color: #fff; font-weight: 800; }
    button.secondary { background: #fff; color: #111827; border-color: #111827; }
    button:disabled { opacity: .6; cursor: not-allowed; }
    .editor { margin-top: 1rem; background: #f8fcfd; border: 1px solid #d8e7ee; border-radius: .8rem; padding: .8rem; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: .5rem; margin-bottom: .6rem; }
    .grid textarea { grid-column: 1 / span 2; min-height: 110px; }
    textarea, input, select { width: 100%; border: 1px solid #bcd1da; border-radius: .45rem; padding: .42rem; }
    .default-check { display: inline-flex; align-items: center; gap: .5rem; color: #1f4954; font-weight: 800; margin-bottom: .6rem; }
    .actions { display: flex; gap: .6rem; flex-wrap: wrap; justify-content: flex-end; }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } .grid textarea { grid-column: auto; } }
  `
})
export class AdminUserAddressFormPageComponent implements OnInit {
  private readonly maxAddressToast = '3 address want to add delete the one address';
  readonly busy = signal(false);
  readonly message = signal('');
  readonly countries = signal<AddressCountry[]>([]);
  readonly states = signal<AddressState[]>([]);
  readonly isDraftMode = signal(false);
  readonly mode = signal<'add' | 'edit'>('add');

  private routeUserId = 'new';
  private userId = '';
  private addressId: number | null = null;
  private returnUrl = '/admin?tab=users';

  form: AddressForm = {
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
    private readonly drafts: AdminUserAddressDraftService,
    private readonly toast: ToastService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const returnUrlFromQuery = this.route.snapshot.queryParamMap.get('returnUrl');

    const id = this.route.snapshot.paramMap.get('id') ?? 'new';
    this.routeUserId = id;
    const draftMode = id === 'new' || !id;
    this.isDraftMode.set(draftMode);
    this.userId = id === 'new' ? '' : id;
    this.returnUrl = returnUrlFromQuery || (draftMode ? '/admin/users/new' : `/admin/users/${id}`);

    const path = this.route.snapshot.routeConfig?.path ?? '';
    this.mode.set(path.endsWith('/edit') ? 'edit' : 'add');

    const addressId = this.route.snapshot.paramMap.get('addressId');
    this.addressId = addressId ? Number(addressId) : null;

    this.loadCountries();

    if (this.mode() === 'add') {
      this.guardMaxCountThenInit();
      return;
    }

    if (!this.addressId || Number.isNaN(this.addressId)) {
      this.message.set('Invalid address id.');
      return;
    }
    this.loadForEdit(this.addressId);
  }

  goBack(): void {
    void this.router.navigateByUrl(this.returnUrl);
  }

  onCountryChange(countryId: number): void {
    this.form.stateId = 0;
    if (!countryId) {
      this.states.set([]);
      return;
    }
    this.loadStates(countryId);
  }

  save(): void {
    if (
      !this.form.addressLine.trim() ||
      !this.form.area.trim() ||
      !this.form.landmark.trim() ||
      !this.form.pincode.trim() ||
      this.form.countryId <= 0 ||
      this.form.stateId <= 0
    ) {
      this.message.set('Address, area, landmark, country, state and pincode are required.');
      return;
    }

    if (this.isDraftMode()) {
      this.saveDraft();
      return;
    }

    this.saveLive();
  }

  private guardMaxCountThenInit(): void {
    if (this.isDraftMode()) {
      if (this.drafts.items().length >= 3) {
        this.toast.show(this.maxAddressToast);
        this.goBack();
        return;
      }
      return;
    }

    this.api.getUserAddresses(this.userId).subscribe({
      next: (addresses) => {
        if (addresses.length >= 3) {
          this.toast.show(this.maxAddressToast);
          this.goBack();
        }
      },
      error: () => {
        // ignore - API will enforce on save
      }
    });
  }

  private loadForEdit(addressId: number): void {
    if (this.isDraftMode()) {
      const addr = this.drafts.items().find((x) => x.id === addressId);
      if (!addr) {
        this.message.set('Address not found.');
        return;
      }
      this.fillFromDraft(addr);
      this.loadStates(addr.countryId);
      return;
    }

    this.busy.set(true);
    this.api.getUserAddresses(this.userId).subscribe({
      next: (addresses) => {
        this.busy.set(false);
        const addr = addresses.find((x) => x.id === addressId);
        if (!addr) {
          this.message.set('Address not found.');
          return;
        }
        this.fillFromLive(addr);
        this.loadStates(addr.countryId);
      },
      error: () => {
        this.busy.set(false);
        this.message.set('Unable to load address.');
      }
    });
  }

  private fillFromDraft(addr: DraftUserAddress): void {
    this.form = {
      addressLine: addr.addressLine,
      area: addr.area,
      landmark: addr.landmark,
      countryId: addr.countryId,
      stateId: addr.stateId,
      pincode: addr.pincode,
      isDefault: addr.isDefault
    };
  }

  private fillFromLive(addr: UserAddress): void {
    this.form = {
      addressLine: addr.addressLine,
      area: addr.area,
      landmark: addr.landmark,
      countryId: addr.countryId,
      stateId: addr.stateId,
      pincode: addr.pincode,
      isDefault: addr.isDefault
    };
  }

  private saveDraft(): void {
    const countryName = this.countries().find((c) => c.id === this.form.countryId)?.name ?? '';
    const stateName = this.states().find((s) => s.id === this.form.stateId)?.name ?? '';
    if (!countryName || !stateName) {
      this.message.set('Please select valid country and state.');
      return;
    }

    const payload: Omit<DraftUserAddress, 'id'> = {
      addressLine: this.form.addressLine.trim(),
      area: this.form.area.trim(),
      landmark: this.form.landmark.trim(),
      countryId: this.form.countryId,
      countryName,
      stateId: this.form.stateId,
      stateName,
      pincode: this.form.pincode.trim(),
      isDefault: this.form.isDefault
    };

    if (this.mode() === 'edit') {
      const id = this.addressId;
      if (typeof id !== 'number') {
        return;
      }
      this.drafts.update(id, payload);
      this.toast.show('Address updated.');
    } else {
      if (this.drafts.items().length >= 3) {
        this.toast.show(this.maxAddressToast);
        this.message.set(this.maxAddressToast);
        return;
      }
      this.drafts.add(payload);
      this.toast.show('Address added.');
    }

    this.goBack();
  }

  private saveLive(): void {
    this.busy.set(true);
    this.message.set('');

    const payload = {
      addressLine: this.form.addressLine,
      area: this.form.area,
      landmark: this.form.landmark,
      countryId: this.form.countryId,
      stateId: this.form.stateId,
      pincode: this.form.pincode,
      isDefault: this.form.isDefault
    };

    const request$ =
      this.mode() === 'edit' && typeof this.addressId === 'number'
        ? this.api.updateUserAddress(this.userId, this.addressId, payload)
        : this.api.createUserAddress(this.userId, payload);

    request$.subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.show(this.mode() === 'edit' ? 'Address updated successfully.' : 'Address added successfully.');
        this.goBack();
      },
      error: (err) => {
        this.busy.set(false);
        const apiMessage = this.getErrorMessage(err);
        if (this.mode() === 'add' && apiMessage === this.maxAddressToast) {
          this.toast.show(this.maxAddressToast);
          this.message.set(this.maxAddressToast);
          return;
        }
        this.message.set(apiMessage || (this.mode() === 'edit' ? 'Unable to update address.' : 'Unable to add address.'));
      }
    });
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
