import { Component, OnInit, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { ApiUser, EmployeeItem, GroupInviteItem, GroupItem, Subscription } from '../core/models';
import { NotificationsService } from '../core/notifications.service';

type GroupPrivacy = 'closed' | 'open';
type GroupsMenu = 'groups' | 'invites';

@Component({
  selector: 'app-account-groups-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="sync-shell" style="display:grid!important;grid-template-columns:260px minmax(0,1fr)!important;width:100%!important;min-height:calc(100vh - 5.3rem)!important;background:#f7f9ff!important;">
      @if (sidebarOpen) {
        <button type="button" class="sidebar-backdrop" aria-label="Close menu" (click)="closeSidebar()"></button>
      }

      <aside class="sync-sidebar" [class.open]="sidebarOpen" aria-label="Group navigation" style="display:grid!important;position:static!important;transform:none!important;width:260px!important;min-height:calc(100vh - 5.3rem)!important;background:#061d53!important;">
        <button type="button" class="sidebar-close" aria-label="Close menu" (click)="closeSidebar()">&#10005;</button>

        <div class="hub-brand">
          <span class="hub-profile" aria-hidden="true">
            @if (userProfileImage()) {
              <img [src]="userProfileImage()" alt="" />
            } @else {
              {{ userInitial() }}
            }
          </span>
          <div>
            <strong>{{ userGroupTitle() }}</strong>
          </div>
        </div>

        <nav class="clean-side-nav">
          <div class="all-groups-control" [class.active]="activeMenu === 'groups'">
            <button type="button" class="all-groups-main" (click)="showMenu('groups')">
              <span aria-hidden="true">👥</span>
              All Groups
            </button>
            <button
              type="button"
              class="group-expand-toggle"
              (click)="toggleAllGroupsList($event)"
              [attr.aria-expanded]="allGroupsExpanded"
              aria-label="Toggle all groups list">
              {{ allGroupsExpanded ? '-' : '+' }}
            </button>
          </div>
          @if (allGroupsExpanded) {
            <div class="sidebar-group-list" aria-label="All group names">
              @for (group of groups; track group.groupId) {
                <a [routerLink]="['/account/groups', group.groupId, 'chat']" (click)="closeSidebar()">
                  <span class="sidebar-group-avatar" [style.background]="group.color || groupFallbackColor(group.groupId)" aria-hidden="true">
                    @if (group.groupPhotoDataUrl) {
                      <img [src]="group.groupPhotoDataUrl" alt="" />
                    } @else {
                      {{ initialsFromName(group.name) }}
                    }
                  </span>
                  <span>{{ group.name }}</span>
                </a>
              }
              @if (!loading && groups.length === 0) {
                <p>No groups found</p>
              }
            </div>
          }
          <button type="button" [class.active]="activeMenu === 'invites'" (click)="showMenu('invites')">
            <span aria-hidden="true">✉</span>
            Group Invites
            <span class="invite-count-badge" aria-label="Pending group invite count">{{ pendingGroupInviteCount }}</span>
          </button>
          @if (hasGroupLicensePlans) {
            <a class="side-link" routerLink="/account/groups/assign-license" (click)="closeSidebar()">
              <span aria-hidden="true">#</span>
              Assign Group License
            </a>
          }
        </nav>

        <nav class="side-nav">
          <button type="button" class="active" (click)="openAllGroupsChat()"><span aria-hidden="true">👥</span>All Groups</button>
          <button type="button"><span aria-hidden="true">▦</span>Departments</button>
          <button type="button"><span aria-hidden="true">↺</span>Recent Activity</button>
          <button type="button"><span aria-hidden="true">▤</span>Directory</button>
        </nav>

        <div class="side-footer">
          <button type="button"><span aria-hidden="true">▣</span>Archive</button>
          <button type="button"><span aria-hidden="true">?</span>Support</button>
        </div>
      </aside>

      <main class="sync-main" style="width:100%!important;min-width:0!important;min-height:calc(100vh - 5.3rem)!important;background:#f7f9ff!important;">
        <p class="clean-breadcrumb">
          <a routerLink="/account">Account</a>
          <span class="sep">/</span>
          <span class="active">{{ activeMenu === 'groups' ? 'Groups' : 'Group Invites' }}</span>
        </p>

        <section class="clean-title-row">
          <button type="button" class="menu-toggle" aria-label="Open menu" (click)="openSidebar()">
            <span aria-hidden="true">☰</span>
          </button>
          <h1>{{ activeMenu === 'groups' ? 'Group Overview' : 'Group Invites' }}</h1>
        </section>

        <section class="clean-actions" [class.hidden-view]="activeMenu !== 'groups'">
          <div class="group-search">
            <span aria-hidden="true">⌕</span>
            <input type="text" name="groupSearch" placeholder="Search groups..." [(ngModel)]="groupSearch" />
          </div>
          @if (canManageGroups) {
            <button type="button" class="create-btn" routerLink="/account/groups/create">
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

        <h2 class="groups-section-title">{{ activeMenu === 'groups' ? 'All Groups' : 'Group Invites' }}</h2>

        <header class="sync-topbar">
          <h1>GroupSync</h1>
          <div class="group-search">
            <span aria-hidden="true">⌕</span>
            <input type="text" name="groupSearch" placeholder="Search groups..." [(ngModel)]="groupSearch" />
          </div>
          <div class="top-actions" aria-hidden="true">
            <span>?</span>
            <span>⚙</span>
            <span class="mini-avatar">{{ userInitial() }}</span>
          </div>
        </header>

        <section class="overview-head">
          <div>
            <p class="breadcrumb"><a routerLink="/account">Account</a><span>/</span><span>Groups</span></p>
            <h2>Group Overview</h2>
            <p>Manage and synchronize teams across your organization.</p>
          </div>
          @if (canManageGroups) {
            <button type="button" class="create-btn" routerLink="/account/groups/create">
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
                <label><input type="checkbox" name="onlyAdminsCanPost" [(ngModel)]="onlyAdminsCanPost" /> Only admins can post</label>
                <label><input type="checkbox" name="muteByDefault" [(ngModel)]="muteByDefault" /> Mute by default</label>
              </div>

              @if (selectedMembers.length > 0) {
                <div class="admin-list">
                  <h4>Group Admins</h4>
                  @for (emp of selectedMembers; track emp.empId) {
                    <label>
                      <input type="checkbox" [checked]="isGroupAdmin(emp.empId)" (change)="toggleAdmin(emp.empId)" />
                      {{ emp.firstName }} {{ emp.lastName ?? '' }}
                    </label>
                  }
                </div>
              }

              <button type="submit" class="save-btn" [disabled]="savingGroup || !newGroupName.trim()">
                {{ savingGroup ? 'Creating...' : 'Create Group' }}
              </button>
              <button type="button" class="cancel-btn" (click)="resetCreateForm()">Cancel</button>
            </aside>
          </form>
        }

        @if (managedGroup) {
          <section class="manage-panel" aria-label="Manage group">
            <div class="manage-head">
              <div>
                <h3>Manage {{ managedGroup.name }}</h3>
                <p>Update group image, name, members, chat access, and visibility.</p>
              </div>
              <button type="button" class="panel-close-btn" aria-label="Close group manager" (click)="closeManageGroup()">&#10005;</button>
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
                <h4>Chat & Visibility</h4>
                <div class="segmented-control" aria-label="Who can chat">
                  <button type="button" [class.active]="manageOnlyAdminsCanPost" (click)="manageOnlyAdminsCanPost = true">Admin Only Chat</button>
                  <button type="button" [class.active]="!manageOnlyAdminsCanPost" (click)="manageOnlyAdminsCanPost = false">Allow All to Chat</button>
                </div>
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

        <section class="groups-grid" [class.hidden-view]="activeMenu !== 'groups'" aria-label="Groups list" style="display:grid!important;grid-template-columns:repeat(3,minmax(190px,1fr))!important;gap:.7rem!important;width:100%!important;">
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
              [routerLink]="['/account/groups', group.groupId, 'chat']"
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
              </div>
              <h3>{{ group.name }}</h3>
            </article>
          }

          @if (!loading && filteredGroups.length === 0) {
            <div class="empty-state">
              <h3>No groups found</h3>
              <p>Create a group to see it here.</p>
              @if (canManageGroups) {
                <button type="button" class="create-btn compact" routerLink="/account/groups/create">Create Group</button>
              }
            </div>
          }
        </section>

        <section class="group-invite-phone" [class.hidden-view]="activeMenu !== 'invites'" aria-label="Group invites list">
          <header class="invite-phone-top">
            <button type="button" class="phone-icon-btn" aria-label="Back to groups" (click)="showMenu('groups')">&#8249;</button>
            <h3>Groups</h3>
            <button type="button" class="phone-icon-btn" aria-label="Search invites">&#8981;</button>
          </header>

          <div class="invite-tabs" aria-label="Invite filters">
            <button type="button" class="active">Requests</button>
            <button type="button">All Groups</button>
          </div>

          <div class="invite-section-head">
            <h2>Group Invite Requests</h2>
            @if (pendingGroupInvites.length > 0) {
              <button type="button">See All</button>
            }
          </div>

          <div class="phone-request-list">
            @for (invite of pendingGroupInvites; track invite.userInviteId) {
              <article class="phone-request-card">
                <span class="phone-request-avatar" [style.background]="groupFallbackColor(invite.groupId)" aria-hidden="true">
                  {{ initialsFromName(invite.groupName) }}
                </span>
                <div class="phone-request-main">
                  <div class="phone-request-copy">
                    <h3>{{ invite.groupName }}</h3>
                    <small>{{ inviteAgeLabel(invite) }}</small>
                    <p>{{ invite.invitedBy || 'Business admin' }} invited you to join this group</p>
                  </div>
                  <div class="phone-request-actions">
                    <button
                      type="button"
                      class="confirm-request"
                      (click)="acceptInvite(invite)"
                      [disabled]="acceptingInviteId === invite.userInviteId || deletingInviteId === invite.userInviteId">
                      {{ acceptingInviteId === invite.userInviteId ? 'Joining...' : 'Confirm' }}
                    </button>
                    <button
                      type="button"
                      class="delete-request"
                      (click)="deleteInvite(invite)"
                      [disabled]="acceptingInviteId === invite.userInviteId || deletingInviteId === invite.userInviteId">
                      {{ deletingInviteId === invite.userInviteId ? 'Deleting...' : 'Delete' }}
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

          @if (acceptedGroupInvites.length > 0) {
            <div class="joined-invites">
              <h3>Joined Groups</h3>
              @for (invite of acceptedGroupInvites; track invite.userInviteId) {
                <article class="joined-invite-row">
                  <span class="phone-request-avatar joined" [style.background]="groupFallbackColor(invite.groupId)" aria-hidden="true">
                    {{ initialsFromName(invite.groupName) }}
                  </span>
                  <div>
                    <strong>{{ invite.groupName }}</strong>
                    <small>Joined from {{ invite.invitedBy || 'Business admin' }} invite</small>
                  </div>
                  <span class="badge">Joined</span>
                </article>
              }
            </div>
          }
        </section>

        <section class="activity-section">
          <div class="activity-head">
            <h3>Recent Global Activity</h3>
            <button type="button">View All Activity →</button>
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
    :host{display:block}.sync-shell{min-height:calc(100vh - 120px);display:grid;grid-template-columns:300px minmax(0,1fr);background:#fbfaf9;color:#0f172a;border:1px solid #dbe2ef;border-radius:.55rem;overflow:hidden}.sync-sidebar{background:#f4f3f3;border-right:1px solid #cbd5e1;padding:1.4rem 1.1rem;display:grid;grid-template-rows:auto 1fr auto;gap:2rem}.hub-brand{display:grid;grid-template-columns:56px 1fr;gap:.75rem;align-items:center}.hub-logo{width:50px;height:50px;border-radius:.5rem;background:#1555d7;color:#fff;display:grid;place-items:center;font-size:1.6rem;font-weight:900}.hub-brand strong{display:block;color:#0f3da8;font-size:1.12rem}.hub-brand span{display:block;margin-top:.15rem;font-size:.82rem;letter-spacing:.08em}.side-nav,.side-footer{display:grid;gap:.75rem;align-content:start}.side-footer{border-top:1px solid #cbd5e1;padding-top:1.4rem}.side-nav button,.side-footer button{border:0;background:transparent;color:#172033;padding:.78rem 1rem;border-radius:999px;display:flex;align-items:center;gap:.8rem;font-size:1rem;text-align:left;cursor:pointer}.side-nav button.active{background:#83c7f4;color:#12425d}.side-nav span,.side-footer span{width:24px;text-align:center;font-weight:800}.sync-main{padding:0 2.4rem 2rem;min-width:0}.sync-topbar{height:80px;display:grid;grid-template-columns:auto minmax(240px,480px) auto;gap:1.2rem;align-items:center;border-bottom:1px solid #cbd5e1}.sync-topbar h1{margin:0;font-size:1.55rem}.group-search{height:54px;border-radius:999px;background:#e8e7e6;display:grid;grid-template-columns:46px 1fr;align-items:center;padding:0 .8rem}.group-search span{font-size:1.9rem;line-height:1;color:#1f2937}.group-search input{border:0;background:transparent;outline:0;font-size:1rem;color:#111827}.top-actions{display:flex;align-items:center;gap:1.2rem;justify-content:end;font-size:1.35rem}.mini-avatar{width:42px;height:42px;border-radius:999px;background:#e7efff;border:1px solid #b8c4d8;display:grid;place-items:center;font-size:.9rem;font-weight:900}.overview-head{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start;padding:2.2rem 0 1.8rem}.breadcrumb{margin:0 0 .55rem;color:#334155;font-size:1rem}.breadcrumb a{color:inherit;text-decoration:none}.breadcrumb span{margin-left:.4rem}.breadcrumb span:last-child{color:#e30000}.overview-head h2{margin:0 0 .35rem;font-size:1.85rem;font-weight:500}.overview-head p{margin:0;color:#334155;letter-spacing:.03em}.create-btn,.save-btn{border:0;border-radius:.55rem;background:#0f49b8;color:#fff;min-height:58px;padding:0 1.35rem;font-weight:800;font-size:1rem;display:inline-flex;align-items:center;justify-content:center;gap:.7rem;cursor:pointer;box-shadow:0 12px 26px rgba(15,73,184,.18)}.create-btn span{font-size:1.8rem;line-height:1}.create-btn.compact{min-height:42px;padding:0 1rem}.invite-request-panel{border:1px solid #c7d2fe;background:#f5f8ff;border-radius:.75rem;padding:1rem;margin:0 0 1.5rem;display:grid;grid-template-columns:minmax(220px,320px) minmax(0,1fr);gap:1rem;align-items:start}.invite-request-panel h3{margin:0;font-size:1.15rem}.invite-request-panel p{margin:.2rem 0 0;color:#475569}.invite-request-list{display:grid;gap:.65rem}.invite-request-card{border:1px solid #dbe2ef;border-radius:.55rem;background:#fff;padding:.75rem;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:.75rem;align-items:center}.invite-request-copy{display:grid;gap:.15rem;min-width:0}.invite-request-copy strong,.invite-request-copy small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.invite-request-copy small{color:#64748b}.invite-request-card button{border:0;border-radius:.45rem;background:#0f49b8;color:#fff;padding:.55rem .9rem;font-weight:800;cursor:pointer}.invite-request-card button:disabled{background:#94a3b8;cursor:not-allowed}.create-panel{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:1rem;border:1px solid #c3cee0;border-radius:.75rem;background:#fff;padding:1rem;margin-bottom:1.8rem;box-shadow:0 16px 30px rgba(15,23,42,.08)}.create-main{display:grid;gap:1rem}.create-title{display:flex;align-items:center;gap:.85rem}.create-title h3,.create-side h3,.member-head h4,.admin-list h4{margin:0}.create-title p,.member-head p,.create-side p{margin:.15rem 0 0;color:#64748b}.group-photo{width:64px;height:64px;border:0;border-radius:.7rem;color:#fff;display:grid;place-items:center;font-size:1.2rem;font-weight:900;cursor:pointer}.form-grid{display:grid;grid-template-columns:1fr 240px;gap:.85rem}.form-grid label{display:grid;gap:.35rem;font-weight:800}.form-grid label.wide{grid-column:1/-1}.form-grid span{font-size:.85rem}.form-grid input,.form-grid textarea,.form-grid select,.member-search-input{width:100%;border:1px solid #bfd0e8;border-radius:.55rem;background:#fff;outline:0;padding:.78rem .85rem;font-size:1rem;resize:vertical}.member-zone{display:grid;gap:.75rem}.member-head{display:flex;justify-content:space-between;gap:.8rem}.member-head>span,.role-pill,.badge{border-radius:999px;background:#dcfce7;color:#166534;padding:.25rem .55rem;font-weight:800;font-size:.82rem;white-space:nowrap}.member-list{display:grid;gap:.45rem;max-height:260px;overflow:auto}.member-row{display:grid;grid-template-columns:auto auto 1fr auto;align-items:center;gap:.65rem;border:1px solid #e2e8f0;border-radius:.55rem;background:#f8fafc;padding:.55rem;cursor:pointer}.member-row.selected{border-color:#2563eb;background:#eff6ff}.member-avatar{width:38px;height:38px;border-radius:999px;background:#0f172a;color:#fff;display:grid;place-items:center;font-weight:800}.member-copy strong,.member-copy small{display:block}.member-copy small{color:#64748b}.create-side{border-left:1px solid #e2e8f0;padding-left:1rem;display:grid;align-content:start;gap:.8rem;text-align:center}.preview-icon{width:76px;height:76px;border-radius:999px;color:#fff;display:grid;place-items:center;margin:0 auto;font-size:1.35rem;font-weight:900}.preview-pills{display:flex;justify-content:center;gap:.45rem;flex-wrap:wrap}.preview-pills span{border-radius:999px;background:#e9f0ff;color:#154fc2;padding:.25rem .55rem;font-size:.8rem;font-weight:800}.settings-list,.admin-list{display:grid;gap:.55rem;text-align:left}.settings-list label,.admin-list label{display:flex;gap:.5rem;align-items:center;color:#334155}.save-btn{width:100%;min-height:48px}.save-btn:disabled{background:#94a3b8;cursor:not-allowed}.cancel-btn{border:1px solid #0f49b8;border-radius:.55rem;background:#fff;color:#0f49b8;min-height:44px;font-weight:800;cursor:pointer}.groups-grid{display:grid;grid-template-columns:repeat(3,minmax(240px,1fr));gap:1.5rem}.group-card{border:1px solid #b8c4d8;border-radius:.75rem;background:#fff;padding:1.9rem;display:grid;gap:1rem;min-height:260px}.card-top{display:flex;justify-content:space-between;align-items:start;gap:.8rem}.card-tools{display:flex;align-items:center;gap:.45rem;margin-left:auto}.delete-group-btn{width:34px;height:34px;border:1px solid #fecaca;border-radius:999px;background:#fff5f5;color:#dc2626;display:grid;place-items:center;font-size:1rem;line-height:1;cursor:pointer;box-shadow:0 8px 18px rgba(220,38,38,.12)}.delete-group-btn:hover{background:#fee2e2}.delete-group-btn:disabled{opacity:.55;cursor:not-allowed}.group-icon{width:60px;height:60px;border-radius:.55rem;color:#fff;display:grid;place-items:center;font-weight:900;font-size:1.05rem;background:#0d9488}.group-icon.small{width:42px;height:42px;border-radius:.5rem;font-size:.9rem}.activity-pill{border-radius:999px;background:#dce6ff;color:#172033;padding:.28rem .7rem;font-size:.82rem}.group-card h3{margin:.25rem 0 0;font-size:1.25rem}.group-desc{margin:0;min-height:3.5rem;color:#273142;line-height:1.45}.member-line{display:flex;align-items:center;gap:.4rem;color:#111827}.avatar-stack{margin-left:auto;display:inline-flex;align-items:center}.avatar-stack i,.avatar-stack b{width:30px;height:30px;border-radius:999px;display:grid;place-items:center;font-style:normal;font-size:.72rem;font-weight:800}.avatar-stack i{background:#dff4f2;color:#0f766e}.avatar-stack b{background:#e5e7eb;color:#334155;margin-left:-5px}.last-active{border-radius:.5rem;background:#f1efef;color:#172033;padding:.62rem .75rem;display:flex;gap:.55rem;align-items:center;font-size:.9rem}.last-active span{color:#0067a8;font-weight:900}.group-actions{display:grid;gap:.65rem}.details-btn{border:1px solid #64748b;border-radius:.45rem;background:#fff;color:#0039a6;min-height:48px;font-size:1rem;font-weight:700;cursor:pointer}.chat-btn{background:#0f49b8;color:#fff;border-color:#0f49b8}.details-btn:hover{background:#f8fafc}.chat-btn:hover{background:#0b3b94}.empty-state{grid-column:1/-1;border:1px dashed #cbd5e1;border-radius:.75rem;background:#fff;padding:2rem;text-align:center}.empty-state h3,.activity-head h3,.invites-panel h3{margin:0}.empty-state p{color:#64748b}.activity-section{margin-top:2.8rem;border-top:1px solid #cbd5e1;padding-top:1.9rem}.activity-head{display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1.4rem}.activity-head button{border:0;background:transparent;color:#0039a6;font-size:1rem;font-weight:700;cursor:pointer}.activity-grid{display:grid;grid-template-columns:1fr 1fr;gap:1.25rem}.activity-card{background:#f5f3f3;border-radius:.75rem;padding:1.1rem 1.3rem;display:grid;grid-template-columns:auto 1fr;column-gap:1rem;align-items:center}.activity-card p{margin:0}.activity-card small{grid-column:2;color:#334155}.activity-icon{width:50px;height:50px;border-radius:999px;display:grid;place-items:center}.activity-icon.blue{background:#83c7f4}.activity-icon.green{background:#0f7f76;color:#fff}.invites-panel{margin-top:1.5rem;border:1px solid #dbe2ef;border-radius:.75rem;background:#fff;padding:1rem}.invites-list{display:grid;gap:.65rem;margin-top:.8rem}.invite-item{border:1px solid #e2e8f0;border-radius:.55rem;background:#f8fafc;padding:.75rem;display:grid;grid-template-columns:1fr auto;gap:.8rem;align-items:center}.invite-item h4,.invite-item p{margin:0}.invite-item p{color:#64748b}.invite-item button{border:0;border-radius:.45rem;background:#0f49b8;color:#fff;padding:.55rem .9rem;font-weight:800;cursor:pointer}.empty-copy,.status{margin:.4rem 0;color:#64748b}.success{color:#166534}.error{color:#b00020}@media(max-width:1200px){.sync-shell{grid-template-columns:240px 1fr}.groups-grid{grid-template-columns:repeat(2,minmax(240px,1fr))}.sync-main{padding:0 1.2rem 1.5rem}}@media(max-width:900px){.sync-shell{grid-template-columns:1fr}.sync-sidebar{display:none}.sync-topbar{height:auto;padding:1rem 0;grid-template-columns:1fr}.top-actions{display:none}.overview-head,.member-head,.invite-request-panel{display:grid;grid-template-columns:1fr}.create-panel{grid-template-columns:1fr}.create-side{border-left:0;border-top:1px solid #e2e8f0;padding:1rem 0 0}.form-grid{grid-template-columns:1fr}.activity-grid{grid-template-columns:1fr}}@media(max-width:640px){.sync-main{padding:0 .75rem 1rem}.groups-grid{grid-template-columns:1fr}.group-card{padding:1.2rem}.member-row{grid-template-columns:auto auto 1fr}.role-pill{grid-column:3}.overview-head{padding:1.2rem 0}.create-btn{width:100%}.invite-request-card{grid-template-columns:auto minmax(0,1fr)}.invite-request-card button{grid-column:1/-1}}
    .skeleton-card{border-color:#e2e8f0}.skeleton-block{display:block;border-radius:.5rem;background:linear-gradient(90deg,#eef2f7 0%,#f8fafc 45%,#eef2f7 90%);background-size:200% 100%;animation:sync-pulse 1.1s ease-in-out infinite}.skeleton-block.icon{width:60px;height:60px}.skeleton-block.title{width:70%;height:26px}.skeleton-block.line{width:100%;height:20px}.skeleton-block.line.short{width:58%}.skeleton-block.action{height:48px}@keyframes sync-pulse{0%{background-position:100% 0}100%{background-position:-100% 0}}
    .sync-shell{display:block;min-height:calc(100vh - 120px);background:#fff;border:0;border-radius:0;overflow:visible}.sync-main{padding:2rem 3rem 2.5rem}.sync-topbar,.overview-head,.invite-request-panel,.activity-section,.invites-panel,.sync-main>.status:not(.success):not(.error){display:none!important}.clean-breadcrumb{margin:0 0 .9rem;font-size:1.28rem;font-weight:500;color:#2f2f2f;line-height:1.2}.clean-breadcrumb a{color:inherit;text-decoration:none}.clean-breadcrumb .sep{padding:0 .45rem;color:#444;font-weight:400}.clean-breadcrumb .active{color:#e30000}.clean-title-row{display:flex;align-items:center;gap:1rem;margin-bottom:1.3rem}.clean-title-row h1{margin:0;font-size:2rem;font-weight:600;color:#0f172a}.menu-toggle{width:46px;height:46px;border:1px solid #cbd5e1;border-radius:.55rem;background:#fff;color:#0f172a;display:grid;place-items:center;font-size:1.55rem;line-height:1;cursor:pointer;box-shadow:0 10px 22px rgba(15,23,42,.08)}.clean-actions{display:grid;grid-template-columns:minmax(260px,620px) auto;gap:1.2rem;align-items:center;margin-bottom:2rem}.clean-actions .group-search{height:58px;border:1px solid #c7d2fe;border-radius:.65rem;background:#fff;box-shadow:0 12px 28px rgba(99,102,241,.14)}.clean-actions .group-search span{font-size:1.45rem}.groups-section-title{margin:0 0 1rem;font-size:1.35rem;color:#0f172a}.sidebar-backdrop{position:fixed;inset:0;z-index:40;border:0;background:rgba(15,23,42,.28);cursor:pointer}.sync-sidebar{position:fixed;z-index:50;top:0;bottom:0;left:0;width:min(320px,86vw);transform:translateX(-105%);transition:transform .22s ease;box-shadow:18px 0 36px rgba(15,23,42,.18);padding-top:3.75rem}.sync-sidebar.open{transform:translateX(0)}.sidebar-close{position:absolute;top:1rem;right:1rem;width:38px;height:38px;border:1px solid #cbd5e1;border-radius:.5rem;background:#fff;color:#0f172a;display:grid;place-items:center;font-size:1.1rem;font-weight:900;line-height:1;cursor:pointer;box-shadow:0 10px 22px rgba(15,23,42,.08)}.sidebar-close:hover{background:#f8fafc;border-color:#94a3b8}.side-nav button:nth-child(3){display:none}.groups-grid{grid-template-columns:repeat(3,minmax(260px,1fr));align-items:start}.group-card{border-color:#e2e8f0;box-shadow:0 16px 30px rgba(15,23,42,.07)}@media(max-width:1200px){.groups-grid{grid-template-columns:repeat(2,minmax(260px,1fr))}}@media(max-width:760px){.sync-main{padding:1.3rem 1rem 2rem}.clean-actions{grid-template-columns:1fr}.clean-actions .create-btn{width:100%}.groups-grid{grid-template-columns:1fr}.clean-title-row h1{font-size:1.6rem}}
    .sync-sidebar>.side-nav{display:none!important}.clean-side-nav{display:grid;gap:.8rem;align-content:start}.clean-side-nav button,.clean-side-nav .side-link{border:0;background:#fff;color:#172033;padding:.9rem 1rem;border-radius:999px;display:flex;align-items:center;gap:.8rem;font-size:1rem;font-weight:800;text-align:left;cursor:pointer;box-shadow:0 10px 22px rgba(15,23,42,.08);text-decoration:none}.clean-side-nav button.active{background:#83c7f4;color:#12425d}.clean-side-nav span{width:24px;text-align:center;font-weight:800}.clean-side-nav .invite-count-badge{width:auto;min-width:28px;height:28px;margin-left:auto;border-radius:999px;background:#ef4444;color:#fff;display:inline-grid;place-items:center;padding:0 .55rem;font-size:.88rem;font-weight:900;line-height:1}.clean-side-nav button.active .invite-count-badge{background:#fff;color:#e30000}.hidden-view{display:none!important}.group-invite-phone{max-width:720px;background:#fff;border:1px solid #e5e7eb;border-radius:8px;box-shadow:0 18px 36px rgba(15,23,42,.08);overflow:hidden}.invite-phone-top{min-height:76px;display:grid;grid-template-columns:48px 1fr 48px;align-items:center;gap:.75rem;padding:0 1.2rem;border-bottom:1px solid #edf0f4}.invite-phone-top h3{margin:0;text-align:center;font-size:1.45rem;font-weight:800;color:#111827}.phone-icon-btn{width:44px;height:44px;border:0;background:#fff;color:#0b0f19;font-size:2.4rem;font-weight:900;line-height:1;display:grid;place-items:center;cursor:pointer}.phone-icon-btn:last-child{font-size:1.9rem}.invite-tabs{display:flex;gap:.75rem;padding:1.35rem 1.25rem .95rem}.invite-tabs button{border:0;border-radius:999px;background:#eef0f4;color:#111827;min-height:48px;padding:0 1.25rem;font-size:1.05rem;font-weight:800;cursor:pointer}.invite-tabs button.active{background:#e6e8ee}.invite-section-head{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:0 1.25rem 1rem;border-bottom:1px solid #edf0f4}.invite-section-head h2{margin:0;font-size:1.55rem;color:#111827}.invite-section-head button{border:0;background:transparent;color:#2d7bdc;font-size:1.05rem;font-weight:700;cursor:pointer}.phone-request-list{display:grid}.phone-request-card{display:grid;grid-template-columns:94px minmax(0,1fr);gap:1rem;padding:1.05rem 1.25rem 1.35rem;border-bottom:1px solid #edf0f4;background:#fff}.phone-request-avatar{width:88px;height:88px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:900;font-size:1.3rem;box-shadow:inset 0 0 0 4px rgba(255,255,255,.32)}.phone-request-avatar.joined{width:48px;height:48px;font-size:.9rem}.phone-request-main{min-width:0;display:grid;gap:.75rem}.phone-request-copy{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:.75rem;align-items:start}.phone-request-copy h3{margin:0;font-size:1.22rem;font-weight:800;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.phone-request-copy small{color:#6b7280;font-size:1rem;white-space:nowrap}.phone-request-copy p{grid-column:1/-1;margin:.2rem 0 0;color:#4b5563;font-size:1rem;line-height:1.35}.phone-request-actions{display:grid;grid-template-columns:1fr 1fr;gap:.75rem}.phone-request-actions button{min-height:48px;border:0;border-radius:8px;font-size:1.05rem;font-weight:800;cursor:pointer}.phone-request-actions button:disabled{opacity:.62;cursor:not-allowed}.confirm-request{background:#287de8;color:#fff}.delete-request{background:#e8eaee;color:#111827}.phone-empty-state{padding:2rem 1.25rem;text-align:center}.phone-empty-state h3,.phone-empty-state p{margin:.25rem 0}.phone-empty-state p{color:#64748b}.joined-invites{padding:1rem 1.25rem 1.25rem;display:grid;gap:.75rem;background:#fafafa}.joined-invites>h3{margin:0;font-size:1.05rem}.joined-invite-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:.8rem;align-items:center;border:1px solid #e5e7eb;border-radius:8px;background:#fff;padding:.8rem}.joined-invite-row strong,.joined-invite-row small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.joined-invite-row small{color:#64748b}@media(max-width:640px){.group-invite-phone{max-width:none;border-left:0;border-right:0;border-radius:0}.phone-request-card{grid-template-columns:72px minmax(0,1fr);padding:1rem}.phone-request-avatar{width:68px;height:68px;font-size:1rem}.phone-request-actions{grid-template-columns:1fr}.invite-section-head h2{font-size:1.25rem}.invite-phone-top h3{font-size:1.25rem}}
    .group-expand-toggle{position:relative;z-index:2;width:38px!important;height:38px!important;justify-content:center!important;margin:-4.35rem 1rem .25rem auto!important;padding:0!important;border-radius:999px!important;background:#fff!important;color:#e30000!important;font-size:1.35rem!important;line-height:1!important;box-shadow:0 8px 18px rgba(15,23,42,.08)!important}.group-expand-toggle:hover,.group-expand-toggle:focus,.group-expand-toggle:active{background:#fff!important;color:#e30000!important}.sidebar-group-list{display:grid;gap:.45rem;margin:-.1rem .2rem .2rem 2.1rem;max-height:260px;overflow:auto}.sidebar-group-list a{display:grid;grid-template-columns:32px minmax(0,1fr);align-items:center;gap:.55rem;padding:.45rem .55rem;border-radius:.55rem;background:#fff;color:#172033;text-decoration:none;font-weight:700;box-shadow:0 8px 18px rgba(15,23,42,.06)}.sidebar-group-list a:hover{background:#f8fafc;color:#e30000}.sidebar-group-list p{margin:.15rem .55rem;color:#64748b;font-size:.9rem}.sidebar-group-avatar{width:32px;height:32px;border-radius:.45rem;color:#fff;display:grid;place-items:center;font-size:.75rem;font-weight:900}.group-summary-grid{display:grid!important;grid-template-columns:repeat(3,minmax(220px,1fr));gap:1rem;margin:-.8rem 0 1.7rem}.group-summary-card{position:relative!important;min-height:128px!important;border:0!important;border-radius:.25rem!important;background:#7ed957!important;padding:1.1rem 1.4rem!important;display:grid!important;align-content:center!important;gap:.7rem!important;overflow:hidden!important;box-shadow:0 14px 28px rgba(59,154,46,.22)!important;width:min(320px,100%)!important}.group-summary-card::before,.group-summary-card::after{content:"";position:absolute;border-radius:999px;background:rgba(255,255,255,.16);pointer-events:none}.group-summary-card::before{width:150px;height:150px;right:-55px;top:-45px}.group-summary-card::after{width:190px;height:190px;right:-70px;bottom:-100px}.group-summary-card strong{position:relative;z-index:1;display:block;font-size:2rem;line-height:1;color:#000!important;font-weight:700}.group-summary-card small{position:relative;z-index:1;display:block;color:#000!important;font-weight:700}.group-summary-card:hover{transform:none!important}.group-photo,.preview-icon,.group-icon,.sidebar-group-avatar{overflow:hidden}.group-photo img,.preview-icon img,.group-icon img,.sidebar-group-avatar img{width:100%;height:100%;object-fit:cover;border-radius:inherit}.photo-remove{margin-top:.35rem;border:0;background:transparent;color:#ea580c;font-weight:800;padding:0;cursor:pointer}@media(max-width:760px){.group-summary-grid{grid-template-columns:1fr;margin-top:-.6rem}.group-summary-card{width:100%!important}}
    .clean-side-nav .all-groups-control{background:#fff;color:#172033;border-radius:999px;display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:center;box-shadow:0 10px 22px rgba(15,23,42,.08);overflow:hidden}.clean-side-nav .all-groups-control.active{color:#e30000}.clean-side-nav .all-groups-main{min-width:0;border:0!important;background:transparent!important;color:inherit!important;box-shadow:none!important;border-radius:0!important;padding:.9rem .25rem .9rem 1rem!important;display:flex!important;align-items:center!important;gap:.8rem!important;font-size:1rem!important;font-weight:800!important;text-align:left!important;cursor:pointer!important}.clean-side-nav .all-groups-main span{width:24px;text-align:center;font-weight:800}.clean-side-nav .group-expand-toggle{position:static!important;z-index:auto!important;width:38px!important;height:38px!important;margin:0 .3rem 0 0!important;padding:0!important;border-radius:999px!important;background:#fff!important;color:#e30000!important;display:grid!important;place-items:center!important;justify-content:center!important;box-shadow:0 8px 18px rgba(15,23,42,.08)!important}.clean-side-nav .group-expand-toggle:hover,.clean-side-nav .group-expand-toggle:focus,.clean-side-nav .group-expand-toggle:active{background:#fff!important;color:#e30000!important}
    .group-summary-grid.hidden-view{display:none!important}
    .hub-profile{width:50px;height:50px;border-radius:999px;background:#1555d7;color:#fff;display:grid;place-items:center;font-size:1.05rem;font-weight:900;overflow:hidden;box-shadow:0 10px 22px rgba(15,85,215,.18)}.hub-profile img{width:100%;height:100%;object-fit:cover;border-radius:inherit}
    .groups-grid{grid-template-columns:repeat(4,minmax(220px,1fr));gap:2rem;align-items:stretch}.group-card-link{position:relative;overflow:hidden;padding:0!important;min-height:360px!important;border:1px solid #d6dde8!important;border-radius:6px!important;background:#fff!important;box-shadow:0 14px 30px rgba(15,23,42,.08)!important;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}.group-card-link:hover,.group-card-link:focus{transform:translateY(-3px);border-color:#94a3b8!important;box-shadow:0 20px 40px rgba(15,23,42,.12)!important;outline:0}.group-card-link .card-top{min-height:170px;padding:1.25rem;display:grid;place-items:center;background:linear-gradient(135deg,#dff7f4,#b8eee9);border-bottom:1px solid #dbe7ee}.group-card-link:nth-of-type(4n+2) .card-top{background:linear-gradient(135deg,#ffe9ad,#fff6d5)}.group-card-link:nth-of-type(4n+3) .card-top{background:linear-gradient(135deg,#ffc9c9,#ffe3e3)}.group-card-link:nth-of-type(4n+4) .card-top{background:linear-gradient(135deg,#cafbe0,#e7fff0)}.group-card-link .group-icon{width:84px;height:84px;border-radius:10px;font-size:1.3rem;box-shadow:0 12px 24px rgba(15,23,42,.12)}.group-card-link .card-tools{position:absolute;top:.8rem;right:.8rem;margin:0}.group-card-link .activity-pill{background:rgba(255,255,255,.86);box-shadow:0 8px 18px rgba(15,23,42,.08)}.group-card-link h3{margin:1.45rem 1.4rem .5rem!important;text-align:center;font-size:1.12rem!important;font-weight:900;color:#111827}.group-card-link .group-desc{margin:0 1.35rem 1rem!important;min-height:auto!important;text-align:center;color:#3f4652;line-height:1.42}.group-card-link .member-line{justify-content:center;margin:0 1.35rem .85rem;color:#243042}.group-card-link .avatar-stack{display:none}.group-card-link .last-active{margin:0 1.35rem 1.35rem;justify-content:center;background:#f4f4f5}.group-card-link .delete-group-btn{background:#fff;color:#dc2626}.group-card-link .delete-group-btn:hover{background:#fee2e2}
    .manage-group-btn{width:34px;height:34px;border:1px solid #bfdbfe;border-radius:999px;background:#eff6ff;color:#1d4ed8;display:grid;place-items:center;font-size:1rem;line-height:1;cursor:pointer;box-shadow:0 8px 18px rgba(29,78,216,.12)}.manage-group-btn:hover{background:#dbeafe}.manage-panel{border:1px solid #dbe2ef;border-radius:8px;background:#fff;margin:0 0 1.8rem;padding:1rem;box-shadow:0 18px 36px rgba(15,23,42,.08)}.manage-head{display:flex;justify-content:space-between;align-items:start;gap:1rem;margin-bottom:1rem}.manage-head h3,.manage-card h4{margin:0}.manage-head p{margin:.2rem 0 0;color:#64748b}.panel-close-btn{width:38px;height:38px;border:1px solid #e2e8f0;border-radius:8px;background:#fff;color:#e30000;font-weight:900;cursor:pointer}.manage-grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.manage-card{border:1px solid #e5e7eb;border-radius:8px;background:#f8fafc;padding:1rem;display:grid;gap:.8rem;align-content:start}.manage-card.wide{grid-column:auto}.manage-card label{display:grid;gap:.35rem;font-weight:800}.manage-card input[type="text"],.manage-card textarea{width:100%;border:1px solid #cbd5e1;border-radius:8px;background:#fff;padding:.72rem .8rem;font-size:1rem;outline:0}.manage-photo{width:96px;height:96px;border:0;border-radius:12px;color:#fff;display:grid;place-items:center;font-size:1.35rem;font-weight:900;overflow:hidden;cursor:pointer}.manage-photo img{width:100%;height:100%;object-fit:cover}.manage-actions-row{display:flex;flex-wrap:wrap;gap:.55rem}.manage-actions-row button,.remove-member-btn{border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;padding:.55rem .75rem;font-weight:800;cursor:pointer}.manage-actions-row button:last-child,.remove-member-btn{color:#dc2626;border-color:#fecaca}.segmented-control{display:grid;grid-template-columns:1fr 1fr;gap:.45rem}.segmented-control button{border:1px solid #cbd5e1;border-radius:999px;background:#fff;color:#334155;min-height:42px;font-weight:800;cursor:pointer}.segmented-control button.active{background:#0f49b8;border-color:#0f49b8;color:#fff}.toggle-row{display:flex!important;grid-template-columns:none!important;align-items:center;gap:.55rem;color:#334155}.compact-list{max-height:220px}.inline-check{display:flex!important;grid-template-columns:none!important;align-items:center;gap:.35rem;font-size:.88rem;color:#334155}
    .group-card-link{width:min(340px,100%)!important;min-height:0!important;display:block!important;padding:0!important;background:#fff!important;border-radius:4px!important;overflow:hidden!important}.group-card-link .card-top{height:255px!important;min-height:255px!important;padding:0!important;display:block!important;background:#fff!important;border-bottom:1px solid #e5e7eb!important;overflow:hidden!important}.group-card-link .group-card-photo{width:100%!important;height:100%!important;display:block!important;background-color:#fff!important;background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important;transform:scale(1.08);transform-origin:center}.group-card-link .group-icon{width:100%!important;height:100%!important;border-radius:0!important;font-size:3rem!important;box-shadow:none!important}.group-card-link h3{margin:0!important;padding:.85rem .9rem!important;text-align:left!important;font-size:1rem!important;line-height:1.25!important;font-weight:700!important;color:#0067a8!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.group-card-link .card-tools,.group-card-link .group-desc,.group-card-link .member-line,.group-card-link .last-active{display:none!important}
    .sidebar-backdrop,
    .sidebar-backdrop:hover,
    .sidebar-backdrop:focus,
    .sidebar-backdrop:active {
      background: transparent !important;
      box-shadow: none !important;
      filter: none !important;
    }
    /* Final Office Suite workspace skin */
    :host{background:#eef2fa}.sync-shell{grid-template-columns:178px minmax(0,1fr);background:#f7f9ff;border:0;border-radius:0}.sync-sidebar{background:#061d53;border:0;padding:1.25rem .7rem;gap:1rem}.hub-brand{grid-template-columns:1fr;padding:.25rem .6rem}.hub-profile{display:none}.hub-brand strong{color:#fff;font-size:1rem}.hub-brand div:after{content:'Enterprise Edition';display:block;color:#aabbdc;font-size:.64rem}.clean-side-nav{gap:.2rem}.clean-side-nav button,.clean-side-nav .side-link,.clean-side-nav .all-groups-control{background:transparent!important;color:#aabbdc!important;box-shadow:none!important;border-radius:4px!important;padding:.62rem .7rem!important;font-size:.76rem!important}.clean-side-nav button.active,.clean-side-nav .all-groups-control.active{background:#173a7c!important;color:#fff!important}.sidebar-group-list a{background:#102e69;color:#dbeafe;box-shadow:none}.sync-main{padding:0 1.2rem 2rem;background:#f7f9ff}.sync-topbar{display:grid!important;height:52px;grid-template-columns:auto minmax(220px,360px) 1fr;border-bottom:1px solid #d9e0ee}.sync-topbar h1{font-size:1rem}.sync-topbar .group-search{height:32px;background:#eef2ff;border:1px solid #d5ddeb}.top-actions{font-size:.8rem;color:#2563eb}.clean-breadcrumb,.clean-title-row,.clean-actions,.groups-section-title{display:none!important}.overview-head{display:flex!important;padding:1.25rem 0 1rem}.overview-head h2{font-size:1.45rem;font-weight:800}.overview-head p{font-size:.75rem}.create-btn{min-height:34px;border-radius:6px;font-size:.72rem}.group-summary-grid{display:none!important}.groups-grid{grid-template-columns:repeat(3,minmax(190px,1fr));gap:.7rem}.group-card-link{width:auto!important;min-height:178px!important;display:grid!important;grid-template-rows:auto auto 1fr!important;border:1px solid #d6ddeb!important;border-radius:8px!important;box-shadow:none!important;background:#fff!important}.group-card-link .card-top{height:auto!important;min-height:0!important;padding:1rem!important;display:flex!important;background:#fff!important;border:0!important}.group-card-link .group-card-photo,.group-card-link .group-icon{width:34px!important;height:34px!important;border-radius:7px!important;transform:none!important;font-size:.75rem!important;box-shadow:none!important}.group-card-link h3{padding:.15rem 1rem .25rem!important;text-align:left!important;font-size:.88rem!important;color:#0f172a!important}.group-card-link .card-top:after{content:'Manage updates, planning, and collaboration for this group.';margin-left:.7rem;color:#526579;font-size:.68rem;line-height:1.25}.group-card-link .card-tools,.group-card-link .group-desc,.group-card-link .member-line,.group-card-link .last-active{display:none!important}.group-card-link:after{content:'View workspace  ›';padding:.55rem 1rem;border-top:1px solid #eef1f6;color:#2563eb;font-size:.68rem;font-weight:800}.manage-panel{border:1px solid #d5ddeb;border-radius:8px;background:#fff;box-shadow:0 14px 32px rgba(15,23,42,.08)}.manage-card{border-color:#d5ddeb;background:#eef3ff}.manage-card.wide{grid-column:span 2}@media(max-width:900px){.sync-shell{grid-template-columns:1fr}.sync-sidebar{display:none}.groups-grid{grid-template-columns:repeat(2,minmax(180px,1fr))}}@media(max-width:560px){.groups-grid{grid-template-columns:1fr}}
    :host{display:block!important;min-height:calc(100vh - 92px)!important;background:#eef2fa!important}.sync-shell{display:grid!important;grid-template-columns:178px minmax(0,1fr)!important;min-height:calc(100vh - 92px)!important;border:0!important;border-radius:0!important;background:#f7f9ff!important}.sync-sidebar{background:#061d53!important;border:0!important;padding:1.25rem .7rem!important}.hub-profile{display:none!important}.hub-brand{grid-template-columns:1fr!important;padding:.25rem .6rem!important}.hub-brand strong{color:#fff!important;font-size:1rem!important}.hub-brand div:after{content:'Enterprise Edition';display:block;color:#aabbdc;font-size:.64rem}.clean-side-nav button,.clean-side-nav .side-link,.clean-side-nav .all-groups-control{background:transparent!important;color:#aabbdc!important;box-shadow:none!important;border-radius:4px!important;padding:.62rem .7rem!important;font-size:.76rem!important}.clean-side-nav button.active,.clean-side-nav .all-groups-control.active{background:#173a7c!important;color:#fff!important}.sync-main{padding:0 1.2rem 2rem!important;background:#f7f9ff!important}.sync-topbar{display:grid!important;height:52px!important;grid-template-columns:auto minmax(220px,360px) 1fr!important;border-bottom:1px solid #d9e0ee!important}.sync-topbar h1{font-size:1rem!important}.sync-topbar .group-search{height:32px!important;background:#eef2ff!important;border:1px solid #d5ddeb!important}.clean-breadcrumb,.clean-title-row,.clean-actions,.groups-section-title{display:none!important}.overview-head{display:flex!important;padding:1.25rem 0 1rem!important}.overview-head h2{font-size:1.45rem!important;font-weight:800!important}.overview-head p{font-size:.75rem!important}.create-btn{min-height:34px!important;border-radius:6px!important;font-size:.72rem!important}.group-summary-grid{display:none!important}.groups-grid{grid-template-columns:repeat(3,minmax(190px,1fr))!important;gap:.7rem!important}.group-card-link{width:auto!important;min-height:178px!important;display:grid!important;grid-template-rows:auto auto 1fr!important;border:1px solid #d6ddeb!important;border-radius:8px!important;box-shadow:none!important;background:#fff!important}.group-card-link .card-top{height:auto!important;min-height:0!important;padding:1rem!important;display:flex!important;background:#fff!important;border:0!important}.group-card-link .group-card-photo,.group-card-link .group-icon{width:34px!important;height:34px!important;border-radius:7px!important;transform:none!important;font-size:.75rem!important;box-shadow:none!important}.group-card-link h3{padding:.15rem 1rem .25rem!important;text-align:left!important;font-size:.88rem!important;color:#0f172a!important}.group-card-link .card-top:after{content:'Manage updates, planning, and collaboration for this group.';margin-left:.7rem;color:#526579;font-size:.68rem;line-height:1.25}.group-card-link .card-tools,.group-card-link .group-desc,.group-card-link .member-line,.group-card-link .last-active{display:none!important}.group-card-link:after{content:'View workspace  ›';padding:.55rem 1rem;border-top:1px solid #eef1f6;color:#2563eb;font-size:.68rem;font-weight:800}.manage-panel{border:1px solid #d5ddeb!important;border-radius:8px!important;background:#fff!important;box-shadow:0 14px 32px rgba(15,23,42,.08)!important}@media(max-width:900px){.sync-shell{display:block!important}.sync-sidebar{display:none!important}.groups-grid{grid-template-columns:repeat(2,minmax(180px,1fr))!important}}@media(max-width:560px){.groups-grid{grid-template-columns:1fr!important}}
    /* Make this route a full-screen workspace, matching the supplied Office Suite reference. */
    :host { display: block !important; width: 100% !important; min-height: 100vh !important; background: #f7f9ff !important; }
    .sync-shell { width: 100% !important; min-height: 100vh !important; }
    /* Keep the reference desktop workspace even when browser zoom makes the CSS viewport narrow. */
    @media(max-width:900px){
      .sync-shell{display:grid!important;grid-template-columns:178px minmax(0,1fr)!important;min-height:calc(100vh - 92px)!important}
      .sync-sidebar{display:grid!important;position:static!important;transform:none!important;width:auto!important;box-shadow:none!important}
      .groups-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:.7rem!important}
      .sync-main{padding:0 .8rem 1rem!important}
      .overview-head{display:flex!important}
    }
    /* Clean, aligned left navigation panel. */
    .sync-sidebar{box-sizing:border-box!important;overflow:hidden!important;align-content:start!important;grid-template-rows:auto 1fr auto!important;gap:1.25rem!important;padding:2rem .9rem 1.25rem!important}
    .hub-brand{width:100%!important;min-width:0!important;padding:0 .35rem!important}
    .hub-brand strong{display:block!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;color:#fff!important;font-size:1.05rem!important}
    .clean-side-nav{display:grid!important;width:100%!important;min-width:0!important;gap:.35rem!important;align-content:start!important}
    .clean-side-nav button,.clean-side-nav .side-link{box-sizing:border-box!important;width:100%!important;min-width:0!important;min-height:44px!important;padding:.7rem .75rem!important;border-radius:6px!important;display:flex!important;align-items:center!important;gap:.6rem!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}
    .clean-side-nav .all-groups-control{box-sizing:border-box!important;width:100%!important;min-width:0!important;display:flex!important;align-items:center!important;gap:.25rem!important;padding:0!important;border-radius:6px!important;overflow:hidden!important}
    .clean-side-nav .all-groups-main{flex:1 1 auto!important;width:auto!important;min-width:0!important;justify-content:flex-start!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}
    .clean-side-nav .group-expand-toggle{flex:0 0 34px!important;width:34px!important;height:34px!important;min-height:34px!important;padding:0!important;border-radius:50%!important;display:grid!important;place-items:center!important}
    .sidebar-group-list{width:100%!important;min-width:0!important;max-width:100%!important;overflow:hidden!important;padding:.15rem 0!important}
    .sidebar-group-list a{box-sizing:border-box!important;width:100%!important;min-width:0!important;display:flex!important;align-items:center!important;gap:.55rem!important;padding:.65rem .7rem!important;border-radius:6px!important;overflow:hidden!important}
    .sidebar-group-list a>span:last-child{flex:1 1 auto!important;min-width:0!important;max-width:none!important;overflow:visible!important;text-overflow:clip!important;white-space:normal!important;overflow-wrap:anywhere!important;line-height:1.2!important}
    .sidebar-group-list a,.sidebar-group-list a span,.sidebar-group-list a>span:last-child{color:#fff!important}
    .sidebar-group-avatar{flex:0 0 30px!important;width:30px!important;height:30px!important}
    .side-nav{display:none!important}
    .side-footer{width:100%!important;min-width:0!important;gap:.55rem!important;padding-top:1rem!important}
    .side-footer button{box-sizing:border-box!important;width:100%!important;min-height:42px!important;justify-content:flex-start!important;padding:.65rem .8rem!important;border-radius:999px!important;white-space:nowrap!important}
  `]
})
export class AccountGroupsPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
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
  allGroupsExpanded = true;
  activeMenu: GroupsMenu = 'groups';
  groups: GroupItem[] = [];
  employees: EmployeeItem[] = [];
  invites: GroupInviteItem[] = [];
  hasGroupLicensePlans = false;
  private adminEmails = new Set<string>();
  groupSearch = '';
  employeeSearch = '';
  memberSearch = '';
  employeePickerOpen = false;
  selectedEmployee: EmployeeItem | null = null;
  createPanelOpen = false;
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
  deletingGroupId = 0;
  deletingMemberId = 0;
  acceptingInviteId = 0;
  deletingInviteId = 0;
  managingGroupId = 0;
  manageGroupName = '';
  manageGroupAbout = '';
  managePrivacy: GroupPrivacy = 'closed';
  manageRequireAdminApproval = true;
  manageOnlyAdminsCanPost = false;
  manageMuteByDefault = false;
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

  get filteredGroups(): GroupItem[] {
    const q = this.groupSearch.trim().toLowerCase();
    if (!q) return this.groups;
    return this.groups.filter((group) =>
      `${group.name} ${group.about ?? ''} ${group.privacy ?? ''}`.toLowerCase().includes(q)
    );
  }

  get pendingGroupInvites(): GroupInviteItem[] {
    return this.invites.filter((invite) => !invite.isAccepted);
  }

  get pendingGroupInviteCount(): number {
    return this.pendingGroupInvites.length;
  }

  get acceptedGroupInvites(): GroupInviteItem[] {
    return this.invites.filter((invite) => invite.isAccepted);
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
    this.load();
  }

  openSidebar(): void {
    this.sidebarOpen = true;
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  toggleAllGroupsList(event: Event): void {
    event.stopPropagation();
    this.allGroupsExpanded = !this.allGroupsExpanded;
  }

  showMenu(menu: GroupsMenu): void {
    this.activeMenu = menu;
    this.closeSidebar();
  }

  openAllGroupsChat(): void {
    const firstGroup = this.filteredGroups[0] ?? this.groups[0];
    if (!firstGroup) {
      this.showMenu('groups');
      return;
    }

    this.closeSidebar();
    this.router.navigate(['/account/groups', firstGroup.groupId, 'chat']);
  }

  load(forceRefresh = false): void {
    this.loading = true;
    this.error = '';
    this.api.getGroups(forceRefresh).subscribe({
      next: (groups) => {
        this.groups = groups;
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
      onlyAdminsCanPost: this.onlyAdminsCanPost,
      muteByDefault: this.muteByDefault,
      privacy: this.privacy,
      color: this.groupColor,
      groupPhotoDataUrl: this.groupPhotoDataUrl || null
    }).subscribe({
      next: (group) => {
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
    this.manageOnlyAdminsCanPost = group.onlyAdminsCanPost;
    this.manageMuteByDefault = group.muteByDefault;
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
      onlyAdminsCanPost: this.manageOnlyAdminsCanPost,
      muteByDefault: this.manageMuteByDefault,
      privacy: this.managePrivacy,
      color: group.color,
      groupPhotoDataUrl: this.manageGroupPhotoDataUrl || null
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
    this.onlyAdminsCanPost = false;
    this.muteByDefault = false;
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
