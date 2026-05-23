import { Injectable, computed, effect, signal } from '@angular/core';
import { catchError, finalize, forkJoin, of, switchMap, tap } from 'rxjs';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { SoftwareApp, Subscription } from './models';

@Injectable({ providedIn: 'root' })
export class SoftwareAppsService {
  readonly apps = signal<SoftwareApp[]>([]);
  readonly myApps = signal<SoftwareApp[]>([]);
  readonly mySubscriptions = signal<Subscription[]>([]);
  readonly paidOrderProductIds = signal<number[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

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
    const activeSubs = this.activeSubscriptionsByProductId();
    const mineById = new Map(this.myApps().map((app) => [app.softwareAppId, app]));
    const allById = new Map(this.apps().map((app) => [app.softwareAppId, app]));
    const paidIds = this.paidOrderProductIds();

    const merged: SoftwareApp[] = [];
    for (const [productId, sub] of activeSubs.entries()) {
      const mine = mineById.get(productId);
      const fallback = allById.get(productId);
      const source = mine ?? fallback;
      if (!source) {
        continue;
      }

      merged.push({
        ...source,
        isInstalled: true,
        licenseStartOn: sub.startOn,
        licenseEndOn: sub.expiredOn,
        isLicenseExpired: sub.isExpired
      });
    }

    // Fallback: ensure apps from /softwareapps/mine are still visible even when
    // subscriptions are not returned for this user in the same refresh cycle.
    for (const app of this.myApps()) {
      if (merged.some((item) => item.softwareAppId === app.softwareAppId)) {
        continue;
      }
      merged.push({
        ...app,
        isInstalled: true
      });
    }

    // Final fallback: show software bought via paid+confirmed orders even when
    // subscriptions/my-apps endpoints are delayed or temporarily unavailable.
    for (const productId of paidIds) {
      if (merged.some((item) => item.softwareAppId === productId)) {
        continue;
      }
      const app = allById.get(productId);
      if (!app) {
        continue;
      }
      merged.push({
        ...app,
        isInstalled: true
      });
    }

    return merged.sort((a, b) => a.name.localeCompare(b.name));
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
    }
  });

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService
  ) {
    void this.refreshApps();
  }

  isInstalled(softwareAppId: number): boolean {
    return this.installedIds().has(softwareAppId);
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
          }),
          finalize(() => resolve())
        )
        .subscribe();
    });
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
}
