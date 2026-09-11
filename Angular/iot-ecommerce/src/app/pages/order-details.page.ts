import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { toImageDataUrl } from '../core/image-data-url';
import { InvoiceService } from '../core/invoice.service';
import { Order, Product } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-order-details-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, FormsModule],
  template: `
    <section class="details-shell">
      <div class="head-row">
        <h2>Order Details</h2>
        <div class="head-actions">
          @if (!returnToAdmin() && order()?.paymentStatus === 2) {
            <button type="button" class="btn-invoice" [disabled]="invoiceBusy()" (click)="downloadInvoice()">
              <span class="material-symbols-outlined">download</span>{{ invoiceBusy() ? 'Preparing...' : 'Download Invoice' }}
            </button>
            <button type="button" class="btn-invoice" (click)="printInvoice()">
              <span class="material-symbols-outlined">print</span>Print Invoice
            </button>
          }
          @if (!returnToAdmin() && canCancelOrder()) {
            <button type="button" class="btn-cancel" [disabled]="cancelling()" (click)="openCancelDialog()">
              {{ cancelling() ? 'Cancelling...' : 'Cancel Order' }}
            </button>
          } @else if (!returnToAdmin() && canReturnOrder()) {
            <button type="button" class="btn-return" [disabled]="cancelling()" (click)="openReturnDialog()">
              {{ cancelling() ? 'Processing...' : 'Return Product' }}
            </button>
          }
          <button type="button" class="return-link btn-view" [routerLink]="returnLink" [queryParams]="returnQueryParams">
            Return to Orders
          </button>
        </div>
      </div>

      @if (loading()) {
        <p class="state-note">Loading order...</p>
      } @else if (message()) {
        <p class="state-note error">{{ message() }}</p>
      } @else if (order()) {
        <div class="meta-grid">
          <article class="meta-card">
            <p class="label">Order ID</p>
            <p class="value">#{{ order()!.id }}</p>
          </article>
          <article class="meta-card">
            <p class="label">Placed</p>
            <p class="value">{{ order()!.createdAtUtc | date: 'medium' }}</p>
          </article>
          <article class="meta-card">
            <p class="label">Status</p>
            <p class="value badge" [class]="'badge status-' + order()!.status">{{ statusLabel(order()!.status) }}</p>
          </article>
          <article class="meta-card">
            <p class="label">Payment</p>
            <p class="value badge" [class]="'badge payment-' + order()!.paymentStatus">{{ paymentLabel(order()!.paymentStatus) }}</p>
          </article>
        </div>

        <div class="details-body">
          <article class="summary-card shipping-card">
            <h3>Shipping</h3>
            <p>{{ order()!.shippingAddress }}</p>
          </article>

          <div class="items-and-totals">
            <div class="items-block">
              <h3>Items</h3>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr><th>Product</th><th>Qty</th><th>Plan</th><th>Unit Price</th><th>Subtotal</th></tr>
                  </thead>
                  <tbody>
                    @for (item of order()!.items; track item.id) {
                      <tr>
                        <td>
                          <div class="item-product">
                            <img class="item-thumb" [src]="productImage(item.productId)" [alt]="productTitle(item.productId)" />
                            <div class="item-meta">
                              <button
                                type="button"
                                class="item-title"
                                [routerLink]="['/products', item.productId]"
                                [queryParams]="returnToAdmin() ? { from: 'admin', tab: 'orders' } : undefined">
                                {{ productTitle(item.productId) }}
                              </button>
                              <div class="item-subrow mobile-only" aria-label="Quantity price and plan">
                                <span>Qty: {{ item.quantity }}</span>
                                <span>{{ item.planType || 'License Plan' }}</span>
                                <strong>{{ item.unitPrice * item.quantity | currency: 'INR' }}</strong>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td class="hide-mobile">{{ item.quantity }}</td>
                        <td class="hide-mobile">{{ item.planType || 'License Plan' }}</td>
                        <td class="hide-mobile">{{ item.unitPrice | currency: 'INR' }}</td>
                        <td class="hide-mobile">{{ item.unitPrice * item.quantity | currency: 'INR' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>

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
                  <td><strong>Total</strong></td>
                  <td><strong>{{ finalTotal() | currency: 'INR' }}</strong></td>
                </tr>
              </table>
            </article>
          </div>
        </div>
      }

      @if (cancelDialogOpen()) {
        <div class="dialog-overlay" (click)="closeCancelDialog()">
          <div class="dialog-card" (click)="$event.stopPropagation()">
            <h3>{{ actionType() === 'return' ? 'Return Order' : 'Cancel Order' }} #{{ order()?.id }}</h3>
            <p>Please enter {{ actionType() === 'return' ? 'return' : 'cancellation' }} reason:</p>
            <textarea
              [ngModel]="cancelReason()"
              (ngModelChange)="cancelReason.set(($event || '').toString())"
              placeholder="Change of plans"></textarea>
            <div class="dialog-actions">
              <button type="button" class="btn-no" (click)="closeCancelDialog()">No</button>
              <button type="button" class="btn-yes" (click)="cancelOrder()">
                {{ actionType() === 'return' ? 'Yes, Return' : 'Yes, Cancel' }}
              </button>
            </div>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .details-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; }
    .head-row { display: flex; align-items: center; justify-content: space-between; gap: .65rem; flex-wrap: wrap; margin-bottom: .7rem; }
    .head-actions { display: flex; align-items: center; gap: .45rem; flex-wrap: wrap; }
    .btn-invoice { display: inline-flex; align-items: center; justify-content: center; gap: .35rem; min-height: 40px; padding: .4rem .7rem; border: 1px solid #9fb8c2; border-radius: .45rem; background: #fff; color: #17414f; font-weight: 700; cursor: pointer; }
    .btn-invoice:hover:not(:disabled) { background: #eef7fb; }
    .btn-invoice:disabled { opacity: .65; cursor: wait; }
    .btn-invoice .material-symbols-outlined { font-size: 18px; }
    h2, h3 { margin: 0; color: #173e4a; }
    h3 { margin: .8rem 0 .5rem; }
    .return-link { text-decoration: none; }
    .btn-view {
      color: #ff0000;
      background-color: #ffffff;
      font-weight: 600;
      margin: 40px 0 0 0;
      padding: 5px;
      box-shadow: 0 5px 10px #4846461f;
      border: none;
      border-radius: 5px;
      width: 110px;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font: inherit;
    }
    .btn-view:hover {
      color: #ffffff;
      background-color: #ff0000;
    }
    .head-row .btn-view {
      margin: 0;
      width: auto;
      min-width: 110px;
      padding: 5px 12px;
    }
    .btn-cancel {
      color: #fff;
      background-color: #c0392b;
      font-weight: 600;
      box-shadow: 0 5px 10px #4846461f;
      border: none;
      border-radius: 5px;
      min-width: 110px;
      padding: 5px 12px;
      cursor: pointer;
    }
    .btn-cancel:hover:not(:disabled) { background-color: #a93226; }
    .btn-cancel:disabled { opacity: .7; cursor: not-allowed; }
    .btn-return {
      color: #fff;
      background-color: #0f6f83;
      font-weight: 600;
      box-shadow: 0 5px 10px #4846461f;
      border: none;
      border-radius: 5px;
      min-width: 118px;
      padding: 5px 12px;
      cursor: pointer;
    }
    .btn-return:hover:not(:disabled) { background-color: #0a5361; }
    .btn-return:disabled { opacity: .7; cursor: not-allowed; }
    .details-shell .head-actions .btn-cancel,
    .details-shell .head-actions .btn-return,
    .details-shell .head-actions .return-link {
      min-height: 2.5rem;
      padding: .55rem 1rem;
      border: 1px solid #e30000 !important;
      border-radius: .45rem;
      background: #fff !important;
      color: #e30000 !important;
      box-shadow: 0 5px 12px rgba(0,0,0,.08);
    }
    .details-shell .head-actions .btn-cancel:hover:not(:disabled),
    .details-shell .head-actions .btn-return:hover:not(:disabled),
    .details-shell .head-actions .return-link:hover {
      background: #e30000 !important;
      border-color: #e30000 !important;
      color: #fff !important;
    }
    .state-note { margin: .4rem 0; color: #1f4852; }
    .state-note.error { color: #a11f1f; }
    .meta-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .55rem; margin-bottom: .75rem; }
    .meta-card { border: 1px solid #d8e7ee; border-radius: .6rem; padding: .6rem; background: #f8fcfe; }
    .label { margin: 0 0 .15rem; color: #4d6875; font-size: .8rem; font-weight: 600; }
    .value { margin: 0; color: #1b4150; font-weight: 700; }
    .badge { display: inline-flex; padding: .12rem .5rem; border-radius: 999px; font-size: .78rem; border: 1px solid transparent; }
    .status-1 { background: #fff7e8; color: #8a6107; border-color: #d8b164; }
    .status-2 { background: #ecf8ff; color: #0c4f70; border-color: #8fc1dc; }
    .status-3 { background: #eef3ff; color: #254e9c; border-color: #a8c0f0; }
    .status-4 { background: #eaf9f2; color: #1d6c43; border-color: #92d4b0; }
    .status-5 { background: #fff0ee; color: #9e3329; border-color: #e0a9a1; }
    .status-6 { background: #eef8fb; color: #0e5b72; border-color: #8dc4d7; }
    .payment-1 { background: #fff7e8; color: #8a6107; border-color: #d8b164; }
    .payment-2 { background: #eaf9f2; color: #1d6c43; border-color: #92d4b0; }
    .payment-3 { background: #fff0ee; color: #9e3329; border-color: #e0a9a1; }
    .payment-4 { background: #f2f4f8; color: #4a5f6f; border-color: #c4d0db; }
    .details-body {
      display: grid;
      grid-template-columns: 1fr;
      grid-template-areas:
        "shipping"
        "items";
      gap: .75rem;
    }
    .shipping-card { grid-area: shipping; }
    .items-and-totals {
      grid-area: items;
      display: grid;
      grid-template-columns: 3fr 1.3fr;
      gap: .65rem;
      align-items: start;
    }
    .items-block { min-width: 0; }
    .summary-card { border: 1px solid #d8e7ee; border-radius: .6rem; padding: .65rem; }
    .summary-card p { margin: 0; color: #1f4852; }
    .summary-card p + p { margin-top: .35rem; }
    .summary-card p span { color: #587281; }
    .summary-card p strong { float: right; color: #143e4d; }
    .totals-table { width: 100%; border-collapse: collapse; margin-top: .35rem; }
    .totals-table th { text-align: left; padding: .35rem .15rem; color: #153f4d; }
    .totals-table td { padding: .35rem .15rem; color: #1f4852; }
    .totals-table tr + tr td { border-top: 1px solid #e4eef2; }
    .totals-table td:last-child { text-align: right; }
    .grand-row td { border-top: 1px solid #e4eef2; padding-top: .5rem; }
    .grand-row strong { color: #0f6f83; }
    .table-wrap { overflow-x: auto; border: 1px solid #e4eef2; border-radius: .6rem; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border-top: 1px solid #e4eef2; padding: .45rem; text-align: left; color: #1f4852; }
    th { border-top: none; background: #f8fcfe; color: #163e4c; }
    .item-product { display: flex; align-items: flex-start; gap: .55rem; min-width: 240px; }
    .item-thumb { width: 44px; height: 44px; object-fit: cover; border-radius: .4rem; border: 1px solid #d8e7ee; }
    .item-meta { display: grid; gap: .08rem; min-width: 0; }
    .item-title { color: #1c4350; font-weight: 700; text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; background: transparent; border: none; padding: 0; cursor: pointer; font: inherit; text-align: left; }
    .item-title:hover { text-decoration: underline; }
    .mobile-only { display: none; }
    .item-subrow { display: flex; justify-content: flex-end; gap: .75rem; align-items: center; margin-top: .25rem; color: #1f4852; }
    .item-subrow strong { color: #143e4d; }
    .hide-mobile { }
    .dialog-overlay {
      position: fixed;
      inset: 0;
      background: rgba(9, 29, 39, .45);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }
    .dialog-card {
      width: min(430px, 100%);
      border: 1px solid #d8e7ee;
      border-radius: .7rem;
      background: #fff;
      padding: .8rem;
      box-shadow: 0 12px 28px rgba(8, 29, 37, .24);
      display: grid;
      gap: .55rem;
    }
    .dialog-card h3 {
      margin: 0;
      color: #173e4a;
      font-size: 1rem;
    }
    .dialog-card p {
      margin: 0;
      color: #2a4f5d;
      font-size: .9rem;
    }
    .dialog-card textarea {
      min-height: 88px;
      resize: vertical;
      border: 1px solid #bcd1da;
      border-radius: .45rem;
      padding: .5rem;
    }
    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: .45rem;
    }
    .btn-no, .btn-yes {
      border: none;
      border-radius: .45rem;
      padding: .4rem .7rem;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-no { background: #edf6f9; color: #245365; }
    .btn-yes { background: #c0392b; color: #fff; }
    .btn-yes:hover { background: #a93226; }
    @media (max-width: 900px) {
      .meta-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .items-and-totals { grid-template-columns: 1fr; }
    }
    @media (max-width: 767px) {
      .head-actions { width: 100%; justify-content: flex-start; flex-wrap: wrap; }
      .head-actions .btn-view,
      .head-actions .btn-cancel,
      .head-actions .btn-return { min-width: 0; width: auto; font-size: .85rem; padding: 6px 10px; }
      .head-actions .btn-invoice { min-width: 0; font-size: .78rem; padding: 6px 8px; }
      .details-body { grid-template-columns: 1fr; }
      .mobile-only { display: flex; }
      th, td { font-size: .92rem; }
      thead { display: none; }
      table, tbody, tr, td { display: block; width: 100%; }
      tr { border-top: 1px solid #e4eef2; padding: .45rem .45rem .55rem; }
      td { border-top: none; padding: 0; }
      .item-product { min-width: 0; }
      .item-title { white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere; }
      .hide-mobile { display: none; }
      .items-and-totals { grid-template-columns: 1fr; }
    }
  `
})
export class OrderDetailsPageComponent implements OnInit {
  readonly order = signal<Order | null>(null);
  readonly productsById = signal<Record<number, Product>>({});
  readonly loading = signal(true);
  readonly message = signal('');
  readonly returnToAdmin = signal(false);
  readonly orderId = signal<number>(0);
  readonly cancelling = signal(false);
  readonly invoiceBusy = signal(false);
  readonly cancelDialogOpen = signal(false);
  readonly cancelReason = signal('');
  readonly actionType = signal<'cancel' | 'return'>('cancel');
  readonly placeholderImage = 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=60';

  readonly subTotal = computed(() =>
    (this.order()?.items ?? []).reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  );

  readonly gstTotal = computed(() =>
    (this.order()?.items ?? []).reduce((sum, item) => {
      const product = this.productsById()[item.productId];
      const gstRate = Number.isFinite(product?.gstTax) ? Number(product?.gstTax) : 0;
      return sum + (item.unitPrice * item.quantity * Math.max(gstRate, 0)) / 100;
    }, 0)
  );

  readonly totalItems = computed(() =>
    (this.order()?.items ?? []).reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly finalTotal = computed(() => {
    const currentOrder = this.order();
    if (!currentOrder) {
      return 0;
    }
    const calculated = this.subTotal() + currentOrder.shippingPrice + this.gstTotal() - currentOrder.discountPrice;
    return Math.max(0, calculated);
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly invoices: InvoiceService,
    private readonly toast: ToastService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login is required.');
      void this.router.navigateByUrl('/login');
      return;
    }

    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.orderId.set(id);
    this.returnToAdmin.set(this.route.snapshot.queryParamMap.get('from') === 'admin');

    if (!Number.isFinite(id) || id <= 0) {
      this.loading.set(false);
      this.message.set('Invalid order id.');
      return;
    }

    this.loadOrder(id);

    this.loadProductsLookup();
  }

  statusLabel(status: number): string {
    const map: Record<number, string> = {
      1: 'Pending',
      2: 'Confirmed',
      3: 'Shipped',
      4: 'Delivered',
      5: 'Cancelled',
      6: 'Returned'
    };
    return map[status] ?? 'Unknown';
  }

  paymentLabel(status: number): string {
    const map: Record<number, string> = {
      1: 'Unpaid',
      2: 'Paid',
      3: 'Failed',
      4: 'Refunded'
    };
    return map[status] ?? 'Unknown';
  }

  async downloadInvoice(): Promise<void> {
    const currentOrder = this.order();
    if (!currentOrder || currentOrder.paymentStatus !== 2 || this.returnToAdmin() || this.invoiceBusy()) return;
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
    if (!currentOrder || currentOrder.paymentStatus !== 2 || this.returnToAdmin()) return;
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

  get returnLink(): string {
    return this.returnToAdmin() ? '/admin' : '/my-orders';
  }

  get returnQueryParams(): Record<string, string> | undefined {
    return this.returnToAdmin() ? { tab: 'orders' } : undefined;
  }

  productTitle(productId: number): string {
    return this.productsById()[productId]?.title || 'Product';
  }

  productImage(productId: number): string {
    const product = this.productsById()[productId];
    const logo = product?.logoFileNameBase64?.trim();
    return toImageDataUrl(logo, this.placeholderImage);
  }

  canCancelOrder(): boolean {
    const status = this.normalizeOrderStatus(this.order()?.status ?? 0);
    return status > 0 && status < 3;
  }

  canReturnOrder(): boolean {
    const currentOrder = this.order();
    if (!currentOrder) {
      return false;
    }
    const status = this.normalizeOrderStatus(currentOrder.status);
    if (status !== 4) {
      return false;
    }
    const deliveredAt = this.parseUtcDate(currentOrder.updatedAtUtc);
    if (!deliveredAt) {
      return false;
    }
    return Date.now() <= deliveredAt.getTime() + 7 * 24 * 60 * 60 * 1000;
  }

  openCancelDialog(): void {
    if (!this.canCancelOrder() || this.cancelling()) {
      return;
    }
    this.actionType.set('cancel');
    this.cancelReason.set('Change of plans');
    this.cancelDialogOpen.set(true);
  }

  openReturnDialog(): void {
    if (!this.canReturnOrder() || this.cancelling()) {
      return;
    }
    this.actionType.set('return');
    this.cancelReason.set('Product issue / want to return');
    this.cancelDialogOpen.set(true);
  }

  closeCancelDialog(): void {
    this.cancelDialogOpen.set(false);
    this.cancelReason.set('');
    this.actionType.set('cancel');
  }

  cancelOrder(): void {
    const currentOrder = this.order();
    if (!currentOrder || this.cancelling()) {
      return;
    }

    if (this.actionType() === 'cancel' && !this.canCancelOrder()) {
      return;
    }

    if (this.actionType() === 'return' && !this.canReturnOrder()) {
      return;
    }

    const reason = this.cancelReason().trim();
    if (!reason) {
      return;
    }

    this.cancelling.set(true);
    const request$ = this.actionType() === 'return'
      ? this.api.requestOrderReturn(currentOrder.id, reason)
      : this.api.requestOrderCancellation(currentOrder.id, reason);

    request$.subscribe({
      next: () => {
        this.toast.show(this.actionType() === 'return'
          ? `Order #${currentOrder.id} return processed.`
          : `Order #${currentOrder.id} cancelled.`);
        this.closeCancelDialog();
        this.cancelling.set(false);
        this.loadOrder(this.orderId());
      },
      error: (error) => {
        const apiError = error?.error;
        const validationErrors = apiError?.errors && typeof apiError.errors === 'object'
          ? Object.values(apiError.errors).flat().filter((item) => typeof item === 'string') as string[]
          : [];
        const fallback = this.actionType() === 'return' ? 'Unable to return order.' : 'Unable to cancel order.';
        const apiMessage = error?.status === 0
          ? 'Unable to connect to server. Please retry.'
          : typeof apiError === 'string'
              ? apiError
              : validationErrors[0] || apiError?.message || apiError?.detail || apiError?.title || fallback;
        this.toast.show(apiMessage);
        this.cancelling.set(false);
      },
      complete: () => {}
    });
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
        this.message.set('Unable to load order details.');
      }
    });
  }

  private normalizeOrderStatus(status: number): number {
    return Number.isFinite(status) ? status : 0;
  }

  private parseUtcDate(value: string | undefined): Date | null {
    if (!value) {
      return null;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
}
