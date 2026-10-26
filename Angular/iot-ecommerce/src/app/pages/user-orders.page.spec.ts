import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { InvoiceService } from '../core/invoice.service';
import { Order } from '../core/models';
import { ToastService } from '../core/toast.service';
import { UserOrdersPageComponent } from './user-orders.page';

function order(id: number, status: number, paymentStatus: number, totalAmount: number): Order {
  return {
    id,
    userId: '12',
    shippingAddress: 'Chennai',
    subtotalAmount: totalAmount,
    shippingPrice: 0,
    discountPrice: 0,
    totalAmount,
    status,
    paymentStatus,
    razorpayOrderId: `pay-${id}`,
    createdAtUtc: `2026-09-0${id}T10:00:00Z`,
    updatedAtUtc: `2026-09-0${id}T12:00:00Z`,
    items: [{
      id,
      orderId: id,
      productId: 100 + id,
      quantity: id,
      unitPrice: totalAmount / id,
      productTitle: `Live Product ${id}`,
      sku: `SKU-${id}`,
      productKind: id === 2 ? 'Software' : 'Physical',
      productLogoUrl: `/api/products/${100 + id}/logo`
    }],
    shipments: status >= 3 ? [{
      id,
      carrier: 'Blue Dart',
      trackingNumber: `TRACK-${id}`,
      status: status === 4 ? 'Delivered' : 'InTransit',
      dispatchedAtUtc: '2026-09-04T10:00:00Z',
      deliveredAtUtc: status === 4 ? '2026-09-05T10:00:00Z' : undefined,
      updatedAtUtc: '2026-09-05T10:00:00Z'
    }] : []
  };
}

function createComponent(): UserOrdersPageComponent {
  return new UserOrdersPageComponent(
    {} as never,
    {} as never,
    { addItem: vi.fn() } as never,
    {} as never,
    { show: vi.fn() } as never,
    { navigateByUrl: vi.fn() } as never
  );
}

describe('UserOrdersPageComponent live dashboard', () => {
  it('calculates the responsive summary values from loaded orders', () => {
    const component = createComponent();
    component.orders.set([
      order(1, 2, 2, 1000),
      order(2, 3, 2, 2500),
      order(3, 4, 2, 4000),
      order(4, 5, 4, 500)
    ]);

    expect(component.totalOrderCount()).toBe(4);
    expect(component.confirmedCount()).toBe(1);
    expect(component.inTransitCount()).toBe(1);
    expect(component.completedCount()).toBe(1);
    expect(component.activeCount()).toBe(2);
    expect(component.totalSpend()).toBe(7500);
  });

  it('filters live product metadata and paginates two order cards at a time', () => {
    const component = createComponent();
    component.orders.set([order(1, 2, 2, 1000), order(2, 3, 2, 2500), order(3, 4, 2, 4000)]);

    expect(component.totalPages()).toBe(2);
    expect(component.pagedOrders()).toHaveLength(2);

    component.setSearchText('SKU-2');
    expect(component.filteredOrders().map((item) => item.id)).toEqual([2]);
    expect(component.itemTitle(component.filteredOrders()[0].items[0])).toBe('Live Product 2');
    expect(component.itemCategory(component.filteredOrders()[0].items[0])).toBe('Software & Applications');
    expect(component.shipmentSummary(component.filteredOrders()[0])).toBe('Blue Dart · TRACK-2');
  });
});

describe('UserOrdersPageComponent responsive order-history UI', () => {
  it('renders the requested cards, buyer invoice actions, and account export menu', async () => {
    await TestBed.configureTestingModule({
      imports: [UserOrdersPageComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: { getMyOrders: vi.fn().mockReturnValue(of([order(1, 2, 2, 1000)])) } },
        { provide: AuthService, useValue: { isAuthenticated: vi.fn().mockReturnValue(true) } },
        { provide: CartService, useValue: { addItem: vi.fn() } },
        { provide: InvoiceService, useValue: { downloadInvoice: vi.fn(), printInvoice: vi.fn(), exportExcel: vi.fn(), exportCsv: vi.fn() } },
        { provide: ToastService, useValue: { show: vi.fn() } }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(UserOrdersPageComponent);
    const appShell = document.createElement('div');
    const contentShell = document.createElement('div');
    const pageContainer = document.createElement('div');
    appShell.className = 'app-shell';
    contentShell.className = 'content-shell';
    pageContainer.className = 'page-container';
    appShell.appendChild(contentShell);
    contentShell.appendChild(pageContainer);
    document.body.appendChild(appShell);
    pageContainer.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.breadcrumb')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Account / My Orders');
    expect(root.querySelectorAll('.summary-card')).toHaveLength(4);
    expect(root.querySelectorAll('.mobile-summary-card')).toHaveLength(3);
    expect(root.querySelectorAll('.order-card')).toHaveLength(1);
    expect(root.textContent).not.toContain('Export Report');
    expect(root.textContent).not.toContain('Bulk Invoices');
    expect(root.textContent).toContain('Total Invoices');
    expect(root.textContent).toContain('Download Invoice');
    expect(root.textContent).toContain('Print Invoice');
    expect(root.querySelector('.mobile-status-tabs')).toBeNull();

    root.querySelector<HTMLButtonElement>('.total-invoices-trigger')!.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Download Excel (.xlsx)');
    expect(root.textContent).toContain('Download CSV (.csv)');

    const filterToggle = root.querySelector<HTMLButtonElement>('.mobile-filter-toggle')!;
    expect(filterToggle).not.toBeNull();
    filterToggle.click();
    fixture.detectChanges();
    expect(root.querySelector('.mobile-filter-modal')).not.toBeNull();
    expect(root.querySelectorAll('.mobile-filter-fields select')).toHaveLength(3);

    fixture.componentInstance.setMobileStatusDraft(2);
    fixture.componentInstance.setMobilePaymentDraft(2);
    fixture.componentInstance.setMobileSortDraft('amount-desc');
    fixture.componentInstance.applyMobileFilters();
    fixture.detectChanges();
    expect(fixture.componentInstance.statusFilter()).toBe(2);
    expect(fixture.componentInstance.paymentFilter()).toBe(2);
    expect(fixture.componentInstance.sortBy()).toBe('amount-desc');
    expect(root.querySelector('.mobile-filter-modal')).toBeNull();

    const search = root.querySelector<HTMLElement>('.search-control')!;
    const searchInput = search.querySelector<HTMLInputElement>('input')!;
    expect(search).not.toBeNull();
    expect(searchInput).not.toBeNull();
    expect(getComputedStyle(search).borderTopWidth).toBe('1px');
    expect(getComputedStyle(searchInput).borderTopWidth).toBe('0px');
    expect(getComputedStyle(searchInput).boxShadow).toBe('none');

    for (const card of root.querySelectorAll<HTMLElement>('.summary-card')) {
      const style = getComputedStyle(card);
      expect(style.backgroundImage).toContain('linear-gradient');
      expect(style.boxShadow).not.toBe('none');
      expect(getComputedStyle(card.querySelector('strong')!).color).not.toBe(style.backgroundColor);
    }
    for (const card of root.querySelectorAll<HTMLElement>('.order-card')) {
      const style = getComputedStyle(card);
      expect(style.backgroundColor).toBe('rgb(255, 255, 255)');
      expect(style.boxShadow).not.toBe('none');
    }
    appShell.remove();
  });

  it('renders the complete responsive empty-order experience', async () => {
    await TestBed.configureTestingModule({
      imports: [UserOrdersPageComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: { getMyOrders: vi.fn().mockReturnValue(of([])) } },
        { provide: AuthService, useValue: { isAuthenticated: vi.fn().mockReturnValue(true) } },
        { provide: CartService, useValue: { addItem: vi.fn() } },
        { provide: InvoiceService, useValue: { downloadInvoice: vi.fn(), printInvoice: vi.fn(), exportExcel: vi.fn(), exportCsv: vi.fn() } },
        { provide: ToastService, useValue: { show: vi.fn() } }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(UserOrdersPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.orders-main')?.classList).toContain('empty-orders');
    expect(root.querySelector('.breadcrumb')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Account / Orders / My Orders');
    expect(root.querySelector('.empty-state-card')).not.toBeNull();
    expect(root.textContent).toContain('No Orders Placed Yet');
    expect(root.textContent).toContain('No Orders Yet');
    expect(root.textContent).toContain('Browse Catalog');
    expect(root.textContent).toContain('Explore Products & Catalog');
    expect(root.textContent).toContain('Popular Hardware Components');
    expect(root.textContent).toContain('Popular Categories');
    expect(root.textContent).toContain('Contact Procurement Support');
    expect(root.querySelectorAll<HTMLButtonElement>('.empty-header-actions button')).toHaveLength(2);
    expect(Array.from(root.querySelectorAll<HTMLButtonElement>('.empty-header-actions button')).every(button => button.disabled)).toBe(true);
  });
});
