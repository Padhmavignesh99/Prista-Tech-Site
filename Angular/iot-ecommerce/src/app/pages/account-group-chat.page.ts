import { CommonModule } from '@angular/common';
import { ApplicationRef, ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { GroupChatRealtimeService } from '../core/group-chat-realtime.service';
import { EmployeeItem, GroupChatMessageItem, GroupItem } from '../core/models';
import { ToastService } from '../core/toast.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';

type GroupPrivacy = 'closed' | 'open';

interface ChatMessage {
  id: number;
  author: string;
  role: string;
  time: string;
  text: string;
  mine?: boolean;
}

@Component({
  selector: 'app-account-group-chat-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="chat-shell">
      <aside class="group-pane">
        <header class="group-pane-head">
          <h2>{{ userGroupTitle() }}</h2>
          <div class="pane-actions">
            <button type="button" aria-label="Close group chat page" (click)="closeGroupChatPage()">&#10005;</button>
          </div>
        </header>

        <label class="group-search">
          <span aria-hidden="true">&#128269;</span>
          <input type="text" name="chatSearch" placeholder="Search or start a new chat" [(ngModel)]="search" />
        </label>

        <section class="group-list" aria-label="Groups">
          @for (item of filteredGroups; track item.groupId) {
          <article class="group-list-item" [class.active]="item.groupId === groupId && chatOpen" (click)="selectGroup(item)">
            <span class="group-avatar">
              @if (item.groupPhotoDataUrl) {
                <img [src]="item.groupPhotoDataUrl" alt="" />
              } @else {
                {{ initialsFromName(item.name || 'Group') }}
              }
            </span>
            <div class="group-copy">
              <strong>{{ item.name || 'Group Chat' }}</strong>
              <small>{{ item.groupId === groupId ? latestPreview : groupSummary(item) }}</small>
            </div>
            <div class="group-item-actions">
              @if (item.groupId === groupId) {
                <time>{{ latestTime || 'Now' }}</time>
              }
            </div>
          </article>
          }
        </section>
      </aside>

      @if (chatOpen) {
      <main class="chat-main">
        <header class="chat-top">
          <button type="button" class="back-btn" (click)="closeChat()" aria-label="Back to group overview">&#8592;</button>
          <span class="channel-icon">
            @if (group?.groupPhotoDataUrl) {
              <img [src]="group?.groupPhotoDataUrl" alt="" />
            } @else {
              {{ initialsFromName(group?.name || 'Group') }}
            }
          </span>
          <div
            class="chat-title"
            [class.clickable]="group?.canManageMembers"
            [attr.role]="group?.canManageMembers ? 'button' : null"
            [attr.tabindex]="group?.canManageMembers ? 0 : null"
            (click)="openSettingsFromTitle()"
            (keydown.enter)="openSettingsFromTitle()"
            (keydown.space)="openSettingsFromTitle()">
            <h1>{{ group?.name || 'Group Chat' }}</h1>
            <p>{{ visibleMembers.length || group?.employeeCount || 0 }} members, {{ activeCount }} online</p>
          </div>
          <div class="header-actions">
            <span aria-hidden="true">&#128222;</span>
            <span aria-hidden="true">&#128269;</span>
          </div>
        </header>

        <section #messageList class="message-list" aria-label="Messages">
          <div class="date-pill">{{ todayLabel }}</div>
          <div class="secure-pill">Messages and group updates appear here for everyone in this group.</div>
          <div class="system-pill">{{ group?.name || 'Group' }} created this group</div>
          <div class="system-pill">{{ auth.currentUser() || 'You' }} joined this group</div>

          @if (loading) {
            <p class="status">Loading chat...</p>
          } @else if (filteredMessages.length === 0) {
            <p class="status">No messages yet. Start the group conversation.</p>
          } @else {
            @for (message of filteredMessages; track message.id) {
              <article class="message-row" [class.mine]="message.mine">
                <span class="message-avatar">{{ initialsFromText(message.author) }}</span>
                <div class="message-body">
                  <strong class="message-author">{{ message.author }}</strong>
                  <p>{{ message.text }}</p>
                  <small class="message-time">
                    {{ message.time }}
                    @if (message.mine) { <span>&#10003;&#10003;</span> }
                  </small>
                </div>
              </article>
            }
          }
        </section>

        @if (canPostInCurrentGroup) {
          <form class="composer" (ngSubmit)="sendMessage()">
            <button type="button" class="tool-btn" aria-label="Emoji">&#9786;</button>
            <div class="message-input">
              <input type="text" name="draft" placeholder="Message" [(ngModel)]="draft" />
              <span aria-hidden="true">&#128206;</span>
              <span aria-hidden="true">&#128247;</span>
            </div>
            <button type="submit" class="send-btn" [disabled]="sending" [attr.aria-label]="draft.trim() ? 'Send message' : 'Voice message'">
              {{ sending ? '...' : (draft.trim() ? 'Send' : 'Mic') }}
            </button>
          </form>
        } @else {
          <div class="composer locked-composer" role="status">
            <strong>only admin chat only</strong>
          </div>
        }
      </main>
      } @else {
      <main class="empty-chat">
        <div>
          <span class="empty-logo">PT</span>
          <h1>{{ userGroupTitle() }}</h1>
          <p>Select a group from the list to open the chat.</p>
        </div>
      </main>
      }

      @if (settingsGroup) {
        <aside class="chat-settings-panel" aria-label="Group settings">
          <header>
            <div>
              <h2>Group Settings</h2>
              <p>{{ settingsGroup.name }}</p>
            </div>
            <button type="button" aria-label="Close settings" (click)="closeGroupSettings()">&#10005;</button>
          </header>

          <section class="settings-section">
            <h3>Group Details</h3>
            <input #settingsPhotoInput type="file" accept="image/*" hidden (change)="onSettingsGroupPhotoSelected($event)" />
            <button type="button" class="settings-photo" [style.background]="settingsGroup.color || fallbackGroupColor(settingsGroup.groupId)" (click)="settingsPhotoInput.click()" aria-label="Update group image">
              @if (settingsGroupPhotoDataUrl) {
                <img [src]="settingsGroupPhotoDataUrl" alt="" />
              } @else {
                <span>{{ initialsFromName(settingsGroupName || settingsGroup.name) }}</span>
              }
            </button>
            <div class="settings-photo-actions">
              <button type="button" (click)="settingsPhotoInput.click()">Add / Update Image</button>
              <button type="button" (click)="clearSettingsGroupPhoto(settingsPhotoInput)">Delete Image</button>
            </div>
            <label>
              <span>Group Name</span>
              <input type="text" name="settingsGroupName" [(ngModel)]="settingsGroupName" />
            </label>
            <label>
              <span>About</span>
              <textarea name="settingsGroupAbout" rows="3" [(ngModel)]="settingsGroupAbout"></textarea>
            </label>
          </section>

          <section class="settings-section">
            <h3>Chat & Visibility</h3>
            <label class="settings-select-field">
              <span>Group chat setting</span>
              <select name="settingsChatMode" [(ngModel)]="settingsOnlyAdminsCanPost">
                <option [ngValue]="true">Admin Only Chat</option>
                <option [ngValue]="false">Allow All to Chat</option>
              </select>
            </label>
            <label class="settings-select-field">
              <span>Group visible setting</span>
              <select name="settingsVisibility" [(ngModel)]="settingsPrivacy">
                <option value="open">Public</option>
                <option value="closed">Private</option>
              </select>
            </label>
            <label class="settings-select-field">
              <span>Group permission setting</span>
              <select name="settingsApproval" [(ngModel)]="settingsRequireAdminApproval">
                <option [ngValue]="true">Require admin approval</option>
                <option [ngValue]="false">Allow members directly</option>
              </select>
            </label>
            <label class="settings-select-field">
              <span>New member message setting</span>
              <select name="settingsMute" [(ngModel)]="settingsMuteByDefault">
                <option [ngValue]="false">Allow new members to chat</option>
                <option [ngValue]="true">Mute new members by default</option>
              </select>
            </label>
            <button type="button" class="settings-save" (click)="saveSettingsGroup()" [disabled]="savingSettingsGroup">
              {{ savingSettingsGroup ? 'Saving...' : 'Save Group' }}
            </button>
          </section>

          <section class="settings-section">
            <h3>Add Group Member</h3>
            <input type="text" name="settingsMemberSearch" placeholder="Search employee name or email" [(ngModel)]="settingsMemberSearch" />
            <div class="settings-member-list">
              @for (emp of settingsFilteredMembers; track emp.empId) {
                <label class="settings-member-row" [class.selected]="isSettingsMemberSelected(emp.empId)">
                  <input type="checkbox" [checked]="isSettingsMemberSelected(emp.empId)" (change)="toggleSettingsMember(emp.empId)" />
                  <span>{{ initials(emp) }}</span>
                  <strong>{{ employeeName(emp) }}</strong>
                </label>
              }
              @if (settingsMemberSearch && settingsFilteredMembers.length === 0) {
                <p>No available employees found.</p>
              }
            </div>
            <button type="button" class="settings-save" (click)="addSettingsMembers()" [disabled]="addingSettingsMembers || settingsAddMemberIds.size === 0">
              {{ addingSettingsMembers ? 'Sending...' : 'Send Invite Requests' }}
            </button>
          </section>

          <section class="settings-section">
            <h3>Current Members</h3>
            <div class="settings-member-list">
              @for (emp of settingsMembers; track emp.empId) {
                <div class="settings-member-row selected">
                  <span>{{ initials(emp) }}</span>
                  <strong>{{ employeeName(emp) }}</strong>
                  <label>
                    <input type="checkbox" [checked]="isSettingsAdmin(emp.empId)" (change)="toggleSettingsAdmin(emp.empId)" />
                    Admin
                  </label>
                  <button type="button" (click)="removeSettingsMember(emp)" [disabled]="deletingSettingsMemberId === emp.empId">
                    {{ deletingSettingsMemberId === emp.empId ? 'Removing...' : 'Delete' }}
                  </button>
                </div>
              }
            </div>
          </section>
        </aside>
      }
    </section>
  `,
  styles: [`
    :host{display:block;height:calc(100vh - 92px);max-height:calc(100vh - 92px);margin:-1.5rem;background:#fff;color:#0f172a;overflow:hidden}
    .chat-shell{position:relative;width:100%;height:100%;display:grid;grid-template-columns:360px minmax(0,1fr);background:#fff;overflow:hidden}
    .group-pane{min-width:0;background:#fff;border-right:1px solid #bfdbfe;display:grid;grid-template-rows:auto auto minmax(0,1fr);overflow:hidden}
    .group-pane-head{height:72px;display:flex;align-items:center;justify-content:space-between;padding:0 1.45rem;background:#fbfdff}
    .group-pane-head h2{margin:0;color:#0284c7;font-size:1.45rem;font-weight:800}
    .pane-actions{display:flex;gap:.7rem;color:#0284c7;font-size:1.4rem;font-weight:800}.pane-actions button{width:34px;height:34px;border:0;border-radius:999px;background:#fff;color:#0284c7;font-size:1.25rem;font-weight:900;display:grid;place-items:center;cursor:pointer;box-shadow:0 8px 18px rgba(2,132,199,.14)}.pane-actions button:disabled{opacity:.35;cursor:not-allowed}
    .group-search{margin:0 1rem .75rem;height:48px;border-radius:999px;background:#eff8ff;border:1px solid #bde7ff;display:grid;grid-template-columns:42px minmax(0,1fr);align-items:center;padding:0 .8rem;color:#0284c7;box-shadow:0 10px 22px rgba(2,132,199,.10)}
    .group-search input{border:0;background:transparent;outline:0;min-width:0;color:#111b21;font-size:.98rem}
    .group-list{overflow:auto;border-top:1px solid #dff3ff}
    .group-list-item{min-height:76px;display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:.85rem;align-items:center;padding:.7rem 1rem;border-bottom:1px solid #edf0f2;cursor:pointer}
    .group-list-item.active{background:#eff8ff}
    .group-avatar{width:52px;height:52px;border-radius:999px;display:grid;place-items:center;color:#fff;font-weight:900;background:linear-gradient(135deg,#8bd7ff,#0284c7);overflow:hidden}
    .group-avatar img,.channel-icon img{width:100%;height:100%;object-fit:cover;border-radius:inherit}
    .group-avatar.member{background:#dff3ff;color:#075985}
    .group-copy{min-width:0}.group-copy strong,.group-copy small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.group-copy strong{font-size:1rem}.group-copy small,.group-list-item time{color:#667781;font-size:.83rem}.group-item-actions{display:grid;gap:.25rem;justify-items:end}
    .empty-chat{min-width:0;height:100%;display:grid;place-items:center;background:#fff;color:#475569;text-align:center;padding:2rem;border-bottom:6px solid #93c5fd}
    .empty-logo{width:84px;height:84px;border-radius:999px;background:linear-gradient(135deg,#8bd7ff,#0284c7);color:#fff;display:grid;place-items:center;margin:0 auto 1rem;font-size:1.5rem;font-weight:900}
    .empty-chat h1{margin:0;color:#111b21;font-size:1.45rem}.empty-chat p{margin:.5rem 0 0}
    .chat-main{min-width:0;height:100%;display:grid;grid-template-rows:68px minmax(0,1fr) 70px;background:#fff;overflow:hidden}
    .chat-top{background:linear-gradient(90deg,#dff3ff,#bde7ff 54%,#8bd7ff);color:#0f172a;display:grid;grid-template-columns:44px 48px minmax(0,1fr) auto;gap:.85rem;align-items:center;padding:0 clamp(.8rem,2vw,1.4rem);box-shadow:0 1px 2px rgba(2,132,199,.14);z-index:2}
    .back-btn{width:38px;height:38px;border:0;border-radius:999px;background:rgba(255,255,255,.58);color:#075985;font-size:1.7rem;cursor:pointer}
    .channel-icon{width:44px;height:44px;border-radius:999px;color:#075985;background:#fff;display:grid;place-items:center;font-weight:900;border:2px solid rgba(255,255,255,.78);overflow:hidden}
    .chat-title{min-width:0;border-radius:8px;padding:.25rem .45rem}.chat-title.clickable{cursor:pointer}.chat-title.clickable:hover,.chat-title.clickable:focus{background:rgba(255,255,255,.34);outline:0}.chat-title h1{margin:0;color:#0f172a;font-size:1.05rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chat-title p{margin:.12rem 0 0;color:#075985;font-size:.82rem}
    .header-actions{display:flex;align-items:center;gap:1.1rem;color:#075985;font-size:1.16rem}
    .message-list{position:relative;overflow:auto;padding:1rem clamp(.85rem,5vw,5.5rem);display:grid;gap:.55rem;align-content:start;background:#fff}
    .message-list::before{content:none}
    .date-pill,.secure-pill,.system-pill,.status{position:relative;justify-self:center;border-radius:8px;box-shadow:0 1px 1px rgba(11,20,26,.12);font-size:.8rem}
    .date-pill{background:#fff;padding:.45rem .85rem;color:#54656f;text-transform:uppercase}
    .secure-pill{max-width:520px;background:#dff3ff;color:#075985;text-align:center;padding:.55rem .9rem;line-height:1.35}
    .system-pill{background:#fff;color:#667781;padding:.4rem .75rem}
    .status{background:#fff;color:#667781;padding:.65rem .9rem;margin:.4rem 0}
    .message-row{position:relative;display:grid;grid-template-columns:36px minmax(0, min(62vw, 620px));gap:.55rem;align-items:end;justify-content:start}
    .message-row.mine{grid-template-columns:minmax(0, min(62vw, 620px));justify-content:end}
    .message-row.mine .message-avatar{display:none}
    .message-avatar{width:36px;height:36px;background:#dff3ff;color:#075985;font-size:.78rem;align-self:start}
    .message-body{position:relative;background:#fff;border-radius:8px;padding:.45rem .65rem .3rem;box-shadow:0 1px 1px rgba(11,20,26,.14);min-width:110px}
    .message-row:not(.mine) .message-body::before{content:"";position:absolute;left:-7px;top:0;border-top:8px solid #fff;border-left:8px solid transparent}
    .message-row.mine .message-body{background:#dff3ff}
    .message-row.mine .message-body::after{content:"";position:absolute;right:-7px;top:0;border-top:8px solid #dff3ff;border-right:8px solid transparent}
    .message-author{display:block;color:#0284c7;font-size:.82rem;margin-bottom:.15rem}.message-row.mine .message-author{color:#075985}
    .message-body p{margin:0;color:#111b21;line-height:1.38;white-space:pre-wrap;overflow-wrap:anywhere;padding-right:3.3rem}
    .message-time{float:right;margin-top:.1rem;margin-left:.8rem;color:#667781;font-size:.68rem}.message-time span{color:#34b7f1;margin-left:.2rem}
    .composer{background:#fff;display:grid;grid-template-columns:44px minmax(0,1fr) 58px;gap:.55rem;align-items:center;padding:.55rem clamp(.75rem,2vw,1.4rem);box-shadow:0 -1px 2px rgba(15,23,42,.08);z-index:2}
    .tool-btn,.send-btn{border:0;cursor:pointer;display:grid;place-items:center}
    .tool-btn{width:42px;height:42px;border-radius:999px;background:transparent;color:#0284c7;font-size:1.5rem}
    .message-input{height:46px;border-radius:999px;background:#fff;display:grid;grid-template-columns:minmax(0,1fr) 32px 32px;gap:.2rem;align-items:center;padding:0 .55rem 0 1rem;color:#54656f}
    .message-input input{border:0;outline:0;min-width:0;font-size:1rem;background:transparent;color:#111b21}
    .send-btn{min-width:54px;height:44px;border-radius:999px;background:#0284c7;color:#fff;font-weight:800;padding:0 .8rem}.send-btn:disabled{opacity:.7;cursor:wait}
    .locked-composer{grid-template-columns:1fr!important;place-items:center;min-height:62px}
    .locked-composer strong{display:inline-flex;align-items:center;justify-content:center;min-height:42px;border-radius:999px;background:#fff;color:#0284c7;padding:0 1.4rem;font-size:1rem;font-weight:900;box-shadow:0 8px 18px rgba(15,23,42,.08)}
    .chat-settings-panel{position:absolute;z-index:5;top:0;right:0;width:min(520px,94vw);height:100%;background:#fff;border-left:1px solid #bde7ff;box-shadow:-18px 0 36px rgba(15,23,42,.18);overflow:auto;padding:1rem;display:grid;align-content:start;gap:1rem}.chat-settings-panel header{display:flex;justify-content:space-between;align-items:start;gap:1rem;border-bottom:1px solid #dff3ff;padding-bottom:.85rem}.chat-settings-panel h2,.chat-settings-panel h3{margin:0}.chat-settings-panel header p{margin:.2rem 0 0;color:#667781}.chat-settings-panel header button{width:38px;height:38px;border:1px solid #bde7ff;border-radius:8px;background:#fff;color:#0284c7;font-weight:900;cursor:pointer}.settings-section{border:1px solid #bde7ff;border-radius:8px;background:#f6fbff;padding:1rem;display:grid;gap:.8rem}.settings-section>label{display:grid;gap:.35rem;font-weight:800}.settings-section input[type="text"],.settings-section textarea,.settings-section select{width:100%;border:1px solid #bde7ff;border-radius:8px;background:#fff;padding:.72rem .8rem;font-size:1rem;outline:0}.settings-section select{min-height:46px;color:#0f172a;font-weight:800;cursor:pointer}.settings-select-field span{color:#28465a}.settings-photo{width:96px;height:96px;border:0;border-radius:14px;color:#fff;display:grid;place-items:center;font-size:1.35rem;font-weight:900;overflow:hidden;cursor:pointer}.settings-photo img{width:100%;height:100%;object-fit:cover}.settings-photo-actions{display:flex;flex-wrap:wrap;gap:.55rem}.settings-photo-actions button,.settings-member-row button{border:1px solid #bde7ff;border-radius:8px;background:#fff;color:#0284c7;padding:.55rem .75rem;font-weight:800;cursor:pointer}.settings-photo-actions button:last-child,.settings-member-row button{color:#dc2626;border-color:#fecaca}.settings-save{border:0;border-radius:8px;background:#0284c7;color:#fff;min-height:46px;font-weight:900;cursor:pointer}.settings-save:disabled{opacity:.6;cursor:not-allowed}.settings-member-list{display:grid;gap:.45rem;max-height:220px;overflow:auto}.settings-member-row{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto auto;align-items:center;gap:.55rem;border:1px solid #bde7ff;border-radius:8px;background:#fff;padding:.55rem}.settings-member-row>span{width:34px;height:34px;border-radius:999px;background:#dff3ff;color:#075985;display:grid;place-items:center;font-size:.75rem;font-weight:900}.settings-member-row strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.settings-member-row.selected{border-color:#8bd7ff;background:#eff8ff}.settings-member-row label{display:flex;align-items:center;gap:.35rem;color:#334155;font-size:.9rem}
    @media(max-width:1020px){.chat-shell{grid-template-columns:300px minmax(0,1fr)}.group-pane-head{padding:0 1rem}.group-list-item{padding:.65rem .8rem}}
    @media(max-width:760px){:host{height:calc(100vh - 80px);max-height:calc(100vh - 80px);margin:-1rem}.chat-shell{grid-template-columns:1fr}.group-pane{display:none}.chat-top{grid-template-columns:38px 42px minmax(0,1fr) auto;padding:0 .65rem}.header-actions{gap:.75rem}.message-list{padding:.85rem}.message-row{grid-template-columns:32px minmax(0,1fr)}.message-row.mine{grid-template-columns:minmax(0,1fr)}.composer{grid-template-columns:38px minmax(0,1fr) 50px;padding:.45rem}}
  `]
})
export class AccountGroupChatPageComponent implements OnInit, OnDestroy {
  @ViewChild('messageList') private messageList?: ElementRef<HTMLElement>;

  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly realtime = inject(GroupChatRealtimeService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly appRef = inject(ApplicationRef);
  private readonly zone = inject(NgZone);
  private readonly confirm = inject(ConfirmDialogService);
  readonly auth = inject(AuthService);

  groups: GroupItem[] = [];
  group?: GroupItem;
  employees: EmployeeItem[] = [];
  search = '';
  draft = '';
  loading = true;
  sending = false;
  chatOpen = true;
  messages: ChatMessage[] = [];
  groupId = 0;
  settingsGroupId = 0;
  settingsGroupName = '';
  settingsGroupAbout = '';
  settingsPrivacy: GroupPrivacy = 'closed';
  settingsRequireAdminApproval = true;
  settingsOnlyAdminsCanPost = false;
  settingsMuteByDefault = false;
  settingsGroupPhotoDataUrl = '';
  settingsMemberSearch = '';
  settingsAddMemberIds = new Set<number>();
  settingsAdminIds = new Set<number>();
  savingSettingsGroup = false;
  addingSettingsMembers = false;
  deletingSettingsMemberId = 0;
  private nextOptimisticId = -1;
  private chatRefreshTimer: ReturnType<typeof setInterval> | null = null;
  private realtimeSubscription?: Subscription;

  ngOnInit(): void {
    this.groupId = Number(this.route.snapshot.paramMap.get('groupId') ?? 0);
    this.api.getGroups().pipe(catchError(() => of([] as GroupItem[]))).subscribe({
      next: (groups) => {
        this.groups = groups;
        const selectedGroup = groups.find((item) => item.groupId === this.groupId);
        if (!selectedGroup) {
          this.toast.show('Group chat is available after joining the group.');
          this.router.navigateByUrl('/account/groups');
          return;
        }
        this.openGroupChat(selectedGroup, false);
      },
      error: () => {
        this.toast.show('Unable to load group chat.');
        this.router.navigateByUrl('/account/groups');
      }
    });

  }

  ngOnDestroy(): void {
    this.realtimeSubscription?.unsubscribe();
    void this.realtime.disconnect();
    if (this.chatRefreshTimer) {
      clearInterval(this.chatRefreshTimer);
      this.chatRefreshTimer = null;
    }
  }

  get currentInitial(): string {
    return (this.auth.currentUser().trim()[0] || 'U').toUpperCase();
  }

  get todayLabel(): string {
    return new Date().toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });
  }

  get latestPreview(): string {
    const latest = this.messages[this.messages.length - 1];
    if (!latest) return 'Tap to open group chat';
    return `${latest.mine ? 'You: ' : ''}${latest.text}`;
  }

  get latestTime(): string {
    return this.messages[this.messages.length - 1]?.time ?? '';
  }

  userGroupTitle(): string {
    const name = this.auth.currentUser().trim() || 'UserName';
    return `${name} Group`;
  }

  get filteredGroups(): GroupItem[] {
    const q = this.search.trim().toLowerCase();
    if (!q) return this.groups;
    return this.groups.filter((group) =>
      `${group.name} ${group.about || ''}`.toLowerCase().includes(q));
  }

  get settingsGroup(): GroupItem | undefined {
    return this.groups.find((item) => item.groupId === this.settingsGroupId);
  }

  get settingsMembers(): EmployeeItem[] {
    const ids = new Set((this.settingsGroup?.memberEmployeeIds ?? []).map((id) => Number(id)));
    return this.employees.filter((employee) => ids.has(employee.empId));
  }

  get settingsFilteredMembers(): EmployeeItem[] {
    const q = this.settingsMemberSearch.trim().toLowerCase();
    if (!q) return [];
    const existingIds = new Set((this.settingsGroup?.memberEmployeeIds ?? []).map((id) => Number(id)));
    const pendingIds = new Set((this.settingsGroup?.pendingInviteEmployeeIds ?? []).map((id) => Number(id)));
    return this.employees
      .filter((employee) => !existingIds.has(employee.empId))
      .filter((employee) => !pendingIds.has(employee.empId))
      .filter((employee) => `${employee.empCode} ${employee.firstName} ${employee.lastName ?? ''} ${employee.primaryEmail}`.toLowerCase().includes(q))
      .slice(0, 20);
  }

  get visibleMembers(): EmployeeItem[] {
    const memberIds = new Set((this.group?.memberEmployeeIds ?? []).map((id) => Number(id)));
    const matched = this.employees.filter((employee) => memberIds.has(employee.empId));
    return matched.length > 0 ? matched : this.employees.slice(0, Math.max(1, this.group?.employeeCount ?? 1));
  }

  get activeCount(): number {
    return Math.max(1, Math.min(this.visibleMembers.length, Math.ceil((this.group?.employeeCount ?? 1) / 2)));
  }

  get filteredMessages(): ChatMessage[] {
    const q = this.search.trim().toLowerCase();
    if (!q) return this.messages;
    return this.messages.filter((message) => `${message.author} ${message.role} ${message.text}`.toLowerCase().includes(q));
  }

  get canPostInCurrentGroup(): boolean {
    if (!this.group?.onlyAdminsCanPost) return true;
    if (this.group.canManageMembers) return true;
    const currentEmployeeId = this.currentEmployeeId();
    return currentEmployeeId > 0 && (this.group.adminEmployeeIds ?? []).some((id) => Number(id) === currentEmployeeId);
  }

  sendMessage(): void {
    const text = this.draft.trim();
    if (!text || this.sending || !this.groupId || !this.canPostInCurrentGroup) return;
    const optimisticId = this.nextOptimisticId--;
    const optimisticMessage: ChatMessage = {
      id: optimisticId,
      author: this.auth.currentUser() || this.auth.currentUserEmail() || 'You',
      role: 'You',
      time: this.formatMessageTime(new Date().toISOString()),
      text,
      mine: true
    };
    this.messages = [...this.messages, optimisticMessage];
    this.draft = '';
    this.sending = true;
    this.renderMessages();
    this.api.sendGroupChatMessage(this.groupId, text).subscribe({
      next: (message) => {
        this.messages = this.messages.filter((item) => item.id !== optimisticId);
        this.mergeMessages([message]);
        this.sending = false;
        this.renderMessages();
      },
      error: () => {
        this.messages = this.messages.filter((item) => item.id !== optimisticId);
        this.toast.show('Message was not sent.');
        this.sending = false;
        this.renderMessages();
      }
    });
  }

  closeChat(): void {
    this.cleanupChatConnection();
    this.chatOpen = false;
    this.loading = false;
    this.messages = [];
    this.draft = '';
    this.closeGroupSettings();
  }

  closeGroupChatPage(): void {
    this.cleanupChatConnection();
    this.router.navigateByUrl('/account/groups');
  }

  selectGroup(group: GroupItem): void {
    if (this.chatOpen && this.groupId === group.groupId) {
      this.closeChat();
      return;
    }
    this.openGroupChat(group, true);
  }

  openSettingsForCurrentGroup(): void {
    if (this.group) {
      this.openGroupSettings(undefined, this.group);
    }
  }

  openSettingsFromTitle(): void {
    if (this.group?.canManageMembers) {
      this.openGroupSettings(undefined, this.group);
    }
  }

  openGroupSettings(event: Event | undefined, group: GroupItem): void {
    event?.preventDefault();
    event?.stopPropagation();
    if (!group.canManageMembers) return;
    if (this.employees.length === 0) {
      this.loadMembers();
    }
    this.settingsGroupId = group.groupId;
    this.settingsGroupName = group.name;
    this.settingsGroupAbout = group.about || '';
    this.settingsPrivacy = group.privacy === 'open' ? 'open' : 'closed';
    this.settingsRequireAdminApproval = group.requireAdminApproval;
    this.settingsOnlyAdminsCanPost = group.onlyAdminsCanPost;
    this.settingsMuteByDefault = group.muteByDefault;
    this.settingsGroupPhotoDataUrl = group.groupPhotoDataUrl || '';
    this.settingsMemberSearch = '';
    this.settingsAddMemberIds = new Set<number>();
    this.settingsAdminIds = new Set((group.adminEmployeeIds ?? []).map((id) => Number(id)));
  }

  closeGroupSettings(): void {
    this.settingsGroupId = 0;
    this.settingsAddMemberIds = new Set<number>();
    this.settingsMemberSearch = '';
  }

  onSettingsGroupPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.toast.show('Select an image file for the group photo.');
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.toast.show('Group photo cannot exceed 2 MB.');
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.settingsGroupPhotoDataUrl = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  clearSettingsGroupPhoto(input?: HTMLInputElement): void {
    this.settingsGroupPhotoDataUrl = '';
    if (input) input.value = '';
  }

  saveSettingsGroup(): void {
    const settingsGroup = this.settingsGroup;
    const name = this.settingsGroupName.trim();
    if (!settingsGroup || !name || this.savingSettingsGroup) return;
    this.savingSettingsGroup = true;
    this.api.updateGroup(settingsGroup.groupId, {
      name,
      about: this.settingsGroupAbout.trim(),
      isActive: true,
      adminEmployeeIds: [...this.settingsAdminIds],
      requireAdminApproval: this.settingsRequireAdminApproval,
      onlyAdminsCanPost: this.settingsOnlyAdminsCanPost,
      muteByDefault: this.settingsMuteByDefault,
      privacy: this.settingsPrivacy,
      color: settingsGroup.color,
      groupPhotoDataUrl: this.settingsGroupPhotoDataUrl || null
    }).subscribe({
      next: (updated) => {
        this.upsertGroup(updated);
        this.openGroupSettings(undefined, updated);
        this.savingSettingsGroup = false;
        this.toast.show(`${updated.name} updated.`);
      },
      error: (err) => {
        this.savingSettingsGroup = false;
        this.toast.show(this.formatApiError(err?.error) || 'Failed to update group.');
      }
    });
  }

  addSettingsMembers(): void {
    const settingsGroup = this.settingsGroup;
    if (!settingsGroup || this.addingSettingsMembers || this.settingsAddMemberIds.size === 0) return;
    const employees = this.employees.filter((employee) => this.settingsAddMemberIds.has(employee.empId));
    if (employees.length === 0) return;
    this.addingSettingsMembers = true;
    forkJoin(
      employees.map((employee) =>
        this.api.sendGroupInvite(settingsGroup.groupId, employee.primaryEmail, employee.empId)
          .pipe(catchError(() => of(null)))
      )
    ).subscribe({
      next: (results) => {
        const sentCount = results.filter(Boolean).length;
        this.settingsAddMemberIds = new Set<number>();
        this.addingSettingsMembers = false;
        this.refreshGroupsAfterInvites(settingsGroup.groupId);
        this.toast.show(sentCount > 0
          ? `${sentCount} group invite request${sentCount === 1 ? '' : 's'} sent.`
          : 'Unable to send invite requests.');
      },
      error: () => {
        this.addingSettingsMembers = false;
        this.toast.show('Failed to send group invite requests.');
      }
    });
  }

  private refreshGroupsAfterInvites(groupId: number): void {
    this.api.getGroups(true).pipe(catchError(() => of([] as GroupItem[]))).subscribe({
      next: (groups) => {
        this.groups = groups;
        const updated = groups.find((item) => item.groupId === groupId);
        if (updated) {
          this.group = updated;
          this.openGroupSettings(undefined, updated);
        }
      }
    });
  }

  async removeSettingsMember(employee: EmployeeItem): Promise<void> {
    const settingsGroup = this.settingsGroup;
    if (!settingsGroup || this.deletingSettingsMemberId) return;
    const confirmed = await this.confirm.confirm({
      title: 'Delete Member',
      message: `Remove ${this.employeeName(employee)} from ${settingsGroup.name}?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      destructive: true
    });
    if (!confirmed) return;
    this.deletingSettingsMemberId = employee.empId;
    this.api.deleteGroupMember(settingsGroup.groupId, employee.empId).subscribe({
      next: (updated) => {
        this.upsertGroup(updated);
        this.openGroupSettings(undefined, updated);
        this.deletingSettingsMemberId = 0;
        this.toast.show(`${this.employeeName(employee)} removed.`);
      },
      error: (err) => {
        this.deletingSettingsMemberId = 0;
        this.toast.show(this.formatApiError(err?.error) || 'Failed to delete member.');
      }
    });
  }

  toggleSettingsMember(empId: number): void {
    const next = new Set(this.settingsAddMemberIds);
    if (next.has(empId)) {
      next.delete(empId);
      this.settingsAdminIds.delete(empId);
    } else {
      next.add(empId);
    }
    this.settingsAddMemberIds = next;
  }

  isSettingsMemberSelected(empId: number): boolean {
    return this.settingsAddMemberIds.has(empId);
  }

  toggleSettingsAdmin(empId: number): void {
    const next = new Set(this.settingsAdminIds);
    if (next.has(empId)) {
      next.delete(empId);
    } else {
      next.add(empId);
    }
    this.settingsAdminIds = next;
  }

  isSettingsAdmin(empId: number): boolean {
    return this.settingsAdminIds.has(empId);
  }

  initials(employee: EmployeeItem): string {
    return this.initialsFromText(this.employeeName(employee));
  }

  employeeName(employee: EmployeeItem): string {
    return [employee.firstName, employee.lastName].filter(Boolean).join(' ').trim() || employee.primaryEmail;
  }

  groupSummary(group: GroupItem): string {
    return `${group.employeeCount || 0} members`;
  }

  fallbackGroupColor(groupId: number): string {
    const colors = ['#0284c7', '#8bd7ff', '#0284c7', '#075985', '#93c5fd', '#075985'];
    return colors[Math.abs(Number(groupId) || 0) % colors.length] ?? colors[0];
  }

  initialsFromName(name: string): string {
    return this.initialsFromText(name);
  }

  initialsFromText(value: string): string {
    const parts = value.trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? 'G';
    const second = parts.length > 1 ? parts[1]?.[0] : parts[0]?.[1];
    return `${first}${second ?? ''}`.toUpperCase();
  }

  private upsertGroup(group: GroupItem): void {
    const exists = this.groups.some((item) => item.groupId === group.groupId);
    this.groups = (exists
      ? this.groups.map((item) => item.groupId === group.groupId ? group : item)
      : [...this.groups, group]
    ).sort((a, b) => a.name.localeCompare(b.name));
    if (this.group?.groupId === group.groupId) {
      this.group = group;
    }
  }

  private formatApiError(error: unknown): string {
    if (typeof error === 'string') return error;
    if (error && typeof error === 'object') {
      const message = (error as Record<string, unknown>)['message'];
      if (typeof message === 'string') return message;
    }
    return '';
  }

  private toChatMessage(message: GroupChatMessageItem): ChatMessage {
    const mine = message.mine || Number(message.senderUserId) === Number(this.auth.currentUserId());
    return {
      id: message.messageId,
      author: message.senderName || 'Member',
      role: mine ? 'You' : 'Member',
      time: this.formatMessageTime(message.createdAtUtc),
      text: message.message,
      mine
    };
  }

  private loadMembers(): void {
    this.api.getEmployees().pipe(catchError(() => of([] as EmployeeItem[]))).subscribe({
      next: (employees) => {
        this.employees = employees;
      }
    });
  }

  private currentEmployeeId(): number {
    const email = this.auth.currentUserEmail().trim().toLowerCase();
    const employee = this.employees.find((item) => item.primaryEmail.trim().toLowerCase() === email);
    return employee?.empId ?? 0;
  }

  private openGroupChat(group: GroupItem, updateUrl: boolean): void {
    this.cleanupChatConnection();
    this.group = group;
    this.groupId = group.groupId;
    this.chatOpen = true;
    this.loading = true;
    this.messages = [];
    this.draft = '';
    this.loadMembers();
    this.loadMessages(true);
    this.connectRealtime();
    this.startChatRefresh();
    this.renderMessages();
    if (updateUrl) {
      this.router.navigate(['/account/groups', group.groupId, 'chat']);
    }
  }

  private cleanupChatConnection(): void {
    this.realtimeSubscription?.unsubscribe();
    this.realtimeSubscription = undefined;
    void this.realtime.disconnect();
    if (this.chatRefreshTimer) {
      clearInterval(this.chatRefreshTimer);
      this.chatRefreshTimer = null;
    }
  }

  private startChatRefresh(): void {
    if (this.chatRefreshTimer || !this.groupId) return;
    this.chatRefreshTimer = setInterval(() => this.loadMessages(false), 5000);
  }

  private connectRealtime(): void {
    this.realtimeSubscription?.unsubscribe();
    this.realtimeSubscription = this.realtime.incomingMessages$.subscribe((message) => {
      this.zone.run(() => {
        if (message.groupId === this.groupId) {
          this.mergeMessages([message]);
        }
      });
    });
    this.realtime.connect(this.groupId).catch(() => {
      this.startChatRefresh();
    });
  }

  private loadMessages(showNavigationError: boolean): void {
    if (!this.groupId) return;
    const requestedGroupId = this.groupId;
    this.api.getGroupChatMessages(this.groupId).subscribe({
      next: (messages) => {
        this.zone.run(() => {
          if (requestedGroupId !== this.groupId || !this.chatOpen) return;
          this.loading = false;
          this.mergeMessages(messages, false);
          this.renderMessages();
        });
      },
      error: () => {
        this.zone.run(() => {
          if (requestedGroupId !== this.groupId || !this.chatOpen) return;
          this.loading = false;
          this.renderMessages();
          if (showNavigationError) {
            this.toast.show('Unable to load group chat.');
            this.router.navigateByUrl('/account/groups');
          }
        });
      }
    });
  }

  private mergeMessages(items: GroupChatMessageItem[], shouldRender = true): void {
    const byId = new Map(this.messages.map((message) => [message.id, message]));
    for (const item of items) {
      byId.set(item.messageId, this.toChatMessage(item));
    }
    this.messages = [...byId.values()].sort((a, b) => a.id - b.id);
    if (shouldRender) {
      this.renderMessages();
    }
  }

  private renderMessages(): void {
    this.cdr.markForCheck();
    queueMicrotask(() => {
      try {
        this.cdr.detectChanges();
      } catch {
        this.appRef.tick();
      }
      setTimeout(() => this.scrollMessagesToBottom(), 0);
    });
  }

  private scrollMessagesToBottom(): void {
    const el = this.messageList?.nativeElement;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }

  private formatMessageTime(value: string): string {
    const date = value ? new Date(value) : new Date();
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

