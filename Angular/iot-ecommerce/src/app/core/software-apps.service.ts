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

  readonly installedIds = computed(() => new Set(this.activeSubscriptionsByProductId().keys()));
  readonly subscribedApps = computed<SoftwareApp[]>(() => {
    const activeSubs = this.activeSubscriptionsByProductId();
    const mineById = new Map(this.myApps().map((app) => [app.softwareAppId, app]));
    const allById = new Map(this.apps().map((app) => [app.softwareAppId, app]));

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
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      forkJoin({
        apps: this.api.getMySoftwareApps(),
        subscriptions: this.api.getMySubscriptions()
      })
        .pipe(
          tap((res) => {
            this.myApps.set(res.apps ?? []);
            this.mySubscriptions.set(res.subscriptions ?? []);
          }),
          catchError(() => {
            this.myApps.set([]);
            this.mySubscriptions.set([]);
            return of({ apps: [], subscriptions: [] });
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
