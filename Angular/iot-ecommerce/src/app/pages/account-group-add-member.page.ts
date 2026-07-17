import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { ApiUser, EmployeeItem, GroupItem } from '../core/models';

type InviteCandidate = EmployeeItem & {
  inviteUserId?: string;
};

@Component({
  selector: 'app-account-group-add-member-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="add-shell">
      <aside class="suite-sidebar"><strong>Office Suite</strong><small>Enterprise Edition</small><button type="button">＋ New Message</button><nav><a routerLink="/account">♧ Activity</a><a routerLink="/account/groups">▤ Chat</a><a class="active" routerLink="/account/groups">♣ Teams</a><a routerLink="/account">▣ Calendar</a></nav></aside>
      <header class="add-topbar">
        <button type="button" class="close-btn" routerLink="/account/groups" aria-label="Close">X</button>
        <h1>Add Employee to Group</h1>
        <div class="top-tools" aria-hidden="true">
          <span>?</span>
          <span>*</span>
          <span class="avatar">PV</span>
        </div>
      </header>

      <main class="add-content">
        <section class="group-panel">
          <label class="select-card">
            <span>Select Group</span>
            <select name="selectedGroupId" [(ngModel)]="selectedGroupId">
              @for (group of groups; track group.groupId) {
                <option [ngValue]="group.groupId">{{ group.name }}</option>
              }
            </select>
          </label>

          <div class="group-stats">
            <div class="stat-item">
              <span>Group Name</span>
              <strong>{{ selectedGroup?.name || '-' }}</strong>
            </div>
            <div class="stat-item">
              <span>Current Member</span>
              <strong>{{ selectedGroup?.employeeCount || 0 }}</strong>
            </div>
            <div class="stat-item">
              <span>Admin</span>
              <strong>{{ adminCount }}</strong>
            </div>
            <div class="stat-item">
              <span>Visibility</span>
              <strong>{{ selectedGroup?.privacy === 'open' ? 'Public' : 'Private' }}</strong>
            </div>
          </div>
        </section>

        <section class="employee-card">
          <div class="employee-toolbar">
            <div class="employee-search">
              <span aria-hidden="true">&#8981;</span>
              <input
                type="text"
                name="employeeSearch"
                placeholder="Search employee name or email id"
                [(ngModel)]="employeeSearch"
              />
            </div>
            <button type="button" class="filter-btn">Filter</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee Name</th>
                  <th>Employee Role</th>
                  <th class="action-head">Action</th>
                </tr>
              </thead>
              <tbody>
                @if (loading) {
                  <tr><td colspan="3" class="empty-row">Loading employees...</td></tr>
                }
                @for (employee of filteredEmployees; track employee.empId) {
                  <tr>
                    <td>
                      <div class="employee-cell">
                        <span class="employee-avatar">
                          @if (employeeImage(employee)) {
                            <img [src]="employeeImage(employee)" [alt]="employeeName(employee)" />
                          } @else {
                            {{ initials(employee) }}
                          }
                        </span>
                        <span class="employee-copy">
                          <strong>{{ employeeName(employee) }}</strong>
                          <small>{{ employee.primaryEmail || 'No email added' }}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <span class="team-chip" [class.admin-chip]="isGroupAdmin(employee)">
                        {{ isGroupAdmin(employee) ? 'Group Admin' : employeeTeamLabel(employee) }}
                      </span>
                    </td>
                    <td class="action-cell">
                      <button
                        type="button"
                        class="row-action"
                        [class.status-action]="employeeActionLabel(employee) !== 'Add Group'"
                        [disabled]="saving || employeeActionLabel(employee) !== 'Add Group'"
                        (click)="sendInvite(employee)"
                      >
                        {{ sendingEmployeeId === employee.empId ? 'Sending...' : employeeActionLabel(employee) }}
                      </button>
                    </td>
                  </tr>
                }
                @if (!loading && filteredEmployees.length === 0) {
                  <tr><td colspan="3" class="empty-row">No employees match your search.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        @if (error) { <p class="error-msg">{{ error }}</p> }
        @if (success) { <p class="success-msg">{{ success }}</p> }
      </main>

      <footer class="action-bar">
        <button type="button" class="cancel-action" routerLink="/account/groups">Cancel</button>
      </footer>
    </section>
  `,
  styles: [`
    :host{display:block;background:#fbf9f8;color:#111827;min-height:calc(100vh - 92px);margin:-1.5rem}
    .add-shell{min-height:calc(100vh - 92px);padding-bottom:6rem}
    .add-topbar{height:5rem;border-bottom:1px solid #c4cad9;display:flex;align-items:center;gap:1.5rem;padding:0 2rem;background:#fff}
    .close-btn{border:0;background:transparent;font-size:1.2rem;cursor:pointer;color:#111827}
    h1{font-size:1.75rem;font-weight:600;margin:0;letter-spacing:0}
    .top-tools{margin-left:auto;display:flex;align-items:center;gap:1.5rem;color:#003da6;font-weight:800;font-size:1.2rem}
    .avatar{width:2.5rem;height:2.5rem;border-radius:50%;display:grid;place-items:center;background:#d7e6f7;color:#0f2033;border:1px solid #b7c5dd;font-size:.85rem}
    .add-content{max-width:1240px;margin:2rem auto 0;display:grid;gap:1.35rem;padding:0 1.25rem}
    .group-panel,.employee-card{border:1px solid #bcc6d9;background:#fff;border-radius:8px;box-shadow:0 6px 18px rgba(15,32,51,.06)}
    .group-panel{padding:1.35rem;display:grid;grid-template-columns:minmax(260px,360px) minmax(0,1fr);gap:1.5rem;align-items:end}
    .select-card span,.stat-item span{display:block;font-size:.9rem;margin-bottom:.55rem;color:#475569;font-weight:700}
    select{width:100%;min-height:3.75rem;border:1px solid #687386;border-radius:8px;background:#f7f7f7;padding:0 1rem;font-size:1rem;color:#111827}
    .group-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.8rem}
    .stat-item{min-height:3.75rem;border:1px solid #d4dbe8;border-radius:8px;padding:.65rem .8rem;background:#fbfcfe}
    .stat-item strong{display:block;font-size:1.05rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .employee-card{overflow:hidden}
    .employee-toolbar{display:flex;align-items:center;gap:1rem;padding:1.35rem 1.25rem;border-bottom:1px solid #bcc6d9}
    .employee-search{flex:1;display:flex;align-items:center;gap:.65rem;background:#f0eeee;border-radius:999px;padding:0 .95rem}
    .employee-search span{font-size:1.3rem;color:#263244}
    .employee-search input{border:0;outline:0;background:transparent;min-height:3rem;width:100%;font-size:1rem;color:#111827}
    .filter-btn{border:0;background:transparent;color:#003da6;font-weight:600;font-size:1rem;cursor:pointer}
    .table-wrap{overflow:auto}
    table{width:100%;border-collapse:collapse;table-layout:fixed}
    th,td{border-bottom:1px solid #d7deea;padding:1rem 1.25rem;text-align:left;vertical-align:middle}
    th{font-size:.88rem;color:#475569;text-transform:uppercase;letter-spacing:0;font-weight:800;background:#f8fafc}
    th:nth-child(1){width:52%}
    th:nth-child(2){width:25%}
    th:nth-child(3){width:23%}
    .action-head,.action-cell{text-align:right}
    .employee-cell{display:grid;grid-template-columns:3rem minmax(0,1fr);align-items:center;gap:1rem;min-width:0}
    .employee-avatar{width:3rem;height:3rem;border-radius:50%;display:grid;place-items:center;background:#87cdf3;color:#07324a;font-weight:800;overflow:hidden}
    .employee-avatar img{width:100%;height:100%;object-fit:cover;display:block}
    .employee-copy strong{display:block;font-size:1.05rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .employee-copy small{display:block;color:#1f2937;margin-top:.25rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .team-chip{display:inline-flex;background:#e4e4e6;border-radius:999px;padding:.42rem .75rem;color:#303642;white-space:nowrap}
    .team-chip.admin-chip{background:#e8f0ff;color:#003da6;font-weight:700}
    .empty-row{padding:1.25rem;color:#5f6b7e;margin:0}
    .row-action{min-width:7.5rem;min-height:2.4rem;border:0;border-radius:999px;background:#0b49ad;color:#fff;font-weight:700;cursor:pointer;box-shadow:0 8px 18px rgba(0,61,166,.18)}
    .row-action.status-action{background:#eef2f7;color:#475569;box-shadow:none}
    .row-action:disabled{opacity:.55;cursor:not-allowed}
    .action-bar{position:fixed;left:0;right:0;bottom:0;height:5.25rem;background:#fff;border-top:1px solid #c4cad9;display:flex;align-items:center;justify-content:flex-end;gap:1.25rem;padding:0 2.5rem;z-index:20}
    .cancel-action{min-width:9.5rem;min-height:3.15rem;border-radius:999px;font-size:1.05rem;cursor:pointer;background:#fff;border:1px solid #687386;color:#003da6}
    .error-msg,.success-msg{margin:0;padding:.85rem 1rem;border-radius:8px}
    .error-msg{background:#fff1f2;color:#b91c1c}
    .success-msg{background:#ecfdf5;color:#047857}
    @media (max-width:900px){
      :host{margin:-1rem}
      .add-content{margin-top:1.5rem}
      .group-panel{grid-template-columns:1fr}
      .group-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
      th,td{padding:.85rem}
      .action-bar{padding:0 1rem}
    }
    @media (max-width:640px){
      .group-stats{grid-template-columns:1fr}
      table{min-width:660px}
    }
    :host{background:#eef2fa}.add-shell{display:grid;grid-template-columns:178px minmax(0,1fr);min-height:calc(100vh - 92px);background:#eef2fa}.suite-sidebar{grid-row:1/4;background:#061d53;color:#fff;padding:1.25rem .7rem;display:grid;align-content:start;gap:.2rem}.suite-sidebar strong{font-size:1rem;padding:.25rem .6rem}.suite-sidebar small{color:#aabbdc;font-size:.64rem;padding:0 .6rem}.suite-sidebar button{margin:1.2rem .35rem 1rem;border:0;border-radius:6px;background:#2563eb;color:#fff;min-height:30px;font-size:.72rem;font-weight:800}.suite-sidebar nav{display:grid;gap:.2rem}.suite-sidebar nav a{padding:.62rem .7rem;border-radius:4px;color:#aabbdc;text-decoration:none;font-size:.76rem}.suite-sidebar nav a.active,.suite-sidebar nav a:hover{background:#173a7c;color:#fff}.add-topbar,.add-content,.action-bar{grid-column:2}.add-topbar{height:58px;padding:0 1.25rem;background:#fff}.add-topbar h1{font-size:1.1rem}.add-content{max-width:780px;margin:1.5rem auto}.group-panel{border:1px solid #d5ddeb;background:#eef3ff;border-radius:8px;box-shadow:none;padding:1rem}.employee-card{border:1px solid #d5ddeb;border-radius:8px;box-shadow:0 14px 32px rgba(15,23,42,.08)}.employee-toolbar{padding:.9rem}.employee-search{height:38px;background:#f1f4fb;border:1px solid #d5ddeb}.employee-search input{font-size:.8rem}.employee-card th{font-size:.68rem;background:#f8faff}.employee-card td{font-size:.78rem;padding:.75rem .9rem}.employee-avatar{width:32px;height:32px}.employee-copy strong{font-size:.8rem}.employee-copy small{font-size:.7rem}.row-action{min-height:32px;min-width:6rem;font-size:.7rem;box-shadow:none}.action-bar{position:static;height:auto;background:transparent;border:0;padding:1rem;justify-content:flex-end}@media(max-width:900px){.add-shell{display:block}.suite-sidebar{display:none}.add-topbar,.add-content,.action-bar{grid-column:auto}}
  `]
})
export class AccountGroupAddMemberPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly maxGroupMembers = 30;

  groups: GroupItem[] = [];
  employees: EmployeeItem[] = [];
  users: ApiUser[] = [];
  private adminEmails = new Set<string>();
  selectedGroupId = 0;
  employeeSearch = '';
  loading = true;
  saving = false;
  sendingEmployeeId = 0;
  private readonly localPendingInviteEmployeeIds = new Set<number>();
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  error = '';
  success = '';

  ngOnInit(): void {
    const routeGroupId = Number(this.route.snapshot.paramMap.get('groupId') ?? 0);
    forkJoin({
      groups: this.api.getGroups().pipe(catchError(() => of([] as GroupItem[]))),
      employees: this.api.getEmployees().pipe(catchError(() => of([] as EmployeeItem[]))),
      users: this.api.getGroupInviteCandidates().pipe(catchError(() => of([] as ApiUser[])))
    }).subscribe({
      next: ({ groups, employees, users }) => {
        const manageableGroups = groups.filter((group) => group.canManageMembers);
        const requestedGroup = routeGroupId > 0
          ? groups.find((group) => group.groupId === routeGroupId)
          : undefined;
        if (requestedGroup && !requestedGroup.canManageMembers) {
          this.toast.show('Only group admins can add employees to this group.');
          this.router.navigateByUrl('/account/groups');
          return;
        }
        if (manageableGroups.length === 0) {
          this.toast.show('Only group admins can add employees to groups.');
          this.router.navigateByUrl('/account/groups');
          return;
        }

        this.groups = manageableGroups;
        this.employees = employees;
        this.users = users;
        this.adminEmails = new Set(
          users
            .filter((user) => (user.roles ?? []).some((role) => role.toLowerCase() === 'admin'))
            .map((user) => user.email.trim().toLowerCase())
            .filter(Boolean)
        );
        this.selectedGroupId = this.groups.some((group) => group.groupId === routeGroupId)
          ? routeGroupId
          : (this.groups[0]?.groupId ?? 0);
        if (this.groups.length === 0) {
          this.error = 'Only group admins can add employees to groups.';
        }
        this.loading = false;
        this.startGroupStatusRefresh();
      },
      error: () => {
        this.error = 'Unable to load groups and employees.';
        this.loading = false;
      }
    });
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  get selectedGroup(): GroupItem | undefined {
    return this.groups.find((group) => group.groupId === Number(this.selectedGroupId));
  }

  get adminCount(): number {
    return Math.max(1, this.selectedGroup?.adminEmployeeIds?.length ?? 0);
  }

  get filteredEmployees(): InviteCandidate[] {
    if (!this.selectedGroup?.canManageMembers) return [];
    const term = this.employeeSearch.trim().toLowerCase();
    const activeEmployees = this.visibleEmployees.filter((employee) => employee.isActive !== false);
    if (!term) return activeEmployees.filter((employee) => this.isGroupMember(employee));
    return activeEmployees.filter((employee) => this.matchesEmployeeSearch(employee, term));
  }

  employeeName(employee: InviteCandidate): string {
    return [employee.firstName, employee.lastName].filter(Boolean).join(' ').trim() || employee.empCode || 'Employee';
  }

  initials(employee: InviteCandidate): string {
    const name = this.employeeName(employee);
    return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || 'E';
  }

  employeeImage(employee: InviteCandidate): string {
    return employee.profileImageDataUrl ||
      this.users.find((user) => Number(user.employeeId ?? 0) === employee.empId)?.profileImageDataUrl ||
      this.users.find((user) => user.id === employee.inviteUserId)?.profileImageDataUrl ||
      '';
  }

  employeeTeamLabel(employee: InviteCandidate): string {
    if (employee.empId < 0) return 'Registered User';
    const labels = ['Engineering', 'Product Design', 'Marketing', 'Operations', 'Sales', 'Support'];
    const index = Math.abs(Number(employee.departmentId || employee.empId || 1)) % labels.length;
    return labels[index];
  }

  isGroupAdmin(employee: InviteCandidate): boolean {
    if (employee.empId < 0) return false;
    const groupAdminIds = new Set((this.selectedGroup?.adminEmployeeIds ?? []).map((empId) => Number(empId)));
    return groupAdminIds.has(employee.empId) ||
      this.groupCreatorEmployeeId === employee.empId ||
      this.isCurrentUserGroupCreator(employee);
  }

  isGroupMember(employee: InviteCandidate): boolean {
    if (employee.empId < 0) return false;
    const memberIds = new Set((this.selectedGroup?.memberEmployeeIds ?? []).map((empId) => Number(empId)));
    return memberIds.has(employee.empId) || this.isGroupAdmin(employee);
  }

  isPendingInvite(employee: InviteCandidate): boolean {
    if (employee.empId < 0) {
      const email = employee.primaryEmail.trim().toLowerCase();
      return this.pendingInviteEmails.has(email);
    }
    const pendingIds = new Set((this.selectedGroup?.pendingInviteEmployeeIds ?? []).map((empId) => Number(empId)));
    return pendingIds.has(employee.empId) || this.localPendingInviteEmployeeIds.has(employee.empId);
  }

  employeeActionLabel(employee: InviteCandidate): string {
    if (this.isGroupMember(employee)) return 'Joined';
    if (this.isPendingInvite(employee)) return 'Invited';
    return 'Add Group';
  }

  sendInvite(employee: InviteCandidate): void {
    this.error = '';
    this.success = '';
    const groupId = Number(this.selectedGroupId);
    if (!groupId) {
      this.error = this.groups.length === 0 ? 'Only group admins can add employees to groups.' : 'Select a group.';
      return;
    }
    if (!this.selectedGroup?.canManageMembers) {
      this.error = 'Only group admins can add employees to this group.';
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
    const employeeId = employee.empId > 0 ? employee.empId : undefined;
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
        if (message.toLowerCase() === 'invited') {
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

  private get visibleEmployees(): InviteCandidate[] {
    const employeeCandidates = this.employees.filter((employee) => {
      const email = employee.primaryEmail.trim().toLowerCase();
      const fullName = this.employeeName(employee).toLowerCase();
      const looksLikeAdmin = this.adminEmails.has(email) || email.includes('admin@') || fullName.includes('admin');
      return !looksLikeAdmin || this.isGroupAdmin(employee);
    });
    const employeeEmails = new Set(employeeCandidates.map((employee) => employee.primaryEmail.trim().toLowerCase()));
    const userCandidates = this.users
      .filter((user) => {
        const email = user.email.trim().toLowerCase();
        const fullName = user.fullName.trim().toLowerCase();
        const looksLikeAdmin = this.adminEmails.has(email) || email.includes('admin@') || fullName.includes('admin');
        return !!email && !employeeEmails.has(email) && user.isActive !== false && !looksLikeAdmin;
      })
      .map((user, index) => this.userToInviteCandidate(user, index));
    return [...employeeCandidates, ...userCandidates];
  }

  private startGroupStatusRefresh(): void {
    if (this.refreshTimer) return;
    this.refreshTimer = setInterval(() => this.refreshGroups(), 10000);
  }

  private refreshGroups(): void {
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
      error: () => undefined
    });
  }

  private matchesEmployeeSearch(employee: InviteCandidate, term: string): boolean {
    return this.employeeName(employee).toLowerCase().includes(term) ||
      (employee.primaryEmail || '').toLowerCase().includes(term) ||
      (employee.empCode || '').toLowerCase().includes(term) ||
      this.employeeTeamLabel(employee).toLowerCase().includes(term) ||
      (this.isGroupAdmin(employee) && 'group admin'.includes(term));
  }

  private get groupCreatorEmployeeId(): number {
    const createdByUserId = Number(this.selectedGroup?.createdByUserId ?? 0);
    if (createdByUserId <= 0) return 0;
    return Number(this.users.find((user) => Number(user.id) === createdByUserId)?.employeeId ?? 0);
  }

  private isCurrentUserGroupCreator(employee: InviteCandidate): boolean {
    if (employee.empId < 0) return false;
    const employeeEmail = employee.primaryEmail.trim().toLowerCase();
    const currentEmail = this.auth.currentUserEmail().trim().toLowerCase();
    if (!employeeEmail || employeeEmail !== currentEmail) return false;

    const createdByUserId = Number(this.selectedGroup?.createdByUserId ?? 0);
    const currentUserId = Number(this.auth.currentUserId() ?? 0);
    const hasGroupAdminIds = (this.selectedGroup?.adminEmployeeIds ?? []).length > 0;

    return (createdByUserId > 0 && currentUserId > 0 && createdByUserId === currentUserId) ||
      !hasGroupAdminIds;
  }

  private resolveInviteError(err: unknown): string {
    const errorValue = (err as { error?: unknown })?.error;
    if (typeof errorValue === 'string' && errorValue.trim()) {
      return errorValue.trim();
    }
    if (errorValue && typeof errorValue === 'object') {
      const obj = errorValue as { message?: unknown; title?: unknown };
      const message = obj.message ?? obj.title;
      if (typeof message === 'string' && message.trim()) {
        return message.trim();
      }
    }
    return 'Unable to send request.';
  }

  private get pendingInviteEmails(): Set<string> {
    return new Set([
      ...this.localPendingInviteEmails,
      ...this.users
        .filter((user) => {
          const employeeId = Number(user.employeeId ?? 0);
          return employeeId > 0 && this.isPendingInvite({ ...this.emptyCandidate(), empId: employeeId, primaryEmail: user.email });
        })
        .map((user) => user.email.trim().toLowerCase())
    ]);
  }

  private readonly localPendingInviteEmails = new Set<string>();

  private userToInviteCandidate(user: ApiUser, index: number): InviteCandidate {
    const nameParts = user.fullName.trim().split(/\s+/).filter(Boolean);
    return {
      empId: -1 * (Number(user.id) || index + 1),
      empCode: user.email,
      firstName: nameParts[0] || user.email,
      lastName: nameParts.length > 1 ? nameParts.slice(1).join(' ') : undefined,
      primaryEmail: user.email,
      departmentId: 0,
      designationId: 0,
      siteId: 0,
      profileImageDataUrl: user.profileImageDataUrl,
      isActive: user.isActive,
      inviteUserId: user.id
    };
  }

  private emptyCandidate(): InviteCandidate {
    return {
      empId: 0,
      empCode: '',
      firstName: '',
      primaryEmail: '',
      departmentId: 0,
      designationId: 0,
      siteId: 0,
      isActive: true
    };
  }
}
