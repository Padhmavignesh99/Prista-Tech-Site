import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Router, RouterLink } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { GroupItem } from './core/models';

describe('App', () => {
  beforeEach(async () => {
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: () => undefined });
    Object.defineProperty(window, 'scrollTo', { configurable: true, value: () => undefined });
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('does not render a site theme toggle', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.theme-toggle')).toBeNull();
  });

  it('should render the application name', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand span')?.textContent).toContain('PristaTech');
  });

  it('adds the shared offer section to standard pages without duplicating page-specific offers', () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const url = vi.spyOn(router, 'url', 'get');

    url.mockReturnValue('/contact');
    fixture.detectChanges();
    expect(fixture.componentInstance.showShellOfferBanner).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('.global-offer-section app-combo-offer-banner')).toBeTruthy();

    for (const route of ['/', '/categories?type=software', '/products', '/products/42']) {
      url.mockReturnValue(route);
      expect(fixture.componentInstance.showShellOfferBanner).toBe(false);
    }
  });

  it('routes the company brand to My Group while a group account is active', () => {
    const fixture = TestBed.createComponent(App);
    fixture.componentInstance.accountContext.selectGroup({ groupId: 7, isActive: true } as GroupItem);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const headerBrandLink = fixture.debugElement.query(By.css('.header-shell .brand')).injector.get(RouterLink);

    expect(headerBrandLink.urlTree?.toString()).toBe('/account/groups');
    expect(root.querySelector<HTMLAnchorElement>('.footer-brand-link')?.getAttribute('href')).toBe('/account/groups');

    fixture.componentInstance.accountContext.clearGroup();
  });

  it('provides a distinct routable conversation page for mobile chat', () => {
    expect(routes.some(route => route.path === 'chat/conversation/:groupId' && !!route.loadComponent)).toBe(true);
  });

  it('links Latest News in the footer to the routable news page', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const link = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('.footer-hik a')]
      .find((anchor) => anchor.textContent?.trim() === 'Latest News');
    expect(link?.getAttribute('href')).toBe('/latest-news');
    expect(routes.some(route => route.path === 'latest-news' && !!route.loadComponent)).toBe(true);
  });

  it('uses the PristaTech chrome and marks Blog active on the blog route', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/blog');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const activeBlogLink = [...root.querySelectorAll<HTMLAnchorElement>('.footer-hik .footer-col a')]
      .find((link) => link.textContent?.trim() === 'Blog');
    expect(fixture.componentInstance.hideChromeLayout).toBe(false);
    expect(root.querySelector('.header-shell')).toBeTruthy();
    expect(root.querySelector('.footer-hik')).toBeTruthy();
    expect(root.querySelector('.blog-header')).toBeNull();
    expect(root.querySelector('.blog-footer')).toBeNull();
    expect(activeBlogLink?.classList.contains('active')).toBe(true);
    expect(activeBlogLink?.getAttribute('aria-current')).toBe('page');
  });

  it('keeps the standard chrome and simplified content on the Purchase Licenses route', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/account/license');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const breadcrumb = root.querySelector('.breadcrumbs')?.textContent?.replace(/\s+/g, ' ').trim();
    expect(fixture.componentInstance.hideChromeLayout).toBe(false);
    expect(root.querySelector('.header-shell')).toBeTruthy();
    expect(root.querySelector('.footer-hik')).toBeTruthy();
    expect(breadcrumb).toBe('Account / Purchase Licenses');
    expect(root.textContent).not.toContain('Export CSV');
    expect(root.textContent).not.toContain('Purchase New License');
    expect(root.textContent).not.toContain('Need to transfer licenses');
  });

  it('shows the standard header and footer on account detail routes', () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const url = vi.spyOn(router, 'url', 'get');
    const root = fixture.nativeElement as HTMLElement;

    for (const route of [
      '/profile?from=account',
      '/shipping-address',
      '/shipping-address/12',
      '/account/groups?from=account',
      '/account/groups?from=account&view=invites'
    ]) {
      url.mockReturnValue(route);
      fixture.detectChanges();
      expect(fixture.componentInstance.hideChromeLayout).toBe(false);
      expect(root.querySelector('.header-shell')).toBeTruthy();
      expect(root.querySelector('.footer-hik')).toBeTruthy();
    }
  });

  it('renders the simplified Assign Licenses header and one search control', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/account/user');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const search = root.querySelector('.assignment-search');
    expect(root.textContent).not.toContain('Active Tier');
    expect(root.textContent).not.toContain('Distribute purchased app seats');
    expect(root.textContent).not.toContain('Export Log');
    expect(root.textContent).not.toContain('Assign Available Seat');
    expect(search).toBeTruthy();
    expect(search?.querySelectorAll('i').length).toBe(1);
    expect(search?.querySelector('input')).toBeTruthy();
    expect(search?.querySelector('button')).toBeNull();
  });

  it('keeps the standard mobile navigation structure on Group pages', () => {
    const fixture = TestBed.createComponent(App);
    Object.defineProperty(fixture.componentInstance, 'isMyGroupRoute', { get: () => true });
    fixture.detectChanges();

    const labels = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('.mobile-home-nav > a')]
      .map(link => link.textContent?.trim());
    expect(labels).toEqual(['Home', 'Hardware Product', 'Software Product', 'My Apps', 'Account']);
    expect(labels).not.toContain('Requests');
    expect(labels).not.toContain('Profile');
  });

  it('shows the three Group Account mobile tabs', () => {
    const fixture = TestBed.createComponent(App);
    fixture.componentInstance.accountContext.selectGroup({ groupId: 7, isActive: true } as GroupItem);
    fixture.detectChanges();

    const nav = (fixture.nativeElement as HTMLElement).querySelector('.mobile-home-nav');
    const labels = [...(nav?.querySelectorAll<HTMLAnchorElement>(':scope > a') ?? [])]
      .map(link => link.textContent?.trim());
    expect(labels).toEqual(['My Group', 'My Apps', 'Chat', 'Account']);
    expect(nav?.classList.contains('has-five-tabs')).toBe(false);

    fixture.componentInstance.accountContext.clearGroup();
  });

  it('keeps the Group Account navigation visible on Chat', () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'url', 'get').mockReturnValue('/chat');
    fixture.componentInstance.accountContext.selectGroup({ groupId: 7, isActive: true } as GroupItem);
    fixture.detectChanges();

    const labels = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('.mobile-home-nav > a')]
      .map(link => link.textContent?.trim());
    expect(labels).toEqual(['My Group', 'My Apps', 'Chat', 'Account']);

    fixture.componentInstance.accountContext.clearGroup();
  });

  it('opens the Groups list from the profile menu', () => {
    const fixture = TestBed.createComponent(App);
    vi.spyOn(fixture.componentInstance.auth, 'isAuthenticated').mockReturnValue(true);
    fixture.componentInstance.profileGroups.set([
      { groupId: 7, name: 'PristaTech Developer Team', isActive: true } as GroupItem
    ]);
    fixture.componentInstance.menuOpen = true;
    fixture.detectChanges();

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.menu-flyout-trigger');
    trigger?.click();
    fixture.detectChanges();

    const popover = (fixture.nativeElement as HTMLElement).querySelector('.menu-popover');
    expect(popover?.classList.contains('groups-open')).toBe(true);
    expect(popover?.querySelector('.menu-side-list')?.textContent).toContain('PristaTech Developer Team');
    expect(popover?.querySelector('.menu-side-list')?.textContent).toContain('Add Group');
  });
});
