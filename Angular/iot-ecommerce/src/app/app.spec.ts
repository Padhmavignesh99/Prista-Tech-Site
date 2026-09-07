import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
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
});
