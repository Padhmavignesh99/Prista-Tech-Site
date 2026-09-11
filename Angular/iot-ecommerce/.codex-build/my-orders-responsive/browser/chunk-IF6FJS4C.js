import {
  AccountAssignLicenseFormPageComponent
} from "./chunk-DRVNQNE6.js";
import "./chunk-Z7I5M446.js";
import "./chunk-X6ZU6TMJ.js";
import {
  ConfirmDialogService
} from "./chunk-HS4H6AQT.js";
import {
  DefaultValueAccessor,
  FormsModule,
  NgControlStatus,
  NgModel,
  NgSelectOption,
  SelectControlValueAccessor,
  ɵNgSelectMultipleOption
} from "./chunk-5MLGFKKX.js";
import {
  ApiService
} from "./chunk-JATLN4LS.js";
import {
  Router,
  RouterLink
} from "./chunk-TMD57DAQ.js";
import "./chunk-T5JTNMUP.js";
import {
  ChangeDetectorRef,
  Component,
  HostListener,
  inject,
  setClassMetadata,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵcontrol,
  ɵɵcontrolCreate,
  ɵɵdefineComponent,
  ɵɵelement,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵgetCurrentView,
  ɵɵlistener,
  ɵɵnextContext,
  ɵɵproperty,
  ɵɵrepeater,
  ɵɵrepeaterCreate,
  ɵɵresetView,
  ɵɵresolveDocument,
  ɵɵrestoreView,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtextInterpolate1,
  ɵɵtextInterpolate2,
  ɵɵtwoWayBindingSet,
  ɵɵtwoWayListener,
  ɵɵtwoWayProperty
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import "./chunk-7OWJBBAS.js";

// src/app/pages/account-assign-licenses.page.ts
var _forTrack0 = ($index, $item) => $item.groupId;
var _forTrack1 = ($index, $item) => $item.subscriptionId;
var _forTrack2 = ($index, $item) => $item.assignLicenseId;
function AccountAssignLicensesPageComponent_For_92_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 25);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const group_r1 = ctx.$implicit;
    \u0275\u0275property("ngValue", group_r1.groupId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(group_r1.name);
  }
}
function AccountAssignLicensesPageComponent_For_97_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 25);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const sub_r2 = ctx.$implicit;
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275property("ngValue", sub_r2.subscriptionId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.getSubscriptionAppName(sub_r2));
  }
}
function AccountAssignLicensesPageComponent_For_102_For_37_Template(rf, ctx) {
  if (rf & 1) {
    const _r5 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 41)(1, "div", 43)(2, "i");
    \u0275\u0275text(3, "person");
    \u0275\u0275elementEnd();
    \u0275\u0275element(4, "em");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "div", 44)(6, "div")(7, "code");
    \u0275\u0275text(8);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "strong");
    \u0275\u0275text(10);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(11, "p");
    \u0275\u0275text(12, "Team member ");
    \u0275\u0275elementStart(13, "b");
    \u0275\u0275text(14, "\u2022");
    \u0275\u0275elementEnd();
    \u0275\u0275text(15);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(16, "div", 45)(17, "button", 46);
    \u0275\u0275listener("click", function AccountAssignLicensesPageComponent_For_102_For_37_Template_button_click_17_listener() {
      const item_r6 = \u0275\u0275restoreView(_r5).$implicit;
      const ctx_r2 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r2.editAssign(item_r6));
    });
    \u0275\u0275elementStart(18, "i");
    \u0275\u0275text(19, "edit");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(20, "button", 47);
    \u0275\u0275listener("click", function AccountAssignLicensesPageComponent_For_102_For_37_Template_button_click_20_listener() {
      const item_r6 = \u0275\u0275restoreView(_r5).$implicit;
      const ctx_r2 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r2.deleteAssign(item_r6));
    });
    \u0275\u0275elementStart(21, "i");
    \u0275\u0275text(22, "delete");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(23, "div", 48)(24, "span");
    \u0275\u0275element(25, "em");
    \u0275\u0275text(26);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(27, "small");
    \u0275\u0275text(28, "Assigned");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const item_r6 = ctx.$implicit;
    const ctx_r2 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(8);
    \u0275\u0275textInterpolate(ctx_r2.employeeCode(item_r6));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r2.employeeName(item_r6));
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate1(" ", ctx_r2.getGroupLabel(item_r6));
    \u0275\u0275advance(11);
    \u0275\u0275textInterpolate(ctx_r2.getLicenseBundleName(item_r6));
  }
}
function AccountAssignLicensesPageComponent_For_102_Template(rf, ctx) {
  if (rf & 1) {
    const _r4 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 29)(1, "header", 33)(2, "div", 34)(3, "span", 35);
    \u0275\u0275text(4, "\u26A1");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "div")(6, "div", 36)(7, "h2");
    \u0275\u0275text(8);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "span");
    \u0275\u0275text(10, "Active");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(11, "p");
    \u0275\u0275text(12);
    \u0275\u0275elementStart(13, "b");
    \u0275\u0275text(14, "\u2022");
    \u0275\u0275elementEnd();
    \u0275\u0275text(15);
    \u0275\u0275elementStart(16, "b");
    \u0275\u0275text(17, "\u2022");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "strong");
    \u0275\u0275text(19);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(20, "b");
    \u0275\u0275text(21, "\u2022");
    \u0275\u0275elementEnd();
    \u0275\u0275text(22);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(23, "div", 37)(24, "div")(25, "span");
    \u0275\u0275text(26);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(27, "small");
    \u0275\u0275text(28);
    \u0275\u0275elementEnd()();
    \u0275\u0275element(29, "progress", 38);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(30, "div", 39)(31, "b");
    \u0275\u0275text(32);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(33, "span");
    \u0275\u0275text(34, "showing active seats");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(35, "div", 40);
    \u0275\u0275repeaterCreate(36, AccountAssignLicensesPageComponent_For_102_For_37_Template, 29, 4, "article", 41, _forTrack2);
    \u0275\u0275elementStart(38, "button", 42);
    \u0275\u0275listener("click", function AccountAssignLicensesPageComponent_For_102_Template_button_click_38_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.openAssignmentModal());
    });
    \u0275\u0275elementStart(39, "i");
    \u0275\u0275text(40, "add");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(41, "span")(42, "b");
    \u0275\u0275text(43, "Assign Available Seat");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(44, "small");
    \u0275\u0275text(45);
    \u0275\u0275elementEnd()()()()();
  }
  if (rf & 2) {
    const section_r7 = ctx.$implicit;
    \u0275\u0275advance(8);
    \u0275\u0275textInterpolate(section_r7.name);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("", section_r7.bundle, " ");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(" ", section_r7.assigned, " assigned ");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("", section_r7.remaining, " remaining");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1(" ", section_r7.total, " total licenses");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate2("", section_r7.groupCount, " ", section_r7.groupCount === 1 ? "group" : "groups", " assigned");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("\u2022 \xA0 Renews ", section_r7.expiry);
    \u0275\u0275advance();
    \u0275\u0275property("value", section_r7.assigned)("max", section_r7.total || 1);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2("Allocated Team Members (", section_r7.assigned, " of ", section_r7.total, ")");
    \u0275\u0275advance(4);
    \u0275\u0275repeater(section_r7.items);
    \u0275\u0275advance(9);
    \u0275\u0275textInterpolate1("", section_r7.remaining, " seats currently idle");
  }
}
function AccountAssignLicensesPageComponent_Conditional_103_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 30);
    \u0275\u0275text(1, "Loading assignments\u2026");
    \u0275\u0275elementEnd();
  }
}
function AccountAssignLicensesPageComponent_Conditional_104_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 31);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.error);
  }
}
function AccountAssignLicensesPageComponent_Conditional_105_Template(rf, ctx) {
  if (rf & 1) {
    const _r8 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 49);
    \u0275\u0275listener("click", function AccountAssignLicensesPageComponent_Conditional_105_Template_div_click_0_listener() {
      \u0275\u0275restoreView(_r8);
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.closeAssignmentModal());
    });
    \u0275\u0275elementStart(1, "section", 50);
    \u0275\u0275listener("click", function AccountAssignLicensesPageComponent_Conditional_105_Template_section_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "button", 51);
    \u0275\u0275listener("click", function AccountAssignLicensesPageComponent_Conditional_105_Template_button_click_2_listener() {
      \u0275\u0275restoreView(_r8);
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.closeAssignmentModal());
    });
    \u0275\u0275elementStart(3, "i");
    \u0275\u0275text(4, "close");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(5, "app-account-assign-license-form-page", 52);
    \u0275\u0275listener("assignmentSaved", function AccountAssignLicensesPageComponent_Conditional_105_Template_app_account_assign_license_form_page_assignmentSaved_5_listener() {
      \u0275\u0275restoreView(_r8);
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.assignmentCreated());
    })("dismissed", function AccountAssignLicensesPageComponent_Conditional_105_Template_app_account_assign_license_form_page_dismissed_5_listener() {
      \u0275\u0275restoreView(_r8);
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.closeAssignmentModal());
    });
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    \u0275\u0275advance(5);
    \u0275\u0275property("embedded", true);
  }
}
var AccountAssignLicensesPageComponent = class _AccountAssignLicensesPageComponent {
  api = inject(ApiService);
  router = inject(Router);
  confirm = inject(ConfirmDialogService);
  cdr = inject(ChangeDetectorRef);
  items = [];
  employees = [];
  subscriptions = [];
  groups = [];
  search = "";
  groupFilter = 0;
  licenseFilter = 0;
  loading = false;
  error = "";
  assignmentModalOpen = false;
  get appSections() {
    const q = this.search.trim().toLowerCase();
    return this.subscribedAppWiseSubscriptions().filter((s) => !this.licenseFilter || s.subscriptionId === this.licenseFilter).map((s) => {
      const all = this.activeItems().filter((i) => i.subscriptionId === s.subscriptionId);
      const items = all.filter((i) => (!this.groupFilter || Number(i.groupId) === Number(this.groupFilter)) && (!q || `${this.employeeName(i)} ${this.employeeCode(i)} ${this.getGroupLabel(i)} ${this.getLicenseBundleName(i)} ${s.productTitle}`.toLowerCase().includes(q)));
      return { subscriptionId: s.subscriptionId, name: this.getSubscriptionAppName(s), bundle: s.licenseBundleName?.trim() || "Group Plan", total: this.total(s), assigned: this.assigned(s, all.length), remaining: this.remaining(s, all.length), groupCount: new Set(all.map((i) => i.groupId).filter(Boolean)).size, items, expiry: this.formatDate(s.expiredOn) };
    }).filter((s) => (!this.groupFilter || s.items.length > 0) && (!q || s.items.length > 0 || s.name.toLowerCase().includes(q)));
  }
  get totalAllowedLicenses() {
    return this.subscribedAppWiseSubscriptions().reduce((n, s) => n + this.total(s), 0);
  }
  get totalAssignedLicenses() {
    return this.subscribedAppWiseSubscriptions().reduce((n, s) => n + this.assigned(s, this.activeItems().filter((i) => i.subscriptionId === s.subscriptionId).length), 0);
  }
  get remainingLicenses() {
    return Math.max(0, this.totalAllowedLicenses - this.totalAssignedLicenses);
  }
  get totalGroupPlanApps() {
    return new Set(this.subscribedAppWiseSubscriptions().map((s) => Number(s.productId)).filter((id) => id > 0)).size;
  }
  get usagePercent() {
    return this.totalAllowedLicenses ? Math.round(this.totalAssignedLicenses / this.totalAllowedLicenses * 100) : 0;
  }
  get assignedGroupCount() {
    return new Set(this.activeItems().map((i) => i.groupId).filter(Boolean)).size;
  }
  ngOnInit() {
    this.loading = true;
    this.error = "";
    this.api.getAssignLicensePageData().subscribe({ next: (d) => {
      this.employees = d.members ?? [];
      this.subscriptions = d.licenses ?? [];
      this.items = d.assignments ?? [];
      this.groups = d.groups ?? [];
      this.loading = false;
      this.cdr.detectChanges();
    }, error: (e) => {
      this.error = Number(e?.status) === 401 ? "Your session expired. Please sign in again." : "Unable to load license allocations.";
      this.loading = false;
      this.cdr.detectChanges();
    } });
  }
  subscribedAppWiseSubscriptions() {
    const now = Date.now();
    return this.subscriptions.filter((s) => s.isActive !== false && !s.isExpired && (!Number.isFinite(Date.parse(s.expiredOn)) || Date.parse(s.expiredOn) > now) && ((s.planType || "").toLowerCase().includes("group") || Math.max(+s.noOfLicensesAssigned || 0, +s.noOfLicenses || 0) > 1)).sort((a, b) => Date.parse(b.startOn) - Date.parse(a.startOn));
  }
  getSubscriptionAppName(s) {
    return s.productTitle?.trim() || `License #${s.subscriptionId}`;
  }
  getGroupLabel(i) {
    return this.groups.find((g) => Number(g.groupId) === Number(i.groupId))?.name || (i.groupId ? `Group #${i.groupId}` : "No group");
  }
  employeeCode(i) {
    return i.empCode?.trim() || this.employees.find((e) => e.empId === i.empId)?.empCode || `EMP-${i.empId || i.tenantUserId}`;
  }
  employeeName(i) {
    return i.employeeName?.trim() || (() => {
      const e = this.employees.find((x) => x.empId === i.empId);
      return e ? `${e.firstName || ""} ${e.lastName || ""}`.trim() : i.employeeEmail || `User ${i.tenantUserId}`;
    })();
  }
  getLicenseBundleName(i) {
    const app = i.productTitle?.trim() || this.subscriptions.find((s) => s.subscriptionId === i.subscriptionId)?.productTitle?.trim() || "App";
    return i.licenseBundleName?.trim() || this.subscriptions.find((s) => s.subscriptionId === i.subscriptionId)?.licenseBundleName?.trim() || `${app}'s Licenses`;
  }
  editAssign(i) {
    this.router.navigateByUrl(`/account/user/${i.assignLicenseId}/edit`);
  }
  async deleteAssign(i) {
    if (!await this.confirm.confirm({ title: "Delete Assignment", message: `Delete the license assigned to ${this.employeeName(i)}?`, confirmText: "Delete", cancelText: "Cancel", destructive: true }))
      return;
    this.api.deleteAssignLicense(i.assignLicenseId, i.groupId).subscribe({ next: () => this.ngOnInit() });
  }
  openAssignmentModal() {
    this.assignmentModalOpen = true;
    document.body.style.overflow = "hidden";
  }
  closeAssignmentModal() {
    this.assignmentModalOpen = false;
    document.body.style.overflow = "";
  }
  assignmentCreated() {
    this.closeAssignmentModal();
    this.ngOnInit();
  }
  onEscape() {
    if (this.assignmentModalOpen)
      this.closeAssignmentModal();
  }
  ngOnDestroy() {
    document.body.style.overflow = "";
  }
  activeItems() {
    return this.items.filter((i) => i.isActive !== false);
  }
  total(s) {
    return Math.max(0, +s.noOfLicensesAssigned || 0, +s.noOfLicenses || 0);
  }
  assigned(s, count) {
    return Math.min(this.total(s), Math.max(count, this.total(s) - Math.max(0, +s.noOfLicenses || 0)));
  }
  remaining(s, count) {
    return Math.max(0, this.total(s) - this.assigned(s, count));
  }
  formatDate(v) {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? "N/A" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  static \u0275fac = function AccountAssignLicensesPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountAssignLicensesPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountAssignLicensesPageComponent, selectors: [["app-account-assign-licenses-page"]], hostBindings: function AccountAssignLicensesPageComponent_HostBindings(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275listener("keydown.escape", function AccountAssignLicensesPageComponent_keydown_escape_HostBindingHandler() {
        return ctx.onEscape();
      }, \u0275\u0275resolveDocument);
    }
  }, decls: 106, vars: 15, consts: [[1, "license-page"], [1, "breadcrumb"], ["routerLink", "/account"], [1, "page-header"], [1, "title-line"], [1, "desktop-title"], [1, "mobile-title"], [1, "tier"], [1, "header-actions"], ["type", "button", 1, "export"], ["type", "button", 1, "primary", 3, "click"], ["aria-label", "License summary", 1, "metric-grid"], [1, "metric-icon", "neutral"], [1, "red"], [1, "usage"], [1, "metric-icon", "red-bg"], [1, "green"], [1, "green-copy"], [1, "metric-icon", "green-bg"], [1, "metric-icon", "purple-bg"], [1, "toolbar"], [1, "search-wrap"], ["type", "text", "placeholder", "Search by name, ID, role or group...", 3, "ngModelChange", "ngModel"], ["type", "button"], ["aria-label", "Filter by group", 3, "ngModelChange", "ngModel"], [3, "ngValue"], ["aria-label", "Filter by license", 3, "ngModelChange", "ngModel"], ["type", "button", "aria-label", "Refresh", 1, "refresh", 3, "click"], [1, "allocation-list"], [1, "allocation-card"], [1, "status"], [1, "status", "error"], ["role", "presentation", 1, "modal-backdrop"], [1, "app-header"], [1, "app-summary"], [1, "app-logo"], [1, "app-title"], [1, "quota"], [3, "value", "max"], [1, "members-head"], [1, "member-grid"], [1, "member-card"], ["type", "button", 1, "available-seat", 3, "click"], [1, "person-icon"], [1, "person-copy"], [1, "member-actions"], ["type", "button", "aria-label", "Edit", 3, "click"], ["type", "button", "aria-label", "Delete", 3, "click"], [1, "license-row"], ["role", "presentation", 1, "modal-backdrop", 3, "click"], ["role", "dialog", "aria-modal", "true", "aria-label", "Add new seat assignment", 1, "assignment-modal", 3, "click"], ["type", "button", "aria-label", "Close assignment dialog", 1, "modal-close", 3, "click"], [3, "assignmentSaved", "dismissed", "embedded"]], template: function AccountAssignLicensesPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "main", 0)(1, "nav", 1)(2, "a", 2);
      \u0275\u0275text(3, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(4, "i");
      \u0275\u0275text(5, "chevron_right");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(6, "b");
      \u0275\u0275text(7, "Assign Licenses");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(8, "header", 3)(9, "div")(10, "div", 4)(11, "h1")(12, "span", 5);
      \u0275\u0275text(13, "License Allocation & Assignments");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(14, "span", 6);
      \u0275\u0275text(15, "License Allocation");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(16, "span", 7);
      \u0275\u0275element(17, "em");
      \u0275\u0275text(18, "Active Tier");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(19, "p");
      \u0275\u0275text(20, "Distribute purchased app seats, monitor team quotas, and provision licenses across your organization.");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(21, "div", 8)(22, "button", 9)(23, "i");
      \u0275\u0275text(24, "download");
      \u0275\u0275elementEnd();
      \u0275\u0275text(25, "Export Log");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(26, "button", 10);
      \u0275\u0275listener("click", function AccountAssignLicensesPageComponent_Template_button_click_26_listener() {
        return ctx.openAssignmentModal();
      });
      \u0275\u0275elementStart(27, "i");
      \u0275\u0275text(28, "add");
      \u0275\u0275elementEnd();
      \u0275\u0275text(29, "Add Assignment");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(30, "section", 11)(31, "article")(32, "div")(33, "label");
      \u0275\u0275text(34, "Total Licenses");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(35, "strong");
      \u0275\u0275text(36);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(37, "span");
      \u0275\u0275text(38, "seats pool");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(39, "small");
      \u0275\u0275text(40, "Group Plan Allocation");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(41, "i", 12);
      \u0275\u0275text(42, "description");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(43, "article")(44, "div")(45, "label");
      \u0275\u0275text(46, "Assigned Seats");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(47, "strong", 13);
      \u0275\u0275text(48);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(49, "span", 14);
      \u0275\u0275text(50);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(51, "small");
      \u0275\u0275text(52);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(53, "i", 15);
      \u0275\u0275text(54, "person");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(55, "article")(56, "div")(57, "label");
      \u0275\u0275text(58, "Remaining");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(59, "strong", 16);
      \u0275\u0275text(60);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(61, "span");
      \u0275\u0275text(62, "seats left");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(63, "small", 17);
      \u0275\u0275text(64, "\u2713\xA0 Ready to assign");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(65, "i", 18);
      \u0275\u0275text(66, "check");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(67, "article")(68, "div")(69, "label");
      \u0275\u0275text(70, "Group Plan Apps");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(71, "strong");
      \u0275\u0275text(72);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(73, "span");
      \u0275\u0275text(74, "apps purchased");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(75, "small");
      \u0275\u0275text(76, "Active group-plan products");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(77, "i", 19);
      \u0275\u0275text(78, "apps");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(79, "section", 20)(80, "div", 21)(81, "i");
      \u0275\u0275text(82, "search");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(83, "input", 22);
      \u0275\u0275twoWayListener("ngModelChange", function AccountAssignLicensesPageComponent_Template_input_ngModelChange_83_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.search, $event) || (ctx.search = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(84, "button", 23);
      \u0275\u0275text(85, "Search ");
      \u0275\u0275elementStart(86, "span");
      \u0275\u0275text(87, "\u2192");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(88, "select", 24);
      \u0275\u0275twoWayListener("ngModelChange", function AccountAssignLicensesPageComponent_Template_select_ngModelChange_88_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.groupFilter, $event) || (ctx.groupFilter = $event);
        return $event;
      });
      \u0275\u0275elementStart(89, "option", 25);
      \u0275\u0275text(90, "All Groups");
      \u0275\u0275elementEnd();
      \u0275\u0275repeaterCreate(91, AccountAssignLicensesPageComponent_For_92_Template, 2, 2, "option", 25, _forTrack0);
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(93, "select", 26);
      \u0275\u0275twoWayListener("ngModelChange", function AccountAssignLicensesPageComponent_Template_select_ngModelChange_93_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.licenseFilter, $event) || (ctx.licenseFilter = $event);
        return $event;
      });
      \u0275\u0275elementStart(94, "option", 25);
      \u0275\u0275text(95, "All Licenses");
      \u0275\u0275elementEnd();
      \u0275\u0275repeaterCreate(96, AccountAssignLicensesPageComponent_For_97_Template, 2, 2, "option", 25, _forTrack1);
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(98, "button", 27);
      \u0275\u0275listener("click", function AccountAssignLicensesPageComponent_Template_button_click_98_listener() {
        return ctx.ngOnInit();
      });
      \u0275\u0275text(99, "refresh");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(100, "section", 28);
      \u0275\u0275repeaterCreate(101, AccountAssignLicensesPageComponent_For_102_Template, 46, 13, "article", 29, _forTrack1);
      \u0275\u0275conditionalCreate(103, AccountAssignLicensesPageComponent_Conditional_103_Template, 2, 0, "p", 30);
      \u0275\u0275conditionalCreate(104, AccountAssignLicensesPageComponent_Conditional_104_Template, 2, 1, "p", 31);
      \u0275\u0275elementEnd();
      \u0275\u0275conditionalCreate(105, AccountAssignLicensesPageComponent_Conditional_105_Template, 6, 1, "div", 32);
      \u0275\u0275elementEnd();
    }
    if (rf & 2) {
      \u0275\u0275advance(36);
      \u0275\u0275textInterpolate(ctx.totalAllowedLicenses);
      \u0275\u0275advance(12);
      \u0275\u0275textInterpolate(ctx.totalAssignedLicenses);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1("", ctx.usagePercent, "% used");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate2("Active across ", ctx.assignedGroupCount, " ", ctx.assignedGroupCount === 1 ? "group" : "groups");
      \u0275\u0275advance(8);
      \u0275\u0275textInterpolate(ctx.remainingLicenses);
      \u0275\u0275advance(12);
      \u0275\u0275textInterpolate(ctx.totalGroupPlanApps);
      \u0275\u0275advance(11);
      \u0275\u0275twoWayProperty("ngModel", ctx.search);
      \u0275\u0275control();
      \u0275\u0275advance(5);
      \u0275\u0275twoWayProperty("ngModel", ctx.groupFilter);
      \u0275\u0275control();
      \u0275\u0275advance();
      \u0275\u0275property("ngValue", 0);
      \u0275\u0275advance(2);
      \u0275\u0275repeater(ctx.groups);
      \u0275\u0275advance(2);
      \u0275\u0275twoWayProperty("ngModel", ctx.licenseFilter);
      \u0275\u0275control();
      \u0275\u0275advance();
      \u0275\u0275property("ngValue", 0);
      \u0275\u0275advance(2);
      \u0275\u0275repeater(ctx.subscribedAppWiseSubscriptions());
      \u0275\u0275advance(5);
      \u0275\u0275repeater(ctx.appSections);
      \u0275\u0275advance(2);
      \u0275\u0275conditional(ctx.loading ? 103 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.error ? 104 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.assignmentModalOpen ? 105 : -1);
    }
  }, dependencies: [RouterLink, FormsModule, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, SelectControlValueAccessor, NgControlStatus, NgModel, AccountAssignLicenseFormPageComponent], styles: ['\n[_nghost-%COMP%] {\n  display: block;\n  max-width: 100%;\n  overflow: hidden;\n  background: #f7f9fc;\n  color: #111b30;\n}\n.license-page[_ngcontent-%COMP%] {\n  max-width: 1540px;\n  margin: auto;\n  padding: 0 40px 36px;\n  font: 14px/1.35 Arial, sans-serif;\n}\n.mobile-title[_ngcontent-%COMP%] {\n  display: none;\n}\n.breadcrumb[_ngcontent-%COMP%] {\n  height: 48px;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  color: #94a3b8;\n}\n.breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #64748b;\n  text-decoration: none;\n}\n.breadcrumb[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  color: #ef1745;\n}\n.breadcrumb[_ngcontent-%COMP%]   i[_ngcontent-%COMP%], \n.toolbar[_ngcontent-%COMP%]   i[_ngcontent-%COMP%], \n.header-actions[_ngcontent-%COMP%]   i[_ngcontent-%COMP%], \n.metric-icon[_ngcontent-%COMP%], \n.member-actions[_ngcontent-%COMP%]   i[_ngcontent-%COMP%], \n.person-icon[_ngcontent-%COMP%]   i[_ngcontent-%COMP%], \n.available-seat[_ngcontent-%COMP%]    > i[_ngcontent-%COMP%], \n.refresh[_ngcontent-%COMP%] {\n  font-family: "Material Symbols Outlined";\n  font-style: normal;\n}\n.page-header[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  padding: 38px 0 28px;\n}\n.title-line[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n}\n.title-line[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 30px;\n  letter-spacing: -.7px;\n}\n.tier[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  padding: 4px 13px;\n  border: 1px solid #a7eed4;\n  border-radius: 20px;\n  background: #eafff6;\n  color: #008d66;\n  font-weight: 700;\n}\n.tier[_ngcontent-%COMP%]   em[_ngcontent-%COMP%] {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: #11bd88;\n}\n.page-header[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  max-width: 790px;\n  margin: 5px 0 0;\n  color: #64748b;\n  font-size: 16px;\n}\n.header-actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 14px;\n}\n.header-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  height: 42px;\n  border-radius: 9px;\n  padding: 0 22px;\n  font-weight: 700;\n}\n.header-actions[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n  font-size: 19px;\n}\n.export[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  border: 1px solid #d7deea;\n  background: #fff;\n  color: #475569;\n}\n.primary[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  border: 0;\n  background: #ed1747;\n  color: #fff;\n}\n.metric-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 20px;\n}\n.metric-grid[_ngcontent-%COMP%]   article[_ngcontent-%COMP%] {\n  min-width: 0;\n  min-height: 112px;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  padding: 15px 20px;\n  border: 1px solid #dbe2ec;\n  border-radius: 14px;\n  background: #fff;\n}\n.metric-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: block;\n  margin-bottom: 5px;\n  color: #94a3b8;\n  font-size: 12px;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: .5px;\n}\n.metric-grid[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 25px;\n}\n.metric-grid[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  margin-left: 7px;\n  color: #8fa0b8;\n  font-size: 12px;\n}\n.metric-grid[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block;\n  margin-top: 7px;\n  color: #64748b;\n}\n.metric-grid[_ngcontent-%COMP%]   .usage[_ngcontent-%COMP%] {\n  padding: 4px 9px;\n  border-radius: 5px;\n  background: #fff0f3;\n  color: #f43f5e;\n}\n.metric-grid[_ngcontent-%COMP%]   .red[_ngcontent-%COMP%] {\n  color: #ed1747;\n}\n.metric-grid[_ngcontent-%COMP%]   .green[_ngcontent-%COMP%], \n.green-copy[_ngcontent-%COMP%] {\n  color: #009b6f !important;\n}\n.metric-grid[_ngcontent-%COMP%]   .app-name[_ngcontent-%COMP%] {\n  font-size: 16px;\n}\n.metric-icon[_ngcontent-%COMP%] {\n  width: 48px;\n  height: 48px;\n  display: grid;\n  place-items: center;\n  border-radius: 14px;\n  font-size: 23px;\n}\n.neutral[_ngcontent-%COMP%] {\n  background: #f0f4f8;\n  color: #52657a;\n}\n.red-bg[_ngcontent-%COMP%] {\n  background: #fff0f2;\n  color: #ed1747;\n}\n.green-bg[_ngcontent-%COMP%] {\n  background: #eafff6;\n  color: #009b6f;\n}\n.purple-bg[_ngcontent-%COMP%] {\n  background: #eef1ff;\n  color: #5146ff;\n}\n.toolbar[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: minmax(300px, 1fr) 260px 220px 34px;\n  gap: 12px;\n  margin: 30px 0;\n  padding: 16px;\n  border: 1px solid #dbe2ec;\n  border-radius: 14px;\n  background: #fff;\n}\n.search-wrap[_ngcontent-%COMP%] {\n  min-width: 0;\n  height: 42px;\n  display: grid;\n  grid-template-columns: 34px minmax(0, 1fr) auto;\n  align-items: center;\n  border: 1px solid #dbe2ec;\n  border-radius: 9px;\n  overflow: hidden;\n}\n.search-wrap[_ngcontent-%COMP%]    > i[_ngcontent-%COMP%] {\n  padding-left: 13px;\n  color: #8fa0b8;\n}\n.search-wrap[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  min-width: 0;\n  height: 100%;\n  border: 0;\n  outline: 0;\n  font-size: 14px;\n}\n.search-wrap[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  height: 34px;\n  margin-right: 4px;\n  padding: 0 14px;\n  border: 0;\n  border-radius: 7px;\n  background: #ed1747;\n  color: #fff;\n  font-weight: 700;\n  text-transform: uppercase;\n}\n.toolbar[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n  min-width: 0;\n  height: 42px;\n  padding: 0 14px;\n  border: 1px solid #dbe2ec;\n  border-radius: 9px;\n  background: #fff;\n  color: #334155;\n}\n.refresh[_ngcontent-%COMP%] {\n  border: 0;\n  background: transparent;\n  color: #8fa0b8;\n  font-size: 20px;\n}\n.allocation-list[_ngcontent-%COMP%] {\n  display: grid;\n  gap: 20px;\n}\n.allocation-card[_ngcontent-%COMP%], \n.embedded-form[_ngcontent-%COMP%] {\n  border: 1px solid #dbe2ec;\n  border-radius: 17px;\n  background: #fff;\n  box-shadow: 0 2px 4px #0f172a0a;\n  overflow: hidden;\n}\n.app-header[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  padding: 25px 30px;\n  border-bottom: 1px solid #edf1f6;\n}\n.app-summary[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 18px;\n}\n.app-logo[_ngcontent-%COMP%] {\n  width: 58px;\n  height: 58px;\n  display: grid;\n  place-items: center;\n  border-radius: 15px;\n  background:\n    linear-gradient(\n      135deg,\n      #0877b8,\n      #168ee5);\n  color: #fff;\n  font-size: 24px;\n}\n.app-title[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.app-title[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 20px;\n}\n.app-title[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  padding: 4px 10px;\n  border: 1px solid #abe7cf;\n  border-radius: 4px;\n  background: #dff9ef;\n  color: #008560;\n  font-size: 11px;\n  font-weight: 800;\n  text-transform: uppercase;\n}\n.app-summary[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 5px 0 0;\n  color: #64748b;\n}\n.app-summary[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #009b6f;\n}\n.quota[_ngcontent-%COMP%] {\n  width: 315px;\n}\n.quota[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  margin-bottom: 8px;\n}\n.quota[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  padding: 4px 10px;\n  border-radius: 4px;\n  background: #fff0f2;\n  color: #ed1747;\n  font-weight: 700;\n}\n.quota[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #64748b;\n}\n.quota[_ngcontent-%COMP%]   progress[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 9px;\n  accent-color: #ed1747;\n}\n.members-head[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  padding: 28px 30px 18px;\n  color: #94a3b8;\n  text-transform: uppercase;\n  letter-spacing: .4px;\n}\n.member-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 20px;\n  padding: 0 30px 30px;\n}\n.member-card[_ngcontent-%COMP%] {\n  min-width: 0;\n  display: grid;\n  grid-template-columns: 60px minmax(0, 1fr) auto;\n  align-items: center;\n  padding: 18px 20px;\n  border: 1px solid #dbe2ec;\n  border-radius: 13px;\n}\n.person-icon[_ngcontent-%COMP%] {\n  position: relative;\n  width: 56px;\n  height: 56px;\n  display: grid;\n  place-items: center;\n  border: 1px solid #dbe2ec;\n  border-radius: 12px;\n  background: #f3f6fa;\n  color: #52657a;\n}\n.person-icon[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n  font-size: 28px;\n}\n.person-icon[_ngcontent-%COMP%]   em[_ngcontent-%COMP%] {\n  position: absolute;\n  right: -5px;\n  bottom: -5px;\n  width: 16px;\n  height: 16px;\n  border: 3px solid #fff;\n  border-radius: 50%;\n  background: #11b981;\n}\n.person-copy[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n.person-copy[_ngcontent-%COMP%]   code[_ngcontent-%COMP%] {\n  padding: 3px 7px;\n  border-radius: 4px;\n  background: #edf2f7;\n  color: #52657a;\n  font-size: 10px;\n}\n.person-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 16px;\n}\n.person-copy[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 4px 0;\n  color: #64748b;\n  font-size: 12px;\n}\n.member-actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 10px;\n}\n.member-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 0;\n  background: transparent;\n  color: #8fa0b8;\n}\n.license-row[_ngcontent-%COMP%] {\n  grid-column: 1/-1;\n  display: flex;\n  justify-content: space-between;\n  margin-top: 15px;\n  padding-top: 13px;\n  border-top: 1px solid #edf1f6;\n  color: #475569;\n  font-size: 12px;\n}\n.license-row[_ngcontent-%COMP%]   em[_ngcontent-%COMP%] {\n  display: inline-block;\n  width: 7px;\n  height: 7px;\n  margin-right: 8px;\n  border-radius: 50%;\n  background: #ed1747;\n}\n.license-row[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #8fa0b8;\n}\n.available-seat[_ngcontent-%COMP%] {\n  min-height: 130px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 12px;\n  border: 2px dashed #dbe2ec;\n  border-radius: 13px;\n  background: #fff;\n  color: #334155;\n}\n.available-seat[_ngcontent-%COMP%]    > i[_ngcontent-%COMP%] {\n  width: 44px;\n  height: 44px;\n  display: grid;\n  place-items: center;\n  border-radius: 50%;\n  background: #f1f5f9;\n  color: #64748b;\n}\n.available-seat[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  display: grid;\n  text-align: left;\n}\n.available-seat[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #8fa0b8;\n}\n.embedded-form[_ngcontent-%COMP%] {\n  margin-top: 28px;\n}\n.status[_ngcontent-%COMP%] {\n  padding: 25px;\n}\n.error[_ngcontent-%COMP%] {\n  color: #b00020;\n}\n@media (max-width: 850px) {\n  .license-page[_ngcontent-%COMP%] {\n    box-sizing: border-box;\n    width: 100%;\n    padding: 0 13px 24px;\n    overflow: hidden;\n  }\n  .breadcrumb[_ngcontent-%COMP%] {\n    height: 39px;\n    font-size: 12px;\n    white-space: nowrap;\n  }\n  .page-header[_ngcontent-%COMP%] {\n    display: grid;\n    gap: 17px;\n    padding: 18px 0;\n  }\n  .title-line[_ngcontent-%COMP%] {\n    gap: 8px;\n  }\n  .desktop-title[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .mobile-title[_ngcontent-%COMP%] {\n    display: inline;\n  }\n  .title-line[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n    font-size: 21px;\n  }\n  .tier[_ngcontent-%COMP%] {\n    padding: 3px 9px;\n    font-size: 11px;\n    white-space: nowrap;\n  }\n  .page-header[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    font-size: 13px;\n  }\n  .header-actions[_ngcontent-%COMP%] {\n    min-width: 0;\n    display: grid;\n    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);\n    gap: 9px;\n  }\n  .header-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    box-sizing: border-box;\n    width: 100%;\n    min-width: 0;\n    height: 36px;\n    padding: 0 6px;\n    font-size: 12px;\n  }\n  .metric-grid[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    gap: 11px;\n  }\n  .metric-grid[_ngcontent-%COMP%]   article[_ngcontent-%COMP%] {\n    min-height: 112px;\n    padding: 13px;\n  }\n  .metric-grid[_ngcontent-%COMP%]   article[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n    min-width: 0;\n  }\n  .metric-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n    font-size: 11px;\n  }\n  .metric-grid[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n    font-size: 21px;\n  }\n  .metric-grid[_ngcontent-%COMP%]   .app-name[_ngcontent-%COMP%] {\n    font-size: 15px;\n  }\n  .metric-icon[_ngcontent-%COMP%] {\n    flex: 0 0 32px;\n    width: 32px;\n    height: 32px;\n    border-radius: 9px;\n    font-size: 17px;\n  }\n  .toolbar[_ngcontent-%COMP%] {\n    box-sizing: border-box;\n    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);\n    gap: 10px;\n    margin: 17px 0;\n    padding: 13px;\n  }\n  .search-wrap[_ngcontent-%COMP%] {\n    grid-column: 1/-1;\n  }\n  .search-wrap[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    padding: 0 10px;\n    text-transform: none;\n  }\n  .toolbar[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n    width: 100%;\n    font-size: 12px;\n  }\n  .refresh[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .app-header[_ngcontent-%COMP%] {\n    display: grid;\n    gap: 18px;\n    padding: 17px;\n  }\n  .app-logo[_ngcontent-%COMP%] {\n    width: 43px;\n    height: 43px;\n    border-radius: 11px;\n    font-size: 18px;\n  }\n  .app-summary[_ngcontent-%COMP%] {\n    gap: 12px;\n  }\n  .app-title[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n    font-size: 17px;\n  }\n  .app-summary[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    font-size: 12px;\n  }\n  .quota[_ngcontent-%COMP%] {\n    width: 100%;\n  }\n  .quota[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n    font-size: 11px;\n  }\n  .members-head[_ngcontent-%COMP%] {\n    padding: 16px;\n    font-size: 11px;\n  }\n  .member-grid[_ngcontent-%COMP%] {\n    grid-template-columns: minmax(0, 1fr);\n    gap: 11px;\n    padding: 0 16px 16px;\n  }\n  .member-card[_ngcontent-%COMP%] {\n    grid-template-columns: 48px minmax(0, 1fr) auto;\n    padding: 12px;\n  }\n  .person-icon[_ngcontent-%COMP%] {\n    width: 40px;\n    height: 40px;\n    border-radius: 9px;\n  }\n  .person-icon[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n    font-size: 21px;\n  }\n  .person-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n    font-size: 13px;\n  }\n  .member-actions[_ngcontent-%COMP%] {\n    gap: 4px;\n  }\n  .member-actions[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n    font-size: 17px;\n  }\n  .available-seat[_ngcontent-%COMP%] {\n    min-height: 62px;\n  }\n  .available-seat[_ngcontent-%COMP%]    > i[_ngcontent-%COMP%] {\n    width: 34px;\n    height: 34px;\n  }\n  .allocation-card[_ngcontent-%COMP%], \n   .embedded-form[_ngcontent-%COMP%] {\n    border-radius: 13px;\n  }\n  .embedded-form[_ngcontent-%COMP%] {\n    margin-top: 17px;\n  }\n}\n/*# sourceMappingURL=account-assign-licenses.page.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountAssignLicensesPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-assign-licenses-page", standalone: true, imports: [RouterLink, FormsModule, AccountAssignLicenseFormPageComponent], template: `
    <main class="license-page">
      <nav class="breadcrumb"><a routerLink="/account">Account</a><i>chevron_right</i><b>Assign Licenses</b></nav>
      <header class="page-header">
        <div><div class="title-line"><h1><span class="desktop-title">License Allocation &amp; Assignments</span><span class="mobile-title">License Allocation</span></h1><span class="tier"><em></em>Active Tier</span></div><p>Distribute purchased app seats, monitor team quotas, and provision licenses across your organization.</p></div>
        <div class="header-actions"><button type="button" class="export"><i>download</i>Export Log</button><button type="button" class="primary" (click)="openAssignmentModal()"><i>add</i>Add Assignment</button></div>
      </header>
      <section class="metric-grid" aria-label="License summary">
        <article><div><label>Total Licenses</label><strong>{{ totalAllowedLicenses }}</strong><span>seats pool</span><small>Group Plan Allocation</small></div><i class="metric-icon neutral">description</i></article>
        <article><div><label>Assigned Seats</label><strong class="red">{{ totalAssignedLicenses }}</strong><span class="usage">{{ usagePercent }}% used</span><small>Active across {{ assignedGroupCount }} {{ assignedGroupCount === 1 ? 'group' : 'groups' }}</small></div><i class="metric-icon red-bg">person</i></article>
        <article><div><label>Remaining</label><strong class="green">{{ remainingLicenses }}</strong><span>seats left</span><small class="green-copy">\u2713&nbsp; Ready to assign</small></div><i class="metric-icon green-bg">check</i></article>
        <article><div><label>Group Plan Apps</label><strong>{{ totalGroupPlanApps }}</strong><span>apps purchased</span><small>Active group-plan products</small></div><i class="metric-icon purple-bg">apps</i></article>
      </section>
      <section class="toolbar">
        <div class="search-wrap"><i>search</i><input type="text" placeholder="Search by name, ID, role or group..." [(ngModel)]="search"/><button type="button">Search <span>\u2192</span></button></div>
        <select aria-label="Filter by group" [(ngModel)]="groupFilter"><option [ngValue]="0">All Groups</option>@for(group of groups;track group.groupId){<option [ngValue]="group.groupId">{{ group.name }}</option>}</select>
        <select aria-label="Filter by license" [(ngModel)]="licenseFilter"><option [ngValue]="0">All Licenses</option>@for(sub of subscribedAppWiseSubscriptions();track sub.subscriptionId){<option [ngValue]="sub.subscriptionId">{{ getSubscriptionAppName(sub) }}</option>}</select>
        <button type="button" class="refresh" (click)="ngOnInit()" aria-label="Refresh">refresh</button>
      </section>
      <section class="allocation-list">
        @for (section of appSections; track section.subscriptionId) {
          <article class="allocation-card">
            <header class="app-header">
              <div class="app-summary"><span class="app-logo">\u26A1</span><div><div class="app-title"><h2>{{ section.name }}</h2><span>Active</span></div><p>{{ section.bundle }} <b>\u2022</b> {{ section.assigned }} assigned <b>\u2022</b> <strong>{{ section.remaining }} remaining</strong> <b>\u2022</b> {{ section.total }} total licenses</p></div></div>
              <div class="quota"><div><span>{{ section.groupCount }} {{ section.groupCount === 1 ? 'group' : 'groups' }} assigned</span><small>\u2022 &nbsp; Renews {{ section.expiry }}</small></div><progress [value]="section.assigned" [max]="section.total || 1"></progress></div>
            </header>
            <div class="members-head"><b>Allocated Team Members ({{ section.assigned }} of {{ section.total }})</b><span>showing active seats</span></div>
            <div class="member-grid">
              @for(item of section.items;track item.assignLicenseId){
                <article class="member-card"><div class="person-icon"><i>person</i><em></em></div><div class="person-copy"><div><code>{{ employeeCode(item) }}</code><strong>{{ employeeName(item) }}</strong></div><p>Team member <b>\u2022</b> {{ getGroupLabel(item) }}</p></div><div class="member-actions"><button type="button" (click)="editAssign(item)" aria-label="Edit"><i>edit</i></button><button type="button" (click)="deleteAssign(item)" aria-label="Delete"><i>delete</i></button></div><div class="license-row"><span><em></em>{{ getLicenseBundleName(item) }}</span><small>Assigned</small></div></article>
              }
              <button type="button" class="available-seat" (click)="openAssignmentModal()"><i>add</i><span><b>Assign Available Seat</b><small>{{ section.remaining }} seats currently idle</small></span></button>
            </div>
          </article>
        }
        @if(loading){<p class="status">Loading assignments\u2026</p>} @if(error){<p class="status error">{{ error }}</p>}
      </section>
      @if (assignmentModalOpen) {
        <div class="modal-backdrop" (click)="closeAssignmentModal()" role="presentation">
          <section class="assignment-modal" role="dialog" aria-modal="true" aria-label="Add new seat assignment" (click)="$event.stopPropagation()">
            <button type="button" class="modal-close" (click)="closeAssignmentModal()" aria-label="Close assignment dialog"><i>close</i></button>
            <app-account-assign-license-form-page [embedded]="true" (assignmentSaved)="assignmentCreated()" (dismissed)="closeAssignmentModal()" />
          </section>
        </div>
      }
    </main>
  `, styles: ['/* angular:styles/component:css;998051cac9adb4b42b739d9c96a057a8833eb96abf140ba1ca41469bd6f2ba2d;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-assign-licenses.page.ts */\n:host {\n  display: block;\n  max-width: 100%;\n  overflow: hidden;\n  background: #f7f9fc;\n  color: #111b30;\n}\n.license-page {\n  max-width: 1540px;\n  margin: auto;\n  padding: 0 40px 36px;\n  font: 14px/1.35 Arial, sans-serif;\n}\n.mobile-title {\n  display: none;\n}\n.breadcrumb {\n  height: 48px;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  color: #94a3b8;\n}\n.breadcrumb a {\n  color: #64748b;\n  text-decoration: none;\n}\n.breadcrumb b {\n  color: #ef1745;\n}\n.breadcrumb i,\n.toolbar i,\n.header-actions i,\n.metric-icon,\n.member-actions i,\n.person-icon i,\n.available-seat > i,\n.refresh {\n  font-family: "Material Symbols Outlined";\n  font-style: normal;\n}\n.page-header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  padding: 38px 0 28px;\n}\n.title-line {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n}\n.title-line h1 {\n  margin: 0;\n  font-size: 30px;\n  letter-spacing: -.7px;\n}\n.tier {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  padding: 4px 13px;\n  border: 1px solid #a7eed4;\n  border-radius: 20px;\n  background: #eafff6;\n  color: #008d66;\n  font-weight: 700;\n}\n.tier em {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: #11bd88;\n}\n.page-header p {\n  max-width: 790px;\n  margin: 5px 0 0;\n  color: #64748b;\n  font-size: 16px;\n}\n.header-actions {\n  display: flex;\n  gap: 14px;\n}\n.header-actions button {\n  height: 42px;\n  border-radius: 9px;\n  padding: 0 22px;\n  font-weight: 700;\n}\n.header-actions i {\n  font-size: 19px;\n}\n.export {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  border: 1px solid #d7deea;\n  background: #fff;\n  color: #475569;\n}\n.primary {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  border: 0;\n  background: #ed1747;\n  color: #fff;\n}\n.metric-grid {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 20px;\n}\n.metric-grid article {\n  min-width: 0;\n  min-height: 112px;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  padding: 15px 20px;\n  border: 1px solid #dbe2ec;\n  border-radius: 14px;\n  background: #fff;\n}\n.metric-grid label {\n  display: block;\n  margin-bottom: 5px;\n  color: #94a3b8;\n  font-size: 12px;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: .5px;\n}\n.metric-grid strong {\n  font-size: 25px;\n}\n.metric-grid span {\n  margin-left: 7px;\n  color: #8fa0b8;\n  font-size: 12px;\n}\n.metric-grid small {\n  display: block;\n  margin-top: 7px;\n  color: #64748b;\n}\n.metric-grid .usage {\n  padding: 4px 9px;\n  border-radius: 5px;\n  background: #fff0f3;\n  color: #f43f5e;\n}\n.metric-grid .red {\n  color: #ed1747;\n}\n.metric-grid .green,\n.green-copy {\n  color: #009b6f !important;\n}\n.metric-grid .app-name {\n  font-size: 16px;\n}\n.metric-icon {\n  width: 48px;\n  height: 48px;\n  display: grid;\n  place-items: center;\n  border-radius: 14px;\n  font-size: 23px;\n}\n.neutral {\n  background: #f0f4f8;\n  color: #52657a;\n}\n.red-bg {\n  background: #fff0f2;\n  color: #ed1747;\n}\n.green-bg {\n  background: #eafff6;\n  color: #009b6f;\n}\n.purple-bg {\n  background: #eef1ff;\n  color: #5146ff;\n}\n.toolbar {\n  display: grid;\n  grid-template-columns: minmax(300px, 1fr) 260px 220px 34px;\n  gap: 12px;\n  margin: 30px 0;\n  padding: 16px;\n  border: 1px solid #dbe2ec;\n  border-radius: 14px;\n  background: #fff;\n}\n.search-wrap {\n  min-width: 0;\n  height: 42px;\n  display: grid;\n  grid-template-columns: 34px minmax(0, 1fr) auto;\n  align-items: center;\n  border: 1px solid #dbe2ec;\n  border-radius: 9px;\n  overflow: hidden;\n}\n.search-wrap > i {\n  padding-left: 13px;\n  color: #8fa0b8;\n}\n.search-wrap input {\n  min-width: 0;\n  height: 100%;\n  border: 0;\n  outline: 0;\n  font-size: 14px;\n}\n.search-wrap button {\n  height: 34px;\n  margin-right: 4px;\n  padding: 0 14px;\n  border: 0;\n  border-radius: 7px;\n  background: #ed1747;\n  color: #fff;\n  font-weight: 700;\n  text-transform: uppercase;\n}\n.toolbar select {\n  min-width: 0;\n  height: 42px;\n  padding: 0 14px;\n  border: 1px solid #dbe2ec;\n  border-radius: 9px;\n  background: #fff;\n  color: #334155;\n}\n.refresh {\n  border: 0;\n  background: transparent;\n  color: #8fa0b8;\n  font-size: 20px;\n}\n.allocation-list {\n  display: grid;\n  gap: 20px;\n}\n.allocation-card,\n.embedded-form {\n  border: 1px solid #dbe2ec;\n  border-radius: 17px;\n  background: #fff;\n  box-shadow: 0 2px 4px #0f172a0a;\n  overflow: hidden;\n}\n.app-header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  padding: 25px 30px;\n  border-bottom: 1px solid #edf1f6;\n}\n.app-summary {\n  display: flex;\n  align-items: center;\n  gap: 18px;\n}\n.app-logo {\n  width: 58px;\n  height: 58px;\n  display: grid;\n  place-items: center;\n  border-radius: 15px;\n  background:\n    linear-gradient(\n      135deg,\n      #0877b8,\n      #168ee5);\n  color: #fff;\n  font-size: 24px;\n}\n.app-title {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.app-title h2 {\n  margin: 0;\n  font-size: 20px;\n}\n.app-title span {\n  padding: 4px 10px;\n  border: 1px solid #abe7cf;\n  border-radius: 4px;\n  background: #dff9ef;\n  color: #008560;\n  font-size: 11px;\n  font-weight: 800;\n  text-transform: uppercase;\n}\n.app-summary p {\n  margin: 5px 0 0;\n  color: #64748b;\n}\n.app-summary p strong {\n  color: #009b6f;\n}\n.quota {\n  width: 315px;\n}\n.quota > div {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  margin-bottom: 8px;\n}\n.quota span {\n  padding: 4px 10px;\n  border-radius: 4px;\n  background: #fff0f2;\n  color: #ed1747;\n  font-weight: 700;\n}\n.quota small {\n  color: #64748b;\n}\n.quota progress {\n  width: 100%;\n  height: 9px;\n  accent-color: #ed1747;\n}\n.members-head {\n  display: flex;\n  justify-content: space-between;\n  padding: 28px 30px 18px;\n  color: #94a3b8;\n  text-transform: uppercase;\n  letter-spacing: .4px;\n}\n.member-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 20px;\n  padding: 0 30px 30px;\n}\n.member-card {\n  min-width: 0;\n  display: grid;\n  grid-template-columns: 60px minmax(0, 1fr) auto;\n  align-items: center;\n  padding: 18px 20px;\n  border: 1px solid #dbe2ec;\n  border-radius: 13px;\n}\n.person-icon {\n  position: relative;\n  width: 56px;\n  height: 56px;\n  display: grid;\n  place-items: center;\n  border: 1px solid #dbe2ec;\n  border-radius: 12px;\n  background: #f3f6fa;\n  color: #52657a;\n}\n.person-icon i {\n  font-size: 28px;\n}\n.person-icon em {\n  position: absolute;\n  right: -5px;\n  bottom: -5px;\n  width: 16px;\n  height: 16px;\n  border: 3px solid #fff;\n  border-radius: 50%;\n  background: #11b981;\n}\n.person-copy > div {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n.person-copy code {\n  padding: 3px 7px;\n  border-radius: 4px;\n  background: #edf2f7;\n  color: #52657a;\n  font-size: 10px;\n}\n.person-copy strong {\n  font-size: 16px;\n}\n.person-copy p {\n  margin: 4px 0;\n  color: #64748b;\n  font-size: 12px;\n}\n.member-actions {\n  display: flex;\n  gap: 10px;\n}\n.member-actions button {\n  border: 0;\n  background: transparent;\n  color: #8fa0b8;\n}\n.license-row {\n  grid-column: 1/-1;\n  display: flex;\n  justify-content: space-between;\n  margin-top: 15px;\n  padding-top: 13px;\n  border-top: 1px solid #edf1f6;\n  color: #475569;\n  font-size: 12px;\n}\n.license-row em {\n  display: inline-block;\n  width: 7px;\n  height: 7px;\n  margin-right: 8px;\n  border-radius: 50%;\n  background: #ed1747;\n}\n.license-row small {\n  color: #8fa0b8;\n}\n.available-seat {\n  min-height: 130px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 12px;\n  border: 2px dashed #dbe2ec;\n  border-radius: 13px;\n  background: #fff;\n  color: #334155;\n}\n.available-seat > i {\n  width: 44px;\n  height: 44px;\n  display: grid;\n  place-items: center;\n  border-radius: 50%;\n  background: #f1f5f9;\n  color: #64748b;\n}\n.available-seat span {\n  display: grid;\n  text-align: left;\n}\n.available-seat small {\n  color: #8fa0b8;\n}\n.embedded-form {\n  margin-top: 28px;\n}\n.status {\n  padding: 25px;\n}\n.error {\n  color: #b00020;\n}\n@media (max-width: 850px) {\n  .license-page {\n    box-sizing: border-box;\n    width: 100%;\n    padding: 0 13px 24px;\n    overflow: hidden;\n  }\n  .breadcrumb {\n    height: 39px;\n    font-size: 12px;\n    white-space: nowrap;\n  }\n  .page-header {\n    display: grid;\n    gap: 17px;\n    padding: 18px 0;\n  }\n  .title-line {\n    gap: 8px;\n  }\n  .desktop-title {\n    display: none;\n  }\n  .mobile-title {\n    display: inline;\n  }\n  .title-line h1 {\n    font-size: 21px;\n  }\n  .tier {\n    padding: 3px 9px;\n    font-size: 11px;\n    white-space: nowrap;\n  }\n  .page-header p {\n    font-size: 13px;\n  }\n  .header-actions {\n    min-width: 0;\n    display: grid;\n    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);\n    gap: 9px;\n  }\n  .header-actions button {\n    box-sizing: border-box;\n    width: 100%;\n    min-width: 0;\n    height: 36px;\n    padding: 0 6px;\n    font-size: 12px;\n  }\n  .metric-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    gap: 11px;\n  }\n  .metric-grid article {\n    min-height: 112px;\n    padding: 13px;\n  }\n  .metric-grid article > div {\n    min-width: 0;\n  }\n  .metric-grid label {\n    font-size: 11px;\n  }\n  .metric-grid strong {\n    font-size: 21px;\n  }\n  .metric-grid .app-name {\n    font-size: 15px;\n  }\n  .metric-icon {\n    flex: 0 0 32px;\n    width: 32px;\n    height: 32px;\n    border-radius: 9px;\n    font-size: 17px;\n  }\n  .toolbar {\n    box-sizing: border-box;\n    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);\n    gap: 10px;\n    margin: 17px 0;\n    padding: 13px;\n  }\n  .search-wrap {\n    grid-column: 1/-1;\n  }\n  .search-wrap button {\n    padding: 0 10px;\n    text-transform: none;\n  }\n  .toolbar select {\n    width: 100%;\n    font-size: 12px;\n  }\n  .refresh {\n    display: none;\n  }\n  .app-header {\n    display: grid;\n    gap: 18px;\n    padding: 17px;\n  }\n  .app-logo {\n    width: 43px;\n    height: 43px;\n    border-radius: 11px;\n    font-size: 18px;\n  }\n  .app-summary {\n    gap: 12px;\n  }\n  .app-title h2 {\n    font-size: 17px;\n  }\n  .app-summary p {\n    font-size: 12px;\n  }\n  .quota {\n    width: 100%;\n  }\n  .quota > div {\n    font-size: 11px;\n  }\n  .members-head {\n    padding: 16px;\n    font-size: 11px;\n  }\n  .member-grid {\n    grid-template-columns: minmax(0, 1fr);\n    gap: 11px;\n    padding: 0 16px 16px;\n  }\n  .member-card {\n    grid-template-columns: 48px minmax(0, 1fr) auto;\n    padding: 12px;\n  }\n  .person-icon {\n    width: 40px;\n    height: 40px;\n    border-radius: 9px;\n  }\n  .person-icon i {\n    font-size: 21px;\n  }\n  .person-copy strong {\n    font-size: 13px;\n  }\n  .member-actions {\n    gap: 4px;\n  }\n  .member-actions i {\n    font-size: 17px;\n  }\n  .available-seat {\n    min-height: 62px;\n  }\n  .available-seat > i {\n    width: 34px;\n    height: 34px;\n  }\n  .allocation-card,\n  .embedded-form {\n    border-radius: 13px;\n  }\n  .embedded-form {\n    margin-top: 17px;\n  }\n}\n/*# sourceMappingURL=account-assign-licenses.page.css.map */\n'] }]
  }], null, { onEscape: [{
    type: HostListener,
    args: ["document:keydown.escape"]
  }] });
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountAssignLicensesPageComponent, { className: "AccountAssignLicensesPageComponent", filePath: "src/app/pages/account-assign-licenses.page.ts", lineNumber: 65 });
})();
export {
  AccountAssignLicensesPageComponent
};
//# debugId=a83769e9-6d3f-5b96-9ff2-058580f0d5a8
//# sourceMappingURL=chunk-IF6FJS4C.js.map
