import {
  WorkspaceChatCryptoService,
  WorkspaceChatNavigationComponent
} from "./chunk-7XVGV2ZG.js";
import {
  CheckboxControlValueAccessor,
  DefaultValueAccessor,
  FormsModule,
  MaxLengthValidator,
  NgControlStatus,
  NgModel,
  NgSelectOption,
  SelectControlValueAccessor,
  ɵNgSelectMultipleOption
} from "./chunk-JGSEDJ7T.js";
import {
  ApiService
} from "./chunk-WESS4JIT.js";
import {
  ActivatedRoute,
  CommonModule,
  DatePipe,
  Router,
  RouterLink
} from "./chunk-NAVZJYAE.js";
import {
  AuthService
} from "./chunk-XX4Q2LGQ.js";
import {
  Component,
  firstValueFrom,
  inject,
  setClassMetadata,
  signal,
  ɵsetClassDebugInfo,
  ɵɵadvance,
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
  ɵɵnextContext,
  ɵɵpipe,
  ɵɵpipeBind2,
  ɵɵproperty,
  ɵɵpureFunction1,
  ɵɵreference,
  ɵɵrepeater,
  ɵɵrepeaterCreate,
  ɵɵresetView,
  ɵɵrestoreView,
  ɵɵsanitizeUrl,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtextInterpolate1,
  ɵɵtwoWayBindingSet,
  ɵɵtwoWayListener,
  ɵɵtwoWayProperty
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import {
  __spreadValues
} from "./chunk-7OWJBBAS.js";

// src/app/pages/workspace-chat-settings.page.ts
var _c0 = (a0) => ["/chat/settings", a0];
var _forTrack0 = ($index, $item) => $item.key;
var _forTrack1 = ($index, $item) => $item.deviceKeyId;
function WorkspaceChatSettingsPageComponent_Conditional_15_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 10);
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275property("src", ctx_r0.profileImage(), \u0275\u0275sanitizeUrl);
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_16_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275text(0);
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275textInterpolate1(" ", ctx_r0.initials(), " ");
  }
}
function WorkspaceChatSettingsPageComponent_For_26_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 17)(1, "span", 5);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span")(4, "strong");
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "small");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const item_r2 = ctx.$implicit;
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275classProp("active", ctx_r0.section() === item_r2.key);
    \u0275\u0275property("routerLink", \u0275\u0275pureFunction1(6, _c0, item_r2.key));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r2.icon);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(item_r2.label);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r2.description);
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_32_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 15);
    \u0275\u0275text(1, "Loading settings\u2026");
    \u0275\u0275elementEnd();
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_33_Template(rf, ctx) {
  if (rf & 1) {
    const _r3 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 16);
    \u0275\u0275text(1);
    \u0275\u0275elementStart(2, "button", 18);
    \u0275\u0275listener("click", function WorkspaceChatSettingsPageComponent_Conditional_33_Template_button_click_2_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.load());
    });
    \u0275\u0275text(3, "Retry");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("", ctx_r0.error(), " ");
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Conditional_11_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 22);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r0.error());
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Conditional_4_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 31);
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext(3);
    \u0275\u0275property("src", ctx_r0.profileImage(), \u0275\u0275sanitizeUrl);
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Conditional_5_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext(3);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r0.initials());
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Template(rf, ctx) {
  if (rf & 1) {
    const _r4 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "section", 23)(1, "input", 29, 0);
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Template_input_change_1_listener($event) {
      \u0275\u0275restoreView(_r4);
      const ctx_r0 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r0.selectProfileImage($event));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "button", 30);
    \u0275\u0275listener("click", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Template_button_click_3_listener() {
      \u0275\u0275restoreView(_r4);
      const photoInput_r5 = \u0275\u0275reference(2);
      return \u0275\u0275resetView(photoInput_r5.click());
    });
    \u0275\u0275conditionalCreate(4, WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Conditional_4_Template, 1, 1, "img", 31)(5, WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Conditional_5_Template, 2, 1, "span");
    \u0275\u0275elementStart(6, "i")(7, "span", 5);
    \u0275\u0275text(8, "photo_camera");
    \u0275\u0275elementEnd();
    \u0275\u0275text(9, "Change photo");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(10, "p", 32);
    \u0275\u0275text(11, "Click your picture to choose a new photo.");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "div", 33)(13, "label");
    \u0275\u0275text(14, "About");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "div")(16, "input", 34);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Template_input_ngModelChange_16_listener($event) {
      \u0275\u0275restoreView(_r4);
      const ctx_r0 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r0.about, $event) || (ctx_r0.about = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementStart(17, "span", 5);
    \u0275\u0275text(18, "edit");
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(19, "div", 33)(20, "label");
    \u0275\u0275text(21, "Name");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(22, "div")(23, "input", 35);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Template_input_ngModelChange_23_listener($event) {
      \u0275\u0275restoreView(_r4);
      const ctx_r0 = \u0275\u0275nextContext(2);
      \u0275\u0275twoWayBindingSet(ctx_r0.profileName, $event) || (ctx_r0.profileName = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementStart(24, "span", 5);
    \u0275\u0275text(25, "edit");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(26, "small");
    \u0275\u0275text(27, "This name is visible to people who chat with you.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(28, "div", 36)(29, "label");
    \u0275\u0275text(30, "Email");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(31, "div")(32, "span", 5);
    \u0275\u0275text(33, "mail");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(34, "strong");
    \u0275\u0275text(35);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(36, "div", 36)(37, "label");
    \u0275\u0275text(38, "Username");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(39, "div")(40, "span", 5);
    \u0275\u0275text(41, "alternate_email");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(42, "strong");
    \u0275\u0275text(43);
    \u0275\u0275elementEnd()()();
    \u0275\u0275elementStart(44, "button", 37);
    \u0275\u0275listener("click", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Template_button_click_44_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r0 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r0.saveProfile());
    });
    \u0275\u0275text(45, "Save profile");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(4);
    \u0275\u0275conditional(ctx_r0.profileImage() ? 4 : 5);
    \u0275\u0275advance(12);
    \u0275\u0275twoWayProperty("ngModel", ctx_r0.about);
    \u0275\u0275control();
    \u0275\u0275advance(7);
    \u0275\u0275twoWayProperty("ngModel", ctx_r0.profileName);
    \u0275\u0275control();
    \u0275\u0275advance(12);
    \u0275\u0275textInterpolate(ctx_r0.profile()?.email || ctx_r0.authEmail());
    \u0275\u0275advance(8);
    \u0275\u0275textInterpolate(ctx_r0.username());
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r0.profileSaving() || !ctx_r0.profileName.trim());
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_13_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 24)(1, "a", 38)(2, "span", 5);
    \u0275\u0275text(3, "security");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span")(5, "b");
    \u0275\u0275text(6, "Security notifications");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "small");
    \u0275\u0275text(8, "Encryption and registered devices");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "span", 5);
    \u0275\u0275text(10, "chevron_right");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(11, "button", 18);
    \u0275\u0275listener("click", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_13_Template_button_click_11_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r0 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r0.downloadAccountInfo());
    });
    \u0275\u0275elementStart(12, "span", 5);
    \u0275\u0275text(13, "description");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "span")(15, "b");
    \u0275\u0275text(16, "Request account info");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "small");
    \u0275\u0275text(18, "Download your profile and chat settings");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(19, "span", 5);
    \u0275\u0275text(20, "download");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(21, "a", 39)(22, "span", 5);
    \u0275\u0275text(23, "manage_accounts");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(24, "span")(25, "b");
    \u0275\u0275text(26, "Manage account");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(27, "small");
    \u0275\u0275text(28, "Password, deactivation, and deletion");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(29, "span", 5);
    \u0275\u0275text(30, "chevron_right");
    \u0275\u0275elementEnd()()();
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template(rf, ctx) {
  if (rf & 1) {
    const _r7 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 25)(1, "label", 40)(2, "span")(3, "b");
    \u0275\u0275text(4, "Online presence");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "small");
    \u0275\u0275text(6, "Allow eligible contacts to see when you are online.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "input", 41);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template_input_ngModelChange_7_listener($event) {
      \u0275\u0275restoreView(_r7);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.showPresence, $event) || (model_r8.showPresence = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template_input_change_7_listener() {
      \u0275\u0275restoreView(_r7);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ showPresence: model_r8.showPresence }));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "label", 40)(9, "span")(10, "b");
    \u0275\u0275text(11, "Read receipts");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "small");
    \u0275\u0275text(13, "Send read timestamps when you open messages.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(14, "input", 41);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template_input_ngModelChange_14_listener($event) {
      \u0275\u0275restoreView(_r7);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.sendReadReceipts, $event) || (model_r8.sendReadReceipts = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template_input_change_14_listener() {
      \u0275\u0275restoreView(_r7);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ sendReadReceipts: model_r8.sendReadReceipts }));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "label")(16, "span");
    \u0275\u0275text(17, "Profile visibility");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(18, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template_select_ngModelChange_18_listener($event) {
      \u0275\u0275restoreView(_r7);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.profileVisibility, $event) || (model_r8.profileVisibility = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template_select_change_18_listener() {
      \u0275\u0275restoreView(_r7);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ profileVisibility: model_r8.profileVisibility }));
    });
    \u0275\u0275elementStart(19, "option", 43);
    \u0275\u0275text(20, "Everyone");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "option", 44);
    \u0275\u0275text(22, "Contacts");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(23, "option", 45);
    \u0275\u0275text(24, "Nobody");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(25, "label")(26, "span");
    \u0275\u0275text(27, "Group invitations");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(28, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template_select_ngModelChange_28_listener($event) {
      \u0275\u0275restoreView(_r7);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.groupInviteEligibility, $event) || (model_r8.groupInviteEligibility = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template_select_change_28_listener() {
      \u0275\u0275restoreView(_r7);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ groupInviteEligibility: model_r8.groupInviteEligibility }));
    });
    \u0275\u0275elementStart(29, "option", 43);
    \u0275\u0275text(30, "Everyone");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(31, "option", 44);
    \u0275\u0275text(32, "Contacts");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(33, "option", 45);
    \u0275\u0275text(34, "Nobody");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(35, "label")(36, "span");
    \u0275\u0275text(37, "Disappearing messages");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(38, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template_select_ngModelChange_38_listener($event) {
      \u0275\u0275restoreView(_r7);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.defaultDisappearingMessagesHours, $event) || (model_r8.defaultDisappearingMessagesHours = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template_select_change_38_listener() {
      \u0275\u0275restoreView(_r7);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ defaultDisappearingMessagesHours: model_r8.defaultDisappearingMessagesHours || 0 }));
    });
    \u0275\u0275elementStart(39, "option", 46);
    \u0275\u0275text(40, "Off");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(41, "option", 46);
    \u0275\u0275text(42, "24 hours");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(43, "option", 46);
    \u0275\u0275text(44, "7 days");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(45, "option", 46);
    \u0275\u0275text(46, "90 days");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const model_r8 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275twoWayProperty("ngModel", model_r8.showPresence);
    \u0275\u0275control();
    \u0275\u0275advance(7);
    \u0275\u0275twoWayProperty("ngModel", model_r8.sendReadReceipts);
    \u0275\u0275control();
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", model_r8.profileVisibility);
    \u0275\u0275control();
    \u0275\u0275advance(10);
    \u0275\u0275twoWayProperty("ngModel", model_r8.groupInviteEligibility);
    \u0275\u0275control();
    \u0275\u0275advance(10);
    \u0275\u0275twoWayProperty("ngModel", model_r8.defaultDisappearingMessagesHours);
    \u0275\u0275control();
    \u0275\u0275advance();
    \u0275\u0275property("ngValue", void 0);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngValue", 24);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngValue", 168);
    \u0275\u0275advance(2);
    \u0275\u0275property("ngValue", 2160);
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template(rf, ctx) {
  if (rf & 1) {
    const _r9 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 26)(1, "h3");
    \u0275\u0275text(2, "Display");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 25)(4, "label")(5, "span");
    \u0275\u0275text(6, "Theme");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_ngModelChange_7_listener($event) {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.theme, $event) || (model_r8.theme = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_change_7_listener() {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ theme: model_r8.theme }));
    });
    \u0275\u0275elementStart(8, "option", 47);
    \u0275\u0275text(9, "System default");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(10, "option", 48);
    \u0275\u0275text(11, "Light");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "option", 49);
    \u0275\u0275text(13, "Dark");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "label")(15, "span");
    \u0275\u0275text(16, "Wallpaper");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_ngModelChange_17_listener($event) {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.wallpaper, $event) || (model_r8.wallpaper = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_change_17_listener() {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ wallpaper: model_r8.wallpaper }));
    });
    \u0275\u0275elementStart(18, "option", 46);
    \u0275\u0275text(19, "Default");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(20, "option", 50);
    \u0275\u0275text(21, "Plain");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(22, "option", 51);
    \u0275\u0275text(23, "Soft blue");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(24, "option", 52);
    \u0275\u0275text(25, "Warm");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(26, "label")(27, "span");
    \u0275\u0275text(28, "Conversation density");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(29, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_ngModelChange_29_listener($event) {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.density, $event) || (model_r8.density = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_change_29_listener() {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ density: model_r8.density }));
    });
    \u0275\u0275elementStart(30, "option", 53);
    \u0275\u0275text(31, "Comfortable");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(32, "option", 54);
    \u0275\u0275text(33, "Compact");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(34, "label")(35, "span");
    \u0275\u0275text(36, "Font size");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(37, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_ngModelChange_37_listener($event) {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.fontSize, $event) || (model_r8.fontSize = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_change_37_listener() {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ fontSize: model_r8.fontSize }));
    });
    \u0275\u0275elementStart(38, "option", 55);
    \u0275\u0275text(39, "Small");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(40, "option", 56);
    \u0275\u0275text(41, "Medium");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(42, "option", 57);
    \u0275\u0275text(43, "Large");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(44, "h3");
    \u0275\u0275text(45, "Media");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(46, "div", 25)(47, "label")(48, "span");
    \u0275\u0275text(49, "Upload quality");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(50, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_ngModelChange_50_listener($event) {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.uploadQuality, $event) || (model_r8.uploadQuality = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_change_50_listener() {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ uploadQuality: model_r8.uploadQuality }));
    });
    \u0275\u0275elementStart(51, "option", 58);
    \u0275\u0275text(52, "Standard");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(53, "option", 59);
    \u0275\u0275text(54, "High");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(55, "option", 60);
    \u0275\u0275text(56, "Original encrypted file");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(57, "label")(58, "span");
    \u0275\u0275text(59, "Wi-Fi auto-download");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(60, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_ngModelChange_60_listener($event) {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.wifiAutoDownload, $event) || (model_r8.wifiAutoDownload = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_change_60_listener() {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ wifiAutoDownload: model_r8.wifiAutoDownload }));
    });
    \u0275\u0275elementStart(61, "option", 61);
    \u0275\u0275text(62, "All files");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(63, "option", 62);
    \u0275\u0275text(64, "Photos and video");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(65, "option", 63);
    \u0275\u0275text(66, "Nothing");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(67, "label")(68, "span");
    \u0275\u0275text(69, "Cellular auto-download");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(70, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_ngModelChange_70_listener($event) {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.cellularAutoDownload, $event) || (model_r8.cellularAutoDownload = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_select_change_70_listener() {
      \u0275\u0275restoreView(_r9);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ cellularAutoDownload: model_r8.cellularAutoDownload }));
    });
    \u0275\u0275elementStart(71, "option", 61);
    \u0275\u0275text(72, "All files");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(73, "option", 62);
    \u0275\u0275text(74, "Photos and video");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(75, "option", 63);
    \u0275\u0275text(76, "Nothing");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(77, "button", 64);
    \u0275\u0275listener("click", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template_button_click_77_listener() {
      \u0275\u0275restoreView(_r9);
      const ctx_r0 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r0.clearLocalKeys());
    });
    \u0275\u0275text(78, "Clear decrypted media cache");
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const model_r8 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275twoWayProperty("ngModel", model_r8.theme);
    \u0275\u0275control();
    \u0275\u0275advance(10);
    \u0275\u0275twoWayProperty("ngModel", model_r8.wallpaper);
    \u0275\u0275control();
    \u0275\u0275advance();
    \u0275\u0275property("ngValue", void 0);
    \u0275\u0275advance(11);
    \u0275\u0275twoWayProperty("ngModel", model_r8.density);
    \u0275\u0275control();
    \u0275\u0275advance(8);
    \u0275\u0275twoWayProperty("ngModel", model_r8.fontSize);
    \u0275\u0275control();
    \u0275\u0275advance(13);
    \u0275\u0275twoWayProperty("ngModel", model_r8.uploadQuality);
    \u0275\u0275control();
    \u0275\u0275advance(10);
    \u0275\u0275twoWayProperty("ngModel", model_r8.wifiAutoDownload);
    \u0275\u0275control();
    \u0275\u0275advance(10);
    \u0275\u0275twoWayProperty("ngModel", model_r8.cellularAutoDownload);
    \u0275\u0275control();
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template(rf, ctx) {
  if (rf & 1) {
    const _r10 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 25)(1, "label")(2, "span");
    \u0275\u0275text(3, "Direct messages");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template_select_ngModelChange_4_listener($event) {
      \u0275\u0275restoreView(_r10);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.directNotificationLevel, $event) || (model_r8.directNotificationLevel = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template_select_change_4_listener() {
      \u0275\u0275restoreView(_r10);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ directNotificationLevel: model_r8.directNotificationLevel }));
    });
    \u0275\u0275elementStart(5, "option", 61);
    \u0275\u0275text(6, "All");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "option", 65);
    \u0275\u0275text(8, "Highlights");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(9, "option", 63);
    \u0275\u0275text(10, "Muted");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(11, "label")(12, "span");
    \u0275\u0275text(13, "Group messages");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template_select_ngModelChange_14_listener($event) {
      \u0275\u0275restoreView(_r10);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.groupNotificationLevel, $event) || (model_r8.groupNotificationLevel = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template_select_change_14_listener() {
      \u0275\u0275restoreView(_r10);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ groupNotificationLevel: model_r8.groupNotificationLevel }));
    });
    \u0275\u0275elementStart(15, "option", 61);
    \u0275\u0275text(16, "All");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "option", 65);
    \u0275\u0275text(18, "Mentions and replies");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(19, "option", 63);
    \u0275\u0275text(20, "Muted");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(21, "label")(22, "span");
    \u0275\u0275text(23, "Calls");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(24, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template_select_ngModelChange_24_listener($event) {
      \u0275\u0275restoreView(_r10);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.callNotificationLevel, $event) || (model_r8.callNotificationLevel = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template_select_change_24_listener() {
      \u0275\u0275restoreView(_r10);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ callNotificationLevel: model_r8.callNotificationLevel }));
    });
    \u0275\u0275elementStart(25, "option", 61);
    \u0275\u0275text(26, "All");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(27, "option", 63);
    \u0275\u0275text(28, "Muted");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(29, "label")(30, "span");
    \u0275\u0275text(31, "Sound");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(32, "select", 42);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template_select_ngModelChange_32_listener($event) {
      \u0275\u0275restoreView(_r10);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.notificationSound, $event) || (model_r8.notificationSound = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template_select_change_32_listener() {
      \u0275\u0275restoreView(_r10);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ notificationSound: model_r8.notificationSound }));
    });
    \u0275\u0275elementStart(33, "option", 66);
    \u0275\u0275text(34, "Default");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(35, "option", 67);
    \u0275\u0275text(36, "Soft");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(37, "option", 68);
    \u0275\u0275text(38, "Chime");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(39, "option", 63);
    \u0275\u0275text(40, "None");
    \u0275\u0275elementEnd()();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(41, "label", 40)(42, "span")(43, "b");
    \u0275\u0275text(44, "Show previews");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(45, "small");
    \u0275\u0275text(46, "Show message text in system notifications.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(47, "input", 41);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template_input_ngModelChange_47_listener($event) {
      \u0275\u0275restoreView(_r10);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.showNotificationPreview, $event) || (model_r8.showNotificationPreview = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template_input_change_47_listener() {
      \u0275\u0275restoreView(_r10);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.save({ showNotificationPreview: model_r8.showNotificationPreview }));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const model_r8 = \u0275\u0275nextContext();
    \u0275\u0275advance(4);
    \u0275\u0275twoWayProperty("ngModel", model_r8.directNotificationLevel);
    \u0275\u0275control();
    \u0275\u0275advance(10);
    \u0275\u0275twoWayProperty("ngModel", model_r8.groupNotificationLevel);
    \u0275\u0275control();
    \u0275\u0275advance(10);
    \u0275\u0275twoWayProperty("ngModel", model_r8.callNotificationLevel);
    \u0275\u0275control();
    \u0275\u0275advance(8);
    \u0275\u0275twoWayProperty("ngModel", model_r8.notificationSound);
    \u0275\u0275control();
    \u0275\u0275advance(15);
    \u0275\u0275twoWayProperty("ngModel", model_r8.showNotificationPreview);
    \u0275\u0275control();
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_For_18_Conditional_7_Template(rf, ctx) {
  if (rf & 1) {
    const _r12 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 18);
    \u0275\u0275listener("click", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_For_18_Conditional_7_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r12);
      const device_r13 = \u0275\u0275nextContext().$implicit;
      const ctx_r0 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r0.revokeDevice(device_r13));
    });
    \u0275\u0275text(1, "Revoke");
    \u0275\u0275elementEnd();
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_For_18_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 72)(1, "span")(2, "b");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "small");
    \u0275\u0275text(5);
    \u0275\u0275pipe(6, "date");
    \u0275\u0275elementEnd()();
    \u0275\u0275conditionalCreate(7, WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_For_18_Conditional_7_Template, 2, 0, "button", 75);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const device_r13 = ctx.$implicit;
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(device_r13.deviceName);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("Last used ", \u0275\u0275pipeBind2(6, 3, device_r13.lastUsedAtUtc, "medium"));
    \u0275\u0275advance(2);
    \u0275\u0275conditional(!device_r13.revokedAtUtc ? 7 : -1);
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_ForEmpty_19_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 73);
    \u0275\u0275text(1, "No registered encryption devices.");
    \u0275\u0275elementEnd();
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_Template(rf, ctx) {
  if (rf & 1) {
    const _r11 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 27)(1, "div", 69)(2, "span", 5);
    \u0275\u0275text(3, "encrypted");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "h3");
    \u0275\u0275text(5, "End-to-end encryption");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "p");
    \u0275\u0275text(7, "When enabled, all new chat content is encrypted on this device before it is sent, including messages, files, polls, tasks, shared cards, and in-call text. Turn it off to send new content without end-to-end encryption.");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "label", 70)(9, "span")(10, "b");
    \u0275\u0275text(11, "Encrypt new messages");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "small");
    \u0275\u0275text(13);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(14, "input", 71);
    \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_Template_input_ngModelChange_14_listener($event) {
      \u0275\u0275restoreView(_r11);
      const model_r8 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(model_r8.endToEndEncryptionEnabled, $event) || (model_r8.endToEndEncryptionEnabled = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275listener("change", function WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_Template_input_change_14_listener() {
      \u0275\u0275restoreView(_r11);
      const model_r8 = \u0275\u0275nextContext();
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.setEndToEndEncryption(model_r8.endToEndEncryptionEnabled));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(15, "h3");
    \u0275\u0275text(16, "Registered encryption devices");
    \u0275\u0275elementEnd();
    \u0275\u0275repeaterCreate(17, WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_For_18_Template, 8, 6, "div", 72, _forTrack1, false, WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_ForEmpty_19_Template, 2, 0, "p", 73);
    \u0275\u0275elementStart(20, "a", 74);
    \u0275\u0275text(21, "Manage password and signed-in sessions");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const model_r8 = \u0275\u0275nextContext();
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance(13);
    \u0275\u0275textInterpolate(model_r8.endToEndEncryptionEnabled ? "On \xB7 only registered participant devices can read new chat content" : "Off \xB7 new chat content uses standard transport protection");
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", model_r8.endToEndEncryptionEnabled);
    \u0275\u0275property("disabled", ctx_r0.saving());
    \u0275\u0275control();
    \u0275\u0275advance(3);
    \u0275\u0275repeater(ctx_r0.encryptionDevices());
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_18_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 28)(1, "div")(2, "span")(3, "kbd");
    \u0275\u0275text(4, "Ctrl");
    \u0275\u0275elementEnd();
    \u0275\u0275text(5, " + ");
    \u0275\u0275elementStart(6, "kbd");
    \u0275\u0275text(7, "K");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(8, "b");
    \u0275\u0275text(9, "Search messages");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(10, "div")(11, "kbd");
    \u0275\u0275text(12, "Enter");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(13, "b");
    \u0275\u0275text(14, "Send message");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(15, "div")(16, "span")(17, "kbd");
    \u0275\u0275text(18, "Shift");
    \u0275\u0275elementEnd();
    \u0275\u0275text(19, " + ");
    \u0275\u0275elementStart(20, "kbd");
    \u0275\u0275text(21, "Enter");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(22, "b");
    \u0275\u0275text(23, "New line");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(24, "div")(25, "kbd");
    \u0275\u0275text(26, "Esc");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(27, "b");
    \u0275\u0275text(28, "Close a panel");
    \u0275\u0275elementEnd()()();
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Case_19_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 24)(1, "a", 76)(2, "span", 5);
    \u0275\u0275text(3, "support_agent");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span")(5, "b");
    \u0275\u0275text(6, "Help centre");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "small");
    \u0275\u0275text(8, "Contact support and troubleshooting");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "span", 5);
    \u0275\u0275text(10, "chevron_right");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(11, "a", 77)(12, "span", 5);
    \u0275\u0275text(13, "policy");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "span")(15, "b");
    \u0275\u0275text(16, "Terms and privacy");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(17, "small");
    \u0275\u0275text(18, "Policies for your account and data");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(19, "span", 5);
    \u0275\u0275text(20, "chevron_right");
    \u0275\u0275elementEnd()()();
  }
}
function WorkspaceChatSettingsPageComponent_Conditional_34_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "header", 19)(1, "a", 20)(2, "span", 5);
    \u0275\u0275text(3, "arrow_back");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(4, "div")(5, "h2");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "p");
    \u0275\u0275text(8);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "span", 21);
    \u0275\u0275text(10);
    \u0275\u0275elementEnd()();
    \u0275\u0275conditionalCreate(11, WorkspaceChatSettingsPageComponent_Conditional_34_Conditional_11_Template, 2, 1, "p", 22);
    \u0275\u0275conditionalCreate(12, WorkspaceChatSettingsPageComponent_Conditional_34_Case_12_Template, 46, 6, "section", 23)(13, WorkspaceChatSettingsPageComponent_Conditional_34_Case_13_Template, 31, 0, "div", 24)(14, WorkspaceChatSettingsPageComponent_Conditional_34_Case_14_Template, 47, 9, "div", 25)(15, WorkspaceChatSettingsPageComponent_Conditional_34_Case_15_Template, 79, 8, "div", 26)(16, WorkspaceChatSettingsPageComponent_Conditional_34_Case_16_Template, 48, 5, "div", 25)(17, WorkspaceChatSettingsPageComponent_Conditional_34_Case_17_Template, 22, 4, "div", 27)(18, WorkspaceChatSettingsPageComponent_Conditional_34_Case_18_Template, 29, 0, "div", 28)(19, WorkspaceChatSettingsPageComponent_Conditional_34_Case_19_Template, 21, 0, "div", 24);
  }
  if (rf & 2) {
    let tmp_6_0;
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(ctx_r0.title());
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r0.description());
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r0.saving() || ctx_r0.profileSaving() ? "Saving\u2026" : ctx_r0.saved() ? "Saved" : "");
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r0.error() ? 11 : -1);
    \u0275\u0275advance();
    \u0275\u0275conditional((tmp_6_0 = ctx_r0.section()) === "profile" ? 12 : tmp_6_0 === "account" ? 13 : tmp_6_0 === "privacy" ? 14 : tmp_6_0 === "chats" ? 15 : tmp_6_0 === "notifications" ? 16 : tmp_6_0 === "security" ? 17 : tmp_6_0 === "shortcuts" ? 18 : tmp_6_0 === "help" ? 19 : -1);
  }
}
var WorkspaceChatSettingsPageComponent = class _WorkspaceChatSettingsPageComponent {
  api = inject(ApiService);
  route = inject(ActivatedRoute);
  router = inject(Router);
  auth = inject(AuthService);
  chatCrypto = inject(WorkspaceChatCryptoService);
  settings = signal(
    null,
    ...ngDevMode ? [{ debugName: "settings" }] : (
      /* istanbul ignore next */
      []
    )
  );
  profile = signal(
    null,
    ...ngDevMode ? [{ debugName: "profile" }] : (
      /* istanbul ignore next */
      []
    )
  );
  encryptionDevices = signal(
    [],
    ...ngDevMode ? [{ debugName: "encryptionDevices" }] : (
      /* istanbul ignore next */
      []
    )
  );
  section = signal(
    "profile",
    ...ngDevMode ? [{ debugName: "section" }] : (
      /* istanbul ignore next */
      []
    )
  );
  settingsHome = signal(
    false,
    ...ngDevMode ? [{ debugName: "settingsHome" }] : (
      /* istanbul ignore next */
      []
    )
  );
  loading = signal(
    true,
    ...ngDevMode ? [{ debugName: "loading" }] : (
      /* istanbul ignore next */
      []
    )
  );
  saving = signal(
    false,
    ...ngDevMode ? [{ debugName: "saving" }] : (
      /* istanbul ignore next */
      []
    )
  );
  saved = signal(
    false,
    ...ngDevMode ? [{ debugName: "saved" }] : (
      /* istanbul ignore next */
      []
    )
  );
  error = signal(
    "",
    ...ngDevMode ? [{ debugName: "error" }] : (
      /* istanbul ignore next */
      []
    )
  );
  profileSaving = signal(
    false,
    ...ngDevMode ? [{ debugName: "profileSaving" }] : (
      /* istanbul ignore next */
      []
    )
  );
  settingsSearch = "";
  profileName = "";
  profileImageDataUrl = "";
  about = "";
  sections = [
    { key: "account", label: "Account", icon: "key", description: "Security notifications, account info" },
    { key: "privacy", label: "Privacy", icon: "lock", description: "Blocked contacts, disappearing messages" },
    { key: "chats", label: "Chats", icon: "chat", description: "Theme, wallpaper, chat settings" },
    { key: "notifications", label: "Notifications", icon: "notifications", description: "Messages, groups, sounds" },
    { key: "shortcuts", label: "Keyboard shortcuts", icon: "keyboard", description: "Quick actions" },
    { key: "help", label: "Help and feedback", icon: "help", description: "Help centre, contact us, privacy policy" }
  ];
  ngOnInit() {
    this.route.paramMap.subscribe((params) => {
      const value = params.get("section");
      this.settingsHome.set(!value);
      this.section.set(this.validSection(value) ? value : "profile");
    });
    try {
      this.about = localStorage.getItem("workspace-chat-profile-about") || "Available";
    } catch {
      this.about = "Available";
    }
    this.load();
  }
  load() {
    this.loading.set(true);
    this.error.set("");
    let a = false, b = false;
    const done = () => {
      if (a && b)
        this.loading.set(false);
    };
    this.api.getWorkspaceChatUserSettings().subscribe({ next: (value) => {
      this.settings.set(value);
      a = true;
      done();
    }, error: () => {
      this.error.set("Unable to load chat settings.");
      a = true;
      done();
    } });
    this.api.getMyProfile().subscribe({ next: (value) => {
      this.profile.set(value);
      this.profileName = value.fullName;
      this.profileImageDataUrl = value.profileImageDataUrl || "";
      b = true;
      done();
    }, error: () => {
      this.profileName = this.auth.currentUser();
      this.profileImageDataUrl = this.auth.currentUserImage();
      b = true;
      done();
    } });
    this.loadDevices();
  }
  filteredSections() {
    const term = this.settingsSearch.trim().toLowerCase();
    return term ? this.sections.filter((x) => `${x.label} ${x.description}`.toLowerCase().includes(term)) : this.sections;
  }
  profileImage() {
    return this.profileImageDataUrl.trim() || this.auth.currentUserImage().trim();
  }
  userName() {
    return this.profileName.trim() || this.auth.currentUser().trim() || "Me";
  }
  authEmail() {
    return this.auth.currentUserEmail().trim();
  }
  initials() {
    return this.userName().split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase() || "ME";
  }
  username() {
    return "@" + ((this.profile()?.email || this.authEmail()).split("@")[0].replace(/[^a-zA-Z0-9._-]/g, "") || "user");
  }
  selectProfileImage(event) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file)
      return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      this.error.set("Choose a PNG, JPEG, or WebP image smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string")
        this.profileImageDataUrl = reader.result;
    };
    reader.readAsDataURL(file);
  }
  saveProfile() {
    const name = this.profileName.trim();
    if (!name)
      return;
    this.profileSaving.set(true);
    this.error.set("");
    this.api.updateMyProfile({ fullName: name, profileImageDataUrl: this.profileImageDataUrl || void 0 }).subscribe({ next: () => {
      this.auth.setCurrentUserName(name);
      this.auth.setCurrentUserImage(this.profileImageDataUrl || "");
      try {
        localStorage.setItem("workspace-chat-profile-about", this.about.trim());
      } catch {
      }
      this.profileSaving.set(false);
      this.saved.set(true);
      setTimeout(() => this.saved.set(false), 1800);
    }, error: () => {
      this.profileSaving.set(false);
      this.error.set("Profile changes could not be saved.");
    } });
  }
  loadDevices() {
    this.api.getWorkspaceChatEncryptionDevices().subscribe({ next: (x) => this.encryptionDevices.set(x), error: () => this.encryptionDevices.set([]) });
  }
  revokeDevice(device) {
    if (!window.confirm(`Revoke ${device.deviceName}?`))
      return;
    this.api.revokeWorkspaceChatEncryptionDevice(device.deviceKeyId).subscribe({ next: () => this.loadDevices(), error: () => this.error.set("The encryption device could not be revoked.") });
  }
  async setEndToEndEncryption(enabled) {
    const model = this.settings();
    if (!model || this.saving())
      return;
    this.saving.set(true);
    this.error.set("");
    try {
      if (enabled) {
        if (!window.isSecureContext || !crypto.subtle || !window.indexedDB)
          throw new Error("End-to-end encryption requires a secure browser with protected local storage.");
        const identity = await this.chatCrypto.ensureDeviceIdentity();
        await firstValueFrom(this.api.registerWorkspaceChatDeviceKey(identity));
      }
      const updated = await firstValueFrom(this.api.updateWorkspaceChatUserSettings({ endToEndEncryptionEnabled: enabled }));
      this.settings.set(updated);
      this.loadDevices();
      this.saved.set(true);
      setTimeout(() => this.saved.set(false), 1800);
    } catch (error) {
      model.endToEndEncryptionEnabled = !enabled;
      this.settings.set(__spreadValues({}, model));
      this.error.set(error?.message || "The encryption setting could not be saved.");
    } finally {
      this.saving.set(false);
    }
  }
  save(changes) {
    this.saving.set(true);
    this.api.updateWorkspaceChatUserSettings(changes).subscribe({ next: (x) => {
      this.settings.set(x);
      this.saving.set(false);
      this.saved.set(true);
      setTimeout(() => this.saved.set(false), 1800);
    }, error: () => {
      this.saving.set(false);
      this.error.set("That setting could not be saved.");
    } });
  }
  clearLocalKeys() {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("workspace-chat-cache") || k.startsWith("workspace-chat-search")).forEach((k) => localStorage.removeItem(k));
    } catch {
    }
    this.saved.set(true);
  }
  downloadAccountInfo() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ generatedAtUtc: (/* @__PURE__ */ new Date()).toISOString(), profile: this.profile(), chatSettings: this.settings() }, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "pristatech-chat-account-info.json";
    link.click();
    URL.revokeObjectURL(url);
  }
  logout() {
    this.auth.logout();
    void this.router.navigateByUrl("/login");
  }
  title() {
    return this.section() === "chats" ? "Chats" : this.section() === "shortcuts" ? "Keyboard shortcuts" : this.section()[0].toUpperCase() + this.section().slice(1);
  }
  description() {
    return { profile: "Update the image and name people see in chat.", account: "Security notifications and account information.", privacy: "Control who can see and interact with you.", chats: "Theme, wallpaper, media, and conversation display.", notifications: "Messages, groups, calls, previews, and sounds.", security: "Review encryption and registered devices.", shortcuts: "Move faster around Chat with the keyboard.", help: "Help centre, contact options, and policies." }[this.section()];
  }
  validSection(value) {
    return ["profile", "account", "privacy", "chats", "notifications", "security", "shortcuts", "help"].includes(value || "");
  }
  static \u0275fac = function WorkspaceChatSettingsPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _WorkspaceChatSettingsPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _WorkspaceChatSettingsPageComponent, selectors: [["app-workspace-chat-settings-page"]], decls: 35, vars: 17, consts: [["photoInput", ""], [1, "wa-settings"], [3, "active", "profileImage", "initials"], [1, "settings-index"], ["routerLink", "/chat", "aria-label", "Back to chat"], [1, "material-symbols-outlined"], [1, "settings-search"], ["name", "settings-search", "placeholder", "Search", 3, "ngModelChange", "ngModel"], ["routerLink", "/chat/settings/profile", 1, "profile-summary"], [1, "summary-avatar"], ["alt", "", 3, "src"], ["aria-label", "Chat settings"], [3, "routerLink", "active"], ["type", "button", 1, "logout", 3, "click"], ["aria-live", "polite", 1, "settings-detail"], [1, "state"], [1, "state", "error"], [3, "routerLink"], ["type", "button", 3, "click"], [1, "detail-header"], ["routerLink", "/chat/settings", "aria-label", "Back to chat settings", 1, "mobile-back"], [1, "save-state"], [1, "inline-error"], [1, "profile-editor"], [1, "settings-card", "links"], [1, "settings-card"], [1, "settings-group"], [1, "settings-card", "security"], [1, "settings-card", "shortcuts"], ["type", "file", "accept", "image/png,image/jpeg,image/webp", "hidden", "", 3, "change"], ["type", "button", 1, "profile-photo", 3, "click"], ["alt", "Profile picture", 3, "src"], [1, "photo-help"], [1, "profile-field"], ["maxlength", "140", "placeholder", "Available", 3, "ngModelChange", "ngModel"], ["maxlength", "120", 3, "ngModelChange", "ngModel"], [1, "profile-field", "readonly"], ["type", "button", 1, "save-profile", 3, "click", "disabled"], ["routerLink", "/chat/settings/security"], ["routerLink", "/profile"], [1, "toggle"], ["type", "checkbox", 3, "ngModelChange", "change", "ngModel"], [3, "ngModelChange", "change", "ngModel"], ["value", "everyone"], ["value", "contacts"], ["value", "nobody"], [3, "ngValue"], ["value", "system"], ["value", "light"], ["value", "dark"], ["value", "plain"], ["value", "soft-blue"], ["value", "warm"], ["value", "comfortable"], ["value", "compact"], ["value", "small"], ["value", "medium"], ["value", "large"], ["value", "standard"], ["value", "high"], ["value", "original"], ["value", "all"], ["value", "media"], ["value", "none"], ["type", "button", 1, "danger-row", 3, "click"], ["value", "highlights"], ["value", "default"], ["value", "soft"], ["value", "chime"], [1, "privacy-hero"], [1, "toggle", "encryption-toggle"], ["type", "checkbox", 3, "ngModelChange", "change", "ngModel", "disabled"], [1, "device"], [1, "empty-device"], ["routerLink", "/account/security", 1, "security-link"], ["type", "button"], ["routerLink", "/support"], ["routerLink", "/terms"]], template: function WorkspaceChatSettingsPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "main", 1);
      \u0275\u0275element(1, "app-workspace-chat-navigation", 2);
      \u0275\u0275elementStart(2, "aside", 3)(3, "header")(4, "a", 4)(5, "span", 5);
      \u0275\u0275text(6, "arrow_back");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(7, "h1");
      \u0275\u0275text(8);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(9, "label", 6)(10, "span", 5);
      \u0275\u0275text(11, "search");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(12, "input", 7);
      \u0275\u0275twoWayListener("ngModelChange", function WorkspaceChatSettingsPageComponent_Template_input_ngModelChange_12_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.settingsSearch, $event) || (ctx.settingsSearch = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(13, "a", 8)(14, "span", 9);
      \u0275\u0275conditionalCreate(15, WorkspaceChatSettingsPageComponent_Conditional_15_Template, 1, 1, "img", 10)(16, WorkspaceChatSettingsPageComponent_Conditional_16_Template, 1, 1);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(17, "span")(18, "strong");
      \u0275\u0275text(19);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(20, "small");
      \u0275\u0275text(21);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(22, "span", 5);
      \u0275\u0275text(23, "chevron_right");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(24, "nav", 11);
      \u0275\u0275repeaterCreate(25, WorkspaceChatSettingsPageComponent_For_26_Template, 8, 8, "a", 12, _forTrack0);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(27, "button", 13);
      \u0275\u0275listener("click", function WorkspaceChatSettingsPageComponent_Template_button_click_27_listener() {
        return ctx.logout();
      });
      \u0275\u0275elementStart(28, "span", 5);
      \u0275\u0275text(29, "logout");
      \u0275\u0275elementEnd();
      \u0275\u0275text(30, "Log out");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(31, "section", 14);
      \u0275\u0275conditionalCreate(32, WorkspaceChatSettingsPageComponent_Conditional_32_Template, 2, 0, "div", 15)(33, WorkspaceChatSettingsPageComponent_Conditional_33_Template, 4, 1, "div", 16)(34, WorkspaceChatSettingsPageComponent_Conditional_34_Template, 20, 5);
      \u0275\u0275elementEnd()();
    }
    if (rf & 2) {
      let tmp_14_0;
      \u0275\u0275classProp("settings-home", ctx.settingsHome())("compact", ctx.settings()?.density === "compact")("large-text", ctx.settings()?.fontSize === "large");
      \u0275\u0275advance();
      \u0275\u0275property("active", "settings")("profileImage", ctx.profileImage())("initials", ctx.initials());
      \u0275\u0275advance(7);
      \u0275\u0275textInterpolate(ctx.userName());
      \u0275\u0275advance(4);
      \u0275\u0275twoWayProperty("ngModel", ctx.settingsSearch);
      \u0275\u0275control();
      \u0275\u0275advance();
      \u0275\u0275classProp("active", ctx.section() === "profile");
      \u0275\u0275advance(2);
      \u0275\u0275conditional(ctx.profileImage() ? 15 : 16);
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate(ctx.userName());
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.profile()?.email || ctx.authEmail());
      \u0275\u0275advance(4);
      \u0275\u0275repeater(ctx.filteredSections());
      \u0275\u0275advance(7);
      \u0275\u0275conditional(ctx.loading() ? 32 : ctx.error() && !ctx.settings() ? 33 : (tmp_14_0 = ctx.settings()) ? 34 : -1, tmp_14_0);
    }
  }, dependencies: [CommonModule, FormsModule, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, CheckboxControlValueAccessor, SelectControlValueAccessor, NgControlStatus, MaxLengthValidator, NgModel, RouterLink, WorkspaceChatNavigationComponent, DatePipe], styles: ["\n[_nghost-%COMP%] {\n  display: block;\n  min-height: 100vh;\n  color: #111b21;\n  font-family: Arial, sans-serif;\n}\n.wa-settings[_ngcontent-%COMP%] {\n  min-height: 100vh;\n  display: grid;\n  grid-template-columns: 100px 480px minmax(0, 1fr);\n  background: #f7f5f3;\n}\n.summary-avatar[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.settings-index[_ngcontent-%COMP%] {\n  height: 100vh;\n  overflow-y: auto;\n  border-right: 1px solid #d9d7d5;\n  background: #fff;\n}\n.settings-index[_ngcontent-%COMP%]    > header[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  padding: 23px 24px 14px;\n}\n.settings-index[_ngcontent-%COMP%]    > header[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #111b21;\n}\n.settings-index[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 24px;\n  font-weight: 500;\n}\n.settings-search[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  margin: 8px 24px 16px;\n  padding: 10px 14px;\n  border: 1px solid #d1d7db;\n  border-radius: 24px;\n}\n.settings-search[_ngcontent-%COMP%]:focus-within {\n  border-color: #00a884;\n}\n.settings-search[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  width: 100%;\n  border: 0;\n  outline: 0;\n}\n.profile-summary[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 62px 1fr auto;\n  align-items: center;\n  gap: 14px;\n  margin: 0 16px 8px;\n  padding: 12px;\n  border-radius: 12px;\n  color: #111b21;\n  text-decoration: none;\n}\n.profile-summary[_ngcontent-%COMP%]:hover, \n.profile-summary.active[_ngcontent-%COMP%], \n.settings-index[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:hover, \n.settings-index[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a.active[_ngcontent-%COMP%] {\n  background: #f0f2f5;\n}\n.summary-avatar[_ngcontent-%COMP%] {\n  display: grid;\n  place-items: center;\n  width: 62px;\n  height: 62px;\n  overflow: hidden;\n  border-radius: 50%;\n  background: #d9fdd3;\n  color: #008069;\n  font-weight: 700;\n}\n.profile-summary[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:nth-child(2), \n.settings-index[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:last-child, \n.links[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:nth-child(2), \n.links[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%]:nth-child(2) {\n  display: grid;\n  gap: 4px;\n  min-width: 0;\n}\n.profile-summary[_ngcontent-%COMP%]   small[_ngcontent-%COMP%], \n.settings-index[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   small[_ngcontent-%COMP%], \n.settings-card[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #667781;\n}\n.settings-index[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%] {\n  display: grid;\n  padding: 4px 16px;\n}\n.settings-index[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 42px 1fr;\n  align-items: center;\n  min-height: 66px;\n  padding: 8px 12px;\n  border-radius: 12px;\n  color: #111b21;\n  text-decoration: none;\n}\n.settings-index[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 16px;\n  font-weight: 500;\n}\n.logout[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 16px;\n  width: calc(100% - 32px);\n  margin: 12px 16px;\n  padding: 16px;\n  border: 0;\n  border-top: 1px solid #e9edef;\n  background: #fff;\n  color: #e11d48;\n  font: inherit;\n  cursor: pointer;\n}\n.settings-detail[_ngcontent-%COMP%] {\n  height: 100vh;\n  box-sizing: border-box;\n  overflow-y: auto;\n  padding: 38px clamp(28px, 5vw, 80px);\n}\n.detail-header[_ngcontent-%COMP%], \n.profile-editor[_ngcontent-%COMP%], \n.settings-card[_ngcontent-%COMP%], \n.settings-group[_ngcontent-%COMP%], \n.inline-error[_ngcontent-%COMP%] {\n  max-width: 760px;\n  margin-left: auto;\n  margin-right: auto;\n}\n.detail-header[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 14px;\n  margin-bottom: 24px;\n}\n.detail-header[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0 0 6px;\n  font-size: 25px;\n}\n.detail-header[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0;\n  color: #667781;\n}\n.save-state[_ngcontent-%COMP%] {\n  margin-left: auto;\n  color: #008069;\n}\n.mobile-back[_ngcontent-%COMP%] {\n  display: none;\n}\n.inline-error[_ngcontent-%COMP%] {\n  padding: 10px;\n  border-radius: 8px;\n  background: #fff0f1;\n  color: #b42318;\n}\n.profile-editor[_ngcontent-%COMP%] {\n  display: grid;\n  justify-items: center;\n}\n.profile-photo[_ngcontent-%COMP%] {\n  position: relative;\n  display: grid;\n  place-items: center;\n  width: 170px;\n  height: 170px;\n  padding: 0;\n  overflow: hidden;\n  border: 0;\n  border-radius: 50%;\n  background: #d9fdd3;\n  color: #008069;\n  font-size: 44px;\n}\n.profile-photo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.profile-photo[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n  position: absolute;\n  inset: auto 0 0;\n  display: flex;\n  justify-content: center;\n  gap: 5px;\n  padding: 12px;\n  background: #111b21b8;\n  color: #fff;\n  font-size: 12px;\n  font-style: normal;\n}\n.photo-help[_ngcontent-%COMP%] {\n  margin: 10px 0 30px;\n  color: #667781;\n  font-size: 13px;\n}\n.profile-field[_ngcontent-%COMP%] {\n  justify-self: stretch;\n  margin-bottom: 25px;\n  padding-bottom: 13px;\n  border-bottom: 1px solid #d9d7d5;\n}\n.profile-field[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: block;\n  margin-bottom: 9px;\n  color: #008069;\n  font-size: 13px;\n}\n.profile-field[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.profile-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  width: 100%;\n  padding: 5px 0;\n  border: 0;\n  outline: 0;\n  background: transparent;\n  font: inherit;\n  font-size: 17px;\n}\n.profile-field[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block;\n  margin-top: 8px;\n  color: #667781;\n}\n.save-profile[_ngcontent-%COMP%] {\n  justify-self: end;\n  padding: 11px 25px;\n  border: 0;\n  border-radius: 22px;\n  background: #00a884;\n  color: #fff;\n  font-weight: 700;\n}\n.settings-card[_ngcontent-%COMP%] {\n  overflow: hidden;\n  border: 1px solid #e1dfdd;\n  border-radius: 12px;\n  background: #fff;\n}\n.settings-card[_ngcontent-%COMP%]    > label[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 20px;\n  min-height: 64px;\n  padding: 11px 18px;\n  border-bottom: 1px solid #e9edef;\n}\n.settings-card[_ngcontent-%COMP%]   label[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  display: grid;\n  gap: 4px;\n}\n.settings-card[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n  min-width: 180px;\n  padding: 9px;\n  border: 1px solid #d1d7db;\n  border-radius: 8px;\n  background: #fff;\n}\n.toggle[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  width: 21px;\n  height: 21px;\n  accent-color: #00a884;\n}\n.settings-group[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 28px 4px 12px;\n  color: #667781;\n  font-size: 13px;\n}\n.links[_ngcontent-%COMP%]    > a[_ngcontent-%COMP%], \n.links[_ngcontent-%COMP%]    > button[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 38px 1fr auto;\n  align-items: center;\n  gap: 12px;\n  width: 100%;\n  box-sizing: border-box;\n  padding: 18px;\n  border: 0;\n  border-bottom: 1px solid #e9edef;\n  background: #fff;\n  color: #111b21;\n  text-align: left;\n  text-decoration: none;\n  font: inherit;\n}\n.danger-row[_ngcontent-%COMP%] {\n  width: 100%;\n  padding: 18px;\n  border: 0;\n  background: #fff;\n  color: #e11d48;\n  text-align: left;\n}\n.privacy-hero[_ngcontent-%COMP%] {\n  padding: 30px;\n  text-align: center;\n}\n.privacy-hero[_ngcontent-%COMP%]    > .material-symbols-outlined[_ngcontent-%COMP%] {\n  color: #00a884;\n  font-size: 76px;\n}\n.privacy-hero[_ngcontent-%COMP%]   p[_ngcontent-%COMP%], \n.empty-device[_ngcontent-%COMP%] {\n  color: #667781;\n}\n.security[_ngcontent-%COMP%]    > h3[_ngcontent-%COMP%], \n.empty-device[_ngcontent-%COMP%] {\n  padding: 0 18px;\n}\n.device[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  padding: 14px 18px;\n  border-top: 1px solid #e9edef;\n}\n.device[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  display: grid;\n  gap: 4px;\n}\n.device[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 1px solid #f1aeb5;\n  border-radius: 7px;\n  background: #fff;\n  color: #b42318;\n}\n.security-link[_ngcontent-%COMP%] {\n  display: block;\n  padding: 18px;\n  border-top: 1px solid #e9edef;\n  color: #008069;\n  text-decoration: none;\n}\n.shortcuts[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 180px 1fr;\n  padding: 18px;\n  border-bottom: 1px solid #e9edef;\n}\nkbd[_ngcontent-%COMP%] {\n  padding: 3px 7px;\n  border: 1px solid #cfd4d7;\n  border-radius: 5px;\n}\n.state[_ngcontent-%COMP%] {\n  max-width: 700px;\n  margin: 70px auto;\n  padding: 28px;\n  background: #fff;\n}\n@media (max-width: 900px) {\n  .wa-settings[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .settings-detail[_ngcontent-%COMP%] {\n    position: fixed;\n    inset: 0;\n    z-index: 5;\n    background: #f7f5f3;\n  }\n  .mobile-back[_ngcontent-%COMP%] {\n    display: block;\n  }\n  .settings-index[_ngcontent-%COMP%] {\n    grid-column: 1;\n  }\n}\n@media (max-width: 620px) {\n  .settings-detail[_ngcontent-%COMP%] {\n    padding: 24px 18px;\n  }\n  .settings-card[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n    min-width: 115px;\n  }\n}\n@media (max-width: 900px) {\n  .settings-home[_ngcontent-%COMP%]   .settings-detail[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .settings-index[_ngcontent-%COMP%] {\n    width: 100%;\n    border-right: 0;\n  }\n}\n/*# sourceMappingURL=workspace-chat-settings.page.css.map */"] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(WorkspaceChatSettingsPageComponent, [{
    type: Component,
    args: [{ selector: "app-workspace-chat-settings-page", standalone: true, imports: [CommonModule, FormsModule, RouterLink, WorkspaceChatNavigationComponent], template: `
    <main class="wa-settings" [class.settings-home]="settingsHome()" [class.compact]="settings()?.density === 'compact'" [class.large-text]="settings()?.fontSize === 'large'">
      <app-workspace-chat-navigation [active]="'settings'" [profileImage]="profileImage()" [initials]="initials()" />
      <aside class="settings-index">
        <header><a routerLink="/chat" aria-label="Back to chat"><span class="material-symbols-outlined">arrow_back</span></a><h1>{{ userName() }}</h1></header>
        <label class="settings-search"><span class="material-symbols-outlined">search</span><input [(ngModel)]="settingsSearch" name="settings-search" placeholder="Search" /></label>
        <a class="profile-summary" routerLink="/chat/settings/profile" [class.active]="section() === 'profile'"><span class="summary-avatar">@if (profileImage()) { <img [src]="profileImage()" alt="" /> } @else { {{ initials() }} }</span><span><strong>{{ userName() }}</strong><small>{{ profile()?.email || authEmail() }}</small></span><span class="material-symbols-outlined">chevron_right</span></a>
        <nav aria-label="Chat settings">@for (item of filteredSections(); track item.key) { <a [routerLink]="['/chat/settings', item.key]" [class.active]="section() === item.key"><span class="material-symbols-outlined">{{ item.icon }}</span><span><strong>{{ item.label }}</strong><small>{{ item.description }}</small></span></a> }</nav>
        <button class="logout" type="button" (click)="logout()"><span class="material-symbols-outlined">logout</span>Log out</button>
      </aside>
      <section class="settings-detail" aria-live="polite">
        @if (loading()) { <div class="state">Loading settings\u2026</div> }
        @else if (error() && !settings()) { <div class="state error">{{ error() }} <button type="button" (click)="load()">Retry</button></div> }
        @else if (settings(); as model) {
          <header class="detail-header"><a routerLink="/chat/settings" class="mobile-back" aria-label="Back to chat settings"><span class="material-symbols-outlined">arrow_back</span></a><div><h2>{{ title() }}</h2><p>{{ description() }}</p></div><span class="save-state">{{ saving() || profileSaving() ? 'Saving\u2026' : saved() ? 'Saved' : '' }}</span></header>
          @if (error()) { <p class="inline-error">{{ error() }}</p> }
          @switch (section()) {
            @case ('profile') {
              <section class="profile-editor"><input #photoInput type="file" accept="image/png,image/jpeg,image/webp" hidden (change)="selectProfileImage($event)" /><button class="profile-photo" type="button" (click)="photoInput.click()">@if (profileImage()) { <img [src]="profileImage()" alt="Profile picture" /> } @else { <span>{{ initials() }}</span> }<i><span class="material-symbols-outlined">photo_camera</span>Change photo</i></button><p class="photo-help">Click your picture to choose a new photo.</p>
                <div class="profile-field"><label>About</label><div><input [(ngModel)]="about" maxlength="140" placeholder="Available" /><span class="material-symbols-outlined">edit</span></div></div>
                <div class="profile-field"><label>Name</label><div><input [(ngModel)]="profileName" maxlength="120" /><span class="material-symbols-outlined">edit</span></div><small>This name is visible to people who chat with you.</small></div>
                <div class="profile-field readonly"><label>Email</label><div><span class="material-symbols-outlined">mail</span><strong>{{ profile()?.email || authEmail() }}</strong></div></div><div class="profile-field readonly"><label>Username</label><div><span class="material-symbols-outlined">alternate_email</span><strong>{{ username() }}</strong></div></div>
                <button class="save-profile" type="button" (click)="saveProfile()" [disabled]="profileSaving() || !profileName.trim()">Save profile</button></section>
            }
            @case ('account') { <div class="settings-card links"><a routerLink="/chat/settings/security"><span class="material-symbols-outlined">security</span><span><b>Security notifications</b><small>Encryption and registered devices</small></span><span class="material-symbols-outlined">chevron_right</span></a><button type="button" (click)="downloadAccountInfo()"><span class="material-symbols-outlined">description</span><span><b>Request account info</b><small>Download your profile and chat settings</small></span><span class="material-symbols-outlined">download</span></button><a routerLink="/profile"><span class="material-symbols-outlined">manage_accounts</span><span><b>Manage account</b><small>Password, deactivation, and deletion</small></span><span class="material-symbols-outlined">chevron_right</span></a></div> }
            @case ('privacy') { <div class="settings-card"><label class="toggle"><span><b>Online presence</b><small>Allow eligible contacts to see when you are online.</small></span><input type="checkbox" [(ngModel)]="model.showPresence" (change)="save({ showPresence: model.showPresence })" /></label><label class="toggle"><span><b>Read receipts</b><small>Send read timestamps when you open messages.</small></span><input type="checkbox" [(ngModel)]="model.sendReadReceipts" (change)="save({ sendReadReceipts: model.sendReadReceipts })" /></label><label><span>Profile visibility</span><select [(ngModel)]="model.profileVisibility" (change)="save({ profileVisibility: model.profileVisibility })"><option value="everyone">Everyone</option><option value="contacts">Contacts</option><option value="nobody">Nobody</option></select></label><label><span>Group invitations</span><select [(ngModel)]="model.groupInviteEligibility" (change)="save({ groupInviteEligibility: model.groupInviteEligibility })"><option value="everyone">Everyone</option><option value="contacts">Contacts</option><option value="nobody">Nobody</option></select></label><label><span>Disappearing messages</span><select [(ngModel)]="model.defaultDisappearingMessagesHours" (change)="save({ defaultDisappearingMessagesHours: model.defaultDisappearingMessagesHours || 0 })"><option [ngValue]="undefined">Off</option><option [ngValue]="24">24 hours</option><option [ngValue]="168">7 days</option><option [ngValue]="2160">90 days</option></select></label></div> }
            @case ('chats') { <div class="settings-group"><h3>Display</h3><div class="settings-card"><label><span>Theme</span><select [(ngModel)]="model.theme" (change)="save({ theme: model.theme })"><option value="system">System default</option><option value="light">Light</option><option value="dark">Dark</option></select></label><label><span>Wallpaper</span><select [(ngModel)]="model.wallpaper" (change)="save({ wallpaper: model.wallpaper })"><option [ngValue]="undefined">Default</option><option value="plain">Plain</option><option value="soft-blue">Soft blue</option><option value="warm">Warm</option></select></label><label><span>Conversation density</span><select [(ngModel)]="model.density" (change)="save({ density: model.density })"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label><label><span>Font size</span><select [(ngModel)]="model.fontSize" (change)="save({ fontSize: model.fontSize })"><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></label></div><h3>Media</h3><div class="settings-card"><label><span>Upload quality</span><select [(ngModel)]="model.uploadQuality" (change)="save({ uploadQuality: model.uploadQuality })"><option value="standard">Standard</option><option value="high">High</option><option value="original">Original encrypted file</option></select></label><label><span>Wi-Fi auto-download</span><select [(ngModel)]="model.wifiAutoDownload" (change)="save({ wifiAutoDownload: model.wifiAutoDownload })"><option value="all">All files</option><option value="media">Photos and video</option><option value="none">Nothing</option></select></label><label><span>Cellular auto-download</span><select [(ngModel)]="model.cellularAutoDownload" (change)="save({ cellularAutoDownload: model.cellularAutoDownload })"><option value="all">All files</option><option value="media">Photos and video</option><option value="none">Nothing</option></select></label><button class="danger-row" type="button" (click)="clearLocalKeys()">Clear decrypted media cache</button></div></div> }
            @case ('notifications') { <div class="settings-card"><label><span>Direct messages</span><select [(ngModel)]="model.directNotificationLevel" (change)="save({ directNotificationLevel: model.directNotificationLevel })"><option value="all">All</option><option value="highlights">Highlights</option><option value="none">Muted</option></select></label><label><span>Group messages</span><select [(ngModel)]="model.groupNotificationLevel" (change)="save({ groupNotificationLevel: model.groupNotificationLevel })"><option value="all">All</option><option value="highlights">Mentions and replies</option><option value="none">Muted</option></select></label><label><span>Calls</span><select [(ngModel)]="model.callNotificationLevel" (change)="save({ callNotificationLevel: model.callNotificationLevel })"><option value="all">All</option><option value="none">Muted</option></select></label><label><span>Sound</span><select [(ngModel)]="model.notificationSound" (change)="save({ notificationSound: model.notificationSound })"><option value="default">Default</option><option value="soft">Soft</option><option value="chime">Chime</option><option value="none">None</option></select></label><label class="toggle"><span><b>Show previews</b><small>Show message text in system notifications.</small></span><input type="checkbox" [(ngModel)]="model.showNotificationPreview" (change)="save({ showNotificationPreview: model.showNotificationPreview })" /></label></div> }
            @case ('security') { <div class="settings-card security"><div class="privacy-hero"><span class="material-symbols-outlined">encrypted</span><h3>End-to-end encryption</h3><p>When enabled, all new chat content is encrypted on this device before it is sent, including messages, files, polls, tasks, shared cards, and in-call text. Turn it off to send new content without end-to-end encryption.</p></div><label class="toggle encryption-toggle"><span><b>Encrypt new messages</b><small>{{ model.endToEndEncryptionEnabled ? 'On \xB7 only registered participant devices can read new chat content' : 'Off \xB7 new chat content uses standard transport protection' }}</small></span><input type="checkbox" [(ngModel)]="model.endToEndEncryptionEnabled" (change)="setEndToEndEncryption(model.endToEndEncryptionEnabled)" [disabled]="saving()" /></label><h3>Registered encryption devices</h3>@for (device of encryptionDevices(); track device.deviceKeyId) { <div class="device"><span><b>{{ device.deviceName }}</b><small>Last used {{ device.lastUsedAtUtc | date:'medium' }}</small></span>@if (!device.revokedAtUtc) { <button type="button" (click)="revokeDevice(device)">Revoke</button> }</div> } @empty { <p class="empty-device">No registered encryption devices.</p> }<a class="security-link" routerLink="/account/security">Manage password and signed-in sessions</a></div> }
            @case ('shortcuts') { <div class="settings-card shortcuts"><div><span><kbd>Ctrl</kbd> + <kbd>K</kbd></span><b>Search messages</b></div><div><kbd>Enter</kbd><b>Send message</b></div><div><span><kbd>Shift</kbd> + <kbd>Enter</kbd></span><b>New line</b></div><div><kbd>Esc</kbd><b>Close a panel</b></div></div> }
            @case ('help') { <div class="settings-card links"><a routerLink="/support"><span class="material-symbols-outlined">support_agent</span><span><b>Help centre</b><small>Contact support and troubleshooting</small></span><span class="material-symbols-outlined">chevron_right</span></a><a routerLink="/terms"><span class="material-symbols-outlined">policy</span><span><b>Terms and privacy</b><small>Policies for your account and data</small></span><span class="material-symbols-outlined">chevron_right</span></a></div> }
          }
        }
      </section>
    </main>
  `, styles: ["/* angular:styles/component:css;a623bff8336c1bf023d903b1a3532ef6bf46266bcc25a49433b6ae9ba13a4683;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/workspace-chat-settings.page.ts */\n:host {\n  display: block;\n  min-height: 100vh;\n  color: #111b21;\n  font-family: Arial, sans-serif;\n}\n.wa-settings {\n  min-height: 100vh;\n  display: grid;\n  grid-template-columns: 100px 480px minmax(0, 1fr);\n  background: #f7f5f3;\n}\n.summary-avatar img {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.settings-index {\n  height: 100vh;\n  overflow-y: auto;\n  border-right: 1px solid #d9d7d5;\n  background: #fff;\n}\n.settings-index > header {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  padding: 23px 24px 14px;\n}\n.settings-index > header a {\n  color: #111b21;\n}\n.settings-index h1 {\n  margin: 0;\n  font-size: 24px;\n  font-weight: 500;\n}\n.settings-search {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  margin: 8px 24px 16px;\n  padding: 10px 14px;\n  border: 1px solid #d1d7db;\n  border-radius: 24px;\n}\n.settings-search:focus-within {\n  border-color: #00a884;\n}\n.settings-search input {\n  width: 100%;\n  border: 0;\n  outline: 0;\n}\n.profile-summary {\n  display: grid;\n  grid-template-columns: 62px 1fr auto;\n  align-items: center;\n  gap: 14px;\n  margin: 0 16px 8px;\n  padding: 12px;\n  border-radius: 12px;\n  color: #111b21;\n  text-decoration: none;\n}\n.profile-summary:hover,\n.profile-summary.active,\n.settings-index nav a:hover,\n.settings-index nav a.active {\n  background: #f0f2f5;\n}\n.summary-avatar {\n  display: grid;\n  place-items: center;\n  width: 62px;\n  height: 62px;\n  overflow: hidden;\n  border-radius: 50%;\n  background: #d9fdd3;\n  color: #008069;\n  font-weight: 700;\n}\n.profile-summary > span:nth-child(2),\n.settings-index nav a > span:last-child,\n.links a > span:nth-child(2),\n.links button > span:nth-child(2) {\n  display: grid;\n  gap: 4px;\n  min-width: 0;\n}\n.profile-summary small,\n.settings-index nav small,\n.settings-card small {\n  color: #667781;\n}\n.settings-index nav {\n  display: grid;\n  padding: 4px 16px;\n}\n.settings-index nav a {\n  display: grid;\n  grid-template-columns: 42px 1fr;\n  align-items: center;\n  min-height: 66px;\n  padding: 8px 12px;\n  border-radius: 12px;\n  color: #111b21;\n  text-decoration: none;\n}\n.settings-index nav strong {\n  font-size: 16px;\n  font-weight: 500;\n}\n.logout {\n  display: flex;\n  align-items: center;\n  gap: 16px;\n  width: calc(100% - 32px);\n  margin: 12px 16px;\n  padding: 16px;\n  border: 0;\n  border-top: 1px solid #e9edef;\n  background: #fff;\n  color: #e11d48;\n  font: inherit;\n  cursor: pointer;\n}\n.settings-detail {\n  height: 100vh;\n  box-sizing: border-box;\n  overflow-y: auto;\n  padding: 38px clamp(28px, 5vw, 80px);\n}\n.detail-header,\n.profile-editor,\n.settings-card,\n.settings-group,\n.inline-error {\n  max-width: 760px;\n  margin-left: auto;\n  margin-right: auto;\n}\n.detail-header {\n  display: flex;\n  gap: 14px;\n  margin-bottom: 24px;\n}\n.detail-header h2 {\n  margin: 0 0 6px;\n  font-size: 25px;\n}\n.detail-header p {\n  margin: 0;\n  color: #667781;\n}\n.save-state {\n  margin-left: auto;\n  color: #008069;\n}\n.mobile-back {\n  display: none;\n}\n.inline-error {\n  padding: 10px;\n  border-radius: 8px;\n  background: #fff0f1;\n  color: #b42318;\n}\n.profile-editor {\n  display: grid;\n  justify-items: center;\n}\n.profile-photo {\n  position: relative;\n  display: grid;\n  place-items: center;\n  width: 170px;\n  height: 170px;\n  padding: 0;\n  overflow: hidden;\n  border: 0;\n  border-radius: 50%;\n  background: #d9fdd3;\n  color: #008069;\n  font-size: 44px;\n}\n.profile-photo img {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.profile-photo i {\n  position: absolute;\n  inset: auto 0 0;\n  display: flex;\n  justify-content: center;\n  gap: 5px;\n  padding: 12px;\n  background: #111b21b8;\n  color: #fff;\n  font-size: 12px;\n  font-style: normal;\n}\n.photo-help {\n  margin: 10px 0 30px;\n  color: #667781;\n  font-size: 13px;\n}\n.profile-field {\n  justify-self: stretch;\n  margin-bottom: 25px;\n  padding-bottom: 13px;\n  border-bottom: 1px solid #d9d7d5;\n}\n.profile-field label {\n  display: block;\n  margin-bottom: 9px;\n  color: #008069;\n  font-size: 13px;\n}\n.profile-field > div {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n.profile-field input {\n  width: 100%;\n  padding: 5px 0;\n  border: 0;\n  outline: 0;\n  background: transparent;\n  font: inherit;\n  font-size: 17px;\n}\n.profile-field small {\n  display: block;\n  margin-top: 8px;\n  color: #667781;\n}\n.save-profile {\n  justify-self: end;\n  padding: 11px 25px;\n  border: 0;\n  border-radius: 22px;\n  background: #00a884;\n  color: #fff;\n  font-weight: 700;\n}\n.settings-card {\n  overflow: hidden;\n  border: 1px solid #e1dfdd;\n  border-radius: 12px;\n  background: #fff;\n}\n.settings-card > label {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 20px;\n  min-height: 64px;\n  padding: 11px 18px;\n  border-bottom: 1px solid #e9edef;\n}\n.settings-card label > span {\n  display: grid;\n  gap: 4px;\n}\n.settings-card select {\n  min-width: 180px;\n  padding: 9px;\n  border: 1px solid #d1d7db;\n  border-radius: 8px;\n  background: #fff;\n}\n.toggle input {\n  width: 21px;\n  height: 21px;\n  accent-color: #00a884;\n}\n.settings-group h3 {\n  margin: 28px 4px 12px;\n  color: #667781;\n  font-size: 13px;\n}\n.links > a,\n.links > button {\n  display: grid;\n  grid-template-columns: 38px 1fr auto;\n  align-items: center;\n  gap: 12px;\n  width: 100%;\n  box-sizing: border-box;\n  padding: 18px;\n  border: 0;\n  border-bottom: 1px solid #e9edef;\n  background: #fff;\n  color: #111b21;\n  text-align: left;\n  text-decoration: none;\n  font: inherit;\n}\n.danger-row {\n  width: 100%;\n  padding: 18px;\n  border: 0;\n  background: #fff;\n  color: #e11d48;\n  text-align: left;\n}\n.privacy-hero {\n  padding: 30px;\n  text-align: center;\n}\n.privacy-hero > .material-symbols-outlined {\n  color: #00a884;\n  font-size: 76px;\n}\n.privacy-hero p,\n.empty-device {\n  color: #667781;\n}\n.security > h3,\n.empty-device {\n  padding: 0 18px;\n}\n.device {\n  display: flex;\n  justify-content: space-between;\n  padding: 14px 18px;\n  border-top: 1px solid #e9edef;\n}\n.device > span {\n  display: grid;\n  gap: 4px;\n}\n.device button {\n  border: 1px solid #f1aeb5;\n  border-radius: 7px;\n  background: #fff;\n  color: #b42318;\n}\n.security-link {\n  display: block;\n  padding: 18px;\n  border-top: 1px solid #e9edef;\n  color: #008069;\n  text-decoration: none;\n}\n.shortcuts > div {\n  display: grid;\n  grid-template-columns: 180px 1fr;\n  padding: 18px;\n  border-bottom: 1px solid #e9edef;\n}\nkbd {\n  padding: 3px 7px;\n  border: 1px solid #cfd4d7;\n  border-radius: 5px;\n}\n.state {\n  max-width: 700px;\n  margin: 70px auto;\n  padding: 28px;\n  background: #fff;\n}\n@media (max-width: 900px) {\n  .wa-settings {\n    grid-template-columns: 1fr;\n  }\n  .settings-detail {\n    position: fixed;\n    inset: 0;\n    z-index: 5;\n    background: #f7f5f3;\n  }\n  .mobile-back {\n    display: block;\n  }\n  .settings-index {\n    grid-column: 1;\n  }\n}\n@media (max-width: 620px) {\n  .settings-detail {\n    padding: 24px 18px;\n  }\n  .settings-card select {\n    min-width: 115px;\n  }\n}\n@media (max-width: 900px) {\n  .settings-home .settings-detail {\n    display: none;\n  }\n  .settings-index {\n    width: 100%;\n    border-right: 0;\n  }\n}\n/*# sourceMappingURL=workspace-chat-settings.page.css.map */\n"] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(WorkspaceChatSettingsPageComponent, { className: "WorkspaceChatSettingsPageComponent", filePath: "src/app/pages/workspace-chat-settings.page.ts", lineNumber: 58 });
})();
export {
  WorkspaceChatSettingsPageComponent
};
//# debugId=099f0304-b318-553c-919f-a05f9f4e0d40
//# sourceMappingURL=chunk-ESRYEMUX.js.map
