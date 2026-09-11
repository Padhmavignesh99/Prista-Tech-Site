import {
  Router
} from "./chunk-CGYYL5IW.js";
import {
  AuthService,
  HttpClient,
  appConfigValues
} from "./chunk-R74ERU33.js";
import {
  Injectable,
  effect,
  inject,
  setClassMetadata,
  ɵɵdefineInjectable
} from "./chunk-HMWF3FOG.js";
import {
  Capacitor,
  registerPlugin
} from "./chunk-Z3WJJQMP.js";

// node_modules/@capacitor/local-notifications/dist/esm/definitions.js
var Weekday;
(function(Weekday2) {
  Weekday2[Weekday2["Sunday"] = 1] = "Sunday";
  Weekday2[Weekday2["Monday"] = 2] = "Monday";
  Weekday2[Weekday2["Tuesday"] = 3] = "Tuesday";
  Weekday2[Weekday2["Wednesday"] = 4] = "Wednesday";
  Weekday2[Weekday2["Thursday"] = 5] = "Thursday";
  Weekday2[Weekday2["Friday"] = 6] = "Friday";
  Weekday2[Weekday2["Saturday"] = 7] = "Saturday";
})(Weekday || (Weekday = {}));

// node_modules/@capacitor/local-notifications/dist/esm/index.js
var LocalNotifications = registerPlugin("LocalNotifications", {
  web: () => import("./chunk-HV62FCNK.js").then((m) => new m.LocalNotificationsWeb())
});

// node_modules/@capacitor/push-notifications/dist/esm/index.js
var PushNotifications = registerPlugin("PushNotifications", {});

// src/app/core/native-push.service.ts
var NativePushService = class _NativePushService {
  http = inject(HttpClient);
  auth = inject(AuthService);
  router = inject(Router);
  listeners = [];
  listenersReady = false;
  registeredToken = "";
  constructor() {
    effect(() => {
      if (!Capacitor.isNativePlatform() || !this.auth.isAuthenticated())
        return;
      void this.initialize();
    });
  }
  async requestPermissionAndRegister() {
    if (!Capacitor.isNativePlatform() || !this.auth.isAuthenticated())
      return false;
    await this.initialize();
    let permission = await PushNotifications.checkPermissions();
    if (permission.receive === "prompt" || permission.receive === "prompt-with-rationale")
      permission = await PushNotifications.requestPermissions();
    if (permission.receive !== "granted")
      return false;
    await PushNotifications.register();
    return true;
  }
  async initialize() {
    if (this.listenersReady) {
      const permission2 = await PushNotifications.checkPermissions();
      if (permission2.receive === "granted")
        await PushNotifications.register();
      return;
    }
    this.listenersReady = true;
    this.listeners.push(await PushNotifications.addListener("registration", ({ value }) => this.registerToken(value)));
    this.listeners.push(await PushNotifications.addListener("registrationError", () => {
      this.registeredToken = "";
    }));
    this.listeners.push(await PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
      const actionUrl = String(notification.data?.["actionUrl"] ?? notification.data?.["ActionUrl"] ?? "");
      if (actionUrl.startsWith("/chat"))
        void this.router.navigateByUrl(actionUrl);
    }));
    const permission = await PushNotifications.checkPermissions();
    if (permission.receive === "granted")
      await PushNotifications.register();
  }
  registerToken(token) {
    const normalized = token.trim();
    if (!normalized || normalized === this.registeredToken || !this.auth.isAuthenticated())
      return;
    const platform = Capacitor.getPlatform();
    if (platform !== "android" && platform !== "ios")
      return;
    this.http.post(`${appConfigValues.apiBaseUrl}/notifications/push/devices`, {
      token: normalized,
      platform,
      deviceName: `${platform === "ios" ? "iOS" : "Android"} \xB7 ${navigator.userAgent.slice(0, 120)}`
    }).subscribe({
      next: () => {
        this.registeredToken = normalized;
      },
      error: () => {
        this.registeredToken = "";
      }
    });
  }
  static \u0275fac = function NativePushService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _NativePushService)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _NativePushService, factory: _NativePushService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(NativePushService, [{
    type: Injectable,
    args: [{ providedIn: "root" }]
  }], () => [], null);
})();

export {
  LocalNotifications,
  NativePushService
};
//# debugId=d1f2a368-bf2b-5e1f-8e13-c4e60b4d2d61
//# sourceMappingURL=chunk-A3BSKXZT.js.map
