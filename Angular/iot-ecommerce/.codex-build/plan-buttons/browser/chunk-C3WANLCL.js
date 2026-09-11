import {
  ToastService
} from "./chunk-CPFASULI.js";
import {
  DefaultValueAccessor,
  FormsModule,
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
  Router,
  RouterLink
} from "./chunk-NAVZJYAE.js";
import {
  AuthService
} from "./chunk-XX4Q2LGQ.js";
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
  __spreadProps,
  __spreadValues
} from "./chunk-7OWJBBAS.js";

// src/app/pages/account-group-add-member.page.ts
var _forTrack0 = ($index, $item) => $item.empId;
var _forTrack1 = ($index, $item) => $item.groupId;
function AccountGroupAddMemberPageComponent_Conditional_61_For_5_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 39);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const group_r3 = ctx.$implicit;
    \u0275\u0275property("ngValue", group_r3.groupId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(group_r3.name);
  }
}
function AccountGroupAddMemberPageComponent_Conditional_61_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "label", 20)(1, "span");
    \u0275\u0275text(2, "Group");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "select", 38);
    \u0275\u0275twoWayListener("ngModelChange", function AccountGroupAddMemberPageComponent_Conditional_61_Template_select_ngModelChange_3_listener($event) {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r1.selectedGroupId, $event) || (ctx_r1.selectedGroupId = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275repeaterCreate(4, AccountGroupAddMemberPageComponent_Conditional_61_For_5_Template, 2, 2, "option", 39, _forTrack1);
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275twoWayProperty("ngModel", ctx_r1.selectedGroupId);
    \u0275\u0275control();
    \u0275\u0275advance();
    \u0275\u0275repeater(ctx_r1.groups);
  }
}
function AccountGroupAddMemberPageComponent_Conditional_69_For_2_Conditional_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 44);
  }
  if (rf & 2) {
    const employee_r5 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275property("src", ctx_r1.employeeImage(employee_r5), \u0275\u0275sanitizeUrl)("alt", ctx_r1.employeeName(employee_r5));
  }
}
function AccountGroupAddMemberPageComponent_Conditional_69_For_2_Conditional_3_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275text(0);
  }
  if (rf & 2) {
    const employee_r5 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275textInterpolate1(" ", ctx_r1.initials(employee_r5), " ");
  }
}
function AccountGroupAddMemberPageComponent_Conditional_69_For_2_Template(rf, ctx) {
  if (rf & 1) {
    const _r4 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 42);
    \u0275\u0275listener("click", function AccountGroupAddMemberPageComponent_Conditional_69_For_2_Template_button_click_0_listener() {
      const employee_r5 = \u0275\u0275restoreView(_r4).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.toggleInviteCandidate(employee_r5));
    });
    \u0275\u0275elementStart(1, "span", 43);
    \u0275\u0275conditionalCreate(2, AccountGroupAddMemberPageComponent_Conditional_69_For_2_Conditional_2_Template, 1, 2, "img", 44)(3, AccountGroupAddMemberPageComponent_Conditional_69_For_2_Conditional_3_Template, 1, 1);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "span", 45)(5, "strong");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(7, "small");
    \u0275\u0275text(8);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "span", 46);
    \u0275\u0275text(10);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const employee_r5 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275property("disabled", ctx_r1.employeeActionLabel(employee_r5) !== "Add Group");
    \u0275\u0275advance(2);
    \u0275\u0275conditional(ctx_r1.employeeImage(employee_r5) ? 2 : 3);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(ctx_r1.employeeName(employee_r5));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(employee_r5.primaryEmail);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(ctx_r1.isCandidateSelected(employee_r5) ? "Added" : ctx_r1.employeeActionLabel(employee_r5) === "Add Group" ? "+" : ctx_r1.employeeActionLabel(employee_r5));
  }
}
function AccountGroupAddMemberPageComponent_Conditional_69_Conditional_3_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 41);
    \u0275\u0275text(1, "No people match your search.");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupAddMemberPageComponent_Conditional_69_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 24);
    \u0275\u0275repeaterCreate(1, AccountGroupAddMemberPageComponent_Conditional_69_For_2_Template, 11, 5, "button", 40, _forTrack0);
    \u0275\u0275conditionalCreate(3, AccountGroupAddMemberPageComponent_Conditional_69_Conditional_3_Template, 2, 0, "p", 41);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275repeater(ctx_r1.filteredEmployees);
    \u0275\u0275advance(2);
    \u0275\u0275conditional(!ctx_r1.loading && ctx_r1.filteredEmployees.length === 0 ? 3 : -1);
  }
}
function AccountGroupAddMemberPageComponent_For_75_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "button", 47);
    \u0275\u0275listener("click", function AccountGroupAddMemberPageComponent_For_75_Template_button_click_0_listener() {
      const employee_r7 = \u0275\u0275restoreView(_r6).$implicit;
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.toggleInviteCandidate(employee_r7));
    });
    \u0275\u0275text(1);
    \u0275\u0275elementStart(2, "span");
    \u0275\u0275text(3, "\xD7");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const employee_r7 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("", ctx_r1.employeeName(employee_r7), " ");
  }
}
function AccountGroupAddMemberPageComponent_Conditional_76_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 29);
    \u0275\u0275text(1, "No people selected yet");
    \u0275\u0275elementEnd();
  }
}
function AccountGroupAddMemberPageComponent_Conditional_83_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 32);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.error);
  }
}
function AccountGroupAddMemberPageComponent_Conditional_84_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 33);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.success);
  }
}
var AccountGroupAddMemberPageComponent = class _AccountGroupAddMemberPageComponent {
  api = inject(ApiService);
  auth = inject(AuthService);
  route = inject(ActivatedRoute);
  router = inject(Router);
  toast = inject(ToastService);
  maxGroupMembers = 30;
  groups = [];
  employees = [];
  users = [];
  adminEmails = /* @__PURE__ */ new Set();
  selectedGroupId = 0;
  sidebarCollapsed = false;
  employeeSearch = "";
  personalNote = "";
  selectedInviteIds = /* @__PURE__ */ new Set();
  loading = true;
  saving = false;
  sendingEmployeeId = 0;
  localPendingInviteEmployeeIds = /* @__PURE__ */ new Set();
  refreshTimer = null;
  error = "";
  success = "";
  ngOnInit() {
    try {
      this.sidebarCollapsed = localStorage.getItem("group-sidebar-collapsed") === "true";
    } catch {
      this.sidebarCollapsed = false;
    }
    const routeGroupId = Number(this.route.snapshot.paramMap.get("groupId") ?? 0);
    forkJoin({
      groups: this.api.getGroups().pipe(catchError(() => of([]))),
      employees: this.api.getEmployees().pipe(catchError(() => of([]))),
      users: this.api.getGroupInviteCandidates().pipe(catchError(() => of([])))
    }).subscribe({
      next: ({ groups, employees, users }) => {
        const manageableGroups = groups.filter((group) => group.canManageMembers);
        const requestedGroup = routeGroupId > 0 ? groups.find((group) => group.groupId === routeGroupId) : void 0;
        if (requestedGroup && !requestedGroup.canManageMembers) {
          this.toast.show("Only group admins can add employees to this group.");
          this.router.navigateByUrl("/account/groups");
          return;
        }
        if (manageableGroups.length === 0) {
          this.toast.show("Only group admins can add employees to groups.");
          this.router.navigateByUrl("/account/groups");
          return;
        }
        this.groups = manageableGroups;
        this.employees = employees;
        this.users = users;
        this.adminEmails = new Set(users.filter((user) => (user.roles ?? []).some((role) => role.toLowerCase() === "admin")).map((user) => user.email.trim().toLowerCase()).filter(Boolean));
        this.selectedGroupId = this.groups.some((group) => group.groupId === routeGroupId) ? routeGroupId : this.groups[0]?.groupId ?? 0;
        if (this.groups.length === 0) {
          this.error = "Only group admins can add employees to groups.";
        }
        this.loading = false;
        this.startGroupStatusRefresh();
      },
      error: () => {
        this.error = "Unable to load groups and employees.";
        this.loading = false;
      }
    });
  }
  ngOnDestroy() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }
  get selectedGroup() {
    return this.groups.find((group) => group.groupId === Number(this.selectedGroupId));
  }
  get adminCount() {
    return Math.max(1, this.selectedGroup?.adminEmployeeIds?.length ?? 0);
  }
  get filteredEmployees() {
    if (!this.selectedGroup?.canManageMembers)
      return [];
    const term = this.employeeSearch.trim().toLowerCase();
    const activeEmployees = this.visibleEmployees.filter((employee) => employee.isActive !== false);
    if (!term)
      return activeEmployees.filter((employee) => this.isGroupMember(employee));
    return activeEmployees.filter((employee) => this.matchesEmployeeSearch(employee, term));
  }
  toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    try {
      localStorage.setItem("group-sidebar-collapsed", String(this.sidebarCollapsed));
    } catch {
    }
  }
  get selectedCandidates() {
    return this.visibleEmployees.filter((employee) => this.selectedInviteIds.has(employee.empId));
  }
  isCandidateSelected(employee) {
    return this.selectedInviteIds.has(employee.empId);
  }
  toggleInviteCandidate(employee) {
    if (this.employeeActionLabel(employee) !== "Add Group")
      return;
    if (this.selectedInviteIds.has(employee.empId))
      this.selectedInviteIds.delete(employee.empId);
    else
      this.selectedInviteIds.add(employee.empId);
  }
  sendSelectedInvites() {
    const groupId = Number(this.selectedGroupId);
    const candidates = this.selectedCandidates;
    if (!groupId || candidates.length === 0 || this.saving)
      return;
    this.error = "";
    this.success = "";
    this.saving = true;
    forkJoin(candidates.map((employee) => this.api.sendGroupInvite(groupId, employee.primaryEmail, employee.empId > 0 ? employee.empId : void 0, employee.tenantUserId).pipe(catchError((error) => of({ inviteError: this.resolveInviteError(error), employee }))))).subscribe({
      next: (results) => {
        const failures = results.filter((result) => !!result.inviteError);
        candidates.forEach((employee, index) => {
          if (results[index].inviteError)
            return;
          if (employee.empId > 0)
            this.localPendingInviteEmployeeIds.add(employee.empId);
          this.localPendingInviteEmails.add(employee.primaryEmail.trim().toLowerCase());
        });
        this.selectedInviteIds.clear();
        this.saving = false;
        this.employeeSearch = "";
        this.success = failures.length === 0 ? `${candidates.length} invitation${candidates.length === 1 ? "" : "s"} sent.` : `${candidates.length - failures.length} invitation${candidates.length - failures.length === 1 ? "" : "s"} sent; ${failures.length} could not be sent.`;
        this.refreshGroups();
      },
      error: () => {
        this.saving = false;
        this.error = "Unable to send invitations.";
      }
    });
  }
  copyInvitationLink() {
    const link = `${window.location.origin}/account/groups/${this.selectedGroupId}/add-member`;
    void navigator.clipboard?.writeText(link);
    this.success = "Invitation link copied.";
  }
  employeeName(employee) {
    return [employee.firstName, employee.lastName].filter(Boolean).join(" ").trim() || employee.empCode || "Employee";
  }
  initials(employee) {
    const name = this.employeeName(employee);
    return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "E";
  }
  employeeImage(employee) {
    return employee.profileImageDataUrl || this.users.find((user) => Number(user.employeeId ?? 0) === employee.empId)?.profileImageDataUrl || this.users.find((user) => user.id === employee.inviteUserId)?.profileImageDataUrl || "";
  }
  employeeTeamLabel(employee) {
    if (employee.empId < 0)
      return "Registered User";
    const labels = ["Engineering", "Product Design", "Marketing", "Operations", "Sales", "Support"];
    const index = Math.abs(Number(employee.departmentId || employee.empId || 1)) % labels.length;
    return labels[index];
  }
  isGroupAdmin(employee) {
    if (employee.empId < 0)
      return false;
    const groupAdminIds = new Set((this.selectedGroup?.adminEmployeeIds ?? []).map((empId) => Number(empId)));
    return groupAdminIds.has(employee.empId) || this.groupCreatorEmployeeId === employee.empId || this.isCurrentUserGroupCreator(employee);
  }
  isGroupMember(employee) {
    if (employee.empId < 0)
      return false;
    const memberIds = new Set((this.selectedGroup?.memberEmployeeIds ?? []).map((empId) => Number(empId)));
    return memberIds.has(employee.empId) || this.isGroupAdmin(employee);
  }
  isPendingInvite(employee) {
    if (employee.empId < 0) {
      const email = employee.primaryEmail.trim().toLowerCase();
      return this.pendingInviteEmails.has(email);
    }
    const pendingIds = new Set((this.selectedGroup?.pendingInviteEmployeeIds ?? []).map((empId) => Number(empId)));
    return pendingIds.has(employee.empId) || this.localPendingInviteEmployeeIds.has(employee.empId);
  }
  employeeActionLabel(employee) {
    if (this.isGroupMember(employee))
      return "Joined";
    if (this.isPendingInvite(employee))
      return "Invited";
    return "Add Group";
  }
  sendInvite(employee) {
    this.error = "";
    this.success = "";
    const groupId = Number(this.selectedGroupId);
    if (!groupId) {
      this.error = this.groups.length === 0 ? "Only group admins can add employees to groups." : "Select a group.";
      return;
    }
    if (!this.selectedGroup?.canManageMembers) {
      this.error = "Only group admins can add employees to this group.";
      return;
    }
    if ((this.selectedGroup.memberEmployeeIds ?? []).length >= this.maxGroupMembers) {
      this.error = `Group members cannot exceed ${this.maxGroupMembers}.`;
      return;
    }
    if (this.isGroupMember(employee)) {
      this.error = `${this.employeeName(employee)} already joined this group.`;
      return;
    }
    if (this.isPendingInvite(employee)) {
      this.error = `${this.employeeName(employee)} is already invited.`;
      return;
    }
    if (!employee.primaryEmail?.trim()) {
      this.error = `${this.employeeName(employee)} does not have an email id.`;
      return;
    }
    this.saving = true;
    this.sendingEmployeeId = employee.empId;
    const employeeId = employee.empId > 0 ? employee.empId : void 0;
    this.api.sendGroupInvite(groupId, employee.primaryEmail, employeeId, employee.tenantUserId).subscribe({
      next: () => {
        this.saving = false;
        this.sendingEmployeeId = 0;
        if (employee.empId > 0) {
          this.localPendingInviteEmployeeIds.add(employee.empId);
        }
        this.localPendingInviteEmails.add(employee.primaryEmail.trim().toLowerCase());
        this.success = `Group request sent to ${this.employeeName(employee)}.`;
        this.refreshGroups();
      },
      error: (err) => {
        this.saving = false;
        this.sendingEmployeeId = 0;
        const message = this.resolveInviteError(err);
        if (message.toLowerCase() === "invited") {
          if (employee.empId > 0) {
            this.localPendingInviteEmployeeIds.add(employee.empId);
          }
          this.localPendingInviteEmails.add(employee.primaryEmail.trim().toLowerCase());
          this.success = `${this.employeeName(employee)} is invited.`;
          return;
        }
        this.error = `${this.employeeName(employee)}: ${message}`;
      }
    });
  }
  get visibleEmployees() {
    const employeeCandidates = this.employees.filter((employee) => {
      const email = employee.primaryEmail.trim().toLowerCase();
      const fullName = this.employeeName(employee).toLowerCase();
      const looksLikeAdmin = this.adminEmails.has(email) || email.includes("admin@") || fullName.includes("admin");
      return !looksLikeAdmin || this.isGroupAdmin(employee);
    });
    const employeeEmails = new Set(employeeCandidates.map((employee) => employee.primaryEmail.trim().toLowerCase()));
    const userCandidates = this.users.filter((user) => {
      const email = user.email.trim().toLowerCase();
      const fullName = user.fullName.trim().toLowerCase();
      const looksLikeAdmin = this.adminEmails.has(email) || email.includes("admin@") || fullName.includes("admin");
      return !!email && !employeeEmails.has(email) && user.isActive !== false && !looksLikeAdmin;
    }).map((user, index) => this.userToInviteCandidate(user, index));
    return [...employeeCandidates, ...userCandidates];
  }
  startGroupStatusRefresh() {
    if (this.refreshTimer)
      return;
    this.refreshTimer = setInterval(() => this.refreshGroups(), 1e4);
  }
  refreshGroups() {
    this.api.getGroups(true).subscribe({
      next: (groups) => {
        this.groups = groups.filter((group) => group.canManageMembers);
        if (!this.groups.some((group) => group.groupId === Number(this.selectedGroupId))) {
          this.selectedGroupId = this.groups[0]?.groupId ?? 0;
        }
        const memberIds = new Set((this.selectedGroup?.memberEmployeeIds ?? []).map((empId) => Number(empId)));
        for (const empId of [...this.localPendingInviteEmployeeIds]) {
          if (memberIds.has(empId)) {
            this.localPendingInviteEmployeeIds.delete(empId);
          }
        }
      },
      error: () => void 0
    });
  }
  matchesEmployeeSearch(employee, term) {
    return this.employeeName(employee).toLowerCase().includes(term) || (employee.primaryEmail || "").toLowerCase().includes(term) || (employee.empCode || "").toLowerCase().includes(term) || this.employeeTeamLabel(employee).toLowerCase().includes(term) || this.isGroupAdmin(employee) && "group admin".includes(term);
  }
  get groupCreatorEmployeeId() {
    const createdByUserId = Number(this.selectedGroup?.createdByUserId ?? 0);
    if (createdByUserId <= 0)
      return 0;
    return Number(this.users.find((user) => Number(user.id) === createdByUserId)?.employeeId ?? 0);
  }
  isCurrentUserGroupCreator(employee) {
    if (employee.empId < 0)
      return false;
    const employeeEmail = employee.primaryEmail.trim().toLowerCase();
    const currentEmail = this.auth.currentUserEmail().trim().toLowerCase();
    if (!employeeEmail || employeeEmail !== currentEmail)
      return false;
    const createdByUserId = Number(this.selectedGroup?.createdByUserId ?? 0);
    const currentUserId = Number(this.auth.currentUserId() ?? 0);
    const hasGroupAdminIds = (this.selectedGroup?.adminEmployeeIds ?? []).length > 0;
    return createdByUserId > 0 && currentUserId > 0 && createdByUserId === currentUserId || !hasGroupAdminIds;
  }
  resolveInviteError(err) {
    const errorValue = err?.error;
    if (typeof errorValue === "string" && errorValue.trim()) {
      return errorValue.trim();
    }
    if (errorValue && typeof errorValue === "object") {
      const obj = errorValue;
      const message = obj.message ?? obj.title;
      if (typeof message === "string" && message.trim()) {
        return message.trim();
      }
    }
    return "Unable to send request.";
  }
  get pendingInviteEmails() {
    return /* @__PURE__ */ new Set([
      ...this.localPendingInviteEmails,
      ...this.users.filter((user) => {
        const employeeId = Number(user.employeeId ?? 0);
        return employeeId > 0 && this.isPendingInvite(__spreadProps(__spreadValues({}, this.emptyCandidate()), { empId: employeeId, primaryEmail: user.email }));
      }).map((user) => user.email.trim().toLowerCase())
    ]);
  }
  localPendingInviteEmails = /* @__PURE__ */ new Set();
  userToInviteCandidate(user, index) {
    const nameParts = user.fullName.trim().split(/\s+/).filter(Boolean);
    return {
      empId: -1 * (Number(user.id) || index + 1),
      empCode: user.email,
      firstName: nameParts[0] || user.email,
      lastName: nameParts.length > 1 ? nameParts.slice(1).join(" ") : void 0,
      primaryEmail: user.email,
      departmentId: 0,
      designationId: 0,
      siteId: 0,
      profileImageDataUrl: user.profileImageDataUrl,
      isActive: user.isActive,
      inviteUserId: user.id
    };
  }
  emptyCandidate() {
    return {
      empId: 0,
      empCode: "",
      firstName: "",
      primaryEmail: "",
      departmentId: 0,
      designationId: 0,
      siteId: 0,
      isActive: true
    };
  }
  static \u0275fac = function AccountGroupAddMemberPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountGroupAddMemberPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountGroupAddMemberPageComponent, selectors: [["app-account-group-add-member-page"]], decls: 96, vars: 15, consts: [[1, "add-shell"], ["aria-label", "Breadcrumb", 1, "group-workspace-breadcrumb"], ["type", "button", 1, "workspace-sidebar-toggle", 3, "click"], ["aria-hidden", "true", 1, "material-symbols-outlined"], ["routerLink", "/account"], ["aria-hidden", "true"], [1, "suite-sidebar"], ["type", "button"], ["routerLink", "/account/groups"], ["routerLink", "/account/groups", 1, "active"], [1, "add-topbar"], ["type", "button", "routerLink", "/account/groups", "aria-label", "Close", 1, "close-btn"], ["aria-hidden", "true", 1, "top-tools"], [1, "avatar"], [1, "add-content", "invite-stage"], ["aria-labelledby", "invite-title", 1, "invite-dialog"], [1, "invite-dialog-head"], ["id", "invite-title"], ["type", "button", "routerLink", "/account/groups", "aria-label", "Close invite dialog", 1, "dialog-close"], [1, "invite-dialog-body"], [1, "dialog-field", "compact-field"], [1, "dialog-field"], [1, "dialog-search"], ["type", "text", "name", "employeeSearch", "placeholder", "Search by name or email address...", 3, "ngModelChange", "ngModel"], ["aria-label", "Matching people", 1, "candidate-list"], [1, "invited-block"], [1, "field-caption"], [1, "invite-chips"], ["type", "button", 1, "invite-chip"], [1, "no-selection"], [1, "dialog-field", "note-field"], ["name", "personalNote", "rows", "3", "placeholder", "Hey! We'd love for you to join our project team...", 3, "ngModelChange", "ngModel"], [1, "error-msg"], [1, "success-msg"], [1, "invite-dialog-actions"], ["type", "button", 1, "copy-link", 3, "click"], ["type", "button", "routerLink", "/account/groups", 1, "dialog-cancel"], ["type", "button", 1, "send-invitations", 3, "click", "disabled"], ["name", "selectedGroupId", 3, "ngModelChange", "ngModel"], [3, "ngValue"], ["type", "button", 1, "candidate-row", 3, "disabled"], [1, "empty-row"], ["type", "button", 1, "candidate-row", 3, "click", "disabled"], [1, "employee-avatar"], [3, "src", "alt"], [1, "employee-copy"], [1, "candidate-action"], ["type", "button", 1, "invite-chip", 3, "click"]], template: function AccountGroupAddMemberPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 0)(1, "nav", 1)(2, "button", 2);
      \u0275\u0275listener("click", function AccountGroupAddMemberPageComponent_Template_button_click_2_listener() {
        return ctx.toggleSidebar();
      });
      \u0275\u0275elementStart(3, "span", 3);
      \u0275\u0275text(4);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(5, "a", 4);
      \u0275\u0275text(6, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(7, "span", 5);
      \u0275\u0275text(8, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(9, "strong");
      \u0275\u0275text(10, "Group Invite");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(11, "aside", 6)(12, "strong");
      \u0275\u0275text(13, "Office Suite");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(14, "small");
      \u0275\u0275text(15, "Enterprise Edition");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(16, "button", 7)(17, "span", 3);
      \u0275\u0275text(18, "add");
      \u0275\u0275elementEnd();
      \u0275\u0275text(19, " New Message");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(20, "nav")(21, "a", 4)(22, "span", 3);
      \u0275\u0275text(23, "timeline");
      \u0275\u0275elementEnd();
      \u0275\u0275text(24, " Activity");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(25, "a", 8)(26, "span", 3);
      \u0275\u0275text(27, "chat");
      \u0275\u0275elementEnd();
      \u0275\u0275text(28, " Chat");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(29, "a", 9)(30, "span", 3);
      \u0275\u0275text(31, "groups");
      \u0275\u0275elementEnd();
      \u0275\u0275text(32, " Teams");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(33, "a", 4)(34, "span", 3);
      \u0275\u0275text(35, "calendar_month");
      \u0275\u0275elementEnd();
      \u0275\u0275text(36, " Calendar");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(37, "header", 10)(38, "button", 11)(39, "span", 3);
      \u0275\u0275text(40, "close");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(41, "h1");
      \u0275\u0275text(42, "Add Employee to Group");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(43, "div", 12)(44, "span");
      \u0275\u0275text(45, "?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(46, "span");
      \u0275\u0275text(47, "*");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(48, "span", 13);
      \u0275\u0275text(49, "PV");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(50, "main", 14)(51, "section", 15)(52, "header", 16)(53, "div")(54, "h2", 17);
      \u0275\u0275text(55, "Invite Team Members");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(56, "p");
      \u0275\u0275text(57);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(58, "button", 18);
      \u0275\u0275text(59, "\xD7");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(60, "div", 19);
      \u0275\u0275conditionalCreate(61, AccountGroupAddMemberPageComponent_Conditional_61_Template, 6, 1, "label", 20);
      \u0275\u0275elementStart(62, "label", 21)(63, "span");
      \u0275\u0275text(64, "Add people");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(65, "div", 22)(66, "span", 5);
      \u0275\u0275text(67, "\u{1F50D}");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(68, "input", 23);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupAddMemberPageComponent_Template_input_ngModelChange_68_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.employeeSearch, $event) || (ctx.employeeSearch = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd()();
      \u0275\u0275conditionalCreate(69, AccountGroupAddMemberPageComponent_Conditional_69_Template, 4, 1, "div", 24);
      \u0275\u0275elementStart(70, "div", 25)(71, "span", 26);
      \u0275\u0275text(72);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(73, "div", 27);
      \u0275\u0275repeaterCreate(74, AccountGroupAddMemberPageComponent_For_75_Template, 4, 1, "button", 28, _forTrack0);
      \u0275\u0275conditionalCreate(76, AccountGroupAddMemberPageComponent_Conditional_76_Template, 2, 0, "span", 29);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(77, "label", 30)(78, "span");
      \u0275\u0275text(79, "Add a personal note ");
      \u0275\u0275elementStart(80, "small");
      \u0275\u0275text(81, "Optional");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(82, "textarea", 31);
      \u0275\u0275twoWayListener("ngModelChange", function AccountGroupAddMemberPageComponent_Template_textarea_ngModelChange_82_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.personalNote, $event) || (ctx.personalNote = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275conditionalCreate(83, AccountGroupAddMemberPageComponent_Conditional_83_Template, 2, 1, "p", 32);
      \u0275\u0275conditionalCreate(84, AccountGroupAddMemberPageComponent_Conditional_84_Template, 2, 1, "p", 33);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(85, "footer", 34)(86, "button", 35);
      \u0275\u0275listener("click", function AccountGroupAddMemberPageComponent_Template_button_click_86_listener() {
        return ctx.copyInvitationLink();
      });
      \u0275\u0275elementStart(87, "span", 3);
      \u0275\u0275text(88, "content_copy");
      \u0275\u0275elementEnd();
      \u0275\u0275text(89, " Copy invitation link");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(90, "button", 36);
      \u0275\u0275text(91, "Cancel");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(92, "button", 37);
      \u0275\u0275listener("click", function AccountGroupAddMemberPageComponent_Template_button_click_92_listener() {
        return ctx.sendSelectedInvites();
      });
      \u0275\u0275text(93);
      \u0275\u0275elementStart(94, "span", 5);
      \u0275\u0275text(95, "\u27A4");
      \u0275\u0275elementEnd()()()()()();
    }
    if (rf & 2) {
      \u0275\u0275classProp("sidebar-collapsed", ctx.sidebarCollapsed);
      \u0275\u0275advance(2);
      \u0275\u0275attribute("aria-label", ctx.sidebarCollapsed ? "Open group menu" : "Hide group menu");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.sidebarCollapsed ? "menu" : "chevron_left");
      \u0275\u0275advance(53);
      \u0275\u0275textInterpolate1("Expand the \u201C", ctx.selectedGroup?.name || "team", "\u201D group");
      \u0275\u0275advance(4);
      \u0275\u0275conditional(ctx.groups.length > 1 ? 61 : -1);
      \u0275\u0275advance(7);
      \u0275\u0275twoWayProperty("ngModel", ctx.employeeSearch);
      \u0275\u0275control();
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.employeeSearch.trim() ? 69 : -1);
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate1("Invited (", ctx.selectedCandidates.length, ")");
      \u0275\u0275advance(2);
      \u0275\u0275repeater(ctx.selectedCandidates);
      \u0275\u0275advance(2);
      \u0275\u0275conditional(ctx.selectedCandidates.length === 0 ? 76 : -1);
      \u0275\u0275advance(6);
      \u0275\u0275twoWayProperty("ngModel", ctx.personalNote);
      \u0275\u0275control();
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.error ? 83 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.success ? 84 : -1);
      \u0275\u0275advance(8);
      \u0275\u0275property("disabled", ctx.saving || ctx.selectedCandidates.length === 0);
      \u0275\u0275advance();
      \u0275\u0275textInterpolate1(" ", ctx.saving ? "Sending..." : "Send Invitations", " ");
    }
  }, dependencies: [CommonModule, FormsModule, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, SelectControlValueAccessor, NgControlStatus, NgModel, RouterLink], styles: ['\n[_nghost-%COMP%] {\n  display: block;\n  background: #fbf9f8;\n  color: #111827;\n  min-height: calc(100vh - 92px);\n  margin: -1.5rem;\n}\n.add-shell[_ngcontent-%COMP%] {\n  min-height: calc(100vh - 92px);\n  padding-bottom: 6rem;\n}\n.add-topbar[_ngcontent-%COMP%] {\n  height: 5rem;\n  border-bottom: 1px solid #c4cad9;\n  display: flex;\n  align-items: center;\n  gap: 1.5rem;\n  padding: 0 2rem;\n  background: #fff;\n}\n.close-btn[_ngcontent-%COMP%] {\n  border: 0;\n  background: transparent;\n  font-size: 1.2rem;\n  cursor: pointer;\n  color: #111827;\n}\nh1[_ngcontent-%COMP%] {\n  font-size: 1.75rem;\n  font-weight: 600;\n  margin: 0;\n  letter-spacing: 0;\n}\n.top-tools[_ngcontent-%COMP%] {\n  margin-left: auto;\n  display: flex;\n  align-items: center;\n  gap: 1.5rem;\n  color: #003da6;\n  font-weight: 800;\n  font-size: 1.2rem;\n}\n.avatar[_ngcontent-%COMP%] {\n  width: 2.5rem;\n  height: 2.5rem;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  background: #d7e6f7;\n  color: #0f2033;\n  border: 1px solid #b7c5dd;\n  font-size: .85rem;\n}\n.add-content[_ngcontent-%COMP%] {\n  max-width: 1240px;\n  margin: 2rem auto 0;\n  display: grid;\n  gap: 1.35rem;\n  padding: 0 1.25rem;\n}\n.group-panel[_ngcontent-%COMP%], \n.employee-card[_ngcontent-%COMP%] {\n  border: 1px solid #bcc6d9;\n  background: #fff;\n  border-radius: 8px;\n  box-shadow: 0 6px 18px rgba(15, 32, 51, .06);\n}\n.group-panel[_ngcontent-%COMP%] {\n  padding: 1.35rem;\n  display: grid;\n  grid-template-columns: minmax(260px, 360px) minmax(0, 1fr);\n  gap: 1.5rem;\n  align-items: end;\n}\n.select-card[_ngcontent-%COMP%]   span[_ngcontent-%COMP%], \n.stat-item[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  display: block;\n  font-size: .9rem;\n  margin-bottom: .55rem;\n  color: #475569;\n  font-weight: 700;\n}\nselect[_ngcontent-%COMP%] {\n  width: 100%;\n  min-height: 3.75rem;\n  border: 1px solid #687386;\n  border-radius: 8px;\n  background: #f7f7f7;\n  padding: 0 1rem;\n  font-size: 1rem;\n  color: #111827;\n}\n.group-stats[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: .8rem;\n}\n.stat-item[_ngcontent-%COMP%] {\n  min-height: 3.75rem;\n  border: 1px solid #d4dbe8;\n  border-radius: 8px;\n  padding: .65rem .8rem;\n  background: #fbfcfe;\n}\n.stat-item[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 1.05rem;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.employee-card[_ngcontent-%COMP%] {\n  overflow: hidden;\n}\n.employee-toolbar[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 1rem;\n  padding: 1.35rem 1.25rem;\n  border-bottom: 1px solid #bcc6d9;\n}\n.employee-search[_ngcontent-%COMP%] {\n  flex: 1;\n  display: flex;\n  align-items: center;\n  gap: .65rem;\n  background: #f0eeee;\n  border-radius: 999px;\n  padding: 0 .95rem;\n}\n.employee-search[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: 1.3rem;\n  color: #263244;\n}\n.employee-search[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  border: 0;\n  outline: 0;\n  background: transparent;\n  min-height: 3rem;\n  width: 100%;\n  font-size: 1rem;\n  color: #111827;\n}\n.filter-btn[_ngcontent-%COMP%] {\n  border: 0;\n  background: transparent;\n  color: #003da6;\n  font-weight: 600;\n  font-size: 1rem;\n  cursor: pointer;\n}\n.table-wrap[_ngcontent-%COMP%] {\n  overflow: auto;\n}\ntable[_ngcontent-%COMP%] {\n  width: 100%;\n  border-collapse: collapse;\n  table-layout: fixed;\n}\nth[_ngcontent-%COMP%], \ntd[_ngcontent-%COMP%] {\n  border-bottom: 1px solid #d7deea;\n  padding: 1rem 1.25rem;\n  text-align: left;\n  vertical-align: middle;\n}\nth[_ngcontent-%COMP%] {\n  font-size: .88rem;\n  color: #475569;\n  text-transform: uppercase;\n  letter-spacing: 0;\n  font-weight: 800;\n  background: #f8fafc;\n}\nth[_ngcontent-%COMP%]:nth-child(1) {\n  width: 52%;\n}\nth[_ngcontent-%COMP%]:nth-child(2) {\n  width: 25%;\n}\nth[_ngcontent-%COMP%]:nth-child(3) {\n  width: 23%;\n}\n.action-head[_ngcontent-%COMP%], \n.action-cell[_ngcontent-%COMP%] {\n  text-align: right;\n}\n.employee-cell[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 3rem minmax(0, 1fr);\n  align-items: center;\n  gap: 1rem;\n  min-width: 0;\n}\n.employee-avatar[_ngcontent-%COMP%] {\n  width: 3rem;\n  height: 3rem;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  background: #87cdf3;\n  color: #07324a;\n  font-weight: 800;\n  overflow: hidden;\n}\n.employee-avatar[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n  display: block;\n}\n.employee-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 1.05rem;\n  font-weight: 600;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.employee-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block;\n  color: #1f2937;\n  margin-top: .25rem;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.team-chip[_ngcontent-%COMP%] {\n  display: inline-flex;\n  background: #e4e4e6;\n  border-radius: 999px;\n  padding: .42rem .75rem;\n  color: #303642;\n  white-space: nowrap;\n}\n.team-chip.admin-chip[_ngcontent-%COMP%] {\n  background: #e8f0ff;\n  color: #003da6;\n  font-weight: 700;\n}\n.empty-row[_ngcontent-%COMP%] {\n  padding: 1.25rem;\n  color: #5f6b7e;\n  margin: 0;\n}\n.row-action[_ngcontent-%COMP%] {\n  min-width: 7.5rem;\n  min-height: 2.4rem;\n  border: 0;\n  border-radius: 999px;\n  background: #0b49ad;\n  color: #fff;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 8px 18px rgba(0, 61, 166, .18);\n}\n.row-action.status-action[_ngcontent-%COMP%] {\n  background: #eef2f7;\n  color: #475569;\n  box-shadow: none;\n}\n.row-action[_ngcontent-%COMP%]:disabled {\n  opacity: .55;\n  cursor: not-allowed;\n}\n.action-bar[_ngcontent-%COMP%] {\n  position: fixed;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  height: 5.25rem;\n  background: #fff;\n  border-top: 1px solid #c4cad9;\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 1.25rem;\n  padding: 0 2.5rem;\n  z-index: 20;\n}\n.cancel-action[_ngcontent-%COMP%] {\n  min-width: 9.5rem;\n  min-height: 3.15rem;\n  border-radius: 999px;\n  font-size: 1.05rem;\n  cursor: pointer;\n  background: #fff;\n  border: 1px solid #687386;\n  color: #003da6;\n}\n.error-msg[_ngcontent-%COMP%], \n.success-msg[_ngcontent-%COMP%] {\n  margin: 0;\n  padding: .85rem 1rem;\n  border-radius: 8px;\n}\n.error-msg[_ngcontent-%COMP%] {\n  background: #fff1f2;\n  color: #b91c1c;\n}\n.success-msg[_ngcontent-%COMP%] {\n  background: #ecfdf5;\n  color: #047857;\n}\n@media (max-width: 900px) {\n  [_nghost-%COMP%] {\n    margin: -1rem;\n  }\n  .add-content[_ngcontent-%COMP%] {\n    margin-top: 1.5rem;\n  }\n  .group-panel[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .group-stats[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n  th[_ngcontent-%COMP%], \n   td[_ngcontent-%COMP%] {\n    padding: .85rem;\n  }\n  .action-bar[_ngcontent-%COMP%] {\n    padding: 0 1rem;\n  }\n}\n@media (max-width: 640px) {\n  .group-stats[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  table[_ngcontent-%COMP%] {\n    min-width: 660px;\n  }\n}\n[_nghost-%COMP%] {\n  background: #eef2fa;\n}\n.add-shell[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 178px minmax(0, 1fr);\n  min-height: calc(100vh - 92px);\n  background: #eef2fa;\n}\n.suite-sidebar[_ngcontent-%COMP%] {\n  grid-row: 1/4;\n  background: #061d53;\n  color: #fff;\n  padding: 1.25rem .7rem;\n  display: grid;\n  align-content: start;\n  gap: .2rem;\n}\n.suite-sidebar[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 1rem;\n  padding: .25rem .6rem;\n}\n.suite-sidebar[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #aabbdc;\n  font-size: .64rem;\n  padding: 0 .6rem;\n}\n.suite-sidebar[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  margin: 1.2rem .35rem 1rem;\n  border: 0;\n  border-radius: 6px;\n  background: #2563eb;\n  color: #fff;\n  min-height: 30px;\n  font-size: .72rem;\n  font-weight: 800;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .2rem;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  padding: .62rem .7rem;\n  border-radius: 4px;\n  color: #aabbdc;\n  text-decoration: none;\n  font-size: .76rem;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a.active[_ngcontent-%COMP%], \n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:hover {\n  background: #173a7c;\n  color: #fff;\n}\n.add-topbar[_ngcontent-%COMP%], \n.add-content[_ngcontent-%COMP%], \n.action-bar[_ngcontent-%COMP%] {\n  grid-column: 2;\n}\n.add-topbar[_ngcontent-%COMP%] {\n  height: 58px;\n  padding: 0 1.25rem;\n  background: #fff;\n}\n.add-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  font-size: 1.1rem;\n}\n.add-content[_ngcontent-%COMP%] {\n  max-width: 780px;\n  margin: 1.5rem auto;\n}\n.group-panel[_ngcontent-%COMP%] {\n  border: 1px solid #d5ddeb;\n  background: #eef3ff;\n  border-radius: 8px;\n  box-shadow: none;\n  padding: 1rem;\n}\n.employee-card[_ngcontent-%COMP%] {\n  border: 1px solid #d5ddeb;\n  border-radius: 8px;\n  box-shadow: 0 14px 32px rgba(15, 23, 42, .08);\n}\n.employee-toolbar[_ngcontent-%COMP%] {\n  padding: .9rem;\n}\n.employee-search[_ngcontent-%COMP%] {\n  height: 38px;\n  background: #f1f4fb;\n  border: 1px solid #d5ddeb;\n}\n.employee-search[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  font-size: .8rem;\n}\n.employee-card[_ngcontent-%COMP%]   th[_ngcontent-%COMP%] {\n  font-size: .68rem;\n  background: #f8faff;\n}\n.employee-card[_ngcontent-%COMP%]   td[_ngcontent-%COMP%] {\n  font-size: .78rem;\n  padding: .75rem .9rem;\n}\n.employee-avatar[_ngcontent-%COMP%] {\n  width: 32px;\n  height: 32px;\n}\n.employee-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: .8rem;\n}\n.employee-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  font-size: .7rem;\n}\n.row-action[_ngcontent-%COMP%] {\n  min-height: 32px;\n  min-width: 6rem;\n  font-size: .7rem;\n  box-shadow: none;\n}\n.action-bar[_ngcontent-%COMP%] {\n  position: static;\n  height: auto;\n  background: transparent;\n  border: 0;\n  padding: 1rem;\n  justify-content: flex-end;\n}\n@media (max-width: 900px) {\n  .add-shell[_ngcontent-%COMP%] {\n    display: block;\n  }\n  .suite-sidebar[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .add-topbar[_ngcontent-%COMP%], \n   .add-content[_ngcontent-%COMP%], \n   .action-bar[_ngcontent-%COMP%] {\n    grid-column: auto;\n  }\n}\n[_nghost-%COMP%] {\n  display: block !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  margin: 0 !important;\n  background: #f4f7fb !important;\n  color: #07111f !important;\n  font-family:\n    Inter,\n    ui-sans-serif,\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    sans-serif !important;\n}\n.add-shell[_ngcontent-%COMP%] {\n  --%NS%blue:#075ec8;\n  --%NS%blue-2:#2f75ed;\n  --%NS%line:#aeb7c5;\n  height: 100% !important;\n  min-height: 0 !important;\n  display: grid !important;\n  grid-template-columns: clamp(190px, 20.5vw, 260px) minmax(0, 1fr) !important;\n  grid-template-rows: 66px minmax(0, 1fr) auto !important;\n  background:\n    linear-gradient(\n      135deg,\n      #f7faff 0%,\n      #f9fbfe 55%,\n      #eef6ff 100%) !important;\n  padding: 0 !important;\n  overflow: hidden !important;\n}\n.suite-sidebar[_ngcontent-%COMP%] {\n  grid-row: 1/4 !important;\n  background: #f1f3f6 !important;\n  color: #07111f !important;\n  border-right: 1px solid var(--%NS%line) !important;\n  padding: 28px !important;\n  display: flex !important;\n  flex-direction: column !important;\n  gap: 0 !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]:before {\n  content: "\\25a3";\n  width: 44px;\n  height: 44px;\n  border-radius: 8px;\n  background: #050505;\n  color: #fff;\n  display: grid;\n  place-items: center;\n  font-size: 20px;\n  font-weight: 900;\n  margin-bottom: 12px;\n}\n.suite-sidebar[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 22px !important;\n  line-height: 1 !important;\n  padding: 0 !important;\n  color: #07111f !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  margin: 6px 0 38px !important;\n  padding: 0 !important;\n  color: #263449 !important;\n  font-size: 11px !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 0 !important;\n  height: 48px !important;\n  border-radius: 7px !important;\n  background: var(--%NS%blue) !important;\n  color: #fff !important;\n  font-weight: 800 !important;\n  margin: 0 0 42px !important;\n  box-shadow: none !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 8px !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  min-height: 42px !important;\n  border-radius: 8px !important;\n  color: #243347 !important;\n  text-decoration: none !important;\n  padding: 0 14px !important;\n  display: flex !important;\n  align-items: center !important;\n  font-size: 15px !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a.active[_ngcontent-%COMP%], \n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:hover {\n  background: var(--%NS%blue-2) !important;\n  color: #fff !important;\n}\n.add-topbar[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  height: 66px !important;\n  background: rgba(255, 255, 255, .72) !important;\n  border-bottom: 1px solid var(--%NS%line) !important;\n  padding: 0 28px 0 42px !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 18px !important;\n}\n.close-btn[_ngcontent-%COMP%] {\n  width: 40px !important;\n  height: 40px !important;\n  border: 0 !important;\n  background: transparent !important;\n  color: #12223a !important;\n  box-shadow: none !important;\n}\n.add-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  font-size: 23px !important;\n  font-weight: 800 !important;\n  color: #07111f !important;\n}\n.top-tools[_ngcontent-%COMP%] {\n  margin-left: auto !important;\n  color: #12223a !important;\n  gap: 16px !important;\n}\n.top-tools[_ngcontent-%COMP%]   .avatar[_ngcontent-%COMP%] {\n  width: 34px !important;\n  height: 34px !important;\n  border-radius: 50% !important;\n  border: 2px solid #edf2f7 !important;\n  background:\n    linear-gradient(\n      135deg,\n      #f8d7bd,\n      #45545d) !important;\n  color: #fff !important;\n}\n.add-content[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  max-width: none !important;\n  margin: 0 !important;\n  padding: 42px 36px 24px !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) 340px !important;\n  gap: 26px !important;\n  align-items: start !important;\n  overflow: auto !important;\n}\n.group-panel[_ngcontent-%COMP%] {\n  grid-column: 1/-1 !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  padding: 26px !important;\n  display: grid !important;\n  grid-template-columns: 280px minmax(0, 1fr) !important;\n  gap: 24px !important;\n}\n.select-card[_ngcontent-%COMP%]   span[_ngcontent-%COMP%], \n.stat-item[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: #8b96a7 !important;\n  text-transform: uppercase !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n}\n.select-card[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n  min-height: 42px !important;\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  padding: 0 14px !important;\n}\n.group-stats[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-columns: repeat(4, minmax(0, 1fr)) !important;\n  gap: 18px !important;\n}\n.stat-item[_ngcontent-%COMP%] {\n  min-height: 88px !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #f7f9fc !important;\n  padding: 16px !important;\n}\n.stat-item[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 22px !important;\n  color: #07111f !important;\n}\n.employee-card[_ngcontent-%COMP%] {\n  grid-column: 1 !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  overflow: hidden !important;\n}\n.employee-toolbar[_ngcontent-%COMP%] {\n  padding: 22px !important;\n  border-bottom: 1px solid #e3e8f0 !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) auto !important;\n  gap: 16px !important;\n}\n.employee-search[_ngcontent-%COMP%] {\n  height: 42px !important;\n  min-height: 42px !important;\n  border: 1px solid var(--%NS%line) !important;\n  border-radius: 8px !important;\n  background: #f1f3f6 !important;\n  box-shadow: none !important;\n  display: grid !important;\n  grid-template-columns: 34px minmax(0, 1fr) !important;\n  padding: 0 12px !important;\n}\n.employee-search[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  height: auto !important;\n  min-height: 0 !important;\n  border: 0 !important;\n  background: transparent !important;\n  box-shadow: none !important;\n  padding: 0 !important;\n  font-size: 14px !important;\n}\n.filter-btn[_ngcontent-%COMP%] {\n  min-height: 42px !important;\n  border: 1px solid var(--%NS%line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  padding: 0 18px !important;\n  font-weight: 800 !important;\n  box-shadow: none !important;\n}\ntable[_ngcontent-%COMP%] {\n  width: 100% !important;\n  border-collapse: collapse !important;\n  table-layout: fixed !important;\n}\nth[_ngcontent-%COMP%] {\n  background: #f7f9fc !important;\n  color: #2d3b50 !important;\n  text-transform: uppercase !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n}\nth[_ngcontent-%COMP%], \ntd[_ngcontent-%COMP%] {\n  border-bottom: 1px solid #e3e8f0 !important;\n  padding: 16px 22px !important;\n}\n.employee-avatar[_ngcontent-%COMP%] {\n  width: 42px !important;\n  height: 42px !important;\n  border-radius: 6px !important;\n  background:\n    linear-gradient(\n      135deg,\n      #d8e6f8,\n      #425d78) !important;\n  color: #fff !important;\n}\n.employee-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 15px !important;\n  font-weight: 900 !important;\n}\n.employee-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #506078 !important;\n}\n.team-chip[_ngcontent-%COMP%] {\n  border-radius: 999px !important;\n  background: #edf3fb !important;\n  border: 1px solid #d7e0ec !important;\n  color: #2d3b50 !important;\n  font-weight: 800 !important;\n}\n.row-action[_ngcontent-%COMP%] {\n  min-height: 42px !important;\n  min-width: 110px !important;\n  border: 0 !important;\n  border-radius: 8px !important;\n  background: var(--%NS%blue) !important;\n  color: #fff !important;\n  box-shadow: 0 3px 8px rgba(7, 94, 200, .22) !important;\n  font-weight: 800 !important;\n}\n.row-action.status-action[_ngcontent-%COMP%] {\n  background: #eef1f5 !important;\n  color: #07111f !important;\n  box-shadow: none !important;\n}\n.employee-card[_ngcontent-%COMP%]:after {\n  content: "Invite selected people with a short note, then send requests from the action column.";\n  display: block;\n  margin: 0 22px 22px;\n  border: 1px solid #c5ceda;\n  border-radius: 10px;\n  background: #f0f5ff;\n  color: #35435a;\n  padding: 18px;\n  font-size: 14px;\n}\n.error-msg[_ngcontent-%COMP%], \n.success-msg[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  border: 1px solid #c5ceda !important;\n  color: #07111f !important;\n  box-shadow: none !important;\n}\n.success-msg[_ngcontent-%COMP%] {\n  color: #047857 !important;\n}\n.error-msg[_ngcontent-%COMP%] {\n  color: #b91c1c !important;\n}\n.action-bar[_ngcontent-%COMP%] {\n  grid-column: 2 !important;\n  position: static !important;\n  height: auto !important;\n  background: transparent !important;\n  border: 0 !important;\n  padding: 0 36px 40px !important;\n  justify-content: flex-end !important;\n}\n.cancel-action[_ngcontent-%COMP%] {\n  min-height: 42px !important;\n  border: 1px solid var(--%NS%line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  padding: 0 18px !important;\n  font-weight: 800 !important;\n  box-shadow: none !important;\n}\n.invite-stage[_ngcontent-%COMP%] {\n  display: grid !important;\n  place-items: center !important;\n  padding: 48px !important;\n  background:\n    radial-gradient(\n      circle at 20% 90%,\n      rgba(207, 228, 255, .72),\n      transparent 35%),\n    #f8fafc !important;\n}\n.invite-dialog[_ngcontent-%COMP%] {\n  width: min(680px, 100%) !important;\n  border: 1px solid #d8dee8 !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: 0 18px 34px rgba(24, 39, 58, .18) !important;\n  overflow: hidden !important;\n}\n.invite-dialog-head[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: flex-start !important;\n  justify-content: space-between !important;\n  gap: 20px !important;\n  padding: 28px 32px 24px !important;\n  border-bottom: 1px solid #e3e8ef !important;\n}\n.invite-dialog-head[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0 0 4px !important;\n  font-size: 24px !important;\n  font-weight: 900 !important;\n}\n.invite-dialog-head[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0 !important;\n  color: #263449 !important;\n  font-size: 13px !important;\n}\n.dialog-close[_ngcontent-%COMP%] {\n  width: 36px !important;\n  height: 36px !important;\n  padding: 0 !important;\n  border: 0 !important;\n  background: transparent !important;\n  color: #172033 !important;\n  box-shadow: none !important;\n  font-size: 27px !important;\n  font-weight: 400 !important;\n}\n.invite-dialog-body[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 22px !important;\n  padding: 28px 32px 30px !important;\n}\n.dialog-field[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 8px !important;\n}\n.dialog-field[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%], \n.field-caption[_ngcontent-%COMP%] {\n  color: #23324a !important;\n  text-transform: uppercase !important;\n  font-size: 11px !important;\n  font-weight: 900 !important;\n  letter-spacing: .04em !important;\n}\n.compact-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%] {\n  height: 42px !important;\n  border: 1px solid #c7d0dd !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n  padding: 0 12px !important;\n}\n.dialog-search[_ngcontent-%COMP%] {\n  height: 48px !important;\n  border: 1px solid #c7d0dd !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n  display: grid !important;\n  grid-template-columns: 38px minmax(0, 1fr) !important;\n  align-items: center !important;\n  padding: 0 12px !important;\n  color: #8895aa !important;\n}\n.dialog-search[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  height: auto !important;\n  min-height: 0 !important;\n  border: 0 !important;\n  outline: 0 !important;\n  box-shadow: none !important;\n  background: transparent !important;\n  padding: 0 !important;\n  font-size: 14px !important;\n}\n.candidate-list[_ngcontent-%COMP%] {\n  margin-top: -14px !important;\n  border: 1px solid #d7dee8 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  max-height: 190px !important;\n  overflow: auto !important;\n  box-shadow: 0 12px 24px rgba(24, 39, 58, .12) !important;\n}\n.candidate-row[_ngcontent-%COMP%] {\n  width: 100% !important;\n  min-height: 62px !important;\n  display: grid !important;\n  grid-template-columns: 38px minmax(0, 1fr) auto !important;\n  gap: 12px !important;\n  justify-content: initial !important;\n  text-align: left !important;\n  padding: 10px 14px !important;\n  border: 0 !important;\n  border-bottom: 1px solid #edf0f4 !important;\n  border-radius: 0 !important;\n  background: #fff !important;\n  color: #172033 !important;\n  box-shadow: none !important;\n}\n.candidate-row[_ngcontent-%COMP%]:hover {\n  background: #f3f7fd !important;\n  color: #172033 !important;\n}\n.candidate-row[_ngcontent-%COMP%]:disabled {\n  opacity: .58 !important;\n}\n.candidate-action[_ngcontent-%COMP%] {\n  color: #075ec8 !important;\n  font-weight: 900 !important;\n}\n.employee-avatar[_ngcontent-%COMP%] {\n  width: 38px !important;\n  height: 38px !important;\n}\n.employee-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n.employee-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block !important;\n}\n.employee-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 13px !important;\n}\n.employee-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  font-size: 11px !important;\n  color: #64748b !important;\n}\n.invited-block[_ngcontent-%COMP%] {\n  display: grid !important;\n  gap: 10px !important;\n}\n.invite-chips[_ngcontent-%COMP%] {\n  display: flex !important;\n  flex-wrap: wrap !important;\n  gap: 8px !important;\n  min-height: 30px !important;\n}\n.invite-chip[_ngcontent-%COMP%] {\n  min-height: 30px !important;\n  border: 1px solid #d5deea !important;\n  border-radius: 999px !important;\n  background: #edf3fa !important;\n  color: #172033 !important;\n  box-shadow: none !important;\n  padding: 4px 12px !important;\n  font-size: 12px !important;\n  font-weight: 600 !important;\n}\n.invite-chip[_ngcontent-%COMP%]:hover {\n  background: #e3ebf6 !important;\n  color: #172033 !important;\n}\n.invite-chip[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: #7590b5 !important;\n  font-size: 16px !important;\n}\n.no-selection[_ngcontent-%COMP%] {\n  color: #8490a3 !important;\n  font-size: 12px !important;\n}\n.note-field[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  display: flex !important;\n  justify-content: space-between !important;\n}\n.note-field[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #70809a !important;\n  text-transform: none !important;\n  font-weight: 500 !important;\n}\n.note-field[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%] {\n  width: 100% !important;\n  min-height: 84px !important;\n  resize: vertical !important;\n  border: 1px solid #c7d0dd !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n  padding: 13px 16px !important;\n  outline-color: var(--%NS%blue) !important;\n  font-size: 13px !important;\n}\n.invite-dialog-actions[_ngcontent-%COMP%] {\n  display: grid !important;\n  grid-template-columns: 1fr auto auto !important;\n  align-items: center !important;\n  gap: 18px !important;\n  padding: 22px 32px !important;\n  border-top: 1px solid #e3e8ef !important;\n  background: #f9fafc !important;\n}\n.copy-link[_ngcontent-%COMP%], \n.dialog-cancel[_ngcontent-%COMP%] {\n  border: 0 !important;\n  background: transparent !important;\n  color: #172033 !important;\n  box-shadow: none !important;\n  font-size: 12px !important;\n}\n.copy-link[_ngcontent-%COMP%] {\n  justify-self: start !important;\n  text-decoration: underline !important;\n}\n.send-invitations[_ngcontent-%COMP%] {\n  min-height: 42px !important;\n  border: 0 !important;\n  border-radius: 7px !important;\n  background: var(--%NS%blue) !important;\n  color: #fff !important;\n  box-shadow: none !important;\n  padding: 0 22px !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n}\n.send-invitations[_ngcontent-%COMP%]:disabled {\n  background: #93a4ba !important;\n  color: #fff !important;\n  cursor: not-allowed !important;\n}\n@media (max-width: 1100px) {\n  .add-shell[_ngcontent-%COMP%] {\n    grid-template-columns: 86px minmax(0, 1fr) !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%] {\n    padding: 18px 10px !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n   .suite-sidebar[_ngcontent-%COMP%]   small[_ngcontent-%COMP%], \n   .suite-sidebar[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%]:before {\n    margin: 0 auto 28px !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n    justify-content: center !important;\n    font-size: 0 !important;\n  }\n  .add-content[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n    padding: 28px 18px !important;\n  }\n  .group-panel[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr !important;\n  }\n  .group-stats[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;\n  }\n}\n@media (max-width: 700px) {\n  [_nghost-%COMP%] {\n    margin: 0 !important;\n  }\n  .add-shell[_ngcontent-%COMP%] {\n    display: block !important;\n    overflow: auto !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .add-topbar[_ngcontent-%COMP%] {\n    padding: 0 14px !important;\n  }\n  .invite-stage[_ngcontent-%COMP%] {\n    padding: 24px 14px !important;\n  }\n  .invite-dialog-actions[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr 1fr !important;\n    padding: 18px !important;\n  }\n  .copy-link[_ngcontent-%COMP%] {\n    grid-column: 1/-1 !important;\n  }\n  .invite-dialog-head[_ngcontent-%COMP%], \n   .invite-dialog-body[_ngcontent-%COMP%] {\n    padding-left: 20px !important;\n    padding-right: 20px !important;\n  }\n  .send-invitations[_ngcontent-%COMP%] {\n    padding: 0 12px !important;\n  }\n}\n.add-shell[_ngcontent-%COMP%] {\n  position: relative !important;\n}\n.add-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n  grid-template-columns: 72px minmax(0, 1fr) !important;\n}\n.workspace-sidebar-toggle[_ngcontent-%COMP%] {\n  position: absolute !important;\n  left: 225px !important;\n  top: 18px !important;\n  z-index: 40 !important;\n  width: 42px !important;\n  height: 42px !important;\n  border: 1px solid #fff !important;\n  border-radius: 9px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  padding: 0 !important;\n  box-shadow: 0 6px 18px rgba(15, 23, 42, .24) !important;\n  cursor: pointer !important;\n}\n.workspace-sidebar-toggle[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  width: 100% !important;\n  height: 100% !important;\n  color: inherit !important;\n  font-size: 25px !important;\n  font-weight: 900 !important;\n  line-height: 1 !important;\n  padding-bottom: 3px !important;\n}\n.sidebar-collapsed[_ngcontent-%COMP%]   .workspace-sidebar-toggle[_ngcontent-%COMP%] {\n  left: 36px !important;\n  transform: translateX(-50%) !important;\n}\n.sidebar-collapsed[_ngcontent-%COMP%]   .workspace-sidebar-toggle[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: 19px !important;\n  padding: 0 !important;\n}\n.sidebar-collapsed[_ngcontent-%COMP%]   .suite-sidebar[_ngcontent-%COMP%] {\n  width: 72px !important;\n  min-width: 72px !important;\n  padding: 18px 10px !important;\n  overflow: hidden !important;\n}\n.sidebar-collapsed[_ngcontent-%COMP%]   .suite-sidebar[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%], \n.sidebar-collapsed[_ngcontent-%COMP%]   .suite-sidebar[_ngcontent-%COMP%]   small[_ngcontent-%COMP%], \n.sidebar-collapsed[_ngcontent-%COMP%]   .suite-sidebar[_ngcontent-%COMP%]    > button[_ngcontent-%COMP%] {\n  visibility: hidden !important;\n}\n.sidebar-collapsed[_ngcontent-%COMP%]   .suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%] {\n  margin-top: 64px !important;\n  justify-items: center !important;\n}\n.sidebar-collapsed[_ngcontent-%COMP%]   .suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  width: 48px !important;\n  height: 48px !important;\n  padding: 0 !important;\n  justify-content: center !important;\n  font-size: 0 !important;\n}\n@media (max-width: 700px) {\n  .workspace-sidebar-toggle[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n}\n.add-shell[_ngcontent-%COMP%], \n.add-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n  grid-template-rows: 54px 66px minmax(0, 1fr) auto !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%] {\n  grid-column: 1/-1 !important;\n  grid-row: 1 !important;\n  height: 54px !important;\n  min-width: 0 !important;\n  padding: 0 22px !important;\n  border-bottom: 1px solid #d4dce9 !important;\n  background: #fff !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 9px !important;\n  color: #172033 !important;\n  font-size: 16px !important;\n  z-index: 41 !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #172033 !important;\n  text-decoration: none !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:hover {\n  text-decoration: underline !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]    > strong[_ngcontent-%COMP%] {\n  color: #e60000 !important;\n  font-weight: 500 !important;\n}\n.add-shell[_ngcontent-%COMP%]   .group-workspace-breadcrumb[_ngcontent-%COMP%]   .workspace-sidebar-toggle[_ngcontent-%COMP%] {\n  position: static !important;\n  left: auto !important;\n  top: auto !important;\n  transform: none !important;\n  z-index: auto !important;\n  width: 38px !important;\n  height: 38px !important;\n  min-width: 38px !important;\n  min-height: 38px !important;\n  margin: 0 10px 0 0 !important;\n  border: 1px solid #c7d0df !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  box-shadow: 0 3px 10px rgba(15, 23, 42, .10) !important;\n  display: flex !important;\n}\n.add-shell[_ngcontent-%COMP%]   .group-workspace-breadcrumb[_ngcontent-%COMP%]   .workspace-sidebar-toggle[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: 21px !important;\n  padding: 0 !important;\n}\n.suite-sidebar[_ngcontent-%COMP%] {\n  grid-row: 2/5 !important;\n}\n.add-topbar[_ngcontent-%COMP%] {\n  grid-row: 2 !important;\n}\n.add-content[_ngcontent-%COMP%] {\n  grid-row: 3 !important;\n}\n.action-bar[_ngcontent-%COMP%] {\n  grid-row: 4 !important;\n}\n@media (max-width: 700px) {\n  .add-shell[_ngcontent-%COMP%], \n   .add-shell.sidebar-collapsed[_ngcontent-%COMP%] {\n    display: grid !important;\n    grid-template-columns: 1fr !important;\n    grid-template-rows: 54px 66px minmax(0, 1fr) auto !important;\n  }\n  .group-workspace-breadcrumb[_ngcontent-%COMP%] {\n    padding: 0 14px !important;\n  }\n  .add-shell[_ngcontent-%COMP%]   .group-workspace-breadcrumb[_ngcontent-%COMP%]   .workspace-sidebar-toggle[_ngcontent-%COMP%] {\n    display: flex !important;\n  }\n  .suite-sidebar[_ngcontent-%COMP%] {\n    display: none !important;\n  }\n  .add-topbar[_ngcontent-%COMP%] {\n    grid-column: 1 !important;\n    grid-row: 2 !important;\n  }\n  .add-content[_ngcontent-%COMP%] {\n    grid-column: 1 !important;\n    grid-row: 3 !important;\n  }\n  .action-bar[_ngcontent-%COMP%] {\n    grid-column: 1 !important;\n    grid-row: 4 !important;\n  }\n}\n[_nghost-%COMP%] {\n  --%NS%office-navy:#12325b;\n  --%NS%office-blue:#2563a8;\n  --%NS%office-bg:#f4f6f8;\n  --%NS%office-line:#d9e0e8;\n  --%NS%office-text:#172033;\n  --%NS%office-muted:#5f6f82;\n}\n.add-shell[_ngcontent-%COMP%], \n.invite-stage[_ngcontent-%COMP%] {\n  background: var(--%NS%office-bg) !important;\n}\n.suite-sidebar[_ngcontent-%COMP%] {\n  background: var(--%NS%office-navy) !important;\n  border-color: #0d2749 !important;\n  color: #fff !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: #fff !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #c7d6e8 !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #dbe7f5 !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a.active[_ngcontent-%COMP%], \n.suite-sidebar[_ngcontent-%COMP%]   nav[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:hover {\n  background: #244a78 !important;\n}\n.suite-sidebar[_ngcontent-%COMP%]:before {\n  background: #fff !important;\n  color: var(--%NS%office-navy) !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%] {\n  border-color: var(--%NS%office-line) !important;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, .04) !important;\n}\n.group-workspace-breadcrumb[_ngcontent-%COMP%]    > strong[_ngcontent-%COMP%] {\n  color: var(--%NS%office-blue) !important;\n  font-weight: 700 !important;\n}\n.add-topbar[_ngcontent-%COMP%] {\n  background: #fff !important;\n  border-color: var(--%NS%office-line) !important;\n}\n.add-topbar[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  color: var(--%NS%office-text) !important;\n}\n.invite-dialog[_ngcontent-%COMP%] {\n  border-color: var(--%NS%office-line) !important;\n  border-radius: 8px !important;\n  box-shadow: 0 10px 28px rgba(15, 23, 42, .10) !important;\n}\n.invite-dialog-head[_ngcontent-%COMP%] {\n  background: #fff !important;\n  border-color: var(--%NS%office-line) !important;\n}\n.invite-dialog-head[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  font-size: 22px !important;\n  color: var(--%NS%office-text) !important;\n}\n.invite-dialog-head[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  font-size: 14px !important;\n  color: var(--%NS%office-muted) !important;\n}\n.dialog-field[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%], \n.field-caption[_ngcontent-%COMP%] {\n  font-size: 12px !important;\n  color: #344256 !important;\n}\n.dialog-search[_ngcontent-%COMP%], \n.compact-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], \n.note-field[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%] {\n  border-color: #bfc9d6 !important;\n  border-radius: 6px !important;\n}\n.dialog-search[_ngcontent-%COMP%]:focus-within {\n  border-color: var(--%NS%office-blue) !important;\n  box-shadow: 0 0 0 3px rgba(37, 99, 168, .14) !important;\n}\n.candidate-row[_ngcontent-%COMP%]:hover {\n  background: #f2f6fb !important;\n}\n.employee-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 14px !important;\n}\n.employee-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  font-size: 12px !important;\n}\n.invite-dialog-actions[_ngcontent-%COMP%] {\n  background: #f7f9fb !important;\n  border-color: var(--%NS%office-line) !important;\n}\n.copy-link[_ngcontent-%COMP%], \n.dialog-cancel[_ngcontent-%COMP%], \n.send-invitations[_ngcontent-%COMP%] {\n  font-size: 14px !important;\n}\n.send-invitations[_ngcontent-%COMP%] {\n  background: var(--%NS%office-blue) !important;\n  border-radius: 6px !important;\n}\nbutton[_ngcontent-%COMP%]:focus-visible, \na[_ngcontent-%COMP%]:focus-visible, \ninput[_ngcontent-%COMP%]:focus-visible, \nselect[_ngcontent-%COMP%]:focus-visible, \ntextarea[_ngcontent-%COMP%]:focus-visible {\n  outline: 3px solid rgba(37, 99, 168, .24) !important;\n  outline-offset: 2px !important;\n}\n/*# sourceMappingURL=account-group-add-member.page.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountGroupAddMemberPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-group-add-member-page", standalone: true, imports: [CommonModule, FormsModule, RouterLink], template: `
    <section class="add-shell" [class.sidebar-collapsed]="sidebarCollapsed">
      <nav class="group-workspace-breadcrumb" aria-label="Breadcrumb">
        <button type="button" class="workspace-sidebar-toggle" [attr.aria-label]="sidebarCollapsed ? 'Open group menu' : 'Hide group menu'" (click)="toggleSidebar()"><span class="material-symbols-outlined" aria-hidden="true">{{ sidebarCollapsed ? 'menu' : 'chevron_left' }}</span></button>
        <a routerLink="/account">Account</a>
        <span aria-hidden="true">/</span>
        <strong>Group Invite</strong>
      </nav>
      <aside class="suite-sidebar"><strong>Office Suite</strong><small>Enterprise Edition</small><button type="button"><span class="material-symbols-outlined" aria-hidden="true">add</span> New Message</button><nav><a routerLink="/account"><span class="material-symbols-outlined" aria-hidden="true">timeline</span> Activity</a><a routerLink="/account/groups"><span class="material-symbols-outlined" aria-hidden="true">chat</span> Chat</a><a class="active" routerLink="/account/groups"><span class="material-symbols-outlined" aria-hidden="true">groups</span> Teams</a><a routerLink="/account"><span class="material-symbols-outlined" aria-hidden="true">calendar_month</span> Calendar</a></nav></aside>
      <header class="add-topbar">
        <button type="button" class="close-btn" routerLink="/account/groups" aria-label="Close"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
        <h1>Add Employee to Group</h1>
        <div class="top-tools" aria-hidden="true">
          <span>?</span>
          <span>*</span>
          <span class="avatar">PV</span>
        </div>
      </header>

      <main class="add-content invite-stage">
        <section class="invite-dialog" aria-labelledby="invite-title">
          <header class="invite-dialog-head">
            <div>
              <h2 id="invite-title">Invite Team Members</h2>
              <p>Expand the \u201C{{ selectedGroup?.name || 'team' }}\u201D group</p>
            </div>
            <button type="button" class="dialog-close" routerLink="/account/groups" aria-label="Close invite dialog">&times;</button>
          </header>

          <div class="invite-dialog-body">
            @if (groups.length > 1) {
              <label class="dialog-field compact-field">
                <span>Group</span>
                <select name="selectedGroupId" [(ngModel)]="selectedGroupId">
                  @for (group of groups; track group.groupId) {
                    <option [ngValue]="group.groupId">{{ group.name }}</option>
                  }
                </select>
              </label>
            }

            <label class="dialog-field">
              <span>Add people</span>
              <div class="dialog-search">
                <span aria-hidden="true">&#128269;</span>
                <input type="text" name="employeeSearch" placeholder="Search by name or email address..." [(ngModel)]="employeeSearch" />
              </div>
            </label>

            @if (employeeSearch.trim()) {
              <div class="candidate-list" aria-label="Matching people">
                @for (employee of filteredEmployees; track employee.empId) {
                  <button type="button" class="candidate-row" [disabled]="employeeActionLabel(employee) !== 'Add Group'" (click)="toggleInviteCandidate(employee)">
                    <span class="employee-avatar">
                      @if (employeeImage(employee)) { <img [src]="employeeImage(employee)" [alt]="employeeName(employee)" /> }
                      @else { {{ initials(employee) }} }
                    </span>
                    <span class="employee-copy"><strong>{{ employeeName(employee) }}</strong><small>{{ employee.primaryEmail }}</small></span>
                    <span class="candidate-action">{{ isCandidateSelected(employee) ? 'Added' : employeeActionLabel(employee) === 'Add Group' ? '+' : employeeActionLabel(employee) }}</span>
                  </button>
                }
                @if (!loading && filteredEmployees.length === 0) { <p class="empty-row">No people match your search.</p> }
              </div>
            }

            <div class="invited-block">
              <span class="field-caption">Invited ({{ selectedCandidates.length }})</span>
              <div class="invite-chips">
                @for (employee of selectedCandidates; track employee.empId) {
                  <button type="button" class="invite-chip" (click)="toggleInviteCandidate(employee)">{{ employeeName(employee) }} <span>&times;</span></button>
                }
                @if (selectedCandidates.length === 0) { <span class="no-selection">No people selected yet</span> }
              </div>
            </div>

            <label class="dialog-field note-field">
              <span>Add a personal note <small>Optional</small></span>
              <textarea name="personalNote" rows="3" placeholder="Hey! We'd love for you to join our project team..." [(ngModel)]="personalNote"></textarea>
            </label>

            @if (error) { <p class="error-msg">{{ error }}</p> }
            @if (success) { <p class="success-msg">{{ success }}</p> }
          </div>

          <footer class="invite-dialog-actions">
            <button type="button" class="copy-link" (click)="copyInvitationLink()"><span class="material-symbols-outlined" aria-hidden="true">content_copy</span> Copy invitation link</button>
            <button type="button" class="dialog-cancel" routerLink="/account/groups">Cancel</button>
            <button type="button" class="send-invitations" [disabled]="saving || selectedCandidates.length === 0" (click)="sendSelectedInvites()">
              {{ saving ? 'Sending...' : 'Send Invitations' }} <span aria-hidden="true">&#10148;</span>
            </button>
          </footer>
        </section>
      </main>
    </section>
  `, styles: ['/* angular:styles/component:css;8d2f416175b72a984e8f58786d4502ab7adee2781e6c03243e9282990944cc99;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-group-add-member.page.ts */\n:host {\n  display: block;\n  background: #fbf9f8;\n  color: #111827;\n  min-height: calc(100vh - 92px);\n  margin: -1.5rem;\n}\n.add-shell {\n  min-height: calc(100vh - 92px);\n  padding-bottom: 6rem;\n}\n.add-topbar {\n  height: 5rem;\n  border-bottom: 1px solid #c4cad9;\n  display: flex;\n  align-items: center;\n  gap: 1.5rem;\n  padding: 0 2rem;\n  background: #fff;\n}\n.close-btn {\n  border: 0;\n  background: transparent;\n  font-size: 1.2rem;\n  cursor: pointer;\n  color: #111827;\n}\nh1 {\n  font-size: 1.75rem;\n  font-weight: 600;\n  margin: 0;\n  letter-spacing: 0;\n}\n.top-tools {\n  margin-left: auto;\n  display: flex;\n  align-items: center;\n  gap: 1.5rem;\n  color: #003da6;\n  font-weight: 800;\n  font-size: 1.2rem;\n}\n.avatar {\n  width: 2.5rem;\n  height: 2.5rem;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  background: #d7e6f7;\n  color: #0f2033;\n  border: 1px solid #b7c5dd;\n  font-size: .85rem;\n}\n.add-content {\n  max-width: 1240px;\n  margin: 2rem auto 0;\n  display: grid;\n  gap: 1.35rem;\n  padding: 0 1.25rem;\n}\n.group-panel,\n.employee-card {\n  border: 1px solid #bcc6d9;\n  background: #fff;\n  border-radius: 8px;\n  box-shadow: 0 6px 18px rgba(15, 32, 51, .06);\n}\n.group-panel {\n  padding: 1.35rem;\n  display: grid;\n  grid-template-columns: minmax(260px, 360px) minmax(0, 1fr);\n  gap: 1.5rem;\n  align-items: end;\n}\n.select-card span,\n.stat-item span {\n  display: block;\n  font-size: .9rem;\n  margin-bottom: .55rem;\n  color: #475569;\n  font-weight: 700;\n}\nselect {\n  width: 100%;\n  min-height: 3.75rem;\n  border: 1px solid #687386;\n  border-radius: 8px;\n  background: #f7f7f7;\n  padding: 0 1rem;\n  font-size: 1rem;\n  color: #111827;\n}\n.group-stats {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: .8rem;\n}\n.stat-item {\n  min-height: 3.75rem;\n  border: 1px solid #d4dbe8;\n  border-radius: 8px;\n  padding: .65rem .8rem;\n  background: #fbfcfe;\n}\n.stat-item strong {\n  display: block;\n  font-size: 1.05rem;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.employee-card {\n  overflow: hidden;\n}\n.employee-toolbar {\n  display: flex;\n  align-items: center;\n  gap: 1rem;\n  padding: 1.35rem 1.25rem;\n  border-bottom: 1px solid #bcc6d9;\n}\n.employee-search {\n  flex: 1;\n  display: flex;\n  align-items: center;\n  gap: .65rem;\n  background: #f0eeee;\n  border-radius: 999px;\n  padding: 0 .95rem;\n}\n.employee-search span {\n  font-size: 1.3rem;\n  color: #263244;\n}\n.employee-search input {\n  border: 0;\n  outline: 0;\n  background: transparent;\n  min-height: 3rem;\n  width: 100%;\n  font-size: 1rem;\n  color: #111827;\n}\n.filter-btn {\n  border: 0;\n  background: transparent;\n  color: #003da6;\n  font-weight: 600;\n  font-size: 1rem;\n  cursor: pointer;\n}\n.table-wrap {\n  overflow: auto;\n}\ntable {\n  width: 100%;\n  border-collapse: collapse;\n  table-layout: fixed;\n}\nth,\ntd {\n  border-bottom: 1px solid #d7deea;\n  padding: 1rem 1.25rem;\n  text-align: left;\n  vertical-align: middle;\n}\nth {\n  font-size: .88rem;\n  color: #475569;\n  text-transform: uppercase;\n  letter-spacing: 0;\n  font-weight: 800;\n  background: #f8fafc;\n}\nth:nth-child(1) {\n  width: 52%;\n}\nth:nth-child(2) {\n  width: 25%;\n}\nth:nth-child(3) {\n  width: 23%;\n}\n.action-head,\n.action-cell {\n  text-align: right;\n}\n.employee-cell {\n  display: grid;\n  grid-template-columns: 3rem minmax(0, 1fr);\n  align-items: center;\n  gap: 1rem;\n  min-width: 0;\n}\n.employee-avatar {\n  width: 3rem;\n  height: 3rem;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  background: #87cdf3;\n  color: #07324a;\n  font-weight: 800;\n  overflow: hidden;\n}\n.employee-avatar img {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n  display: block;\n}\n.employee-copy strong {\n  display: block;\n  font-size: 1.05rem;\n  font-weight: 600;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.employee-copy small {\n  display: block;\n  color: #1f2937;\n  margin-top: .25rem;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.team-chip {\n  display: inline-flex;\n  background: #e4e4e6;\n  border-radius: 999px;\n  padding: .42rem .75rem;\n  color: #303642;\n  white-space: nowrap;\n}\n.team-chip.admin-chip {\n  background: #e8f0ff;\n  color: #003da6;\n  font-weight: 700;\n}\n.empty-row {\n  padding: 1.25rem;\n  color: #5f6b7e;\n  margin: 0;\n}\n.row-action {\n  min-width: 7.5rem;\n  min-height: 2.4rem;\n  border: 0;\n  border-radius: 999px;\n  background: #0b49ad;\n  color: #fff;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 8px 18px rgba(0, 61, 166, .18);\n}\n.row-action.status-action {\n  background: #eef2f7;\n  color: #475569;\n  box-shadow: none;\n}\n.row-action:disabled {\n  opacity: .55;\n  cursor: not-allowed;\n}\n.action-bar {\n  position: fixed;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  height: 5.25rem;\n  background: #fff;\n  border-top: 1px solid #c4cad9;\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 1.25rem;\n  padding: 0 2.5rem;\n  z-index: 20;\n}\n.cancel-action {\n  min-width: 9.5rem;\n  min-height: 3.15rem;\n  border-radius: 999px;\n  font-size: 1.05rem;\n  cursor: pointer;\n  background: #fff;\n  border: 1px solid #687386;\n  color: #003da6;\n}\n.error-msg,\n.success-msg {\n  margin: 0;\n  padding: .85rem 1rem;\n  border-radius: 8px;\n}\n.error-msg {\n  background: #fff1f2;\n  color: #b91c1c;\n}\n.success-msg {\n  background: #ecfdf5;\n  color: #047857;\n}\n@media (max-width: 900px) {\n  :host {\n    margin: -1rem;\n  }\n  .add-content {\n    margin-top: 1.5rem;\n  }\n  .group-panel {\n    grid-template-columns: 1fr;\n  }\n  .group-stats {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n  th,\n  td {\n    padding: .85rem;\n  }\n  .action-bar {\n    padding: 0 1rem;\n  }\n}\n@media (max-width: 640px) {\n  .group-stats {\n    grid-template-columns: 1fr;\n  }\n  table {\n    min-width: 660px;\n  }\n}\n:host {\n  background: #eef2fa;\n}\n.add-shell {\n  display: grid;\n  grid-template-columns: 178px minmax(0, 1fr);\n  min-height: calc(100vh - 92px);\n  background: #eef2fa;\n}\n.suite-sidebar {\n  grid-row: 1/4;\n  background: #061d53;\n  color: #fff;\n  padding: 1.25rem .7rem;\n  display: grid;\n  align-content: start;\n  gap: .2rem;\n}\n.suite-sidebar strong {\n  font-size: 1rem;\n  padding: .25rem .6rem;\n}\n.suite-sidebar small {\n  color: #aabbdc;\n  font-size: .64rem;\n  padding: 0 .6rem;\n}\n.suite-sidebar button {\n  margin: 1.2rem .35rem 1rem;\n  border: 0;\n  border-radius: 6px;\n  background: #2563eb;\n  color: #fff;\n  min-height: 30px;\n  font-size: .72rem;\n  font-weight: 800;\n}\n.suite-sidebar nav {\n  display: grid;\n  gap: .2rem;\n}\n.suite-sidebar nav a {\n  padding: .62rem .7rem;\n  border-radius: 4px;\n  color: #aabbdc;\n  text-decoration: none;\n  font-size: .76rem;\n}\n.suite-sidebar nav a.active,\n.suite-sidebar nav a:hover {\n  background: #173a7c;\n  color: #fff;\n}\n.add-topbar,\n.add-content,\n.action-bar {\n  grid-column: 2;\n}\n.add-topbar {\n  height: 58px;\n  padding: 0 1.25rem;\n  background: #fff;\n}\n.add-topbar h1 {\n  font-size: 1.1rem;\n}\n.add-content {\n  max-width: 780px;\n  margin: 1.5rem auto;\n}\n.group-panel {\n  border: 1px solid #d5ddeb;\n  background: #eef3ff;\n  border-radius: 8px;\n  box-shadow: none;\n  padding: 1rem;\n}\n.employee-card {\n  border: 1px solid #d5ddeb;\n  border-radius: 8px;\n  box-shadow: 0 14px 32px rgba(15, 23, 42, .08);\n}\n.employee-toolbar {\n  padding: .9rem;\n}\n.employee-search {\n  height: 38px;\n  background: #f1f4fb;\n  border: 1px solid #d5ddeb;\n}\n.employee-search input {\n  font-size: .8rem;\n}\n.employee-card th {\n  font-size: .68rem;\n  background: #f8faff;\n}\n.employee-card td {\n  font-size: .78rem;\n  padding: .75rem .9rem;\n}\n.employee-avatar {\n  width: 32px;\n  height: 32px;\n}\n.employee-copy strong {\n  font-size: .8rem;\n}\n.employee-copy small {\n  font-size: .7rem;\n}\n.row-action {\n  min-height: 32px;\n  min-width: 6rem;\n  font-size: .7rem;\n  box-shadow: none;\n}\n.action-bar {\n  position: static;\n  height: auto;\n  background: transparent;\n  border: 0;\n  padding: 1rem;\n  justify-content: flex-end;\n}\n@media (max-width: 900px) {\n  .add-shell {\n    display: block;\n  }\n  .suite-sidebar {\n    display: none;\n  }\n  .add-topbar,\n  .add-content,\n  .action-bar {\n    grid-column: auto;\n  }\n}\n:host {\n  display: block !important;\n  height: 100% !important;\n  min-height: 0 !important;\n  margin: 0 !important;\n  background: #f4f7fb !important;\n  color: #07111f !important;\n  font-family:\n    Inter,\n    ui-sans-serif,\n    system-ui,\n    -apple-system,\n    BlinkMacSystemFont,\n    "Segoe UI",\n    sans-serif !important;\n}\n.add-shell {\n  --blue:#075ec8;\n  --blue-2:#2f75ed;\n  --line:#aeb7c5;\n  height: 100% !important;\n  min-height: 0 !important;\n  display: grid !important;\n  grid-template-columns: clamp(190px, 20.5vw, 260px) minmax(0, 1fr) !important;\n  grid-template-rows: 66px minmax(0, 1fr) auto !important;\n  background:\n    linear-gradient(\n      135deg,\n      #f7faff 0%,\n      #f9fbfe 55%,\n      #eef6ff 100%) !important;\n  padding: 0 !important;\n  overflow: hidden !important;\n}\n.suite-sidebar {\n  grid-row: 1/4 !important;\n  background: #f1f3f6 !important;\n  color: #07111f !important;\n  border-right: 1px solid var(--line) !important;\n  padding: 28px !important;\n  display: flex !important;\n  flex-direction: column !important;\n  gap: 0 !important;\n}\n.suite-sidebar:before {\n  content: "\\25a3";\n  width: 44px;\n  height: 44px;\n  border-radius: 8px;\n  background: #050505;\n  color: #fff;\n  display: grid;\n  place-items: center;\n  font-size: 20px;\n  font-weight: 900;\n  margin-bottom: 12px;\n}\n.suite-sidebar strong {\n  font-size: 22px !important;\n  line-height: 1 !important;\n  padding: 0 !important;\n  color: #07111f !important;\n}\n.suite-sidebar small {\n  margin: 6px 0 38px !important;\n  padding: 0 !important;\n  color: #263449 !important;\n  font-size: 11px !important;\n}\n.suite-sidebar button {\n  border: 0 !important;\n  height: 48px !important;\n  border-radius: 7px !important;\n  background: var(--blue) !important;\n  color: #fff !important;\n  font-weight: 800 !important;\n  margin: 0 0 42px !important;\n  box-shadow: none !important;\n}\n.suite-sidebar nav {\n  display: grid !important;\n  gap: 8px !important;\n}\n.suite-sidebar nav a {\n  min-height: 42px !important;\n  border-radius: 8px !important;\n  color: #243347 !important;\n  text-decoration: none !important;\n  padding: 0 14px !important;\n  display: flex !important;\n  align-items: center !important;\n  font-size: 15px !important;\n}\n.suite-sidebar nav a.active,\n.suite-sidebar nav a:hover {\n  background: var(--blue-2) !important;\n  color: #fff !important;\n}\n.add-topbar {\n  grid-column: 2 !important;\n  height: 66px !important;\n  background: rgba(255, 255, 255, .72) !important;\n  border-bottom: 1px solid var(--line) !important;\n  padding: 0 28px 0 42px !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 18px !important;\n}\n.close-btn {\n  width: 40px !important;\n  height: 40px !important;\n  border: 0 !important;\n  background: transparent !important;\n  color: #12223a !important;\n  box-shadow: none !important;\n}\n.add-topbar h1 {\n  margin: 0 !important;\n  font-size: 23px !important;\n  font-weight: 800 !important;\n  color: #07111f !important;\n}\n.top-tools {\n  margin-left: auto !important;\n  color: #12223a !important;\n  gap: 16px !important;\n}\n.top-tools .avatar {\n  width: 34px !important;\n  height: 34px !important;\n  border-radius: 50% !important;\n  border: 2px solid #edf2f7 !important;\n  background:\n    linear-gradient(\n      135deg,\n      #f8d7bd,\n      #45545d) !important;\n  color: #fff !important;\n}\n.add-content {\n  grid-column: 2 !important;\n  max-width: none !important;\n  margin: 0 !important;\n  padding: 42px 36px 24px !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) 340px !important;\n  gap: 26px !important;\n  align-items: start !important;\n  overflow: auto !important;\n}\n.group-panel {\n  grid-column: 1/-1 !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  padding: 26px !important;\n  display: grid !important;\n  grid-template-columns: 280px minmax(0, 1fr) !important;\n  gap: 24px !important;\n}\n.select-card span,\n.stat-item span {\n  color: #8b96a7 !important;\n  text-transform: uppercase !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n}\n.select-card select {\n  min-height: 42px !important;\n  border: 1px solid #bdc8d8 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  padding: 0 14px !important;\n}\n.group-stats {\n  display: grid !important;\n  grid-template-columns: repeat(4, minmax(0, 1fr)) !important;\n  gap: 18px !important;\n}\n.stat-item {\n  min-height: 88px !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #f7f9fc !important;\n  padding: 16px !important;\n}\n.stat-item strong {\n  font-size: 22px !important;\n  color: #07111f !important;\n}\n.employee-card {\n  grid-column: 1 !important;\n  border: 1px solid #c5ceda !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  overflow: hidden !important;\n}\n.employee-toolbar {\n  padding: 22px !important;\n  border-bottom: 1px solid #e3e8f0 !important;\n  display: grid !important;\n  grid-template-columns: minmax(0, 1fr) auto !important;\n  gap: 16px !important;\n}\n.employee-search {\n  height: 42px !important;\n  min-height: 42px !important;\n  border: 1px solid var(--line) !important;\n  border-radius: 8px !important;\n  background: #f1f3f6 !important;\n  box-shadow: none !important;\n  display: grid !important;\n  grid-template-columns: 34px minmax(0, 1fr) !important;\n  padding: 0 12px !important;\n}\n.employee-search input {\n  height: auto !important;\n  min-height: 0 !important;\n  border: 0 !important;\n  background: transparent !important;\n  box-shadow: none !important;\n  padding: 0 !important;\n  font-size: 14px !important;\n}\n.filter-btn {\n  min-height: 42px !important;\n  border: 1px solid var(--line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  padding: 0 18px !important;\n  font-weight: 800 !important;\n  box-shadow: none !important;\n}\ntable {\n  width: 100% !important;\n  border-collapse: collapse !important;\n  table-layout: fixed !important;\n}\nth {\n  background: #f7f9fc !important;\n  color: #2d3b50 !important;\n  text-transform: uppercase !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n}\nth,\ntd {\n  border-bottom: 1px solid #e3e8f0 !important;\n  padding: 16px 22px !important;\n}\n.employee-avatar {\n  width: 42px !important;\n  height: 42px !important;\n  border-radius: 6px !important;\n  background:\n    linear-gradient(\n      135deg,\n      #d8e6f8,\n      #425d78) !important;\n  color: #fff !important;\n}\n.employee-copy strong {\n  font-size: 15px !important;\n  font-weight: 900 !important;\n}\n.employee-copy small {\n  color: #506078 !important;\n}\n.team-chip {\n  border-radius: 999px !important;\n  background: #edf3fb !important;\n  border: 1px solid #d7e0ec !important;\n  color: #2d3b50 !important;\n  font-weight: 800 !important;\n}\n.row-action {\n  min-height: 42px !important;\n  min-width: 110px !important;\n  border: 0 !important;\n  border-radius: 8px !important;\n  background: var(--blue) !important;\n  color: #fff !important;\n  box-shadow: 0 3px 8px rgba(7, 94, 200, .22) !important;\n  font-weight: 800 !important;\n}\n.row-action.status-action {\n  background: #eef1f5 !important;\n  color: #07111f !important;\n  box-shadow: none !important;\n}\n.employee-card:after {\n  content: "Invite selected people with a short note, then send requests from the action column.";\n  display: block;\n  margin: 0 22px 22px;\n  border: 1px solid #c5ceda;\n  border-radius: 10px;\n  background: #f0f5ff;\n  color: #35435a;\n  padding: 18px;\n  font-size: 14px;\n}\n.error-msg,\n.success-msg {\n  grid-column: 2 !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  border: 1px solid #c5ceda !important;\n  color: #07111f !important;\n  box-shadow: none !important;\n}\n.success-msg {\n  color: #047857 !important;\n}\n.error-msg {\n  color: #b91c1c !important;\n}\n.action-bar {\n  grid-column: 2 !important;\n  position: static !important;\n  height: auto !important;\n  background: transparent !important;\n  border: 0 !important;\n  padding: 0 36px 40px !important;\n  justify-content: flex-end !important;\n}\n.cancel-action {\n  min-height: 42px !important;\n  border: 1px solid var(--line) !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #102037 !important;\n  padding: 0 18px !important;\n  font-weight: 800 !important;\n  box-shadow: none !important;\n}\n.invite-stage {\n  display: grid !important;\n  place-items: center !important;\n  padding: 48px !important;\n  background:\n    radial-gradient(\n      circle at 20% 90%,\n      rgba(207, 228, 255, .72),\n      transparent 35%),\n    #f8fafc !important;\n}\n.invite-dialog {\n  width: min(680px, 100%) !important;\n  border: 1px solid #d8dee8 !important;\n  border-radius: 10px !important;\n  background: #fff !important;\n  box-shadow: 0 18px 34px rgba(24, 39, 58, .18) !important;\n  overflow: hidden !important;\n}\n.invite-dialog-head {\n  display: flex !important;\n  align-items: flex-start !important;\n  justify-content: space-between !important;\n  gap: 20px !important;\n  padding: 28px 32px 24px !important;\n  border-bottom: 1px solid #e3e8ef !important;\n}\n.invite-dialog-head h2 {\n  margin: 0 0 4px !important;\n  font-size: 24px !important;\n  font-weight: 900 !important;\n}\n.invite-dialog-head p {\n  margin: 0 !important;\n  color: #263449 !important;\n  font-size: 13px !important;\n}\n.dialog-close {\n  width: 36px !important;\n  height: 36px !important;\n  padding: 0 !important;\n  border: 0 !important;\n  background: transparent !important;\n  color: #172033 !important;\n  box-shadow: none !important;\n  font-size: 27px !important;\n  font-weight: 400 !important;\n}\n.invite-dialog-body {\n  display: grid !important;\n  gap: 22px !important;\n  padding: 28px 32px 30px !important;\n}\n.dialog-field {\n  display: grid !important;\n  gap: 8px !important;\n}\n.dialog-field > span,\n.field-caption {\n  color: #23324a !important;\n  text-transform: uppercase !important;\n  font-size: 11px !important;\n  font-weight: 900 !important;\n  letter-spacing: .04em !important;\n}\n.compact-field select {\n  height: 42px !important;\n  border: 1px solid #c7d0dd !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n  padding: 0 12px !important;\n}\n.dialog-search {\n  height: 48px !important;\n  border: 1px solid #c7d0dd !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n  display: grid !important;\n  grid-template-columns: 38px minmax(0, 1fr) !important;\n  align-items: center !important;\n  padding: 0 12px !important;\n  color: #8895aa !important;\n}\n.dialog-search input {\n  height: auto !important;\n  min-height: 0 !important;\n  border: 0 !important;\n  outline: 0 !important;\n  box-shadow: none !important;\n  background: transparent !important;\n  padding: 0 !important;\n  font-size: 14px !important;\n}\n.candidate-list {\n  margin-top: -14px !important;\n  border: 1px solid #d7dee8 !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  max-height: 190px !important;\n  overflow: auto !important;\n  box-shadow: 0 12px 24px rgba(24, 39, 58, .12) !important;\n}\n.candidate-row {\n  width: 100% !important;\n  min-height: 62px !important;\n  display: grid !important;\n  grid-template-columns: 38px minmax(0, 1fr) auto !important;\n  gap: 12px !important;\n  justify-content: initial !important;\n  text-align: left !important;\n  padding: 10px 14px !important;\n  border: 0 !important;\n  border-bottom: 1px solid #edf0f4 !important;\n  border-radius: 0 !important;\n  background: #fff !important;\n  color: #172033 !important;\n  box-shadow: none !important;\n}\n.candidate-row:hover {\n  background: #f3f7fd !important;\n  color: #172033 !important;\n}\n.candidate-row:disabled {\n  opacity: .58 !important;\n}\n.candidate-action {\n  color: #075ec8 !important;\n  font-weight: 900 !important;\n}\n.employee-avatar {\n  width: 38px !important;\n  height: 38px !important;\n}\n.employee-copy strong,\n.employee-copy small {\n  display: block !important;\n}\n.employee-copy strong {\n  font-size: 13px !important;\n}\n.employee-copy small {\n  font-size: 11px !important;\n  color: #64748b !important;\n}\n.invited-block {\n  display: grid !important;\n  gap: 10px !important;\n}\n.invite-chips {\n  display: flex !important;\n  flex-wrap: wrap !important;\n  gap: 8px !important;\n  min-height: 30px !important;\n}\n.invite-chip {\n  min-height: 30px !important;\n  border: 1px solid #d5deea !important;\n  border-radius: 999px !important;\n  background: #edf3fa !important;\n  color: #172033 !important;\n  box-shadow: none !important;\n  padding: 4px 12px !important;\n  font-size: 12px !important;\n  font-weight: 600 !important;\n}\n.invite-chip:hover {\n  background: #e3ebf6 !important;\n  color: #172033 !important;\n}\n.invite-chip span {\n  color: #7590b5 !important;\n  font-size: 16px !important;\n}\n.no-selection {\n  color: #8490a3 !important;\n  font-size: 12px !important;\n}\n.note-field > span {\n  display: flex !important;\n  justify-content: space-between !important;\n}\n.note-field small {\n  color: #70809a !important;\n  text-transform: none !important;\n  font-weight: 500 !important;\n}\n.note-field textarea {\n  width: 100% !important;\n  min-height: 84px !important;\n  resize: vertical !important;\n  border: 1px solid #c7d0dd !important;\n  border-radius: 7px !important;\n  background: #fff !important;\n  padding: 13px 16px !important;\n  outline-color: var(--blue) !important;\n  font-size: 13px !important;\n}\n.invite-dialog-actions {\n  display: grid !important;\n  grid-template-columns: 1fr auto auto !important;\n  align-items: center !important;\n  gap: 18px !important;\n  padding: 22px 32px !important;\n  border-top: 1px solid #e3e8ef !important;\n  background: #f9fafc !important;\n}\n.copy-link,\n.dialog-cancel {\n  border: 0 !important;\n  background: transparent !important;\n  color: #172033 !important;\n  box-shadow: none !important;\n  font-size: 12px !important;\n}\n.copy-link {\n  justify-self: start !important;\n  text-decoration: underline !important;\n}\n.send-invitations {\n  min-height: 42px !important;\n  border: 0 !important;\n  border-radius: 7px !important;\n  background: var(--blue) !important;\n  color: #fff !important;\n  box-shadow: none !important;\n  padding: 0 22px !important;\n  font-size: 12px !important;\n  font-weight: 900 !important;\n}\n.send-invitations:disabled {\n  background: #93a4ba !important;\n  color: #fff !important;\n  cursor: not-allowed !important;\n}\n@media (max-width: 1100px) {\n  .add-shell {\n    grid-template-columns: 86px minmax(0, 1fr) !important;\n  }\n  .suite-sidebar {\n    padding: 18px 10px !important;\n  }\n  .suite-sidebar strong,\n  .suite-sidebar small,\n  .suite-sidebar button {\n    display: none !important;\n  }\n  .suite-sidebar:before {\n    margin: 0 auto 28px !important;\n  }\n  .suite-sidebar nav a {\n    justify-content: center !important;\n    font-size: 0 !important;\n  }\n  .add-content {\n    grid-template-columns: 1fr !important;\n    padding: 28px 18px !important;\n  }\n  .group-panel {\n    grid-template-columns: 1fr !important;\n  }\n  .group-stats {\n    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;\n  }\n}\n@media (max-width: 700px) {\n  :host {\n    margin: 0 !important;\n  }\n  .add-shell {\n    display: block !important;\n    overflow: auto !important;\n  }\n  .suite-sidebar {\n    display: none !important;\n  }\n  .add-topbar {\n    padding: 0 14px !important;\n  }\n  .invite-stage {\n    padding: 24px 14px !important;\n  }\n  .invite-dialog-actions {\n    grid-template-columns: 1fr 1fr !important;\n    padding: 18px !important;\n  }\n  .copy-link {\n    grid-column: 1/-1 !important;\n  }\n  .invite-dialog-head,\n  .invite-dialog-body {\n    padding-left: 20px !important;\n    padding-right: 20px !important;\n  }\n  .send-invitations {\n    padding: 0 12px !important;\n  }\n}\n.add-shell {\n  position: relative !important;\n}\n.add-shell.sidebar-collapsed {\n  grid-template-columns: 72px minmax(0, 1fr) !important;\n}\n.workspace-sidebar-toggle {\n  position: absolute !important;\n  left: 225px !important;\n  top: 18px !important;\n  z-index: 40 !important;\n  width: 42px !important;\n  height: 42px !important;\n  border: 1px solid #fff !important;\n  border-radius: 9px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  padding: 0 !important;\n  box-shadow: 0 6px 18px rgba(15, 23, 42, .24) !important;\n  cursor: pointer !important;\n}\n.workspace-sidebar-toggle span {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  width: 100% !important;\n  height: 100% !important;\n  color: inherit !important;\n  font-size: 25px !important;\n  font-weight: 900 !important;\n  line-height: 1 !important;\n  padding-bottom: 3px !important;\n}\n.sidebar-collapsed .workspace-sidebar-toggle {\n  left: 36px !important;\n  transform: translateX(-50%) !important;\n}\n.sidebar-collapsed .workspace-sidebar-toggle span {\n  font-size: 19px !important;\n  padding: 0 !important;\n}\n.sidebar-collapsed .suite-sidebar {\n  width: 72px !important;\n  min-width: 72px !important;\n  padding: 18px 10px !important;\n  overflow: hidden !important;\n}\n.sidebar-collapsed .suite-sidebar strong,\n.sidebar-collapsed .suite-sidebar small,\n.sidebar-collapsed .suite-sidebar > button {\n  visibility: hidden !important;\n}\n.sidebar-collapsed .suite-sidebar nav {\n  margin-top: 64px !important;\n  justify-items: center !important;\n}\n.sidebar-collapsed .suite-sidebar nav a {\n  width: 48px !important;\n  height: 48px !important;\n  padding: 0 !important;\n  justify-content: center !important;\n  font-size: 0 !important;\n}\n@media (max-width: 700px) {\n  .workspace-sidebar-toggle {\n    display: none !important;\n  }\n}\n.add-shell,\n.add-shell.sidebar-collapsed {\n  grid-template-rows: 54px 66px minmax(0, 1fr) auto !important;\n}\n.group-workspace-breadcrumb {\n  grid-column: 1/-1 !important;\n  grid-row: 1 !important;\n  height: 54px !important;\n  min-width: 0 !important;\n  padding: 0 22px !important;\n  border-bottom: 1px solid #d4dce9 !important;\n  background: #fff !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 9px !important;\n  color: #172033 !important;\n  font-size: 16px !important;\n  z-index: 41 !important;\n}\n.group-workspace-breadcrumb a {\n  color: #172033 !important;\n  text-decoration: none !important;\n}\n.group-workspace-breadcrumb a:hover {\n  text-decoration: underline !important;\n}\n.group-workspace-breadcrumb > strong {\n  color: #e60000 !important;\n  font-weight: 500 !important;\n}\n.add-shell .group-workspace-breadcrumb .workspace-sidebar-toggle {\n  position: static !important;\n  left: auto !important;\n  top: auto !important;\n  transform: none !important;\n  z-index: auto !important;\n  width: 38px !important;\n  height: 38px !important;\n  min-width: 38px !important;\n  min-height: 38px !important;\n  margin: 0 10px 0 0 !important;\n  border: 1px solid #c7d0df !important;\n  border-radius: 8px !important;\n  background: #fff !important;\n  color: #061f57 !important;\n  box-shadow: 0 3px 10px rgba(15, 23, 42, .10) !important;\n  display: flex !important;\n}\n.add-shell .group-workspace-breadcrumb .workspace-sidebar-toggle span {\n  font-size: 21px !important;\n  padding: 0 !important;\n}\n.suite-sidebar {\n  grid-row: 2/5 !important;\n}\n.add-topbar {\n  grid-row: 2 !important;\n}\n.add-content {\n  grid-row: 3 !important;\n}\n.action-bar {\n  grid-row: 4 !important;\n}\n@media (max-width: 700px) {\n  .add-shell,\n  .add-shell.sidebar-collapsed {\n    display: grid !important;\n    grid-template-columns: 1fr !important;\n    grid-template-rows: 54px 66px minmax(0, 1fr) auto !important;\n  }\n  .group-workspace-breadcrumb {\n    padding: 0 14px !important;\n  }\n  .add-shell .group-workspace-breadcrumb .workspace-sidebar-toggle {\n    display: flex !important;\n  }\n  .suite-sidebar {\n    display: none !important;\n  }\n  .add-topbar {\n    grid-column: 1 !important;\n    grid-row: 2 !important;\n  }\n  .add-content {\n    grid-column: 1 !important;\n    grid-row: 3 !important;\n  }\n  .action-bar {\n    grid-column: 1 !important;\n    grid-row: 4 !important;\n  }\n}\n:host {\n  --office-navy:#12325b;\n  --office-blue:#2563a8;\n  --office-bg:#f4f6f8;\n  --office-line:#d9e0e8;\n  --office-text:#172033;\n  --office-muted:#5f6f82;\n}\n.add-shell,\n.invite-stage {\n  background: var(--office-bg) !important;\n}\n.suite-sidebar {\n  background: var(--office-navy) !important;\n  border-color: #0d2749 !important;\n  color: #fff !important;\n}\n.suite-sidebar strong {\n  color: #fff !important;\n}\n.suite-sidebar small {\n  color: #c7d6e8 !important;\n}\n.suite-sidebar nav a {\n  color: #dbe7f5 !important;\n}\n.suite-sidebar nav a.active,\n.suite-sidebar nav a:hover {\n  background: #244a78 !important;\n}\n.suite-sidebar:before {\n  background: #fff !important;\n  color: var(--office-navy) !important;\n}\n.group-workspace-breadcrumb {\n  border-color: var(--office-line) !important;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, .04) !important;\n}\n.group-workspace-breadcrumb > strong {\n  color: var(--office-blue) !important;\n  font-weight: 700 !important;\n}\n.add-topbar {\n  background: #fff !important;\n  border-color: var(--office-line) !important;\n}\n.add-topbar h1 {\n  color: var(--office-text) !important;\n}\n.invite-dialog {\n  border-color: var(--office-line) !important;\n  border-radius: 8px !important;\n  box-shadow: 0 10px 28px rgba(15, 23, 42, .10) !important;\n}\n.invite-dialog-head {\n  background: #fff !important;\n  border-color: var(--office-line) !important;\n}\n.invite-dialog-head h2 {\n  font-size: 22px !important;\n  color: var(--office-text) !important;\n}\n.invite-dialog-head p {\n  font-size: 14px !important;\n  color: var(--office-muted) !important;\n}\n.dialog-field > span,\n.field-caption {\n  font-size: 12px !important;\n  color: #344256 !important;\n}\n.dialog-search,\n.compact-field select,\n.note-field textarea {\n  border-color: #bfc9d6 !important;\n  border-radius: 6px !important;\n}\n.dialog-search:focus-within {\n  border-color: var(--office-blue) !important;\n  box-shadow: 0 0 0 3px rgba(37, 99, 168, .14) !important;\n}\n.candidate-row:hover {\n  background: #f2f6fb !important;\n}\n.employee-copy strong {\n  font-size: 14px !important;\n}\n.employee-copy small {\n  font-size: 12px !important;\n}\n.invite-dialog-actions {\n  background: #f7f9fb !important;\n  border-color: var(--office-line) !important;\n}\n.copy-link,\n.dialog-cancel,\n.send-invitations {\n  font-size: 14px !important;\n}\n.send-invitations {\n  background: var(--office-blue) !important;\n  border-radius: 6px !important;\n}\nbutton:focus-visible,\na:focus-visible,\ninput:focus-visible,\nselect:focus-visible,\ntextarea:focus-visible {\n  outline: 3px solid rgba(37, 99, 168, .24) !important;\n  outline-offset: 2px !important;\n}\n/*# sourceMappingURL=account-group-add-member.page.css.map */\n'] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountGroupAddMemberPageComponent, { className: "AccountGroupAddMemberPageComponent", filePath: "src/app/pages/account-group-add-member.page.ts", lineNumber: 207 });
})();
export {
  AccountGroupAddMemberPageComponent
};
//# debugId=3c637e9d-9854-5f46-991c-63f4a1e44fa3
//# sourceMappingURL=chunk-C3WANLCL.js.map
