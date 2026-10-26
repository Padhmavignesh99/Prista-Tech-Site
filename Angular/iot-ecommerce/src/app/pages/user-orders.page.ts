import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { toImageDataUrl } from '../core/image-data-url';
import { InvoiceService } from '../core/invoice.service';
import { Order, OrderItem, OrderShipment } from '../core/models';
import { ToastService } from '../core/toast.service';

type OrderSort = 'newest' | 'oldest' | 'amount-asc' | 'amount-desc';

@Component({
  selector: 'app-user-orders-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, FormsModule],
  templateUrl: './user-orders.page.html',
  styleUrls: ['./user-orders.page.css', './account-dashboard-theme.css']
})
export class UserOrdersPageComponent implements OnInit {
  readonly orderPlaceholderImage = '/nav-logo.svg';
  readonly pageSize = 2;
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly currentPage = signal(1);
  readonly searchText = signal('');
  readonly statusFilter = signal(0);
  readonly paymentFilter = signal(0);
  readonly sortBy = signal<OrderSort>('newest');
  readonly mobileFiltersOpen = signal(false);
  readonly mobileStatusDraft = signal(0);
  readonly mobilePaymentDraft = signal(0);
  readonly mobileSortDraft = signal<OrderSort>('newest');
  readonly cancellingOrderId = signal<number | null>(null);
  readonly cancelOrderTarget = signal<Order | null>(null);
  readonly cancelReason = signal('');
  readonly actionType = signal<'cancel' | 'return'>('cancel');
  readonly invoiceBusyId = signal<number | null>(null);
  readonly exportBusy = signal(false);
  readonly exportMenuOpen = signal(false);

  readonly totalOrderCount = computed(() => this.orders().length);
  readonly inTransitCount = computed(() => this.orders().filter((order) => order.status === 3).length);
  readonly confirmedCount = computed(() => this.orders().filter((order) => order.status === 2).length);
  readonly completedCount = computed(() => this.orders().filter((order) => order.status === 4).length);
  readonly activeCount = computed(() => this.orders().filter((order) => order.status >= 1 && order.status <= 3).length);
  readonly totalSpend = computed(() => this.orders()
    .filter((order) => order.paymentStatus === 2 && order.status !== 5)
    .reduce((total, order) => total + Number(order.totalAmount || 0), 0));
  readonly paidOrderCount = computed(() => this.orders().filter((order) => order.paymentStatus === 2).length);
  readonly activeMobileFilterCount = computed(() =>
    Number(this.statusFilter() !== 0) + Number(this.paymentFilter() !== 0) + Number(this.sortBy() !== 'newest'));

  readonly filteredOrders = computed(() => {
    const query = this.searchText().trim().toLowerCase();
    const list = this.orders().filter((order) => {
      const searchable = [
        order.id,
        order.razorpayOrderId,
        ...order.items.flatMap((item) => [item.productId, item.productTitle, item.sku])
      ].filter((value) => value !== undefined && value !== null).join(' ').toLowerCase();
      const queryMatch = !query || searchable.includes(query);
      const statusMatch = this.statusFilter() === 0 || order.status === this.statusFilter();
      const paymentMatch = this.paymentFilter() === 0 || order.paymentStatus === this.paymentFilter();
      return queryMatch && statusMatch && paymentMatch;
    });

    return [...list].sort((a, b) => {
      switch (this.sortBy()) {
        case 'oldest': return new Date(a.createdAtUtc).getTime() - new Date(b.createdAtUtc).getTime();
        case 'amount-asc': return a.totalAmount - b.totalAmount;
        case 'amount-desc': return b.totalAmount - a.totalAmount;
        default: return new Date(b.createdAtUtc).getTime() - new Date(a.createdAtUtc).getTime();
      }
    });
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredOrders().length / this.pageSize)));
  readonly pagedOrders = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredOrders().slice(start, start + this.pageSize);
  });
  readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    if (total <= 3) return Array.from({ length: total }, (_, index) => index + 1);
    const start = Math.min(Math.max(1, this.currentPage() - 1), total - 2);
    return [start, start + 1, start + 2];
  });
  readonly rangeStart = computed(() => this.filteredOrders().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize + 1);
  readonly rangeEnd = computed(() => Math.min(this.currentPage() * this.pageSize, this.filteredOrders().length));

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly cart: CartService,
    private readonly invoices: InvoiceService,
    private readonly toast: ToastService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.loading.set(false);
      this.toast.show('Login is required.');
      void this.router.navigateByUrl('/login');
      return;
    }
    this.loadOrders();
  }

  statusLabel(status: number): string {
    return ({ 1: 'Pending', 2: 'Confirmed', 3: 'In Transit', 4: 'Delivered', 5: 'Cancelled', 6: 'Returned' } as Record<number, string>)[status] ?? 'Unknown';
  }

  statusClass(status: number): string {
    return this.statusLabel(status).toLowerCase().replace(/\s+/g, '-');
  }

  paymentLabel(status: number): string {
    return ({ 1: 'Unpaid', 2: 'Paid', 3: 'Failed', 4: 'Refunded' } as Record<number, string>)[status] ?? 'Unknown';
  }

  firstItem(order: Order): OrderItem | undefined {
    return order.items[0];
  }

  totalItems(order: Order): number {
    return order.items.reduce((total, item) => total + Math.max(0, Number(item.quantity) || 0), 0);
  }

  itemTitle(item?: OrderItem): string {
    return item?.productTitle?.trim() || (item ? `Product #${item.productId}` : 'Order items');
  }

  itemCategory(item?: OrderItem): string {
    if (!item) return 'Products';
    return item.productKind?.toLowerCase() === 'software' ? 'Software & Applications' : 'Hardware & Components';
  }

  itemImage(item?: OrderItem): string {
    return toImageDataUrl(item?.productLogoUrl, this.orderPlaceholderImage);
  }

  latestShipment(order: Order): OrderShipment | undefined {
    return (order.shipments ?? [])[0];
  }

  shipmentSummary(order: Order): string {
    const shipment = this.latestShipment(order);
    if (!shipment) return '';
    return [shipment.carrier, shipment.trackingNumber].filter(Boolean).join(' · ');
  }

  milestoneLabel(order: Order): string {
    if (order.status === 4) return 'Delivery completed';
    if (order.status === 3) return 'Dispatched';
    return 'Estimated dispatch';
  }

  milestoneDate(order: Order): string {
    const shipment = this.latestShipment(order);
    if (order.status === 4 && shipment?.deliveredAtUtc) return shipment.deliveredAtUtc;
    if (order.status === 3 && shipment?.dispatchedAtUtc) return shipment.dispatchedAtUtc;
    const created = new Date(order.createdAtUtc);
    created.setUTCDate(created.getUTCDate() + 2);
    return created.toISOString();
  }

  estimatedDeliveryDate(order: Order): string {
    const shipment = this.latestShipment(order);
    if (shipment?.deliveredAtUtc) return shipment.deliveredAtUtc;
    const created = new Date(order.createdAtUtc);
    created.setUTCDate(created.getUTCDate() + (order.status === 3 ? 4 : 5));
    return created.toISOString();
  }

  setSortBy(value: unknown): void {
    const raw = String(value || '');
    this.sortBy.set(raw === 'oldest' || raw === 'amount-asc' || raw === 'amount-desc' ? raw : 'newest');
    this.currentPage.set(1);
  }

  setSearchText(value: unknown): void {
    this.searchText.set(String(value || ''));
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

  toggleMobileFilters(): void {
    if (this.mobileFiltersOpen()) {
      this.closeMobileFilters();
      return;
    }
    this.mobileStatusDraft.set(this.statusFilter());
    this.mobilePaymentDraft.set(this.paymentFilter());
    this.mobileSortDraft.set(this.sortBy());
    this.mobileFiltersOpen.set(true);
  }

  closeMobileFilters(): void {
    this.mobileFiltersOpen.set(false);
  }

  setMobileStatusDraft(value: unknown): void {
    this.mobileStatusDraft.set(this.toNumber(value));
  }

  setMobilePaymentDraft(value: unknown): void {
    this.mobilePaymentDraft.set(this.toNumber(value));
  }

  setMobileSortDraft(value: unknown): void {
    const raw = String(value || '');
    this.mobileSortDraft.set(raw === 'oldest' || raw === 'amount-asc' || raw === 'amount-desc' ? raw : 'newest');
  }

  resetMobileFilterDrafts(): void {
    this.mobileStatusDraft.set(0);
    this.mobilePaymentDraft.set(0);
    this.mobileSortDraft.set('newest');
  }

  applyMobileFilters(): void {
    this.statusFilter.set(this.mobileStatusDraft());
    this.paymentFilter.set(this.mobilePaymentDraft());
    this.sortBy.set(this.mobileSortDraft());
    this.currentPage.set(1);
    this.closeMobileFilters();
  }

  resetFilters(): void {
    this.searchText.set('');
    this.statusFilter.set(0);
    this.paymentFilter.set(0);
    this.sortBy.set('newest');
    this.currentPage.set(1);
    this.mobileFiltersOpen.set(false);
  }

  goToPage(page: number): void {
    this.currentPage.set(Math.max(1, Math.min(page, this.totalPages())));
  }

  canCancelOrder(order: Order): boolean {
    return order.status > 0 && order.status < 3;
  }

  canReturnOrder(order: Order): boolean {
    if (order.status !== 4) return false;
    const deliveredAt = this.parseUtcDate(this.latestShipment(order)?.deliveredAtUtc || order.updatedAtUtc);
    return !!deliveredAt && Date.now() <= deliveredAt.getTime() + 7 * 24 * 60 * 60 * 1000;
  }

  openCancelDialog(order: Order): void {
    if (!this.canCancelOrder(order) || this.cancellingOrderId() === order.id) return;
    this.actionType.set('cancel');
    this.cancelOrderTarget.set(order);
    this.cancelReason.set('Change of plans');
  }

  openReturnDialog(order: Order): void {
    if (!this.canReturnOrder(order) || this.cancellingOrderId() === order.id) return;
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
    if (!order || this.cancellingOrderId() === order.id) return;
    if (this.actionType() === 'cancel' && !this.canCancelOrder(order)) return;
    if (this.actionType() === 'return' && !this.canReturnOrder(order)) return;
    const reason = this.cancelReason().trim();
    if (!reason) {
      this.toast.show('Please enter a reason.');
      return;
    }

    this.cancellingOrderId.set(order.id);
    const request$ = this.actionType() === 'return'
      ? this.api.requestOrderReturn(order.id, reason)
      : this.api.requestOrderCancellation(order.id, reason);
    request$.subscribe({
      next: () => {
        this.toast.show(this.actionType() === 'return' ? `Order #${order.id} return processed.` : `Order #${order.id} cancelled.`);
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
        this.toast.show(error?.status === 0 ? 'Unable to connect to server. Please retry.'
          : typeof apiError === 'string' ? apiError
          : validationErrors[0] || apiError?.message || apiError?.detail || apiError?.title || fallback);
        this.cancellingOrderId.set(null);
      }
    });
  }

  buyAgain(order: Order): void {
    for (const item of order.items) {
      this.cart.addItem({
        productId: item.productId,
        isSoftware: item.productKind?.toLowerCase() === 'software',
        name: this.itemTitle(item),
        price: Number(item.unitPrice) || 0,
        shippingPrice: 0,
        discountPrice: 0,
        gstTax: 0,
        imageUrl: this.itemImage(item)
      }, Math.max(1, Number(item.quantity) || 1));
    }
    this.toast.show(`${this.totalItems(order)} item${this.totalItems(order) === 1 ? '' : 's'} added to cart.`);
    void this.router.navigateByUrl('/cart');
  }

  async downloadInvoice(order: Order): Promise<void> {
    if (order.paymentStatus !== 2 || this.invoiceBusyId() !== null) return;
    this.invoiceBusyId.set(order.id);
    try {
      await this.invoices.downloadInvoice(order, this.invoiceBuyer());
    } catch (error) {
      this.toast.show(this.errorMessage(error, 'Unable to download the invoice.'));
    } finally {
      this.invoiceBusyId.set(null);
    }
  }

  printInvoice(order: Order): void {
    if (order.paymentStatus !== 2) return;
    try {
      this.invoices.printInvoice(order, this.invoiceBuyer());
    } catch (error) {
      this.toast.show(this.errorMessage(error, 'Unable to print the invoice.'));
    }
  }

  toggleExportMenu(): void {
    if (this.paidOrderCount() === 0 || this.exportBusy()) return;
    this.exportMenuOpen.update((open) => !open);
  }

  async exportAllInvoices(format: 'xlsx' | 'csv'): Promise<void> {
    if (this.paidOrderCount() === 0 || this.exportBusy()) return;
    this.exportMenuOpen.set(false);
    this.exportBusy.set(true);
    try {
      if (format === 'xlsx') await this.invoices.exportExcel(this.orders(), this.invoiceBuyer());
      else this.invoices.exportCsv(this.orders(), this.invoiceBuyer());
      this.toast.show(`Total invoices exported as ${format === 'xlsx' ? 'Excel' : 'CSV'}.`);
    } catch (error) {
      this.toast.show(this.errorMessage(error, 'Unable to export total invoices.'));
    } finally {
      this.exportBusy.set(false);
    }
  }

  private invoiceBuyer() {
    return { name: this.auth.currentUser() || 'Customer', email: this.auth.currentUserEmail() || '' };
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error && error.message ? error.message : fallback;
  }

  private loadOrders(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.api.getMyOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.currentPage.set(1);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set('Unable to load your orders. Please try again.');
        this.toast.show('Unable to load your orders.');
      }
    });
  }

  private toNumber(value: unknown): number {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  }

  private parseUtcDate(value?: string): Date | null {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
}
