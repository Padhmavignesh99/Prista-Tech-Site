import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ApiUser, Order, Product } from '../core/models';

@Component({
  selector: 'app-admin-dashboard-page',
  standalone: true,
  imports: [CurrencyPipe, FormsModule],
  template: `
    <section class="purple-admin-shell">
      <header class="topbar">
        <div class="brand">
          <span class="brand-icon">?</span>
          <h1>Purple</h1>
        </div>
        <div class="top-actions">
          <button type="button" class="hamburger" (click)="toggleMenu()" aria-label="Toggle menu">
            <span></span><span></span><span></span>
          </button>
          <input type="text" placeholder="Search projects" aria-label="Search projects" />
        </div>
        <div class="profile">
          <div class="avatar">DG</div>
          <span>David Greymaax</span>
        </div>
      </header>

      <div class="body-wrap">
        <aside class="sidebar" [class.closed]="!menuOpen()">
          <div class="side-user">
            <div class="avatar">DG</div>
            <div>
              <strong>David Grey. H</strong>
              <small>Project Manager</small>
            </div>
          </div>
          <button type="button" [class.active]="tab() === 'overview'" (click)="setTab('overview')">Dashboard</button>
          <button type="button" [class.active]="tab() === 'users'" (click)="setTab('users')">User</button>
          <button type="button" [class.active]="tab() === 'products'" (click)="setTab('products')">Product</button>
          <button type="button" [class.active]="tab() === 'product-categories'" (click)="setTab('product-categories')">Product Category</button>
          <button type="button" [class.active]="tab() === 'orders'" (click)="setTab('orders')">Order</button>
          <button type="button" [class.active]="tab() === 'assign-detail'" (click)="setTab('assign-detail')">Software Subscription Assign Detail</button>
          <button type="button" [class.active]="tab() === 'careers'" (click)="setTab('careers')">Career Contact</button>
        </aside>

        <main class="main-content">
          <div class="content-head">
            <button type="button" class="menu-card-btn" (click)="toggleMenu()" aria-label="Toggle side menu">
              <span></span><span></span><span></span>
            </button>
            <h2>{{ pageTitle() }}</h2>
            <span>Overview</span>
          </div>

          @if (tab() === 'overview') {
            <section class="stats-row">
              <article class="stat-card sales">
                <p>Weekly Sales</p>
                <strong>{{ totalPurchase() | currency: 'INR' }}</strong>
                <small>Increased by 60%</small>
              </article>
              <article class="stat-card orders">
                <p>Weekly Orders</p>
                <strong>{{ orders().length * 7 }}</strong>
                <small>Decreased by 10%</small>
              </article>
              <article class="stat-card visitors">
                <p>Visitors Online</p>
                <strong>{{ users().length * 19 + 5 }}</strong>
                <small>Increased by 5%</small>
              </article>
            </section>

            <section class="charts-row">
              <article class="panel">
                <h3>Visit And Sales Statistics</h3>
                <div class="bars">
                  @for (item of orderStatusData(); track item.key) {
                    <div class="bars-col">
                      <span class="bar purple" [style.height.px]="24 + item.a"></span>
                      <span class="bar coral" [style.height.px]="20 + item.b"></span>
                      <span class="bar blue" [style.height.px]="16 + item.c"></span>
                    </div>
                  }
                </div>
              </article>
              <article class="panel right">
                <h3>Traffic Sources</h3>
                <div class="donut"></div>
                <ul class="legend">
                  <li><span class="dot b"></span>Search Engines <b>30%</b></li>
                  <li><span class="dot g"></span>Direct Click <b>30%</b></li>
                  <li><span class="dot p"></span>Bookmarks Click <b>40%</b></li>
                </ul>
              </article>
            </section>
          }

          @if (tab() === 'overview' || tab() === 'products' || tab() === 'orders') {
            <section class="reports-grid">
              <article class="report-card">
                <div class="report-head">
                  <h4>Product Sale Report</h4>
                  <div class="filters">
                    <select [value]="productYearFilter()" (change)="productYearFilter.set($any($event.target).value)">
                      <option value="all">All Years</option>
                      @for (year of availableYears(); track year) {
                        <option [value]="year">{{ year }}</option>
                      }
                    </select>
                    <select [value]="productMonthFilter()" (change)="productMonthFilter.set($any($event.target).value)">
                      <option value="all">All Months</option>
                      @for (m of monthOptions; track m.value) {
                        <option [value]="m.value">{{ m.label }}</option>
                      }
                    </select>
                  </div>
                </div>
                <div class="report-table">
                  @for (row of productSalesReport(); track row.key) {
                    <div><span>{{ row.name }}</span><b>{{ row.quantity }}</b><b>{{ row.amount | currency: 'INR' }}</b></div>
                  }
                  @if (productSalesReport().length === 0) { <p>No product sales</p> }
                </div>
              </article>

              <article class="report-card">
                <div class="report-head">
                  <h4>Software Sale Report</h4>
                  <div class="filters">
                    <select [value]="softwareYearFilter()" (change)="softwareYearFilter.set($any($event.target).value)">
                      <option value="all">All Years</option>
                      @for (year of availableYears(); track year) {
                        <option [value]="year">{{ year }}</option>
                      }
                    </select>
                    <select [value]="softwareMonthFilter()" (change)="softwareMonthFilter.set($any($event.target).value)">
                      <option value="all">All Months</option>
                      @for (m of monthOptions; track m.value) {
                        <option [value]="m.value">{{ m.label }}</option>
                      }
                    </select>
                  </div>
                </div>
                <div class="report-table">
                  @for (row of softwareSalesReport(); track row.key) {
                    <div><span>{{ row.name }}</span><b>{{ row.quantity }}</b><b>{{ row.amount | currency: 'INR' }}</b></div>
                  }
                  @if (softwareSalesReport().length === 0) { <p>No software sales</p> }
                </div>
              </article>

              <article class="report-card">
                <div class="report-head">
                  <h4>Subscription Software-wise Report</h4>
                  <div class="filters">
                    <select [value]="subscriptionYearFilter()" (change)="subscriptionYearFilter.set($any($event.target).value)">
                      <option value="all">All Years</option>
                      @for (year of availableYears(); track year) {
                        <option [value]="year">{{ year }}</option>
                      }
                    </select>
                    <select [value]="subscriptionMonthFilter()" (change)="subscriptionMonthFilter.set($any($event.target).value)">
                      <option value="all">All Months</option>
                      @for (m of monthOptions; track m.value) {
                        <option [value]="m.value">{{ m.label }}</option>
                      }
                    </select>
                  </div>
                </div>
                <div class="report-table">
                  @for (row of subscriptionSoftwareWiseReport(); track row.key) {
                    <div><span>{{ row.name }}</span><b>{{ row.quantity }}</b><b>{{ row.amount | currency: 'INR' }}</b></div>
                  }
                  @if (subscriptionSoftwareWiseReport().length === 0) { <p>No subscription sales</p> }
                </div>
              </article>

              <article class="report-card">
                <div class="report-head">
                  <h4>Sale Report (Month-wise / Year-wise)</h4>
                  <div class="filters">
                    <select [value]="saleYearFilter()" (change)="saleYearFilter.set($any($event.target).value)">
                      <option value="all">All Years</option>
                      @for (year of availableYears(); track year) {
                        <option [value]="year">{{ year }}</option>
                      }
                    </select>
                    <select [value]="saleMonthFilter()" (change)="saleMonthFilter.set($any($event.target).value)">
                      <option value="all">All Months</option>
                      @for (m of monthOptions; track m.value) {
                        <option [value]="m.value">{{ m.label }}</option>
                      }
                    </select>
                  </div>
                </div>
                <div class="report-table">
                  @for (row of overallSalesReport(); track row.key) {
                    <div><span>{{ row.name }}</span><b>{{ row.quantity }}</b><b>{{ row.amount | currency: 'INR' }}</b></div>
                  }
                  @if (overallSalesReport().length === 0) { <p>No sale data</p> }
                </div>
              </article>
            </section>
          }

          @if (tab() === 'users') {
            <section class="full-page-card">
              <h3>User</h3>
              <p>Total Users: {{ users().length }}</p>
            </section>
          }

          @if (tab() === 'product-categories') {
            <section class="full-page-card">
              <h3>Product Category</h3>
              <p>Category content shown in full page area.</p>
            </section>
          }

          @if (tab() === 'careers') {
            <section class="full-page-card">
              <h3>Career Contact</h3>
              <p>Career contact content shown in full page area.</p>
            </section>
          }

          @if (tab() === 'assign-detail') {
            <section class="full-page-card">
              <h3>Software Subscription Assign Detail</h3>
              <p>Assign-license details content shown in full page area.</p>
              <button type="button" class="go-link" (click)="goToAssignDetail()">Open detailed assign-license page</button>
            </section>
          }

          @if (tab() === 'users' || tab() === 'product-categories' || tab() === 'careers' || tab() === 'assign-detail') {
            <section class="reports-grid">
              <article class="report-card">
                <div class="report-head">
                  <h4>Product Sale Report</h4>
                  <div class="filters">
                    <select [value]="productYearFilter()" (change)="productYearFilter.set($any($event.target).value)">
                      <option value="all">All Years</option>
                      @for (year of availableYears(); track year) { <option [value]="year">{{ year }}</option> }
                    </select>
                    <select [value]="productMonthFilter()" (change)="productMonthFilter.set($any($event.target).value)">
                      <option value="all">All Months</option>
                      @for (m of monthOptions; track m.value) { <option [value]="m.value">{{ m.label }}</option> }
                    </select>
                  </div>
                </div>
                <div class="report-table">
                  @for (row of productSalesReport(); track row.key) {
                    <div><span>{{ row.name }}</span><b>{{ row.quantity }}</b><b>{{ row.amount | currency: 'INR' }}</b></div>
                  }
                </div>
              </article>
            </section>
          }
        </main>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; margin: 0; }
    .purple-admin-shell { background: #efedf3; min-height: calc(100vh - 56px); }
    .topbar { height: 70px; background: #fff; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 20px; padding: 0 26px; }
    .brand { display: inline-flex; align-items: center; gap: 10px; }
    .brand-icon { color: #bb72f4; font-size: 16px; }
    .brand h1 { margin: 0; color: #bb72f4; font-size: 40px; line-height: 1; font-weight: 800; }
    .top-actions { display: inline-flex; align-items: center; gap: 14px; }
    .hamburger, .menu-card-btn { border: 0; background: transparent; width: 26px; height: 26px; padding: 0; display: inline-flex; flex-direction: column; justify-content: center; gap: 4px; cursor: pointer; }
    .hamburger span, .menu-card-btn span { display: block; height: 2px; background: #958fa6; border-radius: 999px; }
    .top-actions input { border: 0; background: transparent; font-size: 14px; color: #9e97af; min-width: 260px; }
    .profile { display: inline-flex; align-items: center; gap: 10px; color: #2b2833; font-size: 16px; font-weight: 600; }
    .avatar { width: 34px; height: 34px; border-radius: 50%; background: linear-gradient(120deg, #61cfbf, #65a5ef); color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 800; }
    .body-wrap { position: relative; min-height: calc(100vh - 70px); }
    .sidebar { position: absolute; inset: 0 auto 0 0; width: 260px; background: #f7f7f9; padding: 24px 0; transition: transform .22s ease; z-index: 2; }
    .sidebar.closed { transform: translateX(-102%); }
    .side-user { display: grid; grid-template-columns: auto 1fr; gap: 10px; align-items: center; margin: 0 24px 18px; }
    .side-user strong { font-size: 16px; color: #2f3040; }
    .side-user small { color: #a29bb3; font-size: 13px; }
    .sidebar button { width: 100%; border: 0; background: transparent; text-align: left; padding: 11px 24px; color: #44485a; font-size: 16px; cursor: pointer; }
    .sidebar button.active { color: #b469f2; }
    .main-content { margin-left: 0; padding: 20px 34px 30px; }
    .content-head { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px; margin-bottom: 18px; }
    .menu-card-btn { width: 36px; height: 36px; border-radius: 6px; background: #a25cf0; padding: 9px; box-shadow: 0 8px 16px rgba(162, 92, 240, .35); }
    .menu-card-btn span { background: #fff; }
    .content-head h2 { margin: 0; font-size: 34px; color: #25262d; font-weight: 500; }
    .content-head > span { font-size: 28px; color: #46444f; }
    .stats-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; margin-bottom: 24px; }
    .stat-card { min-height: 220px; border-radius: 8px; padding: 30px; color: #fff; position: relative; overflow: hidden; }
    .stat-card::before, .stat-card::after { content: ""; position: absolute; border-radius: 50%; background: rgba(255,255,255,.16); }
    .stat-card::before { width: 190px; height: 190px; right: -70px; top: -65px; }
    .stat-card::after { width: 180px; height: 180px; right: -24px; bottom: -96px; }
    .stat-card p { position: relative; margin: 0 0 20px; font-size: 35px; }
    .stat-card strong { position: relative; display: block; font-size: 46px; font-weight: 400; margin-bottom: 30px; }
    .stat-card small { position: relative; font-size: 30px; color: rgba(255,255,255,.9); }
    .sales { background: linear-gradient(120deg, #ecb282, #e27caf); }
    .orders { background: linear-gradient(120deg, #72b6e6, #3e8edf); }
    .visitors { background: linear-gradient(120deg, #66cdbd, #5bc5b2); }
    .charts-row { display: grid; grid-template-columns: 1.45fr .95fr; gap: 22px; }
    .panel { background: #fff; border-radius: 8px; padding: 28px; }
    .panel h3 { margin: 0 0 16px; color: #25262d; font-size: 38px; font-weight: 500; }
    .bars { height: 340px; display: grid; grid-template-columns: repeat(8, 1fr); gap: 18px; align-items: end; border-bottom: 1px solid #ebe5f0; padding-bottom: 20px; }
    .bars-col { display: flex; justify-content: center; align-items: end; gap: 6px; height: 100%; }
    .bar { width: 10px; border-radius: 6px 6px 0 0; min-height: 20px; }
    .bar.purple { background: #9a5de8; }
    .bar.coral { background: #e89491; }
    .bar.blue { background: #5caee6; }
    .donut { width: 220px; height: 220px; margin: 8px auto 22px; border-radius: 50%; background: conic-gradient(#59b4e7 0 30%, #6bc9be 30% 60%, #e88a98 60% 100%); position: relative; }
    .donut::after { content: ""; position: absolute; inset: 48px; border-radius: 50%; background: #fff; }
    .legend { margin: 0; padding: 0; list-style: none; display: grid; gap: 12px; color: #8f8d97; font-size: 22px; }
    .legend li { display: flex; align-items: center; gap: 8px; }
    .legend b { margin-left: auto; font-weight: 500; }
    .dot { width: 14px; height: 14px; border-radius: 50%; display: inline-block; }
    .dot.b { background: #59b4e7; } .dot.g { background: #6bc9be; } .dot.p { background: #e88a98; }
    .reports-grid { margin-top: 22px; display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .report-card { background: #fff; border-radius: 8px; padding: 18px; }
    .report-head { display: flex; justify-content: space-between; gap: 12px; align-items: center; margin-bottom: 12px; }
    .report-head h4 { margin: 0; font-size: 20px; color: #2b2c35; }
    .filters { display: inline-flex; gap: 8px; }
    .filters select { border: 1px solid #ddd6ea; border-radius: 6px; padding: 6px 8px; background: #fff; color: #464451; }
    .report-table { display: grid; gap: 6px; }
    .report-table > div { display: grid; grid-template-columns: 1fr 70px 130px; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 6px; background: #f8f6fc; color: #4a4a57; }
    .report-table p { margin: 0; color: #8d8a97; }
    .full-page-card { background: #fff; border-radius: 8px; padding: 18px; margin-bottom: 16px; }
    .full-page-card h3 { margin: 0 0 8px; color: #2b2c35; }
    .go-link { margin-top: 10px; border: 1px solid #d7d0e7; background: #f7f3ff; color: #6f45b8; border-radius: 6px; padding: 8px 10px; cursor: pointer; }
    @media (max-width: 1100px) { .stats-row, .charts-row { grid-template-columns: 1fr; } .panel h3 { font-size: 28px; } }
    @media (max-width: 800px) { .topbar { grid-template-columns: 1fr; height: auto; padding: 12px; } .top-actions input { min-width: 0; width: 100%; } .main-content { padding: 16px; } .content-head { grid-template-columns: auto 1fr; } .content-head > span { display: none; } .sidebar { width: 100%; max-width: 280px; } .reports-grid { grid-template-columns: 1fr; } .report-head { flex-direction: column; align-items: flex-start; } }
  `
})
export class AdminDashboardPageComponent implements OnInit {
  readonly menuOpen = signal(true);
  readonly tab = signal<'overview' | 'orders' | 'products' | 'product-categories' | 'users' | 'careers' | 'assign-detail'>('overview');
  readonly orders = signal<Order[]>([]);
  readonly users = signal<ApiUser[]>([]);
  readonly products = signal<Product[]>([]);
  readonly productYearFilter = signal('all');
  readonly productMonthFilter = signal('all');
  readonly softwareYearFilter = signal('all');
  readonly softwareMonthFilter = signal('all');
  readonly subscriptionYearFilter = signal('all');
  readonly subscriptionMonthFilter = signal('all');
  readonly saleYearFilter = signal('all');
  readonly saleMonthFilter = signal('all');
  readonly monthOptions = [
    { value: '01', label: 'Jan' }, { value: '02', label: 'Feb' }, { value: '03', label: 'Mar' }, { value: '04', label: 'Apr' },
    { value: '05', label: 'May' }, { value: '06', label: 'Jun' }, { value: '07', label: 'Jul' }, { value: '08', label: 'Aug' },
    { value: '09', label: 'Sep' }, { value: '10', label: 'Oct' }, { value: '11', label: 'Nov' }, { value: '12', label: 'Dec' }
  ];

  readonly totalPurchase = computed(() =>
    this.orders().reduce((sum, order) => sum + (Number(order.totalAmount) || 0), 0)
  );

  readonly orderStatusData = computed(() => {
    const source = this.orders().slice(0, 8);
    if (source.length === 0) {
      return [
        { key: 'jan', a: 60, b: 120, c: 80 },
        { key: 'feb', a: 100, b: 40, c: 70 },
        { key: 'mar', a: 50, b: 72, c: 61 },
        { key: 'apr', a: 88, b: 95, c: 45 },
        { key: 'may', a: 66, b: 67, c: 122 },
        { key: 'jun', a: 122, b: 122, c: 52 },
        { key: 'jul', a: 78, b: 52, c: 84 },
        { key: 'aug', a: 62, b: 74, c: 96 }
      ];
    }
    return source.map((order, i) => ({
      key: String(order.id ?? i),
      a: 40 + ((order.id ?? i) % 80),
      b: 30 + ((Number(order.totalAmount) || 0) % 140),
      c: 35 + ((order.status ?? 1) * 18)
    }));
  });
  readonly availableYears = computed(() => {
    const years = new Set<string>();
    for (const order of this.orders()) {
      const d = new Date(order.createdAtUtc);
      if (!Number.isNaN(d.getTime())) years.add(String(d.getUTCFullYear()));
    }
    return [...years].sort((a, b) => Number(b) - Number(a));
  });
  readonly productSalesReport = computed(() => this.buildSalesReport(false, this.productYearFilter(), this.productMonthFilter()));
  readonly softwareSalesReport = computed(() => this.buildSalesReport(true, this.softwareYearFilter(), this.softwareMonthFilter()));
  readonly subscriptionSoftwareWiseReport = computed(() =>
    this.buildSalesReport(true, this.subscriptionYearFilter(), this.subscriptionMonthFilter())
  );
  readonly overallSalesReport = computed(() => {
    const rows = this.filterOrders(this.saleYearFilter(), this.saleMonthFilter());
    const byMonth = new Map<string, { quantity: number; amount: number }>();
    for (const order of rows) {
      const d = new Date(order.createdAtUtc);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const current = byMonth.get(key) ?? { quantity: 0, amount: 0 };
      current.quantity += order.items?.reduce((s, i) => s + (i.quantity || 0), 0) ?? 0;
      current.amount += Number(order.totalAmount) || 0;
      byMonth.set(key, current);
    }
    return [...byMonth.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => ({ key, name: key, quantity: value.quantity, amount: value.amount }));
  });

  constructor(private readonly api: ApiService, private readonly router: Router) {}

  ngOnInit(): void {
    this.api.getOrders().subscribe({
      next: (data) => this.orders.set(data),
      error: () => this.orders.set([])
    });
    this.api.getUsers().subscribe({
      next: (data) => this.users.set(data),
      error: () => this.users.set([])
    });
    this.api.getProducts(true).subscribe({
      next: (data) => this.products.set(data),
      error: () => this.products.set([])
    });
  }

  toggleMenu(): void {
    this.menuOpen.update((value) => !value);
  }

  setTab(next: 'overview' | 'orders' | 'products' | 'product-categories' | 'users' | 'careers' | 'assign-detail'): void {
    this.tab.set(next);
  }

  goToAssignDetail(): void {
    void this.router.navigate(['/account/user']);
  }

  readonly pageTitle = computed(() => {
    const t = this.tab();
    if (t === 'overview') return 'Dashboard';
    if (t === 'users') return 'User';
    if (t === 'products') return 'Product';
    if (t === 'product-categories') return 'Product Category';
    if (t === 'orders') return 'Order';
    if (t === 'assign-detail') return 'Software Subscription Assign Detail';
    return 'Career Contact';
  });

  private filterOrders(year: string, month: string): Order[] {
    return this.orders().filter((order) => {
      const d = new Date(order.createdAtUtc);
      if (Number.isNaN(d.getTime())) return false;
      const y = String(d.getUTCFullYear());
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      return (year === 'all' || y === year) && (month === 'all' || m === month);
    });
  }

  private buildSalesReport(isSoftware: boolean, year: string, month: string): Array<{ key: string; name: string; quantity: number; amount: number }> {
    const productMap = new Map(this.products().map((p) => [p.productId, p]));
    const rows = new Map<number, { name: string; quantity: number; amount: number }>();
    for (const order of this.filterOrders(year, month)) {
      for (const item of order.items ?? []) {
        const product = productMap.get(item.productId);
        if (!product) continue;
        if ((product.isApp ?? false) !== isSoftware) continue;
        const current = rows.get(item.productId) ?? { name: product.title, quantity: 0, amount: 0 };
        current.quantity += Number(item.quantity) || 0;
        current.amount += (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
        rows.set(item.productId, current);
      }
    }
    return [...rows.entries()]
      .map(([key, value]) => ({ key: String(key), ...value }))
      .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
  }
}
