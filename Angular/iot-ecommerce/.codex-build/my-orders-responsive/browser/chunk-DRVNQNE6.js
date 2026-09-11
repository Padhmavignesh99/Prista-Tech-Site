import {
  SoftwareAppsService
} from "./chunk-Z7I5M446.js";
import {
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
  CommonModule,
  Router,
  RouterLink
} from "./chunk-TMD57DAQ.js";
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  Output,
  concatMap,
  forkJoin,
  from,
  inject,
  of,
  setClassMetadata,
  toArray,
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
  ɵɵinterpolate1,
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
  ɵɵtextInterpolate2,
  ɵɵtwoWayBindingSet,
  ɵɵtwoWayListener,
  ɵɵtwoWayProperty
} from "./chunk-HMWF3FOG.js";

// src/app/pages/account-assign-license-form.page.ts
var _forTrack0 = ($index, $item) => $item.groupId;
var _forTrack1 = ($index, $item) => $item.optionKey;
function AccountAssignLicenseFormPageComponent_Conditional_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 1)(1, "a", 24);
    \u0275\u0275text(2, "Account");
    \u0275\u0275elementEnd();
    \u0275\u0275text(3, " / ");
    \u0275\u0275elementStart(4, "a", 25);
    \u0275\u0275text(5, "Assign Licenses");
    \u0275\u0275elementEnd();
    \u0275\u0275text(6, " / ");
    \u0275\u0275elementStart(7, "span");
    \u0275\u0275text(8);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance(8);
    \u0275\u0275textInterpolate(ctx_r0.isEdit ? "Update" : "Add");
  }
}
function AccountAssignLicenseFormPageComponent_Conditional_13_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 4);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r0.error);
  }
}
function AccountAssignLicenseFormPageComponent_Conditional_15_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 6)(1, "i");
    \u0275\u0275text(2, "warning_amber");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span")(4, "b");
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275text(6, " All members in this group currently have active licenses. Select another group or unassign existing seats to re-allocate.");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate1("Notice for ", ctx_r0.selectedGroupName, ":");
  }
}
function AccountAssignLicenseFormPageComponent_For_29_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "option", 13);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const group_r2 = ctx.$implicit;
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275property("ngValue", group_r2.groupId);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate2("", group_r2.name, " - ", ctx_r0.memberCount(group_r2), " members");
  }
}
function AccountAssignLicenseFormPageComponent_Conditional_30_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 14);
    \u0275\u0275text(1, "No groups found. Please create a group first.");
    \u0275\u0275elementEnd();
  }
}
function AccountAssignLicenseFormPageComponent_Conditional_45_For_8_Template(rf, ctx) {
  if (rf & 1) {
    const _r4 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "label", 31)(1, "input", 32);
    \u0275\u0275listener("change", function AccountAssignLicenseFormPageComponent_Conditional_45_For_8_Template_input_change_1_listener($event) {
      const member_r5 = \u0275\u0275restoreView(_r4).$implicit;
      const ctx_r0 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r0.toggleMember(member_r5.empId, $event.target.checked));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(2, "span")(3, "strong");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "small");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const member_r5 = ctx.$implicit;
    const ctx_r0 = \u0275\u0275nextContext(2);
    \u0275\u0275classProp("checked", ctx_r0.isMemberSelected(member_r5.empId))("disabled", member_r5.disabled);
    \u0275\u0275advance();
    \u0275\u0275property("name", \u0275\u0275interpolate1("member-", member_r5.empId))("checked", ctx_r0.isMemberSelected(member_r5.empId))("disabled", member_r5.disabled);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(member_r5.label);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(member_r5.meta);
  }
}
function AccountAssignLicenseFormPageComponent_Conditional_45_Conditional_9_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 14);
    \u0275\u0275text(1, "No assignable members match your search.");
    \u0275\u0275elementEnd();
  }
}
function AccountAssignLicenseFormPageComponent_Conditional_45_Conditional_10_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 14);
    \u0275\u0275text(1, "Select a group to show its members.");
    \u0275\u0275elementEnd();
  }
}
function AccountAssignLicenseFormPageComponent_Conditional_45_Template(rf, ctx) {
  if (rf & 1) {
    const _r3 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 26)(1, "input", 27);
    \u0275\u0275twoWayListener("ngModelChange", function AccountAssignLicenseFormPageComponent_Conditional_45_Template_input_ngModelChange_1_listener($event) {
      \u0275\u0275restoreView(_r3);
      const ctx_r0 = \u0275\u0275nextContext();
      \u0275\u0275twoWayBindingSet(ctx_r0.memberSearch, $event) || (ctx_r0.memberSearch = $event);
      return \u0275\u0275resetView($event);
    });
    \u0275\u0275elementEnd();
    \u0275\u0275controlCreate();
    \u0275\u0275elementStart(2, "button", 28);
    \u0275\u0275listener("click", function AccountAssignLicenseFormPageComponent_Conditional_45_Template_button_click_2_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.selectAllMembers());
    });
    \u0275\u0275text(3, "Select All");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "button", 28);
    \u0275\u0275listener("click", function AccountAssignLicenseFormPageComponent_Conditional_45_Template_button_click_4_listener() {
      \u0275\u0275restoreView(_r3);
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.clearMembers());
    });
    \u0275\u0275text(5, "Clear");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "div", 29);
    \u0275\u0275repeaterCreate(7, AccountAssignLicenseFormPageComponent_Conditional_45_For_8_Template, 7, 10, "label", 30, _forTrack1);
    \u0275\u0275conditionalCreate(9, AccountAssignLicenseFormPageComponent_Conditional_45_Conditional_9_Template, 2, 0, "p", 14);
    \u0275\u0275conditionalCreate(10, AccountAssignLicenseFormPageComponent_Conditional_45_Conditional_10_Template, 2, 0, "p", 14);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275twoWayProperty("ngModel", ctx_r0.memberSearch);
    \u0275\u0275control();
    \u0275\u0275advance();
    \u0275\u0275property("disabled", ctx_r0.selectableMemberOptions.length === 0);
    \u0275\u0275advance(2);
    \u0275\u0275property("disabled", ctx_r0.selectedMemberIds.length === 0);
    \u0275\u0275advance(3);
    \u0275\u0275repeater(ctx_r0.filteredMemberOptions);
    \u0275\u0275advance(2);
    \u0275\u0275conditional(ctx_r0.selectedGroupId && ctx_r0.filteredMemberOptions.length === 0 ? 9 : -1);
    \u0275\u0275advance();
    \u0275\u0275conditional(!ctx_r0.selectedGroupId ? 10 : -1);
  }
}
function AccountAssignLicenseFormPageComponent_For_56_Conditional_3_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 35);
  }
  if (rf & 2) {
    const item_r7 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275property("src", item_r7.logoUrl, \u0275\u0275sanitizeUrl)("alt", item_r7.productTitle + " logo");
  }
}
function AccountAssignLicenseFormPageComponent_For_56_Conditional_4_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const item_r7 = \u0275\u0275nextContext().$implicit;
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r0.appInitials(item_r7.productTitle));
  }
}
function AccountAssignLicenseFormPageComponent_For_56_Conditional_16_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "em");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const item_r7 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(item_r7.disabledReason);
  }
}
function AccountAssignLicenseFormPageComponent_For_56_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "label", 33)(1, "input", 32);
    \u0275\u0275listener("change", function AccountAssignLicenseFormPageComponent_For_56_Template_input_change_1_listener($event) {
      const item_r7 = \u0275\u0275restoreView(_r6).$implicit;
      const ctx_r0 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r0.toggleSubscription(item_r7.subscriptionId, $event.target.checked));
    });
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(2, "span", 34);
    \u0275\u0275conditionalCreate(3, AccountAssignLicenseFormPageComponent_For_56_Conditional_3_Template, 1, 2, "img", 35)(4, AccountAssignLicenseFormPageComponent_For_56_Conditional_4_Template, 2, 1, "span");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "span", 36)(6, "strong");
    \u0275\u0275text(7);
    \u0275\u0275elementStart(8, "b", 37);
    \u0275\u0275text(9, "ACTIVE");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(10, "small");
    \u0275\u0275text(11);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "small");
    \u0275\u0275text(13);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(14, "small");
    \u0275\u0275text(15);
    \u0275\u0275elementEnd();
    \u0275\u0275conditionalCreate(16, AccountAssignLicenseFormPageComponent_For_56_Conditional_16_Template, 2, 1, "em");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const item_r7 = ctx.$implicit;
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275classProp("checked", ctx_r0.isSubscriptionSelected(item_r7.subscriptionId))("disabled", item_r7.disabled);
    \u0275\u0275advance();
    \u0275\u0275property("name", \u0275\u0275interpolate1("subscription-", item_r7.subscriptionId))("checked", ctx_r0.isSubscriptionSelected(item_r7.subscriptionId))("disabled", item_r7.disabled);
    \u0275\u0275advance(2);
    \u0275\u0275conditional(item_r7.logoUrl ? 3 : 4);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate1("", item_r7.productTitle, " ");
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(item_r7.total > 1 ? "Group Plan" : "Individual Plan");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate2("", item_r7.remaining, " remaining of ", item_r7.total, " licenses");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("Expires ", ctx_r0.formatDate(item_r7.expiresOn));
    \u0275\u0275advance();
    \u0275\u0275conditional(item_r7.disabledReason ? 16 : -1);
  }
}
function AccountAssignLicenseFormPageComponent_Conditional_57_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 20);
    \u0275\u0275text(1, "No licenses found for assignment.");
    \u0275\u0275elementEnd();
  }
}
var AccountAssignLicenseFormPageComponent = class _AccountAssignLicenseFormPageComponent {
  embedded = false;
  assignmentSaved = new EventEmitter();
  dismissed = new EventEmitter();
  api = inject(ApiService);
  softwareApps = inject(SoftwareAppsService);
  route = inject(ActivatedRoute);
  router = inject(Router);
  cdr = inject(ChangeDetectorRef);
  assignLicenseId = null;
  selectedGroupId = 0;
  selectedMemberIds = [];
  memberDropdownOpen = false;
  memberSearch = "";
  selectedSubscriptionIds = [];
  groups = [];
  employees = [];
  memberOptions = [];
  assignments = [];
  subscriptions = [];
  realSubscriptions = [];
  subscriptionOptions = [];
  error = "";
  saving = false;
  get isEdit() {
    return this.assignLicenseId !== null;
  }
  get selectedGroupName() {
    return this.activeGroups.find((group) => group.groupId === this.selectedGroupId)?.name || "this group";
  }
  get activeGroups() {
    return (this.groups ?? []).filter((group) => group.isActive !== false && group.canManageMembers).sort((a, b) => a.name.localeCompare(b.name));
  }
  get filteredMemberOptions() {
    const q = this.memberSearch.trim().toLowerCase();
    const options = this.memberDisplayOptions;
    return q ? options.filter((item) => `${item.label} ${item.meta}`.toLowerCase().includes(q)) : options;
  }
  get selectableMemberOptions() {
    return this.memberOptions.filter((item) => !item.disabled && !this.isEmployeeAssignedToSelectedApps(item.empId));
  }
  get memberDisplayOptions() {
    return this.memberOptions.filter((item) => !this.isEmployeeAssignedToSelectedApps(item.empId));
  }
  get availableSubscriptionOptions() {
    return this.subscriptionOptions.filter((item) => !item.disabled);
  }
  get activeSelectionOptions() {
    const selected = this.selectedSubscriptionIds.map((subscriptionId) => this.subscriptionOptions.find((item) => item.subscriptionId === subscriptionId)).filter((option) => !!option);
    if (selected.length > 0) {
      return selected;
    }
    return this.subscriptionOptions.length === 1 ? [this.subscriptionOptions[0]] : [];
  }
  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get("assignLicenseId"));
    const isEdit = Number.isFinite(id) && id > 0;
    this.assignLicenseId = isEdit ? id : null;
    this.loadFormData(isEdit ? id : null);
  }
  selectGroup(groupId) {
    this.selectedGroupId = Number(groupId) || 0;
    this.selectedMemberIds = [];
    this.memberDropdownOpen = false;
    this.memberSearch = "";
    this.error = "";
    this.refreshMemberOptions();
    this.autoSelectSingleMember();
    this.refreshSubscriptionOptions();
  }
  toggleMember(empId, checked) {
    this.error = "";
    const option = this.memberOptions.find((item) => item.empId === empId);
    if (option?.disabled)
      return;
    const selected = new Set(this.selectedMemberIds);
    checked ? selected.add(empId) : selected.delete(empId);
    this.selectedMemberIds = this.memberOptions.filter((item) => selected.has(item.empId) && !item.disabled).map((item) => item.empId);
    this.refreshSubscriptionOptions();
  }
  selectAllMembers() {
    this.selectedMemberIds = this.selectableMemberOptions.map((item) => item.empId);
    this.refreshSubscriptionOptions();
  }
  clearMembers() {
    this.selectedMemberIds = [];
    this.refreshSubscriptionOptions();
  }
  isMemberSelected(empId) {
    return this.selectedMemberIds.includes(empId);
  }
  memberCount(group) {
    return this.groupMemberIds(group).length;
  }
  toggleSubscription(subscriptionId, checked) {
    this.error = "";
    if (this.isEdit) {
      this.selectedSubscriptionIds = checked ? [subscriptionId] : [];
      this.refreshMemberOptions();
      return;
    }
    const selected = new Set(this.selectedSubscriptionIds);
    checked ? selected.add(subscriptionId) : selected.delete(subscriptionId);
    this.selectedSubscriptionIds = this.subscriptionOptions.filter((item) => selected.has(item.subscriptionId)).map((item) => item.subscriptionId);
    this.refreshMemberOptions();
  }
  isSubscriptionSelected(subscriptionId) {
    return this.selectedSubscriptionIds.includes(subscriptionId);
  }
  cancel() {
    if (this.embedded) {
      this.dismissed.emit();
      return;
    }
    void this.router.navigateByUrl("/account/user");
  }
  save() {
    if (this.saving) {
      return;
    }
    this.error = "";
    this.memberDropdownOpen = false;
    this.memberSearch = "";
    const selectedIds = this.selectedSubscriptionIds.filter((id) => Number.isFinite(id) && id !== 0);
    const employeeIds = this.selectedMemberIds.filter((id) => Number.isFinite(id) && id > 0);
    if (!this.selectedGroupId) {
      this.error = "Please select a group.";
      return;
    }
    if (employeeIds.length === 0) {
      this.error = "Please select at least one group member.";
      return;
    }
    if (selectedIds.length === 0) {
      this.error = "Please check at least one app license.";
      return;
    }
    this.saving = true;
    this.cdr.detectChanges();
    const selectedMembers = employeeIds.map((empId) => this.memberOptions.find((item) => item.empId === empId)).filter((item) => !!item);
    if (this.isEdit) {
      const member = selectedMembers[0];
      this.api.updateAssignLicense(this.assignLicenseId, { tenantUserId: member?.tenantUserId, empId: member?.empId, subscriptionId: selectedIds[0], groupId: this.selectedGroupId, isActive: true }).subscribe({
        next: () => this.router.navigateByUrl("/account/user"),
        error: (err) => this.handleSaveError(err, "update")
      });
      return;
    }
    const requests = [];
    for (const member of selectedMembers) {
      for (const subscriptionId of selectedIds) {
        requests.push({ tenantUserId: member.tenantUserId, empId: member.empId, subscriptionId });
      }
    }
    from(requests).pipe(concatMap(({ tenantUserId, empId, subscriptionId }) => this.api.createAssignLicense({ tenantUserId, empId, subscriptionId, groupId: this.selectedGroupId, isActive: true })), toArray()).subscribe({
      next: (created) => this.handleCreateSuccess(created),
      error: (err) => this.handleSaveError(err, "create")
    });
  }
  formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleDateString();
  }
  appInitials(title) {
    const words = (title || "App").trim().split(/\s+/).filter(Boolean);
    return words.slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join("") || "A";
  }
  loadFormData(assignmentId) {
    this.error = "";
    const pageDataRequest = this.api.getAssignLicensePageData();
    const assignmentRequest = assignmentId ? this.api.getAssignLicenseById(assignmentId) : of(null);
    const request = forkJoin({ pageData: pageDataRequest, assignment: assignmentRequest });
    request.subscribe({
      next: (res) => {
        const pageData = res.pageData;
        this.groups = pageData.groups ?? [];
        this.employees = pageData.members ?? [];
        this.subscriptions = this.filterActiveSubscriptions(pageData.licenses ?? []);
        this.realSubscriptions = this.subscriptions.filter((x) => x.subscriptionId > 0);
        this.assignments = pageData.assignments ?? [];
        if (res.assignment) {
          this.selectedMemberIds = res.assignment.empId ? [res.assignment.empId] : [];
          this.selectedSubscriptionIds = [res.assignment.subscriptionId];
          this.selectedGroupId = Number(res.assignment.groupId) || (res.assignment.empId ? this.findGroupIdForEmployee(res.assignment.empId) : 0) || this.activeGroups[0]?.groupId || 0;
        } else {
          this.selectedGroupId = this.activeGroups[0]?.groupId || 0;
        }
        this.refreshMemberOptions();
        this.refreshSubscriptionOptions();
        if (!this.isEdit && this.availableSubscriptionOptions.length === 1) {
          this.selectedSubscriptionIds = [this.availableSubscriptionOptions[0].subscriptionId];
          this.refreshMemberOptions();
        }
        this.autoSelectSingleMember();
        if (this.subscriptionOptions.length === 0) {
          this.error = "No purchased group-plan app licenses are available for assignment.";
        } else if (this.activeGroups.length === 0) {
          this.error = "No manageable groups are available. Create a group or ask a group owner to make you an administrator.";
        } else if (this.selectableMemberOptions.length === 0) {
          this.error = "No assignable members found in the selected group.";
        } else {
          this.error = "";
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        const status = Number(error?.status || 0);
        this.error = status === 401 ? "Your session expired. Please sign in again, then reopen Assign Licenses." : "Unable to load purchased app licenses and groups. Confirm the API is running on http://localhost:5200 and reload the page.";
        this.cdr.detectChanges();
      }
    });
  }
  refreshMemberOptions() {
    const group = this.activeGroups.find((item) => item.groupId === this.selectedGroupId);
    const selectedMemberSet = new Set(this.groupMemberIds(group));
    this.memberOptions = (this.employees ?? []).filter((employee) => employee.isActive !== false && selectedMemberSet.has(employee.empId)).map((employee) => {
      const name = [employee.firstName, employee.lastName].filter(Boolean).join(" ").trim();
      const baseName = name || employee.primaryEmail || `Employee #${employee.empId}`;
      const memberUser = group?.memberUsers?.find((item) => item.employeeId === employee.empId);
      const employeeIndex = group?.memberEmployeeIds?.findIndex((id) => Number(id) === employee.empId) ?? -1;
      const groupTenantUserId = employeeIndex >= 0 ? Number(group?.memberTenantUserIds?.[employeeIndex] || 0) : 0;
      return {
        optionKey: `emp-${employee.empId}`,
        empId: employee.empId,
        // OrganizationGroupMembers.TenantUserId is the authoritative ID
        // for this assignment. Do not replace it with the employee API's
        // linked-user value, which may belong to a different tenant.
        tenantUserId: memberUser?.tenantUserId || groupTenantUserId || employee.tenantUserId || void 0,
        label: `${employee.empCode || `EMP-${employee.empId}`} - ${baseName}`,
        meta: employee.primaryEmail || "No email",
        // Group members must remain selectable even when their account has
        // not been linked yet. The API still validates the existing tenant
        // user and never provisions one during license assignment.
        disabled: false,
        disabledReason: ""
      };
    }).sort((a, b) => a.label.localeCompare(b.label));
    this.selectedMemberIds = this.selectedMemberIds.filter((empId) => this.selectableMemberOptions.some((item) => item.empId === empId && !item.disabled));
  }
  autoSelectSingleMember() {
    if (this.isEdit || this.selectedMemberIds.length > 0) {
      return;
    }
    const options = this.selectableMemberOptions;
    if (options.length === 1) {
      this.selectedMemberIds = [options[0].empId];
    }
  }
  refreshSubscriptionOptions() {
    this.subscriptionOptions = this.buildSubscriptionOptions(this.subscriptions);
    this.selectedSubscriptionIds = this.selectedSubscriptionIds.filter((id) => this.subscriptionOptions.some((item) => item.subscriptionId === id && !item.disabled));
    this.refreshMemberOptions();
  }
  buildSubscriptionOptions(subscriptions) {
    const active = this.filterActiveSubscriptions(subscriptions).filter((sub) => this.isGroupPlanSubscription(sub));
    const requestedMemberCount = Math.max(1, this.selectedMemberIds.length);
    const options = [];
    for (const sub of active.sort((a, b) => this.parseDate(b.startOn) - this.parseDate(a.startOn))) {
      let resolvedSubscriptionId = sub.subscriptionId;
      if (resolvedSubscriptionId <= 0) {
        const realMatch = this.realSubscriptions.find((x) => x.productId === sub.productId);
        resolvedSubscriptionId = realMatch?.subscriptionId ?? sub.subscriptionId;
      }
      const assignedRows = (this.assignments ?? []).filter((x) => this.assignmentMatchesApp(x, resolvedSubscriptionId, sub.productId, sub.productTitle));
      const selectedAlreadyAssigned = this.selectedMemberIds.some((empId) => assignedRows.some((x) => x.empId === empId && (this.isEdit ? x.assignLicenseId !== this.assignLicenseId : true)));
      const remainingFromApi = Math.max(0, Number(sub.noOfLicenses || 0));
      const assignedCount = assignedRows.filter((x) => !this.isEdit || x.assignLicenseId !== this.assignLicenseId).length;
      const planTotal = Math.max(0, Number(sub.noOfLicensesAssigned || 0));
      const total = Math.max(1, planTotal || remainingFromApi + assignedRows.length);
      const computedRemaining = Math.max(0, total - assignedCount);
      const remaining = sub.subscriptionId > 0 ? Math.min(remainingFromApi, computedRemaining) : computedRemaining;
      const noRemaining = remaining <= 0;
      const notEnoughLicenses = !this.isEdit && requestedMemberCount > remaining;
      options.push({
        optionKey: `sub-${resolvedSubscriptionId}`,
        subscriptionId: resolvedSubscriptionId,
        productId: sub.productId,
        productTitle: sub.productTitle || `App #${sub.productId}`,
        logoUrl: sub.logoUrl || "",
        remaining,
        total,
        expiresOn: sub.expiredOn,
        disabled: selectedAlreadyAssigned || noRemaining || notEnoughLicenses,
        disabledReason: selectedAlreadyAssigned ? "Already assigned to selected member" : noRemaining ? "No remaining licenses" : notEnoughLicenses ? `Select ${remaining} or fewer members` : ""
      });
    }
    return options.sort((a, b) => a.productTitle.localeCompare(b.productTitle));
  }
  groupMemberIds(group) {
    if (!group)
      return [];
    return Array.from(new Set([
      ...group.adminEmployeeIds ?? [],
      ...group.memberEmployeeIds ?? []
    ].map((empId) => Number(empId)).filter((empId) => empId > 0)));
  }
  findGroupIdForEmployee(empId) {
    return this.activeGroups.find((group) => this.groupMemberIds(group).includes(empId))?.groupId ?? 0;
  }
  isEmployeeAssignedToSelectedApps(empId) {
    const selectedApps = this.selectedSubscriptionIds.map((subscriptionId) => this.findSubscriptionOption(subscriptionId)).filter((option) => !!option);
    const appsToCheck = selectedApps.length > 0 ? selectedApps : this.activeSelectionOptions;
    return appsToCheck.some((option) => this.assignments.some((assignment) => assignment.empId === empId && this.assignmentMatchesApp(assignment, option.subscriptionId, option.productId, option.productTitle) && (!this.isEdit || assignment.assignLicenseId !== this.assignLicenseId)));
  }
  assignmentMatchesApp(assignment, subscriptionId, productId, productTitle) {
    if (assignment.subscriptionId === subscriptionId) {
      return true;
    }
    const assignedSubscription = this.findSubscriptionById(assignment.subscriptionId);
    if (assignedSubscription?.productId === productId) {
      return true;
    }
    const assignedTitle = (assignment.productTitle || assignedSubscription?.productTitle || "").trim().toLowerCase();
    return !!assignedTitle && assignedTitle === (productTitle || "").trim().toLowerCase();
  }
  findSubscriptionOption(subscriptionId) {
    return this.subscriptionOptions.find((item) => item.subscriptionId === subscriptionId) ?? this.buildSubscriptionOptions(this.subscriptions).find((item) => item.subscriptionId === subscriptionId);
  }
  findSubscriptionById(subscriptionId) {
    return this.subscriptions.find((item) => item.subscriptionId === subscriptionId) ?? this.realSubscriptions.find((item) => item.subscriptionId === subscriptionId);
  }
  filterActiveSubscriptions(items) {
    const now = Date.now();
    return (items ?? []).filter((sub) => {
      if (sub.isActive === false || sub.isExpired)
        return false;
      const end = Date.parse(sub.expiredOn);
      return Number.isFinite(end) ? end > now : true;
    });
  }
  isGroupPlanSubscription(sub) {
    const planType = (sub.planType || "").trim().toLowerCase();
    if (planType === "group plan")
      return true;
    if (planType === "individual plan")
      return false;
    return Math.max(Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0)) > 1;
  }
  parseDate(value) {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  handleSaveError(err, action) {
    const error = err;
    const apiMessage = typeof error?.error === "string" ? error.error : error?.error?.message || error?.error?.title || "";
    this.error = apiMessage || `Failed to ${action} assignment.`;
    this.saving = false;
  }
  async handleCreateSuccess(created) {
    await this.softwareApps.refreshMyApps();
    if (this.selectedGroupId > 0) {
      await this.softwareApps.refreshGroupApps(this.selectedGroupId);
    }
    if (this.embedded) {
      this.selectedMemberIds = [];
      this.selectedSubscriptionIds = [];
      this.saving = false;
      this.loadFormData(null);
      this.assignmentSaved.emit();
      return;
    }
    await this.router.navigateByUrl("/account/user");
  }
  static \u0275fac = function AccountAssignLicenseFormPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountAssignLicenseFormPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountAssignLicenseFormPageComponent, selectors: [["app-account-assign-license-form-page"]], inputs: { embedded: "embedded" }, outputs: { assignmentSaved: "assignmentSaved", dismissed: "dismissed" }, decls: 63, vars: 25, consts: [[1, "form-shell"], [1, "breadcrumb"], [1, "title-row"], ["aria-live", "polite", 1, "count-panel"], ["role", "alert", 1, "error", "load-error"], [1, "form-card", 3, "ngSubmit"], [1, "seat-notice"], [1, "assignment-grid"], [1, "field-block", "panel-block"], [1, "section-label"], [1, "required"], ["name", "groupSelect", 1, "group-select", 3, "ngModelChange", "ngModel", "disabled"], ["disabled", "", 3, "ngValue"], [3, "ngValue"], [1, "empty-options"], ["type", "button", 1, "member-dropdown-toggle", 3, "click", "disabled"], [1, "member-dropdown"], [1, "field-block"], [1, "app-grid"], [1, "app-option", 3, "checked", "disabled"], [1, "empty-apps"], [1, "actions"], ["type", "button", 3, "click"], ["type", "submit", 3, "disabled"], ["routerLink", "/account"], ["routerLink", "/account/user"], [1, "member-tools"], ["type", "text", "name", "memberSearch", "placeholder", "Search members", 3, "ngModelChange", "ngModel"], ["type", "button", 3, "click", "disabled"], [1, "member-list"], [1, "member-option", 3, "checked", "disabled"], [1, "member-option"], ["type", "checkbox", 3, "change", "name", "checked", "disabled"], [1, "app-option"], ["aria-hidden", "true", 1, "app-logo"], [3, "src", "alt"], [1, "app-text"], [1, "app-status"]], template: function AccountAssignLicenseFormPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 0);
      \u0275\u0275conditionalCreate(1, AccountAssignLicenseFormPageComponent_Conditional_1_Template, 9, 1, "p", 1);
      \u0275\u0275elementStart(2, "div", 2)(3, "div")(4, "h2");
      \u0275\u0275text(5);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(6, "p");
      \u0275\u0275text(7);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(8, "div", 3)(9, "strong");
      \u0275\u0275text(10);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(11, "span");
      \u0275\u0275text(12);
      \u0275\u0275elementEnd()()();
      \u0275\u0275conditionalCreate(13, AccountAssignLicenseFormPageComponent_Conditional_13_Template, 2, 1, "p", 4);
      \u0275\u0275elementStart(14, "form", 5);
      \u0275\u0275listener("ngSubmit", function AccountAssignLicenseFormPageComponent_Template_form_ngSubmit_14_listener() {
        return ctx.save();
      });
      \u0275\u0275conditionalCreate(15, AccountAssignLicenseFormPageComponent_Conditional_15_Template, 7, 1, "div", 6);
      \u0275\u0275elementStart(16, "div", 7)(17, "section", 8)(18, "div", 9)(19, "label");
      \u0275\u0275text(20, "Group ");
      \u0275\u0275elementStart(21, "span", 10);
      \u0275\u0275text(22, "*");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(23, "span");
      \u0275\u0275text(24);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(25, "select", 11);
      \u0275\u0275listener("ngModelChange", function AccountAssignLicenseFormPageComponent_Template_select_ngModelChange_25_listener($event) {
        return ctx.selectGroup($event);
      });
      \u0275\u0275elementStart(26, "option", 12);
      \u0275\u0275text(27, "Select group");
      \u0275\u0275elementEnd();
      \u0275\u0275repeaterCreate(28, AccountAssignLicenseFormPageComponent_For_29_Template, 2, 3, "option", 13, _forTrack0);
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275conditionalCreate(30, AccountAssignLicenseFormPageComponent_Conditional_30_Template, 2, 0, "p", 14);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(31, "section", 8)(32, "div", 9)(33, "label");
      \u0275\u0275text(34, "Group Members ");
      \u0275\u0275elementStart(35, "span", 10);
      \u0275\u0275text(36, "*");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(37, "span");
      \u0275\u0275text(38);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(39, "button", 15);
      \u0275\u0275listener("click", function AccountAssignLicenseFormPageComponent_Template_button_click_39_listener() {
        return ctx.memberDropdownOpen = !ctx.memberDropdownOpen;
      });
      \u0275\u0275elementStart(40, "span");
      \u0275\u0275text(41);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(42, "small");
      \u0275\u0275text(43);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(44, "div", 16);
      \u0275\u0275conditionalCreate(45, AccountAssignLicenseFormPageComponent_Conditional_45_Template, 11, 5);
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(46, "div", 17)(47, "div", 9)(48, "label");
      \u0275\u0275text(49, "Apps / Licenses ");
      \u0275\u0275elementStart(50, "span", 10);
      \u0275\u0275text(51, "*");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(52, "span");
      \u0275\u0275text(53);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(54, "div", 18);
      \u0275\u0275repeaterCreate(55, AccountAssignLicenseFormPageComponent_For_56_Template, 17, 15, "label", 19, _forTrack1);
      \u0275\u0275conditionalCreate(57, AccountAssignLicenseFormPageComponent_Conditional_57_Template, 2, 0, "p", 20);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(58, "div", 21)(59, "button", 22);
      \u0275\u0275listener("click", function AccountAssignLicenseFormPageComponent_Template_button_click_59_listener() {
        return ctx.cancel();
      });
      \u0275\u0275text(60, "Cancel");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(61, "button", 23);
      \u0275\u0275text(62);
      \u0275\u0275elementEnd()()()();
    }
    if (rf & 2) {
      \u0275\u0275classProp("embedded", ctx.embedded);
      \u0275\u0275advance();
      \u0275\u0275conditional(!ctx.embedded ? 1 : -1);
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate(ctx.isEdit ? "Update Assignment" : ctx.embedded ? "Add New Seat Assignment" : "Add Assignment");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.embedded ? "Select a group, pick eligible team members, and check the target app licenses to bind." : "Select a group, choose group members, then check the app licenses to assign.");
      \u0275\u0275advance(3);
      \u0275\u0275textInterpolate(ctx.selectedMemberIds.length);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.selectedMemberIds.length === 1 ? "member selected" : "members selected");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.error ? 13 : -1);
      \u0275\u0275advance(2);
      \u0275\u0275conditional(ctx.embedded && ctx.selectedGroupId && ctx.selectableMemberOptions.length === 0 ? 15 : -1);
      \u0275\u0275advance(9);
      \u0275\u0275textInterpolate1("", ctx.activeGroups.length, " available");
      \u0275\u0275advance();
      \u0275\u0275property("ngModel", ctx.selectedGroupId)("disabled", ctx.activeGroups.length === 0);
      \u0275\u0275control();
      \u0275\u0275advance();
      \u0275\u0275property("ngValue", 0);
      \u0275\u0275advance(2);
      \u0275\u0275repeater(ctx.activeGroups);
      \u0275\u0275advance(2);
      \u0275\u0275conditional(ctx.activeGroups.length === 0 ? 30 : -1);
      \u0275\u0275advance(8);
      \u0275\u0275textInterpolate1("", ctx.selectableMemberOptions.length, " selectable");
      \u0275\u0275advance();
      \u0275\u0275property("disabled", !ctx.selectedGroupId);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.selectedMemberIds.length > 0 ? ctx.selectedMemberIds.length + " selected" : "Select group members");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1("", ctx.selectableMemberOptions.length, " available");
      \u0275\u0275advance();
      \u0275\u0275classProp("open", ctx.memberDropdownOpen);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.memberDropdownOpen ? 45 : -1);
      \u0275\u0275advance(8);
      \u0275\u0275textInterpolate1("", ctx.availableSubscriptionOptions.length, " available");
      \u0275\u0275advance(2);
      \u0275\u0275repeater(ctx.subscriptionOptions);
      \u0275\u0275advance(2);
      \u0275\u0275conditional(ctx.subscriptionOptions.length === 0 ? 57 : -1);
      \u0275\u0275advance(4);
      \u0275\u0275property("disabled", ctx.saving || ctx.subscriptionOptions.length === 0 || ctx.activeGroups.length === 0);
      \u0275\u0275advance();
      \u0275\u0275textInterpolate1(" ", ctx.saving ? "Saving..." : ctx.isEdit ? "Update" : ctx.embedded ? "Create Assignment" : "Create", " ");
    }
  }, dependencies: [CommonModule, FormsModule, \u0275NgNoValidate, NgSelectOption, \u0275NgSelectMultipleOption, DefaultValueAccessor, SelectControlValueAccessor, NgControlStatus, NgControlStatusGroup, NgModel, NgForm, RouterLink], styles: ['\n.form-shell[_ngcontent-%COMP%] {\n  max-width: 1180px;\n  margin: 0 auto;\n  padding: 1.25rem;\n  color: #0f2033;\n}\n.form-shell.embedded[_ngcontent-%COMP%] {\n  max-width: none;\n  padding: 0;\n}\n.breadcrumb[_ngcontent-%COMP%] {\n  margin: 0 0 1rem;\n  font-size: 1rem;\n}\n.breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #007c9f;\n}\n.breadcrumb[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: #333;\n}\n.title-row[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  gap: 1rem;\n  align-items: flex-end;\n  margin-bottom: 1rem;\n}\n.embedded[_ngcontent-%COMP%]   .title-row[_ngcontent-%COMP%] {\n  padding: 26px 30px 18px;\n  margin: 0;\n  border-bottom: 1px solid #edf1f6;\n}\n.embedded[_ngcontent-%COMP%]   .title-row[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  position: relative;\n  padding-left: 20px;\n  font-size: 19px;\n}\n.embedded[_ngcontent-%COMP%]   .title-row[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%]:before {\n  content: "";\n  position: absolute;\n  left: 0;\n  top: 9px;\n  width: 9px;\n  height: 9px;\n  border-radius: 50%;\n  background: #ed1747;\n}\n.embedded[_ngcontent-%COMP%]   .title-row[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  font-size: 13px;\n}\n.embedded[_ngcontent-%COMP%]   .count-panel[_ngcontent-%COMP%] {\n  min-width: 140px;\n  text-align: center;\n}\nh2[_ngcontent-%COMP%] {\n  margin: .1rem 0;\n  font-size: 1.8rem;\n  color: #091d2f;\n}\n.title-row[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: .25rem 0 0;\n  color: #4f6475;\n}\n.count-panel[_ngcontent-%COMP%] {\n  min-width: 140px;\n  border: 1px solid #d8dde3;\n  border-radius: .5rem;\n  padding: .65rem .8rem;\n  background: #f8fbff;\n  text-align: right;\n}\n.count-panel[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 1.5rem;\n}\n.count-panel[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: .85rem;\n  color: #526579;\n}\n.form-card[_ngcontent-%COMP%] {\n  display: grid;\n  gap: 1.2rem;\n  padding: 1.15rem;\n  border: 1px solid #d8dde3;\n  border-radius: .5rem;\n  background: #fff;\n  box-shadow: 0 10px 28px rgba(15, 32, 51, .06);\n}\n.embedded[_ngcontent-%COMP%]   .form-card[_ngcontent-%COMP%] {\n  padding: 28px 30px;\n  border: 0;\n  border-radius: 0;\n  box-shadow: none;\n}\n.embedded[_ngcontent-%COMP%]   .app-option.checked[_ngcontent-%COMP%] {\n  border: 2px solid #ed1747;\n  background: #fffafb;\n}\n.embedded[_ngcontent-%COMP%]   .app-option[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  accent-color: #ed1747;\n}\n.embedded[_ngcontent-%COMP%]   .actions[_ngcontent-%COMP%] {\n  padding-top: 18px;\n  border-top: 1px solid #edf1f6;\n}\n.embedded[_ngcontent-%COMP%]   .actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  min-width: 140px;\n  border-radius: 9px;\n  color: #475569;\n}\n.embedded[_ngcontent-%COMP%]   .actions[_ngcontent-%COMP%]   button[type=submit][_ngcontent-%COMP%] {\n  background: #ed1747;\n  color: #fff;\n  font-weight: 700;\n}\n.seat-notice[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  padding: 15px 18px;\n  border: 1px solid #f6d976;\n  border-radius: 12px;\n  background: #fffaf0;\n  color: #a64a16;\n}\n.seat-notice[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n  font-family: "Material Symbols Outlined";\n  font-style: normal;\n  width: 38px;\n  height: 38px;\n  display: grid;\n  place-items: center;\n  border-radius: 9px;\n  background: #fff0bd;\n  color: #c66b13;\n}\n.assignment-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: minmax(260px, 360px) minmax(0, 1fr);\n  gap: 1rem;\n}\n.field-block[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .45rem;\n  position: relative;\n}\nlabel[_ngcontent-%COMP%] {\n  font-weight: 600;\n}\n.required[_ngcontent-%COMP%] {\n  color: #c20000;\n}\n.panel-block[_ngcontent-%COMP%] {\n  align-content: start;\n}\n.section-label[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  gap: .75rem;\n  align-items: center;\n}\n.section-label[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: .9rem;\n  color: #64748b;\n}\n.group-select[_ngcontent-%COMP%], \n.member-dropdown-toggle[_ngcontent-%COMP%] {\n  width: 100%;\n  min-height: 48px;\n  border: 1px solid #abc0d1;\n  border-radius: .45rem;\n  background: #fff;\n  color: #0f2033;\n  font-size: .96rem;\n}\n.group-select[_ngcontent-%COMP%] {\n  padding: .55rem .75rem;\n}\n.group-select[_ngcontent-%COMP%]:focus, \n.member-dropdown-toggle[_ngcontent-%COMP%]:focus {\n  outline: 0;\n  border-color: #49a8c1;\n  box-shadow: 0 0 0 3px rgba(73, 168, 193, .16);\n}\n.member-dropdown-toggle[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: .75rem;\n  padding: .55rem .75rem;\n  text-align: left;\n}\n.member-dropdown-toggle[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-weight: 700;\n}\n.member-dropdown-toggle[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #64748b;\n}\n.member-dropdown-toggle[_ngcontent-%COMP%]:disabled {\n  opacity: .55;\n}\n.member-dropdown[_ngcontent-%COMP%] {\n  position: relative;\n}\n.member-dropdown.open[_ngcontent-%COMP%] {\n  z-index: 4;\n}\n.member-dropdown.open[_ngcontent-%COMP%]::before {\n  content: "";\n  position: absolute;\n  left: 1.25rem;\n  top: -7px;\n  width: 12px;\n  height: 12px;\n  background: #fff;\n  border-left: 1px solid #d7e0e8;\n  border-top: 1px solid #d7e0e8;\n  transform: rotate(45deg);\n}\n.member-list[_ngcontent-%COMP%] {\n  border: 1px solid #d7e0e8;\n  border-radius: .5rem;\n  background: #f8fafc;\n  max-height: 260px;\n  overflow: auto;\n}\n.member-tools[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr auto auto;\n  gap: .45rem;\n}\n.member-tools[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  min-width: 0;\n  border: 1px solid #abc0d1;\n  border-radius: .35rem;\n  padding: .55rem .65rem;\n}\n.member-tools[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #fff;\n  padding: .45rem .65rem;\n  color: #0f2033;\n}\n.member-tools[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:disabled {\n  opacity: .5;\n}\n.member-dropdown[_ngcontent-%COMP%]   .member-tools[_ngcontent-%COMP%] {\n  margin-top: .45rem;\n  padding: .55rem;\n  border: 1px solid #d7e0e8;\n  border-bottom: 0;\n  border-radius: .5rem .5rem 0 0;\n  background: #fff;\n}\n.member-dropdown[_ngcontent-%COMP%]   .member-list[_ngcontent-%COMP%] {\n  border-radius: 0 0 .5rem .5rem;\n}\n.member-list[_ngcontent-%COMP%] {\n  display: grid;\n  gap: 0;\n  padding: .25rem;\n}\n.member-option[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: auto 1fr;\n  gap: .65rem;\n  align-items: flex-start;\n  border-radius: .4rem;\n  padding: .65rem;\n  font-weight: 400;\n  cursor: pointer;\n}\n.member-option[_ngcontent-%COMP%]:hover, \n.member-option.checked[_ngcontent-%COMP%] {\n  background: #edfaff;\n}\n.member-option.disabled[_ngcontent-%COMP%] {\n  opacity: .62;\n  cursor: not-allowed;\n}\n.member-option[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  margin-top: .25rem;\n}\n.member-option[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .12rem;\n}\n.member-option[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: .95rem;\n}\n.member-option[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  font-size: .82rem;\n  color: #607384;\n}\n.member-option[_ngcontent-%COMP%]   em[_ngcontent-%COMP%] {\n  font-style: normal;\n  color: #a00000;\n  font-size: .82rem;\n}\n.empty-options[_ngcontent-%COMP%], \n.empty-apps[_ngcontent-%COMP%] {\n  margin: .6rem;\n  color: #6b7785;\n}\n.app-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));\n  gap: .75rem;\n}\n.app-option[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: auto 44px 1fr;\n  gap: .75rem;\n  align-items: flex-start;\n  border: 1px solid #d7e0e8;\n  border-radius: .5rem;\n  background: #f8fafc;\n  padding: .75rem;\n  cursor: pointer;\n  font-weight: 400;\n}\n.app-option.checked[_ngcontent-%COMP%] {\n  border-color: #189ab4;\n  background: #edfaff;\n}\n.app-option.disabled[_ngcontent-%COMP%] {\n  opacity: .62;\n  cursor: not-allowed;\n}\n.app-option[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  width: 16px;\n  height: 16px;\n  margin-top: .85rem;\n  accent-color: #189ab4;\n}\n.app-logo[_ngcontent-%COMP%] {\n  width: 44px;\n  height: 44px;\n  border-radius: .45rem;\n  border: 1px solid #c9d7e2;\n  background: #fff;\n  display: grid;\n  place-items: center;\n  overflow: hidden;\n}\n.app-logo[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 100%;\n  object-fit: contain;\n  padding: .25rem;\n}\n.app-logo[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  font-size: .82rem;\n  font-weight: 800;\n  color: #189ab4;\n}\n.app-option.checked[_ngcontent-%COMP%]   .checkmark[_ngcontent-%COMP%] {\n  border-color: #189ab4;\n  background: #189ab4;\n}\n.app-option.checked[_ngcontent-%COMP%]   .checkmark[_ngcontent-%COMP%]::after {\n  content: "\\2713";\n  color: #fff;\n  font-weight: 700;\n}\n.app-text[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .15rem;\n}\n.app-text[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 1rem;\n  color: #102337;\n}\n.app-text[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  font-size: .84rem;\n  color: #536879;\n}\n.app-text[_ngcontent-%COMP%]   em[_ngcontent-%COMP%] {\n  font-style: normal;\n  color: #a00000;\n  font-size: .82rem;\n}\n.actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: .65rem;\n  justify-content: flex-end;\n}\n.actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 0;\n  border-radius: .35rem;\n  padding: .58rem 1rem;\n  background: #fff;\n  color: #f00;\n  box-shadow: 0 8px 20px rgba(15, 32, 51, .09);\n}\n.actions[_ngcontent-%COMP%]   button[type=submit][_ngcontent-%COMP%] {\n  background: #f00;\n  color: #fff;\n}\n.actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:disabled {\n  opacity: .55;\n  cursor: not-allowed;\n}\n.error[_ngcontent-%COMP%] {\n  margin: 0;\n  color: #b00020;\n  font-weight: 500;\n}\n.load-error[_ngcontent-%COMP%] {\n  margin: 0 0 1rem;\n  border: 1px solid #efb5bd;\n  border-radius: .45rem;\n  background: #fff3f4;\n  padding: .7rem .85rem;\n}\n@media (max-width: 820px) {\n  .assignment-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .title-row[_ngcontent-%COMP%] {\n    display: grid;\n  }\n  .count-panel[_ngcontent-%COMP%] {\n    text-align: left;\n  }\n  .actions[_ngcontent-%COMP%] {\n    justify-content: flex-start;\n    flex-wrap: wrap;\n  }\n}\n@media (max-width: 520px) {\n  .member-tools[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr 1fr;\n  }\n  .member-tools[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n    grid-column: 1/-1;\n  }\n}\n/*# sourceMappingURL=account-assign-license-form.page.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountAssignLicenseFormPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-assign-license-form-page", standalone: true, imports: [CommonModule, FormsModule, RouterLink], template: `
    <section class="form-shell" [class.embedded]="embedded">
      @if (!embedded) { <p class="breadcrumb"><a routerLink="/account">Account</a> / <a routerLink="/account/user">Assign Licenses</a> / <span>{{ isEdit ? 'Update' : 'Add' }}</span></p> }
      <div class="title-row">
        <div>
          <h2>{{ isEdit ? 'Update Assignment' : (embedded ? 'Add New Seat Assignment' : 'Add Assignment') }}</h2>
          <p>{{ embedded ? 'Select a group, pick eligible team members, and check the target app licenses to bind.' : 'Select a group, choose group members, then check the app licenses to assign.' }}</p>
        </div>
        <div class="count-panel" aria-live="polite">
          <strong>{{ selectedMemberIds.length }}</strong>
          <span>{{ selectedMemberIds.length === 1 ? 'member selected' : 'members selected' }}</span>
        </div>
      </div>

      @if (error) { <p class="error load-error" role="alert">{{ error }}</p> }

      <form (ngSubmit)="save()" class="form-card">
        @if (embedded && selectedGroupId && selectableMemberOptions.length === 0) {
          <div class="seat-notice"><i>warning_amber</i><span><b>Notice for {{ selectedGroupName }}:</b> All members in this group currently have active licenses. Select another group or unassign existing seats to re-allocate.</span></div>
        }
        <div class="assignment-grid">
          <section class="field-block panel-block">
            <div class="section-label">
              <label>Group <span class="required">*</span></label>
              <span>{{ activeGroups.length }} available</span>
            </div>
            <select
              class="group-select"
              name="groupSelect"
              [ngModel]="selectedGroupId"
              (ngModelChange)="selectGroup($event)"
              [disabled]="activeGroups.length === 0"
            >
              <option [ngValue]="0" disabled>Select group</option>
              @for (group of activeGroups; track group.groupId) {
                <option [ngValue]="group.groupId">{{ group.name }} - {{ memberCount(group) }} members</option>
              }
            </select>
            @if (activeGroups.length === 0) {
              <p class="empty-options">No groups found. Please create a group first.</p>
            }
          </section>

          <section class="field-block panel-block">
            <div class="section-label">
              <label>Group Members <span class="required">*</span></label>
              <span>{{ selectableMemberOptions.length }} selectable</span>
            </div>
            <button
              type="button"
              class="member-dropdown-toggle"
              (click)="memberDropdownOpen = !memberDropdownOpen"
              [disabled]="!selectedGroupId"
            >
              <span>{{ selectedMemberIds.length > 0 ? selectedMemberIds.length + ' selected' : 'Select group members' }}</span>
              <small>{{ selectableMemberOptions.length }} available</small>
            </button>
            <div class="member-dropdown" [class.open]="memberDropdownOpen">
              @if (memberDropdownOpen) {
                <div class="member-tools">
                  <input
                    type="text"
                    name="memberSearch"
                    placeholder="Search members"
                    [(ngModel)]="memberSearch"
                  />
                  <button type="button" (click)="selectAllMembers()" [disabled]="selectableMemberOptions.length === 0">Select All</button>
                  <button type="button" (click)="clearMembers()" [disabled]="selectedMemberIds.length === 0">Clear</button>
                </div>
                <div class="member-list">
                  @for (member of filteredMemberOptions; track member.optionKey) {
                    <label class="member-option" [class.checked]="isMemberSelected(member.empId)" [class.disabled]="member.disabled">
                      <input
                        type="checkbox"
                        name="member-{{ member.empId }}"
                        [checked]="isMemberSelected(member.empId)"
                        [disabled]="member.disabled"
                        (change)="toggleMember(member.empId, $any($event.target).checked)"
                      />
                      <span>
                        <strong>{{ member.label }}</strong>
                        <small>{{ member.meta }}</small>
                      </span>
                    </label>
                  }
                  @if (selectedGroupId && filteredMemberOptions.length === 0) {
                    <p class="empty-options">No assignable members match your search.</p>
                  }
                  @if (!selectedGroupId) {
                    <p class="empty-options">Select a group to show its members.</p>
                  }
                </div>
              }
            </div>
          </section>
        </div>

        <div class="field-block">
          <div class="section-label">
            <label>Apps / Licenses <span class="required">*</span></label>
            <span>{{ availableSubscriptionOptions.length }} available</span>
          </div>
          <div class="app-grid">
            @for (item of subscriptionOptions; track item.optionKey) {
              <label class="app-option" [class.checked]="isSubscriptionSelected(item.subscriptionId)" [class.disabled]="item.disabled">
                <input
                  type="checkbox"
                  name="subscription-{{ item.subscriptionId }}"
                  [checked]="isSubscriptionSelected(item.subscriptionId)"
                  [disabled]="item.disabled"
                  (change)="toggleSubscription(item.subscriptionId, $any($event.target).checked)"
                />
                <span class="app-logo" aria-hidden="true">
                  @if (item.logoUrl) {
                    <img [src]="item.logoUrl" [alt]="item.productTitle + ' logo'" />
                  } @else {
                    <span>{{ appInitials(item.productTitle) }}</span>
                  }
                </span>
                <span class="app-text">
                  <strong>{{ item.productTitle }} <b class="app-status">ACTIVE</b></strong>
                  <small>{{ item.total > 1 ? 'Group Plan' : 'Individual Plan' }}</small>
                  <small>{{ item.remaining }} remaining of {{ item.total }} licenses</small>
                  <small>Expires {{ formatDate(item.expiresOn) }}</small>
                  @if (item.disabledReason) { <em>{{ item.disabledReason }}</em> }
                </span>
              </label>
            }
            @if (subscriptionOptions.length === 0) {
              <p class="empty-apps">No licenses found for assignment.</p>
            }
          </div>
        </div>

        <div class="actions">
          <button type="button" (click)="cancel()">Cancel</button>
          <button type="submit" [disabled]="saving || subscriptionOptions.length === 0 || activeGroups.length === 0">
            {{ saving ? 'Saving...' : (isEdit ? 'Update' : (embedded ? 'Create Assignment' : 'Create')) }}
          </button>
        </div>
      </form>
    </section>
  `, styles: ['/* angular:styles/component:css;859ae4222c7dad8b304d1eb565199d545eb5ac5d6da30a9081fc4d73c742d886;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-assign-license-form.page.ts */\n.form-shell {\n  max-width: 1180px;\n  margin: 0 auto;\n  padding: 1.25rem;\n  color: #0f2033;\n}\n.form-shell.embedded {\n  max-width: none;\n  padding: 0;\n}\n.breadcrumb {\n  margin: 0 0 1rem;\n  font-size: 1rem;\n}\n.breadcrumb a {\n  color: #007c9f;\n}\n.breadcrumb span {\n  color: #333;\n}\n.title-row {\n  display: flex;\n  justify-content: space-between;\n  gap: 1rem;\n  align-items: flex-end;\n  margin-bottom: 1rem;\n}\n.embedded .title-row {\n  padding: 26px 30px 18px;\n  margin: 0;\n  border-bottom: 1px solid #edf1f6;\n}\n.embedded .title-row h2 {\n  position: relative;\n  padding-left: 20px;\n  font-size: 19px;\n}\n.embedded .title-row h2:before {\n  content: "";\n  position: absolute;\n  left: 0;\n  top: 9px;\n  width: 9px;\n  height: 9px;\n  border-radius: 50%;\n  background: #ed1747;\n}\n.embedded .title-row p {\n  font-size: 13px;\n}\n.embedded .count-panel {\n  min-width: 140px;\n  text-align: center;\n}\nh2 {\n  margin: .1rem 0;\n  font-size: 1.8rem;\n  color: #091d2f;\n}\n.title-row p {\n  margin: .25rem 0 0;\n  color: #4f6475;\n}\n.count-panel {\n  min-width: 140px;\n  border: 1px solid #d8dde3;\n  border-radius: .5rem;\n  padding: .65rem .8rem;\n  background: #f8fbff;\n  text-align: right;\n}\n.count-panel strong {\n  display: block;\n  font-size: 1.5rem;\n}\n.count-panel span {\n  font-size: .85rem;\n  color: #526579;\n}\n.form-card {\n  display: grid;\n  gap: 1.2rem;\n  padding: 1.15rem;\n  border: 1px solid #d8dde3;\n  border-radius: .5rem;\n  background: #fff;\n  box-shadow: 0 10px 28px rgba(15, 32, 51, .06);\n}\n.embedded .form-card {\n  padding: 28px 30px;\n  border: 0;\n  border-radius: 0;\n  box-shadow: none;\n}\n.embedded .app-option.checked {\n  border: 2px solid #ed1747;\n  background: #fffafb;\n}\n.embedded .app-option input {\n  accent-color: #ed1747;\n}\n.embedded .actions {\n  padding-top: 18px;\n  border-top: 1px solid #edf1f6;\n}\n.embedded .actions button {\n  min-width: 140px;\n  border-radius: 9px;\n  color: #475569;\n}\n.embedded .actions button[type=submit] {\n  background: #ed1747;\n  color: #fff;\n  font-weight: 700;\n}\n.seat-notice {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  padding: 15px 18px;\n  border: 1px solid #f6d976;\n  border-radius: 12px;\n  background: #fffaf0;\n  color: #a64a16;\n}\n.seat-notice i {\n  font-family: "Material Symbols Outlined";\n  font-style: normal;\n  width: 38px;\n  height: 38px;\n  display: grid;\n  place-items: center;\n  border-radius: 9px;\n  background: #fff0bd;\n  color: #c66b13;\n}\n.assignment-grid {\n  display: grid;\n  grid-template-columns: minmax(260px, 360px) minmax(0, 1fr);\n  gap: 1rem;\n}\n.field-block {\n  display: grid;\n  gap: .45rem;\n  position: relative;\n}\nlabel {\n  font-weight: 600;\n}\n.required {\n  color: #c20000;\n}\n.panel-block {\n  align-content: start;\n}\n.section-label {\n  display: flex;\n  justify-content: space-between;\n  gap: .75rem;\n  align-items: center;\n}\n.section-label span {\n  font-size: .9rem;\n  color: #64748b;\n}\n.group-select,\n.member-dropdown-toggle {\n  width: 100%;\n  min-height: 48px;\n  border: 1px solid #abc0d1;\n  border-radius: .45rem;\n  background: #fff;\n  color: #0f2033;\n  font-size: .96rem;\n}\n.group-select {\n  padding: .55rem .75rem;\n}\n.group-select:focus,\n.member-dropdown-toggle:focus {\n  outline: 0;\n  border-color: #49a8c1;\n  box-shadow: 0 0 0 3px rgba(73, 168, 193, .16);\n}\n.member-dropdown-toggle {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: .75rem;\n  padding: .55rem .75rem;\n  text-align: left;\n}\n.member-dropdown-toggle span {\n  font-weight: 700;\n}\n.member-dropdown-toggle small {\n  color: #64748b;\n}\n.member-dropdown-toggle:disabled {\n  opacity: .55;\n}\n.member-dropdown {\n  position: relative;\n}\n.member-dropdown.open {\n  z-index: 4;\n}\n.member-dropdown.open::before {\n  content: "";\n  position: absolute;\n  left: 1.25rem;\n  top: -7px;\n  width: 12px;\n  height: 12px;\n  background: #fff;\n  border-left: 1px solid #d7e0e8;\n  border-top: 1px solid #d7e0e8;\n  transform: rotate(45deg);\n}\n.member-list {\n  border: 1px solid #d7e0e8;\n  border-radius: .5rem;\n  background: #f8fafc;\n  max-height: 260px;\n  overflow: auto;\n}\n.member-tools {\n  display: grid;\n  grid-template-columns: 1fr auto auto;\n  gap: .45rem;\n}\n.member-tools input {\n  min-width: 0;\n  border: 1px solid #abc0d1;\n  border-radius: .35rem;\n  padding: .55rem .65rem;\n}\n.member-tools button {\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #fff;\n  padding: .45rem .65rem;\n  color: #0f2033;\n}\n.member-tools button:disabled {\n  opacity: .5;\n}\n.member-dropdown .member-tools {\n  margin-top: .45rem;\n  padding: .55rem;\n  border: 1px solid #d7e0e8;\n  border-bottom: 0;\n  border-radius: .5rem .5rem 0 0;\n  background: #fff;\n}\n.member-dropdown .member-list {\n  border-radius: 0 0 .5rem .5rem;\n}\n.member-list {\n  display: grid;\n  gap: 0;\n  padding: .25rem;\n}\n.member-option {\n  display: grid;\n  grid-template-columns: auto 1fr;\n  gap: .65rem;\n  align-items: flex-start;\n  border-radius: .4rem;\n  padding: .65rem;\n  font-weight: 400;\n  cursor: pointer;\n}\n.member-option:hover,\n.member-option.checked {\n  background: #edfaff;\n}\n.member-option.disabled {\n  opacity: .62;\n  cursor: not-allowed;\n}\n.member-option input {\n  margin-top: .25rem;\n}\n.member-option span {\n  display: grid;\n  gap: .12rem;\n}\n.member-option strong {\n  font-size: .95rem;\n}\n.member-option small {\n  font-size: .82rem;\n  color: #607384;\n}\n.member-option em {\n  font-style: normal;\n  color: #a00000;\n  font-size: .82rem;\n}\n.empty-options,\n.empty-apps {\n  margin: .6rem;\n  color: #6b7785;\n}\n.app-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));\n  gap: .75rem;\n}\n.app-option {\n  display: grid;\n  grid-template-columns: auto 44px 1fr;\n  gap: .75rem;\n  align-items: flex-start;\n  border: 1px solid #d7e0e8;\n  border-radius: .5rem;\n  background: #f8fafc;\n  padding: .75rem;\n  cursor: pointer;\n  font-weight: 400;\n}\n.app-option.checked {\n  border-color: #189ab4;\n  background: #edfaff;\n}\n.app-option.disabled {\n  opacity: .62;\n  cursor: not-allowed;\n}\n.app-option input {\n  width: 16px;\n  height: 16px;\n  margin-top: .85rem;\n  accent-color: #189ab4;\n}\n.app-logo {\n  width: 44px;\n  height: 44px;\n  border-radius: .45rem;\n  border: 1px solid #c9d7e2;\n  background: #fff;\n  display: grid;\n  place-items: center;\n  overflow: hidden;\n}\n.app-logo img {\n  width: 100%;\n  height: 100%;\n  object-fit: contain;\n  padding: .25rem;\n}\n.app-logo span {\n  font-size: .82rem;\n  font-weight: 800;\n  color: #189ab4;\n}\n.app-option.checked .checkmark {\n  border-color: #189ab4;\n  background: #189ab4;\n}\n.app-option.checked .checkmark::after {\n  content: "\\2713";\n  color: #fff;\n  font-weight: 700;\n}\n.app-text {\n  display: grid;\n  gap: .15rem;\n}\n.app-text strong {\n  font-size: 1rem;\n  color: #102337;\n}\n.app-text small {\n  font-size: .84rem;\n  color: #536879;\n}\n.app-text em {\n  font-style: normal;\n  color: #a00000;\n  font-size: .82rem;\n}\n.actions {\n  display: flex;\n  gap: .65rem;\n  justify-content: flex-end;\n}\n.actions button {\n  border: 0;\n  border-radius: .35rem;\n  padding: .58rem 1rem;\n  background: #fff;\n  color: #f00;\n  box-shadow: 0 8px 20px rgba(15, 32, 51, .09);\n}\n.actions button[type=submit] {\n  background: #f00;\n  color: #fff;\n}\n.actions button:disabled {\n  opacity: .55;\n  cursor: not-allowed;\n}\n.error {\n  margin: 0;\n  color: #b00020;\n  font-weight: 500;\n}\n.load-error {\n  margin: 0 0 1rem;\n  border: 1px solid #efb5bd;\n  border-radius: .45rem;\n  background: #fff3f4;\n  padding: .7rem .85rem;\n}\n@media (max-width: 820px) {\n  .assignment-grid {\n    grid-template-columns: 1fr;\n  }\n  .title-row {\n    display: grid;\n  }\n  .count-panel {\n    text-align: left;\n  }\n  .actions {\n    justify-content: flex-start;\n    flex-wrap: wrap;\n  }\n}\n@media (max-width: 520px) {\n  .member-tools {\n    grid-template-columns: 1fr 1fr;\n  }\n  .member-tools input {\n    grid-column: 1/-1;\n  }\n}\n/*# sourceMappingURL=account-assign-license-form.page.css.map */\n'] }]
  }], null, { embedded: [{
    type: Input
  }], assignmentSaved: [{
    type: Output
  }], dismissed: [{
    type: Output
  }] });
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountAssignLicenseFormPageComponent, { className: "AccountAssignLicenseFormPageComponent", filePath: "src/app/pages/account-assign-license-form.page.ts", lineNumber: 219 });
})();

export {
  AccountAssignLicenseFormPageComponent
};
//# debugId=188fcdc3-791c-51c8-83fe-183b8b23820a
//# sourceMappingURL=chunk-DRVNQNE6.js.map
