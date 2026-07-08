import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { GroupItem, Subscription, UserAddress } from '../core/models';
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

      <section class="delete-zone">
        <div class="delete-head">
          <div>
            <h3>Deactivate or delete account</h3>
            <p>Choose whether to take a temporary break or schedule permanent deletion.</p>
          </div>
          @if (!deletePanelOpen) {
            <button type="button" class="delete-open" (click)="openDeletePanel()">Account options</button>
          }
        </div>

        @if (deletePanelOpen) {
          <div class="delete-flow">
            <div class="delete-step">
              <span>1</span>
              <strong>Deactivating or deleting your account</strong>
            </div>
            <div class="account-choice-list">
              <label class="account-choice" [class.selected]="accountAction === 'deactivate'">
                <input type="radio" name="accountAction" value="deactivate" [(ngModel)]="accountAction" />
                <span>
                  <strong>Deactivate account</strong>
                  <small>Deactivating your account is temporary. Your profile and app access will be hidden until you log in again.</small>
                </span>
              </label>
              <label class="account-choice" [class.selected]="accountAction === 'delete'">
                <input type="radio" name="accountAction" value="delete" [(ngModel)]="accountAction" />
                <span>
                  <strong>Delete account</strong>
                  <small>Deleting your account is permanent. Your account is scheduled for deletion after the 1-month recovery period.</small>
                </span>
              </label>
            </div>

            @if (accountAction === 'delete') {
              <div class="schedule-box">
                <strong>Your account is scheduled for permanent deletion.</strong>
                <p>Prista Tech will start deleting your account in 1 month.</p>
                <p>{{ deletionWindowLabel() }}</p>
                <p>To cancel the deletion and keep your content, log in before {{ scheduledDeletionDateLabel() }}.</p>
              </div>
            }

            <div class="delete-step">
              <span>2</span>
              <strong>Why are you deleting your account?</strong>
            </div>
            <select name="deleteReason" [(ngModel)]="deleteReason">
              <option value="">Select a reason</option>
              @for (reason of deleteReasons; track reason) {
                <option [value]="reason">{{ reason }}</option>
              }
            </select>

            <div class="warning-box">
              <strong>{{ accountAction === 'delete' ? 'Before you delete' : 'Before you deactivate' }}</strong>
              @if (accountAction === 'delete') {
                <p>Your profile, sign-in access, app openings, saved addresses, notifications, groups access, and account settings will no longer be available after deletion.</p>
                <p>You may want to delete or cancel your subscription plans before deleting your account.</p>
                <p>Your account will be scheduled for deletion after 1 month. If you log in within 1 month, deletion is cancelled and your account stays active. If you do not log in during that time, the account will be deleted.</p>
              } @else {
                <p>Your profile, app openings, notifications, groups access, and account settings will be unavailable while your account is deactivated.</p>
                <p>Your subscription plans are not deleted by deactivation. You can log in again any time to reactivate your account.</p>
              }
            </div>

            <div class="delete-step">
              <span>3</span>
              <strong>Confirm subscription licenses and groups</strong>
            </div>
            @if (deleteImpactLoading()) {
              <div class="impact-box">
                <p>Checking your subscription licenses and created groups...</p>
              </div>
            } @else {
              <div class="impact-box">
                @if (activeSubscriptions().length > 0) {
                  <div class="impact-section">
                    <strong>Subscription licenses</strong>
                    <p>You have {{ activeSubscriptions().length }} active purchased subscription license{{ activeSubscriptions().length === 1 ? '' : 's' }}.</p>
                    <ul>
                      @for (subscription of activeSubscriptions().slice(0, 3); track subscription.subscriptionId) {
                        <li>{{ subscription.productTitle || 'Subscription' }} - {{ subscription.noOfLicenses }} license{{ subscription.noOfLicenses === 1 ? '' : 's' }}</li>
                      }
                    </ul>
                    @if (activeSubscriptions().length > 3) {
                      <p>+ {{ activeSubscriptions().length - 3 }} more subscription{{ activeSubscriptions().length - 3 === 1 ? '' : 's' }}</p>
                    }
                    <label class="impact-confirm">
                      <input type="checkbox" name="confirmSubscriptionImpact" [(ngModel)]="confirmSubscriptionImpact" />
                      <span>I understand my purchased subscription licenses may be unavailable while this account is {{ accountAction === 'delete' ? 'scheduled for deletion' : 'deactivated' }}.</span>
                    </label>
                  </div>
                } @else {
                  <p>No active purchased subscription licenses were found for this account.</p>
                }

                @if (createdGroups().length > 0) {
                  <div class="impact-section">
                    <strong>Created groups</strong>
                    <p>You created {{ createdGroups().length }} active group{{ createdGroups().length === 1 ? '' : 's' }}.</p>
                    <ul>
                      @for (group of createdGroups().slice(0, 3); track group.groupId) {
                        <li>{{ group.name }}</li>
                      }
                    </ul>
                    @if (createdGroups().length > 3) {
                      <p>+ {{ createdGroups().length - 3 }} more group{{ createdGroups().length - 3 === 1 ? '' : 's' }}</p>
                    }
                    <label class="impact-confirm">
                      <input type="checkbox" name="confirmGroupImpact" [(ngModel)]="confirmGroupImpact" />
                      <span>I understand groups I created may be unavailable or affected when this account is {{ accountAction === 'delete' ? 'scheduled for deletion' : 'deactivated' }}.</span>
                    </label>
                  </div>
                } @else {
                  <p>No active groups created by this account were found.</p>
                }
              </div>
            }

            <div class="delete-step">
              <span>4</span>
              <strong>Confirm your identity</strong>
            </div>
            <label>Current password</label>
            <input
              type="password"
              name="deletePassword"
              autocomplete="current-password"
              [(ngModel)]="deletePassword"
              placeholder="Enter your current password" />

            <div class="delete-step">
              <span>5</span>
              <strong>Type {{ confirmationWord() }} to confirm</strong>
            </div>
            <input
              name="deleteConfirmation"
              [(ngModel)]="deleteConfirmation"
              [placeholder]="confirmationWord()" />

            @if (deleteError) {
              <p class="delete-error">{{ deleteError }}</p>
            }

            <div class="delete-actions">
              <button type="button" class="cancel-delete" (click)="closeDeletePanel()" [disabled]="deleteLoading()">Cancel</button>
              <button type="button" class="confirm-delete" (click)="deleteAccount()" [disabled]="deleteLoading()">
                {{ deleteLoading() ? actionLoadingLabel() : actionButtonLabel() }}
              </button>
            </div>
          </div>
        }
      </section>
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
    .delete-zone {
      margin-top: 1rem;
      border-top: 1px solid #f0caca;
      padding-top: .9rem;
      display: grid;
      gap: .75rem;
    }
    .delete-head {
      display: flex;
      justify-content: space-between;
      gap: .75rem;
      align-items: flex-start;
    }
    .delete-head h3 { margin: 0; color: #991b1b; }
    .delete-head p { margin: .15rem 0 0; color: #6b7280; font-size: .9rem; }
    .delete-open,
    .confirm-delete {
      border-color: #dc2626;
      color: #dc2626;
      background: #fff;
      white-space: nowrap;
    }
    .delete-open:hover,
    .confirm-delete:hover {
      background: #dc2626;
      color: #fff;
    }
    .delete-flow {
      display: grid;
      gap: .65rem;
      border: 1px solid #fecaca;
      border-radius: .75rem;
      background: #fff7f7;
      padding: .85rem;
    }
    .delete-step {
      display: flex;
      align-items: center;
      gap: .5rem;
      color: #7f1d1d;
    }
    .delete-step span {
      width: 1.45rem;
      height: 1.45rem;
      border-radius: 999px;
      background: #fee2e2;
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: .85rem;
    }
    .account-choice-list {
      display: grid;
      gap: .55rem;
    }
    .account-choice {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: center;
      gap: .75rem;
      border: 1px solid #e5bcbc;
      border-radius: .6rem;
      background: #fff;
      padding: .65rem .75rem;
      color: #173e4a;
      cursor: pointer;
      font-weight: 500;
    }
    .account-choice.selected {
      border-color: #dc2626;
      box-shadow: 0 0 0 2px rgba(220, 38, 38, .08);
    }
    .account-choice input {
      grid-column: 2;
      grid-row: 1;
      width: 18px;
      height: 18px;
      accent-color: #2563eb;
    }
    .account-choice span {
      grid-column: 1;
      display: grid;
      gap: .2rem;
    }
    .account-choice strong {
      color: #7f1d1d;
    }
    .account-choice small {
      color: #4b5563;
      line-height: 1.35;
    }
    .schedule-box {
      border: 1px solid #bfdbfe;
      border-radius: .6rem;
      background: #eff6ff;
      padding: .7rem;
      color: #1e3a8a;
    }
    .schedule-box p {
      margin: .25rem 0 0;
      color: #1f2937;
      line-height: 1.4;
    }
    select {
      border: 1px solid #bcd1da;
      border-radius: .55rem;
      padding: .5rem;
      background: #fff;
      color: #173e4a;
    }
    .warning-box {
      border: 1px solid #fecaca;
      border-radius: .6rem;
      background: #fff;
      padding: .65rem;
      color: #7f1d1d;
    }
    .warning-box p { margin: .25rem 0 0; color: #4b5563; line-height: 1.4; }
    .impact-box {
      border: 1px solid #facc15;
      border-radius: .6rem;
      background: #fffbeb;
      padding: .65rem;
      color: #713f12;
      display: grid;
      gap: .65rem;
    }
    .impact-box p { margin: 0; color: #4b5563; line-height: 1.4; }
    .impact-section {
      display: grid;
      gap: .35rem;
    }
    .impact-section strong { color: #713f12; }
    .impact-section ul {
      margin: 0;
      padding-left: 1.1rem;
      color: #4b5563;
    }
    .impact-confirm {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: .5rem;
      align-items: start;
      border: 1px solid #fde68a;
      border-radius: .5rem;
      background: #fff;
      padding: .55rem;
      color: #374151;
      font-weight: 600;
    }
    .impact-confirm input {
      margin-top: .15rem;
      width: 18px;
      height: 18px;
      accent-color: #dc2626;
    }
    .delete-actions {
      display: flex;
      justify-content: flex-end;
      gap: .6rem;
      flex-wrap: wrap;
    }
    .cancel-delete {
      border-color: #9ca3af;
      color: #374151;
    }
    .cancel-delete:hover {
      background: #374151;
      color: #fff;
    }
    .delete-error {
      margin: 0;
      color: #b91c1c;
      font-weight: 700;
    }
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
  readonly deleteLoading = signal(false);
  readonly deleteImpactLoading = signal(false);
  readonly activeSubscriptions = signal<Subscription[]>([]);
  readonly createdGroups = signal<GroupItem[]>([]);
  fullName = '';
  profileImageDataUrl = '';
  deletePanelOpen = false;
  accountAction: 'delete' | 'deactivate' = 'delete';
  deleteReason = '';
  deletePassword = '';
  deleteConfirmation = '';
  deleteError = '';
  confirmSubscriptionImpact = false;
  confirmGroupImpact = false;
  readonly deleteReasons = [
    'I created another account',
    'I am concerned about privacy',
    'I do not use Prista Tech anymore',
    'I receive too many notifications',
    'I want to remove my data',
    'Something else'
  ];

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

  openDeletePanel(): void {
    this.deletePanelOpen = true;
    this.deleteError = '';
    this.confirmSubscriptionImpact = false;
    this.confirmGroupImpact = false;
    this.loadAccountImpact();
  }

  closeDeletePanel(): void {
    if (this.deleteLoading()) {
      return;
    }
    this.deletePanelOpen = false;
    this.accountAction = 'delete';
    this.deleteReason = '';
    this.deletePassword = '';
    this.deleteConfirmation = '';
    this.deleteError = '';
    this.confirmSubscriptionImpact = false;
    this.confirmGroupImpact = false;
  }

  deleteAccount(): void {
    this.deleteError = '';
    if (this.deleteImpactLoading()) {
      this.deleteError = 'Please wait while subscription licenses and created groups are checked.';
      return;
    }
    if (!this.deleteReason) {
      this.deleteError = 'Please select a reason.';
      return;
    }
    if (this.activeSubscriptions().length > 0 && !this.confirmSubscriptionImpact) {
      this.deleteError = 'Please confirm the subscription license impact.';
      return;
    }
    if (this.createdGroups().length > 0 && !this.confirmGroupImpact) {
      this.deleteError = 'Please confirm the created group impact.';
      return;
    }
    if (!this.deletePassword.trim()) {
      this.deleteError = 'Please enter your current password.';
      return;
    }
    if (this.deleteConfirmation.trim() !== this.confirmationWord()) {
      this.deleteError = `Type ${this.confirmationWord()} to confirm.`;
      return;
    }

    this.deleteLoading.set(true);
    this.api.deleteMyAccount({
      action: this.accountAction,
      reason: this.deleteReason,
      currentPassword: this.deletePassword,
      confirmation: this.deleteConfirmation.trim(),
      acknowledgeActiveSubscriptions: this.activeSubscriptions().length === 0 || this.confirmSubscriptionImpact,
      acknowledgeCreatedGroups: this.createdGroups().length === 0 || this.confirmGroupImpact
    }).subscribe({
      next: () => {
        this.deleteLoading.set(false);
        this.auth.logout();
        this.toast.show(this.accountAction === 'delete'
          ? 'Account deletion scheduled. Log in within 1 month to keep your account.'
          : 'Account deactivated. Log in again to reactivate your account.');
        void this.router.navigateByUrl('/');
      },
      error: (err) => {
        this.deleteLoading.set(false);
        const apiMessage = typeof err?.error === 'string'
          ? err.error
          : (err?.error?.message || err?.error?.title || '');
        this.deleteError = apiMessage || 'Unable to delete account.';
      }
    });
  }

  confirmationWord(): 'DELETE' | 'DEACTIVATE' {
    return this.accountAction === 'delete' ? 'DELETE' : 'DEACTIVATE';
  }

  actionButtonLabel(): string {
    return this.accountAction === 'delete' ? 'Delete my account' : 'Deactivate my account';
  }

  actionLoadingLabel(): string {
    return this.accountAction === 'delete' ? 'Scheduling...' : 'Deactivating...';
  }

  deletionWindowLabel(): string {
    return `${this.formatUiDate(this.today())} to ${this.scheduledDeletionDateLabel()}`;
  }

  scheduledDeletionDateLabel(): string {
    return this.formatUiDate(this.oneMonthFrom(this.today()));
  }

  private today(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  private oneMonthFrom(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth() + 1, date.getDate());
  }

  private formatUiDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}.${month}.${date.getFullYear()}`;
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

  private loadAccountImpact(): void {
    const currentUserId = Number(this.auth.currentUserId() || 0);
    this.deleteImpactLoading.set(true);
    forkJoin({
      subscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of([] as Subscription[]))),
      groups: this.api.getGroups(true).pipe(catchError(() => of([] as GroupItem[])))
    }).subscribe({
      next: ({ subscriptions, groups }) => {
        this.deleteImpactLoading.set(false);
        const now = Date.now();
        this.activeSubscriptions.set((subscriptions ?? []).filter((subscription) => this.isActiveSubscription(subscription, now)));
        this.createdGroups.set((groups ?? []).filter((group) =>
          group.isActive !== false &&
          currentUserId > 0 &&
          Number(group.createdByUserId || 0) === currentUserId
        ));
      },
      error: () => {
        this.deleteImpactLoading.set(false);
        this.activeSubscriptions.set([]);
        this.createdGroups.set([]);
        this.toast.show('Unable to check subscription licenses and groups.');
      }
    });
  }

  private isActiveSubscription(subscription: Subscription, nowMs: number): boolean {
    if (!subscription || subscription.isActive === false || subscription.isExpired) {
      return false;
    }

    const expiryMs = Date.parse(subscription.expiredOn || '');
    return !Number.isFinite(expiryMs) || expiryMs >= nowMs;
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
