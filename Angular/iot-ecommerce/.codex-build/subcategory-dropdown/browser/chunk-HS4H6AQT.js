import {
  Injectable,
  setClassMetadata,
  signal,
  ɵɵdefineInjectable
} from "./chunk-HMWF3FOG.js";

// src/app/core/confirm-dialog.service.ts
var ConfirmDialogService = class _ConfirmDialogService {
  dialogState = signal(
    null,
    ...ngDevMode ? [{ debugName: "dialogState" }] : (
      /* istanbul ignore next */
      []
    )
  );
  dialog = this.dialogState.asReadonly();
  confirm(options) {
    return new Promise((resolve) => {
      this.dialogState.set({
        title: options.title,
        message: options.message,
        confirmText: options.confirmText ?? "Yes",
        cancelText: options.cancelText ?? "No",
        destructive: options.destructive ?? false,
        resolve
      });
    });
  }
  close(result) {
    const current = this.dialogState();
    if (!current) {
      return;
    }
    this.dialogState.set(null);
    current.resolve(result);
  }
  static \u0275fac = function ConfirmDialogService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _ConfirmDialogService)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _ConfirmDialogService, factory: _ConfirmDialogService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(ConfirmDialogService, [{
    type: Injectable,
    args: [{ providedIn: "root" }]
  }], null, null);
})();

export {
  ConfirmDialogService
};
//# debugId=1d41f668-00a2-5062-8f09-0447b96601cb
//# sourceMappingURL=chunk-HS4H6AQT.js.map
