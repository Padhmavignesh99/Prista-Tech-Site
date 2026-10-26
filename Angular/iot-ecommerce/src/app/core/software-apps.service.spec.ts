import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID, signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { AccountContextService } from './account-context.service';
import { SoftwareAppsService } from './software-apps.service';
import { SoftwareApp } from './models';

describe('SoftwareAppsService group apps', () => {
  const groupId = signal(100);
  const assignedApp: SoftwareApp = {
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
    isLicenseExpired: false
  };

  function configure(groupResponse = of([assignedApp])): {
    service: SoftwareAppsService;
    getGroupSoftwareApps: ReturnType<typeof vi.fn>;
  } {
    const getGroupSoftwareApps = vi.fn().mockReturnValue(groupResponse);
    const api = {
      getSoftwareApps: vi.fn().mockReturnValue(of([])),
      getMySoftwareApps: vi.fn().mockReturnValue(of([])),
      getMySubscriptions: vi.fn().mockReturnValue(of([])),
      getAssignableSubscriptions: vi.fn().mockReturnValue(of([])),
      getMyOrders: vi.fn().mockReturnValue(of([])),
      getGroupSoftwareApps
    };
    const auth = {
      isAuthenticated: signal(true),
      currentUserEmail: signal('assigned@example.com')
    };
    const accountContext = { selectedGroupId: groupId };

    TestBed.configureTestingModule({
      providers: [
        SoftwareAppsService,
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: auth },
        { provide: AccountContextService, useValue: accountContext }
      ]
    });
    return { service: TestBed.inject(SoftwareAppsService), getGroupSoftwareApps };
  }

  afterEach(() => TestBed.resetTestingModule());

  it('uses the group endpoint as the authoritative assigned-app source', async () => {
    const { service, getGroupSoftwareApps } = configure();

    await service.refreshGroupApps(100);

    expect(getGroupSoftwareApps).toHaveBeenCalledWith(100);
    expect(service.groupSubscribedApps().map((app) => app.name)).toEqual(['SPC']);
    expect(service.groupAppsError()).toBeNull();
    expect(service.groupAppsLoading()).toBe(false);
  });

  it('exposes a retryable error instead of converting API failures to an empty state', async () => {
    const { service } = configure(throwError(() => new Error('offline')));

    await service.refreshGroupApps(100);

    expect(service.groupApps()).toEqual([]);
    expect(service.groupAppsError()).toContain('Unable to load assigned apps');
    expect(service.groupAppsLoading()).toBe(false);
  });

  it('does not create pending dashboard HTTP tasks during server rendering', async () => {
    const api = {
      getSoftwareApps: vi.fn().mockReturnValue(of([])),
      getMySoftwareApps: vi.fn().mockReturnValue(of([])),
      getMySubscriptions: vi.fn().mockReturnValue(of([])),
      getAssignableSubscriptions: vi.fn().mockReturnValue(of([])),
      getMyOrders: vi.fn().mockReturnValue(of([])),
      getGroupSoftwareApps: vi.fn().mockReturnValue(of([]))
    };
    TestBed.configureTestingModule({ providers: [
      SoftwareAppsService,
      { provide: PLATFORM_ID, useValue: 'server' },
      { provide: ApiService, useValue: api },
      { provide: AuthService, useValue: { isAuthenticated: signal(true) } },
      { provide: AccountContextService, useValue: { selectedGroupId: signal(100) } }
    ] });
    const service = TestBed.inject(SoftwareAppsService);

    await Promise.all([service.refreshApps(), service.refreshMyApps(), service.refreshGroupApps(100)]);

    expect(api.getSoftwareApps).not.toHaveBeenCalled();
    expect(api.getMySoftwareApps).not.toHaveBeenCalled();
    expect(api.getGroupSoftwareApps).not.toHaveBeenCalled();
  });
});
