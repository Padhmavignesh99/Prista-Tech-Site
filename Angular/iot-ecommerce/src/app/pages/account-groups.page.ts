import { Component, OnInit, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AccountContextService } from '../core/account-context.service';
import { AuthService } from '../core/auth.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { ApiUser, EmployeeItem, GroupInviteItem, GroupItem, Subscription, WorkspaceChatContactRequest } from '../core/models';
import { NotificationsService } from '../core/notifications.service';

type GroupPrivacy = 'closed' | 'open';
type GroupsMenu = 'groups' | 'invites';

@Component({
  selector: 'app-account-groups-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="sync-shell" [class.sidebar-collapsed]="sidebarCollapsed" [class.header-entry]="!showAccountWorkspace" [class.invite-view]="activeMenu === 'invites'">
      <nav class="group-workspace-breadcrumb" aria-label="Group menu controls">
        <button type="button" class="breadcrumb-sidebar-toggle" [attr.aria-label]="sidebarCollapsed ? 'Open group menu' : 'Hide group menu'" (click)="toggleWorkspaceSidebar()">
          <span aria-hidden="true">{{ sidebarCollapsed ? '☰' : '‹' }}</span>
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
          <button type="button" class="active" (click)="showMenu('groups')"><span aria-hidden="true">👥</span>All Groups</button>
          <button type="button"><span aria-hidden="true">▦</span>Departments</button>
          <button type="button"><span aria-hidden="true">↺</span>Recent Activity</button>
          <button type="button"><span aria-hidden="true">▤</span>Directory</button>
        </nav>

        <div class="side-footer">
          <button type="button"><span aria-hidden="true">▣</span>Archive</button>
          <button type="button"><span aria-hidden="true">?</span>Support</button>
        </div>
      </aside>

      <button type="button" class="sidebar-open-button" aria-label="Open group menu" title="Open menu" (click)="openSidebarMenu()">
        <span aria-hidden="true">&#9776;</span>
      </button>

      <main class="sync-main">
        <section class="clean-title-row">
          <button type="button" class="menu-toggle" aria-label="Open menu" (click)="openSidebar()">
            <span aria-hidden="true">☰</span>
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
                    <small>Group account · {{ group.employeeCount }} member{{ group.employeeCount === 1 ? '' : 's' }}</small>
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
                    <p><span aria-hidden="true">&#8221;</span>“{{ invite.invitedBy || 'Business admin' }} invited you to join {{ invite.groupName }}. Connect with the team and take part in group conversations.”</p>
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
            <p class="invite-reference-breadcrumb"><a routerLink="/account">Account</a><span aria-hidden="true">›</span><strong>Group Invites</strong></p>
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
              <a routerLink="/contact">Contact Support <span aria-hidden="true">→</span></a>
            </aside>
          </section>
        }

        <nav class="mobile-group-nav" aria-label="Group navigation">
          <button type="button" class="active" (click)="showMenu('groups')"><span aria-hidden="true">♧</span>GROUPS</button>
          <button type="button" (click)="showMenu('invites')"><span aria-hidden="true">✉</span><i>{{ pendingGroupInviteCount }}</i>INVITED</button>
        </nav>

        <section class="activity-section">
          <div class="activity-head">
            <h3>Recent Global Activity</h3>
            <button type="button">View All Activity <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>
          </div>
          <div class="activity-grid">
            <article class="activity-card">
              <span class="activity-icon blue" aria-hidden="true">👥</span>
              <p><strong>{{ recentActivityName() }}</strong> {{ recentActivityText() }}</p>
              <small>Just now</small>
            </article>
            <article class="activity-card">
              <span class="activity-icon green" aria-hidden="true">▣</span>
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
  `,
  styles: [`
    /* Reference Office Suite design from the supplied sample files. */
    :host{--blue:#075ec8;--blue-2:#2f75ed;--ink:#07111f;--muted:#5d6b82;--line:#aeb7c5;display:block!important;margin:0!important;height:100%!important;min-height:0!important;background:#f4f7fb!important;color:var(--ink)!important;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important}
    .sync-shell{width:100%!important;height:100%!important;min-height:0!important;display:grid!important;grid-template-columns:clamp(190px,20.5vw,260px) minmax(0,1fr)!important;background:#f7f9fc!important;border:0!important;border-radius:0!important;overflow:hidden!important}
    .sync-sidebar{position:static!important;transform:none!important;width:auto!important;height:100%!important;min-height:0!important;background:#f1f3f6!important;border-right:1px solid var(--line)!important;color:#07111f!important;padding:28px 28px 26px!important;box-shadow:none!important;display:flex!important;flex-direction:column!important;gap:0!important;overflow:auto!important}
    .sidebar-close,.sidebar-backdrop{display:none!important}
    .hub-brand{display:flex!important;gap:12px!important;align-items:center!important;margin:0 0 38px!important;padding:0!important}
    .hub-brand:before{content:"▣";width:44px;height:44px;border-radius:8px;background:#050505;color:#fff;display:grid;place-items:center;font-size:20px;font-weight:900}
    .hub-brand strong{display:block!important;color:#07111f!important;font-size:22px!important;line-height:1!important;font-weight:900!important;white-space:normal!important}
    .hub-brand div:after{content:"Enterprise Tier"!important;display:block!important;margin-top:6px!important;color:#263449!important;font-size:11px!important}
    .clean-side-nav:before{content:"+ New Message";height:48px;border-radius:7px;background:var(--blue);color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;margin-bottom:34px}
    .clean-side-nav{display:grid!important;gap:8px!important;align-content:start!important;width:100%!important}
    .clean-side-nav button,.clean-side-nav .side-link,.clean-side-nav .all-groups-control{min-height:42px!important;border:0!important;background:transparent!important;color:#243347!important;box-shadow:none!important;border-radius:8px!important;padding:0 14px!important;font-size:15px!important;font-weight:700!important;text-decoration:none!important;display:flex!important;align-items:center!important;gap:14px!important}
    .clean-side-nav button.active,.clean-side-nav .all-groups-control.active{background:var(--blue-2)!important;color:#fff!important}
    .clean-side-nav span{width:22px!important;text-align:center!important}
    .group-expand-toggle{margin-left:auto!important;background:transparent!important;color:inherit!important;box-shadow:none!important}
    .sidebar-group-list{margin:6px 0 12px!important;padding:0!important;display:grid!important;gap:6px!important;max-height:220px!important;overflow:auto!important}
    .sidebar-group-list a{background:#fff!important;color:#243347!important;border:1px solid #d7dee9!important;box-shadow:none!important;border-radius:8px!important;padding:8px!important;text-decoration:none!important}
    .sidebar-group-list a span{color:inherit!important}
    .side-footer{display:grid!important;gap:8px!important;margin-top:auto!important;padding-top:24px!important;border-top:1px solid var(--line)!important}
    .side-footer button{border:0!important;background:transparent!important;color:#243347!important;box-shadow:none!important;border-radius:8px!important}
    .sync-main{min-width:0!important;display:grid!important;grid-template-rows:66px min-content min-content 1fr!important;background:linear-gradient(135deg,#f7faff 0%,#f9fbfe 55%,#eef6ff 100%)!important;padding:0!important;overflow:auto!important}
    .clean-breadcrumb,.clean-title-row,.clean-actions,.groups-section-title{display:none!important}
    .sync-topbar{display:flex!important;height:66px!important;align-items:center!important;gap:20px!important;padding:0 28px 0 42px!important;background:rgba(255,255,255,.72)!important;border-bottom:1px solid var(--line)!important}
    .sync-topbar h1{margin:0!important;min-width:190px!important;font-size:23px!important;font-weight:800!important;color:#07111f!important}
    .sync-topbar .group-search{flex:1!important;max-width:490px!important;height:42px!important;min-height:42px!important;border:0!important;border-radius:8px!important;background:#f1f3f6!important;box-shadow:none!important;display:flex!important;align-items:center!important;gap:10px!important;padding:0 14px!important}
    .sync-topbar .group-search input{height:auto!important;min-height:0!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;font-size:14px!important}
    .top-actions{margin-left:auto!important;display:flex!important;align-items:center!important;gap:14px!important;color:#12223a!important}
    .overview-head{display:flex!important;justify-content:space-between!important;align-items:flex-start!important;gap:20px!important;padding:50px 45px 0!important}
    .overview-head h2{margin:0 0 14px!important;font-size:40px!important;line-height:1!important;font-weight:900!important;color:#07111f!important}
    .overview-head p{margin:0!important;color:#35435a!important;max-width:610px!important;font-size:16px!important}
    .overview-head .breadcrumb{display:none!important}
    .create-btn{min-height:42px!important;border:0!important;border-radius:8px!important;background:var(--blue)!important;color:#fff!important;box-shadow:0 3px 8px rgba(7,94,200,.22)!important;padding:0 18px!important;font-weight:800!important}
    .group-summary-grid{display:grid!important;grid-template-columns:230px minmax(0,1fr)!important;gap:28px!important;margin:45px 45px!important}
    .group-summary-card{width:auto!important;min-height:148px!important;border:1px solid #c5ceda!important;border-radius:10px!important;background:#fff!important;box-shadow:none!important;padding:26px!important;align-content:start!important}
    .group-summary-card small{color:#8b96a7!important;text-transform:uppercase!important;font-size:12px!important;font-weight:900!important}
    .group-summary-card strong{font-size:42px!important;color:#07111f!important}
    .group-summary-grid:after{content:"Active discussions and team workspaces stay grouped here";min-height:148px;border:1px solid #c5ceda;border-radius:10px;background:#fff;color:#68758a;padding:26px;display:flex;align-items:center;font-size:16px}
    .groups-grid{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:28px!important;padding:0 45px 42px!important}
    .group-card-link{min-height:318px!important;width:auto!important;border:1px solid #c5ceda!important;border-radius:10px!important;background:#fff!important;box-shadow:none!important;padding:26px!important;display:flex!important;flex-direction:column!important;overflow:hidden!important}
    .group-card-link .card-top{height:auto!important;min-height:0!important;padding:0!important;background:transparent!important;border:0!important;display:flex!important;justify-content:space-between!important;align-items:flex-start!important;margin-bottom:28px!important}
    .group-card-link .card-top:after{display:none!important}
    .group-card-link .group-card-photo,.group-card-link .group-icon{width:62px!important;height:62px!important;border-radius:14px!important;transform:none!important;font-size:20px!important;background-size:cover!important;background-position:center!important}
    .group-card-link .activity-pill{display:inline-flex!important;border-radius:999px!important;padding:6px 12px!important;background:#e9fff0!important;color:#00a848!important;font-size:11px!important;font-weight:900!important}
    .group-card-link .card-tools{display:flex!important;position:static!important;margin-left:auto!important}
    .group-card-link h3{margin:0 0 10px!important;padding:0!important;text-align:left!important;font-size:22px!important;font-weight:900!important;color:#07111f!important;white-space:normal!important}
    .group-card-link .group-desc{display:-webkit-box!important;margin:0!important;min-height:auto!important;color:#31405a!important;line-height:1.35!important;text-align:left!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden!important}
    .group-card-link .member-line{display:flex!important;margin-top:auto!important;padding:24px 0 16px!important;color:#07111f!important;justify-content:space-between!important}
    .group-card-link .last-active{display:flex!important;margin:0!important;justify-content:center!important;border:0!important;border-radius:7px!important;background:#eef1f5!important;min-height:45px!important;color:#07111f!important;font-weight:900!important}
    .group-card-link:after{display:none!important}
    @media(max-width:1100px){.sync-shell{grid-template-columns:86px minmax(0,1fr)!important}.sync-sidebar{padding:18px 10px!important}.hub-brand strong,.hub-brand div:after,.clean-side-nav:before{display:none!important}.hub-brand{justify-content:center!important;margin-bottom:28px!important}.clean-side-nav button,.clean-side-nav .side-link,.clean-side-nav .all-groups-control,.side-footer button{justify-content:center!important;font-size:0!important;padding:0!important}.clean-side-nav span,.side-footer span{font-size:16px!important}.sync-topbar h1,.sync-topbar .group-search{display:none!important}.groups-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}.group-summary-grid{grid-template-columns:1fr!important}.group-summary-grid:after{display:none!important}}
    @media(max-width:700px){:host{margin:-.5rem!important}.sync-shell{grid-template-columns:1fr!important}.sync-sidebar{display:none!important}.overview-head{padding:28px 18px 0!important;display:grid!important}.groups-grid{grid-template-columns:1fr!important;padding:0 18px 28px!important}.group-summary-grid{margin:28px 18px!important}.sync-topbar{padding:0 14px!important}}
    /* Match the Create Group workspace shell. */
    .sync-shell{grid-template-columns:clamp(175px,18.5vw,245px) minmax(0,1fr)!important}.sync-sidebar{background:#061f57!important;border-right:1px solid #061f57!important;color:#fff!important;padding:28px!important;overflow:auto!important}.hub-brand{display:grid!important;gap:5px!important;align-content:start!important;margin:7px 0 46px!important}.hub-brand:before,.hub-profile{display:none!important}.hub-brand strong{display:block!important;color:#fff!important;font-size:22px!important;line-height:1!important;font-weight:900!important}.hub-brand small{display:block!important;color:#d7e4ff!important;font-size:11px!important}.hub-brand div:after,.clean-side-nav:before{display:none!important;content:none!important}
    .clean-side-nav{gap:8px!important}.clean-side-nav button,.clean-side-nav .side-link{width:100%!important;min-height:58px!important;padding:0 18px!important;border:0!important;border-radius:10px!important;background:transparent!important;color:rgba(255,255,255,.78)!important;box-shadow:none!important;display:flex!important;justify-content:flex-start!important;gap:14px!important;font-size:15px!important;font-weight:800!important;text-align:left!important}.clean-side-nav button:hover,.clean-side-nav .side-link:hover,.clean-side-nav button.active{background:#29477e!important;color:#fff!important}.clean-side-nav span{width:22px!important;color:inherit!important}.invite-count-badge{width:auto!important;min-width:24px!important;margin-left:auto!important;background:#fff!important;color:#15803d!important}.side-nav,.side-footer{display:none!important}
    .sync-main{display:grid!important;grid-template-rows:104px auto auto minmax(0,1fr)!important;background:linear-gradient(135deg,#f7faff 0%,#f9fbfe 55%,#eef6ff 100%)!important;overflow:auto!important}.sync-topbar{grid-row:1!important;display:flex!important;height:104px!important;padding:0 36px 0 46px!important;background:rgba(255,255,255,.72)!important;border-bottom:1px solid var(--line)!important}.sync-topbar>div{display:grid!important;gap:5px!important}.sync-topbar h1{display:block!important;min-width:0!important;margin:0!important;font-size:30px!important;line-height:1.1!important;font-weight:900!important}.sync-topbar p{margin:0!important;color:#45536a!important;font-size:14px!important}.top-create-btn{margin-left:auto!important;min-width:150px!important;height:48px!important;background:#fff!important;color:#102037!important;border:1px solid var(--line)!important;box-shadow:none!important}.top-create-btn:hover{background:#29477e!important;color:#fff!important}
    .overview-head{display:none!important}.group-summary-grid{grid-row:2!important;margin:34px 45px 28px!important}.groups-grid{grid-row:3!important}.group-invite-phone{grid-row:2!important;margin:34px 45px!important}.invite-request-panel,.create-panel,.manage-panel,.activity-section,.invites-panel,.sync-main>.status{grid-column:1!important}
    .hidden-view{display:none!important}.sync-sidebar{position:sticky!important;top:0!important;align-self:start!important;height:100%!important;max-height:100%!important}.sync-main{height:100%!important;min-height:0!important;overflow-y:auto!important;overflow-x:hidden!important}
    @media(max-width:1100px){.sync-shell{grid-template-columns:86px minmax(0,1fr)!important}.sync-sidebar{padding:18px 10px!important}.hub-brand{justify-items:center!important;margin-bottom:28px!important}.hub-brand strong,.hub-brand small{display:none!important}.hub-brand:after{content:"OS";width:44px;height:44px;border-radius:8px;background:#29477e;color:#fff;display:grid;place-items:center;font-weight:900}.clean-side-nav button,.clean-side-nav .side-link{justify-content:center!important;font-size:0!important;padding:0!important}.clean-side-nav span{font-size:16px!important}.invite-count-badge{display:none!important}.sync-topbar{padding:0 24px!important}.sync-topbar h1{display:block!important}.sync-topbar p{display:block!important}}
    @media(max-width:700px){:host{margin:0!important}.sync-shell{grid-template-columns:1fr!important}.sync-sidebar{display:none!important}.sync-main{grid-template-rows:90px auto auto minmax(0,1fr)!important}.sync-topbar{height:90px!important;padding:0 16px!important}.sync-topbar h1{font-size:23px!important}.sync-topbar p{font-size:11px!important}.top-create-btn{min-width:auto!important;height:42px!important;font-size:12px!important}.group-summary-grid,.group-invite-phone{margin:24px 18px!important}}
    /* Simplified overview summary and group cards. */
    .group-summary-grid{grid-template-columns:230px!important}.group-summary-grid:after{display:none!important;content:none!important}.group-summary-card{display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:flex-start!important;gap:12px!important;min-height:148px!important}.group-summary-card small{order:1!important;display:block!important}.group-summary-card strong{order:2!important;display:block!important;line-height:1!important}
    .group-card-link{min-height:190px!important;padding:26px!important;justify-content:flex-start!important}.group-card-link .card-top{margin-bottom:22px!important}.group-card-link h3{margin:0!important}.group-card-link .group-desc,.group-card-link .member-line,.group-card-link .last-active{display:none!important}.activity-section,.invites-panel,.invite-request-panel{display:none!important}.top-create-btn{display:none!important}
    .group-card-link{min-height:220px!important}.group-card-link .member-line{display:flex!important;margin-top:auto!important;padding:24px 0 0!important;justify-content:space-between!important;gap:16px!important;color:#263449!important;font-size:13px!important}.group-card-link .activity-pill.idle{background:#f2f5f9!important;color:#64748b!important}.group-card-link .activity-pill.away{background:#fff8df!important;color:#a36a00!important}
    .sync-topbar{gap:24px!important}.overview-title-copy{flex:0 1 auto!important;min-width:300px!important}.overview-search{margin-left:auto!important;width:min(360px,32vw)!important;height:46px!important;border:1px solid #bdc8d8!important;border-radius:8px!important;background:#f4f6f9!important;display:grid!important;grid-template-columns:38px minmax(0,1fr)!important;align-items:center!important;padding:0 12px!important;color:#64748b!important}.overview-search input{width:100%!important;height:auto!important;min-height:0!important;padding:0!important;border:0!important;outline:0!important;background:transparent!important;box-shadow:none!important;color:#172033!important;font-size:14px!important}.account-back{min-width:92px!important;height:46px!important;border:1px solid #aeb7c5!important;border-radius:8px!important;background:#fff!important;color:#102037!important;text-decoration:none!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:8px!important;font-weight:900!important}.account-back:hover{background:#29477e!important;color:#fff!important}
    .group-summary-grid{grid-template-columns:230px minmax(180px,1fr)!important;align-items:start!important}.filter-box{grid-column:2!important;justify-self:end!important;min-width:240px!important;height:48px!important;border:1px solid #bdc8d8!important;border-radius:8px!important;background:#fff!important;display:grid!important;grid-template-columns:24px auto minmax(110px,1fr)!important;align-items:center!important;gap:8px!important;padding:0 12px!important;color:#243347!important;font-size:13px!important;font-weight:900!important}.filter-box select{width:100%!important;height:34px!important;min-height:0!important;border:0!important;outline:0!important;background:#f4f6f9!important;color:#243347!important;padding:0 8px!important;font-size:13px!important;font-weight:700!important}
    @media(max-width:980px){.sync-topbar{gap:12px!important}.overview-title-copy{min-width:0!important}.overview-search{width:min(300px,38vw)!important}.account-back{min-width:46px!important;font-size:0!important}.account-back span{font-size:18px!important}.group-summary-grid{grid-template-columns:1fr auto!important}.filter-box{grid-column:2!important;min-width:200px!important}}
    @media(max-width:700px){.sync-topbar{height:auto!important;min-height:126px!important;display:grid!important;grid-template-columns:1fr auto!important;padding:14px 16px!important}.overview-search{grid-column:1/-1!important;grid-row:2!important;width:100%!important}.account-back{grid-column:2!important;grid-row:1!important}.group-summary-grid{grid-template-columns:1fr!important}.filter-box{grid-column:1!important;justify-self:stretch!important;min-width:0!important}}
    /* Group invitation request cards based on the supplied reference. */
    .group-invite-phone{width:auto!important;max-width:1040px!important;margin:32px 45px 46px!important;padding:0!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important}.invite-phone-top,.invite-tabs{display:none!important}.invite-section-head{display:flex!important;align-items:flex-end!important;justify-content:space-between!important;gap:18px!important;margin:0 0 20px!important}.invite-section-head h2{margin:0!important;color:#07111f!important;font-size:25px!important;font-weight:900!important}.invite-section-head p{margin:5px 0 0!important;color:#5d6b82!important;font-size:14px!important}.invite-section-head>span{border-radius:999px!important;background:#e8efff!important;color:#075ec8!important;padding:7px 13px!important;font-size:12px!important;font-weight:900!important;white-space:nowrap!important}
    .phone-request-list{display:grid!important;gap:16px!important}.phone-request-card{display:grid!important;grid-template-columns:54px minmax(0,1fr)!important;gap:16px!important;min-height:130px!important;padding:22px 24px!important;border:1px solid #cbd3df!important;border-radius:10px!important;background:#fff!important;box-shadow:none!important}.phone-request-avatar{position:relative!important;width:48px!important;height:48px!important;border-radius:50%!important;color:#fff!important;display:grid!important;place-items:center!important;font-size:15px!important;font-weight:900!important;box-shadow:0 0 0 3px #fff!important}.phone-request-avatar i{position:absolute!important;right:-1px!important;bottom:0!important;width:11px!important;height:11px!important;border:2px solid #fff!important;border-radius:50%!important;background:#20b66b!important}
    .phone-request-main{min-width:0!important;display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;align-items:center!important;gap:20px!important}.phone-request-copy{min-width:0!important}.phone-request-copy h3{margin:0!important;color:#07111f!important;font-size:18px!important;font-weight:900!important}.phone-request-copy small{display:block!important;margin:2px 0 10px!important;color:#075ec8!important;text-transform:uppercase!important;font-size:10px!important;font-weight:900!important;letter-spacing:.04em!important}.phone-request-copy p{position:relative!important;margin:0!important;min-height:48px!important;border-radius:7px!important;background:#edf2ff!important;color:#31405a!important;padding:11px 16px 11px 38px!important;font-size:13px!important;font-style:italic!important;line-height:1.45!important}.phone-request-copy p>span{position:absolute!important;left:15px!important;top:9px!important;color:#536177!important;font-size:19px!important;font-style:normal!important}
    .phone-request-actions{display:flex!important;align-items:center!important;gap:9px!important}.phone-request-actions button{min-width:94px!important;height:38px!important;border-radius:7px!important;padding:0 15px!important;font-size:12px!important;font-weight:900!important;cursor:pointer!important}.phone-request-actions button:disabled{cursor:not-allowed!important;opacity:.62!important}.delete-request{order:1!important;border:1px solid #c5ceda!important;background:#fff!important;color:#172033!important}.confirm-request{order:2!important;border:1px solid #2563eb!important;background:#2563eb!important;color:#fff!important}.phone-empty-state{padding:56px 24px!important;border:1px solid #cbd3df!important;border-radius:10px!important;background:#fff!important;text-align:center!important}.phone-empty-state h3{margin:0 0 7px!important}.phone-empty-state p{margin:0!important;color:#5d6b82!important}.view-more-invites{display:flex!important;align-items:center!important;justify-content:center!important;gap:8px!important;margin:20px auto 0!important;border:0!important;background:transparent!important;color:#536177!important;font-size:12px!important;cursor:pointer!important}.joined-invites{display:none!important}
    @media(max-width:850px){.phone-request-main{grid-template-columns:1fr!important}.phone-request-actions{justify-content:flex-end!important}}
    @media(max-width:600px){.group-invite-phone{margin:22px 14px 34px!important}.invite-section-head{align-items:flex-start!important}.phone-request-card{grid-template-columns:42px minmax(0,1fr)!important;padding:18px 14px!important;gap:12px!important}.phone-request-avatar{width:40px!important;height:40px!important;font-size:12px!important}.phone-request-actions{display:grid!important;grid-template-columns:1fr 1fr!important}.phone-request-actions button{width:100%!important;min-width:0!important}.phone-request-copy p{padding-left:32px!important}}
    /* Fixed collapsible group navigation. */
    .sync-shell{position:relative!important}.sync-shell.sidebar-collapsed{grid-template-columns:72px minmax(0,1fr)!important}.sync-sidebar{position:sticky!important;top:0!important;height:100%!important;z-index:30!important;transition:width .22s ease,padding .22s ease,transform .22s ease!important}.hub-brand{position:relative!important;display:grid!important;grid-template-columns:minmax(0,1fr) 40px!important;align-items:center!important;gap:12px!important;width:100%!important}.sidebar-collapse-button{width:40px!important;height:40px!important;min-width:40px!important;min-height:40px!important;border:1px solid #fff!important;border-radius:9px!important;background:#fff!important;color:#061f57!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;padding:0 0 3px!important;line-height:1!important;font-size:25px!important;font-weight:900!important;cursor:pointer!important;box-shadow:0 5px 14px rgba(0,0,0,.16)!important}.sidebar-collapse-button:hover{background:#eef4ff!important;color:#075ec8!important}
    .sidebar-open-button{position:absolute!important;left:36px!important;top:18px!important;transform:translateX(-50%)!important;z-index:35!important;width:42px!important;height:42px!important;min-width:42px!important;min-height:42px!important;border:1px solid #fff!important;border-radius:9px!important;background:#fff!important;color:#061f57!important;box-shadow:0 6px 18px rgba(15,23,42,.24)!important;display:none!important;align-items:center!important;justify-content:center!important;padding:0!important;line-height:1!important;font-size:20px!important;cursor:pointer!important}.sidebar-open-button span{display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;height:100%!important;color:inherit!important;line-height:1!important;transform:none!important}.sidebar-open-button:hover{background:#eef4ff!important;color:#075ec8!important}.sidebar-collapsed .sidebar-open-button{display:flex!important}.sync-sidebar.collapsed{padding:18px 10px!important;overflow:hidden!important}.sync-sidebar.collapsed .hub-brand,.sync-sidebar.collapsed .side-nav,.sync-sidebar.collapsed .side-footer{visibility:hidden!important;pointer-events:none!important}.sync-sidebar.collapsed .clean-side-nav{visibility:visible!important;pointer-events:auto!important;margin-top:64px!important;display:grid!important;justify-items:center!important;gap:12px!important}.sync-sidebar.collapsed .clean-side-nav button,.sync-sidebar.collapsed .clean-side-nav .side-link{width:48px!important;min-width:48px!important;height:48px!important;min-height:48px!important;margin:0 auto!important;padding:0!important;border-radius:10px!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:0!important;font-size:0!important;overflow:visible!important;color:#fff!important}.sync-sidebar.collapsed .clean-side-nav button>span:first-child,.sync-sidebar.collapsed .clean-side-nav .side-link>span:first-child{width:48px!important;height:48px!important;display:flex!important;align-items:center!important;justify-content:center!important;font-size:19px!important;line-height:1!important;color:#fff!important;opacity:1!important;filter:drop-shadow(0 0 3px rgba(255,255,255,.24))!important}.rail-nav-icon svg{width:23px!important;height:23px!important;display:block!important;fill:none!important;stroke:currentColor!important;stroke-width:2!important;stroke-linecap:round!important;stroke-linejoin:round!important;color:#fff!important}.sync-sidebar.collapsed .clean-side-nav button:hover,.sync-sidebar.collapsed .clean-side-nav .side-link:hover,.sync-sidebar.collapsed .clean-side-nav button.active{background:#315597!important}.sync-sidebar.collapsed .invite-count-badge{display:none!important}.sync-sidebar.collapsed+.sidebar-open-button{display:flex!important}
    @media(max-width:700px){.sync-shell,.sync-shell.sidebar-collapsed{grid-template-columns:1fr!important}.sync-sidebar,.sync-sidebar.collapsed{display:flex!important;position:fixed!important;left:0!important;top:0!important;width:min(82vw,310px)!important;height:100vh!important;padding:26px 22px!important;transform:translateX(-105%)!important;visibility:visible!important;overflow:auto!important}.sync-sidebar.open{transform:translateX(0)!important}.sync-sidebar.collapsed .hub-brand,.sync-sidebar.collapsed .clean-side-nav{visibility:visible!important;pointer-events:auto!important}.sidebar-open-button,.sidebar-collapsed .sidebar-open-button{display:grid!important;position:fixed!important;top:calc(8.5rem + 12px)!important}.sidebar-backdrop{display:block!important;position:fixed!important;inset:0!important;z-index:29!important;border:0!important;background:rgba(15,23,42,.44)!important}.sidebar-close{display:grid!important;position:absolute!important;right:10px!important;top:10px!important;width:32px!important;height:32px!important;border:0!important;border-radius:7px!important;background:rgba(255,255,255,.12)!important;color:#fff!important;place-items:center!important;cursor:pointer!important}.sidebar-collapse-button{display:none!important}.hub-brand{margin-top:18px!important}}
    .overview-create-btn{min-width:172px!important;height:46px!important;border:0!important;border-radius:8px!important;background:#075ec8!important;color:#fff!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:9px!important;padding:0 16px!important;font-size:13px!important;font-weight:900!important;box-shadow:0 3px 8px rgba(7,94,200,.22)!important;cursor:pointer!important}.overview-create-btn span{font-size:18px!important;color:inherit!important}
    @media(max-width:850px){.overview-create-btn{min-width:48px!important;width:48px!important;font-size:0!important;padding:0!important}.overview-create-btn span{font-size:20px!important}}
    @media(max-width:700px){.sync-sidebar.collapsed .clean-side-nav{margin-top:0!important;gap:8px!important}.sync-sidebar.collapsed .clean-side-nav button,.sync-sidebar.collapsed .clean-side-nav .side-link{width:100%!important;min-width:0!important;height:auto!important;min-height:58px!important;margin:0!important;padding:0 18px!important;justify-content:flex-start!important;gap:14px!important;font-size:15px!important}.sync-sidebar.collapsed .clean-side-nav button>span:first-child,.sync-sidebar.collapsed .clean-side-nav .side-link>span:first-child{width:22px!important;height:auto!important;display:inline-block!important;font-size:16px!important}.sync-sidebar.collapsed .invite-count-badge{display:inline-flex!important}.sync-sidebar.collapsed .hub-brand{visibility:visible!important;pointer-events:auto!important}}
    /* Shared button-first breadcrumb row for every group workspace view. */
    .sync-shell,.sync-shell.sidebar-collapsed{grid-template-rows:54px minmax(0,1fr)!important}.group-workspace-breadcrumb{grid-column:1/-1!important;grid-row:1!important;height:54px!important;min-width:0!important;padding:0 22px!important;border-bottom:1px solid #d4dce9!important;background:#fff!important;display:flex!important;align-items:center!important;gap:9px!important;color:#172033!important;font-size:16px!important;z-index:41!important}.group-workspace-breadcrumb a{color:#172033!important;text-decoration:none!important}.group-workspace-breadcrumb a:hover{text-decoration:underline!important}.group-workspace-breadcrumb>strong{color:#e60000!important;font-weight:500!important}.breadcrumb-sidebar-toggle{position:static!important;width:38px!important;height:38px!important;min-width:38px!important;border:1px solid #c7d0df!important;border-radius:8px!important;background:#fff!important;color:#061f57!important;box-shadow:0 3px 10px rgba(15,23,42,.10)!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:0!important;margin-right:10px!important;cursor:pointer!important}.breadcrumb-sidebar-toggle span{font-size:21px!important;font-weight:900!important;line-height:1!important}.sync-sidebar,.sync-main{grid-row:2!important}.sidebar-collapse-button,.sidebar-open-button{display:none!important}.sync-main{grid-template-rows:min-content min-content min-content minmax(0,1fr)!important}.clean-title-row{grid-row:1!important}.clean-actions{grid-row:2!important}.group-summary-grid,.group-invite-phone{grid-row:3!important}.groups-grid{grid-row:4!important}
    @media(max-width:700px){.group-workspace-breadcrumb{padding:0 14px!important}.sidebar-open-button,.sidebar-collapsed .sidebar-open-button{display:none!important}.sync-sidebar,.sync-sidebar.collapsed{top:54px!important;height:calc(100vh - 54px)!important}.sync-main{grid-row:2!important}}
    /* Professional office workspace finish. */
    :host{--office-navy:#12325b;--office-blue:#2563a8;--office-bg:#f4f6f8;--office-line:#d9e0e8;--office-text:#172033;--office-muted:#5f6f82}
    .sync-main{background:var(--office-bg)!important}.sync-sidebar{background:var(--office-navy)!important;border-color:#0d2749!important}.hub-brand strong,.hub-brand small{color:#fff!important}.hub-brand small{opacity:.72!important}.clean-side-nav button,.clean-side-nav .side-link{color:#dbe7f5!important}.clean-side-nav button:hover,.clean-side-nav .side-link:hover,.clean-side-nav button.active{background:#244a78!important}
    .group-workspace-breadcrumb{border-color:var(--office-line)!important;box-shadow:0 1px 2px rgba(15,23,42,.04)!important}.group-workspace-breadcrumb>strong{color:var(--office-blue)!important;font-weight:700!important}
    .sync-topbar{background:#fff!important;border-color:var(--office-line)!important}.sync-topbar h1{color:var(--office-text)!important}.sync-topbar p{color:var(--office-muted)!important}.overview-search,.filter-box{border-color:#cbd5e1!important;background:#fff!important}
    .group-summary-grid{margin-top:28px!important;margin-bottom:24px!important}.group-summary-card,.group-card-link{border-color:var(--office-line)!important;border-radius:8px!important;box-shadow:0 2px 8px rgba(15,23,42,.05)!important}.group-summary-card{min-height:124px!important;padding:22px!important}.group-summary-card strong{font-size:36px!important}.groups-grid{gap:20px!important}.group-card-link{min-height:210px!important;padding:22px!important;transition:border-color .18s ease,box-shadow .18s ease,transform .18s ease!important}.group-card-link:hover{border-color:#9db5d1!important;box-shadow:0 8px 20px rgba(15,23,42,.09)!important;transform:translateY(-2px)!important}.group-card-link h3{font-size:20px!important}.group-card-link .group-card-photo,.group-card-link .group-icon{border-radius:10px!important}
    button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid rgba(37,99,168,.24)!important;outline-offset:2px!important}
    /* Keep the signed-in group/user title on the same row in every group view. */
    .hub-brand{display:flex!important;grid-template-columns:none!important;width:100%!important;min-width:0!important;min-height:48px!important;align-items:center!important;margin:7px 0 46px!important}
    .hub-brand strong{min-width:0!important;max-width:100%!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;line-height:1.2!important}
    /* Keep the white breadcrumb control contained above the navy rail. */
    .group-workspace-breadcrumb{overflow:hidden!important}.breadcrumb-sidebar-toggle{box-sizing:border-box!important;box-shadow:none!important}
    .sync-sidebar.collapsed .rail-nav-icon,.sync-sidebar.collapsed .rail-nav-icon svg{color:#fff!important;stroke:#fff!important;opacity:1!important}
    /* The breadcrumb owns the menu control; suppress the obsolete duplicate beneath it. */
    .sync-shell .sidebar-open-button,.sync-shell.sidebar-collapsed .sidebar-open-button,.sync-sidebar.collapsed + .sidebar-open-button{display:none!important}
    /* Create Group stays inside Group Overview as an office-style modal. */
    .create-modal-backdrop{position:fixed!important;inset:0!important;z-index:1000!important;display:grid!important;place-items:center!important;padding:24px!important;background:rgba(15,23,42,.56)!important;backdrop-filter:blur(2px)!important}
    .create-modal{width:min(960px,100%)!important;max-height:min(86vh,820px)!important;display:grid!important;grid-template-rows:auto minmax(0,1fr)!important;border:1px solid #cbd5e1!important;border-radius:10px!important;background:#fff!important;box-shadow:0 24px 70px rgba(15,23,42,.28)!important;overflow:hidden!important}
    .create-modal-head{display:flex!important;align-items:flex-start!important;justify-content:space-between!important;gap:20px!important;padding:22px 26px!important;border-bottom:1px solid var(--office-line)!important;background:#fff!important}.create-modal-head h2{margin:0!important;color:var(--office-text)!important;font-size:24px!important;font-weight:800!important}.create-modal-head p{margin:5px 0 0!important;color:var(--office-muted)!important;font-size:14px!important}.create-modal-close{width:38px!important;height:38px!important;min-width:38px!important;border:1px solid #cbd5e1!important;border-radius:7px!important;background:#fff!important;color:#334155!important;font-size:25px!important;line-height:1!important;cursor:pointer!important}.create-modal-close:hover{background:#f1f5f9!important;color:#0f172a!important}
    .create-modal .create-panel{grid-column:auto!important;width:100%!important;min-width:0!important;margin:0!important;padding:24px 26px 26px!important;display:grid!important;grid-template-columns:minmax(0,1fr) 280px!important;gap:24px!important;background:#f7f9fb!important;overflow-y:auto!important}.create-modal .create-main{min-width:0!important;display:grid!important;align-content:start!important;gap:20px!important}.create-modal .create-title{display:flex!important;align-items:center!important;gap:14px!important}.create-modal .create-title h3,.create-modal .create-side h3,.create-modal .member-head h4,.create-modal .admin-list h4{margin:0!important}.create-modal .create-title p,.create-modal .member-head p,.create-modal .create-side p{margin:4px 0 0!important;color:var(--office-muted)!important}.create-modal .group-photo,.create-modal .preview-icon{width:58px!important;height:58px!important;min-width:58px!important;border:0!important;border-radius:10px!important;color:#fff!important;display:grid!important;place-items:center!important;font-weight:800!important;overflow:hidden!important;cursor:pointer!important}.create-modal .group-photo img,.create-modal .preview-icon img{width:100%!important;height:100%!important;object-fit:cover!important}.create-modal .photo-remove{margin-top:6px!important;border:0!important;background:transparent!important;color:#b42318!important;padding:0!important;cursor:pointer!important}
    .create-modal .form-grid{display:grid!important;grid-template-columns:minmax(0,1fr) 210px!important;gap:16px!important;padding:20px!important;border:1px solid var(--office-line)!important;border-radius:8px!important;background:#fff!important}.create-modal .form-grid label{display:grid!important;gap:7px!important;color:#344256!important;font-size:14px!important;font-weight:700!important}.create-modal .form-grid label.wide{grid-column:1/-1!important}.create-modal .form-grid input,.create-modal .form-grid select,.create-modal .form-grid textarea,.create-modal .member-search-input{width:100%!important;border:1px solid #bfc9d6!important;border-radius:6px!important;background:#fff!important;padding:11px 12px!important;color:var(--office-text)!important;font-size:14px!important;outline:0!important;box-sizing:border-box!important}.create-modal .form-grid textarea{resize:vertical!important}.create-modal .form-grid input:focus,.create-modal .form-grid select:focus,.create-modal .form-grid textarea:focus,.create-modal .member-search-input:focus{border-color:var(--office-blue)!important;box-shadow:0 0 0 3px rgba(37,99,168,.13)!important}
    .create-modal .member-zone{display:grid!important;gap:12px!important;padding:20px!important;border:1px solid var(--office-line)!important;border-radius:8px!important;background:#fff!important}.create-modal .member-head{display:flex!important;justify-content:space-between!important;gap:16px!important}.create-modal .member-head>span,.create-modal .role-pill{height:max-content!important;border-radius:999px!important;background:#e9f2fb!important;color:var(--office-blue)!important;padding:5px 9px!important;font-size:12px!important;font-weight:800!important;white-space:nowrap!important}.create-modal .member-list{max-height:180px!important;display:grid!important;gap:7px!important;overflow:auto!important}.create-modal .member-row{display:grid!important;grid-template-columns:auto 34px minmax(0,1fr) auto!important;align-items:center!important;gap:9px!important;padding:8px!important;border:1px solid var(--office-line)!important;border-radius:7px!important;background:#fff!important}.create-modal .member-row.selected{border-color:#8eb1d5!important;background:#f1f6fb!important}.create-modal .member-avatar{width:34px!important;height:34px!important;border-radius:50%!important;background:#dce8f5!important;color:#173754!important;display:grid!important;place-items:center!important;font-size:11px!important;font-weight:800!important}.create-modal .member-copy strong,.create-modal .member-copy small{display:block!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}.create-modal .member-copy small,.create-modal .empty-copy{color:var(--office-muted)!important;font-size:12px!important}
    .create-modal .create-side{min-width:0!important;display:grid!important;align-content:start!important;gap:14px!important;padding:20px!important;border:1px solid var(--office-line)!important;border-radius:8px!important;background:#fff!important;text-align:left!important}.create-modal .preview-icon{margin:0!important}.create-modal .preview-pills{display:flex!important;flex-wrap:wrap!important;gap:7px!important}.create-modal .preview-pills span{border-radius:999px!important;background:#edf3f9!important;color:#40536b!important;padding:5px 9px!important;font-size:12px!important}.create-modal .settings-list,.create-modal .admin-list{display:grid!important;gap:9px!important;padding-top:12px!important;border-top:1px solid var(--office-line)!important}.create-modal .settings-list label,.create-modal .admin-list label{display:flex!important;align-items:center!important;gap:8px!important;color:#344256!important;font-size:13px!important}.create-modal .save-btn,.create-modal .cancel-btn{min-height:42px!important;border-radius:6px!important;font-size:14px!important;font-weight:800!important;cursor:pointer!important}.create-modal .save-btn{border:0!important;background:var(--office-blue)!important;color:#fff!important}.create-modal .save-btn:disabled{background:#94a3b8!important;cursor:not-allowed!important}.create-modal .cancel-btn{border:1px solid #bfc9d6!important;background:#fff!important;color:#344256!important}
    @media(max-width:760px){.create-modal-backdrop{padding:10px!important}.create-modal{max-height:94vh!important}.create-modal .create-panel{grid-template-columns:1fr!important;padding:18px!important}.create-modal .form-grid{grid-template-columns:1fr!important}.create-modal .form-grid label.wide{grid-column:auto!important}.create-modal-head{padding:18px!important}}
    /* Account switching sits immediately below the total-groups summary. */
    .switch-group-section{grid-row:4!important;margin:0 45px 30px!important;padding:24px!important;border:1px solid var(--office-line)!important;border-radius:8px!important;background:#fff!important;box-shadow:0 2px 8px rgba(15,23,42,.05)!important}.switch-group-heading{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:18px!important;margin-bottom:18px!important}.switch-group-heading h2{margin:0!important;color:var(--office-text)!important;font-size:21px!important;font-weight:800!important}.switch-group-heading p{margin:5px 0 0!important;color:var(--office-muted)!important;font-size:13px!important}.switch-group-heading>span{border-radius:999px!important;background:#edf3f9!important;color:#40536b!important;padding:6px 10px!important;font-size:12px!important;font-weight:800!important;white-space:nowrap!important}.account-switch-list{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px!important}.account-switch-card{min-width:0!important;min-height:76px!important;display:grid!important;grid-template-columns:48px minmax(0,1fr) auto!important;align-items:center!important;gap:13px!important;padding:13px 15px!important;border:1px solid #cbd5e1!important;border-radius:8px!important;background:#fff!important;color:var(--office-text)!important;text-align:left!important;cursor:pointer!important;transition:border-color .18s ease,background .18s ease,box-shadow .18s ease!important}.account-switch-card:hover{border-color:#7da2c8!important;background:#f7fbff!important}.account-switch-card.selected{border-color:var(--office-blue)!important;background:#f1f6fb!important;box-shadow:0 0 0 2px rgba(37,99,168,.10)!important}.account-switch-avatar{width:48px!important;height:48px!important;display:grid!important;place-items:center!important;border-radius:10px!important;background:#29477e;color:#fff!important;font-size:14px!important;font-weight:900!important;overflow:hidden!important}.account-switch-avatar.user-avatar{border-radius:50%!important;background:#dce8f5!important;color:#173754!important}.account-switch-avatar img{width:100%!important;height:100%!important;object-fit:cover!important}.account-switch-copy{min-width:0!important}.account-switch-copy strong,.account-switch-copy small{display:block!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}.account-switch-copy strong{font-size:15px!important}.account-switch-copy small{margin-top:5px!important;color:var(--office-muted)!important;font-size:12px!important}.current-account-badge,.switch-account-action{border-radius:999px!important;padding:5px 9px!important;font-size:11px!important;font-weight:800!important;white-space:nowrap!important}.current-account-badge{background:#dff5e8!important;color:#157347!important}.switch-account-action{color:var(--office-blue)!important}.groups-grid{grid-row:5!important}
    @media(max-width:850px){.account-switch-list{grid-template-columns:1fr!important}}
    @media(max-width:700px){.switch-group-section{margin:0 18px 24px!important;padding:18px!important}.switch-group-heading{align-items:flex-start!important}.account-switch-card{grid-template-columns:42px minmax(0,1fr) auto!important;padding:11px!important}.account-switch-avatar{width:42px!important;height:42px!important}.switch-account-action{display:none!important}}
    /* Natural-height rows keep the overview sections ordered and separated. */
    .sync-main{grid-template-rows:104px auto auto auto auto!important}
    .group-summary-grid{grid-row:2!important;margin-bottom:24px!important}
    .switch-group-section{grid-row:3!important;margin-bottom:30px!important}
    .groups-section-title{grid-row:4!important;display:flex!important;align-items:center!important;gap:12px!important;margin:0 45px 18px!important;color:var(--office-text)!important;font-size:22px!important;font-weight:800!important}
    .groups-section-title:after{content:""!important;flex:1!important;height:1px!important;background:var(--office-line)!important}
    .groups-section-heading{grid-row:4!important;display:flex!important;align-items:center!important;gap:16px!important;margin:0 45px 18px!important}
    .groups-section-heading .groups-section-title{flex:1!important;margin:0!important}
    .groups-section-heading .filter-box{grid-column:auto!important;justify-self:auto!important;flex:0 0 auto!important;margin:0!important}
    .groups-grid{grid-row:5!important;align-items:stretch!important}.group-card-link{height:100%!important;box-sizing:border-box!important}
    @media(max-width:700px){.sync-main{grid-template-rows:auto auto auto auto auto!important}.groups-section-heading{order:5!important;grid-row:auto!important;margin:28px 18px 18px!important;gap:8px!important}.groups-section-heading .groups-section-title{margin:0!important;font-size:19px!important}.groups-section-heading .filter-box{margin-left:auto!important}}
    /* Supplied mobile Group Overview reference. */
    .mobile-group-nav,.mobile-card-actions{display:none!important}
    @media(max-width:700px){
      :host{--mobile-navy:#063e8f;--mobile-bg:#f3f8fe;--mobile-line:#bcc9da;background:var(--mobile-bg)!important}
      .sync-shell,.sync-shell.sidebar-collapsed{display:block!important;height:auto!important;min-height:100%!important;background:var(--mobile-bg)!important}
      .group-workspace-breadcrumb{position:relative!important;height:59px!important;padding:0 30px!important;background:#edf6ff!important;border-bottom:1px solid #c9d5e2!important;color:var(--mobile-navy)!important;font-size:15px!important;gap:0!important}
      .group-workspace-breadcrumb:before{content:'←   Back';font-size:15px!important;font-weight:500!important}
      .group-workspace-breadcrumb>*{display:none!important}
      .sync-main{display:flex!important;flex-direction:column!important;min-height:calc(100vh - 137px)!important;height:auto!important;overflow:visible!important;padding-bottom:128px!important;background:var(--mobile-bg)!important}
      .sync-topbar,.clean-title-row{display:none!important}
      .overview-head{display:block!important;order:1!important;padding:29px 18px 0!important}
      .overview-head .breadcrumb{display:flex!important;align-items:center!important;gap:8px!important;margin:0 0 8px!important;color:#263447!important;font-size:12px!important}
      .overview-head .breadcrumb a{color:#263447!important;text-decoration:none!important}
      .overview-head h2{margin:0!important;color:var(--mobile-navy)!important;font-size:25px!important;line-height:1.15!important;font-weight:500!important}
      .overview-head>div>p:last-child{display:none!important}
      .overview-head>.create-btn{display:none!important}
      .group-summary-grid{display:block!important;order:2!important;margin:29px 18px 0!important}
      .group-summary-card{min-height:109px!important;height:109px!important;padding:24px 22px!important;border:1px solid var(--mobile-line)!important;border-radius:9px!important;box-shadow:0 3px 12px rgba(55,79,110,.07)!important;background:#fff!important;gap:13px!important}
      .group-summary-card small{color:#182337!important;font-size:12px!important;letter-spacing:.04em!important;font-weight:500!important}
      .group-summary-card strong{color:var(--mobile-navy)!important;font-size:28px!important;font-weight:500!important}
      .clean-actions{display:flex!important;flex-direction:column!important;order:3!important;gap:17px!important;margin:26px 18px 0!important}
      .clean-actions .group-search{display:flex!important;width:100%!important;height:51px!important;min-height:51px!important;box-sizing:border-box!important;border:1px solid var(--mobile-line)!important;border-radius:8px!important;background:#edf6ff!important;padding:0 14px!important;gap:10px!important;color:#667489!important}
      .clean-actions .group-search span{font-size:21px!important}
      .clean-actions .group-search input{width:100%!important;height:100%!important;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important;color:#334155!important;font-size:15px!important}
      .clean-actions .create-btn{display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;height:53px!important;min-height:53px!important;border:1px solid #002f77!important;border-radius:8px!important;background:var(--mobile-navy)!important;box-shadow:none!important;font-size:17px!important;font-weight:500!important;gap:12px!important}
      .clean-actions .create-btn span{font-size:25px!important;line-height:1!important}
      .switch-group-section{display:block!important;order:4!important;margin:27px 18px 0!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}
      .switch-group-heading{margin:0 0 16px!important;align-items:center!important}
      .switch-group-heading h2{font-size:19px!important;color:#080d16!important;font-weight:500!important}
      .switch-group-heading p{display:none!important}
      .switch-group-heading>span{padding:7px 14px!important;background:#e8f2fc!important;color:#303b4b!important;font-size:12px!important;font-weight:400!important}
      .account-switch-list{display:grid!important;grid-template-columns:1fr!important;gap:14px!important}
      .account-switch-card{min-height:82px!important;box-sizing:border-box!important;padding:12px 18px!important;border:1px solid var(--mobile-line)!important;border-radius:8px!important;background:#fff!important;box-shadow:none!important}
      .account-switch-card.selected{border:2px solid var(--mobile-navy)!important;background:#fff!important;box-shadow:none!important}
      .account-switch-avatar{width:45px!important;height:45px!important;border-radius:50%!important;background:#e7eef7!important;color:var(--mobile-navy)!important}
      .account-switch-card:not(.selected) .account-switch-avatar{border-radius:6px!important}
      .account-switch-copy strong{font-size:16px!important;font-weight:600!important;color:#070b12!important}
      .account-switch-copy small{margin-top:4px!important;font-size:12px!important;color:#293444!important}
      .current-account-badge{background:#b7cdfc!important;color:#38527e!important;font-weight:400!important}
      .groups-section-title{display:flex!important;order:5!important;margin:28px 18px 18px!important;color:#080d16!important;font-size:19px!important;font-weight:500!important}
      .groups-section-title:after{display:none!important}
      .filter-box{display:flex!important;align-items:center!important;justify-content:center!important;gap:5px!important;margin-left:auto!important;width:auto!important;min-width:0!important;height:31px!important;padding:0 13px!important;border:0!important;border-radius:999px!important;background:#e8f2fc!important;font-size:12px!important;font-weight:400!important}
      .filter-box select{display:none!important}
      .groups-grid{display:grid!important;order:6!important;grid-template-columns:1fr!important;gap:17px!important;padding:0 18px 24px!important}
      .group-card-link{min-height:244px!important;height:auto!important;padding:22px!important;border:1px solid var(--mobile-line)!important;border-radius:8px!important;box-shadow:0 3px 12px rgba(55,79,110,.07)!important;background:#fff!important}
      .group-card-link .card-top{margin-bottom:18px!important}
      .group-card-link .group-card-photo,.group-card-link .group-icon{width:62px!important;height:62px!important;border-radius:12px!important}
      .group-card-link .activity-pill{padding:7px 14px!important;background:#edf6ff!important;color:#405b83!important;font-weight:400!important}
      .group-card-link h3{margin:0 0 9px!important;font-size:19px!important;font-weight:500!important}
      .group-card-link .member-line{display:flex!important;margin:0!important;padding:0!important;justify-content:flex-start!important;gap:18px!important;color:#1e2a3b!important;font-size:12px!important;font-weight:400!important}
      .mobile-card-actions{display:grid!important;grid-template-columns:1fr 1fr!important;gap:9px!important;margin-top:auto!important;padding-top:28px!important}
      .mobile-card-actions button{height:38px!important;border:1px solid var(--mobile-navy)!important;border-radius:8px!important;background:#fff!important;color:var(--mobile-navy)!important;font-size:12px!important;cursor:pointer!important}
      .mobile-card-actions button:last-child{background:var(--mobile-navy)!important;color:#fff!important}
      .mobile-group-nav{position:fixed!important;z-index:20!important;left:0!important;right:0!important;bottom:59px!important;height:61px!important;display:grid!important;grid-template-columns:repeat(3,1fr)!important;border-top:1px solid #bdc9d9!important;background:#edf6ff!important}
      .mobile-group-nav button{position:relative!important;display:grid!important;place-items:center!important;align-content:center!important;gap:3px!important;border:0!important;background:transparent!important;color:#182337!important;font-size:10px!important;font-weight:400!important;cursor:pointer!important}
      .mobile-group-nav button span{font-size:25px!important;line-height:22px!important;color:#111b2b!important}
      .mobile-group-nav button.active,.mobile-group-nav button.active span{color:var(--mobile-navy)!important}
      .mobile-group-nav i{position:absolute!important;top:8px!important;right:calc(50% - 20px)!important;width:14px!important;height:14px!important;display:grid!important;place-items:center!important;border-radius:50%!important;background:var(--mobile-navy)!important;color:#fff!important;font-size:9px!important;font-style:normal!important}
    }
    @media(max-width:700px){
      .sync-shell,.sync-shell.sidebar-collapsed{display:block!important;min-height:100%!important;background:#fff!important}
      .group-workspace-breadcrumb{display:none!important}
      .sync-main{min-height:calc(100vh - 78px)!important;padding-bottom:128px!important;background:#fff!important}
      .overview-head{padding-top:27px!important}
    }
    /* Top-navigation entry uses a full-width page without account workspace chrome. */
    .sync-shell.header-entry,.sync-shell.header-entry.sidebar-collapsed{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important}
    .sync-shell.header-entry .group-workspace-breadcrumb,.sync-shell.header-entry .sync-sidebar,.sync-shell.header-entry .sidebar-backdrop,.sync-shell.header-entry .sidebar-open-button{display:none!important}
    .sync-shell.header-entry .sync-main{grid-column:1!important;grid-row:1!important}
    /* Final mobile tightening: keep overview content directly below the app header. */
    @media(max-width:700px){
      :host{display:block!important;height:auto!important;min-height:0!important;margin:0!important;padding:0!important;transform:none!important}
      .sync-shell.header-entry,.sync-shell.header-entry.sidebar-collapsed{display:block!important;width:100%!important;height:auto!important;min-height:0!important;margin:0!important;padding:0!important;overflow:visible!important;transform:none!important}
      .sync-shell.header-entry .sync-main{display:flex!important;position:static!important;grid-column:auto!important;grid-row:auto!important;width:100%!important;height:auto!important;min-height:0!important;margin:0!important;padding:0 0 24px!important;overflow:visible!important;transform:none!important;align-content:flex-start!important;justify-content:flex-start!important}
      .sync-shell.header-entry .overview-head{display:block!important;position:static!important;width:auto!important;margin:0!important;padding:18px 18px 0!important;transform:none!important}
      .sync-shell.header-entry .group-summary-grid{margin:24px 18px 0!important}
      .sync-shell.header-entry .clean-actions{margin:18px 18px 0!important}
    }
    /* Mobile Group Invites reference layout. */
    .invite-reference-page{display:none}.mobile-group-tabs{display:none}
    @media(max-width:700px){
      .sync-shell .mobile-group-nav{display:none!important}
      .sync-shell.invite-view .group-invite-phone{display:none!important}
      .sync-shell.invite-view .sync-main{padding-bottom:28px!important;background:#f7f8ff!important}
      .sync-shell.invite-view .invite-reference-page{display:block!important;order:1!important;padding:25px 23px 28px!important;color:#07152f!important}
      .sync-shell.invite-view .overview-head,.sync-shell.invite-view .clean-actions,.sync-shell.invite-view .group-summary-grid,.sync-shell.invite-view .switch-group-section,.sync-shell.invite-view .groups-section-heading,.sync-shell.invite-view .groups-grid,.sync-shell.invite-view .activity-section,.sync-shell.invite-view .invites-panel,.sync-shell.invite-view .status{display:none!important}
      .invite-reference-breadcrumb{display:flex!important;align-items:center!important;gap:14px!important;margin:0 0 39px!important;font-size:16px!important;letter-spacing:.02em!important;color:#121b2d!important}
      .invite-reference-breadcrumb a{color:inherit!important;text-decoration:none!important}.invite-reference-breadcrumb span{color:#697386!important;font-size:23px!important;font-weight:300!important}.invite-reference-breadcrumb strong{font-weight:700!important}
      .mobile-group-tabs{display:flex!important;align-items:center!important;gap:0!important;margin:0 0 24px!important;border-bottom:1px solid #c8d2e1!important}.mobile-group-tabs button{flex:1!important;min-height:40px!important;border:0!important;border-bottom:3px solid transparent!important;background:transparent!important;color:#59677e!important;font-size:14px!important;font-weight:600!important;cursor:pointer!important}.mobile-group-tabs button.active{border-bottom-color:#c90013!important;color:#c90013!important}.overview-head .mobile-group-tabs{margin-top:20px!important}.invite-reference-breadcrumb + .mobile-group-tabs{margin-top:-18px!important;margin-bottom:30px!important}
      .invite-reference-heading h2{margin:0!important;font-size:31px!important;line-height:1.1!important;font-weight:700!important;letter-spacing:-.03em!important}.invite-reference-heading p{margin:13px 0 0!important;color:#3e4655!important;font-size:20px!important;line-height:1.35!important}
      .invite-reference-section-head{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;margin:38px 0 22px!important}.invite-reference-section-head h3{margin:0!important;font-size:25px!important;line-height:1.15!important;font-weight:700!important;letter-spacing:-.025em!important}.invite-reference-section-head span{flex:0 0 auto!important;border-radius:999px!important;padding:9px 17px!important;background:#dbe8ff!important;color:#7890ba!important;font-size:14px!important;font-weight:700!important;letter-spacing:.03em!important}
      .invite-reference-empty{min-height:405px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;padding:25px 18px!important;border:1px solid #bac3d0!important;border-radius:11px!important;background:#fff!important;box-shadow:0 2px 4px rgba(33,49,79,.08)!important;text-align:center!important}.invite-reference-envelope{width:93px!important;height:93px!important;display:grid!important;place-items:center!important;border-radius:18px!important;background:#edf3ff!important;color:#071c4d!important}.invite-reference-envelope svg{width:42px!important;height:42px!important;fill:none!important;stroke:currentColor!important;stroke-width:1.7!important;stroke-linejoin:round!important;stroke-linecap:round!important}.invite-reference-empty h3{margin:39px 0 10px!important;font-size:26px!important;line-height:1.15!important;font-weight:700!important;letter-spacing:-.02em!important}.invite-reference-empty p{margin:0!important;color:#303743!important;font-size:20px!important;line-height:1.4!important}.discover-groups-button{display:flex!important;align-items:center!important;justify-content:center!important;gap:13px!important;width:252px!important;height:57px!important;margin-top:25px!important;border:1px solid #020f2d!important;border-radius:16px!important;background:#031c4b!important;color:#fff!important;font-size:17px!important;font-weight:600!important;letter-spacing:.02em!important;cursor:pointer!important}.discover-groups-button svg{width:21px!important;height:21px!important;fill:none!important;stroke:currentColor!important;stroke-width:2!important;stroke-linecap:round!important}
      .invite-reference-help{margin-top:34px!important;padding:33px 35px 34px!important;border-radius:11px!important;background:#193662!important;color:#fff!important}.help-title{display:flex!important;align-items:center!important;gap:18px!important}.help-title span{width:28px!important;height:28px!important;display:grid!important;place-items:center!important;border:3px solid #f00012!important;border-radius:50%!important;color:#f00012!important;font-size:19px!important;font-weight:700!important}.help-title h3{margin:0!important;font-size:27px!important;font-weight:700!important}.invite-reference-help p{margin:21px 0 19px!important;color:#91a9d2!important;font-size:20px!important;line-height:1.7!important}.invite-reference-help a{color:#f00012!important;font-size:19px!important;font-weight:600!important;text-decoration:none!important}.invite-reference-help a span{font-size:24px!important;margin-left:5px!important}.invite-reference-list{display:grid!important;gap:12px!important}.invite-reference-request{display:grid!important;grid-template-columns:54px minmax(0,1fr)!important;gap:14px!important;padding:18px!important;border:1px solid #bac3d0!important;border-radius:11px!important;background:#fff!important}.invite-reference-avatar{width:54px!important;height:54px!important;display:grid!important;place-items:center!important;border-radius:14px!important;color:#fff!important;font-weight:700!important}.invite-reference-request strong{font-size:18px!important}.invite-reference-request p{margin:5px 0 0!important;color:#4c5668!important}.invite-reference-actions{grid-column:1/-1!important;display:flex!important;justify-content:flex-end!important;gap:9px!important}.invite-reference-actions button{border:1px solid #031c4b!important;border-radius:8px!important;padding:9px 14px!important;background:#fff!important;color:#031c4b!important;font-weight:600!important}.invite-reference-actions button:last-child{background:#031c4b!important;color:#fff!important}
    }
  `]
})
export class AccountGroupsPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  readonly accountContext = inject(AccountContextService);
  private readonly confirm = inject(ConfirmDialogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationsService);
  private lastInviteRefreshVersion = 0;
  private readonly maxGroupMembers = 30;
  private readonly groupColors = ['#0d9488', '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#0f172a'];
  private readonly cardColors = ['#1555d7', '#7bc8f4', '#0f766e', '#dce6ff', '#bfdbfe', '#99f6e4'];
  readonly loadingCards = [1, 2, 3];

  sidebarOpen = false;
  sidebarCollapsed = false;
  showAccountWorkspace = false;
  allGroupsExpanded = true;
  activeMenu: GroupsMenu = 'groups';
  readonly invitePreviewLimit = 4;
  invitesExpanded = false;
  groups: GroupItem[] = [];
  employees: EmployeeItem[] = [];
  invites: GroupInviteItem[] = [];
  connectionRequests: WorkspaceChatContactRequest[] = [];
  respondingConnectionRequestId = 0;
  hasGroupLicensePlans = false;
  private adminEmails = new Set<string>();
  groupSearch = '';
  groupStatusFilter: 'all' | 'active' | 'idle' | 'away' = 'all';
  employeeSearch = '';
  memberSearch = '';
  employeePickerOpen = false;
  selectedEmployee: EmployeeItem | null = null;
  createPanelOpen = false;
  newGroupName = '';
  newGroupAbout = '';
  privacy: GroupPrivacy = 'closed';
  requireAdminApproval = true;
  muteByDefault = false;
  messagePermission: 'all-members' | 'admins-only' = 'all-members';
  selectedMemberIds = new Set<number>();
  selectedAdminIds = new Set<number>();
  colorIndex = 0;
  groupPhotoDataUrl = '';
  loading = false;
  savingGroup = false;
  deletingGroupId = 0;
  deletingMemberId = 0;
  acceptingInviteId = 0;
  deletingInviteId = 0;
  managingGroupId = 0;
  manageGroupName = '';
  manageGroupAbout = '';
  managePrivacy: GroupPrivacy = 'closed';
  manageRequireAdminApproval = true;
  manageMuteByDefault = false;
  manageMessagePermission: 'all-members' | 'admins-only' = 'all-members';
  manageGroupPhotoDataUrl = '';
  manageMemberSearch = '';
  manageAddMemberIds = new Set<number>();
  manageAdminIds = new Set<number>();
  savingManagedGroup = false;
  addingManagedMembers = false;
  peopleLoaded = false;
  message = '';
  error = '';

  private readonly syncNotificationInviteActions = effect(() => {
    const version = this.notifications.groupInviteChangeVersion();
    if (version <= 0 || version === this.lastInviteRefreshVersion) {
      return;
    }

    this.lastInviteRefreshVersion = version;
    this.load(true);
  });

  get canManageGroups(): boolean {
    return this.auth.isAuthenticated();
  }

  get activeGroupAccounts(): GroupItem[] {
    return this.groups.filter((group) => group.isActive !== false);
  }

  get filteredGroups(): GroupItem[] {
    const q = this.groupSearch.trim().toLowerCase();
    return this.groups
      .filter((group) => !q || `${group.name} ${group.about ?? ''} ${group.privacy ?? ''}`.toLowerCase().includes(q))
      .filter((group) => {
        if (this.groupStatusFilter === 'all') return true;
        const status = this.groupStatusLabel(group).toLowerCase().replace(' now', '');
        return status === this.groupStatusFilter;
      });
  }

  get pendingGroupInvites(): GroupInviteItem[] {
    return this.invites.filter((invite) => !invite.isAccepted);
  }

  get pendingGroupInviteCount(): number {
    return this.pendingGroupInvites.length;
  }

  get visiblePendingGroupInvites(): GroupInviteItem[] {
    return this.invitesExpanded ? this.pendingGroupInvites : this.pendingGroupInvites.slice(0, this.invitePreviewLimit);
  }

  get acceptedGroupInvites(): GroupInviteItem[] {
    return this.invites.filter((invite) => invite.isAccepted);
  }

  groupStatusLabel(group: GroupItem): 'Active Now' | 'Idle' | 'Away' {
    const minutes = this.groupActivityAgeMinutes(group);
    if (minutes <= 5) return 'Active Now';
    if (minutes <= 60) return 'Idle';
    return 'Away';
  }

  groupLastUsedLabel(group: GroupItem): string {
    const minutes = this.groupActivityAgeMinutes(group);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  private groupActivityAgeMinutes(group: GroupItem): number {
    if (!group.lastActivityAtUtc) return 0;
    const timestamp = new Date(group.lastActivityAtUtc).getTime();
    if (!Number.isFinite(timestamp)) return 0;
    return Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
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
      .filter((x) => `${x.empCode} ${x.firstName} ${x.lastName ?? ''} ${x.primaryEmail}`.toLowerCase().includes(q))
      .slice(0, 20);
  }

  get filteredEmployeeOptions(): EmployeeItem[] {
    const q = this.employeeSearch.trim().toLowerCase();
    if (!q) return [];
    return this.selectableEmployees
      .filter((x) => `${x.empCode} ${x.firstName} ${x.lastName ?? ''} ${x.primaryEmail}`.toLowerCase().includes(q))
      .slice(0, 8);
  }

  get managedGroup(): GroupItem | undefined {
    return this.groups.find((group) => group.groupId === this.managingGroupId);
  }

  get managedMembers(): EmployeeItem[] {
    const ids = new Set((this.managedGroup?.memberEmployeeIds ?? []).map((id) => Number(id)));
    return this.employees.filter((emp) => ids.has(emp.empId));
  }

  get manageFilteredMembers(): EmployeeItem[] {
    const q = this.manageMemberSearch.trim().toLowerCase();
    if (!q) return [];
    const existingIds = new Set((this.managedGroup?.memberEmployeeIds ?? []).map((id) => Number(id)));
    const pendingIds = new Set((this.managedGroup?.pendingInviteEmployeeIds ?? []).map((id) => Number(id)));
    return this.selectableEmployees
      .filter((emp) => !existingIds.has(emp.empId))
      .filter((emp) => !pendingIds.has(emp.empId))
      .filter((emp) => `${emp.empCode} ${emp.firstName} ${emp.lastName ?? ''} ${emp.primaryEmail}`.toLowerCase().includes(q))
      .slice(0, 20);
  }

  ngOnInit(): void {
    try {
      this.sidebarCollapsed = localStorage.getItem('group-sidebar-collapsed') === 'true';
    } catch {
      this.sidebarCollapsed = false;
    }
    this.route.queryParamMap.subscribe((params) => {
      this.showAccountWorkspace = params.get('from') === 'account';
      this.activeMenu = params.get('view') === 'invites' ? 'invites' : 'groups';
    });
    this.load();
  }

  openSidebar(): void {
    this.sidebarOpen = true;
  }

  openSidebarMenu(): void {
    if (typeof window !== 'undefined' && window.innerWidth <= 700) {
      this.sidebarOpen = true;
      return;
    }
    this.sidebarCollapsed = false;
    this.storeSidebarState();
  }

  toggleWorkspaceSidebar(): void {
    if (typeof window !== 'undefined' && window.innerWidth <= 700) {
      this.sidebarOpen = !this.sidebarOpen;
      return;
    }
    this.sidebarCollapsed ? this.openSidebarMenu() : this.hideSidebar();
  }

  hideSidebar(): void {
    if (typeof window !== 'undefined' && window.innerWidth <= 700) {
      this.sidebarOpen = false;
      return;
    }
    this.sidebarCollapsed = true;
    this.storeSidebarState();
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  private storeSidebarState(): void {
    try {
      localStorage.setItem('group-sidebar-collapsed', String(this.sidebarCollapsed));
    } catch {
      // The menu still works when browser storage is unavailable.
    }
  }

  toggleAllGroupsList(event: Event): void {
    event.stopPropagation();
    this.allGroupsExpanded = !this.allGroupsExpanded;
  }

  showMenu(menu: GroupsMenu): void {
    this.activeMenu = menu;
    this.closeSidebar();
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { view: menu === 'invites' ? 'invites' : null },
      queryParamsHandling: 'merge'
    });
  }

  load(forceRefresh = false): void {
    this.loading = true;
    this.error = '';
    this.api.getGroups(forceRefresh).subscribe({
      next: (groups) => {
        this.groups = groups;
        this.accountContext.syncGroups(groups);
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load groups.';
        this.loading = false;
      }
    });

    this.api.getMyGroupInvites().pipe(catchError(() => of([] as GroupInviteItem[]))).subscribe({
      next: (invites) => {
        this.invites = invites;
      }
    });
    this.api.getWorkspaceChatContactRequests().pipe(catchError(() => of([] as WorkspaceChatContactRequest[]))).subscribe({ next: requests => this.connectionRequests = requests });

    this.api.getAssignableSubscriptions().pipe(catchError(() => of([] as Subscription[]))).subscribe({
      next: (subscriptions) => {
        this.hasGroupLicensePlans = subscriptions.some((sub) => this.isGroupLicensePlan(sub));
      }
    });
  }

  openCreatePanel(): void {
    this.createPanelOpen = true;
    this.message = '';
    this.error = '';
    this.ensurePeopleLoaded();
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
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.error = 'Group photo cannot exceed 2 MB.';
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
      return;
    }

    const memberEmployeeIds = this.selectedMembers.map((member) => member.empId);
    const adminEmployeeIds = [...this.selectedAdminIds].filter((empId) => this.selectedMemberIds.has(empId));
    this.savingGroup = true;
    this.message = '';
    this.error = '';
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
        // Close the modal as soon as the server confirms creation. This keeps the
        // completed form from remaining visible while the group list is updated.
        this.createPanelOpen = false;
        this.groups = [...this.groups, group].sort((a, b) => a.name.localeCompare(b.name));
        this.finishGroupCreation(group);
      },
      error: (err) => {
        this.savingGroup = false;
        this.error = this.formatApiError(err?.error) || 'Failed to create group.';
      }
    });
  }

  sendInvite(group: GroupItem): void {
    const email = this.selectedEmployee?.primaryEmail.trim() ?? '';
    if (!email) return;
    this.message = '';
    this.error = '';
    this.api.sendGroupInvite(group.groupId, email).subscribe({
      next: (invite) => {
        this.invites = [invite, ...this.invites];
        this.groups = this.groups.map((item) => item.groupId === group.groupId ? { ...item, pendingInvites: item.pendingInvites + 1 } : item);
        this.message = `Invite sent to ${invite.email}.`;
      },
      error: (err) => {
        this.error = this.formatApiError(err?.error) || 'Failed to send invite.';
      }
    });
  }

  acceptInvite(invite: GroupInviteItem): void {
    if (this.acceptingInviteId || this.deletingInviteId) return;
    this.acceptingInviteId = invite.userInviteId;
    this.message = '';
    this.error = '';
    this.api.acceptGroupInvite(invite.userInviteId).subscribe({
      next: (updated) => {
        this.invites = this.invites.map((item) => item.userInviteId === updated.userInviteId ? updated : item);
        this.acceptingInviteId = 0;
        this.message = `Joined ${updated.groupName}.`;
        this.notifications.refresh();
        this.load();
        void this.router.navigate(['/chat'], { queryParams: { groupId: updated.groupId } });
      },
      error: (err) => {
        this.acceptingInviteId = 0;
        this.error = this.formatApiError(err?.error) || 'Failed to accept invite.';
      }
    });
  }

  deleteInvite(invite: GroupInviteItem): void {
    if (this.acceptingInviteId || this.deletingInviteId || invite.isAccepted) return;
    this.deletingInviteId = invite.userInviteId;
    this.message = '';
    this.error = '';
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
        this.error = this.formatApiError(err?.error) || 'Failed to delete invite.';
      }
    });
  }

  deleteGroupFromCard(event: Event, group: GroupItem): void {
    event.preventDefault();
    event.stopPropagation();
    void this.deleteGroup(group);
  }

  openManageGroupFromCard(event: Event, group: GroupItem): void {
    event.preventDefault();
    event.stopPropagation();
    this.openManageGroup(group);
  }

  openManageGroup(group: GroupItem): void {
    if (!group.canManageMembers) return;
    this.ensurePeopleLoaded();
    this.managingGroupId = group.groupId;
    this.manageGroupName = group.name;
    this.manageGroupAbout = group.about || '';
    this.managePrivacy = group.privacy === 'open' ? 'open' : 'closed';
    this.manageRequireAdminApproval = group.requireAdminApproval;
    this.manageMuteByDefault = group.muteByDefault;
    this.manageMessagePermission = group.messagePermission;
    this.manageGroupPhotoDataUrl = group.groupPhotoDataUrl || '';
    this.manageMemberSearch = '';
    this.manageAddMemberIds = new Set<number>();
    this.manageAdminIds = new Set((group.adminEmployeeIds ?? []).map((id) => Number(id)));
    this.message = '';
    this.error = '';
  }

  closeManageGroup(): void {
    this.managingGroupId = 0;
    this.manageAddMemberIds = new Set<number>();
    this.manageMemberSearch = '';
  }

  onManageGroupPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.error = 'Select an image file for the group photo.';
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.error = 'Group photo cannot exceed 2 MB.';
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.manageGroupPhotoDataUrl = String(reader.result || '');
      this.error = '';
    };
    reader.readAsDataURL(file);
  }

  clearManageGroupPhoto(input?: HTMLInputElement): void {
    this.manageGroupPhotoDataUrl = '';
    if (input) input.value = '';
  }

  saveManagedGroup(): void {
    const group = this.managedGroup;
    const name = this.manageGroupName.trim();
    if (!group || !name || this.savingManagedGroup) return;
    this.savingManagedGroup = true;
    this.message = '';
    this.error = '';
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
        this.error = this.formatApiError(err?.error) || 'Failed to update group.';
      }
    });
  }

  addManagedMembers(): void {
    const group = this.managedGroup;
    if (!group || this.addingManagedMembers || this.manageAddMemberIds.size === 0) return;
    this.addingManagedMembers = true;
    this.message = '';
    this.error = '';
    const employees = this.employees.filter((employee) => this.manageAddMemberIds.has(employee.empId));
    if (employees.length === 0) {
      this.addingManagedMembers = false;
      this.error = 'Select at least one employee to invite.';
      return;
    }
    forkJoin(
      employees.map((employee) =>
        this.api.sendGroupInvite(group.groupId, employee.primaryEmail, employee.empId)
          .pipe(catchError(() => of(null)))
      )
    ).subscribe({
      next: (results) => {
        const sentCount = results.filter(Boolean).length;
        this.manageAddMemberIds = new Set<number>();
        this.addingManagedMembers = false;
        this.refreshGroupsAfterInvites(group.groupId);
        this.message = sentCount > 0
          ? `${sentCount} group invite request${sentCount === 1 ? '' : 's'} sent.`
          : 'Unable to send invite requests.';
      },
      error: () => {
        this.addingManagedMembers = false;
        this.error = 'Failed to send group invite requests.';
      }
    });
  }

  private refreshGroupsAfterInvites(groupId: number): void {
    this.api.getGroups(true).subscribe({
      next: (groups) => {
        this.groups = groups;
        const updated = groups.find((item) => item.groupId === groupId);
        if (updated) {
          this.openManageGroup(updated);
        }
      },
      error: () => undefined
    });
  }

  async removeManagedMember(employee: EmployeeItem): Promise<void> {
    const group = this.managedGroup;
    if (!group || this.deletingMemberId) return;
    const confirmed = await this.confirm.confirm({
      title: 'Delete Member',
      message: `Remove ${employee.firstName} ${employee.lastName ?? ''} from ${group.name}?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      destructive: true
    });
    if (!confirmed) return;
    this.deletingMemberId = employee.empId;
    this.message = '';
    this.error = '';
    this.api.deleteGroupMember(group.groupId, employee.empId).subscribe({
      next: (updated) => {
        this.upsertGroup(updated);
        this.openManageGroup(updated);
        this.deletingMemberId = 0;
        this.message = `${employee.firstName} removed from ${updated.name}.`;
      },
      error: (err) => {
        this.deletingMemberId = 0;
        this.error = this.formatApiError(err?.error) || 'Failed to delete group member.';
      }
    });
  }

  async deleteGroup(group: GroupItem): Promise<void> {
    if (!group.canManageMembers || this.deletingGroupId) return;
    const confirmed = await this.confirm.confirm({
      title: 'Delete Group',
      message: `Delete ${group.name}?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      destructive: true
    });
    if (!confirmed) return;
    this.deletingGroupId = group.groupId;
    this.message = '';
    this.error = '';
    this.api.deleteGroup(group.groupId).subscribe({
      next: () => {
        this.groups = this.groups.filter((item) => item.groupId !== group.groupId);
        this.deletingGroupId = 0;
        this.message = `${group.name} deleted.`;
      },
      error: (err) => {
        this.deletingGroupId = 0;
        this.error = this.formatApiError(err?.error) || 'Failed to delete group.';
      }
    });
  }

  selectEmployee(employee: EmployeeItem): void {
    this.selectedEmployee = employee;
    this.employeeSearch = `${employee.firstName} ${employee.lastName ?? ''}`.trim() || employee.primaryEmail;
    this.employeePickerOpen = false;
  }

  clearSelectedEmployee(): void {
    this.selectedEmployee = null;
    this.employeeSearch = '';
    this.employeePickerOpen = false;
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

  groupFallbackColor(groupId: number): string {
    return this.cardColors[Math.abs(Number(groupId) || 0) % this.cardColors.length] ?? this.cardColors[0];
  }

  activityLabel(group: GroupItem): string {
    const minutes = Math.max(5, (group.groupId * 7) % 55);
    if (group.pendingInvites > 0) return `${group.pendingInvites} pending invite${group.pendingInvites === 1 ? '' : 's'}`;
    return `Last active: ${minutes} mins ago`;
  }

  inviteAgeLabel(invite: GroupInviteItem): string {
    const created = Date.parse(invite.createdOn);
    if (!Number.isFinite(created)) return 'New request';
    const diffMs = Math.max(0, Date.now() - created);
    const minutes = Math.floor(diffMs / 60000);
    if (minutes < 60) return minutes <= 1 ? 'Just now' : `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;
    const weeks = Math.floor(days / 7);
    return `${weeks}w`;
  }

  recentActivityName(): string {
    return this.filteredGroups[0]?.name || 'Sarah Jenkins';
  }

  recentActivityText(): string {
    return this.filteredGroups[0] ? 'group was updated' : 'joined the Engineering group';
  }

  toggleMember(empId: number): void {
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

  toggleManageMember(empId: number): void {
    const next = new Set(this.manageAddMemberIds);
    if (next.has(empId)) {
      next.delete(empId);
      this.manageAdminIds.delete(empId);
    } else {
      next.add(empId);
    }
    this.manageAddMemberIds = next;
  }

  isManageMemberSelected(empId: number): boolean {
    return this.manageAddMemberIds.has(empId);
  }

  toggleManagedAdmin(empId: number): void {
    const next = new Set(this.manageAdminIds);
    if (next.has(empId)) {
      next.delete(empId);
    } else {
      next.add(empId);
    }
    this.manageAdminIds = next;
  }

  isManagedAdmin(empId: number): boolean {
    return this.manageAdminIds.has(empId);
  }

  resetCreateForm(): void {
    this.createPanelOpen = false;
    this.newGroupName = '';
    this.newGroupAbout = '';
    this.memberSearch = '';
    this.privacy = 'closed';
    this.requireAdminApproval = true;
    this.muteByDefault = false;
    this.messagePermission = 'all-members';
    this.selectedMemberIds = new Set<number>();
    this.selectedAdminIds = new Set<number>();
    this.colorIndex = 0;
    this.groupPhotoDataUrl = '';
  }

  userInitial(): string {
    const name = this.auth.currentUser().trim();
    return (name[0] || 'U').toUpperCase();
  }

  userGroupTitle(): string {
    const name = this.auth.currentUser().trim() || 'UserName';
    return `${name} Group`;
  }

  userProfileImage(): string {
    return this.auth.currentUserImage().trim();
  }

  get pendingConnectionRequests(): WorkspaceChatContactRequest[] { return this.connectionRequests.filter(item => item.status === 'pending'); }

  acceptConnectionRequest(request: WorkspaceChatContactRequest): void {
    if (this.respondingConnectionRequestId) return;
    this.respondingConnectionRequestId = request.id;
    this.api.acceptWorkspaceChatContactRequest(request.id).subscribe({ next: () => { this.connectionRequests = this.connectionRequests.filter(item => item.id !== request.id); this.respondingConnectionRequestId = 0; this.message = `You are now connected with ${request.requesterName}.`; this.load(true); }, error: err => { this.respondingConnectionRequestId = 0; this.error = this.formatApiError(err?.error) || 'Unable to approve this connection request.'; } });
  }

  declineConnectionRequest(request: WorkspaceChatContactRequest): void {
    if (this.respondingConnectionRequestId) return;
    this.respondingConnectionRequestId = request.id;
    this.api.declineWorkspaceChatContactRequest(request.id).subscribe({ next: () => { this.connectionRequests = this.connectionRequests.filter(item => item.id !== request.id); this.respondingConnectionRequestId = 0; }, error: err => { this.respondingConnectionRequestId = 0; this.error = this.formatApiError(err?.error) || 'Unable to decline this connection request.'; } });
  }

  userAccountName(): string {
    return this.auth.currentUser().trim() || 'User Account';
  }

  userAccountEmail(): string {
    return this.auth.currentUserEmail().trim() || 'Personal account';
  }

  switchToUserAccount(): void {
    if (!this.accountContext.isGroupAccount()) return;
    this.accountContext.clearGroup();
    this.message = 'Switched to your user account.';
    this.error = '';
  }

  switchToGroupAccount(group: GroupItem): void {
    if (this.accountContext.selectedGroupId() === group.groupId) return;
    this.accountContext.selectGroup(group);
    this.message = `Switched to ${group.name}.`;
    this.error = '';
  }

  private get selectableEmployees(): EmployeeItem[] {
    const currentEmail = this.auth.currentUserEmail().trim().toLowerCase();
    return this.employees.filter((emp) => {
      const email = emp.primaryEmail.trim().toLowerCase();
      const fullName = `${emp.firstName} ${emp.lastName ?? ''}`.trim().toLowerCase();
      const looksLikeAdmin = this.adminEmails.has(email) || email.includes('admin@') || fullName.includes('admin');
      return !!email && email !== currentEmail && !looksLikeAdmin;
    });
  }

  private removeHiddenSelectedMembers(): void {
    const allowedIds = new Set(this.selectableEmployees.map((emp) => emp.empId));
    this.selectedMemberIds = new Set([...this.selectedMemberIds].filter((empId) => allowedIds.has(empId)));
    this.selectedAdminIds = new Set([...this.selectedAdminIds].filter((empId) => allowedIds.has(empId)));
  }

  private ensurePeopleLoaded(): void {
    if (this.peopleLoaded) return;
    this.peopleLoaded = true;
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
        this.removeHiddenSelectedMembers();
      }
    });
  }

  private finishGroupCreation(group: GroupItem): void {
    this.savingGroup = false;
    this.resetCreateForm();
    this.message = `${group.name} created with ${group.employeeCount} member${group.employeeCount === 1 ? '' : 's'}.`;
  }

  private upsertGroup(group: GroupItem): void {
    const exists = this.groups.some((item) => item.groupId === group.groupId);
    this.groups = (exists
      ? this.groups.map((item) => item.groupId === group.groupId ? group : item)
      : [...this.groups, group]
    ).sort((a, b) => a.name.localeCompare(b.name));
  }

  private formatApiError(error: unknown): string {
    if (typeof error === 'string') return error;
    if (error && typeof error === 'object') {
      const message = (error as Record<string, unknown>)['message'];
      if (typeof message === 'string') return message;
    }
    return '';
  }

  private isGroupLicensePlan(sub: Subscription): boolean {
    if (sub.isActive === false || sub.isExpired) return false;
    const end = Date.parse(sub.expiredOn);
    const isActiveByDate = Number.isFinite(end) ? end > Date.now() : true;
    return isActiveByDate && Math.max(Number(sub.noOfLicensesAssigned || 0), Number(sub.noOfLicenses || 0)) > 1;
  }
}
