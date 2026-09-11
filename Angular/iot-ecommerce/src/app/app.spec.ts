import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    window.localStorage.removeItem('prista-theme');
    document.documentElement.removeAttribute('data-theme');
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

  it('should render the application name', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand span')?.textContent).toContain('PristaTech');
  });

  it('toggles the whole-site theme from the responsive header button', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.theme-toggle');

    expect(button).not.toBeNull();
    expect(button?.getAttribute('aria-label')).toBe('Switch to dark mode');
    button?.click();
    fixture.detectChanges();

    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(window.localStorage.getItem('prista-theme')).toBe('dark');
    expect(button?.getAttribute('aria-label')).toBe('Switch to light mode');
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
    expect(labels).toEqual(['Home', 'Product', 'Software', 'Account']);
    expect(labels).not.toContain('Requests');
    expect(labels).not.toContain('Profile');
  });
});
