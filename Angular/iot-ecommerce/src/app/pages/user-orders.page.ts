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
      <p class="breadcrumb">
        <a routerLink="/account">Account</a>
        <span class="sep">/</span>
        <span class="active">My Orders</span>
      </p>
      <h2>My Orders</h2>

      <div class="toolbar">
        <label class="order-search-control">
          <span class="sr-only">Search by order id</span>
          <input
            type="text"
            [ngModel]="searchText()"
            (ngModelChange)="searchText.set(($event || '').toString())"
            placeholder="Search by order id" />
        </label>
        <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set(toNumber($event))">
          <option [ngValue]="0">All Status</option>
          <option [ngValue]="1">Pending</option>
          <option [ngValue]="2">Confirmed</option>
          <option [ngValue]="3">Shipped</option>
          <option [ngValue]="4">Delivered</option>
          <option [ngValue]="5">Cancelled</option>
          <option [ngValue]="6">Returned</option>
        </select>
        <select [ngModel]="paymentFilter()" (ngModelChange)="paymentFilter.set(toNumber($event))">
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
        <table>
          <tr>
            <th class="col-order">Order ID</th>
            <th class="col-total">Total</th>
            <th class="col-status">Status</th>
            <th class="col-payment">Payment</th>
            <th class="col-date">Date</th>
            <th class="col-actions">Actions</th>
          </tr>
          @for (o of filteredOrders(); track o.id) {
            <tr>
              <td class="col-order">#{{ o.id }}</td>
              <td class="col-total">{{ o.totalAmount | currency: 'INR' }}</td>
              <td class="col-status">{{ statusLabel(o.status) }}</td>
              <td class="col-payment">{{ paymentLabel(o.paymentStatus) }}</td>
              <td class="col-date">{{ o.createdAtUtc | date: 'medium' }}</td>
              <td class="col-actions">
                <div class="row-actions">
                  <button type="button" class="btn-view btn-inline" [routerLink]="['/orders', o.id]">View</button>
                  @if (canCancelOrder(o)) {
                    <button
                      type="button"
                      class="btn-cancel btn-inline"
                      [disabled]="cancellingOrderId() === o.id"
                      (click)="openCancelDialog(o)">
                      {{ cancellingOrderId() === o.id ? 'Cancelling...' : 'Cancel Order' }}
                    </button>
                  } @else if (canReturnOrder(o)) {
                    <button
                      type="button"
                      class="btn-return btn-inline"
                      [disabled]="cancellingOrderId() === o.id"
                      (click)="openReturnDialog(o)">
                      {{ cancellingOrderId() === o.id ? 'Processing...' : 'Return Product' }}
                    </button>
                  }
                </div>
              </td>
            </tr>
          }
        </table>
      }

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
    .orders-shell { background: #fff; border: 1px solid #d8e7ee; border-radius: 1rem; padding: 1rem; }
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
    h2 { margin: .2rem 0 .7rem; color: #173e4a; }
    .toolbar { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr auto; gap: .55rem; margin-bottom: .8rem; }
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
    input, select { border: 1px solid #bcd1da; border-radius: .55rem; padding: .45rem; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border-top: 1px solid #e4eef2; padding: .45rem; text-align: left; }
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
      .col-payment,
      .col-date { display: none; }
      table { display: table; overflow-x: visible; }
      .btn-view {
        font-size: 0.85rem;
        padding: 5px 0;
        width: 100%;
      }
      .row-actions {
        grid-template-columns: 1fr;
        justify-content: stretch;
      }
      .btn-cancel,
      .btn-return {
        width: 100%;
      }
    }
    @media (max-width: 950px) { .toolbar { grid-template-columns: 1fr; } table { display: block; overflow-x: auto; } }
  `
})
export class UserOrdersPageComponent implements OnInit {
  readonly orders = signal<Order[]>([]);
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
      return;
    }
    this.sortBy.set('newest');
  }

  resetFilters(): void {
    this.searchText.set('');
    this.statusFilter.set(0);
    this.paymentFilter.set(0);
    this.sortBy.set('newest');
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
