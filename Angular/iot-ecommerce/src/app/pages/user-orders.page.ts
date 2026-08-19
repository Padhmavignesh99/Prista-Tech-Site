import { Component, OnInit, computed, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Order } from '../core/models';
import { ToastService } from '../core/toast.service';

type OrderSort = 'newest' | 'oldest' | 'amount-asc' | 'amount-desc';

@Component({
  selector: 'app-user-orders-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, FormsModule],
  template: `
    <section class="orders-shell">
      <div class="account-layout">
        <aside class="account-sidebar">
          <h1>My Account</h1>
          <p>Manage your orders and settings</p>
          <nav>
            <a class="active" routerLink="/my-orders"><span class="side-icon material-symbols-outlined" aria-hidden="true">receipt_long</span>Orders</a>
            <a routerLink="/profile"><span class="side-icon">♙</span>Profile</a>
            <a routerLink="/account/addresses"><span class="side-icon">⌖</span>Addresses</a>
            <a routerLink="/account/payments"><span class="side-icon">▣</span>Payments</a>
          </nav>
        </aside>
        <main class="orders-main">
          <p class="breadcrumb">
            <a routerLink="/account">Account</a>
            <span class="sep">/</span>
            <span class="active">My Orders</span>
          </p>
          <h2>Order History</h2>
          <p class="order-description"><span class="desktop-order-description">Check the status of recent orders, manage returns, and discover similar products.</span><span class="mobile-order-description">Track, return, or buy items again.</span></p>
          <div class="mobile-status-tabs" role="tablist" aria-label="Order status filters">
            <button type="button" [class.active]="statusFilter() === 0" (click)="setStatusFilter(0)">All Orders</button>
            <button type="button" [class.active]="statusFilter() === 1 || statusFilter() === 2" (click)="setStatusFilter(2)">Processing</button>
            <button type="button" [class.active]="statusFilter() === 3" (click)="setStatusFilter(3)">Shipped</button>
            <button type="button" [class.active]="statusFilter() === 4" (click)="setStatusFilter(4)">Delivered</button>
          </div>

      <div class="toolbar">
        <label class="order-search-control">
          <span class="sr-only">Search by order id</span>
          <input
            type="text"
            [ngModel]="searchText()"
            (ngModelChange)="setSearchText($event)"
            placeholder="Search by order id" />
        </label>
        <select [ngModel]="statusFilter()" (ngModelChange)="setStatusFilter($event)">
          <option [ngValue]="0">All Status</option>
          <option [ngValue]="1">Pending</option>
          <option [ngValue]="2">Confirmed</option>
          <option [ngValue]="3">Shipped</option>
          <option [ngValue]="4">Delivered</option>
          <option [ngValue]="5">Cancelled</option>
          <option [ngValue]="6">Returned</option>
        </select>
        <select [ngModel]="paymentFilter()" (ngModelChange)="setPaymentFilter($event)">
          <option [ngValue]="0">All Payments</option>
          <option [ngValue]="1">Unpaid</option>
          <option [ngValue]="2">Paid</option>
          <option [ngValue]="3">Failed</option>
          <option [ngValue]="4">Refunded</option>
        </select>
        <select [ngModel]="sortBy()" (ngModelChange)="setSortBy($event)">
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="amount-asc">Amount Low-High</option>
          <option value="amount-desc">Amount High-Low</option>
        </select>
        <button type="button" class="btn-view btn-inline" (click)="resetFilters()">Reset Filters</button>
      </div>

      @if (orders().length === 0) {
        <p>No orders found.</p>
      } @else if (filteredOrders().length === 0) {
        <p>No orders match your filters.</p>
      } @else {
        <div class="order-list">
          @for (o of pagedOrders(); track o.id) {
            <article class="order-card">
              <div class="order-topline">
                <div>
                  <h3>Order #{{ o.id }}</h3>
                  <p>Placed on {{ o.createdAtUtc | date: 'mediumDate' }}</p>
                </div>
                <div class="order-total">
                  <span class="status-pill" [class]="statusClass(o.status)"><i></i>{{ statusLabel(o.status) }}</span>
                  <strong>{{ o.totalAmount | currency: 'INR' }}</strong>
                </div>
              </div>
              <div class="order-divider"></div>
              <div class="order-products">
                <div class="product-stack" aria-hidden="true">
                  @for (item of o.items.slice(0, 2); track item.id) {
                    <img [src]="orderPlaceholderImage" alt="" />
                  }
                </div>
                <div class="product-summary">
                  @if (o.items.length > 0) { <strong class="mobile-product-title">Product #{{ o.items[0].productId }}</strong> }
                  <strong class="order-item-count">{{ o.items.length }} {{ o.items.length === 1 ? 'item' : 'items' }} in this order</strong>
                  <span>{{ paymentLabel(o.paymentStatus) }} · {{ statusLabel(o.status) }}</span>
                  @if (o.items.length > 0) { <strong class="mobile-item-price">{{ o.items[0].unitPrice | currency: 'INR' }}</strong> }
                </div>
              </div>
              <div class="order-divider"></div>
              <div class="order-actions">
                <button type="button" class="btn-view btn-inline" [routerLink]="['/orders', o.id]">View Details</button>
                @if (canCancelOrder(o)) {
                  <button type="button" class="btn-cancel btn-inline" [disabled]="cancellingOrderId() === o.id" (click)="openCancelDialog(o)">
                    {{ cancellingOrderId() === o.id ? 'Cancelling...' : 'Cancel Order' }}
                  </button>
                } @else if (canReturnOrder(o)) {
                  <button type="button" class="btn-return btn-inline" [disabled]="cancellingOrderId() === o.id" (click)="openReturnDialog(o)">
                    {{ cancellingOrderId() === o.id ? 'Processing...' : 'Return Items' }}
                  </button>
                } @else {
                  <button type="button" class="btn-track btn-inline" [routerLink]="['/orders', o.id]">Track Order</button>
                }
              </div>
            </article>
          }
        </div>
        <nav class="pagination" aria-label="Orders pagination">
          <button type="button" class="page-control" [disabled]="currentPage() === 1" (click)="goToPage(currentPage() - 1)">Previous</button>
          @for (page of pageNumbers(); track page) {
            <button type="button" class="page-number" [class.active]="page === currentPage()" [attr.aria-current]="page === currentPage() ? 'page' : null" (click)="goToPage(page)">{{ page }}</button>
          }
          <button type="button" class="page-control" [disabled]="currentPage() === totalPages()" (click)="goToPage(currentPage() + 1)">Next</button>
        </nav>
      }

        </main>
      </div>

      @if (cancelOrderTarget()) {
        <div class="dialog-overlay" (click)="closeCancelDialog()">
          <div class="dialog-card" (click)="$event.stopPropagation()">
            <h3>{{ actionType() === 'return' ? 'Return Order' : 'Cancel Order' }} #{{ cancelOrderTarget()!.id }}</h3>
            <p>Please enter {{ actionType() === 'return' ? 'return' : 'cancellation' }} reason:</p>
            <textarea
              [ngModel]="cancelReason()"
              (ngModelChange)="cancelReason.set(($event || '').toString())"
              placeholder="Change of plans"></textarea>
            <div class="dialog-actions">
              <button type="button" class="btn-no" (click)="closeCancelDialog()">No</button>
              <button type="button" class="btn-yes" (click)="confirmCancelOrder()">
                {{ actionType() === 'return' ? 'Yes, Return' : 'Yes, Cancel' }}
              </button>
            </div>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .orders-shell { max-width: 1400px; margin: 0 auto; background: #f6f8fa; padding: 0; color: #0b1724; }
    .account-layout { display: block; min-height: 920px; }
    .account-sidebar { display: none; }
    .account-sidebar h1 { margin: 0; font-size: 1.6rem; color: #0b1724; }
    .account-sidebar p { margin: .25rem 0 3.5rem; font-size: .82rem; color: #343b43; }
    .account-sidebar nav { display: grid; gap: .55rem; }
    .account-sidebar nav a { display: flex; align-items: center; gap: .85rem; min-height: 3.35rem; padding: .7rem 1rem; border-radius: .55rem; color: #202a34; text-decoration: none; font-size: .95rem; letter-spacing: .04em; }
    .account-sidebar nav a.active { background: #061a2b; color: #fff; font-weight: 700; }
    .side-icon { width: 1.2rem; font-size: 1.45rem; line-height: 1; text-align: center; }
    .orders-main { min-width: 0; padding: 3.5rem 3.3rem 4rem; }
    .breadcrumb {
      margin: 0 0 .9rem;
      font-size: 1.28rem;
      font-weight: 500;
      color: #2f2f2f;
      line-height: 1.2;
    }
    .breadcrumb a {
      color: inherit;
      text-decoration: none;
    }
    .breadcrumb .sep {
      padding: 0 .45rem;
      color: #444;
      font-weight: 400;
    }
    .breadcrumb .active {
      color: #e30000;
    }
    h2 { margin: .2rem 0 .7rem; color: #101820; font-size: 2rem; font-weight: 500; }
    .order-description { margin: 0; color: #20262d; font-size: 1rem; }
    .mobile-order-title, .mobile-order-description { display: none; }
    .mobile-product-title, .mobile-item-price { display: none; }
    .mobile-status-tabs { display: none; }
    .pagination { display: flex; justify-content: flex-end; align-items: center; gap: .45rem; margin-top: 3rem; }
    .pagination button { min-width: 2.35rem; height: 2.35rem; padding: .35rem .7rem; border: 1px solid #bcc5ce !important; border-radius: .35rem; background: #fff !important; color: #172432 !important; box-shadow: none; font-size: .82rem; }
    .pagination .page-number.active { background: #061a2b !important; border-color: #061a2b !important; color: #fff !important; font-weight: 800; }
    .pagination button:disabled { opacity: .45; cursor: not-allowed; }
    .toolbar { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr auto; gap: .55rem; margin-top: 1.5rem; margin-bottom: .8rem; }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    input, select { min-height: 2.65rem; border: 1px solid #bcc5ce; border-radius: .35rem; padding: .45rem .7rem; background: #fff; color: #172432; }
    .order-list { display: grid; gap: 1.35rem; margin-top: 2rem; }
    .order-card { background: #fff; border: 1px solid #bbc3cc; border-radius: .65rem; padding: 1.55rem 1.7rem 1.65rem; }
    .order-topline { display: flex; justify-content: space-between; align-items: start; gap: 1rem; }
    .order-topline h3 { margin: 0; font-size: 1.05rem; color: #101820; }
    .order-topline p { margin: .15rem 0 0; font-size: .82rem; color: #343b43; }
    .order-total { display: flex; align-items: center; gap: 1rem; }
    .order-total strong { font-size: 1.1rem; color: #101820; white-space: nowrap; }
    .status-pill { display: inline-flex; align-items: center; gap: .45rem; padding: .35rem .75rem; border-radius: 999px; background: #dceafb; color: #33465a; font-size: .82rem; white-space: nowrap; }
    .status-pill i { width: .5rem; height: .5rem; border-radius: 50%; background: #566b80; }
    .status-pill.delivered, .status-pill.cancelled, .status-pill.returned { background: #e5e7e9; }
    .status-pill.delivered i { background: #70757a; }
    .status-pill.pending, .status-pill.confirmed { background: #f6ead5; }
    .status-pill.pending i, .status-pill.confirmed i { background: #ba7c22; }
    .order-divider { height: 1px; background: #c6cbd0; margin: 1.55rem 0 1.35rem; }
    .order-products { display: flex; align-items: center; gap: 1.3rem; min-height: 3.7rem; }
    .product-stack { display: flex; flex: 0 0 auto; }
    .product-stack img { width: 4.35rem; height: 4.35rem; object-fit: cover; border-radius: .25rem; border: 1px solid #e2e5e8; }
    .product-stack img + img { margin-left: -1px; }
    .product-summary { display: grid; gap: .15rem; }
    .product-summary strong { font-size: .95rem; font-weight: 500; letter-spacing: .02em; }
    .product-summary span { font-size: .8rem; color: #454b52; }
    .order-actions { display: flex; justify-content: flex-end; gap: .7rem; }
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
    .btn-inline {
      margin: 0;
      width: 100%;
      padding: 5px 10px;
    }
    .order-actions .btn-inline { width: auto; min-width: 9.8rem; min-height: 2.65rem; margin: 0; border: 1px solid #e30000 !important; border-radius: .35rem; color: #e30000 !important; background: #fff !important; box-shadow: 0 5px 12px rgba(0,0,0,.08); }
    .order-actions .btn-track, .order-actions .btn-return { background: #e30000 !important; color: #fff !important; border-color: #e30000 !important; }
    .order-actions .btn-inline:hover:not(:disabled), .toolbar .btn-view:hover:not(:disabled) { background: #f59e0b !important; color: #fff !important; border-color: #f59e0b !important; }
    .toolbar .btn-view { width: auto; min-height: 2.65rem; margin: 0; padding: .45rem .9rem; border: 1px solid #e30000 !important; border-radius: .35rem; color: #e30000 !important; background: #fff !important; box-shadow: 0 5px 12px rgba(0,0,0,.08); }
    .row-actions {
      display: grid;
      grid-template-columns: 90px 140px;
      align-items: center;
      justify-content: end;
      gap: .45rem;
      min-height: 2.35rem;
    }
    .btn-cancel {
      color: #fff;
      background-color: #c0392b;
      font-weight: 600;
      box-shadow: 0 5px 10px #4846461f;
      border: none;
      border-radius: 5px;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 108px;
      cursor: pointer;
    }
    .btn-cancel:hover:not(:disabled) {
      background-color: #a93226;
    }
    .btn-return {
      color: #fff;
      background-color: #0f6f83;
      font-weight: 600;
      box-shadow: 0 5px 10px #4846461f;
      border: none;
      border-radius: 5px;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 118px;
      cursor: pointer;
    }
    .btn-return:hover:not(:disabled) {
      background-color: #0a5361;
    }
    .btn-cancel:disabled {
      opacity: .7;
      cursor: not-allowed;
    }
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
    @media (max-width: 767px) {
      .orders-shell { max-width: none; padding: 0; background: #f4f8fc; }
      .account-layout { display: block; min-height: 0; }
      .account-sidebar { display: none; }
      .orders-main { padding: 1.2rem .9rem 2.5rem; }
      .breadcrumb { display: block; margin: 0 0 1.25rem; font-size: 1rem; line-height: 1.2; font-weight: 500; text-transform: none; color: #20262d; }
      .breadcrumb .sep { padding: 0 .35rem; color: #20262d; }
      .breadcrumb .active { color: #e30000; }
      h2 { font-size: 1.8rem; margin-bottom: .5rem; }
      .desktop-order-title, .desktop-order-description { display: none; }
      .mobile-order-title, .mobile-order-description { display: inline; }
      .order-description { font-size: 1rem; line-height: 1.45; color: #303943; }
      .toolbar { grid-template-columns: 1fr; gap: .5rem; margin-top: 1rem; margin-bottom: 1rem; }
      .toolbar { display: none !important; }
      .mobile-status-tabs { display: none; }
      .mobile-status-tabs::-webkit-scrollbar { display: none; }
      .mobile-status-tabs button { flex: 0 0 auto; min-width: 8.2rem; height: 2.35rem; padding: .35rem 1rem; border: 0 !important; border-radius: 999px; background: #e5e7e9 !important; color: #303943 !important; box-shadow: none; font-size: .85rem; font-weight: 500; }
      .mobile-status-tabs button.active { background: #061a2b !important; color: #fff !important; }
      .order-list { margin-top: 1rem; gap: .9rem; }
      .pagination { justify-content: flex-end; margin-top: 2rem; gap: .3rem; }
      .pagination button { min-width: 2.1rem; padding: .3rem .5rem; font-size: .75rem; }
      .order-card { padding: 1rem; border-color: #dde5ed; border-radius: 1rem; box-shadow: 0 6px 14px rgba(24,50,78,.06); }
      .order-topline { gap: .5rem; }
      .order-topline h3 { font-size: .95rem; }
      .order-topline p { font-size: .74rem; }
      .order-total { flex-direction: column-reverse; align-items: flex-end; gap: .35rem; }
      .order-total strong { font-size: 1rem; }
      .status-pill { padding: .25rem .55rem; font-size: .7rem; }
      .order-divider { margin: 1rem 0; }
      .order-products { gap: .8rem; }
      .product-stack img { width: 3.8rem; height: 3.8rem; }
      .product-summary strong { font-size: .86rem; }
      .product-summary span { font-size: .72rem; }
      .product-summary .mobile-product-title { display: block; font-size: .9rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 12rem; }
      .product-summary .order-item-count { display: none; }
      .product-summary .mobile-item-price { display: block; margin-top: .15rem; font-size: 1.1rem; color: #101820; }
      .order-actions { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; }
      .order-actions .btn-inline { min-width: 0; width: 100%; min-height: 2.5rem; font-size: .78rem; }
    }
    @media (max-width: 950px) { .toolbar { grid-template-columns: 1fr; } }
    .orders-shell .toolbar { display: grid !important; }
    .orders-shell .order-actions .btn-cancel,
    .orders-shell .order-actions .btn-view { background: #fff !important; color: #e30000 !important; border: 1px solid #e30000 !important; }
    .orders-shell .order-actions .btn-return,
    .orders-shell .order-actions .btn-track { background: #fff !important; color: #e30000 !important; border: 1px solid #e30000 !important; }
    .orders-shell .order-actions .btn-inline:hover:not(:disabled),
    .orders-shell .toolbar .btn-view:hover:not(:disabled) { background: #e30000 !important; color: #fff !important; border-color: #e30000 !important; }
    .orders-shell .pagination button { min-width: 2.35rem; min-height: 2.35rem; border: 1px solid #e30000 !important; border-radius: .35rem; background: #fff !important; color: #e30000 !important; box-shadow: none; }
    .orders-shell .pagination button:hover:not(:disabled),
    .orders-shell .pagination .page-number.active { background: #e30000 !important; color: #fff !important; border-color: #e30000 !important; }
    .orders-shell .pagination button:disabled { background: #fff !important; color: #e30000 !important; border-color: #e30000 !important; opacity: .45; }
    @media (max-width: 767px) { .orders-shell .toolbar { display: none !important; } }
  `
})
export class UserOrdersPageComponent implements OnInit {
  readonly orderPlaceholderImage =
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=240&q=60';
  readonly pageSize = 5;
  readonly orders = signal<Order[]>([]);
  readonly currentPage = signal(1);
  readonly searchText = signal('');
  readonly statusFilter = signal(0);
  readonly paymentFilter = signal(0);
  readonly sortBy = signal<OrderSort>('newest');
  readonly cancellingOrderId = signal<number | null>(null);
  readonly cancelOrderTarget = signal<Order | null>(null);
  readonly cancelReason = signal('');
  readonly actionType = signal<'cancel' | 'return'>('cancel');

  readonly filteredOrders = computed(() => {
    const q = this.searchText().trim().toLowerCase();
    const list = this.orders().filter((order) => {
      const queryMatch = !q || String(order.id).includes(q);
      const statusMatch = this.statusFilter() === 0 || order.status === this.statusFilter();
      const paymentMatch = this.paymentFilter() === 0 || order.paymentStatus === this.paymentFilter();
      return queryMatch && statusMatch && paymentMatch;
    });

    return [...list].sort((a, b) => {
      switch (this.sortBy()) {
        case 'oldest':
          return new Date(a.createdAtUtc).getTime() - new Date(b.createdAtUtc).getTime();
        case 'amount-asc':
          return a.totalAmount - b.totalAmount;
        case 'amount-desc':
          return b.totalAmount - a.totalAmount;
        default:
          return new Date(b.createdAtUtc).getTime() - new Date(a.createdAtUtc).getTime();
      }
    });
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredOrders().length / this.pageSize)));
  readonly pagedOrders = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredOrders().slice(start, start + this.pageSize);
  });
  readonly pageNumbers = computed(() => Array.from({ length: this.totalPages() }, (_, index) => index + 1));

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly toast: ToastService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login is required.');
      void this.router.navigateByUrl('/login');
      return;
    }

    this.loadOrders();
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

  statusClass(status: number): string {
    return this.statusLabel(status).toLowerCase();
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

  toNumber(value: unknown): number {
    const num = Number(value);
    return Number.isFinite(num) ? num : 0;
  }

  setSortBy(value: unknown): void {
    const raw = (value || '').toString();
    if (raw === 'oldest' || raw === 'amount-asc' || raw === 'amount-desc' || raw === 'newest') {
      this.sortBy.set(raw);
      this.currentPage.set(1);
      return;
    }
    this.sortBy.set('newest');
    this.currentPage.set(1);
  }

  setSearchText(value: unknown): void {
    this.searchText.set((value || '').toString());
    this.currentPage.set(1);
  }

  setStatusFilter(value: unknown): void {
    this.statusFilter.set(this.toNumber(value));
    this.currentPage.set(1);
  }

  setPaymentFilter(value: unknown): void {
    this.paymentFilter.set(this.toNumber(value));
    this.currentPage.set(1);
  }

  resetFilters(): void {
    this.searchText.set('');
    this.statusFilter.set(0);
    this.paymentFilter.set(0);
    this.sortBy.set('newest');
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    this.currentPage.set(Math.max(1, Math.min(page, this.totalPages())));
  }

  canCancelOrder(order: Order): boolean {
    const status = this.normalizeOrderStatus(order.status);
    return status > 0 && status < 3;
  }

  canReturnOrder(order: Order): boolean {
    const status = this.normalizeOrderStatus(order.status);
    if (status !== 4) {
      return false;
    }
    const deliveredAt = this.parseUtcDate(order.updatedAtUtc);
    if (!deliveredAt) {
      return false;
    }
    return Date.now() <= deliveredAt.getTime() + 7 * 24 * 60 * 60 * 1000;
  }

  openCancelDialog(order: Order): void {
    if (!this.canCancelOrder(order) || this.cancellingOrderId() === order.id) {
      return;
    }

    this.actionType.set('cancel');
    this.cancelOrderTarget.set(order);
    this.cancelReason.set('Change of plans');
  }

  openReturnDialog(order: Order): void {
    if (!this.canReturnOrder(order) || this.cancellingOrderId() === order.id) {
      return;
    }

    this.actionType.set('return');
    this.cancelOrderTarget.set(order);
    this.cancelReason.set('Product issue / want to return');
  }

  closeCancelDialog(): void {
    this.cancelOrderTarget.set(null);
    this.cancelReason.set('');
    this.actionType.set('cancel');
  }

  confirmCancelOrder(): void {
    const order = this.cancelOrderTarget();
    if (!order || this.cancellingOrderId() === order.id) {
      return;
    }

    if (this.actionType() === 'cancel' && !this.canCancelOrder(order)) {
      return;
    }
    if (this.actionType() === 'return' && !this.canReturnOrder(order)) {
      return;
    }

    const reason = this.cancelReason().trim();
    if (!reason) {
      return;
    }

    this.cancellingOrderId.set(order.id);
    const request$ = this.actionType() === 'return'
      ? this.api.requestOrderReturn(order.id, reason)
      : this.api.requestOrderCancellation(order.id, reason);

    request$.subscribe({
      next: () => {
        this.toast.show(this.actionType() === 'return'
          ? `Order #${order.id} return processed.`
          : `Order #${order.id} cancelled.`);
        this.closeCancelDialog();
        this.cancellingOrderId.set(null);
        this.loadOrders();
      },
      error: (error) => {
        const apiError = error?.error;
        const validationErrors = apiError?.errors && typeof apiError.errors === 'object'
          ? Object.values(apiError.errors).flat().filter((item) => typeof item === 'string') as string[]
          : [];
        const fallback = this.actionType() === 'return' ? 'Unable to return order.' : 'Unable to cancel order.';
        const message = error?.status === 0
          ? 'Unable to connect to server. Please retry.'
          : typeof apiError === 'string'
              ? apiError
              : validationErrors[0] || apiError?.message || apiError?.detail || apiError?.title || fallback;
        this.toast.show(message);
        this.cancellingOrderId.set(null);
      },
      complete: () => {}
    });
  }

  private loadOrders(): void {
    this.api.getMyOrders().subscribe({
      next: (orders) => this.orders.set(orders),
      error: () => this.toast.show('Unable to load your orders.')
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
