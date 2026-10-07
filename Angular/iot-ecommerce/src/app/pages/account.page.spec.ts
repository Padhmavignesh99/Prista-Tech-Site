import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { AccountContextService } from '../core/account-context.service';
import { AuthService } from '../core/auth.service';
import { Order, SoftwareApp, Subscription } from '../core/models';
import { AccountPageComponent } from './account.page';

describe('AccountPageComponent license menu visibility', () => {
  const auth = {
    isAuthenticated: signal(true),
    currentUserId: signal(42),
    logout: vi.fn()
  };
  const api = {
    getMySubscriptions: vi.fn(),
    getSoftwareApps: vi.fn(),
    getMyOrders: vi.fn()
  };
  const groupAccountActive = signal(false);
  const accountContext = { isGroupAccount: groupAccountActive };

  const softwareApps = [{ softwareAppId: 101 }] as SoftwareApp[];

  beforeEach(async () => {
    api.getMySubscriptions.mockReset().mockReturnValue(of([]));
    api.getSoftwareApps.mockReset().mockReturnValue(of(softwareApps));
    api.getMyOrders.mockReset().mockReturnValue(of([]));
    auth.logout.mockReset();
    auth.isAuthenticated.set(true);
    auth.currentUserId.set(42);
    groupAccountActive.set(false);

    await TestBed.configureTestingModule({
      imports: [AccountPageComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
        { provide: AccountContextService, useValue: accountContext },
        { provide: AuthService, useValue: auth }
      ]
    }).compileComponents();
  });

  it('hides both license menus before a plan is purchased', () => {
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Purchased Licenses');
    expect(fixture.nativeElement.textContent).not.toContain('Assign Licenses');
  });

  it('shows Purchased Licenses but not Assign Licenses for an individual plan', () => {
    api.getMySubscriptions.mockReturnValue(of([subscription('Individual Plan', 1)]));
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Purchased Licenses');
    expect(fixture.nativeElement.textContent).not.toContain('Assign Licenses');
  });

  it('shows both license menus for an active group plan', () => {
    api.getMySubscriptions.mockReturnValue(of([subscription('Group Plan', 10)]));
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Purchased Licenses');
    expect(fixture.nativeElement.textContent).toContain('Assign Licenses');
  });

  it('does not compare the subscription tenant-user id with the identity-user id', () => {
    api.getMySubscriptions.mockReturnValue(of([{ ...subscription('Individual Plan', 1), createdBy: 9001 }]));
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Purchased Licenses');
  });

  it('shows both license menus from a paid group software order when catalog data is delayed', () => {
    api.getSoftwareApps.mockReturnValue(of([]));
    api.getMyOrders.mockReturnValue(of([softwareOrder('Group Plan')]));
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Purchased Licenses');
    expect(fixture.nativeElement.textContent).toContain('Assign Licenses');
  });

  it('recognizes historical group purchases saved with the legacy Physical item kind', () => {
    api.getSoftwareApps.mockReturnValue(of([]));
    const legacyOrder = softwareOrder('Group Plan');
    legacyOrder.items[0].productKind = 'Physical';
    api.getMyOrders.mockReturnValue(of([legacyOrder]));
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Purchased Licenses');
    expect(fixture.nativeElement.textContent).toContain('Assign Licenses');
  });

  it('shows only Purchased Licenses from a paid individual software order', () => {
    api.getSoftwareApps.mockReturnValue(of([]));
    api.getMyOrders.mockReturnValue(of([softwareOrder('Individual Plan')]));
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.textContent).toContain('Purchased Licenses');
    expect(root.textContent).not.toContain('Assign Licenses');
    expect(root.querySelector<HTMLAnchorElement>('a[href="/account/license"]')).not.toBeNull();
    expect(root.querySelector<HTMLAnchorElement>('a[href="/account/user"]')).toBeNull();
  });

  it('renders both license routes for a purchased group plan', () => {
    api.getMySubscriptions.mockReturnValue(of([subscription('Group Plan', 10)]));
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector<HTMLAnchorElement>('a[href="/account/license"]')).not.toBeNull();
    expect(root.querySelector<HTMLAnchorElement>('a[href="/account/user"]')).not.toBeNull();
  });

  it('renders Assign Licenses as a standard tile like Purchased Licenses', () => {
    api.getMySubscriptions.mockReturnValue(of([subscription('Group Plan', 10)]));
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const purchasedTile = root.querySelector<HTMLAnchorElement>('a[href="/account/license"]');
    const assignTile = root.querySelector<HTMLAnchorElement>('a[href="/account/user"]');

    expect(purchasedTile?.classList.contains('account-tile')).toBe(true);
    expect(assignTile?.classList.contains('account-tile')).toBe(true);
    expect(assignTile?.classList.contains('featured')).toBe(false);
    expect(assignTile?.querySelector('.mobile-chevron')).not.toBeNull();
  });

  it('updates the rendered menus when purchase data arrives asynchronously', async () => {
    const subscriptions = new Subject<Subscription[]>();
    api.getMySubscriptions.mockReturnValue(subscriptions.asObservable());
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Purchased Licenses');
    expect(fixture.nativeElement.textContent).not.toContain('Assign Licenses');

    subscriptions.next([subscription('Group Plan', 10)]);
    subscriptions.complete();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Purchased Licenses');
    expect(fixture.nativeElement.textContent).toContain('Assign Licenses');
  });

  it('does not render hard-coded live-value badges in menu cards', () => {
    api.getMySubscriptions.mockReturnValue(of([subscription('Group Plan', 10)]));
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.tile-badge, .mobile-status')).toBeNull();
    expect(root.textContent).not.toContain('12 Active');
    expect(root.textContent).not.toContain('150 / 200 Used');
    expect(root.textContent).not.toContain('Seat Matrix');
  });

  it('omits the removed mobile account controls and bottom navigation', () => {
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.mobile-search')).toBeNull();
    expect(root.querySelector('.quick-tabs')).toBeNull();
    expect(root.querySelector('.mobile-section-heading')).toBeNull();
    expect(root.querySelector('.logout-button')).toBeNull();
    expect(root.querySelector('.account-mobile-nav')).toBeNull();
    expect(root.querySelector('[aria-label="Theme"]')).toBeNull();
  });

  it('shows My Apps, Groups, Chat, and Chat Brain when a group account is active', () => {
    groupAccountActive.set(true);
    api.getMySubscriptions.mockReturnValue(of([subscription('Group Plan', 10)]));
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const tiles = Array.from(root.querySelectorAll<HTMLAnchorElement>('.account-tile'));

    expect(tiles.map(tile => tile.textContent?.trim())).toEqual([
      expect.stringContaining('My Apps'),
      expect.stringContaining('Groups'),
      expect.stringContaining('Chat'),
      expect.stringContaining('Chat Brain')
    ]);
    expect(tiles.map(tile => tile.getAttribute('href'))).toEqual([
      '/my-apps?from=account',
      '/account/groups?from=account',
      '/chat?from=account',
      '/chat-brain'
    ]);
  });

  it('renders Chat Brain as a separate account menu with its related icon', () => {
    const fixture = TestBed.createComponent(AccountPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const tile = root.querySelector<HTMLAnchorElement>('a[href="/chat-brain"]');

    expect(tile).not.toBeNull();
    expect(tile?.textContent).toContain('Chat Brain');
    expect(tile?.querySelector('.material-symbols-outlined')?.textContent).toContain('neurology');
  });

  function subscription(planType: string, licenses: number): Subscription {
    return {
      subscriptionId: 1,
      tenantId: 1,
      productId: 101,
      productTitle: 'IoT Suite',
      productPlanId: 11,
      durationInMonths: 12,
      noOfLicenses: licenses,
      noOfLicensesAssigned: licenses,
      planType,
      startOn: '2026-09-01T00:00:00Z',
      expiredOn: '2027-09-01T00:00:00Z',
      isExpired: false,
      isActive: true,
      createdBy: 42
    };
  }

  function softwareOrder(planType: string): Order {
    return {
      id: 75,
      userId: '42',
      shippingAddress: 'Chennai',
      subtotalAmount: 1200,
      shippingPrice: 0,
      discountPrice: 0,
      totalAmount: 1200,
      status: 4,
      paymentStatus: 2,
      createdAtUtc: '2026-09-01T00:00:00Z',
      updatedAtUtc: '2026-09-02T00:00:00Z',
      items: [{
        id: 1,
        orderId: 75,
        productId: 101,
        planType,
        quantity: 5,
        unitPrice: 240,
        productTitle: 'IoT Suite',
        productKind: 'Software'
      }],
      shipments: []
    };
  }
});
