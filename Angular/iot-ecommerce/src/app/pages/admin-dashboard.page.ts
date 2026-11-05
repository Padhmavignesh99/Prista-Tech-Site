import { AdminPageContentComponent } from './admin-page-content.component';
import { AdminHomeCarouselComponent } from './admin-home-carousel.component';
import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import {
  ApiUser,
  AssignLicenseItem,
  CareerSubmission,
  Order,
  Product,
  ProductCategory,
  ProductSubcategory,
  Subscription
} from '../core/models';

type AdminTab =
  | 'dashboard'
  | 'home-carousel'
  | 'page-content'
  | 'users'
  | 'products'
  | 'product-categories'
  | 'product-subcategories'
  | 'orders'
  | 'user-subscriptions'
  | 'assign-licenses'
  | 'career-submissions'
  | 'business-requests';

type PaginatedTab = Exclude<AdminTab, 'dashboard' | 'page-content' | 'home-carousel'>;

@Component({
  selector: 'app-admin-dashboard-page',
  standalone: true,
  imports: [DatePipe, AdminPageContentComponent, AdminHomeCarouselComponent],
  styleUrls: ['./account-dashboard-theme.css'],
  template: `
    <section class="admin-shell" [class.sidebar-collapsed]="!menuOpen()">
      <aside class="left-sidebar" [class.closed]="!menuOpen()">
        <div class="sidebar-brand">
          <span class="brand-dot"></span><span class="brand-line"></span><span class="brand-line"></span>
        </div>
        <button class="menu-btn" [class.active]="tab() === 'dashboard'" (click)="setTab('dashboard')"><span class="menu-ic material-symbols-outlined">dashboard</span><span class="menu-label">Dashboard</span></button>
        <button class="menu-btn" [class.active]="tab() === 'home-carousel'" (click)="setTab('home-carousel')"><span class="menu-ic material-symbols-outlined">view_carousel</span><span class="menu-label">Home Carousel</span></button>
        <button class="menu-btn" [class.active]="tab() === 'users'" (click)="setTab('users')"><span class="menu-ic material-symbols-outlined">group</span><span class="menu-label">User</span></button>
        <button class="menu-btn" [class.active]="tab() === 'products'" (click)="setTab('products')"><span class="menu-ic material-symbols-outlined">inventory_2</span><span class="menu-label">Products</span></button>
        <button class="menu-btn" [class.active]="tab() === 'product-categories'" (click)="setTab('product-categories')"><span class="menu-ic material-symbols-outlined">category</span><span class="menu-label">Product Categories</span></button>
        <button class="menu-btn" [class.active]="tab() === 'product-subcategories'" (click)="setTab('product-subcategories')"><span class="menu-ic material-symbols-outlined">list_alt</span><span class="menu-label">Product SubCategory</span></button>
        <button class="menu-btn" [class.active]="tab() === 'orders'" (click)="setTab('orders')"><span class="menu-ic material-symbols-outlined">shopping_cart</span><span class="menu-label">Orders</span></button>
        <button class="menu-btn" [class.active]="tab() === 'user-subscriptions'" (click)="setTab('user-subscriptions')"><span class="menu-ic material-symbols-outlined">workspace_premium</span><span class="menu-label">User Subscription</span></button>
        <button class="menu-btn" [class.active]="tab() === 'assign-licenses'" (click)="setTab('assign-licenses')"><span class="menu-ic material-symbols-outlined">badge</span><span class="menu-label">Assign Licenses</span></button>
        <button class="menu-btn" [class.active]="tab() === 'career-submissions'" (click)="setTab('career-submissions')"><span class="menu-ic material-symbols-outlined">description</span><span class="menu-label">Career Submission</span></button>
        <button class="menu-btn" [class.active]="tab() === 'business-requests'" (click)="setTab('business-requests')"><span class="menu-ic material-symbols-outlined">business_center</span><span class="menu-label">Business Requests</span></button>
        <button class="menu-btn" [class.active]="tab() === 'page-content'" (click)="setTab('page-content')"><span class="menu-ic material-symbols-outlined">edit_document</span><span class="menu-label">Page Content</span></button>
      </aside>
      @if (menuOpen()) {
        <button type="button" class="mobile-sidebar-backdrop" aria-label="Close left menu" (click)="toggleMenu()"></button>
      }

      <main class="dashboard-main">
        <header class="top-strip">
          <div class="top-left">
            <button type="button" class="menu-toggle" (click)="toggleMenu()" aria-label="Toggle left menu">
              <span></span><span></span><span></span>
            </button>
          </div>
          <div class="top-title">PristaTech</div>
          <div class="top-icons"><span></span><span></span><span></span></div>
        </header>

        <section class="title-band"></section>

        @if (tab() === 'dashboard') {
          <nav class="mobile-admin-tabbar" aria-label="Admin dashboard sections">
            <button type="button" [class.active]="mobileDashboardView() === 'overview'" (click)="mobileDashboardView.set('overview')" aria-label="Dashboard overview">
              <span class="tab-icon home"></span>
            </button>
            <button type="button" [class.active]="mobileDashboardView() === 'status'" (click)="mobileDashboardView.set('status')" aria-label="Order status">
              <span class="tab-icon chart"></span>
            </button>
            <button type="button" [class.active]="mobileDashboardView() === 'reports'" (click)="mobileDashboardView.set('reports')" aria-label="Product sales report">
              <span class="tab-icon list"></span>
            </button>
            <button type="button" [class.active]="mobileDashboardView() === 'profile'" (click)="mobileDashboardView.set('profile')" aria-label="Admin profile">
              <span class="tab-icon user"></span>
            </button>
          </nav>
          <section class="mobile-admin-brand">
            <span class="mobile-brand-menu"><span></span><span></span><span></span></span>
            <strong>Prista Tech</strong>
            <span class="mobile-brand-dots"><i></i><i></i><i></i></span>
          </section>
          <section class="dashboard-grid" [class.mobile-active]="mobileDashboardView() === 'overview'">
            <article class="stat-card red">
              <span class="stat-label">Users</span>
              <strong>{{ users().length }}</strong>
              <small>Total Users</small>
            </article>
            <article class="stat-card violet">
              <span class="stat-label">Products</span>
              <strong>{{ products().length }}</strong>
              <small>Total Products</small>
            </article>
            <article class="stat-card teal">
              <span class="stat-label">Orders: Order Total {{ latestOrderYear() }}</span>
              <strong>{{ formatCurrency(latestOrderYearAmount()) }}</strong>
              <small>Year Total</small>
            </article>
            <article class="stat-card indigo">
              <span class="stat-label">Order Total {{ latestOrderYear() }}/Month</span>
              <strong>{{ formatCurrency(latestOrderMonthAmount()) }}</strong>
              <small>{{ latestOrderMonthLabel() }}</small>
            </article>
          </section>
          <section class="analytics-grid">
            <article class="panel stats-panel" [class.mobile-active]="mobileDashboardView() === 'overview'">
              <h5>Statistics</h5>
              <div class="stats-filters">
                <label>
                  Year
                  <div class="year-calendar-wrap">
                    <button type="button" class="year-calendar-trigger" (click)="toggleStatsYearCalendar()">
                      <span>{{ selectedOrderStatsYear() === 'all' ? 'All Years' : selectedOrderStatsYear() }}</span>
                      <span class="year-calendar-icon">📅</span>
                    </button>
                    @if (statsYearCalendarOpen()) {
                      <div class="year-calendar-pop">
                        <div class="year-calendar-head">
                          <button type="button" (click)="shiftStatsYearCalendar(-12)">‹</button>
                          <strong>{{ statsYearCalendarStart() }} - {{ statsYearCalendarStart() + 11 }}</strong>
                          <button type="button" (click)="shiftStatsYearCalendar(12)">›</button>
                        </div>
                        <div class="year-calendar-grid">
                          <button type="button" class="year-chip all" [class.active]="selectedOrderStatsYear() === 'all'" (click)="pickStatsYear('all')">All Years</button>
                          @for (year of statsYearCalendarYears(); track year) {
                            <button type="button" class="year-chip" [class.active]="selectedOrderStatsYear() === year" (click)="pickStatsYear(year)">
                              {{ year }}
                            </button>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </label>
                <label>
                  Month
                  <select [value]="selectedOrderStatsMonth()" (change)="selectedOrderStatsMonth.set($any($event.target).value)">
                    <option value="all">All Months</option>
                    @for (month of monthOptions; track month.value) {
                      <option [value]="month.value">{{ month.label }}</option>
                    }
                  </select>
                </label>
              </div>
              <div class="stats-chart-wrap">
                <h6>Order Total Sales Month-wise (Jan-Dec, {{ selectedOrderStatsYear() === 'all' ? 'All Years' : selectedOrderStatsYear() }})</h6>
                <div class="bars sales-bars-chart">
                  @for (bar of orderMonthlySalesChart(); track bar.label) {
                    <div class="sales-bar-col" [attr.title]="bar.label + ': ' + formatCurrency(bar.total)">
                      <span class="sales-bar" [style.height.%]="bar.height"></span>
                      <small>{{ bar.shortLabel }}</small>
                    </div>
                  }
                </div>
              </div>
              <div class="stats-chart-wrap">
                <h6>Order Total Sales Year-wise (All Years{{ selectedOrderStatsMonth() === 'all' ? '' : ', ' + selectedOrderStatsMonthLabel() }})</h6>
                <div class="bars sales-bars-chart">
                  @for (bar of orderYearlySalesChart(); track bar.label) {
                    <div class="sales-bar-col" [attr.title]="bar.label + ': ' + formatCurrency(bar.total)">
                      <span class="sales-bar" [style.height.%]="bar.height"></span>
                      <small>{{ bar.shortLabel }}</small>
                    </div>
                  }
                  @if (orderYearlySalesChart().length === 0) {
                    <div class="sales-empty">No data</div>
                  }
                </div>
              </div>
            </article>
            <article class="panel order-status-panel" [class.mobile-active]="mobileDashboardView() === 'status'">
              <h5>Order Status</h5>
              <div class="order-status-filters">
                <label>
                  Year
                  <div class="year-calendar-wrap">
                    <button type="button" class="year-calendar-trigger" (click)="toggleOrderStatusYearCalendar()">
                      <span>{{ selectedOrderStatusYear() === 'all' ? 'All Years' : selectedOrderStatusYear() }}</span>
                      <span class="year-calendar-icon">📅</span>
                    </button>
                    @if (orderStatusYearCalendarOpen()) {
                      <div class="year-calendar-pop">
                        <div class="year-calendar-head">
                          <button type="button" (click)="shiftOrderStatusYearCalendar(-12)">‹</button>
                          <strong>{{ orderStatusYearCalendarStart() }} - {{ orderStatusYearCalendarStart() + 11 }}</strong>
                          <button type="button" (click)="shiftOrderStatusYearCalendar(12)">›</button>
                        </div>
                        <div class="year-calendar-grid">
                          <button type="button" class="year-chip all" [class.active]="selectedOrderStatusYear() === 'all'" (click)="pickOrderStatusYear('all')">All Years</button>
                          @for (year of orderStatusYearCalendarYears(); track year) {
                            <button type="button" class="year-chip" [class.active]="selectedOrderStatusYear() === year" (click)="pickOrderStatusYear(year)">
                              {{ year }}
                            </button>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </label>
                <label>
                  Month
                  <select [value]="selectedOrderStatusMonth()" (change)="selectedOrderStatusMonth.set($any($event.target).value)">
                    <option value="all">All Months</option>
                    @for (month of monthOptions; track month.value) {
                      <option [value]="month.value">{{ month.label }}</option>
                    }
                  </select>
                </label>
                <label>
                  Order Status
                  <select [value]="selectedOrderStatusFilter()" (change)="selectedOrderStatusFilter.set($any($event.target).value)">
                    <option value="all">All Statuses</option>
                    @for (status of orderStatusMeta; track status.key) {
                      <option [value]="status.key">{{ status.label }}</option>
                    }
                  </select>
                </label>
                <label>
                  User
                  <div class="user-search-wrap">
                    <button type="button" class="user-search-trigger" (click)="toggleOrderStatusUserPicker()">
                      <span>{{ selectedOrderStatusUserLabel() }}</span>
                      <span>▾</span>
                    </button>
                    @if (orderStatusUserPickerOpen()) {
                      <div class="user-search-pop">
                        <input
                          type="text"
                          placeholder="Search user..."
                          [value]="orderStatusUserSearch()"
                          (input)="orderStatusUserSearch.set($any($event.target).value)"
                        />
                        <button type="button" class="user-option" [class.active]="selectedOrderStatusUserId() === 'all'" (click)="pickOrderStatusUser('all')">
                          All Users
                        </button>
                        @for (user of filteredOrderStatusUserOptions(); track user.id) {
                          <button type="button" class="user-option" [class.active]="selectedOrderStatusUserId() === user.id" (click)="pickOrderStatusUser(user.id)">
                            {{ user.label }}
                          </button>
                        }
                      </div>
                    }
                  </div>
                </label>
              </div>
              <div class="order-status-view">
                <div class="donut" [style.background]="orderStatusConicGradient()"></div>
                <ul class="order-status-legend">
                  @for (row of orderStatusRows(); track row.key) {
                    <li>
                      <span class="dot" [style.background]="row.color"></span>
                      <span>{{ row.label }}</span>
                      <b>{{ row.count }}</b>
                    </li>
                  }
                  @if (orderStatusTotal() === 0) {
                    <li><span>No data for selected filters</span><b>0</b></li>
                  }
                </ul>
              </div>
            </article>
            <article class="panel sales-report-panel" [class.mobile-active]="mobileDashboardView() === 'reports'">
              <h5>Product Sales Report</h5>
              <div class="sales-filters">
                <label>
                  Product
                  <select [value]="selectedSalesProductId()" (change)="selectedSalesProductId.set($any($event.target).value)">
                    <option value="all">All Products</option>
                    @for (item of salesProductOptions(); track item.value) {
                      <option [value]="item.value">{{ item.label }}</option>
                    }
                  </select>
                </label>
                <label>
                  Year
                  <div class="year-calendar-wrap">
                    <button type="button" class="year-calendar-trigger" (click)="toggleYearCalendar()">
                      <span>{{ selectedSalesYear() === 'all' ? 'All Years' : selectedSalesYear() }}</span>
                      <span class="year-calendar-icon">📅</span>
                    </button>
                    @if (yearCalendarOpen()) {
                      <div class="year-calendar-pop">
                        <div class="year-calendar-head">
                          <button type="button" (click)="shiftYearCalendar(-12)">‹</button>
                          <strong>{{ yearCalendarStart() }} - {{ yearCalendarStart() + 11 }}</strong>
                          <button type="button" (click)="shiftYearCalendar(12)">›</button>
                        </div>
                        <div class="year-calendar-grid">
                          <button type="button" class="year-chip all" [class.active]="selectedSalesYear() === 'all'" (click)="pickSalesYear('all')">All Years</button>
                          @for (year of yearCalendarYears(); track year) {
                            <button type="button" class="year-chip" [class.active]="selectedSalesYear() === year" (click)="pickSalesYear(year)">
                              {{ year }}
                            </button>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </label>
                <label>
                  Month
                  <select [value]="selectedSalesMonth()" (change)="selectedSalesMonth.set($any($event.target).value)">
                    <option value="all">All Months</option>
                    @for (month of monthOptions; track month.value) {
                      <option [value]="month.value">{{ month.label }}</option>
                    }
                  </select>
                </label>
              </div>

              <div class="sales-summary-grid">
                <div class="sales-summary-card">
                  <small>Total Sold Quantity</small>
                  <strong>{{ totalSoldQuantity() }}</strong>
                </div>
                <div class="sales-summary-card">
                  <small>Total Sales Amount</small>
                  <strong>{{ formatCurrency(totalSoldAmount()) }}</strong>
                </div>
              </div>

              <div class="sales-breakdown-grid">
                <div class="sales-breakdown-card">
                  <h6>Year-wise Sold</h6>
                  <div class="sales-bars">
                    @for (bar of yearWiseSoldChart(); track bar.label) {
                      <div class="sales-bar-col" [attr.title]="bar.label + ': ' + bar.quantity">
                        <span class="sales-bar" [style.height.%]="bar.height"></span>
                        <small>{{ bar.shortLabel }}</small>
                      </div>
                    }
                    @if (yearWiseSoldChart().length === 0) {
                      <div class="sales-empty">No data</div>
                    }
                  </div>
                  <ul>
                    @for (row of yearWiseSoldSummary(); track row.label) {
                      <li><span>{{ row.label }}</span><b>{{ row.quantity }}</b></li>
                    }
                    @if (yearWiseSoldSummary().length === 0) {
                      <li><span>No data</span><b>0</b></li>
                    }
                  </ul>
                </div>
                <div class="sales-breakdown-card">
                  <h6>Month-wise Sold</h6>
                  <div class="sales-bars">
                    @for (bar of monthWiseSoldChart(); track bar.label) {
                      <div class="sales-bar-col" [attr.title]="bar.label + ': ' + bar.quantity">
                        <span class="sales-bar" [style.height.%]="bar.height"></span>
                        <small>{{ bar.shortLabel }}</small>
                      </div>
                    }
                    @if (monthWiseSoldChart().length === 0) {
                      <div class="sales-empty">No data</div>
                    }
                  </div>
                  <ul>
                    @for (row of monthWiseSoldSummary(); track row.label) {
                      <li><span>{{ row.label }}</span><b>{{ row.quantity }}</b></li>
                    }
                    @if (monthWiseSoldSummary().length === 0) {
                      <li><span>No data</span><b>0</b></li>
                    }
                  </ul>
                </div>
              </div>

              <div class="sales-table-wrap">
                <table class="sales-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Sold Qty</th>
                      <th>Sales Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of productWiseSoldRows(); track row.productId) {
                      <tr>
                        <td>{{ row.productName }}</td>
                        <td>{{ row.quantity }}</td>
                        <td>{{ formatCurrency(row.amount) }}</td>
                      </tr>
                    }
                    @if (productWiseSoldRows().length === 0) {
                      <tr>
                        <td colspan="3">No product sales for selected filters.</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </article>
          </section>
        }

        @if (tab() === 'home-carousel') { <app-admin-home-carousel /> }
        @if (tab() === 'page-content') { <app-admin-page-content /> }
        @if (tab() !== 'dashboard' && tab() !== 'page-content' && tab() !== 'home-carousel') {
        <section class="table-panel">
          <h3>{{ tableTitle() }}</h3>
          <div class="table-actions" [class.products-actions]="tab() === 'products'">
            @if (tab() === 'products') {
              <button type="button" class="crud-btn" (click)="manageComboOffers()">Manage Combo Product</button>
            }
            <button type="button" class="crud-btn add" (click)="addCurrent()">Add</button>
            <button type="button" class="crud-btn refresh" (click)="refreshCurrent()">Refresh</button>
          </div>
          <div class="table-wrap" [class.users-table-wrap]="tab() === 'users'">
            @if (tab() === 'users') {
              <table>
                <thead>
                  <tr>
                    <th>Profile ID</th>
                    <th>Profile Picture</th>
                    <th>First Name</th>
                    <th>Last Name</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Delete Confirm</th>
                    <th>Last Login</th>
                    <th>Created Date</th>
                    <th>Created By</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (user of pagedUsers(); track user.id) {
                    <tr>
                      <td>{{ user.id }}</td>
                      <td>
                        @if (user.profileImageDataUrl) {
                          <img class="avatar-img" [src]="user.profileImageDataUrl" [alt]="user.fullName" />
                        } @else {
                          <span class="avatar-fallback" aria-hidden="true"></span>
                        }
                        {{ user.fullName }}
                      </td>
                      <td>{{ user.fullName.split(' ')[0] }}</td>
                      <td>{{ user.fullName.split(' ').slice(1).join(' ') || 'User' }}</td>
                      <td>{{ user.email }}</td>
                      <td>
                        <span class="status-pill" [class.blocked]="user.isBlocked" [class.inactive]="!user.isActive && !user.isBlocked">
                          {{ user.isBlocked ? 'Blocked' : (user.isActive ? 'Active' : 'Inactive') }}
                        </span>
                      </td>
                      <td>{{ user.deleteConfirm ? 1 : 0 }}</td>
                      <td>{{ user.lastLoginAtUtc ? (user.lastLoginAtUtc | date:'dd MMM yyyy') : '-' }}</td>
                      <td>{{ user.createdAtUtc | date:'dd MMM yyyy' }}</td>
                      <td>{{ user.roles.includes('Admin') ? 'Admin' : 'System' }}</td>
                      <td class="row-actions">
                        <button type="button" class="crud-btn edit" (click)="editUser(user)">Edit</button>
                        @if (user.isBlocked) {
                          <button type="button" class="crud-btn unblock" (click)="unblockUser(user)">Unblock</button>
                        } @else {
                          <button type="button" class="crud-btn block" (click)="blockUser(user)" [disabled]="user.roles.includes('Admin')">Block</button>
                        }
                        <button type="button" class="crud-btn delete" (click)="deleteUser(user)">Delete</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            }

            @if (tab() === 'products') {
              <table>
                <thead><tr><th>ID</th><th>Title</th><th>Category</th><th>Type</th><th>Price</th><th>Group Plan Month</th><th>Group Plan Price</th><th>Group Licenses</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  @for (item of pagedProducts(); track item.productId) {
                    <tr>
                      <td>{{ item.productId }}</td>
                      <td>{{ item.title }}</td>
                      <td>{{ item.productCategoryName }}</td>
                      <td>{{ item.isApp ? 'Software' : 'Product' }}</td>
                      <td>{{ formatCurrency(item.price) }}</td>
                      <td>{{ groupPlanMonths(item) }}</td>
                      <td>{{ groupPlanPrices(item) }}</td>
                      <td>{{ groupPlanLicenses(item) }}</td>
                      <td>{{ item.isActive === false ? 'Inactive' : 'Active' }}</td>
                      <td class="row-actions"><button type="button" class="crud-btn edit" (click)="editProduct(item)">Edit</button><button type="button" class="crud-btn delete" (click)="deleteProduct(item)">Delete</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            }

            @if (tab() === 'product-categories') {
              <table>
                <thead><tr><th>ID</th><th>Title</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  @for (item of pagedProductCategories(); track item.productCategoryId) {
                    <tr>
                      <td>{{ item.productCategoryId }}</td>
                      <td>{{ item.title }}</td>
                      <td>{{ item.type || 'Product' }}</td>
                      <td>{{ item.isActive === false ? 'Inactive' : 'Active' }}</td>
                      <td class="row-actions"><button type="button" class="crud-btn edit" (click)="editProductCategory(item)">Edit</button><button type="button" class="crud-btn delete" (click)="deleteProductCategory(item)">Delete</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            }

            @if (tab() === 'product-subcategories') {
              <table>
                <thead><tr><th>ID</th><th>Title</th><th>Category ID</th><th>Category Name</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  @for (item of pagedProductSubcategories(); track item.productSubcategoryId) {
                    <tr>
                      <td>{{ item.productSubcategoryId }}</td>
                      <td>{{ item.title }}</td>
                      <td>{{ item.productCategoryId }}</td>
                      <td>{{ item.productCategoryName }}</td>
                      <td>{{ item.isActive === false ? 'Inactive' : 'Active' }}</td>
                      <td class="row-actions"><button type="button" class="crud-btn edit" (click)="editProductSubcategory(item)">Edit</button><button type="button" class="crud-btn delete" (click)="deleteProductSubcategory(item)">Delete</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            }

            @if (tab() === 'orders') {
              <table>
                <thead><tr><th>Order ID</th><th>User ID</th><th>Total</th><th>Status</th><th>Payment</th><th>Created</th><th>Actions</th></tr></thead>
                <tbody>
                  @for (item of pagedOrders(); track item.id) {
                    <tr>
                      <td>{{ item.id }}</td>
                      <td>{{ item.userId }}</td>
                      <td>{{ item.totalAmount }}</td>
                      <td>{{ item.status }}</td>
                      <td>{{ item.paymentStatus }}</td>
                      <td>{{ item.createdAtUtc | date:'dd MMM yyyy' }}</td>
                      <td class="row-actions"><button type="button" class="crud-btn edit" (click)="editOrder(item)">Edit</button><button type="button" class="crud-btn delete" (click)="deleteOrder(item)">Delete</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            }

            @if (tab() === 'user-subscriptions') {
              <table>
                <thead><tr><th>Subscription ID</th><th>Product</th><th>Duration</th><th>Licenses</th><th>Start</th><th>Expiry</th><th>Active</th><th>Actions</th></tr></thead>
                <tbody>
                  @for (item of pagedSubscriptions(); track item.subscriptionId) {
                    <tr>
                      <td>{{ item.subscriptionId }}</td>
                      <td>{{ item.productTitle }}</td>
                      <td>{{ item.durationInMonths }} months</td>
                      <td>{{ item.noOfLicenses }}</td>
                      <td>{{ item.startOn | date:'dd MMM yyyy' }}</td>
                      <td>{{ item.expiredOn | date:'dd MMM yyyy' }}</td>
                      <td>{{ item.isActive === false ? 'No' : 'Yes' }}</td>
                      <td class="row-actions"><button type="button" class="crud-btn edit" (click)="editSubscription(item)">Edit</button><button type="button" class="crud-btn delete" (click)="deleteSubscription(item)">Delete</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            }

            @if (tab() === 'assign-licenses') {
              <table>
                <thead><tr><th>Assign ID</th><th>Tenant User ID</th><th>Subscription ID</th><th>Assigned On</th><th>Allowed</th><th>Assigned</th><th>Remaining</th><th>Actions</th></tr></thead>
                <tbody>
                  @for (item of pagedAssignLicenses(); track item.assignLicenseId) {
                    <tr>
                      <td>{{ item.assignLicenseId }}</td>
                      <td>{{ item.tenantUserId }}</td>
                      <td>{{ item.subscriptionId }}</td>
                      <td>{{ item.assignedOn | date:'dd MMM yyyy' }}</td>
                      <td>{{ item.allowedLicenses }}</td>
                      <td>{{ item.assignedLicenses }}</td>
                      <td>{{ item.remainingLicenses }}</td>
                      <td class="row-actions"><button type="button" class="crud-btn edit" (click)="editAssignLicense(item)">Edit</button><button type="button" class="crud-btn delete" (click)="deleteAssignLicense(item)">Delete</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            }

            @if (tab() === 'career-submissions') {
              <table>
                <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Position</th><th>Experience</th><th>Submitted</th><th>Read</th><th>Actions</th></tr></thead>
                <tbody>
                  @for (item of pagedCareerSubmissions(); track item.careerSubmissionId) {
                    <tr>
                      <td>{{ item.careerSubmissionId }}</td>
                      <td>{{ item.fullName }}</td>
                      <td>{{ item.email }}</td>
                      <td>{{ item.position }}</td>
                      <td>{{ item.experienceYears }} yrs</td>
                      <td>{{ item.createdAtUtc | date:'dd MMM yyyy' }}</td>
                      <td>{{ item.isRead ? 'Yes' : 'No' }}</td>
                      <td class="row-actions"><button type="button" class="crud-btn edit" (click)="editCareerSubmission(item)">Edit</button><button type="button" class="crud-btn delete" (click)="deleteCareerSubmission(item)">Delete</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            }

            @if (tab() === 'business-requests') {
              <table>
                <thead><tr><th>ID</th><th>Contact</th><th>Email</th><th>Phone</th><th>Message</th><th>Submitted</th><th>Read</th><th>Actions</th></tr></thead>
                <tbody>
                  @for (item of pagedBusinessRequests(); track item.careerSubmissionId) {
                    <tr>
                      <td>{{ item.careerSubmissionId }}</td>
                      <td>{{ item.fullName }}</td>
                      <td>{{ item.email }}</td>
                      <td>{{ item.phone || '-' }}</td>
                      <td>{{ item.message || '-' }}</td>
                      <td>{{ item.createdAtUtc | date:'dd MMM yyyy' }}</td>
                      <td>{{ item.isRead ? 'Yes' : 'No' }}</td>
                      <td class="row-actions"><button type="button" class="crud-btn view" (click)="viewBusinessRequest(item)">View</button><button type="button" class="crud-btn edit" (click)="editBusinessRequest(item)">Edit</button><button type="button" class="crud-btn delete" (click)="deleteBusinessRequest(item)">Delete</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </div>
          @if (tab() === 'users') {
            <div class="mobile-user-list">
              @for (user of pagedUsers(); track user.id) {
                <article class="mobile-user-card" [class.expanded]="expandedMobileUserId() === user.id">
                  <div class="mobile-user-avatar">
                    @if (user.profileImageDataUrl) {
                      <img [src]="user.profileImageDataUrl" [alt]="user.fullName" />
                    } @else {
                      <span aria-hidden="true"></span>
                    }
                  </div>
                  <div class="mobile-user-copy">
                    <strong>{{ user.fullName }}</strong>
                    <span class="status-pill" [class.blocked]="user.isBlocked" [class.inactive]="!user.isActive && !user.isBlocked">
                      {{ user.isBlocked ? 'Blocked' : (user.isActive ? 'Active' : 'Inactive') }}
                    </span>
                  </div>
                  <button
                    type="button"
                    class="mobile-user-expand"
                    [class.open]="expandedMobileUserId() === user.id"
                    aria-label="Open user actions"
                    (click)="toggleMobileUserActions(user)"
                  ></button>
                  @if (expandedMobileUserId() === user.id) {
                    <div class="mobile-user-actions">
                      <button type="button" class="mobile-action-btn view" (click)="viewUser(user)">View</button>
                      <button type="button" class="mobile-action-btn delete" (click)="deleteUser(user)">Delete</button>
                    </div>
                  }
                </article>
              }
            </div>
          }
          <div class="pagination-bar">
            <button type="button" class="crud-btn" (click)="prevPage()" [disabled]="currentPage() <= 1">Previous</button>
            <span>Page {{ currentPage() }} / {{ totalPages() }}</span>
            <button type="button" class="crud-btn" (click)="nextPage()" [disabled]="currentPage() >= totalPages()">Next</button>
          </div>
        </section>
        }
      </main>
    </section>
    @if (selectedUserToBlock(); as user) {
      <div class="modal-backdrop" role="presentation" (click)="closeBlockUserPopup()" (keydown.escape)="closeBlockUserPopup()">
        <section
          class="request-popup block-user-popup"
          role="dialog"
          aria-modal="true"
          aria-labelledby="block-user-popup-title"
          aria-describedby="block-user-popup-description"
          (click)="$event.stopPropagation()"
        >
          <button
            type="button"
            class="popup-close"
            aria-label="Close block user popup"
            (click)="closeBlockUserPopup()"
            [disabled]="blockUserSubmitting()"
          >&times;</button>
          <div class="popup-icon block-user-icon" aria-hidden="true">!</div>
          <h3 id="block-user-popup-title">Block user</h3>
          <p id="block-user-popup-description" class="block-user-description">
            Block <strong>{{ user.fullName }}</strong>? They will not be able to sign in until their account is unblocked.
          </p>
          <label class="block-reason-label" for="block-user-reason">Reason</label>
          <textarea
            id="block-user-reason"
            rows="4"
            maxlength="300"
            autofocus
            [value]="blockReason()"
            [disabled]="blockUserSubmitting()"
            (input)="blockReason.set($any($event.target).value)"
          ></textarea>
          <div class="block-reason-meta"><span>Shown in the account notification</span><span>{{ blockReason().length }}/300</span></div>
          @if (blockUserError()) {
            <p class="block-user-error" role="alert">{{ blockUserError() }}</p>
          }
          <div class="popup-actions">
            <button type="button" class="popup-btn secondary" (click)="closeBlockUserPopup()" [disabled]="blockUserSubmitting()">Cancel</button>
            <button type="button" class="popup-btn danger" (click)="confirmBlockUser()" [disabled]="blockUserSubmitting()">
              {{ blockUserSubmitting() ? 'Blocking...' : 'Block user' }}
            </button>
          </div>
        </section>
      </div>
    }
    @if (selectedBusinessRequest(); as request) {
      <div class="modal-backdrop" role="presentation" (click)="closeBusinessRequestPopup()">
        <section class="request-popup" role="dialog" aria-modal="true" aria-labelledby="business-request-popup-title" (click)="$event.stopPropagation()">
          <button type="button" class="popup-close" aria-label="Close popup" (click)="closeBusinessRequestPopup()">&times;</button>
          <div class="popup-icon">B</div>
          <h3 id="business-request-popup-title">Business Request #{{ request.careerSubmissionId }}</h3>
          <div class="popup-details">
            <p><span>Contact</span><strong>{{ request.fullName || '-' }}</strong></p>
            <p><span>Email</span><strong>{{ request.email || '-' }}</strong></p>
            <p><span>Phone</span><strong>{{ request.phone || '-' }}</strong></p>
            <p><span>Submitted</span><strong>{{ request.createdAtUtc | date:'dd MMM yyyy' }}</strong></p>
            <p><span>Read</span><strong>{{ request.isRead ? 'Yes' : 'No' }}</strong></p>
          </div>
          <div class="popup-message">
            <span>Message</span>
            <p>{{ request.message || '-' }}</p>
          </div>
          <div class="popup-actions">
            <button type="button" class="popup-btn secondary" (click)="closeBusinessRequestPopup()">Close</button>
            <button type="button" class="popup-btn primary" (click)="closeBusinessRequestPopup()">OK</button>
          </div>
        </section>
      </div>
    }
  `,
  styles: `
    :host { display:block; }
    .admin-shell { min-height: calc(100vh - 180px); width:100%; display:grid; grid-template-columns: 300px 1fr; gap:0; padding:0; margin:0; background:#ededed; transition:grid-template-columns .22s ease; }
    .admin-shell.sidebar-collapsed { grid-template-columns: 86px 1fr; }
    .left-sidebar { background:#f7f8fa; color:#243447; padding:12px 12px; border-right:1px solid #d7dbe2; border-top:0; border-left:0; border-bottom:0; border-radius:0; display:flex; flex-direction:column; gap:8px; overflow:auto; box-shadow:none; }
    .left-sidebar.closed { padding:12px 8px; align-items:center; }
    .sidebar-brand { height:42px; margin-bottom:4px; border-bottom:1px solid #eceff3; display:flex; align-items:center; justify-content:center; gap:3px; }
    .brand-dot { width:8px; height:8px; background:#12b886; border-radius:2px; display:inline-block; }
    .brand-line { width:12px; height:8px; background:#d1d5db; border-radius:2px; display:inline-block; }
    .menu-btn { width:100%; border:0; text-align:left; background:#fff; color:#1f2937; border-radius:0; padding:11px 12px; font-size:14px; cursor:pointer; line-height:1.15; display:flex; align-items:center; gap:12px; border:1px solid #eceff3; }
    .menu-btn.active { background:#e8f7f4; color:#0f766e; font-weight:700; border-color:#bfe8df; }
    .menu-ic { width:22px; min-width:22px; text-align:center; font-size:18px; color:#34495e; }
    .menu-label { white-space:nowrap; font-size:14px; }
    .left-sidebar.closed .menu-label { display:none; }
    .left-sidebar.closed .menu-btn { justify-content:center; padding:10px 6px; }
    .dashboard-main { display:grid; grid-template-rows:auto auto 1fr; border:0; background:#eef1f6; min-width:0; }
    .top-strip { background:#4455c7; padding:8px 12px; display:grid; grid-template-columns:auto 1fr auto; gap:10px; align-items:center; color:#fff; }
    .top-left { display:flex; align-items:center; gap:8px; }
    .menu-toggle { width:34px; height:30px; border:1px solid rgba(255,255,255,.35); border-radius:6px; background:rgba(255,255,255,.12); display:inline-flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; cursor:pointer; padding:0; margin-left:0; }
    .menu-toggle span { width:16px; height:2px; background:#000; border-radius:999px; display:block; }
    .brand-mini { font-size:13px; font-weight:600; }
    .top-search { background:rgba(255,255,255,.16); border:1px solid rgba(255,255,255,.25); border-radius:4px; height:28px; display:flex; align-items:center; padding:0 10px; font-size:12px; opacity:.9; }
    .top-icons { display:flex; gap:6px; }
    .top-icons span { width:20px; height:20px; border-radius:50%; background:rgba(255,255,255,.22); display:inline-block; }
    .top-title { text-align:center; font-weight:700; font-size:20px; color:#fff; }
    .title-band { text-align:left; font-size:14px; font-weight:700; padding:8px 16px; background:#fff; color:#2a3b52; border-bottom:1px solid #e2e8f0; }
    .dashboard-grid { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:22px; padding:18px 22px; background:#f4f2fb; }
    .stat-card { position:relative; border-radius:4px; padding:22px 16px; min-height:128px; overflow:hidden; border:1px solid rgba(15,23,42,.08); box-shadow:0 18px 34px rgba(34,42,74,.14); display:grid; align-content:center; justify-items:center; gap:10px; text-align:center; }
    .stat-card::before,
    .stat-card::after { content:''; position:absolute; border-radius:999px; background:rgba(255,255,255,.18); pointer-events:none; z-index:0; }
    .stat-card::before { width:152px; height:152px; right:-58px; top:-44px; }
    .stat-card::after { width:184px; height:184px; right:-66px; bottom:-102px; }
    .stat-label { max-width:100%; font-size:12px; line-height:1.35; font-weight:500; color:#000; overflow-wrap:anywhere; }
    .stat-card strong { display:block; max-width:100%; font-size:26px; font-weight:500; line-height:1.12; color:#000; overflow-wrap:anywhere; }
    .stat-card small { max-width:100%; font-size:11px; line-height:1.35; color:#000; overflow-wrap:anywhere; }
    .stat-card .stat-label,
    .stat-card strong,
    .stat-card small { position:relative; z-index:1; }
    .dashboard-grid > .stat-card.red { background-color:#f3a6ac !important; box-shadow:0 18px 34px rgba(243,166,172,.28); }
    .dashboard-grid > .stat-card.violet { background-color:#9fa9ff !important; box-shadow:0 18px 34px rgba(97,112,230,.24); }
    .dashboard-grid > .stat-card.teal { background-color:#9be889 !important; box-shadow:0 18px 34px rgba(102,204,81,.24); }
    .dashboard-grid > .stat-card.indigo { background-color:#98dce8 !important; box-shadow:0 18px 34px rgba(78,180,198,.24); }
    .analytics-grid { display:grid; grid-template-columns:1fr; gap:12px; padding:0 12px 12px; }
    .panel { background:#fff; border:1px solid #dbe2ee; border-radius:6px; padding:12px; min-height:220px; }
    .panel .bars,
    .panel .line-area { max-width:100%; }
    .panel .donut { margin:18px auto 10px; }
    .panel .perf { margin:26px 0 6px; }
    .panel h5 { margin:0 0 12px; color:#334155; font-size:14px; font-weight:700; }
    .sales-report-panel { min-height: unset; }
    .sales-filters { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:10px; margin-bottom:12px; }
    .sales-filters label { display:flex; flex-direction:column; gap:4px; font-size:12px; color:#334155; font-weight:600; }
    .sales-filters select { border:1px solid #cbd5e1; border-radius:6px; padding:6px 8px; background:#fff; color:#0f172a; font-size:13px; }
    .year-calendar-wrap { position:relative; }
    .year-calendar-trigger { width:100%; border:1px solid #cbd5e1; border-radius:6px; background:#fff; color:#0f172a; font-size:13px; padding:6px 10px; display:flex; align-items:center; justify-content:space-between; cursor:pointer; }
    .year-calendar-icon { font-size:14px; }
    .year-calendar-pop { position:absolute; top:calc(100% + 6px); left:0; z-index:20; width:100%; min-width:280px; border:1px solid #cbd5e1; border-radius:8px; background:#fff; box-shadow:0 10px 24px rgba(15, 23, 42, .18); padding:10px; }
    .year-calendar-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; }
    .year-calendar-head strong { font-size:13px; color:#1e293b; }
    .year-calendar-head button { border:1px solid #cbd5e1; background:#f8fafc; color:#334155; border-radius:6px; width:28px; height:28px; cursor:pointer; }
    .year-calendar-grid { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:6px; }
    .year-chip { border:1px solid #cbd5e1; background:#fff; color:#1e293b; border-radius:6px; font-size:12px; padding:7px 6px; cursor:pointer; }
    .year-chip.all { grid-column:span 4; font-weight:600; }
    .year-chip.active { background:#e8f7f4; border-color:#80d6c9; color:#0f766e; font-weight:700; }
    .sales-summary-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; margin-bottom:12px; }
    .sales-summary-card { border:1px solid #dbe2ee; background:#f8fafc; border-radius:8px; padding:10px; }
    .sales-summary-card small { display:block; color:#475569; font-size:12px; }
    .sales-summary-card strong { font-size:22px; color:#0f172a; }
    .sales-breakdown-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; margin-bottom:12px; }
    .sales-breakdown-card { border:1px solid #dbe2ee; border-radius:8px; padding:10px; background:#fff; }
    .sales-breakdown-card h6 { margin:0 0 8px; font-size:13px; color:#334155; }
    .sales-bars { height:150px; display:flex; align-items:flex-end; gap:8px; padding:8px 6px; border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc; margin-bottom:8px; }
    .sales-bar-col { flex:1; min-width:0; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; gap:6px; height:100%; }
    .sales-bar { width:100%; max-width:32px; min-height:8px; background:linear-gradient(180deg,#22c55e,#4f46e5); border-radius:6px 6px 0 0; display:block; }
    .sales-bar-col small { width:100%; text-align:center; font-size:11px; color:#475569; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sales-empty { width:100%; text-align:center; font-size:13px; color:#64748b; align-self:center; }
    .sales-breakdown-card ul { list-style:none; padding:0; margin:0; display:grid; gap:6px; }
    .sales-breakdown-card li { display:flex; align-items:center; justify-content:space-between; font-size:13px; color:#1e293b; border-bottom:1px dashed #e2e8f0; padding-bottom:4px; }
    .sales-breakdown-card li:last-child { border-bottom:0; padding-bottom:0; }
    .sales-breakdown-card b { color:#0f172a; }
    .sales-table-wrap { overflow:auto; border:1px solid #cbd5e1; border-radius:8px; }
    .sales-table { width:100%; border-collapse:collapse; font-size:13px; }
    .sales-table th, .sales-table td { border:1px solid #d5dbea; padding:8px 10px; }
    .sales-table th { background:#334155; color:#fff; text-align:left; }
    .sales-table td { background:#fff; color:#1f2937; }
    .stats-chart-wrap { margin-bottom:12px; }
    .stats-chart-wrap:last-child { margin-bottom:0; }
    .stats-chart-wrap h6 { margin:0 0 8px; font-size:13px; color:#334155; }
    .stats-filters { display:grid; grid-template-columns:repeat(2, minmax(0, 220px)); gap:10px; margin-bottom:12px; }
    .stats-filters label { display:flex; flex-direction:column; gap:4px; font-size:12px; color:#334155; font-weight:600; }
    .stats-filters select { border:1px solid #cbd5e1; border-radius:6px; padding:6px 8px; background:#fff; color:#0f172a; font-size:13px; }
    .bars { height:170px; display:flex; align-items:flex-end; gap:10px; padding:8px 6px; }
    .sales-bars-chart { border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc; }
    .line-area { height:170px; }
    .line-area svg { width:100%; height:100%; }
    .line-1 { fill:none; stroke:#6366f1; stroke-width:3; }
    .line-2 { fill:none; stroke:#14b8a6; stroke-width:3; }
    .donut { width:130px; height:130px; border-radius:50%; margin:14px auto; background:conic-gradient(#4257c9 0 62%, #ef5350 62% 78%, #e5e7eb 78% 100%); position:relative; }
    .donut::after { content:''; position:absolute; inset:24px; background:#fff; border-radius:50%; }
    .order-status-filters { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:10px; margin-bottom:10px; }
    .order-status-filters label { display:flex; flex-direction:column; gap:4px; font-size:12px; color:#334155; font-weight:600; }
    .order-status-filters select { border:1px solid #cbd5e1; border-radius:6px; padding:6px 8px; background:#fff; color:#0f172a; font-size:13px; }
    .user-search-wrap { position:relative; }
    .user-search-trigger { width:100%; border:1px solid #cbd5e1; border-radius:6px; padding:6px 8px; background:#fff; color:#0f172a; font-size:13px; display:flex; align-items:center; justify-content:space-between; cursor:pointer; }
    .user-search-pop { position:absolute; top:calc(100% + 6px); left:0; z-index:25; width:100%; max-height:260px; overflow:auto; border:1px solid #cbd5e1; border-radius:8px; background:#fff; box-shadow:0 10px 24px rgba(15, 23, 42, .18); padding:8px; display:grid; gap:6px; }
    .user-search-pop input { border:1px solid #cbd5e1; border-radius:6px; padding:6px 8px; font-size:13px; }
    .user-option { border:1px solid #e2e8f0; background:#fff; color:#1e293b; border-radius:6px; text-align:left; padding:7px 8px; font-size:13px; cursor:pointer; }
    .user-option.active { background:#e8f7f4; border-color:#80d6c9; color:#0f766e; font-weight:700; }
    .order-status-view { display:grid; grid-template-columns:160px 1fr; gap:12px; align-items:center; }
    .order-status-legend { list-style:none; padding:0; margin:0; display:grid; gap:6px; }
    .order-status-legend li { display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:8px; font-size:13px; color:#1e293b; }
    .order-status-legend .dot { width:10px; height:10px; border-radius:50%; display:inline-block; }
    .assign-license-panel { min-height: unset; }
    .assign-license-filters { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:10px; margin-bottom:10px; }
    .assign-license-filters label { display:flex; flex-direction:column; gap:4px; font-size:12px; color:#334155; font-weight:600; }
    .assign-license-filters select { border:1px solid #cbd5e1; border-radius:6px; padding:6px 8px; background:#fff; color:#0f172a; font-size:13px; }
    .assign-bars { min-height:170px; }
    .assign-bars .sales-bar-col b { font-size:12px; color:#0f172a; }
    .perf { font-size:30px; font-weight:700; color:#1f2937; margin-top:34px; text-align:center; }
    .table-panel { padding:12px; }
    .table-panel h3 { margin:0 0 8px; font-size:28px; color:#2a2b31; }
    .table-actions { display:flex; justify-content:flex-end; gap:8px; margin-bottom:8px; }
    .row-actions { white-space:nowrap; min-width:140px; }
    .crud-btn { border:1px solid #cfd6df; background:#fff; color:#1f2937; border-radius:6px; padding:5px 9px; cursor:pointer; font-size:13px; margin-right:6px; }
    .crud-btn.add { background:#0b74e8; color:#fff; border-color:#0b74e8; }
    .crud-btn.view { background:#ef0000; color:#fff; border-color:#ef0000; }
    .crud-btn.delete { color:#9f1239; border-color:#f2c5d1; }
    .crud-btn.block { color:#9f1239; border-color:#f2c5d1; background:#fff7f8; }
    .crud-btn.unblock { color:#047857; border-color:#bbf7d0; background:#ecfdf5; }
    .crud-btn.refresh { background:#eef5ff; color:#0d47a1; border-color:#bdd5ff; }
    .status-pill { display:inline-flex; align-items:center; border:1px solid #bbf7d0; border-radius:999px; padding:3px 8px; background:#ecfdf5; color:#047857; font-weight:800; font-size:12px; }
    .status-pill.blocked { border-color:#fecaca; background:#fff1f2; color:#be123c; }
    .status-pill.inactive { border-color:#cbd5e1; background:#f8fafc; color:#475569; }
    .table-wrap { overflow:auto; background:#fff; border:1px solid #c2c2c2; width:100%; }
    .pagination-bar { display:flex; align-items:center; justify-content:flex-end; gap:10px; margin-top:10px; }
    .pagination-bar span { color:#1f2937; font-size:14px; }
    .crud-btn:disabled { opacity:.45; cursor:not-allowed; }
    table { width:100%; border-collapse:collapse; font-size:14px; }
    th, td { border:1px solid #8a4f80; padding:8px 10px; }
    th { background:#8f1288; color:#fff; text-align:left; }
    td { background:#f6f6f8; color:#222; }
    .modal-backdrop { position:fixed; inset:0; z-index:1000; display:grid; place-items:center; padding:24px; background:rgba(15,23,42,.72); animation:fadeIn .18s ease; }
    .request-popup { position:relative; width:min(520px, 92vw); max-height:86vh; overflow:auto; background:#fff; color:#1f2937; border-radius:18px; padding:34px 38px 28px; box-shadow:0 24px 60px rgba(15,23,42,.32); text-align:center; animation:popupIn .22s ease-out; }
    .popup-close { position:absolute; top:14px; right:16px; width:30px; height:30px; border:0; border-radius:50%; background:#f3f4f6; color:#475569; font-size:22px; line-height:1; cursor:pointer; }
    .popup-icon { width:70px; height:70px; margin:0 auto 12px; display:grid; place-items:center; border-radius:50%; background:linear-gradient(135deg,#ffe8f7,#fce7f3); color:#ec1ba8; font-size:38px; box-shadow:0 10px 22px rgba(236,27,168,.16); }
    .request-popup h3 { margin:0 0 18px; color:#1f2937; font-size:22px; font-weight:800; }
    .popup-details { display:grid; gap:8px; margin-bottom:14px; text-align:left; }
    .popup-details p { margin:0; display:grid; grid-template-columns:110px 1fr; gap:12px; align-items:start; padding:8px 10px; border-radius:10px; background:#f8fafc; }
    .popup-details span, .popup-message span { color:#64748b; font-size:13px; font-weight:700; }
    .popup-details strong { color:#111827; font-size:14px; font-weight:700; word-break:break-word; }
    .popup-message { text-align:left; border:1px solid #e5e7eb; border-radius:12px; padding:12px; background:#fff; }
    .popup-message p { margin:6px 0 0; color:#111827; line-height:1.45; word-break:break-word; }
    .popup-actions { display:flex; justify-content:center; gap:16px; margin-top:24px; }
    .popup-btn { min-width:130px; border:0; border-radius:999px; padding:12px 28px; font-size:15px; font-weight:800; cursor:pointer; box-shadow:0 10px 18px rgba(15,23,42,.12); }
    .popup-btn.primary,
    .popup-btn.secondary { background:#111827; color:#fff; border:1px solid #111827; }
    .popup-btn.primary:hover,
    .popup-btn.secondary:hover,
    .popup-btn.primary:focus-visible,
    .popup-btn.secondary:focus-visible { background:#000; color:#fff; border-color:#000; outline:none; box-shadow:0 12px 22px rgba(0,0,0,.22); }
    .block-user-popup { width:min(500px, 92vw); text-align:left; }
    .block-user-popup h3 { text-align:center; margin-bottom:10px; }
    .block-user-icon { background:#fff1f2; color:#be123c; box-shadow:0 10px 22px rgba(190,18,60,.14); font-weight:900; }
    .block-user-description { margin:0 0 18px; color:#475569; line-height:1.55; text-align:center; }
    .block-user-description strong { color:#111827; }
    .block-reason-label { display:block; margin-bottom:7px; color:#1f2937; font-size:14px; font-weight:800; }
    .block-user-popup textarea { width:100%; min-height:104px; resize:vertical; box-sizing:border-box; border:1px solid #cbd5e1; border-radius:10px; padding:11px 12px; background:#fff; color:#111827; font:inherit; line-height:1.45; }
    .block-user-popup textarea:focus { border-color:#be123c; outline:3px solid rgba(190,18,60,.12); }
    .block-reason-meta { display:flex; justify-content:space-between; gap:12px; margin-top:6px; color:#64748b; font-size:12px; }
    .block-user-error { margin:12px 0 0; padding:9px 11px; border-radius:8px; background:#fff1f2; color:#be123c; font-size:13px; font-weight:700; }
    .block-user-popup .popup-actions { justify-content:flex-end; }
    .block-user-popup .popup-btn.secondary { background:#fff; color:#334155; border-color:#cbd5e1; }
    .block-user-popup .popup-btn.secondary:hover,
    .block-user-popup .popup-btn.secondary:focus-visible { background:#f8fafc; color:#0f172a; border-color:#94a3b8; }
    .block-user-popup .popup-btn.danger { background:#be123c; color:#fff; border:1px solid #be123c; }
    .block-user-popup .popup-btn.danger:hover,
    .block-user-popup .popup-btn.danger:focus-visible { background:#9f1239; border-color:#9f1239; outline:none; }
    .block-user-popup button:disabled,
    .block-user-popup textarea:disabled { opacity:.65; cursor:not-allowed; }
    @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
    @keyframes popupIn { from { opacity:0; transform:translateY(12px) scale(.96); } to { opacity:1; transform:translateY(0) scale(1); } }
    .avatar-fallback {
      width:32px;
      height:32px;
      border-radius:50%;
      background:#eef1f5;
      border:1px solid #8a4f80;
      display:inline-block;
      vertical-align:middle;
      margin-right:8px;
      position:relative;
    }
    .avatar-fallback::before {
      content:'';
      position:absolute;
      left:50%;
      top:7px;
      width:8px;
      height:8px;
      border-radius:50%;
      background:#5b6472;
      transform:translateX(-50%);
    }
    .avatar-fallback::after {
      content:'';
      position:absolute;
      left:50%;
      bottom:5px;
      width:14px;
      height:9px;
      border-radius:9px 9px 3px 3px;
      background:#5b6472;
      transform:translateX(-50%);
    }
    .avatar-img { width:32px; height:32px; border-radius:50%; object-fit:cover; vertical-align:middle; margin-right:8px; border:1px solid #8a4f80; }
    .mobile-admin-brand,
    .mobile-user-list,
    .mobile-sidebar-backdrop { display:none; }
    @media (max-width: 1200px) {
      .admin-shell { grid-template-columns: 1fr; padding:0; }
      .left-sidebar { display:none; }
      .dashboard-grid { grid-template-columns: repeat(2, minmax(0,1fr)); }
      .analytics-grid { grid-template-columns: 1fr; }
      .stats-filters { grid-template-columns: 1fr; }
      .order-status-filters { grid-template-columns: 1fr; }
      .order-status-view { grid-template-columns: 1fr; }
      .assign-license-filters { grid-template-columns: 1fr; }
      .sales-filters, .sales-summary-grid, .sales-breakdown-grid { grid-template-columns: 1fr; }
      .year-calendar-pop { min-width:100%; }
      table { font-size:13px; }
      .title-band { font-size:20px; }
      .menu-btn, .welcome { font-size:14px; }
    }
    @media (max-width: 700px) {
      :host { background:#f4f6f9; min-height:100vh; }
      .admin-shell {
        min-height:100vh;
        display:block;
        background:#f4f6f9;
        padding:0;
      }
      .left-sidebar,
      .left-sidebar.closed {
        position:fixed;
        top:80px;
        left:0;
        bottom:0;
        z-index:60;
        width:282px;
        display:flex;
        align-items:stretch;
        padding:14px 12px;
        border-right:1px solid #efb3ad;
        background:#fff;
        box-shadow:10px 0 24px rgba(15,23,42,.18);
        transform:translateX(0);
        transition:transform .22s ease;
      }
      .left-sidebar.closed {
        transform:translateX(-104%);
        pointer-events:none;
      }
      .left-sidebar.closed .menu-label {
        display:inline;
      }
      .left-sidebar.closed .menu-btn,
      .left-sidebar .menu-btn {
        justify-content:flex-start;
        padding:14px 13px;
      }
      .left-sidebar .sidebar-brand {
        height:50px;
        margin-bottom:8px;
        justify-content:flex-start;
        padding-left:8px;
      }
      .left-sidebar .brand-dot {
        width:18px;
        height:18px;
        border-radius:5px;
        background:#ef2424;
      }
      .left-sidebar .brand-line {
        width:42px;
        height:10px;
        background:#111827;
      }
      .left-sidebar .brand-line:last-child {
        width:20px;
        background:#ef2424;
      }
      .left-sidebar .menu-btn {
        min-height:50px;
        border:0;
        border-radius:9px;
        color:#60342f;
        background:#fff;
        font-size:15px;
        font-weight:700;
      }
      .left-sidebar .menu-btn.active {
        background:#ef2424;
        color:#fff;
        border-color:#ef2424;
        box-shadow:0 5px 12px rgba(239,36,36,.24);
      }
      .left-sidebar .menu-btn.active .menu-ic,
      .left-sidebar .menu-btn.active .menu-label {
        color:#fff;
      }
      .left-sidebar .menu-ic {
        color:#60342f;
      }
      .mobile-sidebar-backdrop {
        position:fixed;
        inset:80px 0 0;
        z-index:55;
        display:block;
        border:0;
        background:rgba(15,23,42,.24);
        padding:0;
      }
      .dashboard-main {
        display:block;
        min-height:100vh;
        background:#f4f6f9;
        padding-bottom:0;
      }
      .top-strip {
        position:sticky;
        top:0;
        z-index:30;
        height:80px;
        padding:0 20px;
        background:#f8f9fb;
        color:#c90008;
        border-bottom:1px solid #efb3ad;
        box-shadow:none;
      }
      .menu-toggle {
        width:42px;
        height:42px;
        border:0;
        border-radius:0;
        background:transparent;
        gap:5px;
      }
      .menu-toggle span {
        width:23px;
        height:2px;
        background:#c90008;
      }
      .top-title {
        color:#c90008;
        font-size:24px;
        line-height:1;
        font-weight:800;
        letter-spacing:0;
      }
      .top-icons {
        width:42px;
        height:42px;
        display:grid;
        place-items:center;
        gap:0;
      }
      .top-icons span {
        position:relative;
        width:18px;
        height:21px;
        border:3px solid #c90008;
        border-bottom:0;
        border-radius:12px 12px 4px 4px;
        background:transparent;
      }
      .top-icons span:nth-child(n+2) { display:none; }
      .top-icons span::before {
        content:'';
        position:absolute;
        left:50%;
        top:-8px;
        width:6px;
        height:6px;
        border-radius:50%;
        background:#c90008;
        transform:translateX(-50%);
      }
      .top-icons span::after {
        content:'';
        position:absolute;
        left:50%;
        bottom:-6px;
        width:26px;
        height:3px;
        border-radius:999px;
        background:#c90008;
        transform:translateX(-50%);
        box-shadow:0 6px 0 -2px #c90008;
      }
      .title-band { display:none; }
      .mobile-admin-brand {
        margin:20px 20px 20px;
        height:72px;
        border-radius:7px;
        background:linear-gradient(78deg,#5a55c7 0 61%,#6b65d0 61% 100%);
        box-shadow:0 5px 10px rgba(38,43,126,.24);
        display:grid;
        grid-template-columns:auto 1fr auto;
        align-items:center;
        gap:14px;
        padding:0 14px;
        color:#fff;
        overflow:hidden;
      }
      .mobile-brand-menu {
        width:36px;
        height:42px;
        border-radius:7px;
        background:#fff;
        display:grid;
        place-content:center;
        gap:4px;
      }
      .mobile-brand-menu span {
        width:19px;
        height:2px;
        border-radius:999px;
        background:#5a55c7;
      }
      .mobile-admin-brand strong {
        font-size:20px;
        font-weight:800;
      }
      .mobile-brand-dots { display:flex; gap:8px; }
      .mobile-brand-dots i {
        width:15px;
        height:15px;
        border-radius:50%;
        background:rgba(255,255,255,.48);
      }
      .dashboard-grid {
        display:grid;
        grid-template-columns:1fr;
        gap:15px;
        padding:0 20px 19px;
        background:#f4f6f9;
      }
      .stat-card {
        min-height:137px;
        border-radius:8px;
        padding:18px 16px;
        border:1px solid rgba(120,80,80,.22);
        box-shadow:none;
        gap:9px;
      }
      .stat-card::before,
      .stat-card::after { display:none; }
      .stat-label {
        text-transform:uppercase;
        color:#55545d;
        font-size:15px;
        font-weight:500;
        letter-spacing:0;
      }
      .stat-card strong {
        color:#111827;
        font-size:30px;
        font-weight:800;
      }
      .stat-card small {
        color:#454650;
        font-size:17px;
      }
      .dashboard-grid > .stat-card.red { background:#f8b1b6 !important; }
      .dashboard-grid > .stat-card.violet { background:#a8b6ff !important; }
      .dashboard-grid > .stat-card.teal { background:#a5e9a5 !important; }
      .dashboard-grid > .stat-card.indigo { background:#9fdfea !important; }
      .analytics-grid {
        padding:0 20px 22px;
        gap:20px;
        background:#f4f6f9;
      }
      .panel {
        border-color:#efb3ad;
        border-radius:8px;
        padding:22px 21px;
        background:#fff;
        box-shadow:none;
      }
      .panel h5 {
        margin:0 0 24px;
        color:#21242a;
        font-size:19px;
        font-weight:800;
      }
      .stats-filters,
      .order-status-filters,
      .sales-filters {
        display:grid;
        grid-template-columns:1fr;
        gap:21px;
        margin-bottom:20px;
      }
      .stats-filters label,
      .order-status-filters label,
      .sales-filters label {
        color:#5f3c38;
        font-size:14px;
        gap:10px;
        letter-spacing:0;
      }
      .stats-filters select,
      .order-status-filters select,
      .sales-filters select,
      .year-calendar-trigger,
      .user-search-trigger {
        min-height:46px;
        border:1px solid #efb3ad;
        border-radius:5px;
        background:#fff;
        color:#333943;
        font-size:16px;
        padding:0 10px;
      }
      .stats-chart-wrap {
        border:1px solid #efb3ad;
        border-radius:8px;
        background:#fff;
        padding:22px 20px;
        margin:0 0 20px;
      }
      .stats-chart-wrap h6 {
        margin:0 0 24px;
        color:#22252b;
        font-size:20px;
        line-height:1.45;
        font-weight:800;
      }
      .sales-bars-chart {
        height:250px;
        border:0;
        border-radius:0;
        background:
          linear-gradient(#eadedd 1px, transparent 1px) 0 32px / 100% 80px no-repeat,
          linear-gradient(#eadedd 1px, transparent 1px) 0 112px / 100% 80px no-repeat,
          linear-gradient(#eadedd 1px, transparent 1px) 0 192px / 100% 80px no-repeat;
        padding:8px 0 0;
      }
      .sales-bar { background:#ef1d1d; }
      .sales-bar-col small {
        color:#6a4b48;
        font-size:12px;
      }
      .table-panel {
        padding:25px 30px 18px;
        background:#f4f6f9;
      }
      .table-panel h3 {
        margin:0 0 36px;
        color:#050b14;
        font-size:32px;
        line-height:1;
        font-weight:800;
      }
      .table-actions {
        position:absolute;
        top:126px;
        right:30px;
        display:flex;
        justify-content:flex-end;
        gap:10px;
        margin:0;
      }
      .crud-btn {
        min-height:42px;
        border-radius:14px;
        border-color:#e00008;
        color:#c90008;
        background:#fff;
        padding:0 14px;
        font-size:13px;
        font-weight:600;
        letter-spacing:0;
        margin:0;
      }
      .crud-btn.refresh { order:1; min-width:100px; background:#fff; color:#c90008; border-color:#e00008; }
      .crud-btn.add { order:2; min-width:76px; background:#ef2424; color:#fff; border-color:#ef2424; box-shadow:0 3px 0 #c91515; }
      .crud-btn.refresh::before {
        content:'C';
        display:inline-block;
        margin-right:8px;
        color:#c90008;
        font-size:20px;
        font-weight:500;
        transform:rotate(-28deg);
      }
      .crud-btn.add::before {
        content:'+';
        display:inline-block;
        margin-right:7px;
        color:#fff;
        font-size:26px;
        line-height:0;
        font-weight:300;
        vertical-align:-2px;
      }
      .users-table-wrap { display:none; }
      .mobile-user-list {
        display:grid;
        gap:22px;
      }
      .mobile-user-card {
        min-height:128px;
        display:grid;
        grid-template-columns:60px minmax(0,1fr) 28px;
        align-items:center;
        gap:15px;
        padding:28px 24px 20px 28px;
        border:1px solid #d9dde1;
        border-top:5px solid #9c159d;
        border-radius:9px;
        background:#fff;
        box-shadow:0 2px 5px rgba(15,23,42,.14);
      }
      .mobile-user-card.expanded {
        align-items:start;
      }
      .mobile-user-avatar {
        width:58px;
        height:58px;
        border-radius:14px;
        background:#e1e4e7;
        display:grid;
        place-items:center;
        overflow:hidden;
      }
      .mobile-user-avatar img {
        width:100%;
        height:100%;
        object-fit:cover;
      }
      .mobile-user-avatar span {
        position:relative;
        width:22px;
        height:25px;
        display:block;
      }
      .mobile-user-avatar span::before {
        content:'';
        position:absolute;
        left:50%;
        top:0;
        width:7px;
        height:7px;
        border:2px solid #60342f;
        border-radius:50%;
        transform:translateX(-50%);
      }
      .mobile-user-avatar span::after {
        content:'';
        position:absolute;
        left:50%;
        bottom:0;
        width:19px;
        height:9px;
        border:2px solid #60342f;
        border-top-left-radius:12px;
        border-top-right-radius:12px;
        transform:translateX(-50%);
      }
      .mobile-user-copy {
        min-width:0;
        display:grid;
        justify-items:start;
        gap:10px;
      }
      .mobile-user-copy strong {
        max-width:100%;
        color:#050b14;
        font-size:20px;
        line-height:1.05;
        font-weight:800;
        overflow-wrap:anywhere;
      }
      .mobile-user-copy .status-pill {
        border:0;
        border-radius:999px;
        padding:7px 12px;
        background:#d9fce4;
        color:#047235;
        font-size:14px;
        line-height:1;
        font-weight:800;
      }
      .mobile-user-expand {
        width:28px;
        height:28px;
        border:0;
        border-radius:6px;
        background:transparent;
        position:relative;
        cursor:pointer;
        align-self:center;
      }
      .mobile-user-expand::before {
        content:'';
        position:absolute;
        inset:7px 5px 9px;
        border-right:4px solid #60342f;
        border-bottom:4px solid #60342f;
        transform:rotate(45deg);
      }
      .mobile-user-expand.open {
        background:#fff;
        box-shadow:0 4px 9px rgba(15,23,42,.16);
      }
      .mobile-user-expand.open::before {
        transform:rotate(225deg);
        top:12px;
        bottom:6px;
      }
      .mobile-user-actions {
        grid-column:2 / 4;
        display:flex;
        gap:12px;
        align-items:center;
        margin-top:1px;
      }
      .mobile-action-btn {
        min-width:70px;
        min-height:34px;
        border:1px solid #e00008;
        border-radius:11px;
        background:#fff;
        color:#c90008;
        font-size:13px;
        font-weight:800;
        cursor:pointer;
      }
      .mobile-action-btn.view {
        background:#ef2424;
        color:#fff;
        border-color:#ef2424;
        box-shadow:0 3px 0 #c91515;
      }
      .mobile-action-btn.delete {
        background:#fff;
        color:#c90008;
      }
      .pagination-bar {
        display:none;
      }
    }
    @media (max-width: 700px) {
      :host {
        background:#f5f6fa !important;
        color:#0b0f17 !important;
      }
      .admin-shell,
      .dashboard-main {
        background:#f5f6fa !important;
      }
      .dashboard-main {
        padding-bottom:24px !important;
      }
      .top-strip {
        position:sticky !important;
        top:0 !important;
        z-index:70 !important;
        height:64px !important;
        display:grid !important;
        grid-template-columns:56px minmax(0,1fr) 56px !important;
        align-items:center !important;
        padding:0 16px !important;
        background:#2f3fa3 !important;
        border:0 !important;
        box-shadow:0 2px 8px rgba(15,23,42,.2) !important;
        color:#fff !important;
      }
      .menu-toggle {
        width:36px !important;
        height:36px !important;
        border:0 !important;
        border-radius:0 !important;
        background:transparent !important;
        box-shadow:none !important;
        gap:4px !important;
      }
      .menu-toggle span {
        width:18px !important;
        height:2px !important;
        background:#fff !important;
        border-radius:999px !important;
      }
      .top-title {
        color:#fff !important;
        font-size:20px !important;
        font-weight:800 !important;
        letter-spacing:0 !important;
      }
      .top-icons {
        justify-self:end !important;
        width:36px !important;
        height:36px !important;
        display:grid !important;
        place-items:center !important;
        border-radius:14px !important;
        background:#eef2ff !important;
        box-shadow:none !important;
      }
      .top-icons::before {
        content:'';
        width:14px;
        height:14px;
        border:1.8px solid #0f172a;
        border-bottom:0;
        border-radius:50% 50% 5px 5px;
        display:block;
      }
      .top-icons::after {
        content:'';
        position:absolute;
        width:5px;
        height:5px;
        margin-top:-8px;
        border-radius:50%;
        border:1.8px solid #0f172a;
        background:transparent;
      }
      .top-icons span { display:none !important; }
      .title-band,
      .mobile-admin-brand {
        display:none !important;
      }
      .left-sidebar,
      .left-sidebar.closed {
        top:64px !important;
        border:0 !important;
      }
      .mobile-sidebar-backdrop {
        inset:64px 0 0 !important;
      }
      .dashboard-grid,
      .stats-panel,
      .order-status-panel,
      .sales-report-panel {
        display:none !important;
      }
      .dashboard-grid.mobile-active {
        display:grid !important;
      }
      .analytics-grid {
        display:block !important;
        padding:0 16px 22px !important;
        background:#f5f6fa !important;
      }
      .panel.mobile-active {
        display:block !important;
      }
      .dashboard-grid {
        grid-template-columns:1fr !important;
        gap:20px !important;
        padding:16px 16px 24px !important;
        background:#f5f6fa !important;
      }
      .stat-card {
        min-height:135px !important;
        border:0 !important;
        border-radius:7px !important;
        box-shadow:none !important;
        padding:22px 12px !important;
        gap:8px !important;
      }
      .stat-card::before,
      .stat-card::after {
        display:none !important;
      }
      .stat-label {
        color:#0b1220 !important;
        font-size:15px !important;
        font-weight:400 !important;
        line-height:1.25 !important;
        text-transform:none !important;
      }
      .stat-card strong {
        color:#000 !important;
        font-size:28px !important;
        font-weight:800 !important;
        line-height:1.1 !important;
      }
      .stat-card small {
        color:#243044 !important;
        font-size:12px !important;
        line-height:1.25 !important;
      }
      .dashboard-grid > .stat-card.red { background:#ff9fa7 !important; }
      .dashboard-grid > .stat-card.violet { background:#8fc4fa !important; }
      .dashboard-grid > .stat-card.teal { background:#82e8a5 !important; }
      .dashboard-grid > .stat-card.indigo { background:#5ed6e6 !important; }
      .stats-panel {
        margin:0 16px 24px !important;
        border:0 !important;
        background:transparent !important;
        box-shadow:none !important;
        padding:0 !important;
        min-height:0 !important;
      }
      .stats-panel h5 {
        margin:4px 0 16px !important;
        color:#0b0f17 !important;
        font-size:16px !important;
        font-weight:800 !important;
      }
      .stats-panel .stats-filters,
      .stats-panel .stats-chart-wrap {
        margin-left:0 !important;
        margin-right:0 !important;
      }
      .stats-panel .stats-filters {
        border:1px solid #c6cbd8 !important;
        border-bottom:0 !important;
        border-radius:7px 7px 0 0 !important;
        background:#fff !important;
        padding:24px 24px 0 !important;
        display:grid !important;
        grid-template-columns:1fr !important;
        gap:16px !important;
        margin-bottom:0 !important;
      }
      .stats-panel .stats-chart-wrap {
        border-left:1px solid #c6cbd8 !important;
        border-right:1px solid #c6cbd8 !important;
        border-top:0 !important;
        border-bottom:0 !important;
        border-radius:0 !important;
        background:#fff !important;
        padding:22px 24px 12px !important;
        margin:0 !important;
      }
      .stats-panel .stats-chart-wrap:last-child {
        border-bottom:1px solid #c6cbd8 !important;
        border-radius:0 0 7px 7px !important;
        padding-bottom:24px !important;
      }
      .stats-panel h6 {
        margin:0 0 14px !important;
        color:#0b0f17 !important;
        font-size:15px !important;
        font-weight:500 !important;
        line-height:1.35 !important;
      }
      .stats-filters label,
      .order-status-filters label,
      .sales-filters label {
        color:#1f2937 !important;
        font-size:13px !important;
        font-weight:400 !important;
        gap:8px !important;
      }
      .stats-filters select,
      .order-status-filters select,
      .sales-filters select,
      .year-calendar-trigger,
      .user-search-trigger {
        width:100% !important;
        min-height:39px !important;
        border:1px solid #c4c9d8 !important;
        border-radius:4px !important;
        background:#fff !important;
        color:#1f2937 !important;
        box-shadow:none !important;
        font-size:14px !important;
        font-weight:400 !important;
        padding:0 13px !important;
      }
      .sales-bars-chart {
        height:185px !important;
        border:0 !important;
        border-bottom:1px solid #c4c9d8 !important;
        border-radius:0 !important;
        background:#fff !important;
        padding:0 !important;
        gap:4px !important;
      }
      .sales-bars-chart .sales-bar {
        display:none !important;
      }
      .sales-bar-col small {
        color:#4b5563 !important;
        font-size:10px !important;
      }
      .order-status-panel {
        padding:18px 16px 24px !important;
        border:0 !important;
        border-radius:0 !important;
        background:transparent !important;
        box-shadow:none !important;
        min-height:0 !important;
      }
      .order-status-panel h5 {
        margin:0 0 22px !important;
        color:#102c9a !important;
        font-size:24px !important;
        font-weight:800 !important;
      }
      .order-status-filters {
        display:grid !important;
        grid-template-columns:1fr !important;
        gap:18px !important;
        margin:0 0 34px !important;
        padding:0 !important;
        border:0 !important;
        border-radius:0 !important;
        background:transparent !important;
        box-shadow:none !important;
      }
      .order-status-filters :is(select, .year-calendar-trigger, .user-search-trigger) {
        width:100% !important;
        min-width:0 !important;
        max-width:100% !important;
        min-height:38px !important;
        border:1px solid #c4c9d8 !important;
        border-radius:4px !important;
        color:#1f2937 !important;
        font-size:14px !important;
        font-weight:400 !important;
        padding:0 13px !important;
        background:#fff !important;
        box-shadow:none !important;
        overflow:hidden !important;
        text-overflow:ellipsis !important;
        white-space:nowrap !important;
      }
      .order-status-filters label {
        color:#111827 !important;
        font-size:12px !important;
        font-weight:400 !important;
        gap:8px !important;
      }
      .order-status-filters .user-search-trigger span:first-child {
        min-width:0 !important;
        overflow:hidden !important;
        text-overflow:ellipsis !important;
        white-space:nowrap !important;
        text-align:left !important;
      }
      .order-status-view {
        display:grid !important;
        grid-template-columns:1fr !important;
        gap:30px !important;
        width:min(100%, 252px) !important;
        margin:0 auto !important;
        padding:34px 34px 32px !important;
        border:1px solid #e1e5ec !important;
        border-radius:7px !important;
        background:#fff !important;
        box-shadow:0 4px 16px rgba(15,23,42,.08) !important;
      }
      .donut {
        width:174px !important;
        height:174px !important;
        margin:0 auto 4px !important;
        background:conic-gradient(#18bdae 0 100%) !important;
      }
      .donut::after {
        inset:31px !important;
      }
      .order-status-legend {
        gap:20px !important;
      }
      .order-status-legend li {
        grid-template-columns:18px minmax(0,1fr) auto !important;
        gap:12px !important;
        color:#2f3545 !important;
        font-size:22px !important;
      }
      .order-status-legend .dot {
        width:18px !important;
        height:18px !important;
      }
      .order-status-legend b {
        color:#000 !important;
        font-size:20px !important;
        font-weight:800 !important;
      }
      .sales-report-panel {
        padding:18px 16px 24px !important;
        border:0 !important;
        border-radius:0 !important;
        background:transparent !important;
        box-shadow:none !important;
      }
      .sales-report-panel h5 {
        margin:0 0 22px !important;
        color:#0a0a0a !important;
        font-size:24px !important;
        font-weight:800 !important;
      }
      .sales-filters {
        display:grid !important;
        grid-template-columns:1fr !important;
        gap:18px !important;
        margin:0 0 34px !important;
      }
      .sales-filters select,
      .sales-filters .year-calendar-trigger {
        min-height:38px !important;
        font-size:14px !important;
      }
      .sales-summary-grid {
        display:grid !important;
        grid-template-columns:1fr !important;
        gap:18px !important;
        margin:0 0 34px !important;
      }
      .sales-summary-card,
      .sales-breakdown-card {
        border:0 !important;
        border-radius:7px !important;
        background:#fff !important;
        box-shadow:0 4px 16px rgba(15,23,42,.08) !important;
      }
      .sales-summary-card {
        min-height:111px !important;
        padding:26px 25px !important;
      }
      .sales-summary-card small {
        color:#111827 !important;
        font-size:13px !important;
      }
      .sales-summary-card strong {
        margin-top:12px !important;
        display:block !important;
        color:#000 !important;
        font-size:29px !important;
        font-weight:800 !important;
      }
      .sales-breakdown-grid {
        display:grid !important;
        grid-template-columns:1fr !important;
        gap:18px !important;
        margin:0 0 36px !important;
      }
      .sales-breakdown-card {
        padding:25px !important;
      }
      .sales-breakdown-card h6 {
        margin:0 0 20px !important;
        color:#0a0a0a !important;
        font-size:20px !important;
        font-weight:800 !important;
      }
      .sales-breakdown-card .sales-bars {
        height:198px !important;
        border:1px solid #d8dce5 !important;
        border-radius:4px !important;
        background:#f8f9fb !important;
        padding:18px 34px 12px !important;
        gap:42px !important;
      }
      .sales-breakdown-card .sales-bar {
        width:33px !important;
        max-width:33px !important;
        border-radius:0 !important;
        background:linear-gradient(180deg,#037a78,#4051c9) !important;
      }
      .sales-breakdown-card li {
        min-height:30px !important;
        border-bottom:1px solid #e3e6ed !important;
        font-size:16px !important;
      }
      .sales-table-wrap {
        border:0 !important;
        border-radius:5px !important;
        box-shadow:0 4px 16px rgba(15,23,42,.08) !important;
      }
      .sales-table {
        font-size:14px !important;
      }
      .sales-table th {
        height:46px !important;
        background:#2f456d !important;
        color:#fff !important;
        text-align:left !important;
        font-size:14px !important;
      }
      .sales-table td {
        height:46px !important;
        background:#fff !important;
        color:#111827 !important;
      }
      .mobile-admin-tabbar {
        position:relative !important;
        z-index:20 !important;
        height:58px !important;
        width:calc(100% - 84px) !important;
        display:grid !important;
        grid-template-columns:repeat(4,1fr) !important;
        align-items:center !important;
        margin:6px auto 16px !important;
        padding:5px 32px !important;
        border:1px solid #bfc5cf !important;
        border-radius:4px 4px 0 0 !important;
        background:#e0e5eb !important;
        box-shadow:0 2px 6px rgba(15,23,42,.1) !important;
      }
      .mobile-admin-tabbar button {
        width:48px !important;
        height:48px !important;
        justify-self:center !important;
        display:grid !important;
        place-items:center !important;
        border:0 !important;
        border-radius:16px !important;
        background:transparent !important;
        color:#1f2937 !important;
        box-shadow:none !important;
        padding:0 !important;
      }
      .mobile-admin-tabbar button.active {
        background:#4557c8 !important;
        color:#fff !important;
      }
      .tab-icon {
        position:relative;
        display:block;
        width:22px;
        height:22px;
      }
      .tab-icon.home::before {
        content:'';
        position:absolute;
        inset:6px 4px 2px;
        border:2px solid currentColor;
        border-top:0;
      }
      .tab-icon.home::after {
        content:'';
        position:absolute;
        left:4px;
        top:3px;
        width:14px;
        height:14px;
        border-left:2px solid currentColor;
        border-top:2px solid currentColor;
        transform:rotate(45deg);
      }
      .tab-icon.chart::before {
        content:'';
        position:absolute;
        left:1px;
        top:11px;
        width:4px;
        height:4px;
        border-radius:50%;
        background:currentColor;
        box-shadow:7px -5px 0 currentColor, 15px -9px 0 currentColor;
      }
      .tab-icon.chart::after {
        content:'';
        position:absolute;
        left:4px;
        top:9px;
        width:17px;
        height:9px;
        border-top:2px solid currentColor;
        border-right:2px solid currentColor;
        transform:skewY(-28deg);
      }
      .tab-icon.list::before {
        content:'';
        position:absolute;
        inset:2px 3px;
        border:2px solid currentColor;
        border-radius:2px;
      }
      .tab-icon.list::after {
        content:'';
        position:absolute;
        left:8px;
        top:7px;
        width:8px;
        height:2px;
        background:currentColor;
        box-shadow:0 5px 0 currentColor,0 10px 0 currentColor,-4px 0 0 currentColor,-4px 5px 0 currentColor,-4px 10px 0 currentColor;
      }
      .tab-icon.user::before {
        content:'';
        position:absolute;
        left:8px;
        top:3px;
        width:6px;
        height:6px;
        border:2px solid currentColor;
        border-radius:50%;
      }
      .tab-icon.user::after {
        content:'';
        position:absolute;
        left:5px;
        bottom:3px;
        width:12px;
        height:7px;
        border:2px solid currentColor;
        border-top-left-radius:10px;
        border-top-right-radius:10px;
      }
    }

    @media (max-width: 700px) {
      .table-actions.products-actions { position:static; flex-wrap:wrap; margin-bottom:8px; }
    }

    @media (max-width: 430px) {
      .top-title { font-size:22px; }
      .table-panel { padding-left:20px; padding-right:20px; }
      .table-panel h3 { font-size:30px; margin-bottom:36px; }
      .table-actions { top:127px; right:20px; gap:9px; }
      .crud-btn { min-height:40px; padding:0 12px; font-size:12px; border-radius:14px; }
      .crud-btn.refresh { min-width:97px; }
      .crud-btn.add { min-width:75px; }
      .crud-btn.refresh::before { margin-right:7px; font-size:19px; }
      .crud-btn.add::before { margin-right:6px; font-size:24px; }
      .mobile-user-list { gap:22px; }
      .mobile-user-card {
        min-height:124px;
        grid-template-columns:56px minmax(0,1fr) 26px;
        gap:14px;
        padding:27px 22px 20px 20px;
      }
      .mobile-user-avatar {
        width:56px;
        height:56px;
        border-radius:14px;
      }
      .mobile-user-avatar span {
        width:24px;
        height:27px;
      }
      .mobile-user-avatar span::before {
        width:8px;
        height:8px;
        border-width:3px;
      }
      .mobile-user-avatar span::after {
        width:21px;
        height:10px;
        border-width:3px;
      }
      .mobile-user-copy { gap:12px; }
      .mobile-user-copy strong { font-size:20px; line-height:1.05; }
      .mobile-user-copy .status-pill { font-size:14px; padding:7px 12px; }
      .mobile-user-expand {
        width:29px;
        height:29px;
      }
      .mobile-user-expand::before {
        inset:7px 5px 9px;
        border-right-width:4px;
        border-bottom-width:4px;
      }
      .mobile-user-actions { grid-column:2 / 4; }
      .mobile-action-btn { min-width:72px; min-height:35px; font-size:14px; border-radius:12px; }
      .left-sidebar,
      .left-sidebar.closed { width:264px; }
    }
  `
})
export class AdminDashboardPageComponent implements OnInit, OnDestroy {
  readonly contentEditor = viewChild(AdminPageContentComponent);
  canDeactivate(): boolean { return this.contentEditor()?.canLeave() ?? true; }
  readonly pageSize = 10;
  readonly tab = signal<AdminTab>('dashboard');
  readonly menuOpen = signal(true);
  readonly mobileDashboardView = signal<'overview' | 'status' | 'reports' | 'profile'>('overview');
  readonly dashboardDate = signal(new Date());
  private dashboardClockHandle: ReturnType<typeof setInterval> | null = null;
  readonly pageByTab = signal<Record<PaginatedTab, number>>({
    users: 1,
    products: 1,
    'product-categories': 1,
    'product-subcategories': 1,
    orders: 1,
    'user-subscriptions': 1,
    'assign-licenses': 1,
    'career-submissions': 1,
    'business-requests': 1
  });

  readonly users = signal<ApiUser[]>([]);
  readonly expandedMobileUserId = signal<string | null>(null);
  readonly selectedUserToBlock = signal<ApiUser | null>(null);
  readonly blockReason = signal('Account blocked by PristaTech admin.');
  readonly blockUserSubmitting = signal(false);
  readonly blockUserError = signal('');
  readonly products = signal<Product[]>([]);
  readonly productCategories = signal<ProductCategory[]>([]);
  readonly productSubcategories = signal<ProductSubcategory[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly subscriptions = signal<Subscription[]>([]);
  readonly assignLicenses = signal<AssignLicenseItem[]>([]);
  readonly careerSubmissions = signal<CareerSubmission[]>([]);
  readonly currentPage = computed(() => (this.tab() === 'dashboard' || this.tab() === 'page-content' || this.tab() === 'home-carousel') ? 1 : this.pageByTab()[this.tab() as PaginatedTab]);
  readonly totalRows = computed(() => {
    switch (this.tab()) {
      case 'users': return this.users().length;
      case 'products': return this.products().length;
      case 'product-categories': return this.productCategories().length;
      case 'product-subcategories': return this.productSubcategories().length;
      case 'orders': return this.orders().length;
      case 'user-subscriptions': return this.subscriptions().length;
      case 'assign-licenses': return this.assignLicenses().length;
      case 'career-submissions': return this.careerSubmissions().length;
      case 'business-requests': return this.businessRequests().length;
      default: return 0;
    }
  });
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalRows() / this.pageSize)));

  readonly pagedUsers = computed(() => this.slicePage(this.users()));
  readonly pagedProducts = computed(() => this.slicePage(this.products()));
  readonly pagedProductCategories = computed(() => this.slicePage(this.productCategories()));
  readonly pagedProductSubcategories = computed(() => this.slicePage(this.productSubcategories()));
  readonly pagedOrders = computed(() => this.slicePage(this.orders()));
  readonly pagedSubscriptions = computed(() => this.slicePage(this.subscriptions()));
  readonly pagedAssignLicenses = computed(() => this.slicePage(this.assignLicenses()));
  readonly pagedCareerSubmissions = computed(() => this.slicePage(this.careerSubmissions()));
  readonly businessRequests = computed(() =>
    this.careerSubmissions().filter((x) =>
      (x.position || '').trim().toLowerCase() === 'business portal access request'));
  readonly pagedBusinessRequests = computed(() => this.slicePage(this.businessRequests()));

  readonly tableTitle = computed(() => {
    const map: Record<AdminTab, string> = {
      dashboard: 'Recent Registered User',
      'home-carousel': 'Home Carousel',
      'page-content': 'Page Content',
      users: 'Users',
      products: 'Products',
      'product-categories': 'Product Categories',
      'product-subcategories': 'Product SubCategories',
      orders: 'Orders',
      'user-subscriptions': 'User Subscriptions',
      'assign-licenses': 'Assign Licenses',
      'career-submissions': 'Career Submissions',
      'business-requests': 'Business Requests'
    };
    return map[this.tab()];
  });
  readonly orderYearTotals = computed(() => {
    const grouped = new Map<string, number>();
    for (const order of this.orders()) {
      const d = new Date(order.createdAtUtc);
      if (Number.isNaN(d.getTime())) continue;
      const key = String(d.getUTCFullYear());
      grouped.set(key, (grouped.get(key) ?? 0) + (Number(order.totalAmount) || 0));
    }
    return [...grouped.entries()]
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map(([label, total]) => ({ label, total }));
  });
  readonly orderMonthTotals = computed(() => {
    const grouped = new Map<string, number>();
    for (const order of this.orders()) {
      const d = new Date(order.createdAtUtc);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      grouped.set(key, (grouped.get(key) ?? 0) + (Number(order.totalAmount) || 0));
    }
    return [...grouped.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([label, total]) => ({ label, total }));
  });
  readonly orderMonthlySalesChart = computed(() => {
    const selectedYear = this.selectedOrderStatsYear();
    const monthlyTotals = new Map<string, number>();
    for (const order of this.orders()) {
      const d = new Date(order.createdAtUtc);
      if (Number.isNaN(d.getTime())) continue;
      const year = String(d.getUTCFullYear());
      if (selectedYear !== 'all' && selectedYear !== year) continue;
      const monthValue = String(d.getUTCMonth() + 1).padStart(2, '0');
      monthlyTotals.set(monthValue, (monthlyTotals.get(monthValue) ?? 0) + (Number(order.totalAmount) || 0));
    }

    const points: Array<{ label: string; shortLabel: string; total: number }> = [];
    for (let i = 0; i < 12; i += 1) {
      const monthValue = String(i + 1).padStart(2, '0');
      const shortMonth = this.monthOptions[i]?.label.slice(0, 3) ?? monthValue;
      points.push({
        label: selectedYear === 'all' ? shortMonth : `${shortMonth} ${selectedYear}`,
        shortLabel: shortMonth,
        total: monthlyTotals.get(monthValue) ?? 0
      });
    }

    const maxTotal = Math.max(...points.map((x) => x.total), 0);
    return points.map((row) => ({
      ...row,
      height: maxTotal > 0 ? Math.max(8, Math.round((row.total / maxTotal) * 100)) : 8
    }));
  });
  readonly orderYearlySalesChart = computed(() => {
    const monthFilter = this.selectedOrderStatsMonth();
    const grouped = new Map<string, number>();

    for (const order of this.orders()) {
      const d = new Date(order.createdAtUtc);
      if (Number.isNaN(d.getTime())) continue;
      const year = String(d.getUTCFullYear());
      const month = String(d.getUTCMonth() + 1).padStart(2, '0');
      if (monthFilter !== 'all' && monthFilter !== month) continue;
      grouped.set(year, (grouped.get(year) ?? 0) + (Number(order.totalAmount) || 0));
    }

    const rows = [...grouped.entries()]
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([label, total]) => ({ label, total }));
    const maxTotal = Math.max(...rows.map((x) => x.total), 0);
    return rows.map((row) => ({
      ...row,
      shortLabel: row.label,
      height: maxTotal > 0 ? Math.max(8, Math.round((row.total / maxTotal) * 100)) : 8
    }));
  });
  readonly totalYearAmount = computed(() => this.orderYearTotals().reduce((sum, x) => sum + x.total, 0));
  readonly totalMonthAmount = computed(() => this.orderMonthTotals().reduce((sum, x) => sum + x.total, 0));
  readonly orderYearWiseText = computed(() =>
    this.orderYearTotals().map((x) => `${x.label}: ${this.formatCurrency(x.total)}`).join(' | ') || 'No data'
  );
  readonly orderMonthWiseText = computed(() =>
    this.orderMonthTotals().map((x) => `${x.label}: ${this.formatCurrency(x.total)}`).join(' | ') || 'No data'
  );
  readonly latestOrderYear = computed(() => this.dashboardDate().getFullYear().toString());
  readonly latestOrderYearAmount = computed(() =>
    this.orderYearTotals().find((x) => x.label === this.latestOrderYear())?.total ?? 0
  );
  readonly latestOrderMonthKey = computed(() => {
    const date = this.dashboardDate();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });
  readonly latestOrderMonthAmount = computed(() =>
    this.orderMonthTotals().find((x) => x.label === this.latestOrderMonthKey())?.total ?? 0
  );
  readonly latestOrderMonthLabel = computed(() => {
    const key = this.latestOrderMonthKey();
    if (!key) return 'Month Total';
    const [year, month] = key.split('-');
    const monthName = this.monthOptions.find((item) => item.value === month)?.label ?? month;
    return `${monthName} ${year}`;
  });
  readonly monthOptions = [
    { value: '01', label: 'January' }, { value: '02', label: 'February' }, { value: '03', label: 'March' }, { value: '04', label: 'April' },
    { value: '05', label: 'May' }, { value: '06', label: 'June' }, { value: '07', label: 'July' }, { value: '08', label: 'August' },
    { value: '09', label: 'September' }, { value: '10', label: 'October' }, { value: '11', label: 'November' }, { value: '12', label: 'December' }
  ];
  readonly selectedOrderStatsYear = signal('all');
  readonly selectedOrderStatsMonth = signal('all');
  readonly selectedOrderStatusYear = signal('all');
  readonly selectedOrderStatusMonth = signal('all');
  readonly selectedOrderStatusFilter = signal('all');
  readonly selectedOrderStatusUserId = signal('all');
  readonly selectedBusinessRequest = signal<CareerSubmission | null>(null);
  readonly orderStatusUserPickerOpen = signal(false);
  readonly orderStatusUserSearch = signal('');
  readonly orderStatusYearCalendarOpen = signal(false);
  readonly orderStatusYearCalendarStart = signal(Math.floor(new Date().getUTCFullYear() / 12) * 12);
  readonly orderStatusYearCalendarYears = computed(() =>
    Array.from({ length: 12 }, (_, i) => String(this.orderStatusYearCalendarStart() + i))
  );
  readonly selectedAssignTenantUserId = signal('all');
  readonly selectedAssignSubscriptionId = signal('all');
  readonly selectedAssignYear = signal('all');
  readonly selectedAssignMonth = signal('all');
  readonly statsYearCalendarOpen = signal(false);
  readonly statsYearCalendarStart = signal(Math.floor(new Date().getUTCFullYear() / 12) * 12);
  readonly statsYearCalendarYears = computed(() =>
    Array.from({ length: 12 }, (_, i) => String(this.statsYearCalendarStart() + i))
  );
  readonly selectedOrderStatsMonthLabel = computed(() =>
    this.monthOptions.find((m) => m.value === this.selectedOrderStatsMonth())?.label ?? 'All Months'
  );
  readonly orderStatusYearOptions = computed(() =>
    [...new Set(this.orders()
      .map((o) => new Date(o.createdAtUtc))
      .filter((d) => !Number.isNaN(d.getTime()))
      .map((d) => String(d.getUTCFullYear())))]
      .sort((a, b) => Number(b) - Number(a))
  );
  readonly orderStatusUserOptions = computed(() => {
    const nonAdminUserIds = new Set(
      this.users()
        .filter((u) => !(u.roles ?? []).includes('Admin'))
        .map((u) => String(u.id))
    );
    const orderUserIds = new Set(this.orders().map((o) => String(o.userId)));
    return this.users()
      .filter((u) => nonAdminUserIds.has(String(u.id)) && orderUserIds.has(String(u.id)))
      .map((u) => ({ id: String(u.id), label: `${u.fullName} (${u.email})` }))
      .sort((a, b) => a.label.localeCompare(b.label));
  });
  readonly filteredOrderStatusUserOptions = computed(() => {
    const q = this.orderStatusUserSearch().trim().toLowerCase();
    if (!q) return this.orderStatusUserOptions();
    return this.orderStatusUserOptions().filter((u) =>
      u.label.toLowerCase().includes(q) || u.id.toLowerCase().includes(q)
    );
  });
  readonly selectedOrderStatusUserLabel = computed(() => {
    if (this.selectedOrderStatusUserId() === 'all') return 'All Users';
    return this.orderStatusUserOptions().find((u) => u.id === this.selectedOrderStatusUserId())?.label ?? 'All Users';
  });
  readonly filteredOrdersForStatus = computed(() => {
    const selectedYear = this.selectedOrderStatusYear();
    const selectedMonth = this.selectedOrderStatusMonth();
    const selectedStatus = this.selectedOrderStatusFilter();
    const selectedUserId = this.selectedOrderStatusUserId();
    const nonAdminUserIds = new Set(
      this.users()
        .filter((u) => !(u.roles ?? []).includes('Admin'))
        .map((u) => String(u.id))
    );
    return this.orders().filter((order) => {
      if (!nonAdminUserIds.has(String(order.userId))) return false;
      const d = new Date(order.createdAtUtc);
      if (Number.isNaN(d.getTime())) return false;
      const year = String(d.getUTCFullYear());
      const month = String(d.getUTCMonth() + 1).padStart(2, '0');
      if (selectedYear !== 'all' && selectedYear !== year) return false;
      if (selectedMonth !== 'all' && selectedMonth !== month) return false;
      if (selectedStatus !== 'all' && String(Number(order.status) || 0) !== selectedStatus) return false;
      if (selectedUserId !== 'all' && String(order.userId) !== selectedUserId) return false;
      return true;
    });
  });
  readonly orderStatusMeta = [
    { key: 1, label: 'Pending', color: '#6366f1' },
    { key: 2, label: 'Confirmed', color: '#0ea5a8' },
    { key: 3, label: 'Shipped', color: '#22c55e' },
    { key: 4, label: 'Delivered', color: '#3b82f6' },
    { key: 5, label: 'Cancelled', color: '#ef4444' },
    { key: 6, label: 'Returned', color: '#f59e0b' }
  ] as const;
  readonly orderStatusRows = computed(() => {
    return this.orderStatusMeta.map((m) => ({
      ...m,
      count: this.filteredOrdersForStatus().filter((o) => Number(o.status) === m.key).length
    }));
  });
  readonly orderStatusTotal = computed(() =>
    this.orderStatusRows().reduce((sum, row) => sum + row.count, 0)
  );
  readonly orderStatusConicGradient = computed(() => {
    const rows = this.orderStatusRows();
    const total = this.orderStatusTotal();
    if (total <= 0) {
      return 'conic-gradient(#e5e7eb 0 100%)';
    }

    let from = 0;
    const segments: string[] = [];
    for (const row of rows) {
      if (row.count <= 0) continue;
      const angle = (row.count / total) * 360;
      const to = from + angle;
      segments.push(`${row.color} ${from}deg ${to}deg`);
      from = to;
    }
    if (from < 360) {
      segments.push(`#e5e7eb ${from}deg 360deg`);
    }
    return `conic-gradient(${segments.join(', ')})`;
  });
  readonly assignTenantUserOptions = computed(() =>
    [...new Set(this.assignLicenses().map((x) => String(x.tenantUserId)).filter((x) => x.length > 0))]
      .sort((a, b) => Number(a) - Number(b))
  );
  readonly assignSubscriptionOptions = computed(() =>
    [...new Set(this.assignLicenses().map((x) => String(x.subscriptionId)).filter((x) => x.length > 0))]
      .sort((a, b) => Number(a) - Number(b))
  );
  readonly assignYearOptions = computed(() =>
    [...new Set(this.assignLicenses()
      .map((x) => new Date(x.assignedOn))
      .filter((d) => !Number.isNaN(d.getTime()))
      .map((d) => String(d.getUTCFullYear())))]
      .sort((a, b) => Number(b) - Number(a))
  );
  readonly filteredAssignLicenses = computed(() => {
    const tenantUserId = this.selectedAssignTenantUserId();
    const subscriptionId = this.selectedAssignSubscriptionId();
    const year = this.selectedAssignYear();
    const month = this.selectedAssignMonth();
    return this.assignLicenses().filter((row) => {
      if (tenantUserId !== 'all' && String(row.tenantUserId) !== tenantUserId) return false;
      if (subscriptionId !== 'all' && String(row.subscriptionId) !== subscriptionId) return false;
      const d = new Date(row.assignedOn);
      if (Number.isNaN(d.getTime())) return false;
      const y = String(d.getUTCFullYear());
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      if (year !== 'all' && y !== year) return false;
      if (month !== 'all' && m !== month) return false;
      return true;
    });
  });
  readonly assignLicenseChartBars = computed(() => {
    const rows = this.filteredAssignLicenses();
    const totals = [
      { label: 'Allowed', value: rows.reduce((sum, x) => sum + (Number(x.allowedLicenses) || 0), 0) },
      { label: 'Assigned', value: rows.reduce((sum, x) => sum + (Number(x.assignedLicenses) || 0), 0) },
      { label: 'Remaining', value: rows.reduce((sum, x) => sum + (Number(x.remainingLicenses) || 0), 0) }
    ];
    const maxValue = Math.max(...totals.map((x) => x.value), 0);
    return totals.map((x) => ({
      ...x,
      height: maxValue > 0 ? Math.max(8, Math.round((x.value / maxValue) * 100)) : 8
    }));
  });
  readonly selectedSalesProductId = signal('all');
  readonly selectedSalesYear = signal('all');
  readonly selectedSalesMonth = signal('all');
  readonly yearCalendarOpen = signal(false);
  readonly yearCalendarStart = signal(Math.floor(new Date().getUTCFullYear() / 12) * 12);
  readonly salesProductOptions = computed(() =>
    this.products()
      .map((p) => ({ value: String(p.productId), label: p.title }))
      .sort((a, b) => a.label.localeCompare(b.label))
  );
  readonly salesYearOptions = computed(() =>
    [...new Set(this.orders()
      .map((o) => new Date(o.createdAtUtc))
      .filter((d) => !Number.isNaN(d.getTime()))
      .map((d) => String(d.getUTCFullYear())))]
      .sort((a, b) => Number(b) - Number(a))
  );
  readonly yearCalendarYears = computed(() =>
    Array.from({ length: 12 }, (_, i) => String(this.yearCalendarStart() + i))
  );
  readonly filteredSoldItems = computed(() => {
    const productMap = new Map(this.products().map((p) => [p.productId, p.title]));
    const selectedProduct = this.selectedSalesProductId();
    const selectedYear = this.selectedSalesYear();
    const selectedMonth = this.selectedSalesMonth();
    const rows: Array<{ productId: number; productName: string; quantity: number; amount: number; year: string; monthKey: string; monthLabel: string }> = [];

    for (const order of this.orders()) {
      const d = new Date(order.createdAtUtc);
      if (Number.isNaN(d.getTime())) continue;

      const year = String(d.getUTCFullYear());
      const monthKey = String(d.getUTCMonth() + 1).padStart(2, '0');
      if (selectedYear !== 'all' && selectedYear !== year) continue;
      if (selectedMonth !== 'all' && selectedMonth !== monthKey) continue;

      for (const item of order.items ?? []) {
        const id = Number(item.productId) || 0;
        if (selectedProduct !== 'all' && selectedProduct !== String(id)) continue;
        const monthLabel = this.monthOptions.find((m) => m.value === monthKey)?.label ?? monthKey;
        rows.push({
          productId: id,
          productName: productMap.get(id) ?? `Product #${id}`,
          quantity: Number(item.quantity) || 0,
          amount: (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
          year,
          monthKey,
          monthLabel
        });
      }
    }

    return rows;
  });
  readonly totalSoldQuantity = computed(() =>
    this.filteredSoldItems().reduce((sum, row) => sum + row.quantity, 0)
  );
  readonly totalSoldAmount = computed(() =>
    this.filteredSoldItems().reduce((sum, row) => sum + row.amount, 0)
  );
  readonly yearWiseSoldSummary = computed(() => {
    const grouped = new Map<string, number>();
    for (const row of this.filteredSoldItems()) {
      grouped.set(row.year, (grouped.get(row.year) ?? 0) + row.quantity);
    }
    return [...grouped.entries()]
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map(([label, quantity]) => ({ label, quantity }));
  });
  readonly monthWiseSoldSummary = computed(() => {
    const grouped = new Map<string, { quantity: number; label: string }>();
    for (const row of this.filteredSoldItems()) {
      const key = `${row.year}-${row.monthKey}`;
      const label = `${row.monthLabel} ${row.year}`;
      const current = grouped.get(key) ?? { quantity: 0, label };
      current.quantity += row.quantity;
      grouped.set(key, current);
    }
    return [...grouped.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([, value]) => ({ label: value.label, quantity: value.quantity }));
  });
  readonly yearWiseSoldChart = computed(() => {
    const rows = this.yearWiseSoldSummary();
    const maxQty = Math.max(...rows.map((x) => x.quantity), 0);
    return rows.map((row) => ({
      ...row,
      shortLabel: row.label,
      height: maxQty > 0 ? Math.max(8, Math.round((row.quantity / maxQty) * 100)) : 0
    }));
  });
  readonly monthWiseSoldChart = computed(() => {
    const rows = this.monthWiseSoldSummary().slice(0, 12);
    const maxQty = Math.max(...rows.map((x) => x.quantity), 0);
    return rows.map((row) => ({
      ...row,
      shortLabel: row.label.split(' ')[0],
      height: maxQty > 0 ? Math.max(8, Math.round((row.quantity / maxQty) * 100)) : 0
    }));
  });
  readonly productWiseSoldRows = computed(() => {
    const grouped = new Map<number, { productName: string; quantity: number; amount: number }>();
    for (const row of this.filteredSoldItems()) {
      const current = grouped.get(row.productId) ?? { productName: row.productName, quantity: 0, amount: 0 };
      current.quantity += row.quantity;
      current.amount += row.amount;
      grouped.set(row.productId, current);
    }
    return [...grouped.entries()]
      .map(([productId, value]) => ({ productId, ...value }))
      .sort((a, b) => b.quantity - a.quantity || a.productName.localeCompare(b.productName));
  });

  constructor(
    private readonly api: ApiService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly confirm: ConfirmDialogService
  ) {}

  ngOnInit(): void {
    this.dashboardClockHandle = setInterval(() => this.dashboardDate.set(new Date()), 60_000);
    if (this.isMobileAdminView()) {
      this.menuOpen.set(false);
    }

    const tabFromQuery = this.route.snapshot.queryParamMap.get('tab') as AdminTab | null;
    if (tabFromQuery && ['dashboard', 'home-carousel', 'page-content', 'users', 'products', 'product-categories', 'product-subcategories', 'orders', 'user-subscriptions', 'assign-licenses', 'career-submissions', 'business-requests'].includes(tabFromQuery)) {
      this.tab.set(tabFromQuery);
    }

    this.reloadUsers();
    this.reloadProducts();
    this.reloadProductCategories();
    this.reloadProductSubcategories();
    this.reloadOrders();
    this.reloadSubscriptions();
    this.reloadAssignLicenses();
    this.reloadCareerSubmissions();
  }

  ngOnDestroy(): void {
    if (this.dashboardClockHandle) {
      clearInterval(this.dashboardClockHandle);
    }
  }

  setTab(next: AdminTab): void {
    if (next !== this.tab() && !this.canDeactivate()) return;
    this.tab.set(next);
    if (next !== 'dashboard' && next !== 'page-content' && next !== 'home-carousel') {
      this.ensureValidPage(next);
    }
    if (this.isMobileAdminView()) {
      this.menuOpen.set(false);
    }
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  private isMobileAdminView(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 700px)').matches;
  }

  refreshCurrent(): void {
    switch (this.tab()) {
      case 'users': this.reloadUsers(); break;
      case 'products': this.reloadProducts(); break;
      case 'product-categories': this.reloadProductCategories(); break;
      case 'product-subcategories': this.reloadProductSubcategories(); break;
      case 'orders': this.reloadOrders(); break;
      case 'user-subscriptions': this.reloadSubscriptions(); break;
      case 'assign-licenses': this.reloadAssignLicenses(); break;
      case 'career-submissions': this.reloadCareerSubmissions(); break;
      case 'business-requests': this.reloadCareerSubmissions(); break;
      default: break;
    }
  }

  prevPage(): void {
    if (this.tab() === 'dashboard' || this.tab() === 'page-content' || this.tab() === 'home-carousel') return;
    const tab = this.tab() as PaginatedTab;
    this.pageByTab.update((state) => ({ ...state, [tab]: Math.max(1, (state[tab] ?? 1) - 1) }));
  }

  nextPage(): void {
    if (this.tab() === 'dashboard' || this.tab() === 'page-content' || this.tab() === 'home-carousel') return;
    const tab = this.tab() as PaginatedTab;
    this.pageByTab.update((state) => ({ ...state, [tab]: Math.min(this.totalPages(), (state[tab] ?? 1) + 1) }));
  }

  addCurrent(): void {
    switch (this.tab()) {
      case 'users': this.addUser(); break;
      case 'products': this.addProduct(); break;
      case 'product-categories': this.addProductCategory(); break;
      case 'product-subcategories': this.addProductSubcategory(); break;
      case 'orders': this.addOrder(); break;
      case 'user-subscriptions': this.addSubscription(); break;
      case 'assign-licenses': this.addAssignLicense(); break;
      case 'career-submissions': this.addCareerSubmission(); break;
      case 'business-requests': this.addBusinessRequest(); break;
      default: break;
    }
  }

  toggleYearCalendar(): void {
    this.yearCalendarOpen.update((v) => !v);
  }

  shiftYearCalendar(delta: number): void {
    this.yearCalendarStart.update((v) => v + delta);
  }

  pickSalesYear(year: string): void {
    this.selectedSalesYear.set(year);
    this.yearCalendarOpen.set(false);
  }

  toggleStatsYearCalendar(): void {
    this.statsYearCalendarOpen.update((v) => !v);
  }

  shiftStatsYearCalendar(delta: number): void {
    this.statsYearCalendarStart.update((v) => v + delta);
  }

  pickStatsYear(year: string): void {
    this.selectedOrderStatsYear.set(year);
    this.statsYearCalendarOpen.set(false);
  }

  toggleOrderStatusYearCalendar(): void {
    this.orderStatusYearCalendarOpen.update((v) => !v);
  }

  shiftOrderStatusYearCalendar(delta: number): void {
    this.orderStatusYearCalendarStart.update((v) => v + delta);
  }

  pickOrderStatusYear(year: string): void {
    this.selectedOrderStatusYear.set(year);
    this.orderStatusYearCalendarOpen.set(false);
  }

  toggleOrderStatusUserPicker(): void {
    this.orderStatusUserPickerOpen.update((v) => !v);
  }

  pickOrderStatusUser(userId: string): void {
    this.selectedOrderStatusUserId.set(userId);
    this.orderStatusUserPickerOpen.set(false);
    this.orderStatusUserSearch.set('');
  }

  formatCurrency(amount: number): string {
    const safe = Number.isFinite(amount) ? amount : 0;
    return `₹${safe.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  }

  groupPlanMonths(item: Product): string {
    const values = item.productPlans
      .filter((plan) => plan.planType === 'Group')
      .map((plan) => plan.durationInMonths)
      .filter((value): value is number => Number(value) > 0);
    return values.length ? values.join(', ') : '-';
  }

  groupPlanPrices(item: Product): string {
    const values = item.productPlans
      .filter((plan) => plan.planType === 'Group')
      .map((plan) => plan.price)
      .filter((value): value is number => Number(value) > 0)
      .map((value) => this.formatCurrency(value));
    return values.length ? values.join(', ') : '-';
  }

  groupPlanLicenses(item: Product): string {
    const values = item.productPlans
      .filter((plan) => plan.planType === 'Group')
      .map((plan) => plan.noOfLicensesAssigned)
      .filter((value): value is number => Number(value) > 0);
    return values.length ? values.join(', ') : '-';
  }

  addUser(): void {
    void this.router.navigate(['/admin/users/new']);
  }

  editUser(user: ApiUser): void {
    void this.router.navigate(['/admin/users', user.id]);
  }

  viewUser(user: ApiUser): void {
    void this.router.navigate(['/admin/users', user.id, 'view']);
  }

  toggleMobileUserActions(user: ApiUser): void {
    this.expandedMobileUserId.update((id) => id === user.id ? null : user.id);
  }

  async deleteUser(user: ApiUser): Promise<void> {
    if (!await this.confirmDelete(`user "${user.fullName}"`)) return;
    this.api.deleteUser(user.id).subscribe({ next: () => this.reloadUsers() });
  }

  blockUser(user: ApiUser): void {
    this.selectedUserToBlock.set(user);
    this.blockReason.set('Account blocked by PristaTech admin.');
    this.blockUserError.set('');
  }

  closeBlockUserPopup(): void {
    if (this.blockUserSubmitting()) return;
    this.selectedUserToBlock.set(null);
    this.blockUserError.set('');
  }

  confirmBlockUser(): void {
    const user = this.selectedUserToBlock();
    if (!user || this.blockUserSubmitting()) return;

    this.blockUserSubmitting.set(true);
    this.blockUserError.set('');
    this.api.blockUser(user.id, this.blockReason()).subscribe({
      next: () => {
        this.blockUserSubmitting.set(false);
        this.selectedUserToBlock.set(null);
        this.reloadUsers();
      },
      error: () => {
        this.blockUserSubmitting.set(false);
        this.blockUserError.set(`Unable to block ${user.fullName}. Please try again.`);
      }
    });
  }

  unblockUser(user: ApiUser): void {
    if (!window.confirm(`Unblock user "${user.fullName}"?`)) return;
    this.api.unblockUser(user.id).subscribe({ next: () => this.reloadUsers() });
  }

  addProduct(): void {
    void this.router.navigate(['/admin/products/new']);
  }

  manageComboOffers(): void {
    void this.router.navigate(['/admin/combo-offers']);
  }

  editProduct(item: Product): void {
    void this.router.navigate(['/admin/products', item.productId]);
  }

  async deleteProduct(item: Product): Promise<void> {
    if (!await this.confirmDelete(`product "${item.title}"`)) return;
    this.api.deleteProduct(item.productId).subscribe({ next: () => this.reloadProducts() });
  }

  addProductCategory(): void {
    void this.router.navigate(['/admin/product-categories/new']);
  }

  editProductCategory(item: ProductCategory): void {
    void this.router.navigate(['/admin/product-categories', item.productCategoryId]);
  }

  async deleteProductCategory(item: ProductCategory): Promise<void> {
    if (!await this.confirmDelete(`product category "${item.title}"`)) return;
    this.api.deleteProductCategory(item.productCategoryId).subscribe({ next: () => this.reloadProductCategories() });
  }

  addProductSubcategory(): void {
    void this.router.navigate(['/admin/product-subcategories/new']);
  }

  editProductSubcategory(item: ProductSubcategory): void {
    void this.router.navigate(['/admin/product-subcategories', item.productSubcategoryId]);
  }

  async deleteProductSubcategory(item: ProductSubcategory): Promise<void> {
    if (!await this.confirmDelete(`product subcategory "${item.title}"`)) return;
    this.api.deleteProductSubcategory(item.productSubcategoryId).subscribe({ next: () => this.reloadProductSubcategories() });
  }

  addOrder(): void {
    void this.router.navigate(['/checkout']);
  }

  editOrder(item: Order): void {
    void this.router.navigate(['/orders', item.id], { queryParams: { from: 'admin', tab: 'orders' } });
  }

  async deleteOrder(item: Order): Promise<void> {
    if (!await this.confirmDelete(`order #${item.id}`)) return;
    this.api.deleteOrder(item.id).subscribe({ next: () => this.reloadOrders() });
  }

  addSubscription(): void {
    void this.router.navigate(['/account/license']);
  }

  editSubscription(item: Subscription): void {
    void this.router.navigate(['/account/license']);
  }

  async deleteSubscription(item: Subscription): Promise<void> {
    if (!await this.confirmDelete(`subscription #${item.subscriptionId}`)) return;
    this.subscriptions.update((rows) => rows.filter((x) => x.subscriptionId !== item.subscriptionId));
  }

  addAssignLicense(): void {
    void this.router.navigate(['/account/user/add']);
  }

  editAssignLicense(item: AssignLicenseItem): void {
    void this.router.navigate(['/account/user', item.assignLicenseId, 'edit']);
  }

  async deleteAssignLicense(item: AssignLicenseItem): Promise<void> {
    if (!await this.confirmDelete(`assigned license #${item.assignLicenseId}`)) return;
    this.api.deleteAssignLicense(item.assignLicenseId, item.groupId).subscribe({ next: () => this.reloadAssignLicenses() });
  }

  addCareerSubmission(): void {
    void this.router.navigate(['/career']);
  }

  editCareerSubmission(item: CareerSubmission): void {
    this.api.setCareerSubmissionRead(item.careerSubmissionId, !item.isRead).subscribe({ next: () => this.reloadCareerSubmissions() });
  }

  async deleteCareerSubmission(item: CareerSubmission): Promise<void> {
    if (!await this.confirmDelete(`career submission #${item.careerSubmissionId}`)) return;
    this.api.deleteCareerSubmission(item.careerSubmissionId).subscribe({ next: () => this.reloadCareerSubmissions() });
  }

  addBusinessRequest(): void {
    // Business requests are created via public business request form.
  }

  editBusinessRequest(item: CareerSubmission): void {
    this.api.setCareerSubmissionRead(item.careerSubmissionId, !item.isRead).subscribe({ next: () => this.reloadCareerSubmissions() });
  }

  viewBusinessRequest(item: CareerSubmission): void {
    this.selectedBusinessRequest.set(item.isRead ? item : { ...item, isRead: true });

    if (!item.isRead) {
      this.api.setCareerSubmissionRead(item.careerSubmissionId, true).subscribe({ next: () => this.reloadCareerSubmissions() });
    }
  }

  closeBusinessRequestPopup(): void {
    this.selectedBusinessRequest.set(null);
  }

  async deleteBusinessRequest(item: CareerSubmission): Promise<void> {
    if (!await this.confirmDelete(`business request #${item.careerSubmissionId}`)) return;
    this.api.deleteCareerSubmission(item.careerSubmissionId).subscribe({ next: () => this.reloadCareerSubmissions() });
  }

  private confirmDelete(target: string): Promise<boolean> {
    return this.confirm.confirm({
      title: 'Delete confirmation',
      message: `Are you sure you want to delete ${target}? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      destructive: true
    });
  }

  private reloadUsers(): void {
    this.api.getUsers().subscribe({
      next: (data) => {
        this.users.set(data);
        if (this.selectedOrderStatusUserId() !== 'all' && !this.orderStatusUserOptions().some((u) => u.id === this.selectedOrderStatusUserId())) {
          this.selectedOrderStatusUserId.set('all');
        }
        this.ensureValidPage('users');
      },
      error: () => this.users.set([])
    });
  }

  private reloadProducts(): void {
    this.api.getProducts(true).subscribe({ next: (data) => { this.products.set(data); this.ensureValidPage('products'); }, error: () => this.products.set([]) });
  }

  private reloadProductCategories(): void {
    this.api.getProductCategories(true).subscribe({ next: (data) => { this.productCategories.set(data); this.ensureValidPage('product-categories'); }, error: () => this.productCategories.set([]) });
  }

  private reloadProductSubcategories(): void {
    this.api.getProductSubcategories(undefined, true).subscribe({ next: (data) => { this.productSubcategories.set(data); this.ensureValidPage('product-subcategories'); }, error: () => this.productSubcategories.set([]) });
  }

  private reloadOrders(): void {
    this.api.getOrders().subscribe({
      next: (data) => {
        this.orders.set(data);
        const years = this.salesYearOptions();
        if (this.selectedOrderStatsYear() !== 'all' && years.length > 0 && !years.includes(this.selectedOrderStatsYear())) {
          this.selectedOrderStatsYear.set(years[0]);
        }
        this.ensureValidPage('orders');
      },
      error: () => this.orders.set([])
    });
  }

  private reloadSubscriptions(): void {
    this.api.getAssignableSubscriptions().subscribe({ next: (data) => { this.subscriptions.set(data); this.ensureValidPage('user-subscriptions'); }, error: () => this.subscriptions.set([]) });
  }

  private reloadAssignLicenses(): void {
    this.api.getAssignLicenses().subscribe({ next: (data) => { this.assignLicenses.set(data); this.ensureValidPage('assign-licenses'); }, error: () => this.assignLicenses.set([]) });
  }

  private reloadCareerSubmissions(): void {
    this.api.getCareerSubmissions().subscribe({ next: (data) => { this.careerSubmissions.set(data); this.ensureValidPage('career-submissions'); }, error: () => this.careerSubmissions.set([]) });
  }

  private slicePage<T>(rows: T[]): T[] {
    if (this.tab() === 'dashboard') return rows;
    const page = this.currentPage();
    const start = (page - 1) * this.pageSize;
    return rows.slice(start, start + this.pageSize);
  }

  private ensureValidPage(tab: PaginatedTab): void {
    const total = this.getRowCountForTab(tab);
    const maxPage = Math.max(1, Math.ceil(total / this.pageSize));
    this.pageByTab.update((state) => ({ ...state, [tab]: Math.min(state[tab] ?? 1, maxPage) }));
  }

  private formatDisplayDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  private getRowCountForTab(tab: PaginatedTab): number {
    switch (tab) {
      case 'users': return this.users().length;
      case 'products': return this.products().length;
      case 'product-categories': return this.productCategories().length;
      case 'product-subcategories': return this.productSubcategories().length;
      case 'orders': return this.orders().length;
      case 'user-subscriptions': return this.subscriptions().length;
      case 'assign-licenses': return this.assignLicenses().length;
      case 'career-submissions': return this.careerSubmissions().length;
      case 'business-requests': return this.businessRequests().length;
    }
  }
}


