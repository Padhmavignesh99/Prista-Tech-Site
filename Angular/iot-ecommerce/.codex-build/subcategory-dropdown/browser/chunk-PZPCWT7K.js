import {
  CheckboxControlValueAccessor,
  FormsModule,
  NgControlStatus,
  NgControlStatusGroup,
  NgForm,
  NgModel,
  NgSelectOption,
  SelectControlValueAccessor,
  ɵNgNoValidate,
  ɵNgSelectMultipleOption
} from "./chunk-JGSEDJ7T.js";
import {
  ApiService
} from "./chunk-WESS4JIT.js";
import {
  CommonModule,
  RouterLink
} from "./chunk-NAVZJYAE.js";
import "./chunk-XX4Q2LGQ.js";
import {
  Component,
  catchError,
  forkJoin,
  inject,
  of,
  setClassMetadata,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵcontrol,
  ɵɵcontrolCreate,
  ɵɵdefineComponent,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵlistener,
  ɵɵnextContext,
  ɵɵproperty,
  ɵɵrepeater,
  ɵɵrepeaterCreate,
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

// src/app/pages/account-assign-group-license.page.ts
var _forTrack0 = ($index, $item) => $item.groupId;
var _forTrack1 = ($index, $item) => $item.subscriptionId;
function AccountAssignGroupLicensePageComponent_For_27_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 11);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const group_r1 = ctx.$implicit;
    \u0275\u0275property("ngValue", group_r1.groupId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2("", group_r1.name, " (", group_r1.employeeCount, " members)");
  }
}
function AccountAssignGroupLicensePageComponent_For_33_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 11);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const item_r2 = ctx.$implicit;
    \u0275\u0275property("ngValue", item_r2.subscriptionId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2(" ", item_r2.productTitle, " - ", item_r2.remaining, " remaining ");
  }
}
function AccountAssignGroupLicensePageComponent_Conditional_59_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 19);
    \u0275\u0275text(1, "Loading group license details...");
    \u0275\u0275elementEnd();
  }
}
function AccountAssignGroupLicensePageComponent_Conditional_60_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 20);
    \u0275\u0275text(1, "No manageable groups found.");
    \u0275\u0275elementEnd();
  }
}
function AccountAssignGroupLicensePageComponent_Conditional_61_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 20);
    \u0275\u0275text(1, "No group license plan found.");
    \u0275\u0275elementEnd();
  }
}
function AccountAssignGroupLicensePageComponent_Conditional_62_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 20);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.error);
  }
}
function AccountAssignGroupLicensePageComponent_Conditional_63_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 21)(1, "h2");
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 22)(4, "span")(5, "strong");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275text(7, " Requested");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "span")(9, "strong");
    \u0275\u0275text(10);
    \u0275\u0275elementEnd();
    \u0275\u0275text(11, " Assigned");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "span")(13, "strong");
    \u0275\u0275text(14);
    \u0275\u0275elementEnd();
    \u0275\u0275text(15, " Skipped");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "span")(17, "strong");
    \u0275\u0275text(18);
    \u0275\u0275elementEnd();
    \u0275\u0275text(19, " Remaining");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r2.result.groupName);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r2.result.requestedUsers);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r2.result.assignedUsers);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r2.result.skippedUsers);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r2.result.remainingLicenses);
  }
}
var AccountAssignGroupLicensePageComponent = class _AccountAssignGroupLicensePageComponent {
  api = inject(ApiService);
  groups = [];
  subscriptionOptions = [];
  selectedGroupId = 0;
  selectedSubscriptionId = 0;
  includeInactiveEmployees = false;
  loading = true;
  saving = false;
  error = "";
  result = null;
  ngOnInit() {
    forkJoin({
      groups: this.api.getGroups(true).pipe(catchError(() => of([]))),
      subscriptions: this.api.getAssignableSubscriptions().pipe(catchError(() => of([])))
    }).subscribe({
      next: ({ groups, subscriptions }) => {
        this.groups = (groups ?? []).filter((group) => group.canManageMembers);
        this.subscriptionOptions = this.buildSubscriptionOptions(subscriptions ?? []);
        this.selectedGroupId = this.groups[0]?.groupId ?? 0;
        this.selectedSubscriptionId = this.subscriptionOptions[0]?.subscriptionId ?? 0;
        this.loading = false;
      },
      error: () => {
        this.error = "Failed to load group license details.";
        this.loading = false;
      }
    });
  }
  get selectedGroup() {
    return this.groups.find((group) => group.groupId === Number(this.selectedGroupId));
  }
  get selectedSubscription() {
    return this.subscriptionOptions.find((item) => item.subscriptionId === Number(this.selectedSubscriptionId));
  }
  assignLicense() {
    this.error = "";
    this.result = null;
    if (!this.selectedGroupId) {
      this.error = "Please select a group.";
      return;
    }
    if (!this.selectedSubscriptionId) {
      this.error = "Please select a license.";
      return;
    }
    this.saving = true;
    this.api.assignLicenseToGroup({
      groupId: Number(this.selectedGroupId),
      subscriptionId: Number(this.selectedSubscriptionId),
      isActive: true,
      includeInactiveEmployees: this.includeInactiveEmployees
    }).subscribe({
      next: (result) => {
        this.result = result;
        this.saving = false;
        this.refreshSubscriptions();
      },
      error: (err) => {
        this.error = this.formatApiError(err?.error) || "Failed to assign group license.";
        this.saving = false;
      }
    });
  }
  refreshSubscriptions() {
    this.api.getAssignableSubscriptions().pipe(catchError(() => of([]))).subscribe({
      next: (subscriptions) => {
        this.subscriptionOptions = this.buildSubscriptionOptions(subscriptions ?? []);
        if (!this.subscriptionOptions.some((item) => item.subscriptionId === Number(this.selectedSubscriptionId))) {
          this.selectedSubscriptionId = this.subscriptionOptions[0]?.subscriptionId ?? 0;
        }
      }
    });
  }
  buildSubscriptionOptions(subscriptions) {
    return (subscriptions ?? []).filter((sub) => this.isActiveSubscription(sub)).filter((sub) => Math.max(Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0)) > 1).map((sub) => ({
      subscriptionId: sub.subscriptionId,
      productTitle: sub.productTitle || `App #${sub.productId}`,
      remaining: Math.max(0, Number(sub.noOfLicenses || 0)),
      total: Math.max(Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0)),
      expiresOn: sub.expiredOn
    })).sort((a, b) => a.productTitle.localeCompare(b.productTitle));
  }
  isActiveSubscription(sub) {
    if (sub.isActive === false || sub.isExpired)
      return false;
    const end = Date.parse(sub.expiredOn);
    return Number.isFinite(end) ? end > Date.now() : true;
  }
  formatApiError(error) {
    if (typeof error === "string")
      return error;
    if (error && typeof error === "object") {
      const message = error["message"];
      const title = error["title"];
      if (typeof message === "string")
        return message;
      if (typeof title === "string")
        return title;
    }
    return "";
  }
  static \u0275fac = function AccountAssignGroupLicensePageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountAssignGroupLicensePageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountAssignGroupLicensePageComponent, selectors: [["app-account-assign-group-license-page"]], decls: 64, vars: 13, consts: [[1, "assign-group-shell"], [1, "breadcrumb"], ["routerLink", "/account"], [1, "sep"], ["routerLink", "/account/groups"], [1, "active"], [1, "assign-panel"], [1, "panel-head"], ["type", "button", "routerLink", "/account/groups", 1, "back-btn"], [1, "assign-form", 3, "ngSubmit"], ["name", "selectedGroupId", 3, "ngModelChange", "ngModel"], [3, "ngValue"], ["name", "selectedSubscriptionId", 3, "ngModelChange", "ngModel"], [1, "check-row"], ["type", "checkbox", "name", "includeInactiveEmployees", 3, "ngModelChange", "ngModel"], [1, "summary-grid"], [1, "actions"], ["type", "button", "routerLink", "/account/groups"], ["type", "submit", 3, "disabled"], [1, "status"], [1, "status", "error"], ["aria-live", "polite", 1, "result-card"], [1, "result-grid"]], template: function AccountAssignGroupLicensePageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 0)(1, "p", 1)(2, "a", 2);
      \u0275\u0275text(3, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(4, "span", 3);
      \u0275\u0275text(5, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(6, "a", 4);
      \u0275\u0275text(7, "Groups");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(8, "span", 3);
      \u0275\u0275text(9, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(10, "span", 5);
      \u0275\u0275text(11, "Assign Group License");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(12, "div", 6)(13, "header", 7)(14, "div")(15, "h1");
      \u0275\u0275text(16, "Assign Group License");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(17, "p");
      \u0275\u0275text(18, "Select a group and app license to assign access to group members.");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(19, "button", 8);
      \u0275\u0275text(20, "Back");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(21, "form", 9);
      \u0275\u0275listener("ngSubmit", function AccountAssignGroupLicensePageComponent_Template_form_ngSubmit_21_listener() {
        return ctx.assignLicense();
      });
      \u0275\u0275elementStart(22, "label")(23, "span");
      \u0275\u0275text(24, "Group");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(25, "select", 10);
      \u0275\u0275twoWayListener("ngModelChange", function AccountAssignGroupLicensePageComponent_Template_select_ngModelChange_25_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.selectedGroupId, $event) || (ctx.selectedGroupId = $event);
        return $event;
      });
      \u0275\u0275listener("ngModelChange", function AccountAssignGroupLicensePageComponent_Template_select_ngModelChange_25_listener() {
        return ctx.result = null;
      });
      \u0275\u0275repeaterCreate(26, AccountAssignGroupLicensePageComponent_For_27_Template, 2, 3, "option", 11, _forTrack0);
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(28, "label")(29, "span");
      \u0275\u0275text(30, "License");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(31, "select", 12);
      \u0275\u0275twoWayListener("ngModelChange", function AccountAssignGroupLicensePageComponent_Template_select_ngModelChange_31_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.selectedSubscriptionId, $event) || (ctx.selectedSubscriptionId = $event);
        return $event;
      });
      \u0275\u0275listener("ngModelChange", function AccountAssignGroupLicensePageComponent_Template_select_ngModelChange_31_listener() {
        return ctx.result = null;
      });
      \u0275\u0275repeaterCreate(32, AccountAssignGroupLicensePageComponent_For_33_Template, 2, 3, "option", 11, _forTrack1);
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(34, "label", 13)(35, "input", 14);
      \u0275\u0275twoWayListener("ngModelChange", function AccountAssignGroupLicensePageComponent_Template_input_ngModelChange_35_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.includeInactiveEmployees, $event) || (ctx.includeInactiveEmployees = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(36, "span");
      \u0275\u0275text(37, "Include inactive employees");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(38, "div", 15)(39, "article")(40, "small");
      \u0275\u0275text(41, "Selected Group");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(42, "strong");
      \u0275\u0275text(43);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(44, "article")(45, "small");
      \u0275\u0275text(46, "Members");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(47, "strong");
      \u0275\u0275text(48);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(49, "article")(50, "small");
      \u0275\u0275text(51, "Remaining Licenses");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(52, "strong");
      \u0275\u0275text(53);
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(54, "div", 16)(55, "button", 17);
      \u0275\u0275text(56, "Cancel");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(57, "button", 18);
      \u0275\u0275text(58);
      \u0275\u0275elementEnd()()();
      \u0275\u0275conditionalCreate(59, AccountAssignGroupLicensePageComponent_Conditional_59_Template, 2, 0, "p", 19);
      \u0275\u0275conditionalCreate(60, AccountAssignGroupLicensePageComponent_Conditional_60_Template, 2, 0, "p", 20);
      \u0275\u0275conditionalCreate(61, AccountAssignGroupLicensePageComponent_Conditional_61_Template, 2, 0, "p", 20);
      \u0275\u0275conditionalCreate(62, AccountAssignGroupLicensePageComponent_Conditional_62_Template, 2, 1, "p", 20);
      \u0275\u0275conditionalCreate(63, AccountAssignGroupLicensePageComponent_Conditional_63_Template, 20, 5, "section", 21);
      \u0275\u0275elementEnd()();
    }
    if (rf & 2) {
      \u0275\u0275advance(25);
      \u0275\u0275twoWayProperty("ngModel", ctx.selectedGroupId);
      \u0275\u0275control();
      \u0275\u0275advance();
      \u0275\u0275repeater(ctx.groups);
      \u0275\u0275advance(5);
      \u0275\u0275twoWayProperty("ngModel", ctx.selectedSubscriptionId);
      \u0275\u0275control();
      \u0275\u0275advance();
      \u0275\u0275repeater(ctx.subscriptionOptions);
      \u0275\u0275advance(3);
      \u0275\u0275twoWayProperty("ngModel", ctx.includeInactiveEmployees);
      \u0275\u0275control();
      \u0275\u0275advance(8);
      \u0275\u0275textInterpolate(ctx.selectedGroup?.name || "-");
      \u0275\u0275advance(5);
      \u0275\u0275textInterpolate(ctx.selectedGroup?.employeeCount || 0);
      \u0275\u0275advance(5);
      \u0275\u0275textInterpolate(ctx.selectedSubscription?.remaining || 0);
      \u0275\u0275advance(4);
      \u0275\u0275property("disabled", ctx.loading || ctx.saving || !ctx.selectedGroupId || !ctx.selectedSubscriptionId);
      \u0275\u0275advance();
      \u0275\u0275textInterpolate1(" ", ctx.saving ? "Assigning..." : "Assign License", " ");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.loading ? 59 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(!ctx.loading && ctx.groups.length === 0 ? 60 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(!ctx.loading && ctx.subscriptionOptions.length === 0 ? 61 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.error ? 62 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.result ? 63 : -1);
    }
  }, dependencies: [CommonModule, FormsModule, \u0275NgNoValidate, NgSelectOption, \u0275NgSelectMultipleOption, CheckboxControlValueAccessor, SelectControlValueAccessor, NgControlStatus, NgControlStatusGroup, NgModel, NgForm, RouterLink], styles: ["\n[_nghost-%COMP%] {\n  display: block;\n}\n.assign-group-shell[_ngcontent-%COMP%] {\n  max-width: 1120px;\n  margin: 0 auto;\n  padding: 1rem;\n  color: #172033;\n}\n.breadcrumb[_ngcontent-%COMP%] {\n  margin: 0 0 1rem;\n  font-size: 1.12rem;\n  font-weight: 500;\n}\n.breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: inherit;\n  text-decoration: none;\n}\n.sep[_ngcontent-%COMP%] {\n  padding: 0 .45rem;\n  color: #64748b;\n}\n.active[_ngcontent-%COMP%] {\n  color: #e30000;\n}\n.assign-panel[_ngcontent-%COMP%] {\n  border: 1px solid #d8dde3;\n  border-radius: .5rem;\n  background: #fff;\n  box-shadow: 0 14px 32px rgba(15, 23, 42, .07);\n  overflow: hidden;\n}\n.panel-head[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 1rem;\n  padding: 1.25rem 1.35rem;\n  border-bottom: 1px solid #e5e8ec;\n  background: #f8fafc;\n}\n.panel-head[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 1.8rem;\n  font-weight: 650;\n  color: #0f172a;\n}\n.panel-head[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: .25rem 0 0;\n  color: #526579;\n}\n.back-btn[_ngcontent-%COMP%] {\n  border: 1px solid #cbd5e1;\n  border-radius: .45rem;\n  background: #fff;\n  color: #0f49b8;\n  padding: .6rem .95rem;\n  font-weight: 700;\n  cursor: pointer;\n}\n.assign-form[_ngcontent-%COMP%] {\n  display: grid;\n  gap: 1rem;\n  padding: 1.35rem;\n}\nlabel[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .45rem;\n  font-weight: 700;\n}\nselect[_ngcontent-%COMP%] {\n  min-height: 3rem;\n  border: 1px solid #abc0d1;\n  border-radius: .45rem;\n  background: #fff;\n  padding: 0 .75rem;\n  font-size: 1rem;\n  color: #0f172a;\n}\n.check-row[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: .55rem;\n  font-weight: 600;\n  color: #334155;\n}\n.check-row[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  width: 18px;\n  height: 18px;\n}\n.summary-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: .8rem;\n}\n.summary-grid[_ngcontent-%COMP%]   article[_ngcontent-%COMP%] {\n  border: 1px solid #e2e8f0;\n  border-radius: .45rem;\n  background: #fbfcfe;\n  padding: .9rem;\n}\n.summary-grid[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block;\n  color: #64748b;\n  font-weight: 700;\n}\n.summary-grid[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  display: block;\n  margin-top: .3rem;\n  font-size: 1.2rem;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.actions[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: flex-end;\n  gap: .75rem;\n}\n.actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 0;\n  border-radius: .4rem;\n  padding: .7rem 1.1rem;\n  background: #fff;\n  color: #e30000;\n  box-shadow: 0 8px 20px rgba(15, 23, 42, .09);\n  font-weight: 700;\n  cursor: pointer;\n}\n.actions[_ngcontent-%COMP%]   button[type=submit][_ngcontent-%COMP%] {\n  background: #0f49b8;\n  color: #fff;\n}\n.actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:disabled {\n  opacity: .55;\n  cursor: not-allowed;\n}\n.status[_ngcontent-%COMP%] {\n  margin: 0;\n  padding: 0 1.35rem 1rem;\n  color: #526579;\n}\n.error[_ngcontent-%COMP%] {\n  color: #b00020;\n}\n.result-card[_ngcontent-%COMP%] {\n  margin: 0 1.35rem 1.35rem;\n  border: 1px solid #bbf7d0;\n  border-radius: .5rem;\n  background: #f0fdf4;\n  padding: 1rem;\n}\n.result-card[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0 0 .75rem;\n  font-size: 1.25rem;\n  color: #14532d;\n}\n.result-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: .65rem;\n}\n.result-grid[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  border: 1px solid #dcfce7;\n  border-radius: .4rem;\n  background: #fff;\n  padding: .65rem;\n  color: #166534;\n}\n.result-grid[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 1.3rem;\n  color: #052e16;\n}\n@media (max-width: 760px) {\n  .panel-head[_ngcontent-%COMP%] {\n    display: grid;\n  }\n  .summary-grid[_ngcontent-%COMP%], \n   .result-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .actions[_ngcontent-%COMP%] {\n    justify-content: flex-start;\n    flex-wrap: wrap;\n  }\n}\n/*# sourceMappingURL=account-assign-group-license.page.css.map */"] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountAssignGroupLicensePageComponent, [{
    type: Component,
    args: [{ selector: "app-account-assign-group-license-page", standalone: true, imports: [CommonModule, FormsModule, RouterLink], template: `
    <section class="assign-group-shell">
      <p class="breadcrumb">
        <a routerLink="/account">Account</a>
        <span class="sep">/</span>
        <a routerLink="/account/groups">Groups</a>
        <span class="sep">/</span>
        <span class="active">Assign Group License</span>
      </p>

      <div class="assign-panel">
        <header class="panel-head">
          <div>
            <h1>Assign Group License</h1>
            <p>Select a group and app license to assign access to group members.</p>
          </div>
          <button type="button" class="back-btn" routerLink="/account/groups">Back</button>
        </header>

        <form class="assign-form" (ngSubmit)="assignLicense()">
          <label>
            <span>Group</span>
            <select name="selectedGroupId" [(ngModel)]="selectedGroupId" (ngModelChange)="result = null">
              @for (group of groups; track group.groupId) {
                <option [ngValue]="group.groupId">{{ group.name }} ({{ group.employeeCount }} members)</option>
              }
            </select>
          </label>

          <label>
            <span>License</span>
            <select name="selectedSubscriptionId" [(ngModel)]="selectedSubscriptionId" (ngModelChange)="result = null">
              @for (item of subscriptionOptions; track item.subscriptionId) {
                <option [ngValue]="item.subscriptionId">
                  {{ item.productTitle }} - {{ item.remaining }} remaining
                </option>
              }
            </select>
          </label>

          <label class="check-row">
            <input type="checkbox" name="includeInactiveEmployees" [(ngModel)]="includeInactiveEmployees" />
            <span>Include inactive employees</span>
          </label>

          <div class="summary-grid">
            <article>
              <small>Selected Group</small>
              <strong>{{ selectedGroup?.name || '-' }}</strong>
            </article>
            <article>
              <small>Members</small>
              <strong>{{ selectedGroup?.employeeCount || 0 }}</strong>
            </article>
            <article>
              <small>Remaining Licenses</small>
              <strong>{{ selectedSubscription?.remaining || 0 }}</strong>
            </article>
          </div>

          <div class="actions">
            <button type="button" routerLink="/account/groups">Cancel</button>
            <button type="submit" [disabled]="loading || saving || !selectedGroupId || !selectedSubscriptionId">
              {{ saving ? 'Assigning...' : 'Assign License' }}
            </button>
          </div>
        </form>

        @if (loading) {
          <p class="status">Loading group license details...</p>
        }
        @if (!loading && groups.length === 0) {
          <p class="status error">No manageable groups found.</p>
        }
        @if (!loading && subscriptionOptions.length === 0) {
          <p class="status error">No group license plan found.</p>
        }
        @if (error) {
          <p class="status error">{{ error }}</p>
        }
        @if (result) {
          <section class="result-card" aria-live="polite">
            <h2>{{ result.groupName }}</h2>
            <div class="result-grid">
              <span><strong>{{ result.requestedUsers }}</strong> Requested</span>
              <span><strong>{{ result.assignedUsers }}</strong> Assigned</span>
              <span><strong>{{ result.skippedUsers }}</strong> Skipped</span>
              <span><strong>{{ result.remainingLicenses }}</strong> Remaining</span>
            </div>
          </section>
        }
      </div>
    </section>
  `, styles: ["/* angular:styles/component:css;67bbb650cd3ecb652d980d35ceac3187b230e2ae076c4136e7aedfe7e824256b;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-assign-group-license.page.ts */\n:host {\n  display: block;\n}\n.assign-group-shell {\n  max-width: 1120px;\n  margin: 0 auto;\n  padding: 1rem;\n  color: #172033;\n}\n.breadcrumb {\n  margin: 0 0 1rem;\n  font-size: 1.12rem;\n  font-weight: 500;\n}\n.breadcrumb a {\n  color: inherit;\n  text-decoration: none;\n}\n.sep {\n  padding: 0 .45rem;\n  color: #64748b;\n}\n.active {\n  color: #e30000;\n}\n.assign-panel {\n  border: 1px solid #d8dde3;\n  border-radius: .5rem;\n  background: #fff;\n  box-shadow: 0 14px 32px rgba(15, 23, 42, .07);\n  overflow: hidden;\n}\n.panel-head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 1rem;\n  padding: 1.25rem 1.35rem;\n  border-bottom: 1px solid #e5e8ec;\n  background: #f8fafc;\n}\n.panel-head h1 {\n  margin: 0;\n  font-size: 1.8rem;\n  font-weight: 650;\n  color: #0f172a;\n}\n.panel-head p {\n  margin: .25rem 0 0;\n  color: #526579;\n}\n.back-btn {\n  border: 1px solid #cbd5e1;\n  border-radius: .45rem;\n  background: #fff;\n  color: #0f49b8;\n  padding: .6rem .95rem;\n  font-weight: 700;\n  cursor: pointer;\n}\n.assign-form {\n  display: grid;\n  gap: 1rem;\n  padding: 1.35rem;\n}\nlabel {\n  display: grid;\n  gap: .45rem;\n  font-weight: 700;\n}\nselect {\n  min-height: 3rem;\n  border: 1px solid #abc0d1;\n  border-radius: .45rem;\n  background: #fff;\n  padding: 0 .75rem;\n  font-size: 1rem;\n  color: #0f172a;\n}\n.check-row {\n  display: flex;\n  align-items: center;\n  gap: .55rem;\n  font-weight: 600;\n  color: #334155;\n}\n.check-row input {\n  width: 18px;\n  height: 18px;\n}\n.summary-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: .8rem;\n}\n.summary-grid article {\n  border: 1px solid #e2e8f0;\n  border-radius: .45rem;\n  background: #fbfcfe;\n  padding: .9rem;\n}\n.summary-grid small {\n  display: block;\n  color: #64748b;\n  font-weight: 700;\n}\n.summary-grid strong {\n  display: block;\n  margin-top: .3rem;\n  font-size: 1.2rem;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.actions {\n  display: flex;\n  justify-content: flex-end;\n  gap: .75rem;\n}\n.actions button {\n  border: 0;\n  border-radius: .4rem;\n  padding: .7rem 1.1rem;\n  background: #fff;\n  color: #e30000;\n  box-shadow: 0 8px 20px rgba(15, 23, 42, .09);\n  font-weight: 700;\n  cursor: pointer;\n}\n.actions button[type=submit] {\n  background: #0f49b8;\n  color: #fff;\n}\n.actions button:disabled {\n  opacity: .55;\n  cursor: not-allowed;\n}\n.status {\n  margin: 0;\n  padding: 0 1.35rem 1rem;\n  color: #526579;\n}\n.error {\n  color: #b00020;\n}\n.result-card {\n  margin: 0 1.35rem 1.35rem;\n  border: 1px solid #bbf7d0;\n  border-radius: .5rem;\n  background: #f0fdf4;\n  padding: 1rem;\n}\n.result-card h2 {\n  margin: 0 0 .75rem;\n  font-size: 1.25rem;\n  color: #14532d;\n}\n.result-grid {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: .65rem;\n}\n.result-grid span {\n  border: 1px solid #dcfce7;\n  border-radius: .4rem;\n  background: #fff;\n  padding: .65rem;\n  color: #166534;\n}\n.result-grid strong {\n  display: block;\n  font-size: 1.3rem;\n  color: #052e16;\n}\n@media (max-width: 760px) {\n  .panel-head {\n    display: grid;\n  }\n  .summary-grid,\n  .result-grid {\n    grid-template-columns: 1fr;\n  }\n  .actions {\n    justify-content: flex-start;\n    flex-wrap: wrap;\n  }\n}\n/*# sourceMappingURL=account-assign-group-license.page.css.map */\n"] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountAssignGroupLicensePageComponent, { className: "AccountAssignGroupLicensePageComponent", filePath: "src/app/pages/account-assign-group-license.page.ts", lineNumber: 119 });
})();
export {
  AccountAssignGroupLicensePageComponent
};
//# debugId=1b31d052-5255-5a3e-a62d-53686384c389
//# sourceMappingURL=chunk-PZPCWT7K.js.map
