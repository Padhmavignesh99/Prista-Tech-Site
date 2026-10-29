import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { AccountContextService } from '../core/account-context.service';
import { SoftwareAppsService } from '../core/software-apps.service';
import { ToastService } from '../core/toast.service';
import { MyAppsPageComponent } from './my-apps.page';

describe('MyAppsPageComponent account access', () => {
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
        { provide: ApiService, useValue: { getSoftwareAppLaunchUrl: vi.fn() } },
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

  it('only renders the Open App button for a group plan in the group account', async () => {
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
      licenseEndOn: '2027-02-24T00:00:00Z'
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
        { provide: ApiService, useValue: { getSoftwareAppLaunchUrl: vi.fn() } },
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
    expect(text).toContain('Open App');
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
    expect(personalAccountText).not.toContain('All your licensed apps and active subscriptions in one place.');
    expect(personalAccountText).not.toContain('Part of an enterprise group plan?');
  });
});
