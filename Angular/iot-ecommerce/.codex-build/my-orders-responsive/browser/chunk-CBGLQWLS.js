import {
  NotificationsService
} from "./chunk-UY6KKA6S.js";
import {
  AccountContextService
} from "./chunk-X6ZU6TMJ.js";
import {
  ConfirmDialogService
} from "./chunk-HS4H6AQT.js";
import {
  CheckboxControlValueAccessor,
  DefaultValueAccessor,
  FormsModule,
  NgControlStatus,
  NgControlStatusGroup,
  NgForm,
  NgModel,
  NgSelectOption,
  SelectControlValueAccessor,
  ɵNgNoValidate,
  ɵNgSelectMultipleOption
} from "./chunk-5MLGFKKX.js";
import {
  ApiService
} from "./chunk-JATLN4LS.js";
import {
  ActivatedRoute,
  Router,
  RouterLink
} from "./chunk-TMD57DAQ.js";
import {
  AuthService
} from "./chunk-T5JTNMUP.js";
import {
  Component,
  catchError,
  effect,
  forkJoin,
  inject,
  of,
  setClassMetadata,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵattribute,
  ɵɵclassProp,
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
  ɵɵnamespaceHTML,
  ɵɵnamespaceSVG,
  ɵɵnextContext,
  ɵɵproperty,
  ɵɵpureFunction0,
  ɵɵpureFunction1,
  ɵɵreference,
  ɵɵrepeater,
  ɵɵrepeaterCreate,
  ɵɵrepeaterTrackByIdentity,
  ɵɵresetView,
  ɵɵrestoreView,
  ɵɵsanitizeUrl,
  ɵɵstyleProp,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtextInterpolate1,
  ɵɵtextInterpolate2,
  ɵɵtwoWayBindingSet,
  ɵɵtwoWayListener,
  ɵɵtwoWayProperty
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import {
  __spreadProps,
  __spreadValues
} from "./chunk-7OWJBBAS.js";

// src/app/pages/account-groups.page.ts
var _c0 = () => ["/chat"];
var _c1 = (a0) => ({ groupId: a0 });
var _forTrack0 = ($index, $item) => $item.groupId;
var _forTrack1 = ($index, $item) => $item.userInviteId;
var _forTrack2 = ($index, $item) => $item.empId;
var _forTrack3 = ($index, $item) => $item.id;
function AccountGroupsPageComponent_Conditional_5_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 71);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_5_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.closeSidebar());
    });
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_17_Template(rf, ctx) {
  if (rf & 1) {
    const _r3 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 72);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_17_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.openCreatePanel());
    });
    \u0275\u0275elementStart(1, "span", 9);
    \u0275\u0275text(2, "add");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3, "Create New Group");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_18_Template(rf, ctx) {
  if (rf & 1) {
    const _r4 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 73);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_18_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.showMenu("groups"));
    });
    \u0275\u0275elementStart(1, "span", 16);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(2, "svg", 17);
    \u0275\u0275element(3, "path", 74);
    \u0275\u0275elementEnd()();
    \u0275\u0275text(4, "All Groups");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275classProp("active", ctx_r1.activeMenu === "groups");
  }
}
function AccountGroupsPageComponent_Conditional_69_Template(rf, ctx) {
  if (rf & 1) {
    const _r5 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 75);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_69_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r5);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.openCreatePanel());
    });
    \u0275\u0275elementStart(1, "span", 5);
    \u0275\u0275text(2, "+");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3, " Create Group ");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_76_Conditional_12_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 81);
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275property("src", ctx_r1.userProfileImage(), \u0275\u0275sanitizeUrl);
  }
}
function AccountGroupsPageComponent_Conditional_76_Conditional_13_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275text(0);
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275textInterpolate1(" ", ctx_r1.userInitial(), " ");
  }
}
function AccountGroupsPageComponent_Conditional_76_Conditional_19_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 83);
    \u0275\u0275text(1, "Current");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_76_Conditional_20_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 84);
    \u0275\u0275text(1, "Switch");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_76_For_22_Conditional_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 81);
  }
  if (rf & 2) {
    const group_r8 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275property("src", group_r8.groupPhotoDataUrl, \u0275\u0275sanitizeUrl);
  }
}
function AccountGroupsPageComponent_Conditional_76_For_22_Conditional_3_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275text(0);
  }
  if (rf & 2) {
    const group_r8 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275textInterpolate1(" ", ctx_r1.initialsFromName(group_r8.name), " ");
  }
}
function AccountGroupsPageComponent_Conditional_76_For_22_Conditional_9_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 83);
    \u0275\u0275text(1, "Current");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_76_For_22_Conditional_10_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 84);
    \u0275\u0275text(1, "Switch");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_76_For_22_Template(rf, ctx) {
  if (rf & 1) {
    const _r7 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 79);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_76_For_22_Template_button_click_0_listener() {
      const group_r8 = \u0275\u0275restoreView(_r7).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.switchToGroupAccount(group_r8));
    });
    \u0275\u0275elementStart(1, "span", 86);
    \u0275\u0275conditionalCreate(2, AccountGroupsPageComponent_Conditional_76_For_22_Conditional_2_Template, 1, 1, "img", 81)(3, AccountGroupsPageComponent_Conditional_76_For_22_Conditional_3_Template, 1, 1);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 82)(5, "strong");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "small");
    \u0275\u0275text(8);
    \u0275\u0275elementEnd()();
    \u0275\u0275conditionalCreate(9, AccountGroupsPageComponent_Conditional_76_For_22_Conditional_9_Template, 2, 0, "span", 83)(10, AccountGroupsPageComponent_Conditional_76_For_22_Conditional_10_Template, 2, 0, "span", 84);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const group_r8 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275classProp("selected", ctx_r1.accountContext.selectedGroupId() === group_r8.groupId);
    \u0275\u0275attribute("aria-pressed", ctx_r1.accountContext.selectedGroupId() === group_r8.groupId);
    \u0275\u0275advance();
    \u0275\u0275styleProp("background", group_r8.color || ctx_r1.groupFallbackColor(group_r8.groupId));
    \u0275\u0275advance();
    \u0275\u0275conditional(group_r8.groupPhotoDataUrl ? 2 : 3);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(group_r8.name);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate2("Group account \xB7 ", group_r8.employeeCount, " member", group_r8.employeeCount === 1 ? "" : "s");
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.accountContext.selectedGroupId() === group_r8.groupId ? 9 : 10);
  }
}
function AccountGroupsPageComponent_Conditional_76_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "section", 37)(1, "div", 76)(2, "div")(3, "h2", 77);
    \u0275\u0275text(4, "Switch Group");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "p");
    \u0275\u0275text(6, "Choose the account you want to use.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "span");
    \u0275\u0275text(8);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "div", 78)(10, "button", 79);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_76_Template_button_click_10_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.switchToUserAccount());
    });
    \u0275\u0275elementStart(11, "span", 80);
    \u0275\u0275conditionalCreate(12, AccountGroupsPageComponent_Conditional_76_Conditional_12_Template, 1, 1, "img", 81)(13, AccountGroupsPageComponent_Conditional_76_Conditional_13_Template, 1, 1);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "span", 82)(15, "strong");
    \u0275\u0275text(16);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "small");
    \u0275\u0275text(18);
    \u0275\u0275elementEnd()();
    \u0275\u0275conditionalCreate(19, AccountGroupsPageComponent_Conditional_76_Conditional_19_Template, 2, 0, "span", 83)(20, AccountGroupsPageComponent_Conditional_76_Conditional_20_Template, 2, 0, "span", 84);
    \u0275\u0275elementEnd();
    \u0275\u0275repeaterCreate(21, AccountGroupsPageComponent_Conditional_76_For_22_Template, 11, 10, "button", 85, _forTrack0);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(8);
    \u0275\u0275textInterpolate(ctx_r1.accountContext.isGroupAccount() ? "Group account" : "User account");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("selected", !ctx_r1.accountContext.isGroupAccount());
    \u0275\u0275attribute("aria-pressed", !ctx_r1.accountContext.isGroupAccount());
    \u0275\u0275advance(2);
    \u0275\u0275conditional(ctx_r1.userProfileImage() ? 12 : 13);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.userAccountName());
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.userAccountEmail());
    \u0275\u0275advance();
    \u0275\u0275conditional(!ctx_r1.accountContext.isGroupAccount() ? 19 : 20);
    \u0275\u0275advance(2);
    \u0275\u0275repeater(ctx_r1.activeGroupAccounts);
  }
}
function AccountGroupsPageComponent_Conditional_77_Template(rf, ctx) {
  if (rf & 1) {
    const _r9 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 38)(1, "h2", 87);
    \u0275\u0275text(2, "All Groups");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "label", 88)(4, "span", 5);
    \u0275\u0275text(5, "\u2630");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "span");
    \u0275\u0275text(7, "Filter");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "select", 89);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_77_Template_select_ngModelChange_8_listener($event) {
      \u0275\u0275restoreView(_r9);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.groupStatusFilter, $event) || (ctx_r1.groupStatusFilter = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(9, "option", 90);
    \u0275\u0275text(10, "All groups");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "option", 91);
    \u0275\u0275text(12, "Active now");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "option", 92);
    \u0275\u0275text(14, "Idle");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "option", 93);
    \u0275\u0275text(16, "Away");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(8);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.groupStatusFilter);
    \u0275\u0275control();
  }
}
function AccountGroupsPageComponent_Conditional_84_Conditional_4_Template(rf, ctx) {
  if (rf & 1) {
    const _r11 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 97);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_84_Conditional_4_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r11);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.openCreatePanel());
    });
    \u0275\u0275elementStart(1, "span", 5);
    \u0275\u0275text(2, "+");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3, "Create New Group");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_84_Template(rf, ctx) {
  if (rf & 1) {
    const _r10 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "label", 94)(1, "span", 5);
    \u0275\u0275text(2, "\u{1F50D}");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "input", 95);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_84_Template_input_ngModelChange_3_listener($event) {
      \u0275\u0275restoreView(_r10);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.groupSearch, $event) || (ctx_r1.groupSearch = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275conditionalCreate(4, AccountGroupsPageComponent_Conditional_84_Conditional_4_Template, 4, 0, "button", 96);
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.groupSearch);
    \u0275\u0275control();
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.canManageGroups ? 4 : -1);
  }
}
function AccountGroupsPageComponent_Conditional_96_Template(rf, ctx) {
  if (rf & 1) {
    const _r12 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 75);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_96_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r12);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.openCreatePanel());
    });
    \u0275\u0275elementStart(1, "span", 5);
    \u0275\u0275text(2, "+");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3, " Create Group ");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_97_For_8_Template(rf, ctx) {
  if (rf & 1) {
    const _r13 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 99)(1, "span", 100);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 101)(4, "strong");
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "small");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "button", 102);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_97_For_8_Template_button_click_8_listener() {
      const invite_r14 = \u0275\u0275restoreView(_r13).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.acceptInvite(invite_r14));
    });
    \u0275\u0275text(9);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const invite_r14 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.initialsFromName(invite_r14.groupName));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(invite_r14.groupName);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("Invited by ", invite_r14.invitedBy || "Business admin");
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.acceptingInviteId === invite_r14.userInviteId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.acceptingInviteId === invite_r14.userInviteId ? "Joining..." : "Join Group", " ");
  }
}
function AccountGroupsPageComponent_Conditional_97_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 44)(1, "div")(2, "h3");
    \u0275\u0275text(3, "Group Invite Requests");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "p");
    \u0275\u0275text(5, "Review the groups you have been invited to join.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "div", 98);
    \u0275\u0275repeaterCreate(7, AccountGroupsPageComponent_Conditional_97_For_8_Template, 10, 5, "article", 99, _forTrack1);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275repeater(ctx_r1.pendingGroupInvites);
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_16_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 81);
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275property("src", ctx_r1.groupPhotoDataUrl, \u0275\u0275sanitizeUrl);
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_17_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.groupInitials);
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_23_Template(rf, ctx) {
  if (rf & 1) {
    const _r17 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 138);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_98_Conditional_23_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r17);
      \u0275\u0275nextContext();
      const groupPhotoInput_r16 = \u0275\u0275reference(14);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.clearGroupPhoto(groupPhotoInput_r16));
    });
    \u0275\u0275text(1, "Remove photo");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_51_For_2_Conditional_9_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 135);
    \u0275\u0275text(1, "Admin");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_51_For_2_Template(rf, ctx) {
  if (rf & 1) {
    const _r18 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "label", 140)(1, "input", 141);
    \u0275\u0275listener("change", function AccountGroupsPageComponent_Conditional_98_Conditional_51_For_2_Template_input_change_1_listener() {
      const emp_r19 = \u0275\u0275restoreView(_r18).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.toggleMember(emp_r19.empId));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(2, "span", 142);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 143)(5, "strong");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "small");
    \u0275\u0275text(8);
    \u0275\u0275elementEnd()();
    \u0275\u0275conditionalCreate(9, AccountGroupsPageComponent_Conditional_98_Conditional_51_For_2_Conditional_9_Template, 2, 0, "span", 135);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const emp_r19 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275classProp("selected", ctx_r1.isMemberSelected(emp_r19.empId));
    \u0275\u0275advance();
    \u0275\u0275property("checked", ctx_r1.isMemberSelected(emp_r19.empId));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.initials(emp_r19));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2("", emp_r19.firstName, " ", emp_r19.lastName ?? "");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(emp_r19.primaryEmail);
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.isGroupAdmin(emp_r19.empId) ? 9 : -1);
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_51_Conditional_3_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 67);
    \u0275\u0275text(1, "No employees match your search.");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_51_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 124);
    \u0275\u0275repeaterCreate(1, AccountGroupsPageComponent_Conditional_98_Conditional_51_For_2_Template, 10, 8, "label", 139, _forTrack2);
    \u0275\u0275conditionalCreate(3, AccountGroupsPageComponent_Conditional_98_Conditional_51_Conditional_3_Template, 2, 0, "p", 67);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275repeater(ctx_r1.filteredMembers);
    \u0275\u0275advance(2);
    \u0275\u0275conditional(ctx_r1.filteredMembers.length === 0 ? 3 : -1);
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_52_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 67);
    \u0275\u0275text(1, "Search employee name or email to add members.");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_55_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 81);
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275property("src", ctx_r1.groupPhotoDataUrl, \u0275\u0275sanitizeUrl);
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_56_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275text(0);
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275textInterpolate1(" ", ctx_r1.groupInitials, " ");
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_88_For_1_Template(rf, ctx) {
  if (rf & 1) {
    const _r20 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "label")(1, "input", 141);
    \u0275\u0275listener("change", function AccountGroupsPageComponent_Conditional_98_Conditional_88_For_1_Template_input_change_1_listener() {
      const emp_r21 = \u0275\u0275restoreView(_r20).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.toggleAdmin(emp_r21.empId));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const emp_r21 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275property("checked", ctx_r1.isGroupAdmin(emp_r21.empId));
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2(" ", emp_r21.firstName, " ", emp_r21.lastName ?? "", " ");
  }
}
function AccountGroupsPageComponent_Conditional_98_Conditional_88_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275repeaterCreate(0, AccountGroupsPageComponent_Conditional_98_Conditional_88_For_1_Template, 3, 3, "label", null, _forTrack2);
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275repeater(ctx_r1.selectedMembers);
  }
}
function AccountGroupsPageComponent_Conditional_98_Template(rf, ctx) {
  if (rf & 1) {
    const _r15 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "section", 103);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_98_Template_section_click_0_listener() {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.resetCreateForm());
    });
    \u0275\u0275elementStart(1, "div", 104);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_98_Template_div_click_1_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275elementStart(2, "header", 105)(3, "div")(4, "h2", 106);
    \u0275\u0275text(5, "Create New Group");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "p");
    \u0275\u0275text(7, "Set up the group profile, members, and permissions.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "button", 107);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_98_Template_button_click_8_listener() {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.resetCreateForm());
    });
    \u0275\u0275text(9, "\xD7");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(10, "form", 108);
    \u0275\u0275listener("ngSubmit", function AccountGroupsPageComponent_Conditional_98_Template_form_ngSubmit_10_listener() {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.createGroup());
    });
    \u0275\u0275elementStart(11, "div", 109)(12, "div", 110)(13, "input", 111, 0);
    \u0275\u0275listener("change", function AccountGroupsPageComponent_Conditional_98_Template_input_change_13_listener($event) {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.onGroupPhotoSelected($event));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "button", 112);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_98_Template_button_click_15_listener() {
      \u0275\u0275restoreView(_r15);
      const groupPhotoInput_r16 = \u0275\u0275reference(14);
      return \u0275\u0275resetView(groupPhotoInput_r16.click());
    });
    \u0275\u0275conditionalCreate(16, AccountGroupsPageComponent_Conditional_98_Conditional_16_Template, 1, 1, "img", 81)(17, AccountGroupsPageComponent_Conditional_98_Conditional_17_Template, 2, 1, "span");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "div")(19, "h3");
    \u0275\u0275text(20, "Create Group");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "p");
    \u0275\u0275text(22, "Add details and members before saving the group.");
    \u0275\u0275elementEnd();
    \u0275\u0275conditionalCreate(23, AccountGroupsPageComponent_Conditional_98_Conditional_23_Template, 2, 0, "button", 113);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(24, "div", 114)(25, "label")(26, "span");
    \u0275\u0275text(27, "Group name");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(28, "input", 115);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_98_Template_input_ngModelChange_28_listener($event) {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.newGroupName, $event) || (ctx_r1.newGroupName = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(29, "label")(30, "span");
    \u0275\u0275text(31, "Privacy");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(32, "select", 116);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_98_Template_select_ngModelChange_32_listener($event) {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.privacy, $event) || (ctx_r1.privacy = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(33, "option", 117);
    \u0275\u0275text(34, "Closed - invite only");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(35, "option", 118);
    \u0275\u0275text(36, "Open - visible to employees");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(37, "label", 119)(38, "span");
    \u0275\u0275text(39, "About");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(40, "textarea", 120);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_98_Template_textarea_ngModelChange_40_listener($event) {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.newGroupAbout, $event) || (ctx_r1.newGroupAbout = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(41, "div", 121)(42, "div", 122)(43, "div")(44, "h4");
    \u0275\u0275text(45, "Add Members");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(46, "p");
    \u0275\u0275text(47, "Search employee name or email to add members.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(48, "span");
    \u0275\u0275text(49);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(50, "input", 123);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_98_Template_input_ngModelChange_50_listener($event) {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.memberSearch, $event) || (ctx_r1.memberSearch = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275conditionalCreate(51, AccountGroupsPageComponent_Conditional_98_Conditional_51_Template, 4, 1, "div", 124)(52, AccountGroupsPageComponent_Conditional_98_Conditional_52_Template, 2, 0, "p", 67);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(53, "aside", 125)(54, "div", 126);
    \u0275\u0275conditionalCreate(55, AccountGroupsPageComponent_Conditional_98_Conditional_55_Template, 1, 1, "img", 81)(56, AccountGroupsPageComponent_Conditional_98_Conditional_56_Template, 1, 1);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(57, "h3");
    \u0275\u0275text(58);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(59, "p");
    \u0275\u0275text(60);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(61, "div", 127)(62, "span");
    \u0275\u0275text(63);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(64, "span");
    \u0275\u0275text(65);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(66, "div", 128)(67, "label")(68, "input", 129);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_98_Template_input_ngModelChange_68_listener($event) {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.requireAdminApproval, $event) || (ctx_r1.requireAdminApproval = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275text(69, " Admin approval");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(70, "label")(71, "input", 130);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_98_Template_input_ngModelChange_71_listener($event) {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.muteByDefault, $event) || (ctx_r1.muteByDefault = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275text(72, " Mute by default");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(73, "label");
    \u0275\u0275text(74, "Who can send messages");
    \u0275\u0275elementStart(75, "select", 131);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_98_Template_select_ngModelChange_75_listener($event) {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.messagePermission, $event) || (ctx_r1.messagePermission = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(76, "option", 132);
    \u0275\u0275text(77, "All members");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(78, "option", 133);
    \u0275\u0275text(79, "Only admins");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(80, "div", 134)(81, "h4");
    \u0275\u0275text(82, "Group Admins");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(83, "p")(84, "strong");
    \u0275\u0275text(85, "You");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(86, "span", 135);
    \u0275\u0275text(87, "Admin");
    \u0275\u0275elementEnd()();
    \u0275\u0275conditionalCreate(88, AccountGroupsPageComponent_Conditional_98_Conditional_88_Template, 2, 0);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(89, "button", 136);
    \u0275\u0275text(90);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(91, "button", 137);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_98_Template_button_click_91_listener() {
      \u0275\u0275restoreView(_r15);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.resetCreateForm());
    });
    \u0275\u0275text(92, "Cancel");
    \u0275\u0275elementEnd()()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(15);
    \u0275\u0275styleProp("background", ctx_r1.groupColor);
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.groupPhotoDataUrl ? 16 : 17);
    \u0275\u0275advance(7);
    \u0275\u0275conditional(ctx_r1.groupPhotoDataUrl ? 23 : -1);
    \u0275\u0275advance(5);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.newGroupName);
    \u0275\u0275control();
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.privacy);
    \u0275\u0275control();
    \u0275\u0275advance(8);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.newGroupAbout);
    \u0275\u0275control();
    \u0275\u0275advance(9);
    \u0275\u0275textInterpolate1("", ctx_r1.selectedMemberIds.size, " selected");
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.memberSearch);
    \u0275\u0275control();
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.memberSearch.trim() ? 51 : 52);
    \u0275\u0275advance(3);
    \u0275\u0275styleProp("background", ctx_r1.groupColor);
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.groupPhotoDataUrl ? 55 : 56);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r1.newGroupName.trim() || "New Group");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.newGroupAbout.trim() || "Add an about message so members know why this group exists.");
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate1("", ctx_r1.selectedMemberIds.size, " members");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("", ctx_r1.selectedAdminIds.size || 1, " admins");
    \u0275\u0275advance(3);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.requireAdminApproval);
    \u0275\u0275control();
    \u0275\u0275advance(3);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.muteByDefault);
    \u0275\u0275control();
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.messagePermission);
    \u0275\u0275control();
    \u0275\u0275advance(13);
    \u0275\u0275conditional(ctx_r1.selectedMembers.length > 0 ? 88 : -1);
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.savingGroup || !ctx_r1.newGroupName.trim());
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.savingGroup ? "Creating..." : "Create Group", " ");
  }
}
function AccountGroupsPageComponent_Conditional_99_Conditional_17_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 81);
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275property("src", ctx_r1.manageGroupPhotoDataUrl, \u0275\u0275sanitizeUrl);
  }
}
function AccountGroupsPageComponent_Conditional_99_Conditional_18_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.initialsFromName(ctx_r1.manageGroupName || ctx_r1.managedGroup.name));
  }
}
function AccountGroupsPageComponent_Conditional_99_For_62_Template(rf, ctx) {
  if (rf & 1) {
    const _r24 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "label", 140)(1, "input", 141);
    \u0275\u0275listener("change", function AccountGroupsPageComponent_Conditional_99_For_62_Template_input_change_1_listener() {
      const emp_r25 = \u0275\u0275restoreView(_r24).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.toggleManageMember(emp_r25.empId));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(2, "span", 142);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 143)(5, "strong");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "small");
    \u0275\u0275text(8);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "span", 135);
    \u0275\u0275text(10, "Add");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const emp_r25 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275classProp("selected", ctx_r1.isManageMemberSelected(emp_r25.empId));
    \u0275\u0275advance();
    \u0275\u0275property("checked", ctx_r1.isManageMemberSelected(emp_r25.empId));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.initials(emp_r25));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2("", emp_r25.firstName, " ", emp_r25.lastName ?? "");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(emp_r25.primaryEmail);
  }
}
function AccountGroupsPageComponent_Conditional_99_Conditional_63_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 67);
    \u0275\u0275text(1, "No available employees found.");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_99_For_71_Template(rf, ctx) {
  if (rf & 1) {
    const _r26 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 161)(1, "span", 142);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span", 143)(4, "strong");
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "small");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "label", 162)(9, "input", 141);
    \u0275\u0275listener("change", function AccountGroupsPageComponent_Conditional_99_For_71_Template_input_change_9_listener() {
      const emp_r27 = \u0275\u0275restoreView(_r26).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.toggleManagedAdmin(emp_r27.empId));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275text(10, " Admin ");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "button", 163);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_99_For_71_Template_button_click_11_listener() {
      const emp_r27 = \u0275\u0275restoreView(_r26).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.removeManagedMember(emp_r27));
    });
    \u0275\u0275text(12);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const emp_r27 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.initials(emp_r27));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2("", emp_r27.firstName, " ", emp_r27.lastName ?? "");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(emp_r27.primaryEmail);
    \u0275\u0275advance(2);
    \u0275\u0275property("checked", ctx_r1.isManagedAdmin(emp_r27.empId));
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.deletingMemberId === emp_r27.empId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.deletingMemberId === emp_r27.empId ? "Removing..." : "Delete", " ");
  }
}
function AccountGroupsPageComponent_Conditional_99_Conditional_72_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 67);
    \u0275\u0275text(1, "No members found.");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_99_Template(rf, ctx) {
  if (rf & 1) {
    const _r22 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "section", 46)(1, "div", 144)(2, "div")(3, "h3");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "p");
    \u0275\u0275text(6, "Update group image, name, members, and visibility.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "button", 145);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_99_Template_button_click_7_listener() {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.closeManageGroup());
    });
    \u0275\u0275elementStart(8, "span", 9);
    \u0275\u0275text(9, "close");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(10, "div", 146)(11, "div", 147)(12, "h4");
    \u0275\u0275text(13, "Group Details");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "input", 111, 1);
    \u0275\u0275listener("change", function AccountGroupsPageComponent_Conditional_99_Template_input_change_14_listener($event) {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.onManageGroupPhotoSelected($event));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "button", 148);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_99_Template_button_click_16_listener() {
      \u0275\u0275restoreView(_r22);
      const managePhotoInput_r23 = \u0275\u0275reference(15);
      return \u0275\u0275resetView(managePhotoInput_r23.click());
    });
    \u0275\u0275conditionalCreate(17, AccountGroupsPageComponent_Conditional_99_Conditional_17_Template, 1, 1, "img", 81)(18, AccountGroupsPageComponent_Conditional_99_Conditional_18_Template, 2, 1, "span");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "div", 149)(20, "button", 43);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_99_Template_button_click_20_listener() {
      \u0275\u0275restoreView(_r22);
      const managePhotoInput_r23 = \u0275\u0275reference(15);
      return \u0275\u0275resetView(managePhotoInput_r23.click());
    });
    \u0275\u0275text(21, "Add / Update Image");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(22, "button", 43);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_99_Template_button_click_22_listener() {
      \u0275\u0275restoreView(_r22);
      const managePhotoInput_r23 = \u0275\u0275reference(15);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.clearManageGroupPhoto(managePhotoInput_r23));
    });
    \u0275\u0275text(23, "Delete Image");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(24, "label")(25, "span");
    \u0275\u0275text(26, "Group Name");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(27, "input", 150);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_99_Template_input_ngModelChange_27_listener($event) {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.manageGroupName, $event) || (ctx_r1.manageGroupName = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(28, "label")(29, "span");
    \u0275\u0275text(30, "About");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(31, "textarea", 151);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_99_Template_textarea_ngModelChange_31_listener($event) {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.manageGroupAbout, $event) || (ctx_r1.manageGroupAbout = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(32, "div", 147)(33, "div", 152)(34, "button", 43);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_99_Template_button_click_34_listener() {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.managePrivacy = "open");
    });
    \u0275\u0275text(35, "Public");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(36, "button", 43);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_99_Template_button_click_36_listener() {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.managePrivacy = "closed");
    });
    \u0275\u0275text(37, "Private");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(38, "label", 153)(39, "input", 154);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_99_Template_input_ngModelChange_39_listener($event) {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.manageRequireAdminApproval, $event) || (ctx_r1.manageRequireAdminApproval = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementStart(40, "span");
    \u0275\u0275text(41, "Require admin approval");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(42, "label", 153)(43, "input", 155);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_99_Template_input_ngModelChange_43_listener($event) {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.manageMuteByDefault, $event) || (ctx_r1.manageMuteByDefault = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementStart(44, "span");
    \u0275\u0275text(45, "Mute new members by default");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(46, "label", 153)(47, "span");
    \u0275\u0275text(48, "Who can send messages");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(49, "select", 156);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_99_Template_select_ngModelChange_49_listener($event) {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.manageMessagePermission, $event) || (ctx_r1.manageMessagePermission = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(50, "option", 132);
    \u0275\u0275text(51, "All members");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(52, "option", 133);
    \u0275\u0275text(53, "Only admins");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(54, "button", 157);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_99_Template_button_click_54_listener() {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.saveManagedGroup());
    });
    \u0275\u0275text(55);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(56, "div", 158)(57, "h4");
    \u0275\u0275text(58, "Add Group Members");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(59, "input", 159);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Conditional_99_Template_input_ngModelChange_59_listener($event) {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.manageMemberSearch, $event) || (ctx_r1.manageMemberSearch = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementStart(60, "div", 160);
    \u0275\u0275repeaterCreate(61, AccountGroupsPageComponent_Conditional_99_For_62_Template, 11, 7, "label", 139, _forTrack2);
    \u0275\u0275conditionalCreate(63, AccountGroupsPageComponent_Conditional_99_Conditional_63_Template, 2, 0, "p", 67);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(64, "button", 157);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_99_Template_button_click_64_listener() {
      \u0275\u0275restoreView(_r22);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.addManagedMembers());
    });
    \u0275\u0275text(65);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(66, "div", 158)(67, "h4");
    \u0275\u0275text(68, "Current Members");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(69, "div", 160);
    \u0275\u0275repeaterCreate(70, AccountGroupsPageComponent_Conditional_99_For_71_Template, 13, 7, "div", 161, _forTrack2);
    \u0275\u0275conditionalCreate(72, AccountGroupsPageComponent_Conditional_99_Conditional_72_Template, 2, 0, "p", 67);
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("Manage ", ctx_r1.managedGroup.name);
    \u0275\u0275advance(12);
    \u0275\u0275styleProp("background", ctx_r1.managedGroup.color || ctx_r1.groupFallbackColor(ctx_r1.managedGroup.groupId));
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.manageGroupPhotoDataUrl ? 17 : 18);
    \u0275\u0275advance(10);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.manageGroupName);
    \u0275\u0275control();
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.manageGroupAbout);
    \u0275\u0275control();
    \u0275\u0275advance(3);
    \u0275\u0275classProp("active", ctx_r1.managePrivacy === "open");
    \u0275\u0275advance(2);
    \u0275\u0275classProp("active", ctx_r1.managePrivacy === "closed");
    \u0275\u0275advance(3);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.manageRequireAdminApproval);
    \u0275\u0275control();
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.manageMuteByDefault);
    \u0275\u0275control();
    \u0275\u0275advance(6);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.manageMessagePermission);
    \u0275\u0275control();
    \u0275\u0275advance(5);
    \u0275\u0275property("disabled", ctx_r1.savingManagedGroup);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.savingManagedGroup ? "Saving..." : "Save Group", " ");
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.manageMemberSearch);
    \u0275\u0275control();
    \u0275\u0275advance(2);
    \u0275\u0275repeater(ctx_r1.manageFilteredMembers);
    \u0275\u0275advance(2);
    \u0275\u0275conditional(ctx_r1.manageMemberSearch && ctx_r1.manageFilteredMembers.length === 0 ? 63 : -1);
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.addingManagedMembers || ctx_r1.manageAddMemberIds.size === 0);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.addingManagedMembers ? "Sending..." : "Send Invite Requests", " ");
    \u0275\u0275advance(5);
    \u0275\u0275repeater(ctx_r1.managedMembers);
    \u0275\u0275advance(2);
    \u0275\u0275conditional(ctx_r1.managedMembers.length === 0 ? 72 : -1);
  }
}
function AccountGroupsPageComponent_Conditional_101_For_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "article", 164);
    \u0275\u0275element(1, "span", 165)(2, "span", 166)(3, "span", 167)(4, "span", 168)(5, "span", 169)(6, "span", 169);
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_101_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275repeaterCreate(0, AccountGroupsPageComponent_Conditional_101_For_1_Template, 7, 0, "article", 164, \u0275\u0275repeaterTrackByIdentity);
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275repeater(ctx_r1.loadingCards);
  }
}
function AccountGroupsPageComponent_For_103_Conditional_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "span", 176);
  }
  if (rf & 2) {
    const group_r29 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275styleProp("background-image", "url(" + group_r29.groupPhotoDataUrl + ")");
  }
}
function AccountGroupsPageComponent_For_103_Conditional_3_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 177);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const group_r29 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275styleProp("background", group_r29.color || ctx_r1.groupFallbackColor(group_r29.groupId));
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.initialsFromName(group_r29.name), " ");
  }
}
function AccountGroupsPageComponent_For_103_Template(rf, ctx) {
  if (rf & 1) {
    const _r28 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 48)(1, "div", 170);
    \u0275\u0275conditionalCreate(2, AccountGroupsPageComponent_For_103_Conditional_2_Template, 1, 2, "span", 171)(3, AccountGroupsPageComponent_For_103_Conditional_3_Template, 2, 3, "span", 172);
    \u0275\u0275elementStart(4, "span", 173);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "h3");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "div", 174)(9, "span");
    \u0275\u0275text(10);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "span");
    \u0275\u0275text(12);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(13, "div", 175)(14, "button", 43);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_For_103_Template_button_click_14_listener($event) {
      return $event.stopPropagation();
    });
    \u0275\u0275text(15, "Details");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "button", 43);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_For_103_Template_button_click_16_listener($event) {
      const group_r29 = \u0275\u0275restoreView(_r28).$implicit;
      const ctx_r1 = \u0275\u0275nextContext();
      $event.stopPropagation();
      return \u0275\u0275resetView(ctx_r1.switchToGroupAccount(group_r29));
    });
    \u0275\u0275text(17, "Switch");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const group_r29 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275property("routerLink", \u0275\u0275pureFunction0(13, _c0))("queryParams", \u0275\u0275pureFunction1(14, _c1, group_r29.groupId));
    \u0275\u0275attribute("aria-label", "Open chat for " + group_r29.name);
    \u0275\u0275advance(2);
    \u0275\u0275conditional(group_r29.groupPhotoDataUrl ? 2 : 3);
    \u0275\u0275advance(2);
    \u0275\u0275classProp("idle", ctx_r1.groupStatusLabel(group_r29) === "Idle")("away", ctx_r1.groupStatusLabel(group_r29) === "Away");
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.groupStatusLabel(group_r29));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(group_r29.name);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2("\u265F ", group_r29.employeeCount, " ", group_r29.employeeCount === 1 ? "Member" : "Members");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("\u25F7 ", ctx_r1.groupLastUsedLabel(group_r29));
  }
}
function AccountGroupsPageComponent_Conditional_104_Conditional_5_Template(rf, ctx) {
  if (rf & 1) {
    const _r30 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 179);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_104_Conditional_5_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r30);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.openCreatePanel());
    });
    \u0275\u0275text(1, "Create Group");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_104_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 49)(1, "h3");
    \u0275\u0275text(2, "No groups found");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "p");
    \u0275\u0275text(4, "Create a group to see it here.");
    \u0275\u0275elementEnd();
    \u0275\u0275conditionalCreate(5, AccountGroupsPageComponent_Conditional_104_Conditional_5_Template, 2, 0, "button", 178);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(5);
    \u0275\u0275conditional(ctx_r1.canManageGroups ? 5 : -1);
  }
}
function AccountGroupsPageComponent_Conditional_114_For_2_Template(rf, ctx) {
  if (rf & 1) {
    const _r31 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 53)(1, "span", 180);
    \u0275\u0275text(2);
    \u0275\u0275element(3, "i");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "div", 181)(5, "div", 182)(6, "h3");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "small");
    \u0275\u0275text(9);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "p");
    \u0275\u0275text(11, "Wants to connect with you and start a private PristaTech chat.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(12, "div", 183)(13, "button", 184);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_114_For_2_Template_button_click_13_listener() {
      const request_r32 = \u0275\u0275restoreView(_r31).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.declineConnectionRequest(request_r32));
    });
    \u0275\u0275text(14, "Decline");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "button", 185);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_114_For_2_Template_button_click_15_listener() {
      const request_r32 = \u0275\u0275restoreView(_r31).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.acceptConnectionRequest(request_r32));
    });
    \u0275\u0275text(16);
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const request_r32 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.initialsFromName(request_r32.requesterName));
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(request_r32.requesterName);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(request_r32.requesterEmail);
    \u0275\u0275advance(4);
    \u0275\u0275property("disabled", ctx_r1.respondingConnectionRequestId === request_r32.id);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.respondingConnectionRequestId === request_r32.id);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.respondingConnectionRequestId === request_r32.id ? "Approving..." : "Approve");
  }
}
function AccountGroupsPageComponent_Conditional_114_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 52);
    \u0275\u0275repeaterCreate(1, AccountGroupsPageComponent_Conditional_114_For_2_Template, 17, 6, "article", 53, _forTrack3);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275repeater(ctx_r1.pendingConnectionRequests);
  }
}
function AccountGroupsPageComponent_For_117_Template(rf, ctx) {
  if (rf & 1) {
    const _r33 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 53)(1, "span", 180);
    \u0275\u0275text(2);
    \u0275\u0275element(3, "i");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "div", 181)(5, "div", 182)(6, "h3");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "small");
    \u0275\u0275text(9, "Group invitation");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "p")(11, "span", 5);
    \u0275\u0275text(12, "\u201D");
    \u0275\u0275elementEnd();
    \u0275\u0275text(13);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(14, "div", 183)(15, "button", 184);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_For_117_Template_button_click_15_listener() {
      const invite_r34 = \u0275\u0275restoreView(_r33).$implicit;
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.deleteInvite(invite_r34));
    });
    \u0275\u0275text(16);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "button", 185);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_For_117_Template_button_click_17_listener() {
      const invite_r34 = \u0275\u0275restoreView(_r33).$implicit;
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.acceptInvite(invite_r34));
    });
    \u0275\u0275text(18);
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const invite_r34 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275styleProp("background", ctx_r1.groupFallbackColor(invite_r34.groupId));
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.initialsFromName(invite_r34.groupName), " ");
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(invite_r34.groupName);
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate2("\u201C", invite_r34.invitedBy || "Business admin", " invited you to join ", invite_r34.groupName, ". Connect with the team and take part in group conversations.\u201D");
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.acceptingInviteId === invite_r34.userInviteId || ctx_r1.deletingInviteId === invite_r34.userInviteId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.deletingInviteId === invite_r34.userInviteId ? "Declining..." : "Decline", " ");
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r1.acceptingInviteId === invite_r34.userInviteId || ctx_r1.deletingInviteId === invite_r34.userInviteId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.acceptingInviteId === invite_r34.userInviteId ? "Approving..." : "Approve", " ");
  }
}
function AccountGroupsPageComponent_Conditional_118_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 54)(1, "h3");
    \u0275\u0275text(2, "No group invite requests");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "p");
    \u0275\u0275text(4, "Requests from group admins will appear here.");
    \u0275\u0275elementEnd()();
  }
}
function AccountGroupsPageComponent_Conditional_119_Template(rf, ctx) {
  if (rf & 1) {
    const _r35 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 186);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_119_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r35);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.invitesExpanded = !ctx_r1.invitesExpanded);
    });
    \u0275\u0275text(1);
    \u0275\u0275elementStart(2, "span", 5);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1(" ", ctx_r1.invitesExpanded ? "Show fewer requests" : "View " + (ctx_r1.pendingGroupInvites.length - ctx_r1.invitePreviewLimit) + " more requests", " ");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.invitesExpanded ? "\u2303" : "\u2304");
  }
}
function AccountGroupsPageComponent_Conditional_120_Conditional_23_For_2_Template(rf, ctx) {
  if (rf & 1) {
    const _r37 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 198)(1, "span", 199);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div")(4, "strong");
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "p");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "div", 200)(9, "button", 102);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_120_Conditional_23_For_2_Template_button_click_9_listener() {
      const invite_r38 = \u0275\u0275restoreView(_r37).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.deleteInvite(invite_r38));
    });
    \u0275\u0275text(10, "Decline");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "button", 102);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_120_Conditional_23_For_2_Template_button_click_11_listener() {
      const invite_r38 = \u0275\u0275restoreView(_r37).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r1.acceptInvite(invite_r38));
    });
    \u0275\u0275text(12);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const invite_r38 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275styleProp("background", ctx_r1.groupFallbackColor(invite_r38.groupId));
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.initialsFromName(invite_r38.groupName));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(invite_r38.groupName);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("", invite_r38.invitedBy || "Business admin", " invited you to join this group.");
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.deletingInviteId === invite_r38.userInviteId);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r1.acceptingInviteId === invite_r38.userInviteId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.acceptingInviteId === invite_r38.userInviteId ? "Joining..." : "Approve");
  }
}
function AccountGroupsPageComponent_Conditional_120_Conditional_23_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 193);
    \u0275\u0275repeaterCreate(1, AccountGroupsPageComponent_Conditional_120_Conditional_23_For_2_Template, 13, 8, "article", 198, _forTrack1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275repeater(ctx_r1.pendingGroupInvites);
  }
}
function AccountGroupsPageComponent_Conditional_120_Conditional_24_Template(rf, ctx) {
  if (rf & 1) {
    const _r39 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 194)(1, "div", 201);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(2, "svg", 17);
    \u0275\u0275element(3, "rect", 202)(4, "path", 203);
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(5, "h3");
    \u0275\u0275text(6, "No group invite requests");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "p");
    \u0275\u0275text(8, "Requests from group admins will");
    \u0275\u0275element(9, "br", 204);
    \u0275\u0275text(10, " appear here.");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "button", 205);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_120_Conditional_24_Template_button_click_11_listener() {
      \u0275\u0275restoreView(_r39);
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.showMenu("groups"));
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(12, "svg", 206);
    \u0275\u0275element(13, "circle", 207)(14, "path", 208);
    \u0275\u0275elementEnd();
    \u0275\u0275text(15, "Discover Groups");
    \u0275\u0275elementEnd()();
  }
}
function AccountGroupsPageComponent_Conditional_120_Template(rf, ctx) {
  if (rf & 1) {
    const _r36 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "section", 56)(1, "p", 187)(2, "a", 188);
    \u0275\u0275text(3, "Account");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 5);
    \u0275\u0275text(5, "\u203A");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "strong");
    \u0275\u0275text(7, "Group Invites");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "nav", 189)(9, "button", 43);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_120_Template_button_click_9_listener() {
      \u0275\u0275restoreView(_r36);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.showMenu("groups"));
    });
    \u0275\u0275text(10, "Groups");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "button", 43);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_Conditional_120_Template_button_click_11_listener() {
      \u0275\u0275restoreView(_r36);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.showMenu("invites"));
    });
    \u0275\u0275text(12, "Group Invites");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(13, "header", 190)(14, "h2", 191);
    \u0275\u0275text(15, "Group Invited");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(16, "p");
    \u0275\u0275text(17, "Review and respond to your group invitations.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(18, "div", 192)(19, "h3");
    \u0275\u0275text(20, "Group Invite Requests");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "span");
    \u0275\u0275text(22);
    \u0275\u0275elementEnd()();
    \u0275\u0275conditionalCreate(23, AccountGroupsPageComponent_Conditional_120_Conditional_23_Template, 3, 0, "div", 193)(24, AccountGroupsPageComponent_Conditional_120_Conditional_24_Template, 16, 0, "div", 194);
    \u0275\u0275elementStart(25, "aside", 195)(26, "div", 196)(27, "span", 5);
    \u0275\u0275text(28, "i");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(29, "h3");
    \u0275\u0275text(30, "Need Help?");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(31, "p");
    \u0275\u0275text(32, "If you were expecting a request that isn't appearing, please contact your departmental administrator or verify your invite link.");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(33, "a", 197);
    \u0275\u0275text(34, "Contact Support ");
    \u0275\u0275elementStart(35, "span", 5);
    \u0275\u0275text(36, "\u2192");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(11);
    \u0275\u0275classProp("active", ctx_r1.activeMenu === "invites");
    \u0275\u0275advance(11);
    \u0275\u0275textInterpolate1("", ctx_r1.pendingGroupInvites.length, " PENDING");
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.pendingGroupInvites.length > 0 ? 23 : 24);
  }
}
function AccountGroupsPageComponent_For_164_Conditional_6_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 210);
    \u0275\u0275text(1, "Joined");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_For_164_Conditional_7_Template(rf, ctx) {
  if (rf & 1) {
    const _r40 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 102);
    \u0275\u0275listener("click", function AccountGroupsPageComponent_For_164_Conditional_7_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r40);
      const invite_r41 = \u0275\u0275nextContext().$implicit;
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.acceptInvite(invite_r41));
    });
    \u0275\u0275text(1, "Join Group");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const invite_r41 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275property("disabled", ctx_r1.acceptingInviteId === invite_r41.userInviteId);
  }
}
function AccountGroupsPageComponent_For_164_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "article", 209)(1, "div")(2, "h4");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "p");
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275conditionalCreate(6, AccountGroupsPageComponent_For_164_Conditional_6_Template, 2, 0, "span", 210)(7, AccountGroupsPageComponent_For_164_Conditional_7_Template, 2, 1, "button", 211);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const invite_r41 = ctx.$implicit;
    \u0275\u0275classProp("accepted", invite_r41.isAccepted);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(invite_r41.groupName);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("Invited by ", invite_r41.invitedBy || "Business admin");
    \u0275\u0275advance();
    \u0275\u0275conditional(invite_r41.isAccepted ? 6 : 7);
  }
}
function AccountGroupsPageComponent_Conditional_165_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 67);
    \u0275\u0275text(1, "No group invites.");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_166_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 68);
    \u0275\u0275text(1, "Loading groups...");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupsPageComponent_Conditional_167_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 69);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.message);
  }
}
function AccountGroupsPageComponent_Conditional_168_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 70);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.error);
  }
}
var AccountGroupsPageComponent = class _AccountGroupsPageComponent {
  api = inject(ApiService);
  auth = inject(AuthService);
  accountContext = inject(AccountContextService);
  confirm = inject(ConfirmDialogService);
  route = inject(ActivatedRoute);
  router = inject(Router);
  notifications = inject(NotificationsService);
  lastInviteRefreshVersion = 0;
  maxGroupMembers = 30;
  groupColors = ["#0d9488", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#0f172a"];
  cardColors = ["#1555d7", "#7bc8f4", "#0f766e", "#dce6ff", "#bfdbfe", "#99f6e4"];
  loadingCards = [1, 2, 3];
  sidebarOpen = false;
  sidebarCollapsed = false;
  showAccountWorkspace = false;
  allGroupsExpanded = true;
  activeMenu = "groups";
  invitePreviewLimit = 4;
  invitesExpanded = false;
  groups = [];
  employees = [];
  invites = [];
  connectionRequests = [];
  respondingConnectionRequestId = 0;
  hasGroupLicensePlans = false;
  adminEmails = /* @__PURE__ */ new Set();
  groupSearch = "";
  groupStatusFilter = "all";
  employeeSearch = "";
  memberSearch = "";
  employeePickerOpen = false;
  selectedEmployee = null;
  createPanelOpen = false;
  newGroupName = "";
  newGroupAbout = "";
  privacy = "closed";
  requireAdminApproval = true;
  muteByDefault = false;
  messagePermission = "all-members";
  selectedMemberIds = /* @__PURE__ */ new Set();
  selectedAdminIds = /* @__PURE__ */ new Set();
  colorIndex = 0;
  groupPhotoDataUrl = "";
  loading = false;
  savingGroup = false;
  deletingGroupId = 0;
  deletingMemberId = 0;
  acceptingInviteId = 0;
  deletingInviteId = 0;
  managingGroupId = 0;
  manageGroupName = "";
  manageGroupAbout = "";
  managePrivacy = "closed";
  manageRequireAdminApproval = true;
  manageMuteByDefault = false;
  manageMessagePermission = "all-members";
  manageGroupPhotoDataUrl = "";
  manageMemberSearch = "";
  manageAddMemberIds = /* @__PURE__ */ new Set();
  manageAdminIds = /* @__PURE__ */ new Set();
  savingManagedGroup = false;
  addingManagedMembers = false;
  peopleLoaded = false;
  message = "";
  error = "";
  syncNotificationInviteActions = effect(
    () => {
      const version = this.notifications.groupInviteChangeVersion();
      if (version <= 0 || version === this.lastInviteRefreshVersion) {
        return;
      }
      this.lastInviteRefreshVersion = version;
      this.load(true);
    },
    ...ngDevMode ? [{ debugName: "syncNotificationInviteActions" }] : (
      /* istanbul ignore next */
      []
    )
  );
  get canManageGroups() {
    return this.auth.isAuthenticated();
  }
  get activeGroupAccounts() {
    return this.groups.filter((group) => group.isActive !== false);
  }
  get filteredGroups() {
    const q = this.groupSearch.trim().toLowerCase();
    return this.groups.filter((group) => !q || `${group.name} ${group.about ?? ""} ${group.privacy ?? ""}`.toLowerCase().includes(q)).filter((group) => {
      if (this.groupStatusFilter === "all")
        return true;
      const status = this.groupStatusLabel(group).toLowerCase().replace(" now", "");
      return status === this.groupStatusFilter;
    });
  }
  get pendingGroupInvites() {
    return this.invites.filter((invite) => !invite.isAccepted);
  }
  get pendingGroupInviteCount() {
    return this.pendingGroupInvites.length;
  }
  get visiblePendingGroupInvites() {
    return this.invitesExpanded ? this.pendingGroupInvites : this.pendingGroupInvites.slice(0, this.invitePreviewLimit);
  }
  get acceptedGroupInvites() {
    return this.invites.filter((invite) => invite.isAccepted);
  }
  groupStatusLabel(group) {
    const minutes = this.groupActivityAgeMinutes(group);
    if (minutes <= 5)
      return "Active Now";
    if (minutes <= 60)
      return "Idle";
    return "Away";
  }
  groupLastUsedLabel(group) {
    const minutes = this.groupActivityAgeMinutes(group);
    if (minutes < 1)
      return "Just now";
    if (minutes < 60)
      return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24)
      return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }
  groupActivityAgeMinutes(group) {
    if (!group.lastActivityAtUtc)
      return 0;
    const timestamp = new Date(group.lastActivityAtUtc).getTime();
    if (!Number.isFinite(timestamp))
      return 0;
    return Math.max(0, Math.floor((Date.now() - timestamp) / 6e4));
  }
  get groupColor() {
    return this.groupColors[this.colorIndex] ?? this.groupColors[0];
  }
  get groupInitials() {
    return this.initialsFromName(this.newGroupName || "New Group");
  }
  get selectedMembers() {
    return this.selectableEmployees.filter((emp) => this.selectedMemberIds.has(emp.empId));
  }
  get filteredMembers() {
    const q = this.memberSearch.trim().toLowerCase();
    if (!q)
      return [];
    return this.selectableEmployees.filter((x) => `${x.empCode} ${x.firstName} ${x.lastName ?? ""} ${x.primaryEmail}`.toLowerCase().includes(q)).slice(0, 20);
  }
  get filteredEmployeeOptions() {
    const q = this.employeeSearch.trim().toLowerCase();
    if (!q)
      return [];
    return this.selectableEmployees.filter((x) => `${x.empCode} ${x.firstName} ${x.lastName ?? ""} ${x.primaryEmail}`.toLowerCase().includes(q)).slice(0, 8);
  }
  get managedGroup() {
    return this.groups.find((group) => group.groupId === this.managingGroupId);
  }
  get managedMembers() {
    const ids = new Set((this.managedGroup?.memberEmployeeIds ?? []).map((id) => Number(id)));
    return this.employees.filter((emp) => ids.has(emp.empId));
  }
  get manageFilteredMembers() {
    const q = this.manageMemberSearch.trim().toLowerCase();
    if (!q)
      return [];
    const existingIds = new Set((this.managedGroup?.memberEmployeeIds ?? []).map((id) => Number(id)));
    const pendingIds = new Set((this.managedGroup?.pendingInviteEmployeeIds ?? []).map((id) => Number(id)));
    return this.selectableEmployees.filter((emp) => !existingIds.has(emp.empId)).filter((emp) => !pendingIds.has(emp.empId)).filter((emp) => `${emp.empCode} ${emp.firstName} ${emp.lastName ?? ""} ${emp.primaryEmail}`.toLowerCase().includes(q)).slice(0, 20);
  }
  ngOnInit() {
    try {
      this.sidebarCollapsed = localStorage.getItem("group-sidebar-collapsed") === "true";
    } catch {
      this.sidebarCollapsed = false;
    }
    this.route.queryParamMap.subscribe((params) => {
      this.showAccountWorkspace = params.get("from") === "account";
      this.activeMenu = params.get("view") === "invites" ? "invites" : "groups";
    });
    this.load();
  }
  openSidebar() {
    this.sidebarOpen = true;
  }
  openSidebarMenu() {
    if (typeof window !== "undefined" && window.innerWidth <= 700) {
      this.sidebarOpen = true;
      return;
    }
    this.sidebarCollapsed = false;
    this.storeSidebarState();
  }
  toggleWorkspaceSidebar() {
    if (typeof window !== "undefined" && window.innerWidth <= 700) {
      this.sidebarOpen = !this.sidebarOpen;
      return;
    }
    this.sidebarCollapsed ? this.openSidebarMenu() : this.hideSidebar();
  }
  hideSidebar() {
    if (typeof window !== "undefined" && window.innerWidth <= 700) {
      this.sidebarOpen = false;
      return;
    }
    this.sidebarCollapsed = true;
    this.storeSidebarState();
  }
  closeSidebar() {
    this.sidebarOpen = false;
  }
  storeSidebarState() {
    try {
      localStorage.setItem("group-sidebar-collapsed", String(this.sidebarCollapsed));
    } catch {
    }
  }
  toggleAllGroupsList(event) {
    event.stopPropagation();
    this.allGroupsExpanded = !this.allGroupsExpanded;
  }
  showMenu(menu) {
    this.activeMenu = menu;
    this.closeSidebar();
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { view: menu === "invites" ? "invites" : null },
      queryParamsHandling: "merge"
    });
  }
  load(forceRefresh = false) {
    this.loading = true;
    this.error = "";
    this.api.getGroups(forceRefresh).subscribe({
      next: (groups) => {
        this.groups = groups;
        this.accountContext.syncGroups(groups);
        this.loading = false;
      },
      error: () => {
        this.error = "Failed to load groups.";
        this.loading = false;
      }
    });
    this.api.getMyGroupInvites().pipe(catchError(() => of([]))).subscribe({
      next: (invites) => {
        this.invites = invites;
      }
    });
    this.api.getWorkspaceChatContactRequests().pipe(catchError(() => of([]))).subscribe({ next: (requests) => this.connectionRequests = requests });
    this.api.getAssignableSubscriptions().pipe(catchError(() => of([]))).subscribe({
      next: (subscriptions) => {
        this.hasGroupLicensePlans = subscriptions.some((sub) => this.isGroupLicensePlan(sub));
      }
    });
  }
  openCreatePanel() {
    this.createPanelOpen = true;
    this.message = "";
    this.error = "";
    this.ensurePeopleLoaded();
  }
  cycleGroupColor() {
    this.colorIndex = (this.colorIndex + 1) % this.groupColors.length;
  }
  onGroupPhotoSelected(event) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file)
      return;
    if (!file.type.startsWith("image/")) {
      this.error = "Select an image file for the group photo.";
      input.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.error = "Group photo cannot exceed 2 MB.";
      input.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.groupPhotoDataUrl = String(reader.result || "");
      this.error = "";
    };
    reader.readAsDataURL(file);
  }
  clearGroupPhoto(input) {
    this.groupPhotoDataUrl = "";
    if (input)
      input.value = "";
  }
  createGroup() {
    const name = this.newGroupName.trim();
    if (!name || this.savingGroup)
      return;
    if (this.selectedMemberIds.size >= this.maxGroupMembers) {
      this.error = `Group members cannot exceed ${this.maxGroupMembers}. Select up to ${this.maxGroupMembers - 1} employees because you are included automatically.`;
      return;
    }
    const memberEmployeeIds = this.selectedMembers.map((member) => member.empId);
    const adminEmployeeIds = [...this.selectedAdminIds].filter((empId) => this.selectedMemberIds.has(empId));
    this.savingGroup = true;
    this.message = "";
    this.error = "";
    this.api.createGroup({
      name,
      about: this.newGroupAbout.trim(),
      isActive: true,
      memberEmployeeIds,
      adminEmployeeIds,
      requireAdminApproval: this.requireAdminApproval,
      muteByDefault: this.muteByDefault,
      messagePermission: this.messagePermission,
      privacy: this.privacy,
      color: this.groupColor,
      groupPhotoDataUrl: this.groupPhotoDataUrl || null
    }).subscribe({
      next: (group) => {
        this.createPanelOpen = false;
        this.groups = [...this.groups, group].sort((a, b) => a.name.localeCompare(b.name));
        this.finishGroupCreation(group);
      },
      error: (err) => {
        this.savingGroup = false;
        this.error = this.formatApiError(err?.error) || "Failed to create group.";
      }
    });
  }
  sendInvite(group) {
    const email = this.selectedEmployee?.primaryEmail.trim() ?? "";
    if (!email)
      return;
    this.message = "";
    this.error = "";
    this.api.sendGroupInvite(group.groupId, email).subscribe({
      next: (invite) => {
        this.invites = [invite, ...this.invites];
        this.groups = this.groups.map((item) => item.groupId === group.groupId ? __spreadProps(__spreadValues({}, item), { pendingInvites: item.pendingInvites + 1 }) : item);
        this.message = `Invite sent to ${invite.email}.`;
      },
      error: (err) => {
        this.error = this.formatApiError(err?.error) || "Failed to send invite.";
      }
    });
  }
  acceptInvite(invite) {
    if (this.acceptingInviteId || this.deletingInviteId)
      return;
    this.acceptingInviteId = invite.userInviteId;
    this.message = "";
    this.error = "";
    this.api.acceptGroupInvite(invite.userInviteId).subscribe({
      next: (updated) => {
        this.invites = this.invites.map((item) => item.userInviteId === updated.userInviteId ? updated : item);
        this.acceptingInviteId = 0;
        this.message = `Joined ${updated.groupName}.`;
        this.notifications.refresh();
        this.load();
        void this.router.navigate(["/chat"], { queryParams: { groupId: updated.groupId } });
      },
      error: (err) => {
        this.acceptingInviteId = 0;
        this.error = this.formatApiError(err?.error) || "Failed to accept invite.";
      }
    });
  }
  deleteInvite(invite) {
    if (this.acceptingInviteId || this.deletingInviteId || invite.isAccepted)
      return;
    this.deletingInviteId = invite.userInviteId;
    this.message = "";
    this.error = "";
    this.api.deleteGroupInvite(invite.userInviteId).subscribe({
      next: () => {
        this.invites = this.invites.filter((item) => item.userInviteId !== invite.userInviteId);
        this.deletingInviteId = 0;
        this.message = `${invite.groupName} invite deleted.`;
        this.notifications.refresh();
        this.load();
      },
      error: (err) => {
        this.deletingInviteId = 0;
        this.error = this.formatApiError(err?.error) || "Failed to delete invite.";
      }
    });
  }
  deleteGroupFromCard(event, group) {
    event.preventDefault();
    event.stopPropagation();
    void this.deleteGroup(group);
  }
  openManageGroupFromCard(event, group) {
    event.preventDefault();
    event.stopPropagation();
    this.openManageGroup(group);
  }
  openManageGroup(group) {
    if (!group.canManageMembers)
      return;
    this.ensurePeopleLoaded();
    this.managingGroupId = group.groupId;
    this.manageGroupName = group.name;
    this.manageGroupAbout = group.about || "";
    this.managePrivacy = group.privacy === "open" ? "open" : "closed";
    this.manageRequireAdminApproval = group.requireAdminApproval;
    this.manageMuteByDefault = group.muteByDefault;
    this.manageMessagePermission = group.messagePermission;
    this.manageGroupPhotoDataUrl = group.groupPhotoDataUrl || "";
    this.manageMemberSearch = "";
    this.manageAddMemberIds = /* @__PURE__ */ new Set();
    this.manageAdminIds = new Set((group.adminEmployeeIds ?? []).map((id) => Number(id)));
    this.message = "";
    this.error = "";
  }
  closeManageGroup() {
    this.managingGroupId = 0;
    this.manageAddMemberIds = /* @__PURE__ */ new Set();
    this.manageMemberSearch = "";
  }
  onManageGroupPhotoSelected(event) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file)
      return;
    if (!file.type.startsWith("image/")) {
      this.error = "Select an image file for the group photo.";
      input.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.error = "Group photo cannot exceed 2 MB.";
      input.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.manageGroupPhotoDataUrl = String(reader.result || "");
      this.error = "";
    };
    reader.readAsDataURL(file);
  }
  clearManageGroupPhoto(input) {
    this.manageGroupPhotoDataUrl = "";
    if (input)
      input.value = "";
  }
  saveManagedGroup() {
    const group = this.managedGroup;
    const name = this.manageGroupName.trim();
    if (!group || !name || this.savingManagedGroup)
      return;
    this.savingManagedGroup = true;
    this.message = "";
    this.error = "";
    this.api.updateGroup(group.groupId, {
      name,
      about: this.manageGroupAbout.trim(),
      isActive: true,
      adminEmployeeIds: [...this.manageAdminIds],
      requireAdminApproval: this.manageRequireAdminApproval,
      muteByDefault: this.manageMuteByDefault,
      messagePermission: this.manageMessagePermission,
      privacy: this.managePrivacy,
      color: group.color,
      groupPhotoDataUrl: this.manageGroupPhotoDataUrl || null,
      parentOrganizationGroupId: group.parentOrganizationGroupId
    }).subscribe({
      next: (updated) => {
        this.upsertGroup(updated);
        this.openManageGroup(updated);
        this.savingManagedGroup = false;
        this.message = `${updated.name} updated.`;
      },
      error: (err) => {
        this.savingManagedGroup = false;
        this.error = this.formatApiError(err?.error) || "Failed to update group.";
      }
    });
  }
  addManagedMembers() {
    const group = this.managedGroup;
    if (!group || this.addingManagedMembers || this.manageAddMemberIds.size === 0)
      return;
    this.addingManagedMembers = true;
    this.message = "";
    this.error = "";
    const employees = this.employees.filter((employee) => this.manageAddMemberIds.has(employee.empId));
    if (employees.length === 0) {
      this.addingManagedMembers = false;
      this.error = "Select at least one employee to invite.";
      return;
    }
    forkJoin(employees.map((employee) => this.api.sendGroupInvite(group.groupId, employee.primaryEmail, employee.empId).pipe(catchError(() => of(null))))).subscribe({
      next: (results) => {
        const sentCount = results.filter(Boolean).length;
        this.manageAddMemberIds = /* @__PURE__ */ new Set();
        this.addingManagedMembers = false;
        this.refreshGroupsAfterInvites(group.groupId);
        this.message = sentCount > 0 ? `${sentCount} group invite request${sentCount === 1 ? "" : "s"} sent.` : "Unable to send invite requests.";
      },
      error: () => {
        this.addingManagedMembers = false;
        this.error = "Failed to send group invite requests.";
      }
    });
  }
  refreshGroupsAfterInvites(groupId) {
    this.api.getGroups(true).subscribe({
      next: (groups) => {
        this.groups = groups;
        const updated = groups.find((item) => item.groupId === groupId);
        if (updated) {
          this.openManageGroup(updated);
        }
      },
      error: () => void 0
    });
  }
  async removeManagedMember(employee) {
    const group = this.managedGroup;
    if (!group || this.deletingMemberId)
      return;
    const confirmed = await this.confirm.confirm({
      title: "Delete Member",
      message: `Remove ${employee.firstName} ${employee.lastName ?? ""} from ${group.name}?`,
      confirmText: "Delete",
      cancelText: "Cancel",
      destructive: true
    });
    if (!confirmed)
      return;
    this.deletingMemberId = employee.empId;
    this.message = "";
    this.error = "";
    this.api.deleteGroupMember(group.groupId, employee.empId).subscribe({
      next: (updated) => {
        this.upsertGroup(updated);
        this.openManageGroup(updated);
        this.deletingMemberId = 0;
        this.message = `${employee.firstName} removed from ${updated.name}.`;
      },
      error: (err) => {
        this.deletingMemberId = 0;
        this.error = this.formatApiError(err?.error) || "Failed to delete group member.";
      }
    });
  }
  async deleteGroup(group) {
    if (!group.canManageMembers || this.deletingGroupId)
      return;
    const confirmed = await this.confirm.confirm({
      title: "Delete Group",
      message: `Delete ${group.name}?`,
      confirmText: "Delete",
      cancelText: "Cancel",
      destructive: true
    });
    if (!confirmed)
      return;
    this.deletingGroupId = group.groupId;
    this.message = "";
    this.error = "";
    this.api.deleteGroup(group.groupId).subscribe({
      next: () => {
        this.groups = this.groups.filter((item) => item.groupId !== group.groupId);
        this.deletingGroupId = 0;
        this.message = `${group.name} deleted.`;
      },
      error: (err) => {
        this.deletingGroupId = 0;
        this.error = this.formatApiError(err?.error) || "Failed to delete group.";
      }
    });
  }
  selectEmployee(employee) {
    this.selectedEmployee = employee;
    this.employeeSearch = `${employee.firstName} ${employee.lastName ?? ""}`.trim() || employee.primaryEmail;
    this.employeePickerOpen = false;
  }
  clearSelectedEmployee() {
    this.selectedEmployee = null;
    this.employeeSearch = "";
    this.employeePickerOpen = false;
  }
  initials(emp) {
    const first = (emp.firstName || "").trim()[0] ?? "";
    const last = (emp.lastName || "").trim()[0] ?? "";
    return (first + last || emp.primaryEmail.trim()[0] || "?").toUpperCase();
  }
  initialsFromName(name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? "G";
    const second = parts.length > 1 ? parts[1]?.[0] : parts[0]?.[1];
    return `${first}${second ?? ""}`.toUpperCase();
  }
  groupFallbackColor(groupId) {
    return this.cardColors[Math.abs(Number(groupId) || 0) % this.cardColors.length] ?? this.cardColors[0];
  }
  activityLabel(group) {
    const minutes = Math.max(5, group.groupId * 7 % 55);
    if (group.pendingInvites > 0)
      return `${group.pendingInvites} pending invite${group.pendingInvites === 1 ? "" : "s"}`;
    return `Last active: ${minutes} mins ago`;
  }
  inviteAgeLabel(invite) {
    const created = Date.parse(invite.createdOn);
    if (!Number.isFinite(created))
      return "New request";
    const diffMs = Math.max(0, Date.now() - created);
    const minutes = Math.floor(diffMs / 6e4);
    if (minutes < 60)
      return minutes <= 1 ? "Just now" : `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24)
      return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7)
      return `${days}d`;
    const weeks = Math.floor(days / 7);
    return `${weeks}w`;
  }
  recentActivityName() {
    return this.filteredGroups[0]?.name || "Sarah Jenkins";
  }
  recentActivityText() {
    return this.filteredGroups[0] ? "group was updated" : "joined the Engineering group";
  }
  toggleMember(empId) {
    const nextMembers = new Set(this.selectedMemberIds);
    if (nextMembers.has(empId)) {
      nextMembers.delete(empId);
      this.selectedAdminIds.delete(empId);
    } else {
      if (nextMembers.size >= this.maxGroupMembers - 1) {
        this.error = `Group members cannot exceed ${this.maxGroupMembers}.`;
        return;
      }
      nextMembers.add(empId);
    }
    this.selectedMemberIds = nextMembers;
  }
  toggleAdmin(empId) {
    if (!this.selectedMemberIds.has(empId))
      return;
    const nextAdmins = new Set(this.selectedAdminIds);
    if (nextAdmins.has(empId)) {
      nextAdmins.delete(empId);
    } else {
      nextAdmins.add(empId);
    }
    this.selectedAdminIds = nextAdmins;
  }
  isMemberSelected(empId) {
    return this.selectedMemberIds.has(empId);
  }
  isGroupAdmin(empId) {
    return this.selectedAdminIds.has(empId);
  }
  toggleManageMember(empId) {
    const next = new Set(this.manageAddMemberIds);
    if (next.has(empId)) {
      next.delete(empId);
      this.manageAdminIds.delete(empId);
    } else {
      next.add(empId);
    }
    this.manageAddMemberIds = next;
  }
  isManageMemberSelected(empId) {
    return this.manageAddMemberIds.has(empId);
  }
  toggleManagedAdmin(empId) {
    const next = new Set(this.manageAdminIds);
    if (next.has(empId)) {
      next.delete(empId);
    } else {
      next.add(empId);
    }
    this.manageAdminIds = next;
  }
  isManagedAdmin(empId) {
    return this.manageAdminIds.has(empId);
  }
  resetCreateForm() {
    this.createPanelOpen = false;
    this.newGroupName = "";
    this.newGroupAbout = "";
    this.memberSearch = "";
    this.privacy = "closed";
    this.requireAdminApproval = true;
    this.muteByDefault = false;
    this.messagePermission = "all-members";
    this.selectedMemberIds = /* @__PURE__ */ new Set();
    this.selectedAdminIds = /* @__PURE__ */ new Set();
    this.colorIndex = 0;
    this.groupPhotoDataUrl = "";
  }
  userInitial() {
    const name = this.auth.currentUser().trim();
    return (name[0] || "U").toUpperCase();
  }
  userGroupTitle() {
    const name = this.auth.currentUser().trim() || "UserName";
    return `${name} Group`;
  }
  userProfileImage() {
    return this.auth.currentUserImage().trim();
  }
  get pendingConnectionRequests() {
    return this.connectionRequests.filter((item) => item.status === "pending");
  }
  acceptConnectionRequest(request) {
    if (this.respondingConnectionRequestId)
      return;
    this.respondingConnectionRequestId = request.id;
    this.api.acceptWorkspaceChatContactRequest(request.id).subscribe({ next: () => {
      this.connectionRequests = this.connectionRequests.filter((item) => item.id !== request.id);
      this.respondingConnectionRequestId = 0;
      this.message = `You are now connected with ${request.requesterName}.`;
      this.load(true);
    }, error: (err) => {
      this.respondingConnectionRequestId = 0;
      this.error = this.formatApiError(err?.error) || "Unable to approve this connection request.";
    } });
  }
  declineConnectionRequest(request) {
    if (this.respondingConnectionRequestId)
      return;
    this.respondingConnectionRequestId = request.id;
    this.api.declineWorkspaceChatContactRequest(request.id).subscribe({ next: () => {
      this.connectionRequests = this.connectionRequests.filter((item) => item.id !== request.id);
      this.respondingConnectionRequestId = 0;
    }, error: (err) => {
      this.respondingConnectionRequestId = 0;
      this.error = this.formatApiError(err?.error) || "Unable to decline this connection request.";
    } });
  }
  userAccountName() {
    return this.auth.currentUser().trim() || "User Account";
  }
  userAccountEmail() {
    return this.auth.currentUserEmail().trim() || "Personal account";
  }
  switchToUserAccount() {
    if (!this.accountContext.isGroupAccount())
      return;
    this.accountContext.clearGroup();
    this.message = "Switched to your user account.";
    this.error = "";
  }
  switchToGroupAccount(group) {
    if (this.accountContext.selectedGroupId() === group.groupId)
      return;
    this.accountContext.selectGroup(group);
    this.message = `Switched to ${group.name}.`;
    this.error = "";
  }
  get selectableEmployees() {
    const currentEmail = this.auth.currentUserEmail().trim().toLowerCase();
    return this.employees.filter((emp) => {
      const email = emp.primaryEmail.trim().toLowerCase();
      const fullName = `${emp.firstName} ${emp.lastName ?? ""}`.trim().toLowerCase();
      const looksLikeAdmin = this.adminEmails.has(email) || email.includes("admin@") || fullName.includes("admin");
      return !!email && email !== currentEmail && !looksLikeAdmin;
    });
  }
  removeHiddenSelectedMembers() {
    const allowedIds = new Set(this.selectableEmployees.map((emp) => emp.empId));
    this.selectedMemberIds = new Set([...this.selectedMemberIds].filter((empId) => allowedIds.has(empId)));
    this.selectedAdminIds = new Set([...this.selectedAdminIds].filter((empId) => allowedIds.has(empId)));
  }
  ensurePeopleLoaded() {
    if (this.peopleLoaded)
      return;
    this.peopleLoaded = true;
    forkJoin({
      employees: this.api.getEmployees().pipe(catchError(() => of([]))),
      users: this.api.getUsers().pipe(catchError(() => of([])))
    }).subscribe({
      next: (res) => {
        this.employees = res.employees;
        this.adminEmails = new Set(res.users.filter((user) => (user.roles ?? []).some((role) => role.toLowerCase() === "admin")).map((user) => user.email.trim().toLowerCase()).filter(Boolean));
        this.removeHiddenSelectedMembers();
      }
    });
  }
  finishGroupCreation(group) {
    this.savingGroup = false;
    this.resetCreateForm();
    this.message = `${group.name} created with ${group.employeeCount} member${group.employeeCount === 1 ? "" : "s"}.`;
  }
  upsertGroup(group) {
    const exists = this.groups.some((item) => item.groupId === group.groupId);
    this.groups = (exists ? this.groups.map((item) => item.groupId === group.groupId ? group : item) : [...this.groups, group]).sort((a, b) => a.name.localeCompare(b.name));
  }
  formatApiError(error) {
    if (typeof error === "string")
      return error;
    if (error && typeof error === "object") {
      const message = error["message"];
      if (typeof message === "string")
        return message;
    }
    return "";
  }
  isGroupLicensePlan(sub) {
    if (sub.isActive === false || sub.isExpired)
      return false;
    const end = Date.parse(sub.expiredOn);
    const isActiveByDate = Number.isFinite(end) ? end > Date.now() : true;
    return isActiveByDate && Math.max(Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0)) > 1;
  }
  static \u0275fac = function AccountGroupsPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountGroupsPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountGroupsPageComponent, selectors: [["app-account-groups-page"]], decls: 169, vars: 59, consts: [["groupPhotoInput", ""], ["managePhotoInput", ""], [1, "sync-shell"], ["aria-label", "Group menu controls", 1, "group-workspace-breadcrumb"], ["type", "button", 1, "breadcrumb-sidebar-toggle", 3, "click"], ["aria-hidden", "true"], ["type", "button", "aria-label", "Close menu", 1, "sidebar-backdrop"], ["aria-label", "Group navigation", 1, "sync-sidebar"], ["type", "button", "aria-label", "Hide group menu", 1, "sidebar-close", 3, "click"], ["aria-hidden", "true", 1, "material-symbols-outlined"], [1, "hub-brand"], ["type", "button", "aria-label", "Hide group menu", "title", "Hide menu", 1, "sidebar-collapse-button", 3, "click"], [1, "clean-side-nav"], ["type", "button", "aria-label", "Create New Group", "title", "Create New Group", 1, "side-link"], ["type", "button", "aria-label", "All Groups", "title", "All Groups", 3, "active"], ["type", "button", "aria-label", "Group Invited", "title", "Group Invited", 3, "click"], ["aria-hidden", "true", 1, "rail-nav-icon"], ["viewBox", "0 0 24 24"], ["d", "M3 6h18v12H3zM3 7l9 7 9-7"], ["aria-label", "Pending group invite count", 1, "invite-count-badge"], [1, "side-nav"], ["type", "button", 1, "active", 3, "click"], ["type", "button"], [1, "side-footer"], ["type", "button", "aria-label", "Open group menu", "title", "Open menu", 1, "sidebar-open-button", 3, "click"], [1, "sync-main"], [1, "clean-title-row"], ["type", "button", "aria-label", "Open menu", 1, "menu-toggle", 3, "click"], [1, "clean-actions"], [1, "group-search"], ["width", "20", "height", "20", "viewBox", "0 0 24 24", "fill", "none", "stroke", "currentColor", "stroke-width", "2", "stroke-linecap", "round"], ["cx", "10.8", "cy", "10.8", "r", "6.4"], ["d", "m15.6 15.6 4.4 4.4"], ["type", "text", "name", "groupSearch", "placeholder", "Search groups...", 3, "ngModelChange", "ngModel"], ["type", "button", 1, "create-btn"], ["aria-label", "Group summary", 1, "group-summary-grid"], [1, "group-summary-card"], ["aria-labelledby", "switch-group-title", 1, "switch-group-section"], [1, "groups-section-heading"], [1, "sync-topbar"], [1, "overview-title-copy"], [1, "overview-head"], ["aria-label", "Group pages", 1, "mobile-group-tabs"], ["type", "button", 3, "click"], ["aria-label", "Pending group invites", 1, "invite-request-panel"], [1, "create-modal-backdrop"], ["aria-label", "Manage group", 1, "manage-panel"], ["aria-label", "Groups list", 1, "groups-grid"], ["tabindex", "0", 1, "group-card", "group-card-link", 3, "routerLink", "queryParams"], [1, "empty-state"], ["aria-label", "Group invites list", 1, "group-invite-phone"], [1, "invite-section-head"], [1, "phone-request-list"], [1, "phone-request-card"], [1, "phone-empty-state"], ["type", "button", 1, "view-more-invites"], ["aria-labelledby", "group-invited-title", 1, "invite-reference-page"], ["aria-label", "Group navigation", 1, "mobile-group-nav"], [1, "activity-section"], [1, "activity-head"], [1, "activity-grid"], [1, "activity-card"], ["aria-hidden", "true", 1, "activity-icon", "blue"], ["aria-hidden", "true", 1, "activity-icon", "green"], [1, "invites-panel"], [1, "invites-list"], [1, "invite-item", 3, "accepted"], [1, "empty-copy"], [1, "status"], [1, "status", "success"], [1, "status", "error"], ["type", "button", "aria-label", "Close menu", 1, "sidebar-backdrop", 3, "click"], ["type", "button", "aria-label", "Create New Group", "title", "Create New Group", 1, "side-link", 3, "click"], ["type", "button", "aria-label", "All Groups", "title", "All Groups", 3, "click"], ["d", "M16 20v-1.8a3.2 3.2 0 0 0-3.2-3.2H6.2A3.2 3.2 0 0 0 3 18.2V20M9.5 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM17 11a3 3 0 1 0 0-6M17 15c2.4 0 4 1.4 4 3.5V20"], ["type", "button", 1, "create-btn", 3, "click"], [1, "switch-group-heading"], ["id", "switch-group-title"], ["role", "list", "aria-label", "Available accounts", 1, "account-switch-list"], ["type", "button", 1, "account-switch-card", 3, "click"], ["aria-hidden", "true", 1, "account-switch-avatar", "user-avatar"], ["alt", "", 3, "src"], [1, "account-switch-copy"], [1, "current-account-badge"], [1, "switch-account-action"], ["type", "button", 1, "account-switch-card", 3, "selected"], ["aria-hidden", "true", 1, "account-switch-avatar"], [1, "groups-section-title"], [1, "filter-box"], ["name", "groupStatusFilter", "aria-label", "Filter groups by status", 3, "ngModelChange", "ngModel"], ["value", "all"], ["value", "active"], ["value", "idle"], ["value", "away"], [1, "overview-search"], ["type", "search", "name", "headerGroupSearch", "placeholder", "Search groups...", 3, "ngModelChange", "ngModel"], ["type", "button", 1, "overview-create-btn"], ["type", "button", 1, "overview-create-btn", 3, "click"], [1, "invite-request-list"], [1, "invite-request-card"], ["aria-hidden", "true", 1, "group-icon", "small"], [1, "invite-request-copy"], ["type", "button", 3, "click", "disabled"], [1, "create-modal-backdrop", 3, "click"], ["role", "dialog", "aria-modal", "true", "aria-labelledby", "create-group-modal-title", 1, "create-modal", 3, "click"], [1, "create-modal-head"], ["id", "create-group-modal-title"], ["type", "button", "aria-label", "Close create group popup", 1, "create-modal-close", 3, "click"], [1, "create-panel", 3, "ngSubmit"], [1, "create-main"], [1, "create-title"], ["type", "file", "accept", "image/*", "hidden", "", 3, "change"], ["type", "button", "aria-label", "Add group photo", 1, "group-photo", 3, "click"], ["type", "button", 1, "photo-remove"], [1, "form-grid"], ["type", "text", "name", "groupName", "placeholder", "e.g., Engineering Team", 3, "ngModelChange", "ngModel"], ["name", "privacy", 3, "ngModelChange", "ngModel"], ["value", "closed"], ["value", "open"], [1, "wide"], ["name", "groupAbout", "rows", "3", "placeholder", "What this group is for", 3, "ngModelChange", "ngModel"], [1, "member-zone"], [1, "member-head"], ["type", "text", "name", "memberSearch", "placeholder", "Search employees to add", 1, "member-search-input", 3, "ngModelChange", "ngModel"], [1, "member-list"], [1, "create-side"], [1, "preview-icon"], [1, "preview-pills"], [1, "settings-list"], ["type", "checkbox", "name", "requireAdminApproval", 3, "ngModelChange", "ngModel"], ["type", "checkbox", "name", "muteByDefault", 3, "ngModelChange", "ngModel"], ["name", "messagePermission", 3, "ngModelChange", "ngModel"], ["value", "all-members"], ["value", "admins-only"], [1, "admin-list"], [1, "role-pill"], ["type", "submit", 1, "save-btn", 3, "disabled"], ["type", "button", 1, "cancel-btn", 3, "click"], ["type", "button", 1, "photo-remove", 3, "click"], [1, "member-row", 3, "selected"], [1, "member-row"], ["type", "checkbox", 3, "change", "checked"], ["aria-hidden", "true", 1, "member-avatar"], [1, "member-copy"], [1, "manage-head"], ["type", "button", "aria-label", "Close group manager", 1, "panel-close-btn", 3, "click"], [1, "manage-grid"], [1, "manage-card"], ["type", "button", "aria-label", "Update group image", 1, "manage-photo", 3, "click"], [1, "manage-actions-row"], ["type", "text", "name", "manageGroupName", 3, "ngModelChange", "ngModel"], ["name", "manageGroupAbout", "rows", "3", 3, "ngModelChange", "ngModel"], ["aria-label", "Group visibility", 1, "segmented-control"], [1, "toggle-row"], ["type", "checkbox", "name", "manageApproval", 3, "ngModelChange", "ngModel"], ["type", "checkbox", "name", "manageMute", 3, "ngModelChange", "ngModel"], ["name", "manageMessagePermission", 3, "ngModelChange", "ngModel"], ["type", "button", 1, "save-btn", 3, "click", "disabled"], [1, "manage-card", "wide"], ["type", "text", "name", "manageMemberSearch", "placeholder", "Search employee name or email", 1, "member-search-input", 3, "ngModelChange", "ngModel"], [1, "member-list", "compact-list"], [1, "member-row", "selected"], [1, "inline-check"], ["type", "button", 1, "remove-member-btn", 3, "click", "disabled"], ["aria-hidden", "true", 1, "group-card", "skeleton-card"], [1, "skeleton-block", "icon"], [1, "skeleton-block", "title"], [1, "skeleton-block", "line"], [1, "skeleton-block", "line", "short"], [1, "skeleton-block", "action"], [1, "card-top"], ["aria-hidden", "true", 1, "group-card-photo", 3, "background-image"], ["aria-hidden", "true", 1, "group-icon", 3, "background"], [1, "activity-pill"], [1, "member-line"], [1, "mobile-card-actions"], ["aria-hidden", "true", 1, "group-card-photo"], ["aria-hidden", "true", 1, "group-icon"], ["type", "button", 1, "create-btn", "compact"], ["type", "button", 1, "create-btn", "compact", 3, "click"], ["aria-hidden", "true", 1, "phone-request-avatar"], [1, "phone-request-main"], [1, "phone-request-copy"], [1, "phone-request-actions"], ["type", "button", 1, "delete-request", 3, "click", "disabled"], ["type", "button", 1, "confirm-request", 3, "click", "disabled"], ["type", "button", 1, "view-more-invites", 3, "click"], [1, "invite-reference-breadcrumb"], ["routerLink", "/account"], ["aria-label", "Group pages", 1, "mobile-group-tabs", "invite-tabs"], [1, "invite-reference-heading"], ["id", "group-invited-title"], [1, "invite-reference-section-head"], [1, "invite-reference-list"], [1, "invite-reference-empty"], [1, "invite-reference-help"], [1, "help-title"], ["routerLink", "/contact"], [1, "invite-reference-request"], [1, "invite-reference-avatar"], [1, "invite-reference-actions"], ["aria-hidden", "true", 1, "invite-reference-envelope"], ["x", "3", "y", "5", "width", "18", "height", "14", "rx", "1"], ["d", "m4 7 8 6 8-6"], [1, "invite-mobile-break"], ["type", "button", 1, "discover-groups-button", 3, "click"], ["viewBox", "0 0 24 24", "aria-hidden", "true"], ["cx", "10.5", "cy", "10.5", "r", "5.5"], ["d", "m15 15 5 5"], [1, "invite-item"], [1, "badge"], ["type", "button", 3, "disabled"]], template: function AccountGroupsPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 2)(1, "nav", 3)(2, "button", 4);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_2_listener() {
        return ctx.toggleWorkspaceSidebar();
      });
      \u0275\u0275elementStart(3, "span", 5);
      \u0275\u0275text(4);
      \u0275\u0275elementEnd()()();
      \u0275\u0275conditionalCreate(5, AccountGroupsPageComponent_Conditional_5_Template, 1, 0, "button", 6);
      \u0275\u0275elementStart(6, "aside", 7)(7, "button", 8);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_7_listener() {
        return ctx.hideSidebar();
      });
      \u0275\u0275elementStart(8, "span", 9);
      \u0275\u0275text(9, "close");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(10, "div", 10)(11, "strong");
      \u0275\u0275text(12);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(13, "button", 11);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_13_listener() {
        return ctx.hideSidebar();
      });
      \u0275\u0275elementStart(14, "span", 9);
      \u0275\u0275text(15, "chevron_left");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(16, "nav", 12);
      \u0275\u0275conditionalCreate(17, AccountGroupsPageComponent_Conditional_17_Template, 4, 0, "button", 13)(18, AccountGroupsPageComponent_Conditional_18_Template, 5, 2, "button", 14);
      \u0275\u0275elementStart(19, "button", 15);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_19_listener() {
        return ctx.showMenu("invites");
      });
      \u0275\u0275elementStart(20, "span", 16);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(21, "svg", 17);
      \u0275\u0275element(22, "path", 18);
      \u0275\u0275elementEnd()();
      \u0275\u0275text(23, " Group Invited ");
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(24, "span", 19);
      \u0275\u0275text(25);
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(26, "nav", 20)(27, "button", 21);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_27_listener() {
        return ctx.showMenu("groups");
      });
      \u0275\u0275elementStart(28, "span", 5);
      \u0275\u0275text(29, "\u{1F465}");
      \u0275\u0275elementEnd();
      \u0275\u0275text(30, "All Groups");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(31, "button", 22)(32, "span", 5);
      \u0275\u0275text(33, "\u25A6");
      \u0275\u0275elementEnd();
      \u0275\u0275text(34, "Departments");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(35, "button", 22)(36, "span", 5);
      \u0275\u0275text(37, "\u21BA");
      \u0275\u0275elementEnd();
      \u0275\u0275text(38, "Recent Activity");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(39, "button", 22)(40, "span", 5);
      \u0275\u0275text(41, "\u25A4");
      \u0275\u0275elementEnd();
      \u0275\u0275text(42, "Directory");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(43, "div", 23)(44, "button", 22)(45, "span", 5);
      \u0275\u0275text(46, "\u25A3");
      \u0275\u0275elementEnd();
      \u0275\u0275text(47, "Archive");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(48, "button", 22)(49, "span", 5);
      \u0275\u0275text(50, "?");
      \u0275\u0275elementEnd();
      \u0275\u0275text(51, "Support");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(52, "button", 24);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_52_listener() {
        return ctx.openSidebarMenu();
      });
      \u0275\u0275elementStart(53, "span", 5);
      \u0275\u0275text(54, "\u2630");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(55, "main", 25)(56, "section", 26)(57, "button", 27);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_57_listener() {
        return ctx.openSidebar();
      });
      \u0275\u0275elementStart(58, "span", 5);
      \u0275\u0275text(59, "\u2630");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(60, "h1");
      \u0275\u0275text(61);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(62, "section", 28)(63, "div", 29)(64, "span", 5);
      \u0275\u0275namespaceSVG();
      \u0275\u0275elementStart(65, "svg", 30);
      \u0275\u0275element(66, "circle", 31)(67, "path", 32);
      \u0275\u0275elementEnd()();
      \u0275\u0275namespaceHTML();
      \u0275\u0275elementStart(68, "input", 33);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupsPageComponent_Template_input_ngModelChange_68_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.groupSearch, $event) || (ctx.groupSearch = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275conditionalCreate(69, AccountGroupsPageComponent_Conditional_69_Template, 4, 0, "button", 34);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(70, "section", 35)(71, "article", 36)(72, "small");
      \u0275\u0275text(73, "Total Groups");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(74, "strong");
      \u0275\u0275text(75);
      \u0275\u0275elementEnd()()();
      \u0275\u0275conditionalCreate(76, AccountGroupsPageComponent_Conditional_76_Template, 23, 8, "section", 37);
      \u0275\u0275conditionalCreate(77, AccountGroupsPageComponent_Conditional_77_Template, 17, 1, "div", 38);
      \u0275\u0275elementStart(78, "header", 39)(79, "div", 40)(80, "h1");
      \u0275\u0275text(81);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(82, "p");
      \u0275\u0275text(83);
      \u0275\u0275elementEnd()();
      \u0275\u0275conditionalCreate(84, AccountGroupsPageComponent_Conditional_84_Template, 5, 2);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(85, "section", 41)(86, "div")(87, "nav", 42)(88, "button", 43);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_88_listener() {
        return ctx.showMenu("groups");
      });
      \u0275\u0275text(89, "Groups");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(90, "button", 43);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_90_listener() {
        return ctx.showMenu("invites");
      });
      \u0275\u0275text(91, "Group Invites");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(92, "h2");
      \u0275\u0275text(93);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(94, "p");
      \u0275\u0275text(95, "Manage and synchronize teams across your organization.");
      \u0275\u0275elementEnd()();
      \u0275\u0275conditionalCreate(96, AccountGroupsPageComponent_Conditional_96_Template, 4, 0, "button", 34);
      \u0275\u0275elementEnd();
      \u0275\u0275conditionalCreate(97, AccountGroupsPageComponent_Conditional_97_Template, 9, 0, "section", 44);
      \u0275\u0275conditionalCreate(98, AccountGroupsPageComponent_Conditional_98_Template, 93, 23, "section", 45);
      \u0275\u0275conditionalCreate(99, AccountGroupsPageComponent_Conditional_99_Template, 73, 20, "section", 46);
      \u0275\u0275elementStart(100, "section", 47);
      \u0275\u0275conditionalCreate(101, AccountGroupsPageComponent_Conditional_101_Template, 2, 0);
      \u0275\u0275repeaterCreate(102, AccountGroupsPageComponent_For_103_Template, 18, 16, "article", 48, _forTrack0);
      \u0275\u0275conditionalCreate(104, AccountGroupsPageComponent_Conditional_104_Template, 6, 1, "div", 49);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(105, "section", 50)(106, "div", 51)(107, "div")(108, "h2");
      \u0275\u0275text(109, "Invitations & Connections");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(110, "p");
      \u0275\u0275text(111, "Review group invitations and connection requests.");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(112, "span");
      \u0275\u0275text(113);
      \u0275\u0275elementEnd()();
      \u0275\u0275conditionalCreate(114, AccountGroupsPageComponent_Conditional_114_Template, 3, 0, "div", 52);
      \u0275\u0275elementStart(115, "div", 52);
      \u0275\u0275repeaterCreate(116, AccountGroupsPageComponent_For_117_Template, 19, 10, "article", 53, _forTrack1);
      \u0275\u0275conditionalCreate(118, AccountGroupsPageComponent_Conditional_118_Template, 5, 0, "div", 54);
      \u0275\u0275elementEnd();
      \u0275\u0275conditionalCreate(119, AccountGroupsPageComponent_Conditional_119_Template, 4, 2, "button", 55);
      \u0275\u0275elementEnd();
      \u0275\u0275conditionalCreate(120, AccountGroupsPageComponent_Conditional_120_Template, 37, 4, "section", 56);
      \u0275\u0275elementStart(121, "nav", 57)(122, "button", 21);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_122_listener() {
        return ctx.showMenu("groups");
      });
      \u0275\u0275elementStart(123, "span", 5);
      \u0275\u0275text(124, "\u2667");
      \u0275\u0275elementEnd();
      \u0275\u0275text(125, "GROUPS");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(126, "button", 43);
      \u0275\u0275listener("click", function AccountGroupsPageComponent_Template_button_click_126_listener() {
        return ctx.showMenu("invites");
      });
      \u0275\u0275elementStart(127, "span", 5);
      \u0275\u0275text(128, "\u2709");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(129, "i");
      \u0275\u0275text(130);
      \u0275\u0275elementEnd();
      \u0275\u0275text(131, "INVITED");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(132, "section", 58)(133, "div", 59)(134, "h3");
      \u0275\u0275text(135, "Recent Global Activity");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(136, "button", 22);
      \u0275\u0275text(137, "View All Activity ");
      \u0275\u0275elementStart(138, "span", 9);
      \u0275\u0275text(139, "arrow_forward");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(140, "div", 60)(141, "article", 61)(142, "span", 62);
      \u0275\u0275text(143, "\u{1F465}");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(144, "p")(145, "strong");
      \u0275\u0275text(146);
      \u0275\u0275elementEnd();
      \u0275\u0275text(147);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(148, "small");
      \u0275\u0275text(149, "Just now");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(150, "article", 61)(151, "span", 63);
      \u0275\u0275text(152, "\u25A3");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(153, "p")(154, "strong");
      \u0275\u0275text(155);
      \u0275\u0275elementEnd();
      \u0275\u0275text(156, " group completed Sprint Review Q3");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(157, "small");
      \u0275\u0275text(158, "22 mins ago");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275elementStart(159, "section", 64)(160, "h3");
      \u0275\u0275text(161, "Group Invites");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(162, "div", 65);
      \u0275\u0275repeaterCreate(163, AccountGroupsPageComponent_For_164_Template, 8, 5, "article", 66, _forTrack1);
      \u0275\u0275conditionalCreate(165, AccountGroupsPageComponent_Conditional_165_Template, 2, 0, "p", 67);
      \u0275\u0275elementEnd()();
      \u0275\u0275conditionalCreate(166, AccountGroupsPageComponent_Conditional_166_Template, 2, 0, "p", 68);
      \u0275\u0275conditionalCreate(167, AccountGroupsPageComponent_Conditional_167_Template, 2, 1, "p", 69);
      \u0275\u0275conditionalCreate(168, AccountGroupsPageComponent_Conditional_168_Template, 2, 1, "p", 70);
      \u0275\u0275elementEnd()();
    }
    if (rf & 2) {
      \u0275\u0275classProp("sidebar-collapsed", ctx.sidebarCollapsed)("header-entry", !ctx.showAccountWorkspace)("invite-view", ctx.activeMenu === "invites");
      \u0275\u0275advance(2);
      \u0275\u0275attribute("aria-label", ctx.sidebarCollapsed ? "Open group menu" : "Hide group menu");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.sidebarCollapsed ? "\u2630" : "\u2039");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.sidebarOpen ? 5 : -1);
      \u0275\u0275advance();
      \u0275\u0275classProp("open", ctx.sidebarOpen)("collapsed", ctx.sidebarCollapsed);
      \u0275\u0275advance(6);
      \u0275\u0275textInterpolate(ctx.userGroupTitle());
      \u0275\u0275advance(5);
      \u0275\u0275conditional(ctx.groups.length === 0 ? 17 : 18);
      \u0275\u0275advance(2);
      \u0275\u0275classProp("active", ctx.activeMenu === "invites");
      \u0275\u0275advance(6);
      \u0275\u0275textInterpolate(ctx.pendingGroupInviteCount);
      \u0275\u0275advance(36);
      \u0275\u0275textInterpolate(ctx.activeMenu === "groups" ? "Group Overview" : "Group Invites");
      \u0275\u0275advance();
      \u0275\u0275classProp("hidden-view", ctx.activeMenu !== "groups");
      \u0275\u0275advance(6);
      \u0275\u0275twoWayProperty("ngModel", ctx.groupSearch);
      \u0275\u0275control();
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.canManageGroups ? 69 : -1);
      \u0275\u0275advance();
      \u0275\u0275classProp("hidden-view", ctx.activeMenu !== "groups");
      \u0275\u0275advance(5);
      \u0275\u0275textInterpolate(ctx.groups.length);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.activeMenu === "groups" ? 76 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.activeMenu === "groups" ? 77 : -1);
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate(ctx.activeMenu === "groups" ? "Group Overview" : "Group Invited");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.activeMenu === "groups" ? "Manage and synchronize teams across your organization." : "Review and respond to your group invitations.");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.activeMenu === "groups" ? 84 : -1);
      \u0275\u0275advance(4);
      \u0275\u0275classProp("active", ctx.activeMenu === "groups");
      \u0275\u0275advance(2);
      \u0275\u0275classProp("active", ctx.activeMenu === "invites");
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate(ctx.userGroupTitle());
      \u0275\u0275advance(3);
      \u0275\u0275conditional(ctx.canManageGroups ? 96 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.activeMenu === "groups" && ctx.pendingGroupInvites.length > 0 ? 97 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.activeMenu === "groups" && ctx.canManageGroups && ctx.createPanelOpen ? 98 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.managedGroup ? 99 : -1);
      \u0275\u0275advance();
      \u0275\u0275classProp("hidden-view", ctx.activeMenu !== "groups");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.loading && ctx.groups.length === 0 ? 101 : -1);
      \u0275\u0275advance();
      \u0275\u0275repeater(ctx.filteredGroups);
      \u0275\u0275advance(2);
      \u0275\u0275conditional(!ctx.loading && ctx.filteredGroups.length === 0 ? 104 : -1);
      \u0275\u0275advance();
      \u0275\u0275classProp("hidden-view", ctx.activeMenu !== "invites");
      \u0275\u0275advance(8);
      \u0275\u0275textInterpolate1("", ctx.pendingGroupInvites.length + ctx.pendingConnectionRequests.length, " pending");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.pendingConnectionRequests.length > 0 ? 114 : -1);
      \u0275\u0275advance(2);
      \u0275\u0275repeater(ctx.visiblePendingGroupInvites);
      \u0275\u0275advance(2);
      \u0275\u0275conditional(!ctx.loading && ctx.pendingGroupInvites.length === 0 ? 118 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.pendingGroupInvites.length > ctx.invitePreviewLimit ? 119 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.activeMenu === "invites" ? 120 : -1);
      \u0275\u0275advance(10);
      \u0275\u0275textInterpolate(ctx.pendingGroupInviteCount);
      \u0275\u0275advance(16);
      \u0275\u0275textInterpolate(ctx.recentActivityName());
      \u0275\u0275advance();
      \u0275\u0275textInterpolate1(" ", ctx.recentActivityText());
      \u0275\u0275advance(8);
      \u0275\u0275textInterpolate(ctx.filteredGroups[0]?.name || "Product");
      \u0275\u0275advance(8);
      \u0275\u0275repeater(ctx.invites);
      \u0275\u0275advance(2);
      \u0275\u0275conditional(!ctx.loading && ctx.invites.length === 0 ? 165 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.loading ? 166 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.message ? 167 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.error ? 168 : -1);
    }
  }, dependencies: [FormsModule, \u0275NgNoValidate, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, CheckboxControlValueAccessor, SelectControlValueAccessor, NgControlStatus, NgControlStatusGroup, NgModel, NgForm, RouterLink], styles: ['\n[_nghost-%COMP%] {\n  --%NS%blue:#075ec8;\n  --%NS%blue-2:#2f75ed;\n  --%NS%ink:#07111f;\n  --%NS%muted:#5d6b82;\n  --%NS%line:#aeb7c5;\n  display: block !important;\n  margin: 0 !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  background: #f4f7fb !important;\n  color: var(--%NS%ink) !important;\n  font-family:\n    Inter,\n    ui-sans-serif,\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    sans-serif !important;\n}\n.sync-shell[_ngcontent-%COMP%] {\n  width: 100% !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  display: grid !important;\n  grid-template-columns: clamp(190px, 20.5vw, 260px) minmax(0, 1fr) !important;\n  background: #f7f9fc !important;\n  border: 0 !important;\n  border-radius: 0 !important;\n  overflow: hidden !important;\n}\n.sync-sidebar[_ngcontent-%COMP%] {\n  position: static !important;\n  transform: none !important;\n  width: auto !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  background: #f1f3f6 !important;\n  border-right: 1px solid var(--%NS%line) !important;\n  color: #07111f !important;\n  padding: 28px 28px 26px !important;\n  box-shadow: none !important;\n  display: flex !important;\n  flex-direction: column !important;\n  gap: 0 !important;\n  overflow: auto !important;\n}\n.sidebar-close[_ngcontent-%COMP%], \n.sidebar-backdrop[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.hub-brand[_ngcontent-%COMP%] {\n  display: flex !important;\n  gap: 12px !important;\n  align-items: center !important;\n  margin: 0 0 38px !important;\n  padding: 0 !important;\n}\n.hub-brand[_ngcontent-%COMP%]:before {\n  content: "\\25a3";\n  width: 44px;\n  height: 44px;\n  border-radius: 8px;\n  background: #050505;\n  color: #fff;\n  display: grid;\n  place-items: center;\n  font-size: 20px;\n  font-weight: 900;\n}\n.hub-brand[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  display: block !important;\n  color: #07111f !important;\n  font-size: 22px !important;\n  line-height: 1 !important;\n  font-weight: 900 !important;\n  white-space: normal !important;\n}\n.hub-brand[_ngcontent-%COMP%]   div[_ngcontent-%COMP%]:after {\n  content: "Enterprise Tier" !important;\n  display: block !important;\n  margin-top: 6px !important;\n  color: #263449 !important;\n  font-size: 11px !important;\n}\n.clean-side-nav[_ngcontent-%COMP%]:before {\n  content: "+ New Message";\n  height: 48px;\n  border-radius: 7px;\n  background: var(--%NS%blue);\n  color: #fff;\n  font-weight: 800;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  margin-bottom: 34px;\n}\n.clean-side-nav[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 8px !important;\n  align-content: start !important;\n  width: 100% !important;\n}\n.clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%], \n.clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%], \n.clean-side-nav[_ngcontent-%COMP%]   .all-groups-control[_ngcontent-%COMP%] {\n  min-height: 42px !important;\n  border: 0 !important;\n  background: transparent !important;\n  color: #243347 !important;\n  box-shadow: none !important;\n  border-radius: 8px !important;\n  padding: 0 14px !important;\n  font-size: 15px !important;\n  font-weight: 700 !important;\n  text-decoration: none !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 14px !important;\n}\n.clean-side-nav[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%], \n.clean-side-nav[_ngcontent-%COMP%]   .all-groups-control.active[_ngcontent-%COMP%] {\n  background: var(--%NS%blue-2) !important;\n  color: #fff !important;\n}\n.clean-side-nav[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  width: 22px !important;\n  text-align: center !important;\n}\n.group-expand-toggle[_ngcontent-%COMP%] {\n  margin-left: auto !important;\n  background: transparent !important;\n  color: inherit !important;\n  box-shadow: none !important;\n}\n.sidebar-group-list[_ngcontent-%COMP%] {\n  margin: 6px 0 12px !important;\n  padding: 0 !important;\n  display: grid !important;\n  gap: 6px !important;\n  max-height: 220px !important;\n  overflow: auto !important;\n}\n.sidebar-group-list[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  background: #fff !important;\n  color: #243347 !important;\n  border: 1px solid #d7dee9 !important;\n  box-shadow: none !important;\n  border-radius: 8px !important;\n  padding: 8px !important;\n  text-decoration: none !important;\n}\n.sidebar-group-list[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: inherit !important;\n}\n.side-footer[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 8px !important;\n  margin-top: auto !important;\n  padding-top: 24px !important;\n  border-top: 1px solid var(--%NS%line) !important;\n}\n.side-footer[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 0 !important;\n  background: transparent !important;\n  color: #243347 !important;\n  box-shadow: none !important;\n  border-radius: 8px !important;\n}\n.sync-main[_ngcontent-%COMP%] {\n  min-width: 0 !important;\n  display: grid !important;\n  grid-template-rows: 66px min-content min-content 1fr !important;\n  background:\n    linear-gradient(\n      135deg,\n      #f7faff 0%,\n      #f9fbfe 55%,\n      #eef6ff 100%) !important;\n  padding: 0 !important;\n  overflow: auto !important;\n}\n.clean-breadcrumb[_ngcontent-%COMP%], \n.clean-title-row[_ngcontent-%COMP%], \n.clean-actions[_ngcontent-%COMP%], \n.groups-section-title[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.sync-topbar[_ngcontent-%COMP%] {\n  display: flex !important;\n  height: 66px !important;\n  align-items: center !important;\n  gap: 20px !important;\n  padding: 0 28px 0 42px !important;\n  background: rgba(255, 255, 255, .72) !important;\n  border-bottom: 1px solid var(--%NS%line) !important;\n}\n.sync-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  min-width: 190px !important;\n  font-size: 23px !important;\n  font-weight: 800 !important;\n  color: #07111f !important;\n}\n.sync-topbar[_ngcontent-%COMP%]   .group-search[_ngcontent-%COMP%] {\n  flex: 1 !important;\n  max-width: 490px !important;\n  height: 42px !important;\n  min-height: 42px !important;\n  border: 0 !important;\n  border-radius: 8px !important;\n  background: #f1f3f6 !important;\n  box-shadow: none !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 10px !important;\n  padding: 0 14px !important;\n}\n.sync-topbar[_ngcontent-%COMP%]   .group-search[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  height: auto !important;\n  min-height: 0 !important;\n  padding: 0 !important;\n  border: 0 !important;\n  background: transparent !important;\n  box-shadow: none !important;\n  font-size: 14px !important;\n}\n.top-actions[_ngcontent-%COMP%] {\n  margin-left: auto !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 14px !important;\n  color: #12223a !important;\n}\n.overview-head[_ngcontent-%COMP%] {\n  display: flex !important;\n  justify-content: space-between !important;\n  align-items: flex-start !important;\n  gap: 20px !important;\n  padding: 50px 45px 0 !important;\n}\n.overview-head[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0 0 14px !important;\n  font-size: 40px !important;\n  line-height: 1 !important;\n  font-weight: 900 !important;\n  color: #07111f !important;\n}\n.overview-head[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  color: #35435a !important;\n  max-width: 610px !important;\n  font-size: 16px !important;\n}\n.overview-head[_ngcontent-%COMP%]   .breadcrumb[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.create-btn[_ngcontent-%COMP%] {\n  min-height: 42px !important;\n  border: 0 !important;\n  border-radius: 8px !important;\n  background: var(--%NS%blue) !important;\n  color: #fff !important;\n  box-shadow: 0 3px 8px rgba(7, 94, 200, .22) !important;\n  padding: 0 18px !important;\n  font-weight: 800 !important;\n}\n.group-summary-grid[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-columns: 230px minmax(0, 1fr) !important;\n  gap: 28px !important;\n  margin: 45px 45px !important;\n}\n.group-summary-card[_ngcontent-%COMP%] {\n  width: auto !important;\n  min-height: 148px !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  padding: 26px !important;\n  align-content: start !important;\n}\n.group-summary-card[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #8b96a7 !important;\n  text-transform: uppercase !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n}\n.group-summary-card[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 42px !important;\n  color: #07111f !important;\n}\n.group-summary-grid[_ngcontent-%COMP%]:after {\n  content: "Active discussions and team workspaces stay grouped here";\n  min-height: 148px;\n  border: 1px solid #c5ceda;\n  border-radius: 10px;\n  background: #fff;\n  color: #68758a;\n  padding: 26px;\n  display: flex;\n  align-items: center;\n  font-size: 16px;\n}\n.groups-grid[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;\n  gap: 28px !important;\n  padding: 0 45px 42px !important;\n}\n.group-card-link[_ngcontent-%COMP%] {\n  min-height: 318px !important;\n  width: auto !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  padding: 26px !important;\n  display: flex !important;\n  flex-direction: column !important;\n  overflow: hidden !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .card-top[_ngcontent-%COMP%] {\n  height: auto !important;\n  min-height: 0 !important;\n  padding: 0 !important;\n  background: transparent !important;\n  border: 0 !important;\n  display: flex !important;\n  justify-content: space-between !important;\n  align-items: flex-start !important;\n  margin-bottom: 28px !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .card-top[_ngcontent-%COMP%]:after {\n  display: none !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .group-card-photo[_ngcontent-%COMP%], \n.group-card-link[_ngcontent-%COMP%]   .group-icon[_ngcontent-%COMP%] {\n  width: 62px !important;\n  height: 62px !important;\n  border-radius: 14px !important;\n  transform: none !important;\n  font-size: 20px !important;\n  background-size: cover !important;\n  background-position: center !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .activity-pill[_ngcontent-%COMP%] {\n  display: inline-flex !important;\n  border-radius: 999px !important;\n  padding: 6px 12px !important;\n  background: #e9fff0 !important;\n  color: #00a848 !important;\n  font-size: 11px !important;\n  font-weight: 900 !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .card-tools[_ngcontent-%COMP%] {\n  display: flex !important;\n  position: static !important;\n  margin-left: auto !important;\n}\n.group-card-link[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 0 0 10px !important;\n  padding: 0 !important;\n  text-align: left !important;\n  font-size: 22px !important;\n  font-weight: 900 !important;\n  color: #07111f !important;\n  white-space: normal !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .group-desc[_ngcontent-%COMP%] {\n  display: -webkit-box !important;\n  margin: 0 !important;\n  min-height: auto !important;\n  color: #31405a !important;\n  line-height: 1.35 !important;\n  text-align: left !important;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .member-line[_ngcontent-%COMP%] {\n  display: flex !important;\n  margin-top: auto !important;\n  padding: 24px 0 16px !important;\n  color: #07111f !important;\n  justify-content: space-between !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .last-active[_ngcontent-%COMP%] {\n  display: flex !important;\n  margin: 0 !important;\n  justify-content: center !important;\n  border: 0 !important;\n  border-radius: 7px !important;\n  background: #eef1f5 !important;\n  min-height: 45px !important;\n  color: #07111f !important;\n  font-weight: 900 !important;\n}\n.group-card-link[_ngcontent-%COMP%]:after {\n  display: none !important;\n}\n@media (max-width: 1100px) {\n  .sync-shell[_ngcontent-%COMP%] {\n    grid-template-columns: 86px minmax(0, 1fr) !important;\n  }\n  .sync-sidebar[_ngcontent-%COMP%] {\n    padding: 18px 10px !important;\n  }\n  .hub-brand[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n   .hub-brand[_ngcontent-%COMP%]   div[_ngcontent-%COMP%]:after, \n   .clean-side-nav[_ngcontent-%COMP%]:before {\n    display: none !important;\n  }\n  .hub-brand[_ngcontent-%COMP%] {\n    justify-content: center !important;\n    margin-bottom: 28px !important;\n  }\n  .clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%], \n   .clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%], \n   .clean-side-nav[_ngcontent-%COMP%]   .all-groups-control[_ngcontent-%COMP%], \n   .side-footer[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    justify-content: center !important;\n    font-size: 0 !important;\n    padding: 0 !important;\n  }\n  .clean-side-nav[_ngcontent-%COMP%]   span[_ngcontent-%COMP%], \n   .side-footer[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    font-size: 16px !important;\n  }\n  .sync-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%], \n   .sync-topbar[_ngcontent-%COMP%]   .group-search[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .groups-grid[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;\n  }\n  .group-summary-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n  .group-summary-grid[_ngcontent-%COMP%]:after {\n    display: none !important;\n  }\n}\n@media (max-width: 700px) {\n  [_nghost-%COMP%] {\n    margin: -.5rem !important;\n  }\n  .sync-shell[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n  .sync-sidebar[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .overview-head[_ngcontent-%COMP%] {\n    padding: 28px 18px 0 !important;\n    display: grid !important;\n  }\n  .groups-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n    padding: 0 18px 28px !important;\n  }\n  .group-summary-grid[_ngcontent-%COMP%] {\n    margin: 28px 18px !important;\n  }\n  .sync-topbar[_ngcontent-%COMP%] {\n    padding: 0 14px !important;\n  }\n}\n.sync-shell[_ngcontent-%COMP%] {\n  grid-template-columns: clamp(175px, 18.5vw, 245px) minmax(0, 1fr) !important;\n}\n.sync-sidebar[_ngcontent-%COMP%] {\n  background: #061f57 !important;\n  border-right: 1px solid #061f57 !important;\n  color: #fff !important;\n  padding: 28px !important;\n  overflow: auto !important;\n}\n.hub-brand[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 5px !important;\n  align-content: start !important;\n  margin: 7px 0 46px !important;\n}\n.hub-brand[_ngcontent-%COMP%]:before, \n.hub-profile[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.hub-brand[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  display: block !important;\n  color: #fff !important;\n  font-size: 22px !important;\n  line-height: 1 !important;\n  font-weight: 900 !important;\n}\n.hub-brand[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block !important;\n  color: #d7e4ff !important;\n  font-size: 11px !important;\n}\n.hub-brand[_ngcontent-%COMP%]   div[_ngcontent-%COMP%]:after, \n.clean-side-nav[_ngcontent-%COMP%]:before {\n  display: none !important;\n  content: none !important;\n}\n.clean-side-nav[_ngcontent-%COMP%] {\n  gap: 8px !important;\n}\n.clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%], \n.clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%] {\n  width: 100% !important;\n  min-height: 58px !important;\n  padding: 0 18px !important;\n  border: 0 !important;\n  border-radius: 10px !important;\n  background: transparent !important;\n  color: rgba(255, 255, 255, .78) !important;\n  box-shadow: none !important;\n  display: flex !important;\n  justify-content: flex-start !important;\n  gap: 14px !important;\n  font-size: 15px !important;\n  font-weight: 800 !important;\n  text-align: left !important;\n}\n.clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:hover, \n.clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%]:hover, \n.clean-side-nav[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n  background: #29477e !important;\n  color: #fff !important;\n}\n.clean-side-nav[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  width: 22px !important;\n  color: inherit !important;\n}\n.invite-count-badge[_ngcontent-%COMP%] {\n  width: auto !important;\n  min-width: 24px !important;\n  margin-left: auto !important;\n  background: #fff !important;\n  color: #15803d !important;\n}\n.side-nav[_ngcontent-%COMP%], \n.side-footer[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.sync-main[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-rows: 104px auto auto minmax(0, 1fr) !important;\n  background:\n    linear-gradient(\n      135deg,\n      #f7faff 0%,\n      #f9fbfe 55%,\n      #eef6ff 100%) !important;\n  overflow: auto !important;\n}\n.sync-topbar[_ngcontent-%COMP%] {\n  grid-row: 1 !important;\n  display: flex !important;\n  height: 104px !important;\n  padding: 0 36px 0 46px !important;\n  background: rgba(255, 255, 255, .72) !important;\n  border-bottom: 1px solid var(--%NS%line) !important;\n}\n.sync-topbar[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 5px !important;\n}\n.sync-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  display: block !important;\n  min-width: 0 !important;\n  margin: 0 !important;\n  font-size: 30px !important;\n  line-height: 1.1 !important;\n  font-weight: 900 !important;\n}\n.sync-topbar[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  color: #45536a !important;\n  font-size: 14px !important;\n}\n.top-create-btn[_ngcontent-%COMP%] {\n  margin-left: auto !important;\n  min-width: 150px !important;\n  height: 48px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  border: 1px solid var(--%NS%line) !important;\n  box-shadow: none !important;\n}\n.top-create-btn[_ngcontent-%COMP%]:hover {\n  background: #29477e !important;\n  color: #fff !important;\n}\n.overview-head[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.group-summary-grid[_ngcontent-%COMP%] {\n  grid-row: 2 !important;\n  margin: 34px 45px 28px !important;\n}\n.groups-grid[_ngcontent-%COMP%] {\n  grid-row: 3 !important;\n}\n.group-invite-phone[_ngcontent-%COMP%] {\n  grid-row: 2 !important;\n  margin: 34px 45px !important;\n}\n.invite-request-panel[_ngcontent-%COMP%], \n.create-panel[_ngcontent-%COMP%], \n.manage-panel[_ngcontent-%COMP%], \n.activity-section[_ngcontent-%COMP%], \n.invites-panel[_ngcontent-%COMP%], \n.sync-main[_ngcontent-%COMP%]    > .status[_ngcontent-%COMP%] {\n  grid-column: 1 !important;\n}\n.hidden-view[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.sync-sidebar[_ngcontent-%COMP%] {\n  position: sticky !important;\n  top: 0 !important;\n  align-self: start !important;\n  height: 100% !important;\n  max-height: 100% !important;\n}\n.sync-main[_ngcontent-%COMP%] {\n  height: 100% !important;\n  min-height: 0 !important;\n  overflow-y: auto !important;\n  overflow-x: hidden !important;\n}\n@media (max-width: 1100px) {\n  .sync-shell[_ngcontent-%COMP%] {\n    grid-template-columns: 86px minmax(0, 1fr) !important;\n  }\n  .sync-sidebar[_ngcontent-%COMP%] {\n    padding: 18px 10px !important;\n  }\n  .hub-brand[_ngcontent-%COMP%] {\n    justify-items: center !important;\n    margin-bottom: 28px !important;\n  }\n  .hub-brand[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n   .hub-brand[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .hub-brand[_ngcontent-%COMP%]:after {\n    content: "OS";\n    width: 44px;\n    height: 44px;\n    border-radius: 8px;\n    background: #29477e;\n    color: #fff;\n    display: grid;\n    place-items: center;\n    font-weight: 900;\n  }\n  .clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%], \n   .clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%] {\n    justify-content: center !important;\n    font-size: 0 !important;\n    padding: 0 !important;\n  }\n  .clean-side-nav[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    font-size: 16px !important;\n  }\n  .invite-count-badge[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .sync-topbar[_ngcontent-%COMP%] {\n    padding: 0 24px !important;\n  }\n  .sync-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n    display: block !important;\n  }\n  .sync-topbar[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    display: block !important;\n  }\n}\n@media (max-width: 700px) {\n  [_nghost-%COMP%] {\n    margin: 0 !important;\n  }\n  .sync-shell[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n  .sync-sidebar[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .sync-main[_ngcontent-%COMP%] {\n    grid-template-rows: 90px auto auto minmax(0, 1fr) !important;\n  }\n  .sync-topbar[_ngcontent-%COMP%] {\n    height: 90px !important;\n    padding: 0 16px !important;\n  }\n  .sync-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n    font-size: 23px !important;\n  }\n  .sync-topbar[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    font-size: 11px !important;\n  }\n  .top-create-btn[_ngcontent-%COMP%] {\n    min-width: auto !important;\n    height: 42px !important;\n    font-size: 12px !important;\n  }\n  .group-summary-grid[_ngcontent-%COMP%], \n   .group-invite-phone[_ngcontent-%COMP%] {\n    margin: 24px 18px !important;\n  }\n}\n.group-summary-grid[_ngcontent-%COMP%] {\n  grid-template-columns: 230px !important;\n}\n.group-summary-grid[_ngcontent-%COMP%]:after {\n  display: none !important;\n  content: none !important;\n}\n.group-summary-card[_ngcontent-%COMP%] {\n  display: flex !important;\n  flex-direction: column !important;\n  align-items: flex-start !important;\n  justify-content: flex-start !important;\n  gap: 12px !important;\n  min-height: 148px !important;\n}\n.group-summary-card[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  order: 1 !important;\n  display: block !important;\n}\n.group-summary-card[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  order: 2 !important;\n  display: block !important;\n  line-height: 1 !important;\n}\n.group-card-link[_ngcontent-%COMP%] {\n  min-height: 190px !important;\n  padding: 26px !important;\n  justify-content: flex-start !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .card-top[_ngcontent-%COMP%] {\n  margin-bottom: 22px !important;\n}\n.group-card-link[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 0 !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .group-desc[_ngcontent-%COMP%], \n.group-card-link[_ngcontent-%COMP%]   .member-line[_ngcontent-%COMP%], \n.group-card-link[_ngcontent-%COMP%]   .last-active[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.activity-section[_ngcontent-%COMP%], \n.invites-panel[_ngcontent-%COMP%], \n.invite-request-panel[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.top-create-btn[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.group-card-link[_ngcontent-%COMP%] {\n  min-height: 220px !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .member-line[_ngcontent-%COMP%] {\n  display: flex !important;\n  margin-top: auto !important;\n  padding: 24px 0 0 !important;\n  justify-content: space-between !important;\n  gap: 16px !important;\n  color: #263449 !important;\n  font-size: 13px !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .activity-pill.idle[_ngcontent-%COMP%] {\n  background: #f2f5f9 !important;\n  color: #64748b !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .activity-pill.away[_ngcontent-%COMP%] {\n  background: #fff8df !important;\n  color: #a36a00 !important;\n}\n.sync-topbar[_ngcontent-%COMP%] {\n  gap: 24px !important;\n}\n.overview-title-copy[_ngcontent-%COMP%] {\n  flex: 0 1 auto !important;\n  min-width: 300px !important;\n}\n.overview-search[_ngcontent-%COMP%] {\n  margin-left: auto !important;\n  width: min(360px, 32vw) !important;\n  height: 46px !important;\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 8px !important;\n  background: #f4f6f9 !important;\n  display: grid !important;\n  grid-template-columns: 38px minmax(0, 1fr) !important;\n  align-items: center !important;\n  padding: 0 12px !important;\n  color: #64748b !important;\n}\n.overview-search[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  width: 100% !important;\n  height: auto !important;\n  min-height: 0 !important;\n  padding: 0 !important;\n  border: 0 !important;\n  outline: 0 !important;\n  background: transparent !important;\n  box-shadow: none !important;\n  color: #172033 !important;\n  font-size: 14px !important;\n}\n.account-back[_ngcontent-%COMP%] {\n  min-width: 92px !important;\n  height: 46px !important;\n  border: 1px solid #aeb7c5 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  text-decoration: none !important;\n  display: inline-flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 8px !important;\n  font-weight: 900 !important;\n}\n.account-back[_ngcontent-%COMP%]:hover {\n  background: #29477e !important;\n  color: #fff !important;\n}\n.group-summary-grid[_ngcontent-%COMP%] {\n  grid-template-columns: 230px minmax(180px, 1fr) !important;\n  align-items: start !important;\n}\n.filter-box[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  justify-self: end !important;\n  min-width: 240px !important;\n  height: 48px !important;\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  display: grid !important;\n  grid-template-columns: 24px auto minmax(110px, 1fr) !important;\n  align-items: center !important;\n  gap: 8px !important;\n  padding: 0 12px !important;\n  color: #243347 !important;\n  font-size: 13px !important;\n  font-weight: 900 !important;\n}\n.filter-box[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n  width: 100% !important;\n  height: 34px !important;\n  min-height: 0 !important;\n  border: 0 !important;\n  outline: 0 !important;\n  background: #f4f6f9 !important;\n  color: #243347 !important;\n  padding: 0 8px !important;\n  font-size: 13px !important;\n  font-weight: 700 !important;\n}\n@media (max-width: 980px) {\n  .sync-topbar[_ngcontent-%COMP%] {\n    gap: 12px !important;\n  }\n  .overview-title-copy[_ngcontent-%COMP%] {\n    min-width: 0 !important;\n  }\n  .overview-search[_ngcontent-%COMP%] {\n    width: min(300px, 38vw) !important;\n  }\n  .account-back[_ngcontent-%COMP%] {\n    min-width: 46px !important;\n    font-size: 0 !important;\n  }\n  .account-back[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    font-size: 18px !important;\n  }\n  .group-summary-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr auto !important;\n  }\n  .filter-box[_ngcontent-%COMP%] {\n    grid-column: 2 !important;\n    min-width: 200px !important;\n  }\n}\n@media (max-width: 700px) {\n  .sync-topbar[_ngcontent-%COMP%] {\n    height: auto !important;\n    min-height: 126px !important;\n    display: grid !important;\n    grid-template-columns: 1fr auto !important;\n    padding: 14px 16px !important;\n  }\n  .overview-search[_ngcontent-%COMP%] {\n    grid-column: 1/-1 !important;\n    grid-row: 2 !important;\n    width: 100% !important;\n  }\n  .account-back[_ngcontent-%COMP%] {\n    grid-column: 2 !important;\n    grid-row: 1 !important;\n  }\n  .group-summary-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n  .filter-box[_ngcontent-%COMP%] {\n    grid-column: 1 !important;\n    justify-self: stretch !important;\n    min-width: 0 !important;\n  }\n}\n.group-invite-phone[_ngcontent-%COMP%] {\n  width: auto !important;\n  max-width: 1040px !important;\n  margin: 32px 45px 46px !important;\n  padding: 0 !important;\n  background: transparent !important;\n  border: 0 !important;\n  border-radius: 0 !important;\n  box-shadow: none !important;\n}\n.invite-phone-top[_ngcontent-%COMP%], \n.invite-tabs[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.invite-section-head[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: flex-end !important;\n  justify-content: space-between !important;\n  gap: 18px !important;\n  margin: 0 0 20px !important;\n}\n.invite-section-head[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  color: #07111f !important;\n  font-size: 25px !important;\n  font-weight: 900 !important;\n}\n.invite-section-head[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 5px 0 0 !important;\n  color: #5d6b82 !important;\n  font-size: 14px !important;\n}\n.invite-section-head[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  border-radius: 999px !important;\n  background: #e8efff !important;\n  color: #075ec8 !important;\n  padding: 7px 13px !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n  white-space: nowrap !important;\n}\n.phone-request-list[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 16px !important;\n}\n.phone-request-card[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-columns: 54px minmax(0, 1fr) !important;\n  gap: 16px !important;\n  min-height: 130px !important;\n  padding: 22px 24px !important;\n  border: 1px solid #cbd3df !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n}\n.phone-request-avatar[_ngcontent-%COMP%] {\n  position: relative !important;\n  width: 48px !important;\n  height: 48px !important;\n  border-radius: 50% !important;\n  color: #fff !important;\n  display: grid !important;\n  place-items: center !important;\n  font-size: 15px !important;\n  font-weight: 900 !important;\n  box-shadow: 0 0 0 3px #fff !important;\n}\n.phone-request-avatar[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n  position: absolute !important;\n  right: -1px !important;\n  bottom: 0 !important;\n  width: 11px !important;\n  height: 11px !important;\n  border: 2px solid #fff !important;\n  border-radius: 50% !important;\n  background: #20b66b !important;\n}\n.phone-request-main[_ngcontent-%COMP%] {\n  min-width: 0 !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) auto !important;\n  align-items: center !important;\n  gap: 20px !important;\n}\n.phone-request-copy[_ngcontent-%COMP%] {\n  min-width: 0 !important;\n}\n.phone-request-copy[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  color: #07111f !important;\n  font-size: 18px !important;\n  font-weight: 900 !important;\n}\n.phone-request-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block !important;\n  margin: 2px 0 10px !important;\n  color: #075ec8 !important;\n  text-transform: uppercase !important;\n  font-size: 10px !important;\n  font-weight: 900 !important;\n  letter-spacing: .04em !important;\n}\n.phone-request-copy[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  position: relative !important;\n  margin: 0 !important;\n  min-height: 48px !important;\n  border-radius: 7px !important;\n  background: #edf2ff !important;\n  color: #31405a !important;\n  padding: 11px 16px 11px 38px !important;\n  font-size: 13px !important;\n  font-style: italic !important;\n  line-height: 1.45 !important;\n}\n.phone-request-copy[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  position: absolute !important;\n  left: 15px !important;\n  top: 9px !important;\n  color: #536177 !important;\n  font-size: 19px !important;\n  font-style: normal !important;\n}\n.phone-request-actions[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: center !important;\n  gap: 9px !important;\n}\n.phone-request-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  min-width: 94px !important;\n  height: 38px !important;\n  border-radius: 7px !important;\n  padding: 0 15px !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n  cursor: pointer !important;\n}\n.phone-request-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:disabled {\n  cursor: not-allowed !important;\n  opacity: .62 !important;\n}\n.delete-request[_ngcontent-%COMP%] {\n  order: 1 !important;\n  border: 1px solid #c5ceda !important;\n  background: #fff !important;\n  color: #172033 !important;\n}\n.confirm-request[_ngcontent-%COMP%] {\n  order: 2 !important;\n  border: 1px solid #2563eb !important;\n  background: #2563eb !important;\n  color: #fff !important;\n}\n.phone-empty-state[_ngcontent-%COMP%] {\n  padding: 56px 24px !important;\n  border: 1px solid #cbd3df !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  text-align: center !important;\n}\n.phone-empty-state[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 0 0 7px !important;\n}\n.phone-empty-state[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  color: #5d6b82 !important;\n}\n.view-more-invites[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 8px !important;\n  margin: 20px auto 0 !important;\n  border: 0 !important;\n  background: transparent !important;\n  color: #536177 !important;\n  font-size: 12px !important;\n  cursor: pointer !important;\n}\n.joined-invites[_ngcontent-%COMP%] {\n  display: none !important;\n}\n@media (max-width: 850px) {\n  .phone-request-main[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n  .phone-request-actions[_ngcontent-%COMP%] {\n    justify-content: flex-end !important;\n  }\n}\n@media (max-width: 600px) {\n  .group-invite-phone[_ngcontent-%COMP%] {\n    margin: 22px 14px 34px !important;\n  }\n  .invite-section-head[_ngcontent-%COMP%] {\n    align-items: flex-start !important;\n  }\n  .phone-request-card[_ngcontent-%COMP%] {\n    grid-template-columns: 42px minmax(0, 1fr) !important;\n    padding: 18px 14px !important;\n    gap: 12px !important;\n  }\n  .phone-request-avatar[_ngcontent-%COMP%] {\n    width: 40px !important;\n    height: 40px !important;\n    font-size: 12px !important;\n  }\n  .phone-request-actions[_ngcontent-%COMP%] {\n    display: grid !important;\n    grid-template-columns: 1fr 1fr !important;\n  }\n  .phone-request-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    width: 100% !important;\n    min-width: 0 !important;\n  }\n  .phone-request-copy[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    padding-left: 32px !important;\n  }\n}\n.sync-shell[_ngcontent-%COMP%] {\n  position: relative !important;\n}\n.sync-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n  grid-template-columns: 72px minmax(0, 1fr) !important;\n}\n.sync-sidebar[_ngcontent-%COMP%] {\n  position: sticky !important;\n  top: 0 !important;\n  height: 100% !important;\n  z-index: 30 !important;\n  transition:\n    width .22s ease,\n    padding .22s ease,\n    transform .22s ease !important;\n}\n.hub-brand[_ngcontent-%COMP%] {\n  position: relative !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) 40px !important;\n  align-items: center !important;\n  gap: 12px !important;\n  width: 100% !important;\n}\n.sidebar-collapse-button[_ngcontent-%COMP%] {\n  width: 40px !important;\n  height: 40px !important;\n  min-width: 40px !important;\n  min-height: 40px !important;\n  border: 1px solid #fff !important;\n  border-radius: 9px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  display: inline-flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  padding: 0 0 3px !important;\n  line-height: 1 !important;\n  font-size: 25px !important;\n  font-weight: 900 !important;\n  cursor: pointer !important;\n  box-shadow: 0 5px 14px rgba(0, 0, 0, .16) !important;\n}\n.sidebar-collapse-button[_ngcontent-%COMP%]:hover {\n  background: #eef4ff !important;\n  color: #075ec8 !important;\n}\n.sidebar-open-button[_ngcontent-%COMP%] {\n  position: absolute !important;\n  left: 36px !important;\n  top: 18px !important;\n  transform: translateX(-50%) !important;\n  z-index: 35 !important;\n  width: 42px !important;\n  height: 42px !important;\n  min-width: 42px !important;\n  min-height: 42px !important;\n  border: 1px solid #fff !important;\n  border-radius: 9px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  box-shadow: 0 6px 18px rgba(15, 23, 42, .24) !important;\n  display: none !important;\n  align-items: center !important;\n  justify-content: center !important;\n  padding: 0 !important;\n  line-height: 1 !important;\n  font-size: 20px !important;\n  cursor: pointer !important;\n}\n.sidebar-open-button[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  width: 100% !important;\n  height: 100% !important;\n  color: inherit !important;\n  line-height: 1 !important;\n  transform: none !important;\n}\n.sidebar-open-button[_ngcontent-%COMP%]:hover {\n  background: #eef4ff !important;\n  color: #075ec8 !important;\n}\n.sidebar-collapsed[_ngcontent-%COMP%]   .sidebar-open-button[_ngcontent-%COMP%] {\n  display: flex !important;\n}\n.sync-sidebar.collapsed[_ngcontent-%COMP%] {\n  padding: 18px 10px !important;\n  overflow: hidden !important;\n}\n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .hub-brand[_ngcontent-%COMP%], \n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .side-nav[_ngcontent-%COMP%], \n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .side-footer[_ngcontent-%COMP%] {\n  visibility: hidden !important;\n  pointer-events: none !important;\n}\n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%] {\n  visibility: visible !important;\n  pointer-events: auto !important;\n  margin-top: 64px !important;\n  display: grid !important;\n  justify-items: center !important;\n  gap: 12px !important;\n}\n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%], \n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%] {\n  width: 48px !important;\n  min-width: 48px !important;\n  height: 48px !important;\n  min-height: 48px !important;\n  margin: 0 auto !important;\n  padding: 0 !important;\n  border-radius: 10px !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 0 !important;\n  font-size: 0 !important;\n  overflow: visible !important;\n  color: #fff !important;\n}\n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:first-child, \n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:first-child {\n  width: 48px !important;\n  height: 48px !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  font-size: 19px !important;\n  line-height: 1 !important;\n  color: #fff !important;\n  opacity: 1 !important;\n  filter: drop-shadow(0 0 3px rgba(255, 255, 255, .24)) !important;\n}\n.rail-nav-icon[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n  width: 23px !important;\n  height: 23px !important;\n  display: block !important;\n  fill: none !important;\n  stroke: currentColor !important;\n  stroke-width: 2 !important;\n  stroke-linecap: round !important;\n  stroke-linejoin: round !important;\n  color: #fff !important;\n}\n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:hover, \n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%]:hover, \n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n  background: #315597 !important;\n}\n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .invite-count-badge[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.sync-sidebar.collapsed[_ngcontent-%COMP%]    + .sidebar-open-button[_ngcontent-%COMP%] {\n  display: flex !important;\n}\n@media (max-width: 700px) {\n  .sync-shell[_ngcontent-%COMP%], \n   .sync-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n  .sync-sidebar[_ngcontent-%COMP%], \n   .sync-sidebar.collapsed[_ngcontent-%COMP%] {\n    display: flex !important;\n    position: fixed !important;\n    left: 0 !important;\n    top: 0 !important;\n    width: min(82vw, 310px) !important;\n    height: 100vh !important;\n    padding: 26px 22px !important;\n    transform: translateX(-105%) !important;\n    visibility: visible !important;\n    overflow: auto !important;\n  }\n  .sync-sidebar.open[_ngcontent-%COMP%] {\n    transform: translateX(0) !important;\n  }\n  .sync-sidebar.collapsed[_ngcontent-%COMP%]   .hub-brand[_ngcontent-%COMP%], \n   .sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%] {\n    visibility: visible !important;\n    pointer-events: auto !important;\n  }\n  .sidebar-open-button[_ngcontent-%COMP%], \n   .sidebar-collapsed[_ngcontent-%COMP%]   .sidebar-open-button[_ngcontent-%COMP%] {\n    display: grid !important;\n    position: fixed !important;\n    top: calc(8.5rem + 12px) !important;\n  }\n  .sidebar-backdrop[_ngcontent-%COMP%] {\n    display: block !important;\n    position: fixed !important;\n    inset: 0 !important;\n    z-index: 29 !important;\n    border: 0 !important;\n    background: rgba(15, 23, 42, .44) !important;\n  }\n  .sidebar-close[_ngcontent-%COMP%] {\n    display: grid !important;\n    position: absolute !important;\n    right: 10px !important;\n    top: 10px !important;\n    width: 32px !important;\n    height: 32px !important;\n    border: 0 !important;\n    border-radius: 7px !important;\n    background: rgba(255, 255, 255, .12) !important;\n    color: #fff !important;\n    place-items: center !important;\n    cursor: pointer !important;\n  }\n  .sidebar-collapse-button[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .hub-brand[_ngcontent-%COMP%] {\n    margin-top: 18px !important;\n  }\n}\n.overview-create-btn[_ngcontent-%COMP%] {\n  min-width: 172px !important;\n  height: 46px !important;\n  border: 0 !important;\n  border-radius: 8px !important;\n  background: #075ec8 !important;\n  color: #fff !important;\n  display: inline-flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 9px !important;\n  padding: 0 16px !important;\n  font-size: 13px !important;\n  font-weight: 900 !important;\n  box-shadow: 0 3px 8px rgba(7, 94, 200, .22) !important;\n  cursor: pointer !important;\n}\n.overview-create-btn[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: 18px !important;\n  color: inherit !important;\n}\n@media (max-width: 850px) {\n  .overview-create-btn[_ngcontent-%COMP%] {\n    min-width: 48px !important;\n    width: 48px !important;\n    font-size: 0 !important;\n    padding: 0 !important;\n  }\n  .overview-create-btn[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    font-size: 20px !important;\n  }\n}\n@media (max-width: 700px) {\n  .sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%] {\n    margin-top: 0 !important;\n    gap: 8px !important;\n  }\n  .sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%], \n   .sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%] {\n    width: 100% !important;\n    min-width: 0 !important;\n    height: auto !important;\n    min-height: 58px !important;\n    margin: 0 !important;\n    padding: 0 18px !important;\n    justify-content: flex-start !important;\n    gap: 14px !important;\n    font-size: 15px !important;\n  }\n  .sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:first-child, \n   .sync-sidebar.collapsed[_ngcontent-%COMP%]   .clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:first-child {\n    width: 22px !important;\n    height: auto !important;\n    display: inline-block !important;\n    font-size: 16px !important;\n  }\n  .sync-sidebar.collapsed[_ngcontent-%COMP%]   .invite-count-badge[_ngcontent-%COMP%] {\n    display: inline-flex !important;\n  }\n  .sync-sidebar.collapsed[_ngcontent-%COMP%]   .hub-brand[_ngcontent-%COMP%] {\n    visibility: visible !important;\n    pointer-events: auto !important;\n  }\n}\n.sync-shell[_ngcontent-%COMP%], \n.sync-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n  grid-template-rows: 54px minmax(0, 1fr) !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%] {\n  grid-column: 1/-1 !important;\n  grid-row: 1 !important;\n  height: 54px !important;\n  min-width: 0 !important;\n  padding: 0 22px !important;\n  border-bottom: 1px solid #d4dce9 !important;\n  background: #fff !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 9px !important;\n  color: #172033 !important;\n  font-size: 16px !important;\n  z-index: 41 !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #172033 !important;\n  text-decoration: none !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:hover {\n  text-decoration: underline !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]    > strong[_ngcontent-%COMP%] {\n  color: #e60000 !important;\n  font-weight: 500 !important;\n}\n.breadcrumb-sidebar-toggle[_ngcontent-%COMP%] {\n  position: static !important;\n  width: 38px !important;\n  height: 38px !important;\n  min-width: 38px !important;\n  border: 1px solid #c7d0df !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  box-shadow: 0 3px 10px rgba(15, 23, 42, .10) !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  padding: 0 !important;\n  margin-right: 10px !important;\n  cursor: pointer !important;\n}\n.breadcrumb-sidebar-toggle[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: 21px !important;\n  font-weight: 900 !important;\n  line-height: 1 !important;\n}\n.sync-sidebar[_ngcontent-%COMP%], \n.sync-main[_ngcontent-%COMP%] {\n  grid-row: 2 !important;\n}\n.sidebar-collapse-button[_ngcontent-%COMP%], \n.sidebar-open-button[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.sync-main[_ngcontent-%COMP%] {\n  grid-template-rows: min-content min-content min-content minmax(0, 1fr) !important;\n}\n.clean-title-row[_ngcontent-%COMP%] {\n  grid-row: 1 !important;\n}\n.clean-actions[_ngcontent-%COMP%] {\n  grid-row: 2 !important;\n}\n.group-summary-grid[_ngcontent-%COMP%], \n.group-invite-phone[_ngcontent-%COMP%] {\n  grid-row: 3 !important;\n}\n.groups-grid[_ngcontent-%COMP%] {\n  grid-row: 4 !important;\n}\n@media (max-width: 700px) {\n  .group-workspace-breadcrumb[_ngcontent-%COMP%] {\n    padding: 0 14px !important;\n  }\n  .sidebar-open-button[_ngcontent-%COMP%], \n   .sidebar-collapsed[_ngcontent-%COMP%]   .sidebar-open-button[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .sync-sidebar[_ngcontent-%COMP%], \n   .sync-sidebar.collapsed[_ngcontent-%COMP%] {\n    top: 54px !important;\n    height: calc(100vh - 54px) !important;\n  }\n  .sync-main[_ngcontent-%COMP%] {\n    grid-row: 2 !important;\n  }\n}\n[_nghost-%COMP%] {\n  --%NS%office-navy:#12325b;\n  --%NS%office-blue:#2563a8;\n  --%NS%office-bg:#f4f6f8;\n  --%NS%office-line:#d9e0e8;\n  --%NS%office-text:#172033;\n  --%NS%office-muted:#5f6f82;\n}\n.sync-main[_ngcontent-%COMP%] {\n  background: var(--%NS%office-bg) !important;\n}\n.sync-sidebar[_ngcontent-%COMP%] {\n  background: var(--%NS%office-navy) !important;\n  border-color: #0d2749 !important;\n}\n.hub-brand[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n.hub-brand[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #fff !important;\n}\n.hub-brand[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  opacity: .72 !important;\n}\n.clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%], \n.clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%] {\n  color: #dbe7f5 !important;\n}\n.clean-side-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:hover, \n.clean-side-nav[_ngcontent-%COMP%]   .side-link[_ngcontent-%COMP%]:hover, \n.clean-side-nav[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n  background: #244a78 !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%] {\n  border-color: var(--%NS%office-line) !important;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, .04) !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]    > strong[_ngcontent-%COMP%] {\n  color: var(--%NS%office-blue) !important;\n  font-weight: 700 !important;\n}\n.sync-topbar[_ngcontent-%COMP%] {\n  background: #fff !important;\n  border-color: var(--%NS%office-line) !important;\n}\n.sync-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  color: var(--%NS%office-text) !important;\n}\n.sync-topbar[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  color: var(--%NS%office-muted) !important;\n}\n.overview-search[_ngcontent-%COMP%], \n.filter-box[_ngcontent-%COMP%] {\n  border-color: #cbd5e1 !important;\n  background: #fff !important;\n}\n.group-summary-grid[_ngcontent-%COMP%] {\n  margin-top: 28px !important;\n  margin-bottom: 24px !important;\n}\n.group-summary-card[_ngcontent-%COMP%], \n.group-card-link[_ngcontent-%COMP%] {\n  border-color: var(--%NS%office-line) !important;\n  border-radius: 8px !important;\n  box-shadow: 0 2px 8px rgba(15, 23, 42, .05) !important;\n}\n.group-summary-card[_ngcontent-%COMP%] {\n  min-height: 124px !important;\n  padding: 22px !important;\n}\n.group-summary-card[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 36px !important;\n}\n.groups-grid[_ngcontent-%COMP%] {\n  gap: 20px !important;\n}\n.group-card-link[_ngcontent-%COMP%] {\n  min-height: 210px !important;\n  padding: 22px !important;\n  transition:\n    border-color .18s ease,\n    box-shadow .18s ease,\n    transform .18s ease !important;\n}\n.group-card-link[_ngcontent-%COMP%]:hover {\n  border-color: #9db5d1 !important;\n  box-shadow: 0 8px 20px rgba(15, 23, 42, .09) !important;\n  transform: translateY(-2px) !important;\n}\n.group-card-link[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  font-size: 20px !important;\n}\n.group-card-link[_ngcontent-%COMP%]   .group-card-photo[_ngcontent-%COMP%], \n.group-card-link[_ngcontent-%COMP%]   .group-icon[_ngcontent-%COMP%] {\n  border-radius: 10px !important;\n}\nbutton[_ngcontent-%COMP%]:focus-visible, \na[_ngcontent-%COMP%]:focus-visible, \ninput[_ngcontent-%COMP%]:focus-visible, \nselect[_ngcontent-%COMP%]:focus-visible, \ntextarea[_ngcontent-%COMP%]:focus-visible {\n  outline: 3px solid rgba(37, 99, 168, .24) !important;\n  outline-offset: 2px !important;\n}\n.hub-brand[_ngcontent-%COMP%] {\n  display: flex !important;\n  grid-template-columns: none !important;\n  width: 100% !important;\n  min-width: 0 !important;\n  min-height: 48px !important;\n  align-items: center !important;\n  margin: 7px 0 46px !important;\n}\n.hub-brand[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  min-width: 0 !important;\n  max-width: 100% !important;\n  white-space: nowrap !important;\n  overflow: hidden !important;\n  text-overflow: ellipsis !important;\n  line-height: 1.2 !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%] {\n  overflow: hidden !important;\n}\n.breadcrumb-sidebar-toggle[_ngcontent-%COMP%] {\n  box-sizing: border-box !important;\n  box-shadow: none !important;\n}\n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .rail-nav-icon[_ngcontent-%COMP%], \n.sync-sidebar.collapsed[_ngcontent-%COMP%]   .rail-nav-icon[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n  color: #fff !important;\n  stroke: #fff !important;\n  opacity: 1 !important;\n}\n.sync-shell[_ngcontent-%COMP%]   .sidebar-open-button[_ngcontent-%COMP%], \n.sync-shell.sidebar-collapsed[_ngcontent-%COMP%]   .sidebar-open-button[_ngcontent-%COMP%], \n.sync-sidebar.collapsed[_ngcontent-%COMP%]    + .sidebar-open-button[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.create-modal-backdrop[_ngcontent-%COMP%] {\n  position: fixed !important;\n  inset: 0 !important;\n  z-index: 1000 !important;\n  display: grid !important;\n  place-items: center !important;\n  padding: 24px !important;\n  background: rgba(15, 23, 42, .56) !important;\n  -webkit-backdrop-filter: blur(2px) !important;\n  backdrop-filter: blur(2px) !important;\n}\n.create-modal[_ngcontent-%COMP%] {\n  width: min(960px, 100%) !important;\n  max-height: min(86vh, 820px) !important;\n  display: grid !important;\n  grid-template-rows: auto minmax(0, 1fr) !important;\n  border: 1px solid #cbd5e1 !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: 0 24px 70px rgba(15, 23, 42, .28) !important;\n  overflow: hidden !important;\n}\n.create-modal-head[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: flex-start !important;\n  justify-content: space-between !important;\n  gap: 20px !important;\n  padding: 22px 26px !important;\n  border-bottom: 1px solid var(--%NS%office-line) !important;\n  background: #fff !important;\n}\n.create-modal-head[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  color: var(--%NS%office-text) !important;\n  font-size: 24px !important;\n  font-weight: 800 !important;\n}\n.create-modal-head[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 5px 0 0 !important;\n  color: var(--%NS%office-muted) !important;\n  font-size: 14px !important;\n}\n.create-modal-close[_ngcontent-%COMP%] {\n  width: 38px !important;\n  height: 38px !important;\n  min-width: 38px !important;\n  border: 1px solid #cbd5e1 !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n  color: #334155 !important;\n  font-size: 25px !important;\n  line-height: 1 !important;\n  cursor: pointer !important;\n}\n.create-modal-close[_ngcontent-%COMP%]:hover {\n  background: #f1f5f9 !important;\n  color: #0f172a !important;\n}\n.create-modal[_ngcontent-%COMP%]   .create-panel[_ngcontent-%COMP%] {\n  grid-column: auto !important;\n  width: 100% !important;\n  min-width: 0 !important;\n  margin: 0 !important;\n  padding: 24px 26px 26px !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) 280px !important;\n  gap: 24px !important;\n  background: #f7f9fb !important;\n  overflow-y: auto !important;\n}\n.create-modal[_ngcontent-%COMP%]   .create-main[_ngcontent-%COMP%] {\n  min-width: 0 !important;\n  display: grid !important;\n  align-content: start !important;\n  gap: 20px !important;\n}\n.create-modal[_ngcontent-%COMP%]   .create-title[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: center !important;\n  gap: 14px !important;\n}\n.create-modal[_ngcontent-%COMP%]   .create-title[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .create-side[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .member-head[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .admin-list[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%] {\n  margin: 0 !important;\n}\n.create-modal[_ngcontent-%COMP%]   .create-title[_ngcontent-%COMP%]   p[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .member-head[_ngcontent-%COMP%]   p[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .create-side[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 4px 0 0 !important;\n  color: var(--%NS%office-muted) !important;\n}\n.create-modal[_ngcontent-%COMP%]   .group-photo[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .preview-icon[_ngcontent-%COMP%] {\n  width: 58px !important;\n  height: 58px !important;\n  min-width: 58px !important;\n  border: 0 !important;\n  border-radius: 10px !important;\n  color: #fff !important;\n  display: grid !important;\n  place-items: center !important;\n  font-weight: 800 !important;\n  overflow: hidden !important;\n  cursor: pointer !important;\n}\n.create-modal[_ngcontent-%COMP%]   .group-photo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .preview-icon[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  width: 100% !important;\n  height: 100% !important;\n  object-fit: cover !important;\n}\n.create-modal[_ngcontent-%COMP%]   .photo-remove[_ngcontent-%COMP%] {\n  margin-top: 6px !important;\n  border: 0 !important;\n  background: transparent !important;\n  color: #b42318 !important;\n  padding: 0 !important;\n  cursor: pointer !important;\n}\n.create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) 210px !important;\n  gap: 16px !important;\n  padding: 20px !important;\n  border: 1px solid var(--%NS%office-line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n}\n.create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 7px !important;\n  color: #344256 !important;\n  font-size: 14px !important;\n  font-weight: 700 !important;\n}\n.create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%]   label.wide[_ngcontent-%COMP%] {\n  grid-column: 1/-1 !important;\n}\n.create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .member-search-input[_ngcontent-%COMP%] {\n  width: 100% !important;\n  border: 1px solid #bfc9d6 !important;\n  border-radius: 6px !important;\n  background: #fff !important;\n  padding: 11px 12px !important;\n  color: var(--%NS%office-text) !important;\n  font-size: 14px !important;\n  outline: 0 !important;\n  box-sizing: border-box !important;\n}\n.create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%] {\n  resize: vertical !important;\n}\n.create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus, \n.create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]:focus, \n.create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%]:focus, \n.create-modal[_ngcontent-%COMP%]   .member-search-input[_ngcontent-%COMP%]:focus {\n  border-color: var(--%NS%office-blue) !important;\n  box-shadow: 0 0 0 3px rgba(37, 99, 168, .13) !important;\n}\n.create-modal[_ngcontent-%COMP%]   .member-zone[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 12px !important;\n  padding: 20px !important;\n  border: 1px solid var(--%NS%office-line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n}\n.create-modal[_ngcontent-%COMP%]   .member-head[_ngcontent-%COMP%] {\n  display: flex !important;\n  justify-content: space-between !important;\n  gap: 16px !important;\n}\n.create-modal[_ngcontent-%COMP%]   .member-head[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .role-pill[_ngcontent-%COMP%] {\n  height: max-content !important;\n  border-radius: 999px !important;\n  background: #e9f2fb !important;\n  color: var(--%NS%office-blue) !important;\n  padding: 5px 9px !important;\n  font-size: 12px !important;\n  font-weight: 800 !important;\n  white-space: nowrap !important;\n}\n.create-modal[_ngcontent-%COMP%]   .member-list[_ngcontent-%COMP%] {\n  max-height: 180px !important;\n  display: grid !important;\n  gap: 7px !important;\n  overflow: auto !important;\n}\n.create-modal[_ngcontent-%COMP%]   .member-row[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-columns: auto 34px minmax(0, 1fr) auto !important;\n  align-items: center !important;\n  gap: 9px !important;\n  padding: 8px !important;\n  border: 1px solid var(--%NS%office-line) !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n}\n.create-modal[_ngcontent-%COMP%]   .member-row.selected[_ngcontent-%COMP%] {\n  border-color: #8eb1d5 !important;\n  background: #f1f6fb !important;\n}\n.create-modal[_ngcontent-%COMP%]   .member-avatar[_ngcontent-%COMP%] {\n  width: 34px !important;\n  height: 34px !important;\n  border-radius: 50% !important;\n  background: #dce8f5 !important;\n  color: #173754 !important;\n  display: grid !important;\n  place-items: center !important;\n  font-size: 11px !important;\n  font-weight: 800 !important;\n}\n.create-modal[_ngcontent-%COMP%]   .member-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .member-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block !important;\n  overflow: hidden !important;\n  text-overflow: ellipsis !important;\n  white-space: nowrap !important;\n}\n.create-modal[_ngcontent-%COMP%]   .member-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .empty-copy[_ngcontent-%COMP%] {\n  color: var(--%NS%office-muted) !important;\n  font-size: 12px !important;\n}\n.create-modal[_ngcontent-%COMP%]   .create-side[_ngcontent-%COMP%] {\n  min-width: 0 !important;\n  display: grid !important;\n  align-content: start !important;\n  gap: 14px !important;\n  padding: 20px !important;\n  border: 1px solid var(--%NS%office-line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  text-align: left !important;\n}\n.create-modal[_ngcontent-%COMP%]   .preview-icon[_ngcontent-%COMP%] {\n  margin: 0 !important;\n}\n.create-modal[_ngcontent-%COMP%]   .preview-pills[_ngcontent-%COMP%] {\n  display: flex !important;\n  flex-wrap: wrap !important;\n  gap: 7px !important;\n}\n.create-modal[_ngcontent-%COMP%]   .preview-pills[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  border-radius: 999px !important;\n  background: #edf3f9 !important;\n  color: #40536b !important;\n  padding: 5px 9px !important;\n  font-size: 12px !important;\n}\n.create-modal[_ngcontent-%COMP%]   .settings-list[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .admin-list[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 9px !important;\n  padding-top: 12px !important;\n  border-top: 1px solid var(--%NS%office-line) !important;\n}\n.create-modal[_ngcontent-%COMP%]   .settings-list[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .admin-list[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: center !important;\n  gap: 8px !important;\n  color: #344256 !important;\n  font-size: 13px !important;\n}\n.create-modal[_ngcontent-%COMP%]   .save-btn[_ngcontent-%COMP%], \n.create-modal[_ngcontent-%COMP%]   .cancel-btn[_ngcontent-%COMP%] {\n  min-height: 42px !important;\n  border-radius: 6px !important;\n  font-size: 14px !important;\n  font-weight: 800 !important;\n  cursor: pointer !important;\n}\n.create-modal[_ngcontent-%COMP%]   .save-btn[_ngcontent-%COMP%] {\n  border: 0 !important;\n  background: var(--%NS%office-blue) !important;\n  color: #fff !important;\n}\n.create-modal[_ngcontent-%COMP%]   .save-btn[_ngcontent-%COMP%]:disabled {\n  background: #94a3b8 !important;\n  cursor: not-allowed !important;\n}\n.create-modal[_ngcontent-%COMP%]   .cancel-btn[_ngcontent-%COMP%] {\n  border: 1px solid #bfc9d6 !important;\n  background: #fff !important;\n  color: #344256 !important;\n}\n@media (max-width: 760px) {\n  .create-modal-backdrop[_ngcontent-%COMP%] {\n    padding: 10px !important;\n  }\n  .create-modal[_ngcontent-%COMP%] {\n    max-height: 94vh !important;\n  }\n  .create-modal[_ngcontent-%COMP%]   .create-panel[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n    padding: 18px !important;\n  }\n  .create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n  .create-modal[_ngcontent-%COMP%]   .form-grid[_ngcontent-%COMP%]   label.wide[_ngcontent-%COMP%] {\n    grid-column: auto !important;\n  }\n  .create-modal-head[_ngcontent-%COMP%] {\n    padding: 18px !important;\n  }\n}\n.switch-group-section[_ngcontent-%COMP%] {\n  grid-row: 4 !important;\n  margin: 0 45px 30px !important;\n  padding: 24px !important;\n  border: 1px solid var(--%NS%office-line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  box-shadow: 0 2px 8px rgba(15, 23, 42, .05) !important;\n}\n.switch-group-heading[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: space-between !important;\n  gap: 18px !important;\n  margin-bottom: 18px !important;\n}\n.switch-group-heading[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  color: var(--%NS%office-text) !important;\n  font-size: 21px !important;\n  font-weight: 800 !important;\n}\n.switch-group-heading[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 5px 0 0 !important;\n  color: var(--%NS%office-muted) !important;\n  font-size: 13px !important;\n}\n.switch-group-heading[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  border-radius: 999px !important;\n  background: #edf3f9 !important;\n  color: #40536b !important;\n  padding: 6px 10px !important;\n  font-size: 12px !important;\n  font-weight: 800 !important;\n  white-space: nowrap !important;\n}\n.account-switch-list[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;\n  gap: 12px !important;\n}\n.account-switch-card[_ngcontent-%COMP%] {\n  min-width: 0 !important;\n  min-height: 76px !important;\n  display: grid !important;\n  grid-template-columns: 48px minmax(0, 1fr) auto !important;\n  align-items: center !important;\n  gap: 13px !important;\n  padding: 13px 15px !important;\n  border: 1px solid #cbd5e1 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: var(--%NS%office-text) !important;\n  text-align: left !important;\n  cursor: pointer !important;\n  transition:\n    border-color .18s ease,\n    background .18s ease,\n    box-shadow .18s ease !important;\n}\n.account-switch-card[_ngcontent-%COMP%]:hover {\n  border-color: #7da2c8 !important;\n  background: #f7fbff !important;\n}\n.account-switch-card.selected[_ngcontent-%COMP%] {\n  border-color: var(--%NS%office-blue) !important;\n  background: #f1f6fb !important;\n  box-shadow: 0 0 0 2px rgba(37, 99, 168, .10) !important;\n}\n.account-switch-avatar[_ngcontent-%COMP%] {\n  width: 48px !important;\n  height: 48px !important;\n  display: grid !important;\n  place-items: center !important;\n  border-radius: 10px !important;\n  background: #29477e;\n  color: #fff !important;\n  font-size: 14px !important;\n  font-weight: 900 !important;\n  overflow: hidden !important;\n}\n.account-switch-avatar.user-avatar[_ngcontent-%COMP%] {\n  border-radius: 50% !important;\n  background: #dce8f5 !important;\n  color: #173754 !important;\n}\n.account-switch-avatar[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  width: 100% !important;\n  height: 100% !important;\n  object-fit: cover !important;\n}\n.account-switch-copy[_ngcontent-%COMP%] {\n  min-width: 0 !important;\n}\n.account-switch-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n.account-switch-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block !important;\n  overflow: hidden !important;\n  text-overflow: ellipsis !important;\n  white-space: nowrap !important;\n}\n.account-switch-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 15px !important;\n}\n.account-switch-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  margin-top: 5px !important;\n  color: var(--%NS%office-muted) !important;\n  font-size: 12px !important;\n}\n.current-account-badge[_ngcontent-%COMP%], \n.switch-account-action[_ngcontent-%COMP%] {\n  border-radius: 999px !important;\n  padding: 5px 9px !important;\n  font-size: 11px !important;\n  font-weight: 800 !important;\n  white-space: nowrap !important;\n}\n.current-account-badge[_ngcontent-%COMP%] {\n  background: #dff5e8 !important;\n  color: #157347 !important;\n}\n.switch-account-action[_ngcontent-%COMP%] {\n  color: var(--%NS%office-blue) !important;\n}\n.groups-grid[_ngcontent-%COMP%] {\n  grid-row: 5 !important;\n}\n@media (max-width: 850px) {\n  .account-switch-list[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n}\n@media (max-width: 700px) {\n  .switch-group-section[_ngcontent-%COMP%] {\n    margin: 0 18px 24px !important;\n    padding: 18px !important;\n  }\n  .switch-group-heading[_ngcontent-%COMP%] {\n    align-items: flex-start !important;\n  }\n  .account-switch-card[_ngcontent-%COMP%] {\n    grid-template-columns: 42px minmax(0, 1fr) auto !important;\n    padding: 11px !important;\n  }\n  .account-switch-avatar[_ngcontent-%COMP%] {\n    width: 42px !important;\n    height: 42px !important;\n  }\n  .switch-account-action[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n}\n.sync-main[_ngcontent-%COMP%] {\n  grid-template-rows: 104px auto auto auto auto !important;\n}\n.group-summary-grid[_ngcontent-%COMP%] {\n  grid-row: 2 !important;\n  margin-bottom: 24px !important;\n}\n.switch-group-section[_ngcontent-%COMP%] {\n  grid-row: 3 !important;\n  margin-bottom: 30px !important;\n}\n.groups-section-title[_ngcontent-%COMP%] {\n  grid-row: 4 !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 12px !important;\n  margin: 0 45px 18px !important;\n  color: var(--%NS%office-text) !important;\n  font-size: 22px !important;\n  font-weight: 800 !important;\n}\n.groups-section-title[_ngcontent-%COMP%]:after {\n  content: "" !important;\n  flex: 1 !important;\n  height: 1px !important;\n  background: var(--%NS%office-line) !important;\n}\n.groups-section-heading[_ngcontent-%COMP%] {\n  grid-row: 4 !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 16px !important;\n  margin: 0 45px 18px !important;\n}\n.groups-section-heading[_ngcontent-%COMP%]   .groups-section-title[_ngcontent-%COMP%] {\n  flex: 1 !important;\n  margin: 0 !important;\n}\n.groups-section-heading[_ngcontent-%COMP%]   .filter-box[_ngcontent-%COMP%] {\n  grid-column: auto !important;\n  justify-self: auto !important;\n  flex: 0 0 auto !important;\n  margin: 0 !important;\n}\n.groups-grid[_ngcontent-%COMP%] {\n  grid-row: 5 !important;\n  align-items: stretch !important;\n}\n.group-card-link[_ngcontent-%COMP%] {\n  height: 100% !important;\n  box-sizing: border-box !important;\n}\n@media (max-width: 700px) {\n  .sync-main[_ngcontent-%COMP%] {\n    grid-template-rows: auto auto auto auto auto !important;\n  }\n  .groups-section-heading[_ngcontent-%COMP%] {\n    order: 5 !important;\n    grid-row: auto !important;\n    margin: 28px 18px 18px !important;\n    gap: 8px !important;\n  }\n  .groups-section-heading[_ngcontent-%COMP%]   .groups-section-title[_ngcontent-%COMP%] {\n    margin: 0 !important;\n    font-size: 19px !important;\n  }\n  .groups-section-heading[_ngcontent-%COMP%]   .filter-box[_ngcontent-%COMP%] {\n    margin-left: auto !important;\n  }\n}\n.mobile-group-nav[_ngcontent-%COMP%], \n.mobile-card-actions[_ngcontent-%COMP%] {\n  display: none !important;\n}\n@media (max-width: 700px) {\n  [_nghost-%COMP%] {\n    --%NS%mobile-navy:#063e8f;\n    --%NS%mobile-bg:#f3f8fe;\n    --%NS%mobile-line:#bcc9da;\n    background: var(--%NS%mobile-bg) !important;\n  }\n  .sync-shell[_ngcontent-%COMP%], \n   .sync-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n    display: block !important;\n    height: auto !important;\n    min-height: 100% !important;\n    background: var(--%NS%mobile-bg) !important;\n  }\n  .group-workspace-breadcrumb[_ngcontent-%COMP%] {\n    position: relative !important;\n    height: 59px !important;\n    padding: 0 30px !important;\n    background: #edf6ff !important;\n    border-bottom: 1px solid #c9d5e2 !important;\n    color: var(--%NS%mobile-navy) !important;\n    font-size: 15px !important;\n    gap: 0 !important;\n  }\n  .group-workspace-breadcrumb[_ngcontent-%COMP%]:before {\n    content: "\\2190    Back";\n    font-size: 15px !important;\n    font-weight: 500 !important;\n  }\n  .group-workspace-breadcrumb[_ngcontent-%COMP%]    > *[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .sync-main[_ngcontent-%COMP%] {\n    display: flex !important;\n    flex-direction: column !important;\n    min-height: calc(100vh - 137px) !important;\n    height: auto !important;\n    overflow: visible !important;\n    padding-bottom: 128px !important;\n    background: var(--%NS%mobile-bg) !important;\n  }\n  .sync-topbar[_ngcontent-%COMP%], \n   .clean-title-row[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .overview-head[_ngcontent-%COMP%] {\n    display: block !important;\n    order: 1 !important;\n    padding: 29px 18px 0 !important;\n  }\n  .overview-head[_ngcontent-%COMP%]   .breadcrumb[_ngcontent-%COMP%] {\n    display: flex !important;\n    align-items: center !important;\n    gap: 8px !important;\n    margin: 0 0 8px !important;\n    color: #263447 !important;\n    font-size: 12px !important;\n  }\n  .overview-head[_ngcontent-%COMP%]   .breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n    color: #263447 !important;\n    text-decoration: none !important;\n  }\n  .overview-head[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n    margin: 0 !important;\n    color: var(--%NS%mobile-navy) !important;\n    font-size: 25px !important;\n    line-height: 1.15 !important;\n    font-weight: 500 !important;\n  }\n  .overview-head[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%]    > p[_ngcontent-%COMP%]:last-child {\n    display: none !important;\n  }\n  .overview-head[_ngcontent-%COMP%]    > .create-btn[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .group-summary-grid[_ngcontent-%COMP%] {\n    display: block !important;\n    order: 2 !important;\n    margin: 29px 18px 0 !important;\n  }\n  .group-summary-card[_ngcontent-%COMP%] {\n    min-height: 109px !important;\n    height: 109px !important;\n    padding: 24px 22px !important;\n    border: 1px solid var(--%NS%mobile-line) !important;\n    border-radius: 9px !important;\n    box-shadow: 0 3px 12px rgba(55, 79, 110, .07) !important;\n    background: #fff !important;\n    gap: 13px !important;\n  }\n  .group-summary-card[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n    color: #182337 !important;\n    font-size: 12px !important;\n    letter-spacing: .04em !important;\n    font-weight: 500 !important;\n  }\n  .group-summary-card[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n    color: var(--%NS%mobile-navy) !important;\n    font-size: 28px !important;\n    font-weight: 500 !important;\n  }\n  .clean-actions[_ngcontent-%COMP%] {\n    display: flex !important;\n    flex-direction: column !important;\n    order: 3 !important;\n    gap: 17px !important;\n    margin: 26px 18px 0 !important;\n  }\n  .clean-actions[_ngcontent-%COMP%]   .group-search[_ngcontent-%COMP%] {\n    display: flex !important;\n    width: 100% !important;\n    height: 51px !important;\n    min-height: 51px !important;\n    box-sizing: border-box !important;\n    border: 1px solid var(--%NS%mobile-line) !important;\n    border-radius: 8px !important;\n    background: #edf6ff !important;\n    padding: 0 14px !important;\n    gap: 10px !important;\n    color: #667489 !important;\n  }\n  .clean-actions[_ngcontent-%COMP%]   .group-search[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    font-size: 21px !important;\n  }\n  .clean-actions[_ngcontent-%COMP%]   .group-search[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n    width: 100% !important;\n    height: 100% !important;\n    padding: 0 !important;\n    background: transparent !important;\n    border: 0 !important;\n    box-shadow: none !important;\n    color: #334155 !important;\n    font-size: 15px !important;\n  }\n  .clean-actions[_ngcontent-%COMP%]   .create-btn[_ngcontent-%COMP%] {\n    display: flex !important;\n    align-items: center !important;\n    justify-content: center !important;\n    width: 100% !important;\n    height: 53px !important;\n    min-height: 53px !important;\n    border: 1px solid #002f77 !important;\n    border-radius: 8px !important;\n    background: var(--%NS%mobile-navy) !important;\n    box-shadow: none !important;\n    font-size: 17px !important;\n    font-weight: 500 !important;\n    gap: 12px !important;\n  }\n  .clean-actions[_ngcontent-%COMP%]   .create-btn[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    font-size: 25px !important;\n    line-height: 1 !important;\n  }\n  .switch-group-section[_ngcontent-%COMP%] {\n    display: block !important;\n    order: 4 !important;\n    margin: 27px 18px 0 !important;\n    padding: 0 !important;\n    border: 0 !important;\n    border-radius: 0 !important;\n    background: transparent !important;\n    box-shadow: none !important;\n  }\n  .switch-group-heading[_ngcontent-%COMP%] {\n    margin: 0 0 16px !important;\n    align-items: center !important;\n  }\n  .switch-group-heading[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n    font-size: 19px !important;\n    color: #080d16 !important;\n    font-weight: 500 !important;\n  }\n  .switch-group-heading[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .switch-group-heading[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n    padding: 7px 14px !important;\n    background: #e8f2fc !important;\n    color: #303b4b !important;\n    font-size: 12px !important;\n    font-weight: 400 !important;\n  }\n  .account-switch-list[_ngcontent-%COMP%] {\n    display: grid !important;\n    grid-template-columns: 1fr !important;\n    gap: 14px !important;\n  }\n  .account-switch-card[_ngcontent-%COMP%] {\n    min-height: 82px !important;\n    box-sizing: border-box !important;\n    padding: 12px 18px !important;\n    border: 1px solid var(--%NS%mobile-line) !important;\n    border-radius: 8px !important;\n    background: #fff !important;\n    box-shadow: none !important;\n  }\n  .account-switch-card.selected[_ngcontent-%COMP%] {\n    border: 2px solid var(--%NS%mobile-navy) !important;\n    background: #fff !important;\n    box-shadow: none !important;\n  }\n  .account-switch-avatar[_ngcontent-%COMP%] {\n    width: 45px !important;\n    height: 45px !important;\n    border-radius: 50% !important;\n    background: #e7eef7 !important;\n    color: var(--%NS%mobile-navy) !important;\n  }\n  .account-switch-card[_ngcontent-%COMP%]:not(.selected)   .account-switch-avatar[_ngcontent-%COMP%] {\n    border-radius: 6px !important;\n  }\n  .account-switch-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n    font-size: 16px !important;\n    font-weight: 600 !important;\n    color: #070b12 !important;\n  }\n  .account-switch-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n    margin-top: 4px !important;\n    font-size: 12px !important;\n    color: #293444 !important;\n  }\n  .current-account-badge[_ngcontent-%COMP%] {\n    background: #b7cdfc !important;\n    color: #38527e !important;\n    font-weight: 400 !important;\n  }\n  .groups-section-title[_ngcontent-%COMP%] {\n    display: flex !important;\n    order: 5 !important;\n    margin: 28px 18px 18px !important;\n    color: #080d16 !important;\n    font-size: 19px !important;\n    font-weight: 500 !important;\n  }\n  .groups-section-title[_ngcontent-%COMP%]:after {\n    display: none !important;\n  }\n  .filter-box[_ngcontent-%COMP%] {\n    display: flex !important;\n    align-items: center !important;\n    justify-content: center !important;\n    gap: 5px !important;\n    margin-left: auto !important;\n    width: auto !important;\n    min-width: 0 !important;\n    height: 31px !important;\n    padding: 0 13px !important;\n    border: 0 !important;\n    border-radius: 999px !important;\n    background: #e8f2fc !important;\n    font-size: 12px !important;\n    font-weight: 400 !important;\n  }\n  .filter-box[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .groups-grid[_ngcontent-%COMP%] {\n    display: grid !important;\n    order: 6 !important;\n    grid-template-columns: 1fr !important;\n    gap: 17px !important;\n    padding: 0 18px 24px !important;\n  }\n  .group-card-link[_ngcontent-%COMP%] {\n    min-height: 244px !important;\n    height: auto !important;\n    padding: 22px !important;\n    border: 1px solid var(--%NS%mobile-line) !important;\n    border-radius: 8px !important;\n    box-shadow: 0 3px 12px rgba(55, 79, 110, .07) !important;\n    background: #fff !important;\n  }\n  .group-card-link[_ngcontent-%COMP%]   .card-top[_ngcontent-%COMP%] {\n    margin-bottom: 18px !important;\n  }\n  .group-card-link[_ngcontent-%COMP%]   .group-card-photo[_ngcontent-%COMP%], \n   .group-card-link[_ngcontent-%COMP%]   .group-icon[_ngcontent-%COMP%] {\n    width: 62px !important;\n    height: 62px !important;\n    border-radius: 12px !important;\n  }\n  .group-card-link[_ngcontent-%COMP%]   .activity-pill[_ngcontent-%COMP%] {\n    padding: 7px 14px !important;\n    background: #edf6ff !important;\n    color: #405b83 !important;\n    font-weight: 400 !important;\n  }\n  .group-card-link[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n    margin: 0 0 9px !important;\n    font-size: 19px !important;\n    font-weight: 500 !important;\n  }\n  .group-card-link[_ngcontent-%COMP%]   .member-line[_ngcontent-%COMP%] {\n    display: flex !important;\n    margin: 0 !important;\n    padding: 0 !important;\n    justify-content: flex-start !important;\n    gap: 18px !important;\n    color: #1e2a3b !important;\n    font-size: 12px !important;\n    font-weight: 400 !important;\n  }\n  .mobile-card-actions[_ngcontent-%COMP%] {\n    display: grid !important;\n    grid-template-columns: 1fr 1fr !important;\n    gap: 9px !important;\n    margin-top: auto !important;\n    padding-top: 28px !important;\n  }\n  .mobile-card-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    height: 38px !important;\n    border: 1px solid var(--%NS%mobile-navy) !important;\n    border-radius: 8px !important;\n    background: #fff !important;\n    color: var(--%NS%mobile-navy) !important;\n    font-size: 12px !important;\n    cursor: pointer !important;\n  }\n  .mobile-card-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:last-child {\n    background: var(--%NS%mobile-navy) !important;\n    color: #fff !important;\n  }\n  .mobile-group-nav[_ngcontent-%COMP%] {\n    position: fixed !important;\n    z-index: 20 !important;\n    left: 0 !important;\n    right: 0 !important;\n    bottom: 59px !important;\n    height: 61px !important;\n    display: grid !important;\n    grid-template-columns: repeat(3, 1fr) !important;\n    border-top: 1px solid #bdc9d9 !important;\n    background: #edf6ff !important;\n  }\n  .mobile-group-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    position: relative !important;\n    display: grid !important;\n    place-items: center !important;\n    align-content: center !important;\n    gap: 3px !important;\n    border: 0 !important;\n    background: transparent !important;\n    color: #182337 !important;\n    font-size: 10px !important;\n    font-weight: 400 !important;\n    cursor: pointer !important;\n  }\n  .mobile-group-nav[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    font-size: 25px !important;\n    line-height: 22px !important;\n    color: #111b2b !important;\n  }\n  .mobile-group-nav[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%], \n   .mobile-group-nav[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    color: var(--%NS%mobile-navy) !important;\n  }\n  .mobile-group-nav[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n    position: absolute !important;\n    top: 8px !important;\n    right: calc(50% - 20px) !important;\n    width: 14px !important;\n    height: 14px !important;\n    display: grid !important;\n    place-items: center !important;\n    border-radius: 50% !important;\n    background: var(--%NS%mobile-navy) !important;\n    color: #fff !important;\n    font-size: 9px !important;\n    font-style: normal !important;\n  }\n}\n@media (max-width: 700px) {\n  .sync-shell[_ngcontent-%COMP%], \n   .sync-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n    display: block !important;\n    min-height: 100% !important;\n    background: #fff !important;\n  }\n  .group-workspace-breadcrumb[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .sync-main[_ngcontent-%COMP%] {\n    min-height: calc(100vh - 78px) !important;\n    padding-bottom: 128px !important;\n    background: #fff !important;\n  }\n  .overview-head[_ngcontent-%COMP%] {\n    padding-top: 27px !important;\n  }\n}\n.sync-shell.header-entry[_ngcontent-%COMP%], \n.sync-shell.header-entry.sidebar-collapsed[_ngcontent-%COMP%] {\n  grid-template-columns: minmax(0, 1fr) !important;\n  grid-template-rows: minmax(0, 1fr) !important;\n}\n.sync-shell.header-entry[_ngcontent-%COMP%]   .group-workspace-breadcrumb[_ngcontent-%COMP%], \n.sync-shell.header-entry[_ngcontent-%COMP%]   .sync-sidebar[_ngcontent-%COMP%], \n.sync-shell.header-entry[_ngcontent-%COMP%]   .sidebar-backdrop[_ngcontent-%COMP%], \n.sync-shell.header-entry[_ngcontent-%COMP%]   .sidebar-open-button[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.sync-shell.header-entry[_ngcontent-%COMP%]   .sync-main[_ngcontent-%COMP%] {\n  grid-column: 1 !important;\n  grid-row: 1 !important;\n}\n@media (max-width: 700px) {\n  [_nghost-%COMP%] {\n    display: block !important;\n    height: auto !important;\n    min-height: 0 !important;\n    margin: 0 !important;\n    padding: 0 !important;\n    transform: none !important;\n  }\n  .sync-shell.header-entry[_ngcontent-%COMP%], \n   .sync-shell.header-entry.sidebar-collapsed[_ngcontent-%COMP%] {\n    display: block !important;\n    width: 100% !important;\n    height: auto !important;\n    min-height: 0 !important;\n    margin: 0 !important;\n    padding: 0 !important;\n    overflow: visible !important;\n    transform: none !important;\n  }\n  .sync-shell.header-entry[_ngcontent-%COMP%]   .sync-main[_ngcontent-%COMP%] {\n    display: flex !important;\n    position: static !important;\n    grid-column: auto !important;\n    grid-row: auto !important;\n    width: 100% !important;\n    height: auto !important;\n    min-height: 0 !important;\n    margin: 0 !important;\n    padding: 0 0 24px !important;\n    overflow: visible !important;\n    transform: none !important;\n    align-content: flex-start !important;\n    justify-content: flex-start !important;\n  }\n  .sync-shell.header-entry[_ngcontent-%COMP%]   .overview-head[_ngcontent-%COMP%] {\n    display: block !important;\n    position: static !important;\n    width: auto !important;\n    margin: 0 !important;\n    padding: 18px 18px 0 !important;\n    transform: none !important;\n  }\n  .sync-shell.header-entry[_ngcontent-%COMP%]   .group-summary-grid[_ngcontent-%COMP%] {\n    margin: 24px 18px 0 !important;\n  }\n  .sync-shell.header-entry[_ngcontent-%COMP%]   .clean-actions[_ngcontent-%COMP%] {\n    margin: 18px 18px 0 !important;\n  }\n}\n.invite-reference-page[_ngcontent-%COMP%] {\n  display: none;\n}\n.mobile-group-tabs[_ngcontent-%COMP%] {\n  display: none;\n}\n@media (max-width: 700px) {\n  .sync-shell[_ngcontent-%COMP%]   .mobile-group-nav[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .sync-shell.invite-view[_ngcontent-%COMP%]   .group-invite-phone[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .sync-shell.invite-view[_ngcontent-%COMP%]   .sync-main[_ngcontent-%COMP%] {\n    padding-bottom: 28px !important;\n    background: #f7f8ff !important;\n  }\n  .sync-shell.invite-view[_ngcontent-%COMP%]   .invite-reference-page[_ngcontent-%COMP%] {\n    display: block !important;\n    order: 1 !important;\n    padding: 25px 23px 28px !important;\n    color: #07152f !important;\n  }\n  .sync-shell.invite-view[_ngcontent-%COMP%]   .overview-head[_ngcontent-%COMP%], \n   .sync-shell.invite-view[_ngcontent-%COMP%]   .clean-actions[_ngcontent-%COMP%], \n   .sync-shell.invite-view[_ngcontent-%COMP%]   .group-summary-grid[_ngcontent-%COMP%], \n   .sync-shell.invite-view[_ngcontent-%COMP%]   .switch-group-section[_ngcontent-%COMP%], \n   .sync-shell.invite-view[_ngcontent-%COMP%]   .groups-section-heading[_ngcontent-%COMP%], \n   .sync-shell.invite-view[_ngcontent-%COMP%]   .groups-grid[_ngcontent-%COMP%], \n   .sync-shell.invite-view[_ngcontent-%COMP%]   .activity-section[_ngcontent-%COMP%], \n   .sync-shell.invite-view[_ngcontent-%COMP%]   .invites-panel[_ngcontent-%COMP%], \n   .sync-shell.invite-view[_ngcontent-%COMP%]   .status[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .invite-reference-breadcrumb[_ngcontent-%COMP%] {\n    display: flex !important;\n    align-items: center !important;\n    gap: 14px !important;\n    margin: 0 0 39px !important;\n    font-size: 16px !important;\n    letter-spacing: .02em !important;\n    color: #121b2d !important;\n  }\n  .invite-reference-breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n    color: inherit !important;\n    text-decoration: none !important;\n  }\n  .invite-reference-breadcrumb[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    color: #697386 !important;\n    font-size: 23px !important;\n    font-weight: 300 !important;\n  }\n  .invite-reference-breadcrumb[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n    font-weight: 700 !important;\n  }\n  .mobile-group-tabs[_ngcontent-%COMP%] {\n    display: flex !important;\n    align-items: center !important;\n    gap: 0 !important;\n    margin: 0 0 24px !important;\n    border-bottom: 1px solid #c8d2e1 !important;\n  }\n  .mobile-group-tabs[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    flex: 1 !important;\n    min-height: 40px !important;\n    border: 0 !important;\n    border-bottom: 3px solid transparent !important;\n    background: transparent !important;\n    color: #59677e !important;\n    font-size: 14px !important;\n    font-weight: 600 !important;\n    cursor: pointer !important;\n  }\n  .mobile-group-tabs[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n    border-bottom-color: #c90013 !important;\n    color: #c90013 !important;\n  }\n  .overview-head[_ngcontent-%COMP%]   .mobile-group-tabs[_ngcontent-%COMP%] {\n    margin-top: 20px !important;\n  }\n  .invite-reference-breadcrumb[_ngcontent-%COMP%]    + .mobile-group-tabs[_ngcontent-%COMP%] {\n    margin-top: -18px !important;\n    margin-bottom: 30px !important;\n  }\n  .invite-reference-heading[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n    margin: 0 !important;\n    font-size: 31px !important;\n    line-height: 1.1 !important;\n    font-weight: 700 !important;\n    letter-spacing: -.03em !important;\n  }\n  .invite-reference-heading[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    margin: 13px 0 0 !important;\n    color: #3e4655 !important;\n    font-size: 20px !important;\n    line-height: 1.35 !important;\n  }\n  .invite-reference-section-head[_ngcontent-%COMP%] {\n    display: flex !important;\n    align-items: center !important;\n    justify-content: space-between !important;\n    gap: 12px !important;\n    margin: 38px 0 22px !important;\n  }\n  .invite-reference-section-head[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n    margin: 0 !important;\n    font-size: 25px !important;\n    line-height: 1.15 !important;\n    font-weight: 700 !important;\n    letter-spacing: -.025em !important;\n  }\n  .invite-reference-section-head[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    flex: 0 0 auto !important;\n    border-radius: 999px !important;\n    padding: 9px 17px !important;\n    background: #dbe8ff !important;\n    color: #7890ba !important;\n    font-size: 14px !important;\n    font-weight: 700 !important;\n    letter-spacing: .03em !important;\n  }\n  .invite-reference-empty[_ngcontent-%COMP%] {\n    min-height: 405px !important;\n    display: flex !important;\n    flex-direction: column !important;\n    align-items: center !important;\n    justify-content: center !important;\n    padding: 25px 18px !important;\n    border: 1px solid #bac3d0 !important;\n    border-radius: 11px !important;\n    background: #fff !important;\n    box-shadow: 0 2px 4px rgba(33, 49, 79, .08) !important;\n    text-align: center !important;\n  }\n  .invite-reference-envelope[_ngcontent-%COMP%] {\n    width: 93px !important;\n    height: 93px !important;\n    display: grid !important;\n    place-items: center !important;\n    border-radius: 18px !important;\n    background: #edf3ff !important;\n    color: #071c4d !important;\n  }\n  .invite-reference-envelope[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n    width: 42px !important;\n    height: 42px !important;\n    fill: none !important;\n    stroke: currentColor !important;\n    stroke-width: 1.7 !important;\n    stroke-linejoin: round !important;\n    stroke-linecap: round !important;\n  }\n  .invite-reference-empty[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n    margin: 39px 0 10px !important;\n    font-size: 26px !important;\n    line-height: 1.15 !important;\n    font-weight: 700 !important;\n    letter-spacing: -.02em !important;\n  }\n  .invite-reference-empty[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    margin: 0 !important;\n    color: #303743 !important;\n    font-size: 20px !important;\n    line-height: 1.4 !important;\n  }\n  .discover-groups-button[_ngcontent-%COMP%] {\n    display: flex !important;\n    align-items: center !important;\n    justify-content: center !important;\n    gap: 13px !important;\n    width: 252px !important;\n    height: 57px !important;\n    margin-top: 25px !important;\n    border: 1px solid #020f2d !important;\n    border-radius: 16px !important;\n    background: #031c4b !important;\n    color: #fff !important;\n    font-size: 17px !important;\n    font-weight: 600 !important;\n    letter-spacing: .02em !important;\n    cursor: pointer !important;\n  }\n  .discover-groups-button[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n    width: 21px !important;\n    height: 21px !important;\n    fill: none !important;\n    stroke: currentColor !important;\n    stroke-width: 2 !important;\n    stroke-linecap: round !important;\n  }\n  .invite-reference-help[_ngcontent-%COMP%] {\n    margin-top: 34px !important;\n    padding: 33px 35px 34px !important;\n    border-radius: 11px !important;\n    background: #193662 !important;\n    color: #fff !important;\n  }\n  .help-title[_ngcontent-%COMP%] {\n    display: flex !important;\n    align-items: center !important;\n    gap: 18px !important;\n  }\n  .help-title[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    width: 28px !important;\n    height: 28px !important;\n    display: grid !important;\n    place-items: center !important;\n    border: 3px solid #f00012 !important;\n    border-radius: 50% !important;\n    color: #f00012 !important;\n    font-size: 19px !important;\n    font-weight: 700 !important;\n  }\n  .help-title[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n    margin: 0 !important;\n    font-size: 27px !important;\n    font-weight: 700 !important;\n  }\n  .invite-reference-help[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    margin: 21px 0 19px !important;\n    color: #91a9d2 !important;\n    font-size: 20px !important;\n    line-height: 1.7 !important;\n  }\n  .invite-reference-help[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n    color: #f00012 !important;\n    font-size: 19px !important;\n    font-weight: 600 !important;\n    text-decoration: none !important;\n  }\n  .invite-reference-help[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    font-size: 24px !important;\n    margin-left: 5px !important;\n  }\n  .invite-reference-list[_ngcontent-%COMP%] {\n    display: grid !important;\n    gap: 12px !important;\n  }\n  .invite-reference-request[_ngcontent-%COMP%] {\n    display: grid !important;\n    grid-template-columns: 54px minmax(0, 1fr) !important;\n    gap: 14px !important;\n    padding: 18px !important;\n    border: 1px solid #bac3d0 !important;\n    border-radius: 11px !important;\n    background: #fff !important;\n  }\n  .invite-reference-avatar[_ngcontent-%COMP%] {\n    width: 54px !important;\n    height: 54px !important;\n    display: grid !important;\n    place-items: center !important;\n    border-radius: 14px !important;\n    color: #fff !important;\n    font-weight: 700 !important;\n  }\n  .invite-reference-request[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n    font-size: 18px !important;\n  }\n  .invite-reference-request[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    margin: 5px 0 0 !important;\n    color: #4c5668 !important;\n  }\n  .invite-reference-actions[_ngcontent-%COMP%] {\n    grid-column: 1/-1 !important;\n    display: flex !important;\n    justify-content: flex-end !important;\n    gap: 9px !important;\n  }\n  .invite-reference-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    border: 1px solid #031c4b !important;\n    border-radius: 8px !important;\n    padding: 9px 14px !important;\n    background: #fff !important;\n    color: #031c4b !important;\n    font-weight: 600 !important;\n  }\n  .invite-reference-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:last-child {\n    background: #031c4b !important;\n    color: #fff !important;\n  }\n}\n/*# sourceMappingURL=account-groups.page.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountGroupsPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-groups-page", standalone: true, imports: [FormsModule, RouterLink], template: `
    <section class="sync-shell" [class.sidebar-collapsed]="sidebarCollapsed" [class.header-entry]="!showAccountWorkspace" [class.invite-view]="activeMenu === 'invites'">
      <nav class="group-workspace-breadcrumb" aria-label="Group menu controls">
        <button type="button" class="breadcrumb-sidebar-toggle" [attr.aria-label]="sidebarCollapsed ? 'Open group menu' : 'Hide group menu'" (click)="toggleWorkspaceSidebar()">
          <span aria-hidden="true">{{ sidebarCollapsed ? '\u2630' : '\u2039' }}</span>
        </button>
      </nav>
      @if (sidebarOpen) {
        <button type="button" class="sidebar-backdrop" aria-label="Close menu" (click)="closeSidebar()"></button>
      }

      <aside class="sync-sidebar" [class.open]="sidebarOpen" [class.collapsed]="sidebarCollapsed" aria-label="Group navigation">
        <button type="button" class="sidebar-close" aria-label="Hide group menu" (click)="hideSidebar()"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>

        <div class="hub-brand">
          <strong>{{ userGroupTitle() }}</strong>
          <button type="button" class="sidebar-collapse-button" aria-label="Hide group menu" title="Hide menu" (click)="hideSidebar()"><span class="material-symbols-outlined" aria-hidden="true">chevron_left</span></button>
        </div>

        <nav class="clean-side-nav">
          @if (groups.length === 0) {
            <button type="button" class="side-link" aria-label="Create New Group" title="Create New Group" (click)="openCreatePanel()"><span class="material-symbols-outlined" aria-hidden="true">add</span>Create New Group</button>
          } @else {
            <button type="button" [class.active]="activeMenu === 'groups'" aria-label="All Groups" title="All Groups" (click)="showMenu('groups')"><span class="rail-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M16 20v-1.8a3.2 3.2 0 0 0-3.2-3.2H6.2A3.2 3.2 0 0 0 3 18.2V20M9.5 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM17 11a3 3 0 1 0 0-6M17 15c2.4 0 4 1.4 4 3.5V20"/></svg></span>All Groups</button>
          }
          <button type="button" [class.active]="activeMenu === 'invites'" aria-label="Group Invited" title="Group Invited" (click)="showMenu('invites')">
            <span class="rail-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 6h18v12H3zM3 7l9 7 9-7"/></svg></span>
            Group Invited
            <span class="invite-count-badge" aria-label="Pending group invite count">{{ pendingGroupInviteCount }}</span>
          </button>
        </nav>

        <nav class="side-nav">
          <button type="button" class="active" (click)="showMenu('groups')"><span aria-hidden="true">\u{1F465}</span>All Groups</button>
          <button type="button"><span aria-hidden="true">\u25A6</span>Departments</button>
          <button type="button"><span aria-hidden="true">\u21BA</span>Recent Activity</button>
          <button type="button"><span aria-hidden="true">\u25A4</span>Directory</button>
        </nav>

        <div class="side-footer">
          <button type="button"><span aria-hidden="true">\u25A3</span>Archive</button>
          <button type="button"><span aria-hidden="true">?</span>Support</button>
        </div>
      </aside>

      <button type="button" class="sidebar-open-button" aria-label="Open group menu" title="Open menu" (click)="openSidebarMenu()">
        <span aria-hidden="true">&#9776;</span>
      </button>

      <main class="sync-main">
        <section class="clean-title-row">
          <button type="button" class="menu-toggle" aria-label="Open menu" (click)="openSidebar()">
            <span aria-hidden="true">\u2630</span>
          </button>
          <h1>{{ activeMenu === 'groups' ? 'Group Overview' : 'Group Invites' }}</h1>
        </section>

        <section class="clean-actions" [class.hidden-view]="activeMenu !== 'groups'">
          <div class="group-search">
            <span aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.8" cy="10.8" r="6.4"></circle><path d="m15.6 15.6 4.4 4.4"></path></svg></span>
            <input type="text" name="groupSearch" placeholder="Search groups..." [(ngModel)]="groupSearch" />
          </div>
          @if (canManageGroups) {
            <button type="button" class="create-btn" (click)="openCreatePanel()">
              <span aria-hidden="true">+</span>
              Create Group
            </button>
          }
        </section>

        <section class="group-summary-grid" [class.hidden-view]="activeMenu !== 'groups'" aria-label="Group summary">
          <article class="group-summary-card">
            <small>Total Groups</small>
            <strong>{{ groups.length }}</strong>
          </article>
        </section>

        @if (activeMenu === 'groups') {
          <section class="switch-group-section" aria-labelledby="switch-group-title">
            <div class="switch-group-heading">
              <div>
                <h2 id="switch-group-title">Switch Group</h2>
                <p>Choose the account you want to use.</p>
              </div>
              <span>{{ accountContext.isGroupAccount() ? 'Group account' : 'User account' }}</span>
            </div>

            <div class="account-switch-list" role="list" aria-label="Available accounts">
              <button type="button" class="account-switch-card"
                [class.selected]="!accountContext.isGroupAccount()"
                [attr.aria-pressed]="!accountContext.isGroupAccount()"
                (click)="switchToUserAccount()">
                <span class="account-switch-avatar user-avatar" aria-hidden="true">
                  @if (userProfileImage()) { <img [src]="userProfileImage()" alt="" /> }
                  @else { {{ userInitial() }} }
                </span>
                <span class="account-switch-copy">
                  <strong>{{ userAccountName() }}</strong>
                  <small>{{ userAccountEmail() }}</small>
                </span>
                @if (!accountContext.isGroupAccount()) { <span class="current-account-badge">Current</span> }
                @else { <span class="switch-account-action">Switch</span> }
              </button>

              @for (group of activeGroupAccounts; track group.groupId) {
                <button type="button" class="account-switch-card"
                  [class.selected]="accountContext.selectedGroupId() === group.groupId"
                  [attr.aria-pressed]="accountContext.selectedGroupId() === group.groupId"
                  (click)="switchToGroupAccount(group)">
                  <span class="account-switch-avatar" [style.background]="group.color || groupFallbackColor(group.groupId)" aria-hidden="true">
                    @if (group.groupPhotoDataUrl) { <img [src]="group.groupPhotoDataUrl" alt="" /> }
                    @else { {{ initialsFromName(group.name) }} }
                  </span>
                  <span class="account-switch-copy">
                    <strong>{{ group.name }}</strong>
                    <small>Group account \xB7 {{ group.employeeCount }} member{{ group.employeeCount === 1 ? '' : 's' }}</small>
                  </span>
                  @if (accountContext.selectedGroupId() === group.groupId) { <span class="current-account-badge">Current</span> }
                  @else { <span class="switch-account-action">Switch</span> }
                </button>
              }
            </div>
          </section>
        }

        @if (activeMenu === 'groups') {
          <div class="groups-section-heading">
            <h2 class="groups-section-title">All Groups</h2>
            <label class="filter-box">
              <span aria-hidden="true">&#9776;</span>
              <span>Filter</span>
              <select name="groupStatusFilter" [(ngModel)]="groupStatusFilter" aria-label="Filter groups by status">
                <option value="all">All groups</option>
                <option value="active">Active now</option>
                <option value="idle">Idle</option>
                <option value="away">Away</option>
              </select>
            </label>
          </div>
        }

        <header class="sync-topbar">
          <div class="overview-title-copy">
            <h1>{{ activeMenu === 'groups' ? 'Group Overview' : 'Group Invited' }}</h1>
            <p>{{ activeMenu === 'groups' ? 'Manage and synchronize teams across your organization.' : 'Review and respond to your group invitations.' }}</p>
          </div>
          @if (activeMenu === 'groups') {
            <label class="overview-search">
              <span aria-hidden="true">&#128269;</span>
              <input type="search" name="headerGroupSearch" placeholder="Search groups..." [(ngModel)]="groupSearch" />
            </label>
            @if (canManageGroups) {
              <button type="button" class="overview-create-btn" (click)="openCreatePanel()"><span aria-hidden="true">+</span>Create New Group</button>
            }
          }
        </header>

        <section class="overview-head">
          <div>
            <nav class="mobile-group-tabs" aria-label="Group pages">
              <button type="button" [class.active]="activeMenu === 'groups'" (click)="showMenu('groups')">Groups</button>
              <button type="button" [class.active]="activeMenu === 'invites'" (click)="showMenu('invites')">Group Invites</button>
            </nav>
            <h2>{{ userGroupTitle() }}</h2>
            <p>Manage and synchronize teams across your organization.</p>
          </div>
          @if (canManageGroups) {
            <button type="button" class="create-btn" (click)="openCreatePanel()">
              <span aria-hidden="true">+</span>
              Create Group
            </button>
          }
        </section>

        @if (activeMenu === 'groups' && pendingGroupInvites.length > 0) {
          <section class="invite-request-panel" aria-label="Pending group invites">
            <div>
              <h3>Group Invite Requests</h3>
              <p>Review the groups you have been invited to join.</p>
            </div>
            <div class="invite-request-list">
              @for (invite of pendingGroupInvites; track invite.userInviteId) {
                <article class="invite-request-card">
                  <span class="group-icon small" aria-hidden="true">{{ initialsFromName(invite.groupName) }}</span>
                  <span class="invite-request-copy">
                    <strong>{{ invite.groupName }}</strong>
                    <small>Invited by {{ invite.invitedBy || 'Business admin' }}</small>
                  </span>
                  <button type="button" (click)="acceptInvite(invite)" [disabled]="acceptingInviteId === invite.userInviteId">
                    {{ acceptingInviteId === invite.userInviteId ? 'Joining...' : 'Join Group' }}
                  </button>
                </article>
              }
            </div>
          </section>
        }

        @if (activeMenu === 'groups' && canManageGroups && createPanelOpen) {
          <section class="create-modal-backdrop" (click)="resetCreateForm()">
            <div class="create-modal" role="dialog" aria-modal="true" aria-labelledby="create-group-modal-title" (click)="$event.stopPropagation()">
              <header class="create-modal-head">
                <div>
                  <h2 id="create-group-modal-title">Create New Group</h2>
                  <p>Set up the group profile, members, and permissions.</p>
                </div>
                <button type="button" class="create-modal-close" aria-label="Close create group popup" (click)="resetCreateForm()">&times;</button>
              </header>
          <form class="create-panel" (ngSubmit)="createGroup()">
            <div class="create-main">
              <div class="create-title">
                <input #groupPhotoInput type="file" accept="image/*" hidden (change)="onGroupPhotoSelected($event)" />
                <button type="button" class="group-photo" [style.background]="groupColor" (click)="groupPhotoInput.click()" aria-label="Add group photo">
                  @if (groupPhotoDataUrl) {
                    <img [src]="groupPhotoDataUrl" alt="" />
                  } @else {
                    <span>{{ groupInitials }}</span>
                  }
                </button>
                <div>
                  <h3>Create Group</h3>
                  <p>Add details and members before saving the group.</p>
                  @if (groupPhotoDataUrl) {
                    <button type="button" class="photo-remove" (click)="clearGroupPhoto(groupPhotoInput)">Remove photo</button>
                  }
                </div>
              </div>

              <div class="form-grid">
                <label>
                  <span>Group name</span>
                  <input type="text" name="groupName" placeholder="e.g., Engineering Team" [(ngModel)]="newGroupName" />
                </label>
                <label>
                  <span>Privacy</span>
                  <select name="privacy" [(ngModel)]="privacy">
                    <option value="closed">Closed - invite only</option>
                    <option value="open">Open - visible to employees</option>
                  </select>
                </label>
                <label class="wide">
                  <span>About</span>
                  <textarea name="groupAbout" rows="3" placeholder="What this group is for" [(ngModel)]="newGroupAbout"></textarea>
                </label>
              </div>

              <div class="member-zone">
                <div class="member-head">
                  <div>
                    <h4>Add Members</h4>
                    <p>Search employee name or email to add members.</p>
                  </div>
                  <span>{{ selectedMemberIds.size }} selected</span>
                </div>
                <input class="member-search-input" type="text" name="memberSearch" placeholder="Search employees to add" [(ngModel)]="memberSearch" />

                @if (memberSearch.trim()) {
                  <div class="member-list">
                    @for (emp of filteredMembers; track emp.empId) {
                      <label class="member-row" [class.selected]="isMemberSelected(emp.empId)">
                        <input type="checkbox" [checked]="isMemberSelected(emp.empId)" (change)="toggleMember(emp.empId)" />
                        <span class="member-avatar" aria-hidden="true">{{ initials(emp) }}</span>
                        <span class="member-copy">
                          <strong>{{ emp.firstName }} {{ emp.lastName ?? '' }}</strong>
                          <small>{{ emp.primaryEmail }}</small>
                        </span>
                        @if (isGroupAdmin(emp.empId)) {
                          <span class="role-pill">Admin</span>
                        }
                      </label>
                    }
                    @if (filteredMembers.length === 0) {
                      <p class="empty-copy">No employees match your search.</p>
                    }
                  </div>
                } @else {
                  <p class="empty-copy">Search employee name or email to add members.</p>
                }
              </div>
            </div>

            <aside class="create-side">
              <div class="preview-icon" [style.background]="groupColor">
                @if (groupPhotoDataUrl) {
                  <img [src]="groupPhotoDataUrl" alt="" />
                } @else {
                  {{ groupInitials }}
                }
              </div>
              <h3>{{ newGroupName.trim() || 'New Group' }}</h3>
              <p>{{ newGroupAbout.trim() || 'Add an about message so members know why this group exists.' }}</p>
              <div class="preview-pills">
                <span>{{ selectedMemberIds.size }} members</span>
                <span>{{ selectedAdminIds.size || 1 }} admins</span>
              </div>

              <div class="settings-list">
                <label><input type="checkbox" name="requireAdminApproval" [(ngModel)]="requireAdminApproval" /> Admin approval</label>
                <label><input type="checkbox" name="muteByDefault" [(ngModel)]="muteByDefault" /> Mute by default</label>
                <label>Who can send messages<select name="messagePermission" [(ngModel)]="messagePermission"><option value="all-members">All members</option><option value="admins-only">Only admins</option></select></label>
              </div>

              <div class="admin-list">
                  <h4>Group Admins</h4>
                  <p><strong>You</strong> <span class="role-pill">Admin</span></p>
              @if (selectedMembers.length > 0) {
                  @for (emp of selectedMembers; track emp.empId) {
                    <label>
                      <input type="checkbox" [checked]="isGroupAdmin(emp.empId)" (change)="toggleAdmin(emp.empId)" />
                      {{ emp.firstName }} {{ emp.lastName ?? '' }}
                    </label>
                  }
              }
              </div>

              <button type="submit" class="save-btn" [disabled]="savingGroup || !newGroupName.trim()">
                {{ savingGroup ? 'Creating...' : 'Create Group' }}
              </button>
              <button type="button" class="cancel-btn" (click)="resetCreateForm()">Cancel</button>
            </aside>
          </form>
            </div>
          </section>
        }

        @if (managedGroup) {
          <section class="manage-panel" aria-label="Manage group">
            <div class="manage-head">
              <div>
                <h3>Manage {{ managedGroup.name }}</h3>
                <p>Update group image, name, members, and visibility.</p>
              </div>
              <button type="button" class="panel-close-btn" aria-label="Close group manager" (click)="closeManageGroup()"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
            </div>

            <div class="manage-grid">
              <div class="manage-card">
                <h4>Group Details</h4>
                <input #managePhotoInput type="file" accept="image/*" hidden (change)="onManageGroupPhotoSelected($event)" />
                <button type="button" class="manage-photo" [style.background]="managedGroup.color || groupFallbackColor(managedGroup.groupId)" (click)="managePhotoInput.click()" aria-label="Update group image">
                  @if (manageGroupPhotoDataUrl) {
                    <img [src]="manageGroupPhotoDataUrl" alt="" />
                  } @else {
                    <span>{{ initialsFromName(manageGroupName || managedGroup.name) }}</span>
                  }
                </button>
                <div class="manage-actions-row">
                  <button type="button" (click)="managePhotoInput.click()">Add / Update Image</button>
                  <button type="button" (click)="clearManageGroupPhoto(managePhotoInput)">Delete Image</button>
                </div>
                <label>
                  <span>Group Name</span>
                  <input type="text" name="manageGroupName" [(ngModel)]="manageGroupName" />
                </label>
                <label>
                  <span>About</span>
                  <textarea name="manageGroupAbout" rows="3" [(ngModel)]="manageGroupAbout"></textarea>
                </label>
              </div>

              <div class="manage-card">
                <div class="segmented-control" aria-label="Group visibility">
                  <button type="button" [class.active]="managePrivacy === 'open'" (click)="managePrivacy = 'open'">Public</button>
                  <button type="button" [class.active]="managePrivacy === 'closed'" (click)="managePrivacy = 'closed'">Private</button>
                </div>
                <label class="toggle-row">
                  <input type="checkbox" name="manageApproval" [(ngModel)]="manageRequireAdminApproval" />
                  <span>Require admin approval</span>
                </label>
                <label class="toggle-row">
                  <input type="checkbox" name="manageMute" [(ngModel)]="manageMuteByDefault" />
                  <span>Mute new members by default</span>
                </label>
                <label class="toggle-row"><span>Who can send messages</span><select name="manageMessagePermission" [(ngModel)]="manageMessagePermission"><option value="all-members">All members</option><option value="admins-only">Only admins</option></select></label>
                <button type="button" class="save-btn" (click)="saveManagedGroup()" [disabled]="savingManagedGroup">
                  {{ savingManagedGroup ? 'Saving...' : 'Save Group' }}
                </button>
              </div>

              <div class="manage-card wide">
                <h4>Add Group Members</h4>
                <input class="member-search-input" type="text" name="manageMemberSearch" placeholder="Search employee name or email" [(ngModel)]="manageMemberSearch" />
                <div class="member-list compact-list">
                  @for (emp of manageFilteredMembers; track emp.empId) {
                    <label class="member-row" [class.selected]="isManageMemberSelected(emp.empId)">
                      <input type="checkbox" [checked]="isManageMemberSelected(emp.empId)" (change)="toggleManageMember(emp.empId)" />
                      <span class="member-avatar" aria-hidden="true">{{ initials(emp) }}</span>
                      <span class="member-copy">
                        <strong>{{ emp.firstName }} {{ emp.lastName ?? '' }}</strong>
                        <small>{{ emp.primaryEmail }}</small>
                      </span>
                      <span class="role-pill">Add</span>
                    </label>
                  }
                  @if (manageMemberSearch && manageFilteredMembers.length === 0) {
                    <p class="empty-copy">No available employees found.</p>
                  }
                </div>
                <button type="button" class="save-btn" (click)="addManagedMembers()" [disabled]="addingManagedMembers || manageAddMemberIds.size === 0">
                  {{ addingManagedMembers ? 'Sending...' : 'Send Invite Requests' }}
                </button>
              </div>

              <div class="manage-card wide">
                <h4>Current Members</h4>
                <div class="member-list compact-list">
                  @for (emp of managedMembers; track emp.empId) {
                    <div class="member-row selected">
                      <span class="member-avatar" aria-hidden="true">{{ initials(emp) }}</span>
                      <span class="member-copy">
                        <strong>{{ emp.firstName }} {{ emp.lastName ?? '' }}</strong>
                        <small>{{ emp.primaryEmail }}</small>
                      </span>
                      <label class="inline-check">
                        <input type="checkbox" [checked]="isManagedAdmin(emp.empId)" (change)="toggleManagedAdmin(emp.empId)" />
                        Admin
                      </label>
                      <button type="button" class="remove-member-btn" (click)="removeManagedMember(emp)" [disabled]="deletingMemberId === emp.empId">
                        {{ deletingMemberId === emp.empId ? 'Removing...' : 'Delete' }}
                      </button>
                    </div>
                  }
                  @if (managedMembers.length === 0) {
                    <p class="empty-copy">No members found.</p>
                  }
                </div>
              </div>
            </div>
          </section>
        }

        <section class="groups-grid" [class.hidden-view]="activeMenu !== 'groups'" aria-label="Groups list">
          @if (loading && groups.length === 0) {
            @for (item of loadingCards; track item) {
              <article class="group-card skeleton-card" aria-hidden="true">
                <span class="skeleton-block icon"></span>
                <span class="skeleton-block title"></span>
                <span class="skeleton-block line"></span>
                <span class="skeleton-block line short"></span>
                <span class="skeleton-block action"></span>
                <span class="skeleton-block action"></span>
              </article>
            }
          }

          @for (group of filteredGroups; track group.groupId) {
            <article
              class="group-card group-card-link"
              [routerLink]="['/chat']"
              [queryParams]="{ groupId: group.groupId }"
              [attr.aria-label]="'Open chat for ' + group.name"
              tabindex="0">
              <div class="card-top">
                @if (group.groupPhotoDataUrl) {
                  <span
                    class="group-card-photo"
                    [style.background-image]="'url(' + group.groupPhotoDataUrl + ')'"
                    aria-hidden="true">
                  </span>
                } @else {
                  <span class="group-icon" [style.background]="group.color || groupFallbackColor(group.groupId)" aria-hidden="true">
                    {{ initialsFromName(group.name) }}
                  </span>
                }
                <span class="activity-pill" [class.idle]="groupStatusLabel(group) === 'Idle'" [class.away]="groupStatusLabel(group) === 'Away'">{{ groupStatusLabel(group) }}</span>
              </div>
              <h3>{{ group.name }}</h3>
              <div class="member-line">
                <span>&#9823; {{ group.employeeCount }} {{ group.employeeCount === 1 ? 'Member' : 'Members' }}</span>
                <span>&#9719; {{ groupLastUsedLabel(group) }}</span>
              </div>
              <div class="mobile-card-actions">
                <button type="button" (click)="$event.stopPropagation()">Details</button>
                <button type="button" (click)="$event.stopPropagation(); switchToGroupAccount(group)">Switch</button>
              </div>
            </article>
          }

          @if (!loading && filteredGroups.length === 0) {
            <div class="empty-state">
              <h3>No groups found</h3>
              <p>Create a group to see it here.</p>
              @if (canManageGroups) {
                <button type="button" class="create-btn compact" (click)="openCreatePanel()">Create Group</button>
              }
            </div>
          }
        </section>

        <section class="group-invite-phone" [class.hidden-view]="activeMenu !== 'invites'" aria-label="Group invites list">
          <div class="invite-section-head">
            <div>
              <h2>Invitations & Connections</h2>
              <p>Review group invitations and connection requests.</p>
            </div>
            <span>{{ pendingGroupInvites.length + pendingConnectionRequests.length }} pending</span>
          </div>

          @if (pendingConnectionRequests.length > 0) {
            <div class="phone-request-list">
              @for (request of pendingConnectionRequests; track request.id) {
                <article class="phone-request-card">
                  <span class="phone-request-avatar" aria-hidden="true">{{ initialsFromName(request.requesterName) }}<i></i></span>
                  <div class="phone-request-main"><div class="phone-request-copy"><h3>{{ request.requesterName }}</h3><small>{{ request.requesterEmail }}</small><p>Wants to connect with you and start a private PristaTech chat.</p></div><div class="phone-request-actions"><button type="button" class="delete-request" (click)="declineConnectionRequest(request)" [disabled]="respondingConnectionRequestId === request.id">Decline</button><button type="button" class="confirm-request" (click)="acceptConnectionRequest(request)" [disabled]="respondingConnectionRequestId === request.id">{{ respondingConnectionRequestId === request.id ? 'Approving...' : 'Approve' }}</button></div></div>
                </article>
              }
            </div>
          }

          <div class="phone-request-list">
            @for (invite of visiblePendingGroupInvites; track invite.userInviteId) {
              <article class="phone-request-card">
                <span class="phone-request-avatar" [style.background]="groupFallbackColor(invite.groupId)" aria-hidden="true">
                  {{ initialsFromName(invite.groupName) }}
                  <i></i>
                </span>
                <div class="phone-request-main">
                  <div class="phone-request-copy">
                    <h3>{{ invite.groupName }}</h3>
                    <small>Group invitation</small>
                    <p><span aria-hidden="true">&#8221;</span>\u201C{{ invite.invitedBy || 'Business admin' }} invited you to join {{ invite.groupName }}. Connect with the team and take part in group conversations.\u201D</p>
                  </div>
                  <div class="phone-request-actions">
                    <button
                      type="button"
                      class="delete-request"
                      (click)="deleteInvite(invite)"
                      [disabled]="acceptingInviteId === invite.userInviteId || deletingInviteId === invite.userInviteId">
                      {{ deletingInviteId === invite.userInviteId ? 'Declining...' : 'Decline' }}
                    </button>
                    <button
                      type="button"
                      class="confirm-request"
                      (click)="acceptInvite(invite)"
                      [disabled]="acceptingInviteId === invite.userInviteId || deletingInviteId === invite.userInviteId">
                      {{ acceptingInviteId === invite.userInviteId ? 'Approving...' : 'Approve' }}
                    </button>
                  </div>
                </div>
              </article>
            }

            @if (!loading && pendingGroupInvites.length === 0) {
              <div class="phone-empty-state">
                <h3>No group invite requests</h3>
                <p>Requests from group admins will appear here.</p>
              </div>
            }
          </div>
          @if (pendingGroupInvites.length > invitePreviewLimit) {
            <button type="button" class="view-more-invites" (click)="invitesExpanded = !invitesExpanded">
              {{ invitesExpanded ? 'Show fewer requests' : 'View ' + (pendingGroupInvites.length - invitePreviewLimit) + ' more requests' }}
              <span aria-hidden="true">{{ invitesExpanded ? '&#8963;' : '&#8964;' }}</span>
            </button>
          }
        </section>

        @if (activeMenu === 'invites') {
          <section class="invite-reference-page" aria-labelledby="group-invited-title">
            <p class="invite-reference-breadcrumb"><a routerLink="/account">Account</a><span aria-hidden="true">\u203A</span><strong>Group Invites</strong></p>
            <nav class="mobile-group-tabs invite-tabs" aria-label="Group pages">
              <button type="button" (click)="showMenu('groups')">Groups</button>
              <button type="button" [class.active]="activeMenu === 'invites'" (click)="showMenu('invites')">Group Invites</button>
            </nav>
            <header class="invite-reference-heading">
              <h2 id="group-invited-title">Group Invited</h2>
              <p>Review and respond to your group invitations.</p>
            </header>

            <div class="invite-reference-section-head">
              <h3>Group Invite Requests</h3>
              <span>{{ pendingGroupInvites.length }} PENDING</span>
            </div>

            @if (pendingGroupInvites.length > 0) {
              <div class="invite-reference-list">
                @for (invite of pendingGroupInvites; track invite.userInviteId) {
                  <article class="invite-reference-request">
                    <span class="invite-reference-avatar" [style.background]="groupFallbackColor(invite.groupId)">{{ initialsFromName(invite.groupName) }}</span>
                    <div><strong>{{ invite.groupName }}</strong><p>{{ invite.invitedBy || 'Business admin' }} invited you to join this group.</p></div>
                    <div class="invite-reference-actions">
                      <button type="button" (click)="deleteInvite(invite)" [disabled]="deletingInviteId === invite.userInviteId">Decline</button>
                      <button type="button" (click)="acceptInvite(invite)" [disabled]="acceptingInviteId === invite.userInviteId">{{ acceptingInviteId === invite.userInviteId ? 'Joining...' : 'Approve' }}</button>
                    </div>
                  </article>
                }
              </div>
            } @else {
              <div class="invite-reference-empty">
                <div class="invite-reference-envelope" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="1"></rect><path d="m4 7 8 6 8-6"></path></svg></div>
                <h3>No group invite requests</h3>
                <p>Requests from group admins will<br class="invite-mobile-break" /> appear here.</p>
                <button type="button" class="discover-groups-button" (click)="showMenu('groups')"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"></circle><path d="m15 15 5 5"></path></svg>Discover Groups</button>
              </div>
            }

            <aside class="invite-reference-help">
              <div class="help-title"><span aria-hidden="true">i</span><h3>Need Help?</h3></div>
              <p>If you were expecting a request that isn't appearing, please contact your departmental administrator or verify your invite link.</p>
              <a routerLink="/contact">Contact Support <span aria-hidden="true">\u2192</span></a>
            </aside>
          </section>
        }

        <nav class="mobile-group-nav" aria-label="Group navigation">
          <button type="button" class="active" (click)="showMenu('groups')"><span aria-hidden="true">\u2667</span>GROUPS</button>
          <button type="button" (click)="showMenu('invites')"><span aria-hidden="true">\u2709</span><i>{{ pendingGroupInviteCount }}</i>INVITED</button>
        </nav>

        <section class="activity-section">
          <div class="activity-head">
            <h3>Recent Global Activity</h3>
            <button type="button">View All Activity <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>
          </div>
          <div class="activity-grid">
            <article class="activity-card">
              <span class="activity-icon blue" aria-hidden="true">\u{1F465}</span>
              <p><strong>{{ recentActivityName() }}</strong> {{ recentActivityText() }}</p>
              <small>Just now</small>
            </article>
            <article class="activity-card">
              <span class="activity-icon green" aria-hidden="true">\u25A3</span>
              <p><strong>{{ filteredGroups[0]?.name || 'Product' }}</strong> group completed Sprint Review Q3</p>
              <small>22 mins ago</small>
            </article>
          </div>
        </section>

        <section class="invites-panel">
          <h3>Group Invites</h3>
          <div class="invites-list">
            @for (invite of invites; track invite.userInviteId) {
              <article class="invite-item" [class.accepted]="invite.isAccepted">
                <div>
                  <h4>{{ invite.groupName }}</h4>
                  <p>Invited by {{ invite.invitedBy || 'Business admin' }}</p>
                </div>
                @if (invite.isAccepted) {
                  <span class="badge">Joined</span>
                } @else {
                  <button type="button" (click)="acceptInvite(invite)" [disabled]="acceptingInviteId === invite.userInviteId">Join Group</button>
                }
              </article>
            }
            @if (!loading && invites.length === 0) { <p class="empty-copy">No group invites.</p> }
          </div>
        </section>

        @if (loading) { <p class="status">Loading groups...</p> }
        @if (message) { <p class="status success">{{ message }}</p> }
        @if (error) { <p class="status error">{{ error }}</p> }
      </main>
    </section>
  `, styles: ['/* angular:styles/component:css;fc23f83762f2207e6ba126449c266eae4e615b007e0f645d3344530896720176;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-groups.page.ts */\n:host {\n  --blue:#075ec8;\n  --blue-2:#2f75ed;\n  --ink:#07111f;\n  --muted:#5d6b82;\n  --line:#aeb7c5;\n  display: block !important;\n  margin: 0 !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  background: #f4f7fb !important;\n  color: var(--ink) !important;\n  font-family:\n    Inter,\n    ui-sans-serif,\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    sans-serif !important;\n}\n.sync-shell {\n  width: 100% !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  display: grid !important;\n  grid-template-columns: clamp(190px, 20.5vw, 260px) minmax(0, 1fr) !important;\n  background: #f7f9fc !important;\n  border: 0 !important;\n  border-radius: 0 !important;\n  overflow: hidden !important;\n}\n.sync-sidebar {\n  position: static !important;\n  transform: none !important;\n  width: auto !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  background: #f1f3f6 !important;\n  border-right: 1px solid var(--line) !important;\n  color: #07111f !important;\n  padding: 28px 28px 26px !important;\n  box-shadow: none !important;\n  display: flex !important;\n  flex-direction: column !important;\n  gap: 0 !important;\n  overflow: auto !important;\n}\n.sidebar-close,\n.sidebar-backdrop {\n  display: none !important;\n}\n.hub-brand {\n  display: flex !important;\n  gap: 12px !important;\n  align-items: center !important;\n  margin: 0 0 38px !important;\n  padding: 0 !important;\n}\n.hub-brand:before {\n  content: "\\25a3";\n  width: 44px;\n  height: 44px;\n  border-radius: 8px;\n  background: #050505;\n  color: #fff;\n  display: grid;\n  place-items: center;\n  font-size: 20px;\n  font-weight: 900;\n}\n.hub-brand strong {\n  display: block !important;\n  color: #07111f !important;\n  font-size: 22px !important;\n  line-height: 1 !important;\n  font-weight: 900 !important;\n  white-space: normal !important;\n}\n.hub-brand div:after {\n  content: "Enterprise Tier" !important;\n  display: block !important;\n  margin-top: 6px !important;\n  color: #263449 !important;\n  font-size: 11px !important;\n}\n.clean-side-nav:before {\n  content: "+ New Message";\n  height: 48px;\n  border-radius: 7px;\n  background: var(--blue);\n  color: #fff;\n  font-weight: 800;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  margin-bottom: 34px;\n}\n.clean-side-nav {\n  display: grid !important;\n  gap: 8px !important;\n  align-content: start !important;\n  width: 100% !important;\n}\n.clean-side-nav button,\n.clean-side-nav .side-link,\n.clean-side-nav .all-groups-control {\n  min-height: 42px !important;\n  border: 0 !important;\n  background: transparent !important;\n  color: #243347 !important;\n  box-shadow: none !important;\n  border-radius: 8px !important;\n  padding: 0 14px !important;\n  font-size: 15px !important;\n  font-weight: 700 !important;\n  text-decoration: none !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 14px !important;\n}\n.clean-side-nav button.active,\n.clean-side-nav .all-groups-control.active {\n  background: var(--blue-2) !important;\n  color: #fff !important;\n}\n.clean-side-nav span {\n  width: 22px !important;\n  text-align: center !important;\n}\n.group-expand-toggle {\n  margin-left: auto !important;\n  background: transparent !important;\n  color: inherit !important;\n  box-shadow: none !important;\n}\n.sidebar-group-list {\n  margin: 6px 0 12px !important;\n  padding: 0 !important;\n  display: grid !important;\n  gap: 6px !important;\n  max-height: 220px !important;\n  overflow: auto !important;\n}\n.sidebar-group-list a {\n  background: #fff !important;\n  color: #243347 !important;\n  border: 1px solid #d7dee9 !important;\n  box-shadow: none !important;\n  border-radius: 8px !important;\n  padding: 8px !important;\n  text-decoration: none !important;\n}\n.sidebar-group-list a span {\n  color: inherit !important;\n}\n.side-footer {\n  display: grid !important;\n  gap: 8px !important;\n  margin-top: auto !important;\n  padding-top: 24px !important;\n  border-top: 1px solid var(--line) !important;\n}\n.side-footer button {\n  border: 0 !important;\n  background: transparent !important;\n  color: #243347 !important;\n  box-shadow: none !important;\n  border-radius: 8px !important;\n}\n.sync-main {\n  min-width: 0 !important;\n  display: grid !important;\n  grid-template-rows: 66px min-content min-content 1fr !important;\n  background:\n    linear-gradient(\n      135deg,\n      #f7faff 0%,\n      #f9fbfe 55%,\n      #eef6ff 100%) !important;\n  padding: 0 !important;\n  overflow: auto !important;\n}\n.clean-breadcrumb,\n.clean-title-row,\n.clean-actions,\n.groups-section-title {\n  display: none !important;\n}\n.sync-topbar {\n  display: flex !important;\n  height: 66px !important;\n  align-items: center !important;\n  gap: 20px !important;\n  padding: 0 28px 0 42px !important;\n  background: rgba(255, 255, 255, .72) !important;\n  border-bottom: 1px solid var(--line) !important;\n}\n.sync-topbar h1 {\n  margin: 0 !important;\n  min-width: 190px !important;\n  font-size: 23px !important;\n  font-weight: 800 !important;\n  color: #07111f !important;\n}\n.sync-topbar .group-search {\n  flex: 1 !important;\n  max-width: 490px !important;\n  height: 42px !important;\n  min-height: 42px !important;\n  border: 0 !important;\n  border-radius: 8px !important;\n  background: #f1f3f6 !important;\n  box-shadow: none !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 10px !important;\n  padding: 0 14px !important;\n}\n.sync-topbar .group-search input {\n  height: auto !important;\n  min-height: 0 !important;\n  padding: 0 !important;\n  border: 0 !important;\n  background: transparent !important;\n  box-shadow: none !important;\n  font-size: 14px !important;\n}\n.top-actions {\n  margin-left: auto !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 14px !important;\n  color: #12223a !important;\n}\n.overview-head {\n  display: flex !important;\n  justify-content: space-between !important;\n  align-items: flex-start !important;\n  gap: 20px !important;\n  padding: 50px 45px 0 !important;\n}\n.overview-head h2 {\n  margin: 0 0 14px !important;\n  font-size: 40px !important;\n  line-height: 1 !important;\n  font-weight: 900 !important;\n  color: #07111f !important;\n}\n.overview-head p {\n  margin: 0 !important;\n  color: #35435a !important;\n  max-width: 610px !important;\n  font-size: 16px !important;\n}\n.overview-head .breadcrumb {\n  display: none !important;\n}\n.create-btn {\n  min-height: 42px !important;\n  border: 0 !important;\n  border-radius: 8px !important;\n  background: var(--blue) !important;\n  color: #fff !important;\n  box-shadow: 0 3px 8px rgba(7, 94, 200, .22) !important;\n  padding: 0 18px !important;\n  font-weight: 800 !important;\n}\n.group-summary-grid {\n  display: grid !important;\n  grid-template-columns: 230px minmax(0, 1fr) !important;\n  gap: 28px !important;\n  margin: 45px 45px !important;\n}\n.group-summary-card {\n  width: auto !important;\n  min-height: 148px !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  padding: 26px !important;\n  align-content: start !important;\n}\n.group-summary-card small {\n  color: #8b96a7 !important;\n  text-transform: uppercase !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n}\n.group-summary-card strong {\n  font-size: 42px !important;\n  color: #07111f !important;\n}\n.group-summary-grid:after {\n  content: "Active discussions and team workspaces stay grouped here";\n  min-height: 148px;\n  border: 1px solid #c5ceda;\n  border-radius: 10px;\n  background: #fff;\n  color: #68758a;\n  padding: 26px;\n  display: flex;\n  align-items: center;\n  font-size: 16px;\n}\n.groups-grid {\n  display: grid !important;\n  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;\n  gap: 28px !important;\n  padding: 0 45px 42px !important;\n}\n.group-card-link {\n  min-height: 318px !important;\n  width: auto !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  padding: 26px !important;\n  display: flex !important;\n  flex-direction: column !important;\n  overflow: hidden !important;\n}\n.group-card-link .card-top {\n  height: auto !important;\n  min-height: 0 !important;\n  padding: 0 !important;\n  background: transparent !important;\n  border: 0 !important;\n  display: flex !important;\n  justify-content: space-between !important;\n  align-items: flex-start !important;\n  margin-bottom: 28px !important;\n}\n.group-card-link .card-top:after {\n  display: none !important;\n}\n.group-card-link .group-card-photo,\n.group-card-link .group-icon {\n  width: 62px !important;\n  height: 62px !important;\n  border-radius: 14px !important;\n  transform: none !important;\n  font-size: 20px !important;\n  background-size: cover !important;\n  background-position: center !important;\n}\n.group-card-link .activity-pill {\n  display: inline-flex !important;\n  border-radius: 999px !important;\n  padding: 6px 12px !important;\n  background: #e9fff0 !important;\n  color: #00a848 !important;\n  font-size: 11px !important;\n  font-weight: 900 !important;\n}\n.group-card-link .card-tools {\n  display: flex !important;\n  position: static !important;\n  margin-left: auto !important;\n}\n.group-card-link h3 {\n  margin: 0 0 10px !important;\n  padding: 0 !important;\n  text-align: left !important;\n  font-size: 22px !important;\n  font-weight: 900 !important;\n  color: #07111f !important;\n  white-space: normal !important;\n}\n.group-card-link .group-desc {\n  display: -webkit-box !important;\n  margin: 0 !important;\n  min-height: auto !important;\n  color: #31405a !important;\n  line-height: 1.35 !important;\n  text-align: left !important;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden !important;\n}\n.group-card-link .member-line {\n  display: flex !important;\n  margin-top: auto !important;\n  padding: 24px 0 16px !important;\n  color: #07111f !important;\n  justify-content: space-between !important;\n}\n.group-card-link .last-active {\n  display: flex !important;\n  margin: 0 !important;\n  justify-content: center !important;\n  border: 0 !important;\n  border-radius: 7px !important;\n  background: #eef1f5 !important;\n  min-height: 45px !important;\n  color: #07111f !important;\n  font-weight: 900 !important;\n}\n.group-card-link:after {\n  display: none !important;\n}\n@media (max-width: 1100px) {\n  .sync-shell {\n    grid-template-columns: 86px minmax(0, 1fr) !important;\n  }\n  .sync-sidebar {\n    padding: 18px 10px !important;\n  }\n  .hub-brand strong,\n  .hub-brand div:after,\n  .clean-side-nav:before {\n    display: none !important;\n  }\n  .hub-brand {\n    justify-content: center !important;\n    margin-bottom: 28px !important;\n  }\n  .clean-side-nav button,\n  .clean-side-nav .side-link,\n  .clean-side-nav .all-groups-control,\n  .side-footer button {\n    justify-content: center !important;\n    font-size: 0 !important;\n    padding: 0 !important;\n  }\n  .clean-side-nav span,\n  .side-footer span {\n    font-size: 16px !important;\n  }\n  .sync-topbar h1,\n  .sync-topbar .group-search {\n    display: none !important;\n  }\n  .groups-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;\n  }\n  .group-summary-grid {\n    grid-template-columns: 1fr !important;\n  }\n  .group-summary-grid:after {\n    display: none !important;\n  }\n}\n@media (max-width: 700px) {\n  :host {\n    margin: -.5rem !important;\n  }\n  .sync-shell {\n    grid-template-columns: 1fr !important;\n  }\n  .sync-sidebar {\n    display: none !important;\n  }\n  .overview-head {\n    padding: 28px 18px 0 !important;\n    display: grid !important;\n  }\n  .groups-grid {\n    grid-template-columns: 1fr !important;\n    padding: 0 18px 28px !important;\n  }\n  .group-summary-grid {\n    margin: 28px 18px !important;\n  }\n  .sync-topbar {\n    padding: 0 14px !important;\n  }\n}\n.sync-shell {\n  grid-template-columns: clamp(175px, 18.5vw, 245px) minmax(0, 1fr) !important;\n}\n.sync-sidebar {\n  background: #061f57 !important;\n  border-right: 1px solid #061f57 !important;\n  color: #fff !important;\n  padding: 28px !important;\n  overflow: auto !important;\n}\n.hub-brand {\n  display: grid !important;\n  gap: 5px !important;\n  align-content: start !important;\n  margin: 7px 0 46px !important;\n}\n.hub-brand:before,\n.hub-profile {\n  display: none !important;\n}\n.hub-brand strong {\n  display: block !important;\n  color: #fff !important;\n  font-size: 22px !important;\n  line-height: 1 !important;\n  font-weight: 900 !important;\n}\n.hub-brand small {\n  display: block !important;\n  color: #d7e4ff !important;\n  font-size: 11px !important;\n}\n.hub-brand div:after,\n.clean-side-nav:before {\n  display: none !important;\n  content: none !important;\n}\n.clean-side-nav {\n  gap: 8px !important;\n}\n.clean-side-nav button,\n.clean-side-nav .side-link {\n  width: 100% !important;\n  min-height: 58px !important;\n  padding: 0 18px !important;\n  border: 0 !important;\n  border-radius: 10px !important;\n  background: transparent !important;\n  color: rgba(255, 255, 255, .78) !important;\n  box-shadow: none !important;\n  display: flex !important;\n  justify-content: flex-start !important;\n  gap: 14px !important;\n  font-size: 15px !important;\n  font-weight: 800 !important;\n  text-align: left !important;\n}\n.clean-side-nav button:hover,\n.clean-side-nav .side-link:hover,\n.clean-side-nav button.active {\n  background: #29477e !important;\n  color: #fff !important;\n}\n.clean-side-nav span {\n  width: 22px !important;\n  color: inherit !important;\n}\n.invite-count-badge {\n  width: auto !important;\n  min-width: 24px !important;\n  margin-left: auto !important;\n  background: #fff !important;\n  color: #15803d !important;\n}\n.side-nav,\n.side-footer {\n  display: none !important;\n}\n.sync-main {\n  display: grid !important;\n  grid-template-rows: 104px auto auto minmax(0, 1fr) !important;\n  background:\n    linear-gradient(\n      135deg,\n      #f7faff 0%,\n      #f9fbfe 55%,\n      #eef6ff 100%) !important;\n  overflow: auto !important;\n}\n.sync-topbar {\n  grid-row: 1 !important;\n  display: flex !important;\n  height: 104px !important;\n  padding: 0 36px 0 46px !important;\n  background: rgba(255, 255, 255, .72) !important;\n  border-bottom: 1px solid var(--line) !important;\n}\n.sync-topbar > div {\n  display: grid !important;\n  gap: 5px !important;\n}\n.sync-topbar h1 {\n  display: block !important;\n  min-width: 0 !important;\n  margin: 0 !important;\n  font-size: 30px !important;\n  line-height: 1.1 !important;\n  font-weight: 900 !important;\n}\n.sync-topbar p {\n  margin: 0 !important;\n  color: #45536a !important;\n  font-size: 14px !important;\n}\n.top-create-btn {\n  margin-left: auto !important;\n  min-width: 150px !important;\n  height: 48px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  border: 1px solid var(--line) !important;\n  box-shadow: none !important;\n}\n.top-create-btn:hover {\n  background: #29477e !important;\n  color: #fff !important;\n}\n.overview-head {\n  display: none !important;\n}\n.group-summary-grid {\n  grid-row: 2 !important;\n  margin: 34px 45px 28px !important;\n}\n.groups-grid {\n  grid-row: 3 !important;\n}\n.group-invite-phone {\n  grid-row: 2 !important;\n  margin: 34px 45px !important;\n}\n.invite-request-panel,\n.create-panel,\n.manage-panel,\n.activity-section,\n.invites-panel,\n.sync-main > .status {\n  grid-column: 1 !important;\n}\n.hidden-view {\n  display: none !important;\n}\n.sync-sidebar {\n  position: sticky !important;\n  top: 0 !important;\n  align-self: start !important;\n  height: 100% !important;\n  max-height: 100% !important;\n}\n.sync-main {\n  height: 100% !important;\n  min-height: 0 !important;\n  overflow-y: auto !important;\n  overflow-x: hidden !important;\n}\n@media (max-width: 1100px) {\n  .sync-shell {\n    grid-template-columns: 86px minmax(0, 1fr) !important;\n  }\n  .sync-sidebar {\n    padding: 18px 10px !important;\n  }\n  .hub-brand {\n    justify-items: center !important;\n    margin-bottom: 28px !important;\n  }\n  .hub-brand strong,\n  .hub-brand small {\n    display: none !important;\n  }\n  .hub-brand:after {\n    content: "OS";\n    width: 44px;\n    height: 44px;\n    border-radius: 8px;\n    background: #29477e;\n    color: #fff;\n    display: grid;\n    place-items: center;\n    font-weight: 900;\n  }\n  .clean-side-nav button,\n  .clean-side-nav .side-link {\n    justify-content: center !important;\n    font-size: 0 !important;\n    padding: 0 !important;\n  }\n  .clean-side-nav span {\n    font-size: 16px !important;\n  }\n  .invite-count-badge {\n    display: none !important;\n  }\n  .sync-topbar {\n    padding: 0 24px !important;\n  }\n  .sync-topbar h1 {\n    display: block !important;\n  }\n  .sync-topbar p {\n    display: block !important;\n  }\n}\n@media (max-width: 700px) {\n  :host {\n    margin: 0 !important;\n  }\n  .sync-shell {\n    grid-template-columns: 1fr !important;\n  }\n  .sync-sidebar {\n    display: none !important;\n  }\n  .sync-main {\n    grid-template-rows: 90px auto auto minmax(0, 1fr) !important;\n  }\n  .sync-topbar {\n    height: 90px !important;\n    padding: 0 16px !important;\n  }\n  .sync-topbar h1 {\n    font-size: 23px !important;\n  }\n  .sync-topbar p {\n    font-size: 11px !important;\n  }\n  .top-create-btn {\n    min-width: auto !important;\n    height: 42px !important;\n    font-size: 12px !important;\n  }\n  .group-summary-grid,\n  .group-invite-phone {\n    margin: 24px 18px !important;\n  }\n}\n.group-summary-grid {\n  grid-template-columns: 230px !important;\n}\n.group-summary-grid:after {\n  display: none !important;\n  content: none !important;\n}\n.group-summary-card {\n  display: flex !important;\n  flex-direction: column !important;\n  align-items: flex-start !important;\n  justify-content: flex-start !important;\n  gap: 12px !important;\n  min-height: 148px !important;\n}\n.group-summary-card small {\n  order: 1 !important;\n  display: block !important;\n}\n.group-summary-card strong {\n  order: 2 !important;\n  display: block !important;\n  line-height: 1 !important;\n}\n.group-card-link {\n  min-height: 190px !important;\n  padding: 26px !important;\n  justify-content: flex-start !important;\n}\n.group-card-link .card-top {\n  margin-bottom: 22px !important;\n}\n.group-card-link h3 {\n  margin: 0 !important;\n}\n.group-card-link .group-desc,\n.group-card-link .member-line,\n.group-card-link .last-active {\n  display: none !important;\n}\n.activity-section,\n.invites-panel,\n.invite-request-panel {\n  display: none !important;\n}\n.top-create-btn {\n  display: none !important;\n}\n.group-card-link {\n  min-height: 220px !important;\n}\n.group-card-link .member-line {\n  display: flex !important;\n  margin-top: auto !important;\n  padding: 24px 0 0 !important;\n  justify-content: space-between !important;\n  gap: 16px !important;\n  color: #263449 !important;\n  font-size: 13px !important;\n}\n.group-card-link .activity-pill.idle {\n  background: #f2f5f9 !important;\n  color: #64748b !important;\n}\n.group-card-link .activity-pill.away {\n  background: #fff8df !important;\n  color: #a36a00 !important;\n}\n.sync-topbar {\n  gap: 24px !important;\n}\n.overview-title-copy {\n  flex: 0 1 auto !important;\n  min-width: 300px !important;\n}\n.overview-search {\n  margin-left: auto !important;\n  width: min(360px, 32vw) !important;\n  height: 46px !important;\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 8px !important;\n  background: #f4f6f9 !important;\n  display: grid !important;\n  grid-template-columns: 38px minmax(0, 1fr) !important;\n  align-items: center !important;\n  padding: 0 12px !important;\n  color: #64748b !important;\n}\n.overview-search input {\n  width: 100% !important;\n  height: auto !important;\n  min-height: 0 !important;\n  padding: 0 !important;\n  border: 0 !important;\n  outline: 0 !important;\n  background: transparent !important;\n  box-shadow: none !important;\n  color: #172033 !important;\n  font-size: 14px !important;\n}\n.account-back {\n  min-width: 92px !important;\n  height: 46px !important;\n  border: 1px solid #aeb7c5 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  text-decoration: none !important;\n  display: inline-flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 8px !important;\n  font-weight: 900 !important;\n}\n.account-back:hover {\n  background: #29477e !important;\n  color: #fff !important;\n}\n.group-summary-grid {\n  grid-template-columns: 230px minmax(180px, 1fr) !important;\n  align-items: start !important;\n}\n.filter-box {\n  grid-column: 2 !important;\n  justify-self: end !important;\n  min-width: 240px !important;\n  height: 48px !important;\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  display: grid !important;\n  grid-template-columns: 24px auto minmax(110px, 1fr) !important;\n  align-items: center !important;\n  gap: 8px !important;\n  padding: 0 12px !important;\n  color: #243347 !important;\n  font-size: 13px !important;\n  font-weight: 900 !important;\n}\n.filter-box select {\n  width: 100% !important;\n  height: 34px !important;\n  min-height: 0 !important;\n  border: 0 !important;\n  outline: 0 !important;\n  background: #f4f6f9 !important;\n  color: #243347 !important;\n  padding: 0 8px !important;\n  font-size: 13px !important;\n  font-weight: 700 !important;\n}\n@media (max-width: 980px) {\n  .sync-topbar {\n    gap: 12px !important;\n  }\n  .overview-title-copy {\n    min-width: 0 !important;\n  }\n  .overview-search {\n    width: min(300px, 38vw) !important;\n  }\n  .account-back {\n    min-width: 46px !important;\n    font-size: 0 !important;\n  }\n  .account-back span {\n    font-size: 18px !important;\n  }\n  .group-summary-grid {\n    grid-template-columns: 1fr auto !important;\n  }\n  .filter-box {\n    grid-column: 2 !important;\n    min-width: 200px !important;\n  }\n}\n@media (max-width: 700px) {\n  .sync-topbar {\n    height: auto !important;\n    min-height: 126px !important;\n    display: grid !important;\n    grid-template-columns: 1fr auto !important;\n    padding: 14px 16px !important;\n  }\n  .overview-search {\n    grid-column: 1/-1 !important;\n    grid-row: 2 !important;\n    width: 100% !important;\n  }\n  .account-back {\n    grid-column: 2 !important;\n    grid-row: 1 !important;\n  }\n  .group-summary-grid {\n    grid-template-columns: 1fr !important;\n  }\n  .filter-box {\n    grid-column: 1 !important;\n    justify-self: stretch !important;\n    min-width: 0 !important;\n  }\n}\n.group-invite-phone {\n  width: auto !important;\n  max-width: 1040px !important;\n  margin: 32px 45px 46px !important;\n  padding: 0 !important;\n  background: transparent !important;\n  border: 0 !important;\n  border-radius: 0 !important;\n  box-shadow: none !important;\n}\n.invite-phone-top,\n.invite-tabs {\n  display: none !important;\n}\n.invite-section-head {\n  display: flex !important;\n  align-items: flex-end !important;\n  justify-content: space-between !important;\n  gap: 18px !important;\n  margin: 0 0 20px !important;\n}\n.invite-section-head h2 {\n  margin: 0 !important;\n  color: #07111f !important;\n  font-size: 25px !important;\n  font-weight: 900 !important;\n}\n.invite-section-head p {\n  margin: 5px 0 0 !important;\n  color: #5d6b82 !important;\n  font-size: 14px !important;\n}\n.invite-section-head > span {\n  border-radius: 999px !important;\n  background: #e8efff !important;\n  color: #075ec8 !important;\n  padding: 7px 13px !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n  white-space: nowrap !important;\n}\n.phone-request-list {\n  display: grid !important;\n  gap: 16px !important;\n}\n.phone-request-card {\n  display: grid !important;\n  grid-template-columns: 54px minmax(0, 1fr) !important;\n  gap: 16px !important;\n  min-height: 130px !important;\n  padding: 22px 24px !important;\n  border: 1px solid #cbd3df !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n}\n.phone-request-avatar {\n  position: relative !important;\n  width: 48px !important;\n  height: 48px !important;\n  border-radius: 50% !important;\n  color: #fff !important;\n  display: grid !important;\n  place-items: center !important;\n  font-size: 15px !important;\n  font-weight: 900 !important;\n  box-shadow: 0 0 0 3px #fff !important;\n}\n.phone-request-avatar i {\n  position: absolute !important;\n  right: -1px !important;\n  bottom: 0 !important;\n  width: 11px !important;\n  height: 11px !important;\n  border: 2px solid #fff !important;\n  border-radius: 50% !important;\n  background: #20b66b !important;\n}\n.phone-request-main {\n  min-width: 0 !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) auto !important;\n  align-items: center !important;\n  gap: 20px !important;\n}\n.phone-request-copy {\n  min-width: 0 !important;\n}\n.phone-request-copy h3 {\n  margin: 0 !important;\n  color: #07111f !important;\n  font-size: 18px !important;\n  font-weight: 900 !important;\n}\n.phone-request-copy small {\n  display: block !important;\n  margin: 2px 0 10px !important;\n  color: #075ec8 !important;\n  text-transform: uppercase !important;\n  font-size: 10px !important;\n  font-weight: 900 !important;\n  letter-spacing: .04em !important;\n}\n.phone-request-copy p {\n  position: relative !important;\n  margin: 0 !important;\n  min-height: 48px !important;\n  border-radius: 7px !important;\n  background: #edf2ff !important;\n  color: #31405a !important;\n  padding: 11px 16px 11px 38px !important;\n  font-size: 13px !important;\n  font-style: italic !important;\n  line-height: 1.45 !important;\n}\n.phone-request-copy p > span {\n  position: absolute !important;\n  left: 15px !important;\n  top: 9px !important;\n  color: #536177 !important;\n  font-size: 19px !important;\n  font-style: normal !important;\n}\n.phone-request-actions {\n  display: flex !important;\n  align-items: center !important;\n  gap: 9px !important;\n}\n.phone-request-actions button {\n  min-width: 94px !important;\n  height: 38px !important;\n  border-radius: 7px !important;\n  padding: 0 15px !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n  cursor: pointer !important;\n}\n.phone-request-actions button:disabled {\n  cursor: not-allowed !important;\n  opacity: .62 !important;\n}\n.delete-request {\n  order: 1 !important;\n  border: 1px solid #c5ceda !important;\n  background: #fff !important;\n  color: #172033 !important;\n}\n.confirm-request {\n  order: 2 !important;\n  border: 1px solid #2563eb !important;\n  background: #2563eb !important;\n  color: #fff !important;\n}\n.phone-empty-state {\n  padding: 56px 24px !important;\n  border: 1px solid #cbd3df !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  text-align: center !important;\n}\n.phone-empty-state h3 {\n  margin: 0 0 7px !important;\n}\n.phone-empty-state p {\n  margin: 0 !important;\n  color: #5d6b82 !important;\n}\n.view-more-invites {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 8px !important;\n  margin: 20px auto 0 !important;\n  border: 0 !important;\n  background: transparent !important;\n  color: #536177 !important;\n  font-size: 12px !important;\n  cursor: pointer !important;\n}\n.joined-invites {\n  display: none !important;\n}\n@media (max-width: 850px) {\n  .phone-request-main {\n    grid-template-columns: 1fr !important;\n  }\n  .phone-request-actions {\n    justify-content: flex-end !important;\n  }\n}\n@media (max-width: 600px) {\n  .group-invite-phone {\n    margin: 22px 14px 34px !important;\n  }\n  .invite-section-head {\n    align-items: flex-start !important;\n  }\n  .phone-request-card {\n    grid-template-columns: 42px minmax(0, 1fr) !important;\n    padding: 18px 14px !important;\n    gap: 12px !important;\n  }\n  .phone-request-avatar {\n    width: 40px !important;\n    height: 40px !important;\n    font-size: 12px !important;\n  }\n  .phone-request-actions {\n    display: grid !important;\n    grid-template-columns: 1fr 1fr !important;\n  }\n  .phone-request-actions button {\n    width: 100% !important;\n    min-width: 0 !important;\n  }\n  .phone-request-copy p {\n    padding-left: 32px !important;\n  }\n}\n.sync-shell {\n  position: relative !important;\n}\n.sync-shell.sidebar-collapsed {\n  grid-template-columns: 72px minmax(0, 1fr) !important;\n}\n.sync-sidebar {\n  position: sticky !important;\n  top: 0 !important;\n  height: 100% !important;\n  z-index: 30 !important;\n  transition:\n    width .22s ease,\n    padding .22s ease,\n    transform .22s ease !important;\n}\n.hub-brand {\n  position: relative !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) 40px !important;\n  align-items: center !important;\n  gap: 12px !important;\n  width: 100% !important;\n}\n.sidebar-collapse-button {\n  width: 40px !important;\n  height: 40px !important;\n  min-width: 40px !important;\n  min-height: 40px !important;\n  border: 1px solid #fff !important;\n  border-radius: 9px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  display: inline-flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  padding: 0 0 3px !important;\n  line-height: 1 !important;\n  font-size: 25px !important;\n  font-weight: 900 !important;\n  cursor: pointer !important;\n  box-shadow: 0 5px 14px rgba(0, 0, 0, .16) !important;\n}\n.sidebar-collapse-button:hover {\n  background: #eef4ff !important;\n  color: #075ec8 !important;\n}\n.sidebar-open-button {\n  position: absolute !important;\n  left: 36px !important;\n  top: 18px !important;\n  transform: translateX(-50%) !important;\n  z-index: 35 !important;\n  width: 42px !important;\n  height: 42px !important;\n  min-width: 42px !important;\n  min-height: 42px !important;\n  border: 1px solid #fff !important;\n  border-radius: 9px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  box-shadow: 0 6px 18px rgba(15, 23, 42, .24) !important;\n  display: none !important;\n  align-items: center !important;\n  justify-content: center !important;\n  padding: 0 !important;\n  line-height: 1 !important;\n  font-size: 20px !important;\n  cursor: pointer !important;\n}\n.sidebar-open-button span {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  width: 100% !important;\n  height: 100% !important;\n  color: inherit !important;\n  line-height: 1 !important;\n  transform: none !important;\n}\n.sidebar-open-button:hover {\n  background: #eef4ff !important;\n  color: #075ec8 !important;\n}\n.sidebar-collapsed .sidebar-open-button {\n  display: flex !important;\n}\n.sync-sidebar.collapsed {\n  padding: 18px 10px !important;\n  overflow: hidden !important;\n}\n.sync-sidebar.collapsed .hub-brand,\n.sync-sidebar.collapsed .side-nav,\n.sync-sidebar.collapsed .side-footer {\n  visibility: hidden !important;\n  pointer-events: none !important;\n}\n.sync-sidebar.collapsed .clean-side-nav {\n  visibility: visible !important;\n  pointer-events: auto !important;\n  margin-top: 64px !important;\n  display: grid !important;\n  justify-items: center !important;\n  gap: 12px !important;\n}\n.sync-sidebar.collapsed .clean-side-nav button,\n.sync-sidebar.collapsed .clean-side-nav .side-link {\n  width: 48px !important;\n  min-width: 48px !important;\n  height: 48px !important;\n  min-height: 48px !important;\n  margin: 0 auto !important;\n  padding: 0 !important;\n  border-radius: 10px !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 0 !important;\n  font-size: 0 !important;\n  overflow: visible !important;\n  color: #fff !important;\n}\n.sync-sidebar.collapsed .clean-side-nav button > span:first-child,\n.sync-sidebar.collapsed .clean-side-nav .side-link > span:first-child {\n  width: 48px !important;\n  height: 48px !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  font-size: 19px !important;\n  line-height: 1 !important;\n  color: #fff !important;\n  opacity: 1 !important;\n  filter: drop-shadow(0 0 3px rgba(255, 255, 255, .24)) !important;\n}\n.rail-nav-icon svg {\n  width: 23px !important;\n  height: 23px !important;\n  display: block !important;\n  fill: none !important;\n  stroke: currentColor !important;\n  stroke-width: 2 !important;\n  stroke-linecap: round !important;\n  stroke-linejoin: round !important;\n  color: #fff !important;\n}\n.sync-sidebar.collapsed .clean-side-nav button:hover,\n.sync-sidebar.collapsed .clean-side-nav .side-link:hover,\n.sync-sidebar.collapsed .clean-side-nav button.active {\n  background: #315597 !important;\n}\n.sync-sidebar.collapsed .invite-count-badge {\n  display: none !important;\n}\n.sync-sidebar.collapsed + .sidebar-open-button {\n  display: flex !important;\n}\n@media (max-width: 700px) {\n  .sync-shell,\n  .sync-shell.sidebar-collapsed {\n    grid-template-columns: 1fr !important;\n  }\n  .sync-sidebar,\n  .sync-sidebar.collapsed {\n    display: flex !important;\n    position: fixed !important;\n    left: 0 !important;\n    top: 0 !important;\n    width: min(82vw, 310px) !important;\n    height: 100vh !important;\n    padding: 26px 22px !important;\n    transform: translateX(-105%) !important;\n    visibility: visible !important;\n    overflow: auto !important;\n  }\n  .sync-sidebar.open {\n    transform: translateX(0) !important;\n  }\n  .sync-sidebar.collapsed .hub-brand,\n  .sync-sidebar.collapsed .clean-side-nav {\n    visibility: visible !important;\n    pointer-events: auto !important;\n  }\n  .sidebar-open-button,\n  .sidebar-collapsed .sidebar-open-button {\n    display: grid !important;\n    position: fixed !important;\n    top: calc(8.5rem + 12px) !important;\n  }\n  .sidebar-backdrop {\n    display: block !important;\n    position: fixed !important;\n    inset: 0 !important;\n    z-index: 29 !important;\n    border: 0 !important;\n    background: rgba(15, 23, 42, .44) !important;\n  }\n  .sidebar-close {\n    display: grid !important;\n    position: absolute !important;\n    right: 10px !important;\n    top: 10px !important;\n    width: 32px !important;\n    height: 32px !important;\n    border: 0 !important;\n    border-radius: 7px !important;\n    background: rgba(255, 255, 255, .12) !important;\n    color: #fff !important;\n    place-items: center !important;\n    cursor: pointer !important;\n  }\n  .sidebar-collapse-button {\n    display: none !important;\n  }\n  .hub-brand {\n    margin-top: 18px !important;\n  }\n}\n.overview-create-btn {\n  min-width: 172px !important;\n  height: 46px !important;\n  border: 0 !important;\n  border-radius: 8px !important;\n  background: #075ec8 !important;\n  color: #fff !important;\n  display: inline-flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 9px !important;\n  padding: 0 16px !important;\n  font-size: 13px !important;\n  font-weight: 900 !important;\n  box-shadow: 0 3px 8px rgba(7, 94, 200, .22) !important;\n  cursor: pointer !important;\n}\n.overview-create-btn span {\n  font-size: 18px !important;\n  color: inherit !important;\n}\n@media (max-width: 850px) {\n  .overview-create-btn {\n    min-width: 48px !important;\n    width: 48px !important;\n    font-size: 0 !important;\n    padding: 0 !important;\n  }\n  .overview-create-btn span {\n    font-size: 20px !important;\n  }\n}\n@media (max-width: 700px) {\n  .sync-sidebar.collapsed .clean-side-nav {\n    margin-top: 0 !important;\n    gap: 8px !important;\n  }\n  .sync-sidebar.collapsed .clean-side-nav button,\n  .sync-sidebar.collapsed .clean-side-nav .side-link {\n    width: 100% !important;\n    min-width: 0 !important;\n    height: auto !important;\n    min-height: 58px !important;\n    margin: 0 !important;\n    padding: 0 18px !important;\n    justify-content: flex-start !important;\n    gap: 14px !important;\n    font-size: 15px !important;\n  }\n  .sync-sidebar.collapsed .clean-side-nav button > span:first-child,\n  .sync-sidebar.collapsed .clean-side-nav .side-link > span:first-child {\n    width: 22px !important;\n    height: auto !important;\n    display: inline-block !important;\n    font-size: 16px !important;\n  }\n  .sync-sidebar.collapsed .invite-count-badge {\n    display: inline-flex !important;\n  }\n  .sync-sidebar.collapsed .hub-brand {\n    visibility: visible !important;\n    pointer-events: auto !important;\n  }\n}\n.sync-shell,\n.sync-shell.sidebar-collapsed {\n  grid-template-rows: 54px minmax(0, 1fr) !important;\n}\n.group-workspace-breadcrumb {\n  grid-column: 1/-1 !important;\n  grid-row: 1 !important;\n  height: 54px !important;\n  min-width: 0 !important;\n  padding: 0 22px !important;\n  border-bottom: 1px solid #d4dce9 !important;\n  background: #fff !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 9px !important;\n  color: #172033 !important;\n  font-size: 16px !important;\n  z-index: 41 !important;\n}\n.group-workspace-breadcrumb a {\n  color: #172033 !important;\n  text-decoration: none !important;\n}\n.group-workspace-breadcrumb a:hover {\n  text-decoration: underline !important;\n}\n.group-workspace-breadcrumb > strong {\n  color: #e60000 !important;\n  font-weight: 500 !important;\n}\n.breadcrumb-sidebar-toggle {\n  position: static !important;\n  width: 38px !important;\n  height: 38px !important;\n  min-width: 38px !important;\n  border: 1px solid #c7d0df !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  box-shadow: 0 3px 10px rgba(15, 23, 42, .10) !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  padding: 0 !important;\n  margin-right: 10px !important;\n  cursor: pointer !important;\n}\n.breadcrumb-sidebar-toggle span {\n  font-size: 21px !important;\n  font-weight: 900 !important;\n  line-height: 1 !important;\n}\n.sync-sidebar,\n.sync-main {\n  grid-row: 2 !important;\n}\n.sidebar-collapse-button,\n.sidebar-open-button {\n  display: none !important;\n}\n.sync-main {\n  grid-template-rows: min-content min-content min-content minmax(0, 1fr) !important;\n}\n.clean-title-row {\n  grid-row: 1 !important;\n}\n.clean-actions {\n  grid-row: 2 !important;\n}\n.group-summary-grid,\n.group-invite-phone {\n  grid-row: 3 !important;\n}\n.groups-grid {\n  grid-row: 4 !important;\n}\n@media (max-width: 700px) {\n  .group-workspace-breadcrumb {\n    padding: 0 14px !important;\n  }\n  .sidebar-open-button,\n  .sidebar-collapsed .sidebar-open-button {\n    display: none !important;\n  }\n  .sync-sidebar,\n  .sync-sidebar.collapsed {\n    top: 54px !important;\n    height: calc(100vh - 54px) !important;\n  }\n  .sync-main {\n    grid-row: 2 !important;\n  }\n}\n:host {\n  --office-navy:#12325b;\n  --office-blue:#2563a8;\n  --office-bg:#f4f6f8;\n  --office-line:#d9e0e8;\n  --office-text:#172033;\n  --office-muted:#5f6f82;\n}\n.sync-main {\n  background: var(--office-bg) !important;\n}\n.sync-sidebar {\n  background: var(--office-navy) !important;\n  border-color: #0d2749 !important;\n}\n.hub-brand strong,\n.hub-brand small {\n  color: #fff !important;\n}\n.hub-brand small {\n  opacity: .72 !important;\n}\n.clean-side-nav button,\n.clean-side-nav .side-link {\n  color: #dbe7f5 !important;\n}\n.clean-side-nav button:hover,\n.clean-side-nav .side-link:hover,\n.clean-side-nav button.active {\n  background: #244a78 !important;\n}\n.group-workspace-breadcrumb {\n  border-color: var(--office-line) !important;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, .04) !important;\n}\n.group-workspace-breadcrumb > strong {\n  color: var(--office-blue) !important;\n  font-weight: 700 !important;\n}\n.sync-topbar {\n  background: #fff !important;\n  border-color: var(--office-line) !important;\n}\n.sync-topbar h1 {\n  color: var(--office-text) !important;\n}\n.sync-topbar p {\n  color: var(--office-muted) !important;\n}\n.overview-search,\n.filter-box {\n  border-color: #cbd5e1 !important;\n  background: #fff !important;\n}\n.group-summary-grid {\n  margin-top: 28px !important;\n  margin-bottom: 24px !important;\n}\n.group-summary-card,\n.group-card-link {\n  border-color: var(--office-line) !important;\n  border-radius: 8px !important;\n  box-shadow: 0 2px 8px rgba(15, 23, 42, .05) !important;\n}\n.group-summary-card {\n  min-height: 124px !important;\n  padding: 22px !important;\n}\n.group-summary-card strong {\n  font-size: 36px !important;\n}\n.groups-grid {\n  gap: 20px !important;\n}\n.group-card-link {\n  min-height: 210px !important;\n  padding: 22px !important;\n  transition:\n    border-color .18s ease,\n    box-shadow .18s ease,\n    transform .18s ease !important;\n}\n.group-card-link:hover {\n  border-color: #9db5d1 !important;\n  box-shadow: 0 8px 20px rgba(15, 23, 42, .09) !important;\n  transform: translateY(-2px) !important;\n}\n.group-card-link h3 {\n  font-size: 20px !important;\n}\n.group-card-link .group-card-photo,\n.group-card-link .group-icon {\n  border-radius: 10px !important;\n}\nbutton:focus-visible,\na:focus-visible,\ninput:focus-visible,\nselect:focus-visible,\ntextarea:focus-visible {\n  outline: 3px solid rgba(37, 99, 168, .24) !important;\n  outline-offset: 2px !important;\n}\n.hub-brand {\n  display: flex !important;\n  grid-template-columns: none !important;\n  width: 100% !important;\n  min-width: 0 !important;\n  min-height: 48px !important;\n  align-items: center !important;\n  margin: 7px 0 46px !important;\n}\n.hub-brand strong {\n  min-width: 0 !important;\n  max-width: 100% !important;\n  white-space: nowrap !important;\n  overflow: hidden !important;\n  text-overflow: ellipsis !important;\n  line-height: 1.2 !important;\n}\n.group-workspace-breadcrumb {\n  overflow: hidden !important;\n}\n.breadcrumb-sidebar-toggle {\n  box-sizing: border-box !important;\n  box-shadow: none !important;\n}\n.sync-sidebar.collapsed .rail-nav-icon,\n.sync-sidebar.collapsed .rail-nav-icon svg {\n  color: #fff !important;\n  stroke: #fff !important;\n  opacity: 1 !important;\n}\n.sync-shell .sidebar-open-button,\n.sync-shell.sidebar-collapsed .sidebar-open-button,\n.sync-sidebar.collapsed + .sidebar-open-button {\n  display: none !important;\n}\n.create-modal-backdrop {\n  position: fixed !important;\n  inset: 0 !important;\n  z-index: 1000 !important;\n  display: grid !important;\n  place-items: center !important;\n  padding: 24px !important;\n  background: rgba(15, 23, 42, .56) !important;\n  -webkit-backdrop-filter: blur(2px) !important;\n  backdrop-filter: blur(2px) !important;\n}\n.create-modal {\n  width: min(960px, 100%) !important;\n  max-height: min(86vh, 820px) !important;\n  display: grid !important;\n  grid-template-rows: auto minmax(0, 1fr) !important;\n  border: 1px solid #cbd5e1 !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: 0 24px 70px rgba(15, 23, 42, .28) !important;\n  overflow: hidden !important;\n}\n.create-modal-head {\n  display: flex !important;\n  align-items: flex-start !important;\n  justify-content: space-between !important;\n  gap: 20px !important;\n  padding: 22px 26px !important;\n  border-bottom: 1px solid var(--office-line) !important;\n  background: #fff !important;\n}\n.create-modal-head h2 {\n  margin: 0 !important;\n  color: var(--office-text) !important;\n  font-size: 24px !important;\n  font-weight: 800 !important;\n}\n.create-modal-head p {\n  margin: 5px 0 0 !important;\n  color: var(--office-muted) !important;\n  font-size: 14px !important;\n}\n.create-modal-close {\n  width: 38px !important;\n  height: 38px !important;\n  min-width: 38px !important;\n  border: 1px solid #cbd5e1 !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n  color: #334155 !important;\n  font-size: 25px !important;\n  line-height: 1 !important;\n  cursor: pointer !important;\n}\n.create-modal-close:hover {\n  background: #f1f5f9 !important;\n  color: #0f172a !important;\n}\n.create-modal .create-panel {\n  grid-column: auto !important;\n  width: 100% !important;\n  min-width: 0 !important;\n  margin: 0 !important;\n  padding: 24px 26px 26px !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) 280px !important;\n  gap: 24px !important;\n  background: #f7f9fb !important;\n  overflow-y: auto !important;\n}\n.create-modal .create-main {\n  min-width: 0 !important;\n  display: grid !important;\n  align-content: start !important;\n  gap: 20px !important;\n}\n.create-modal .create-title {\n  display: flex !important;\n  align-items: center !important;\n  gap: 14px !important;\n}\n.create-modal .create-title h3,\n.create-modal .create-side h3,\n.create-modal .member-head h4,\n.create-modal .admin-list h4 {\n  margin: 0 !important;\n}\n.create-modal .create-title p,\n.create-modal .member-head p,\n.create-modal .create-side p {\n  margin: 4px 0 0 !important;\n  color: var(--office-muted) !important;\n}\n.create-modal .group-photo,\n.create-modal .preview-icon {\n  width: 58px !important;\n  height: 58px !important;\n  min-width: 58px !important;\n  border: 0 !important;\n  border-radius: 10px !important;\n  color: #fff !important;\n  display: grid !important;\n  place-items: center !important;\n  font-weight: 800 !important;\n  overflow: hidden !important;\n  cursor: pointer !important;\n}\n.create-modal .group-photo img,\n.create-modal .preview-icon img {\n  width: 100% !important;\n  height: 100% !important;\n  object-fit: cover !important;\n}\n.create-modal .photo-remove {\n  margin-top: 6px !important;\n  border: 0 !important;\n  background: transparent !important;\n  color: #b42318 !important;\n  padding: 0 !important;\n  cursor: pointer !important;\n}\n.create-modal .form-grid {\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) 210px !important;\n  gap: 16px !important;\n  padding: 20px !important;\n  border: 1px solid var(--office-line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n}\n.create-modal .form-grid label {\n  display: grid !important;\n  gap: 7px !important;\n  color: #344256 !important;\n  font-size: 14px !important;\n  font-weight: 700 !important;\n}\n.create-modal .form-grid label.wide {\n  grid-column: 1/-1 !important;\n}\n.create-modal .form-grid input,\n.create-modal .form-grid select,\n.create-modal .form-grid textarea,\n.create-modal .member-search-input {\n  width: 100% !important;\n  border: 1px solid #bfc9d6 !important;\n  border-radius: 6px !important;\n  background: #fff !important;\n  padding: 11px 12px !important;\n  color: var(--office-text) !important;\n  font-size: 14px !important;\n  outline: 0 !important;\n  box-sizing: border-box !important;\n}\n.create-modal .form-grid textarea {\n  resize: vertical !important;\n}\n.create-modal .form-grid input:focus,\n.create-modal .form-grid select:focus,\n.create-modal .form-grid textarea:focus,\n.create-modal .member-search-input:focus {\n  border-color: var(--office-blue) !important;\n  box-shadow: 0 0 0 3px rgba(37, 99, 168, .13) !important;\n}\n.create-modal .member-zone {\n  display: grid !important;\n  gap: 12px !important;\n  padding: 20px !important;\n  border: 1px solid var(--office-line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n}\n.create-modal .member-head {\n  display: flex !important;\n  justify-content: space-between !important;\n  gap: 16px !important;\n}\n.create-modal .member-head > span,\n.create-modal .role-pill {\n  height: max-content !important;\n  border-radius: 999px !important;\n  background: #e9f2fb !important;\n  color: var(--office-blue) !important;\n  padding: 5px 9px !important;\n  font-size: 12px !important;\n  font-weight: 800 !important;\n  white-space: nowrap !important;\n}\n.create-modal .member-list {\n  max-height: 180px !important;\n  display: grid !important;\n  gap: 7px !important;\n  overflow: auto !important;\n}\n.create-modal .member-row {\n  display: grid !important;\n  grid-template-columns: auto 34px minmax(0, 1fr) auto !important;\n  align-items: center !important;\n  gap: 9px !important;\n  padding: 8px !important;\n  border: 1px solid var(--office-line) !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n}\n.create-modal .member-row.selected {\n  border-color: #8eb1d5 !important;\n  background: #f1f6fb !important;\n}\n.create-modal .member-avatar {\n  width: 34px !important;\n  height: 34px !important;\n  border-radius: 50% !important;\n  background: #dce8f5 !important;\n  color: #173754 !important;\n  display: grid !important;\n  place-items: center !important;\n  font-size: 11px !important;\n  font-weight: 800 !important;\n}\n.create-modal .member-copy strong,\n.create-modal .member-copy small {\n  display: block !important;\n  overflow: hidden !important;\n  text-overflow: ellipsis !important;\n  white-space: nowrap !important;\n}\n.create-modal .member-copy small,\n.create-modal .empty-copy {\n  color: var(--office-muted) !important;\n  font-size: 12px !important;\n}\n.create-modal .create-side {\n  min-width: 0 !important;\n  display: grid !important;\n  align-content: start !important;\n  gap: 14px !important;\n  padding: 20px !important;\n  border: 1px solid var(--office-line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  text-align: left !important;\n}\n.create-modal .preview-icon {\n  margin: 0 !important;\n}\n.create-modal .preview-pills {\n  display: flex !important;\n  flex-wrap: wrap !important;\n  gap: 7px !important;\n}\n.create-modal .preview-pills span {\n  border-radius: 999px !important;\n  background: #edf3f9 !important;\n  color: #40536b !important;\n  padding: 5px 9px !important;\n  font-size: 12px !important;\n}\n.create-modal .settings-list,\n.create-modal .admin-list {\n  display: grid !important;\n  gap: 9px !important;\n  padding-top: 12px !important;\n  border-top: 1px solid var(--office-line) !important;\n}\n.create-modal .settings-list label,\n.create-modal .admin-list label {\n  display: flex !important;\n  align-items: center !important;\n  gap: 8px !important;\n  color: #344256 !important;\n  font-size: 13px !important;\n}\n.create-modal .save-btn,\n.create-modal .cancel-btn {\n  min-height: 42px !important;\n  border-radius: 6px !important;\n  font-size: 14px !important;\n  font-weight: 800 !important;\n  cursor: pointer !important;\n}\n.create-modal .save-btn {\n  border: 0 !important;\n  background: var(--office-blue) !important;\n  color: #fff !important;\n}\n.create-modal .save-btn:disabled {\n  background: #94a3b8 !important;\n  cursor: not-allowed !important;\n}\n.create-modal .cancel-btn {\n  border: 1px solid #bfc9d6 !important;\n  background: #fff !important;\n  color: #344256 !important;\n}\n@media (max-width: 760px) {\n  .create-modal-backdrop {\n    padding: 10px !important;\n  }\n  .create-modal {\n    max-height: 94vh !important;\n  }\n  .create-modal .create-panel {\n    grid-template-columns: 1fr !important;\n    padding: 18px !important;\n  }\n  .create-modal .form-grid {\n    grid-template-columns: 1fr !important;\n  }\n  .create-modal .form-grid label.wide {\n    grid-column: auto !important;\n  }\n  .create-modal-head {\n    padding: 18px !important;\n  }\n}\n.switch-group-section {\n  grid-row: 4 !important;\n  margin: 0 45px 30px !important;\n  padding: 24px !important;\n  border: 1px solid var(--office-line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  box-shadow: 0 2px 8px rgba(15, 23, 42, .05) !important;\n}\n.switch-group-heading {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: space-between !important;\n  gap: 18px !important;\n  margin-bottom: 18px !important;\n}\n.switch-group-heading h2 {\n  margin: 0 !important;\n  color: var(--office-text) !important;\n  font-size: 21px !important;\n  font-weight: 800 !important;\n}\n.switch-group-heading p {\n  margin: 5px 0 0 !important;\n  color: var(--office-muted) !important;\n  font-size: 13px !important;\n}\n.switch-group-heading > span {\n  border-radius: 999px !important;\n  background: #edf3f9 !important;\n  color: #40536b !important;\n  padding: 6px 10px !important;\n  font-size: 12px !important;\n  font-weight: 800 !important;\n  white-space: nowrap !important;\n}\n.account-switch-list {\n  display: grid !important;\n  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;\n  gap: 12px !important;\n}\n.account-switch-card {\n  min-width: 0 !important;\n  min-height: 76px !important;\n  display: grid !important;\n  grid-template-columns: 48px minmax(0, 1fr) auto !important;\n  align-items: center !important;\n  gap: 13px !important;\n  padding: 13px 15px !important;\n  border: 1px solid #cbd5e1 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: var(--office-text) !important;\n  text-align: left !important;\n  cursor: pointer !important;\n  transition:\n    border-color .18s ease,\n    background .18s ease,\n    box-shadow .18s ease !important;\n}\n.account-switch-card:hover {\n  border-color: #7da2c8 !important;\n  background: #f7fbff !important;\n}\n.account-switch-card.selected {\n  border-color: var(--office-blue) !important;\n  background: #f1f6fb !important;\n  box-shadow: 0 0 0 2px rgba(37, 99, 168, .10) !important;\n}\n.account-switch-avatar {\n  width: 48px !important;\n  height: 48px !important;\n  display: grid !important;\n  place-items: center !important;\n  border-radius: 10px !important;\n  background: #29477e;\n  color: #fff !important;\n  font-size: 14px !important;\n  font-weight: 900 !important;\n  overflow: hidden !important;\n}\n.account-switch-avatar.user-avatar {\n  border-radius: 50% !important;\n  background: #dce8f5 !important;\n  color: #173754 !important;\n}\n.account-switch-avatar img {\n  width: 100% !important;\n  height: 100% !important;\n  object-fit: cover !important;\n}\n.account-switch-copy {\n  min-width: 0 !important;\n}\n.account-switch-copy strong,\n.account-switch-copy small {\n  display: block !important;\n  overflow: hidden !important;\n  text-overflow: ellipsis !important;\n  white-space: nowrap !important;\n}\n.account-switch-copy strong {\n  font-size: 15px !important;\n}\n.account-switch-copy small {\n  margin-top: 5px !important;\n  color: var(--office-muted) !important;\n  font-size: 12px !important;\n}\n.current-account-badge,\n.switch-account-action {\n  border-radius: 999px !important;\n  padding: 5px 9px !important;\n  font-size: 11px !important;\n  font-weight: 800 !important;\n  white-space: nowrap !important;\n}\n.current-account-badge {\n  background: #dff5e8 !important;\n  color: #157347 !important;\n}\n.switch-account-action {\n  color: var(--office-blue) !important;\n}\n.groups-grid {\n  grid-row: 5 !important;\n}\n@media (max-width: 850px) {\n  .account-switch-list {\n    grid-template-columns: 1fr !important;\n  }\n}\n@media (max-width: 700px) {\n  .switch-group-section {\n    margin: 0 18px 24px !important;\n    padding: 18px !important;\n  }\n  .switch-group-heading {\n    align-items: flex-start !important;\n  }\n  .account-switch-card {\n    grid-template-columns: 42px minmax(0, 1fr) auto !important;\n    padding: 11px !important;\n  }\n  .account-switch-avatar {\n    width: 42px !important;\n    height: 42px !important;\n  }\n  .switch-account-action {\n    display: none !important;\n  }\n}\n.sync-main {\n  grid-template-rows: 104px auto auto auto auto !important;\n}\n.group-summary-grid {\n  grid-row: 2 !important;\n  margin-bottom: 24px !important;\n}\n.switch-group-section {\n  grid-row: 3 !important;\n  margin-bottom: 30px !important;\n}\n.groups-section-title {\n  grid-row: 4 !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 12px !important;\n  margin: 0 45px 18px !important;\n  color: var(--office-text) !important;\n  font-size: 22px !important;\n  font-weight: 800 !important;\n}\n.groups-section-title:after {\n  content: "" !important;\n  flex: 1 !important;\n  height: 1px !important;\n  background: var(--office-line) !important;\n}\n.groups-section-heading {\n  grid-row: 4 !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 16px !important;\n  margin: 0 45px 18px !important;\n}\n.groups-section-heading .groups-section-title {\n  flex: 1 !important;\n  margin: 0 !important;\n}\n.groups-section-heading .filter-box {\n  grid-column: auto !important;\n  justify-self: auto !important;\n  flex: 0 0 auto !important;\n  margin: 0 !important;\n}\n.groups-grid {\n  grid-row: 5 !important;\n  align-items: stretch !important;\n}\n.group-card-link {\n  height: 100% !important;\n  box-sizing: border-box !important;\n}\n@media (max-width: 700px) {\n  .sync-main {\n    grid-template-rows: auto auto auto auto auto !important;\n  }\n  .groups-section-heading {\n    order: 5 !important;\n    grid-row: auto !important;\n    margin: 28px 18px 18px !important;\n    gap: 8px !important;\n  }\n  .groups-section-heading .groups-section-title {\n    margin: 0 !important;\n    font-size: 19px !important;\n  }\n  .groups-section-heading .filter-box {\n    margin-left: auto !important;\n  }\n}\n.mobile-group-nav,\n.mobile-card-actions {\n  display: none !important;\n}\n@media (max-width: 700px) {\n  :host {\n    --mobile-navy:#063e8f;\n    --mobile-bg:#f3f8fe;\n    --mobile-line:#bcc9da;\n    background: var(--mobile-bg) !important;\n  }\n  .sync-shell,\n  .sync-shell.sidebar-collapsed {\n    display: block !important;\n    height: auto !important;\n    min-height: 100% !important;\n    background: var(--mobile-bg) !important;\n  }\n  .group-workspace-breadcrumb {\n    position: relative !important;\n    height: 59px !important;\n    padding: 0 30px !important;\n    background: #edf6ff !important;\n    border-bottom: 1px solid #c9d5e2 !important;\n    color: var(--mobile-navy) !important;\n    font-size: 15px !important;\n    gap: 0 !important;\n  }\n  .group-workspace-breadcrumb:before {\n    content: "\\2190    Back";\n    font-size: 15px !important;\n    font-weight: 500 !important;\n  }\n  .group-workspace-breadcrumb > * {\n    display: none !important;\n  }\n  .sync-main {\n    display: flex !important;\n    flex-direction: column !important;\n    min-height: calc(100vh - 137px) !important;\n    height: auto !important;\n    overflow: visible !important;\n    padding-bottom: 128px !important;\n    background: var(--mobile-bg) !important;\n  }\n  .sync-topbar,\n  .clean-title-row {\n    display: none !important;\n  }\n  .overview-head {\n    display: block !important;\n    order: 1 !important;\n    padding: 29px 18px 0 !important;\n  }\n  .overview-head .breadcrumb {\n    display: flex !important;\n    align-items: center !important;\n    gap: 8px !important;\n    margin: 0 0 8px !important;\n    color: #263447 !important;\n    font-size: 12px !important;\n  }\n  .overview-head .breadcrumb a {\n    color: #263447 !important;\n    text-decoration: none !important;\n  }\n  .overview-head h2 {\n    margin: 0 !important;\n    color: var(--mobile-navy) !important;\n    font-size: 25px !important;\n    line-height: 1.15 !important;\n    font-weight: 500 !important;\n  }\n  .overview-head > div > p:last-child {\n    display: none !important;\n  }\n  .overview-head > .create-btn {\n    display: none !important;\n  }\n  .group-summary-grid {\n    display: block !important;\n    order: 2 !important;\n    margin: 29px 18px 0 !important;\n  }\n  .group-summary-card {\n    min-height: 109px !important;\n    height: 109px !important;\n    padding: 24px 22px !important;\n    border: 1px solid var(--mobile-line) !important;\n    border-radius: 9px !important;\n    box-shadow: 0 3px 12px rgba(55, 79, 110, .07) !important;\n    background: #fff !important;\n    gap: 13px !important;\n  }\n  .group-summary-card small {\n    color: #182337 !important;\n    font-size: 12px !important;\n    letter-spacing: .04em !important;\n    font-weight: 500 !important;\n  }\n  .group-summary-card strong {\n    color: var(--mobile-navy) !important;\n    font-size: 28px !important;\n    font-weight: 500 !important;\n  }\n  .clean-actions {\n    display: flex !important;\n    flex-direction: column !important;\n    order: 3 !important;\n    gap: 17px !important;\n    margin: 26px 18px 0 !important;\n  }\n  .clean-actions .group-search {\n    display: flex !important;\n    width: 100% !important;\n    height: 51px !important;\n    min-height: 51px !important;\n    box-sizing: border-box !important;\n    border: 1px solid var(--mobile-line) !important;\n    border-radius: 8px !important;\n    background: #edf6ff !important;\n    padding: 0 14px !important;\n    gap: 10px !important;\n    color: #667489 !important;\n  }\n  .clean-actions .group-search span {\n    font-size: 21px !important;\n  }\n  .clean-actions .group-search input {\n    width: 100% !important;\n    height: 100% !important;\n    padding: 0 !important;\n    background: transparent !important;\n    border: 0 !important;\n    box-shadow: none !important;\n    color: #334155 !important;\n    font-size: 15px !important;\n  }\n  .clean-actions .create-btn {\n    display: flex !important;\n    align-items: center !important;\n    justify-content: center !important;\n    width: 100% !important;\n    height: 53px !important;\n    min-height: 53px !important;\n    border: 1px solid #002f77 !important;\n    border-radius: 8px !important;\n    background: var(--mobile-navy) !important;\n    box-shadow: none !important;\n    font-size: 17px !important;\n    font-weight: 500 !important;\n    gap: 12px !important;\n  }\n  .clean-actions .create-btn span {\n    font-size: 25px !important;\n    line-height: 1 !important;\n  }\n  .switch-group-section {\n    display: block !important;\n    order: 4 !important;\n    margin: 27px 18px 0 !important;\n    padding: 0 !important;\n    border: 0 !important;\n    border-radius: 0 !important;\n    background: transparent !important;\n    box-shadow: none !important;\n  }\n  .switch-group-heading {\n    margin: 0 0 16px !important;\n    align-items: center !important;\n  }\n  .switch-group-heading h2 {\n    font-size: 19px !important;\n    color: #080d16 !important;\n    font-weight: 500 !important;\n  }\n  .switch-group-heading p {\n    display: none !important;\n  }\n  .switch-group-heading > span {\n    padding: 7px 14px !important;\n    background: #e8f2fc !important;\n    color: #303b4b !important;\n    font-size: 12px !important;\n    font-weight: 400 !important;\n  }\n  .account-switch-list {\n    display: grid !important;\n    grid-template-columns: 1fr !important;\n    gap: 14px !important;\n  }\n  .account-switch-card {\n    min-height: 82px !important;\n    box-sizing: border-box !important;\n    padding: 12px 18px !important;\n    border: 1px solid var(--mobile-line) !important;\n    border-radius: 8px !important;\n    background: #fff !important;\n    box-shadow: none !important;\n  }\n  .account-switch-card.selected {\n    border: 2px solid var(--mobile-navy) !important;\n    background: #fff !important;\n    box-shadow: none !important;\n  }\n  .account-switch-avatar {\n    width: 45px !important;\n    height: 45px !important;\n    border-radius: 50% !important;\n    background: #e7eef7 !important;\n    color: var(--mobile-navy) !important;\n  }\n  .account-switch-card:not(.selected) .account-switch-avatar {\n    border-radius: 6px !important;\n  }\n  .account-switch-copy strong {\n    font-size: 16px !important;\n    font-weight: 600 !important;\n    color: #070b12 !important;\n  }\n  .account-switch-copy small {\n    margin-top: 4px !important;\n    font-size: 12px !important;\n    color: #293444 !important;\n  }\n  .current-account-badge {\n    background: #b7cdfc !important;\n    color: #38527e !important;\n    font-weight: 400 !important;\n  }\n  .groups-section-title {\n    display: flex !important;\n    order: 5 !important;\n    margin: 28px 18px 18px !important;\n    color: #080d16 !important;\n    font-size: 19px !important;\n    font-weight: 500 !important;\n  }\n  .groups-section-title:after {\n    display: none !important;\n  }\n  .filter-box {\n    display: flex !important;\n    align-items: center !important;\n    justify-content: center !important;\n    gap: 5px !important;\n    margin-left: auto !important;\n    width: auto !important;\n    min-width: 0 !important;\n    height: 31px !important;\n    padding: 0 13px !important;\n    border: 0 !important;\n    border-radius: 999px !important;\n    background: #e8f2fc !important;\n    font-size: 12px !important;\n    font-weight: 400 !important;\n  }\n  .filter-box select {\n    display: none !important;\n  }\n  .groups-grid {\n    display: grid !important;\n    order: 6 !important;\n    grid-template-columns: 1fr !important;\n    gap: 17px !important;\n    padding: 0 18px 24px !important;\n  }\n  .group-card-link {\n    min-height: 244px !important;\n    height: auto !important;\n    padding: 22px !important;\n    border: 1px solid var(--mobile-line) !important;\n    border-radius: 8px !important;\n    box-shadow: 0 3px 12px rgba(55, 79, 110, .07) !important;\n    background: #fff !important;\n  }\n  .group-card-link .card-top {\n    margin-bottom: 18px !important;\n  }\n  .group-card-link .group-card-photo,\n  .group-card-link .group-icon {\n    width: 62px !important;\n    height: 62px !important;\n    border-radius: 12px !important;\n  }\n  .group-card-link .activity-pill {\n    padding: 7px 14px !important;\n    background: #edf6ff !important;\n    color: #405b83 !important;\n    font-weight: 400 !important;\n  }\n  .group-card-link h3 {\n    margin: 0 0 9px !important;\n    font-size: 19px !important;\n    font-weight: 500 !important;\n  }\n  .group-card-link .member-line {\n    display: flex !important;\n    margin: 0 !important;\n    padding: 0 !important;\n    justify-content: flex-start !important;\n    gap: 18px !important;\n    color: #1e2a3b !important;\n    font-size: 12px !important;\n    font-weight: 400 !important;\n  }\n  .mobile-card-actions {\n    display: grid !important;\n    grid-template-columns: 1fr 1fr !important;\n    gap: 9px !important;\n    margin-top: auto !important;\n    padding-top: 28px !important;\n  }\n  .mobile-card-actions button {\n    height: 38px !important;\n    border: 1px solid var(--mobile-navy) !important;\n    border-radius: 8px !important;\n    background: #fff !important;\n    color: var(--mobile-navy) !important;\n    font-size: 12px !important;\n    cursor: pointer !important;\n  }\n  .mobile-card-actions button:last-child {\n    background: var(--mobile-navy) !important;\n    color: #fff !important;\n  }\n  .mobile-group-nav {\n    position: fixed !important;\n    z-index: 20 !important;\n    left: 0 !important;\n    right: 0 !important;\n    bottom: 59px !important;\n    height: 61px !important;\n    display: grid !important;\n    grid-template-columns: repeat(3, 1fr) !important;\n    border-top: 1px solid #bdc9d9 !important;\n    background: #edf6ff !important;\n  }\n  .mobile-group-nav button {\n    position: relative !important;\n    display: grid !important;\n    place-items: center !important;\n    align-content: center !important;\n    gap: 3px !important;\n    border: 0 !important;\n    background: transparent !important;\n    color: #182337 !important;\n    font-size: 10px !important;\n    font-weight: 400 !important;\n    cursor: pointer !important;\n  }\n  .mobile-group-nav button span {\n    font-size: 25px !important;\n    line-height: 22px !important;\n    color: #111b2b !important;\n  }\n  .mobile-group-nav button.active,\n  .mobile-group-nav button.active span {\n    color: var(--mobile-navy) !important;\n  }\n  .mobile-group-nav i {\n    position: absolute !important;\n    top: 8px !important;\n    right: calc(50% - 20px) !important;\n    width: 14px !important;\n    height: 14px !important;\n    display: grid !important;\n    place-items: center !important;\n    border-radius: 50% !important;\n    background: var(--mobile-navy) !important;\n    color: #fff !important;\n    font-size: 9px !important;\n    font-style: normal !important;\n  }\n}\n@media (max-width: 700px) {\n  .sync-shell,\n  .sync-shell.sidebar-collapsed {\n    display: block !important;\n    min-height: 100% !important;\n    background: #fff !important;\n  }\n  .group-workspace-breadcrumb {\n    display: none !important;\n  }\n  .sync-main {\n    min-height: calc(100vh - 78px) !important;\n    padding-bottom: 128px !important;\n    background: #fff !important;\n  }\n  .overview-head {\n    padding-top: 27px !important;\n  }\n}\n.sync-shell.header-entry,\n.sync-shell.header-entry.sidebar-collapsed {\n  grid-template-columns: minmax(0, 1fr) !important;\n  grid-template-rows: minmax(0, 1fr) !important;\n}\n.sync-shell.header-entry .group-workspace-breadcrumb,\n.sync-shell.header-entry .sync-sidebar,\n.sync-shell.header-entry .sidebar-backdrop,\n.sync-shell.header-entry .sidebar-open-button {\n  display: none !important;\n}\n.sync-shell.header-entry .sync-main {\n  grid-column: 1 !important;\n  grid-row: 1 !important;\n}\n@media (max-width: 700px) {\n  :host {\n    display: block !important;\n    height: auto !important;\n    min-height: 0 !important;\n    margin: 0 !important;\n    padding: 0 !important;\n    transform: none !important;\n  }\n  .sync-shell.header-entry,\n  .sync-shell.header-entry.sidebar-collapsed {\n    display: block !important;\n    width: 100% !important;\n    height: auto !important;\n    min-height: 0 !important;\n    margin: 0 !important;\n    padding: 0 !important;\n    overflow: visible !important;\n    transform: none !important;\n  }\n  .sync-shell.header-entry .sync-main {\n    display: flex !important;\n    position: static !important;\n    grid-column: auto !important;\n    grid-row: auto !important;\n    width: 100% !important;\n    height: auto !important;\n    min-height: 0 !important;\n    margin: 0 !important;\n    padding: 0 0 24px !important;\n    overflow: visible !important;\n    transform: none !important;\n    align-content: flex-start !important;\n    justify-content: flex-start !important;\n  }\n  .sync-shell.header-entry .overview-head {\n    display: block !important;\n    position: static !important;\n    width: auto !important;\n    margin: 0 !important;\n    padding: 18px 18px 0 !important;\n    transform: none !important;\n  }\n  .sync-shell.header-entry .group-summary-grid {\n    margin: 24px 18px 0 !important;\n  }\n  .sync-shell.header-entry .clean-actions {\n    margin: 18px 18px 0 !important;\n  }\n}\n.invite-reference-page {\n  display: none;\n}\n.mobile-group-tabs {\n  display: none;\n}\n@media (max-width: 700px) {\n  .sync-shell .mobile-group-nav {\n    display: none !important;\n  }\n  .sync-shell.invite-view .group-invite-phone {\n    display: none !important;\n  }\n  .sync-shell.invite-view .sync-main {\n    padding-bottom: 28px !important;\n    background: #f7f8ff !important;\n  }\n  .sync-shell.invite-view .invite-reference-page {\n    display: block !important;\n    order: 1 !important;\n    padding: 25px 23px 28px !important;\n    color: #07152f !important;\n  }\n  .sync-shell.invite-view .overview-head,\n  .sync-shell.invite-view .clean-actions,\n  .sync-shell.invite-view .group-summary-grid,\n  .sync-shell.invite-view .switch-group-section,\n  .sync-shell.invite-view .groups-section-heading,\n  .sync-shell.invite-view .groups-grid,\n  .sync-shell.invite-view .activity-section,\n  .sync-shell.invite-view .invites-panel,\n  .sync-shell.invite-view .status {\n    display: none !important;\n  }\n  .invite-reference-breadcrumb {\n    display: flex !important;\n    align-items: center !important;\n    gap: 14px !important;\n    margin: 0 0 39px !important;\n    font-size: 16px !important;\n    letter-spacing: .02em !important;\n    color: #121b2d !important;\n  }\n  .invite-reference-breadcrumb a {\n    color: inherit !important;\n    text-decoration: none !important;\n  }\n  .invite-reference-breadcrumb span {\n    color: #697386 !important;\n    font-size: 23px !important;\n    font-weight: 300 !important;\n  }\n  .invite-reference-breadcrumb strong {\n    font-weight: 700 !important;\n  }\n  .mobile-group-tabs {\n    display: flex !important;\n    align-items: center !important;\n    gap: 0 !important;\n    margin: 0 0 24px !important;\n    border-bottom: 1px solid #c8d2e1 !important;\n  }\n  .mobile-group-tabs button {\n    flex: 1 !important;\n    min-height: 40px !important;\n    border: 0 !important;\n    border-bottom: 3px solid transparent !important;\n    background: transparent !important;\n    color: #59677e !important;\n    font-size: 14px !important;\n    font-weight: 600 !important;\n    cursor: pointer !important;\n  }\n  .mobile-group-tabs button.active {\n    border-bottom-color: #c90013 !important;\n    color: #c90013 !important;\n  }\n  .overview-head .mobile-group-tabs {\n    margin-top: 20px !important;\n  }\n  .invite-reference-breadcrumb + .mobile-group-tabs {\n    margin-top: -18px !important;\n    margin-bottom: 30px !important;\n  }\n  .invite-reference-heading h2 {\n    margin: 0 !important;\n    font-size: 31px !important;\n    line-height: 1.1 !important;\n    font-weight: 700 !important;\n    letter-spacing: -.03em !important;\n  }\n  .invite-reference-heading p {\n    margin: 13px 0 0 !important;\n    color: #3e4655 !important;\n    font-size: 20px !important;\n    line-height: 1.35 !important;\n  }\n  .invite-reference-section-head {\n    display: flex !important;\n    align-items: center !important;\n    justify-content: space-between !important;\n    gap: 12px !important;\n    margin: 38px 0 22px !important;\n  }\n  .invite-reference-section-head h3 {\n    margin: 0 !important;\n    font-size: 25px !important;\n    line-height: 1.15 !important;\n    font-weight: 700 !important;\n    letter-spacing: -.025em !important;\n  }\n  .invite-reference-section-head span {\n    flex: 0 0 auto !important;\n    border-radius: 999px !important;\n    padding: 9px 17px !important;\n    background: #dbe8ff !important;\n    color: #7890ba !important;\n    font-size: 14px !important;\n    font-weight: 700 !important;\n    letter-spacing: .03em !important;\n  }\n  .invite-reference-empty {\n    min-height: 405px !important;\n    display: flex !important;\n    flex-direction: column !important;\n    align-items: center !important;\n    justify-content: center !important;\n    padding: 25px 18px !important;\n    border: 1px solid #bac3d0 !important;\n    border-radius: 11px !important;\n    background: #fff !important;\n    box-shadow: 0 2px 4px rgba(33, 49, 79, .08) !important;\n    text-align: center !important;\n  }\n  .invite-reference-envelope {\n    width: 93px !important;\n    height: 93px !important;\n    display: grid !important;\n    place-items: center !important;\n    border-radius: 18px !important;\n    background: #edf3ff !important;\n    color: #071c4d !important;\n  }\n  .invite-reference-envelope svg {\n    width: 42px !important;\n    height: 42px !important;\n    fill: none !important;\n    stroke: currentColor !important;\n    stroke-width: 1.7 !important;\n    stroke-linejoin: round !important;\n    stroke-linecap: round !important;\n  }\n  .invite-reference-empty h3 {\n    margin: 39px 0 10px !important;\n    font-size: 26px !important;\n    line-height: 1.15 !important;\n    font-weight: 700 !important;\n    letter-spacing: -.02em !important;\n  }\n  .invite-reference-empty p {\n    margin: 0 !important;\n    color: #303743 !important;\n    font-size: 20px !important;\n    line-height: 1.4 !important;\n  }\n  .discover-groups-button {\n    display: flex !important;\n    align-items: center !important;\n    justify-content: center !important;\n    gap: 13px !important;\n    width: 252px !important;\n    height: 57px !important;\n    margin-top: 25px !important;\n    border: 1px solid #020f2d !important;\n    border-radius: 16px !important;\n    background: #031c4b !important;\n    color: #fff !important;\n    font-size: 17px !important;\n    font-weight: 600 !important;\n    letter-spacing: .02em !important;\n    cursor: pointer !important;\n  }\n  .discover-groups-button svg {\n    width: 21px !important;\n    height: 21px !important;\n    fill: none !important;\n    stroke: currentColor !important;\n    stroke-width: 2 !important;\n    stroke-linecap: round !important;\n  }\n  .invite-reference-help {\n    margin-top: 34px !important;\n    padding: 33px 35px 34px !important;\n    border-radius: 11px !important;\n    background: #193662 !important;\n    color: #fff !important;\n  }\n  .help-title {\n    display: flex !important;\n    align-items: center !important;\n    gap: 18px !important;\n  }\n  .help-title span {\n    width: 28px !important;\n    height: 28px !important;\n    display: grid !important;\n    place-items: center !important;\n    border: 3px solid #f00012 !important;\n    border-radius: 50% !important;\n    color: #f00012 !important;\n    font-size: 19px !important;\n    font-weight: 700 !important;\n  }\n  .help-title h3 {\n    margin: 0 !important;\n    font-size: 27px !important;\n    font-weight: 700 !important;\n  }\n  .invite-reference-help p {\n    margin: 21px 0 19px !important;\n    color: #91a9d2 !important;\n    font-size: 20px !important;\n    line-height: 1.7 !important;\n  }\n  .invite-reference-help a {\n    color: #f00012 !important;\n    font-size: 19px !important;\n    font-weight: 600 !important;\n    text-decoration: none !important;\n  }\n  .invite-reference-help a span {\n    font-size: 24px !important;\n    margin-left: 5px !important;\n  }\n  .invite-reference-list {\n    display: grid !important;\n    gap: 12px !important;\n  }\n  .invite-reference-request {\n    display: grid !important;\n    grid-template-columns: 54px minmax(0, 1fr) !important;\n    gap: 14px !important;\n    padding: 18px !important;\n    border: 1px solid #bac3d0 !important;\n    border-radius: 11px !important;\n    background: #fff !important;\n  }\n  .invite-reference-avatar {\n    width: 54px !important;\n    height: 54px !important;\n    display: grid !important;\n    place-items: center !important;\n    border-radius: 14px !important;\n    color: #fff !important;\n    font-weight: 700 !important;\n  }\n  .invite-reference-request strong {\n    font-size: 18px !important;\n  }\n  .invite-reference-request p {\n    margin: 5px 0 0 !important;\n    color: #4c5668 !important;\n  }\n  .invite-reference-actions {\n    grid-column: 1/-1 !important;\n    display: flex !important;\n    justify-content: flex-end !important;\n    gap: 9px !important;\n  }\n  .invite-reference-actions button {\n    border: 1px solid #031c4b !important;\n    border-radius: 8px !important;\n    padding: 9px 14px !important;\n    background: #fff !important;\n    color: #031c4b !important;\n    font-weight: 600 !important;\n  }\n  .invite-reference-actions button:last-child {\n    background: #031c4b !important;\n    color: #fff !important;\n  }\n}\n/*# sourceMappingURL=account-groups.page.css.map */\n'] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountGroupsPageComponent, { className: "AccountGroupsPageComponent", filePath: "src/app/pages/account-groups.page.ts", lineNumber: 892 });
})();
export {
  AccountGroupsPageComponent
};
//# debugId=153e7884-6e8f-59a7-b321-94040895b188
//# sourceMappingURL=chunk-CBGLQWLS.js.map
