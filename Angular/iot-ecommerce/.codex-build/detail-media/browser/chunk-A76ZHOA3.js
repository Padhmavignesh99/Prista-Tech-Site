import {
  AccountContextService
} from "./chunk-X6ZU6TMJ.js";
import {
  ApiService
} from "./chunk-5YBYGT4Z.js";
import {
  AuthService
} from "./chunk-R74ERU33.js";
import {
  Injectable,
  catchError,
  computed,
  effect,
  finalize,
  forkJoin,
  of,
  setClassMetadata,
  signal,
  switchMap,
  tap,
  ɵɵdefineInjectable,
  ɵɵinject
} from "./chunk-HMWF3FOG.js";
import {
  __spreadProps,
  __spreadValues
} from "./chunk-7OWJBBAS.js";

// src/app/core/software-apps.service.ts
var SoftwareAppsService = class _SoftwareAppsService {
  constructor(api, auth, accountContext) {
    this.api = api;
    this.auth = auth;
    this.accountContext = accountContext;
    void this.refreshApps();
  }
  api;
  auth;
  accountContext;
  groupAppsRequestVersion = 0;
  apps = signal(
    [],
    ...ngDevMode ? [{ debugName: "apps" }] : (
      /* istanbul ignore next */
      []
    )
  );
  myApps = signal(
    [],
    ...ngDevMode ? [{ debugName: "myApps" }] : (
      /* istanbul ignore next */
      []
    )
  );
  groupApps = signal(
    [],
    ...ngDevMode ? [{ debugName: "groupApps" }] : (
      /* istanbul ignore next */
      []
    )
  );
  groupAppsGroupId = signal(
    0,
    ...ngDevMode ? [{ debugName: "groupAppsGroupId" }] : (
      /* istanbul ignore next */
      []
    )
  );
  groupAppsLoading = signal(
    false,
    ...ngDevMode ? [{ debugName: "groupAppsLoading" }] : (
      /* istanbul ignore next */
      []
    )
  );
  groupAppsError = signal(
    null,
    ...ngDevMode ? [{ debugName: "groupAppsError" }] : (
      /* istanbul ignore next */
      []
    )
  );
  mySubscriptions = signal(
    [],
    ...ngDevMode ? [{ debugName: "mySubscriptions" }] : (
      /* istanbul ignore next */
      []
    )
  );
  paidOrderProductIds = signal(
    [],
    ...ngDevMode ? [{ debugName: "paidOrderProductIds" }] : (
      /* istanbul ignore next */
      []
    )
  );
  paidOrderPlanTypesByProductId = signal(
    {},
    ...ngDevMode ? [{ debugName: "paidOrderPlanTypesByProductId" }] : (
      /* istanbul ignore next */
      []
    )
  );
  loading = signal(
    false,
    ...ngDevMode ? [{ debugName: "loading" }] : (
      /* istanbul ignore next */
      []
    )
  );
  error = signal(
    null,
    ...ngDevMode ? [{ debugName: "error" }] : (
      /* istanbul ignore next */
      []
    )
  );
  paidOrderPlanTypeMap = computed(
    () => {
      const map = /* @__PURE__ */ new Map();
      const source = this.paidOrderPlanTypesByProductId();
      for (const [productId, planTypes] of Object.entries(source)) {
        const id = Number(productId);
        if (!Number.isFinite(id) || id <= 0) {
          continue;
        }
        const normalized = (planTypes ?? []).map((planType) => this.normalizePlanType(planType)).filter(Boolean);
        if (normalized.length > 0) {
          map.set(id, new Set(normalized));
        }
      }
      return map;
    },
    ...ngDevMode ? [{ debugName: "paidOrderPlanTypeMap" }] : (
      /* istanbul ignore next */
      []
    )
  );
  activeSubscriptionsByProductId = computed(
    () => {
      const now = Date.now();
      const map = /* @__PURE__ */ new Map();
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
        if (!Number.isFinite(currentEnd) || Number.isFinite(endMs) && endMs > currentEnd) {
          map.set(sub.productId, sub);
        }
      }
      return map;
    },
    ...ngDevMode ? [{ debugName: "activeSubscriptionsByProductId" }] : (
      /* istanbul ignore next */
      []
    )
  );
  remainingSubscriptionsByProductId = computed(
    () => {
      const map = /* @__PURE__ */ new Map();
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
        if (!Number.isFinite(currentStart) || Number.isFinite(nextStart) && nextStart > currentStart) {
          map.set(sub.productId, sub);
        }
      }
      return map;
    },
    ...ngDevMode ? [{ debugName: "remainingSubscriptionsByProductId" }] : (
      /* istanbul ignore next */
      []
    )
  );
  installedIds = computed(
    () => {
      const ids = new Set(this.activeSubscriptionsByProductId().keys());
      for (const app of this.myApps()) {
        if ((app.softwareAppId || 0) > 0) {
          ids.add(app.softwareAppId);
        }
      }
      return ids;
    },
    ...ngDevMode ? [{ debugName: "installedIds" }] : (
      /* istanbul ignore next */
      []
    )
  );
  subscribedApps = computed(
    () => {
      const mineById = new Map(this.myApps().map((app) => [app.softwareAppId, app]));
      const allById = new Map(this.apps().map((app) => [app.softwareAppId, app]));
      const paidIds = this.paidOrderProductIds();
      const paidPlanTypeMap = this.paidOrderPlanTypeMap();
      const merged = [];
      const mergedKeys = /* @__PURE__ */ new Set();
      for (const app of this.myApps()) {
        const paidPlanTypes = paidPlanTypeMap.get(app.softwareAppId);
        if (paidPlanTypes && !this.appMatchesPaidOrderPlan(app, paidPlanTypes)) {
          continue;
        }
        const subscription = this.activeSubscriptionsByProductId().get(app.softwareAppId);
        const planType = (app.planType || (subscription ? this.resolveSubscriptionPlanType(subscription) : "") || (Number(app.licenseCount || 0) > 1 ? "Group Plan" : "Individual Plan")).trim();
        if (this.normalizePlanType(planType) === "group-plan" && !this.hasPurchasedGroupPlan(app.softwareAppId)) {
          continue;
        }
        const key = this.resolveAppPlanKey(__spreadProps(__spreadValues({}, app), { planType }));
        if (mergedKeys.has(key)) {
          continue;
        }
        mergedKeys.add(key);
        merged.push(__spreadProps(__spreadValues({}, app), {
          isInstalled: true,
          launchUrl: app.launchUrl || void 0,
          planType,
          appPlanKey: key
        }));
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
        merged.push(__spreadProps(__spreadValues({}, source), {
          isInstalled: true,
          launchUrl: mine?.launchUrl || void 0,
          licenseStartOn: sub.startOn,
          licenseEndOn: sub.expiredOn,
          isLicenseExpired: sub.isExpired,
          planType,
          licenseCount: Math.max(1, Number(sub.noOfLicenses || 1)),
          appPlanKey: key
        }));
      }
      for (const app of this.myApps()) {
        const paidPlanTypes = paidPlanTypeMap.get(app.softwareAppId);
        if (paidPlanTypes && !this.appMatchesPaidOrderPlan(app, paidPlanTypes)) {
          continue;
        }
        const key = this.resolveAppPlanKey(app);
        const appPlanType = (app.planType || (Number(app.licenseCount || 1) > 1 ? "Group Plan" : "Individual Plan")).trim();
        if (this.normalizePlanType(appPlanType) === "group-plan" && !this.hasPurchasedGroupPlan(app.softwareAppId)) {
          continue;
        }
        if (mergedKeys.has(key)) {
          continue;
        }
        mergedKeys.add(key);
        merged.push(__spreadProps(__spreadValues({}, app), {
          isInstalled: true,
          launchUrl: app.launchUrl || void 0,
          appPlanKey: key
        }));
      }
      for (const productId of paidIds) {
        const app = allById.get(productId);
        if (!app) {
          continue;
        }
        const planTypes = Array.from(paidPlanTypeMap.get(productId) ?? /* @__PURE__ */ new Set());
        const fallbackPlanTypes = planTypes.length > 0 ? planTypes : [""];
        for (const planType of fallbackPlanTypes) {
          const label = this.denormalizePlanType(planType);
          const key = this.resolveAppPlanKey({ softwareAppId: productId, planType: label });
          if (mergedKeys.has(key)) {
            continue;
          }
          mergedKeys.add(key);
          merged.push(__spreadProps(__spreadValues({}, app), {
            isInstalled: true,
            launchUrl: void 0,
            planType: label || app.planType,
            appPlanKey: key
          }));
        }
      }
      return merged.sort((a, b) => a.name.localeCompare(b.name));
    },
    ...ngDevMode ? [{ debugName: "subscribedApps" }] : (
      /* istanbul ignore next */
      []
    )
  );
  groupSubscribedApps = computed(
    () => {
      const mergedKeys = /* @__PURE__ */ new Set();
      return this.groupApps().filter((app) => (app.softwareAppId || 0) > 0).map((app) => __spreadProps(__spreadValues({}, app), {
        isInstalled: true,
        planType: app.planType || "Group Plan",
        appPlanKey: this.resolveAppPlanKey({
          softwareAppId: app.softwareAppId,
          planType: app.planType || "Group Plan",
          appPlanKey: app.appPlanKey
        })
      })).filter((app) => {
        const key = app.appPlanKey || this.resolveAppPlanKey(app);
        if (mergedKeys.has(key)) {
          return false;
        }
        mergedKeys.add(key);
        return true;
      }).sort((a, b) => a.name.localeCompare(b.name));
    },
    ...ngDevMode ? [{ debugName: "groupSubscribedApps" }] : (
      /* istanbul ignore next */
      []
    )
  );
  syncAuth = effect(
    () => {
      void this.refreshApps();
      if (this.auth.isAuthenticated()) {
        void this.refreshMyApps();
      } else {
        this.myApps.set([]);
        this.mySubscriptions.set([]);
        this.paidOrderProductIds.set([]);
        this.paidOrderPlanTypesByProductId.set({});
      }
    },
    ...ngDevMode ? [{ debugName: "syncAuth" }] : (
      /* istanbul ignore next */
      []
    )
  );
  syncGroupContext = effect(
    () => {
      const groupId = this.accountContext.selectedGroupId();
      if (!this.auth.isAuthenticated() || groupId <= 0) {
        this.groupApps.set([]);
        this.groupAppsGroupId.set(0);
        this.groupAppsLoading.set(false);
        this.groupAppsError.set(null);
        return;
      }
      void this.refreshGroupApps(groupId);
    },
    ...ngDevMode ? [{ debugName: "syncGroupContext" }] : (
      /* istanbul ignore next */
      []
    )
  );
  isInstalled(softwareAppId) {
    return this.installedIds().has(softwareAppId);
  }
  isGroupPlanSubscribed(softwareAppId) {
    return this.findSubscribedPlanTypes(softwareAppId).some((planType) => this.normalizePlanType(planType) === "group-plan");
  }
  isIndividualPlanSubscribed(softwareAppId) {
    const planTypes = this.findSubscribedPlanTypes(softwareAppId);
    if (planTypes.length === 0) {
      return false;
    }
    return planTypes.some((planType) => this.normalizePlanType(planType) === "individual-plan") || !this.isGroupPlanSubscribed(softwareAppId) && this.isInstalled(softwareAppId);
  }
  canViewFromSoftwarePage(softwareAppId) {
    const hasIndividualPlan = this.isIndividualPlanSubscribed(softwareAppId);
    const hasGroupPlan = this.isGroupPlanSubscribed(softwareAppId);
    return !(hasIndividualPlan && hasGroupPlan);
  }
  getActiveSubscriptionForProduct(productId) {
    return this.activeSubscriptionsByProductId().get(productId) ?? null;
  }
  getRemainingLicensesForProduct(productId) {
    const sub = this.activeSubscriptionsByProductId().get(productId) ?? this.remainingSubscriptionsByProductId().get(productId);
    if (!sub) {
      return null;
    }
    return Math.max(0, Number(sub.noOfLicenses || 0));
  }
  refreshApps() {
    this.loading.set(true);
    this.error.set(null);
    return new Promise((resolve) => {
      this.api.getSoftwareApps().pipe(tap((apps) => this.apps.set(apps ?? [])), catchError((err) => {
        this.error.set("Unable to load apps.");
        this.apps.set([]);
        return of([]);
      }), finalize(() => {
        this.loading.set(false);
        resolve();
      })).subscribe();
    });
  }
  refreshMyApps() {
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
      }).pipe(tap((res) => {
        this.myApps.set(res.apps ?? []);
        const bySubscriptionId = /* @__PURE__ */ new Map();
        for (const sub of res.subscriptions ?? []) {
          if ((sub.subscriptionId || 0) > 0) {
            bySubscriptionId.set(sub.subscriptionId, sub);
          }
        }
        for (const sub of res.assignableSubscriptions ?? []) {
          if ((sub.subscriptionId || 0) > 0) {
            bySubscriptionId.set(sub.subscriptionId, sub);
          }
        }
        this.mySubscriptions.set(Array.from(bySubscriptionId.values()));
        const paidIds = (res.orders ?? []).filter((order) => order.paymentStatus === 2 && order.status === 2).flatMap((order) => order.items.map((item) => item.productId)).filter((id) => Number.isFinite(Number(id)) && Number(id) > 0);
        this.paidOrderProductIds.set(Array.from(new Set(paidIds)));
        this.paidOrderPlanTypesByProductId.set(this.resolvePaidOrderPlanTypes(res.orders ?? []));
      }), finalize(() => resolve())).subscribe();
    });
  }
  refreshGroupApps(groupId) {
    const requestVersion = ++this.groupAppsRequestVersion;
    if (!this.auth.isAuthenticated() || (groupId || 0) <= 0) {
      this.groupApps.set([]);
      this.groupAppsGroupId.set(0);
      this.groupAppsLoading.set(false);
      this.groupAppsError.set(null);
      return Promise.resolve();
    }
    this.groupAppsGroupId.set(groupId);
    this.groupAppsLoading.set(true);
    this.groupAppsError.set(null);
    return new Promise((resolve) => {
      this.api.getGroupSoftwareApps(groupId).pipe(tap((apps) => {
        if (requestVersion === this.groupAppsRequestVersion && this.accountContext.selectedGroupId() === groupId) {
          this.groupApps.set(apps ?? []);
          this.groupAppsError.set(null);
        }
      }), catchError(() => {
        if (requestVersion === this.groupAppsRequestVersion && this.accountContext.selectedGroupId() === groupId) {
          this.groupApps.set([]);
          this.groupAppsError.set("Unable to load assigned apps for this group. Please try again.");
        }
        return of([]);
      }), finalize(() => {
        if (requestVersion === this.groupAppsRequestVersion && this.accountContext.selectedGroupId() === groupId) {
          this.groupAppsLoading.set(false);
        }
        resolve();
      })).subscribe();
    });
  }
  install(softwareAppId) {
    if (!this.auth.isAuthenticated()) {
      this.error.set("Login required to add apps.");
      return;
    }
    this.loading.set(true);
    this.api.installSoftwareApp(softwareAppId).pipe(switchMap(() => this.api.getSoftwareApps()), tap((apps) => this.apps.set(apps ?? [])), switchMap(() => this.api.getMySoftwareApps()), tap((mine) => this.myApps.set(mine ?? [])), switchMap(() => this.api.getMySubscriptions()), tap((subs) => this.mySubscriptions.set(subs ?? [])), catchError(() => {
      this.error.set("Unable to install app.");
      return of(null);
    }), finalize(() => this.loading.set(false))).subscribe();
  }
  uninstall(softwareAppId) {
    if (!this.auth.isAuthenticated()) {
      this.error.set("Login required.");
      return;
    }
    this.loading.set(true);
    this.api.uninstallSoftwareApp(softwareAppId).pipe(switchMap(() => this.api.getSoftwareApps()), tap((apps) => this.apps.set(apps ?? [])), switchMap(() => this.api.getMySoftwareApps()), tap((mine) => this.myApps.set(mine ?? [])), switchMap(() => this.api.getMySubscriptions()), tap((subs) => this.mySubscriptions.set(subs ?? [])), catchError(() => {
      this.error.set("Unable to remove app.");
      return of(null);
    }), finalize(() => this.loading.set(false))).subscribe();
  }
  isSubscriptionUsable(sub, nowMs) {
    const endMs = Date.parse(sub.expiredOn);
    const notExpired = !Number.isFinite(endMs) || endMs > nowMs;
    const isPaid = !!sub.paymentId || !!(sub.razorPayPaymentId || "").trim();
    if (!notExpired) {
      return false;
    }
    if (sub.isExpired) {
      return false;
    }
    if (sub.isActive !== false) {
      return true;
    }
    return isPaid;
  }
  resolveSubscriptionPlanType(sub) {
    const planType = (sub.planType || "").trim();
    if (planType) {
      return planType;
    }
    return Number(sub.noOfLicenses || 0) > 1 ? "Group Plan" : "Individual Plan";
  }
  hasPurchasedGroupPlan(softwareAppId) {
    return this.mySubscriptions().some((subscription) => Number(subscription.productId || 0) === Number(softwareAppId || 0) && this.normalizePlanType(this.resolveSubscriptionPlanType(subscription)) === "group-plan");
  }
  findSubscribedPlanTypes(softwareAppId) {
    const productId = Number(softwareAppId || 0);
    if (productId <= 0) {
      return [];
    }
    const planTypes = [];
    const activeSubscription = this.activeSubscriptionsByProductId().get(productId);
    if (activeSubscription) {
      planTypes.push(this.resolveSubscriptionPlanType(activeSubscription));
    }
    for (const app of [...this.myApps(), ...this.subscribedApps(), ...this.groupSubscribedApps()]) {
      if (Number(app.softwareAppId || 0) === productId) {
        planTypes.push(app.planType || (Number(app.licenseCount || 1) > 1 ? "Group Plan" : "Individual Plan"));
      }
    }
    for (const planType of this.paidOrderPlanTypeMap().get(productId) ?? []) {
      planTypes.push(this.denormalizePlanType(planType));
    }
    return Array.from(new Set(planTypes.map((planType) => planType.trim()).filter(Boolean)));
  }
  resolvePaidOrderPlanTypes(orders) {
    const map = /* @__PURE__ */ new Map();
    for (const order of orders) {
      if (order.paymentStatus !== 2 || order.status !== 2) {
        continue;
      }
      for (const item of order.items ?? []) {
        const productId = Number(item.productId);
        const planType = this.normalizePlanType(item.planType || "");
        if (!Number.isFinite(productId) || productId <= 0 || !planType) {
          continue;
        }
        if (!map.has(productId)) {
          map.set(productId, /* @__PURE__ */ new Set());
        }
        map.get(productId).add(planType);
      }
    }
    const result = {};
    for (const [productId, planTypes] of map) {
      result[productId] = Array.from(planTypes);
    }
    return result;
  }
  appMatchesPaidOrderPlan(app, paidPlanTypes) {
    const planType = this.normalizePlanType(app.planType || "");
    if (planType) {
      return paidPlanTypes.has(planType);
    }
    const key = (app.appPlanKey || "").trim().toLowerCase();
    return Array.from(paidPlanTypes).some((paidPlanType) => key.endsWith(`:${paidPlanType}`));
  }
  normalizePlanType(planType) {
    return (planType || "").trim().toLowerCase().replace(/\s+/g, "-");
  }
  denormalizePlanType(planType) {
    if (planType === "group-plan") {
      return "Group Plan";
    }
    if (planType === "individual-plan") {
      return "Individual Plan";
    }
    return planType;
  }
  resolveAppPlanKey(app) {
    const planType = this.normalizePlanType(app.appPlanKey || app.planType || "plan");
    return `${Number(app.softwareAppId)}:${planType}`;
  }
  static \u0275fac = function SoftwareAppsService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _SoftwareAppsService)(\u0275\u0275inject(ApiService), \u0275\u0275inject(AuthService), \u0275\u0275inject(AccountContextService));
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _SoftwareAppsService, factory: _SoftwareAppsService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(SoftwareAppsService, [{
    type: Injectable,
    args: [{ providedIn: "root" }]
  }], () => [{ type: ApiService }, { type: AuthService }, { type: AccountContextService }], null);
})();

export {
  SoftwareAppsService
};
//# debugId=cdc6fd5e-6f97-524e-84ff-d0e420a53534
//# sourceMappingURL=chunk-A76ZHOA3.js.map
