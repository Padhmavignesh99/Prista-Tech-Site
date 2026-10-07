import { Routes } from '@angular/router';
import { HomePageComponent } from './pages/home.page';
import { LoginPageComponent } from './pages/login.page';
import { RegisterPageComponent } from './pages/register.page';
import { CartPageComponent } from './pages/cart.page';
import { ProfilePageComponent } from './pages/profile.page';
import { UserOrdersPageComponent } from './pages/user-orders.page';
import { AdminDashboardPageComponent } from './pages/admin-dashboard.page';
import { adminGuard } from './core/admin.guard';
import { CheckoutPageComponent } from './pages/checkout.page';
import { OrderDetailsPageComponent } from './pages/order-details.page';
import { TermsPageComponent } from './pages/terms.page';
import { ContactPageComponent } from './pages/contact.page';
import { CareerPageComponent } from './pages/career.page';
import { OrderSuccessPageComponent } from './pages/order-success-page.component';
import { AdminUserFormPageComponent } from './pages/admin-user-form.page';
import { AdminUserAddressesPageComponent } from './pages/admin-user-addresses.page';
import { AdminUserAddressFormPageComponent } from './pages/admin-user-address-form.page';
import { AdminProductFormPageComponent } from './pages/admin-product-form.page';
import { AdminComboOffersPageComponent } from './pages/admin-combo-offers.page';
import { AdminProductCategoryFormPageComponent } from './pages/admin-product-category-form.page';
import { AdminProductSubcategoryFormPageComponent } from './pages/admin-product-subcategory-form.page';
import { AdminUserViewPageComponent } from './pages/admin-user-view.page';
import { AdminSmallBannerPageComponent } from './pages/admin-small-banner.page';
import { ShippingAddressPageComponent } from './pages/shipping-address.page';
import { ProductsPageComponent } from './pages/products.page';
import { ProductViewPageComponent } from './pages/product-view.page';
import { ProductComparePageComponent } from './pages/product-compare.page';
import { ResetPasswordPageComponent } from './pages/reset-password.page';
import { WishlistPageComponent } from './pages/wishlist.page';
import { CategoriesPageComponent } from './pages/categories.page';
import { SiteContentPageComponent } from './pages/site-content.page';
import { SoftwarePageComponent } from './pages/software.page';
import { AccountPageComponent } from './pages/account.page';
import { AccountSecurityPageComponent } from './pages/account-security.page';
import { NotificationsPageComponent } from './pages/notifications.page';

export const routes: Routes = [
  { path: '', component: HomePageComponent },
  { path: 'categories', component: CategoriesPageComponent },
  { path: 'products', component: ProductsPageComponent },
  { path: 'products/compare', component: ProductComparePageComponent },
  { path: 'combo-offers/:id', loadComponent: () => import('./pages/combo-offer-detail.page').then((m) => m.ComboOfferDetailPageComponent) },
  { path: 'products/:id', component: ProductViewPageComponent },
  { path: 'solutions', component: SiteContentPageComponent, data: { section: 'solutions' } },
  { path: 'solutions/:slug/:track', loadComponent: () => import('./pages/site-content-detail.page').then((m) => m.SiteContentDetailPageComponent), data: { section: 'solutions' } },
  { path: 'solutions/:slug', component: SiteContentPageComponent, data: { section: 'solutions' } },
  { path: 'support', component: SiteContentPageComponent, data: { section: 'support' } },
  { path: 'support/:slug/:track', loadComponent: () => import('./pages/site-content-detail.page').then((m) => m.SiteContentDetailPageComponent), data: { section: 'support' } },
  { path: 'support/:slug', component: SiteContentPageComponent, data: { section: 'support' } },
  { path: 'technologies', component: SiteContentPageComponent, data: { section: 'technologies' } },
  { path: 'technologies/:slug/:track', loadComponent: () => import('./pages/site-content-detail.page').then((m) => m.SiteContentDetailPageComponent), data: { section: 'technologies' } },
  { path: 'technologies/:slug', component: SiteContentPageComponent, data: { section: 'technologies' } },
  { path: 'pages/:slug', loadComponent: () => import('./pages/cms-custom.page').then((m) => m.CmsCustomPageComponent) },
  { path: 'software', component: SoftwarePageComponent },
  { path: 'my-apps', loadComponent: () => import('./pages/my-apps.page').then((m) => m.MyAppsPageComponent) },
  { path: 'cart', component: CartPageComponent },
  { path: 'wishlist', component: WishlistPageComponent },
  { path: 'checkout', component: CheckoutPageComponent },
  { path: 'shipping-address', component: ShippingAddressPageComponent },
  { path: 'shipping-address/:id', component: ShippingAddressPageComponent },
  { path: 'login', component: LoginPageComponent },
  { path: 'qr-login', loadComponent: () => import('./pages/qr-login-approval.page').then((m) => m.QrLoginApprovalPageComponent) },
  { path: 'reset-password', component: ResetPasswordPageComponent },
  { path: 'register', component: RegisterPageComponent },
  { path: 'profile', component: ProfilePageComponent },
  { path: 'notifications', component: NotificationsPageComponent },
  { path: 'chat-brain', loadComponent: () => import('./pages/chat-brain.page').then((m) => m.ChatBrainPageComponent) },
  { path: 'chat-brain/:threadId', loadComponent: () => import('./pages/chat-brain.page').then((m) => m.ChatBrainPageComponent) },
  { path: 'chat', loadComponent: () => import('./pages/workspace-chat.page').then((m) => m.WorkspaceChatPageComponent) },
  { path: 'chat/brain', redirectTo: 'chat-brain', pathMatch: 'full' },
  { path: 'chat/brain/:threadId', redirectTo: 'chat-brain/:threadId', pathMatch: 'full' },
  { path: 'chat/conversation/:groupId/info', data: { mobileInfoPage: true }, loadComponent: () => import('./pages/workspace-chat.page').then((m) => m.WorkspaceChatPageComponent) },
  { path: 'chat/conversation/:groupId', loadComponent: () => import('./pages/workspace-chat.page').then((m) => m.WorkspaceChatPageComponent) },
  { path: 'chat/settings', loadComponent: () => import('./pages/workspace-chat-settings.page').then((m) => m.WorkspaceChatSettingsPageComponent) },
  { path: 'chat/settings/:section', loadComponent: () => import('./pages/workspace-chat-settings.page').then((m) => m.WorkspaceChatSettingsPageComponent) },
  { path: 'account', component: AccountPageComponent },
  { path: 'account/security', component: AccountSecurityPageComponent },
  {
    path: 'account/license',
    loadComponent: () => import('./pages/account-licenses-redesign.page').then((m) => m.AccountLicensesRedesignPageComponent)
  },
  {
    path: 'account/location',
    loadComponent: () => import('./pages/account-sites.page').then((m) => m.AccountSitesPageComponent)
  },
  {
    path: 'account/location/add',
    loadComponent: () => import('./pages/account-site-form.page').then((m) => m.AccountSiteFormPageComponent)
  },
  {
    path: 'account/location/:siteId/edit',
    loadComponent: () => import('./pages/account-site-form.page').then((m) => m.AccountSiteFormPageComponent)
  },
  {
    path: 'account/department',
    loadComponent: () => import('./pages/account-departments.page').then((m) => m.AccountDepartmentsPageComponent)
  },
  {
    path: 'account/department/add',
    loadComponent: () => import('./pages/account-department-form.page').then((m) => m.AccountDepartmentFormPageComponent)
  },
  {
    path: 'account/department/:departmentId/edit',
    loadComponent: () => import('./pages/account-department-form.page').then((m) => m.AccountDepartmentFormPageComponent)
  },
  {
    path: 'account/designation',
    loadComponent: () => import('./pages/account-designations.page').then((m) => m.AccountDesignationsPageComponent)
  },
  {
    path: 'account/designation/add',
    loadComponent: () => import('./pages/account-designation-form.page').then((m) => m.AccountDesignationFormPageComponent)
  },
  {
    path: 'account/designation/:designationId/edit',
    loadComponent: () => import('./pages/account-designation-form.page').then((m) => m.AccountDesignationFormPageComponent)
  },
  {
    path: 'account/employee',
    loadComponent: () => import('./pages/account-employees.page').then((m) => m.AccountEmployeesPageComponent)
  },
  {
    path: 'account/groups',
    loadComponent: () => import('./pages/account-groups.page').then((m) => m.AccountGroupsPageComponent)
  },
  {
    path: 'account/groups/create',
    loadComponent: () => import('./pages/account-group-create.page').then((m) => m.AccountGroupCreatePageComponent)
  },
  {
    path: 'account/groups/add-member',
    loadComponent: () => import('./pages/account-group-add-member.page').then((m) => m.AccountGroupAddMemberPageComponent)
  },
  {
    path: 'account/groups/assign-license',
    loadComponent: () => import('./pages/account-assign-group-license.page').then((m) => m.AccountAssignGroupLicensePageComponent)
  },
  {
    path: 'account/groups/:groupId/add-member',
    loadComponent: () => import('./pages/account-group-add-member.page').then((m) => m.AccountGroupAddMemberPageComponent)
  },
  {
    path: 'account/employee/add',
    loadComponent: () => import('./pages/account-employee-form.page').then((m) => m.AccountEmployeeFormPageComponent)
  },
  {
    path: 'account/employee/:employeeId/edit',
    loadComponent: () => import('./pages/account-employee-form.page').then((m) => m.AccountEmployeeFormPageComponent)
  },
  {
    path: 'account/user',
    loadComponent: () => import('./pages/account-assign-licenses.page').then((m) => m.AccountAssignLicensesPageComponent)
  },
  {
    path: 'account/user/add',
    loadComponent: () => import('./pages/account-assign-license-form.page').then((m) => m.AccountAssignLicenseFormPageComponent)
  },
  {
    path: 'account/user/:assignLicenseId/edit',
    loadComponent: () => import('./pages/account-assign-license-form.page').then((m) => m.AccountAssignLicenseFormPageComponent)
  },
  {
    path: 'account/address',
    loadComponent: () => import('./pages/account-addresses.page').then((m) => m.AccountAddressesPageComponent)
  },
  { path: 'my-orders', component: UserOrdersPageComponent },
  { path: 'terms', component: TermsPageComponent },
  { path: 'contact', component: ContactPageComponent },
  { path: 'career', component: CareerPageComponent },
  { path: 'blog', loadComponent: () => import('./pages/blog.page').then((m) => m.BlogPageComponent) },
  { path: 'blog/:slug', loadComponent: () => import('./pages/blog-detail.page').then((m) => m.BlogDetailPageComponent) },
  { path: 'resource-detail', loadComponent: () => import('./pages/page-content-detail.page').then((m) => m.PageContentDetailPageComponent) },
  { path: 'latest-news', loadComponent: () => import('./pages/latest-news.page').then((m) => m.LatestNewsPageComponent) },
  { path: 'orders/:id', component: OrderDetailsPageComponent },
  { path: 'order-success', component: OrderSuccessPageComponent },
  { path: 'admin/login', redirectTo: 'login' },
  { path: 'admin/users/new', component: AdminUserFormPageComponent, canActivate: [adminGuard] },
  { path: 'admin/users/new/addresses', component: AdminUserAddressesPageComponent, canActivate: [adminGuard] },
  { path: 'admin/users/:id/view', component: AdminUserViewPageComponent, canActivate: [adminGuard] },
  { path: 'admin/users/:id/addresses/add', component: AdminUserAddressFormPageComponent, canActivate: [adminGuard] },
  { path: 'admin/users/:id/addresses/:addressId/edit', component: AdminUserAddressFormPageComponent, canActivate: [adminGuard] },
  { path: 'admin/users/:id/addresses', component: AdminUserAddressesPageComponent, canActivate: [adminGuard] },
  { path: 'admin/users/:id', component: AdminUserFormPageComponent, canActivate: [adminGuard] },
  { path: 'admin/products/new', component: AdminProductFormPageComponent, canActivate: [adminGuard] },
  { path: 'admin/combo-offers', component: AdminComboOffersPageComponent, canActivate: [adminGuard] },
  { path: 'admin/products/:id', component: AdminProductFormPageComponent, canActivate: [adminGuard] },
  { path: 'admin/product-categories/new', component: AdminProductCategoryFormPageComponent, canActivate: [adminGuard] },
  { path: 'admin/product-categories/:id', component: AdminProductCategoryFormPageComponent, canActivate: [adminGuard] },
  { path: 'admin/product-subcategories/new', component: AdminProductSubcategoryFormPageComponent, canActivate: [adminGuard] },
  { path: 'admin/product-subcategories/:id', component: AdminProductSubcategoryFormPageComponent, canActivate: [adminGuard] },
  { path: 'admin/home-ads/small-banner/:id', component: AdminSmallBannerPageComponent, canActivate: [adminGuard] },
  { path: 'admin', component: AdminDashboardPageComponent, canActivate: [adminGuard], canDeactivate: [(component: AdminDashboardPageComponent) => component.canDeactivate()] },
  { path: '**', redirectTo: '' }
];
