import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, catchError, concatMap, forkJoin, from, map, of, switchMap, toArray } from 'rxjs';
import { ApiService } from '../core/api.service';
import { SoftwareAppsService } from '../core/software-apps.service';
import { AssignLicenseItem, EmployeeItem, GroupItem, Order, Product, ProductPlan, SoftwareApp, Subscription } from '../core/models';
import { toImageDataUrl } from '../core/image-data-url';

type MemberOption = {
  optionKey: string;
  empId: number;
  tenantUserId?: number;
  label: string;
  meta: string;
  disabled: boolean;
  disabledReason: string;
};

type SubscriptionOption = {
  optionKey: string;
  subscriptionId: number;
  productId: number;
  productTitle: string;
  logoUrl: string;
  remaining: number;
  total: number;
  expiresOn: string;
  disabled: boolean;
  disabledReason: string;
};

@Component({
  selector: 'app-account-assign-license-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="form-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a> / <a routerLink="/account/user">Assign Licenses</a> / <span>{{ isEdit ? 'Update' : 'Add' }}</span></p>
      <div class="title-row">
        <div>
          <h2>{{ isEdit ? 'Update Assignment' : 'Add Assignment' }}</h2>
          <p>Select a group, choose group members, then check the app licenses to assign.</p>
        </div>
        <div class="count-panel" aria-live="polite">
          <strong>{{ selectedMemberIds.length }}</strong>
          <span>{{ selectedMemberIds.length === 1 ? 'member selected' : 'members selected' }}</span>
        </div>
      </div>

      <form (ngSubmit)="save()" class="form-card">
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
          <button type="button" routerLink="/account/user">Cancel</button>
          <button type="submit" [disabled]="saving || subscriptionOptions.length === 0 || activeGroups.length === 0">
            {{ saving ? 'Saving...' : (isEdit ? 'Update' : 'Create') }}
          </button>
        </div>
        @if (error) { <p class="error">{{ error }}</p> }
      </form>
    </section>
  `,
  styles: [`
    .form-shell{max-width:1180px;margin:0 auto;padding:1.25rem;color:#0f2033}
    .breadcrumb{margin:0 0 1rem;font-size:1rem}.breadcrumb a{color:#007c9f}.breadcrumb span{color:#333}
    .title-row{display:flex;justify-content:space-between;gap:1rem;align-items:flex-end;margin-bottom:1rem}
    h2{margin:.1rem 0;font-size:1.8rem;color:#091d2f}.title-row p{margin:.25rem 0 0;color:#4f6475}
    .count-panel{min-width:140px;border:1px solid #d8dde3;border-radius:.5rem;padding:.65rem .8rem;background:#f8fbff;text-align:right}
    .count-panel strong{display:block;font-size:1.5rem}.count-panel span{font-size:.85rem;color:#526579}
    .form-card{display:grid;gap:1.2rem;padding:1.15rem;border:1px solid #d8dde3;border-radius:.5rem;background:#fff;box-shadow:0 10px 28px rgba(15,32,51,.06)}
    .assignment-grid{display:grid;grid-template-columns:minmax(260px,360px) minmax(0,1fr);gap:1rem}
    .field-block{display:grid;gap:.45rem;position:relative}label{font-weight:600}.required{color:#c20000}
    .panel-block{align-content:start}.section-label{display:flex;justify-content:space-between;gap:.75rem;align-items:center}.section-label span{font-size:.9rem;color:#64748b}
    .group-select,.member-dropdown-toggle{width:100%;min-height:48px;border:1px solid #abc0d1;border-radius:.45rem;background:#fff;color:#0f2033;font-size:.96rem}
    .group-select{padding:.55rem .75rem}.group-select:focus,.member-dropdown-toggle:focus{outline:0;border-color:#49a8c1;box-shadow:0 0 0 3px rgba(73,168,193,.16)}
    .member-dropdown-toggle{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding:.55rem .75rem;text-align:left}
    .member-dropdown-toggle span{font-weight:700}.member-dropdown-toggle small{color:#64748b}.member-dropdown-toggle:disabled{opacity:.55}
    .member-dropdown{position:relative}.member-dropdown.open{z-index:4}
    .member-dropdown.open::before{content:'';position:absolute;left:1.25rem;top:-7px;width:12px;height:12px;background:#fff;border-left:1px solid #d7e0e8;border-top:1px solid #d7e0e8;transform:rotate(45deg)}
    .member-list{border:1px solid #d7e0e8;border-radius:.5rem;background:#f8fafc;max-height:260px;overflow:auto}
    .member-tools{display:grid;grid-template-columns:1fr auto auto;gap:.45rem}.member-tools input{min-width:0;border:1px solid #abc0d1;border-radius:.35rem;padding:.55rem .65rem}
    .member-tools button{border:1px solid #d8dde3;border-radius:.35rem;background:#fff;padding:.45rem .65rem;color:#0f2033}.member-tools button:disabled{opacity:.5}
    .member-dropdown .member-tools{margin-top:.45rem;padding:.55rem;border:1px solid #d7e0e8;border-bottom:0;border-radius:.5rem .5rem 0 0;background:#fff}
    .member-dropdown .member-list{border-radius:0 0 .5rem .5rem}
    .member-list{display:grid;gap:0;padding:.25rem}.member-option{display:grid;grid-template-columns:auto 1fr;gap:.65rem;align-items:flex-start;border-radius:.4rem;padding:.65rem;font-weight:400;cursor:pointer}
    .member-option:hover,.member-option.checked{background:#edfaff}.member-option.disabled{opacity:.62;cursor:not-allowed}.member-option input{margin-top:.25rem}
    .member-option span{display:grid;gap:.12rem}.member-option strong{font-size:.95rem}.member-option small{font-size:.82rem;color:#607384}.member-option em{font-style:normal;color:#a00000;font-size:.82rem}
    .empty-options,.empty-apps{margin:.6rem;color:#6b7785}.app-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:.75rem}
    .app-option{display:grid;grid-template-columns:auto 44px 1fr;gap:.75rem;align-items:flex-start;border:1px solid #d7e0e8;border-radius:.5rem;background:#f8fafc;padding:.75rem;cursor:pointer;font-weight:400}
    .app-option.checked{border-color:#189ab4;background:#edfaff}.app-option.disabled{opacity:.62;cursor:not-allowed}.app-option input{width:16px;height:16px;margin-top:.85rem;accent-color:#189ab4}
    .app-logo{width:44px;height:44px;border-radius:.45rem;border:1px solid #c9d7e2;background:#fff;display:grid;place-items:center;overflow:hidden}
    .app-logo img{width:100%;height:100%;object-fit:contain;padding:.25rem}.app-logo span{font-size:.82rem;font-weight:800;color:#189ab4}
    .app-option.checked .checkmark{border-color:#189ab4;background:#189ab4}.app-option.checked .checkmark::after{content:'✓';color:#fff;font-weight:700}
    .app-text{display:grid;gap:.15rem}.app-text strong{font-size:1rem;color:#102337}.app-text small{font-size:.84rem;color:#536879}.app-text em{font-style:normal;color:#a00000;font-size:.82rem}
    .actions{display:flex;gap:.65rem;justify-content:flex-end}.actions button{border:0;border-radius:.35rem;padding:.58rem 1rem;background:#fff;color:#f00;box-shadow:0 8px 20px rgba(15,32,51,.09)}
    .actions button[type=submit]{background:#f00;color:#fff}.actions button:disabled{opacity:.55;cursor:not-allowed}.error{margin:0;color:#b00020;font-weight:500}
    @media (max-width:820px){.assignment-grid{grid-template-columns:1fr}.title-row{display:grid}.count-panel{text-align:left}.actions{justify-content:flex-start;flex-wrap:wrap}}
    @media (max-width:520px){.member-tools{grid-template-columns:1fr 1fr}.member-tools input{grid-column:1/-1}}
  `]
})
export class AccountAssignLicenseFormPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly softwareApps = inject(SoftwareAppsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  assignLicenseId: number | null = null;
  selectedGroupId = 0;
  selectedMemberIds: number[] = [];
  memberDropdownOpen = false;
  memberSearch = '';
  selectedSubscriptionIds: number[] = [];
  groups: GroupItem[] = [];
  employees: EmployeeItem[] = [];
  memberOptions: MemberOption[] = [];
  assignments: AssignLicenseItem[] = [];
  subscriptions: Subscription[] = [];
  realSubscriptions: Subscription[] = [];
  appProducts: Product[] = [];
  myApps: SoftwareApp[] = [];
  subscriptionOptions: SubscriptionOption[] = [];
  error = '';
  saving = false;

  get isEdit(): boolean { return this.assignLicenseId !== null; }

  get activeGroups(): GroupItem[] {
    return (this.groups ?? [])
      .filter((group) => group.isActive !== false && group.canManageMembers)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  get filteredMemberOptions(): MemberOption[] {
    const q = this.memberSearch.trim().toLowerCase();
    const options = this.memberDisplayOptions;
    return q
      ? options.filter((item) => (`${item.label} ${item.meta}`).toLowerCase().includes(q))
      : options;
  }

  get selectableMemberOptions(): MemberOption[] {
    return this.memberOptions.filter((item) => !item.disabled && !this.isEmployeeAssignedToSelectedApps(item.empId));
  }

  get memberDisplayOptions(): MemberOption[] {
    return this.memberOptions.filter((item) => !this.isEmployeeAssignedToSelectedApps(item.empId));
  }

  get availableSubscriptionOptions(): SubscriptionOption[] {
    return this.subscriptionOptions.filter((item) => !item.disabled);
  }

  get activeSelectionOptions(): SubscriptionOption[] {
    const selected = this.selectedSubscriptionIds
      .map((subscriptionId) => this.subscriptionOptions.find((item) => item.subscriptionId === subscriptionId))
      .filter((option): option is SubscriptionOption => !!option);
    if (selected.length > 0) {
      return selected;
    }
    return this.subscriptionOptions.length === 1 ? [this.subscriptionOptions[0]] : [];
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('assignLicenseId'));
    const isEdit = Number.isFinite(id) && id > 0;
    this.assignLicenseId = isEdit ? id : null;
    this.loadFormData(isEdit ? id : null);
  }

  selectGroup(groupId: number): void {
    this.selectedGroupId = Number(groupId) || 0;
    this.selectedMemberIds = [];
    this.memberDropdownOpen = false;
    this.memberSearch = '';
    this.error = '';
    this.refreshMemberOptions();
    this.autoSelectSingleMember();
    this.refreshSubscriptionOptions();
  }

  toggleMember(empId: number, checked: boolean): void {
    this.error = '';
    const option = this.memberOptions.find((item) => item.empId === empId);
    if (option?.disabled) return;
    const selected = new Set(this.selectedMemberIds);
    checked ? selected.add(empId) : selected.delete(empId);
    this.selectedMemberIds = this.memberOptions
      .filter((item) => selected.has(item.empId) && !item.disabled)
      .map((item) => item.empId);
    this.refreshSubscriptionOptions();
  }

  selectAllMembers(): void {
    this.selectedMemberIds = this.selectableMemberOptions.map((item) => item.empId);
    this.refreshSubscriptionOptions();
  }

  clearMembers(): void {
    this.selectedMemberIds = [];
    this.refreshSubscriptionOptions();
  }

  isMemberSelected(empId: number): boolean {
    return this.selectedMemberIds.includes(empId);
  }

  memberCount(group: GroupItem): number {
    return this.groupMemberIds(group).length;
  }

  toggleSubscription(subscriptionId: number, checked: boolean): void {
    this.error = '';
    if (this.isEdit) {
      this.selectedSubscriptionIds = checked ? [subscriptionId] : [];
      this.refreshMemberOptions();
      return;
    }
    const selected = new Set(this.selectedSubscriptionIds);
    checked ? selected.add(subscriptionId) : selected.delete(subscriptionId);
    this.selectedSubscriptionIds = this.subscriptionOptions
      .filter((item) => selected.has(item.subscriptionId))
      .map((item) => item.subscriptionId);
    this.refreshMemberOptions();
  }

  isSubscriptionSelected(subscriptionId: number): boolean {
    return this.selectedSubscriptionIds.includes(subscriptionId);
  }

  save(): void {
    if (this.saving) {
      return;
    }

    this.error = '';
    this.memberDropdownOpen = false;
    this.memberSearch = '';
    const selectedIds = this.selectedSubscriptionIds.filter((id) => Number.isFinite(id) && id !== 0);
    const employeeIds = this.selectedMemberIds.filter((id) => Number.isFinite(id) && id > 0);
    if (!this.selectedGroupId) {
      this.error = 'Please select a group.';
      return;
    }
    if (employeeIds.length === 0) {
      this.error = 'Please select at least one group member.';
      return;
    }
    if (selectedIds.length === 0) {
      this.error = 'Please check at least one app license.';
      return;
    }

    this.saving = true;
    this.cdr.detectChanges();
    const selectedMembers = employeeIds
      .map((empId) => this.memberOptions.find((item) => item.empId === empId))
      .filter((item): item is MemberOption => !!item);

    if (this.isEdit) {
      const member = selectedMembers[0];
      this.api.updateAssignLicense(this.assignLicenseId as number, { tenantUserId: member?.tenantUserId, empId: member?.empId, subscriptionId: selectedIds[0], groupId: this.selectedGroupId, isActive: true })
        .subscribe({
          next: () => this.router.navigateByUrl('/account/user'),
          error: (err) => this.handleSaveError(err, 'update')
        });
      return;
    }

    const requests: Array<{ tenantUserId?: number; empId: number; subscriptionId: number }> = [];
    for (const member of selectedMembers) {
      for (const subscriptionId of selectedIds) {
        requests.push({ tenantUserId: member.tenantUserId, empId: member.empId, subscriptionId });
      }
    }

    from(requests).pipe(
      concatMap(({ tenantUserId, empId, subscriptionId }) =>
        this.api.createAssignLicense({ tenantUserId, empId, subscriptionId, groupId: this.selectedGroupId, isActive: true })
      ),
      toArray()
    ).subscribe({
      next: (created) => this.handleCreateSuccess(created),
      error: (err) => this.handleSaveError(err, 'create')
    });
  }

  formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString();
  }

  appInitials(title: string): string {
    const words = (title || 'App').trim().split(/\s+/).filter(Boolean);
    return words.slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('') || 'A';
  }

  private loadFormData(assignmentId: number | null): void {
    const baseRequests = {
      groups: this.api.getGroups(true).pipe(catchError(() => of([] as GroupItem[]))),
      employees: this.api.getEmployees().pipe(catchError(() => of([] as EmployeeItem[]))),
      subscriptions: this.api.getAssignableSubscriptions().pipe(catchError(() => of([] as Subscription[]))),
      mySubscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of([] as Subscription[]))),
      assignments: this.api.getAssignLicenses().pipe(catchError(() => of([] as AssignLicenseItem[]))),
      myApps: this.api.getMySoftwareApps().pipe(catchError(() => of([] as SoftwareApp[]))),
      appProducts: this.api.getProducts(false, undefined, undefined, undefined, true).pipe(catchError(() => of([] as Product[]))),
      orders: this.api.getMyOrders().pipe(catchError(() => of([] as Order[])))
    };

    const requests = assignmentId
      ? { ...baseRequests, assignment: this.api.getAssignLicenseById(assignmentId).pipe(catchError(() => of(null))) }
      : { ...baseRequests, assignment: of(null) };

    forkJoin(requests)
      .pipe(
        switchMap((res) => {
          const activeAssignable = this.filterActiveSubscriptions(res.subscriptions ?? []);
          const activeMySubscriptions = this.filterActiveSubscriptions(res.mySubscriptions ?? []);
          const assignableWithIds = activeAssignable.filter((x) => (x.subscriptionId || 0) > 0);
          const myWithIds = activeMySubscriptions.filter((x) => (x.subscriptionId || 0) > 0);

          if (assignableWithIds.length > 0) return of({ ...res, resolvedSubscriptions: assignableWithIds });
          if (myWithIds.length > 0) return of({ ...res, resolvedSubscriptions: myWithIds });
          if (activeAssignable.length > 0) return of({ ...res, resolvedSubscriptions: activeAssignable });
          if (activeMySubscriptions.length > 0) return of({ ...res, resolvedSubscriptions: activeMySubscriptions });

          const fallbackProductIds = Array.from(new Set((res.myApps ?? [])
            .map((x) => x.softwareAppId)
            .filter((x) => Number.isFinite(Number(x)) && Number(x) > 0)));
          if (fallbackProductIds.length === 0) {
            return of({ ...res, resolvedSubscriptions: [] as Subscription[] });
          }

          return this.buildFallbackSubscriptionsFromOrders(res.orders ?? [], fallbackProductIds, res.myApps ?? []).pipe(
            map((fallbackSubscriptions) => ({ ...res, resolvedSubscriptions: fallbackSubscriptions }))
          );
        })
      )
      .subscribe({
        next: (res) => {
          this.groups = res.groups ?? [];
          this.employees = res.employees ?? [];
          this.subscriptions = res.resolvedSubscriptions ?? [];
          this.realSubscriptions = this.filterActiveSubscriptions([
            ...(res.subscriptions ?? []),
            ...(res.mySubscriptions ?? [])
          ]).filter((x) => (x.subscriptionId || 0) > 0);
          this.assignments = res.assignments ?? [];
          this.myApps = res.myApps ?? [];
          this.appProducts = res.appProducts ?? [];

          if (res.assignment) {
            this.selectedMemberIds = res.assignment.empId ? [res.assignment.empId] : [];
            this.selectedSubscriptionIds = [res.assignment.subscriptionId];
            this.selectedGroupId = res.assignment.empId
              ? this.findGroupIdForEmployee(res.assignment.empId) || this.activeGroups[0]?.groupId || 0
              : this.activeGroups[0]?.groupId || 0;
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
            this.error = 'No licenses found for assignment.';
          } else if (this.activeGroups.length === 0) {
            this.error = 'No groups found. Please create a group first.';
            } else if (this.selectableMemberOptions.length === 0) {
              this.error = 'No assignable members found in the selected group.';
          } else {
            this.error = '';
          }
        },
        error: () => (this.error = 'Failed to load form data.')
      });
  }

  private refreshMemberOptions(): void {
    const group = this.activeGroups.find((item) => item.groupId === this.selectedGroupId);
    const selectedMemberSet = new Set(this.groupMemberIds(group));
    this.memberOptions = (this.employees ?? [])
      .filter((employee) => employee.isActive !== false && selectedMemberSet.has(employee.empId))
      .map((employee) => {
        const name = [employee.firstName, employee.lastName].filter(Boolean).join(' ').trim();
        const baseName = name || employee.primaryEmail || `Employee #${employee.empId}`;
        const memberUser = group?.memberUsers?.find((item) => item.employeeId === employee.empId);
        const employeeIndex = group?.memberEmployeeIds?.findIndex((id) => Number(id) === employee.empId) ?? -1;
        const groupTenantUserId = employeeIndex >= 0
          ? Number(group?.memberTenantUserIds?.[employeeIndex] || 0)
          : 0;
        return {
          optionKey: `emp-${employee.empId}`,
          empId: employee.empId,
          // OrganizationGroupMembers.TenantUserId is the authoritative ID
          // for this assignment. Do not replace it with the employee API's
          // linked-user value, which may belong to a different tenant.
          tenantUserId: memberUser?.tenantUserId || groupTenantUserId || employee.tenantUserId || undefined,
          label: `${employee.empCode || `EMP-${employee.empId}`} - ${baseName}`,
          meta: employee.primaryEmail || 'No email',
          // Group members must remain selectable even when their account has
          // not been linked yet. The API still validates the existing tenant
          // user and never provisions one during license assignment.
          disabled: false,
          disabledReason: ''
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
    this.selectedMemberIds = this.selectedMemberIds.filter((empId) =>
      this.selectableMemberOptions.some((item) => item.empId === empId && !item.disabled)
    );
  }

  private autoSelectSingleMember(): void {
    if (this.isEdit || this.selectedMemberIds.length > 0) {
      return;
    }

    const options = this.selectableMemberOptions;
    if (options.length === 1) {
      this.selectedMemberIds = [options[0].empId];
    }
  }

  private refreshSubscriptionOptions(): void {
    this.subscriptionOptions = this.buildSubscriptionOptions(this.subscriptions);
    this.selectedSubscriptionIds = this.selectedSubscriptionIds.filter((id) =>
      this.subscriptionOptions.some((item) => item.subscriptionId === id && !item.disabled)
    );
    this.refreshMemberOptions();
  }

  private buildSubscriptionOptions(subscriptions: Subscription[]): SubscriptionOption[] {
    const active = this.filterActiveSubscriptions(subscriptions).filter((sub) => this.isGroupPlanSubscription(sub));
    const latestByProduct = new Map<number, Subscription>();
    for (const sub of active) {
      const current = latestByProduct.get(sub.productId);
      if (!current || this.parseDate(sub.startOn) > this.parseDate(current.startOn)) {
        latestByProduct.set(sub.productId, sub);
      }
    }

    const requestedMemberCount = Math.max(1, this.selectedMemberIds.length);
    const options: SubscriptionOption[] = [];
    for (const sub of latestByProduct.values()) {
      let resolvedSubscriptionId = sub.subscriptionId;
      if (resolvedSubscriptionId <= 0) {
        const realMatch = this.realSubscriptions.find((x) => x.productId === sub.productId);
        resolvedSubscriptionId = realMatch?.subscriptionId ?? sub.subscriptionId;
      }

      const assignedRows = (this.assignments ?? []).filter((x) =>
        this.assignmentMatchesApp(x, resolvedSubscriptionId, sub.productId, sub.productTitle)
      );
      const selectedAlreadyAssigned = this.selectedMemberIds.some((empId) =>
        assignedRows.some((x) => x.empId === empId && (this.isEdit ? x.assignLicenseId !== this.assignLicenseId : true))
      );
      const remainingFromApi = Math.max(0, Number(sub.noOfLicenses || 0));
      const assignedCount = assignedRows.filter((x) => !this.isEdit || x.assignLicenseId !== this.assignLicenseId).length;
      const planTotal = Math.max(0, Number(sub.noOfLicensesAssigned || 0));
      const total = Math.max(1, planTotal || (remainingFromApi + assignedRows.length));
      const computedRemaining = Math.max(0, total - assignedCount);
      const remaining = Math.min(remainingFromApi || computedRemaining, computedRemaining);
      const noRemaining = remaining <= 0;
      const notEnoughLicenses = !this.isEdit && requestedMemberCount > remaining;

      options.push({
        optionKey: `sub-${resolvedSubscriptionId}`,
        subscriptionId: resolvedSubscriptionId,
        productId: sub.productId,
        productTitle: sub.productTitle || `App #${sub.productId}`,
        logoUrl: this.resolveAppLogoUrl(sub.productId, sub.productTitle),
        remaining,
        total,
        expiresOn: sub.expiredOn,
        disabled: selectedAlreadyAssigned || noRemaining || notEnoughLicenses,
        disabledReason: selectedAlreadyAssigned
          ? 'Already assigned to selected member'
          : (noRemaining ? 'No remaining licenses' : (notEnoughLicenses ? `Select ${remaining} or fewer members` : ''))
      });
    }

    return options.sort((a, b) => a.productTitle.localeCompare(b.productTitle));
  }

  private groupMemberIds(group: GroupItem | undefined): number[] {
    if (!group) return [];
    return Array.from(new Set([
      ...(group.adminEmployeeIds ?? []),
      ...(group.memberEmployeeIds ?? [])
    ].map((empId) => Number(empId)).filter((empId) => empId > 0)));
  }

  private findGroupIdForEmployee(empId: number): number {
    return this.activeGroups.find((group) => this.groupMemberIds(group).includes(empId))?.groupId ?? 0;
  }

  private isEmployeeAssignedToSelectedApps(empId: number): boolean {
    const selectedApps = this.selectedSubscriptionIds
      .map((subscriptionId) => this.findSubscriptionOption(subscriptionId))
      .filter((option): option is SubscriptionOption => !!option);
    const appsToCheck = selectedApps.length > 0 ? selectedApps : this.activeSelectionOptions;

    return appsToCheck.some((option) =>
      this.assignments.some((assignment) =>
        assignment.empId === empId &&
        this.assignmentMatchesApp(assignment, option.subscriptionId, option.productId, option.productTitle) &&
        (!this.isEdit || assignment.assignLicenseId !== this.assignLicenseId)
      )
    );
  }

  private assignmentMatchesApp(
    assignment: AssignLicenseItem,
    subscriptionId: number,
    productId: number,
    productTitle: string
  ): boolean {
    if (assignment.subscriptionId === subscriptionId) {
      return true;
    }

    const assignedSubscription = this.findSubscriptionById(assignment.subscriptionId);
    if (assignedSubscription?.productId === productId) {
      return true;
    }

    const assignedTitle = (assignment.productTitle || assignedSubscription?.productTitle || '').trim().toLowerCase();
    return !!assignedTitle && assignedTitle === (productTitle || '').trim().toLowerCase();
  }

  private findSubscriptionOption(subscriptionId: number): SubscriptionOption | undefined {
    return this.subscriptionOptions.find((item) => item.subscriptionId === subscriptionId)
      ?? this.buildSubscriptionOptions(this.subscriptions).find((item) => item.subscriptionId === subscriptionId);
  }

  private findSubscriptionById(subscriptionId: number): Subscription | undefined {
    return this.subscriptions.find((item) => item.subscriptionId === subscriptionId)
      ?? this.realSubscriptions.find((item) => item.subscriptionId === subscriptionId);
  }

  private resolveAppLogoUrl(productId: number, productTitle: string): string {
    const product = this.appProducts.find((item) => item.productId === productId)
      ?? this.appProducts.find((item) => item.title.trim().toLowerCase() === (productTitle || '').trim().toLowerCase());
    const app = this.myApps.find((item) => item.softwareAppId === productId)
      ?? this.myApps.find((item) => item.name.trim().toLowerCase() === (productTitle || '').trim().toLowerCase());
    return toImageDataUrl(product?.logoFileNameBase64 || app?.logoFileNameBase64 || '');
  }

  private filterActiveSubscriptions(items: Subscription[]): Subscription[] {
    const now = Date.now();
    return (items ?? []).filter((sub) => {
      if (sub.isActive === false || sub.isExpired) return false;
      const end = Date.parse(sub.expiredOn);
      return Number.isFinite(end) ? end > now : true;
    });
  }

  private isGroupPlanSubscription(sub: Subscription): boolean {
    const planType = (sub.planType || '').trim().toLowerCase();
    if (planType === 'group plan') return true;
    if (planType === 'individual plan') return false;
    return Math.max(Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0)) > 1;
  }

  private parseDate(value: string): number {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private handleSaveError(err: unknown, action: 'create' | 'update'): void {
    const error = err as { error?: string | { message?: string; title?: string } };
    const apiMessage = typeof error?.error === 'string'
      ? error.error
      : (error?.error?.message || error?.error?.title || '');
    this.error = apiMessage || `Failed to ${action} assignment.`;
    this.saving = false;
  }

  private async handleCreateSuccess(created: AssignLicenseItem[]): Promise<void> {
    await this.softwareApps.refreshMyApps();
    if (this.selectedGroupId > 0) {
      await this.softwareApps.refreshGroupApps(this.selectedGroupId);
    }
    await this.router.navigateByUrl('/account/user');
  }

  private buildFallbackSubscriptionsFromOrders(
    orders: Order[],
    productIds: number[],
    myApps: SoftwareApp[]
  ) {
    const paidConfirmed = (orders ?? []).filter((o) => o.status === 2 && o.paymentStatus === 2);
    const relevantItems = paidConfirmed
      .flatMap((o) => (o.items ?? []).map((item) => ({ ...item, createdAtUtc: o.createdAtUtc })))
      .filter((x) => productIds.includes(x.productId));

    if (relevantItems.length === 0) {
      return of([] as Subscription[]);
    }

    const uniqueIds = Array.from(new Set(relevantItems.map((x) => x.productId)));
    return forkJoin(
      uniqueIds.map((productId) =>
        this.api.getProductPlans(productId).pipe(
          catchError(() => of([] as ProductPlan[])),
          map((plans) => ({ productId, plans: (plans ?? []).filter((p) => (p.durationInMonths ?? 0) > 0) }))
        )
      )
    ).pipe(
      map((planRows) => {
        const plansByProduct = new Map<number, ProductPlan[]>(planRows.map((x) => [x.productId, x.plans]));
        const appNameById = new Map<number, string>((myApps ?? []).map((x) => [x.softwareAppId, x.name]));
        const rows: Subscription[] = [];

        for (const pid of uniqueIds) {
          const itemsForProduct = relevantItems
            .filter((x) => x.productId === pid)
            .sort((a, b) => Date.parse(a.createdAtUtc) - Date.parse(b.createdAtUtc));
          const plans = plansByProduct.get(pid) ?? [];
          if (itemsForProduct.length === 0 || plans.length === 0) {
            continue;
          }

          const startDate = new Date(itemsForProduct[0].createdAtUtc);
          if (Number.isNaN(startDate.getTime())) {
            continue;
          }

          let endDate = new Date(startDate);
          let totalLicenses = 0;
          for (const item of itemsForProduct) {
            const matched = this.resolvePurchasedPlan(plans, item.unitPrice || 0);
            if (!matched) continue;

            if (matched.licenseCount <= 1) continue;
            totalLicenses += matched.licenseCount * Math.max(1, item.quantity || 1);
            endDate = new Date(endDate);
            endDate.setMonth(endDate.getMonth() + matched.durationInMonths);
          }

          if (totalLicenses <= 1) {
            continue;
          }

          rows.push({
            subscriptionId: -pid,
            tenantId: 0,
            productId: pid,
            productTitle: appNameById.get(pid) || `App #${pid}`,
            productPlanId: 0,
            durationInMonths: 0,
            noOfLicenses: totalLicenses,
            noOfLicensesAssigned: totalLicenses,
            startOn: startDate.toISOString(),
            expiredOn: endDate.toISOString(),
            isExpired: endDate.getTime() <= Date.now(),
            isActive: true,
            paymentId: 0,
            razorPayPaymentId: '',
            createdBy: 0
          });
        }

        return rows;
      })
    );
  }

  private resolvePurchasedPlan(plans: ProductPlan[], unitPrice: number): { durationInMonths: number; licenseCount: number } | null {
    const choices = (plans ?? []).flatMap((plan) => {
      const rows = [{
        price: Number(plan.price || 0),
        durationInMonths: Math.max(1, Number(plan.durationInMonths || 1)),
        licenseCount: Math.max(1, Number(plan.noOfLicensesAssigned || 1)),
        isGroup: false
      }];
      if (Number(plan.groupPlanMonth || 0) > 0 && Number(plan.groupPlanPrice || 0) >= 0 && Number(plan.groupNoOfLicenses || 0) > 0) {
        rows.push({
          price: Number(plan.groupPlanPrice || 0),
          durationInMonths: Math.max(1, Number(plan.groupPlanMonth || 1)),
          licenseCount: Math.max(1, Number(plan.groupNoOfLicenses || 1)),
          isGroup: true
        });
      }
      return rows;
    });

    return choices
      .sort((a, b) => {
        const priceDiff = Math.abs(a.price - unitPrice) - Math.abs(b.price - unitPrice);
        if (priceDiff !== 0) return priceDiff;
        if (a.isGroup !== b.isGroup) return a.isGroup ? -1 : 1;
        return a.durationInMonths - b.durationInMonths;
      })[0] ?? null;
  }
}
