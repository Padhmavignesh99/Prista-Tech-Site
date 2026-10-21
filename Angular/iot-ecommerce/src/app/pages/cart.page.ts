import { Component } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CartItem, CartService } from '../core/cart.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

interface CartRow {
  key: string;
  isCombo: boolean;
  title: string;
  items: CartItem[];
}

@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [CurrencyPipe, FormsModule],
  template: `
    <section
      class="cart-shell"
      [class.is-empty]="cart.items().length === 0"
      [class.has-items]="cart.items().length > 0">
      <div class="cart-card">
        @if (cart.items().length === 0) {
          <div class="empty-wrap">
            <div class="empty-card">
              <div class="empty-icon" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none">
                  <path d="M8 12h8l5.4 29.2a5 5 0 0 0 4.9 4.1h24.5a5 5 0 0 0 4.8-3.8L60 22H19" />
                  <circle cx="27" cy="54" r="3" /><circle cx="50" cy="54" r="3" />
                  <path d="M30 31h18M39 22v18" />
                </svg>
              </div>
              <h2>Your cart is empty</h2>
              <p>Looks like you haven’t added anything yet.</p>
              <button type="button" class="continue primary" (click)="continueShopping()">Continue Shopping</button>
            </div>
          </div>
        } @else {
          <div class="cart-left">
            <div class="cart-header">
              <h2>Shopping Cart</h2>
              <span class="item-count">{{ cartHeaderLabel() }}</span>
            </div>

            <div class="head-row">
              <span class="head product">Product Details</span>
              <span class="head qty">Qty / Plan</span>
              <span class="head price">Price</span>
              <span class="head total">Total</span>
              <span class="head remove"></span>
            </div>

            @for (row of cartRows(); track row.key) {
              @if (row.isCombo) {
                <div class="item-row combo-row">
                  <div class="col product combo-product">
                    <span class="combo-thumbs" aria-hidden="true">
                      @for (item of row.items.slice(0, 4); track item.lineKey) {
                        <img class="thumb" [src]="item.imageUrl || placeholderImage" alt="" />
                      }
                    </span>
                    <span class="info">
                      <span class="combo-kicker">Combo Offer</span>
                      <a class="product-name-link combo-title" [attr.href]="comboDetailsUrl(row)" (click)="$event.preventDefault(); openComboDetails(row)">{{ row.title }}</a>
                      <span class="combo-product-links">
                        @for (item of comboProductItems(row); track item.lineKey; let last = $last) {
                          <a class="product-name-link combo-product-name" [attr.href]="productDetailsUrl(item)" (click)="$event.preventDefault(); openItemDetails(item)">{{ item.name }}</a>
                          @if (!last) { <span class="combo-separator" aria-hidden="true"> + </span> }
                        }
                      </span>
                      @if (comboPlanNames(row); as plans) { <span class="plan-meta">{{ plans }}</span> }
                    </span>
                  </div>
                  <div class="col qty"><span class="plan-duration">1 Combo</span></div>
                  <div class="col price money-col"><div class="money">{{ comboTotal(row) | currency:'INR' }}</div></div>
                  <div class="col total money-col"><div class="money">{{ comboTotal(row) | currency:'INR' }}</div></div>
                  <div class="col remove-col"><button type="button" class="trash-btn" (click)="cart.remove(row.items[0].lineKey)" aria-label="Remove combo offer"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4h6v2" /></svg></button></div>
                </div>
              } @else {
                @let item = row.items[0];
                <div class="item-row">
                  <div class="col product">
                    <img class="thumb" [src]="item.imageUrl || placeholderImage" [alt]="item.name" />
                    <span class="info">
                      <a class="product-name-link" [attr.href]="productDetailsUrl(item)" (click)="$event.preventDefault(); openItemDetails(item)">{{ item.name }}</a>
                      @if (item.planName || item.durationInMonths) {
                        <span class="plan-meta"><span class="plan-kind" [class.group]="item.isGroupPlan">{{ item.isGroupPlan ? 'Group plan' : 'Individual plan' }}</span>{{ item.planName || 'Plan' }}@if (item.durationInMonths) { ({{ item.durationInMonths }} month{{ item.durationInMonths! > 1 ? 's' : '' }}) }</span>
                      }
                    </span>
                  </div>
                  <div class="col qty">
                    @if (isSoftwareItem(item)) { <span class="plan-duration">Plan Duration: {{ planDurationLabel(item) }}</span> }
                    @else { <button type="button" class="qty-btn" (click)="cart.decrement(item.lineKey)">-</button><span class="qty-val">{{ item.quantity }}</span><button type="button" class="qty-btn" (click)="cart.increment(item.lineKey)">+</button> }
                  </div>
                  <div class="col price money-col"><div class="money">{{ item.price | currency:'INR' }}</div></div>
                  <div class="col total money-col"><div class="money">{{ item.price * item.quantity | currency:'INR' }}</div></div>
                  <div class="col remove-col"><button type="button" class="trash-btn" (click)="cart.remove(item.lineKey)" aria-label="Remove item"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4h6v2" /></svg></button></div>
                </div>
              }
            }

            <button type="button" class="continue" (click)="continueShopping()">Continue Shopping</button>
          </div>

          <div class="summary">
            <h3>Order Summary</h3>
            <div class="summary-line"><span>{{ hasOnlyComboRows() ? 'Combo Offers' : 'Items' }}</span><strong>{{ cart.totalItems() }}</strong></div>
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
      background: #f4f6f8;
      min-height: calc(100vh - var(--header-height, 5.3rem));
      padding: 1rem 3rem;
      display: flex;
      justify-content: center;
    }
    .cart-shell.is-empty {
      background-color: #e8eef3;
      background-image: url('/my-apps-office-background.jpeg');
      background-position: center center;
      background-repeat: no-repeat;
      background-size: cover;
    }
    .cart-card {
      width: 100%;
      max-width: 1700px;
      background: transparent;
      border-radius: 0;
      box-shadow: none;
      display: grid;
      grid-template-columns: 2.4fr 1fr;
      column-gap: 1.25rem;
    }
    .is-empty .cart-card { grid-template-columns: 1fr; }
    .cart-left { padding: 1rem 1rem; }
    .summary {
      padding: 1rem 1rem;
      background: #fff;
      display: grid;
      gap: .7rem;
      border: 1px solid rgba(255, 255, 255, .82);
      border-radius: 1.35rem;
      box-shadow: 0 14px 38px rgba(15, 23, 42, .16);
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
    .head-row { font-size: .76rem; text-transform: uppercase; color: #737985; letter-spacing: .05em; padding: 0 .95rem .55rem; text-align: center; }
    .head-row .product { text-align: left; }
    .item-row {
      padding: 1rem;
      margin-bottom: 1rem;
      border: 1px solid rgba(255, 255, 255, .82);
      border-radius: 1.35rem;
      background: #fff;
      box-shadow: 0 14px 38px rgba(15, 23, 42, .16);
      gap: .3rem;
    }
    .col { display: flex; align-items: center; gap: .6rem; }
    .product { gap: .8rem; }
    .thumb { width: 60px; height: 60px; object-fit: cover; border-radius: .45rem; border: 1px solid #e2e5ea; }
    .info { display: grid; gap: .25rem; }
    .product-name-link {
      width: fit-content;
      max-width: 100%;
      border: 0;
      background: transparent;
      padding: 0;
      color: #1e1f26;
      font: inherit;
      font-weight: 700;
      line-height: 1.35;
      text-align: left;
      text-decoration: none;
      cursor: pointer;
      box-shadow: none;
      text-shadow: none;
    }
    .product-name-link:hover,
    .product-name-link:focus-visible {
      color: #e84b20;
      text-decoration: underline;
      text-underline-offset: .18em;
    }
    .product-name-link:focus-visible { outline: 2px solid #e84b20; outline-offset: 3px; border-radius: .2rem; }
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
    .combo-product { min-width: 0; }
    .combo-thumbs { display:grid; grid-template-columns:repeat(2,34px); flex:0 0 74px; gap:3px; }
    .combo-thumbs .thumb { width:34px; height:34px; border-radius:.35rem; }
    .combo-kicker { color:#e84b20; font-size:.7rem; font-weight:900; letter-spacing:.09em; text-transform:uppercase; }
    .combo-title { font-size:1.05rem; }
    .combo-product-links { display:flex; align-items:baseline; flex-wrap:wrap; color:#34445a; font-size:.83rem; font-weight:800; line-height:1.4; }
    .combo-product-name { color:#34445a; font-size:inherit; font-weight:800; }
    .combo-separator { padding:0 .22rem; }
    .money-col small { color:#6b7280; font-size:.68rem; font-weight:800; text-transform:uppercase; }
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
    .empty-wrap { grid-column: 1 / -1; display: grid; place-items: center; min-height: calc(100vh - var(--header-height, 5.3rem) - 2rem); }
    .empty-card {
      background: rgba(255, 255, 255, .94);
      border: 1px solid rgba(255, 255, 255, .82);
      border-radius: 1.35rem;
      padding: 2.5rem 2rem;
      text-align: center;
      box-shadow: 0 14px 38px rgba(15, 23, 42, .2);
      backdrop-filter: blur(8px);
      display: grid;
      gap: 1.2rem;
      min-width: min(440px, 90vw);
    }
    .empty-card h2 { margin: 0; font-size: 1.45rem; color: #1c1e24; }
    .empty-icon { width: 4.5rem; height: 4.5rem; margin: 0 auto; border-radius: 50%; background: #fff0f0; display: grid; place-items: center; color: #c90000; }
    .empty-icon svg { width: 2.7rem; height: 2.7rem; stroke: currentColor; stroke-width: 2.3; stroke-linecap: round; stroke-linejoin: round; }
    .empty-card p { margin: -.65rem 0 0; color: #6c727b; font-size: .95rem; }
    .continue.primary {
      background: #c90000 !important;
      color: #fff !important;
      border: none;
      padding: .9rem 1.2rem;
      border-radius: .65rem;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 10px 20px rgba(224,49,49,.18);
    }
    .continue.primary:hover { background: #a90000 !important; }
    @media (max-width: 700px) {
      .cart-shell {
        min-height: calc(100dvh - 4rem);
        padding: 0 0 2rem;
        background: #f4f8fc;
      }
      .cart-shell.is-empty {
        padding-bottom: 0;
        background-color: #e8eef3;
        background-image: url('/my-apps-office-background.jpeg');
        background-position: center center;
        background-repeat: no-repeat;
        background-size: cover;
      }
      .cart-card {
        display: block;
        width: 100%;
        max-width: none;
        background: transparent;
      }
      .cart-left { padding: 1.25rem .9rem 0; }
      .cart-header {
        grid-template-columns: 1fr auto;
        gap: .2rem .75rem;
        margin: 0 .15rem 1rem;
      }
      h2 { font-size: 1.35rem; }
      .cart-header h2 { grid-column: 1; }
      .cart-header .item-count { grid-column: 2; font-size: .86rem; }
      .head-row { display: none; }
      .item-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: .85rem;
        align-items: start;
        margin-bottom: .85rem;
        padding: 1rem;
        background: #fff;
        border: 1px solid rgba(255, 255, 255, .82);
        border-radius: 1.15rem;
        box-shadow: 0 12px 28px rgba(15, 23, 42, .16);
      }
      .item-row .product { grid-column: 1 / -1; min-width: 0; }
      .thumb { width: 4.7rem; height: 4.7rem; flex: 0 0 4.7rem; border-radius: .75rem; }
      .info { min-width: 0; gap: .35rem; }
      .product-name-link { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; font-size: 1rem; line-height: 1.35; }
      .plan-meta { font-size: .76rem; line-height: 1.35; }
      .item-row .qty { grid-column: 1; justify-content: flex-start; }
      .qty-btn { width: 2.15rem; height: 2.15rem; border-radius: 50%; background: #f4f6f9 !important; color: #18222c !important; box-shadow: none; }
      .qty-val { font-size: 1rem; }
      .item-row .price { grid-column: 1; justify-content: flex-start; font-size: 1.15rem; color: #c90000; }
      .item-row .total { display: none; }
      .combo-thumbs { grid-template-columns:repeat(2,32px); flex-basis:68px; }
      .combo-thumbs .thumb { width:32px; height:32px; }
      .remove-col { grid-column: 2; grid-row: 2 / span 2; align-self: center; }
      .trash-btn { width: 2.25rem; height: 2.25rem; border: 0; background: #fff0f0 !important; color: #9f2929 !important; box-shadow: none; }
      .trash-btn svg { width: 1.25rem; height: 1.25rem; }
      .continue:not(.primary) { display: block; margin: .3rem auto 1.1rem; color: #b40000 !important; background: transparent !important; box-shadow: none; }
      .summary {
        width: 100%;
        min-width: 0;
        max-width: none;
        max-height: none;
        padding: 1.35rem 1.1rem calc(1.5rem + env(safe-area-inset-bottom));
        border: 0;
        border-radius: 1.75rem 1.75rem 0 0;
        background: #fff;
        box-shadow: 0 -10px 28px rgba(32, 53, 74, .08);
        gap: .8rem;
      }
      .summary h3 { font-size: 1.2rem; }
      .summary-line { font-size: .95rem; color: #493b3b; }
      .summary-line.total { padding-top: .95rem; margin-top: .35rem; font-size: 1.15rem; }
      .summary-line.total strong { font-size: 1.4rem; color: #c90000; }
      .promo-block { grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .55rem; }
      .promo-block label { display: none; }
      .promo-input { min-width: 0; height: 3rem; padding: .65rem .8rem; border: 1px solid #efb5b5; border-radius: .75rem; font-size: .95rem; }
      .apply-btn { height: 3rem; min-width: 5rem; padding: .55rem .9rem; background: #c90000 !important; color: #fff !important; border-radius: .75rem; box-shadow: 0 7px 14px rgba(201,0,0,.18); }
      .checkout-btn { height: 3.4rem; margin-top: .45rem; border-radius: 1rem; background: #c90000 !important; color: #fff !important; font-size: 1rem; box-shadow: 0 8px 18px rgba(201,0,0,.2); }
      .empty-wrap { min-height: calc(100dvh - 7rem); padding: 1rem; }
      .empty-card { width: min(100%, 22rem); min-width: 0; padding: 2.25rem 1.25rem; border-radius: 1.25rem; border-color: #f3dede; box-shadow: 0 12px 28px rgba(28,49,72,.08); }
      .empty-card h2 { font-size: 1.35rem; }
      .empty-card p { font-size: .88rem; }
      .empty-card .continue.primary { width: 100%; min-height: 3.1rem; font-size: .95rem; }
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

  readonly cartRows = computed<CartRow[]>(() => {
    const rows: CartRow[] = [];
    const combos = new Map<string, CartRow>();
    for (const item of this.cart.items()) {
      if (!item.comboLinkId) {
        rows.push({ key: item.lineKey, isCombo: false, title: item.name, items: [item] });
        continue;
      }
      let row = combos.get(item.comboLinkId);
      if (!row) {
        row = { key: item.comboLinkId, isCombo: true, title: item.comboTitle?.trim() || '', items: [] };
        combos.set(item.comboLinkId, row);
        rows.push(row);
      }
      row.items.push(item);
    }
    for (const row of rows) {
      if (row.isCombo && !row.title) row.title = row.items.map(item => item.name).join(' + ');
    }
    return rows;
  });
  readonly hasOnlyComboRows = computed(() => this.cartRows().length > 0 && this.cartRows().every(row => row.isCombo));

  constructor(
    readonly cart: CartService,
    private readonly auth: AuthService,
    private readonly toast: ToastService,
    private readonly router: Router
  ) {}

  comboProductItems(row: CartRow): CartItem[] {
    const seen = new Set<string>();
    return row.items.filter(item => {
      const key = `${item.productId}:${item.name}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  comboPlanNames(row: CartRow): string {
    return row.items.filter(item => this.isSoftwareItem(item)).map(item => {
      const type = item.isGroupPlan ? 'Group plan' : 'Individual plan';
      return item.durationInMonths ? `${item.name}: ${type} (${item.durationInMonths} months)` : `${item.name}: ${type}`;
    }).join(' · ');
  }

  comboSubtotal(row: CartRow): number {
    return row.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  comboTotal(row: CartRow): number {
    const subtotal = this.comboSubtotal(row);
    const discount = Number(row.items[0]?.comboDiscountPercent || 0);
    return subtotal * (1 - Math.max(0, discount) / 100);
  }

  cartHeaderLabel(): string {
    const rows = this.cartRows();
    if (rows.length === 1 && rows[0].isCombo) return rows[0].title;
    return `Items: ${this.cart.totalItems()}`;
  }

  openComboDetails(row: CartRow): void {
    const offerId = Number(row.items[0]?.comboOfferId);
    if (Number.isFinite(offerId) && offerId > 0) void this.router.navigate(['/combo-offers', offerId], { queryParams: { from: 'cart' } });
  }

  comboDetailsUrl(row: CartRow): string {
    const offerId = Number(row.items[0]?.comboOfferId);
    return Number.isFinite(offerId) && offerId > 0 ? `/combo-offers/${offerId}?from=cart` : '/cart';
  }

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

  productDetailsUrl(item: { productId: number; isSoftware?: boolean; productPlanId?: number; durationInMonths?: number; planName?: string }): string {
    const productId = Number(item.productId);
    if (!Number.isFinite(productId) || productId <= 0) return '/products';
    return this.isSoftwareItem(item) ? `/products/${productId}?from=software` : `/products/${productId}`;
  }
}


