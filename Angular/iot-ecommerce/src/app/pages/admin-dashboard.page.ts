import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, effect, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { ApiUser, CareerSubmission, Order, Product, ProductCategory } from '../core/models';

type UserDonutRow = {
  userId: string;
  userName: string;
  count: number;
  color: string;
};

type DonutSegment = {
  key: string;
  color: string;
  dasharray: string;
  dashoffset: number;
};

type DeleteDialog =
  | { type: 'order'; id: number; label?: string }
  | { type: 'product'; id: number; label: string };

@Component({
  selector: 'app-admin-dashboard-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule],
  template: `
    <section class="admin-shell">
      <header class="admin-top">
        <button
          type="button"
          class="menu-toggle"
          [class.open]="menuOpen()"
          aria-label="Toggle menu"
          (click)="toggleMenu()">
          <span></span>
          <span></span>
          <span></span>
        </button>
        <h2>Admin Dashboard</h2>
      </header>

      <div class="admin-layout" [class.menu-hidden]="!menuOpen()">
        <aside class="side-menu" [class.is-hidden]="!menuOpen()">
          <button type="button" [class.active]="tab() === 'overview'" (click)="setTab('overview')">Overview</button>
          <button type="button" [class.active]="tab() === 'orders'" (click)="setTab('orders')">Orders</button>
          <button type="button" [class.active]="tab() === 'products'" (click)="setTab('products')">Products</button>
          <button type="button" [class.active]="tab() === 'product-categories'" (click)="setTab('product-categories')">Product Categories</button>
          <button type="button" [class.active]="tab() === 'users'" (click)="setTab('users')">Users</button>
          <button type="button" [class.active]="tab() === 'careers'" (click)="setTab('careers')">Careers</button>
        </aside>

        <main class="content-pane">
          @if (message()) {
            <p class="message">{{ message() }}</p>
          }

          @if (tab() === 'overview') {
            <section>
              <div class="stats-grid">
                <article class="stat-card">
                  <p>Orders</p>
                  <strong>{{ orders().length }}</strong>
                </article>
                <article class="stat-card">
                  <p>Users</p>
                  <strong>{{ users().length }}</strong>
                </article>
                <article class="stat-card">
                  <p>Total Purchase</p>
                  <strong>{{ totalPurchase() | currency: 'INR' }}</strong>
                </article>
              </div>

              <div class="charts-grid">
                <article class="chart-card">
                  <h3>Order Status Sales</h3>
                  <div class="chart-filter status-chart-filter">
                    <label for="order-status-year">Year</label>
                    <select
                      id="order-status-year"
                      class="status-select filter-select"
                      [value]="statusYearFilter()"
                      (change)="setStatusYearFilter($any($event.target).value)">
                      <option value="all">All</option>
                      @for (year of yearOptions(); track year) {
                        <option [value]="year">{{ year }}</option>
                      }
                    </select>
                    <label for="order-status-month">Month</label>
                    <select
                      id="order-status-month"
                      class="status-select filter-select"
                      [value]="statusMonthFilter()"
                      (change)="setStatusMonthFilter($any($event.target).value)">
                      <option value="all">All</option>
                      @for (month of monthSelectOptions; track month.key) {
                        <option [value]="month.key">{{ month.label }}</option>
                      }
                    </select>
                    <label for="order-status-filter">Status</label>
                    <select
                      id="order-status-filter"
                      class="status-select filter-select"
                      [value]="statusOrderFilter()"
                      (change)="setStatusOrderFilter($any($event.target).value)">
                      <option value="all">All</option>
                      @for (opt of orderStatusSelectOptions; track opt.key) {
                        <option [value]="opt.key">{{ opt.label }}</option>
                      }
                    </select>
                  </div>
                  @if (statusFilteredOrders().length === 0) {
                    <p class="empty">No order status data</p>
                  } @else {
                    @for (item of orderStatusData(); track item.key) {
                      <div class="bar-row">
                        <span>{{ item.label }}</span>
                        <div class="bar-track">
                          <div class="bar-fill" [style.width.%]="item.percent"></div>
                        </div>
                        <strong>{{ item.count }}</strong>
                      </div>
                    }
                  }
                </article>

                <article class="chart-card">
                  <h3>Total Sales Amount (Month-wise)</h3>
                  <div class="chart-filter">
                    <label for="total-sales-year">Year</label>
                    <select
                      id="total-sales-year"
                      class="status-select filter-select"
                      [value]="totalYearFilter()"
                      (change)="setTotalYearFilter($any($event.target).value)">
                      <option value="all">All</option>
                      @for (year of yearOptions(); track year) {
                        <option [value]="year">{{ year }}</option>
                      }
                    </select>
                    <label for="total-sales-month">Month</label>
                    <select
                      id="total-sales-month"
                      class="status-select filter-select"
                      [value]="totalMonthFilter()"
                      (change)="setTotalMonthFilter($any($event.target).value)">
                      <option value="all">All</option>
                      @for (month of monthSelectOptions; track month.key) {
                        <option [value]="month.key">{{ month.label }}</option>
                      }
                    </select>
                  </div>
                  @if (monthlyTotalSalesData().length === 0) {
                    <p class="empty">No sales amount data</p>
                  } @else {
                    <div class="stock-chart">
                      <svg class="stock-svg" [attr.viewBox]="'0 0 760 260'" preserveAspectRatio="none" aria-label="Total sales line chart">
                        @for (tick of totalSalesLineChart().yTicks; track tick.index) {
                          <line class="stock-grid" [attr.x1]="totalSalesLineChart().axisStartX" [attr.y1]="tick.y" [attr.x2]="totalSalesLineChart().axisEndX" [attr.y2]="tick.y"></line>
                          <text class="stock-y-label" [attr.x]="totalSalesLineChart().axisStartX - 8" [attr.y]="tick.y + 4">{{ tick.label }}</text>
                        }
                        <line class="stock-axis" [attr.x1]="totalSalesLineChart().axisStartX" [attr.y1]="totalSalesLineChart().axisBottomY" [attr.x2]="totalSalesLineChart().axisEndX" [attr.y2]="totalSalesLineChart().axisBottomY"></line>
                        <path class="stock-line" [attr.d]="totalSalesLineChart().linePath"></path>
                        @for (point of totalSalesLineChart().points; track point.monthKey) {
                          <circle class="stock-point" [attr.cx]="point.x" [attr.cy]="point.y" r="4"></circle>
                          <text class="stock-x-label" [attr.x]="point.x" [attr.y]="totalSalesLineChart().axisBottomY + 16">{{ point.monthLabel }}</text>
                        }
                      </svg>
                      <div class="stock-meta">
                        <span><strong>Max X:</strong> {{ totalSalesLineChart().maxXLabel }}</span>
                        <span><strong>Max Y:</strong> {{ totalSalesLineChart().maxY | currency: 'INR' }}</span>
                      </div>
                    </div>
                  }
                </article>

                <article class="chart-card">
                  <h3>Cancelled / Returned Orders (User-wise)</h3>
                  <div class="chart-filter cancel-return-filter">
                    <label for="cancel-return-year">Year</label>
                    <select
                      id="cancel-return-year"
                      class="status-select filter-select"
                      [value]="cancelReturnYearFilter()"
                      (change)="setCancelReturnYearFilter($any($event.target).value)">
                      <option value="all">All</option>
                      @for (year of yearOptions(); track year) {
                        <option [value]="year">{{ year }}</option>
                      }
                    </select>
                    <label for="cancel-return-month">Month</label>
                    <select
                      id="cancel-return-month"
                      class="status-select filter-select"
                      [value]="cancelReturnMonthFilter()"
                      (change)="setCancelReturnMonthFilter($any($event.target).value)">
                      <option value="all">All</option>
                      @for (month of monthSelectOptions; track month.key) {
                        <option [value]="month.key">{{ month.label }}</option>
                      }
                    </select>
                    <label for="cancel-return-user">User</label>
                    <select
                      id="cancel-return-user"
                      class="status-select filter-select"
                      [value]="cancelReturnUserFilter()"
                      (change)="setCancelReturnUserFilter($any($event.target).value)">
                      <option value="all">All Users</option>
                      @for (u of userFilterOptions(); track u.id) {
                        <option [value]="u.id">{{ u.label }}</option>
                      }
                    </select>
                  </div>

                  <div class="donut-grid">
                    <div class="donut-card">
                      <h4>Cancelled</h4>
                      @if (cancelByUserData().length === 0) {
                        <p class="empty">No cancelled orders</p>
                      } @else {
                        <div class="donut-row">
                          <svg class="donut-svg" viewBox="0 0 42 42" aria-label="Cancelled orders donut chart">
                            <circle class="donut-track" cx="21" cy="21" r="15.915" />
                            @for (seg of cancelDonutSegments(); track seg.key) {
                              <circle
                                class="donut-seg"
                                cx="21"
                                cy="21"
                                r="15.915"
                                [attr.stroke]="seg.color"
                                [attr.stroke-dasharray]="seg.dasharray"
                                [attr.stroke-dashoffset]="seg.dashoffset"></circle>
                            }
                          </svg>
                          <div class="donut-meta">
                            <div class="donut-total">
                              <strong>{{ cancelTotal() }}</strong>
                              <span>orders</span>
                            </div>
                            <ul class="legend">
                              @for (row of cancelByUserData(); track row.userId) {
                                <li>
                                  <span class="swatch" [style.background]="row.color"></span>
                                  <span class="legend-name">{{ row.userName }}</span>
                                  <strong class="legend-value">{{ row.count }}</strong>
                                </li>
                              }
                            </ul>
                          </div>
                        </div>
                      }
                    </div>

                    <div class="donut-card">
                      <h4>Returned</h4>
                      @if (returnByUserData().length === 0) {
                        <p class="empty">No returned orders</p>
                      } @else {
                        <div class="donut-row">
                          <svg class="donut-svg" viewBox="0 0 42 42" aria-label="Returned orders donut chart">
                            <circle class="donut-track" cx="21" cy="21" r="15.915" />
                            @for (seg of returnDonutSegments(); track seg.key) {
                              <circle
                                class="donut-seg"
                                cx="21"
                                cy="21"
                                r="15.915"
                                [attr.stroke]="seg.color"
                                [attr.stroke-dasharray]="seg.dasharray"
                                [attr.stroke-dashoffset]="seg.dashoffset"></circle>
                            }
                          </svg>
                          <div class="donut-meta">
                            <div class="donut-total">
                              <strong>{{ returnTotal() }}</strong>
                              <span>orders</span>
                            </div>
                            <ul class="legend">
                              @for (row of returnByUserData(); track row.userId) {
                                <li>
                                  <span class="swatch" [style.background]="row.color"></span>
                                  <span class="legend-name">{{ row.userName }}</span>
                                  <strong class="legend-value">{{ row.count }}</strong>
                                </li>
                              }
                            </ul>
                          </div>
                        </div>
                      }
                    </div>
                  </div>
                </article>
              </div>
            </section>
          }

          @if (tab() === 'orders') {
            <section class="list-card">
              <div class="list-head">
                <h3>Orders ({{ orders().length }})</h3>
              </div>

              @if (orders().length === 0) {
                <p class="empty">No orders found.</p>
              } @else {
                <div class="table-wrap">
                  <table class="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>User ID</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (o of orders(); track o.id) {
                        <tr>
                          <td>#{{ o.id }}</td>
                          <td class="truncate">{{ o.userId }}</td>
                          <td>{{ o.totalAmount | currency: 'INR' }}</td>
                          <td>
                            <span class="status-current">{{ orderStatusText(getDraftStatus(o.id, o.status)) }}</span>
                            <select
                              class="status-select"
                              [value]="getDraftStatus(o.id, o.status)"
                              (change)="setDraftStatus(o.id, $any($event.target).value)">
                              <option [value]="1">Pending</option>
                              <option [value]="2">Confirmed</option>
                              <option [value]="3">Shipped</option>
                              <option [value]="4" [disabled]="!canSelectDelivered(o.id, o.status)">Delivered</option>
                              <option [value]="5">Cancelled</option>
                              <option [value]="6">Returned</option>
                            </select>
                          </td>
                          <td>{{ o.createdAtUtc | date: 'medium' }}</td>
                          <td>
                            <div class="row-actions">
                              <button type="button" class="link-btn" (click)="viewOrder(o)">View</button>
                              <button type="button" class="primary small" (click)="saveOrderStatus(o)">
                                Save
                              </button>
                              <button type="button" class="danger-btn" (click)="openDeleteOrderPopup(o)">Delete</button>
                            </div>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>
          }

          @if (tab() === 'products') {
            <section class="list-card">
              <div class="list-head">
                <h3>Products ({{ filteredProducts().length }})</h3>
                <div class="list-actions">
                  <button type="button" class="primary" (click)="addProduct()">Add Product</button>
                  <button type="button" class="primary ghost" (click)="addSoftware()">Add Software</button>
                  <button type="button" class="primary ghost" (click)="loadProducts()">Refresh</button>
                </div>
              </div>

              <div class="filters">
                <label class="filter">
                  <span>Search</span>
                  <input [(ngModel)]="productSearch" placeholder="Search by title / category" />
                </label>
                <label class="filter">
                  <span>Type</span>
                  <select [value]="productTypeFilter()" (change)="productTypeFilter.set($any($event.target).value)">
                    <option value="all">All</option>
                    <option value="products">Products</option>
                    <option value="software">Software</option>
                  </select>
                </label>
                <label class="filter">
                  <span>Status</span>
                  <select [value]="productStatusFilter()" (change)="productStatusFilter.set($any($event.target).value)">
                    <option value="all">All</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
              </div>

              @if (productsLoading()) {
                <p class="empty">Loading...</p>
              } @else if (filteredProducts().length === 0) {
                <p class="empty">No products found.</p>
              } @else {
                <div class="table-wrap">
                  <table class="admin-table products-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Title</th>
                        <th>Category</th>
                        <th>Type</th>
                        <th>Status</th>
                        <th>Upcoming</th>
                        <th>Home</th>
                        <th>Small</th>
                        <th>Reviews</th>
                        <th>Review Form</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (p of filteredProducts(); track p.productId) {
                        <tr>
                          <td>#{{ p.productId }}</td>
                          <td class="truncate">{{ p.title }}</td>
                          <td class="truncate">{{ p.productCategoryName }}</td>
                          <td>{{ isSoftwareProduct(p) ? 'Software' : 'Product' }}</td>
                          <td>{{ (p.isActive ?? true) ? 'Active' : 'Inactive' }}</td>
                          <td>{{ p.isUpcoming ? 'Yes' : 'No' }}</td>
                          <td>
                            <input
                              type="checkbox"
                              [checked]="p.isHomeBanner"
                              (change)="toggleHomeBanner(p, $any($event.target).checked)" />
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              [checked]="p.isSmallBanner"
                              (change)="toggleSmallBanner(p, $any($event.target).checked)" />
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              [checked]="p.showUserReviews"
                              (change)="toggleUserReviews(p, $any($event.target).checked)" />
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              [checked]="p.showUserReviewForm"
                              (change)="toggleUserReviewForm(p, $any($event.target).checked)" />
                          </td>
                          <td>
                            <div class="row-actions">
                              <button type="button" class="link-btn" (click)="viewProduct(p)">View</button>
                              <button type="button" class="link-btn" (click)="editProduct(p.productId)">Edit</button>
                              <button type="button" class="danger-btn" (click)="openDeleteProductPopup(p)">Delete</button>
                            </div>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>
          }

          @if (tab() === 'product-categories') {
            <section class="list-card">
              <div class="list-head">
                <h3>Product Categories ({{ filteredProductCategories().length }})</h3>
                <div class="list-actions">
                  <button type="button" class="primary" (click)="addProductCategory()">Add Category</button>
                  <button type="button" class="primary ghost" (click)="loadProductCategories()">Refresh</button>
                </div>
              </div>

              <div class="filters">
                <label class="filter">
                  <span>Search</span>
                  <input [(ngModel)]="productCategorySearch" placeholder="Search by title / type" />
                </label>
                <label class="filter">
                  <span>Status</span>
                  <select [value]="productCategoryStatusFilter()" (change)="productCategoryStatusFilter.set($any($event.target).value)">
                    <option value="all">All</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
              </div>

              @if (productCategoriesLoading()) {
                <p class="empty">Loading...</p>
              } @else if (filteredProductCategories().length === 0) {
                <p class="empty">No product categories found.</p>
              } @else {
                <div class="table-wrap">
                  <table class="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Title</th>
                        <th>Type</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (category of filteredProductCategories(); track category.productCategoryId) {
                        <tr>
                          <td>#{{ category.productCategoryId }}</td>
                          <td class="truncate">{{ category.title }}</td>
                          <td>{{ category.type || 'Product' }}</td>
                          <td>{{ (category.isActive ?? true) ? 'Active' : 'Inactive' }}</td>
                          <td>
                            <div class="row-actions">
                              <button type="button" class="link-btn" (click)="editProductCategory(category.productCategoryId)">Edit</button>
                              <button type="button" class="danger-btn" (click)="deleteProductCategory(category)">Delete</button>
                            </div>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>
          }

          @if (tab() === 'users') {
            <section class="list-card">
              <div class="list-head">
                <h3>Users ({{ users().length }})</h3>
                <button type="button" class="primary" (click)="addUser()">Add User</button>
              </div>

              @if (users().length === 0) {
                <p class="empty">No users found.</p>
              } @else {
                <div class="table-wrap">
                  <table class="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (u of users(); track u.id) {
                        <tr>
                          <td>{{ u.fullName }}</td>
                          <td>{{ u.email }}</td>
                          <td>{{ u.roles.includes('Admin') ? 'Admin' : 'User' }}</td>
                          <td>{{ u.isActive ? 'Active' : 'Inactive' }}</td>
                          <td>
                            <div class="row-actions">
                              <button type="button" class="link-btn" (click)="viewUser(u)">View</button>
                              <button type="button" class="link-btn" (click)="editUser(u.id)">Edit</button>
                              <button type="button" class="danger-btn" (click)="deleteUser(u)">Delete</button>
                            </div>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>
          }

          @if (tab() === 'careers') {
            <section class="list-card">
              <div class="list-head">
                <h3>Career submissions ({{ careers().length }})</h3>
                <button type="button" class="primary" (click)="loadCareers()">Refresh</button>
              </div>

              @if (careerLoading()) {
                <p class="empty">Loading...</p>
              } @else if (careers().length === 0) {
                <p class="empty">No submissions yet.</p>
              } @else {
                <div class="table-wrap">
                  <table class="admin-table careers-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Name</th>
                        <th>Role</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Resume</th>
                        <th>Read</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (item of careers(); track item.careerSubmissionId) {
                        <tr [class.unread]="!item.isRead">
                          <td>{{ item.createdAtUtc | date: 'short' }}</td>
                          <td>{{ item.fullName }}</td>
                          <td>{{ item.position }}</td>
                          <td>{{ item.email }}</td>
                          <td>{{ item.phone || '-' }}</td>
                          <td>
                            <button type="button" class="link-btn" (click)="openResume(item)">Open PDF</button>
                          </td>
                          <td>
                            <input type="checkbox" [checked]="item.isRead" (change)="toggleRead(item, $event)" />
                          </td>
                          <td>
                            <button type="button" class="danger-btn" (click)="deleteCareer(item)">Delete</button>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>
          }
        </main>
      </div>

      @if (deleteDialog()) {
        <div class="delete-overlay" (click)="closeDeletePopup()">
          <div class="delete-modal" (click)="$event.stopPropagation()">
            <h4>Confirm Delete</h4>
            @if (deleteDialog()!.type === 'product') {
              <p>
                Are you sure you want to delete product
                <strong>"{{ deleteDialog()!.label }}"</strong>?
              </p>
            } @else {
              <p>
                Are you sure you want to delete order
                <strong>#{{ deleteDialog()!.id }}</strong>?
              </p>
            }
            <div class="delete-actions">
              <button type="button" class="link-btn" (click)="closeDeletePopup()">Cancel</button>
              <button type="button" class="danger-btn" (click)="confirmDelete()">Delete</button>
            </div>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
      margin: -0.5rem;
    }
    .admin-shell {
      border: 1px solid #d9e3ea;
      border-radius: .75rem;
      background: #f7fbfd;
      padding: .45rem;
      min-height: 58vh;
    }
    .admin-top {
      display: flex;
      align-items: center;
      gap: .45rem;
      margin-bottom: .4rem;
    }
    .admin-top h2 {
      margin: 0;
      color: #143746;
      font-size: 1.15rem;
    }
    .menu-toggle {
      width: 2.5rem;
      height: 2.5rem;
      border: 1px solid #bcd0da;
      border-radius: .55rem;
      background: #fff;
      display: inline-flex;
      flex-direction: column;
      justify-content: center;
      gap: .27rem;
      padding: .45rem;
      cursor: pointer;
    }
    .menu-toggle span {
      height: 2px;
      width: 100%;
      background: #123f52;
      border-radius: 999px;
      display: block;
    }
    .admin-layout {
      display: grid;
      grid-template-columns: 220px minmax(0, 1fr);
      gap: .45rem;
      align-items: stretch;
      min-height: calc(100vh - 11.5rem);
    }
    .admin-layout.menu-hidden {
      grid-template-columns: 0 minmax(0, 1fr);
    }
    .side-menu {
      background: #fff;
      border: 1px solid #d3e1e8;
      border-radius: .65rem;
      padding: .35rem;
      display: grid;
      gap: .3rem;
      align-content: start;
      min-height: 100%;
      overflow: hidden;
    }
    .side-menu.is-hidden {
      width: 0;
      padding: 0;
      border-width: 0;
      opacity: 0;
      pointer-events: none;
    }
    .side-menu button {
      border: 1px solid #d6e5ed;
      border-radius: .45rem;
      padding: .42rem .48rem;
      text-align: left;
      font-weight: 600;
      color: #1f4b5c;
      background: #f1f7fb;
      cursor: pointer;
    }
    .side-menu button.active {
      background: #0f6f83;
      border-color: #0f6f83;
      color: #fff;
    }
    .content-pane {
      min-height: 100%;
      border: 1px dashed #c8d9e3;
      border-radius: .65rem;
      background: #fff;
      padding: .5rem;
    }
    .message {
      margin: 0 0 .5rem;
      color: #a43a1f;
      font-weight: 600;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: .45rem;
      margin-bottom: .45rem;
    }
    .stat-card {
      border: 1px solid #d8e6ee;
      border-radius: .55rem;
      padding: .45rem;
      background: #f8fcfe;
    }
    .stat-card p {
      margin: 0 0 .2rem;
      color: #446270;
      font-size: .82rem;
      font-weight: 700;
    }
    .stat-card strong {
      color: #0f5267;
      font-size: 1.05rem;
    }
    .charts-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: .9rem;
    }
    .chart-card {
      border: 1px solid #d8e6ee;
      border-radius: .55rem;
      padding: .8rem;
      background: #fff;
    }
    .chart-card h3 {
      margin: 0 0 .45rem;
      font-size: .92rem;
      color: #173f51;
    }
    .chart-filter {
      display: grid;
      grid-template-columns: auto minmax(150px, 220px) auto minmax(150px, 220px);
      align-items: center;
      justify-content: start;
      gap: .55rem .8rem;
      margin-bottom: .55rem;
    }
    .status-chart-filter {
      grid-template-columns: auto minmax(150px, 220px) auto minmax(150px, 220px) auto minmax(180px, 260px);
    }
    .product-chart-filter {
      grid-template-columns: auto minmax(120px, 180px) auto minmax(120px, 180px) auto minmax(220px, 320px);
    }
    .cancel-return-filter {
      grid-template-columns: auto minmax(120px, 180px) auto minmax(120px, 180px) auto minmax(180px, 320px);
    }
    .chart-filter label {
      color: #2b5668;
      font-size: .84rem;
      font-weight: 700;
    }
    .filter-select {
      min-width: 170px;
    }
    .bar-row {
      display: grid;
      grid-template-columns: minmax(180px, 360px) minmax(320px, 1fr) auto;
      gap: .6rem;
      align-items: center;
      margin-bottom: .45rem;
      font-size: .82rem;
      color: #2d5567;
    }
    .bar-track {
      height: .62rem;
      border-radius: 999px;
      background: #e8f1f6;
      overflow: hidden;
      border: 1px solid #d7e6ee;
    }
    .bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #0f6f83, #39a5be);
    }
    .bar-fill.alt {
      background: linear-gradient(90deg, #1f7a59, #48bf8f);
    }
    .donut-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: .9rem; }
    .donut-row { display: grid; grid-template-columns: 160px minmax(0, 1fr); gap: .8rem; align-items: center; }
    .donut-svg { width: 160px; height: 160px; display: block; margin: 0 auto; }
    .donut-track { fill: none; stroke: #e8f1f6; stroke-width: 8; }
    .donut-seg { fill: none; stroke-width: 8; transform: rotate(-90deg); transform-origin: 50% 50%; }
    .legend { list-style: none; padding: 0; margin: 0; display: grid; gap: .32rem; max-height: 190px; overflow: auto; }
    .legend li { display: grid; grid-template-columns: 12px minmax(0, 1fr) auto; align-items: center; gap: .5rem; font-size: .82rem; color: #2d5567; }
    .swatch { width: 12px; height: 12px; border-radius: 3px; border: 1px solid rgba(17, 24, 39, .15); }
    .legend-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .column-chart {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
      gap: .55rem;
      align-items: end;
      min-height: 220px;
    }
    .column-item {
      display: grid;
      gap: .3rem;
      justify-items: center;
      align-items: end;
    }
    .column-track {
      width: 100%;
      max-width: 70px;
      height: 150px;
      border: 1px solid #d7e6ee;
      border-radius: .45rem;
      background: #eef6fa;
      display: flex;
      align-items: end;
      overflow: hidden;
    }
    .column-fill {
      width: 100%;
      background: linear-gradient(180deg, #48bf8f, #1f7a59);
      border-radius: .35rem .35rem 0 0;
      min-height: 2px;
    }
    .column-value {
      font-size: .82rem;
      color: #1e4d61;
    }
    .column-label {
      max-width: 100px;
      font-size: .73rem;
      color: #4b6d7d;
      text-align: center;
    }
    .stock-chart { border: 1px solid #d7e6ee; border-radius: .6rem; background: linear-gradient(180deg, #fbfdff 0%, #f1f8fc 100%); padding: .55rem; }
    .stock-svg { width: 100%; height: 220px; display: block; }
    .stock-grid { stroke: #d9e8ef; stroke-width: 1; }
    .stock-axis { stroke: #a9c3cf; stroke-width: 1.2; }
    .stock-line { fill: none; stroke: #0f6f83; stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
    .stock-point { fill: #0f6f83; stroke: #dff1f7; stroke-width: 2; }
    .stock-y-label { fill: #567484; font-size: 10px; text-anchor: end; }
    .stock-x-label { fill: #567484; font-size: 10px; text-anchor: middle; }
    .stock-meta { margin-top: .25rem; display: flex; justify-content: space-between; gap: .5rem; color: #2b5a6d; font-size: .78rem; flex-wrap: wrap; }
    .list-card h3 {
      margin: 0 0 .4rem;
      color: #173f51;
      font-size: .95rem;
    }
    .list-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .5rem;
      margin-bottom: .5rem;
      flex-wrap: wrap;
    }
    .category-form {
      display: flex;
      align-items: center;
      gap: .5rem;
      flex-wrap: wrap;
      margin-bottom: .7rem;
    }
    .category-image-field {
      display: inline-flex;
      align-items: center;
      gap: .5rem;
      flex-wrap: wrap;
    }
    .category-image-preview {
      width: 70px;
      height: 48px;
      object-fit: cover;
      border-radius: .5rem;
      border: 1px solid #d4e2ea;
      background: #fff;
      box-shadow: 0 6px 12px rgba(18, 52, 70, 0.08);
    }
    .category-form input {
      border: 1px solid #bcd1da;
      border-radius: .45rem;
      padding: .35rem .5rem;
      min-width: 220px;
    }
    .category-form textarea {
      border: 1px solid #bcd1da;
      border-radius: .45rem;
      padding: .35rem .5rem;
      min-width: 220px;
      min-height: 2.6rem;
      resize: vertical;
    }
    .check-row {
      display: inline-flex;
      align-items: center;
      gap: .45rem;
      color: #1f4954;
      font-weight: 600;
    }
    .primary {
      border: 1px solid #0f6f83;
      border-radius: .45rem;
      background: #0f6f83;
      color: #fff;
      font-weight: 600;
      padding: .35rem .6rem;
      cursor: pointer;
    }
    .primary.ghost {
      background: #edf6f9;
      color: #0e5b6c;
      border-color: #b7d3dd;
    }
    .primary.small {
      padding: .2rem .5rem;
      font-size: .8rem;
    }
    .list-actions {
      display: inline-flex;
      align-items: center;
      gap: .35rem;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .filters {
      display: flex;
      gap: .45rem;
      flex-wrap: wrap;
      align-items: end;
      margin: .55rem 0;
    }
    .filter {
      display: grid;
      gap: .25rem;
      color: #1f4954;
      font-weight: 600;
      min-width: 220px;
    }
    .filter span {
      font-size: .84rem;
    }
    .filter input,
    .filter select {
      border: 1px solid #bcd1da;
      border-radius: .45rem;
      padding: .35rem .5rem;
      min-width: 220px;
      background: #fff;
    }
    .products-table td input[type="checkbox"] {
      width: 1.05rem;
      height: 1.05rem;
      accent-color: #0f6f83;
    }
    .table-wrap {
      overflow-x: auto;
      border: 1px solid #d8e6ee;
      border-radius: .55rem;
    }
    .admin-table {
      width: 100%;
      border-collapse: collapse;
      font-size: .84rem;
    }
    .admin-table th,
    .admin-table td {
      border-bottom: 1px solid #e4eef3;
      padding: .4rem;
      text-align: left;
      color: #244a5b;
      vertical-align: top;
    }
    .admin-table thead th {
      background: #f5fafc;
      color: #173f51;
      font-weight: 700;
    }
    .careers-table tr.unread td {
      font-weight: 700;
    }
    .row-actions {
      display: inline-flex;
      gap: .25rem;
      flex-wrap: wrap;
    }
    .link-btn,
    .danger-btn {
      border: 1px solid #bfd3dd;
      border-radius: .4rem;
      background: #fff;
      color: #1d5b72;
      padding: .2rem .5rem;
      font-weight: 600;
      cursor: pointer;
    }
    .danger-btn {
      border-color: #e6c8c5;
      color: #b33e31;
      background: #fff8f7;
    }
    .detail-card {
      margin-top: .55rem;
      border: 1px solid #d8e6ee;
      border-radius: .55rem;
      padding: .5rem;
      background: #f9fcfe;
    }
    .detail-card h4 {
      margin: 0 0 .35rem;
      color: #173f51;
      font-size: .9rem;
    }
    .detail-card p {
      margin: .2rem 0;
      color: #2d5567;
      font-size: .83rem;
    }
    .detail-card ul {
      margin: .2rem 0 0;
      padding-left: 1rem;
      display: grid;
      gap: .15rem;
      color: #2d5567;
      font-size: .82rem;
    }
    .status-select {
      border: 1px solid #bcd1da;
      border-radius: .35rem;
      padding: .2rem .35rem;
      background: #fff;
      color: #244a5b;
      min-width: 110px;
    }
    .status-current {
      display: inline-block;
      min-width: 80px;
      margin-right: .45rem;
      font-size: .84rem;
      font-weight: 700;
      color: #1f5a70;
      vertical-align: middle;
    }
    .toggle-switch {
      position: relative;
      display: inline-block;
      width: 44px;
      height: 24px;
    }
    .toggle-switch input {
      opacity: 0;
      width: 0;
      height: 0;
    }
    .toggle-switch .slider {
      position: absolute;
      cursor: pointer;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: #d6e3ea;
      transition: .2s;
      border-radius: 999px;
      box-shadow: inset 0 0 0 1px #b6c8d0;
    }
    .toggle-switch .slider:before {
      position: absolute;
      content: "";
      height: 18px;
      width: 18px;
      left: 3px;
      bottom: 3px;
      background-color: white;
      transition: .2s;
      border-radius: 50%;
      box-shadow: 0 1px 3px rgba(0,0,0,.25);
    }
    .toggle-switch input:checked + .slider {
      background-color: #1f9e65;
      box-shadow: inset 0 0 0 1px #1a8554;
    }
    .toggle-switch input:checked + .slider:before {
      transform: translateX(20px);
    }
    .list-card ul {
      margin: 0;
      padding-left: 1rem;
      display: grid;
      gap: .2rem;
      color: #2d5567;
      font-size: .85rem;
    }
    .truncate {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .empty {
      margin: 0;
      color: #577485;
      font-size: .82rem;
    }
    .delete-overlay {
      position: fixed;
      inset: 0;
      background: rgba(8, 29, 37, .45);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }
    .delete-modal {
      width: min(420px, 100%);
      border: 1px solid #d8e6ee;
      border-radius: .7rem;
      background: #fff;
      box-shadow: 0 12px 28px rgba(8, 29, 37, .24);
      padding: .9rem;
    }
    .delete-modal h4 {
      margin: 0 0 .35rem;
      color: #173f51;
      font-size: 1rem;
    }
    .delete-modal p {
      margin: 0;
      color: #2b4f5f;
      font-size: .9rem;
      line-height: 1.45;
    }
    .delete-actions {
      margin-top: .8rem;
      display: flex;
      justify-content: flex-end;
      gap: .45rem;
    }
    @media (max-width: 900px) {
      .admin-layout {
        grid-template-columns: 1fr;
        min-height: auto;
      }
      .admin-layout.menu-hidden {
        grid-template-columns: 1fr;
      }
      .side-menu.is-hidden {
        display: none;
      }
      .stats-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .chart-filter {
        grid-template-columns: 1fr;
        gap: .35rem;
      }
      .filter-select {
        width: 100%;
        min-width: 0;
      }
      .bar-row {
        grid-template-columns: 1fr;
        gap: .35rem;
      }
      .bar-row strong {
        justify-self: end;
      }
    }
  `
})
export class AdminDashboardPageComponent implements OnInit {
  readonly menuOpen = signal(true);
  readonly tab = signal<'overview' | 'orders' | 'products' | 'product-categories' | 'users' | 'careers'>('products');
  readonly orders = signal<Order[]>([]);
  readonly users = signal<ApiUser[]>([]);
  readonly careers = signal<CareerSubmission[]>([]);
  readonly careerLoading = signal(false);
  readonly deleteDialog = signal<DeleteDialog | null>(null);
  readonly products = signal<Product[]>([]);
  readonly productsLoading = signal(false);
  readonly productCategories = signal<ProductCategory[]>([]);
  readonly productCategoriesLoading = signal(false);

  productSearch = '';
  readonly productTypeFilter = signal<'all' | 'products' | 'software'>('all');
  readonly productStatusFilter = signal<'all' | 'active' | 'inactive'>('all');
  productCategorySearch = '';
  readonly productCategoryStatusFilter = signal<'all' | 'active' | 'inactive'>('all');

  readonly filteredProducts = computed(() => {
    const query = this.productSearch.trim().toLowerCase();
    const type = this.productTypeFilter();
    const status = this.productStatusFilter();

    return this.products().filter((p) => {
      if (type === 'products' && this.isSoftwareProduct(p)) return false;
      if (type === 'software' && !this.isSoftwareProduct(p)) return false;

      const isActive = p.isActive ?? true;
      if (status === 'active' && !isActive) return false;
      if (status === 'inactive' && isActive) return false;

      if (!query) return true;
      return (
        p.title.toLowerCase().includes(query) ||
        (p.productCategoryName || '').toLowerCase().includes(query) ||
        String(p.productId).includes(query)
      );
    });
  });
  readonly filteredProductCategories = computed(() => {
    const query = this.productCategorySearch.trim().toLowerCase();
    const status = this.productCategoryStatusFilter();
    return this.productCategories().filter((category) => {
      const isActive = category.isActive ?? true;
      if (status === 'active' && !isActive) return false;
      if (status === 'inactive' && isActive) return false;
      if (!query) return true;
      return (
        category.title.toLowerCase().includes(query) ||
        (category.type || '').toLowerCase().includes(query) ||
        String(category.productCategoryId).includes(query)
      );
    });
  });
  readonly orderStatusDrafts = signal<Record<number, number>>({});
  readonly statusYearFilter = signal('all');
  readonly statusMonthFilter = signal('all');
  readonly statusOrderFilter = signal('all');
  readonly productYearFilter = signal('all');
  readonly productMonthFilter = signal('all');
  readonly productItemFilter = signal('all');
  readonly totalYearFilter = signal('all');
  readonly totalMonthFilter = signal('all');
  readonly cancelReturnYearFilter = signal('all');
  readonly cancelReturnMonthFilter = signal('all');
  readonly cancelReturnUserFilter = signal('all');
  readonly message = signal('');
  
  readonly monthSelectOptions = [
    { key: '01', label: 'Jan' },
    { key: '02', label: 'Feb' },
    { key: '03', label: 'Mar' },
    { key: '04', label: 'Apr' },
    { key: '05', label: 'May' },
    { key: '06', label: 'Jun' },
    { key: '07', label: 'Jul' },
    { key: '08', label: 'Aug' },
    { key: '09', label: 'Sep' },
    { key: '10', label: 'Oct' },
    { key: '11', label: 'Nov' },
    { key: '12', label: 'Dec' }
  ] as const;
  readonly orderStatusSelectOptions = [
    { key: '1', label: 'Pending' },
    { key: '2', label: 'Confirmed' },
    { key: '3', label: 'Shipped' },
    { key: '4', label: 'Delivered' },
    { key: '5', label: 'Cancelled' },
    { key: '6', label: 'Returned' }
  ] as const;

  readonly totalPurchase = computed(() => this.orders().reduce((sum, item) => sum + item.totalAmount, 0));

  isSoftwareProduct(product: Product): boolean {
    return product.isApp === true || (product.productCategoryName || '').trim().toLowerCase() === 'software';
  }
  readonly yearOptions = computed(() => {
    const years = new Set<string>();
    for (const order of this.orders()) {
      const monthKey = this.toMonthKey(order.createdAtUtc);
      if (monthKey) {
        years.add(monthKey.slice(0, 4));
      }
    }
    return [...years].sort((a, b) => b.localeCompare(a));
  });
  readonly userFilterOptions = computed(() => {
    return this.users()
      .map((u) => ({ id: u.id, label: u.fullName || u.email || u.id }))
      .sort((a, b) => a.label.localeCompare(b.label));
  });
  readonly statusFilteredOrders = computed(() => {
    return this.filterOrdersByYearMonth(this.statusYearFilter(), this.statusMonthFilter());
  });
  readonly cancelReturnFilteredOrders = computed(() => {
    const base = this.filterOrdersByYearMonth(this.cancelReturnYearFilter(), this.cancelReturnMonthFilter());
    const userId = this.cancelReturnUserFilter();
    return userId === 'all' ? base : base.filter((order) => order.userId === userId);
  });
  readonly cancelByUserData = computed(() => this.buildStatusByUserData(this.cancelReturnFilteredOrders(), 5));
  readonly returnByUserData = computed(() => this.buildStatusByUserData(this.cancelReturnFilteredOrders(), 6));
  readonly cancelTotal = computed(() => this.cancelByUserData().reduce((sum, item) => sum + item.count, 0));
  readonly returnTotal = computed(() => this.returnByUserData().reduce((sum, item) => sum + item.count, 0));
  readonly cancelDonutSegments = computed(() => this.toDonutSegments(this.cancelByUserData()));
  readonly returnDonutSegments = computed(() => this.toDonutSegments(this.returnByUserData()));
  readonly totalFilteredOrders = computed(() => {
    return this.filterOrdersByYearMonth(this.totalYearFilter(), this.totalMonthFilter());
  });
  readonly orderStatusData = computed(() => {
    const labels: Array<{ key: number; label: string }> = [
      { key: 1, label: 'Pending' },
      { key: 2, label: 'Confirmed' },
      { key: 3, label: 'Shipped' },
      { key: 4, label: 'Delivered' },
      { key: 5, label: 'Cancelled' },
      { key: 6, label: 'Returned' }
    ];
    const selected = this.statusOrderFilter();
    const allowedKeys = new Set(labels.map((x) => String(x.key)));
    const filteredLabels = selected === 'all' || !allowedKeys.has(selected) ? labels : labels.filter((x) => String(x.key) === selected);
    const orders = this.statusFilteredOrders();
    const total = Math.max(1, orders.length);
    return filteredLabels.map((item) => {
      const count = orders.filter((order) => this.normalizeOrderStatus(order.status) === item.key).length;
      return { ...item, count, percent: (count / total) * 100 };
    });
  });
  readonly monthlyTotalSalesData = computed(() => {
    const amountByMonth = new Map<string, number>();
    for (const order of this.totalFilteredOrders()) {
      const status = this.normalizeOrderStatus(order.status);
      if (status === 1 || status === 5 || status === 6) {
        continue;
      }
      const monthKey = this.toMonthKey(order.createdAtUtc);
      if (!monthKey) {
        continue;
      }
      amountByMonth.set(monthKey, (amountByMonth.get(monthKey) ?? 0) + order.totalAmount);
    }
    const rows = [...amountByMonth.entries()]
      .map(([monthKey, amount]) => ({ monthKey, monthLabel: this.monthLabelFromKey(monthKey), amount }))
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey));
    const max = Math.max(1, ...rows.map((item) => item.amount));
    return rows.map((item) => ({ ...item, percent: (item.amount / max) * 100 }));
  });
  readonly totalSalesLineChart = computed(() => {
    const data = this.monthlyTotalSalesData();
    const width = 760;
    const height = 260;
    const padLeft = 58;
    const padRight = 16;
    const padTop = 14;
    const padBottom = 34;
    const innerWidth = width - padLeft - padRight;
    const innerHeight = height - padTop - padBottom;
    const max = Math.max(1, ...data.map((item) => item.amount));
    const step = data.length > 1 ? innerWidth / (data.length - 1) : 0;
    const points = data.map((item, index) => ({
      ...item,
      x: padLeft + step * index,
      y: padTop + innerHeight - (item.amount / max) * innerHeight
    }));
    const yTicks = Array.from({ length: 6 }, (_, index) => {
      const ratio = index / 5;
      const value = max * (1 - ratio);
      return {
        index,
        value,
        y: padTop + innerHeight * ratio,
        label: this.formatAxisValue(value)
      };
    });

    const linePath = points
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' ');
    const maxXLabel = points.length > 0 ? points[points.length - 1].monthLabel : '-';
    return {
      points,
      yTicks,
      linePath,
      axisStartX: padLeft,
      axisEndX: width - padRight,
      axisBottomY: height - padBottom,
      maxXLabel,
      maxY: max
    };
  });
  private readonly syncChartFilters = effect(() => {
    const years = this.yearOptions();
    const userIds = this.users().map((u) => u.id);
    const statusKeys = this.orderStatusSelectOptions.map((x) => x.key as string);

    if (this.statusYearFilter() !== 'all' && !years.includes(this.statusYearFilter())) {
      this.statusYearFilter.set('all');
    }
    if (this.totalYearFilter() !== 'all' && !years.includes(this.totalYearFilter())) {
      this.totalYearFilter.set('all');
    }
    if (this.statusOrderFilter() !== 'all' && !statusKeys.includes(this.statusOrderFilter())) {
      this.statusOrderFilter.set('all');
    }
    if (this.cancelReturnYearFilter() !== 'all' && !years.includes(this.cancelReturnYearFilter())) {
      this.cancelReturnYearFilter.set('all');
    }
    if (this.cancelReturnUserFilter() !== 'all' && !userIds.includes(this.cancelReturnUserFilter())) {
      this.cancelReturnUserFilter.set('all');
    }
  });

  constructor(
    private readonly api: ApiService,
    private readonly route: ActivatedRoute,
    private readonly confirm: ConfirmDialogService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    const queryTab = this.route.snapshot.queryParamMap.get('tab');
    if (
      queryTab === 'overview' ||
      queryTab === 'orders' ||
      queryTab === 'products' ||
      queryTab === 'product-categories' ||
      queryTab === 'users' ||
      queryTab === 'careers'
    ) {
      this.tab.set(queryTab);
    } else {
      void this.router.navigate(['/admin'], {
        queryParams: { tab: 'products' },
        replaceUrl: true
      });
    }

    this.api.getOrders().subscribe({
      next: (data) => {
        this.orders.set(data);
        const drafts: Record<number, number> = {};
        for (const order of data) {
          drafts[order.id] = this.normalizeOrderStatus(order.status);
        }
        this.orderStatusDrafts.set(drafts);
      },
      error: () => this.message.set('Failed loading orders.')
    });

    this.api.getUsers().subscribe({
      next: (data) => this.users.set(data),
      error: () => this.message.set('Failed loading users.')
    });

    this.loadProducts();
    this.loadProductCategories();
    this.loadCareers();
  }

  setTab(next: 'overview' | 'orders' | 'products' | 'product-categories' | 'users' | 'careers'): void {
    this.tab.set(next);
    void this.router.navigate(['/admin'], { queryParams: { tab: next } });
  }

  loadProducts(): void {
    this.productsLoading.set(true);
    this.api.getProducts(true).subscribe({
      next: (items) => {
        const sorted = [...items].sort((a, b) => a.title.localeCompare(b.title) || a.productId - b.productId);
        this.products.set(sorted);
        this.productsLoading.set(false);
      },
      error: () => {
        this.message.set('Failed loading products.');
        this.productsLoading.set(false);
      }
    });
  }

  loadProductCategories(): void {
    this.productCategoriesLoading.set(true);
    this.api.getProductCategories(true).subscribe({
      next: (items) => {
        const sorted = [...items].sort((a, b) => a.title.localeCompare(b.title) || a.productCategoryId - b.productCategoryId);
        this.productCategories.set(sorted);
        this.productCategoriesLoading.set(false);
      },
      error: () => {
        this.message.set('Failed loading product categories.');
        this.productCategoriesLoading.set(false);
      }
    });
  }

  loadCareers(): void {
    this.careerLoading.set(true);
    this.api.getCareerSubmissions().subscribe({
      next: (data) => this.careers.set(data),
      error: () => this.message.set('Failed loading career submissions.'),
      complete: () => this.careerLoading.set(false)
    });
  }

  private formatError(err: any, fallback: string): string {
    const errorText = typeof err?.error === 'string' ? err.error : '';
    if (errorText.trim()) {
      return errorText;
    }
    const messageText = typeof err?.message === 'string' ? err.message : '';
    if (messageText.trim()) {
      return messageText;
    }
    const statusText = typeof err?.statusText === 'string' ? err.statusText : '';
    if (statusText.trim()) {
      return statusText;
    }
    try {
      const payload = err?.error ?? err;
      if (payload) {
        return JSON.stringify(payload);
      }
    } catch {
      // ignore
    }
    return fallback;
  }

  openResume(item: CareerSubmission): void {
    this.api.getCareerResume(item.careerSubmissionId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener');
        setTimeout(() => URL.revokeObjectURL(url), 30_000);

        if (!item.isRead) {
          this.api.setCareerSubmissionRead(item.careerSubmissionId, true).subscribe({
            next: (updated) => {
              this.careers.update((items) =>
                items.map((x) => (x.careerSubmissionId === updated.careerSubmissionId ? updated : x))
              );
            }
          });
        }
      },
      error: () => this.message.set('Unable to open resume.')
    });
  }

  toggleRead(item: CareerSubmission, event: Event): void {
    const checked = (event.target as HTMLInputElement | null)?.checked ?? false;
    this.api.setCareerSubmissionRead(item.careerSubmissionId, checked).subscribe({
      next: (updated) => {
        this.careers.update((items) =>
          items.map((x) => (x.careerSubmissionId === updated.careerSubmissionId ? updated : x))
        );
      },
      error: () => this.message.set('Unable to update read status.')
    });
  }

  async deleteCareer(item: CareerSubmission): Promise<void> {
    const shouldDelete = await this.confirm.confirm({
      title: 'Delete submission',
      message: `Delete career submission from "${item.fullName}"?`,
      confirmText: 'Yes',
      cancelText: 'No',
      destructive: true
    });

    if (!shouldDelete) {
      return;
    }

    this.api.deleteCareerSubmission(item.careerSubmissionId).subscribe({
      next: () => {
        this.careers.update((items) => items.filter((x) => x.careerSubmissionId !== item.careerSubmissionId));
      },
      error: () => this.message.set('Failed to delete career submission.')
    });
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  setStatusYearFilter(year: string): void {
    this.statusYearFilter.set(year);
  }

  setStatusMonthFilter(month: string): void {
    this.statusMonthFilter.set(month);
  }

  setStatusOrderFilter(statusKey: string): void {
    this.statusOrderFilter.set(statusKey);
  }

  setProductYearFilter(year: string): void {
    this.productYearFilter.set(year);
  }

  setProductMonthFilter(month: string): void {
    this.productMonthFilter.set(month);
  }

  setProductItemFilter(productId: string): void {
    this.productItemFilter.set(productId);
  }

  setTotalYearFilter(year: string): void {
    this.totalYearFilter.set(year);
  }

  setTotalMonthFilter(month: string): void {
    this.totalMonthFilter.set(month);
  }

  setCancelReturnYearFilter(year: string): void {
    this.cancelReturnYearFilter.set(year);
  }

  setCancelReturnMonthFilter(month: string): void {
    this.cancelReturnMonthFilter.set(month);
  }

  setCancelReturnUserFilter(userId: string): void {
    this.cancelReturnUserFilter.set(userId);
  }

  orderStatusText(status: number): string {
    const map: Record<number, string> = {
      1: 'Pending',
      2: 'Confirmed',
      3: 'Shipped',
      4: 'Delivered',
      5: 'Cancelled',
      6: 'Returned'
    };
    return map[this.normalizeOrderStatus(status)] ?? 'Pending';
  }

  getDraftStatus(orderId: number, fallbackStatus = 1): number {
    const draft = this.orderStatusDrafts()[orderId];
    if (draft === undefined || draft === null) {
      return this.normalizeOrderStatus(fallbackStatus);
    }
    return this.normalizeOrderStatus(draft);
  }

  setDraftStatus(orderId: number, statusValue: string): void {
    const status = this.normalizeOrderStatus(Number(statusValue));
    if (!Number.isFinite(status)) {
      return;
    }
    if (status === 4 && !this.canSelectDelivered(orderId)) {
      this.message.set('Only shipped orders can be marked as delivered.');
      return;
    }
    this.orderStatusDrafts.update((drafts) => ({ ...drafts, [orderId]: status }));
  }

  canSelectDelivered(orderId: number, fallbackStatus = 1): boolean {
    const liveStatus = this.orders().find((item) => item.id === orderId)?.status;
    const statusFallback = liveStatus ?? fallbackStatus;
    const currentStatus = this.getDraftStatus(orderId, statusFallback);
    return currentStatus === 3 || currentStatus === 4;
  }

  viewOrder(order: Order): void {
    void this.router.navigate(['/orders', order.id], { queryParams: { from: 'admin' } });
  }

  openDeleteOrderPopup(order: Order): void {
    this.deleteDialog.set({ type: 'order', id: order.id, label: `#${order.id}` });
  }

  saveOrderStatus(order: Order): void {
    const status = this.getDraftStatus(order.id, order.status);
    if (status === this.normalizeOrderStatus(order.status)) {
      return;
    }
    if (status === 4 && !this.canSelectDelivered(order.id, order.status)) {
      this.message.set('Only shipped orders can be marked as delivered.');
      return;
    }

    this.api.updateOrderStatus(order.id, status).subscribe({
      next: (updated) => {
        this.orders.update((items) => items.map((item) => (item.id === updated.id ? updated : item)));
        this.orderStatusDrafts.update((drafts) => ({ ...drafts, [updated.id]: updated.status }));
        this.message.set('');
      },
      error: (error) => {
        const apiError = error?.error;
        const apiMessage = typeof apiError === 'string'
          ? apiError
          : apiError?.message || apiError?.title || 'Failed to update order status.';
        this.message.set(apiMessage);
      }
    });
  }

  deleteOrder(order: Order): void {
    this.api.deleteOrder(order.id).subscribe({
      next: () => {
        this.orders.update((items) => items.filter((item) => item.id !== order.id));
        this.orderStatusDrafts.update((drafts) => {
          const next = { ...drafts };
          delete next[order.id];
          return next;
        });
      },
      error: () => this.message.set('Failed to delete order.')
    });
  }

  private toMonthKey(value: string): string | null {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return null;
    }
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }

  private monthLabelFromKey(monthKey: string): string {
    const [yearText, monthText] = monthKey.split('-');
    const year = Number(yearText);
    const month = Number(monthText);
    if (!Number.isFinite(year) || !Number.isFinite(month)) {
      return monthKey;
    }
    return new Date(Date.UTC(year, month - 1, 1)).toLocaleString('en-US', { month: 'short', year: 'numeric' });
  }

  private formatAxisValue(value: number): string {
    if (!Number.isFinite(value)) {
      return '0';
    }
    return Math.round(value).toLocaleString('en-IN');
  }

  private filterOrdersByYearMonth(year: string, month: string): Order[] {
    return this.orders().filter((order) => {
      const monthKey = this.toMonthKey(order.createdAtUtc);
      if (!monthKey) {
        return false;
      }
      const orderYear = monthKey.slice(0, 4);
      const orderMonth = monthKey.slice(5, 7);
      const yearMatch = year === 'all' || orderYear === year;
      const monthMatch = month === 'all' || orderMonth === month;
      return yearMatch && monthMatch;
    });
  }

  private normalizeOrderStatus(status: number): number {
    return status >= 1 && status <= 6 ? status : 1;
  }

  private buildStatusByUserData(orders: Order[], statusKey: number): UserDonutRow[] {
    const counts = new Map<string, number>();
    for (const order of orders) {
      if (this.normalizeOrderStatus(order.status) !== statusKey) {
        continue;
      }
      const userId = (order.userId || '').trim();
      if (!userId) {
        continue;
      }
      counts.set(userId, (counts.get(userId) ?? 0) + 1);
    }

    const userLabelMap = new Map<string, string>(this.users().map((u) => [u.id, u.fullName || u.email || u.id]));
    return [...counts.entries()]
      .map(([userId, count]) => ({
        userId,
        userName: userLabelMap.get(userId) ?? userId,
        count,
        color: this.colorForUser(userId)
      }))
      .filter((row) => row.count > 0)
      .sort((a, b) => b.count - a.count || a.userName.localeCompare(b.userName));
  }

  private toDonutSegments(rows: UserDonutRow[]): DonutSegment[] {
    const total = rows.reduce((sum, row) => sum + row.count, 0);
    if (total <= 0) {
      return [];
    }

    let cumulative = 0;
    return rows.map((row) => {
      const percent = (row.count / total) * 100;
      const dashoffset = -cumulative;
      cumulative += percent;
      return {
        key: row.userId,
        color: row.color,
        dasharray: `${percent} ${Math.max(0, 100 - percent)}`,
        dashoffset
      };
    });
  }

  private colorForUser(userId: string): string {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      hash = (hash * 31 + userId.charCodeAt(i)) | 0;
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue} 72% 42%)`;
  }

  addProduct(): void {
    void this.router.navigate(['/admin/products/new']);
  }

  addSoftware(): void {
    void this.router.navigate(['/admin/products/new'], { queryParams: { isApp: true } });
  }

  addProductCategory(): void {
    void this.router.navigate(['/admin/product-categories/new']);
  }

  editProductCategory(id: number): void {
    void this.router.navigate(['/admin/product-categories', id]);
  }

  async deleteProductCategory(category: ProductCategory): Promise<void> {
    const shouldDelete = await this.confirm.confirm({
      title: 'Delete category',
      message: `Delete product category "${category.title}"?`,
      confirmText: 'Yes',
      cancelText: 'No',
      destructive: true
    });

    if (!shouldDelete) {
      return;
    }

    this.api.deleteProductCategory(category.productCategoryId).subscribe({
      next: () => {
        this.productCategories.update((items) => items.filter((x) => x.productCategoryId !== category.productCategoryId));
      },
      error: (err) => {
        this.message.set(this.formatError(err, 'Failed to delete product category.'));
      }
    });
  }

  viewProduct(product: Product): void {
    void this.router.navigate(['/products', product.productId], { queryParams: { from: 'admin', tab: this.tab() } });
  }

  openDeleteProductPopup(product: Product): void {
    this.deleteDialog.set({ type: 'product', id: product.productId, label: product.title });
  }

  editProduct(id: number): void {
    void this.router.navigate(['/admin/products', id]);
  }

  editSmallBanner(productId: number): void {
    void this.router.navigate(['/admin/home-ads/small-banner', productId], { queryParams: { returnUrl: '/admin?tab=home-ads' } });
  }

  toggleHomeBanner(product: Product, enabled: boolean): void {
    this.api.setProductHomeBanner(product.productId, enabled).subscribe({
      next: (updated) => {
        this.products.update((items) => items.map((item) => (item.productId === updated.productId ? updated : item)));
      },
      error: () => this.message.set('Failed to update home banner products.')
    });
  }

  toggleSmallBanner(product: Product, enabled: boolean): void {
    const applyBanner = () =>
      this.api.setProductSmallBanner(product.productId, enabled).subscribe({
        next: (updated) => {
          this.products.update((items) => items.map((item) => (item.productId === updated.productId ? updated : item)));
        },
        error: () => this.message.set('Failed to update small banner products.')
      });

    if (enabled) {
      applyBanner();
      return;
    }

    applyBanner();
  }

  toggleReviewsAndForm(product: Product, enabled: boolean): void {
    forkJoin([
      this.api.setProductReviewVisibility(product.productId, enabled),
      this.api.setProductReviewFormVisibility(product.productId, enabled)
    ]).subscribe({
      next: ([reviewsUpdated, formUpdated]) => {
        const merged = {
          ...formUpdated,
          showUserReviews: enabled,
          showUserReviewForm: enabled,
          productImages: formUpdated.productImages ?? reviewsUpdated.productImages ?? []
        };
        this.products.update((items) => items.map((item) => (item.productId === product.productId ? merged : item)));
      },
      error: () => this.message.set('Failed to update user review settings.')
    });
  }

  toggleUserReviews(product: Product, enabled: boolean): void {
    this.api.setProductReviewVisibility(product.productId, enabled).subscribe({
      next: (updated) => {
        const merged = {
          ...updated,
          productImages: updated.productImages ?? product.productImages ?? []
        };
        this.products.update((items) => items.map((item) => (item.productId === product.productId ? merged : item)));
      },
      error: () => this.message.set('Failed to update user review visibility.')
    });
  }

  toggleUserReviewForm(product: Product, enabled: boolean): void {
    this.api.setProductReviewFormVisibility(product.productId, enabled).subscribe({
      next: (updated) => {
        const merged = {
          ...updated,
          productImages: updated.productImages ?? product.productImages ?? []
        };
        this.products.update((items) => items.map((item) => (item.productId === product.productId ? merged : item)));
      },
      error: () => this.message.set('Failed to update user review form visibility.')
    });
  }

  deleteProduct(product: Product): void {
    this.api.deleteProduct(product.productId).subscribe({
      next: () => {
        this.products.update((items) => items.filter((item) => item.productId !== product.productId));
      },
      error: () => this.message.set('Failed to delete product.')
    });
  }

  closeDeletePopup(): void {
    this.deleteDialog.set(null);
  }

  confirmDelete(): void {
    const dialog = this.deleteDialog();
    if (!dialog) {
      return;
    }

    this.deleteDialog.set(null);

    if (dialog.type === 'product') {
      const product = this.products().find((item) => item.productId === dialog.id);
      if (product) {
        this.deleteProduct(product);
      }
      return;
    }

    const order = this.orders().find((item) => item.id === dialog.id);
    if (order) {
      this.deleteOrder(order);
    }
  }

  addUser(): void {
    void this.router.navigate(['/admin/users/new']);
  }

  viewUser(user: ApiUser): void {
    void this.router.navigate(['/admin/users', user.id, 'view']);
  }

  editUser(id: string): void {
    void this.router.navigate(['/admin/users', id]);
  }

  async deleteUser(user: ApiUser): Promise<void> {
    const shouldDelete = await this.confirm.confirm({
      title: 'Delete user',
      message: `Delete user "${user.fullName}"?`,
      confirmText: 'Yes',
      cancelText: 'No',
      destructive: true
    });
    if (!shouldDelete) {
      return;
    }

    this.api.deleteUser(user.id).subscribe({
      next: () => {
        this.users.update((items) => items.filter((item) => item.id !== user.id));
      },
      error: () => this.message.set('Failed to delete user.')
    });
  }
}














