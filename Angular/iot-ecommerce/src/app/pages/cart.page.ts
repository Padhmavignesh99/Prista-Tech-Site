import { Component } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CartService } from '../core/cart.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [CurrencyPipe, FormsModule],
  template: `
    <section class="cart-shell">
      <div class="cart-card">
        @if (cart.items().length === 0) {
          <div class="empty-wrap">
            <div class="empty-card">
              <h2>Your Cart is empty</h2>
              <button type="button" class="continue primary" (click)="continueShopping()">Continue Shopping</button>
            </div>
          </div>
        } @else {
          <div class="cart-left">
            <div class="cart-header">
              <h2>Shopping Cart</h2>
              <span class="item-count">Items: {{ cart.items().length }}</span>
            </div>

            <div class="head-row">
              <span class="head product">Product Details</span>
              <span class="head qty">Qty / Plan</span>
              <span class="head price">Price</span>
              <span class="head total">Total</span>
              <span class="head remove"></span>
            </div>

            @for (item of cart.items(); track item.lineKey) {
              <div class="item-row">
                <div class="col product">
                  <button type="button" class="product-link" (click)="openItemDetails(item)">
                    <img class="thumb" [src]="item.imageUrl || placeholderImage" [alt]="item.name" />
                    <span class="info">
                      <span class="name">{{ item.name }}</span>
                      @if (item.planName || item.durationInMonths) {
                        <span class="plan-meta">
                          <span class="plan-kind" [class.group]="item.isGroupPlan">{{ item.isGroupPlan ? 'Group plan' : 'Individual plan' }}</span>
                          {{ item.planName || 'Plan' }}
                          @if (item.durationInMonths) { ({{ item.durationInMonths }} month{{ item.durationInMonths! > 1 ? 's' : '' }}) }
                        </span>
                      }
                    </span>
                  </button>
                </div>
                <div class="col qty">
                  @if (isSoftwareItem(item)) {
                    <span class="plan-duration">Plan Duration: {{ planDurationLabel(item) }}</span>
                  } @else {
                    <button type="button" class="qty-btn" (click)="cart.decrement(item.lineKey)">-</button>
                    <span class="qty-val">{{ item.quantity }}</span>
                    <button type="button" class="qty-btn" (click)="cart.increment(item.lineKey)">+</button>
                  }
                </div>
                <div class="col price money-col">
                  <div class="money">{{ item.price | currency: 'INR' }}</div>
                </div>
                <div class="col total money-col">
                  <div class="money">{{ item.price * item.quantity | currency: 'INR' }}</div>
                </div>
                <div class="col remove-col">
                  <button type="button" class="trash-btn" (click)="cart.remove(item.lineKey)" aria-label="Remove item">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14H6L5 6" />
                      <path d="M10 11v6" />
                      <path d="M14 11v6" />
                      <path d="M9 6V4h6v2" />
                    </svg>
                  </button>
                </div>
              </div>
            }

            <button type="button" class="continue" (click)="continueShopping()">Continue Shopping</button>
          </div>

          <div class="summary">
            <h3>Order Summary</h3>
            <div class="summary-line"><span>Items</span><strong>{{ cart.items().length }}</strong></div>
            <div class="summary-line"><span>Shipping</span><strong>{{ cart.shippingPrice() | currency: 'INR' }}</strong></div>
            <div class="summary-line"><span>GST</span><strong>{{ cart.gstTotal() | currency: 'INR' }}</strong></div>
            <div class="summary-line"><span>Discount</span><strong>- {{ cart.discountTotal() | currency: 'INR' }}</strong></div>
            <div class="summary-line"><span>Coupon</span><strong>- {{ couponAmount() | currency: 'INR' }}</strong></div>

            <div class="promo-block">
              <label>Promo Code</label>
              <input
                class="promo-input"
                type="text"
                inputmode="text"
                autocomplete="off"
                [(ngModel)]="promoCode"
                placeholder="Enter your code" />
              <button type="button" class="apply-btn" (click)="confirmCoupon()">Apply</button>
              @if (appliedCouponCode) {
                <div class="coupon-chip">
                  <span>{{ appliedCouponCode }}</span>
                  <button type="button" (click)="clearCoupon()" aria-label="Remove coupon">x</button>
                </div>
              }
              @if (couponMessage) {
                <p class="coupon-message">{{ couponMessage }}</p>
              }
            </div>

            <div class="summary-line total">
              <span>Total Cost</span>
              <strong>{{ finalTotal() | currency: 'INR' }}</strong>
            </div>

            <button type="button" class="checkout-btn" (click)="goToCheckout()">Checkout</button>
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    :host { display: block; }
    .cart-shell {
      background: #f1f1f1;
      min-height: 100vh;
      padding: 1rem 3rem;
      display: flex;
      justify-content: center;
    }
    .cart-card {
      width: 100%;
      max-width: 1700px;
      background: #fff;
      border-radius: 0;
      box-shadow: none;
      display: grid;
      grid-template-columns: 2.4fr 1fr;
      overflow: hidden;
      column-gap: 1.25rem;
    }
    .cart-left { padding: 1rem 1rem; }
    .summary {
      padding: 1rem 1rem;
      background: #f6f6f6;
      display: grid;
      gap: .7rem;
      border-left: 1px solid #e7e7e7;
      width: 360px;
      min-width: 340px;
      max-width: 380px;
      max-height: calc(100vh - 32px);
      overflow-y: auto;
      position: sticky;
      top: 0.75rem;
      align-self: start;
      margin-left: auto;
    }
    h2 { margin: 0; font-size: 1.4rem; color: #1c1e24; text-align: left; width: 100%; }
    h3 { margin: 0 0 .4rem; color: #1c1e24; }
    .cart-header { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: .75rem; margin-bottom: .9rem; }
    .cart-header h2 { grid-column: 1 / 2; }
    .cart-header .item-count { grid-column: 3 / 4; white-space: nowrap; }
    .item-count { font-weight: 800; color: #4d4f58; }
    .head-row, .item-row { display: grid; grid-template-columns: 3fr 1fr 1fr 1fr 0.6fr; align-items: center; }
    .head-row { font-size: .76rem; text-transform: uppercase; color: #9ba0a9; letter-spacing: .05em; padding-bottom: .4rem; border-bottom: 1px solid #e8e8e8; text-align: center; }
    .head-row .product { text-align: left; }
    .item-row { padding: .85rem 0; border-bottom: 1px solid #efefef; gap: .3rem; }
    .col { display: flex; align-items: center; gap: .6rem; }
    .product { gap: .8rem; }
    .product-link { border: 0; background: transparent; padding: 0; display: flex; align-items: center; gap: .8rem; text-align: left; cursor: pointer; min-width: 0; color: inherit; }
    .product-link:hover .name, .product-link:focus-visible .name { color: #e30000; text-decoration: underline; }
    .product-link:focus-visible { outline: 2px solid #e30000; outline-offset: 4px; border-radius: .35rem; }
    .thumb { width: 60px; height: 60px; object-fit: cover; border-radius: .45rem; border: 1px solid #e2e5ea; }
    .info { display: grid; gap: .25rem; }
    .name { font-weight: 700; color: #1e1f26; }
    .plan-meta { color: #5f6775; font-size: .83rem; font-weight: 600; display:flex; align-items:center; gap:.4rem; flex-wrap:wrap; }
    .plan-kind { border-radius:999px; background:#fff1f2; color:#dc2626; padding:.12rem .45rem; font-size:.72rem; font-weight:800; }
    .plan-kind.group { background:#ecfdf5; color:#047857; }
    .text-link { border: none; background: transparent; color: #5d64d8; cursor: pointer; padding: 0; font-weight: 700; }
    .qty { justify-content: center; }
    .qty-btn { width: 30px; height: 30px; border: 1px solid #d9dce3; background: #fafafa; cursor: pointer; font-weight: 800; }
    .qty-val { min-width: 24px; text-align: center; font-weight: 800; color: #2c2f37; }
    .plan-duration { font-weight: 700; color: #2f3240; text-align: center; }
    .price, .total, .remove-col { justify-content: center; }
    .price, .total { color: #2f3240; font-weight: 700; }
    .money-col { flex-direction: column; align-items: center; gap: 0; text-align: center; width: 100%; }
    .money { font-weight: 800; }
    .trash-btn {
      border: 1px solid #efb1b1;
      background: #ffecec;
      width: 30px;
      height: 30px;
      border-radius: .35rem;
      display: grid;
      place-items: center;
      cursor: pointer;
      color: #e03131;
      box-shadow: 0 4px 10px rgba(224,49,49,.18);
    }
    .continue { border: none; background: transparent; color: #5d64d8; font-weight: 700; margin-top: 1rem; cursor: pointer; }
    .summary-line { display: flex; justify-content: space-between; font-weight: 700; color: #39414f; }
    .summary-line.total { border-top: 1px solid #e1e1e1; padding-top: .65rem; margin-top: .3rem; }
    .promo-block { display: grid; gap: .4rem; margin-top: .4rem; }
    .promo-input { width: 100%; border: 1px solid #e2e2e2; border-radius: .35rem; padding: .6rem .7rem; }
    .apply-btn {
      background: #ec7b7b;
      color: #fff;
      border: none;
      border-radius: .35rem;
      padding: .55rem;
      font-weight: 800;
      cursor: pointer;
    }
    .coupon-chip { display: inline-flex; align-items: center; gap: .35rem; padding: .35rem .55rem; background: #eef0f7; border-radius: 999px; font-weight: 700; }
    .coupon-chip button { border: none; background: transparent; cursor: pointer; font-weight: 800; }
    .coupon-message { margin: 0; color: #c84f4f; font-weight: 700; }
    .checkout-btn {
      background: #5247d8;
      color: #fff;
      border: none;
      border-radius: .35rem;
      padding: .75rem;
      font-weight: 800;
      cursor: pointer;
      margin-top: .4rem;
    }
    @media (max-width: 960px) {
      .cart-card { grid-template-columns: 1fr; gap: 0; }
      .summary {
        border-left: none;
        border-top: 1px solid #e7e7e7;
        width: 100%;
        min-width: 0;
        max-width: none;
        position: relative;
        top: auto;
        max-height: none;
        overflow: visible;
      }
      .head-row, .item-row { grid-template-columns: 2fr 1fr 1fr; }
      .item-row .total { display: none; }
      .head-row .total { display: none; }
    }
    .empty-wrap { grid-column: 1 / -1; display: grid; place-items: center; min-height: 60vh; }
    .empty-card {
      background: #fff;
      border: 1px solid #e8e8e8;
      border-radius: .85rem;
      padding: 2.5rem 2rem;
      text-align: center;
      box-shadow: 0 14px 30px rgba(0,0,0,.06);
      display: grid;
      gap: 1.2rem;
      min-width: min(440px, 90vw);
    }
    .empty-card h2 { margin: 0; font-size: 1.45rem; color: #1c1e24; }
    .continue.primary {
      background: #e03131;
      color: #fff;
      border: none;
      padding: .9rem 1.2rem;
      border-radius: .65rem;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 10px 20px rgba(224,49,49,.18);
    }
  `
})
export class CartPageComponent {
  readonly placeholderImage =
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=60';

  promoCode = '';
  showCouponModal = false;
  appliedCouponCode = '';
  appliedCouponDiscount = 0;
  couponMessage = '';

  constructor(
    readonly cart: CartService,
    private readonly auth: AuthService,
    private readonly toast: ToastService,
    private readonly router: Router
  ) {}

  isSoftwareItem(item: { isSoftware?: boolean; productPlanId?: number; durationInMonths?: number; planName?: string }): boolean {
    return item.isSoftware === true
      || (Number.isFinite(item.productPlanId) && Number(item.productPlanId) > 0)
      || (Number.isFinite(item.durationInMonths) && Number(item.durationInMonths) > 0)
      || !!item.planName;
  }

  planDurationLabel(item: { durationInMonths?: number }): string {
    const months = Number(item.durationInMonths);
    const normalized = Number.isFinite(months) && months > 0 ? Math.round(months) : 1;
    return `${normalized} Month${normalized > 1 ? 's' : ''}`;
  }

  gstPercent(item: { quantity: number; gstTax?: number }): number {
    const rate = Number.isFinite(item.gstTax) ? Number(item.gstTax) : 0;
    const qty = Number.isFinite(item.quantity) ? item.quantity : 1;
    return Math.max(0, Math.round(rate * qty * 100) / 100);
  }

  gstRate(item: { gstTax?: number }): number {
    const rate = Number.isFinite(item.gstTax) ? Number(item.gstTax) : 0;
    return Math.max(0, Math.round(rate * 100) / 100);
  }

  lineGst(item: { price: number; quantity: number; gstTax?: number }): number {
    const rate = Number.isFinite(item.gstTax) ? Number(item.gstTax) : 0;
    return (item.price * item.quantity * Math.max(rate, 0)) / 100;
  }

  lineDiscount(item: { price: number; quantity: number; discountPrice?: number }): number {
    const rate = Number.isFinite(item.discountPrice) ? Number(item.discountPrice) : 0;
    return (item.price * item.quantity * Math.max(rate, 0)) / 100;
  }

  openCouponModal(): void {
    this.couponMessage = '';
    this.showCouponModal = true;
  }

  closeCouponModal(): void {
    this.showCouponModal = false;
  }

  confirmCoupon(): void {
    const code = this.promoCode.trim().toUpperCase();
    const total = this.cart.totalAmount();
    if (!code) {
      this.couponMessage = 'Enter a coupon code.';
      return;
    }
    if (total <= 0) {
      this.couponMessage = 'Add items to cart first.';
      return;
    }

    const discount = this.calculateCouponDiscount(code, total);
    if (discount <= 0) {
      this.couponMessage = 'Invalid or expired coupon.';
      return;
    }

    this.appliedCouponCode = code;
    this.appliedCouponDiscount = Math.min(discount, total);
    this.couponMessage = '';
    this.showCouponModal = false;
    this.toast.show(`Coupon ${code} applied.`);
  }

  private calculateCouponDiscount(code: string, total: number): number {
    switch (code) {
      case 'SAVE10':
        return Math.min(total * 0.1, 500);
      case 'FLAT100':
        return Math.min(100, total);
      case 'SHIPFREE':
        return Math.min(this.cart.shippingPrice(), total);
      default:
        return 0;
    }
  }

  couponAmount(): number {
    return Math.max(0, this.appliedCouponDiscount);
  }

  finalTotal(): number {
    return Math.max(0, this.cart.totalAmount() - this.couponAmount());
  }

  clearCoupon(): void {
    if (!this.appliedCouponCode) return;
    this.appliedCouponCode = '';
    this.appliedCouponDiscount = 0;
    this.toast.show('Coupon removed.');
  }

  goToCheckout(): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login is required to checkout.');
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/cart' } });
      return;
    }

    void this.router.navigateByUrl('/checkout');
  }

  continueShopping(): void {
    void this.router.navigateByUrl('/');
  }

  openItemDetails(item: { productId: number; isSoftware?: boolean; productPlanId?: number; durationInMonths?: number; planName?: string }): void {
    const productId = Number(item.productId);
    if (!Number.isFinite(productId) || productId <= 0) return;
    if (this.isSoftwareItem(item)) {
      void this.router.navigate(['/products', productId], { queryParams: { from: 'software' } });
      return;
    }
    void this.router.navigate(['/products', productId]);
  }
}


