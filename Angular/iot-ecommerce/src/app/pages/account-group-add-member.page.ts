import { applicationStorage } from '../core/application-storage';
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
              <p>Expand the “{{ selectedGroup?.name || 'team' }}” group</p>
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
    /* Reference Office Suite invite/member screen from supplied sample. */
    :host{display:block!important;height:100%!important;min-height:0!important;margin:0!important;background:#f4f7fb!important;color:#07111f!important;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important}
    .add-shell{--blue:#075ec8;--blue-2:#2f75ed;--line:#aeb7c5;height:100%!important;min-height:0!important;display:grid!important;grid-template-columns:clamp(190px,20.5vw,260px) minmax(0,1fr)!important;grid-template-rows:66px minmax(0,1fr) auto!important;background:linear-gradient(135deg,#f7faff 0%,#f9fbfe 55%,#eef6ff 100%)!important;padding:0!important;overflow:hidden!important}
    .suite-sidebar{grid-row:1/4!important;background:#f1f3f6!important;color:#07111f!important;border-right:1px solid var(--line)!important;padding:28px!important;display:flex!important;flex-direction:column!important;gap:0!important}
    .suite-sidebar:before{content:"▣";width:44px;height:44px;border-radius:8px;background:#050505;color:#fff;display:grid;place-items:center;font-size:20px;font-weight:900;margin-bottom:12px}.suite-sidebar strong{font-size:22px!important;line-height:1!important;padding:0!important;color:#07111f!important}.suite-sidebar small{margin:6px 0 38px!important;padding:0!important;color:#263449!important;font-size:11px!important}
    .suite-sidebar button{border:0!important;height:48px!important;border-radius:7px!important;background:var(--blue)!important;color:#fff!important;font-weight:800!important;margin:0 0 42px!important;box-shadow:none!important}.suite-sidebar nav{display:grid!important;gap:8px!important}.suite-sidebar nav a{min-height:42px!important;border-radius:8px!important;color:#243347!important;text-decoration:none!important;padding:0 14px!important;display:flex!important;align-items:center!important;font-size:15px!important}.suite-sidebar nav a.active,.suite-sidebar nav a:hover{background:var(--blue-2)!important;color:#fff!important}
    .add-topbar{grid-column:2!important;height:66px!important;background:rgba(255,255,255,.72)!important;border-bottom:1px solid var(--line)!important;padding:0 28px 0 42px!important;display:flex!important;align-items:center!important;gap:18px!important}.close-btn{width:40px!important;height:40px!important;border:0!important;background:transparent!important;color:#12223a!important;box-shadow:none!important}.add-topbar h1{margin:0!important;font-size:23px!important;font-weight:800!important;color:#07111f!important}.top-tools{margin-left:auto!important;color:#12223a!important;gap:16px!important}.top-tools .avatar{width:34px!important;height:34px!important;border-radius:50%!important;border:2px solid #edf2f7!important;background:linear-gradient(135deg,#f8d7bd,#45545d)!important;color:#fff!important}
    .add-content{grid-column:2!important;max-width:none!important;margin:0!important;padding:42px 36px 24px!important;display:grid!important;grid-template-columns:minmax(0,1fr) 340px!important;gap:26px!important;align-items:start!important;overflow:auto!important}
    .group-panel{grid-column:1/-1!important;border:1px solid #c5ceda!important;border-radius:10px!important;background:#fff!important;box-shadow:none!important;padding:26px!important;display:grid!important;grid-template-columns:280px minmax(0,1fr)!important;gap:24px!important}.select-card span,.stat-item span{color:#8b96a7!important;text-transform:uppercase!important;font-size:12px!important;font-weight:900!important}.select-card select{min-height:42px!important;border:1px solid #bdc8d8!important;border-radius:8px!important;background:#fff!important;box-shadow:none!important;padding:0 14px!important}.group-stats{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:18px!important}.stat-item{min-height:88px!important;border:1px solid #c5ceda!important;border-radius:10px!important;background:#f7f9fc!important;padding:16px!important}.stat-item strong{font-size:22px!important;color:#07111f!important}
    .employee-card{grid-column:1!important;border:1px solid #c5ceda!important;border-radius:10px!important;background:#fff!important;box-shadow:none!important;overflow:hidden!important}.employee-toolbar{padding:22px!important;border-bottom:1px solid #e3e8f0!important;display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;gap:16px!important}.employee-search{height:42px!important;min-height:42px!important;border:1px solid var(--line)!important;border-radius:8px!important;background:#f1f3f6!important;box-shadow:none!important;display:grid!important;grid-template-columns:34px minmax(0,1fr)!important;padding:0 12px!important}.employee-search input{height:auto!important;min-height:0!important;border:0!important;background:transparent!important;box-shadow:none!important;padding:0!important;font-size:14px!important}.filter-btn{min-height:42px!important;border:1px solid var(--line)!important;border-radius:8px!important;background:#fff!important;color:#102037!important;padding:0 18px!important;font-weight:800!important;box-shadow:none!important}
    table{width:100%!important;border-collapse:collapse!important;table-layout:fixed!important}th{background:#f7f9fc!important;color:#2d3b50!important;text-transform:uppercase!important;font-size:12px!important;font-weight:900!important}th,td{border-bottom:1px solid #e3e8f0!important;padding:16px 22px!important}.employee-avatar{width:42px!important;height:42px!important;border-radius:6px!important;background:linear-gradient(135deg,#d8e6f8,#425d78)!important;color:#fff!important}.employee-copy strong{font-size:15px!important;font-weight:900!important}.employee-copy small{color:#506078!important}.team-chip{border-radius:999px!important;background:#edf3fb!important;border:1px solid #d7e0ec!important;color:#2d3b50!important;font-weight:800!important}.row-action{min-height:42px!important;min-width:110px!important;border:0!important;border-radius:8px!important;background:var(--blue)!important;color:#fff!important;box-shadow:0 3px 8px rgba(7,94,200,.22)!important;font-weight:800!important}.row-action.status-action{background:#eef1f5!important;color:#07111f!important;box-shadow:none!important}
    .employee-card:after{content:"Invite selected people with a short note, then send requests from the action column.";display:block;margin:0 22px 22px;border:1px solid #c5ceda;border-radius:10px;background:#f0f5ff;color:#35435a;padding:18px;font-size:14px}
    .error-msg,.success-msg{grid-column:2!important;border-radius:10px!important;background:#fff!important;border:1px solid #c5ceda!important;color:#07111f!important;box-shadow:none!important}.success-msg{color:#047857!important}.error-msg{color:#b91c1c!important}
    .action-bar{grid-column:2!important;position:static!important;height:auto!important;background:transparent!important;border:0!important;padding:0 36px 40px!important;justify-content:flex-end!important}.cancel-action{min-height:42px!important;border:1px solid var(--line)!important;border-radius:8px!important;background:#fff!important;color:#102037!important;padding:0 18px!important;font-weight:800!important;box-shadow:none!important}
    .invite-stage{display:grid!important;place-items:center!important;padding:48px!important;background:radial-gradient(circle at 20% 90%,rgba(207,228,255,.72),transparent 35%),#f8fafc!important}
    .invite-dialog{width:min(680px,100%)!important;border:1px solid #d8dee8!important;border-radius:10px!important;background:#fff!important;box-shadow:0 18px 34px rgba(24,39,58,.18)!important;overflow:hidden!important}
    .invite-dialog-head{display:flex!important;align-items:flex-start!important;justify-content:space-between!important;gap:20px!important;padding:28px 32px 24px!important;border-bottom:1px solid #e3e8ef!important}.invite-dialog-head h2{margin:0 0 4px!important;font-size:24px!important;font-weight:900!important}.invite-dialog-head p{margin:0!important;color:#263449!important;font-size:13px!important}.dialog-close{width:36px!important;height:36px!important;padding:0!important;border:0!important;background:transparent!important;color:#172033!important;box-shadow:none!important;font-size:27px!important;font-weight:400!important}
    .invite-dialog-body{display:grid!important;gap:22px!important;padding:28px 32px 30px!important}.dialog-field{display:grid!important;gap:8px!important}.dialog-field>span,.field-caption{color:#23324a!important;text-transform:uppercase!important;font-size:11px!important;font-weight:900!important;letter-spacing:.04em!important}.compact-field select{height:42px!important;border:1px solid #c7d0dd!important;border-radius:7px!important;background:#fff!important;padding:0 12px!important}.dialog-search{height:48px!important;border:1px solid #c7d0dd!important;border-radius:7px!important;background:#fff!important;display:grid!important;grid-template-columns:38px minmax(0,1fr)!important;align-items:center!important;padding:0 12px!important;color:#8895aa!important}.dialog-search input{height:auto!important;min-height:0!important;border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important;padding:0!important;font-size:14px!important}.candidate-list{margin-top:-14px!important;border:1px solid #d7dee8!important;border-radius:8px!important;background:#fff!important;max-height:190px!important;overflow:auto!important;box-shadow:0 12px 24px rgba(24,39,58,.12)!important}.candidate-row{width:100%!important;min-height:62px!important;display:grid!important;grid-template-columns:38px minmax(0,1fr) auto!important;gap:12px!important;justify-content:initial!important;text-align:left!important;padding:10px 14px!important;border:0!important;border-bottom:1px solid #edf0f4!important;border-radius:0!important;background:#fff!important;color:#172033!important;box-shadow:none!important}.candidate-row:hover{background:#f3f7fd!important;color:#172033!important}.candidate-row:disabled{opacity:.58!important}.candidate-action{color:#075ec8!important;font-weight:900!important}.employee-avatar{width:38px!important;height:38px!important}.employee-copy strong,.employee-copy small{display:block!important}.employee-copy strong{font-size:13px!important}.employee-copy small{font-size:11px!important;color:#64748b!important}
    .invited-block{display:grid!important;gap:10px!important}.invite-chips{display:flex!important;flex-wrap:wrap!important;gap:8px!important;min-height:30px!important}.invite-chip{min-height:30px!important;border:1px solid #d5deea!important;border-radius:999px!important;background:#edf3fa!important;color:#172033!important;box-shadow:none!important;padding:4px 12px!important;font-size:12px!important;font-weight:600!important}.invite-chip:hover{background:#e3ebf6!important;color:#172033!important}.invite-chip span{color:#7590b5!important;font-size:16px!important}.no-selection{color:#8490a3!important;font-size:12px!important}.note-field>span{display:flex!important;justify-content:space-between!important}.note-field small{color:#70809a!important;text-transform:none!important;font-weight:500!important}.note-field textarea{width:100%!important;min-height:84px!important;resize:vertical!important;border:1px solid #c7d0dd!important;border-radius:7px!important;background:#fff!important;padding:13px 16px!important;outline-color:var(--blue)!important;font-size:13px!important}
    .invite-dialog-actions{display:grid!important;grid-template-columns:1fr auto auto!important;align-items:center!important;gap:18px!important;padding:22px 32px!important;border-top:1px solid #e3e8ef!important;background:#f9fafc!important}.copy-link,.dialog-cancel{border:0!important;background:transparent!important;color:#172033!important;box-shadow:none!important;font-size:12px!important}.copy-link{justify-self:start!important;text-decoration:underline!important}.send-invitations{min-height:42px!important;border:0!important;border-radius:7px!important;background:var(--blue)!important;color:#fff!important;box-shadow:none!important;padding:0 22px!important;font-size:12px!important;font-weight:900!important}.send-invitations:disabled{background:#93a4ba!important;color:#fff!important;cursor:not-allowed!important}
    @media(max-width:1100px){.add-shell{grid-template-columns:86px minmax(0,1fr)!important}.suite-sidebar{padding:18px 10px!important}.suite-sidebar strong,.suite-sidebar small,.suite-sidebar button{display:none!important}.suite-sidebar:before{margin:0 auto 28px!important}.suite-sidebar nav a{justify-content:center!important;font-size:0!important}.add-content{grid-template-columns:1fr!important;padding:28px 18px!important}.group-panel{grid-template-columns:1fr!important}.group-stats{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
    @media(max-width:700px){:host{margin:0!important}.add-shell{display:block!important;overflow:auto!important}.suite-sidebar{display:none!important}.add-topbar{padding:0 14px!important}.invite-stage{padding:24px 14px!important}.invite-dialog-actions{grid-template-columns:1fr 1fr!important;padding:18px!important}.copy-link{grid-column:1/-1!important}.invite-dialog-head,.invite-dialog-body{padding-left:20px!important;padding-right:20px!important}.send-invitations{padding:0 12px!important}}
    .add-shell{position:relative!important}.add-shell.sidebar-collapsed{grid-template-columns:72px minmax(0,1fr)!important}.workspace-sidebar-toggle{position:absolute!important;left:225px!important;top:18px!important;z-index:40!important;width:42px!important;height:42px!important;border:1px solid #fff!important;border-radius:9px!important;background:#fff!important;color:#061f57!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:0!important;box-shadow:0 6px 18px rgba(15,23,42,.24)!important;cursor:pointer!important}.workspace-sidebar-toggle span{display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;height:100%!important;color:inherit!important;font-size:25px!important;font-weight:900!important;line-height:1!important;padding-bottom:3px!important}.sidebar-collapsed .workspace-sidebar-toggle{left:36px!important;transform:translateX(-50%)!important}.sidebar-collapsed .workspace-sidebar-toggle span{font-size:19px!important;padding:0!important}.sidebar-collapsed .suite-sidebar{width:72px!important;min-width:72px!important;padding:18px 10px!important;overflow:hidden!important}.sidebar-collapsed .suite-sidebar strong,.sidebar-collapsed .suite-sidebar small,.sidebar-collapsed .suite-sidebar>button{visibility:hidden!important}.sidebar-collapsed .suite-sidebar nav{margin-top:64px!important;justify-items:center!important}.sidebar-collapsed .suite-sidebar nav a{width:48px!important;height:48px!important;padding:0!important;justify-content:center!important;font-size:0!important}
    @media(max-width:700px){.workspace-sidebar-toggle{display:none!important}}
    .add-shell,.add-shell.sidebar-collapsed{grid-template-rows:54px 66px minmax(0,1fr) auto!important}.group-workspace-breadcrumb{grid-column:1/-1!important;grid-row:1!important;height:54px!important;min-width:0!important;padding:0 22px!important;border-bottom:1px solid #d4dce9!important;background:#fff!important;display:flex!important;align-items:center!important;gap:9px!important;color:#172033!important;font-size:16px!important;z-index:41!important}.group-workspace-breadcrumb a{color:#172033!important;text-decoration:none!important}.group-workspace-breadcrumb a:hover{text-decoration:underline!important}.group-workspace-breadcrumb>strong{color:#e60000!important;font-weight:500!important}.add-shell .group-workspace-breadcrumb .workspace-sidebar-toggle{position:static!important;left:auto!important;top:auto!important;transform:none!important;z-index:auto!important;width:38px!important;height:38px!important;min-width:38px!important;min-height:38px!important;margin:0 10px 0 0!important;border:1px solid #c7d0df!important;border-radius:8px!important;background:#fff!important;color:#061f57!important;box-shadow:0 3px 10px rgba(15,23,42,.10)!important;display:flex!important}.add-shell .group-workspace-breadcrumb .workspace-sidebar-toggle span{font-size:21px!important;padding:0!important}.suite-sidebar{grid-row:2/5!important}.add-topbar{grid-row:2!important}.add-content{grid-row:3!important}.action-bar{grid-row:4!important}
    @media(max-width:700px){.add-shell,.add-shell.sidebar-collapsed{display:grid!important;grid-template-columns:1fr!important;grid-template-rows:54px 66px minmax(0,1fr) auto!important}.group-workspace-breadcrumb{padding:0 14px!important}.add-shell .group-workspace-breadcrumb .workspace-sidebar-toggle{display:flex!important}.suite-sidebar{display:none!important}.add-topbar{grid-column:1!important;grid-row:2!important}.add-content{grid-column:1!important;grid-row:3!important}.action-bar{grid-column:1!important;grid-row:4!important}}
    /* Professional office workspace finish. */
    :host{--office-navy:#12325b;--office-blue:#2563a8;--office-bg:#f4f6f8;--office-line:#d9e0e8;--office-text:#172033;--office-muted:#5f6f82}
    .add-shell,.invite-stage{background:var(--office-bg)!important}.suite-sidebar{background:var(--office-navy)!important;border-color:#0d2749!important;color:#fff!important}.suite-sidebar strong{color:#fff!important}.suite-sidebar small{color:#c7d6e8!important}.suite-sidebar nav a{color:#dbe7f5!important}.suite-sidebar nav a.active,.suite-sidebar nav a:hover{background:#244a78!important}.suite-sidebar:before{background:#fff!important;color:var(--office-navy)!important}
    .group-workspace-breadcrumb{border-color:var(--office-line)!important;box-shadow:0 1px 2px rgba(15,23,42,.04)!important}.group-workspace-breadcrumb>strong{color:var(--office-blue)!important;font-weight:700!important}.add-topbar{background:#fff!important;border-color:var(--office-line)!important}.add-topbar h1{color:var(--office-text)!important}
    .invite-dialog{border-color:var(--office-line)!important;border-radius:8px!important;box-shadow:0 10px 28px rgba(15,23,42,.10)!important}.invite-dialog-head{background:#fff!important;border-color:var(--office-line)!important}.invite-dialog-head h2{font-size:22px!important;color:var(--office-text)!important}.invite-dialog-head p{font-size:14px!important;color:var(--office-muted)!important}.dialog-field>span,.field-caption{font-size:12px!important;color:#344256!important}.dialog-search,.compact-field select,.note-field textarea{border-color:#bfc9d6!important;border-radius:6px!important}.dialog-search:focus-within{border-color:var(--office-blue)!important;box-shadow:0 0 0 3px rgba(37,99,168,.14)!important}.candidate-row:hover{background:#f2f6fb!important}.employee-copy strong{font-size:14px!important}.employee-copy small{font-size:12px!important}.invite-dialog-actions{background:#f7f9fb!important;border-color:var(--office-line)!important}.copy-link,.dialog-cancel,.send-invitations{font-size:14px!important}.send-invitations{background:var(--office-blue)!important;border-radius:6px!important}
    button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid rgba(37,99,168,.24)!important;outline-offset:2px!important}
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
  sidebarCollapsed = false;
  employeeSearch = '';
  personalNote = '';
  private readonly selectedInviteIds = new Set<number>();
  loading = true;
  saving = false;
  sendingEmployeeId = 0;
  private readonly localPendingInviteEmployeeIds = new Set<number>();
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  error = '';
  success = '';

  ngOnInit(): void {
    try {
      this.sidebarCollapsed = applicationStorage.getItem('group-sidebar-collapsed') === 'true';
    } catch {
      this.sidebarCollapsed = false;
    }
    const routeGroupId = Number(this.route.snapshot.paramMap.get('groupId') ?? 0);
    forkJoin({
      groups: this.api.getOrganizationGroups().pipe(catchError(() => of([] as GroupItem[]))),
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

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    try {
      applicationStorage.setItem('group-sidebar-collapsed', String(this.sidebarCollapsed));
    } catch {
      // Sidebar remains usable when browser storage is unavailable.
    }
  }

  get selectedCandidates(): InviteCandidate[] {
    return this.visibleEmployees.filter((employee) => this.selectedInviteIds.has(employee.empId));
  }

  isCandidateSelected(employee: InviteCandidate): boolean {
    return this.selectedInviteIds.has(employee.empId);
  }

  toggleInviteCandidate(employee: InviteCandidate): void {
    if (this.employeeActionLabel(employee) !== 'Add Group') return;
    if (this.selectedInviteIds.has(employee.empId)) this.selectedInviteIds.delete(employee.empId);
    else this.selectedInviteIds.add(employee.empId);
  }

  sendSelectedInvites(): void {
    const groupId = Number(this.selectedGroupId);
    const candidates = this.selectedCandidates;
    if (!groupId || candidates.length === 0 || this.saving) return;

    this.error = '';
    this.success = '';
    this.saving = true;
    forkJoin(candidates.map((employee) => this.api.sendGroupInvite(
      groupId,
      employee.primaryEmail,
      employee.empId > 0 ? employee.empId : undefined,
      employee.tenantUserId
    ).pipe(
      catchError((error) => of({ inviteError: this.resolveInviteError(error), employee }))
    ))).subscribe({
      next: (results) => {
        const failures = results.filter((result) => !!(result as { inviteError?: string }).inviteError);
        candidates.forEach((employee, index) => {
          if ((results[index] as { inviteError?: string }).inviteError) return;
          if (employee.empId > 0) this.localPendingInviteEmployeeIds.add(employee.empId);
          this.localPendingInviteEmails.add(employee.primaryEmail.trim().toLowerCase());
        });
        this.selectedInviteIds.clear();
        this.saving = false;
        this.employeeSearch = '';
        this.success = failures.length === 0
          ? `${candidates.length} invitation${candidates.length === 1 ? '' : 's'} sent.`
          : `${candidates.length - failures.length} invitation${candidates.length - failures.length === 1 ? '' : 's'} sent; ${failures.length} could not be sent.`;
        this.refreshGroups();
      },
      error: () => {
        this.saving = false;
        this.error = 'Unable to send invitations.';
      }
    });
  }

  copyInvitationLink(): void {
    const link = `${window.location.origin}/account/groups/${this.selectedGroupId}/add-member`;
    void navigator.clipboard?.writeText(link);
    this.success = 'Invitation link copied.';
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
    this.api.getOrganizationGroups(true).subscribe({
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
