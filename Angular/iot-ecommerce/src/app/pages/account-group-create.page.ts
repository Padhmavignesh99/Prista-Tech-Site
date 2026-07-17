import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { ApiUser, EmployeeItem } from '../core/models';

type GroupPrivacy = 'closed' | 'open';

@Component({
  selector: 'app-account-group-create-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="create-shell">
      <aside class="suite-sidebar"><strong>Office Suite</strong><small>Enterprise Edition</small><button type="button">＋ New Message</button><nav><a routerLink="/account">♧ Activity</a><a routerLink="/account/groups">▤ Chat</a><a class="active" routerLink="/account/groups">♣ Teams</a><a routerLink="/account">▣ Calendar</a></nav></aside>
      <header class="create-topbar">
        <div>
          <p class="breadcrumb"><a routerLink="/account">Account</a><span>/</span><a routerLink="/account/groups">Groups</a><span>/</span><span>Create</span></p>
          <h1>Create New Group</h1>
          <p>Add details and members before saving the group.</p>
        </div>
        <button type="button" class="cancel-top" (click)="cancel()">Cancel</button>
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
              <p>Configure the group profile, rules, and initial members.</p>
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

          <section class="member-zone">
            <div class="member-head">
              <div>
                <h3>Add Members</h3>
                <p>Search employee name or email to add members.</p>
              </div>
              <span>{{ selectedMemberIds.size }} selected</span>
            </div>
            <input class="member-search-input" type="text" name="memberSearch" placeholder="Search employees to add" [(ngModel)]="memberSearch" />

            @if (loading) {
              <p class="empty-copy">Loading employees...</p>
            } @else if (memberSearch.trim()) {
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
            <label><input type="checkbox" name="requireAdminApproval" [(ngModel)]="requireAdminApproval" /> Admin approval</label>
            <label><input type="checkbox" name="onlyAdminsCanPost" [(ngModel)]="onlyAdminsCanPost" /> Only admins can post</label>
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
  `,
  styles: [`
    :host{display:block;background:#fbfaf9;color:#0f172a;min-height:calc(100vh - 92px);margin:-1.5rem}
    .create-shell{max-width:1360px;margin:0 auto;padding:2rem 1.5rem 3rem}
    .create-topbar{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start;border-bottom:1px solid #cbd5e1;padding-bottom:1.4rem;margin-bottom:1.5rem}
    .breadcrumb{margin:0 0 .55rem;color:#334155;font-size:1rem}.breadcrumb a{color:inherit;text-decoration:none}.breadcrumb span{margin-left:.4rem}.breadcrumb span:last-child{color:#e30000}
    h1{margin:0 0 .35rem;font-size:2rem;font-weight:600;letter-spacing:0}.create-topbar p:last-child{margin:0;color:#334155}
    .cancel-top,.cancel-btn{border:1px solid #0f49b8;border-radius:.55rem;background:#fff;color:#0f49b8;min-height:44px;padding:0 1.1rem;font-weight:800;cursor:pointer}
    .create-panel{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:1rem;border:1px solid #c3cee0;border-radius:.75rem;background:#fff;padding:1rem;box-shadow:0 16px 30px rgba(15,23,42,.08)}
    .create-main{display:grid;gap:1rem}.create-title{display:flex;align-items:center;gap:.85rem}.create-title h2,.create-side h2,.member-head h3,.admin-list h3{margin:0}.create-title p,.member-head p,.create-side p{margin:.15rem 0 0;color:#64748b}
    .group-photo{width:64px;height:64px;border:0;border-radius:.7rem;color:#fff;display:grid;place-items:center;font-size:1.2rem;font-weight:900;cursor:pointer;overflow:hidden}
    .group-photo img,.preview-icon img{width:100%;height:100%;object-fit:cover;border-radius:inherit}
    .photo-remove{margin-top:.35rem;border:0;background:transparent;color:#ea580c;font-weight:800;padding:0;cursor:pointer}
    .form-grid{display:grid;grid-template-columns:1fr 260px;gap:.85rem}.form-grid label{display:grid;gap:.35rem;font-weight:800}.form-grid label.wide{grid-column:1/-1}.form-grid span{font-size:.85rem}
    .form-grid input,.form-grid textarea,.form-grid select,.member-search-input{width:100%;border:1px solid #bfd0e8;border-radius:.55rem;background:#fff;outline:0;padding:.78rem .85rem;font-size:1rem;resize:vertical}
    .member-zone{display:grid;gap:.75rem}.member-head{display:flex;justify-content:space-between;gap:.8rem}.member-head>span,.role-pill{border-radius:999px;background:#dcfce7;color:#166534;padding:.25rem .55rem;font-weight:800;font-size:.82rem;white-space:nowrap}
    .member-list{display:grid;gap:.45rem;max-height:340px;overflow:auto}.member-row{display:grid;grid-template-columns:auto auto 1fr auto;align-items:center;gap:.65rem;border:1px solid #e2e8f0;border-radius:.55rem;background:#f8fafc;padding:.55rem;cursor:pointer}.member-row.selected{border-color:#2563eb;background:#eff6ff}
    .member-avatar{width:38px;height:38px;border-radius:999px;background:#0f172a;color:#fff;display:grid;place-items:center;font-weight:800}.member-copy strong,.member-copy small{display:block}.member-copy small{color:#64748b}
    .create-side{border-left:1px solid #e2e8f0;padding-left:1rem;display:grid;align-content:start;gap:.8rem;text-align:center}.preview-icon{width:76px;height:76px;border-radius:999px;color:#fff;display:grid;place-items:center;margin:0 auto;font-size:1.35rem;font-weight:900;overflow:hidden}
    .preview-pills{display:flex;justify-content:center;gap:.45rem;flex-wrap:wrap}.preview-pills span{border-radius:999px;background:#e9f0ff;color:#154fc2;padding:.25rem .55rem;font-size:.8rem;font-weight:800}
    .settings-list,.admin-list{display:grid;gap:.55rem;text-align:left}.settings-list label,.admin-list label{display:flex;gap:.5rem;align-items:center;color:#334155}.save-btn{border:0;border-radius:.55rem;background:#0f49b8;color:#fff;min-height:48px;padding:0 1.35rem;font-weight:800;font-size:1rem;cursor:pointer;box-shadow:0 12px 26px rgba(15,73,184,.18)}.save-btn:disabled{background:#94a3b8;cursor:not-allowed}
    .empty-copy{margin:.4rem 0;color:#64748b}.error-msg{margin:0;border-radius:.55rem;background:#fff1f2;color:#b91c1c;padding:.7rem;text-align:left}
    @media(max-width:900px){:host{margin:-1rem}.create-topbar{display:grid}.create-panel{grid-template-columns:1fr}.create-side{border-left:0;border-top:1px solid #e2e8f0;padding:1rem 0 0}.form-grid{grid-template-columns:1fr}}
    @media(max-width:640px){.create-shell{padding:1rem .75rem 2rem}.member-row{grid-template-columns:auto auto 1fr}.role-pill{grid-column:3}.cancel-top,.save-btn,.cancel-btn{width:100%}}
    :host{background:#eef2fa}.create-shell{max-width:none;margin:0;min-height:calc(100vh - 120px);display:grid;grid-template-columns:178px minmax(0,1fr);padding:0;background:#f7f9ff}.suite-sidebar{grid-row:1/3;background:#061d53;color:#fff;padding:1.25rem .7rem;display:grid;align-content:start;gap:.2rem}.suite-sidebar strong{font-size:1rem;padding:.25rem .6rem}.suite-sidebar small{color:#aabbdc;font-size:.64rem;padding:0 .6rem}.suite-sidebar button{margin:1.2rem .35rem 1rem;border:0;border-radius:6px;background:#2563eb;color:#fff;min-height:30px;font-size:.72rem;font-weight:800}.suite-sidebar nav{display:grid;gap:.2rem}.suite-sidebar nav a{padding:.62rem .7rem;border-radius:4px;color:#aabbdc;text-decoration:none;font-size:.76rem}.suite-sidebar nav a.active,.suite-sidebar nav a:hover{background:#173a7c;color:#fff}.create-topbar{grid-column:2;height:58px;margin:0;padding:.65rem 1.25rem;border-bottom:1px solid #d9e0ee}.create-topbar .breadcrumb{display:none}.create-topbar h1{font-size:1.4rem}.create-panel{grid-column:2;margin:1.5rem 1.25rem 2rem;border:0;box-shadow:none;background:transparent;padding:0;grid-template-columns:minmax(0,1fr) 274px}.create-title{display:none}.form-grid{border:1px solid #d5ddeb;border-radius:8px;background:#eef3ff;padding:1.35rem;grid-template-columns:1fr 1fr}.form-grid label{font-size:.72rem}.form-grid input,.form-grid textarea,.form-grid select,.member-search-input{border-radius:6px;background:#fff;font-size:.78rem;padding:.7rem}.form-grid::before{content:'☷  General Information';grid-column:1/-1;font-size:.95rem;font-weight:800}.member-zone,.create-side{border:1px solid #d5ddeb;border-radius:8px;background:#fff;padding:1rem}.member-head h3{font-size:.9rem}.member-head p{font-size:.7rem}.member-list{max-height:220px}.member-row{border-radius:6px;padding:.45rem}.member-avatar{width:30px;height:30px;font-size:.7rem}.create-side{background:#eef3ff;text-align:left;gap:.65rem}.create-side::before{content:'♧  Add Initial Members';font-size:.95rem;font-weight:800}.preview-icon{width:54px;height:54px;margin:0;border-radius:8px}.create-side h2{font-size:.95rem}.create-side p,.settings-list label,.admin-list label,.preview-pills span{font-size:.68rem}.save-btn{min-height:40px;border-radius:6px;font-size:.75rem}@media(max-width:900px){.create-shell{display:block}.suite-sidebar{display:none}.create-topbar,.create-panel{grid-column:auto}.create-panel{margin:1rem;grid-template-columns:1fr}}
    :host{display:block!important;min-height:calc(100vh - 92px)!important;background:#eef2fa!important}.create-shell{display:grid!important;grid-template-columns:178px minmax(0,1fr)!important;max-width:none!important;min-height:calc(100vh - 92px)!important;margin:0!important;padding:0!important;background:#f7f9ff!important}.suite-sidebar{grid-row:1/3!important;background:#061d53!important;color:#fff!important;padding:1.25rem .7rem!important}.create-topbar{grid-column:2!important;height:58px!important;margin:0!important;background:#f7f9ff!important;border-bottom:1px solid #d9e0ee!important}.create-topbar .breadcrumb{display:none!important}.create-topbar h1{font-size:1.4rem!important;font-weight:800!important}.create-panel{grid-column:2!important;margin:1.5rem 1.25rem 2rem!important;padding:0!important;border:0!important;box-shadow:none!important;background:transparent!important;grid-template-columns:minmax(0,1fr) 274px!important}.create-title{display:none!important}.form-grid{border:1px solid #d5ddeb!important;border-radius:8px!important;background:#eef3ff!important;padding:1.35rem!important;grid-template-columns:1fr 1fr!important}.form-grid input,.form-grid textarea,.form-grid select,.member-search-input{border:1px solid #cbd6ea!important;border-radius:6px!important;background:#fff!important;font-size:.78rem!important}.form-grid::before{content:'☷  General Information'!important;grid-column:1/-1!important;font-size:.95rem!important;font-weight:800!important}.member-zone,.create-side{border:1px solid #d5ddeb!important;border-radius:8px!important;background:#fff!important;padding:1rem!important}.create-side{background:#eef3ff!important;text-align:left!important}.create-side::before{content:'♧  Add Initial Members'!important;font-size:.95rem!important;font-weight:800!important}.preview-icon{width:54px!important;height:54px!important;margin:0!important;border-radius:8px!important}.save-btn{min-height:40px!important;border-radius:6px!important}@media(max-width:900px){.create-shell{display:block!important}.suite-sidebar{display:none!important}.create-topbar,.create-panel{grid-column:auto!important}.create-panel{margin:1rem!important;grid-template-columns:1fr!important}}
  `]
})
export class AccountGroupCreatePageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly maxGroupMembers = 30;
  private readonly groupColors = ['#0d9488', '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#0f172a'];

  employees: EmployeeItem[] = [];
  private adminEmails = new Set<string>();
  memberSearch = '';
  newGroupName = '';
  newGroupAbout = '';
  privacy: GroupPrivacy = 'closed';
  requireAdminApproval = true;
  onlyAdminsCanPost = false;
  muteByDefault = false;
  selectedMemberIds = new Set<number>();
  selectedAdminIds = new Set<number>();
  colorIndex = 0;
  groupPhotoDataUrl = '';
  loading = false;
  savingGroup = false;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  get groupColor(): string {
    return this.groupColors[this.colorIndex] ?? this.groupColors[0];
  }

  get groupInitials(): string {
    return this.initialsFromName(this.newGroupName || 'New Group');
  }

  get selectedMembers(): EmployeeItem[] {
    return this.selectableEmployees.filter((emp) => this.selectedMemberIds.has(emp.empId));
  }

  get filteredMembers(): EmployeeItem[] {
    const q = this.memberSearch.trim().toLowerCase();
    if (!q) return [];
    return this.selectableEmployees
      .filter((x) => `${x.empId} ${x.empCode} ${x.firstName} ${x.lastName ?? ''} ${x.primaryEmail}`.toLowerCase().includes(q))
      .slice(0, 20);
  }

  load(): void {
    this.loading = true;
    this.error = '';
    forkJoin({
      employees: this.api.getEmployees().pipe(catchError(() => of([] as EmployeeItem[]))),
      users: this.api.getUsers().pipe(catchError(() => of([] as ApiUser[])))
    }).subscribe({
      next: (res) => {
        this.employees = res.employees;
        this.adminEmails = new Set(
          res.users
            .filter((user) => (user.roles ?? []).some((role) => role.toLowerCase() === 'admin'))
            .map((user) => user.email.trim().toLowerCase())
            .filter(Boolean)
        );
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load employees.';
        this.loading = false;
      }
    });
  }

  cycleGroupColor(): void {
    this.colorIndex = (this.colorIndex + 1) % this.groupColors.length;
  }

  onGroupPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.error = 'Select an image file for the group photo.';
      this.toast.show(this.error);
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.error = 'Group photo cannot exceed 2 MB.';
      this.toast.show(this.error);
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.groupPhotoDataUrl = String(reader.result || '');
      this.error = '';
    };
    reader.readAsDataURL(file);
  }

  clearGroupPhoto(input?: HTMLInputElement): void {
    this.groupPhotoDataUrl = '';
    if (input) input.value = '';
  }

  createGroup(): void {
    const name = this.newGroupName.trim();
    if (!name || this.savingGroup) return;
    if (this.selectedMemberIds.size >= this.maxGroupMembers) {
      this.error = `Group members cannot exceed ${this.maxGroupMembers}. Select up to ${this.maxGroupMembers - 1} employees because you are included automatically.`;
      this.toast.show(this.error);
      return;
    }

    const memberEmployeeIds = this.selectedMembers.map((member) => member.empId);
    const adminEmployeeIds = [...this.selectedAdminIds].filter((empId) => this.selectedMemberIds.has(empId));
    this.savingGroup = true;
    this.error = '';
    this.api.createGroup({
      name,
      about: this.newGroupAbout.trim(),
      isActive: true,
      memberEmployeeIds,
      adminEmployeeIds,
      requireAdminApproval: this.requireAdminApproval,
      onlyAdminsCanPost: this.onlyAdminsCanPost,
      muteByDefault: this.muteByDefault,
      privacy: this.privacy,
      color: this.groupColor,
      groupPhotoDataUrl: this.groupPhotoDataUrl || null
    }).subscribe({
      next: (group) => {
        this.savingGroup = false;
        this.toast.show(`${group.name} created successfully.`);
        this.router.navigateByUrl('/account/groups');
      },
      error: (err) => {
        this.savingGroup = false;
        this.error = this.formatApiError(err?.error) || 'Failed to create group.';
        this.toast.show(this.error);
      }
    });
  }

  cancel(): void {
    this.router.navigateByUrl('/account/groups');
  }

  initials(emp: EmployeeItem): string {
    const first = (emp.firstName || '').trim()[0] ?? '';
    const last = (emp.lastName || '').trim()[0] ?? '';
    return (first + last || emp.primaryEmail.trim()[0] || '?').toUpperCase();
  }

  initialsFromName(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? 'G';
    const second = parts.length > 1 ? parts[1]?.[0] : parts[0]?.[1];
    return `${first}${second ?? ''}`.toUpperCase();
  }

  toggleMember(empId: number): void {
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

  toggleAdmin(empId: number): void {
    if (!this.selectedMemberIds.has(empId)) return;
    const nextAdmins = new Set(this.selectedAdminIds);
    if (nextAdmins.has(empId)) {
      nextAdmins.delete(empId);
    } else {
      nextAdmins.add(empId);
    }
    this.selectedAdminIds = nextAdmins;
  }

  isMemberSelected(empId: number): boolean {
    return this.selectedMemberIds.has(empId);
  }

  isGroupAdmin(empId: number): boolean {
    return this.selectedAdminIds.has(empId);
  }

  private get selectableEmployees(): EmployeeItem[] {
    const currentEmail = this.auth.currentUserEmail().trim().toLowerCase();
    return this.employees.filter((emp) => {
      const email = emp.primaryEmail.trim().toLowerCase();
      const fullName = `${emp.firstName} ${emp.lastName ?? ''}`.trim();
      return !!email && email !== currentEmail && !this.isSystemAdminAccount(email, fullName);
    });
  }

  private isSystemAdminAccount(emailValue: string | undefined, nameValue = ''): boolean {
    const email = (emailValue ?? '').trim().toLowerCase();
    const [localPart = '', domain = ''] = email.split('@');
    const fullName = nameValue.trim().toLowerCase();
    const isPristaAdminEmail = localPart.startsWith('admin') && domain.includes('pristatech');
    const isPristaAdminName = fullName.includes('prista') && fullName.includes('admin');
    return this.adminEmails.has(email) || isPristaAdminEmail || isPristaAdminName;
  }

  private formatApiError(error: unknown): string {
    if (typeof error === 'string') return error;
    if (error && typeof error === 'object') {
      const message = (error as Record<string, unknown>)['message'];
      if (typeof message === 'string') return message;
    }
    return '';
  }
}
