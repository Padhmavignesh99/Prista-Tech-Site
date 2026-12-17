import { Routes } from '@angular/router';
import { HomePageComponent } from './pages/home.page';
import type { AdminDashboardPageComponent } from './pages/admin-dashboard.page';
import { adminGuard } from './core/admin.guard';

export const routes: Routes = [
  { path: '', component: HomePageComponent },
  { path: 'categories', loadComponent: () => import('./pages/categories.page').then((m) => m.CategoriesPageComponent) },
  { path: 'products', loadComponent: () => import('./pages/products.page').then((m) => m.ProductsPageComponent) },
  { path: 'products/compare', loadComponent: () => import('./pages/product-compare.page').then((m) => m.ProductComparePageComponent) },
  { path: 'combo-offers/:id', loadComponent: () => import('./pages/combo-offer-detail.page').then((m) => m.ComboOfferDetailPageComponent) },
  { path: 'products/:id', loadComponent: () => import('./pages/product-view.page').then((m) => m.ProductViewPageComponent) },
  { path: 'solutions', loadComponent: () => import('./pages/site-content.page').then((m) => m.SiteContentPageComponent), data: { section: 'solutions' } },
  { path: 'solutions/:slug/:track', loadComponent: () => import('./pages/site-content-detail.page').then((m) => m.SiteContentDetailPageComponent), data: { section: 'solutions' } },
  { path: 'solutions/:slug', loadComponent: () => import('./pages/site-content.page').then((m) => m.SiteContentPageComponent), data: { section: 'solutions' } },
  { path: 'support', loadComponent: () => import('./pages/site-content.page').then((m) => m.SiteContentPageComponent), data: { section: 'support' } },
  { path: 'support/:slug/:track', loadComponent: () => import('./pages/site-content-detail.page').then((m) => m.SiteContentDetailPageComponent), data: { section: 'support' } },
  { path: 'support/:slug', loadComponent: () => import('./pages/site-content.page').then((m) => m.SiteContentPageComponent), data: { section: 'support' } },
  { path: 'technologies', loadComponent: () => import('./pages/site-content.page').then((m) => m.SiteContentPageComponent), data: { section: 'technologies' } },
  { path: 'technologies/:slug/:track', loadComponent: () => import('./pages/site-content-detail.page').then((m) => m.SiteContentDetailPageComponent), data: { section: 'technologies' } },
  { path: 'technologies/:slug', loadComponent: () => import('./pages/site-content.page').then((m) => m.SiteContentPageComponent), data: { section: 'technologies' } },
  { path: 'pages/:slug', loadComponent: () => import('./pages/cms-custom.page').then((m) => m.CmsCustomPageComponent) },
  { path: 'software', loadComponent: () => import('./pages/software.page').then((m) => m.SoftwarePageComponent) },
  { path: 'my-apps', loadComponent: () => import('./pages/my-apps.page').then((m) => m.MyAppsPageComponent) },
  { path: 'cart', loadComponent: () => import('./pages/cart.page').then((m) => m.CartPageComponent) },
  { path: 'wishlist', loadComponent: () => import('./pages/wishlist.page').then((m) => m.WishlistPageComponent) },
  { path: 'checkout', loadComponent: () => import('./pages/checkout.page').then((m) => m.CheckoutPageComponent) },
  { path: 'shipping-address', loadComponent: () => import('./pages/shipping-address.page').then((m) => m.ShippingAddressPageComponent) },
  { path: 'shipping-address/:id', loadComponent: () => import('./pages/shipping-address.page').then((m) => m.ShippingAddressPageComponent) },
  { path: 'login', loadComponent: () => import('./pages/login.page').then((m) => m.LoginPageComponent) },
  { path: 'sso/authorize', loadComponent: () => import('./pages/sso-authorize.page').then(m => m.SsoAuthorizePage) },
  { path: 'qr-login', loadComponent: () => import('./pages/qr-login-approval.page').then((m) => m.QrLoginApprovalPageComponent) },
  { path: 'reset-password', loadComponent: () => import('./pages/reset-password.page').then((m) => m.ResetPasswordPageComponent) },
  { path: 'register', loadComponent: () => import('./pages/register.page').then((m) => m.RegisterPageComponent) },
  { path: 'profile', loadComponent: () => import('./pages/profile.page').then((m) => m.ProfilePageComponent) },
  { path: 'notifications', loadComponent: () => import('./pages/notifications.page').then((m) => m.NotificationsPageComponent) },
  { path: 'chat-brain', loadComponent: () => import('./pages/chat-brain.page').then((m) => m.ChatBrainPageComponent) },
  { path: 'software-connections/:id', loadComponent: () => import('./pages/software-connection.page').then(m => m.SoftwareConnectionPage) },
  { path: 'chat-brain/:threadId', redirectTo: 'chat-brain', pathMatch: 'full' },
  { path: 'chat', loadComponent: () => import('./pages/workspace-chat.page').then((m) => m.WorkspaceChatPageComponent) },
  { path: 'chat/brain', redirectTo: 'chat-brain', pathMatch: 'full' },
  { path: 'chat/brain/:threadId', redirectTo: 'chat-brain/:threadId', pathMatch: 'full' },
  { path: 'chat/conversation/:groupId/info', data: { mobileInfoPage: true }, loadComponent: () => import('./pages/workspace-chat.page').then((m) => m.WorkspaceChatPageComponent) },
  { path: 'chat/conversation/:groupId', loadComponent: () => import('./pages/workspace-chat.page').then((m) => m.WorkspaceChatPageComponent) },
  { path: 'chat/settings', loadComponent: () => import('./pages/workspace-chat-settings.page').then((m) => m.WorkspaceChatSettingsPageComponent) },
  { path: 'chat/settings/:section', loadComponent: () => import('./pages/workspace-chat-settings.page').then((m) => m.WorkspaceChatSettingsPageComponent) },
  { path: 'account', loadComponent: () => import('./pages/account.page').then((m) => m.AccountPageComponent) },
  { path: 'account/security', loadComponent: () => import('./pages/account-security.page').then((m) => m.AccountSecurityPageComponent) },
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
  { path: 'my-orders', loadComponent: () => import('./pages/user-orders.page').then((m) => m.UserOrdersPageComponent) },
  { path: 'terms', loadComponent: () => import('./pages/terms.page').then((m) => m.TermsPageComponent) },
  { path: 'contact', loadComponent: () => import('./pages/contact.page').then((m) => m.ContactPageComponent) },
  { path: 'career', loadComponent: () => import('./pages/career.page').then((m) => m.CareerPageComponent) },
  { path: 'blog', loadComponent: () => import('./pages/blog.page').then((m) => m.BlogPageComponent) },
  { path: 'blog/:slug', loadComponent: () => import('./pages/blog-detail.page').then((m) => m.BlogDetailPageComponent) },
  { path: 'resource-detail', loadComponent: () => import('./pages/page-content-detail.page').then((m) => m.PageContentDetailPageComponent) },
  { path: 'latest-news', loadComponent: () => import('./pages/latest-news.page').then((m) => m.LatestNewsPageComponent) },
  { path: 'orders/:id', loadComponent: () => import('./pages/order-details.page').then((m) => m.OrderDetailsPageComponent) },
  { path: 'order-success', loadComponent: () => import('./pages/order-success-page.component').then((m) => m.OrderSuccessPageComponent) },
  { path: 'admin/login', redirectTo: 'login' },
  { path: 'admin/users/new', loadComponent: () => import('./pages/admin-user-form.page').then((m) => m.AdminUserFormPageComponent), canActivate: [adminGuard] },
  { path: 'admin/users/new/addresses', loadComponent: () => import('./pages/admin-user-addresses.page').then((m) => m.AdminUserAddressesPageComponent), canActivate: [adminGuard] },
  { path: 'admin/users/:id/view', loadComponent: () => import('./pages/admin-user-view.page').then((m) => m.AdminUserViewPageComponent), canActivate: [adminGuard] },
  { path: 'admin/users/:id/addresses/add', loadComponent: () => import('./pages/admin-user-address-form.page').then((m) => m.AdminUserAddressFormPageComponent), canActivate: [adminGuard] },
  { path: 'admin/users/:id/addresses/:addressId/edit', loadComponent: () => import('./pages/admin-user-address-form.page').then((m) => m.AdminUserAddressFormPageComponent), canActivate: [adminGuard] },
  { path: 'admin/users/:id/addresses', loadComponent: () => import('./pages/admin-user-addresses.page').then((m) => m.AdminUserAddressesPageComponent), canActivate: [adminGuard] },
  { path: 'admin/users/:id', loadComponent: () => import('./pages/admin-user-form.page').then((m) => m.AdminUserFormPageComponent), canActivate: [adminGuard] },
  { path: 'admin/products/new', loadComponent: () => import('./pages/admin-product-form.page').then((m) => m.AdminProductFormPageComponent), canActivate: [adminGuard] },
  { path: 'admin/combo-offers', loadComponent: () => import('./pages/admin-combo-offers.page').then((m) => m.AdminComboOffersPageComponent), canActivate: [adminGuard] },
  { path: 'admin/products/:id', loadComponent: () => import('./pages/admin-product-form.page').then((m) => m.AdminProductFormPageComponent), canActivate: [adminGuard] },
  { path: 'admin/product-categories/new', loadComponent: () => import('./pages/admin-product-category-form.page').then((m) => m.AdminProductCategoryFormPageComponent), canActivate: [adminGuard] },
  { path: 'admin/product-categories/:id', loadComponent: () => import('./pages/admin-product-category-form.page').then((m) => m.AdminProductCategoryFormPageComponent), canActivate: [adminGuard] },
  { path: 'admin/product-subcategories/new', loadComponent: () => import('./pages/admin-product-subcategory-form.page').then((m) => m.AdminProductSubcategoryFormPageComponent), canActivate: [adminGuard] },
  { path: 'admin/product-subcategories/:id', loadComponent: () => import('./pages/admin-product-subcategory-form.page').then((m) => m.AdminProductSubcategoryFormPageComponent), canActivate: [adminGuard] },
  { path: 'admin/home-ads/small-banner/:id', loadComponent: () => import('./pages/admin-small-banner.page').then((m) => m.AdminSmallBannerPageComponent), canActivate: [adminGuard] },
  { path: 'admin', loadComponent: () => import('./pages/admin-dashboard.page').then((m) => m.AdminDashboardPageComponent), canActivate: [adminGuard], canDeactivate: [(component: AdminDashboardPageComponent) => component.canDeactivate()] },
  { path: '**', redirectTo: '' }
];
