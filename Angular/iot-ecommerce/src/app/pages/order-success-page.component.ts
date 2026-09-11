import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { appConfigValues } from '../core/config';
import { toImageDataUrl } from '../core/image-data-url';
import { InvoiceService } from '../core/invoice.service';
import { Order, Product, UserAddress } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-order-success-page',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, FormsModule],
  template: `
    <section class="success-shell">
      <h2>Order Successful</h2>
      <p class="subtitle">Your payment was completed successfully.</p>

      <div class="meta-row">
        @if (orderId()) {
          <p><strong>Order ID:</strong> #{{ orderId() }}</p>
        }
        @if (order()?.totalAmount || total() > 0) {
          <p><strong>Amount Paid:</strong> {{ finalTotal() | currency: 'INR' }}</p>
        }
      </div>

      @if (loading()) {
        <p class="state-note">Loading order details...</p>
      } @else if (message()) {
        <p class="state-note error">{{ message() }}</p>
      }

      @if (order()) {
        <div class="section-stack">
          <article class="summary-card">
            <div class="card-head">
              <h3>Shipping Address Details</h3>
            </div>
            <p>{{ order()!.shippingAddress || 'No shipping address available.' }}</p>
            @if (!addressEditOpen()) {
              <div class="edit-address-row">
                <button
                  type="button"
                  class="btn-outline icon-edit"
                  (click)="openAddressEdit()"
                  title="Edit shipping address"
                  aria-label="Edit shipping address">
                  &#9998;
                </button>
              </div>
            }

            @if (addressEditOpen()) {
              <div class="address-edit">
                <label for="shippingAddressSelect">Select shipping address</label>
                <select
                  id="shippingAddressSelect"
                  [ngModel]="selectedAddressId()"
                  (ngModelChange)="selectedAddressId.set($event)"
                  [disabled]="addressUpdating()">
                  <option [ngValue]="null">Select address</option>
                  @for (address of addresses(); track address.id) {
                    <option [ngValue]="address.id">{{ formatAddress(address) }}</option>
                  }
                </select>
                <div class="inline-actions">
                  <button type="button" class="btn-primary" (click)="updateShippingAddress()" [disabled]="addressUpdating()">
                    {{ addressUpdating() ? 'Updating...' : 'Update Address' }}
                  </button>
                  <button type="button" class="btn-outline" (click)="closeAddressEdit()" [disabled]="addressUpdating()">
                    Cancel
                  </button>
                  <button
                    type="button"
                    routerLink="/shipping-address"
                    [queryParams]="{ returnUrl: successReturnUrl() }"
                    class="btn-outline">
                    Manage Addresses
                  </button>
                </div>
              </div>
            }
            @if (addressMessage()) {
              <p class="state-note" [class.error]="addressMessageType() === 'error'">{{ addressMessage() }}</p>
            }
          </article>

          <article class="summary-card">
            <h3>Product Details</h3>
            <div class="items-wrap">
              @for (item of order()!.items; track item.id) {
                <div class="item-row">
                  <img class="item-thumb" [src]="productImage(item.productId)" [alt]="productTitle(item.productId)" />
                  <div class="item-main">
                    <a class="item-title" [routerLink]="['/products', item.productId]">
                      {{ productTitle(item.productId) }}
                    </a>
                    <div class="item-stats">
                      <span class="item-qty">Qty: {{ item.quantity }}</span>
                      <strong class="item-price">{{ item.quantity * item.unitPrice | currency: 'INR' }}</strong>
                    </div>
                  </div>
                </div>
              }
            </div>
          </article>

          <article class="summary-card totals-card">
            <h3>Order Table</h3>
            <table class="totals-table">
              <tr><th>Label</th><th>Value</th></tr>
              <tr>
                <td>Subtotal</td>
                <td>{{ subTotal() | currency: 'INR' }}</td>
              </tr>
              <tr>
                <td>Shipping Price</td>
                <td>{{ order()!.shippingPrice | currency: 'INR' }}</td>
              </tr>
              <tr>
                <td>GST</td>
                <td>{{ gstTotal() | currency: 'INR' }}</td>
              </tr>
              <tr>
                <td>Discount</td>
                <td>- {{ order()!.discountPrice | currency: 'INR' }}</td>
              </tr>
              <tr class="grand-row">
                <td><strong>Total Paid</strong></td>
                <td><strong>{{ finalTotal() | currency: 'INR' }}</strong></td>
              </tr>
            </table>
          </article>
        </div>
      }

      <div class="actions">
        @if (order()?.paymentStatus === 2) {
          <button type="button" class="btn-view invoice-action" [disabled]="invoiceBusy()" (click)="downloadInvoice()">
            <span class="material-symbols-outlined">download</span>{{ invoiceBusy() ? 'Preparing...' : 'Download Invoice' }}
          </button>
          <button type="button" class="btn-view invoice-action" (click)="printInvoice()">
            <span class="material-symbols-outlined">print</span>Print Invoice
          </button>
        }
        <button type="button" routerLink="/my-orders" class="btn-view">View My Orders</button>
        <button type="button" routerLink="/" class="btn-view">Continue Shopping</button>
      </div>
    </section>
  `,
  styles: `
    .success-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; width: 100%; max-width: none; box-sizing: border-box; }
    h2 { margin: .1rem 0 .4rem; color: #173e4a; }
    h3 { margin: 0; color: #173e4a; font-size: 1rem; }
    .subtitle { margin: 0 0 .55rem; color: #335966; }
    .meta-row { display: flex; flex-wrap: wrap; gap: .65rem 1.4rem; margin-bottom: .55rem; }
    p { margin: .35rem 0; color: #264954; }
    .state-note { margin: .4rem 0 0; color: #1f4852; }
    .state-note.error { color: #a11f1f; }
    .section-stack { display: grid; gap: .6rem; margin-top: .55rem; }
    .summary-card { border: 1px solid #d8e7ee; border-radius: .6rem; padding: .65rem; background: #fcfeff; }
    .card-head { display: flex; align-items: center; justify-content: space-between; gap: .6rem; flex-wrap: wrap; margin-bottom: .25rem; }
    .edit-address-row { display: flex; justify-content: flex-end; margin-top: .35rem; }
    .icon-edit { width: 2.4rem; min-width: 2.4rem; height: 2.4rem; padding: 0; font-size: 1rem; }
    .address-edit { margin-top: .55rem; display: grid; gap: .45rem; }
    .address-edit label { color: #335966; font-size: .86rem; font-weight: 600; }
    .address-edit select { border: 1px solid #bcd1da; border-radius: .45rem; padding: .45rem; }
    .inline-actions { display: flex; gap: .45rem; flex-wrap: wrap; }
    .btn-primary, .btn-outline {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: .45rem;
      padding: .4rem .7rem;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
    }
    .btn-primary { border: none; background: #0f7589; color: #fff; }
    .btn-primary:hover:not(:disabled) { background: #0c6171; }
    .btn-primary:disabled { opacity: .7; cursor: not-allowed; }
    .btn-outline { border: 1px solid #a8c3cf; background: #fff; color: #17414f; }
    .btn-outline:hover { background: #eef7fb; }
    .items-wrap { display: grid; gap: .45rem; margin-top: .45rem; }
    .item-row { display: flex; align-items: flex-start; gap: .55rem; border: 1px solid #e4eef2; border-radius: .55rem; padding: .45rem; background: #fff; }
    .item-thumb { width: 44px; height: 44px; object-fit: cover; border-radius: .4rem; border: 1px solid #d8e7ee; }
    .item-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: .25rem; }
    .item-row .item-title { color: #000; font-weight: 400; text-decoration: none; white-space: normal; overflow: visible; text-overflow: clip; max-width: 100%; font: inherit; text-align: left; cursor: default; overflow-wrap: anywhere; }
    .item-stats { display: flex; justify-content: flex-end; align-items: center; gap: .75rem; margin-left: auto; text-align: right; }
    .item-qty { margin: 0; font-size: .85rem; color: #5a7482; white-space: nowrap; }
    .item-price { white-space: nowrap; color: #143e4d; }
    .totals-table { width: 100%; border-collapse: collapse; margin-top: .35rem; }
    .totals-table th { text-align: left; padding: .35rem .15rem; color: #153f4d; }
    .totals-table td { padding: .35rem .15rem; color: #1f4852; }
    .totals-table tr + tr td { border-top: 1px solid #e4eef2; }
    .totals-table td:last-child { text-align: right; }
    .grand-row td { border-top: 1px solid #e4eef2; padding-top: .5rem; }
    .grand-row strong { color: #0f6f83; }
    .actions { display: flex; justify-content: flex-end; gap: .6rem; margin-top: 1rem; flex-wrap: wrap; width: 100%; }
    .btn-view {
      color: #ff0000;
      background-color: #ffffff;
      font-weight: 600;
      box-shadow: 0 5px 10px #4846461f;
      border: none;
      border-radius: 5px;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 170px;
      min-height: 50px;
      padding: 8px 12px;
      text-align: center;
      cursor: pointer;
      font: inherit;
    }
    .btn-view:hover {
      color: #ffffff;
      background-color: #ff0000;
    }
    .invoice-action { gap: .35rem; color: #17414f; border: 1px solid #a8c3cf; }
    .invoice-action .material-symbols-outlined { font-size: 18px; }
    .invoice-action:disabled { opacity: .65; cursor: wait; }
    @media (max-width: 767px) {
      .item-thumb { width: 54px; height: 54px; }
      .item-stats { gap: .55rem; }
      .btn-view { font-size: 0.85rem; width: 48%; min-height: 44px; padding: 8px 10px; }
      .actions { justify-content: space-between; flex-wrap: wrap; }
      .inline-actions { gap: .5rem; }
    }
  `
})
export class OrderSuccessPageComponent implements OnInit {
  readonly orderId = signal<number>(0);
  readonly total = signal<number>(0);
  readonly order = signal<Order | null>(null);
  readonly productsById = signal<Record<number, Product>>({});
  readonly addresses = signal<UserAddress[]>([]);
  readonly selectedAddressId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly message = signal('');
  readonly addressEditOpen = signal(false);
  readonly addressUpdating = signal(false);
  readonly addressMessage = signal('');
  readonly addressMessageType = signal<'success' | 'error'>('success');
  readonly invoiceBusy = signal(false);
  readonly placeholderImage = 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=60';

  readonly totalItems = computed(() =>
    (this.order()?.items ?? []).reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly subTotal = computed(() =>
    (this.order()?.items ?? []).reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  );

  readonly gstTotal = computed(() =>
    Math.max(0, Number(this.order()?.totalAmount || 0) - Number(this.order()?.subtotalAmount || 0)
      - Number(this.order()?.shippingPrice || 0) + Number(this.order()?.discountPrice || 0))
  );

  readonly finalTotal = computed(() => {
    const currentOrder = this.order();
    if (!currentOrder) {
      return this.total() || 0;
    }
    return Math.max(0, Number(currentOrder.totalAmount));
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly invoices: InvoiceService,
    private readonly toast: ToastService
  ) {
    const orderId = Number(this.route.snapshot.queryParamMap.get('orderId') || 0);
    const total = Number(this.route.snapshot.queryParamMap.get('total') || 0);
    this.orderId.set(Number.isFinite(orderId) ? orderId : 0);
    this.total.set(Number.isFinite(total) ? total : 0);
  }

  ngOnInit(): void {
    if (this.orderId() > 0) {
      this.loadOrder(this.orderId());
      this.loadProductsLookup();
      this.loadAddresses();
      this.api.sendOrderConfirmationEmail(this.orderId()).subscribe({
        next: (res) => {
          if (res.sent || res.reason === 'already_sent') {
            return;
          }
          this.toast.show(res.error || 'Order confirmation email was not sent.');
        },
        error: (err) => {
          // Helpful for debugging "email request failed" cases in the browser Network/Console.
          console.error('Order confirmation email request failed:', err);
          if (
            err instanceof HttpErrorResponse &&
            err.status === 0 &&
            typeof window !== 'undefined' &&
            window.location.protocol === 'https:' &&
            appConfigValues.apiBaseUrl.startsWith('http://')
          ) {
            this.toast.show('Email request blocked (HTTPS page calling HTTP API). Use HTTPS API base URL.');
            return;
          }
          if (err instanceof HttpErrorResponse) {
            const apiMessage =
              typeof err.error === 'string'
                ? err.error
                : typeof err.error?.message === 'string'
                  ? err.error.message
                  : '';
            this.toast.show(apiMessage || `Email request failed (${err.status || 'network'}).`);
            return;
          }
          this.toast.show('Email request failed.');
        }
      });
    }
  }

  productTitle(productId: number): string {
    return this.productsById()[productId]?.title || `Product #${productId}`;
  }

  productImage(productId: number): string {
    const product = this.productsById()[productId];
    const logo = product?.logoFileNameBase64?.trim();
    return toImageDataUrl(logo, this.placeholderImage);
  }

  async downloadInvoice(): Promise<void> {
    const currentOrder = this.order();
    if (!currentOrder || currentOrder.paymentStatus !== 2 || this.invoiceBusy()) return;
    this.invoiceBusy.set(true);
    try {
      await this.invoices.downloadInvoice(currentOrder, this.invoiceBuyer());
    } catch (error) {
      this.toast.show(this.invoiceError(error, 'Unable to download the invoice.'));
    } finally {
      this.invoiceBusy.set(false);
    }
  }

  printInvoice(): void {
    const currentOrder = this.order();
    if (!currentOrder || currentOrder.paymentStatus !== 2) return;
    try {
      this.invoices.printInvoice(currentOrder, this.invoiceBuyer());
    } catch (error) {
      this.toast.show(this.invoiceError(error, 'Unable to print the invoice.'));
    }
  }

  private invoiceBuyer() {
    return { name: this.auth.currentUser() || 'Customer', email: this.auth.currentUserEmail() || '' };
  }

  private invoiceError(error: unknown, fallback: string): string {
    return error instanceof Error && error.message ? error.message : fallback;
  }

  openAddressEdit(): void {
    this.addressMessage.set('');
    this.addressMessageType.set('success');
    if (!this.selectedAddressId()) {
      const defaultAddress = this.addresses().find((item) => item.isDefault);
      this.selectedAddressId.set(defaultAddress?.id ?? this.addresses()[0]?.id ?? null);
    }
    this.addressEditOpen.set(true);
  }

  closeAddressEdit(): void {
    this.addressEditOpen.set(false);
    this.addressMessage.set('');
  }

  updateShippingAddress(): void {
    const currentOrder = this.order();
    const addressId = this.selectedAddressId();
    if (!currentOrder || !addressId || this.addressUpdating()) {
      this.addressMessage.set('Please select a shipping address.');
      this.addressMessageType.set('error');
      return;
    }

    this.addressUpdating.set(true);
    this.addressMessage.set('');
    this.api.updateOrderShippingAddress(currentOrder.id, addressId).subscribe({
      next: (updatedOrder) => {
        this.order.set(updatedOrder);
        this.loadOrder(updatedOrder.id);
        this.addressUpdating.set(false);
        this.addressEditOpen.set(false);
        this.addressMessage.set('Shipping address updated successfully.');
        this.addressMessageType.set('success');
      },
      error: (error) => {
        const apiError = error?.error;
        const fallback = 'Unable to update shipping address.';
        const apiMessage = error?.status === 0
          ? 'Unable to connect to server. Please retry.'
          : typeof apiError === 'string'
              ? apiError
              : apiError?.message || apiError?.detail || apiError?.title || fallback;
        this.addressUpdating.set(false);
        this.addressMessage.set(apiMessage);
        this.addressMessageType.set('error');
      }
    });
  }

  formatAddress(address: UserAddress): string {
    return `${address.addressLine}, ${address.area}, ${address.landmark}, ${address.stateName}, ${address.countryName} - ${address.pincode}`;
  }

  successReturnUrl(): string {
    const finalTotal = this.order()?.totalAmount || this.total();
    return `/order-success?orderId=${this.orderId()}&total=${finalTotal}`;
  }

  private loadProductsLookup(): void {
    this.api.getProducts().subscribe({
      next: (products) => {
        const map: Record<number, Product> = {};
        for (const product of products ?? []) {
          map[product.productId] = product;
        }
        this.productsById.set(map);
      },
      error: () => {
        this.productsById.set({});
      }
    });
  }

  private loadAddresses(): void {
    this.api.getMyAddresses().subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);
        const defaultAddress = addresses.find((item) => item.isDefault);
        this.selectedAddressId.set(defaultAddress?.id ?? addresses[0]?.id ?? null);
      },
      error: () => {
        this.addresses.set([]);
      }
    });
  }

  private loadOrder(id: number): void {
    this.loading.set(true);
    this.api.getOrderById(id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
        this.message.set('');
      },
      error: () => {
        this.loading.set(false);
        this.message.set('Unable to load full order details.');
      }
    });
  }
}
