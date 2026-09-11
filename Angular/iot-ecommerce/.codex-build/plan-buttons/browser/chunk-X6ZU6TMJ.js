import {
  Injectable,
  computed,
  setClassMetadata,
  signal,
  ɵɵdefineInjectable
} from "./chunk-HMWF3FOG.js";

// src/app/core/account-context.service.ts
var AccountContextService = class _AccountContextService {
  storageKey = "prista:selected-group-account";
  selectedGroupSignal = signal(
    this.readStoredGroup(),
    ...ngDevMode ? [{ debugName: "selectedGroupSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  selectedGroup = this.selectedGroupSignal.asReadonly();
  selectedGroupId = computed(
    () => this.selectedGroupSignal()?.groupId ?? 0,
    ...ngDevMode ? [{ debugName: "selectedGroupId" }] : (
      /* istanbul ignore next */
      []
    )
  );
  isGroupAccount = computed(
    () => this.selectedGroupId() > 0,
    ...ngDevMode ? [{ debugName: "isGroupAccount" }] : (
      /* istanbul ignore next */
      []
    )
  );
  selectGroup(group) {
    this.selectedGroupSignal.set(group);
    this.writeStoredGroup(group);
  }
  clearGroup() {
    this.selectedGroupSignal.set(null);
    this.removeStoredGroup();
  }
  syncGroups(groups) {
    const selectedId = this.selectedGroupId();
    if (selectedId <= 0) {
      return;
    }
    const latest = groups.find((group) => group.groupId === selectedId && group.isActive !== false);
    if (!latest) {
      this.clearGroup();
      return;
    }
    this.selectGroup(latest);
  }
  readStoredGroup() {
    if (typeof localStorage === "undefined") {
      return null;
    }
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      return Number(parsed?.groupId || 0) > 0 ? parsed : null;
    } catch {
      return null;
    }
  }
  writeStoredGroup(group) {
    if (typeof localStorage === "undefined") {
      return;
    }
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(group));
    } catch {
    }
  }
  removeStoredGroup() {
    if (typeof localStorage === "undefined") {
      return;
    }
    try {
      localStorage.removeItem(this.storageKey);
    } catch {
    }
  }
  static \u0275fac = function AccountContextService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountContextService)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _AccountContextService, factory: _AccountContextService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountContextService, [{
    type: Injectable,
    args: [{ providedIn: "root" }]
  }], null, null);
})();

export {
  AccountContextService
};
//# debugId=8e23dff6-80b2-54e2-b626-29a4c3c3734a
//# sourceMappingURL=chunk-X6ZU6TMJ.js.map
