import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, ElementRef, HostListener, Inject, OnDestroy, PLATFORM_ID, ViewChild, effect, signal } from '@angular/core';
 
import { NavigationEnd, NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApiService } from './core/api.service';
import { AuthService } from './core/auth.service';
import { CmsNavigationItem, GroupItem, Product, ProductCategory, SiteContentSectionKey, SiteMenuSection, Subscription as UserSubscription } from './core/models';
import { DEFAULT_SITE_NAVIGATION } from './core/site-content.defaults';
import { ToastComponent } from './shared/toast.component';
import { ConfirmDialogComponent } from './shared/confirm-dialog.component';
import { appConfigValues } from './core/config';
import { CartService } from './core/cart.service';
import { AppNotification, NotificationsService } from './core/notifications.service';
import { AccountContextService } from './core/account-context.service';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { NativePushService } from './core/native-push.service';
import { CmsRegionHostComponent } from './shared/cms-region-host.component';
import { ComboOfferBannerComponent } from './shared/combo-offer-banner.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ToastComponent, ConfirmDialogComponent, CmsRegionHostComponent, ComboOfferBannerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnDestroy {
  readonly title = appConfigValues.appName;
  readonly currentYear = new Date().getFullYear();
  readonly footerProducts = signal<Product[]>([]);
  readonly productCategories = signal<ProductCategory[]>([]);
  readonly softwareCategories = signal<ProductCategory[]>([]);
  readonly siteNavigation = signal<SiteMenuSection[]>(DEFAULT_SITE_NAVIGATION);
  readonly cmsNavigation = signal<CmsNavigationItem[]>([]);
  readonly cmsNavigationReady = signal(false);
  readonly profileGroups = signal<GroupItem[]>([]);
  readonly whatsappNumber = '919000000000';
  readonly firstMessageTemplate =
    'Hi PristaTech,'
    + '\n\nCould you please share the product catalogue, price list, and ordering details?'
    + '\n\nThanks,';
  readonly whatsappHref = `https://wa.me/${this.whatsappNumber}?text=${encodeURIComponent(this.firstMessageTemplate)}`;
  readonly supportEmail = 'support@pristatech.com';
  readonly supportEmailSubject = 'PristaTech - Product catalogue request';
  readonly supportEmailHref =
    `mailto:${this.supportEmail}?subject=${encodeURIComponent(this.supportEmailSubject)}&body=${encodeURIComponent(this.firstMessageTemplate)}`;
  readonly gmailComposeHref =
    `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(this.supportEmail)}`
    + `&su=${encodeURIComponent(this.supportEmailSubject)}`
    + `&body=${encodeURIComponent(this.firstMessageTemplate)}`;

  get brandRoute(): string {
    return this.accountContext.isGroupAccount() ? '/account/groups' : '/';
  }
  menuOpen = false;
  profileFlyoutOpen: 'groups' | null = null;
  notificationOpen = false;
  mobileMenuOpen = false;
  mobileDrawerView: 'root' | 'products' | 'solutions' | 'support' | 'technologies' = 'root';
  productsNavAnimating = false;
  productViewAnimating = false;
  productMegaOpen = false;
  softwareMegaOpen = false;
  solutionsMegaOpen = false;
  technologiesMegaOpen = false;
  supportMegaOpen = false;
  headerHidden = false;
  private lastScrollY = 0;
  private accountScrollResetTimer: number | null = null;
  private accountScrollResetStopTimer: number | null = null;
  private mobileFontScaleTimer: number | null = null;
  private readonly routerEventsSub: Subscription;
  private footerProductsSub: Subscription | null = null;
  private productCategoriesSub: Subscription | null = null;
  private navProductsFallbackSub: Subscription | null = null;
  private mySubscriptionsSub: Subscription | null = null;
  private profileGroupsSub: Subscription | null = null;
  private siteNavigationSub: Subscription | null = null;
  private cmsNavigationSub: Subscription | null = null;
  private nativeUrlListener: PluginListenerHandle | null = null;
  private nativeNotificationListener: PluginListenerHandle | null = null;
  private readonly cmsNavigationRefreshHandler = () => this.loadCmsNavigation();
  readonly hasPaidSoftwareSubscription = signal(false);
  private readonly syncSubscriptionState = effect(() => {
    const isAuthenticated = this.auth.isAuthenticated();
    this.mySubscriptionsSub?.unsubscribe();
    this.mySubscriptionsSub = null;

    if (!isAuthenticated) {
      this.hasPaidSoftwareSubscription.set(false);
      return;
    }

    this.mySubscriptionsSub = this.api.getMySubscriptions(true).subscribe({
      next: (items) => this.hasPaidSoftwareSubscription.set(this.containsActivePaidSubscription(items ?? [])),
      error: () => this.hasPaidSoftwareSubscription.set(false)
    });
  });
  @ViewChild('menuTrigger') menuTrigger?: ElementRef<HTMLElement>;
  @ViewChild('menuPopover') menuPopover?: ElementRef<HTMLElement>;
  @ViewChild('notificationTrigger') notificationTrigger?: ElementRef<HTMLElement>;
  @ViewChild('notificationPopover') notificationPopover?: ElementRef<HTMLElement>;

  constructor(
    private readonly api: ApiService,
    readonly auth: AuthService,
    readonly accountContext: AccountContextService,
    readonly cart: CartService,
    readonly notifications: NotificationsService,
    readonly nativePush: NativePushService,
    private readonly router: Router,
    @Inject(DOCUMENT) private readonly document: Document,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    if (typeof window !== 'undefined' && window.history.scrollRestoration) {
      window.history.scrollRestoration = 'manual';
    }

    this.routerEventsSub = this.router.events.subscribe((event) => {
      if (!(event instanceof NavigationStart)) {
        if (event instanceof NavigationEnd) {
          this.updateBodyClasses();
          this.scheduleMobileFontScaleRefresh();
          this.startAccountMenuScrollReset(event.urlAfterRedirects || event.url);
        }
        return;
      }

      this.startAccountMenuScrollReset(event.url);
      this.closeMenu();
      this.closeNotifications();
      this.closeMobileMenu();
      this.closeAllMegas();
      this.productViewAnimating = /^\/products\/[^/]+$/.test(event.url);
    });

    if (isPlatformBrowser(platformId)) {
    this.footerProductsSub = this.api.getProducts().subscribe({
      next: (products) => {
        this.footerProducts.set(products.slice(0, 4));
      },
      error: () => {
        this.footerProducts.set([]);
      }
    });

    this.productCategoriesSub = this.api.getProductCategories(true).subscribe({
      next: (categories) => {
        this.applyNavCategories(categories);
        if (this.productCategories().length === 0 && this.softwareCategories().length === 0) {
          this.loadNavCategoriesFromProducts();
        }
      },
      error: () => {
        this.loadNavCategoriesFromProducts();
      }
    });

    this.siteNavigationSub = this.api.getSiteNavigation().subscribe({
      next: (sections) => this.siteNavigation.set(sections?.length ? sections : DEFAULT_SITE_NAVIGATION),
      error: () => this.siteNavigation.set(DEFAULT_SITE_NAVIGATION)
    });
    this.loadCmsNavigation();
    } else {
      // The server-rendered route owns its page data. Header/footer catalogue
      // refreshes are browser-only so they cannot hold SSR stabilization open.
      this.cmsNavigationReady.set(true);
    }

    this.updateBodyClasses();
    this.applyMobileFontScale();
    if (this.auth.isAuthenticated()) {
      this.auth.validateSession().subscribe({ error: () => {} });
    }
    if (typeof window !== 'undefined') {
      this.lastScrollY = window.scrollY;
      window.addEventListener('cms-navigation-updated', this.cmsNavigationRefreshHandler);
    }
    if (isPlatformBrowser(platformId)) {
      void this.initializeNativeDeepLinks();
    }
  }

  logout(): void {
    this.menuOpen = false;
    this.accountContext.clearGroup();
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }

  toggleMenu(): void {
    this.closeMobileMenu();
    this.closeNotifications();
    this.closeAllMegas();
    if (this.menuOpen) {
      this.closeMenu();
      return;
    }

    this.profileFlyoutOpen = null;
    this.menuOpen = true;
    if (this.menuOpen) {
      this.loadProfileGroups();
    }
  }

  closeMenu(): void {
    this.menuOpen = false;
    this.profileFlyoutOpen = null;
  }

  openProfileFlyout(panel: 'groups'): void {
    this.profileFlyoutOpen = panel;
  }

  closeProfileFlyout(): void {
    this.profileFlyoutOpen = null;
  }

  toggleNotifications(): void {
    this.closeMobileMenu();
    this.closeMenu();
    this.closeAllMegas();
    this.notificationOpen = !this.notificationOpen;
    if (this.notificationOpen) {
      this.notifications.markDisplayedUnreadAsRead();
    }
  }

  closeNotifications(): void {
    this.notificationOpen = false;
  }

  private startAccountMenuScrollReset(url: string): void {
    if (!this.isAccountMenuUrl(url) || typeof window === 'undefined') {
      this.stopAccountMenuScrollReset();
      return;
    }

    this.stopAccountMenuScrollReset();
    this.resetAccountMenuScroll();

    window.requestAnimationFrame(() => this.resetAccountMenuScroll());
    window.setTimeout(() => this.resetAccountMenuScroll(), 0);
    window.setTimeout(() => this.resetAccountMenuScroll(), 75);
    window.setTimeout(() => this.resetAccountMenuScroll(), 200);

    this.accountScrollResetTimer = window.setInterval(() => this.resetAccountMenuScroll(), 80);
    this.accountScrollResetStopTimer = window.setTimeout(() => this.stopAccountMenuScrollReset(), 1200);
  }

  private resetAccountMenuScroll(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const root = this.document.documentElement;
    const body = this.document.body;
    const scrollingElement = this.document.scrollingElement;
    const contentShell = this.document.querySelector('.content-shell') as HTMLElement | null;
    const pageContainer = this.document.querySelector('.page-container') as HTMLElement | null;

    window.scrollTo(0, 0);
    root.scrollTop = 0;
    body.scrollTop = 0;
    scrollingElement?.scrollTo(0, 0);
    contentShell?.scrollTo(0, 0);
    pageContainer?.scrollTo(0, 0);
    this.headerHidden = false;
    this.lastScrollY = 0;
  }

  private stopAccountMenuScrollReset(): void {
    if (this.accountScrollResetTimer) {
      window.clearInterval(this.accountScrollResetTimer);
      this.accountScrollResetTimer = null;
    }
    if (this.accountScrollResetStopTimer) {
      window.clearTimeout(this.accountScrollResetStopTimer);
      this.accountScrollResetStopTimer = null;
    }
  }

  private isAccountMenuUrl(url: string): boolean {
    const path = url.split('?')[0]?.split('#')[0] ?? url;
    return path === '/account' ||
      path.startsWith('/account/') ||
      path === '/my-orders' ||
      path === '/my-apps' ||
      path === '/wishlist' ||
      path === '/notifications';
  }

  openNotification(itemId: number, actionUrl?: string): void {
    this.notifications.markRead(itemId);
    this.closeNotifications();
    if (actionUrl) {
      void this.router.navigateByUrl(actionUrl);
    }
  }

  acceptGroupInviteNotification(item: AppNotification): void {
    this.notifications.acceptGroupInvite(item);
  }

  deleteGroupInviteNotification(item: AppNotification): void {
    this.notifications.deleteGroupInvite(item);
  }

  inviteInitials(item: AppNotification): string {
    const name = (item.groupName || item.title || 'Group').trim();
    const parts = name.split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? 'G';
    const second = parts.length > 1 ? parts[1]?.[0] : parts[0]?.[1];
    return `${first}${second ?? ''}`.toUpperCase();
  }

  openNotificationsPage(): void {
    this.closeNotifications();
    void this.router.navigateByUrl('/notifications');
  }

  userInitial(): string {
    const name = (this.auth.currentUser() || '').trim();
    return (name[0] || 'U').toUpperCase();
  }

  activeAccountImage(): string {
    const group = this.accountContext.selectedGroup();
    if (group?.groupPhotoDataUrl) {
      return group.groupPhotoDataUrl;
    }
    return this.auth.currentUserImage();
  }

  activeAccountName(): string {
    return this.accountContext.selectedGroup()?.name || this.auth.currentUser() || 'User';
  }

  activeAccountSubtitle(): string {
    return this.accountContext.isGroupAccount() ? 'Group account' : this.userSubtitle();
  }

  activeAccountInitial(): string {
    const group = this.accountContext.selectedGroup();
    return group ? this.initialsFromName(group.name) : this.userInitial();
  }

  selectPersonalAccount(): void {
    this.accountContext.clearGroup();
    this.closeMenu();
    void this.router.navigateByUrl('/my-apps');
  }

  selectGroupAccount(group: GroupItem): void {
    this.accountContext.selectGroup(group);
    this.closeMenu();
    void this.router.navigateByUrl('/my-apps');
  }

  userSubtitle(): string {
    const fallback = 'Signed in account';
    const fromAuth = (this.auth.currentUserEmail?.() || '').trim();
    if (fromAuth) return fromAuth;
    const name = (this.auth.currentUser() || '').trim();
    return name.includes('@') ? name : fallback;
  }

  initialsFromName(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? 'G';
    const second = parts.length > 1 ? parts[1]?.[0] : parts[0]?.[1];
    return `${first}${second ?? ''}`.toUpperCase();
  }

  toggleMobileMenu(): void {
    this.closeMenu();
    this.closeNotifications();
    this.mobileMenuOpen = !this.mobileMenuOpen;
    if (this.mobileMenuOpen) {
      this.mobileDrawerView = 'root';
    }
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen = false;
    this.mobileDrawerView = 'root';
  }

  openMobileDrawerSection(section: 'products' | 'solutions' | 'support' | 'technologies'): void {
    this.mobileDrawerView = section;
  }

  backToMobileRoot(): void {
    this.mobileDrawerView = 'root';
  }

  onProductsHeaderClick(): void {
    this.productsNavAnimating = true;
    this.closeMenu();
    this.closeAllMegas();
    void this.router.navigate(['/categories'], { queryParams: { type: 'product' } });
  }

  onSoftwareHeaderClick(): void {
    this.productsNavAnimating = true;
    this.closeMenu();
    this.closeAllMegas();
    void this.router.navigate(['/software']);
  }

  openProductMega(): void {
    this.closeMenu();
    this.closeNotifications();
    this.closeAllMegas();
    this.productMegaOpen = true;
  }

  toggleProductMega(): void {
    if (this.productMegaOpen) {
      this.closeProductMega();
      return;
    }
    this.openProductMega();
  }

  closeProductMega(): void {
    this.productMegaOpen = false;
  }

  openSoftwareMega(): void {
    this.closeMenu();
    this.closeNotifications();
    this.closeAllMegas();
    this.softwareMegaOpen = true;
  }

  toggleSoftwareMega(): void {
    if (this.softwareMegaOpen) {
      this.closeSoftwareMega();
      return;
    }
    this.openSoftwareMega();
  }

  closeSoftwareMega(): void {
    this.softwareMegaOpen = false;
  }

  openSolutionsMega(): void {
    this.closeMenu();
    this.closeNotifications();
    this.closeAllMegas();
    this.solutionsMegaOpen = true;
  }

  toggleSolutionsMega(): void {
    if (this.solutionsMegaOpen) {
      this.closeSolutionsMega();
      return;
    }
    this.openSolutionsMega();
  }

  closeSolutionsMega(): void {
    this.solutionsMegaOpen = false;
  }

  openTechnologiesMega(): void {
    this.closeMenu();
    this.closeNotifications();
    this.closeAllMegas();
    this.technologiesMegaOpen = true;
  }

  toggleTechnologiesMega(): void {
    if (this.technologiesMegaOpen) {
      this.closeTechnologiesMega();
      return;
    }
    this.openTechnologiesMega();
  }

  closeTechnologiesMega(): void {
    this.technologiesMegaOpen = false;
  }

  openSupportMega(): void {
    this.closeMenu();
    this.closeNotifications();
    this.closeAllMegas();
    this.supportMegaOpen = true;
  }

  toggleSupportMega(): void {
    if (this.supportMegaOpen) {
      this.closeSupportMega();
      return;
    }
    this.openSupportMega();
  }

  closeSupportMega(): void {
    this.supportMegaOpen = false;
  }

  onProductsTransitionDone(): void {
    this.productsNavAnimating = false;
    this.productViewAnimating = false;
  }

  get hideChromeLayout(): boolean {
    return this.isAuthRoute || this.isChatRoute || this.isChatBrainRoute || (this.isWorkspaceRoute && !this.isGroupOverviewRoute && !this.isGroupCreateRoute);
  }

  get isBlogRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/blog';
  }

  get isAuthRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/login' || path === '/register' || path === '/reset-password' || path === '/qr-login';
  }

  get isChatRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/chat' || path.startsWith('/chat/');
  }

  get isChatBrainRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/chat-brain' || path.startsWith('/chat-brain/');
  }

  get isWorkspaceRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/account/groups' || path.startsWith('/account/groups/');
  }

  get isGroupOverviewRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/account/groups';
  }

  get isGroupCreateRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/account/groups/create';
  }

  get isHomeRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/' || path === '';
  }

  /**
   * Pages with a contextual offer surface keep their local placement. Every
   * other page that uses the standard site chrome gets the shared offer
   * section near the end of its content.
   */
  get showShellOfferBanner(): boolean {
    if (this.hideChromeLayout) return false;

    const path = this.router.url.split('?')[0].split('#')[0];
    if (path === '/' || path === '' || path === '/categories' || path === '/products') return false;
    if (path.startsWith('/combo-offers/')) return false;

    // Product detail pages already render product-specific combo offers.
    return path === '/products/compare' || !/^\/products\/[^/]+$/.test(path);
  }

  get isMyAppsRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/my-apps';
  }

  get isCartRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/cart';
  }

  get isEmptyCartRoute(): boolean {
    return this.isCartRoute && this.cart.items().length === 0;
  }

  get isCategoryRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/categories';
  }

  get isProductCategoryRoute(): boolean {
    if (!this.isCategoryRoute) {
      return false;
    }
    const type = String(this.router.parseUrl(this.router.url).queryParams['type'] ?? 'product')
      .trim()
      .toLowerCase();
    return type !== 'software';
  }

  get isSoftwareCategoryRoute(): boolean {
    if (!this.isCategoryRoute) {
      return false;
    }
    const type = String(this.router.parseUrl(this.router.url).queryParams['type'] ?? '')
      .trim()
      .toLowerCase();
    return type === 'software';
  }

  get isMyGroupRoute(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/account/groups' || path.startsWith('/account/groups/');
  }

  get isGroupInvitesRoute(): boolean {
    return this.isGroupOverviewRoute && String(this.router.parseUrl(this.router.url).queryParams['view'] ?? '') === 'invites';
  }

  get isWishlistRoute(): boolean {
    return this.router.url.split('?')[0].split('#')[0] === '/wishlist';
  }

  get isAccountMobileNavActive(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return (path === '/account' || path.startsWith('/account/')) && !this.isMyGroupRoute;
  }

  get anyMegaOpen(): boolean {
    return this.productMegaOpen || this.softwareMegaOpen || this.solutionsMegaOpen || this.technologiesMegaOpen || this.supportMegaOpen;
  }

  isProductsNavActive(): boolean {
    const parsed = this.router.parseUrl(this.router.url);
    const primary = parsed.root.children['primary'];
    const path = `/${primary?.segments.map((x) => x.path).join('/') ?? ''}`;
    const type = String(parsed.queryParams['type'] ?? '').trim().toLowerCase();
    return (path === '/categories' || path === '/products') && type !== 'software';
  }

  isSoftwareNavActive(): boolean {
    const parsed = this.router.parseUrl(this.router.url);
    const primary = parsed.root.children['primary'];
    const path = `/${primary?.segments.map((x) => x.path).join('/') ?? ''}`;
    if (path === '/software') {
      return true;
    }
    const type = String(parsed.queryParams['type'] ?? '').trim().toLowerCase();
    return (path === '/categories' || path === '/products') && type === 'software';
  }

  softwareMenuCategories(): ProductCategory[] {
    return this.softwareCategories().filter((category) => (category.type || 'Product').trim().toLowerCase() === 'software');
  }

  siteMenuSection(key: SiteContentSectionKey): SiteMenuSection {
    const section = this.siteNavigation().find((item) => item.sectionKey === key) ?? DEFAULT_SITE_NAVIGATION.find((item) => item.sectionKey === key)!;
    const managed = this.cmsNavigation().filter((item) => item.location === 'header' && item.groupKey.startsWith(`${key}-`));
    if (!this.cmsNavigationReady()) return section;
    return { ...section, groups: section.groups.map((group) => {
      const groupKey = `${key}-${group.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}`;
      const placements = managed.filter((item) => item.groupKey === groupKey);
      return { ...group, topics: group.topics.map((topic) => {
        const placement = placements.find((item) => item.path === `/${key}/${topic.slug}`);
        return placement ? { ...topic, title: placement.label, sortOrder: placement.sortOrder } : null;
      }).filter((topic): topic is NonNullable<typeof topic> => topic !== null).sort((a,b) => a.sortOrder-b.sortOrder) };
    }) };
  }
  spotlightRoute(key: SiteContentSectionKey): string[] { const slug=this.siteMenuSection(key).spotlightTopicSlug;return slug?[`/${key}`,slug]:[`/${key}`]; }

  cmsHeaderItems(): CmsNavigationItem[] { return this.cmsNavigation().filter((x) => x.location === 'header' && !/^(solutions|support|technologies)-/.test(x.groupKey)); }
  cmsFooterGroups(): Array<{ key: string; items: CmsNavigationItem[] }> {
    const items = this.cmsNavigation().filter((x) => x.location === 'footer');
    return [...new Set(items.map((x) => x.groupKey))].map((key) => ({ key, items: items.filter((x) => x.groupKey === key).sort((a,b) => a.sortOrder-b.sortOrder) }));
  }
  private loadCmsNavigation(): void {
    this.cmsNavigationSub?.unsubscribe();
    this.cmsNavigationReady.set(false);
    this.cmsNavigationSub = this.api.getCmsNavigation().subscribe({ next: (items) => { this.cmsNavigation.set(items ?? []); this.cmsNavigationReady.set(true); }, error: () => { this.cmsNavigation.set([]); this.cmsNavigationReady.set(false); } });
  }

  private closeAllMegas(): void {
    this.productMegaOpen = false;
    this.softwareMegaOpen = false;
    this.solutionsMegaOpen = false;
    this.technologiesMegaOpen = false;
    this.supportMegaOpen = false;
  }

  private updateBodyClasses(): void {
    const body = this.document.body;
    body.classList.toggle('home-route', this.isHomeRoute);
    body.classList.toggle('category-route', this.isCategoryRoute);
    body.classList.toggle('my-apps-route', this.isMyAppsRoute);
    body.classList.toggle('workspace-route', this.isWorkspaceRoute && this.hideChromeLayout);
    body.classList.toggle('blog-route', this.isBlogRoute);
  }

  ngOnDestroy(): void {
    this.document.body.classList.remove('workspace-route');
    this.document.body.classList.remove('category-route');
    this.document.body.classList.remove('my-apps-route');
    this.document.body.classList.remove('blog-route');
    this.routerEventsSub.unsubscribe();
    if (this.footerProductsSub) {
      this.footerProductsSub.unsubscribe();
      this.footerProductsSub = null;
    }
    if (this.productCategoriesSub) {
      this.productCategoriesSub.unsubscribe();
      this.productCategoriesSub = null;
    }
    if (this.navProductsFallbackSub) {
      this.navProductsFallbackSub.unsubscribe();
      this.navProductsFallbackSub = null;
    }
    if (this.mySubscriptionsSub) {
      this.mySubscriptionsSub.unsubscribe();
      this.mySubscriptionsSub = null;
    }
    if (this.profileGroupsSub) {
      this.profileGroupsSub.unsubscribe();
      this.profileGroupsSub = null;
    }
    if (this.siteNavigationSub) {
      this.siteNavigationSub.unsubscribe();
      this.siteNavigationSub = null;
    }
    this.cmsNavigationSub?.unsubscribe();
    this.cmsNavigationSub = null;
    if (typeof window !== 'undefined') window.removeEventListener('cms-navigation-updated', this.cmsNavigationRefreshHandler);
    void this.nativeUrlListener?.remove();
    this.nativeUrlListener = null;
    void this.nativeNotificationListener?.remove();
    this.nativeNotificationListener = null;
    if (this.mobileFontScaleTimer) {
      window.clearTimeout(this.mobileFontScaleTimer);
      this.mobileFontScaleTimer = null;
    }
  }

  private async initializeNativeDeepLinks(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    this.nativeUrlListener = await CapacitorApp.addListener('appUrlOpen', ({ url }) => this.openNativeUrl(url));
    this.nativeNotificationListener = await LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
      const route = String(notification.extra?.['route'] ?? '');
      if (route === '/chat') void this.router.navigate(['/chat'], { queryParams: { groupId: Number(notification.extra?.['groupId'] ?? 0) || undefined } });
    });
    const launch = await CapacitorApp.getLaunchUrl();
    if (launch?.url) this.openNativeUrl(launch.url);
  }

  private openNativeUrl(rawUrl: string): void {
    try {
      const parsed = new URL(rawUrl);
      const routePath = parsed.protocol === 'pristatech:'
        ? `/${parsed.hostname}${parsed.pathname}`
        : parsed.pathname;
      const allowed = routePath === '/qr-login' || routePath === '/chat' || routePath === '/my-apps'
        || routePath.startsWith('/products/') || routePath.startsWith('/orders/');
      if (!allowed) return;
      void this.router.navigateByUrl(`${routePath}${parsed.search}${parsed.hash}`);
    } catch { /* Ignore malformed links delivered by the operating system. */ }
  }

  private loadProfileGroups(): void {
    if (!this.auth.isAuthenticated()) {
      this.profileGroups.set([]);
      return;
    }

    this.profileGroupsSub?.unsubscribe();
    this.profileGroupsSub = this.api.getGroups().subscribe({
      next: (groups) => {
        const activeGroups = (groups ?? []).filter((group) => group.isActive !== false);
        this.profileGroups.set(activeGroups);
        this.accountContext.syncGroups(activeGroups);
      },
      error: () => this.profileGroups.set([])
    });
  }

  private containsActivePaidSubscription(items: UserSubscription[]): boolean {
    const now = Date.now();
    return items.some((item) => {
      const endMs = Date.parse(item.expiredOn);
      const notExpired = !Number.isFinite(endMs) || endMs >= now;
      const isPaid = !!item.paymentId || !!(item.razorPayPaymentId || '').trim();
      if (!notExpired || item.isExpired) {
        return false;
      }
      if (item.isActive !== false) {
        return true;
      }
      return isPaid;
    });
  }

  private applyNavCategories(categories: ProductCategory[]): void {
    const productOnly = [...categories]
      .filter((category) => (category.type || 'Product').trim().toLowerCase() === 'product')
      .sort((a, b) => a.title.localeCompare(b.title));
    const softwareOnly = [...categories]
      .filter((category) => (category.type || 'Product').trim().toLowerCase() === 'software')
      .sort((a, b) => a.title.localeCompare(b.title));
    this.productCategories.set(productOnly);
    this.softwareCategories.set(softwareOnly);
  }

  private loadNavCategoriesFromProducts(): void {
    if (this.navProductsFallbackSub) {
      this.navProductsFallbackSub.unsubscribe();
      this.navProductsFallbackSub = null;
    }

    this.navProductsFallbackSub = this.api.getProducts(true).subscribe({
      next: (products) => {
        const productMap = new Map<number, ProductCategory>();
        const softwareMap = new Map<number, ProductCategory>();

        for (const product of products) {
          const id = Number(product.productCategoryId);
          if (!Number.isFinite(id) || id <= 0) {
            continue;
          }

          const category: ProductCategory = {
            productCategoryId: id,
            title: (product.productCategoryName || '').trim() || 'Category',
            type: product.isApp ? 'Software' : 'Product',
            watchVideoLinks: [],
            downloadFiles: [],
            softwareFiles: [],
            tools: [],
            isActive: true
          };

          if (product.isApp) {
            if (!softwareMap.has(id)) {
              softwareMap.set(id, category);
            }
          } else if (!productMap.has(id)) {
            productMap.set(id, category);
          }
        }

        this.productCategories.set([...productMap.values()].sort((a, b) => a.title.localeCompare(b.title)));
        this.softwareCategories.set([...softwareMap.values()].sort((a, b) => a.title.localeCompare(b.title)));
      },
      error: () => {
        this.productCategories.set([]);
        this.softwareCategories.set([]);
      }
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const targetNode = event.target as Node | null;
    const targetElement = event.target as HTMLElement | null;

    if (this.menuOpen) {
      const clickedTrigger = !!(targetNode && this.menuTrigger?.nativeElement.contains(targetNode));
      const clickedPopover = !!(targetNode && this.menuPopover?.nativeElement.contains(targetNode));
      if (!clickedTrigger && !clickedPopover) {
        this.closeMenu();
      }
    }

    if (this.notificationOpen) {
      const clickedTrigger = !!(targetNode && this.notificationTrigger?.nativeElement.contains(targetNode));
      const clickedPopover = !!(targetNode && this.notificationPopover?.nativeElement.contains(targetNode));
      if (!clickedTrigger && !clickedPopover) {
        this.closeNotifications();
      }
    }

    if (this.anyMegaOpen) {
      const clickedInsideMega = !!targetElement?.closest('.main-nav, .products-mega, .nav-mega');
      if (!clickedInsideMega) {
        this.closeAllMegas();
      }
    }
  }

  @HostListener('window:storage', ['$event'])
  onStorageChange(event: StorageEvent): void {
    if (event.key === 'app-mobile-font-scale' || event.key === 'workspace-chat-font-scale') {
      this.applyMobileFontScale();
    }
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (this.hideChromeLayout || this.isGroupOverviewRoute || this.isGroupCreateRoute) {
      this.headerHidden = false;
      return;
    }

    const currentY = window.scrollY;
    const delta = currentY - this.lastScrollY;
    this.lastScrollY = currentY;

    if (currentY < 80) {
      this.headerHidden = false;
      return;
    }

    if (delta > 6) {
      this.headerHidden = true;
    } else if (delta < -6) {
      this.headerHidden = false;
    }
  }

  private applyMobileFontScale(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const stored = window.localStorage.getItem('app-mobile-font-scale')
      || window.localStorage.getItem('workspace-chat-font-scale')
      || '1';
    const scale = Number(stored);
    const safeScale = Number.isFinite(scale) ? Math.min(Math.max(scale, 1), 1.5) : 1;
    const root = this.document.documentElement;
    root.style.setProperty('--app-mobile-font-scale', String(safeScale));
    this.ensureMobileFontScaleStyle();
  }

  private scheduleMobileFontScaleRefresh(): void {
    if (typeof window === 'undefined') {
      return;
    }
    this.applyMobileFontScale();
    if (this.mobileFontScaleTimer) {
      window.clearTimeout(this.mobileFontScaleTimer);
    }
    this.mobileFontScaleTimer = window.setTimeout(() => {
      this.mobileFontScaleTimer = null;
      this.applyMobileFontScale();
    }, 0);
  }

  private ensureMobileFontScaleStyle(): void {
    const styleId = 'app-mobile-text-scale-overrides';
    let style = this.document.getElementById(styleId) as HTMLStyleElement | null;
    if (!style) {
      style = this.document.createElement('style');
      style.id = styleId;
      style.textContent = `
@media (max-width: 767px) {
  :root {
    --app-mobile-body-font-size: calc(16px * var(--app-mobile-font-scale, 1));
    --app-mobile-small-font-size: calc(13px * var(--app-mobile-font-scale, 1));
    --app-mobile-title-font-size: calc(22px * var(--app-mobile-font-scale, 1));
    --app-mobile-heading-font-size: calc(19px * var(--app-mobile-font-scale, 1));
    --app-mobile-hero-font-size: clamp(1.65rem, calc(28px * var(--app-mobile-font-scale, 1)), 2.45rem);
  }

  html body .app-shell,
  html body .app-shell .content-shell,
  html body .app-shell .page-container {
    font-size: var(--app-mobile-body-font-size) !important;
  }

  html body .app-shell :is(.content-shell, .page-container, .mobile-drawer, .mobile-home-nav, .mobile-notification-popover):not(:has(app-admin-dashboard-page))
    :is(p, li, label, input, textarea, select, button, a, td, th, span, strong, b, em, time):not(.material-symbols-outlined):not(.mobile-menu-icon):not(.nav-icon):not(.cart-icon):not(.icon):not(.mobile-nav-label),
  html body .app-shell :is(
    app-admin-product-form-page,
    app-admin-product-category-form-page,
    app-admin-product-subcategory-form-page,
    app-admin-user-form-page,
    app-admin-user-view-page,
    app-admin-user-addresses-page,
    app-admin-user-address-form-page,
    app-admin-small-banner-page,
    app-admin-login-page
  ) :is(p, li, label, input, textarea, select, button, a, td, th, span, strong, b, em, time):not(.material-symbols-outlined):not(.mobile-menu-icon):not(.nav-icon):not(.cart-icon):not(.icon) {
    font-size: var(--app-mobile-body-font-size) !important;
  }

  html body .app-shell :is(.content-shell, .page-container, .mobile-drawer, .mobile-home-nav, .mobile-notification-popover):not(:has(app-admin-dashboard-page))
    :is(small, .meta, .eyebrow, .hint, .caption, .status-pill, time),
  html body .app-shell :is(
    app-admin-product-form-page,
    app-admin-product-category-form-page,
    app-admin-product-subcategory-form-page,
    app-admin-user-form-page,
    app-admin-user-view-page,
    app-admin-user-addresses-page,
    app-admin-user-address-form-page,
    app-admin-small-banner-page,
    app-admin-login-page
  ) :is(small, .status-pill, .crud-btn, .mobile-action-btn, time) {
    font-size: var(--app-mobile-small-font-size) !important;
  }

  html body .app-shell :is(.content-shell, .page-container):not(:has(app-admin-dashboard-page))
    :is(h2, h3, h4, legend, .section-title, .card-title, .top-title, .table-panel h3),
  html body .app-shell :is(
    app-admin-product-form-page,
    app-admin-product-category-form-page,
    app-admin-product-subcategory-form-page,
    app-admin-user-form-page,
    app-admin-user-view-page,
    app-admin-user-addresses-page,
    app-admin-user-address-form-page,
    app-admin-small-banner-page,
    app-admin-login-page
  ) :is(h2, h3, h4, legend, .top-title, .table-panel h3) {
    font-size: var(--app-mobile-heading-font-size) !important;
    line-height: 1.22 !important;
  }

  html body .app-shell :is(.content-shell, .page-container):not(:has(app-admin-dashboard-page)) :is(h1, .page-title, .hero-title, .dashboard-title),
  html body .app-shell :is(
    app-admin-product-form-page,
    app-admin-product-category-form-page,
    app-admin-product-subcategory-form-page,
    app-admin-user-form-page,
    app-admin-user-view-page,
    app-admin-user-addresses-page,
    app-admin-user-address-form-page,
    app-admin-small-banner-page,
    app-admin-login-page
  ) :is(h1, .page-title, .dashboard-title) {
    font-size: var(--app-mobile-title-font-size) !important;
    line-height: 1.18 !important;
  }

  html body.home-route .app-shell .page-container :is(h1, .hero-title) {
    font-size: var(--app-mobile-hero-font-size) !important;
  }
}
`;
    }
    this.document.head.appendChild(style);
  }
}



