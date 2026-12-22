import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { SoftwareAppsService } from '../core/software-apps.service';
import { RazorpayOrderResponse, UserAddress } from '../core/models';
import { ToastService } from '../core/toast.service';

type CheckoutTab = 'shipping' | 'review';

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [CurrencyPipe],
  template: `
    <section class="checkout-shell">
      <h2>Checkout</h2>

      @if (cart.items().length === 0) {
        <p>Your cart is empty.</p>
        <button class="secondary" (click)="goToCart()">Back to Cart</button>
      } @else {
        <div class="tabs">
          @if (requiresShippingAddress()) {
          <button
            type="button"
            class="tab"
            [class.active]="activeTab() === 'shipping'"
            (click)="setTab('shipping')">
            Shipping Address
          </button>
          }
          <button
            type="button"
            class="tab"
            [class.active]="activeTab() === 'review'"
            (click)="setTab('review')">
            Product Preview & Payment
          </button>
        </div>

        @if (requiresShippingAddress() && activeTab() === 'shipping') {
          <section class="panel">
            <div class="shipping-head">
              <h3>Saved Addresses</h3>
              <button type="button" (click)="goToAddAddress()">Add New Address</button>
            </div>
            @if (addresses().length === 0) {
              <p class="empty-note">No saved address yet. Add one.</p>
            } @else {
              <div class="address-list">
                @for (address of addresses(); track address.id) {
                  <div class="address-option">
                    <label class="address-option-main">
                      <input
                        type="radio"
                        name="selectedAddress"
                        [value]="address.id"
                        [checked]="selectedAddressId() === address.id"
                        (change)="selectAddress(address.id)" />
                      <span>
                        {{ formatAddress(address) }}
                        @if (address.isDefault) {
                          <strong class="default-badge">Default</strong>
                        }
                      </span>
                    </label>
                    <div class="address-actions">
                      <button
                        type="button"
                        class="icon-btn"
                        (click)="goToEditAddress(address.id)"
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
            <div class="actions continue-actions">
              <button type="button" (click)="continueToReview()">Next</button>
            </div>
          </section>
        } @else {
          <section class="panel">
            @if (requiresShippingAddress()) {
            <div class="shipping-preview">
              <p class="shipping-label">Shipping Address</p>
              <p class="shipping-value">{{ selectedAddressText() || 'No shipping address selected.' }}</p>
            </div>
            }

            <div class="table-wrap" aria-label="Checkout items">
              <table>
                <tr><th>Product Table</th><th>Qty</th><th>Price</th></tr>
                @for (item of cart.items(); track item.lineKey) {
                  <tr>
                    <td>
                      <div class="product-cell">
                        <img class="product-thumb" [src]="item.imageUrl || placeholderImage" [alt]="item.name" />
                        <span>
                          {{ item.name }}
                          @if (item.comboLinkId) { <small class="plan-note">Combo offer · {{ item.comboDiscountPercent }}% off with paired item</small> }
                          @if (item.planName || item.durationInMonths) {
                            <small class="plan-note">
                              {{ item.planName || 'Plan' }}
                              @if (item.durationInMonths) { ({{ item.durationInMonths }}m) }
                            </small>
                          }
                        </span>
                      </div>
                    </td>
                    <td>{{ item.quantity }}</td>
                    <td>{{ item.price * item.quantity | currency: 'INR' }}</td>
                  </tr>
                }
              </table>
            </div>

            <div class="summary-wrap desktop-only" aria-label="Order totals">
              <table class="summary-table">
                <tr><th>Order Table</th><th>Value</th></tr>
              <tr>
                <td>Subtotal</td>
                <td>{{ cart.subtotalAmount() | currency: 'INR' }}</td>
              </tr>
              <tr>
                <td>Shipping Price</td>
                <td>{{ cart.shippingPrice() | currency: 'INR' }}</td>
              </tr>
              <tr>
                <td>GST</td>
                <td>{{ cart.gstTotal() | currency: 'INR' }}</td>
              </tr>
              <tr>
                <td>Discount</td>
                <td>- {{ cart.discountTotal() | currency: 'INR' }}</td>
              </tr>
              <tr>
                <td><strong>Total</strong></td>
                <td><strong>{{ cart.totalAmount() | currency: 'INR' }}</strong></td>
              </tr>
              </table>
            </div>
            <div class="summary-card mobile-only" aria-label="Order totals">
              <div class="summary-title">Order Summary</div>
              <div class="summary-row"><span>Subtotal</span><strong>{{ cart.subtotalAmount() | currency: 'INR' }}</strong></div>
              <div class="summary-row"><span>Shipping</span><strong>{{ cart.shippingPrice() | currency: 'INR' }}</strong></div>
              <div class="summary-row"><span>GST</span><strong>{{ cart.gstTotal() | currency: 'INR' }}</strong></div>
              <div class="summary-row"><span>Discount</span><strong>- {{ cart.discountTotal() | currency: 'INR' }}</strong></div>
              <div class="summary-row total-row"><span>Total</span><strong>{{ cart.totalAmount() | currency: 'INR' }}</strong></div>
            </div>
            <div class="payment-provider">
              <img src="/razorpay-icon.svg" alt="Razorpay" />
              <span>Secure payment via Razorpay</span>
            </div>
            <div class="actions review-actions">
              @if (requiresShippingAddress()) {
              <button type="button" class="secondary" (click)="setTab('shipping')">Edit Address</button>
              }
              <button type="button" class="pay-now-btn" (click)="payNow()" [disabled]="busy()">
                <img class="pay-icon" src="/razorpay-icon.svg" alt="" aria-hidden="true" />
                <span>{{ awaitingConfirmation ? 'Check payment status' : 'Pay Now' }}</span>
              </button>
            </div>
          </section>
        }
      }

      @if (message()) {
        <p class="message">{{ message() }}</p>
      }
    </section>
  `,
  styles: `
    .checkout-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; }
    h2 { margin: .2rem 0 .9rem; color: #173e4a; }
    .tabs { display: flex; gap: .5rem; margin-bottom: .9rem; flex-wrap: wrap; }
    .tab {
      border: 1px solid #111827;
      background-color: #fff;
      color: #000;
      border-radius: .55rem;
      padding: .45rem .8rem;
      cursor: pointer;
      transition: background-color .2s ease, color .2s ease;
    }
    .tab:hover { background-color: #fff; color: #ff0000; border-color: #ff0000; }
    .tab.active { background-color: #fff; color: #ff0000; border-color: #ff0000; }
    .panel { border: 1px solid #dbe9ef; border-radius: .75rem; padding: .8rem; }
    h3 { margin: .2rem 0 .6rem; color: #173e4a; }
    .shipping-head { display: flex; align-items: center; justify-content: space-between; gap: .6rem; margin-bottom: .55rem; }
    .empty-note { margin: 0 0 .6rem; color: #43636f; }
    .address-list { display: grid; gap: .5rem; margin-bottom: .9rem; }
    .address-option { border: 1px solid #d4e4eb; border-radius: .55rem; padding: .5rem; display: flex; align-items: flex-start; justify-content: space-between; gap: .5rem; color: #244c58; }
    .address-option-main { display: flex; gap: .5rem; align-items: flex-start; flex: 1; }
    .address-option-main input[type='radio'] { margin-top: .2rem; width: auto; accent-color: #111827; }
    .address-actions { display: flex; gap: .35rem; }
    .icon-btn { min-width: 2rem; padding: .3rem .45rem; border-radius: .45rem; }
    .icon-btn.danger {
      background-color: #111827;
      color: #fff;
      border-color: #111827;
    }
    .icon-btn.danger:hover {
      background-color: #d91f1f;
      color: #fff;
      border-color: #d91f1f;
    }
    .default-badge { margin-left: .5rem; color: #0b6f83; font-size: .82rem; }
    .shipping-preview { background: #f4fbfd; border: 1px solid #d5e8ef; border-radius: .6rem; padding: .55rem .65rem; margin-bottom: .7rem; }
    .shipping-label { margin: 0 0 .2rem; font-size: .82rem; font-weight: 700; color: #1f4954; text-transform: uppercase; letter-spacing: .02em; }
    .shipping-value { margin: 0; white-space: pre-line; color: #244c58; }
    .table-wrap { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; border: 1px solid #e4eef2; border-radius: .6rem; margin-bottom: .7rem; }
    table { width: 100%; border-collapse: collapse; margin: 0; }
    th, td { border-top: 1px solid #e4eef2; padding: .45rem; text-align: left; }
    .table-wrap th:nth-child(2),
    .table-wrap th:nth-child(3),
    .table-wrap td:nth-child(2),
    .table-wrap td:nth-child(3) { text-align: right; }
    .product-cell { display: flex; align-items: center; gap: .6rem; min-width: 220px; }
    .plan-note { display: block; color: #5f6775; font-weight: 600; }
    .product-thumb { width: 50px; height: 50px; object-fit: cover; border-radius: .45rem; border: 1px solid #d4e3ea; }
    .total { font-weight: 700; color: #20434d; text-align: right; }
    .summary-table { width: 100%; max-width: 460px; margin-left: auto; margin-bottom: 0; }
    .summary-table th:nth-child(2),
    .summary-table td:nth-child(2) { text-align: right; }
    .summary-table td:last-child { text-align: right; }
    .summary-wrap { width: 100%; margin-bottom: .7rem; }
    .summary-card {
      border: 1px solid #d8e7ee;
      border-radius: .65rem;
      padding: .65rem;
      display: grid;
      gap: .35rem;
      background: #f8fcfe;
      margin-bottom: .7rem;
    }
    .summary-title { font-weight: 700; color: #173e4a; letter-spacing: .01em; }
    .summary-row { display: flex; justify-content: space-between; color: #1f4954; }
    .summary-row strong { color: #143e4d; }
    .total-row { border-top: 1px solid #e4eef2; padding-top: .4rem; font-weight: 700; }
    .payment-provider { margin: .2rem 0 .55rem; display: inline-flex; align-items: center; gap: .45rem; color: #1f4954; font-weight: 700; font-size: .92rem; }
    .payment-provider img { width: 1.15rem; height: 1.15rem; border-radius: .2rem; }
    .actions { display: flex; gap: .6rem; margin-top: .7rem; flex-wrap: wrap; }
    .continue-actions { justify-content: flex-end; }
    .review-actions .pay-now-btn { margin-left: auto; }
    .actions button { display: inline-flex; align-items: center; gap: .45rem; }
    .pay-icon { width: 1rem; height: 1rem; border-radius: .2rem; }
    button {
      background-color: #fff;
      color: #111827;
      border: 1px solid #111827;
      border-radius: .55rem;
      padding: .5rem .8rem;
      cursor: pointer;
      transition: background-color .2s ease, color .2s ease;
    }
    button:hover { background-color: #111827; color: #fff; }
    .pay-now-btn:hover,
    .pay-now-btn:hover span { color: #fff; }
    button:disabled { opacity: .7; cursor: not-allowed; }
    .secondary { background-color: #fff; color: #111827; border: 1px solid #111827; }
    .message { color: #0f5563; font-weight: 600; margin-top: .8rem; }
    .desktop-only { display: block; }
    .mobile-only { display: none; }

    @media (max-width: 900px) {
      .shipping-head { flex-direction: column; align-items: flex-start; }
      .address-option { flex-direction: column; }
      .address-actions { width: 100%; justify-content: flex-end; }
      .continue-actions { justify-content: stretch; }
      .continue-actions button { width: 100%; }
    }

    @media (max-width: 767px) {
      .checkout-shell { padding: .85rem; }
      .tabs { position: sticky; top: 0; background: #fff; z-index: 3; padding: .25rem 0; }
      .tab:not(.active) { display: none; }
      .tab { flex: 1 1 0; text-align: center; }
      .tab.active { color: #ff0000; border-color: #ff0000; }
      .continue-actions { justify-content: flex-end; }
      .continue-actions button { width: auto !important; padding: .35rem .75rem; font-size: .92rem; }
      .product-cell { min-width: 0; }
      .summary-table { max-width: 100%; margin-left: 0; }
      .review-actions { flex-direction: row; align-items: stretch; flex-wrap: nowrap; }
      .review-actions button { flex: 1 1 0; width: auto; }
      .review-actions .pay-now-btn { margin-left: 0; }
      .desktop-only { display: none; }
      .mobile-only { display: block; }
    }
  `
})
export class CheckoutPageComponent implements OnInit {
  readonly activeTab = signal<CheckoutTab>('shipping');
  readonly busy = signal(false);
  readonly message = signal('');
  readonly addresses = signal<UserAddress[]>([]);
  readonly selectedAddressId = signal<number | null>(null);
  private readonly placedOrderTotal = signal(0);
  private pendingPaymentOrderId: number | null = null;
  private pendingPaymentTotal = 0;
  // Keep the checkout proof in this page only. A pending capture must never
  // send a customer back through payment collection.
  private verification: Parameters<ApiService['verifyRazorpayPayment']>[0] | null = null;
  get awaitingConfirmation(): boolean { return this.verification !== null; }
  private readonly razorpayCheckoutScriptUrl = 'https://checkout.razorpay.com/v1/checkout.js';
  private razorpayScriptPromise: Promise<void> | null = null;
  readonly placeholderImage =
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=60';

  constructor(
    readonly cart: CartService,
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly toast: ToastService,
    private readonly confirm: ConfirmDialogService,
    private readonly softwareApps: SoftwareAppsService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login is required to checkout.');
      void this.router.navigateByUrl('/login');
      return;
    }

    if (this.cart.items().length === 0) {
      this.message.set('Your cart is empty.');
    }

    if (!this.requiresShippingAddress()) {
      this.activeTab.set('review');
      return;
    }

    const selectedFromQuery = Number(this.route.snapshot.queryParamMap.get('selectedAddressId'));
    this.loadAddresses(Number.isFinite(selectedFromQuery) && selectedFromQuery > 0 ? selectedFromQuery : null);
  }

  setTab(tab: CheckoutTab): void {
    if (tab === 'shipping' && !this.requiresShippingAddress()) {
      this.activeTab.set('review');
      this.message.set('');
      return;
    }
    this.activeTab.set(tab);
    this.message.set('');
  }

  continueToReview(): void {
    if (!this.requiresShippingAddress()) {
      this.activeTab.set('review');
      this.message.set('');
      return;
    }

    if (!this.selectedAddressId()) {
      this.message.set('Please select a shipping address.');
      return;
    }

    this.activeTab.set('review');
    this.message.set('');
  }

  goToAddAddress(): void {
    void this.router.navigate(['/shipping-address'], { queryParams: { returnUrl: '/checkout' } });
  }

  goToEditAddress(id: number): void {
    void this.router.navigate(['/shipping-address', id], { queryParams: { returnUrl: '/checkout' } });
  }

  payNow(): void {
    if (this.busy()) return;
    if (this.verification) {
      this.confirmPayment(this.verification);
      return;
    }
    if (this.requiresShippingAddress() && !this.selectedAddressId()) {
      this.activeTab.set('shipping');
      this.message.set('Please select a shipping address.');
      return;
    }

    const items = this.cart.items().map((i) => ({
      productId: i.productId,
      productPlanId: i.productPlanId,
      isGroupPlan: i.isGroupPlan === true,
      comboOfferId: i.comboOfferId,
      comboLinkId: i.comboLinkId,
      quantity: i.quantity
    }));
    if (items.length === 0) {
      this.message.set('Your cart is empty.');
      return;
    }

    this.busy.set(true);
    this.message.set('');
    this.loadRazorpayScript()
      .then(() => {
        if (this.pendingPaymentOrderId) {
          this.startPayment(this.pendingPaymentOrderId, this.pendingPaymentTotal);
          return;
        }

        // Group-license purchases intentionally retain their established checkout process.
        if (items.some((item) => item.isGroupPlan)) {
          this.placeGroupLicenseOrder(items);
          return;
        }

        this.placeCommerceOrder(items);
      })
      .catch(() => {
        this.busy.set(false);
        this.message.set('Unable to load Razorpay checkout. Please check your internet connection and try again.');
      });
  }

  private placeGroupLicenseOrder(
    items: Array<{ productId: number; productPlanId?: number; quantity: number; isGroupPlan?: boolean; comboOfferId?: number; comboLinkId?: string }>
  ): void {
    this.api
      .checkout(
        '',
        this.requiresShippingAddress() ? this.selectedAddressId() : null,
        this.cart.shippingPrice(),
        this.cart.discountTotal(),
        items
      )
      .subscribe({
        next: (order) => this.startPayment(order.id, order.totalAmount),
        error: (err) => this.failCheckout(err, 'Checkout failed.')
      });
  }

  private placeCommerceOrder(
    items: Array<{ productId: number; productPlanId?: number; quantity: number; isGroupPlan?: boolean; comboOfferId?: number; comboLinkId?: string }>
  ): void {
    const shippingAddressId = this.requiresShippingAddress() ? this.selectedAddressId() : null;
    this.api.createCheckoutQuote(shippingAddressId, items).subscribe({
      next: (quote) => {
        const idempotencyKey = this.newIdempotencyKey();
        this.api.createOrderFromQuote(quote.quoteId, idempotencyKey).subscribe({
          next: (order) => this.startPayment(order.orderId, order.totalAmount),
          error: (err) => this.failCheckout(err, 'Unable to create the order from this quote.')
        });
      },
      error: (err) => this.failCheckout(err, 'Unable to calculate a current checkout quote.')
    });
  }

  private startPayment(orderId: number, totalAmount: number): void {
    // Reuse this local order when a gateway/configuration failure is retried;
    // otherwise each Pay Now click would create another unpaid order.
    this.pendingPaymentOrderId = orderId;
    this.pendingPaymentTotal = totalAmount;
    this.placedOrderTotal.set(totalAmount);
    this.api.createRazorpayOrder(orderId).subscribe({
      next: (paymentOrder) => this.openRazorpay(orderId, paymentOrder),
      error: (err) => this.failCheckout(err, 'Order created, but Razorpay order creation failed.')
    });
  }

  private failCheckout(err: any, fallback: string): void {
    this.busy.set(false);
    const error = err?.error;
    const detail = this.paymentErrorDetail(error);
    this.message.set(typeof detail === 'string' && detail.trim() ? detail : fallback);
  }

  private paymentErrorDetail(error: any): string {
    if (typeof error === 'string') {
      try { return this.paymentErrorDetail(JSON.parse(error)); } catch { return error; }
    }
    if (!error || typeof error !== 'object') return '';
    return error.detail || error.title || error.message || this.paymentErrorDetail(error.error);
  }

  private newIdempotencyKey(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }

    return `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  goToCart(): void {
    void this.router.navigateByUrl('/cart');
  }

  private confirmPayment(proof: Parameters<ApiService['verifyRazorpayPayment']>[0]): void {
    this.verification = proof;
    this.busy.set(true);
    this.message.set('');
    this.api.verifyRazorpayPayment(proof).subscribe({
      next: () => {
        this.verification = null;
        this.busy.set(false);
        this.pendingPaymentOrderId = null;
        this.pendingPaymentTotal = 0;
        this.cart.clear();
        this.selectedAddressId.set(null);
        void this.softwareApps.refreshMyApps();
        void this.router.navigate(['/order-success'], {
          queryParams: { orderId: proof.orderId, total: this.placedOrderTotal() }
        });
      },
      error: error => {
        this.busy.set(false);
        this.message.set(error?.error?.code === 'payment_pending'
          ? 'Payment is awaiting capture. Check the status again shortly. You do not need to pay again.'
          : 'We could not confirm this payment. Check the status before paying again or contact support.');
      }
    });
  }

  private openRazorpay(orderId: number, paymentOrder: RazorpayOrderResponse): void {
    const razorpay = (window as any).Razorpay;
    if (!razorpay) {
      this.busy.set(false);
      this.message.set('Unable to load Razorpay checkout. Please check your internet connection and try again.');
      return;
    }

    const checkoutKey = String(paymentOrder.key || '').trim();
    if (!checkoutKey || !paymentOrder.razorpayOrderId) {
      this.busy.set(false);
      this.message.set('Razorpay returned an invalid checkout configuration. Please contact support.');
      return;
    }

    const instance = new razorpay({
      // Always use the public key returned by the API that created this order.
      // A separately compiled Angular key can belong to a different test/live account.
      key: checkoutKey,
      amount: Math.round(Number(paymentOrder.amount) * 100),
      currency: paymentOrder.currency,
      name: 'Prista Tech',
      description: `Order #${orderId}`,
      order_id: paymentOrder.razorpayOrderId,
      handler: (response: any) => {
        this.confirmPayment({
          orderId,
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature
        });
      },
      modal: {
        ondismiss: () => {
          this.busy.set(false);
          this.message.set('Payment was cancelled. You can click Pay Now to try again.');
        }
      },
      theme: { color: '#0f7589' }
    });

    instance.on('payment.failed', (response: any) => {
      this.busy.set(false);
      const description = response?.error?.description;
      this.message.set(typeof description === 'string' && description.trim()
        ? description
        : 'Razorpay could not complete the payment. Please try again.');
    });
    instance.open();
  }

  private loadRazorpayScript(): Promise<void> {
    if ((window as any).Razorpay) {
      return Promise.resolve();
    }

    if (this.razorpayScriptPromise) {
      return this.razorpayScriptPromise;
    }

    this.razorpayScriptPromise = new Promise<void>((resolve, reject) => {
      const existingScript = document.querySelector<HTMLScriptElement>(
        `script[src="${this.razorpayCheckoutScriptUrl}"]`
      );
      const script = existingScript ?? document.createElement('script');
      let timeoutId = 0;

      const cleanup = (): void => {
        window.clearTimeout(timeoutId);
        script.removeEventListener('load', onLoad);
        script.removeEventListener('error', onError);
      };
      const onLoad = (): void => {
        cleanup();
        if ((window as any).Razorpay) {
          resolve();
        } else {
          this.razorpayScriptPromise = null;
          reject();
        }
      };
      const onError = (): void => {
        cleanup();
        script.remove();
        this.razorpayScriptPromise = null;
        reject();
      };

      script.addEventListener('load', onLoad);
      script.addEventListener('error', onError);
      timeoutId = window.setTimeout(() => {
        if ((window as any).Razorpay) {
          onLoad();
          return;
        }
        onError();
      }, 10000);

      if (!existingScript) {
        script.src = this.razorpayCheckoutScriptUrl;
        script.async = true;
        document.head.appendChild(script);
      }
    });

    return this.razorpayScriptPromise;
  }

  private loadAddresses(preferredAddressId: number | null = null): void {
    this.api.getMyAddresses().subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);
        const defaultAddress = addresses.find((item) => item.isDefault);
        const preferred = preferredAddressId ? addresses.find((item) => item.id === preferredAddressId) : null;
        this.selectedAddressId.set(preferred?.id ?? defaultAddress?.id ?? addresses[0]?.id ?? null);
      },
      error: () => {
        this.message.set('Unable to load saved addresses.');
      }
    });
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
        const deletedSelected = this.selectedAddressId() === address.id;
        this.loadAddresses(deletedSelected ? null : this.selectedAddressId());
      },
      error: () => {
        this.toast.show('Unable to delete address.');
      }
    });
  }

  selectAddress(id: number): void {
    this.selectedAddressId.set(id);
    this.message.set('');
  }

  selectedAddressText(): string {
    const selected = this.addresses().find((item) => item.id === this.selectedAddressId());
    return selected ? this.formatAddress(selected) : '';
  }

  formatAddress(address: UserAddress): string {
    return `${address.addressLine}, ${address.area}, ${address.landmark}, ${address.stateName}, ${address.countryName} - ${address.pincode}`;
  }

  requiresShippingAddress(): boolean {
    return this.cart.items().some((item) => !this.isSoftwareCartItem(item));
  }

  private isSoftwareCartItem(item: { isSoftware?: boolean; productPlanId?: number; durationInMonths?: number; planName?: string }): boolean {
    return item.isSoftware === true
      || (Number.isFinite(item.productPlanId) && Number(item.productPlanId) > 0)
      || (Number.isFinite(item.durationInMonths) && Number(item.durationInMonths) > 0)
      || !!item.planName;
  }
}

