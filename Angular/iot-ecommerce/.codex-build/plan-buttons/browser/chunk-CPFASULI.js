import {
  Injectable,
  setClassMetadata,
  signal,
  ɵɵdefineInjectable
} from "./chunk-HMWF3FOG.js";

// src/app/core/toast.service.ts
var ToastService = class _ToastService {
  message = signal(
    "",
    ...ngDevMode ? [{ debugName: "message" }] : (
      /* istanbul ignore next */
      []
    )
  );
  visible = signal(
    false,
    ...ngDevMode ? [{ debugName: "visible" }] : (
      /* istanbul ignore next */
      []
    )
  );
  show(message, durationMs = 2500) {
    this.message.set(message);
    this.visible.set(true);
    window.setTimeout(() => this.visible.set(false), durationMs);
  }
  static \u0275fac = function ToastService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _ToastService)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _ToastService, factory: _ToastService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(ToastService, [{
    type: Injectable,
    args: [{ providedIn: "root" }]
  }], null, null);
})();

export {
  ToastService
};
//# debugId=6b9406b0-f5e9-5b61-8773-e2d83036d62e
//# sourceMappingURL=chunk-CPFASULI.js.map
