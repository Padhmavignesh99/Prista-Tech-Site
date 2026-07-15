import { Injectable, computed, effect, signal } from '@angular/core';
import { catchError, finalize, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { AccountContextService } from './account-context.service';
import { AssignLicenseItem, SoftwareApp, Subscription } from './models';

@Injectable({ providedIn: 'root' })
export class SoftwareAppsService {
  readonly apps = signal<SoftwareApp[]>([]);
  readonly myApps = signal<SoftwareApp[]>([]);
  readonly groupApps = signal<SoftwareApp[]>([]);
  readonly groupAppsGroupId = signal(0);
  readonly mySubscriptions = signal<Subscription[]>([]);
  readonly paidOrderProductIds = signal<number[]>([]);
  readonly paidOrderPlanTypesByProductId = signal<Record<number, string[]>>({});
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly paidOrderPlanTypeMap = computed(() => {
    const map = new Map<number, Set<string>>();
    const source = this.paidOrderPlanTypesByProductId();
    for (const [productId, planTypes] of Object.entries(source)) {
      const id = Number(productId);
      if (!Number.isFinite(id) || id <= 0) {
        continue;
      }
      const normalized = (planTypes ?? [])
        .map((planType) => this.normalizePlanType(planType))
        .filter(Boolean);
      if (normalized.length > 0) {
        map.set(id, new Set(normalized));
      }
    }
    return map;
  });

  readonly activeSubscriptionsByProductId = computed(() => {
    const now = Date.now();
    const map = new Map<number, Subscription>();
    for (const sub of this.mySubscriptions()) {
      if (!this.isSubscriptionUsable(sub, now)) {
        continue;
      }
      const endMs = Date.parse(sub.expiredOn);

      const current = map.get(sub.productId);
      if (!current) {
        map.set(sub.productId, sub);
        continue;
      }

      const currentEnd = Date.parse(current.expiredOn);
      if (!Number.isFinite(currentEnd) || (Number.isFinite(endMs) && endMs > currentEnd)) {
        map.set(sub.productId, sub);
      }
    }
    return map;
  });

  readonly remainingSubscriptionsByProductId = computed(() => {
    const map = new Map<number, Subscription>();
    for (const sub of this.mySubscriptions()) {
      if ((sub.productId || 0) <= 0) {
        continue;
      }
      const current = map.get(sub.productId);
      if (!current) {
        map.set(sub.productId, sub);
        continue;
      }
      const currentStart = Date.parse(current.startOn);
      const nextStart = Date.parse(sub.startOn);
      if (!Number.isFinite(currentStart) || (Number.isFinite(nextStart) && nextStart > currentStart)) {
        map.set(sub.productId, sub);
      }
    }
    return map;
  });

  readonly installedIds = computed(() => {
    const ids = new Set<number>(this.activeSubscriptionsByProductId().keys());
    for (const app of this.myApps()) {
      if ((app.softwareAppId || 0) > 0) {
        ids.add(app.softwareAppId);
      }
    }
    return ids;
  });
  readonly subscribedApps = computed<SoftwareApp[]>(() => {
    const mineById = new Map(this.myApps().map((app) => [app.softwareAppId, app]));
    const allById = new Map(this.apps().map((app) => [app.softwareAppId, app]));
    const paidIds = this.paidOrderProductIds();
    const paidPlanTypeMap = this.paidOrderPlanTypeMap();

    const merged: SoftwareApp[] = [];
    const mergedKeys = new Set<string>();

    for (const app of this.myApps()) {
      const paidPlanTypes = paidPlanTypeMap.get(app.softwareAppId);
      if (paidPlanTypes && !this.appMatchesPaidOrderPlan(app, paidPlanTypes)) {
        continue;
      }
      const subscription = this.activeSubscriptionsByProductId().get(app.softwareAppId);
      const planType = (app.planType ||
        (subscription ? this.resolveSubscriptionPlanType(subscription) : '') ||
        (Number(app.licenseCount || 0) > 1 ? 'Group Plan' : 'Individual Plan')).trim();
      // A group assignment can be returned by /softwareapps/mine, but it is
      // not the current user's purchased group subscription. Keep it out of
      // the normal My Apps account; it is exposed through the group account.
      if (this.normalizePlanType(planType) === 'group-plan' &&
          !this.hasPurchasedGroupPlan(app.softwareAppId)) {
        continue;
      }
      const key = this.resolveAppPlanKey({ ...app, planType });
      if (mergedKeys.has(key)) {
        continue;
      }
      mergedKeys.add(key);
      merged.push({
        ...app,
        isInstalled: true,
        launchUrl: app.launchUrl || undefined,
        planType,
        appPlanKey: key
      });
    }

    for (const sub of this.mySubscriptions()) {
      if (!this.isSubscriptionUsable(sub, Date.now())) {
        continue;
      }
      const productId = sub.productId;
      const mine = mineById.get(productId);
      const fallback = allById.get(productId);
      const source = mine ?? fallback;
      if (!source) {
        continue;
      }

      const planType = (sub.planType || this.resolveSubscriptionPlanType(sub)).trim();
      const paidPlanTypes = paidPlanTypeMap.get(productId);
      if (paidPlanTypes && !paidPlanTypes.has(this.normalizePlanType(planType))) {
        continue;
      }
      const key = this.resolveAppPlanKey({ softwareAppId: productId, planType });
      if (mergedKeys.has(key)) {
        continue;
      }
      mergedKeys.add(key);
      merged.push({
        ...source,
        isInstalled: true,
        launchUrl: mine?.launchUrl || undefined,
        licenseStartOn: sub.startOn,
        licenseEndOn: sub.expiredOn,
        isLicenseExpired: sub.isExpired,
        planType,
        licenseCount: Math.max(1, Number(sub.noOfLicenses || 1)),
        appPlanKey: key
      });
    }

    // Fallback: ensure apps from /softwareapps/mine are still visible even when
    // subscriptions are not returned for this user in the same refresh cycle.
    for (const app of this.myApps()) {
      const paidPlanTypes = paidPlanTypeMap.get(app.softwareAppId);
      if (paidPlanTypes && !this.appMatchesPaidOrderPlan(app, paidPlanTypes)) {
        continue;
      }
      const key = this.resolveAppPlanKey(app);
      const appPlanType = (app.planType || (Number(app.licenseCount || 1) > 1 ? 'Group Plan' : 'Individual Plan')).trim();
      if (this.normalizePlanType(appPlanType) === 'group-plan' &&
          !this.hasPurchasedGroupPlan(app.softwareAppId)) {
        continue;
      }
      if (mergedKeys.has(key)) {
        continue;
      }
      mergedKeys.add(key);
      merged.push({
        ...app,
        isInstalled: true,
        launchUrl: app.launchUrl || undefined,
        appPlanKey: key
      });
    }

    // Final fallback: show software bought via paid+confirmed orders even when
    // subscriptions/my-apps endpoints are delayed or temporarily unavailable.
    for (const productId of paidIds) {
      const app = allById.get(productId);
      if (!app) {
        continue;
      }
      const planTypes = Array.from(paidPlanTypeMap.get(productId) ?? new Set<string>());
      const fallbackPlanTypes = planTypes.length > 0 ? planTypes : [''];
      for (const planType of fallbackPlanTypes) {
        const label = this.denormalizePlanType(planType);
        const key = this.resolveAppPlanKey({ softwareAppId: productId, planType: label });
        if (mergedKeys.has(key)) {
          continue;
        }
        mergedKeys.add(key);
        merged.push({
          ...app,
          isInstalled: true,
          launchUrl: undefined,
          planType: label || app.planType,
          appPlanKey: key
        });
      }
    }

    return merged.sort((a, b) => a.name.localeCompare(b.name));
  });

  readonly groupSubscribedApps = computed<SoftwareApp[]>(() => {
    const mergedKeys = new Set<string>();
    return this.groupApps()
      .filter((app) => (app.softwareAppId || 0) > 0)
      .map((app) => ({
        ...app,
        isInstalled: true,
        planType: app.planType || 'Group Plan',
        appPlanKey: this.resolveAppPlanKey({
          softwareAppId: app.softwareAppId,
          planType: app.planType || 'Group Plan',
          appPlanKey: app.appPlanKey
        })
      }))
      .filter((app) => {
        const key = app.appPlanKey || this.resolveAppPlanKey(app);
        if (mergedKeys.has(key)) {
          return false;
        }
        mergedKeys.add(key);
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  private readonly syncAuth = effect(() => {
    // When a user logs in/out, refresh the list so `isInstalled` reflects server state.
    void this.refreshApps();
    if (this.auth.isAuthenticated()) {
      void this.refreshMyApps();
    } else {
      this.myApps.set([]);
      this.mySubscriptions.set([]);
      this.paidOrderProductIds.set([]);
      this.paidOrderPlanTypesByProductId.set({});
    }
  });

  private readonly syncGroupContext = effect(() => {
    const groupId = this.accountContext.selectedGroupId();
    if (!this.auth.isAuthenticated() || groupId <= 0) {
      this.groupApps.set([]);
      this.groupAppsGroupId.set(0);
      return;
    }

    void this.refreshGroupApps(groupId);
  });

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly accountContext: AccountContextService
  ) {
    void this.refreshApps();
  }

  isInstalled(softwareAppId: number): boolean {
    return this.installedIds().has(softwareAppId);
  }

  isGroupPlanSubscribed(softwareAppId: number): boolean {
    return this.findSubscribedPlanTypes(softwareAppId).some((planType) =>
      this.normalizePlanType(planType) === 'group-plan'
    );
  }

  isIndividualPlanSubscribed(softwareAppId: number): boolean {
    const planTypes = this.findSubscribedPlanTypes(softwareAppId);
    if (planTypes.length === 0) {
      return false;
    }

    return planTypes.some((planType) =>
      this.normalizePlanType(planType) === 'individual-plan'
    ) || (!this.isGroupPlanSubscribed(softwareAppId) && this.isInstalled(softwareAppId));
  }

  canViewFromSoftwarePage(softwareAppId: number): boolean {
    const hasIndividualPlan = this.isIndividualPlanSubscribed(softwareAppId);
    const hasGroupPlan = this.isGroupPlanSubscribed(softwareAppId);
    return !(hasIndividualPlan && hasGroupPlan);
  }

  getActiveSubscriptionForProduct(productId: number): Subscription | null {
    return this.activeSubscriptionsByProductId().get(productId) ?? null;
  }

  getRemainingLicensesForProduct(productId: number): number | null {
    const sub =
      this.activeSubscriptionsByProductId().get(productId)
      ?? this.remainingSubscriptionsByProductId().get(productId);
    if (!sub) {
      return null;
    }
    return Math.max(0, Number(sub.noOfLicenses || 0));
  }

  refreshApps(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    return new Promise((resolve) => {
      this.api.getSoftwareApps()
        .pipe(
          tap((apps) => this.apps.set(apps ?? [])),
          catchError((err) => {
            this.error.set('Unable to load apps.');
            this.apps.set([]);
            return of([]);
          }),
          finalize(() => {
            this.loading.set(false);
            resolve();
          })
        )
        .subscribe();
    });
  }

  refreshMyApps(): Promise<void> {
    if (!this.auth.isAuthenticated()) {
      this.myApps.set([]);
      this.mySubscriptions.set([]);
      this.paidOrderProductIds.set([]);
      this.paidOrderPlanTypesByProductId.set({});
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      forkJoin({
        apps: this.api.getMySoftwareApps().pipe(catchError(() => of([]))),
        subscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of([]))),
        assignableSubscriptions: this.api.getAssignableSubscriptions().pipe(catchError(() => of([]))),
        orders: this.api.getMyOrders().pipe(catchError(() => of([])))
      })
        .pipe(
          tap((res) => {
            this.myApps.set(res.apps ?? []);
            const bySubscriptionId = new Map<number, Subscription>();
            for (const sub of (res.subscriptions ?? [])) {
              if ((sub.subscriptionId || 0) > 0) {
                bySubscriptionId.set(sub.subscriptionId, sub as Subscription);
              }
            }
            for (const sub of (res.assignableSubscriptions ?? [])) {
              if ((sub.subscriptionId || 0) > 0) {
                // Prefer assignable-subscription payload for remaining license values.
                bySubscriptionId.set(sub.subscriptionId, sub as Subscription);
              }
            }
            this.mySubscriptions.set(Array.from(bySubscriptionId.values()));
            const paidIds = (res.orders ?? [])
              .filter((order) => order.paymentStatus === 2 && order.status === 2)
              .flatMap((order) => order.items.map((item) => item.productId))
              .filter((id) => Number.isFinite(Number(id)) && Number(id) > 0);
            this.paidOrderProductIds.set(Array.from(new Set(paidIds)));
            this.paidOrderPlanTypesByProductId.set(this.resolvePaidOrderPlanTypes(res.orders ?? []));
          }),
          finalize(() => resolve())
        )
        .subscribe();
    });
  }

  refreshGroupApps(groupId: number): Promise<void> {
    if (!this.auth.isAuthenticated() || (groupId || 0) <= 0) {
      this.groupApps.set([]);
      this.groupAppsGroupId.set(0);
      return Promise.resolve();
    }

    this.groupAppsGroupId.set(groupId);
    return new Promise((resolve) => {
      this.api.getGroupSoftwareApps(groupId)
        .pipe(
          catchError(() => of([] as SoftwareApp[])),
          switchMap((apps) => {
            if ((apps ?? []).length > 0) {
              return of(apps ?? []);
            }

            return forkJoin({
              assignments: this.api.getAssignLicenses().pipe(catchError(() => of([] as AssignLicenseItem[]))),
              apps: this.api.getSoftwareApps().pipe(catchError(() => of(this.apps()))),
              subscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of(this.mySubscriptions()))),
              assignableSubscriptions: this.api.getAssignableSubscriptions().pipe(catchError(() => of([] as Subscription[])))
            }).pipe(
              map((res) => this.buildGroupAppsFromAssignments(
                groupId,
                res.assignments,
                res.apps,
                [...(res.subscriptions ?? []), ...(res.assignableSubscriptions ?? [])]
              ))
            );
          }),
          tap((apps) => {
            if (this.accountContext.selectedGroupId() === groupId) {
              this.groupApps.set(apps ?? []);
            }
          }),
          catchError(() => {
            if (this.accountContext.selectedGroupId() === groupId) {
              this.groupApps.set([]);
            }
            return of([]);
          }),
          finalize(() => resolve())
        )
        .subscribe();
    });
  }

  private buildGroupAppsFromAssignments(
    groupId: number,
    assignments: AssignLicenseItem[],
    apps: SoftwareApp[],
    subscriptions: Subscription[]
  ): SoftwareApp[] {
    const appByName = new Map(
      (apps ?? []).map((app) => [this.normalizeName(app.name), app])
    );
    const appById = new Map(
      (apps ?? []).map((app) => [Number(app.softwareAppId), app])
    );
    const subscriptionById = new Map<number, Subscription>();
    for (const sub of subscriptions ?? []) {
      if (Number(sub.subscriptionId || 0) > 0) {
        subscriptionById.set(Number(sub.subscriptionId), sub);
      }
    }
    const grouped = new Map<string, AssignLicenseItem[]>();

    const groupAssignments = (assignments ?? []).filter((assignment) =>
      Number(assignment.groupId || 0) === Number(groupId) &&
      assignment.isActive !== false
    );
    const currentEmail = (this.auth.currentUserEmail() || '').trim().toLowerCase();
    const userAssignments = currentEmail
      ? groupAssignments.filter((assignment) =>
          (assignment.employeeEmail || '').trim().toLowerCase() === currentEmail
        )
      : [];
    const visibleAssignments = userAssignments;

    for (const assignment of visibleAssignments) {
      if (Number(assignment.groupId || 0) !== Number(groupId) || assignment.isActive === false) {
        continue;
      }

      const title = (assignment.productTitle || '').trim();
      if (!title) {
        continue;
      }

      const key = this.normalizeName(title);
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key)!.push(assignment);
    }

    return Array.from(grouped.entries())
      .map(([key, rows]): SoftwareApp | null => {
        const first = rows[0];
        const subscription = rows
          .map((row) => subscriptionById.get(Number(row.subscriptionId || 0)))
          .filter((sub): sub is Subscription => !!sub)
          .sort((a, b) => Date.parse(b.expiredOn) - Date.parse(a.expiredOn))[0];
        const app = appByName.get(key) ?? appById.get(Number(subscription?.productId || 0));
        const assignedCount = new Set(rows.map((row) => row.tenantUserId).filter((id) => Number(id) > 0)).size;
        const planType = (first.planType || app?.planType || 'Group Plan').trim();
        const softwareAppId = Number(app?.softwareAppId || subscription?.productId || 0);
        if (softwareAppId <= 0) {
          return null;
        }

        return {
          softwareAppId,
          code: app?.code || key || String(softwareAppId),
          name: app?.name || first.productTitle || 'Assigned App',
          subtitle: app?.subtitle || 'Assigned to this group.',
          description: app?.description || '',
          category: app?.category || 'Software',
          price: app?.price || 0,
          isNewRelease: app?.isNewRelease || false,
          isInstalled: true,
          iconBackground: app?.iconBackground,
          iconGlyph: app?.iconGlyph,
          heroBackground: app?.heroBackground,
          heroKicker: app?.heroKicker,
          licenseStartOn: subscription?.startOn || app?.licenseStartOn,
          licenseEndOn: subscription?.expiredOn || app?.licenseEndOn,
          isLicenseExpired: subscription?.isExpired ?? app?.isLicenseExpired,
          siteUrl: app?.siteUrl || app?.launchUrl,
          launchUrl: app?.launchUrl,
          planType,
          licenseCount: Math.max(1, assignedCount || rows.length),
          appPlanKey: this.resolveAppPlanKey({ softwareAppId, planType }),
          logoFileNameBase64: app?.logoFileNameBase64
        } satisfies SoftwareApp;
      })
      .filter((app): app is SoftwareApp => app !== null)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  install(softwareAppId: number): void {
    if (!this.auth.isAuthenticated()) {
      this.error.set('Login required to add apps.');
      return;
    }

    this.loading.set(true);
    this.api.installSoftwareApp(softwareAppId)
      .pipe(
        switchMap(() => this.api.getSoftwareApps()),
        tap((apps) => this.apps.set(apps ?? [])),
        switchMap(() => this.api.getMySoftwareApps()),
        tap((mine) => this.myApps.set(mine ?? [])),
        switchMap(() => this.api.getMySubscriptions()),
        tap((subs) => this.mySubscriptions.set(subs ?? [])),
        catchError(() => {
          this.error.set('Unable to install app.');
          return of(null);
        }),
        finalize(() => this.loading.set(false))
      )
      .subscribe();
  }

  uninstall(softwareAppId: number): void {
    if (!this.auth.isAuthenticated()) {
      this.error.set('Login required.');
      return;
    }

    this.loading.set(true);
    this.api.uninstallSoftwareApp(softwareAppId)
      .pipe(
        switchMap(() => this.api.getSoftwareApps()),
        tap((apps) => this.apps.set(apps ?? [])),
        switchMap(() => this.api.getMySoftwareApps()),
        tap((mine) => this.myApps.set(mine ?? [])),
        switchMap(() => this.api.getMySubscriptions()),
        tap((subs) => this.mySubscriptions.set(subs ?? [])),
        catchError(() => {
          this.error.set('Unable to remove app.');
          return of(null);
        }),
        finalize(() => this.loading.set(false))
      )
      .subscribe();
  }

  private isSubscriptionUsable(sub: Subscription, nowMs: number): boolean {
    const endMs = Date.parse(sub.expiredOn);
    const notExpired = !Number.isFinite(endMs) || endMs > nowMs;
    const isPaid = !!sub.paymentId || !!(sub.razorPayPaymentId || '').trim();
    if (!notExpired) {
      return false;
    }
    if (sub.isExpired) {
      return false;
    }
    if (sub.isActive !== false) {
      return true;
    }
    // Some paid subscriptions may temporarily arrive with isActive=false; keep them visible while valid.
    return isPaid;
  }

  private resolveSubscriptionPlanType(sub: Subscription): string {
    const planType = (sub.planType || '').trim();
    if (planType) {
      return planType;
    }
    return Number(sub.noOfLicenses || 0) > 1 ? 'Group Plan' : 'Individual Plan';
  }

  private hasPurchasedGroupPlan(softwareAppId: number): boolean {
    return this.mySubscriptions().some((subscription) =>
      Number(subscription.productId || 0) === Number(softwareAppId || 0) &&
      this.normalizePlanType(this.resolveSubscriptionPlanType(subscription)) === 'group-plan');
  }

  private findSubscribedPlanTypes(softwareAppId: number): string[] {
    const productId = Number(softwareAppId || 0);
    if (productId <= 0) {
      return [];
    }

    const planTypes: string[] = [];
    const activeSubscription = this.activeSubscriptionsByProductId().get(productId);
    if (activeSubscription) {
      planTypes.push(this.resolveSubscriptionPlanType(activeSubscription));
    }

    for (const app of [...this.myApps(), ...this.subscribedApps(), ...this.groupSubscribedApps()]) {
      if (Number(app.softwareAppId || 0) === productId) {
        planTypes.push(app.planType || (Number(app.licenseCount || 1) > 1 ? 'Group Plan' : 'Individual Plan'));
      }
    }

    for (const planType of this.paidOrderPlanTypeMap().get(productId) ?? []) {
      planTypes.push(this.denormalizePlanType(planType));
    }

    return Array.from(new Set(planTypes.map((planType) => planType.trim()).filter(Boolean)));
  }

  private resolvePaidOrderPlanTypes(orders: Array<{ paymentStatus: number; status: number; items: Array<{ productId: number; planType?: string }> }>): Record<number, string[]> {
    const map = new Map<number, Set<string>>();
    for (const order of orders) {
      if (order.paymentStatus !== 2 || order.status !== 2) {
        continue;
      }
      for (const item of order.items ?? []) {
        const productId = Number(item.productId);
        const planType = this.normalizePlanType(item.planType || '');
        if (!Number.isFinite(productId) || productId <= 0 || !planType) {
          continue;
        }
        if (!map.has(productId)) {
          map.set(productId, new Set<string>());
        }
        map.get(productId)!.add(planType);
      }
    }

    const result: Record<number, string[]> = {};
    for (const [productId, planTypes] of map) {
      result[productId] = Array.from(planTypes);
    }
    return result;
  }

  private appMatchesPaidOrderPlan(app: Pick<SoftwareApp, 'planType' | 'appPlanKey'>, paidPlanTypes: Set<string>): boolean {
    const planType = this.normalizePlanType(app.planType || '');
    if (planType) {
      return paidPlanTypes.has(planType);
    }

    const key = (app.appPlanKey || '').trim().toLowerCase();
    return Array.from(paidPlanTypes).some((paidPlanType) => key.endsWith(`:${paidPlanType}`));
  }

  private normalizePlanType(planType: string): string {
    return (planType || '').trim().toLowerCase().replace(/\s+/g, '-');
  }

  private normalizeName(name: string): string {
    return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  private denormalizePlanType(planType: string): string {
    if (planType === 'group-plan') {
      return 'Group Plan';
    }
    if (planType === 'individual-plan') {
      return 'Individual Plan';
    }
    return planType;
  }

  private resolveAppPlanKey(app: Pick<SoftwareApp, 'softwareAppId' | 'planType' | 'appPlanKey'>): string {
    const planType = this.normalizePlanType(app.appPlanKey || app.planType || 'plan');
    return `${Number(app.softwareAppId)}:${planType}`;
  }
}
