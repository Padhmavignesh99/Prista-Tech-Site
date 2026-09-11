import {
  ToastService
} from "./chunk-CPFASULI.js";
import {
  CheckboxControlValueAccessor,
  DefaultValueAccessor,
  FormsModule,
  NgControlStatus,
  NgControlStatusGroup,
  NgForm,
  NgModel,
  NgSelectOption,
  RadioControlValueAccessor,
  RequiredValidator,
  SelectControlValueAccessor,
  ɵNgNoValidate,
  ɵNgSelectMultipleOption
} from "./chunk-5MLGFKKX.js";
import {
  ApiService
} from "./chunk-JATLN4LS.js";
import {
  Router,
  RouterLink
} from "./chunk-TMD57DAQ.js";
import {
  AuthService
} from "./chunk-T5JTNMUP.js";
import {
  Component,
  catchError,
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
  ɵɵnextContext,
  ɵɵproperty,
  ɵɵpureFunction0,
  ɵɵreference,
  ɵɵrepeater,
  ɵɵrepeaterCreate,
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
import "./chunk-7OWJBBAS.js";

// src/app/pages/account-group-create.page.ts
var _c0 = () => ({ view: "invites" });
var _forTrack0 = ($index, $item) => $item.groupId;
var _forTrack1 = ($index, $item) => $item.empId;
function AccountGroupCreatePageComponent_Conditional_15_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 9)(1, "span", 5);
    \u0275\u0275text(2, "\u271A");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3, "Create New Group");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupCreatePageComponent_Conditional_16_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 10)(1, "span", 5);
    \u0275\u0275text(2, "\u{1F465}");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3, "All Groups");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupCreatePageComponent_Conditional_44_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 19);
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275property("src", ctx_r2.groupPhotoDataUrl, \u0275\u0275sanitizeUrl);
  }
}
function AccountGroupCreatePageComponent_Conditional_45_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.groupInitials);
  }
}
function AccountGroupCreatePageComponent_Conditional_51_Template(rf, ctx) {
  if (rf & 1) {
    const _r4 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 58);
    \u0275\u0275listener("click", function AccountGroupCreatePageComponent_Conditional_51_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r4);
      const ctx_r2 = \u0275\u0275nextContext();
      const groupPhotoInput_r2 = \u0275\u0275reference(42);
      return \u0275\u0275resetView(ctx_r2.clearGroupPhoto(groupPhotoInput_r2));
    });
    \u0275\u0275text(1, "Remove photo");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupCreatePageComponent_Conditional_86_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 35);
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275property("src", ctx_r2.groupPhotoDataUrl, \u0275\u0275sanitizeUrl);
  }
}
function AccountGroupCreatePageComponent_Conditional_87_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.groupInitials);
  }
}
function AccountGroupCreatePageComponent_Conditional_91_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 59);
    \u0275\u0275listener("click", function AccountGroupCreatePageComponent_Conditional_91_Template_button_click_0_listener() {
      \u0275\u0275restoreView(_r6);
      const ctx_r2 = \u0275\u0275nextContext();
      const pictureInput_r5 = \u0275\u0275reference(84);
      return \u0275\u0275resetView(ctx_r2.clearGroupPhoto(pictureInput_r5));
    });
    \u0275\u0275text(1, "Remove");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupCreatePageComponent_Conditional_98_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 19);
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275property("src", ctx_r2.groupPhotoDataUrl, \u0275\u0275sanitizeUrl);
  }
}
function AccountGroupCreatePageComponent_Conditional_99_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275text(0);
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275textInterpolate1(" ", ctx_r2.groupInitials, " ");
  }
}
function AccountGroupCreatePageComponent_Conditional_154_For_7_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 61);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const community_r8 = ctx.$implicit;
    \u0275\u0275property("ngValue", community_r8.groupId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(community_r8.name);
  }
}
function AccountGroupCreatePageComponent_Conditional_154_Template(rf, ctx) {
  if (rf & 1) {
    const _r7 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "label", 51)(1, "span");
    \u0275\u0275text(2, "Parent community");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "select", 60);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Conditional_154_Template_select_ngModelChange_3_listener($event) {
      \u0275\u0275restoreView(_r7);
      const ctx_r2 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r2.parentCommunityId, $event) || (ctx_r2.parentCommunityId = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementStart(4, "option", 61);
    \u0275\u0275text(5, "No community");
    \u0275\u0275elementEnd();
    \u0275\u0275repeaterCreate(6, AccountGroupCreatePageComponent_Conditional_154_For_7_Template, 2, 2, "option", 61, _forTrack0);
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275twoWayProperty("ngModel", ctx_r2.parentCommunityId);
    \u0275\u0275control();
    \u0275\u0275advance();
    \u0275\u0275property("ngValue", void 0);
    \u0275\u0275advance(2);
    \u0275\u0275repeater(ctx_r2.communities);
  }
}
function AccountGroupCreatePageComponent_Conditional_161_For_4_Template(rf, ctx) {
  if (rf & 1) {
    const _r9 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "label")(1, "input", 62);
    \u0275\u0275listener("change", function AccountGroupCreatePageComponent_Conditional_161_For_4_Template_input_change_1_listener() {
      const emp_r10 = \u0275\u0275restoreView(_r9).$implicit;
      const ctx_r2 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r2.toggleAdmin(emp_r10.empId));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const emp_r10 = ctx.$implicit;
    const ctx_r2 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275property("checked", ctx_r2.isGroupAdmin(emp_r10.empId));
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2(" ", emp_r10.firstName, " ", emp_r10.lastName ?? "", " ");
  }
}
function AccountGroupCreatePageComponent_Conditional_161_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 54)(1, "h3");
    \u0275\u0275text(2, "Group Admins");
    \u0275\u0275elementEnd();
    \u0275\u0275repeaterCreate(3, AccountGroupCreatePageComponent_Conditional_161_For_4_Template, 3, 3, "label", null, _forTrack1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275repeater(ctx_r2.selectedMembers);
  }
}
function AccountGroupCreatePageComponent_Conditional_162_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 55);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.error);
  }
}
var AccountGroupCreatePageComponent = class _AccountGroupCreatePageComponent {
  api = inject(ApiService);
  auth = inject(AuthService);
  router = inject(Router);
  toast = inject(ToastService);
  maxGroupMembers = 30;
  groupColors = ["#0d9488", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#0f172a"];
  employees = [];
  groups = [];
  adminEmails = /* @__PURE__ */ new Set();
  memberSearch = "";
  newGroupName = "";
  newGroupAbout = "";
  privacy = "closed";
  parentCommunityId;
  requireAdminApproval = true;
  muteByDefault = false;
  selectedMemberIds = /* @__PURE__ */ new Set();
  selectedAdminIds = /* @__PURE__ */ new Set();
  colorIndex = 0;
  groupPhotoDataUrl = "";
  loading = false;
  savingGroup = false;
  error = "";
  sidebarCollapsed = false;
  ngOnInit() {
    try {
      this.sidebarCollapsed = localStorage.getItem("group-sidebar-collapsed") === "true";
    } catch {
      this.sidebarCollapsed = false;
    }
    this.load();
  }
  toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    try {
      localStorage.setItem("group-sidebar-collapsed", String(this.sidebarCollapsed));
    } catch {
    }
  }
  get groupColor() {
    return this.groupColors[this.colorIndex] ?? this.groupColors[0];
  }
  get groupInitials() {
    return this.initialsFromName(this.newGroupName || "New Group");
  }
  userGroupTitle() {
    const name = this.auth.currentUser().trim() || "UserName";
    return `${name} Group`;
  }
  get selectedMembers() {
    return this.selectableEmployees.filter((emp) => this.selectedMemberIds.has(emp.empId));
  }
  get communities() {
    return this.groups.filter((group) => group.privacy === "community");
  }
  get filteredMembers() {
    const q = this.memberSearch.trim().toLowerCase();
    if (!q)
      return [];
    return this.selectableEmployees.filter((x) => `${x.empId} ${x.empCode} ${x.firstName} ${x.lastName ?? ""} ${x.primaryEmail}`.toLowerCase().includes(q)).slice(0, 20);
  }
  load() {
    this.loading = true;
    this.error = "";
    forkJoin({
      groups: this.api.getGroups().pipe(catchError(() => of([]))),
      employees: this.api.getEmployees().pipe(catchError(() => of([]))),
      users: this.api.getUsers().pipe(catchError(() => of([])))
    }).subscribe({
      next: (res) => {
        this.groups = res.groups;
        this.employees = res.employees;
        this.adminEmails = new Set(res.users.filter((user) => (user.roles ?? []).some((role) => role.toLowerCase() === "admin")).map((user) => user.email.trim().toLowerCase()).filter(Boolean));
        this.loading = false;
      },
      error: () => {
        this.error = "Failed to load employees.";
        this.loading = false;
      }
    });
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
      this.toast.show(this.error);
      input.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.error = "Group photo cannot exceed 2 MB.";
      this.toast.show(this.error);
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
      this.toast.show(this.error);
      return;
    }
    const memberEmployeeIds = this.selectedMembers.map((member) => member.empId);
    const adminEmployeeIds = [...this.selectedAdminIds].filter((empId) => this.selectedMemberIds.has(empId));
    this.savingGroup = true;
    this.error = "";
    this.api.createGroup({
      name,
      about: this.newGroupAbout.trim(),
      isActive: true,
      memberEmployeeIds,
      adminEmployeeIds,
      requireAdminApproval: this.requireAdminApproval,
      muteByDefault: this.muteByDefault,
      privacy: this.privacy,
      color: this.groupColor,
      groupPhotoDataUrl: this.groupPhotoDataUrl || null,
      parentOrganizationGroupId: this.parentCommunityId
    }).subscribe({
      next: (group) => {
        this.savingGroup = false;
        this.toast.show(`${group.name} created successfully.`);
        this.router.navigateByUrl("/account/groups");
      },
      error: (err) => {
        this.savingGroup = false;
        this.error = this.formatApiError(err?.error) || "Failed to create group.";
        this.toast.show(this.error);
      }
    });
  }
  cancel() {
    this.router.navigateByUrl("/account/groups");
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
  toggleMember(empId) {
    const nextMembers = new Set(this.selectedMemberIds);
    if (nextMembers.has(empId)) {
      nextMembers.delete(empId);
      this.selectedAdminIds.delete(empId);
    } else {
      if (nextMembers.size >= this.maxGroupMembers - 1) {
        this.error = `Group members cannot exceed ${this.maxGroupMembers}.`;
        this.toast.show(this.error);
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
  get selectableEmployees() {
    const currentEmail = this.auth.currentUserEmail().trim().toLowerCase();
    return this.employees.filter((emp) => {
      const email = emp.primaryEmail.trim().toLowerCase();
      const fullName = `${emp.firstName} ${emp.lastName ?? ""}`.trim();
      return !!email && email !== currentEmail && !this.isSystemAdminAccount(email, fullName);
    });
  }
  isSystemAdminAccount(emailValue, nameValue = "") {
    const email = (emailValue ?? "").trim().toLowerCase();
    const [localPart = "", domain = ""] = email.split("@");
    const fullName = nameValue.trim().toLowerCase();
    const isPristaAdminEmail = localPart.startsWith("admin") && domain.includes("pristatech");
    const isPristaAdminName = fullName.includes("prista") && fullName.includes("admin");
    return this.adminEmails.has(email) || isPristaAdminEmail || isPristaAdminName;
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
  static \u0275fac = function AccountGroupCreatePageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountGroupCreatePageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountGroupCreatePageComponent, selectors: [["app-account-group-create-page"]], decls: 167, vars: 51, consts: [["groupPhotoInput", ""], ["pictureInput", ""], [1, "create-shell"], ["aria-label", "Breadcrumb", 1, "group-workspace-breadcrumb"], ["type", "button", 1, "workspace-sidebar-toggle", 3, "click"], ["aria-hidden", "true"], ["routerLink", "/account"], [1, "suite-sidebar"], [1, "sidebar-user-title"], ["routerLink", "/account/groups/create", 1, "active"], ["routerLink", "/account/groups"], ["routerLink", "/account/groups", 3, "queryParams"], [1, "create-topbar"], [1, "breadcrumb"], [1, "create-panel", 3, "ngSubmit"], [1, "create-main"], [1, "create-title"], ["type", "file", "accept", "image/*", "hidden", "", 3, "change"], ["type", "button", "aria-label", "Add group photo", 1, "group-photo", 3, "click"], ["alt", "", 3, "src"], ["type", "button", 1, "photo-remove"], [1, "form-grid"], ["aria-label", "required", 1, "required-star"], ["type", "text", "name", "groupName", "placeholder", "e.g., Engineering Team", "required", "", 3, "ngModelChange", "ngModel"], ["name", "privacy", 3, "ngModelChange", "ngModel"], ["value", "closed"], ["value", "open"], ["value", "channel"], ["value", "broadcast"], ["value", "community"], [1, "wide"], ["name", "groupAbout", "rows", "3", "placeholder", "What this group is for", 3, "ngModelChange", "ngModel"], [1, "member-zone", "picture-zone"], [1, "picture-heading"], ["type", "button", "aria-label", "Choose group picture", 1, "picture-preview", 3, "click"], ["alt", "Selected group picture", 3, "src"], [1, "picture-actions"], ["type", "button", 1, "upload-picture", 3, "click"], ["type", "button", 1, "remove-picture"], ["type", "button", 1, "color-picture", 3, "click"], [1, "create-side"], [1, "preview-icon"], [1, "preview-pills"], [1, "settings-list"], [1, "settings-help"], ["role", "radiogroup", "aria-label", "Group privacy", 1, "privacy-options"], ["type", "radio", "name", "privacyCard", "value", "open", 3, "ngModelChange", "ngModel"], ["type", "radio", "name", "privacyCard", "value", "closed", 3, "ngModelChange", "ngModel"], ["type", "radio", "name", "privacyCard", "value", "channel", 3, "ngModelChange", "ngModel"], ["type", "radio", "name", "privacyCard", "value", "broadcast", 3, "ngModelChange", "ngModel"], ["type", "radio", "name", "privacyCard", "value", "community", 3, "ngModelChange", "ngModel"], [1, "community-field"], ["type", "checkbox", "name", "requireAdminApproval", 3, "ngModelChange", "ngModel"], ["type", "checkbox", "name", "muteByDefault", 3, "ngModelChange", "ngModel"], [1, "admin-list"], [1, "error-msg"], ["type", "submit", 1, "save-btn", 3, "disabled"], ["type", "button", 1, "cancel-btn", 3, "click"], ["type", "button", 1, "photo-remove", 3, "click"], ["type", "button", 1, "remove-picture", 3, "click"], ["name", "parentCommunity", 3, "ngModelChange", "ngModel"], [3, "ngValue"], ["type", "checkbox", 3, "change", "checked"]], template: function AccountGroupCreatePageComponent_Template(rf, ctx) {
    if (rf & 1) {
      const _r1 = \u0275\u0275getCurrentView();
      \u0275\u0275elementStart(0, "section", 2)(1, "nav", 3)(2, "button", 4);
      \u0275\u0275listener("click", function AccountGroupCreatePageComponent_Template_button_click_2_listener() {
        return ctx.toggleSidebar();
      });
      \u0275\u0275elementStart(3, "span", 5);
      \u0275\u0275text(4);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(5, "a", 6);
      \u0275\u0275text(6, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(7, "span", 5);
      \u0275\u0275text(8, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(9, "strong");
      \u0275\u0275text(10, "Create Group");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(11, "aside", 7)(12, "strong", 8);
      \u0275\u0275text(13);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(14, "nav");
      \u0275\u0275conditionalCreate(15, AccountGroupCreatePageComponent_Conditional_15_Template, 4, 0, "a", 9)(16, AccountGroupCreatePageComponent_Conditional_16_Template, 4, 0, "a", 10);
      \u0275\u0275elementStart(17, "a", 11)(18, "span", 5);
      \u0275\u0275text(19, "\u2709");
      \u0275\u0275elementEnd();
      \u0275\u0275text(20, "Group Invited");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(21, "header", 12)(22, "div")(23, "p", 13)(24, "a", 6);
      \u0275\u0275text(25, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(26, "span");
      \u0275\u0275text(27, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(28, "a", 10);
      \u0275\u0275text(29, "Groups");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(30, "span");
      \u0275\u0275text(31, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(32, "span");
      \u0275\u0275text(33, "Create");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(34, "h1");
      \u0275\u0275text(35, "Create Group");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(36, "p");
      \u0275\u0275text(37, "Configure the group profile, privacy, and settings.");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(38, "form", 14);
      \u0275\u0275listener("ngSubmit", function AccountGroupCreatePageComponent_Template_form_ngSubmit_38_listener() {
        return ctx.createGroup();
      });
      \u0275\u0275elementStart(39, "div", 15)(40, "div", 16)(41, "input", 17, 0);
      \u0275\u0275listener("change", function AccountGroupCreatePageComponent_Template_input_change_41_listener($event) {
        return ctx.onGroupPhotoSelected($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(43, "button", 18);
      \u0275\u0275listener("click", function AccountGroupCreatePageComponent_Template_button_click_43_listener() {
        \u0275\u0275restoreView(_r1);
        const groupPhotoInput_r2 = \u0275\u0275reference(42);
        return \u0275\u0275resetView(groupPhotoInput_r2.click());
      });
      \u0275\u0275conditionalCreate(44, AccountGroupCreatePageComponent_Conditional_44_Template, 1, 1, "img", 19)(45, AccountGroupCreatePageComponent_Conditional_45_Template, 2, 1, "span");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(46, "div")(47, "h2");
      \u0275\u0275text(48, "Create Group");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(49, "p");
      \u0275\u0275text(50, "Configure the group profile, privacy, and settings.");
      \u0275\u0275elementEnd();
      \u0275\u0275conditionalCreate(51, AccountGroupCreatePageComponent_Conditional_51_Template, 2, 0, "button", 20);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(52, "div", 21)(53, "label")(54, "span");
      \u0275\u0275text(55, "Group name ");
      \u0275\u0275elementStart(56, "b", 22);
      \u0275\u0275text(57, "*");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(58, "input", 23);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Template_input_ngModelChange_58_listener($event) {
        \u0275\u0275restoreView(_r1);
        \u0275\u0275twoWayBindingSet(ctx.newGroupName, $event) || (ctx.newGroupName = $event);
        return \u0275\u0275resetView($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(59, "label")(60, "span");
      \u0275\u0275text(61, "Privacy");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(62, "select", 24);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Template_select_ngModelChange_62_listener($event) {
        \u0275\u0275restoreView(_r1);
        \u0275\u0275twoWayBindingSet(ctx.privacy, $event) || (ctx.privacy = $event);
        return \u0275\u0275resetView($event);
      });
      \u0275\u0275elementStart(63, "option", 25);
      \u0275\u0275text(64, "Closed - invite only");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(65, "option", 26);
      \u0275\u0275text(66, "Open - visible to employees");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(67, "option", 27);
      \u0275\u0275text(68, "Channel - admins publish");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(69, "option", 28);
      \u0275\u0275text(70, "Broadcast - announcements only");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(71, "option", 29);
      \u0275\u0275text(72, "Community - organize related channels");
      \u0275\u0275elementEnd()();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(73, "label", 30)(74, "span");
      \u0275\u0275text(75, "About");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(76, "textarea", 31);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Template_textarea_ngModelChange_76_listener($event) {
        \u0275\u0275restoreView(_r1);
        \u0275\u0275twoWayBindingSet(ctx.newGroupAbout, $event) || (ctx.newGroupAbout = $event);
        return \u0275\u0275resetView($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(77, "section", 32)(78, "div", 33)(79, "h3");
      \u0275\u0275text(80, "Group Picture");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(81, "p");
      \u0275\u0275text(82, "Add a picture so your group is easy to recognize.");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(83, "input", 17, 1);
      \u0275\u0275listener("change", function AccountGroupCreatePageComponent_Template_input_change_83_listener($event) {
        return ctx.onGroupPhotoSelected($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(85, "button", 34);
      \u0275\u0275listener("click", function AccountGroupCreatePageComponent_Template_button_click_85_listener() {
        \u0275\u0275restoreView(_r1);
        const pictureInput_r5 = \u0275\u0275reference(84);
        return \u0275\u0275resetView(pictureInput_r5.click());
      });
      \u0275\u0275conditionalCreate(86, AccountGroupCreatePageComponent_Conditional_86_Template, 1, 1, "img", 35)(87, AccountGroupCreatePageComponent_Conditional_87_Template, 2, 1, "span");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(88, "div", 36)(89, "button", 37);
      \u0275\u0275listener("click", function AccountGroupCreatePageComponent_Template_button_click_89_listener() {
        \u0275\u0275restoreView(_r1);
        const pictureInput_r5 = \u0275\u0275reference(84);
        return \u0275\u0275resetView(pictureInput_r5.click());
      });
      \u0275\u0275text(90);
      \u0275\u0275elementEnd();
      \u0275\u0275conditionalCreate(91, AccountGroupCreatePageComponent_Conditional_91_Template, 2, 0, "button", 38);
      \u0275\u0275elementStart(92, "button", 39);
      \u0275\u0275listener("click", function AccountGroupCreatePageComponent_Template_button_click_92_listener() {
        return ctx.cycleGroupColor();
      });
      \u0275\u0275text(93, "Change background color");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(94, "small");
      \u0275\u0275text(95, "JPG, PNG or WebP. Maximum file size: 2 MB.");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(96, "aside", 40)(97, "div", 41);
      \u0275\u0275conditionalCreate(98, AccountGroupCreatePageComponent_Conditional_98_Template, 1, 1, "img", 19)(99, AccountGroupCreatePageComponent_Conditional_99_Template, 1, 1);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(100, "h2");
      \u0275\u0275text(101);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(102, "p");
      \u0275\u0275text(103);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(104, "div", 42)(105, "span");
      \u0275\u0275text(106);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(107, "span");
      \u0275\u0275text(108);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(109, "div", 43)(110, "h3");
      \u0275\u0275text(111, "Group Settings");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(112, "p", 44);
      \u0275\u0275text(113, "Choose who can find the group and how members can participate.");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(114, "h4");
      \u0275\u0275text(115, "Privacy ");
      \u0275\u0275elementStart(116, "b", 22);
      \u0275\u0275text(117, "*");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(118, "div", 45)(119, "label")(120, "input", 46);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Template_input_ngModelChange_120_listener($event) {
        \u0275\u0275restoreView(_r1);
        \u0275\u0275twoWayBindingSet(ctx.privacy, $event) || (ctx.privacy = $event);
        return \u0275\u0275resetView($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(121, "span")(122, "strong");
      \u0275\u0275text(123, "Public Group");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(124, "small");
      \u0275\u0275text(125, "Anyone in the enterprise can search for and join this group.");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(126, "label")(127, "input", 47);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Template_input_ngModelChange_127_listener($event) {
        \u0275\u0275restoreView(_r1);
        \u0275\u0275twoWayBindingSet(ctx.privacy, $event) || (ctx.privacy = $event);
        return \u0275\u0275resetView($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(128, "span")(129, "strong");
      \u0275\u0275text(130, "Private Group");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(131, "small");
      \u0275\u0275text(132, "Only invited members can access content and see activity.");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(133, "label")(134, "input", 48);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Template_input_ngModelChange_134_listener($event) {
        \u0275\u0275restoreView(_r1);
        \u0275\u0275twoWayBindingSet(ctx.privacy, $event) || (ctx.privacy = $event);
        return \u0275\u0275resetView($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(135, "span")(136, "strong");
      \u0275\u0275text(137, "Channel");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(138, "small");
      \u0275\u0275text(139, "Admins publish topic-based updates and members follow them.");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(140, "label")(141, "input", 49);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Template_input_ngModelChange_141_listener($event) {
        \u0275\u0275restoreView(_r1);
        \u0275\u0275twoWayBindingSet(ctx.privacy, $event) || (ctx.privacy = $event);
        return \u0275\u0275resetView($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(142, "span")(143, "strong");
      \u0275\u0275text(144, "Broadcast");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(145, "small");
      \u0275\u0275text(146, "Admins send one-way announcements to all members.");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(147, "label")(148, "input", 50);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Template_input_ngModelChange_148_listener($event) {
        \u0275\u0275restoreView(_r1);
        \u0275\u0275twoWayBindingSet(ctx.privacy, $event) || (ctx.privacy = $event);
        return \u0275\u0275resetView($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(149, "span")(150, "strong");
      \u0275\u0275text(151, "Community");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(152, "small");
      \u0275\u0275text(153, "Organize related groups, channels, and announcements in one place.");
      \u0275\u0275elementEnd()()()();
      \u0275\u0275conditionalCreate(154, AccountGroupCreatePageComponent_Conditional_154_Template, 8, 2, "label", 51);
      \u0275\u0275elementStart(155, "label")(156, "input", 52);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Template_input_ngModelChange_156_listener($event) {
        \u0275\u0275restoreView(_r1);
        \u0275\u0275twoWayBindingSet(ctx.requireAdminApproval, $event) || (ctx.requireAdminApproval = $event);
        return \u0275\u0275resetView($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275text(157, " Admin approval");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(158, "label")(159, "input", 53);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupCreatePageComponent_Template_input_ngModelChange_159_listener($event) {
        \u0275\u0275restoreView(_r1);
        \u0275\u0275twoWayBindingSet(ctx.muteByDefault, $event) || (ctx.muteByDefault = $event);
        return \u0275\u0275resetView($event);
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275text(160, " Mute by default");
      \u0275\u0275elementEnd()();
      \u0275\u0275conditionalCreate(161, AccountGroupCreatePageComponent_Conditional_161_Template, 5, 0, "div", 54);
      \u0275\u0275conditionalCreate(162, AccountGroupCreatePageComponent_Conditional_162_Template, 2, 1, "p", 55);
      \u0275\u0275elementStart(163, "button", 56);
      \u0275\u0275text(164);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(165, "button", 57);
      \u0275\u0275listener("click", function AccountGroupCreatePageComponent_Template_button_click_165_listener() {
        return ctx.cancel();
      });
      \u0275\u0275text(166, "Cancel");
      \u0275\u0275elementEnd()()()();
    }
    if (rf & 2) {
      \u0275\u0275classProp("sidebar-collapsed", ctx.sidebarCollapsed);
      \u0275\u0275advance(2);
      \u0275\u0275attribute("aria-label", ctx.sidebarCollapsed ? "Open group menu" : "Hide group menu");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.sidebarCollapsed ? "\u2630" : "\u2039");
      \u0275\u0275advance(7);
      \u0275\u0275classProp("collapsed", ctx.sidebarCollapsed);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.userGroupTitle());
      \u0275\u0275advance(2);
      \u0275\u0275conditional(ctx.groups.length === 0 ? 15 : 16);
      \u0275\u0275advance(2);
      \u0275\u0275property("queryParams", \u0275\u0275pureFunction0(50, _c0));
      \u0275\u0275advance(26);
      \u0275\u0275styleProp("background", ctx.groupColor);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.groupPhotoDataUrl ? 44 : 45);
      \u0275\u0275advance(7);
      \u0275\u0275conditional(ctx.groupPhotoDataUrl ? 51 : -1);
      \u0275\u0275advance(7);
      \u0275\u0275twoWayProperty("ngModel", ctx.newGroupName);
      \u0275\u0275control();
      \u0275\u0275advance(4);
      \u0275\u0275twoWayProperty("ngModel", ctx.privacy);
      \u0275\u0275control();
      \u0275\u0275advance(14);
      \u0275\u0275twoWayProperty("ngModel", ctx.newGroupAbout);
      \u0275\u0275control();
      \u0275\u0275advance(9);
      \u0275\u0275styleProp("background", ctx.groupColor);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.groupPhotoDataUrl ? 86 : 87);
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate(ctx.groupPhotoDataUrl ? "Change Picture" : "Upload Picture");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.groupPhotoDataUrl ? 91 : -1);
      \u0275\u0275advance(6);
      \u0275\u0275styleProp("background", ctx.groupColor);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.groupPhotoDataUrl ? 98 : 99);
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate(ctx.newGroupName.trim() || "New Group");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.newGroupAbout.trim() || "Add an about message so members know why this group exists.");
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate1("", ctx.selectedMemberIds.size, " members");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1("", ctx.selectedAdminIds.size || 1, " admins");
      \u0275\u0275advance(11);
      \u0275\u0275classProp("selected", ctx.privacy === "open");
      \u0275\u0275advance();
      \u0275\u0275twoWayProperty("ngModel", ctx.privacy);
      \u0275\u0275control();
      \u0275\u0275advance(6);
      \u0275\u0275classProp("selected", ctx.privacy === "closed");
      \u0275\u0275advance();
      \u0275\u0275twoWayProperty("ngModel", ctx.privacy);
      \u0275\u0275control();
      \u0275\u0275advance(6);
      \u0275\u0275classProp("selected", ctx.privacy === "channel");
      \u0275\u0275advance();
      \u0275\u0275twoWayProperty("ngModel", ctx.privacy);
      \u0275\u0275control();
      \u0275\u0275advance(6);
      \u0275\u0275classProp("selected", ctx.privacy === "broadcast");
      \u0275\u0275advance();
      \u0275\u0275twoWayProperty("ngModel", ctx.privacy);
      \u0275\u0275control();
      \u0275\u0275advance(6);
      \u0275\u0275classProp("selected", ctx.privacy === "community");
      \u0275\u0275advance();
      \u0275\u0275twoWayProperty("ngModel", ctx.privacy);
      \u0275\u0275control();
      \u0275\u0275advance(6);
      \u0275\u0275conditional((ctx.privacy === "channel" || ctx.privacy === "broadcast") && ctx.communities.length ? 154 : -1);
      \u0275\u0275advance(2);
      \u0275\u0275twoWayProperty("ngModel", ctx.requireAdminApproval);
      \u0275\u0275control();
      \u0275\u0275advance(3);
      \u0275\u0275twoWayProperty("ngModel", ctx.muteByDefault);
      \u0275\u0275control();
      \u0275\u0275advance(2);
      \u0275\u0275conditional(ctx.selectedMembers.length > 0 ? 161 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.error ? 162 : -1);
      \u0275\u0275advance();
      \u0275\u0275property("disabled", ctx.savingGroup || !ctx.newGroupName.trim());
      \u0275\u0275advance();
      \u0275\u0275textInterpolate1(" ", ctx.savingGroup ? "Creating..." : "Create Group", " ");
    }
  }, dependencies: [FormsModule, \u0275NgNoValidate, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, CheckboxControlValueAccessor, SelectControlValueAccessor, RadioControlValueAccessor, NgControlStatus, NgControlStatusGroup, RequiredValidator, NgModel, NgForm, RouterLink], styles: ['\n[_nghost-%COMP%] {\n  display: block;\n  background: #fbfaf9;\n  color: #0f172a;\n  min-height: calc(100vh - 92px);\n  margin: -1.5rem;\n}\n.create-shell[_ngcontent-%COMP%] {\n  max-width: 1360px;\n  margin: 0 auto;\n  padding: 2rem 1.5rem 3rem;\n}\n.create-topbar[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  gap: 1rem;\n  align-items: flex-start;\n  border-bottom: 1px solid #cbd5e1;\n  padding-bottom: 1.4rem;\n  margin-bottom: 1.5rem;\n}\n.breadcrumb[_ngcontent-%COMP%] {\n  margin: 0 0 .55rem;\n  color: #334155;\n  font-size: 1rem;\n}\n.breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: inherit;\n  text-decoration: none;\n}\n.breadcrumb[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  margin-left: .4rem;\n}\n.breadcrumb[_ngcontent-%COMP%]   span[_ngcontent-%COMP%]:last-child {\n  color: #e30000;\n}\nh1[_ngcontent-%COMP%] {\n  margin: 0 0 .35rem;\n  font-size: 2rem;\n  font-weight: 600;\n  letter-spacing: 0;\n}\n.create-topbar[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]:last-child {\n  margin: 0;\n  color: #334155;\n}\n.cancel-top[_ngcontent-%COMP%], \n.cancel-btn[_ngcontent-%COMP%] {\n  border: 1px solid #0f49b8;\n  border-radius: .55rem;\n  background: #fff;\n  color: #0f49b8;\n  min-height: 44px;\n  padding: 0 1.1rem;\n  font-weight: 800;\n  cursor: pointer;\n}\n.create-panel[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) 330px;\n  gap: 1rem;\n  border: 1px solid #c3cee0;\n  border-radius: .75rem;\n  background: #fff;\n  padding: 1rem;\n  box-shadow: 0 16px 30px rgba(15, 23, 42, .08);\n}\n.create-main[_ngcontent-%COMP%] {\n  display: grid;\n  gap: 1rem;\n}\n.create-title[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: .85rem;\n}\n.create-title[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%], \n.create-side[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%], \n.member-head[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%], \n.admin-list[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 0;\n}\n.create-title[_ngcontent-%COMP%]   p[_ngcontent-%COMP%], \n.member-head[_ngcontent-%COMP%]   p[_ngcontent-%COMP%], \n.create-side[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: .15rem 0 0;\n  color: #64748b;\n}\n.group-photo[_ngcontent-%COMP%] {\n  width: 64px;\n  height: 64px;\n  border: 0;\n  border-radius: .7rem;\n  color: #fff;\n  display: grid;\n  place-items: center;\n  font-size: 1.2rem;\n  font-weight: 900;\n  cursor: pointer;\n  overflow: hidden;\n}\n.group-photo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%], \n.preview-icon[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n  border-radius: inherit;\n}\n.photo-remove[_ngcontent-%COMP%] {\n  margin-top: .35rem;\n  border: 0;\n  background: transparent;\n  color: #ea580c;\n  font-weight: 800;\n  padding: 0;\n  cursor: pointer;\n}\n.form-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 260px;\n  gap: .85rem;\n}\n.form-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .35rem;\n  font-weight: 800;\n}\n.form-grid[_ngcontent-%COMP%]   label.wide[_ngcontent-%COMP%] {\n  grid-column: 1/-1;\n}\n.form-grid[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: .85rem;\n}\n.form-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n.form-grid[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%], \n.form-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], \n.member-search-input[_ngcontent-%COMP%] {\n  width: 100%;\n  border: 1px solid #bfd0e8;\n  border-radius: .55rem;\n  background: #fff;\n  outline: 0;\n  padding: .78rem .85rem;\n  font-size: 1rem;\n  resize: vertical;\n}\n.member-zone[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .75rem;\n}\n.member-head[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  gap: .8rem;\n}\n.member-head[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%], \n.role-pill[_ngcontent-%COMP%] {\n  border-radius: 999px;\n  background: #dcfce7;\n  color: #166534;\n  padding: .25rem .55rem;\n  font-weight: 800;\n  font-size: .82rem;\n  white-space: nowrap;\n}\n.member-list[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .45rem;\n  max-height: 340px;\n  overflow: auto;\n}\n.member-row[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: auto auto 1fr auto;\n  align-items: center;\n  gap: .65rem;\n  border: 1px solid #e2e8f0;\n  border-radius: .55rem;\n  background: #f8fafc;\n  padding: .55rem;\n  cursor: pointer;\n}\n.member-row.selected[_ngcontent-%COMP%] {\n  border-color: #2563eb;\n  background: #eff6ff;\n}\n.member-avatar[_ngcontent-%COMP%] {\n  width: 38px;\n  height: 38px;\n  border-radius: 999px;\n  background: #0f172a;\n  color: #fff;\n  display: grid;\n  place-items: center;\n  font-weight: 800;\n}\n.member-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n.member-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block;\n}\n.member-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #64748b;\n}\n.create-side[_ngcontent-%COMP%] {\n  border-left: 1px solid #e2e8f0;\n  padding-left: 1rem;\n  display: grid;\n  align-content: start;\n  gap: .8rem;\n  text-align: center;\n}\n.preview-icon[_ngcontent-%COMP%] {\n  width: 76px;\n  height: 76px;\n  border-radius: 999px;\n  color: #fff;\n  display: grid;\n  place-items: center;\n  margin: 0 auto;\n  font-size: 1.35rem;\n  font-weight: 900;\n  overflow: hidden;\n}\n.preview-pills[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: center;\n  gap: .45rem;\n  flex-wrap: wrap;\n}\n.preview-pills[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  border-radius: 999px;\n  background: #e9f0ff;\n  color: #154fc2;\n  padding: .25rem .55rem;\n  font-size: .8rem;\n  font-weight: 800;\n}\n.settings-list[_ngcontent-%COMP%], \n.admin-list[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .55rem;\n  text-align: left;\n}\n.settings-list[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n.admin-list[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: flex;\n  gap: .5rem;\n  align-items: center;\n  color: #334155;\n}\n.save-btn[_ngcontent-%COMP%] {\n  border: 0;\n  border-radius: .55rem;\n  background: #0f49b8;\n  color: #fff;\n  min-height: 48px;\n  padding: 0 1.35rem;\n  font-weight: 800;\n  font-size: 1rem;\n  cursor: pointer;\n  box-shadow: 0 12px 26px rgba(15, 73, 184, .18);\n}\n.save-btn[_ngcontent-%COMP%]:disabled {\n  background: #94a3b8;\n  cursor: not-allowed;\n}\n.empty-copy[_ngcontent-%COMP%] {\n  margin: .4rem 0;\n  color: #64748b;\n}\n.error-msg[_ngcontent-%COMP%] {\n  margin: 0;\n  border-radius: .55rem;\n  background: #fff1f2;\n  color: #b91c1c;\n  padding: .7rem;\n  text-align: left;\n}\n@media (max-width: 900px) {\n  [_nghost-%COMP%] {\n    margin: -1rem;\n  }\n  .create-topbar[_ngcontent-%COMP%] {\n    display: grid;\n  }\n  .create-panel[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .create-side[_ngcontent-%COMP%] {\n    border-left: 0;\n    border-top: 1px solid #e2e8f0;\n    padding: 1rem 0 0;\n  }\n  .form-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n}\n@media (max-width: 640px) {\n  .create-shell[_ngcontent-%COMP%] {\n    padding: 1rem .75rem 2rem;\n  }\n  .member-row[_ngcontent-%COMP%] {\n    grid-template-columns: auto auto 1fr;\n  }\n  .role-pill[_ngcontent-%COMP%] {\n    grid-column: 3;\n  }\n  .cancel-top[_ngcontent-%COMP%], \n   .save-btn[_ngcontent-%COMP%], \n   .cancel-btn[_ngcontent-%COMP%] {\n    width: 100%;\n  }\n}\n[_nghost-%COMP%] {\n  background: #eef2fa;\n}\n.create-shell[_ngcontent-%COMP%] {\n  max-width: none;\n  margin: 0;\n  min-height: calc(100vh - 120px);\n  display: grid;\n  grid-template-columns: 178px minmax(0, 1fr);\n  padding: 0;\n  background: #f7f9ff;\n}\n.suite-sidebar[_ngcontent-%COMP%] {\n  grid-row: 1/3;\n  background: #061d53;\n  color: #fff;\n  padding: 1.25rem .7rem;\n  display: grid;\n  align-content: start;\n  gap: .2rem;\n}\n.suite-sidebar[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 1rem;\n  padding: .25rem .6rem;\n}\n.suite-sidebar[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #aabbdc;\n  font-size: .64rem;\n  padding: 0 .6rem;\n}\n.suite-sidebar[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  margin: 1.2rem .35rem 1rem;\n  border: 0;\n  border-radius: 6px;\n  background: #2563eb;\n  color: #fff;\n  min-height: 30px;\n  font-size: .72rem;\n  font-weight: 800;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .2rem;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  padding: .62rem .7rem;\n  border-radius: 4px;\n  color: #aabbdc;\n  text-decoration: none;\n  font-size: .76rem;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a.active[_ngcontent-%COMP%], \n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:hover {\n  background: #173a7c;\n  color: #fff;\n}\n.create-topbar[_ngcontent-%COMP%] {\n  grid-column: 2;\n  height: 58px;\n  margin: 0;\n  padding: .65rem 1.25rem;\n  border-bottom: 1px solid #d9e0ee;\n}\n.create-topbar[_ngcontent-%COMP%]   .breadcrumb[_ngcontent-%COMP%] {\n  display: none;\n}\n.create-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  font-size: 1.4rem;\n}\n.create-panel[_ngcontent-%COMP%] {\n  grid-column: 2;\n  margin: 1.5rem 1.25rem 2rem;\n  border: 0;\n  box-shadow: none;\n  background: transparent;\n  padding: 0;\n  grid-template-columns: minmax(0, 1fr) 274px;\n}\n.create-title[_ngcontent-%COMP%] {\n  display: none;\n}\n.form-grid[_ngcontent-%COMP%] {\n  border: 1px solid #d5ddeb;\n  border-radius: 8px;\n  background: #eef3ff;\n  padding: 1.35rem;\n  grid-template-columns: 1fr 1fr;\n}\n.form-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  font-size: .72rem;\n}\n.form-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n.form-grid[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%], \n.form-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], \n.member-search-input[_ngcontent-%COMP%] {\n  border-radius: 6px;\n  background: #fff;\n  font-size: .78rem;\n  padding: .7rem;\n}\n.form-grid[_ngcontent-%COMP%]::before {\n  content: "\\2637   General Information";\n  grid-column: 1/-1;\n  font-size: .95rem;\n  font-weight: 800;\n}\n.member-zone[_ngcontent-%COMP%], \n.create-side[_ngcontent-%COMP%] {\n  border: 1px solid #d5ddeb;\n  border-radius: 8px;\n  background: #fff;\n  padding: 1rem;\n}\n.member-head[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  font-size: .9rem;\n}\n.member-head[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  font-size: .7rem;\n}\n.member-list[_ngcontent-%COMP%] {\n  max-height: 220px;\n}\n.member-row[_ngcontent-%COMP%] {\n  border-radius: 6px;\n  padding: .45rem;\n}\n.member-avatar[_ngcontent-%COMP%] {\n  width: 30px;\n  height: 30px;\n  font-size: .7rem;\n}\n.create-side[_ngcontent-%COMP%] {\n  background: #eef3ff;\n  text-align: left;\n  gap: .65rem;\n}\n.create-side[_ngcontent-%COMP%]::before {\n  content: "\\2667   Add Initial Members";\n  font-size: .95rem;\n  font-weight: 800;\n}\n.preview-icon[_ngcontent-%COMP%] {\n  width: 54px;\n  height: 54px;\n  margin: 0;\n  border-radius: 8px;\n}\n.create-side[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  font-size: .95rem;\n}\n.create-side[_ngcontent-%COMP%]   p[_ngcontent-%COMP%], \n.settings-list[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n.admin-list[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], \n.preview-pills[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: .68rem;\n}\n.save-btn[_ngcontent-%COMP%] {\n  min-height: 40px;\n  border-radius: 6px;\n  font-size: .75rem;\n}\n@media (max-width: 900px) {\n  .create-shell[_ngcontent-%COMP%] {\n    display: block;\n  }\n  .suite-sidebar[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .create-topbar[_ngcontent-%COMP%], \n   .create-panel[_ngcontent-%COMP%] {\n    grid-column: auto;\n  }\n  .create-panel[_ngcontent-%COMP%] {\n    margin: 1rem;\n    grid-template-columns: 1fr;\n  }\n}\n[_nghost-%COMP%] {\n  display: block !important;\n  min-height: calc(100vh - 92px) !important;\n  background: #eef2fa !important;\n}\n.create-shell[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-columns: 178px minmax(0, 1fr) !important;\n  max-width: none !important;\n  min-height: calc(100vh - 92px) !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  background: #f7f9ff !important;\n}\n.suite-sidebar[_ngcontent-%COMP%] {\n  grid-row: 1/3 !important;\n  background: #061d53 !important;\n  color: #fff !important;\n  padding: 1.25rem .7rem !important;\n}\n.create-topbar[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  height: 58px !important;\n  margin: 0 !important;\n  background: #f7f9ff !important;\n  border-bottom: 1px solid #d9e0ee !important;\n}\n.create-topbar[_ngcontent-%COMP%]   .breadcrumb[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.create-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  font-size: 1.4rem !important;\n  font-weight: 800 !important;\n}\n.create-panel[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  margin: 1.5rem 1.25rem 2rem !important;\n  padding: 0 !important;\n  border: 0 !important;\n  box-shadow: none !important;\n  background: transparent !important;\n  grid-template-columns: minmax(0, 1fr) 274px !important;\n}\n.create-title[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.form-grid[_ngcontent-%COMP%] {\n  border: 1px solid #d5ddeb !important;\n  border-radius: 8px !important;\n  background: #eef3ff !important;\n  padding: 1.35rem !important;\n  grid-template-columns: 1fr 1fr !important;\n}\n.form-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n.form-grid[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%], \n.form-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], \n.member-search-input[_ngcontent-%COMP%] {\n  border: 1px solid #cbd6ea !important;\n  border-radius: 6px !important;\n  background: #fff !important;\n  font-size: .78rem !important;\n}\n.form-grid[_ngcontent-%COMP%]::before {\n  content: "\\2637   General Information" !important;\n  grid-column: 1/-1 !important;\n  font-size: .95rem !important;\n  font-weight: 800 !important;\n}\n.member-zone[_ngcontent-%COMP%], \n.create-side[_ngcontent-%COMP%] {\n  border: 1px solid #d5ddeb !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  padding: 1rem !important;\n}\n.create-side[_ngcontent-%COMP%] {\n  background: #eef3ff !important;\n  text-align: left !important;\n}\n.create-side[_ngcontent-%COMP%]::before {\n  content: "\\2667   Add Initial Members" !important;\n  font-size: .95rem !important;\n  font-weight: 800 !important;\n}\n.preview-icon[_ngcontent-%COMP%] {\n  width: 54px !important;\n  height: 54px !important;\n  margin: 0 !important;\n  border-radius: 8px !important;\n}\n.save-btn[_ngcontent-%COMP%] {\n  min-height: 40px !important;\n  border-radius: 6px !important;\n}\n@media (max-width: 900px) {\n  .create-shell[_ngcontent-%COMP%] {\n    display: block !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .create-topbar[_ngcontent-%COMP%], \n   .create-panel[_ngcontent-%COMP%] {\n    grid-column: auto !important;\n  }\n  .create-panel[_ngcontent-%COMP%] {\n    margin: 1rem !important;\n    grid-template-columns: 1fr !important;\n  }\n}\n[_nghost-%COMP%] {\n  display: block !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  margin: 0 !important;\n  background: #f4f7fb !important;\n  color: #07111f !important;\n  font-family:\n    Inter,\n    ui-sans-serif,\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    sans-serif !important;\n}\n.create-shell[_ngcontent-%COMP%] {\n  --%NS%blue:#075ec8;\n  --%NS%blue-2:#2f75ed;\n  --%NS%line:#aeb7c5;\n  display: grid !important;\n  grid-template-columns: clamp(175px, 18.5vw, 245px) minmax(0, 1fr) !important;\n  grid-template-rows: 66px minmax(0, 1fr) !important;\n  max-width: none !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  background:\n    linear-gradient(\n      135deg,\n      #f7faff 0%,\n      #f9fbfe 55%,\n      #eef6ff 100%) !important;\n  overflow: hidden !important;\n}\n.suite-sidebar[_ngcontent-%COMP%] {\n  grid-row: 1/3 !important;\n  background: #061f57 !important;\n  color: #fff !important;\n  border-right: 1px solid #061f57 !important;\n  padding: 28px !important;\n  display: flex !important;\n  flex-direction: column !important;\n  gap: 0 !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 22px !important;\n  line-height: 1 !important;\n  padding: 0 !important;\n  color: #fff !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  margin: 6px 0 38px !important;\n  padding: 0 !important;\n  color: #d7e4ff !important;\n  font-size: 11px !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  order: 5 !important;\n  margin-top: auto !important;\n  margin-bottom: 0 !important;\n  border: 0 !important;\n  border-radius: 7px !important;\n  background: var(--%NS%blue-2) !important;\n  color: #fff !important;\n  min-height: 48px !important;\n  font-weight: 800 !important;\n  box-shadow: none !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 8px !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  min-height: 42px !important;\n  border-radius: 8px !important;\n  color: rgba(255, 255, 255, .72) !important;\n  text-decoration: none !important;\n  padding: 0 14px !important;\n  display: flex !important;\n  align-items: center !important;\n  font-size: 15px !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a.active[_ngcontent-%COMP%], \n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:hover {\n  background: rgba(255, 255, 255, .13) !important;\n  color: #fff !important;\n}\n.create-topbar[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  height: 66px !important;\n  margin: 0 !important;\n  padding: 0 28px 0 42px !important;\n  border-bottom: 1px solid var(--%NS%line) !important;\n  background: rgba(255, 255, 255, .72) !important;\n  display: flex !important;\n  align-items: center !important;\n}\n.create-topbar[_ngcontent-%COMP%]   .breadcrumb[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.create-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  font-size: 23px !important;\n  font-weight: 800 !important;\n  color: #07111f !important;\n}\n.create-topbar[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]:last-child {\n  display: none !important;\n}\n.cancel-top[_ngcontent-%COMP%] {\n  margin-left: auto !important;\n  min-height: 42px !important;\n  border: 1px solid var(--%NS%line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  padding: 0 18px !important;\n  font-weight: 800 !important;\n  box-shadow: none !important;\n}\n.create-panel[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  margin: 0 !important;\n  padding: 42px 36px 40px !important;\n  border: 0 !important;\n  border-radius: 0 !important;\n  box-shadow: none !important;\n  background: transparent !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 620px) minmax(300px, 440px) !important;\n  gap: 26px !important;\n  overflow: auto !important;\n}\n.create-main[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 24px !important;\n  align-content: start !important;\n}\n.create-title[_ngcontent-%COMP%] {\n  display: block !important;\n  margin-bottom: 10px !important;\n}\n.create-title[_ngcontent-%COMP%]   .group-photo[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.create-title[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0 0 14px !important;\n  font-size: 40px !important;\n  line-height: 1 !important;\n  font-weight: 900 !important;\n  color: #07111f !important;\n}\n.create-title[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  color: #35435a !important;\n  font-size: 16px !important;\n  max-width: 610px !important;\n}\n.form-grid[_ngcontent-%COMP%], \n.member-zone[_ngcontent-%COMP%], \n.create-side[_ngcontent-%COMP%] {\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #f0f5ff !important;\n  box-shadow: none !important;\n}\n.form-grid[_ngcontent-%COMP%] {\n  padding: 32px 34px 36px !important;\n  grid-template-columns: 1fr 1fr !important;\n  gap: 18px !important;\n}\n.form-grid[_ngcontent-%COMP%]::before {\n  content: "\\25b0  General Information" !important;\n  grid-column: 1/-1 !important;\n  font-size: 24px !important;\n  font-weight: 900 !important;\n  color: #07111f !important;\n}\n.form-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  font-size: 16px !important;\n  color: #22324b !important;\n  font-weight: 700 !important;\n  gap: 10px !important;\n}\n.form-grid[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: 16px !important;\n}\n.form-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], \n.form-grid[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%], \n.form-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], \n.member-search-input[_ngcontent-%COMP%] {\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  outline-color: var(--%NS%blue) !important;\n  padding: 16px 18px !important;\n  font-size: 15px !important;\n}\n.form-grid[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%] {\n  min-height: 142px !important;\n}\n.member-zone[_ngcontent-%COMP%] {\n  padding: 28px 34px !important;\n  background: #fff !important;\n}\n.member-zone[_ngcontent-%COMP%]:before {\n  content: "\\2659  Add Initial Members";\n  font-size: 24px;\n  font-weight: 900;\n  color: #07111f;\n}\n.member-head[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  font-size: 18px !important;\n}\n.member-head[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  font-size: 13px !important;\n  color: #536177 !important;\n}\n.member-row[_ngcontent-%COMP%] {\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  padding: 12px !important;\n}\n.member-row.selected[_ngcontent-%COMP%] {\n  border-color: var(--%NS%blue) !important;\n  background: #eef5ff !important;\n}\n.member-avatar[_ngcontent-%COMP%] {\n  width: 34px !important;\n  height: 34px !important;\n  background: #dcecff !important;\n  color: #075ec8 !important;\n}\n.create-side[_ngcontent-%COMP%] {\n  padding: 32px 28px !important;\n  background: #f0f5ff !important;\n  text-align: left !important;\n  align-content: start !important;\n  gap: 16px !important;\n}\n.create-side[_ngcontent-%COMP%]::before {\n  content: "\\2659  Add Initial Members";\n  font-size: 24px;\n  font-weight: 900;\n  color: #07111f;\n}\n.preview-icon[_ngcontent-%COMP%] {\n  width: 62px !important;\n  height: 62px !important;\n  margin: 0 !important;\n  border-radius: 14px !important;\n}\n.create-side[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  font-size: 22px !important;\n  margin: 0 !important;\n}\n.create-side[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  font-size: 14px !important;\n  color: #536177 !important;\n}\n.preview-pills[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  background: #e5ecff !important;\n  color: #273f9c !important;\n}\n.save-btn[_ngcontent-%COMP%] {\n  min-height: 64px !important;\n  border: 0 !important;\n  border-radius: 8px !important;\n  background: var(--%NS%blue) !important;\n  color: #fff !important;\n  box-shadow: 0 3px 8px rgba(7, 94, 200, .22) !important;\n  font-size: 16px !important;\n}\n.cancel-btn[_ngcontent-%COMP%] {\n  min-height: 64px !important;\n  border: 1px solid var(--%NS%line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  box-shadow: none !important;\n}\n.create-panel[_ngcontent-%COMP%] {\n  grid-template-columns: minmax(0, 1.4fr) minmax(300px, 1fr) !important;\n  grid-template-rows: auto auto auto !important;\n  align-content: start !important;\n}\n.create-main[_ngcontent-%COMP%], \n.create-side[_ngcontent-%COMP%] {\n  display: contents !important;\n}\n.create-title[_ngcontent-%COMP%] {\n  grid-column: 1/-1 !important;\n}\n.form-grid[_ngcontent-%COMP%] {\n  grid-column: 1 !important;\n  grid-row: 2 !important;\n}\n.form-grid[_ngcontent-%COMP%]   label[_ngcontent-%COMP%]:nth-of-type(2) {\n  display: none !important;\n}\n.member-zone[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  grid-row: 2 !important;\n  align-self: stretch !important;\n}\n.create-side[_ngcontent-%COMP%]    > .preview-icon[_ngcontent-%COMP%], \n.create-side[_ngcontent-%COMP%]    > h2[_ngcontent-%COMP%], \n.create-side[_ngcontent-%COMP%]    > p[_ngcontent-%COMP%], \n.preview-pills[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.settings-list[_ngcontent-%COMP%] {\n  grid-column: 1 !important;\n  grid-row: 3 !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #f0f5ff !important;\n  padding: 28px 34px !important;\n}\n.settings-list[_ngcontent-%COMP%]:before {\n  content: "Privacy Settings";\n  font-size: 24px;\n  font-weight: 900;\n  color: #07111f;\n}\n.privacy-options[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-columns: 1fr 1fr !important;\n  gap: 14px !important;\n}\n.privacy-options[_ngcontent-%COMP%]    > label[_ngcontent-%COMP%] {\n  min-height: 92px !important;\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 9px !important;\n  background: #fff !important;\n  padding: 16px !important;\n  display: grid !important;\n  grid-template-columns: auto 1fr !important;\n  align-items: start !important;\n}\n.privacy-options[_ngcontent-%COMP%]    > label.selected[_ngcontent-%COMP%] {\n  border: 2px solid var(--%NS%blue) !important;\n  background: #eaf2ff !important;\n}\n.privacy-options[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n.privacy-options[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block !important;\n}\n.privacy-options[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 15px !important;\n  color: #07111f !important;\n}\n.privacy-options[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  margin-top: 5px !important;\n  font-size: 11px !important;\n  line-height: 1.35 !important;\n  color: #526078 !important;\n}\n.settings-list[_ngcontent-%COMP%]    > label[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.admin-list[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  grid-row: 3 !important;\n  margin-bottom: 132px !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  padding: 18px !important;\n}\n.save-btn[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  grid-row: 3 !important;\n  align-self: end !important;\n  width: 66% !important;\n  justify-self: start !important;\n}\n.cancel-btn[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  grid-row: 3 !important;\n  align-self: end !important;\n  width: 30% !important;\n  justify-self: end !important;\n}\n.create-side[_ngcontent-%COMP%]    > .error-msg[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  grid-row: 3 !important;\n  align-self: center !important;\n}\n@media (max-width: 980px) {\n  .create-shell[_ngcontent-%COMP%] {\n    grid-template-columns: 86px minmax(0, 1fr) !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%] {\n    padding: 18px 10px !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n   .suite-sidebar[_ngcontent-%COMP%]   small[_ngcontent-%COMP%], \n   .suite-sidebar[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n    justify-content: center !important;\n    font-size: 0 !important;\n  }\n  .create-panel[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n    padding: 28px 18px !important;\n  }\n  .create-title[_ngcontent-%COMP%], \n   .form-grid[_ngcontent-%COMP%], \n   .member-zone[_ngcontent-%COMP%], \n   .settings-list[_ngcontent-%COMP%], \n   .admin-list[_ngcontent-%COMP%], \n   .save-btn[_ngcontent-%COMP%], \n   .cancel-btn[_ngcontent-%COMP%], \n   .create-side[_ngcontent-%COMP%]    > .error-msg[_ngcontent-%COMP%] {\n    grid-column: 1 !important;\n    grid-row: auto !important;\n  }\n  .form-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n  .admin-list[_ngcontent-%COMP%] {\n    margin: 0 !important;\n  }\n  .save-btn[_ngcontent-%COMP%], \n   .cancel-btn[_ngcontent-%COMP%] {\n    width: 100% !important;\n  }\n}\n@media (max-width: 640px) {\n  [_nghost-%COMP%] {\n    margin: 0 !important;\n  }\n  .create-shell[_ngcontent-%COMP%] {\n    display: block !important;\n    overflow: auto !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .create-topbar[_ngcontent-%COMP%] {\n    padding: 0 14px !important;\n  }\n  .create-panel[_ngcontent-%COMP%] {\n    padding: 24px 14px !important;\n  }\n  .privacy-options[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n}\n.create-shell[_ngcontent-%COMP%] {\n  grid-template-rows: 104px minmax(0, 1fr) !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%] {\n  margin-top: 0 !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  gap: 12px !important;\n  font-weight: 700 !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  width: 20px !important;\n  text-align: center !important;\n  color: inherit !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a.active[_ngcontent-%COMP%] {\n  background: #29477e !important;\n  color: #fff !important;\n}\n.suite-sidebar[_ngcontent-%COMP%] {\n  position: sticky !important;\n  top: 0 !important;\n  height: 100% !important;\n  max-height: 100% !important;\n}\n.sidebar-user-title[_ngcontent-%COMP%] {\n  display: block !important;\n  margin: 7px 0 46px !important;\n  padding: 0 !important;\n  color: #fff !important;\n  font-size: 22px !important;\n  line-height: 1.2 !important;\n  font-weight: 900 !important;\n  overflow-wrap: anywhere !important;\n}\n.create-topbar[_ngcontent-%COMP%] {\n  height: 104px !important;\n  padding: 0 36px 0 46px !important;\n}\n.create-topbar[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 5px !important;\n}\n.create-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  font-size: 30px !important;\n  line-height: 1.1 !important;\n}\n.create-topbar[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]:last-child {\n  display: block !important;\n  margin: 0 !important;\n  color: #45536a !important;\n  font-size: 14px !important;\n}\n.cancel-top[_ngcontent-%COMP%] {\n  min-width: 112px !important;\n  height: 48px !important;\n}\n.create-title[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.create-panel[_ngcontent-%COMP%] {\n  grid-template-rows: auto auto !important;\n  padding-top: 34px !important;\n}\n.form-grid[_ngcontent-%COMP%], \n.member-zone[_ngcontent-%COMP%] {\n  grid-row: 1 !important;\n}\n.settings-list[_ngcontent-%COMP%], \n.admin-list[_ngcontent-%COMP%], \n.save-btn[_ngcontent-%COMP%], \n.cancel-btn[_ngcontent-%COMP%], \n.create-side[_ngcontent-%COMP%]    > .error-msg[_ngcontent-%COMP%] {\n  grid-row: 2 !important;\n}\n.member-zone[_ngcontent-%COMP%]:before {\n  content: "Add Initial Member" !important;\n}\n.create-side[_ngcontent-%COMP%]::before {\n  display: none !important;\n  content: none !important;\n}\n.member-head[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.member-head[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  padding: 0 !important;\n  border-radius: 0 !important;\n  background: transparent !important;\n  color: #15803d !important;\n  font-size: 14px !important;\n  font-weight: 900 !important;\n}\n.member-row.selected[_ngcontent-%COMP%] {\n  border: 2px solid #20a35a !important;\n  background: #edfff4 !important;\n}\n.member-row.selected[_ngcontent-%COMP%]   .member-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #15803d !important;\n}\n.privacy-options[_ngcontent-%COMP%]    > label.selected[_ngcontent-%COMP%] {\n  border: 2px solid #20a35a !important;\n  background: #edfff4 !important;\n}\n.privacy-options[_ngcontent-%COMP%]    > label.selected[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #15803d !important;\n}\n@media (max-width: 980px) {\n  .create-shell[_ngcontent-%COMP%] {\n    grid-template-rows: 90px minmax(0, 1fr) !important;\n  }\n  .create-topbar[_ngcontent-%COMP%] {\n    height: 90px !important;\n  }\n  .create-title[_ngcontent-%COMP%], \n   .form-grid[_ngcontent-%COMP%], \n   .member-zone[_ngcontent-%COMP%], \n   .settings-list[_ngcontent-%COMP%], \n   .admin-list[_ngcontent-%COMP%], \n   .save-btn[_ngcontent-%COMP%], \n   .cancel-btn[_ngcontent-%COMP%], \n   .create-side[_ngcontent-%COMP%]    > .error-msg[_ngcontent-%COMP%] {\n    grid-row: auto !important;\n  }\n}\n[_nghost-%COMP%] {\n  height: calc(100vh - 8.5rem) !important;\n  min-height: 680px !important;\n}\n.create-shell[_ngcontent-%COMP%] {\n  height: 100% !important;\n  min-height: 680px !important;\n}\n@media (max-width: 640px) {\n  [_nghost-%COMP%] {\n    height: auto !important;\n    min-height: 100vh !important;\n  }\n  .create-shell[_ngcontent-%COMP%] {\n    min-height: 100vh !important;\n  }\n}\n.required-star[_ngcontent-%COMP%] {\n  color: #dc2626 !important;\n  font-size: 1em !important;\n  font-weight: 900 !important;\n}\n.picture-zone[_ngcontent-%COMP%] {\n  display: flex !important;\n  flex-direction: column !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 16px !important;\n  text-align: center !important;\n  padding: 30px !important;\n}\n.picture-zone[_ngcontent-%COMP%]:before {\n  display: none !important;\n  content: none !important;\n}\n.picture-heading[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  font-size: 24px !important;\n  font-weight: 900 !important;\n  color: #07111f !important;\n}\n.picture-heading[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 7px 0 0 !important;\n  color: #536177 !important;\n  font-size: 14px !important;\n}\n.picture-preview[_ngcontent-%COMP%] {\n  width: 132px !important;\n  height: 132px !important;\n  border: 5px solid #fff !important;\n  border-radius: 22px !important;\n  box-shadow: 0 8px 24px rgba(15, 23, 42, .16) !important;\n  color: #fff !important;\n  font-size: 34px !important;\n  font-weight: 900 !important;\n  overflow: hidden !important;\n  cursor: pointer !important;\n}\n.picture-preview[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  width: 100% !important;\n  height: 100% !important;\n  object-fit: cover !important;\n  border-radius: 16px !important;\n}\n.picture-actions[_ngcontent-%COMP%] {\n  display: flex !important;\n  justify-content: center !important;\n  gap: 9px !important;\n  flex-wrap: wrap !important;\n}\n.picture-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  min-height: 38px !important;\n  border-radius: 7px !important;\n  padding: 0 13px !important;\n  font-weight: 800 !important;\n  cursor: pointer !important;\n}\n.upload-picture[_ngcontent-%COMP%] {\n  border: 0 !important;\n  background: var(--%NS%blue) !important;\n  color: #fff !important;\n}\n.remove-picture[_ngcontent-%COMP%] {\n  border: 1px solid #dc2626 !important;\n  background: #fff !important;\n  color: #dc2626 !important;\n}\n.color-picture[_ngcontent-%COMP%] {\n  border: 1px solid #aeb7c5 !important;\n  background: #fff !important;\n  color: #24334a !important;\n}\n.picture-zone[_ngcontent-%COMP%]    > small[_ngcontent-%COMP%] {\n  color: #64748b !important;\n  font-size: 12px !important;\n}\n.settings-list[_ngcontent-%COMP%] {\n  grid-column: 1/-1 !important;\n  grid-row: 2 !important;\n  display: grid !important;\n  grid-template-columns: 1fr 1fr 1fr !important;\n  gap: 14px !important;\n}\n.settings-list[_ngcontent-%COMP%]:before {\n  display: none !important;\n  content: none !important;\n}\n.settings-list[_ngcontent-%COMP%]    > h3[_ngcontent-%COMP%], \n.settings-list[_ngcontent-%COMP%]    > .settings-help[_ngcontent-%COMP%], \n.settings-list[_ngcontent-%COMP%]    > h4[_ngcontent-%COMP%], \n.privacy-options[_ngcontent-%COMP%] {\n  grid-column: 1/-1 !important;\n}\n.settings-list[_ngcontent-%COMP%]    > h3[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  font-size: 24px !important;\n  color: #07111f !important;\n}\n.settings-list[_ngcontent-%COMP%]    > .settings-help[_ngcontent-%COMP%] {\n  margin: -7px 0 2px !important;\n  color: #536177 !important;\n  font-size: 14px !important;\n}\n.settings-list[_ngcontent-%COMP%]    > h4[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  font-size: 16px !important;\n}\n.settings-list[_ngcontent-%COMP%]    > label[_ngcontent-%COMP%] {\n  display: flex !important;\n  min-height: 58px !important;\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  padding: 14px !important;\n  font-size: 14px !important;\n  font-weight: 700 !important;\n  align-items: center !important;\n}\n.admin-list[_ngcontent-%COMP%] {\n  display: none !important;\n}\n.save-btn[_ngcontent-%COMP%], \n.cancel-btn[_ngcontent-%COMP%], \n.create-side[_ngcontent-%COMP%]    > .error-msg[_ngcontent-%COMP%] {\n  grid-row: 3 !important;\n}\n.save-btn[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n}\n.cancel-btn[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n}\n@media (max-width: 980px) {\n  .settings-list[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n  .settings-list[_ngcontent-%COMP%], \n   .save-btn[_ngcontent-%COMP%], \n   .cancel-btn[_ngcontent-%COMP%], \n   .create-side[_ngcontent-%COMP%]    > .error-msg[_ngcontent-%COMP%] {\n    grid-column: 1 !important;\n    grid-row: auto !important;\n  }\n}\n.create-shell[_ngcontent-%COMP%] {\n  position: relative !important;\n}\n.create-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n  grid-template-columns: 72px minmax(0, 1fr) !important;\n}\n.workspace-sidebar-toggle[_ngcontent-%COMP%] {\n  position: absolute !important;\n  left: 225px !important;\n  top: 18px !important;\n  z-index: 40 !important;\n  width: 42px !important;\n  height: 42px !important;\n  border: 1px solid #fff !important;\n  border-radius: 9px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  padding: 0 !important;\n  box-shadow: 0 6px 18px rgba(15, 23, 42, .24) !important;\n  cursor: pointer !important;\n}\n.workspace-sidebar-toggle[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  width: 100% !important;\n  height: 100% !important;\n  color: inherit !important;\n  font-size: 25px !important;\n  font-weight: 900 !important;\n  line-height: 1 !important;\n  padding-bottom: 3px !important;\n}\n.sidebar-collapsed[_ngcontent-%COMP%]   .workspace-sidebar-toggle[_ngcontent-%COMP%] {\n  left: 36px !important;\n  transform: translateX(-50%) !important;\n}\n.sidebar-collapsed[_ngcontent-%COMP%]   .workspace-sidebar-toggle[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: 19px !important;\n  padding: 0 !important;\n}\n.suite-sidebar.collapsed[_ngcontent-%COMP%] {\n  padding: 18px 10px !important;\n  overflow: hidden !important;\n}\n.suite-sidebar.collapsed[_ngcontent-%COMP%]   .sidebar-user-title[_ngcontent-%COMP%] {\n  visibility: hidden !important;\n}\n.suite-sidebar.collapsed[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%] {\n  margin-top: 64px !important;\n  justify-items: center !important;\n  gap: 12px !important;\n}\n.suite-sidebar.collapsed[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  width: 48px !important;\n  min-width: 48px !important;\n  height: 48px !important;\n  min-height: 48px !important;\n  padding: 0 !important;\n  justify-content: center !important;\n  gap: 0 !important;\n  font-size: 0 !important;\n}\n.suite-sidebar.collapsed[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  width: 48px !important;\n  height: 48px !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  color: #fff !important;\n  font-size: 19px !important;\n}\n@media (max-width: 640px) {\n  .workspace-sidebar-toggle[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n}\n.create-shell[_ngcontent-%COMP%], \n.create-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n  grid-template-rows: 54px 104px minmax(0, 1fr) !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%] {\n  grid-column: 1/-1 !important;\n  grid-row: 1 !important;\n  height: 54px !important;\n  min-width: 0 !important;\n  padding: 0 22px !important;\n  border-bottom: 1px solid #d4dce9 !important;\n  background: #fff !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 9px !important;\n  color: #172033 !important;\n  font-size: 16px !important;\n  z-index: 41 !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #172033 !important;\n  text-decoration: none !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:hover {\n  text-decoration: underline !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]    > strong[_ngcontent-%COMP%] {\n  color: #e60000 !important;\n  font-weight: 500 !important;\n}\n.create-shell[_ngcontent-%COMP%]   .group-workspace-breadcrumb[_ngcontent-%COMP%]   .workspace-sidebar-toggle[_ngcontent-%COMP%] {\n  position: static !important;\n  left: auto !important;\n  top: auto !important;\n  transform: none !important;\n  z-index: auto !important;\n  width: 38px !important;\n  height: 38px !important;\n  min-width: 38px !important;\n  min-height: 38px !important;\n  margin: 0 10px 0 0 !important;\n  border: 1px solid #c7d0df !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  box-shadow: 0 3px 10px rgba(15, 23, 42, .10) !important;\n  display: flex !important;\n}\n.create-shell[_ngcontent-%COMP%]   .group-workspace-breadcrumb[_ngcontent-%COMP%]   .workspace-sidebar-toggle[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: 21px !important;\n  padding: 0 !important;\n}\n.suite-sidebar[_ngcontent-%COMP%] {\n  grid-row: 2/4 !important;\n}\n.create-topbar[_ngcontent-%COMP%] {\n  grid-row: 2 !important;\n}\n.create-panel[_ngcontent-%COMP%] {\n  grid-row: 3 !important;\n}\n@media (max-width: 640px) {\n  .create-shell[_ngcontent-%COMP%], \n   .create-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n    display: grid !important;\n    grid-template-columns: 1fr !important;\n    grid-template-rows: 54px auto minmax(0, 1fr) !important;\n  }\n  .group-workspace-breadcrumb[_ngcontent-%COMP%] {\n    padding: 0 14px !important;\n  }\n  .create-shell[_ngcontent-%COMP%]   .group-workspace-breadcrumb[_ngcontent-%COMP%]   .workspace-sidebar-toggle[_ngcontent-%COMP%] {\n    display: flex !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .create-topbar[_ngcontent-%COMP%] {\n    grid-column: 1 !important;\n    grid-row: 2 !important;\n  }\n  .create-panel[_ngcontent-%COMP%] {\n    grid-column: 1 !important;\n    grid-row: 3 !important;\n  }\n}\n/*# sourceMappingURL=account-group-create.page.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountGroupCreatePageComponent, [{
    type: Component,
    args: [{ selector: "app-account-group-create-page", standalone: true, imports: [FormsModule, RouterLink], template: `
    <section class="create-shell" [class.sidebar-collapsed]="sidebarCollapsed">
      <nav class="group-workspace-breadcrumb" aria-label="Breadcrumb">
        <button type="button" class="workspace-sidebar-toggle" [attr.aria-label]="sidebarCollapsed ? 'Open group menu' : 'Hide group menu'" (click)="toggleSidebar()">
          <span aria-hidden="true">{{ sidebarCollapsed ? '\u2630' : '\u2039' }}</span>
        </button>
        <a routerLink="/account">Account</a>
        <span aria-hidden="true">/</span>
        <strong>Create Group</strong>
      </nav>
      <aside class="suite-sidebar" [class.collapsed]="sidebarCollapsed">
        <strong class="sidebar-user-title">{{ userGroupTitle() }}</strong>
        <nav>
          @if (groups.length === 0) {
            <a class="active" routerLink="/account/groups/create"><span aria-hidden="true">&#10010;</span>Create New Group</a>
          } @else {
            <a routerLink="/account/groups"><span aria-hidden="true">&#128101;</span>All Groups</a>
          }
          <a routerLink="/account/groups" [queryParams]="{ view: 'invites' }"><span aria-hidden="true">&#9993;</span>Group Invited</a>
        </nav>
      </aside>
      <header class="create-topbar">
        <div>
          <p class="breadcrumb"><a routerLink="/account">Account</a><span>/</span><a routerLink="/account/groups">Groups</a><span>/</span><span>Create</span></p>
          <h1>Create Group</h1>
          <p>Configure the group profile, privacy, and settings.</p>
        </div>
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
              <h2>Create Group</h2>
              <p>Configure the group profile, privacy, and settings.</p>
              @if (groupPhotoDataUrl) {
                <button type="button" class="photo-remove" (click)="clearGroupPhoto(groupPhotoInput)">Remove photo</button>
              }
            </div>
          </div>

          <div class="form-grid">
            <label>
              <span>Group name <b class="required-star" aria-label="required">*</b></span>
              <input type="text" name="groupName" placeholder="e.g., Engineering Team" [(ngModel)]="newGroupName" required />
            </label>
            <label>
              <span>Privacy</span>
              <select name="privacy" [(ngModel)]="privacy">
                <option value="closed">Closed - invite only</option>
                <option value="open">Open - visible to employees</option>
                <option value="channel">Channel - admins publish</option>
                <option value="broadcast">Broadcast - announcements only</option>
                <option value="community">Community - organize related channels</option>
              </select>
            </label>
            <label class="wide">
              <span>About</span>
              <textarea name="groupAbout" rows="3" placeholder="What this group is for" [(ngModel)]="newGroupAbout"></textarea>
            </label>
          </div>

          <section class="member-zone picture-zone">
            <div class="picture-heading">
              <h3>Group Picture</h3>
              <p>Add a picture so your group is easy to recognize.</p>
            </div>
            <input #pictureInput type="file" accept="image/*" hidden (change)="onGroupPhotoSelected($event)" />
            <button type="button" class="picture-preview" [style.background]="groupColor" (click)="pictureInput.click()" aria-label="Choose group picture">
              @if (groupPhotoDataUrl) {
                <img [src]="groupPhotoDataUrl" alt="Selected group picture" />
              } @else {
                <span>{{ groupInitials }}</span>
              }
            </button>
            <div class="picture-actions">
              <button type="button" class="upload-picture" (click)="pictureInput.click()">{{ groupPhotoDataUrl ? 'Change Picture' : 'Upload Picture' }}</button>
              @if (groupPhotoDataUrl) {
                <button type="button" class="remove-picture" (click)="clearGroupPhoto(pictureInput)">Remove</button>
              }
              <button type="button" class="color-picture" (click)="cycleGroupColor()">Change background color</button>
            </div>
            <small>JPG, PNG or WebP. Maximum file size: 2 MB.</small>
          </section>
        </div>

        <aside class="create-side">
          <div class="preview-icon" [style.background]="groupColor">
            @if (groupPhotoDataUrl) {
              <img [src]="groupPhotoDataUrl" alt="" />
            } @else {
              {{ groupInitials }}
            }
          </div>
          <h2>{{ newGroupName.trim() || 'New Group' }}</h2>
          <p>{{ newGroupAbout.trim() || 'Add an about message so members know why this group exists.' }}</p>
          <div class="preview-pills">
            <span>{{ selectedMemberIds.size }} members</span>
            <span>{{ selectedAdminIds.size || 1 }} admins</span>
          </div>

          <div class="settings-list">
            <h3>Group Settings</h3>
            <p class="settings-help">Choose who can find the group and how members can participate.</p>
            <h4>Privacy <b class="required-star" aria-label="required">*</b></h4>
            <div class="privacy-options" role="radiogroup" aria-label="Group privacy">
              <label [class.selected]="privacy === 'open'"><input type="radio" name="privacyCard" value="open" [(ngModel)]="privacy" /><span><strong>Public Group</strong><small>Anyone in the enterprise can search for and join this group.</small></span></label>
              <label [class.selected]="privacy === 'closed'"><input type="radio" name="privacyCard" value="closed" [(ngModel)]="privacy" /><span><strong>Private Group</strong><small>Only invited members can access content and see activity.</small></span></label>
              <label [class.selected]="privacy === 'channel'"><input type="radio" name="privacyCard" value="channel" [(ngModel)]="privacy" /><span><strong>Channel</strong><small>Admins publish topic-based updates and members follow them.</small></span></label>
              <label [class.selected]="privacy === 'broadcast'"><input type="radio" name="privacyCard" value="broadcast" [(ngModel)]="privacy" /><span><strong>Broadcast</strong><small>Admins send one-way announcements to all members.</small></span></label>
              <label [class.selected]="privacy === 'community'"><input type="radio" name="privacyCard" value="community" [(ngModel)]="privacy" /><span><strong>Community</strong><small>Organize related groups, channels, and announcements in one place.</small></span></label>
            </div>
            @if ((privacy === 'channel' || privacy === 'broadcast') && communities.length) { <label class="community-field"><span>Parent community</span><select name="parentCommunity" [(ngModel)]="parentCommunityId"><option [ngValue]="undefined">No community</option>@for (community of communities; track community.groupId) { <option [ngValue]="community.groupId">{{ community.name }}</option> }</select></label> }
            <label><input type="checkbox" name="requireAdminApproval" [(ngModel)]="requireAdminApproval" /> Admin approval</label>
            <label><input type="checkbox" name="muteByDefault" [(ngModel)]="muteByDefault" /> Mute by default</label>
          </div>

          @if (selectedMembers.length > 0) {
            <div class="admin-list">
              <h3>Group Admins</h3>
              @for (emp of selectedMembers; track emp.empId) {
                <label>
                  <input type="checkbox" [checked]="isGroupAdmin(emp.empId)" (change)="toggleAdmin(emp.empId)" />
                  {{ emp.firstName }} {{ emp.lastName ?? '' }}
                </label>
              }
            </div>
          }

          @if (error) {
            <p class="error-msg">{{ error }}</p>
          }

          <button type="submit" class="save-btn" [disabled]="savingGroup || !newGroupName.trim()">
            {{ savingGroup ? 'Creating...' : 'Create Group' }}
          </button>
          <button type="button" class="cancel-btn" (click)="cancel()">Cancel</button>
        </aside>
      </form>
    </section>
  `, styles: ['/* angular:styles/component:css;d6da6ac3ba5c3bded617a9cae929538cb96772c0c401c0a2d91cfa2272d38741;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-group-create.page.ts */\n:host {\n  display: block;\n  background: #fbfaf9;\n  color: #0f172a;\n  min-height: calc(100vh - 92px);\n  margin: -1.5rem;\n}\n.create-shell {\n  max-width: 1360px;\n  margin: 0 auto;\n  padding: 2rem 1.5rem 3rem;\n}\n.create-topbar {\n  display: flex;\n  justify-content: space-between;\n  gap: 1rem;\n  align-items: flex-start;\n  border-bottom: 1px solid #cbd5e1;\n  padding-bottom: 1.4rem;\n  margin-bottom: 1.5rem;\n}\n.breadcrumb {\n  margin: 0 0 .55rem;\n  color: #334155;\n  font-size: 1rem;\n}\n.breadcrumb a {\n  color: inherit;\n  text-decoration: none;\n}\n.breadcrumb span {\n  margin-left: .4rem;\n}\n.breadcrumb span:last-child {\n  color: #e30000;\n}\nh1 {\n  margin: 0 0 .35rem;\n  font-size: 2rem;\n  font-weight: 600;\n  letter-spacing: 0;\n}\n.create-topbar p:last-child {\n  margin: 0;\n  color: #334155;\n}\n.cancel-top,\n.cancel-btn {\n  border: 1px solid #0f49b8;\n  border-radius: .55rem;\n  background: #fff;\n  color: #0f49b8;\n  min-height: 44px;\n  padding: 0 1.1rem;\n  font-weight: 800;\n  cursor: pointer;\n}\n.create-panel {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) 330px;\n  gap: 1rem;\n  border: 1px solid #c3cee0;\n  border-radius: .75rem;\n  background: #fff;\n  padding: 1rem;\n  box-shadow: 0 16px 30px rgba(15, 23, 42, .08);\n}\n.create-main {\n  display: grid;\n  gap: 1rem;\n}\n.create-title {\n  display: flex;\n  align-items: center;\n  gap: .85rem;\n}\n.create-title h2,\n.create-side h2,\n.member-head h3,\n.admin-list h3 {\n  margin: 0;\n}\n.create-title p,\n.member-head p,\n.create-side p {\n  margin: .15rem 0 0;\n  color: #64748b;\n}\n.group-photo {\n  width: 64px;\n  height: 64px;\n  border: 0;\n  border-radius: .7rem;\n  color: #fff;\n  display: grid;\n  place-items: center;\n  font-size: 1.2rem;\n  font-weight: 900;\n  cursor: pointer;\n  overflow: hidden;\n}\n.group-photo img,\n.preview-icon img {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n  border-radius: inherit;\n}\n.photo-remove {\n  margin-top: .35rem;\n  border: 0;\n  background: transparent;\n  color: #ea580c;\n  font-weight: 800;\n  padding: 0;\n  cursor: pointer;\n}\n.form-grid {\n  display: grid;\n  grid-template-columns: 1fr 260px;\n  gap: .85rem;\n}\n.form-grid label {\n  display: grid;\n  gap: .35rem;\n  font-weight: 800;\n}\n.form-grid label.wide {\n  grid-column: 1/-1;\n}\n.form-grid span {\n  font-size: .85rem;\n}\n.form-grid input,\n.form-grid textarea,\n.form-grid select,\n.member-search-input {\n  width: 100%;\n  border: 1px solid #bfd0e8;\n  border-radius: .55rem;\n  background: #fff;\n  outline: 0;\n  padding: .78rem .85rem;\n  font-size: 1rem;\n  resize: vertical;\n}\n.member-zone {\n  display: grid;\n  gap: .75rem;\n}\n.member-head {\n  display: flex;\n  justify-content: space-between;\n  gap: .8rem;\n}\n.member-head > span,\n.role-pill {\n  border-radius: 999px;\n  background: #dcfce7;\n  color: #166534;\n  padding: .25rem .55rem;\n  font-weight: 800;\n  font-size: .82rem;\n  white-space: nowrap;\n}\n.member-list {\n  display: grid;\n  gap: .45rem;\n  max-height: 340px;\n  overflow: auto;\n}\n.member-row {\n  display: grid;\n  grid-template-columns: auto auto 1fr auto;\n  align-items: center;\n  gap: .65rem;\n  border: 1px solid #e2e8f0;\n  border-radius: .55rem;\n  background: #f8fafc;\n  padding: .55rem;\n  cursor: pointer;\n}\n.member-row.selected {\n  border-color: #2563eb;\n  background: #eff6ff;\n}\n.member-avatar {\n  width: 38px;\n  height: 38px;\n  border-radius: 999px;\n  background: #0f172a;\n  color: #fff;\n  display: grid;\n  place-items: center;\n  font-weight: 800;\n}\n.member-copy strong,\n.member-copy small {\n  display: block;\n}\n.member-copy small {\n  color: #64748b;\n}\n.create-side {\n  border-left: 1px solid #e2e8f0;\n  padding-left: 1rem;\n  display: grid;\n  align-content: start;\n  gap: .8rem;\n  text-align: center;\n}\n.preview-icon {\n  width: 76px;\n  height: 76px;\n  border-radius: 999px;\n  color: #fff;\n  display: grid;\n  place-items: center;\n  margin: 0 auto;\n  font-size: 1.35rem;\n  font-weight: 900;\n  overflow: hidden;\n}\n.preview-pills {\n  display: flex;\n  justify-content: center;\n  gap: .45rem;\n  flex-wrap: wrap;\n}\n.preview-pills span {\n  border-radius: 999px;\n  background: #e9f0ff;\n  color: #154fc2;\n  padding: .25rem .55rem;\n  font-size: .8rem;\n  font-weight: 800;\n}\n.settings-list,\n.admin-list {\n  display: grid;\n  gap: .55rem;\n  text-align: left;\n}\n.settings-list label,\n.admin-list label {\n  display: flex;\n  gap: .5rem;\n  align-items: center;\n  color: #334155;\n}\n.save-btn {\n  border: 0;\n  border-radius: .55rem;\n  background: #0f49b8;\n  color: #fff;\n  min-height: 48px;\n  padding: 0 1.35rem;\n  font-weight: 800;\n  font-size: 1rem;\n  cursor: pointer;\n  box-shadow: 0 12px 26px rgba(15, 73, 184, .18);\n}\n.save-btn:disabled {\n  background: #94a3b8;\n  cursor: not-allowed;\n}\n.empty-copy {\n  margin: .4rem 0;\n  color: #64748b;\n}\n.error-msg {\n  margin: 0;\n  border-radius: .55rem;\n  background: #fff1f2;\n  color: #b91c1c;\n  padding: .7rem;\n  text-align: left;\n}\n@media (max-width: 900px) {\n  :host {\n    margin: -1rem;\n  }\n  .create-topbar {\n    display: grid;\n  }\n  .create-panel {\n    grid-template-columns: 1fr;\n  }\n  .create-side {\n    border-left: 0;\n    border-top: 1px solid #e2e8f0;\n    padding: 1rem 0 0;\n  }\n  .form-grid {\n    grid-template-columns: 1fr;\n  }\n}\n@media (max-width: 640px) {\n  .create-shell {\n    padding: 1rem .75rem 2rem;\n  }\n  .member-row {\n    grid-template-columns: auto auto 1fr;\n  }\n  .role-pill {\n    grid-column: 3;\n  }\n  .cancel-top,\n  .save-btn,\n  .cancel-btn {\n    width: 100%;\n  }\n}\n:host {\n  background: #eef2fa;\n}\n.create-shell {\n  max-width: none;\n  margin: 0;\n  min-height: calc(100vh - 120px);\n  display: grid;\n  grid-template-columns: 178px minmax(0, 1fr);\n  padding: 0;\n  background: #f7f9ff;\n}\n.suite-sidebar {\n  grid-row: 1/3;\n  background: #061d53;\n  color: #fff;\n  padding: 1.25rem .7rem;\n  display: grid;\n  align-content: start;\n  gap: .2rem;\n}\n.suite-sidebar strong {\n  font-size: 1rem;\n  padding: .25rem .6rem;\n}\n.suite-sidebar small {\n  color: #aabbdc;\n  font-size: .64rem;\n  padding: 0 .6rem;\n}\n.suite-sidebar button {\n  margin: 1.2rem .35rem 1rem;\n  border: 0;\n  border-radius: 6px;\n  background: #2563eb;\n  color: #fff;\n  min-height: 30px;\n  font-size: .72rem;\n  font-weight: 800;\n}\n.suite-sidebar nav {\n  display: grid;\n  gap: .2rem;\n}\n.suite-sidebar nav a {\n  padding: .62rem .7rem;\n  border-radius: 4px;\n  color: #aabbdc;\n  text-decoration: none;\n  font-size: .76rem;\n}\n.suite-sidebar nav a.active,\n.suite-sidebar nav a:hover {\n  background: #173a7c;\n  color: #fff;\n}\n.create-topbar {\n  grid-column: 2;\n  height: 58px;\n  margin: 0;\n  padding: .65rem 1.25rem;\n  border-bottom: 1px solid #d9e0ee;\n}\n.create-topbar .breadcrumb {\n  display: none;\n}\n.create-topbar h1 {\n  font-size: 1.4rem;\n}\n.create-panel {\n  grid-column: 2;\n  margin: 1.5rem 1.25rem 2rem;\n  border: 0;\n  box-shadow: none;\n  background: transparent;\n  padding: 0;\n  grid-template-columns: minmax(0, 1fr) 274px;\n}\n.create-title {\n  display: none;\n}\n.form-grid {\n  border: 1px solid #d5ddeb;\n  border-radius: 8px;\n  background: #eef3ff;\n  padding: 1.35rem;\n  grid-template-columns: 1fr 1fr;\n}\n.form-grid label {\n  font-size: .72rem;\n}\n.form-grid input,\n.form-grid textarea,\n.form-grid select,\n.member-search-input {\n  border-radius: 6px;\n  background: #fff;\n  font-size: .78rem;\n  padding: .7rem;\n}\n.form-grid::before {\n  content: "\\2637   General Information";\n  grid-column: 1/-1;\n  font-size: .95rem;\n  font-weight: 800;\n}\n.member-zone,\n.create-side {\n  border: 1px solid #d5ddeb;\n  border-radius: 8px;\n  background: #fff;\n  padding: 1rem;\n}\n.member-head h3 {\n  font-size: .9rem;\n}\n.member-head p {\n  font-size: .7rem;\n}\n.member-list {\n  max-height: 220px;\n}\n.member-row {\n  border-radius: 6px;\n  padding: .45rem;\n}\n.member-avatar {\n  width: 30px;\n  height: 30px;\n  font-size: .7rem;\n}\n.create-side {\n  background: #eef3ff;\n  text-align: left;\n  gap: .65rem;\n}\n.create-side::before {\n  content: "\\2667   Add Initial Members";\n  font-size: .95rem;\n  font-weight: 800;\n}\n.preview-icon {\n  width: 54px;\n  height: 54px;\n  margin: 0;\n  border-radius: 8px;\n}\n.create-side h2 {\n  font-size: .95rem;\n}\n.create-side p,\n.settings-list label,\n.admin-list label,\n.preview-pills span {\n  font-size: .68rem;\n}\n.save-btn {\n  min-height: 40px;\n  border-radius: 6px;\n  font-size: .75rem;\n}\n@media (max-width: 900px) {\n  .create-shell {\n    display: block;\n  }\n  .suite-sidebar {\n    display: none;\n  }\n  .create-topbar,\n  .create-panel {\n    grid-column: auto;\n  }\n  .create-panel {\n    margin: 1rem;\n    grid-template-columns: 1fr;\n  }\n}\n:host {\n  display: block !important;\n  min-height: calc(100vh - 92px) !important;\n  background: #eef2fa !important;\n}\n.create-shell {\n  display: grid !important;\n  grid-template-columns: 178px minmax(0, 1fr) !important;\n  max-width: none !important;\n  min-height: calc(100vh - 92px) !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  background: #f7f9ff !important;\n}\n.suite-sidebar {\n  grid-row: 1/3 !important;\n  background: #061d53 !important;\n  color: #fff !important;\n  padding: 1.25rem .7rem !important;\n}\n.create-topbar {\n  grid-column: 2 !important;\n  height: 58px !important;\n  margin: 0 !important;\n  background: #f7f9ff !important;\n  border-bottom: 1px solid #d9e0ee !important;\n}\n.create-topbar .breadcrumb {\n  display: none !important;\n}\n.create-topbar h1 {\n  font-size: 1.4rem !important;\n  font-weight: 800 !important;\n}\n.create-panel {\n  grid-column: 2 !important;\n  margin: 1.5rem 1.25rem 2rem !important;\n  padding: 0 !important;\n  border: 0 !important;\n  box-shadow: none !important;\n  background: transparent !important;\n  grid-template-columns: minmax(0, 1fr) 274px !important;\n}\n.create-title {\n  display: none !important;\n}\n.form-grid {\n  border: 1px solid #d5ddeb !important;\n  border-radius: 8px !important;\n  background: #eef3ff !important;\n  padding: 1.35rem !important;\n  grid-template-columns: 1fr 1fr !important;\n}\n.form-grid input,\n.form-grid textarea,\n.form-grid select,\n.member-search-input {\n  border: 1px solid #cbd6ea !important;\n  border-radius: 6px !important;\n  background: #fff !important;\n  font-size: .78rem !important;\n}\n.form-grid::before {\n  content: "\\2637   General Information" !important;\n  grid-column: 1/-1 !important;\n  font-size: .95rem !important;\n  font-weight: 800 !important;\n}\n.member-zone,\n.create-side {\n  border: 1px solid #d5ddeb !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  padding: 1rem !important;\n}\n.create-side {\n  background: #eef3ff !important;\n  text-align: left !important;\n}\n.create-side::before {\n  content: "\\2667   Add Initial Members" !important;\n  font-size: .95rem !important;\n  font-weight: 800 !important;\n}\n.preview-icon {\n  width: 54px !important;\n  height: 54px !important;\n  margin: 0 !important;\n  border-radius: 8px !important;\n}\n.save-btn {\n  min-height: 40px !important;\n  border-radius: 6px !important;\n}\n@media (max-width: 900px) {\n  .create-shell {\n    display: block !important;\n  }\n  .suite-sidebar {\n    display: none !important;\n  }\n  .create-topbar,\n  .create-panel {\n    grid-column: auto !important;\n  }\n  .create-panel {\n    margin: 1rem !important;\n    grid-template-columns: 1fr !important;\n  }\n}\n:host {\n  display: block !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  margin: 0 !important;\n  background: #f4f7fb !important;\n  color: #07111f !important;\n  font-family:\n    Inter,\n    ui-sans-serif,\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    sans-serif !important;\n}\n.create-shell {\n  --blue:#075ec8;\n  --blue-2:#2f75ed;\n  --line:#aeb7c5;\n  display: grid !important;\n  grid-template-columns: clamp(175px, 18.5vw, 245px) minmax(0, 1fr) !important;\n  grid-template-rows: 66px minmax(0, 1fr) !important;\n  max-width: none !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  background:\n    linear-gradient(\n      135deg,\n      #f7faff 0%,\n      #f9fbfe 55%,\n      #eef6ff 100%) !important;\n  overflow: hidden !important;\n}\n.suite-sidebar {\n  grid-row: 1/3 !important;\n  background: #061f57 !important;\n  color: #fff !important;\n  border-right: 1px solid #061f57 !important;\n  padding: 28px !important;\n  display: flex !important;\n  flex-direction: column !important;\n  gap: 0 !important;\n}\n.suite-sidebar strong {\n  font-size: 22px !important;\n  line-height: 1 !important;\n  padding: 0 !important;\n  color: #fff !important;\n}\n.suite-sidebar small {\n  margin: 6px 0 38px !important;\n  padding: 0 !important;\n  color: #d7e4ff !important;\n  font-size: 11px !important;\n}\n.suite-sidebar button {\n  order: 5 !important;\n  margin-top: auto !important;\n  margin-bottom: 0 !important;\n  border: 0 !important;\n  border-radius: 7px !important;\n  background: var(--blue-2) !important;\n  color: #fff !important;\n  min-height: 48px !important;\n  font-weight: 800 !important;\n  box-shadow: none !important;\n}\n.suite-sidebar nav {\n  display: grid !important;\n  gap: 8px !important;\n}\n.suite-sidebar nav a {\n  min-height: 42px !important;\n  border-radius: 8px !important;\n  color: rgba(255, 255, 255, .72) !important;\n  text-decoration: none !important;\n  padding: 0 14px !important;\n  display: flex !important;\n  align-items: center !important;\n  font-size: 15px !important;\n}\n.suite-sidebar nav a.active,\n.suite-sidebar nav a:hover {\n  background: rgba(255, 255, 255, .13) !important;\n  color: #fff !important;\n}\n.create-topbar {\n  grid-column: 2 !important;\n  height: 66px !important;\n  margin: 0 !important;\n  padding: 0 28px 0 42px !important;\n  border-bottom: 1px solid var(--line) !important;\n  background: rgba(255, 255, 255, .72) !important;\n  display: flex !important;\n  align-items: center !important;\n}\n.create-topbar .breadcrumb {\n  display: none !important;\n}\n.create-topbar h1 {\n  margin: 0 !important;\n  font-size: 23px !important;\n  font-weight: 800 !important;\n  color: #07111f !important;\n}\n.create-topbar p:last-child {\n  display: none !important;\n}\n.cancel-top {\n  margin-left: auto !important;\n  min-height: 42px !important;\n  border: 1px solid var(--line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  padding: 0 18px !important;\n  font-weight: 800 !important;\n  box-shadow: none !important;\n}\n.create-panel {\n  grid-column: 2 !important;\n  margin: 0 !important;\n  padding: 42px 36px 40px !important;\n  border: 0 !important;\n  border-radius: 0 !important;\n  box-shadow: none !important;\n  background: transparent !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 620px) minmax(300px, 440px) !important;\n  gap: 26px !important;\n  overflow: auto !important;\n}\n.create-main {\n  display: grid !important;\n  gap: 24px !important;\n  align-content: start !important;\n}\n.create-title {\n  display: block !important;\n  margin-bottom: 10px !important;\n}\n.create-title .group-photo {\n  display: none !important;\n}\n.create-title h2 {\n  margin: 0 0 14px !important;\n  font-size: 40px !important;\n  line-height: 1 !important;\n  font-weight: 900 !important;\n  color: #07111f !important;\n}\n.create-title p {\n  margin: 0 !important;\n  color: #35435a !important;\n  font-size: 16px !important;\n  max-width: 610px !important;\n}\n.form-grid,\n.member-zone,\n.create-side {\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #f0f5ff !important;\n  box-shadow: none !important;\n}\n.form-grid {\n  padding: 32px 34px 36px !important;\n  grid-template-columns: 1fr 1fr !important;\n  gap: 18px !important;\n}\n.form-grid::before {\n  content: "\\25b0  General Information" !important;\n  grid-column: 1/-1 !important;\n  font-size: 24px !important;\n  font-weight: 900 !important;\n  color: #07111f !important;\n}\n.form-grid label {\n  font-size: 16px !important;\n  color: #22324b !important;\n  font-weight: 700 !important;\n  gap: 10px !important;\n}\n.form-grid span {\n  font-size: 16px !important;\n}\n.form-grid input,\n.form-grid textarea,\n.form-grid select,\n.member-search-input {\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  outline-color: var(--blue) !important;\n  padding: 16px 18px !important;\n  font-size: 15px !important;\n}\n.form-grid textarea {\n  min-height: 142px !important;\n}\n.member-zone {\n  padding: 28px 34px !important;\n  background: #fff !important;\n}\n.member-zone:before {\n  content: "\\2659  Add Initial Members";\n  font-size: 24px;\n  font-weight: 900;\n  color: #07111f;\n}\n.member-head h3 {\n  margin: 0 !important;\n  font-size: 18px !important;\n}\n.member-head p {\n  font-size: 13px !important;\n  color: #536177 !important;\n}\n.member-row {\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  padding: 12px !important;\n}\n.member-row.selected {\n  border-color: var(--blue) !important;\n  background: #eef5ff !important;\n}\n.member-avatar {\n  width: 34px !important;\n  height: 34px !important;\n  background: #dcecff !important;\n  color: #075ec8 !important;\n}\n.create-side {\n  padding: 32px 28px !important;\n  background: #f0f5ff !important;\n  text-align: left !important;\n  align-content: start !important;\n  gap: 16px !important;\n}\n.create-side::before {\n  content: "\\2659  Add Initial Members";\n  font-size: 24px;\n  font-weight: 900;\n  color: #07111f;\n}\n.preview-icon {\n  width: 62px !important;\n  height: 62px !important;\n  margin: 0 !important;\n  border-radius: 14px !important;\n}\n.create-side h2 {\n  font-size: 22px !important;\n  margin: 0 !important;\n}\n.create-side p {\n  font-size: 14px !important;\n  color: #536177 !important;\n}\n.preview-pills span {\n  background: #e5ecff !important;\n  color: #273f9c !important;\n}\n.save-btn {\n  min-height: 64px !important;\n  border: 0 !important;\n  border-radius: 8px !important;\n  background: var(--blue) !important;\n  color: #fff !important;\n  box-shadow: 0 3px 8px rgba(7, 94, 200, .22) !important;\n  font-size: 16px !important;\n}\n.cancel-btn {\n  min-height: 64px !important;\n  border: 1px solid var(--line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  box-shadow: none !important;\n}\n.create-panel {\n  grid-template-columns: minmax(0, 1.4fr) minmax(300px, 1fr) !important;\n  grid-template-rows: auto auto auto !important;\n  align-content: start !important;\n}\n.create-main,\n.create-side {\n  display: contents !important;\n}\n.create-title {\n  grid-column: 1/-1 !important;\n}\n.form-grid {\n  grid-column: 1 !important;\n  grid-row: 2 !important;\n}\n.form-grid label:nth-of-type(2) {\n  display: none !important;\n}\n.member-zone {\n  grid-column: 2 !important;\n  grid-row: 2 !important;\n  align-self: stretch !important;\n}\n.create-side > .preview-icon,\n.create-side > h2,\n.create-side > p,\n.preview-pills {\n  display: none !important;\n}\n.settings-list {\n  grid-column: 1 !important;\n  grid-row: 3 !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #f0f5ff !important;\n  padding: 28px 34px !important;\n}\n.settings-list:before {\n  content: "Privacy Settings";\n  font-size: 24px;\n  font-weight: 900;\n  color: #07111f;\n}\n.privacy-options {\n  display: grid !important;\n  grid-template-columns: 1fr 1fr !important;\n  gap: 14px !important;\n}\n.privacy-options > label {\n  min-height: 92px !important;\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 9px !important;\n  background: #fff !important;\n  padding: 16px !important;\n  display: grid !important;\n  grid-template-columns: auto 1fr !important;\n  align-items: start !important;\n}\n.privacy-options > label.selected {\n  border: 2px solid var(--blue) !important;\n  background: #eaf2ff !important;\n}\n.privacy-options strong,\n.privacy-options small {\n  display: block !important;\n}\n.privacy-options strong {\n  font-size: 15px !important;\n  color: #07111f !important;\n}\n.privacy-options small {\n  margin-top: 5px !important;\n  font-size: 11px !important;\n  line-height: 1.35 !important;\n  color: #526078 !important;\n}\n.settings-list > label {\n  display: none !important;\n}\n.admin-list {\n  grid-column: 2 !important;\n  grid-row: 3 !important;\n  margin-bottom: 132px !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  padding: 18px !important;\n}\n.save-btn {\n  grid-column: 2 !important;\n  grid-row: 3 !important;\n  align-self: end !important;\n  width: 66% !important;\n  justify-self: start !important;\n}\n.cancel-btn {\n  grid-column: 2 !important;\n  grid-row: 3 !important;\n  align-self: end !important;\n  width: 30% !important;\n  justify-self: end !important;\n}\n.create-side > .error-msg {\n  grid-column: 2 !important;\n  grid-row: 3 !important;\n  align-self: center !important;\n}\n@media (max-width: 980px) {\n  .create-shell {\n    grid-template-columns: 86px minmax(0, 1fr) !important;\n  }\n  .suite-sidebar {\n    padding: 18px 10px !important;\n  }\n  .suite-sidebar strong,\n  .suite-sidebar small,\n  .suite-sidebar button {\n    display: none !important;\n  }\n  .suite-sidebar nav a {\n    justify-content: center !important;\n    font-size: 0 !important;\n  }\n  .create-panel {\n    grid-template-columns: 1fr !important;\n    padding: 28px 18px !important;\n  }\n  .create-title,\n  .form-grid,\n  .member-zone,\n  .settings-list,\n  .admin-list,\n  .save-btn,\n  .cancel-btn,\n  .create-side > .error-msg {\n    grid-column: 1 !important;\n    grid-row: auto !important;\n  }\n  .form-grid {\n    grid-template-columns: 1fr !important;\n  }\n  .admin-list {\n    margin: 0 !important;\n  }\n  .save-btn,\n  .cancel-btn {\n    width: 100% !important;\n  }\n}\n@media (max-width: 640px) {\n  :host {\n    margin: 0 !important;\n  }\n  .create-shell {\n    display: block !important;\n    overflow: auto !important;\n  }\n  .suite-sidebar {\n    display: none !important;\n  }\n  .create-topbar {\n    padding: 0 14px !important;\n  }\n  .create-panel {\n    padding: 24px 14px !important;\n  }\n  .privacy-options {\n    grid-template-columns: 1fr !important;\n  }\n}\n.create-shell {\n  grid-template-rows: 104px minmax(0, 1fr) !important;\n}\n.suite-sidebar button {\n  display: none !important;\n}\n.suite-sidebar nav {\n  margin-top: 0 !important;\n}\n.suite-sidebar nav a {\n  gap: 12px !important;\n  font-weight: 700 !important;\n}\n.suite-sidebar nav a span {\n  width: 20px !important;\n  text-align: center !important;\n  color: inherit !important;\n}\n.suite-sidebar nav a.active {\n  background: #29477e !important;\n  color: #fff !important;\n}\n.suite-sidebar {\n  position: sticky !important;\n  top: 0 !important;\n  height: 100% !important;\n  max-height: 100% !important;\n}\n.sidebar-user-title {\n  display: block !important;\n  margin: 7px 0 46px !important;\n  padding: 0 !important;\n  color: #fff !important;\n  font-size: 22px !important;\n  line-height: 1.2 !important;\n  font-weight: 900 !important;\n  overflow-wrap: anywhere !important;\n}\n.create-topbar {\n  height: 104px !important;\n  padding: 0 36px 0 46px !important;\n}\n.create-topbar > div {\n  display: grid !important;\n  gap: 5px !important;\n}\n.create-topbar h1 {\n  font-size: 30px !important;\n  line-height: 1.1 !important;\n}\n.create-topbar p:last-child {\n  display: block !important;\n  margin: 0 !important;\n  color: #45536a !important;\n  font-size: 14px !important;\n}\n.cancel-top {\n  min-width: 112px !important;\n  height: 48px !important;\n}\n.create-title {\n  display: none !important;\n}\n.create-panel {\n  grid-template-rows: auto auto !important;\n  padding-top: 34px !important;\n}\n.form-grid,\n.member-zone {\n  grid-row: 1 !important;\n}\n.settings-list,\n.admin-list,\n.save-btn,\n.cancel-btn,\n.create-side > .error-msg {\n  grid-row: 2 !important;\n}\n.member-zone:before {\n  content: "Add Initial Member" !important;\n}\n.create-side::before {\n  display: none !important;\n  content: none !important;\n}\n.member-head h3 {\n  display: none !important;\n}\n.member-head > span {\n  padding: 0 !important;\n  border-radius: 0 !important;\n  background: transparent !important;\n  color: #15803d !important;\n  font-size: 14px !important;\n  font-weight: 900 !important;\n}\n.member-row.selected {\n  border: 2px solid #20a35a !important;\n  background: #edfff4 !important;\n}\n.member-row.selected .member-copy strong {\n  color: #15803d !important;\n}\n.privacy-options > label.selected {\n  border: 2px solid #20a35a !important;\n  background: #edfff4 !important;\n}\n.privacy-options > label.selected strong {\n  color: #15803d !important;\n}\n@media (max-width: 980px) {\n  .create-shell {\n    grid-template-rows: 90px minmax(0, 1fr) !important;\n  }\n  .create-topbar {\n    height: 90px !important;\n  }\n  .create-title,\n  .form-grid,\n  .member-zone,\n  .settings-list,\n  .admin-list,\n  .save-btn,\n  .cancel-btn,\n  .create-side > .error-msg {\n    grid-row: auto !important;\n  }\n}\n:host {\n  height: calc(100vh - 8.5rem) !important;\n  min-height: 680px !important;\n}\n.create-shell {\n  height: 100% !important;\n  min-height: 680px !important;\n}\n@media (max-width: 640px) {\n  :host {\n    height: auto !important;\n    min-height: 100vh !important;\n  }\n  .create-shell {\n    min-height: 100vh !important;\n  }\n}\n.required-star {\n  color: #dc2626 !important;\n  font-size: 1em !important;\n  font-weight: 900 !important;\n}\n.picture-zone {\n  display: flex !important;\n  flex-direction: column !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 16px !important;\n  text-align: center !important;\n  padding: 30px !important;\n}\n.picture-zone:before {\n  display: none !important;\n  content: none !important;\n}\n.picture-heading h3 {\n  margin: 0 !important;\n  font-size: 24px !important;\n  font-weight: 900 !important;\n  color: #07111f !important;\n}\n.picture-heading p {\n  margin: 7px 0 0 !important;\n  color: #536177 !important;\n  font-size: 14px !important;\n}\n.picture-preview {\n  width: 132px !important;\n  height: 132px !important;\n  border: 5px solid #fff !important;\n  border-radius: 22px !important;\n  box-shadow: 0 8px 24px rgba(15, 23, 42, .16) !important;\n  color: #fff !important;\n  font-size: 34px !important;\n  font-weight: 900 !important;\n  overflow: hidden !important;\n  cursor: pointer !important;\n}\n.picture-preview img {\n  width: 100% !important;\n  height: 100% !important;\n  object-fit: cover !important;\n  border-radius: 16px !important;\n}\n.picture-actions {\n  display: flex !important;\n  justify-content: center !important;\n  gap: 9px !important;\n  flex-wrap: wrap !important;\n}\n.picture-actions button {\n  min-height: 38px !important;\n  border-radius: 7px !important;\n  padding: 0 13px !important;\n  font-weight: 800 !important;\n  cursor: pointer !important;\n}\n.upload-picture {\n  border: 0 !important;\n  background: var(--blue) !important;\n  color: #fff !important;\n}\n.remove-picture {\n  border: 1px solid #dc2626 !important;\n  background: #fff !important;\n  color: #dc2626 !important;\n}\n.color-picture {\n  border: 1px solid #aeb7c5 !important;\n  background: #fff !important;\n  color: #24334a !important;\n}\n.picture-zone > small {\n  color: #64748b !important;\n  font-size: 12px !important;\n}\n.settings-list {\n  grid-column: 1/-1 !important;\n  grid-row: 2 !important;\n  display: grid !important;\n  grid-template-columns: 1fr 1fr 1fr !important;\n  gap: 14px !important;\n}\n.settings-list:before {\n  display: none !important;\n  content: none !important;\n}\n.settings-list > h3,\n.settings-list > .settings-help,\n.settings-list > h4,\n.privacy-options {\n  grid-column: 1/-1 !important;\n}\n.settings-list > h3 {\n  margin: 0 !important;\n  font-size: 24px !important;\n  color: #07111f !important;\n}\n.settings-list > .settings-help {\n  margin: -7px 0 2px !important;\n  color: #536177 !important;\n  font-size: 14px !important;\n}\n.settings-list > h4 {\n  margin: 0 !important;\n  font-size: 16px !important;\n}\n.settings-list > label {\n  display: flex !important;\n  min-height: 58px !important;\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  padding: 14px !important;\n  font-size: 14px !important;\n  font-weight: 700 !important;\n  align-items: center !important;\n}\n.admin-list {\n  display: none !important;\n}\n.save-btn,\n.cancel-btn,\n.create-side > .error-msg {\n  grid-row: 3 !important;\n}\n.save-btn {\n  grid-column: 2 !important;\n}\n.cancel-btn {\n  grid-column: 2 !important;\n}\n@media (max-width: 980px) {\n  .settings-list {\n    grid-template-columns: 1fr !important;\n  }\n  .settings-list,\n  .save-btn,\n  .cancel-btn,\n  .create-side > .error-msg {\n    grid-column: 1 !important;\n    grid-row: auto !important;\n  }\n}\n.create-shell {\n  position: relative !important;\n}\n.create-shell.sidebar-collapsed {\n  grid-template-columns: 72px minmax(0, 1fr) !important;\n}\n.workspace-sidebar-toggle {\n  position: absolute !important;\n  left: 225px !important;\n  top: 18px !important;\n  z-index: 40 !important;\n  width: 42px !important;\n  height: 42px !important;\n  border: 1px solid #fff !important;\n  border-radius: 9px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  padding: 0 !important;\n  box-shadow: 0 6px 18px rgba(15, 23, 42, .24) !important;\n  cursor: pointer !important;\n}\n.workspace-sidebar-toggle span {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  width: 100% !important;\n  height: 100% !important;\n  color: inherit !important;\n  font-size: 25px !important;\n  font-weight: 900 !important;\n  line-height: 1 !important;\n  padding-bottom: 3px !important;\n}\n.sidebar-collapsed .workspace-sidebar-toggle {\n  left: 36px !important;\n  transform: translateX(-50%) !important;\n}\n.sidebar-collapsed .workspace-sidebar-toggle span {\n  font-size: 19px !important;\n  padding: 0 !important;\n}\n.suite-sidebar.collapsed {\n  padding: 18px 10px !important;\n  overflow: hidden !important;\n}\n.suite-sidebar.collapsed .sidebar-user-title {\n  visibility: hidden !important;\n}\n.suite-sidebar.collapsed nav {\n  margin-top: 64px !important;\n  justify-items: center !important;\n  gap: 12px !important;\n}\n.suite-sidebar.collapsed nav a {\n  width: 48px !important;\n  min-width: 48px !important;\n  height: 48px !important;\n  min-height: 48px !important;\n  padding: 0 !important;\n  justify-content: center !important;\n  gap: 0 !important;\n  font-size: 0 !important;\n}\n.suite-sidebar.collapsed nav a span {\n  width: 48px !important;\n  height: 48px !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  color: #fff !important;\n  font-size: 19px !important;\n}\n@media (max-width: 640px) {\n  .workspace-sidebar-toggle {\n    display: none !important;\n  }\n}\n.create-shell,\n.create-shell.sidebar-collapsed {\n  grid-template-rows: 54px 104px minmax(0, 1fr) !important;\n}\n.group-workspace-breadcrumb {\n  grid-column: 1/-1 !important;\n  grid-row: 1 !important;\n  height: 54px !important;\n  min-width: 0 !important;\n  padding: 0 22px !important;\n  border-bottom: 1px solid #d4dce9 !important;\n  background: #fff !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 9px !important;\n  color: #172033 !important;\n  font-size: 16px !important;\n  z-index: 41 !important;\n}\n.group-workspace-breadcrumb a {\n  color: #172033 !important;\n  text-decoration: none !important;\n}\n.group-workspace-breadcrumb a:hover {\n  text-decoration: underline !important;\n}\n.group-workspace-breadcrumb > strong {\n  color: #e60000 !important;\n  font-weight: 500 !important;\n}\n.create-shell .group-workspace-breadcrumb .workspace-sidebar-toggle {\n  position: static !important;\n  left: auto !important;\n  top: auto !important;\n  transform: none !important;\n  z-index: auto !important;\n  width: 38px !important;\n  height: 38px !important;\n  min-width: 38px !important;\n  min-height: 38px !important;\n  margin: 0 10px 0 0 !important;\n  border: 1px solid #c7d0df !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  box-shadow: 0 3px 10px rgba(15, 23, 42, .10) !important;\n  display: flex !important;\n}\n.create-shell .group-workspace-breadcrumb .workspace-sidebar-toggle span {\n  font-size: 21px !important;\n  padding: 0 !important;\n}\n.suite-sidebar {\n  grid-row: 2/4 !important;\n}\n.create-topbar {\n  grid-row: 2 !important;\n}\n.create-panel {\n  grid-row: 3 !important;\n}\n@media (max-width: 640px) {\n  .create-shell,\n  .create-shell.sidebar-collapsed {\n    display: grid !important;\n    grid-template-columns: 1fr !important;\n    grid-template-rows: 54px auto minmax(0, 1fr) !important;\n  }\n  .group-workspace-breadcrumb {\n    padding: 0 14px !important;\n  }\n  .create-shell .group-workspace-breadcrumb .workspace-sidebar-toggle {\n    display: flex !important;\n  }\n  .suite-sidebar {\n    display: none !important;\n  }\n  .create-topbar {\n    grid-column: 1 !important;\n    grid-row: 2 !important;\n  }\n  .create-panel {\n    grid-column: 1 !important;\n    grid-row: 3 !important;\n  }\n}\n/*# sourceMappingURL=account-group-create.page.css.map */\n'] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountGroupCreatePageComponent, { className: "AccountGroupCreatePageComponent", filePath: "src/app/pages/account-group-create.page.ts", lineNumber: 233 });
})();
export {
  AccountGroupCreatePageComponent
};
//# debugId=d352de6c-8b78-5f08-a066-c6956eea8866
//# sourceMappingURL=chunk-3IBE6J7H.js.map
