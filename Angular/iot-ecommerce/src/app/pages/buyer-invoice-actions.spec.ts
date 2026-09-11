import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { InvoiceService } from '../core/invoice.service';
import { Order } from '../core/models';
import { ToastService } from '../core/toast.service';
import { OrderDetailsPageComponent } from './order-details.page';
import { OrderSuccessPageComponent } from './order-success-page.component';

const paidOrder: Order = {
  id: 23,
  userId: '7',
  shippingAddress: '',
  subtotalAmount: 1000,
  shippingPrice: 0,
  discountPrice: 0,
  totalAmount: 1180,
  status: 2,
  paymentStatus: 2,
  createdAtUtc: '2026-09-10T10:00:00Z',
  updatedAtUtc: '2026-09-10T10:00:00Z',
  items: [{ id: 1, orderId: 23, productId: 9, productTitle: 'Cloud App', productKind: 'Software', quantity: 1, unitPrice: 1000, gstRate: 18, taxAmount: 180 }],
  shipments: []
};

const auth = { isAuthenticated: vi.fn(() => true), currentUser: vi.fn(() => 'Buyer'), currentUserEmail: vi.fn(() => 'buyer@example.com') };
const invoices = { downloadInvoice: vi.fn().mockResolvedValue(undefined), printInvoice: vi.fn(), exportExcel: vi.fn(), exportCsv: vi.fn() };

describe('buyer invoice actions', () => {
  it('shows PDF download and A4 print actions after a successful paid order', async () => {
    await TestBed.configureTestingModule({
      imports: [OrderSuccessPageComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
        { provide: ApiService, useValue: {} },
        { provide: AuthService, useValue: auth },
        { provide: InvoiceService, useValue: invoices },
        { provide: ToastService, useValue: { show: vi.fn() } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(OrderSuccessPageComponent);
    fixture.componentInstance.order.set(paidOrder);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Download Invoice');
    expect(text).toContain('Print Invoice');

    fixture.componentInstance.order.set({ ...paidOrder, paymentStatus: 1 });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Download Invoice');
  });

  it('shows actions on buyer order details and suppresses them in the admin view', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [OrderDetailsPageComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '23' }, queryParamMap: { get: () => null } } } },
        { provide: ApiService, useValue: { getOrderById: vi.fn(() => of(paidOrder)), getProducts: vi.fn(() => of([])) } },
        { provide: AuthService, useValue: auth },
        { provide: InvoiceService, useValue: invoices },
        { provide: ToastService, useValue: { show: vi.fn() } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(OrderDetailsPageComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Download Invoice');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Print Invoice');

    fixture.componentInstance.returnToAdmin.set(true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Download Invoice');
  });
});
