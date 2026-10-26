import { AfterViewInit, Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { GroupItem, Subscription, UserAddress } from '../core/models';
import { ToastService } from '../core/toast.service';
import { WorkspaceChatPhotoEditorComponent } from './workspace-chat/workspace-chat-photo-editor.component';

type ProfileSection = 'personal' | 'addresses' | 'danger';

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [FormsModule, RouterLink, WorkspaceChatPhotoEditorComponent],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.css'
})
export class ProfilePageComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly loading = signal(false);
  readonly email = signal('');
  readonly addresses = signal<UserAddress[]>([]);
  readonly selectedShippingAddressId = signal<number | null>(null);
  readonly deleteAccountLoading = signal(false);
  readonly deleteImpactLoading = signal(false);
  readonly activeSubscriptions = signal<Subscription[]>([]);
  readonly createdGroups = signal<GroupItem[]>([]);
  readonly initials = computed(() => this.nameInitials(this.fullName || this.auth.currentUser() || 'PV'));
  readonly activeSection = signal<ProfileSection>('personal');
  readonly profilePhotoSource = signal<string | null>(null);
  fullName = '';
  profileImageDataUrl = '';
  deleteAccountPassword = '';
  deleteAccountError = '';
  confirmSubscriptionImpact = false;
  confirmGroupImpact = false;
  showPassword = false;
  private profilePhotoSequence = 0;
  private profilePhotoReader?: FileReader;
  private scrollSpyFrame?: number;
  private readonly scheduleScrollSpyUpdate = () => {
    if (this.scrollSpyFrame !== undefined) return;
    this.scrollSpyFrame = window.requestAnimationFrame(() => {
      this.scrollSpyFrame = undefined;
      this.updateActiveSectionFromScroll();
    });
  };

  constructor(
    private readonly api: ApiService,
    readonly auth: AuthService,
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
    this.loadAccountImpact();
  }

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('scroll', this.scheduleScrollSpyUpdate, { passive: true });
    window.addEventListener('resize', this.scheduleScrollSpyUpdate, { passive: true });
    this.scheduleScrollSpyUpdate();
  }

  ngOnDestroy(): void {
    this.discardProfilePhotoAdjustment();
    if (typeof window === 'undefined') return;
    window.removeEventListener('scroll', this.scheduleScrollSpyUpdate);
    window.removeEventListener('resize', this.scheduleScrollSpyUpdate);
    if (this.scrollSpyFrame !== undefined) window.cancelAnimationFrame(this.scrollSpyFrame);
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0]; input.value = '';
    if (!file) return;
    this.discardProfilePhotoAdjustment();
    if (!['image/png', 'image/jpeg', 'image/svg+xml'].includes(file.type)) {
      this.toast.show('Select a PNG, JPG, or SVG profile image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.toast.show('Profile image must be 5 MB or smaller.');
      return;
    }
    const sequence = this.profilePhotoSequence;
    const reader = this.profilePhotoReader = new FileReader();
    reader.onload = () => {
      if (sequence !== this.profilePhotoSequence) return;
      this.profilePhotoReader = undefined;
      if (typeof reader.result === 'string') this.profilePhotoSource.set(reader.result);
    };
    reader.onerror = () => {
      if (sequence !== this.profilePhotoSequence) return;
      this.profilePhotoReader = undefined;
      this.toast.show('Unable to read this profile image. Choose another image.');
    };
    reader.readAsDataURL(file);
  }

  applyProfilePhotoCrop(dataUrl: string): void {
    if (!this.profilePhotoSource()) return;
    this.profileImageDataUrl = dataUrl;
    this.profilePhotoSource.set(null);
  }

  cancelProfilePhotoAdjustment(): void { this.discardProfilePhotoAdjustment(); }

  removeProfileImage(): void {
    this.discardProfilePhotoAdjustment();
    this.profileImageDataUrl = '';
  }

  save(): void {
    if (this.loading() || this.profilePhotoSource()) return;
    if (!this.fullName.trim()) {
      this.toast.show('Full name is required.');
      return;
    }
    this.loading.set(true);
    this.api.updateMyProfile({ fullName: this.fullName.trim(), profileImageDataUrl: this.profileImageDataUrl || undefined }).subscribe({
      next: () => {
        this.loading.set(false);
        this.auth.setCurrentUserName(this.fullName.trim());
        this.auth.setCurrentUserImage(this.profileImageDataUrl || '');
        this.toast.show('Profile updated.');
      },
      error: () => { this.loading.set(false); this.toast.show('Failed to update profile.'); }
    });
  }

  cancelChanges(): void { this.discardProfilePhotoAdjustment(); void this.router.navigateByUrl('/account'); }
  scrollToSection(event: Event, sectionId: ProfileSection): void {
    event.preventDefault();
    this.activeSection.set(sectionId);
    const section = document.getElementById(sectionId);
    if (!section) return;
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private updateActiveSectionFromScroll(): void {
    const sections: ProfileSection[] = ['personal', 'addresses', 'danger'];
    const elements = sections.map(section => document.getElementById(section));
    if (elements.some(element => !element)) return;

    const pageBottom = Math.ceil(window.scrollY + window.innerHeight);
    const documentBottom = document.documentElement.scrollHeight;
    if (window.scrollY > 0 && pageBottom >= documentBottom - 2) {
      this.activeSection.set('danger');
      return;
    }

    const activationLine = Math.min(240, Math.max(96, window.innerHeight * 0.24));
    let active: ProfileSection = 'personal';
    elements.forEach((element, index) => {
      if (element!.getBoundingClientRect().top <= activationLine) active = sections[index];
    });
    this.activeSection.set(active);
  }
  selectShippingAddress(addressId: number): void {
    this.selectedShippingAddressId.update(currentId => currentId === addressId ? null : addressId);
  }
  formatAddress(address: UserAddress): string {
    return [address.area, address.landmark, address.stateName, address.countryName]
      .filter(Boolean).join(', ') + (address.pincode ? ` - ${address.pincode}` : '');
  }

  async deleteAddress(address: UserAddress): Promise<void> {
    const shouldDelete = await this.confirm.confirm({ title: 'Delete address', message: 'Confirm to delete address?', confirmText: 'Yes', cancelText: 'No', destructive: true });
    if (!shouldDelete) return;
    this.api.deleteMyAddress(address.id).subscribe({
      next: () => {
        this.toast.show('Address deleted successfully.');
        this.loadAddresses(this.selectedShippingAddressId() === address.id ? null : this.selectedShippingAddressId());
      },
      error: () => this.toast.show('Unable to delete address.')
    });
  }
  async deleteAccount(): Promise<void> {
    this.deleteAccountError = '';
    if (this.deleteImpactLoading()) { this.deleteAccountError = 'Please wait while your groups and licenses are checked.'; return; }
    if (this.activeSubscriptions().length > 0 && !this.confirmSubscriptionImpact) { this.deleteAccountError = 'Please confirm the license impact before deleting your account.'; return; }
    if (this.createdGroups().length > 0 && !this.confirmGroupImpact) { this.deleteAccountError = 'Please confirm the group impact before deleting your account.'; return; }
    if (!this.deleteAccountPassword.trim()) { this.deleteAccountError = 'Please enter your current password.'; return; }
    const confirmed = await this.confirm.confirm({
      title: 'Delete account', message: 'This permanently removes your groups, memberships, plans, assigned licenses, and applications. Continue?',
      confirmText: 'Delete account', cancelText: 'Cancel', destructive: true
    });
    if (!confirmed) return;
    this.deleteAccountLoading.set(true);
    this.api.deleteMyAccount({
      action: 'delete', reason: 'Account deleted by user.', currentPassword: this.deleteAccountPassword, confirmation: 'DELETE',
      acknowledgeActiveSubscriptions: this.activeSubscriptions().length === 0 || this.confirmSubscriptionImpact,
      acknowledgeCreatedGroups: this.createdGroups().length === 0 || this.confirmGroupImpact
    }).subscribe({
      next: () => { this.deleteAccountLoading.set(false); this.auth.logout(); this.toast.show('Account deleted. You can register again later with the same email.'); void this.router.navigateByUrl('/'); },
      error: err => { this.deleteAccountLoading.set(false); this.deleteAccountError = typeof err?.error === 'string' ? err.error : (err?.error?.message || err?.error?.title || 'Unable to delete account.'); }
    });
  }

  profilePreviewSrc(): string {
    const trimmed = this.profileImageDataUrl.trim();
    if (!trimmed || trimmed.startsWith('data:image/')) return trimmed;
    return `data:${this.inferImageMimeFromBase64(trimmed)};base64,${trimmed}`;
  }

  private loadAccountImpact(): void {
    const currentUserId = Number(this.auth.currentUserId() || 0);
    this.deleteImpactLoading.set(true);
    forkJoin({
      subscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of([] as Subscription[]))),
      groups: this.api.getOrganizationGroups(true).pipe(catchError(() => of([] as GroupItem[])))
    }).subscribe({
      next: ({ subscriptions, groups }) => {
        const now = Date.now();
        this.activeSubscriptions.set((subscriptions ?? []).filter(item => this.isActiveSubscription(item, now)));
        this.createdGroups.set((groups ?? []).filter(group => group.isActive !== false && currentUserId > 0 && Number(group.createdByUserId || 0) === currentUserId));
        this.deleteImpactLoading.set(false);
      },
      error: () => { this.deleteImpactLoading.set(false); this.activeSubscriptions.set([]); this.createdGroups.set([]); }
    });
  }

  private isActiveSubscription(subscription: Subscription, nowMs: number): boolean {
    if (!subscription || subscription.isActive === false || subscription.isExpired) return false;
    const expiryMs = Date.parse(subscription.expiredOn || '');
    return !Number.isFinite(expiryMs) || expiryMs >= nowMs;
  }
  private loadAddresses(preferredAddressId: number | null = null): void {
    this.api.getMyAddresses().subscribe({
      next: addresses => {
        this.addresses.set(addresses);
        const defaultAddress = addresses.find(item => item.isDefault);
        const preferred = preferredAddressId ? addresses.find(item => item.id === preferredAddressId) : null;
        this.selectedShippingAddressId.set(preferred?.id ?? defaultAddress?.id ?? addresses[0]?.id ?? null);
      },
      error: () => this.toast.show('Unable to load shipping addresses.')
    });
  }
  private nameInitials(name: string): string {
    return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() || '').join('') || 'PV';
  }
  private discardProfilePhotoAdjustment(): void {
    ++this.profilePhotoSequence;
    this.profilePhotoReader?.abort();
    this.profilePhotoReader = undefined;
    this.profilePhotoSource.set(null);
  }
  private inferImageMimeFromBase64(base64: string): string {
    if (base64.startsWith('/9j/')) return 'image/jpeg';
    if (base64.startsWith('iVBORw0KGgo')) return 'image/png';
    if (base64.startsWith('R0lGOD')) return 'image/gif';
    if (base64.startsWith('UklGR')) return 'image/webp';
    if (base64.startsWith('Qk')) return 'image/bmp';
    return 'image/*';
  }
}
