import {
  SoftwareAppsService
} from "./chunk-Z7I5M446.js";
import "./chunk-X6ZU6TMJ.js";
import {
  ConfirmDialogService
} from "./chunk-HS4H6AQT.js";
import {
  ApiService
} from "./chunk-JATLN4LS.js";
import {
  CommonModule,
  RouterLink
} from "./chunk-TMD57DAQ.js";
import {
  AuthService
} from "./chunk-T5JTNMUP.js";
import {
  Component,
  catchError,
  computed,
  firstValueFrom,
  of,
  setClassMetadata,
  signal,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵclassMap,
  ɵɵclassProp,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵdefineComponent,
  ɵɵdirectiveInject,
  ɵɵelement,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵgetCurrentView,
  ɵɵlistener,
  ɵɵnextContext,
  ɵɵproperty,
  ɵɵpureFunction1,
  ɵɵrepeater,
  ɵɵrepeaterCreate,
  ɵɵrepeaterTrackByIdentity,
  ɵɵresetView,
  ɵɵrestoreView,
  ɵɵstyleProp,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtextInterpolate1,
  ɵɵtextInterpolate2
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import {
  __spreadProps,
  __spreadValues
} from "./chunk-7OWJBBAS.js";

// src/app/pages/account-licenses-redesign.page.ts
var _c0 = (a0) => ["/products", a0];
var _forTrack0 = ($index, $item) => $item.id;
var _forTrack1 = ($index, $item) => $item.viewKey || $item.subscriptionId;
function AccountLicensesRedesignPageComponent_For_126_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 38);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const group_r1 = ctx.$implicit;
    \u0275\u0275property("value", group_r1.id);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(group_r1.name);
  }
}
function AccountLicensesRedesignPageComponent_For_134_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 38);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const software_r2 = ctx.$implicit;
    \u0275\u0275property("value", software_r2.id);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(software_r2.name);
  }
}
function AccountLicensesRedesignPageComponent_Conditional_157_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 47);
    \u0275\u0275text(1, "Loading subscriptions...");
    \u0275\u0275elementEnd();
  }
}
function AccountLicensesRedesignPageComponent_Conditional_158_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 48);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.error());
  }
}
function AccountLicensesRedesignPageComponent_Conditional_159_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 47);
    \u0275\u0275text(1, "No licenses match the selected filters.");
    \u0275\u0275elementEnd();
  }
}
function AccountLicensesRedesignPageComponent_Conditional_160_For_24_Conditional_50_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 73);
    \u0275\u0275text(1, "Renew");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const row_r4 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275property("routerLink", \u0275\u0275pureFunction1(1, _c0, row_r4.productId));
  }
}
function AccountLicensesRedesignPageComponent_Conditional_160_For_24_Conditional_51_Template(rf, ctx) {
  if (rf & 1) {
    const _r5 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 76);
    \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_Conditional_160_For_24_Conditional_51_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r5);
      const row_r4 = \u0275\u0275nextContext().$implicit;
      const ctx_r2 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r2.cancel(row_r4));
    });
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const row_r4 = \u0275\u0275nextContext().$implicit;
    const ctx_r2 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.cancellingSubscriptionId() === row_r4.subscriptionId ? "Cancelling..." : "Manage");
  }
}
function AccountLicensesRedesignPageComponent_Conditional_160_For_24_Conditional_52_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 75);
    \u0275\u0275text(1, "Details");
    \u0275\u0275elementEnd();
  }
}
function AccountLicensesRedesignPageComponent_Conditional_160_For_24_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "tr")(1, "td")(2, "div", 65)(3, "span", 66);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "span")(6, "strong");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "small");
    \u0275\u0275text(9);
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(10, "td")(11, "span", 67);
    \u0275\u0275element(12, "i");
    \u0275\u0275text(13);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(14, "td")(15, "span", 68)(16, "span", 10);
    \u0275\u0275text(17, "apartment");
    \u0275\u0275elementEnd();
    \u0275\u0275text(18);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(19, "td")(20, "div", 69)(21, "span", 70);
    \u0275\u0275text(22);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "span")(24, "strong");
    \u0275\u0275text(25);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "small");
    \u0275\u0275text(27);
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(28, "td")(29, "code");
    \u0275\u0275text(30);
    \u0275\u0275elementStart(31, "span", 10);
    \u0275\u0275text(32, "content_copy");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(33, "small");
    \u0275\u0275text(34);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(35, "td")(36, "strong");
    \u0275\u0275text(37);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(38, "span", 71);
    \u0275\u0275text(39);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(40, "td")(41, "span");
    \u0275\u0275text(42);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(43, "small");
    \u0275\u0275text(44);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(45, "td")(46, "span", 72);
    \u0275\u0275element(47, "i");
    \u0275\u0275text(48);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(49, "td");
    \u0275\u0275conditionalCreate(50, AccountLicensesRedesignPageComponent_Conditional_160_For_24_Conditional_50_Template, 2, 3, "a", 73)(51, AccountLicensesRedesignPageComponent_Conditional_160_For_24_Conditional_51_Template, 2, 1, "button", 74)(52, AccountLicensesRedesignPageComponent_Conditional_160_For_24_Conditional_52_Template, 2, 0, "a", 75);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const row_r4 = ctx.$implicit;
    const ctx_r2 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r2.userInitials());
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r2.currentUserLabel());
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r2.currentUserEmail());
    \u0275\u0275advance(2);
    \u0275\u0275classProp("group", ctx_r2.isGroupPlan(row_r4));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r2.resolvePlanType(row_r4));
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r2.isGroupPlan(row_r4) ? row_r4.groupName || "Not assigned" : "\u2014");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r2.appCode(row_r4));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r2.softwareLabel(row_r4));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r2.softwareTier(row_r4));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1("", ctx_r2.licenseBundleLabel(row_r4), " ");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r2.isGroupPlan(row_r4) ? ctx_r2.softwareLabel(row_r4) + "'s Licenses" : "Standalone node");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r2.licenseCount(row_r4));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r2.licenseCount(row_r4) === 1 ? "License" : "Licenses");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2("", ctx_r2.formatDate(row_r4.startOn), " \u2192 ", ctx_r2.formatDate(row_r4.expiredOn));
    \u0275\u0275advance();
    \u0275\u0275classProp("warn-text", ctx_r2.statusClass(row_r4) === "warning");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.renewalNote(row_r4));
    \u0275\u0275advance(2);
    \u0275\u0275classMap(ctx_r2.statusClass(row_r4));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r2.statusLabel(row_r4));
    \u0275\u0275advance(2);
    \u0275\u0275conditional(ctx_r2.isExpired(row_r4) || ctx_r2.statusClass(row_r4) === "warning" ? 50 : ctx_r2.canCancel(row_r4) ? 51 : 52);
  }
}
function AccountLicensesRedesignPageComponent_Conditional_160_For_27_Conditional_48_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 81);
    \u0275\u0275text(1, "Renew License");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(2, "a", 80);
    \u0275\u0275text(3, "Details");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const row_r6 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275property("routerLink", \u0275\u0275pureFunction1(1, _c0, row_r6.productId));
  }
}
function AccountLicensesRedesignPageComponent_Conditional_160_For_27_Conditional_49_Template(rf, ctx) {
  if (rf & 1) {
    const _r7 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "a", 80);
    \u0275\u0275text(1, "Manage Seats");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(2, "button", 82);
    \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_Conditional_160_For_27_Conditional_49_Template_button_click_2_listener() {
      \u0275\u0275restoreView(_r7);
      const row_r6 = \u0275\u0275nextContext().$implicit;
      const ctx_r2 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r2.cancel(row_r6));
    });
    \u0275\u0275text(3, "Cancel Plan");
    \u0275\u0275elementEnd();
  }
}
function AccountLicensesRedesignPageComponent_Conditional_160_For_27_Conditional_50_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 80);
    \u0275\u0275text(1, "Details");
    \u0275\u0275elementEnd();
  }
}
function AccountLicensesRedesignPageComponent_Conditional_160_For_27_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "article", 77)(1, "header")(2, "div", 69)(3, "span", 70);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "span")(6, "strong");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "small");
    \u0275\u0275text(9);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(10, "div", 78)(11, "span", 67);
    \u0275\u0275text(12);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "span", 72);
    \u0275\u0275element(14, "i");
    \u0275\u0275text(15);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(16, "dl")(17, "div")(18, "dt");
    \u0275\u0275text(19, "Assigned User:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(20, "dd")(21, "span", 79);
    \u0275\u0275text(22);
    \u0275\u0275elementEnd();
    \u0275\u0275text(23);
    \u0275\u0275elementStart(24, "small");
    \u0275\u0275text(25);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(26, "div")(27, "dt");
    \u0275\u0275text(28, "License ID:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(29, "dd")(30, "code");
    \u0275\u0275text(31);
    \u0275\u0275elementStart(32, "span", 10);
    \u0275\u0275text(33, "content_copy");
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(34, "div")(35, "dt");
    \u0275\u0275text(36, "Allocated Seats:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(37, "dd")(38, "b");
    \u0275\u0275text(39);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(40, "div")(41, "dt");
    \u0275\u0275text(42, "Term:");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(43, "dd");
    \u0275\u0275text(44);
    \u0275\u0275elementStart(45, "small");
    \u0275\u0275text(46);
    \u0275\u0275elementEnd()()()();
    \u0275\u0275elementStart(47, "footer");
    \u0275\u0275conditionalCreate(48, AccountLicensesRedesignPageComponent_Conditional_160_For_27_Conditional_48_Template, 4, 3)(49, AccountLicensesRedesignPageComponent_Conditional_160_For_27_Conditional_49_Template, 4, 0)(50, AccountLicensesRedesignPageComponent_Conditional_160_For_27_Conditional_50_Template, 2, 0, "a", 80);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const row_r6 = ctx.$implicit;
    const ctx_r2 = \u0275\u0275nextContext(2);
    \u0275\u0275classProp("needs-attention", ctx_r2.statusClass(row_r6) === "warning");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r2.appCode(row_r6));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r2.softwareLabel(row_r6));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r2.softwareTier(row_r6));
    \u0275\u0275advance(2);
    \u0275\u0275classProp("group", ctx_r2.isGroupPlan(row_r6));
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.resolvePlanType(row_r6));
    \u0275\u0275advance();
    \u0275\u0275classMap(ctx_r2.statusClass(row_r6));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r2.statusLabel(row_r6));
    \u0275\u0275advance(7);
    \u0275\u0275textInterpolate(ctx_r2.userInitials());
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("", ctx_r2.currentUserLabel(), " ");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("(", ctx_r2.isGroupPlan(row_r6) ? row_r6.groupName || "Team" : "Direct node", ")");
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate1("", ctx_r2.licenseBundleLabel(row_r6), " ");
    \u0275\u0275advance(8);
    \u0275\u0275textInterpolate2("", ctx_r2.licenseCount(row_r6), " ", ctx_r2.licenseCount(row_r6) === 1 ? "License" : "Licenses");
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate2("", ctx_r2.formatDate(row_r6.startOn), " \u2192 ", ctx_r2.formatDate(row_r6.expiredOn));
    \u0275\u0275advance();
    \u0275\u0275classProp("warn-text", ctx_r2.statusClass(row_r6) === "warning");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.renewalNote(row_r6));
    \u0275\u0275advance(2);
    \u0275\u0275conditional(ctx_r2.isExpired(row_r6) || ctx_r2.statusClass(row_r6) === "warning" ? 48 : ctx_r2.canCancel(row_r6) ? 49 : 50);
  }
}
function AccountLicensesRedesignPageComponent_Conditional_160_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 62)(1, "table")(2, "thead")(3, "tr")(4, "th");
    \u0275\u0275text(5, "USER");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "th");
    \u0275\u0275text(7, "PLAN TYPE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "th");
    \u0275\u0275text(9, "GROUP / SCOPE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "th");
    \u0275\u0275text(11, "SOFTWARE");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "th");
    \u0275\u0275text(13, "LICENSE ID");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "th");
    \u0275\u0275text(15, "SEATS");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "th");
    \u0275\u0275text(17, "VALIDITY (START \u2192 END)");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "th");
    \u0275\u0275text(19, "STATUS");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(20, "th");
    \u0275\u0275text(21, "ACTION");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(22, "tbody");
    \u0275\u0275repeaterCreate(23, AccountLicensesRedesignPageComponent_Conditional_160_For_24_Template, 53, 23, "tr", null, _forTrack1);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(25, "div", 63);
    \u0275\u0275repeaterCreate(26, AccountLicensesRedesignPageComponent_Conditional_160_For_27_Template, 51, 23, "article", 64, _forTrack1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance(23);
    \u0275\u0275repeater(ctx_r2.pagedRows());
    \u0275\u0275advance(3);
    \u0275\u0275repeater(ctx_r2.pagedRows());
  }
}
function AccountLicensesRedesignPageComponent_For_193_Template(rf, ctx) {
  if (rf & 1) {
    const _r8 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 32);
    \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_For_193_Template_button_click_0_listener() {
      const page_r9 = \u0275\u0275restoreView(_r8).$implicit;
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.goToPage(page_r9));
    });
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const page_r9 = ctx.$implicit;
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275classProp("active", ctx_r2.currentPage() === page_r9);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(page_r9);
  }
}
function AccountLicensesRedesignPageComponent_Conditional_196_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 58);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.actionError());
  }
}
function AccountLicensesRedesignPageComponent_Conditional_197_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 59);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.actionMessage());
  }
}
var AccountLicensesRedesignPageComponent = class _AccountLicensesRedesignPageComponent {
  constructor(api, auth, confirm, apps) {
    this.api = api;
    this.auth = auth;
    this.confirm = confirm;
    this.apps = apps;
  }
  api;
  auth;
  confirm;
  apps;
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
  actionMessage = signal(
    null,
    ...ngDevMode ? [{ debugName: "actionMessage" }] : (
      /* istanbul ignore next */
      []
    )
  );
  actionError = signal(
    null,
    ...ngDevMode ? [{ debugName: "actionError" }] : (
      /* istanbul ignore next */
      []
    )
  );
  cancellingSubscriptionId = signal(
    null,
    ...ngDevMode ? [{ debugName: "cancellingSubscriptionId" }] : (
      /* istanbul ignore next */
      []
    )
  );
  rows = signal(
    [],
    ...ngDevMode ? [{ debugName: "rows" }] : (
      /* istanbul ignore next */
      []
    )
  );
  groupFilter = signal(
    "all",
    ...ngDevMode ? [{ debugName: "groupFilter" }] : (
      /* istanbul ignore next */
      []
    )
  );
  softwareFilter = signal(
    "all",
    ...ngDevMode ? [{ debugName: "softwareFilter" }] : (
      /* istanbul ignore next */
      []
    )
  );
  statusFilter = signal(
    "all",
    ...ngDevMode ? [{ debugName: "statusFilter" }] : (
      /* istanbul ignore next */
      []
    )
  );
  planFilter = signal(
    "all",
    ...ngDevMode ? [{ debugName: "planFilter" }] : (
      /* istanbul ignore next */
      []
    )
  );
  searchTerm = signal(
    "",
    ...ngDevMode ? [{ debugName: "searchTerm" }] : (
      /* istanbul ignore next */
      []
    )
  );
  currentPage = signal(
    1,
    ...ngDevMode ? [{ debugName: "currentPage" }] : (
      /* istanbul ignore next */
      []
    )
  );
  pageSize = 4;
  currentUserLabel = computed(
    () => this.auth.currentUser().trim() || this.auth.currentUserEmail().trim() || "Current User",
    ...ngDevMode ? [{ debugName: "currentUserLabel" }] : (
      /* istanbul ignore next */
      []
    )
  );
  currentUserEmail = computed(
    () => this.auth.currentUserEmail().trim(),
    ...ngDevMode ? [{ debugName: "currentUserEmail" }] : (
      /* istanbul ignore next */
      []
    )
  );
  groupOptions = computed(
    () => {
      const options = /* @__PURE__ */ new Map();
      for (const row of this.rows()) {
        if (this.isGroupPlan(row) && Number(row.groupId || 0) > 0) {
          options.set(Number(row.groupId), row.groupName?.trim() || `Group ${row.groupId}`);
        }
      }
      return Array.from(options, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
    },
    ...ngDevMode ? [{ debugName: "groupOptions" }] : (
      /* istanbul ignore next */
      []
    )
  );
  softwareOptions = computed(
    () => {
      const options = /* @__PURE__ */ new Map();
      for (const row of this.rows()) {
        if ((row.productId || 0) > 0)
          options.set(row.productId, this.softwareLabel(row));
      }
      return Array.from(options, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
    },
    ...ngDevMode ? [{ debugName: "softwareOptions" }] : (
      /* istanbul ignore next */
      []
    )
  );
  groupPlanCount = computed(
    () => this.rows().filter((row) => this.isGroupPlan(row)).length,
    ...ngDevMode ? [{ debugName: "groupPlanCount" }] : (
      /* istanbul ignore next */
      []
    )
  );
  individualPlanCount = computed(
    () => this.rows().filter((row) => !this.isGroupPlan(row)).length,
    ...ngDevMode ? [{ debugName: "individualPlanCount" }] : (
      /* istanbul ignore next */
      []
    )
  );
  activeCount = computed(
    () => this.rows().filter((row) => !this.isExpired(row)).length,
    ...ngDevMode ? [{ debugName: "activeCount" }] : (
      /* istanbul ignore next */
      []
    )
  );
  expiringCount = computed(
    () => this.rows().filter((row) => !this.isExpired(row) && this.daysRemaining(row) <= 90).length,
    ...ngDevMode ? [{ debugName: "expiringCount" }] : (
      /* istanbul ignore next */
      []
    )
  );
  allocatedSeats = computed(
    () => this.rows().reduce((sum, row) => sum + this.licenseCount(row), 0),
    ...ngDevMode ? [{ debugName: "allocatedSeats" }] : (
      /* istanbul ignore next */
      []
    )
  );
  seatCapacity = computed(
    () => Math.max(24, this.allocatedSeats()),
    ...ngDevMode ? [{ debugName: "seatCapacity" }] : (
      /* istanbul ignore next */
      []
    )
  );
  filteredRows = computed(
    () => {
      const groupId = this.groupFilter() === "all" ? 0 : Number(this.groupFilter());
      const softwareId = this.softwareFilter() === "all" ? 0 : Number(this.softwareFilter());
      const query = this.searchTerm().trim().toLowerCase();
      return this.rows().filter((row) => this.planFilter() === "all" || this.planFilter() === "group" === this.isGroupPlan(row)).filter((row) => !groupId || Number(row.groupId || 0) === groupId).filter((row) => !softwareId || Number(row.productId || 0) === softwareId).filter((row) => this.statusFilter() === "all" || (this.statusFilter() === "active" ? !this.isExpired(row) : this.isExpired(row))).filter((row) => !query || [this.softwareLabel(row), this.licenseBundleLabel(row), this.currentUserLabel(), this.currentUserEmail(), row.groupName || ""].join(" ").toLowerCase().includes(query)).sort((a, b) => Number(this.isGroupPlan(b)) - Number(this.isGroupPlan(a)) || this.dateMs(b.startOn) - this.dateMs(a.startOn));
    },
    ...ngDevMode ? [{ debugName: "filteredRows" }] : (
      /* istanbul ignore next */
      []
    )
  );
  hasActiveFilters = computed(
    () => this.groupFilter() !== "all" || this.softwareFilter() !== "all" || this.statusFilter() !== "all" || !!this.searchTerm(),
    ...ngDevMode ? [{ debugName: "hasActiveFilters" }] : (
      /* istanbul ignore next */
      []
    )
  );
  totalPages = computed(
    () => Math.max(1, Math.ceil(this.filteredRows().length / this.pageSize)),
    ...ngDevMode ? [{ debugName: "totalPages" }] : (
      /* istanbul ignore next */
      []
    )
  );
  pagedRows = computed(
    () => this.filteredRows().slice((this.currentPage() - 1) * this.pageSize, this.currentPage() * this.pageSize),
    ...ngDevMode ? [{ debugName: "pagedRows" }] : (
      /* istanbul ignore next */
      []
    )
  );
  pageNumbers = computed(
    () => Array.from({ length: Math.min(3, this.totalPages()) }, (_, index) => index + 1),
    ...ngDevMode ? [{ debugName: "pageNumbers" }] : (
      /* istanbul ignore next */
      []
    )
  );
  rangeStart = computed(
    () => this.filteredRows().length ? (this.currentPage() - 1) * this.pageSize + 1 : 0,
    ...ngDevMode ? [{ debugName: "rangeStart" }] : (
      /* istanbul ignore next */
      []
    )
  );
  rangeEnd = computed(
    () => Math.min(this.currentPage() * this.pageSize, this.filteredRows().length),
    ...ngDevMode ? [{ debugName: "rangeEnd" }] : (
      /* istanbul ignore next */
      []
    )
  );
  ngOnInit() {
    this.loadSubscriptions();
  }
  setPlanFilter(value) {
    this.planFilter.set(value);
    this.currentPage.set(1);
  }
  setGroupFilter(value) {
    this.groupFilter.set(value || "all");
    this.currentPage.set(1);
  }
  setSoftwareFilter(value) {
    this.softwareFilter.set(value || "all");
    this.currentPage.set(1);
  }
  setStatusFilter(value) {
    this.statusFilter.set(value || "all");
    this.currentPage.set(1);
  }
  setSearch(value) {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }
  clearFilters() {
    this.groupFilter.set("all");
    this.softwareFilter.set("all");
    this.statusFilter.set("all");
    this.searchTerm.set("");
    this.currentPage.set(1);
  }
  goToPage(page) {
    this.currentPage.set(Math.min(Math.max(1, page), this.totalPages()));
  }
  previousPage() {
    this.goToPage(this.currentPage() - 1);
  }
  nextPage() {
    this.goToPage(this.currentPage() + 1);
  }
  isExpired(item) {
    if (item.isExpired)
      return true;
    const end = Date.parse(item.expiredOn);
    return Number.isFinite(end) && end < Date.now();
  }
  daysRemaining(item) {
    const end = Date.parse(item.expiredOn);
    return Number.isFinite(end) ? Math.ceil((end - Date.now()) / 864e5) : 9999;
  }
  statusLabel(item) {
    if (this.isExpired(item))
      return "Expired";
    if (item.cancelAtPeriodEnd)
      return "Ending Soon";
    if (this.daysRemaining(item) <= 90)
      return "Expiring Soon";
    return "Subscribed";
  }
  statusClass(item) {
    return this.isExpired(item) ? "expired" : this.daysRemaining(item) <= 90 || item.cancelAtPeriodEnd ? "warning" : "active";
  }
  renewalNote(item) {
    const days = this.daysRemaining(item);
    if (this.isExpired(item))
      return "Renewal required";
    if (item.cancelAtPeriodEnd)
      return "Renewal pending action";
    if (days <= 30)
      return `Expires in ${Math.max(0, days)} days`;
    if (days <= 90)
      return "Renew pending action";
    return this.isGroupPlan(item) ? "Auto-renews on end date" : "Annual billing active";
  }
  canCancel(item) {
    return !item.synthetic && !this.isExpired(item) && item.isActive !== false && item.cancelAtPeriodEnd !== true;
  }
  async cancel(item) {
    if (!this.canCancel(item) || this.cancellingSubscriptionId() !== null)
      return;
    const confirmed = await this.confirm.confirm({
      title: "Cancel Subscription",
      message: `This stops future renewals. You will keep access until ${this.formatDate(item.expiredOn)}. Cancellation does not issue a refund.`,
      confirmText: "Cancel plan",
      cancelText: "Keep plan",
      destructive: true
    });
    if (!confirmed)
      return;
    this.actionMessage.set(null);
    this.actionError.set(null);
    this.cancellingSubscriptionId.set(item.subscriptionId);
    this.api.cancelSubscription(item.subscriptionId).subscribe({
      next: (res) => {
        this.actionMessage.set(res.message || "Subscription cancelled successfully.");
        this.loadSubscriptions();
      },
      error: (err) => {
        this.actionError.set(typeof err?.error === "string" ? err.error : err?.error?.message || "Unable to cancel subscription right now.");
        this.cancellingSubscriptionId.set(null);
      },
      complete: () => this.cancellingSubscriptionId.set(null)
    });
  }
  exportCsv() {
    const header = ["User", "Plan Type", "Group", "Software", "License ID", "Seats", "Start", "End", "Status"];
    const values = this.filteredRows().map((row) => [this.currentUserLabel(), this.resolvePlanType(row), row.groupName || "", this.softwareLabel(row), this.licenseBundleLabel(row), this.licenseCount(row), this.formatDate(row.startOn), this.formatDate(row.expiredOn), this.statusLabel(row)]);
    const csv = [header, ...values].map((line) => line.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    anchor.download = "purchased-licenses.csv";
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  }
  formatDate(value) {
    const date = new Date(value);
    if (!value || Number.isNaN(date.getTime()))
      return "-";
    return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`;
  }
  licenseCount(item) {
    if (this.isGroupPlan(item))
      return Math.max(0, Number(item.groupLicenseCount ?? item.noOfLicenses ?? 0));
    return Math.max(1, Number(item.appLicenseCount || item.noOfLicensesAssigned || item.noOfLicenses || 1));
  }
  softwareLabel(item) {
    return item.productTitle?.trim() || `Software #${item.productId}`;
  }
  softwareTier(item) {
    return item.licenseBundleName?.trim() || (this.isGroupPlan(item) ? "Enterprise plan" : "Standard plan");
  }
  licenseBundleLabel(item) {
    return item.licenseBundleName?.trim() || `LIC-${this.appCode(item)}-${Math.abs(item.subscriptionId || item.productId || 1).toString().padStart(4, "0")}`;
  }
  appCode(item) {
    return this.softwareLabel(item).split(/\s+/).map((word) => word[0]).join("").slice(0, 2).toUpperCase() || "AP";
  }
  userInitials() {
    return this.currentUserLabel().split(/\s+/).map((word) => word[0]).join("").slice(0, 2).toUpperCase();
  }
  resolvePlanType(item) {
    return item.planType?.trim() || item.appPlanType?.trim() || (this.isGroupPlan(item) ? "Group Plan" : "Individual Plan");
  }
  isGroupPlan(item) {
    const explicit = (item.planType?.trim() || item.appPlanType?.trim() || "").toLowerCase();
    if (explicit === "group plan")
      return true;
    if (explicit === "individual plan")
      return false;
    return Math.max(Number(item.noOfLicensesAssigned || 0), Number(item.appLicenseCount || 0), Number(item.noOfLicenses || 0), Number(item.licenseCount || 0)) > 1;
  }
  loadSubscriptions() {
    if (!this.auth.isAuthenticated()) {
      this.rows.set([]);
      this.error.set("Please login to view subscriptions.");
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    Promise.all([
      this.apps.refreshApps(),
      this.apps.refreshMyApps(),
      firstValueFrom(this.api.getAssignLicenses().pipe(catchError(() => of([])))),
      firstValueFrom(this.api.getGroups(true).pipe(catchError(() => of([]))))
    ]).then(([, , assignments, groups]) => {
      this.rows.set(this.buildRows(assignments, groups));
      this.currentPage.set(1);
    }).catch(() => {
      this.rows.set([]);
      this.error.set("Unable to load subscriptions right now.");
    }).finally(() => this.loading.set(false));
  }
  buildRows(assignments, groups) {
    const result = /* @__PURE__ */ new Map();
    const groupNames = new Map(groups.map((group) => [Number(group.groupId), group.name?.trim() || `Group ${group.groupId}`]));
    for (const sub of this.apps.mySubscriptions()) {
      if ((sub.subscriptionId || 0) <= 0)
        continue;
      if (this.isGroupPlan(sub)) {
        const assigned = assignments.filter((item) => item.isActive !== false && item.subscriptionId === sub.subscriptionId && Number(item.groupId || 0) > 0);
        const groupIds = [...new Set(assigned.map((item) => Number(item.groupId)))];
        if (!groupIds.length)
          result.set(`${sub.subscriptionId}:0`, __spreadProps(__spreadValues({}, sub), { viewKey: `${sub.subscriptionId}:0`, groupName: "Not assigned" }));
        for (const groupId of groupIds) {
          const groupAssignments = assigned.filter((item) => Number(item.groupId) === groupId);
          result.set(`${sub.subscriptionId}:${groupId}`, __spreadProps(__spreadValues({}, sub), { viewKey: `${sub.subscriptionId}:${groupId}`, groupId, groupName: groupNames.get(groupId) || `Group ${groupId}`, groupLicenseCount: new Set(groupAssignments.map((item) => item.tenantUserId)).size || groupAssignments.length }));
        }
      } else
        result.set(`${sub.subscriptionId}`, __spreadProps(__spreadValues({}, sub), { viewKey: `${sub.subscriptionId}` }));
    }
    for (const app of this.apps.subscribedApps()) {
      if (this.isGroupPlan(app))
        continue;
      const row = this.rowFromApp(app);
      if (row && ![...result.values()].some((item) => item.productId === row.productId && !this.isGroupPlan(item)))
        result.set(`app:${app.softwareAppId}`, row);
    }
    return [...result.values()].sort((a, b) => this.dateMs(b.startOn) - this.dateMs(a.startOn));
  }
  rowFromApp(app) {
    if ((app.softwareAppId || 0) <= 0)
      return null;
    return { synthetic: true, viewKey: `app:${app.softwareAppId}`, subscriptionId: -app.softwareAppId, tenantId: 0, productId: app.softwareAppId, productTitle: app.name, productPlanId: 0, durationInMonths: 0, noOfLicenses: Math.max(1, Number(app.licenseCount || 1)), noOfLicensesAssigned: Math.max(1, Number(app.licenseCount || 1)), startOn: app.licenseStartOn || "", expiredOn: app.licenseEndOn || "", isExpired: app.isLicenseExpired ?? false, isActive: app.isLicenseExpired !== true, appLicenseCount: app.licenseCount, appPlanType: app.planType, planType: app.planType };
  }
  dateMs(value) {
    const ms = Date.parse(value || "");
    return Number.isFinite(ms) ? ms : 0;
  }
  static \u0275fac = function AccountLicensesRedesignPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountLicensesRedesignPageComponent)(\u0275\u0275directiveInject(ApiService), \u0275\u0275directiveInject(AuthService), \u0275\u0275directiveInject(ConfirmDialogService), \u0275\u0275directiveInject(SoftwareAppsService));
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountLicensesRedesignPageComponent, selectors: [["app-account-licenses-redesign-page"]], decls: 220, vars: 31, consts: [["searchBox", ""], [1, "licenses-page"], ["aria-label", "Breadcrumb", 1, "breadcrumbs"], ["routerLink", "/account", 1, "desktop-crumb"], [1, "chevron", "desktop-crumb"], ["routerLink", "/account"], [1, "chevron"], [1, "page-header"], [1, "header-actions"], ["type", "button", 1, "button", "secondary", "export-button", 3, "click"], [1, "material-symbols-outlined"], ["routerLink", "/products", 1, "button", "primary", "purchase-button"], [1, "desktop-purchase"], [1, "mobile-purchase"], ["aria-label", "License summary", 1, "summary-grid"], [1, "summary-card"], [1, "summary-heading"], [1, "desktop-word"], [1, "summary-icon", "green", "material-symbols-outlined"], [1, "metric"], [1, "progress"], [1, "summary-icon", "purple", "material-symbols-outlined"], [1, "metric-pill", "purple"], [1, "summary-icon", "blue", "material-symbols-outlined"], [1, "metric-pill", "blue"], [1, "summary-card", "expiring"], [1, "mobile-word"], [1, "summary-icon", "orange", "material-symbols-outlined"], [1, "metric-pill", "orange"], [1, "filter-panel"], [1, "filter-top"], ["role", "tablist", "aria-label", "Plan type", 1, "plan-tabs"], ["type", "button", 3, "click"], [1, "dot", "purple"], [1, "dot", "blue"], [1, "select-filters"], [3, "change", "value"], ["value", "all"], [3, "value"], ["value", "active"], ["value", "expired"], [1, "search-row"], [1, "search-field"], ["type", "search", "placeholder", "Search by software name, license ID, or user email...", 3, "input", "value"], ["type", "button", "aria-label", "Clear filters", 1, "mobile-filter-button", 3, "click"], ["type", "button", 1, "reset-button", 3, "click", "disabled"], [1, "license-results"], [1, "state-message"], [1, "state-message", "error"], [1, "transfer-banner", "mobile-transfer"], [1, "banner-icon", "material-symbols-outlined"], ["routerLink", "/account/groups", 1, "mobile-manage"], [1, "results-footer"], [1, "result-count"], [1, "page-size", "desktop-word"], [1, "pagination"], ["type", "button", 3, "click", "disabled"], ["type", "button", 3, "active"], [1, "action-message", "error"], [1, "action-message", "success"], [1, "transfer-banner", "desktop-transfer"], ["routerLink", "/account/groups", 1, "manage-groups"], [1, "desktop-table-wrap"], [1, "mobile-card-list"], [1, "license-card", 3, "needs-attention"], [1, "user-cell"], [1, "avatar"], [1, "plan-badge"], [1, "scope-cell"], [1, "software-cell"], [1, "app-logo"], [1, "muted"], [1, "status-pill"], [1, "row-action", "renew", 3, "routerLink"], ["type", "button", 1, "row-action"], ["routerLink", "/account/groups", 1, "row-action"], ["type", "button", 1, "row-action", 3, "click"], [1, "license-card"], [1, "card-status"], [1, "tiny-avatar"], ["routerLink", "/account/groups", 1, "card-button"], [1, "card-button", "renew", 3, "routerLink"], ["type", "button", 1, "card-button", "cancel", 3, "click"]], template: function AccountLicensesRedesignPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "main", 1)(1, "nav", 2)(2, "a", 3);
      \u0275\u0275text(3, "Enterprise Console");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(4, "span", 4);
      \u0275\u0275text(5, "chevron_right");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(6, "a", 5);
      \u0275\u0275text(7, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(8, "span", 6);
      \u0275\u0275text(9, "chevron_right");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(10, "span");
      \u0275\u0275text(11, "Purchased Licenses");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(12, "header", 7)(13, "div")(14, "h1");
      \u0275\u0275text(15, "Purchased Licenses");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(16, "p");
      \u0275\u0275text(17, "Manage enterprise seat allocations, active subscriptions, and renewal terms across office groups.");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(18, "div", 8)(19, "button", 9);
      \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_Template_button_click_19_listener() {
        return ctx.exportCsv();
      });
      \u0275\u0275elementStart(20, "span", 10);
      \u0275\u0275text(21, "download");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(22, "span");
      \u0275\u0275text(23, "Export CSV");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(24, "a", 11)(25, "span", 10);
      \u0275\u0275text(26, "add");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(27, "span", 12);
      \u0275\u0275text(28, "Purchase New License");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(29, "span", 13);
      \u0275\u0275text(30, "Purchase License");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(31, "section", 14)(32, "article", 15)(33, "div", 16)(34, "span");
      \u0275\u0275text(35, "ACTIVE ");
      \u0275\u0275elementStart(36, "span", 17);
      \u0275\u0275text(37, "LICENSES");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(38, "i", 18);
      \u0275\u0275text(39, "check_circle");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(40, "p", 19)(41, "strong");
      \u0275\u0275text(42);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(43, "span");
      \u0275\u0275text(44);
      \u0275\u0275elementStart(45, "span", 17);
      \u0275\u0275text(46, "seats");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(47, "div", 20);
      \u0275\u0275element(48, "i");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(49, "article", 15)(50, "div", 16)(51, "span");
      \u0275\u0275text(52, "GROUP PLANS");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(53, "i", 21);
      \u0275\u0275text(54, "groups");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(55, "p", 19)(56, "strong");
      \u0275\u0275text(57);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(58, "span", 22);
      \u0275\u0275text(59);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(60, "small");
      \u0275\u0275text(61, "Shared across development & IoT teams");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(62, "article", 15)(63, "div", 16)(64, "span")(65, "span", 17);
      \u0275\u0275text(66, "INDIVIDUAL ");
      \u0275\u0275elementEnd();
      \u0275\u0275text(67, "PLANS");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(68, "i", 23);
      \u0275\u0275text(69, "person");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(70, "p", 19)(71, "strong");
      \u0275\u0275text(72);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(73, "span", 24);
      \u0275\u0275text(74, "Single User");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(75, "small");
      \u0275\u0275text(76, "Direct workstation node subscriptions");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(77, "article", 25)(78, "div", 16)(79, "span");
      \u0275\u0275text(80, "EXPIRING ");
      \u0275\u0275elementStart(81, "span", 17);
      \u0275\u0275text(82, "IN ");
      \u0275\u0275elementEnd();
      \u0275\u0275text(83, "<90");
      \u0275\u0275elementStart(84, "span", 17);
      \u0275\u0275text(85, " DAYS");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(86, "span", 26);
      \u0275\u0275text(87, "D");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(88, "i", 27);
      \u0275\u0275text(89, "schedule");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(90, "p", 19)(91, "strong");
      \u0275\u0275text(92);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(93, "span", 28);
      \u0275\u0275text(94, "Action ");
      \u0275\u0275elementStart(95, "span", 17);
      \u0275\u0275text(96, "Recommended");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(97, "span", 26);
      \u0275\u0275text(98, "req.");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(99, "small");
      \u0275\u0275text(100, "Next renewal within 90 days");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(101, "section", 29)(102, "div", 30)(103, "div", 31)(104, "button", 32);
      \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_Template_button_click_104_listener() {
        return ctx.setPlanFilter("all");
      });
      \u0275\u0275text(105, "All Licenses ");
      \u0275\u0275elementStart(106, "b");
      \u0275\u0275text(107);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(108, "button", 32);
      \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_Template_button_click_108_listener() {
        return ctx.setPlanFilter("group");
      });
      \u0275\u0275element(109, "i", 33);
      \u0275\u0275text(110, "Group Plans ");
      \u0275\u0275elementStart(111, "b");
      \u0275\u0275text(112);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(113, "button", 32);
      \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_Template_button_click_113_listener() {
        return ctx.setPlanFilter("individual");
      });
      \u0275\u0275element(114, "i", 34);
      \u0275\u0275text(115, "Individual Plans ");
      \u0275\u0275elementStart(116, "b");
      \u0275\u0275text(117);
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(118, "div", 35)(119, "label")(120, "span");
      \u0275\u0275text(121, "Group:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(122, "select", 36);
      \u0275\u0275listener("change", function AccountLicensesRedesignPageComponent_Template_select_change_122_listener($event) {
        return ctx.setGroupFilter($event.target.value);
      });
      \u0275\u0275elementStart(123, "option", 37);
      \u0275\u0275text(124, "All groups");
      \u0275\u0275elementEnd();
      \u0275\u0275repeaterCreate(125, AccountLicensesRedesignPageComponent_For_126_Template, 2, 2, "option", 38, _forTrack0);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(127, "label")(128, "span");
      \u0275\u0275text(129, "Software:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(130, "select", 36);
      \u0275\u0275listener("change", function AccountLicensesRedesignPageComponent_Template_select_change_130_listener($event) {
        return ctx.setSoftwareFilter($event.target.value);
      });
      \u0275\u0275elementStart(131, "option", 37);
      \u0275\u0275text(132, "All software");
      \u0275\u0275elementEnd();
      \u0275\u0275repeaterCreate(133, AccountLicensesRedesignPageComponent_For_134_Template, 2, 2, "option", 38, _forTrack0);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(135, "label")(136, "span");
      \u0275\u0275text(137, "Status:");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(138, "select", 36);
      \u0275\u0275listener("change", function AccountLicensesRedesignPageComponent_Template_select_change_138_listener($event) {
        return ctx.setStatusFilter($event.target.value);
      });
      \u0275\u0275elementStart(139, "option", 37);
      \u0275\u0275text(140, "All Status");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(141, "option", 39);
      \u0275\u0275text(142, "Active");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(143, "option", 40);
      \u0275\u0275text(144, "Expired");
      \u0275\u0275elementEnd()()()()();
      \u0275\u0275elementStart(145, "div", 41)(146, "label", 42)(147, "span", 10);
      \u0275\u0275text(148, "search");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(149, "input", 43, 0);
      \u0275\u0275listener("input", function AccountLicensesRedesignPageComponent_Template_input_input_149_listener($event) {
        return ctx.setSearch($event.target.value);
      });
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(151, "button", 44);
      \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_Template_button_click_151_listener() {
        return ctx.clearFilters();
      });
      \u0275\u0275elementStart(152, "span", 10);
      \u0275\u0275text(153, "filter_alt");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(154, "button", 45);
      \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_Template_button_click_154_listener() {
        return ctx.clearFilters();
      });
      \u0275\u0275text(155, "Reset Filters");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(156, "section", 46);
      \u0275\u0275conditionalCreate(157, AccountLicensesRedesignPageComponent_Conditional_157_Template, 2, 0, "div", 47)(158, AccountLicensesRedesignPageComponent_Conditional_158_Template, 2, 1, "div", 48)(159, AccountLicensesRedesignPageComponent_Conditional_159_Template, 2, 0, "div", 47)(160, AccountLicensesRedesignPageComponent_Conditional_160_Template, 28, 0);
      \u0275\u0275elementStart(161, "aside", 49)(162, "span", 50);
      \u0275\u0275text(163, "info");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(164, "div")(165, "strong");
      \u0275\u0275text(166, "Need to transfer licenses?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(167, "p");
      \u0275\u0275text(168, "Group administrators can re-allocate available seats or");
      \u0275\u0275element(169, "br");
      \u0275\u0275text(170, "merge license packs from the management console.");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(171, "a", 51);
      \u0275\u0275text(172, "Manage Group Allocations ");
      \u0275\u0275elementStart(173, "span");
      \u0275\u0275text(174, "\u2192");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(175, "footer", 52)(176, "div", 53);
      \u0275\u0275text(177, "Showing ");
      \u0275\u0275elementStart(178, "b");
      \u0275\u0275text(179);
      \u0275\u0275elementEnd();
      \u0275\u0275text(180, " of ");
      \u0275\u0275elementStart(181, "b");
      \u0275\u0275text(182);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(183, "span", 17);
      \u0275\u0275text(184, "results");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(185, "span", 54);
      \u0275\u0275text(186, "Page size: ");
      \u0275\u0275elementStart(187, "b");
      \u0275\u0275text(188);
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(189, "div", 55)(190, "button", 56);
      \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_Template_button_click_190_listener() {
        return ctx.previousPage();
      });
      \u0275\u0275text(191, "Prev");
      \u0275\u0275elementEnd();
      \u0275\u0275repeaterCreate(192, AccountLicensesRedesignPageComponent_For_193_Template, 2, 3, "button", 57, \u0275\u0275repeaterTrackByIdentity);
      \u0275\u0275elementStart(194, "button", 56);
      \u0275\u0275listener("click", function AccountLicensesRedesignPageComponent_Template_button_click_194_listener() {
        return ctx.nextPage();
      });
      \u0275\u0275text(195, "Next");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275conditionalCreate(196, AccountLicensesRedesignPageComponent_Conditional_196_Template, 2, 1, "p", 58);
      \u0275\u0275conditionalCreate(197, AccountLicensesRedesignPageComponent_Conditional_197_Template, 2, 1, "p", 59);
      \u0275\u0275elementStart(198, "aside", 60)(199, "span", 50);
      \u0275\u0275text(200, "info");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(201, "div")(202, "strong");
      \u0275\u0275text(203, "Need to transfer licenses ");
      \u0275\u0275elementStart(204, "span", 17);
      \u0275\u0275text(205, "between teams");
      \u0275\u0275elementEnd();
      \u0275\u0275text(206, "?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(207, "p");
      \u0275\u0275text(208, "Group administrators can re-allocate available seats or ");
      \u0275\u0275elementStart(209, "span", 26);
      \u0275\u0275element(210, "br");
      \u0275\u0275elementEnd();
      \u0275\u0275text(211, "merge license packs from the management console.");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(212, "a", 51);
      \u0275\u0275text(213, "Manage Group Allocations ");
      \u0275\u0275elementStart(214, "span");
      \u0275\u0275text(215, "\u2192");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(216, "a", 61);
      \u0275\u0275text(217, "Manage Groups ");
      \u0275\u0275elementStart(218, "span");
      \u0275\u0275text(219, "\u2192");
      \u0275\u0275elementEnd()()()();
    }
    if (rf & 2) {
      \u0275\u0275advance(42);
      \u0275\u0275textInterpolate(ctx.allocatedSeats());
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1("/ ", ctx.seatCapacity(), " allocated ");
      \u0275\u0275advance(4);
      \u0275\u0275styleProp("width", ctx.allocatedSeats() / ctx.seatCapacity() * 100, "%");
      \u0275\u0275advance(9);
      \u0275\u0275textInterpolate(ctx.groupPlanCount());
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1("", ctx.groupPlanCount() || 0, " Teams");
      \u0275\u0275advance(13);
      \u0275\u0275textInterpolate(ctx.individualPlanCount());
      \u0275\u0275advance(20);
      \u0275\u0275textInterpolate(ctx.expiringCount());
      \u0275\u0275advance(12);
      \u0275\u0275classProp("active", ctx.planFilter() === "all");
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate(ctx.rows().length);
      \u0275\u0275advance();
      \u0275\u0275classProp("active", ctx.planFilter() === "group");
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate(ctx.groupPlanCount());
      \u0275\u0275advance();
      \u0275\u0275classProp("active", ctx.planFilter() === "individual");
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate(ctx.individualPlanCount());
      \u0275\u0275advance(5);
      \u0275\u0275property("value", ctx.groupFilter());
      \u0275\u0275advance(3);
      \u0275\u0275repeater(ctx.groupOptions());
      \u0275\u0275advance(5);
      \u0275\u0275property("value", ctx.softwareFilter());
      \u0275\u0275advance(3);
      \u0275\u0275repeater(ctx.softwareOptions());
      \u0275\u0275advance(5);
      \u0275\u0275property("value", ctx.statusFilter());
      \u0275\u0275advance(11);
      \u0275\u0275property("value", ctx.searchTerm());
      \u0275\u0275advance(5);
      \u0275\u0275property("disabled", !ctx.hasActiveFilters());
      \u0275\u0275advance(3);
      \u0275\u0275conditional(ctx.loading() ? 157 : ctx.error() ? 158 : !ctx.filteredRows().length ? 159 : 160);
      \u0275\u0275advance(22);
      \u0275\u0275textInterpolate2("", ctx.rangeStart(), " to ", ctx.rangeEnd());
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate(ctx.filteredRows().length);
      \u0275\u0275advance(6);
      \u0275\u0275textInterpolate(ctx.pageSize);
      \u0275\u0275advance(2);
      \u0275\u0275property("disabled", ctx.currentPage() === 1);
      \u0275\u0275advance(2);
      \u0275\u0275repeater(ctx.pageNumbers());
      \u0275\u0275advance(2);
      \u0275\u0275property("disabled", ctx.currentPage() === ctx.totalPages());
      \u0275\u0275advance(2);
      \u0275\u0275conditional(ctx.actionError() ? 196 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.actionMessage() ? 197 : -1);
    }
  }, dependencies: [CommonModule, RouterLink], styles: ['\n[_nghost-%COMP%] {\n  display: block;\n  background: #f7f9fc;\n  color: #152033;\n  font-family:\n    Inter,\n    Arial,\n    sans-serif;\n}\n*[_ngcontent-%COMP%] {\n  box-sizing: border-box;\n}\n.licenses-page[_ngcontent-%COMP%] {\n  width: 100%;\n  max-width: 1600px;\n  min-height: 100vh;\n  margin: 0 auto;\n  padding: 31px 50px 18px;\n  background: #f7f9fc;\n}\n.breadcrumbs[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 11px;\n  margin-bottom: 24px;\n  color: #667894;\n  font-size: 14px;\n  font-weight: 600;\n}\n.breadcrumbs[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: inherit;\n  text-decoration: none;\n}\n.breadcrumbs[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:last-child {\n  color: #ec1745;\n}\n.breadcrumbs[_ngcontent-%COMP%]   .chevron[_ngcontent-%COMP%] {\n  color: #94a3b8;\n  font-family: "Material Symbols Outlined";\n  font-size: 20px;\n  font-weight: 400;\n}\n.page-header[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 30px;\n  margin-bottom: 31px;\n}\n.page-header[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  margin: 0;\n  color: #111a2e;\n  font-size: 37px;\n  line-height: 1.05;\n  font-weight: 750;\n  letter-spacing: -.9px;\n}\n.page-header[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 9px 0 0;\n  color: #687b99;\n  font-size: 17px;\n}\n.header-actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 14px;\n  margin-top: 8px;\n}\n.button[_ngcontent-%COMP%] {\n  display: inline-flex;\n  min-height: 46px;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n  border-radius: 10px;\n  padding: 0 20px;\n  font-size: 15px;\n  font-weight: 700;\n  text-decoration: none;\n  cursor: pointer;\n}\n.button[_ngcontent-%COMP%]   .material-symbols-outlined[_ngcontent-%COMP%] {\n  font-size: 21px;\n}\n.button.secondary[_ngcontent-%COMP%] {\n  width: 153px;\n  border: 1px solid #c6d2e3;\n  background: #fff;\n  color: #34435a;\n  box-shadow: 0 1px 2px rgb(15 23 42 / 5%);\n}\n.button.primary[_ngcontent-%COMP%] {\n  min-width: 233px;\n  border: 1px solid #e91846;\n  background: #e91846;\n  color: #fff;\n  box-shadow: 0 4px 8px rgb(233 24 70 / 18%);\n}\n.mobile-purchase[_ngcontent-%COMP%], \n.mobile-word[_ngcontent-%COMP%] {\n  display: none;\n}\n.summary-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 20px;\n  margin-bottom: 30px;\n}\n.summary-card[_ngcontent-%COMP%] {\n  min-height: 176px;\n  border: 1px solid #dce3ed;\n  border-radius: 15px;\n  background: #fff;\n  padding: 25px 25px 20px;\n  box-shadow: 0 2px 3px rgb(15 23 42 / 7%);\n}\n.summary-heading[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  color: #6a7c98;\n  font-size: 14px;\n  font-weight: 700;\n  letter-spacing: .4px;\n}\n.summary-icon[_ngcontent-%COMP%] {\n  display: grid;\n  width: 36px;\n  height: 36px;\n  place-items: center;\n  border-radius: 11px;\n  font-size: 20px;\n  font-style: normal;\n}\n.summary-icon.green[_ngcontent-%COMP%] {\n  color: #00aa78;\n  background: #e9fbf5;\n}\n.summary-icon.purple[_ngcontent-%COMP%] {\n  color: #9138f7;\n  background: #f9f1ff;\n}\n.summary-icon.blue[_ngcontent-%COMP%] {\n  color: #1768ee;\n  background: #edf5ff;\n}\n.summary-icon.orange[_ngcontent-%COMP%] {\n  color: #ed8b00;\n  background: #fff7e7;\n}\n.metric[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  margin: 17px 0 0;\n}\n.metric[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #111a2e;\n  font-size: 31px;\n  line-height: 1;\n}\n.metric[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:not(.metric-pill) {\n  color: #687b99;\n  font-size: 14px;\n  font-weight: 600;\n}\n.metric-pill[_ngcontent-%COMP%] {\n  border-radius: 999px;\n  padding: 4px 10px;\n  font-size: 13px;\n  font-weight: 700;\n}\n.metric-pill.purple[_ngcontent-%COMP%] {\n  color: #7a24dd;\n  background: #f6edff;\n}\n.metric-pill.blue[_ngcontent-%COMP%] {\n  color: #155cdf;\n  background: #eaf2ff;\n}\n.metric-pill.orange[_ngcontent-%COMP%] {\n  color: #bf5509;\n  background: #fff4e5;\n}\n.summary-card[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block;\n  margin-top: 19px;\n  color: #71829e;\n  font-size: 14px;\n}\n.progress[_ngcontent-%COMP%] {\n  height: 7px;\n  margin-top: 23px;\n  overflow: hidden;\n  border-radius: 999px;\n  background: #edf1f6;\n}\n.progress[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n  display: block;\n  height: 100%;\n  border-radius: inherit;\n  background: #11b98a;\n}\n.filter-panel[_ngcontent-%COMP%] {\n  margin-bottom: 30px;\n  border: 1px solid #dce3ed;\n  border-radius: 14px;\n  background: #fff;\n  padding: 20px;\n  box-shadow: 0 2px 3px rgb(15 23 42 / 6%);\n}\n.filter-top[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 25px;\n  padding-bottom: 19px;\n  border-bottom: 1px solid #e7edf4;\n}\n.plan-tabs[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n.plan-tabs[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  display: flex;\n  min-height: 37px;\n  align-items: center;\n  gap: 7px;\n  border: 0;\n  border-radius: 999px;\n  background: #f0f4f9;\n  padding: 0 17px;\n  color: #506078;\n  font-size: 14px;\n  font-weight: 650;\n  white-space: nowrap;\n  cursor: pointer;\n}\n.plan-tabs[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n  background: #111a2e;\n  color: #fff;\n}\n.plan-tabs[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  min-width: 22px;\n  border-radius: 999px;\n  background: #e4eaf1;\n  padding: 2px 6px;\n  color: #6b7d96;\n  font-size: 11px;\n}\n.plan-tabs[_ngcontent-%COMP%]   .active[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  background: #334158;\n  color: #fff;\n}\n.dot[_ngcontent-%COMP%] {\n  width: 9px;\n  height: 9px;\n  border-radius: 50%;\n}\n.dot.purple[_ngcontent-%COMP%] {\n  background: #a64af4;\n}\n.dot.blue[_ngcontent-%COMP%] {\n  background: #3d8ef2;\n}\n.select-filters[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n}\n.select-filters[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  color: #485970;\n  font-size: 14px;\n  font-weight: 650;\n}\n.select-filters[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n  min-width: 154px;\n  height: 38px;\n  border: 1px solid #c8d4e4;\n  border-radius: 9px;\n  background: #fff;\n  padding: 0 35px 0 13px;\n  color: #314057;\n  font: inherit;\n  font-size: 14px;\n}\n.select-filters[_ngcontent-%COMP%]   label[_ngcontent-%COMP%]:first-child   select[_ngcontent-%COMP%] {\n  min-width: 254px;\n}\n.search-row[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 15px;\n  padding-top: 16px;\n}\n.search-field[_ngcontent-%COMP%] {\n  display: flex;\n  height: 42px;\n  flex: 1;\n  align-items: center;\n  gap: 12px;\n  border: 1px solid #d4deeb;\n  border-radius: 10px;\n  background: #f8fafc;\n  padding: 0 14px;\n}\n.search-field[_ngcontent-%COMP%]   .material-symbols-outlined[_ngcontent-%COMP%] {\n  color: #8ba0bc;\n  font-size: 20px;\n}\n.search-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  width: 100%;\n  border: 0;\n  outline: 0;\n  background: transparent;\n  color: #26364d;\n  font: inherit;\n  font-size: 14px;\n}\n.search-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]::placeholder {\n  color: #516178;\n  opacity: 1;\n}\n.reset-button[_ngcontent-%COMP%] {\n  min-width: 129px;\n  border: 1px solid #d4deeb;\n  border-radius: 10px;\n  background: #f8fafc;\n  color: #526177;\n  font-size: 14px;\n  font-weight: 650;\n  cursor: pointer;\n}\n.reset-button[_ngcontent-%COMP%]:disabled {\n  opacity: .75;\n}\n.mobile-filter-button[_ngcontent-%COMP%] {\n  display: none;\n}\n.license-results[_ngcontent-%COMP%] {\n  overflow: hidden;\n  border: 1px solid #dce3ed;\n  border-radius: 14px;\n  background: #fff;\n  box-shadow: 0 2px 3px rgb(15 23 42 / 6%);\n}\n.desktop-table-wrap[_ngcontent-%COMP%] {\n  overflow-x: auto;\n}\ntable[_ngcontent-%COMP%] {\n  width: 100%;\n  min-width: 1450px;\n  border-collapse: collapse;\n  table-layout: fixed;\n}\nth[_ngcontent-%COMP%] {\n  height: 76px;\n  padding: 0 14px;\n  background: #fbfcfe;\n  color: #63748f;\n  font-size: 13px;\n  line-height: 1.45;\n  text-align: left;\n  letter-spacing: .35px;\n}\nth[_ngcontent-%COMP%]:nth-child(1) {\n  width: 250px;\n  padding-left: 30px;\n}\nth[_ngcontent-%COMP%]:nth-child(2) {\n  width: 178px;\n}\nth[_ngcontent-%COMP%]:nth-child(3) {\n  width: 263px;\n}\nth[_ngcontent-%COMP%]:nth-child(4) {\n  width: 223px;\n}\nth[_ngcontent-%COMP%]:nth-child(5) {\n  width: 216px;\n}\nth[_ngcontent-%COMP%]:nth-child(6) {\n  width: 116px;\n}\nth[_ngcontent-%COMP%]:nth-child(7) {\n  width: 224px;\n}\nth[_ngcontent-%COMP%]:nth-child(8) {\n  width: 135px;\n}\nth[_ngcontent-%COMP%]:nth-child(9) {\n  width: 90px;\n}\ntd[_ngcontent-%COMP%] {\n  height: 92px;\n  padding: 11px 14px;\n  border-top: 1px solid #e5ebf2;\n  color: #243147;\n  font-size: 14px;\n  vertical-align: middle;\n}\ntd[_ngcontent-%COMP%]:first-child {\n  padding-left: 30px;\n}\ntd[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block;\n  margin-top: 4px;\n  color: #8aa0bd;\n  font-size: 12px;\n}\n.user-cell[_ngcontent-%COMP%], \n.software-cell[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 13px;\n  min-width: 0;\n}\n.user-cell[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n.software-cell[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  display: block;\n  overflow: hidden;\n  color: #182237;\n  font-size: 14px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.avatar[_ngcontent-%COMP%] {\n  display: grid;\n  width: 40px;\n  height: 40px;\n  flex: 0 0 40px;\n  place-items: center;\n  border-radius: 50%;\n  background: #fee0e4;\n  color: #e81d49;\n  font-weight: 700;\n}\n.app-logo[_ngcontent-%COMP%] {\n  display: grid;\n  width: 36px;\n  height: 36px;\n  flex: 0 0 36px;\n  place-items: center;\n  border-radius: 9px;\n  background: #111a2e;\n  color: #fff;\n  font-size: 12px;\n  font-weight: 800;\n}\n.plan-badge[_ngcontent-%COMP%], \n.status-pill[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  border: 1px solid #c6ddff;\n  border-radius: 999px;\n  background: #edf5ff;\n  padding: 6px 11px;\n  color: #1762e8;\n  font-size: 13px;\n  font-weight: 700;\n  white-space: nowrap;\n}\n.plan-badge[_ngcontent-%COMP%]   i[_ngcontent-%COMP%], \n.status-pill[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: currentColor;\n}\n.plan-badge.group[_ngcontent-%COMP%] {\n  border-color: #e7ceff;\n  background: #fbf5ff;\n  color: #882ceb;\n}\n.scope-cell[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n.scope-cell[_ngcontent-%COMP%]   .material-symbols-outlined[_ngcontent-%COMP%] {\n  color: #8da2bd;\n  font-size: 19px;\n}\ncode[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  border: 1px solid #d7e0eb;\n  border-radius: 5px;\n  background: #eff3f8;\n  padding: 6px 9px;\n  color: #39485d;\n  font:\n    12px ui-monospace,\n    SFMono-Regular,\n    Consolas,\n    monospace;\n  white-space: nowrap;\n}\ncode[_ngcontent-%COMP%]   .material-symbols-outlined[_ngcontent-%COMP%] {\n  color: #8298b4;\n  font-size: 15px;\n}\n.muted[_ngcontent-%COMP%] {\n  color: #8da0ba;\n}\n.warn-text[_ngcontent-%COMP%] {\n  color: #e56e06 !important;\n}\n.status-pill[_ngcontent-%COMP%] {\n  border-color: #a7ebcd;\n  background: #edfff7;\n  color: #009b64;\n  font-size: 12px;\n}\n.status-pill.warning[_ngcontent-%COMP%] {\n  border-color: #ffd36c;\n  background: #fff9e8;\n  color: #da7800;\n}\n.status-pill.expired[_ngcontent-%COMP%] {\n  border-color: #ffcbd4;\n  background: #fff0f3;\n  color: #d91c43;\n}\n.row-action[_ngcontent-%COMP%] {\n  display: inline-flex;\n  min-height: 32px;\n  align-items: center;\n  justify-content: center;\n  border: 1px solid #d5dfeb;\n  border-radius: 8px;\n  background: #fff;\n  padding: 0 11px;\n  color: #3f4e63;\n  font: inherit;\n  font-size: 12px;\n  text-decoration: none;\n  cursor: pointer;\n}\n.row-action.renew[_ngcontent-%COMP%] {\n  border-color: #e91846;\n  background: #e91846;\n  color: #fff;\n}\n.results-footer[_ngcontent-%COMP%] {\n  display: flex;\n  min-height: 72px;\n  align-items: center;\n  justify-content: space-between;\n  gap: 20px;\n  border-top: 1px solid #dfe7ef;\n  padding: 0 20px;\n  color: #657792;\n  font-size: 14px;\n}\n.result-count[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  color: #29364a;\n}\n.page-size[_ngcontent-%COMP%] {\n  margin-left: 24px;\n  border-left: 1px solid #d9e2ec;\n  padding-left: 18px;\n}\n.page-size[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  display: inline-block;\n  margin-left: 7px;\n  border: 1px solid #d9e2ec;\n  border-radius: 8px;\n  background: #f6f9fc;\n  padding: 7px 12px;\n}\n.pagination[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 6px;\n}\n.pagination[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  min-width: 40px;\n  height: 34px;\n  border: 1px solid #d7e0eb;\n  border-radius: 8px;\n  background: #fff;\n  color: #4d5e75;\n  font-size: 14px;\n  cursor: pointer;\n}\n.pagination[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n  border-color: #ffc8d3;\n  background: #fff0f3;\n  color: #e91745;\n  font-weight: 700;\n}\n.pagination[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:disabled {\n  background: #f3f6fa;\n  color: #9bacbf;\n  cursor: not-allowed;\n}\n.state-message[_ngcontent-%COMP%] {\n  min-height: 300px;\n  display: grid;\n  place-items: center;\n  color: #64748b;\n}\n.state-message.error[_ngcontent-%COMP%], \n.action-message.error[_ngcontent-%COMP%] {\n  color: #c81e3d;\n}\n.action-message[_ngcontent-%COMP%] {\n  margin: 12px 0 0;\n  border-radius: 8px;\n  padding: 10px 14px;\n  background: #fff;\n  font-size: 13px;\n}\n.action-message.success[_ngcontent-%COMP%] {\n  color: #087758;\n}\n.mobile-card-list[_ngcontent-%COMP%] {\n  display: none;\n}\n.mobile-transfer[_ngcontent-%COMP%] {\n  display: none;\n}\n.transfer-banner[_ngcontent-%COMP%] {\n  display: flex;\n  min-height: 98px;\n  align-items: center;\n  gap: 18px;\n  margin-top: 29px;\n  border-radius: 14px;\n  background: #131d32;\n  padding: 22px 25px;\n  color: #fff;\n}\n.banner-icon[_ngcontent-%COMP%] {\n  display: grid;\n  width: 44px;\n  height: 44px;\n  flex: 0 0 44px;\n  place-items: center;\n  border-radius: 11px;\n  background: #253149;\n  color: #ff5578;\n  font-size: 21px;\n}\n.transfer-banner[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 17px;\n}\n.transfer-banner[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 6px 0 0;\n  color: #c8d0df;\n  font-size: 14px;\n}\n.manage-groups[_ngcontent-%COMP%] {\n  display: inline-flex;\n  min-width: 174px;\n  min-height: 44px;\n  align-items: center;\n  justify-content: center;\n  gap: 11px;\n  margin-left: auto;\n  border: 1px solid #5b687d;\n  border-radius: 10px;\n  background: #2a3549;\n  color: #fff;\n  font-size: 14px;\n  font-weight: 700;\n  text-decoration: none;\n}\n.mobile-manage[_ngcontent-%COMP%] {\n  display: none;\n}\n@media (max-width: 1200px) {\n  .licenses-page[_ngcontent-%COMP%] {\n    padding-inline: 28px;\n  }\n  .filter-top[_ngcontent-%COMP%] {\n    align-items: stretch;\n    flex-direction: column;\n  }\n  .select-filters[_ngcontent-%COMP%] {\n    justify-content: flex-end;\n  }\n  .select-filters[_ngcontent-%COMP%]   label[_ngcontent-%COMP%]:first-child   select[_ngcontent-%COMP%] {\n    min-width: 190px;\n  }\n}\n@media (max-width: 767px) {\n  [_nghost-%COMP%] {\n    background: #f8fafc;\n  }\n  .licenses-page[_ngcontent-%COMP%] {\n    max-width: none;\n    min-height: 100vh;\n    padding: 11px 13px 34px;\n  }\n  .breadcrumbs[_ngcontent-%COMP%] {\n    gap: 6px;\n    margin-bottom: 7px;\n    font-size: 10px;\n    font-weight: 500;\n  }\n  .desktop-crumb[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .breadcrumbs[_ngcontent-%COMP%]   .chevron[_ngcontent-%COMP%] {\n    font-size: 14px;\n  }\n  .page-header[_ngcontent-%COMP%] {\n    display: block;\n    margin-bottom: 15px;\n  }\n  .page-header[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n    font-size: 20px;\n    letter-spacing: -.3px;\n  }\n  .page-header[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    max-width: 290px;\n    margin-top: 5px;\n    font-size: 10px;\n    line-height: 1.55;\n  }\n  .header-actions[_ngcontent-%COMP%] {\n    display: grid;\n    grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);\n    gap: 8px;\n    margin-top: 14px;\n  }\n  .button[_ngcontent-%COMP%] {\n    min-width: 0;\n    min-height: 31px;\n    border-radius: 9px;\n    padding: 0 8px;\n    font-size: 10px;\n  }\n  .button[_ngcontent-%COMP%]   .material-symbols-outlined[_ngcontent-%COMP%] {\n    font-size: 15px;\n  }\n  .button.secondary[_ngcontent-%COMP%] {\n    grid-column: 2;\n    grid-row: 1;\n    width: 100%;\n  }\n  .button.primary[_ngcontent-%COMP%] {\n    grid-column: 1;\n    grid-row: 1;\n  }\n  .desktop-purchase[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .mobile-purchase[_ngcontent-%COMP%], \n   .mobile-word[_ngcontent-%COMP%] {\n    display: inline;\n  }\n  .desktop-word[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .summary-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr 1fr;\n    gap: 8px;\n    margin-bottom: 15px;\n  }\n  .summary-card[_ngcontent-%COMP%] {\n    min-height: 89px;\n    border-radius: 12px;\n    padding: 13px 11px 10px;\n  }\n  .summary-heading[_ngcontent-%COMP%] {\n    font-size: 9px;\n    letter-spacing: .1px;\n  }\n  .summary-icon[_ngcontent-%COMP%] {\n    width: 22px;\n    height: 22px;\n    border-radius: 8px;\n    font-size: 13px;\n  }\n  .metric[_ngcontent-%COMP%] {\n    gap: 6px;\n    margin-top: 13px;\n  }\n  .metric[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n    font-size: 18px;\n  }\n  .metric[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:not(.metric-pill) {\n    font-size: 8px;\n  }\n  .metric-pill[_ngcontent-%COMP%] {\n    padding: 3px 6px;\n    font-size: 7px;\n  }\n  .summary-card[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n    margin-top: 8px;\n    font-size: 8px;\n  }\n  .progress[_ngcontent-%COMP%] {\n    height: 4px;\n    margin-top: 13px;\n  }\n  .summary-card.expiring[_ngcontent-%COMP%] {\n    border-color: #ffdc78;\n  }\n  .filter-panel[_ngcontent-%COMP%] {\n    display: flex;\n    flex-direction: column;\n    margin-bottom: 13px;\n    border: 0;\n    background: transparent;\n    padding: 0;\n    box-shadow: none;\n  }\n  .filter-top[_ngcontent-%COMP%] {\n    display: block;\n    order: 2;\n    padding: 0;\n    border: 0;\n  }\n  .plan-tabs[_ngcontent-%COMP%] {\n    display: grid;\n    grid-template-columns: 1.13fr 1.13fr 1fr;\n    gap: 5px;\n    margin-top: 9px;\n  }\n  .plan-tabs[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    min-width: 0;\n    min-height: 23px;\n    justify-content: center;\n    gap: 4px;\n    border: 1px solid #e1e7ee;\n    border-radius: 999px;\n    padding: 0 5px;\n    font-size: 8px;\n  }\n  .plan-tabs[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n    border-color: #111a2e;\n  }\n  .plan-tabs[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n    min-width: 15px;\n    padding: 1px 4px;\n    font-size: 7px;\n  }\n  .dot[_ngcontent-%COMP%] {\n    width: 6px;\n    height: 6px;\n  }\n  .select-filters[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .search-row[_ngcontent-%COMP%] {\n    order: 1;\n    gap: 6px;\n    padding-top: 0;\n  }\n  .search-field[_ngcontent-%COMP%] {\n    height: 31px;\n    gap: 7px;\n    border-radius: 9px;\n    padding: 0 9px;\n  }\n  .search-field[_ngcontent-%COMP%]   .material-symbols-outlined[_ngcontent-%COMP%] {\n    font-size: 14px;\n  }\n  .search-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n    font-size: 8px;\n  }\n  .mobile-filter-button[_ngcontent-%COMP%] {\n    display: grid;\n    width: 28px;\n    height: 28px;\n    align-self: center;\n    flex: 0 0 28px;\n    place-items: center;\n    border: 1px solid #d4deeb;\n    border-radius: 8px;\n    background: #f6f9fc;\n    color: #667894;\n  }\n  .mobile-filter-button[_ngcontent-%COMP%]   .material-symbols-outlined[_ngcontent-%COMP%] {\n    font-size: 16px;\n  }\n  .reset-button[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .license-results[_ngcontent-%COMP%] {\n    overflow: visible;\n    border: 0;\n    border-radius: 0;\n    background: transparent;\n    box-shadow: none;\n  }\n  .desktop-table-wrap[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .mobile-card-list[_ngcontent-%COMP%] {\n    display: grid;\n    gap: 13px;\n  }\n  .license-card[_ngcontent-%COMP%] {\n    overflow: hidden;\n    border: 1px solid #dce3ed;\n    border-radius: 13px;\n    background: #fff;\n    box-shadow: 0 2px 5px rgb(15 23 42 / 7%);\n  }\n  .license-card.needs-attention[_ngcontent-%COMP%] {\n    border-color: #ffd45c;\n  }\n  .license-card[_ngcontent-%COMP%]    > header[_ngcontent-%COMP%] {\n    display: flex;\n    align-items: flex-start;\n    justify-content: space-between;\n    gap: 8px;\n    padding: 13px;\n  }\n  .license-card[_ngcontent-%COMP%]   .software-cell[_ngcontent-%COMP%] {\n    gap: 8px;\n  }\n  .license-card[_ngcontent-%COMP%]   .app-logo[_ngcontent-%COMP%] {\n    width: 29px;\n    height: 29px;\n    flex-basis: 29px;\n    border-radius: 8px;\n    font-size: 8px;\n  }\n  .license-card[_ngcontent-%COMP%]   .software-cell[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n    font-size: 10px;\n  }\n  .license-card[_ngcontent-%COMP%]   .software-cell[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n    display: block;\n    margin-top: 3px;\n    color: #8ba0bc;\n    font-size: 7px;\n  }\n  .card-status[_ngcontent-%COMP%] {\n    display: grid;\n    justify-items: end;\n    gap: 4px;\n  }\n  .license-card[_ngcontent-%COMP%]   .plan-badge[_ngcontent-%COMP%], \n   .license-card[_ngcontent-%COMP%]   .status-pill[_ngcontent-%COMP%] {\n    border-radius: 5px;\n    padding: 3px 6px;\n    font-size: 7px;\n  }\n  .license-card[_ngcontent-%COMP%]   .plan-badge[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .license-card[_ngcontent-%COMP%]   .status-pill[_ngcontent-%COMP%] {\n    border: 0;\n    border-radius: 999px;\n  }\n  .license-card[_ngcontent-%COMP%]   .status-pill[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n    width: 4px;\n    height: 4px;\n  }\n  dl[_ngcontent-%COMP%] {\n    display: grid;\n    gap: 10px;\n    margin: 0;\n    padding: 7px 13px 12px;\n    border-top: 1px solid #edf1f6;\n  }\n  dl[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n    display: grid;\n    grid-template-columns: 92px 1fr;\n    align-items: start;\n  }\n  dt[_ngcontent-%COMP%] {\n    color: #8ba0bc;\n    font-size: 8px;\n  }\n  dd[_ngcontent-%COMP%] {\n    display: flex;\n    min-width: 0;\n    align-items: center;\n    justify-content: flex-end;\n    gap: 5px;\n    margin: 0;\n    color: #26354a;\n    font-size: 8px;\n    text-align: right;\n  }\n  dd[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n    color: #8ba0bc;\n    font-size: 7px;\n  }\n  dd[_ngcontent-%COMP%]   code[_ngcontent-%COMP%] {\n    padding: 4px 6px;\n    font-size: 7px;\n  }\n  dd[_ngcontent-%COMP%]   code[_ngcontent-%COMP%]   .material-symbols-outlined[_ngcontent-%COMP%] {\n    font-size: 10px;\n  }\n  dd[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n    border-radius: 3px;\n    background: #eff3f8;\n    padding: 3px 6px;\n    font-size: 7px;\n  }\n  dl[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%]:last-child   dd[_ngcontent-%COMP%] {\n    display: block;\n  }\n  dl[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%]:last-child   dd[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n    display: block;\n    margin-top: 3px;\n  }\n  .tiny-avatar[_ngcontent-%COMP%] {\n    display: grid;\n    width: 14px;\n    height: 14px;\n    flex: 0 0 14px;\n    place-items: center;\n    border-radius: 50%;\n    background: #fde4e8;\n    color: #e91846;\n    font-size: 5px;\n    font-weight: 700;\n  }\n  .license-card[_ngcontent-%COMP%]    > footer[_ngcontent-%COMP%] {\n    display: flex;\n    min-height: 43px;\n    align-items: center;\n    justify-content: flex-end;\n    gap: 7px;\n    border-top: 1px solid #edf1f6;\n    padding: 8px 13px;\n  }\n  .card-button[_ngcontent-%COMP%] {\n    display: inline-flex;\n    min-height: 23px;\n    align-items: center;\n    justify-content: center;\n    border: 1px solid #dce4ee;\n    border-radius: 7px;\n    background: #fff;\n    padding: 0 10px;\n    color: #44546a;\n    font-size: 7px;\n    text-decoration: none;\n  }\n  button.card-button[_ngcontent-%COMP%] {\n    cursor: pointer;\n  }\n  .card-button.cancel[_ngcontent-%COMP%] {\n    border-color: #ffe2e7;\n    background: #fff0f3;\n    color: #e91846;\n  }\n  .card-button.renew[_ngcontent-%COMP%] {\n    border-color: #e91846;\n    background: #e91846;\n    color: #fff;\n  }\n  .state-message[_ngcontent-%COMP%] {\n    min-height: 180px;\n    font-size: 11px;\n  }\n  .results-footer[_ngcontent-%COMP%] {\n    display: flex;\n    min-height: 77px;\n    flex-direction: column;\n    justify-content: center;\n    gap: 8px;\n    border: 0;\n    padding: 17px 0 5px;\n    font-size: 8px;\n  }\n  .pagination[_ngcontent-%COMP%] {\n    gap: 5px;\n  }\n  .pagination[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    min-width: 26px;\n    height: 27px;\n    border-radius: 7px;\n    font-size: 8px;\n  }\n  .pagination[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n    border-color: #e91846;\n    background: #e91846;\n    color: #fff;\n  }\n  .desktop-transfer[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .mobile-transfer[_ngcontent-%COMP%] {\n    display: flex;\n    min-height: 92px;\n    align-items: flex-start;\n    gap: 9px;\n    margin-top: 13px;\n    border: 1px solid #080f1e;\n    border-radius: 13px;\n    padding: 14px 12px;\n  }\n  .banner-icon[_ngcontent-%COMP%] {\n    width: 25px;\n    height: 25px;\n    flex-basis: 25px;\n    border: 1px solid #713149;\n    border-radius: 50%;\n    background: #2c2038;\n    font-size: 13px;\n  }\n  .transfer-banner[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n    font-size: 9px;\n  }\n  .transfer-banner[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    margin-top: 3px;\n    font-size: 7px;\n    line-height: 1.45;\n  }\n  .manage-groups[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .mobile-manage[_ngcontent-%COMP%] {\n    display: inline-flex;\n    gap: 5px;\n    margin-top: 9px;\n    color: #ff4b70;\n    font-size: 8px;\n    font-weight: 700;\n    text-decoration: none;\n  }\n}\n/*# sourceMappingURL=account-licenses-redesign.page.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountLicensesRedesignPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-licenses-redesign-page", standalone: true, imports: [CommonModule, RouterLink], template: `<main class="licenses-page">
  <nav class="breadcrumbs" aria-label="Breadcrumb">
    <a routerLink="/account" class="desktop-crumb">Enterprise Console</a>
    <span class="chevron desktop-crumb">chevron_right</span>
    <a routerLink="/account">Account</a>
    <span class="chevron">chevron_right</span>
    <span>Purchased Licenses</span>
  </nav>

  <header class="page-header">
    <div>
      <h1>Purchased Licenses</h1>
      <p>Manage enterprise seat allocations, active subscriptions, and renewal terms across office groups.</p>
    </div>
    <div class="header-actions">
      <button type="button" class="button secondary export-button" (click)="exportCsv()">
        <span class="material-symbols-outlined">download</span><span>Export CSV</span>
      </button>
      <a routerLink="/products" class="button primary purchase-button">
        <span class="material-symbols-outlined">add</span><span class="desktop-purchase">Purchase New License</span><span class="mobile-purchase">Purchase License</span>
      </a>
    </div>
  </header>

  <section class="summary-grid" aria-label="License summary">
    <article class="summary-card">
      <div class="summary-heading"><span>ACTIVE <span class="desktop-word">LICENSES</span></span><i class="summary-icon green material-symbols-outlined">check_circle</i></div>
      <p class="metric"><strong>{{ allocatedSeats() }}</strong><span>/ {{ seatCapacity() }} allocated <span class="desktop-word">seats</span></span></p>
      <div class="progress"><i [style.width.%]="allocatedSeats() / seatCapacity() * 100"></i></div>
    </article>
    <article class="summary-card">
      <div class="summary-heading"><span>GROUP PLANS</span><i class="summary-icon purple material-symbols-outlined">groups</i></div>
      <p class="metric"><strong>{{ groupPlanCount() }}</strong><span class="metric-pill purple">{{ groupPlanCount() || 0 }} Teams</span></p>
      <small>Shared across development &amp; IoT teams</small>
    </article>
    <article class="summary-card">
      <div class="summary-heading"><span><span class="desktop-word">INDIVIDUAL </span>PLANS</span><i class="summary-icon blue material-symbols-outlined">person</i></div>
      <p class="metric"><strong>{{ individualPlanCount() }}</strong><span class="metric-pill blue">Single User</span></p>
      <small>Direct workstation node subscriptions</small>
    </article>
    <article class="summary-card expiring">
      <div class="summary-heading"><span>EXPIRING <span class="desktop-word">IN </span>&lt;90<span class="desktop-word"> DAYS</span><span class="mobile-word">D</span></span><i class="summary-icon orange material-symbols-outlined">schedule</i></div>
      <p class="metric"><strong>{{ expiringCount() }}</strong><span class="metric-pill orange">Action <span class="desktop-word">Recommended</span><span class="mobile-word">req.</span></span></p>
      <small>Next renewal within 90 days</small>
    </article>
  </section>

  <section class="filter-panel">
    <div class="filter-top">
      <div class="plan-tabs" role="tablist" aria-label="Plan type">
        <button type="button" [class.active]="planFilter() === 'all'" (click)="setPlanFilter('all')">All Licenses <b>{{ rows().length }}</b></button>
        <button type="button" [class.active]="planFilter() === 'group'" (click)="setPlanFilter('group')"><i class="dot purple"></i>Group Plans <b>{{ groupPlanCount() }}</b></button>
        <button type="button" [class.active]="planFilter() === 'individual'" (click)="setPlanFilter('individual')"><i class="dot blue"></i>Individual Plans <b>{{ individualPlanCount() }}</b></button>
      </div>
      <div class="select-filters">
        <label><span>Group:</span><select [value]="groupFilter()" (change)="setGroupFilter($any($event.target).value)"><option value="all">All groups</option>@for (group of groupOptions(); track group.id) { <option [value]="group.id">{{ group.name }}</option> }</select></label>
        <label><span>Software:</span><select [value]="softwareFilter()" (change)="setSoftwareFilter($any($event.target).value)"><option value="all">All software</option>@for (software of softwareOptions(); track software.id) { <option [value]="software.id">{{ software.name }}</option> }</select></label>
        <label><span>Status:</span><select [value]="statusFilter()" (change)="setStatusFilter($any($event.target).value)"><option value="all">All Status</option><option value="active">Active</option><option value="expired">Expired</option></select></label>
      </div>
    </div>
    <div class="search-row">
      <label class="search-field"><span class="material-symbols-outlined">search</span><input #searchBox type="search" [value]="searchTerm()" (input)="setSearch($any($event.target).value)" placeholder="Search by software name, license ID, or user email..." /></label>
      <button type="button" class="mobile-filter-button" aria-label="Clear filters" (click)="clearFilters()"><span class="material-symbols-outlined">filter_alt</span></button>
      <button type="button" class="reset-button" [disabled]="!hasActiveFilters()" (click)="clearFilters()">Reset Filters</button>
    </div>
  </section>

  <section class="license-results">
    @if (loading()) {
      <div class="state-message">Loading subscriptions...</div>
    } @else if (error()) {
      <div class="state-message error">{{ error() }}</div>
    } @else if (!filteredRows().length) {
      <div class="state-message">No licenses match the selected filters.</div>
    } @else {
      <div class="desktop-table-wrap">
        <table>
          <thead><tr><th>USER</th><th>PLAN TYPE</th><th>GROUP / SCOPE</th><th>SOFTWARE</th><th>LICENSE ID</th><th>SEATS</th><th>VALIDITY (START \u2192 END)</th><th>STATUS</th><th>ACTION</th></tr></thead>
          <tbody>
            @for (row of pagedRows(); track row.viewKey || row.subscriptionId) {
              <tr>
                <td><div class="user-cell"><span class="avatar">{{ userInitials() }}</span><span><strong>{{ currentUserLabel() }}</strong><small>{{ currentUserEmail() }}</small></span></div></td>
                <td><span class="plan-badge" [class.group]="isGroupPlan(row)"><i></i>{{ resolvePlanType(row) }}</span></td>
                <td><span class="scope-cell"><span class="material-symbols-outlined">apartment</span>{{ isGroupPlan(row) ? (row.groupName || 'Not assigned') : '\u2014' }}</span></td>
                <td><div class="software-cell"><span class="app-logo">{{ appCode(row) }}</span><span><strong>{{ softwareLabel(row) }}</strong><small>{{ softwareTier(row) }}</small></span></div></td>
                <td><code>{{ licenseBundleLabel(row) }} <span class="material-symbols-outlined">content_copy</span></code><small>{{ isGroupPlan(row) ? softwareLabel(row) + "'s Licenses" : 'Standalone node' }}</small></td>
                <td><strong>{{ licenseCount(row) }}</strong> <span class="muted">{{ licenseCount(row) === 1 ? 'License' : 'Licenses' }}</span></td>
                <td><span>{{ formatDate(row.startOn) }} \u2192 {{ formatDate(row.expiredOn) }}</span><small [class.warn-text]="statusClass(row) === 'warning'">{{ renewalNote(row) }}</small></td>
                <td><span class="status-pill" [class]="statusClass(row)"><i></i>{{ statusLabel(row) }}</span></td>
                <td>
                  @if (isExpired(row) || statusClass(row) === 'warning') { <a class="row-action renew" [routerLink]="['/products', row.productId]">Renew</a> }
                  @else if (canCancel(row)) { <button type="button" class="row-action" (click)="cancel(row)">{{ cancellingSubscriptionId() === row.subscriptionId ? 'Cancelling...' : 'Manage' }}</button> }
                  @else { <a class="row-action" routerLink="/account/groups">Details</a> }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div class="mobile-card-list">
        @for (row of pagedRows(); track row.viewKey || row.subscriptionId) {
          <article class="license-card" [class.needs-attention]="statusClass(row) === 'warning'">
            <header>
              <div class="software-cell"><span class="app-logo">{{ appCode(row) }}</span><span><strong>{{ softwareLabel(row) }}</strong><small>{{ softwareTier(row) }}</small></span></div>
              <div class="card-status"><span class="plan-badge" [class.group]="isGroupPlan(row)">{{ resolvePlanType(row) }}</span><span class="status-pill" [class]="statusClass(row)"><i></i>{{ statusLabel(row) }}</span></div>
            </header>
            <dl>
              <div><dt>Assigned User:</dt><dd><span class="tiny-avatar">{{ userInitials() }}</span>{{ currentUserLabel() }} <small>({{ isGroupPlan(row) ? row.groupName || 'Team' : 'Direct node' }})</small></dd></div>
              <div><dt>License ID:</dt><dd><code>{{ licenseBundleLabel(row) }} <span class="material-symbols-outlined">content_copy</span></code></dd></div>
              <div><dt>Allocated Seats:</dt><dd><b>{{ licenseCount(row) }} {{ licenseCount(row) === 1 ? 'License' : 'Licenses' }}</b></dd></div>
              <div><dt>Term:</dt><dd>{{ formatDate(row.startOn) }} \u2192 {{ formatDate(row.expiredOn) }}<small [class.warn-text]="statusClass(row) === 'warning'">{{ renewalNote(row) }}</small></dd></div>
            </dl>
            <footer>
              @if (isExpired(row) || statusClass(row) === 'warning') { <a class="card-button renew" [routerLink]="['/products', row.productId]">Renew License</a><a class="card-button" routerLink="/account/groups">Details</a> }
              @else if (canCancel(row)) { <a class="card-button" routerLink="/account/groups">Manage Seats</a><button type="button" class="card-button cancel" (click)="cancel(row)">Cancel Plan</button> }
              @else { <a class="card-button" routerLink="/account/groups">Details</a> }
            </footer>
          </article>
        }
      </div>
    }

    <aside class="transfer-banner mobile-transfer">
      <span class="banner-icon material-symbols-outlined">info</span>
      <div><strong>Need to transfer licenses?</strong><p>Group administrators can re-allocate available seats or<br />merge license packs from the management console.</p><a routerLink="/account/groups" class="mobile-manage">Manage Group Allocations <span>\u2192</span></a></div>
    </aside>

    <footer class="results-footer">
      <div class="result-count">Showing <b>{{ rangeStart() }} to {{ rangeEnd() }}</b> of <b>{{ filteredRows().length }}</b> <span class="desktop-word">results</span><span class="page-size desktop-word">Page size: <b>{{ pageSize }}</b></span></div>
      <div class="pagination"><button type="button" [disabled]="currentPage() === 1" (click)="previousPage()">Prev</button>@for (page of pageNumbers(); track page) { <button type="button" [class.active]="currentPage() === page" (click)="goToPage(page)">{{ page }}</button> }<button type="button" [disabled]="currentPage() === totalPages()" (click)="nextPage()">Next</button></div>
    </footer>
  </section>

  @if (actionError()) { <p class="action-message error">{{ actionError() }}</p> }
  @if (actionMessage()) { <p class="action-message success">{{ actionMessage() }}</p> }

  <aside class="transfer-banner desktop-transfer">
    <span class="banner-icon material-symbols-outlined">info</span>
    <div><strong>Need to transfer licenses <span class="desktop-word">between teams</span>?</strong><p>Group administrators can re-allocate available seats or <span class="mobile-word"><br /></span>merge license packs from the management console.</p><a routerLink="/account/groups" class="mobile-manage">Manage Group Allocations <span>\u2192</span></a></div>
    <a routerLink="/account/groups" class="manage-groups">Manage Groups <span>\u2192</span></a>
  </aside>
</main>
`, styles: ['/* src/app/pages/account-licenses-redesign.page.css */\n:host {\n  display: block;\n  background: #f7f9fc;\n  color: #152033;\n  font-family:\n    Inter,\n    Arial,\n    sans-serif;\n}\n* {\n  box-sizing: border-box;\n}\n.licenses-page {\n  width: 100%;\n  max-width: 1600px;\n  min-height: 100vh;\n  margin: 0 auto;\n  padding: 31px 50px 18px;\n  background: #f7f9fc;\n}\n.breadcrumbs {\n  display: flex;\n  align-items: center;\n  gap: 11px;\n  margin-bottom: 24px;\n  color: #667894;\n  font-size: 14px;\n  font-weight: 600;\n}\n.breadcrumbs a {\n  color: inherit;\n  text-decoration: none;\n}\n.breadcrumbs > span:last-child {\n  color: #ec1745;\n}\n.breadcrumbs .chevron {\n  color: #94a3b8;\n  font-family: "Material Symbols Outlined";\n  font-size: 20px;\n  font-weight: 400;\n}\n.page-header {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 30px;\n  margin-bottom: 31px;\n}\n.page-header h1 {\n  margin: 0;\n  color: #111a2e;\n  font-size: 37px;\n  line-height: 1.05;\n  font-weight: 750;\n  letter-spacing: -.9px;\n}\n.page-header p {\n  margin: 9px 0 0;\n  color: #687b99;\n  font-size: 17px;\n}\n.header-actions {\n  display: flex;\n  gap: 14px;\n  margin-top: 8px;\n}\n.button {\n  display: inline-flex;\n  min-height: 46px;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n  border-radius: 10px;\n  padding: 0 20px;\n  font-size: 15px;\n  font-weight: 700;\n  text-decoration: none;\n  cursor: pointer;\n}\n.button .material-symbols-outlined {\n  font-size: 21px;\n}\n.button.secondary {\n  width: 153px;\n  border: 1px solid #c6d2e3;\n  background: #fff;\n  color: #34435a;\n  box-shadow: 0 1px 2px rgb(15 23 42 / 5%);\n}\n.button.primary {\n  min-width: 233px;\n  border: 1px solid #e91846;\n  background: #e91846;\n  color: #fff;\n  box-shadow: 0 4px 8px rgb(233 24 70 / 18%);\n}\n.mobile-purchase,\n.mobile-word {\n  display: none;\n}\n.summary-grid {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 20px;\n  margin-bottom: 30px;\n}\n.summary-card {\n  min-height: 176px;\n  border: 1px solid #dce3ed;\n  border-radius: 15px;\n  background: #fff;\n  padding: 25px 25px 20px;\n  box-shadow: 0 2px 3px rgb(15 23 42 / 7%);\n}\n.summary-heading {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  color: #6a7c98;\n  font-size: 14px;\n  font-weight: 700;\n  letter-spacing: .4px;\n}\n.summary-icon {\n  display: grid;\n  width: 36px;\n  height: 36px;\n  place-items: center;\n  border-radius: 11px;\n  font-size: 20px;\n  font-style: normal;\n}\n.summary-icon.green {\n  color: #00aa78;\n  background: #e9fbf5;\n}\n.summary-icon.purple {\n  color: #9138f7;\n  background: #f9f1ff;\n}\n.summary-icon.blue {\n  color: #1768ee;\n  background: #edf5ff;\n}\n.summary-icon.orange {\n  color: #ed8b00;\n  background: #fff7e7;\n}\n.metric {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  margin: 17px 0 0;\n}\n.metric strong {\n  color: #111a2e;\n  font-size: 31px;\n  line-height: 1;\n}\n.metric > span:not(.metric-pill) {\n  color: #687b99;\n  font-size: 14px;\n  font-weight: 600;\n}\n.metric-pill {\n  border-radius: 999px;\n  padding: 4px 10px;\n  font-size: 13px;\n  font-weight: 700;\n}\n.metric-pill.purple {\n  color: #7a24dd;\n  background: #f6edff;\n}\n.metric-pill.blue {\n  color: #155cdf;\n  background: #eaf2ff;\n}\n.metric-pill.orange {\n  color: #bf5509;\n  background: #fff4e5;\n}\n.summary-card small {\n  display: block;\n  margin-top: 19px;\n  color: #71829e;\n  font-size: 14px;\n}\n.progress {\n  height: 7px;\n  margin-top: 23px;\n  overflow: hidden;\n  border-radius: 999px;\n  background: #edf1f6;\n}\n.progress i {\n  display: block;\n  height: 100%;\n  border-radius: inherit;\n  background: #11b98a;\n}\n.filter-panel {\n  margin-bottom: 30px;\n  border: 1px solid #dce3ed;\n  border-radius: 14px;\n  background: #fff;\n  padding: 20px;\n  box-shadow: 0 2px 3px rgb(15 23 42 / 6%);\n}\n.filter-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 25px;\n  padding-bottom: 19px;\n  border-bottom: 1px solid #e7edf4;\n}\n.plan-tabs {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n.plan-tabs button {\n  display: flex;\n  min-height: 37px;\n  align-items: center;\n  gap: 7px;\n  border: 0;\n  border-radius: 999px;\n  background: #f0f4f9;\n  padding: 0 17px;\n  color: #506078;\n  font-size: 14px;\n  font-weight: 650;\n  white-space: nowrap;\n  cursor: pointer;\n}\n.plan-tabs button.active {\n  background: #111a2e;\n  color: #fff;\n}\n.plan-tabs b {\n  min-width: 22px;\n  border-radius: 999px;\n  background: #e4eaf1;\n  padding: 2px 6px;\n  color: #6b7d96;\n  font-size: 11px;\n}\n.plan-tabs .active b {\n  background: #334158;\n  color: #fff;\n}\n.dot {\n  width: 9px;\n  height: 9px;\n  border-radius: 50%;\n}\n.dot.purple {\n  background: #a64af4;\n}\n.dot.blue {\n  background: #3d8ef2;\n}\n.select-filters {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n}\n.select-filters label {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  color: #485970;\n  font-size: 14px;\n  font-weight: 650;\n}\n.select-filters select {\n  min-width: 154px;\n  height: 38px;\n  border: 1px solid #c8d4e4;\n  border-radius: 9px;\n  background: #fff;\n  padding: 0 35px 0 13px;\n  color: #314057;\n  font: inherit;\n  font-size: 14px;\n}\n.select-filters label:first-child select {\n  min-width: 254px;\n}\n.search-row {\n  display: flex;\n  gap: 15px;\n  padding-top: 16px;\n}\n.search-field {\n  display: flex;\n  height: 42px;\n  flex: 1;\n  align-items: center;\n  gap: 12px;\n  border: 1px solid #d4deeb;\n  border-radius: 10px;\n  background: #f8fafc;\n  padding: 0 14px;\n}\n.search-field .material-symbols-outlined {\n  color: #8ba0bc;\n  font-size: 20px;\n}\n.search-field input {\n  width: 100%;\n  border: 0;\n  outline: 0;\n  background: transparent;\n  color: #26364d;\n  font: inherit;\n  font-size: 14px;\n}\n.search-field input::placeholder {\n  color: #516178;\n  opacity: 1;\n}\n.reset-button {\n  min-width: 129px;\n  border: 1px solid #d4deeb;\n  border-radius: 10px;\n  background: #f8fafc;\n  color: #526177;\n  font-size: 14px;\n  font-weight: 650;\n  cursor: pointer;\n}\n.reset-button:disabled {\n  opacity: .75;\n}\n.mobile-filter-button {\n  display: none;\n}\n.license-results {\n  overflow: hidden;\n  border: 1px solid #dce3ed;\n  border-radius: 14px;\n  background: #fff;\n  box-shadow: 0 2px 3px rgb(15 23 42 / 6%);\n}\n.desktop-table-wrap {\n  overflow-x: auto;\n}\ntable {\n  width: 100%;\n  min-width: 1450px;\n  border-collapse: collapse;\n  table-layout: fixed;\n}\nth {\n  height: 76px;\n  padding: 0 14px;\n  background: #fbfcfe;\n  color: #63748f;\n  font-size: 13px;\n  line-height: 1.45;\n  text-align: left;\n  letter-spacing: .35px;\n}\nth:nth-child(1) {\n  width: 250px;\n  padding-left: 30px;\n}\nth:nth-child(2) {\n  width: 178px;\n}\nth:nth-child(3) {\n  width: 263px;\n}\nth:nth-child(4) {\n  width: 223px;\n}\nth:nth-child(5) {\n  width: 216px;\n}\nth:nth-child(6) {\n  width: 116px;\n}\nth:nth-child(7) {\n  width: 224px;\n}\nth:nth-child(8) {\n  width: 135px;\n}\nth:nth-child(9) {\n  width: 90px;\n}\ntd {\n  height: 92px;\n  padding: 11px 14px;\n  border-top: 1px solid #e5ebf2;\n  color: #243147;\n  font-size: 14px;\n  vertical-align: middle;\n}\ntd:first-child {\n  padding-left: 30px;\n}\ntd small {\n  display: block;\n  margin-top: 4px;\n  color: #8aa0bd;\n  font-size: 12px;\n}\n.user-cell,\n.software-cell {\n  display: flex;\n  align-items: center;\n  gap: 13px;\n  min-width: 0;\n}\n.user-cell strong,\n.software-cell strong {\n  display: block;\n  overflow: hidden;\n  color: #182237;\n  font-size: 14px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.avatar {\n  display: grid;\n  width: 40px;\n  height: 40px;\n  flex: 0 0 40px;\n  place-items: center;\n  border-radius: 50%;\n  background: #fee0e4;\n  color: #e81d49;\n  font-weight: 700;\n}\n.app-logo {\n  display: grid;\n  width: 36px;\n  height: 36px;\n  flex: 0 0 36px;\n  place-items: center;\n  border-radius: 9px;\n  background: #111a2e;\n  color: #fff;\n  font-size: 12px;\n  font-weight: 800;\n}\n.plan-badge,\n.status-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  border: 1px solid #c6ddff;\n  border-radius: 999px;\n  background: #edf5ff;\n  padding: 6px 11px;\n  color: #1762e8;\n  font-size: 13px;\n  font-weight: 700;\n  white-space: nowrap;\n}\n.plan-badge i,\n.status-pill i {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: currentColor;\n}\n.plan-badge.group {\n  border-color: #e7ceff;\n  background: #fbf5ff;\n  color: #882ceb;\n}\n.scope-cell {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n.scope-cell .material-symbols-outlined {\n  color: #8da2bd;\n  font-size: 19px;\n}\ncode {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  border: 1px solid #d7e0eb;\n  border-radius: 5px;\n  background: #eff3f8;\n  padding: 6px 9px;\n  color: #39485d;\n  font:\n    12px ui-monospace,\n    SFMono-Regular,\n    Consolas,\n    monospace;\n  white-space: nowrap;\n}\ncode .material-symbols-outlined {\n  color: #8298b4;\n  font-size: 15px;\n}\n.muted {\n  color: #8da0ba;\n}\n.warn-text {\n  color: #e56e06 !important;\n}\n.status-pill {\n  border-color: #a7ebcd;\n  background: #edfff7;\n  color: #009b64;\n  font-size: 12px;\n}\n.status-pill.warning {\n  border-color: #ffd36c;\n  background: #fff9e8;\n  color: #da7800;\n}\n.status-pill.expired {\n  border-color: #ffcbd4;\n  background: #fff0f3;\n  color: #d91c43;\n}\n.row-action {\n  display: inline-flex;\n  min-height: 32px;\n  align-items: center;\n  justify-content: center;\n  border: 1px solid #d5dfeb;\n  border-radius: 8px;\n  background: #fff;\n  padding: 0 11px;\n  color: #3f4e63;\n  font: inherit;\n  font-size: 12px;\n  text-decoration: none;\n  cursor: pointer;\n}\n.row-action.renew {\n  border-color: #e91846;\n  background: #e91846;\n  color: #fff;\n}\n.results-footer {\n  display: flex;\n  min-height: 72px;\n  align-items: center;\n  justify-content: space-between;\n  gap: 20px;\n  border-top: 1px solid #dfe7ef;\n  padding: 0 20px;\n  color: #657792;\n  font-size: 14px;\n}\n.result-count b {\n  color: #29364a;\n}\n.page-size {\n  margin-left: 24px;\n  border-left: 1px solid #d9e2ec;\n  padding-left: 18px;\n}\n.page-size b {\n  display: inline-block;\n  margin-left: 7px;\n  border: 1px solid #d9e2ec;\n  border-radius: 8px;\n  background: #f6f9fc;\n  padding: 7px 12px;\n}\n.pagination {\n  display: flex;\n  gap: 6px;\n}\n.pagination button {\n  min-width: 40px;\n  height: 34px;\n  border: 1px solid #d7e0eb;\n  border-radius: 8px;\n  background: #fff;\n  color: #4d5e75;\n  font-size: 14px;\n  cursor: pointer;\n}\n.pagination button.active {\n  border-color: #ffc8d3;\n  background: #fff0f3;\n  color: #e91745;\n  font-weight: 700;\n}\n.pagination button:disabled {\n  background: #f3f6fa;\n  color: #9bacbf;\n  cursor: not-allowed;\n}\n.state-message {\n  min-height: 300px;\n  display: grid;\n  place-items: center;\n  color: #64748b;\n}\n.state-message.error,\n.action-message.error {\n  color: #c81e3d;\n}\n.action-message {\n  margin: 12px 0 0;\n  border-radius: 8px;\n  padding: 10px 14px;\n  background: #fff;\n  font-size: 13px;\n}\n.action-message.success {\n  color: #087758;\n}\n.mobile-card-list {\n  display: none;\n}\n.mobile-transfer {\n  display: none;\n}\n.transfer-banner {\n  display: flex;\n  min-height: 98px;\n  align-items: center;\n  gap: 18px;\n  margin-top: 29px;\n  border-radius: 14px;\n  background: #131d32;\n  padding: 22px 25px;\n  color: #fff;\n}\n.banner-icon {\n  display: grid;\n  width: 44px;\n  height: 44px;\n  flex: 0 0 44px;\n  place-items: center;\n  border-radius: 11px;\n  background: #253149;\n  color: #ff5578;\n  font-size: 21px;\n}\n.transfer-banner strong {\n  font-size: 17px;\n}\n.transfer-banner p {\n  margin: 6px 0 0;\n  color: #c8d0df;\n  font-size: 14px;\n}\n.manage-groups {\n  display: inline-flex;\n  min-width: 174px;\n  min-height: 44px;\n  align-items: center;\n  justify-content: center;\n  gap: 11px;\n  margin-left: auto;\n  border: 1px solid #5b687d;\n  border-radius: 10px;\n  background: #2a3549;\n  color: #fff;\n  font-size: 14px;\n  font-weight: 700;\n  text-decoration: none;\n}\n.mobile-manage {\n  display: none;\n}\n@media (max-width: 1200px) {\n  .licenses-page {\n    padding-inline: 28px;\n  }\n  .filter-top {\n    align-items: stretch;\n    flex-direction: column;\n  }\n  .select-filters {\n    justify-content: flex-end;\n  }\n  .select-filters label:first-child select {\n    min-width: 190px;\n  }\n}\n@media (max-width: 767px) {\n  :host {\n    background: #f8fafc;\n  }\n  .licenses-page {\n    max-width: none;\n    min-height: 100vh;\n    padding: 11px 13px 34px;\n  }\n  .breadcrumbs {\n    gap: 6px;\n    margin-bottom: 7px;\n    font-size: 10px;\n    font-weight: 500;\n  }\n  .desktop-crumb {\n    display: none;\n  }\n  .breadcrumbs .chevron {\n    font-size: 14px;\n  }\n  .page-header {\n    display: block;\n    margin-bottom: 15px;\n  }\n  .page-header h1 {\n    font-size: 20px;\n    letter-spacing: -.3px;\n  }\n  .page-header p {\n    max-width: 290px;\n    margin-top: 5px;\n    font-size: 10px;\n    line-height: 1.55;\n  }\n  .header-actions {\n    display: grid;\n    grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);\n    gap: 8px;\n    margin-top: 14px;\n  }\n  .button {\n    min-width: 0;\n    min-height: 31px;\n    border-radius: 9px;\n    padding: 0 8px;\n    font-size: 10px;\n  }\n  .button .material-symbols-outlined {\n    font-size: 15px;\n  }\n  .button.secondary {\n    grid-column: 2;\n    grid-row: 1;\n    width: 100%;\n  }\n  .button.primary {\n    grid-column: 1;\n    grid-row: 1;\n  }\n  .desktop-purchase {\n    display: none;\n  }\n  .mobile-purchase,\n  .mobile-word {\n    display: inline;\n  }\n  .desktop-word {\n    display: none !important;\n  }\n  .summary-grid {\n    grid-template-columns: 1fr 1fr;\n    gap: 8px;\n    margin-bottom: 15px;\n  }\n  .summary-card {\n    min-height: 89px;\n    border-radius: 12px;\n    padding: 13px 11px 10px;\n  }\n  .summary-heading {\n    font-size: 9px;\n    letter-spacing: .1px;\n  }\n  .summary-icon {\n    width: 22px;\n    height: 22px;\n    border-radius: 8px;\n    font-size: 13px;\n  }\n  .metric {\n    gap: 6px;\n    margin-top: 13px;\n  }\n  .metric strong {\n    font-size: 18px;\n  }\n  .metric > span:not(.metric-pill) {\n    font-size: 8px;\n  }\n  .metric-pill {\n    padding: 3px 6px;\n    font-size: 7px;\n  }\n  .summary-card small {\n    margin-top: 8px;\n    font-size: 8px;\n  }\n  .progress {\n    height: 4px;\n    margin-top: 13px;\n  }\n  .summary-card.expiring {\n    border-color: #ffdc78;\n  }\n  .filter-panel {\n    display: flex;\n    flex-direction: column;\n    margin-bottom: 13px;\n    border: 0;\n    background: transparent;\n    padding: 0;\n    box-shadow: none;\n  }\n  .filter-top {\n    display: block;\n    order: 2;\n    padding: 0;\n    border: 0;\n  }\n  .plan-tabs {\n    display: grid;\n    grid-template-columns: 1.13fr 1.13fr 1fr;\n    gap: 5px;\n    margin-top: 9px;\n  }\n  .plan-tabs button {\n    min-width: 0;\n    min-height: 23px;\n    justify-content: center;\n    gap: 4px;\n    border: 1px solid #e1e7ee;\n    border-radius: 999px;\n    padding: 0 5px;\n    font-size: 8px;\n  }\n  .plan-tabs button.active {\n    border-color: #111a2e;\n  }\n  .plan-tabs b {\n    min-width: 15px;\n    padding: 1px 4px;\n    font-size: 7px;\n  }\n  .dot {\n    width: 6px;\n    height: 6px;\n  }\n  .select-filters {\n    display: none;\n  }\n  .search-row {\n    order: 1;\n    gap: 6px;\n    padding-top: 0;\n  }\n  .search-field {\n    height: 31px;\n    gap: 7px;\n    border-radius: 9px;\n    padding: 0 9px;\n  }\n  .search-field .material-symbols-outlined {\n    font-size: 14px;\n  }\n  .search-field input {\n    font-size: 8px;\n  }\n  .mobile-filter-button {\n    display: grid;\n    width: 28px;\n    height: 28px;\n    align-self: center;\n    flex: 0 0 28px;\n    place-items: center;\n    border: 1px solid #d4deeb;\n    border-radius: 8px;\n    background: #f6f9fc;\n    color: #667894;\n  }\n  .mobile-filter-button .material-symbols-outlined {\n    font-size: 16px;\n  }\n  .reset-button {\n    display: none;\n  }\n  .license-results {\n    overflow: visible;\n    border: 0;\n    border-radius: 0;\n    background: transparent;\n    box-shadow: none;\n  }\n  .desktop-table-wrap {\n    display: none;\n  }\n  .mobile-card-list {\n    display: grid;\n    gap: 13px;\n  }\n  .license-card {\n    overflow: hidden;\n    border: 1px solid #dce3ed;\n    border-radius: 13px;\n    background: #fff;\n    box-shadow: 0 2px 5px rgb(15 23 42 / 7%);\n  }\n  .license-card.needs-attention {\n    border-color: #ffd45c;\n  }\n  .license-card > header {\n    display: flex;\n    align-items: flex-start;\n    justify-content: space-between;\n    gap: 8px;\n    padding: 13px;\n  }\n  .license-card .software-cell {\n    gap: 8px;\n  }\n  .license-card .app-logo {\n    width: 29px;\n    height: 29px;\n    flex-basis: 29px;\n    border-radius: 8px;\n    font-size: 8px;\n  }\n  .license-card .software-cell strong {\n    font-size: 10px;\n  }\n  .license-card .software-cell small {\n    display: block;\n    margin-top: 3px;\n    color: #8ba0bc;\n    font-size: 7px;\n  }\n  .card-status {\n    display: grid;\n    justify-items: end;\n    gap: 4px;\n  }\n  .license-card .plan-badge,\n  .license-card .status-pill {\n    border-radius: 5px;\n    padding: 3px 6px;\n    font-size: 7px;\n  }\n  .license-card .plan-badge i {\n    display: none;\n  }\n  .license-card .status-pill {\n    border: 0;\n    border-radius: 999px;\n  }\n  .license-card .status-pill i {\n    width: 4px;\n    height: 4px;\n  }\n  dl {\n    display: grid;\n    gap: 10px;\n    margin: 0;\n    padding: 7px 13px 12px;\n    border-top: 1px solid #edf1f6;\n  }\n  dl > div {\n    display: grid;\n    grid-template-columns: 92px 1fr;\n    align-items: start;\n  }\n  dt {\n    color: #8ba0bc;\n    font-size: 8px;\n  }\n  dd {\n    display: flex;\n    min-width: 0;\n    align-items: center;\n    justify-content: flex-end;\n    gap: 5px;\n    margin: 0;\n    color: #26354a;\n    font-size: 8px;\n    text-align: right;\n  }\n  dd small {\n    color: #8ba0bc;\n    font-size: 7px;\n  }\n  dd code {\n    padding: 4px 6px;\n    font-size: 7px;\n  }\n  dd code .material-symbols-outlined {\n    font-size: 10px;\n  }\n  dd b {\n    border-radius: 3px;\n    background: #eff3f8;\n    padding: 3px 6px;\n    font-size: 7px;\n  }\n  dl > div:last-child dd {\n    display: block;\n  }\n  dl > div:last-child dd small {\n    display: block;\n    margin-top: 3px;\n  }\n  .tiny-avatar {\n    display: grid;\n    width: 14px;\n    height: 14px;\n    flex: 0 0 14px;\n    place-items: center;\n    border-radius: 50%;\n    background: #fde4e8;\n    color: #e91846;\n    font-size: 5px;\n    font-weight: 700;\n  }\n  .license-card > footer {\n    display: flex;\n    min-height: 43px;\n    align-items: center;\n    justify-content: flex-end;\n    gap: 7px;\n    border-top: 1px solid #edf1f6;\n    padding: 8px 13px;\n  }\n  .card-button {\n    display: inline-flex;\n    min-height: 23px;\n    align-items: center;\n    justify-content: center;\n    border: 1px solid #dce4ee;\n    border-radius: 7px;\n    background: #fff;\n    padding: 0 10px;\n    color: #44546a;\n    font-size: 7px;\n    text-decoration: none;\n  }\n  button.card-button {\n    cursor: pointer;\n  }\n  .card-button.cancel {\n    border-color: #ffe2e7;\n    background: #fff0f3;\n    color: #e91846;\n  }\n  .card-button.renew {\n    border-color: #e91846;\n    background: #e91846;\n    color: #fff;\n  }\n  .state-message {\n    min-height: 180px;\n    font-size: 11px;\n  }\n  .results-footer {\n    display: flex;\n    min-height: 77px;\n    flex-direction: column;\n    justify-content: center;\n    gap: 8px;\n    border: 0;\n    padding: 17px 0 5px;\n    font-size: 8px;\n  }\n  .pagination {\n    gap: 5px;\n  }\n  .pagination button {\n    min-width: 26px;\n    height: 27px;\n    border-radius: 7px;\n    font-size: 8px;\n  }\n  .pagination button.active {\n    border-color: #e91846;\n    background: #e91846;\n    color: #fff;\n  }\n  .desktop-transfer {\n    display: none;\n  }\n  .mobile-transfer {\n    display: flex;\n    min-height: 92px;\n    align-items: flex-start;\n    gap: 9px;\n    margin-top: 13px;\n    border: 1px solid #080f1e;\n    border-radius: 13px;\n    padding: 14px 12px;\n  }\n  .banner-icon {\n    width: 25px;\n    height: 25px;\n    flex-basis: 25px;\n    border: 1px solid #713149;\n    border-radius: 50%;\n    background: #2c2038;\n    font-size: 13px;\n  }\n  .transfer-banner strong {\n    font-size: 9px;\n  }\n  .transfer-banner p {\n    margin-top: 3px;\n    font-size: 7px;\n    line-height: 1.45;\n  }\n  .manage-groups {\n    display: none;\n  }\n  .mobile-manage {\n    display: inline-flex;\n    gap: 5px;\n    margin-top: 9px;\n    color: #ff4b70;\n    font-size: 8px;\n    font-weight: 700;\n    text-decoration: none;\n  }\n}\n/*# sourceMappingURL=account-licenses-redesign.page.css.map */\n'] }]
  }], () => [{ type: ApiService }, { type: AuthService }, { type: ConfirmDialogService }, { type: SoftwareAppsService }], null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountLicensesRedesignPageComponent, { className: "AccountLicensesRedesignPageComponent", filePath: "src/app/pages/account-licenses-redesign.page.ts", lineNumber: 30 });
})();
export {
  AccountLicensesRedesignPageComponent
};
//# debugId=a617e8a4-d93e-5d74-96e8-9143a00dd89d
//# sourceMappingURL=chunk-MWB2WWWM.js.map
