import {
  ApiService
} from "./chunk-5YBYGT4Z.js";
import {
  AuthService,
  HttpClient,
  appConfigValues
} from "./chunk-R74ERU33.js";
import {
  Injectable,
  catchError,
  computed,
  effect,
  finalize,
  inject,
  map,
  of,
  setClassMetadata,
  signal,
  ɵɵdefineInjectable
} from "./chunk-HMWF3FOG.js";
import {
  __spreadProps,
  __spreadValues
} from "./chunk-7OWJBBAS.js";

// src/app/core/notifications.service.ts
var NotificationsService = class _NotificationsService {
  http = inject(HttpClient);
  auth = inject(AuthService);
  api = inject(ApiService);
  notificationSignal = signal(
    [],
    ...ngDevMode ? [{ debugName: "notificationSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  inviteActionSignal = signal(
    0,
    ...ngDevMode ? [{ debugName: "inviteActionSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  groupInviteChangeSignal = signal(
    0,
    ...ngDevMode ? [{ debugName: "groupInviteChangeSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  nowSignal = signal(
    Date.now(),
    ...ngDevMode ? [{ debugName: "nowSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  pendingDisplayedReadIds = /* @__PURE__ */ new Set();
  displayedReadDelayMs = 1200;
  loadedForUserId = 0;
  items = computed(
    () => {
      const now = this.nowSignal();
      return this.notificationSignal().map((item) => __spreadProps(__spreadValues({}, item), {
        time: this.relativeTime(item.createdAtUtc, now)
      }));
    },
    ...ngDevMode ? [{ debugName: "items" }] : (
      /* istanbul ignore next */
      []
    )
  );
  unreadCount = computed(
    () => this.notificationSignal().filter((item) => item.unread).length,
    ...ngDevMode ? [{ debugName: "unreadCount" }] : (
      /* istanbul ignore next */
      []
    )
  );
  recentItems = computed(
    () => this.items().slice(0, 5),
    ...ngDevMode ? [{ debugName: "recentItems" }] : (
      /* istanbul ignore next */
      []
    )
  );
  activeInviteActionId = computed(
    () => this.inviteActionSignal(),
    ...ngDevMode ? [{ debugName: "activeInviteActionId" }] : (
      /* istanbul ignore next */
      []
    )
  );
  groupInviteChangeVersion = computed(
    () => this.groupInviteChangeSignal(),
    ...ngDevMode ? [{ debugName: "groupInviteChangeVersion" }] : (
      /* istanbul ignore next */
      []
    )
  );
  constructor() {
    if (typeof window !== "undefined") {
      window.setInterval(() => this.nowSignal.set(Date.now()), 6e4);
    }
  }
  syncForSession = effect(
    () => {
      const isAuthenticated = this.auth.isAuthenticated();
      const userId = this.auth.currentUserId();
      if (!isAuthenticated || !userId) {
        this.loadedForUserId = 0;
        this.notificationSignal.set([]);
        return;
      }
      if (this.loadedForUserId === userId) {
        return;
      }
      this.loadedForUserId = userId;
      this.refresh();
    },
    ...ngDevMode ? [{ debugName: "syncForSession" }] : (
      /* istanbul ignore next */
      []
    )
  );
  refresh() {
    if (!this.auth.isAuthenticated()) {
      this.notificationSignal.set([]);
      return;
    }
    this.http.get(`${appConfigValues.apiBaseUrl}/notifications`).pipe(map((items) => (items ?? []).map((item) => this.mapNotification(item))), catchError(() => of([]))).subscribe((items) => this.notificationSignal.set(items));
  }
  markRead(id) {
    this.notificationSignal.update((items) => items.map((item) => item.id === id ? __spreadProps(__spreadValues({}, item), { unread: false }) : item));
    if (id < 0) {
      this.rememberDisplayedInviteRead(Math.abs(id));
      return;
    }
    this.http.put(`${appConfigValues.apiBaseUrl}/notifications/${id}/read`, {}).subscribe({ error: () => void 0 });
  }
  markAllRead() {
    this.notificationSignal.update((items) => items.map((item) => __spreadProps(__spreadValues({}, item), { unread: false })));
    this.notificationSignal().filter((item) => item.isGroupInviteRequest).forEach((item) => this.rememberDisplayedInviteRead(item.groupInviteId ?? Math.abs(item.id)));
    this.http.put(`${appConfigValues.apiBaseUrl}/notifications/read-all`, {}).subscribe({ error: () => void 0 });
  }
  markDisplayedUnreadAsRead() {
    const unreadItems = this.notificationSignal().filter((item) => item.unread);
    if (unreadItems.length === 0)
      return;
    const idsToMark = unreadItems.map((item) => item.id).filter((id) => !this.pendingDisplayedReadIds.has(id));
    if (idsToMark.length === 0)
      return;
    idsToMark.forEach((id) => this.pendingDisplayedReadIds.add(id));
    window.setTimeout(() => {
      this.notificationSignal.update((items) => items.map((item) => idsToMark.includes(item.id) ? __spreadProps(__spreadValues({}, item), { unread: false }) : item));
      idsToMark.forEach((id) => {
        this.pendingDisplayedReadIds.delete(id);
        if (id < 0) {
          this.rememberDisplayedInviteRead(Math.abs(id));
          return;
        }
        this.http.put(`${appConfigValues.apiBaseUrl}/notifications/${id}/read`, {}).subscribe({ error: () => void 0 });
      });
    }, this.displayedReadDelayMs);
  }
  acceptGroupInvite(item) {
    const inviteId = Number(item.groupInviteId ?? Math.abs(item.id));
    if (!item.isGroupInviteRequest || inviteId <= 0 || this.inviteActionSignal())
      return;
    this.inviteActionSignal.set(inviteId);
    this.api.acceptGroupInvite(inviteId).pipe(finalize(() => this.inviteActionSignal.set(0))).subscribe({
      next: () => {
        this.groupInviteChangeSignal.update((value) => value + 1);
        this.refresh();
      },
      error: () => void 0
    });
  }
  deleteGroupInvite(item) {
    const inviteId = Number(item.groupInviteId ?? Math.abs(item.id));
    if (!item.isGroupInviteRequest || inviteId <= 0 || this.inviteActionSignal())
      return;
    this.inviteActionSignal.set(inviteId);
    this.api.deleteGroupInvite(inviteId).pipe(finalize(() => this.inviteActionSignal.set(0))).subscribe({
      next: () => {
        this.groupInviteChangeSignal.update((value) => value + 1);
        this.refresh();
      },
      error: () => void 0
    });
  }
  mapNotification(item) {
    const category = this.normalizeCategory(item.category);
    const id = Number(item.id ?? 0);
    const groupInviteId = Number(item.groupInviteId ?? 0) || void 0;
    const isGroupInviteRequest = item.isGroupInviteRequest === true;
    return {
      id,
      title: String(item.title ?? "Notification"),
      message: String(item.message ?? ""),
      time: this.relativeTime(item.createdAtUtc, this.nowSignal()),
      createdAtUtc: item.createdAtUtc,
      category,
      unread: isGroupInviteRequest ? !this.hasDisplayedInviteRead(groupInviteId ?? Math.abs(id)) : item.unread !== false,
      avatarText: category === "License" ? "LC" : category.slice(0, 2).toUpperCase(),
      actionLabel: item.actionLabel,
      actionUrl: item.actionUrl,
      groupInviteId,
      groupId: Number(item.groupId ?? 0) || void 0,
      groupName: item.groupName,
      invitedBy: item.invitedBy,
      isGroupInviteRequest
    };
  }
  normalizeCategory(value) {
    const normalized = (value ?? "").trim().toLowerCase();
    if (normalized === "order")
      return "Order";
    if (normalized === "license")
      return "License";
    if (normalized === "offer")
      return "Offer";
    if (normalized === "support")
      return "Support";
    if (normalized === "security")
      return "Security";
    if (normalized === "group")
      return "Group";
    if (normalized === "chat")
      return "Chat";
    return "License";
  }
  relativeTime(value, now = Date.now()) {
    const created = this.parseServerUtc(value);
    if (!Number.isFinite(created))
      return "Just now";
    const diffMs = now - created;
    const minutes = Math.max(0, Math.floor(diffMs / 6e4));
    if (minutes < 1)
      return "Just now";
    if (minutes < 60)
      return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24)
      return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.floor(hours / 24);
    return days === 1 ? "Yesterday" : `${days} days ago`;
  }
  parseServerUtc(value) {
    const trimmed = (value ?? "").trim();
    if (!trimmed)
      return Number.NaN;
    const hasTimeZone = /(?:z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
    return Date.parse(hasTimeZone ? trimmed : `${trimmed}Z`);
  }
  displayedInviteReadKey() {
    return `pristatech.displayedInviteReads.${this.auth.currentUserId() || "guest"}`;
  }
  displayedInviteReads() {
    if (typeof localStorage === "undefined")
      return /* @__PURE__ */ new Set();
    try {
      const raw = localStorage.getItem(this.displayedInviteReadKey());
      const ids = JSON.parse(raw || "[]");
      return new Set(Array.isArray(ids) ? ids.map((id) => Number(id)).filter((id) => id > 0) : []);
    } catch {
      return /* @__PURE__ */ new Set();
    }
  }
  hasDisplayedInviteRead(inviteId) {
    if (!Number.isFinite(inviteId) || inviteId <= 0)
      return false;
    return this.displayedInviteReads().has(inviteId);
  }
  rememberDisplayedInviteRead(inviteId) {
    if (!Number.isFinite(inviteId) || inviteId <= 0 || typeof localStorage === "undefined")
      return;
    const ids = this.displayedInviteReads();
    ids.add(inviteId);
    localStorage.setItem(this.displayedInviteReadKey(), JSON.stringify([...ids]));
  }
  static \u0275fac = function NotificationsService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _NotificationsService)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _NotificationsService, factory: _NotificationsService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(NotificationsService, [{
    type: Injectable,
    args: [{ providedIn: "root" }]
  }], () => [], null);
})();

export {
  NotificationsService
};
//# debugId=e6499e3e-2a14-568a-821a-1d658424981c
//# sourceMappingURL=chunk-MFSLEK32.js.map
