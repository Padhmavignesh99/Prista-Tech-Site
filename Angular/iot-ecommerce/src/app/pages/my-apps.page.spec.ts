import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, Subject, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ApiService, PurchasedAppConnection } from '../core/api.service';
import { SoftwareApp } from '../core/models';
import { AuthService } from '../core/auth.service';
import { AccountContextService } from '../core/account-context.service';
import { SoftwareAppsService } from '../core/software-apps.service';
import { ToastService } from '../core/toast.service';
import { MyAppsPageComponent } from './my-apps.page';

describe('MyAppsPageComponent account access', () => {
  it('finishes Google consent, removes credentials from the address and ignores an older connection response', async () => {
    const app = { softwareAppId: 6, name: 'Google Sheet', planType: 'Individual Plan', isInstalled: true } as SoftwareApp;
    const connected: PurchasedAppConnection = { softwareAppId: 6, name: 'Google Sheet', availability: 'available', connectionState: 'connected', actions: ['find_spreadsheets', 'read_sheet', 'append_rows'] };
    const initialResponse = new Subject<{ apps: PurchasedAppConnection[] }>();
    const api = {
      getPurchasedAppConnections: vi.fn().mockReturnValueOnce(initialResponse).mockReturnValue(of({ apps: [connected] })),
      completeGoogleApp: vi.fn(() => of({ state: 'connected' })),
      authorizeGoogleApp: vi.fn(() => of({ destination: 'https://invalid.example' }))
    };
    const accountContext = { isGroupAccount: signal(false), selectedGroupId: signal(0), selectedGroup: signal(null) };
    const toast = { show: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [MyAppsPageComponent],
      providers: [
        provideRouter([]),
        { provide: SoftwareAppsService, useValue: { subscribedApps: signal([app]), groupSubscribedApps: signal([app]), groupAppsLoading: signal(false), groupAppsError: signal(null),
          refreshApps: vi.fn(), refreshMyApps: vi.fn(), refreshGroupApps: vi.fn(), getActiveSubscriptionForProduct: vi.fn() } },
        { provide: AccountContextService, useValue: accountContext },
        { provide: AuthService, useValue: { isAuthenticated: signal(true) } },
        { provide: ApiService, useValue: api },
        { provide: ToastService, useValue: toast },
        { provide: ActivatedRoute, useValue: { queryParamMap: new BehaviorSubject(convertToParamMap({ connectApp: '6' })) } }
      ]
    }).compileComponents();
    window.history.replaceState(null, '', '/my-apps#googleState=protected-state&googleCode=one-use-code');
    const fixture = TestBed.createComponent(MyAppsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(api.completeGoogleApp).toHaveBeenCalledExactlyOnceWith('protected-state', 'one-use-code');
    expect(window.location.hash).toBe('');
    initialResponse.next({ apps: [{ ...connected, connectionState: 'not_connected' }] });
    initialResponse.complete();
    fixture.detectChanges();
    const page = fixture.componentInstance;
    const logo = fixture.nativeElement.querySelector('.app-icon img') as HTMLImageElement;
    expect(logo.getAttribute('src')).toContain('/api/products/6/logo');
    expect(getComputedStyle(fixture.nativeElement.querySelector('.app-card')).display).toBe('flex');
    logo.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.app-icon img')).toBeNull();
    expect(fixture.nativeElement.querySelector('.app-icon span')?.textContent).toBe('G');
    expect(page.appLogo({ ...app, logoFileNameBase64: 'data:image/png;base64,aW1hZ2U=' })).toBe('data:image/png;base64,aW1hZ2U=');
    expect(fixture.nativeElement.textContent).toContain('Connected to Chat Brain');
    expect(page.connectionFor(app)).toEqual(connected);
    expect(page.connectionLabel({ ...connected, availability: 'connector_not_configured' })).toBe('Task connector not available');
    expect(page.connectionLabel({ ...connected, availability: 'connector_disabled' })).toBe('Task connector disabled');
    expect(page.connectionLabel({ ...connected, availability: 'adapter_not_registered' })).toBe('App integration required');
    page.appConnections.set([{ ...connected, availability: 'adapter_not_registered', actions: [], integrationMessage: 'This app needs a task API adapter.' }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('This app needs a task API adapter.');
    expect(fixture.nativeElement.querySelector('.task-connection a')).toBeNull();
    page.appConnections.set([connected]);
    expect(page.connectionLabel({ ...connected, availability: 'app_unavailable' })).toBe('App service unavailable');
    expect(page.connectionLabel({ ...connected, availability: 'configuration_error' })).toBe('Connector setup required');
    expect(page.connectionLabel({ ...connected, taskState: 'no_task_actions', actions: [] })).toBe('Sign-in available; task actions unavailable');
    expect(page.connectionLabel({ ...connected, taskState: 'ready' })).toBe('3 task actions available');
    expect(page.connectionLabel({ ...connected, availability: 'authorization_required' })).toBe('App permission required');
    expect(page.isGoogleConnection({ ...connected, adapter: 'prista-tasks-v1' })).toBe(false);
    expect(page.isGoogleConnection({ ...connected, adapter: 'google-sheets' })).toBe(true);
    expect(page.connectionLabel({ ...connected, connectionState: 'reauth_required' })).toBe('Reconnect your account');
    page.connectGoogleApp(app);
    expect(api.authorizeGoogleApp).toHaveBeenCalledWith(6, undefined);
    expect(toast.show).toHaveBeenCalledWith('Google authorization returned an invalid address.');
    accountContext.isGroupAccount.set(true); accountContext.selectedGroupId.set(100);
    expect(page.connectionFor(app)).toBeUndefined();
    page.appConnections.set([connected, { ...connected, groupId: 100, connectionState: 'not_connected' }]);
    page.connectGoogleApp(app);
    expect(api.authorizeGoogleApp).toHaveBeenLastCalledWith(6, 100);
    fixture.destroy();
  });

  it('uses the cart office background for empty personal and group accounts, with a personal-only Browse Apps link', async () => {
    const queryParamMap = new BehaviorSubject(convertToParamMap({}));
    const apps = {
      groupSubscribedApps: signal([]),
      subscribedApps: signal([]),
      mySubscriptions: signal([]),
      groupAppsLoading: signal(false),
      groupAppsError: signal<string | null>(null),
      refreshApps: vi.fn().mockResolvedValue(undefined),
      refreshMyApps: vi.fn().mockResolvedValue(undefined),
      refreshGroupApps: vi.fn().mockResolvedValue(undefined),
      getActiveSubscriptionForProduct: vi.fn().mockReturnValue(null)
    };
    const accountContext = {
      isGroupAccount: signal(false),
      selectedGroupId: signal(0),
      selectedGroup: signal<{ groupId: number; name: string } | null>(null)
    };

    await TestBed.configureTestingModule({
      imports: [MyAppsPageComponent],
      providers: [
        provideRouter([]),
        { provide: SoftwareAppsService, useValue: apps },
        { provide: AccountContextService, useValue: accountContext },
        { provide: AuthService, useValue: { isAuthenticated: signal(true) } },
        { provide: ApiService, useValue: { getSoftwareAppLaunchUrl: vi.fn(), getPurchasedAppConnections: vi.fn(() => of({ apps: [] })) } },
        { provide: ToastService, useValue: { show: vi.fn() } },
        { provide: ActivatedRoute, useValue: { queryParamMap } }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(MyAppsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const emptyView = element.querySelector<HTMLElement>('.apps-empty-view');
    const browseApps = element.querySelector<HTMLAnchorElement>('.browse-apps-button');
    expect(element.querySelector('.my-apps-page')?.classList).toContain('empty-state');
    expect(getComputedStyle(emptyView!).backgroundImage).toContain('my-apps-office-background.jpeg');
    expect(element.querySelector('.apps-empty-card')?.textContent).toContain('No apps yet');
    expect(browseApps?.textContent?.trim()).toBe('Browse Apps');
    expect(browseApps?.getAttribute('href')).toBe('/software');
    expect(element.querySelector('.metrics')).toBeNull();
    expect(element.querySelector('.app-controls')).toBeNull();

    accountContext.isGroupAccount.set(true);
    accountContext.selectedGroupId.set(100);
    accountContext.selectedGroup.set({ groupId: 100, name: 'Developer Team' });
    fixture.detectChanges();

    expect(element.querySelector('.apps-empty-card')).toBeNull();
    expect(element.querySelector('.browse-apps-button')).toBeNull();
    expect(element.querySelector('.visually-hidden')?.textContent).toContain('No group apps yet');
    expect(getComputedStyle(element.querySelector<HTMLElement>('.apps-empty-view')!).backgroundImage)
      .toContain('my-apps-office-background.jpeg');
  });

  it('opens active plans and links only expired plans to software details in group and personal accounts', async () => {
    const queryParamMap = new BehaviorSubject(convertToParamMap({}));
    const app = {
      softwareAppId: 300,
      code: 'SPC',
      name: 'SPC',
      subtitle: 'Statistical Process Control',
      description: '',
      category: 'Software',
      price: 0,
      isNewRelease: false,
      isInstalled: true,
      planType: 'Group Plan',
      licenseCount: 1,
      isLicenseExpired: false,
      licenseStartOn: '2026-09-21T00:00:00Z',
      licenseEndOn: '2999-02-24T00:00:00Z'
    };
    const apps = {
      groupSubscribedApps: signal([app]),
      subscribedApps: signal([app]),
      mySubscriptions: signal([]),
      groupAppsLoading: signal(false),
      groupAppsError: signal<string | null>(null),
      refreshApps: vi.fn().mockResolvedValue(undefined),
      refreshMyApps: vi.fn().mockResolvedValue(undefined),
      refreshGroupApps: vi.fn().mockResolvedValue(undefined),
      getActiveSubscriptionForProduct: vi.fn().mockReturnValue(null)
    };
    const accountContext = {
      isGroupAccount: signal(true),
      selectedGroupId: signal(100),
      selectedGroup: signal({ groupId: 100, name: 'Developer Team' })
    };
    const auth = {
      isAuthenticated: signal(true),
      isAdmin: signal(false),
      currentUserId: signal(20)
    };

    await TestBed.configureTestingModule({
      imports: [MyAppsPageComponent],
      providers: [
        provideRouter([]),
        { provide: SoftwareAppsService, useValue: apps },
        { provide: AccountContextService, useValue: accountContext },
        { provide: AuthService, useValue: auth },
        { provide: ApiService, useValue: { getSoftwareAppLaunchUrl: vi.fn(), getPurchasedAppConnections: vi.fn(() => of({ apps: [] })) } },
        { provide: ToastService, useValue: { show: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap }
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(MyAppsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const text = element.textContent ?? '';
    expect(text).toContain('Developer Team Applications');
    expect(text).toContain('SPC');
    expect(text).not.toContain('Buy Plan');
    expect(text).toContain('Open App');
    expect(element.querySelector('a.open-button')).toBeNull();
    const openApp = vi.spyOn(fixture.componentInstance, 'openApp').mockImplementation(() => {});
    element.querySelector<HTMLButtonElement>('button.open-button')!.click();
    expect(openApp).toHaveBeenCalledExactlyOnceWith(300);
    apps.groupSubscribedApps.set([{ ...app, isLicenseExpired: true }]);
    fixture.detectChanges();
    expect(element.querySelector('a.open-button')?.getAttribute('href')).toBe('/products/300?from=software');
    expect(element.querySelector('button.open-button')).toBeNull();
    expect(fixture.nativeElement.querySelector('.breadcrumb')).toBeNull();

    const planFilter = element.querySelector<HTMLSelectElement>('.plan-filter select');
    expect(planFilter).not.toBeNull();
    expect(Array.from(planFilter!.options).map(option => option.textContent?.replace(/\s+/g, ' ').trim())).toEqual(['All (1)', 'Individual Plans (0)', 'Group Plans (1)']);
    planFilter!.value = 'group';
    planFilter!.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(fixture.componentInstance.activeFilter()).toBe('group');
    expect(planFilter!.value).toBe('group');

    queryParamMap.next(convertToParamMap({ from: 'account' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.breadcrumb')?.textContent?.replace(/\s+/g, '')).toBe('Account/MyApps');

    accountContext.isGroupAccount.set(false);
    fixture.detectChanges();

    const personalAccountText = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(personalAccountText).toContain('My Applications');
    expect(personalAccountText).toContain('SPC');
    expect(personalAccountText).not.toContain('Open App');
    expect(personalAccountText).not.toContain('Buy Plan');
    fixture.componentInstance.setPlanFilter('all');
    apps.subscribedApps.set([{ ...app, planType: 'Individual Plan' }]);
    fixture.detectChanges();
    expect(element.querySelector('button.open-button')?.textContent).toContain('Open App');
    expect(element.querySelector('a.open-button')).toBeNull();
    apps.subscribedApps.set([{ ...app, planType: 'Individual Plan', isLicenseExpired: true }]);
    fixture.detectChanges();
    expect(element.querySelector('a.open-button')?.getAttribute('href')).toBe('/products/300?from=software');
    expect(element.querySelector('button.open-button')).toBeNull();
    // The end date must also prevent launching when the API expiry flag is stale.
    apps.subscribedApps.set([{ ...app, planType: 'Individual Plan', licenseEndOn: '2026-12-10T00:00:00Z' }]);
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-18T00:00:00Z'));
    try {
      fixture.detectChanges();
      expect(element.querySelector('.status-pill')?.textContent).toContain('Expired');
      expect(element.querySelector('a.open-button')?.getAttribute('href')).toBe('/products/300?from=software');
      expect(element.querySelector('button.open-button')).toBeNull();
      const dates = element.querySelector('.license-details')?.textContent;
      expect(dates).toContain('License Start Date');
      expect(dates).toContain('21 Sept 2026');
      expect(dates).toContain('License End Date');
      expect(dates).toContain('10 Dec 2026');
    } finally { now.mockRestore(); }
    expect(personalAccountText).not.toContain('All your licensed apps and active subscriptions in one place.');
    expect(personalAccountText).not.toContain('Part of an enterprise group plan?');
  });
});


describe('My Apps SSO launch', () => {
  it('opens the backend handoff once and closes the pending tab on a configuration failure', () => {
    const result = new Subject<string>();
    const replace = vi.fn();
    const close = vi.fn();
    const launchTab = { opener: {}, document: { title: '' }, location: { replace }, close };
    const open = vi.spyOn(window, 'open').mockReturnValue(launchTab as unknown as Window);
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    vi.stubGlobal('innerWidth', 1200);
    const api = { getSoftwareAppLaunchUrl: vi.fn(() => result) };
    const context = { isGroupAccount: signal(true), selectedGroupId: signal(100) };
    const toast = { show: vi.fn() };
    const page = new MyAppsPageComponent({} as SoftwareAppsService, api as unknown as ApiService,
      {} as AuthService, {} as ActivatedRoute, context as unknown as AccountContextService, toast as unknown as ToastService);
    try {
      page.openApp(5);
      page.openApp(5);
      expect(open).toHaveBeenCalledTimes(1);
      expect(api.getSoftwareAppLaunchUrl).toHaveBeenCalledExactlyOnceWith(5, 100);
      expect(launchTab.opener).toBeNull();
      const destination = 'https://maintenance.example/prista/connect#purpose=sso&ticket=' + 'a'.repeat(64);
      result.next(destination);
      result.complete();
      expect(replace).toHaveBeenCalledExactlyOnceWith(destination);
      expect(page.launchingAppId()).toBe(0);
      const failed = new Subject<string>();
      api.getSoftwareAppLaunchUrl.mockReset().mockReturnValue(failed);
      page.openApp(5);
      failed.error({ error: { message: 'Single sign-on is not configured for this application.' } });
      expect(close).toHaveBeenCalledTimes(1);
      expect(toast.show).toHaveBeenCalledWith('Single sign-on is not configured for this application.');
      expect(page.launchingAppId()).toBe(0);
    } finally { open.mockRestore(); vi.unstubAllGlobals(); }
  });
});
