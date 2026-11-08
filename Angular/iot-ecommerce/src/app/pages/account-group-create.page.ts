import { applicationStorage } from '../core/application-storage';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { ApiUser, EmployeeItem, GroupItem } from '../core/models';

type GroupPrivacy = 'closed' | 'open' | 'channel' | 'broadcast' | 'community';

@Component({
  selector: 'app-account-group-create-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="create-shell" [class.sidebar-collapsed]="sidebarCollapsed">
      <nav class="group-workspace-breadcrumb" aria-label="Breadcrumb">
        <button type="button" class="workspace-sidebar-toggle" [attr.aria-label]="sidebarCollapsed ? 'Open group menu' : 'Hide group menu'" (click)="toggleSidebar()">
          <span aria-hidden="true">{{ sidebarCollapsed ? '☰' : '‹' }}</span>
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
    /* Reference Office Suite create screen from supplied sample. */
    :host{display:block!important;height:100%!important;min-height:0!important;margin:0!important;background:#f4f7fb!important;color:#07111f!important;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important}
    .create-shell{--blue:#075ec8;--blue-2:#2f75ed;--line:#aeb7c5;display:grid!important;grid-template-columns:clamp(175px,18.5vw,245px) minmax(0,1fr)!important;grid-template-rows:66px minmax(0,1fr)!important;max-width:none!important;height:100%!important;min-height:0!important;margin:0!important;padding:0!important;background:linear-gradient(135deg,#f7faff 0%,#f9fbfe 55%,#eef6ff 100%)!important;overflow:hidden!important}
    .suite-sidebar{grid-row:1/3!important;background:#061f57!important;color:#fff!important;border-right:1px solid #061f57!important;padding:28px!important;display:flex!important;flex-direction:column!important;gap:0!important}
    .suite-sidebar strong{font-size:22px!important;line-height:1!important;padding:0!important;color:#fff!important}.suite-sidebar small{margin:6px 0 38px!important;padding:0!important;color:#d7e4ff!important;font-size:11px!important}
    .suite-sidebar button{order:5!important;margin-top:auto!important;margin-bottom:0!important;border:0!important;border-radius:7px!important;background:var(--blue-2)!important;color:#fff!important;min-height:48px!important;font-weight:800!important;box-shadow:none!important}
    .suite-sidebar nav{display:grid!important;gap:8px!important}.suite-sidebar nav a{min-height:42px!important;border-radius:8px!important;color:rgba(255,255,255,.72)!important;text-decoration:none!important;padding:0 14px!important;display:flex!important;align-items:center!important;font-size:15px!important}.suite-sidebar nav a.active,.suite-sidebar nav a:hover{background:rgba(255,255,255,.13)!important;color:#fff!important}
    .create-topbar{grid-column:2!important;height:66px!important;margin:0!important;padding:0 28px 0 42px!important;border-bottom:1px solid var(--line)!important;background:rgba(255,255,255,.72)!important;display:flex!important;align-items:center!important}.create-topbar .breadcrumb{display:none!important}.create-topbar h1{margin:0!important;font-size:23px!important;font-weight:800!important;color:#07111f!important}.create-topbar p:last-child{display:none!important}
    .cancel-top{margin-left:auto!important;min-height:42px!important;border:1px solid var(--line)!important;border-radius:8px!important;background:#fff!important;color:#102037!important;padding:0 18px!important;font-weight:800!important;box-shadow:none!important}
    .create-panel{grid-column:2!important;margin:0!important;padding:42px 36px 40px!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;display:grid!important;grid-template-columns:minmax(0,620px) minmax(300px,440px)!important;gap:26px!important;overflow:auto!important}
    .create-main{display:grid!important;gap:24px!important;align-content:start!important}.create-title{display:block!important;margin-bottom:10px!important}.create-title .group-photo{display:none!important}.create-title h2{margin:0 0 14px!important;font-size:40px!important;line-height:1!important;font-weight:900!important;color:#07111f!important}.create-title p{margin:0!important;color:#35435a!important;font-size:16px!important;max-width:610px!important}
    .form-grid,.member-zone,.create-side{border:1px solid #c5ceda!important;border-radius:10px!important;background:#f0f5ff!important;box-shadow:none!important}.form-grid{padding:32px 34px 36px!important;grid-template-columns:1fr 1fr!important;gap:18px!important}.form-grid::before{content:"▰ General Information"!important;grid-column:1/-1!important;font-size:24px!important;font-weight:900!important;color:#07111f!important}
    .form-grid label{font-size:16px!important;color:#22324b!important;font-weight:700!important;gap:10px!important}.form-grid span{font-size:16px!important}.form-grid input,.form-grid textarea,.form-grid select,.member-search-input{border:1px solid #bdc8d8!important;border-radius:7px!important;background:#fff!important;box-shadow:none!important;outline-color:var(--blue)!important;padding:16px 18px!important;font-size:15px!important}.form-grid textarea{min-height:142px!important}
    .member-zone{padding:28px 34px!important;background:#fff!important}.member-zone:before{content:"♙ Add Initial Members";font-size:24px;font-weight:900;color:#07111f}.member-head h3{margin:0!important;font-size:18px!important}.member-head p{font-size:13px!important;color:#536177!important}.member-row{border:1px solid #bdc8d8!important;border-radius:8px!important;background:#fff!important;padding:12px!important}.member-row.selected{border-color:var(--blue)!important;background:#eef5ff!important}.member-avatar{width:34px!important;height:34px!important;background:#dcecff!important;color:#075ec8!important}
    .create-side{padding:32px 28px!important;background:#f0f5ff!important;text-align:left!important;align-content:start!important;gap:16px!important}.create-side::before{content:"♙ Add Initial Members";font-size:24px;font-weight:900;color:#07111f}.preview-icon{width:62px!important;height:62px!important;margin:0!important;border-radius:14px!important}.create-side h2{font-size:22px!important;margin:0!important}.create-side p{font-size:14px!important;color:#536177!important}.preview-pills span{background:#e5ecff!important;color:#273f9c!important}
    .save-btn{min-height:64px!important;border:0!important;border-radius:8px!important;background:var(--blue)!important;color:#fff!important;box-shadow:0 3px 8px rgba(7,94,200,.22)!important;font-size:16px!important}.cancel-btn{min-height:64px!important;border:1px solid var(--line)!important;border-radius:8px!important;background:#fff!important;color:#102037!important;box-shadow:none!important}
    .create-panel{grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr)!important;grid-template-rows:auto auto auto!important;align-content:start!important}.create-main,.create-side{display:contents!important}.create-title{grid-column:1/-1!important}.form-grid{grid-column:1!important;grid-row:2!important}.form-grid label:nth-of-type(2){display:none!important}.member-zone{grid-column:2!important;grid-row:2!important;align-self:stretch!important}.create-side>.preview-icon,.create-side>h2,.create-side>p,.preview-pills{display:none!important}.settings-list{grid-column:1!important;grid-row:3!important;border:1px solid #c5ceda!important;border-radius:10px!important;background:#f0f5ff!important;padding:28px 34px!important}.settings-list:before{content:"Privacy Settings";font-size:24px;font-weight:900;color:#07111f}.privacy-options{display:grid!important;grid-template-columns:1fr 1fr!important;gap:14px!important}.privacy-options>label{min-height:92px!important;border:1px solid #bdc8d8!important;border-radius:9px!important;background:#fff!important;padding:16px!important;display:grid!important;grid-template-columns:auto 1fr!important;align-items:start!important}.privacy-options>label.selected{border:2px solid var(--blue)!important;background:#eaf2ff!important}.privacy-options strong,.privacy-options small{display:block!important}.privacy-options strong{font-size:15px!important;color:#07111f!important}.privacy-options small{margin-top:5px!important;font-size:11px!important;line-height:1.35!important;color:#526078!important}.settings-list>label{display:none!important}.admin-list{grid-column:2!important;grid-row:3!important;margin-bottom:132px!important;border:1px solid #c5ceda!important;border-radius:10px!important;background:#fff!important;padding:18px!important}.save-btn{grid-column:2!important;grid-row:3!important;align-self:end!important;width:66%!important;justify-self:start!important}.cancel-btn{grid-column:2!important;grid-row:3!important;align-self:end!important;width:30%!important;justify-self:end!important}.create-side>.error-msg{grid-column:2!important;grid-row:3!important;align-self:center!important}
    @media(max-width:980px){.create-shell{grid-template-columns:86px minmax(0,1fr)!important}.suite-sidebar{padding:18px 10px!important}.suite-sidebar strong,.suite-sidebar small,.suite-sidebar button{display:none!important}.suite-sidebar nav a{justify-content:center!important;font-size:0!important}.create-panel{grid-template-columns:1fr!important;padding:28px 18px!important}.create-title,.form-grid,.member-zone,.settings-list,.admin-list,.save-btn,.cancel-btn,.create-side>.error-msg{grid-column:1!important;grid-row:auto!important}.form-grid{grid-template-columns:1fr!important}.admin-list{margin:0!important}.save-btn,.cancel-btn{width:100%!important}}
    @media(max-width:640px){:host{margin:0!important}.create-shell{display:block!important;overflow:auto!important}.suite-sidebar{display:none!important}.create-topbar{padding:0 14px!important}.create-panel{padding:24px 14px!important}.privacy-options{grid-template-columns:1fr!important}}
    /* Requested create-page navigation and header refinements. */
    .create-shell{grid-template-rows:104px minmax(0,1fr)!important}.suite-sidebar button{display:none!important}.suite-sidebar nav{margin-top:0!important}.suite-sidebar nav a{gap:12px!important;font-weight:700!important}.suite-sidebar nav a span{width:20px!important;text-align:center!important;color:inherit!important}.suite-sidebar nav a.active{background:#29477e!important;color:#fff!important}
    .suite-sidebar{position:sticky!important;top:0!important;height:100%!important;max-height:100%!important}.sidebar-user-title{display:block!important;margin:7px 0 46px!important;padding:0!important;color:#fff!important;font-size:22px!important;line-height:1.2!important;font-weight:900!important;overflow-wrap:anywhere!important}
    .create-topbar{height:104px!important;padding:0 36px 0 46px!important}.create-topbar>div{display:grid!important;gap:5px!important}.create-topbar h1{font-size:30px!important;line-height:1.1!important}.create-topbar p:last-child{display:block!important;margin:0!important;color:#45536a!important;font-size:14px!important}.cancel-top{min-width:112px!important;height:48px!important}
    .create-title{display:none!important}.create-panel{grid-template-rows:auto auto!important;padding-top:34px!important}.form-grid,.member-zone{grid-row:1!important}.settings-list,.admin-list,.save-btn,.cancel-btn,.create-side>.error-msg{grid-row:2!important}.member-zone:before{content:"Add Initial Member"!important}.create-side::before{display:none!important;content:none!important}.member-head h3{display:none!important}.member-head>span{padding:0!important;border-radius:0!important;background:transparent!important;color:#15803d!important;font-size:14px!important;font-weight:900!important}.member-row.selected{border:2px solid #20a35a!important;background:#edfff4!important}.member-row.selected .member-copy strong{color:#15803d!important}.privacy-options>label.selected{border:2px solid #20a35a!important;background:#edfff4!important}.privacy-options>label.selected strong{color:#15803d!important}
    @media(max-width:980px){.create-shell{grid-template-rows:90px minmax(0,1fr)!important}.create-topbar{height:90px!important}.create-title,.form-grid,.member-zone,.settings-list,.admin-list,.save-btn,.cancel-btn,.create-side>.error-msg{grid-row:auto!important}}
    /* Fit create workspace inside the permanent site header/footer layout. */
    :host{height:calc(100vh - 8.5rem)!important;min-height:680px!important}.create-shell{height:100%!important;min-height:680px!important}
    @media(max-width:640px){:host{height:auto!important;min-height:100vh!important}.create-shell{min-height:100vh!important}}
    /* Create-group profile, picture and settings layout. */
    .required-star{color:#dc2626!important;font-size:1em!important;font-weight:900!important}
    .picture-zone{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:16px!important;text-align:center!important;padding:30px!important}
    .picture-zone:before{display:none!important;content:none!important}.picture-heading h3{margin:0!important;font-size:24px!important;font-weight:900!important;color:#07111f!important}.picture-heading p{margin:7px 0 0!important;color:#536177!important;font-size:14px!important}
    .picture-preview{width:132px!important;height:132px!important;border:5px solid #fff!important;border-radius:22px!important;box-shadow:0 8px 24px rgba(15,23,42,.16)!important;color:#fff!important;font-size:34px!important;font-weight:900!important;overflow:hidden!important;cursor:pointer!important}.picture-preview img{width:100%!important;height:100%!important;object-fit:cover!important;border-radius:16px!important}
    .picture-actions{display:flex!important;justify-content:center!important;gap:9px!important;flex-wrap:wrap!important}.picture-actions button{min-height:38px!important;border-radius:7px!important;padding:0 13px!important;font-weight:800!important;cursor:pointer!important}.upload-picture{border:0!important;background:var(--blue)!important;color:#fff!important}.remove-picture{border:1px solid #dc2626!important;background:#fff!important;color:#dc2626!important}.color-picture{border:1px solid #aeb7c5!important;background:#fff!important;color:#24334a!important}.picture-zone>small{color:#64748b!important;font-size:12px!important}
    .settings-list{grid-column:1/-1!important;grid-row:2!important;display:grid!important;grid-template-columns:1fr 1fr 1fr!important;gap:14px!important}.settings-list:before{display:none!important;content:none!important}.settings-list>h3,.settings-list>.settings-help,.settings-list>h4,.privacy-options{grid-column:1/-1!important}.settings-list>h3{margin:0!important;font-size:24px!important;color:#07111f!important}.settings-list>.settings-help{margin:-7px 0 2px!important;color:#536177!important;font-size:14px!important}.settings-list>h4{margin:0!important;font-size:16px!important}.settings-list>label{display:flex!important;min-height:58px!important;border:1px solid #bdc8d8!important;border-radius:8px!important;background:#fff!important;padding:14px!important;font-size:14px!important;font-weight:700!important;align-items:center!important}.admin-list{display:none!important}.save-btn,.cancel-btn,.create-side>.error-msg{grid-row:3!important}.save-btn{grid-column:2!important}.cancel-btn{grid-column:2!important}
    @media(max-width:980px){.settings-list{grid-template-columns:1fr!important}.settings-list,.save-btn,.cancel-btn,.create-side>.error-msg{grid-column:1!important;grid-row:auto!important}}
    /* Persistent group sidebar toggle and collapsed icon rail. */
    .create-shell{position:relative!important}.create-shell.sidebar-collapsed{grid-template-columns:72px minmax(0,1fr)!important}.workspace-sidebar-toggle{position:absolute!important;left:225px!important;top:18px!important;z-index:40!important;width:42px!important;height:42px!important;border:1px solid #fff!important;border-radius:9px!important;background:#fff!important;color:#061f57!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:0!important;box-shadow:0 6px 18px rgba(15,23,42,.24)!important;cursor:pointer!important}.workspace-sidebar-toggle span{display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;height:100%!important;color:inherit!important;font-size:25px!important;font-weight:900!important;line-height:1!important;padding-bottom:3px!important}.sidebar-collapsed .workspace-sidebar-toggle{left:36px!important;transform:translateX(-50%)!important}.sidebar-collapsed .workspace-sidebar-toggle span{font-size:19px!important;padding:0!important}.suite-sidebar.collapsed{padding:18px 10px!important;overflow:hidden!important}.suite-sidebar.collapsed .sidebar-user-title{visibility:hidden!important}.suite-sidebar.collapsed nav{margin-top:64px!important;justify-items:center!important;gap:12px!important}.suite-sidebar.collapsed nav a{width:48px!important;min-width:48px!important;height:48px!important;min-height:48px!important;padding:0!important;justify-content:center!important;gap:0!important;font-size:0!important}.suite-sidebar.collapsed nav a span{width:48px!important;height:48px!important;display:flex!important;align-items:center!important;justify-content:center!important;color:#fff!important;font-size:19px!important}
    @media(max-width:640px){.workspace-sidebar-toggle{display:none!important}}
    .create-shell,.create-shell.sidebar-collapsed{grid-template-rows:54px 104px minmax(0,1fr)!important}.group-workspace-breadcrumb{grid-column:1/-1!important;grid-row:1!important;height:54px!important;min-width:0!important;padding:0 22px!important;border-bottom:1px solid #d4dce9!important;background:#fff!important;display:flex!important;align-items:center!important;gap:9px!important;color:#172033!important;font-size:16px!important;z-index:41!important}.group-workspace-breadcrumb a{color:#172033!important;text-decoration:none!important}.group-workspace-breadcrumb a:hover{text-decoration:underline!important}.group-workspace-breadcrumb>strong{color:#e60000!important;font-weight:500!important}.create-shell .group-workspace-breadcrumb .workspace-sidebar-toggle{position:static!important;left:auto!important;top:auto!important;transform:none!important;z-index:auto!important;width:38px!important;height:38px!important;min-width:38px!important;min-height:38px!important;margin:0 10px 0 0!important;border:1px solid #c7d0df!important;border-radius:8px!important;background:#fff!important;color:#061f57!important;box-shadow:0 3px 10px rgba(15,23,42,.10)!important;display:flex!important}.create-shell .group-workspace-breadcrumb .workspace-sidebar-toggle span{font-size:21px!important;padding:0!important}.suite-sidebar{grid-row:2/4!important}.create-topbar{grid-row:2!important}.create-panel{grid-row:3!important}
    @media(max-width:640px){.create-shell,.create-shell.sidebar-collapsed{display:grid!important;grid-template-columns:1fr!important;grid-template-rows:54px auto minmax(0,1fr)!important}.group-workspace-breadcrumb{padding:0 14px!important}.create-shell .group-workspace-breadcrumb .workspace-sidebar-toggle{display:flex!important}.suite-sidebar{display:none!important}.create-topbar{grid-column:1!important;grid-row:2!important}.create-panel{grid-column:1!important;grid-row:3!important}}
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
  groups: GroupItem[] = [];
  private adminEmails = new Set<string>();
  memberSearch = '';
  newGroupName = '';
  newGroupAbout = '';
  privacy: GroupPrivacy = 'closed';
  parentCommunityId?: number;
  requireAdminApproval = true;
  muteByDefault = false;
  selectedMemberIds = new Set<number>();
  selectedAdminIds = new Set<number>();
  colorIndex = 0;
  groupPhotoDataUrl = '';
  loading = false;
  savingGroup = false;
  error = '';
  sidebarCollapsed = false;

  ngOnInit(): void {
    try {
      this.sidebarCollapsed = applicationStorage.getItem('group-sidebar-collapsed') === 'true';
    } catch {
      this.sidebarCollapsed = false;
    }
    this.load();
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    try {
      applicationStorage.setItem('group-sidebar-collapsed', String(this.sidebarCollapsed));
    } catch {
      // Sidebar remains usable when browser storage is unavailable.
    }
  }

  get groupColor(): string {
    return this.groupColors[this.colorIndex] ?? this.groupColors[0];
  }

  get groupInitials(): string {
    return this.initialsFromName(this.newGroupName || 'New Group');
  }

  userGroupTitle(): string {
    const name = this.auth.currentUser().trim() || 'UserName';
    return `${name} Group`;
  }

  get selectedMembers(): EmployeeItem[] {
    return this.selectableEmployees.filter((emp) => this.selectedMemberIds.has(emp.empId));
  }

  get communities(): GroupItem[] { return this.groups.filter(group => group.privacy === 'community'); }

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
      groups: this.api.getOrganizationGroups().pipe(catchError(() => of([] as GroupItem[]))),
      employees: this.api.getEmployees().pipe(catchError(() => of([] as EmployeeItem[]))),
      users: this.api.getUsers().pipe(catchError(() => of([] as ApiUser[])))
    }).subscribe({
      next: (res) => {
        this.groups = res.groups;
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
      muteByDefault: this.muteByDefault,
      privacy: this.privacy,
      color: this.groupColor,
      groupPhotoDataUrl: this.groupPhotoDataUrl || null,
      parentOrganizationGroupId: this.parentCommunityId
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
