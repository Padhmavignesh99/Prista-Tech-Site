import { CommonModule } from '@angular/common';
import { ApplicationRef, ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { AccountContextService } from '../core/account-context.service';
import { GroupCallEvent, GroupCallSignalEvent, GroupChatRealtimeService } from '../core/group-chat-realtime.service';
import { ApiUser, EmployeeItem, GroupChatMessageItem, GroupItem } from '../core/models';
import { ToastService } from '../core/toast.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';

type GroupPrivacy = 'closed' | 'open';

interface ChatMessage {
  id: number;
  author: string;
  role: string;
  time: string;
  createdAtUtc: string;
  text: string;
  attachment?: ChatAttachment;
  mine?: boolean;
  system?: boolean;
  edited?: boolean;
}

interface ChatAttachment {
  kind: 'file' | 'voice';
  name: string;
  type: string;
  size: number;
  dataUrl: string;
  durationSeconds?: number;
}

interface EmojiCategory {
  key: string;
  label: string;
  icon: string;
  emojis: string[];
}

interface SettingsInviteCandidate {
  key: string;
  employeeId: number;
  email: string;
  name: string;
  subtitle: string;
  profileImageDataUrl?: string;
}

@Component({
  selector: 'app-account-group-chat-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="chat-shell" [class.settings-open]="settingsGroup">
      <aside class="group-pane">
        <header class="group-pane-head">
          <h2>{{ userGroupTitle() }}</h2>
          @if (!accountContext.isGroupAccount()) {
            <div class="pane-actions">
              <button type="button" aria-label="Close group chat" (click)="closeGroupChatPage()">&#10005;</button>
            </div>
          }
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
          <span class="channel-icon">
            @if (group?.groupPhotoDataUrl) {
              <img [src]="group?.groupPhotoDataUrl" alt="" />
            } @else {
              {{ initialsFromName(group?.name || 'Group') }}
            }
          </span>
          <div
            class="chat-title"
            [class.clickable]="group"
            [attr.role]="group ? 'button' : null"
            [attr.tabindex]="group ? 0 : null"
            (click)="openSettingsFromTitle()"
            (keydown.enter)="openSettingsFromTitle()"
            (keydown.space)="openSettingsFromTitle()">
            <h1>{{ group?.name || 'Group Chat' }}</h1>
            <p>{{ visibleMembers.length || group?.employeeCount || 0 }} members, {{ activeCount }} online</p>
          </div>
          <div class="header-actions">
            <button type="button" class="header-icon-btn" aria-label="Start call" (click)="toggleCallMenu()">&#9742;</button>
            <span aria-hidden="true">&#128269;</span>
          </div>
          @if (callMenuOpen) {
            <div class="call-menu">
              <strong>Call member</strong>
              <label>
                <span>Member</span>
                <select name="callTarget" [(ngModel)]="selectedCallUserId">
                  @for (member of callableMembers; track member.tenantUserId || member.empId) {
                    <option [ngValue]="member.tenantUserId || 0">
                      {{ employeeName(member) }} - {{ isEmployeeOnline(member) ? 'online' : 'offline' }}
                    </option>
                  }
                </select>
              </label>
              <div class="call-menu-actions">
                <button type="button" (click)="startCall('audio')" [disabled]="!selectedCallUserId">Audio</button>
                <button type="button" (click)="startCall('video')" [disabled]="!selectedCallUserId">Video</button>
              </div>
            </div>
          }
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
              @if (message.system) {
                <div class="system-pill">{{ message.text }}</div>
              } @else {
                <article class="message-row" [class.mine]="message.mine">
                  <span class="message-avatar">{{ initialsFromText(message.author) }}</span>
                  <div class="message-body">
                    <strong class="message-author">{{ message.author }}</strong>
                    @if (editingMessageId === message.id) {
                      <textarea class="message-edit-input" [(ngModel)]="editDraft" rows="2" aria-label="Edit message"></textarea>
                      <div class="message-edit-actions">
                        <button type="button" (click)="cancelEditMessage()">Cancel</button>
                        <button type="button" class="save-edit" (click)="saveEditMessage(message)" [disabled]="savingMessage">Save</button>
                      </div>
                    } @else if (message.attachment) {
                      <div class="attachment-message" [class.voice]="message.attachment.kind === 'voice'">
                        @if (message.attachment.kind === 'voice') {
                          <audio controls [src]="message.attachment.dataUrl"></audio>
                          <span>{{ message.attachment.name }}</span>
                        } @else {
                          <a [href]="message.attachment.dataUrl" [download]="message.attachment.name">
                            <span aria-hidden="true">&#128206;</span>
                            <strong>{{ message.attachment.name }}</strong>
                            <small>{{ formatFileSize(message.attachment.size) }}</small>
                          </a>
                        }
                      </div>
                    } @else {
                      <p>{{ message.text }}</p>
                      @if (message.edited) { <small class="edited-label">Edited</small> }
                    }
                    <small class="message-time">
                      {{ message.time }}
                      @if (message.mine) { <span>&#10003;&#10003;</span> }
                    </small>
                    @if (message.mine && editingMessageId !== message.id) {
                      <div class="message-actions">
                        @if (canEditMessage(message)) {
                          <button type="button" aria-label="Edit message" (click)="startEditMessage(message)">Edit</button>
                        }
                        @if (canDeleteMessage(message)) {
                          <button type="button" aria-label="Delete for everyone" (click)="deleteMessage(message)">Delete for everyone</button>
                        }
                      </div>
                    }
                  </div>
                </article>
              }
            }
          }
        </section>

        @if (canPostInCurrentGroup) {
          <form class="composer" (ngSubmit)="sendMessage()">
            <div class="message-input">
              <button type="button" class="input-icon-btn emoji-btn" aria-label="Emoji" (click)="toggleEmojiPicker()">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8M8.8 9.5h.01M15.2 9.5h.01"/></svg>
              </button>
            @if (emojiPickerOpen) {
              <div class="emoji-picker" aria-label="Emoji picker">
                <label class="emoji-search">
                  <span aria-hidden="true">&#128269;</span>
                  <input type="text" name="emojiSearch" placeholder="Search emoji" [(ngModel)]="emojiSearch" [ngModelOptions]="{standalone:true}" />
                </label>
                <div class="emoji-tabs" aria-label="Emoji categories">
                  @for (category of visibleEmojiCategories; track category.key) {
                    <button type="button" [class.active]="activeEmojiCategory === category.key" [attr.aria-label]="category.label" (click)="selectEmojiCategory(category.key)">
                      {{ category.icon }}
                    </button>
                  }
                </div>
                <div class="emoji-tones" aria-label="Skin tones">
                  @for (tone of emojiToneOptions; track tone.value) {
                    <button type="button" [class.active]="selectedEmojiTone === tone.value" [attr.aria-label]="tone.label" (click)="selectedEmojiTone = tone.value">
                      {{ tone.icon }}
                    </button>
                  }
                </div>
                <strong class="emoji-section-title">{{ emojiCategoryLabel }}</strong>
                <div class="emoji-grid">
                  @for (emoji of filteredEmojiList; track emoji) {
                    <button type="button" (click)="addEmoji(emoji)">{{ emoji }}</button>
                  }
                  @if (filteredEmojiList.length === 0) {
                    <span class="emoji-empty">No emoji found</span>
                  }
                </div>
                <div class="emoji-footer">
                  <span>{{ emojiCategoryLabel }}</span>
                  <button type="button" (click)="clearRecentEmojis()" [disabled]="recentEmojis.length === 0">Clear recent</button>
                </div>
              </div>
            }
              <input type="text" name="draft" placeholder="Message" [(ngModel)]="draft" />
              <input #fileInput type="file" hidden (change)="onFileSelected($event)" />
              <input #cameraInput type="file" accept="image/*" capture="environment" hidden (change)="onFileSelected($event)" />
              <button type="button" class="input-icon-btn" aria-label="Attach document" (click)="requestFileAccess(fileInput)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8.5 12.5 5.8-5.8a3.2 3.2 0 0 1 4.5 4.5l-7.7 7.7a4.7 4.7 0 0 1-6.7-6.7l7.3-7.3a2.8 2.8 0 0 1 4 4l-7.2 7.2a1 1 0 0 1-1.4-1.4l6.5-6.5"/></svg>
              </button>
              <button type="button" class="input-icon-btn" aria-label="Take a photo" (click)="requestFileAccess(cameraInput)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h3l1.3-2h7.4l1.3 2h3v10H4z"/><circle cx="12" cy="13.5" r="3.2"/></svg>
              </button>
            </div>
            <button
              type="button"
              class="send-btn mic-btn composer-mic"
              [class.recording]="recording"
              [disabled]="sending"
              [attr.aria-label]="recording ? 'Stop voice recording' : (draft.trim() ? 'Send message' : 'Record voice message')"
              (click)="draft.trim() ? sendMessage() : toggleRecording()">
              @if (sending) {
                ...
              } @else if (draft.trim()) {
                <span class="send-label">Send</span>
              } @else {
                <span class="mic-icon" aria-hidden="true"></span>
              }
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
            <input #settingsPhotoInput type="file" accept="image/*" hidden [disabled]="!canEditSettings" (change)="onSettingsGroupPhotoSelected($event)" />
            <button type="button" class="settings-photo" [style.background]="settingsGroup.color || fallbackGroupColor(settingsGroup.groupId)" (click)="settingsPhotoInput.click()" [disabled]="!canEditSettings" aria-label="Update group image">
              @if (settingsGroupPhotoDataUrl) {
                <img [src]="settingsGroupPhotoDataUrl" alt="" />
              } @else {
                <span>{{ initialsFromName(settingsGroupName || settingsGroup.name) }}</span>
              }
            </button>
            <div class="settings-photo-actions">
              <button type="button" (click)="settingsPhotoInput.click()" [disabled]="!canEditSettings">Add / Update Image</button>
              <button type="button" (click)="clearSettingsGroupPhoto(settingsPhotoInput)" [disabled]="!canEditSettings">Delete Image</button>
            </div>
            <label>
              <span>Group Name</span>
              <input type="text" name="settingsGroupName" [(ngModel)]="settingsGroupName" [disabled]="!canEditSettings" />
            </label>
            <label>
              <span>About</span>
              <textarea name="settingsGroupAbout" rows="3" [(ngModel)]="settingsGroupAbout" [disabled]="!canEditSettings"></textarea>
            </label>
          </section>

          <section class="settings-section">
            <h3>Chat & Visibility</h3>
            <label class="settings-select-field">
              <span>Group chat setting</span>
              <select name="settingsChatMode" [(ngModel)]="settingsOnlyAdminsCanPost" [disabled]="!canEditSettings">
                <option [ngValue]="true">Admin Only Chat</option>
                <option [ngValue]="false">Allow All to Chat</option>
              </select>
            </label>
            <label class="settings-select-field">
              <span>Group visible setting</span>
              <select name="settingsVisibility" [(ngModel)]="settingsPrivacy" [disabled]="!canEditSettings">
                <option value="open">Public</option>
                <option value="closed">Private</option>
              </select>
            </label>
            <label class="settings-select-field">
              <span>Group permission setting</span>
              <select name="settingsApproval" [(ngModel)]="settingsRequireAdminApproval" [disabled]="!canEditSettings">
                <option [ngValue]="true">Require admin approval</option>
                <option [ngValue]="false">Allow members directly</option>
              </select>
            </label>
            <label class="settings-select-field">
              <span>New member message setting</span>
              <select name="settingsMute" [(ngModel)]="settingsMuteByDefault" [disabled]="!canEditSettings">
                <option [ngValue]="false">Allow new members to chat</option>
                <option [ngValue]="true">Mute new members by default</option>
              </select>
            </label>
          </section>

          @if (canEditSettings) {
          <section class="settings-section">
            <h3>Add Group Member</h3>
            <input type="text" name="settingsMemberSearch" placeholder="Search user name or email" [(ngModel)]="settingsMemberSearch" />
            <div class="settings-member-list">
              @for (candidate of settingsInviteCandidates; track candidate.key) {
                <label class="settings-member-row" [class.selected]="isSettingsInviteSelected(candidate.key)">
                  <input type="checkbox" [checked]="isSettingsInviteSelected(candidate.key)" (change)="toggleSettingsInvite(candidate.key)" />
                  <span>
                    @if (candidate.profileImageDataUrl) {
                      <img [src]="candidate.profileImageDataUrl" alt="" />
                    } @else {
                      {{ initialsFromText(candidate.name || candidate.email) }}
                    }
                  </span>
                  <div class="settings-member-copy">
                    <strong>{{ candidate.name }}</strong>
                    <small>{{ candidate.subtitle }}</small>
                  </div>
                </label>
              }
              @if (settingsMemberSearch && settingsInviteCandidates.length === 0) {
                <p>No available users found.</p>
              }
            </div>
            <button type="button" class="settings-save" (click)="addSettingsMembers()" [disabled]="addingSettingsMembers || settingsInviteKeys.size === 0">
              {{ addingSettingsMembers ? 'Sending...' : 'Send Invite Requests' }}
            </button>
          </section>
          }

          <section class="settings-section">
            <h3>Current Members</h3>
            <div class="settings-member-list">
              @for (emp of settingsMembers; track emp.empId) {
                <div class="settings-member-row current-member-row selected">
                  <span>{{ initials(emp) }}</span>
                  <strong>{{ employeeName(emp) }}</strong>
                  @if (isSettingsAdmin(emp.empId)) {
                    <em class="settings-member-role">Admin</em>
                  }
                </div>
              }
            </div>
          </section>

          <button type="button" class="settings-save" (click)="saveSettingsGroup()" [disabled]="!canEditSettings || savingSettingsGroup">
            {{ savingSettingsGroup ? 'Saving...' : 'Save Group' }}
          </button>
          @if (canEditSettings) {
            <button type="button" class="settings-delete" (click)="deleteSettingsGroup()" [disabled]="deletingSettingsGroupId === settingsGroup.groupId">
              {{ deletingSettingsGroupId === settingsGroup.groupId ? 'Deleting...' : 'Delete Group' }}
            </button>
          }
        </aside>
      }
      @if (incomingCall) {
        <div class="incoming-call" role="status">
          <strong>{{ incomingCall.callerName }} is calling</strong>
          <span>{{ incomingCall.callType === 'video' ? 'Video' : 'Audio' }} call in {{ incomingCall.groupName || group?.name || 'group' }}</span>
          <div class="incoming-call-actions">
            <button type="button" (click)="acceptIncomingCall()">Accept</button>
            <button type="button" class="reject" (click)="rejectIncomingCall()">Reject</button>
          </div>
        </div>
      }
      @if (activeCall) {
        <div class="call-panel" role="dialog" aria-label="Active group call">
          <header>
            <div>
              <strong>{{ activeCall.callType === 'video' ? 'Video' : 'Audio' }} call</strong>
              <span>{{ callStatusText }}</span>
            </div>
            <button type="button" aria-label="End call" (click)="endActiveCall()">End</button>
          </header>
          @if (activeCall.callType === 'video') {
            <div class="video-call-grid">
              <video #remoteVideo autoplay playsinline></video>
              <video #localVideo autoplay muted playsinline></video>
            </div>
          } @else {
            <div class="audio-call-body">
              <span class="audio-avatar">{{ initialsFromText(callPeerName) }}</span>
              <strong>{{ callPeerName }}</strong>
            </div>
            <audio #remoteAudio autoplay></audio>
          }
          @if (callError) {
            <p>{{ callError }}</p>
          }
        </div>
      }
    </section>
  `,
  styles: [`
    :host{display:block;height:calc(100vh - 92px);max-height:calc(100vh - 92px);margin:-1.5rem;background:#fff;color:#0f172a;overflow:hidden}
    .chat-shell{position:relative;width:100%;height:100%;display:grid;grid-template-columns:360px minmax(0,1fr);background:#fff;overflow:hidden}
    .chat-shell.settings-open{grid-template-columns:360px minmax(0,1fr) minmax(380px,34vw)}
    .group-pane{min-width:0;background:#fff;border-right:1px solid #bfdbfe;display:grid;grid-template-rows:auto auto minmax(0,1fr);overflow:hidden}
    .group-pane-head{height:72px;display:flex;align-items:center;justify-content:space-between;padding:0 1.45rem;background:#fbfdff}
    .group-pane-head h2{margin:0;color:#0284c7;font-size:1.45rem;font-weight:800}
    .pane-actions{display:flex;gap:.7rem;color:#0284c7;font-size:1.4rem;font-weight:800}.pane-actions button{width:34px;height:34px;border:0;border-radius:999px;background:#fff;color:#0284c7;font-size:1.25rem;font-weight:900;display:grid;place-items:center;cursor:pointer;box-shadow:0 8px 18px rgba(2,132,199,.14)}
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
    .chat-top{position:relative;background:linear-gradient(90deg,#dff3ff,#bde7ff 54%,#8bd7ff);color:#0f172a;display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:.85rem;align-items:center;padding:0 clamp(.8rem,2vw,1.4rem);box-shadow:0 1px 2px rgba(2,132,199,.14);z-index:2}
    .channel-icon{width:44px;height:44px;border-radius:999px;color:#075985;background:#fff;display:grid;place-items:center;font-weight:900;border:2px solid rgba(255,255,255,.78);overflow:hidden}
    .chat-title{min-width:0;border-radius:8px;padding:.25rem .45rem}.chat-title.clickable{cursor:pointer}.chat-title.clickable:hover,.chat-title.clickable:focus{background:rgba(255,255,255,.34);outline:0}.chat-title h1{margin:0;color:#0f172a;font-size:1.05rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chat-title p{margin:.12rem 0 0;color:#075985;font-size:.82rem}
    .header-actions{display:flex;align-items:center;gap:1.1rem;color:#075985;font-size:1.16rem}.header-icon-btn{width:36px;height:36px;border:0;border-radius:999px;background:rgba(255,255,255,.58);color:#075985;font-size:1.1rem;cursor:pointer}.call-menu{position:absolute;right:1rem;top:60px;width:min(320px,calc(100vw - 2rem));border:1px solid #bde7ff;border-radius:8px;background:#fff;box-shadow:0 18px 45px rgba(15,23,42,.16);padding:.8rem;display:grid;gap:.7rem;z-index:5}.call-menu label{display:grid;gap:.25rem;color:#334155;font-weight:800}.call-menu select{height:40px;border:1px solid #bde7ff;border-radius:8px;padding:0 .6rem;background:#fff}.call-menu-actions{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}.call-menu-actions button{height:38px;border:0;border-radius:8px;background:#0284c7;color:#fff;font-weight:900;cursor:pointer}.call-menu-actions button:disabled{opacity:.55;cursor:not-allowed}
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
    .message-body p{margin:0;color:#111b21;line-height:1.38;white-space:pre-wrap;overflow-wrap:anywhere;padding-right:3.3rem}.attachment-message{min-width:min(280px,60vw)}.attachment-message a{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:.55rem;align-items:center;color:#075985;text-decoration:none}.attachment-message strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.attachment-message small{color:#64748b}.attachment-message.voice{display:grid;gap:.35rem}.attachment-message audio{width:100%;max-width:310px}.attachment-message.voice span{color:#64748b;font-size:.78rem}
    .message-time{float:right;margin-top:.1rem;margin-left:.8rem;color:#667781;font-size:.68rem}.message-time span{color:#34b7f1;margin-left:.2rem}
    .edited-label{margin-left:.45rem;color:#667781;font-size:.68rem;font-style:italic}.message-actions{display:flex;justify-content:flex-end;gap:.3rem;margin-top:.35rem}.message-actions button,.message-edit-actions button{border:1px solid #dbe2e8!important;border-radius:999px!important;background:#fff!important;color:#54656f!important;box-shadow:none!important;padding:.25rem .55rem!important;font-size:.7rem;font-weight:700;cursor:pointer}.message-actions button:hover,.message-edit-actions button:hover{background:#f1f5f9!important;color:#075985!important}.message-edit-input{width:100%;resize:vertical;border:1px solid #cbd5e1!important;border-radius:8px!important;background:#fff!important;box-shadow:none!important;padding:.5rem!important;color:#111b21}.message-edit-actions{display:flex;justify-content:flex-end;gap:.35rem;margin-top:.4rem}.message-edit-actions .save-edit{background:#00a884!important;color:#fff!important;border-color:#00a884!important}
    .composer{position:relative;background:#f0f2f5;display:grid;grid-template-columns:minmax(0,1fr) 54px;gap:.65rem;align-items:center;min-height:68px;padding:.5rem clamp(.75rem,2vw,1.4rem);box-shadow:0 -1px 2px rgba(15,23,42,.08);z-index:2}
    .tool-btn,.send-btn{border:0;cursor:pointer;display:grid;place-items:center}
    .tool-btn{width:42px;height:42px;border-radius:999px;background:transparent;color:#0284c7;font-size:1.5rem}
    .emoji-picker{position:absolute;left:1rem;bottom:64px;width:min(380px,calc(100vw - 2rem));height:min(430px,68vh);border:1px solid #d7dce1;border-radius:14px;background:#fff;box-shadow:0 14px 36px rgba(15,23,42,.22);padding:.7rem .7rem .35rem;display:flex;flex-direction:column;gap:.45rem;z-index:4}.emoji-search{height:36px;flex:0 0 36px;border:1px solid #e3e7eb;border-radius:18px;background:#f7f8f9;display:grid;grid-template-columns:30px minmax(0,1fr);align-items:center;padding:0 .7rem;color:#64748b}.emoji-search input{border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;outline:0!important;min-width:0;font-size:.88rem;color:#0f172a}.emoji-tones{display:flex;align-items:center;gap:.15rem;overflow:auto;min-height:24px}.emoji-tabs{display:flex;align-items:center;gap:.2rem;overflow:auto;order:6;border-top:1px solid #edf0f2;padding:.4rem 0 .1rem}.emoji-tabs button,.emoji-tones button,.emoji-grid button{border:0!important;border-radius:8px;background:#fff!important;color:#475569!important;cursor:pointer;display:grid;place-items:center;box-shadow:none!important;padding:0!important}.emoji-tabs button{min-width:34px;height:34px;font-size:1.05rem}.emoji-tabs button.active{background:#eef2f4!important;color:#111b21!important;box-shadow:inset 0 0 0 1px #cbd5e1!important}.emoji-tones button{width:28px;height:25px;font-size:.9rem}.emoji-section-title{color:#667781;font-size:.78rem;font-weight:700;flex:0 0 auto}.emoji-grid{min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(9,1fr);gap:.12rem;align-content:start;padding:.05rem}.emoji-grid button{height:33px;font-size:1.3rem}.emoji-grid button:hover{background:#f1f3f5!important}.emoji-empty{grid-column:1/-1;color:#64748b;text-align:center;padding:1.5rem 0}.emoji-footer{min-height:24px;order:7;display:flex;align-items:center;justify-content:flex-end;gap:.7rem;color:#64748b;font-size:.7rem}.emoji-footer button{border:0!important;background:transparent!important;color:#64748b!important;font-weight:700;cursor:pointer;box-shadow:none!important;padding:0!important}.emoji-footer button:disabled{opacity:.45;cursor:not-allowed}
    .message-input{height:58px;border-radius:999px;background:#fff;border:1px solid #e1e5e8;display:grid;grid-template-columns:42px minmax(0,1fr) 42px 42px;gap:.25rem;align-items:center;padding:0 .65rem 0 .7rem;color:#54656f;box-shadow:0 1px 2px rgba(11,20,26,.08)}
    .message-input input{border:0!important;border-radius:0!important;outline:0!important;min-width:0;font-size:1rem;background:transparent!important;color:#111b21;box-shadow:none!important}
    .composer .input-icon-btn{width:40px!important;height:40px!important;min-width:40px!important;border:0!important;border-radius:999px!important;background:transparent!important;color:#64748b!important;font-size:1.12rem;cursor:pointer;display:grid;place-items:center;box-shadow:none!important;padding:0!important}.composer .input-icon-btn svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.composer .input-icon-btn:hover,.composer .input-icon-btn:focus-visible{background:#f0f2f5!important;color:#54656f!important;outline:0}.emoji-btn svg{width:30px;height:30px;stroke-width:1.7}.send-btn.composer-mic{width:50px!important;min-width:50px!important;height:50px!important;transform:translateY(-3px);border:0!important;border-radius:50%!important;background:#00a884!important;color:#fff!important;font-weight:800;padding:0!important;box-shadow:0 2px 5px rgba(11,20,26,.2)!important}.send-btn.composer-mic:hover,.send-btn.composer-mic:focus-visible{background:#00a884!important;color:#fff!important}.send-btn:disabled{opacity:.7;cursor:wait}.mic-btn.recording{background:#dc2626!important}.send-label{font-size:.78rem}.mic-icon{position:relative;width:16px;height:22px;border:2px solid currentColor;border-radius:10px;display:block}.mic-icon::before{content:"";position:absolute;left:50%;bottom:-8px;width:22px;height:13px;border:2px solid currentColor;border-top:0;border-radius:0 0 14px 14px;transform:translateX(-50%)}.mic-icon::after{content:"";position:absolute;left:50%;bottom:-13px;width:2px;height:7px;background:currentColor;transform:translateX(-50%)}
    .incoming-call{position:absolute;right:1rem;bottom:1rem;width:min(340px,calc(100vw - 2rem));border:1px solid #bde7ff;border-radius:8px;background:#fff;box-shadow:0 18px 45px rgba(15,23,42,.18);padding:.9rem;display:grid;gap:.5rem;z-index:10}.incoming-call strong{color:#0f172a}.incoming-call span{color:#64748b}.incoming-call-actions{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}.incoming-call button,.call-panel header button{border:0;border-radius:8px;background:#0284c7;color:#fff;padding:.55rem .85rem;font-weight:900;cursor:pointer}.incoming-call button.reject,.call-panel header button{background:#dc2626}
    .call-panel{position:absolute;right:1rem;bottom:1rem;width:min(420px,calc(100vw - 2rem));border:1px solid #bde7ff;border-radius:8px;background:#fff;box-shadow:0 18px 45px rgba(15,23,42,.2);overflow:hidden;z-index:11}.call-panel header{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.8rem;background:#0f172a;color:#fff}.call-panel header div{display:grid;gap:.15rem}.call-panel header span{color:#cbd5e1;font-size:.82rem}.call-panel p{margin:.75rem;color:#dc2626}.video-call-grid{position:relative;aspect-ratio:16/10;background:#0f172a}.video-call-grid video:first-child{width:100%;height:100%;object-fit:cover}.video-call-grid video:last-child{position:absolute;right:.65rem;bottom:.65rem;width:34%;max-width:150px;aspect-ratio:4/3;object-fit:cover;border:2px solid #fff;border-radius:8px;background:#111827}.audio-call-body{display:grid;place-items:center;gap:.55rem;min-height:180px;background:#f6fbff}.audio-avatar{width:72px;height:72px;border-radius:999px;background:#dff3ff;color:#075985;display:grid;place-items:center;font-weight:900;font-size:1.25rem}
    .locked-composer{grid-template-columns:1fr!important;place-items:center;min-height:62px}
    .locked-composer strong{display:inline-flex;align-items:center;justify-content:center;min-height:42px;border-radius:999px;background:#fff;color:#0284c7;padding:0 1.4rem;font-size:1rem;font-weight:900;box-shadow:0 8px 18px rgba(15,23,42,.08)}
    .chat-settings-panel{min-width:0;height:100%;background:#fff;border-left:1px solid #bde7ff;overflow:auto;padding:1rem;display:grid;align-content:start;gap:1rem}.chat-settings-panel header{display:flex;justify-content:space-between;align-items:start;gap:1rem;border-bottom:1px solid #dff3ff;padding-bottom:.85rem}.chat-settings-panel h2,.chat-settings-panel h3{margin:0}.chat-settings-panel header p{margin:.2rem 0 0;color:#667781}.chat-settings-panel header button{width:38px;height:38px;border:1px solid #bde7ff;border-radius:8px;background:#fff;color:#0284c7;font-weight:900;cursor:pointer}.settings-section{border:1px solid #bde7ff;border-radius:8px;background:#f6fbff;padding:1rem;display:grid;gap:.8rem}.settings-section>label{display:grid;gap:.35rem;font-weight:800}.settings-section input[type="text"],.settings-section textarea,.settings-section select{width:100%;border:1px solid #bde7ff;border-radius:8px;background:#fff;padding:.72rem .8rem;font-size:1rem;outline:0}.settings-section select{min-height:46px;color:#0f172a;font-weight:800;cursor:pointer}.settings-select-field span{color:#28465a}.settings-photo{width:96px;height:96px;border:0;border-radius:14px;color:#fff;display:grid;place-items:center;font-size:1.35rem;font-weight:900;overflow:hidden;cursor:pointer}.settings-photo img{width:100%;height:100%;object-fit:cover}.settings-photo-actions{display:flex;flex-wrap:wrap;gap:.55rem}.settings-photo-actions button,.settings-member-row button{border:1px solid #bde7ff;border-radius:8px;background:#fff;color:#0284c7;padding:.55rem .75rem;font-weight:800;cursor:pointer}.settings-photo-actions button:last-child,.settings-member-row button{color:#dc2626;border-color:#fecaca}.settings-save,.settings-delete{border:0;border-radius:8px;min-height:46px;font-weight:900;cursor:pointer}.settings-save{background:#0284c7;color:#fff}.settings-delete{background:#fff5f5;color:#dc2626;border:1px solid #fecaca}.settings-save:disabled,.settings-delete:disabled{opacity:.6;cursor:not-allowed}.settings-member-list{display:grid;gap:.45rem;max-height:220px;overflow:auto}.settings-member-row{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto auto;align-items:center;gap:.55rem;border:1px solid #bde7ff;border-radius:8px;background:#fff;padding:.55rem}.current-member-row{grid-template-columns:auto minmax(0,1fr) auto}.settings-member-row>span{width:34px;height:34px;border-radius:999px;background:#dff3ff;color:#075985;display:grid;place-items:center;font-size:.75rem;font-weight:900;overflow:hidden}.settings-member-row>span img{width:100%;height:100%;object-fit:cover}.settings-member-row strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.settings-member-role{justify-self:end;text-align:right;font-style:normal;color:#334155;background:#fff;border:1px solid #dbe2ef;border-radius:999px;box-shadow:0 1px 1px rgba(11,20,26,.08);font-size:.82rem;font-weight:800;line-height:1;padding:.32rem .62rem;white-space:nowrap}.settings-member-copy{min-width:0;display:grid;gap:.12rem}.settings-member-copy small{color:#64748b;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.settings-member-row.selected{border-color:#8bd7ff;background:#eff8ff}.settings-member-row label{display:flex;align-items:center;gap:.35rem;color:#334155;font-size:.9rem}
    @media(max-width:1200px){.chat-shell.settings-open{grid-template-columns:300px minmax(0,1fr) minmax(340px,420px)}.group-pane-head{padding:0 1rem}.group-list-item{padding:.65rem .8rem}}
    @media(max-width:1020px){.chat-shell{grid-template-columns:300px minmax(0,1fr)}.chat-shell.settings-open{grid-template-columns:300px minmax(0,1fr)}.chat-shell.settings-open .chat-main{display:none}.chat-settings-panel{border-left:1px solid #bde7ff}}
    @media(max-width:760px){:host{height:calc(100vh - 80px);max-height:calc(100vh - 80px);margin:-1rem}.chat-shell,.chat-shell.settings-open{grid-template-columns:1fr}.group-pane{display:none}.chat-top{grid-template-columns:42px minmax(0,1fr) auto;padding:0 .65rem}.header-actions{gap:.75rem}.message-list{padding:.85rem}.message-row{grid-template-columns:32px minmax(0,1fr)}.message-row.mine{grid-template-columns:minmax(0,1fr)}.composer{grid-template-columns:minmax(0,1fr) 50px;min-height:64px;padding:.4rem}.message-input{height:52px;grid-template-columns:36px minmax(0,1fr) 36px 36px}.input-icon-btn{width:34px!important;height:34px!important}.send-btn.composer-mic{width:46px!important;min-width:46px!important;height:46px!important;transform:translateY(-2px)}}
    :host{background:#f3f6fc}.chat-shell{grid-template-columns:270px minmax(0,1fr);background:#f7f9ff;border:1px solid #d5ddeb;border-radius:8px;box-shadow:0 12px 28px rgba(15,23,42,.08)}.group-pane{background:#fff;border-right:1px solid #d9e0ee}.group-pane-head{height:58px;background:#fff;padding:0 1rem}.group-pane-head h2{color:#0f172a;font-size:1rem}.group-search{height:34px;margin:0 .7rem .55rem;background:#f1f4fb;border:1px solid #dbe2ef;box-shadow:none;grid-template-columns:28px minmax(0,1fr);padding:0 .6rem}.group-search input{font-size:.75rem}.group-list-item{min-height:62px;padding:.55rem .7rem;gap:.6rem}.group-list-item.active{background:#eaf1ff;border-left:3px solid #2563eb}.group-avatar{width:36px;height:36px;border-radius:7px;font-size:.7rem}.group-copy strong{font-size:.78rem}.group-copy small,.group-list-item time{font-size:.68rem}.chat-main{grid-template-rows:58px minmax(0,1fr) 70px;background:#fff}.chat-top{background:#fff;color:#0f172a;border-bottom:1px solid #d9e0ee;box-shadow:none;padding:0 1rem}.channel-icon{width:34px;height:34px;border-radius:7px;background:#2563eb;color:#fff;border:0;font-size:.72rem}.chat-title h1{font-size:.85rem}.chat-title p{color:#64748b;font-size:.68rem}.header-actions{color:#334155;font-size:.9rem}.header-icon-btn{background:transparent;color:#334155;font-size:.95rem}.message-list{padding:1rem clamp(.8rem,4vw,3rem);background:#f7f9ff}.message-list:before{content:'';position:absolute;inset:0;opacity:.45;background-image:radial-gradient(#d9e0ee .8px,transparent .8px);background-size:14px 14px;pointer-events:none}.secure-pill{background:#eef2ff;color:#526579;font-size:.68rem}.system-pill,.date-pill{font-size:.65rem}.message-body{border:1px solid #e1e7f1;box-shadow:0 3px 8px rgba(15,23,42,.05);font-size:.78rem}.message-row.mine .message-body{background:#e7f0ff;border-color:#c8daf8}.message-author{font-size:.7rem}.composer{background:#fff;border-top:1px solid #d9e0ee;box-shadow:none;padding:.45rem 1rem}.message-input{height:46px;background:#f1f4fb;border-color:#d5ddeb;box-shadow:none}.send-btn.composer-mic{width:40px!important;min-width:40px!important;height:40px!important;background:#0757d5!important;border-radius:6px!important;transform:none}.send-label{font-size:.68rem}@media(max-width:760px){.chat-shell{border:0;border-radius:0}}
  `]
})
export class AccountGroupChatPageComponent implements OnInit, OnDestroy {
  @ViewChild('messageList') private messageList?: ElementRef<HTMLElement>;
  @ViewChild('localVideo') private localVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('remoteVideo') private remoteVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('remoteAudio') private remoteAudio?: ElementRef<HTMLAudioElement>;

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
  readonly accountContext = inject(AccountContextService);

  groups: GroupItem[] = [];
  group?: GroupItem;
  employees: EmployeeItem[] = [];
  inviteUsers: ApiUser[] = [];
  private adminEmails = new Set<string>();
  search = '';
  draft = '';
  editingMessageId = 0;
  editDraft = '';
  savingMessage = false;
  loading = true;
  sending = false;
  chatOpen = true;
  messages: ChatMessage[] = [];
  emojiPickerOpen = false;
  emojiSearch = '';
  activeEmojiCategory = 'recent';
  selectedEmojiTone = '';
  recentEmojis: string[] = [];
  callMenuOpen = false;
  selectedCallUserId = 0;
  onlineUserIds = new Set<number>();
  incomingCall?: GroupCallEvent;
  activeCall?: GroupCallEvent;
  callStatusText = '';
  callError = '';
  callPeerName = '';
  recording = false;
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
  settingsInviteKeys = new Set<string>();
  settingsAdminIds = new Set<number>();
  savingSettingsGroup = false;
  addingSettingsMembers = false;
  deletingSettingsMemberId = 0;
  deletingSettingsGroupId = 0;
  private readonly localPendingInviteEmails = new Set<string>();
  private readonly attachmentPrefix = '__group_chat_attachment__:';
  private readonly messageCachePrefix = 'groupChatMessages:';
  private nextOptimisticId = -1;
  private chatRefreshTimer: ReturnType<typeof setInterval> | null = null;
  private returnHomeOnClose = false;
  private routeSubscription?: Subscription;
  private realtimeSubscription?: Subscription;
  private deletedMessageSubscription?: Subscription;
  private onlineUsersSubscription?: Subscription;
  private incomingCallSubscription?: Subscription;
  private callStatusSubscription?: Subscription;
  private callAcceptedSubscription?: Subscription;
  private callRejectedSubscription?: Subscription;
  private callEndedSubscription?: Subscription;
  private callSignalSubscription?: Subscription;
  private mediaRecorder?: MediaRecorder;
  private recordingStream?: MediaStream;
  private recordingChunks: Blob[] = [];
  private recordingStartedAt = 0;
  private localCallStream?: MediaStream;
  private remoteCallStream?: MediaStream;
  private peerConnection?: RTCPeerConnection;
  private activeCallPeerUserId = 0;
  readonly emojiToneOptions = [
    { value: '', icon: '👍', label: 'Default skin tone' },
    { value: '🏻', icon: '🏻', label: 'Light skin tone' },
    { value: '🏼', icon: '🏼', label: 'Medium light skin tone' },
    { value: '🏽', icon: '🏽', label: 'Medium skin tone' },
    { value: '🏾', icon: '🏾', label: 'Medium dark skin tone' },
    { value: '🏿', icon: '🏿', label: 'Dark skin tone' }
  ];
  readonly emojiCategories: EmojiCategory[] = [
    { key: 'recent', label: 'Recently used', icon: '🕘', emojis: [] },
    { key: 'smileys', label: 'Smileys and people', icon: '😀', emojis: ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚','😋','😛','😝','😜','🤪','🤨','🧐','🤓','😎','🥳','🤩','😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤬','🤯','😳','🥵','🥶','😱','😨','😰','😥','😓','🤗','🤔','🤭','🤫','🤥','😶','😐','😑','😬','🙄','😯','😦','😧','😮','😲','🥱','😴','🤤','😪','😵','🤐','🥴','🤢','🤮','🤧','😷','🤒','🤕','🤑','🤠','😈','👿','👻','💀','☠️','🤡','👽','🤖','💩','😺','😸','😹','😻','😼','😽','🙀','😿','😾'] },
    { key: 'gestures', label: 'Hands and gestures', icon: '👍', emojis: ['👋','🤚','🖐️','✋','🖖','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','👍','👎','✊','👊','🤛','🤜','👏','🙌','👐','🤲','🤝','🙏','✍️','💅','🤳','💪','🦾','🦵','🦶','👂','🦻','👃','🧠','🫀','🫁','🦷','🦴','👀','👁️','👅','👄'] },
    { key: 'hearts', label: 'Hearts and symbols', icon: '❤️', emojis: ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟','☮️','✝️','☪️','🕉️','☸️','✡️','🔯','🕎','☯️','☦️','🛐','⛎','♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓','🆔','⚛️','🉑','☢️','☣️','📴','📳','🈶','🈚','🈸','🈺','🈷️','✴️','🆚','💮','🉐','㊙️','㊗️','🈴','🈵','🈹','🈲','🅰️','🅱️','🆎','🆑','🅾️','🆘','❌','⭕','🛑','⛔','📛','🚫','💯','💢','♨️','🚷','🚯','🚳','🚱','🔞','📵','🚭','❗','❕','❓','❔','‼️','⁉️','🔅','🔆','〽️','⚠️','🚸','🔱','⚜️','🔰','♻️','✅','🈯','💹','❇️','✳️','❎','🌐','💠','Ⓜ️','🌀','💤','🏧','🚾','♿','🅿️','🈳','🈂️','🛂','🛃','🛄','🛅','🚹','🚺','🚼','⚧️','🚻','🚮','🎦','📶','🈁','🔣','ℹ️','🔤','🔡','🔠','🆖','🆗','🆙','🆒','🆕','🆓','0️⃣','1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'] },
    { key: 'animals', label: 'Animals and nature', icon: '🐶', emojis: ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐻‍❄️','🐨','🐯','🦁','🐮','🐷','🐽','🐸','🐵','🙈','🙉','🙊','🐒','🐔','🐧','🐦','🐤','🐣','🐥','🦆','🦅','🦉','🦇','🐺','🐗','🐴','🦄','🐝','🪱','🐛','🦋','🐌','🐞','🐜','🪰','🪲','🪳','🦟','🦗','🕷️','🕸️','🦂','🐢','🐍','🦎','🦖','🦕','🐙','🦑','🦐','🦞','🦀','🐡','🐠','🐟','🐬','🐳','🐋','🦈','🐊','🐅','🐆','🦓','🦍','🦧','🦣','🐘','🦛','🦏','🐪','🐫','🦒','🦘','🦬','🐃','🐂','🐄','🐎','🐖','🐏','🐑','🦙','🐐','🦌','🐕','🐩','🦮','🐕‍🦺','🐈','🐈‍⬛','🪶','🐓','🦃','🦤','🦚','🦜','🦢','🦩','🕊️','🐇','🦝','🦨','🦡','🦫','🦦','🦥','🐁','🐀','🐿️','🦔','🐾','🐉','🐲','🌵','🎄','🌲','🌳','🌴','🪵','🌱','🌿','☘️','🍀','🎍','🪴','🎋','🍃','🍂','🍁','🍄','🐚','🪨','🌾','💐','🌷','🌹','🥀','🌺','🌸','🌼','🌻','🌞','🌝','🌛','🌜','🌚','🌕','🌖','🌗','🌘','🌑','🌒','🌓','🌔','🌙','🌎','🌍','🌏','🪐','💫','⭐','🌟','✨','⚡','☄️','💥','🔥','🌪️','🌈','☀️','🌤️','⛅','🌥️','☁️','🌦️','🌧️','⛈️','🌩️','🌨️','❄️','☃️','⛄','🌬️','💨','💧','💦','☔','☂️','🌊','🌫️'] },
    { key: 'food', label: 'Food and drink', icon: '🍔', emojis: ['🍏','🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍈','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🍆','🥑','🥦','🥬','🥒','🌶️','🫑','🌽','🥕','🫒','🧄','🧅','🥔','🍠','🥐','🥯','🍞','🥖','🥨','🧀','🥚','🍳','🧈','🥞','🧇','🥓','🥩','🍗','🍖','🦴','🌭','🍔','🍟','🍕','🫓','🥪','🥙','🧆','🌮','🌯','🫔','🥗','🥘','🫕','🥫','🍝','🍜','🍲','🍛','🍣','🍱','🥟','🦪','🍤','🍙','🍚','🍘','🍥','🥠','🥮','🍢','🍡','🍧','🍨','🍦','🥧','🧁','🍰','🎂','🍮','🍭','🍬','🍫','🍿','🍩','🍪','🌰','🥜','🍯','🥛','🍼','☕','🫖','🍵','🧃','🥤','🧋','🍶','🍺','🍻','🥂','🍷','🥃','🍸','🍹','🧉','🍾','🧊','🥄','🍴','🍽️','🥣','🥡','🥢','🧂'] },
    { key: 'activity', label: 'Activities and travel', icon: '⚽', emojis: ['⚽','🏀','🏈','⚾','🥎','🎾','🏐','🏉','🥏','🎱','🪀','🏓','🏸','🏒','🏑','🥍','🏏','🪃','🥅','⛳','🪁','🏹','🎣','🤿','🥊','🥋','🎽','🛹','🛼','🛷','⛸️','🥌','🎿','⛷️','🏂','🪂','🏋️','🤼','🤸','⛹️','🤺','🤾','🏌️','🏇','🧘','🏄','🏊','🤽','🚣','🧗','🚵','🚴','🏆','🥇','🥈','🥉','🏅','🎖️','🏵️','🎗️','🎫','🎟️','🎪','🤹','🎭','🩰','🎨','🎬','🎤','🎧','🎼','🎹','🥁','🪘','🎷','🎺','🪗','🎸','🪕','🎻','🎲','♟️','🎯','🎳','🎮','🎰','🧩','🚗','🚕','🚙','🚌','🚎','🏎️','🚓','🚑','🚒','🚐','🛻','🚚','🚛','🚜','🦯','🦽','🦼','🛴','🚲','🛵','🏍️','🛺','🚨','🚔','🚍','🚘','🚖','🚡','🚠','🚟','🚃','🚋','🚞','🚝','🚄','🚅','🚈','🚂','🚆','🚇','🚊','🚉','✈️','🛫','🛬','🛩️','💺','🛰️','🚀','🛸','🚁','🛶','⛵','🚤','🛥️','🛳️','⛴️','🚢','⚓','🪝','⛽','🚧','🚦','🚥','🚏','🗺️','🗿','🗽','🗼','🏰','🏯','🏟️','🎡','🎢','🎠','⛲','⛱️','🏖️','🏝️','🏜️','🌋','⛰️','🏔️','🗻','🏕️','⛺','🛖','🏠','🏡','🏘️','🏚️','🏗️','🏭','🏢','🏬','🏣','🏤','🏥','🏦','🏨','🏪','🏫','🏩','💒','🏛️','⛪','🕌','🕍','🛕','🕋','⛩️','🛤️','🛣️','🗾','🎑','🏞️','🌅','🌄','🌠','🎇','🎆','🌇','🌆','🏙️','🌃','🌌','🌉','🌁'] },
    { key: 'objects', label: 'Objects', icon: '💡', emojis: ['⌚','📱','📲','💻','⌨️','🖥️','🖨️','🖱️','🖲️','🕹️','🗜️','💽','💾','💿','📀','📼','📷','📸','📹','🎥','📽️','🎞️','📞','☎️','📟','📠','📺','📻','🎙️','🎚️','🎛️','🧭','⏱️','⏲️','⏰','🕰️','⌛','⏳','📡','🔋','🔌','💡','🔦','🕯️','🪔','🧯','🛢️','💸','💵','💴','💶','💷','🪙','💰','💳','💎','⚖️','🪜','🧰','🪛','🔧','🔨','⚒️','🛠️','⛏️','🪚','🔩','⚙️','🪤','🧱','⛓️','🧲','🔫','💣','🧨','🪓','🔪','🗡️','⚔️','🛡️','🚬','⚰️','🪦','⚱️','🏺','🔮','📿','🧿','💈','⚗️','🔭','🔬','🕳️','🩹','🩺','💊','💉','🩸','🧬','🦠','🧫','🧪','🌡️','🧹','🪠','🧺','🧻','🚽','🚰','🚿','🛁','🛀','🧼','🪥','🪒','🧽','🪣','🧴','🛎️','🔑','🗝️','🚪','🪑','🛋️','🛏️','🛌','🧸','🪆','🖼️','🪞','🪟','🛍️','🛒','🎁','🎈','🎏','🎀','🪄','🪅','🎊','🎉','🎎','🏮','🎐','🧧','✉️','📩','📨','📧','💌','📥','📤','📦','🏷️','🪧','📪','📫','📬','📭','📮','📯','📜','📃','📄','📑','🧾','📊','📈','📉','🗒️','🗓️','📆','📅','🗑️','📇','🗃️','🗳️','🗄️','📋','📁','📂','🗂️','🗞️','📰','📓','📔','📒','📕','📗','📘','📙','📚','📖','🔖','🧷','🔗','📎','🖇️','📐','📏','🧮','📌','📍','✂️','🖊️','🖋️','✒️','🖌️','🖍️','📝','✏️','🔍','🔎','🔏','🔐','🔒','🔓'] },
    { key: 'flags', label: 'Flags', icon: '🏁', emojis: ['🏁','🚩','🎌','🏴','🏳️','🏳️‍🌈','🏳️‍⚧️','🏴‍☠️','🇮🇳','🇺🇸','🇬🇧','🇦🇺','🇨🇦','🇩🇪','🇫🇷','🇮🇹','🇯🇵','🇨🇳','🇰🇷','🇸🇬','🇦🇪','🇸🇦','🇿🇦','🇧🇷','🇲🇽','🇪🇸','🇳🇱','🇸🇪','🇳🇴','🇩🇰','🇫🇮','🇨🇭','🇳🇿','🇮🇪','🇵🇹','🇹🇷','🇹🇭','🇲🇾','🇵🇭','🇮🇩','🇻🇳','🇱🇰','🇧🇩','🇵🇰','🇳🇵'] }
  ];
  private readonly skinToneEmojiBases = new Set(['👋','🤚','🖐️','✋','🖖','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','👍','👎','✊','👊','🤛','🤜','👏','🙌','👐','🤲','🙏','✍️','💅','🤳','💪','🦵','🦶','👂','👃']);

  ngOnInit(): void {
    this.loadRecentEmojis();
    this.returnHomeOnClose = this.route.snapshot.queryParamMap.get('from') === 'profile-chat';
    this.groupId = Number(this.route.snapshot.paramMap.get('groupId') ?? 0);
    this.routeSubscription = this.route.paramMap.subscribe((params) => {
      const routeGroupId = Number(params.get('groupId') ?? 0);
      if (!routeGroupId || (routeGroupId === this.groupId && this.chatOpen)) return;

      const selectedGroup = this.groups.find((item) => item.groupId === routeGroupId);
      if (selectedGroup) {
        this.openGroupChat(selectedGroup, false);
        return;
      }

      this.groupId = routeGroupId;
      if (this.groups.length > 0) {
        this.toast.show('Group chat is available after joining the group.');
        this.router.navigateByUrl('/account/groups');
      }
    });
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
    this.routeSubscription?.unsubscribe();
    this.realtimeSubscription?.unsubscribe();
    this.deletedMessageSubscription?.unsubscribe();
    this.onlineUsersSubscription?.unsubscribe();
    this.incomingCallSubscription?.unsubscribe();
    this.callStatusSubscription?.unsubscribe();
    this.callAcceptedSubscription?.unsubscribe();
    this.callRejectedSubscription?.unsubscribe();
    this.callEndedSubscription?.unsubscribe();
    this.callSignalSubscription?.unsubscribe();
    this.stopRecording(false);
    this.closePeerCall();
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
    const text = latest.attachment
      ? latest.attachment.kind === 'voice' ? 'Voice message' : latest.attachment.name
      : latest.text;
    return `${latest.mine ? 'You: ' : ''}${text}`;
  }

  get latestTime(): string {
    return this.messages[this.messages.length - 1]?.time ?? '';
  }

  userGroupTitle(): string {
    const selectedGroupName = this.accountContext.selectedGroup()?.name?.trim() || '';
    if (selectedGroupName) {
      return selectedGroupName;
    }
    const name = this.auth.currentUser().trim() || 'UserName';
    return `${name} Group`;
  }

  get filteredGroups(): GroupItem[] {
    const selectedGroupId = this.accountContext.selectedGroupId();
    if (this.accountContext.isGroupAccount() && selectedGroupId > 0) {
      return this.groups.filter((group) => group.groupId === selectedGroupId);
    }

    const q = this.search.trim().toLowerCase();
    if (!q) return this.groups;
    return this.groups.filter((group) =>
      `${group.name} ${group.about || ''}`.toLowerCase().includes(q));
  }

  get settingsGroup(): GroupItem | undefined {
    return this.groups.find((item) => item.groupId === this.settingsGroupId);
  }

  get visibleEmojiCategories(): EmojiCategory[] {
    return this.emojiCategories.filter((category) => category.key !== 'recent' || this.recentEmojis.length > 0);
  }

  get filteredEmojiList(): string[] {
    const query = this.emojiSearch.trim().toLowerCase();
    const source = query
      ? this.emojiCategories.flatMap((category) => category.key === 'recent' ? [] : category.emojis)
      : this.activeEmojiCategory === 'recent'
        ? this.recentEmojis
        : this.emojiCategories.find((category) => category.key === this.activeEmojiCategory)?.emojis ?? [];
    const unique = [...new Set(source)];
    if (!query) {
      return unique;
    }
    return unique.filter((emoji) => this.emojiSearchText(emoji).includes(query));
  }

  get emojiCategoryLabel(): string {
    if (this.emojiSearch.trim()) return 'Search results';
    return this.emojiCategories.find((category) => category.key === this.activeEmojiCategory)?.label ?? 'Emoji';
  }

  get settingsMembers(): EmployeeItem[] {
    const ids = new Set((this.settingsGroup?.memberEmployeeIds ?? []).map((id) => Number(id)));
    return this.employees.filter((employee) => ids.has(employee.empId));
  }

  get settingsInviteCandidates(): SettingsInviteCandidate[] {
    const q = this.settingsMemberSearch.trim().toLowerCase();
    if (!q) return [];
    const existingIds = new Set((this.settingsGroup?.memberEmployeeIds ?? []).map((id) => Number(id)));
    const pendingIds = new Set((this.settingsGroup?.pendingInviteEmployeeIds ?? []).map((id) => Number(id)));
    const existingEmails = new Set(this.settingsMembers.map((employee) => employee.primaryEmail.trim().toLowerCase()).filter(Boolean));
    const seenEmails = new Set<string>();
    const employeeCandidates = this.employees
      .filter((employee) => employee.isActive !== false)
      .filter((employee) => !this.isAdminAccount(employee.primaryEmail, this.employeeName(employee)))
      .filter((employee) => !existingIds.has(employee.empId))
      .filter((employee) => !pendingIds.has(employee.empId))
      .filter((employee) => !this.localPendingInviteEmails.has(employee.primaryEmail.trim().toLowerCase()))
      .map((employee) => {
        const email = employee.primaryEmail.trim().toLowerCase();
        seenEmails.add(email);
        return {
          key: `emp-${employee.empId}`,
          employeeId: employee.empId,
          email: employee.primaryEmail,
          name: this.employeeName(employee),
          subtitle: employee.primaryEmail || employee.empCode || 'Employee',
          profileImageDataUrl: employee.profileImageDataUrl
        };
      });
    const userCandidates = this.inviteUsers
      .filter((user) => user.isActive !== false)
      .filter((user) => !!user.email?.trim())
      .filter((user) => !this.isAdminAccount(user.email, user.fullName))
      .filter((user) => {
        const email = user.email.trim().toLowerCase();
        const employeeId = Number(user.employeeId ?? 0);
        return !seenEmails.has(email) &&
          !existingEmails.has(email) &&
          !this.localPendingInviteEmails.has(email) &&
          (employeeId <= 0 || (!existingIds.has(employeeId) && !pendingIds.has(employeeId)));
      })
      .map((user) => {
        const email = user.email.trim();
        return {
          key: `user-${user.id || email.toLowerCase()}`,
          employeeId: Number(user.employeeId ?? 0),
          email,
          name: user.fullName?.trim() || email,
          subtitle: email,
          profileImageDataUrl: user.profileImageDataUrl
        };
      });
    return [...employeeCandidates, ...userCandidates]
      .filter((candidate) => `${candidate.employeeId} ${candidate.name} ${candidate.email} ${candidate.subtitle}`.toLowerCase().includes(q))
      .slice(0, 20);
  }

  get visibleMembers(): EmployeeItem[] {
    const memberIds = new Set((this.group?.memberEmployeeIds ?? []).map((id) => Number(id)));
    const matched = this.employees.filter((employee) => memberIds.has(employee.empId));
    return matched.length > 0 ? matched : this.employees.slice(0, Math.max(1, this.group?.employeeCount ?? 1));
  }

  get callableMembers(): EmployeeItem[] {
    const currentUserId = Number(this.auth.currentUserId());
    return this.visibleMembers.filter((member) => Number(member.tenantUserId ?? 0) > 0 && Number(member.tenantUserId) !== currentUserId);
  }

  get activeCount(): number {
    const onlineMembers = this.visibleMembers.filter((member) => this.isEmployeeOnline(member)).length;
    return Math.max(0, onlineMembers);
  }

  get filteredMessages(): ChatMessage[] {
    const q = this.search.trim().toLowerCase();
    if (!q) return this.messages;
    return this.messages.filter((message) => `${message.author} ${message.role} ${message.text} ${message.attachment?.name || ''}`.toLowerCase().includes(q));
  }

  get canPostInCurrentGroup(): boolean {
    if (!this.group?.onlyAdminsCanPost) return true;
    if (this.group.canManageMembers) return true;
    const currentEmployeeId = this.currentEmployeeId();
    return currentEmployeeId > 0 && (this.group.adminEmployeeIds ?? []).some((id) => Number(id) === currentEmployeeId);
  }

  get canEditSettings(): boolean {
    return this.settingsGroup?.canManageMembers === true;
  }

  toggleEmojiPicker(): void {
    this.emojiPickerOpen = !this.emojiPickerOpen;
    this.callMenuOpen = false;
    if (this.emojiPickerOpen && this.activeEmojiCategory === 'recent' && this.recentEmojis.length === 0) {
      this.activeEmojiCategory = 'smileys';
    }
  }

  addEmoji(emoji: string): void {
    const value = this.applyEmojiTone(emoji);
    this.draft = `${this.draft}${value}`;
    this.saveRecentEmoji(value);
  }

  selectEmojiCategory(categoryKey: string): void {
    this.activeEmojiCategory = categoryKey;
    this.emojiSearch = '';
  }

  clearRecentEmojis(): void {
    this.recentEmojis = [];
    localStorage.removeItem('groupChatRecentEmojis');
    if (this.activeEmojiCategory === 'recent') {
      this.activeEmojiCategory = 'smileys';
    }
  }

  private loadRecentEmojis(): void {
    try {
      const raw = localStorage.getItem('groupChatRecentEmojis');
      const parsed = raw ? JSON.parse(raw) : [];
      this.recentEmojis = Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === 'string').slice(0, 48)
        : [];
    } catch {
      this.recentEmojis = [];
    }
  }

  private saveRecentEmoji(emoji: string): void {
    this.recentEmojis = [emoji, ...this.recentEmojis.filter((item) => item !== emoji)].slice(0, 48);
    localStorage.setItem('groupChatRecentEmojis', JSON.stringify(this.recentEmojis));
  }

  private applyEmojiTone(emoji: string): string {
    if (!this.selectedEmojiTone || !this.skinToneEmojiBases.has(emoji)) {
      return emoji;
    }
    return `${emoji}${this.selectedEmojiTone}`;
  }

  private emojiSearchText(emoji: string): string {
    const aliases: Record<string, string> = {
      '😀': 'grin smile happy face',
      '😂': 'laugh tears joy lol',
      '🤣': 'rofl laugh',
      '😊': 'smile blush happy',
      '😍': 'love heart eyes',
      '🥰': 'love hearts affection',
      '😘': 'kiss love',
      '😎': 'cool sunglasses',
      '😭': 'cry tears sad',
      '😡': 'angry mad',
      '👍': 'thumbs up like yes ok',
      '👎': 'thumbs down dislike no',
      '🙏': 'pray thanks please namaste',
      '👏': 'clap applause',
      '🙌': 'raise hands celebrate',
      '🤝': 'handshake deal',
      '❤️': 'heart love red',
      '💔': 'broken heart',
      '🔥': 'fire hot trending',
      '✅': 'check done tick',
      '❌': 'cross wrong no',
      '🎉': 'party celebrate',
      '💡': 'idea bulb',
      '📌': 'pin',
      '⭐': 'star favorite',
      '📞': 'phone call',
      '🎥': 'video camera',
      '💬': 'chat message',
      '🍕': 'pizza food',
      '🍔': 'burger food',
      '☕': 'coffee',
      '⚽': 'football soccer sport',
      '🏆': 'trophy winner',
      '🇮🇳': 'india flag',
      '🇺🇸': 'usa america flag',
      '🇬🇧': 'uk england britain flag'
    };
    const category = this.emojiCategories.find((item) => item.emojis.includes(emoji));
    return `${emoji} ${aliases[emoji] || ''} ${category?.label || ''}`.toLowerCase();
  }

  async requestFileAccess(input: HTMLInputElement): Promise<void> {
    if (this.sending || !this.groupId || !this.canPostInCurrentGroup) return;
    const allowed = await this.confirm.confirm({
      title: 'Allow File Access',
      message: 'Allow this chat to open your files so you can choose an attachment to send?',
      confirmText: 'Allow',
      cancelText: 'Cancel'
    });
    if (!allowed) return;
    input.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.groupId || this.sending || !this.canPostInCurrentGroup) return;
    if (file.size > 2.5 * 1024 * 1024) {
      this.toast.show('File cannot exceed 2.5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const attachment: ChatAttachment = {
        kind: 'file',
        name: file.name || 'attachment',
        type: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl: String(reader.result || '')
      };
      this.sendAttachment(attachment);
    };
    reader.onerror = () => this.toast.show('Unable to read selected file.');
    reader.readAsDataURL(file);
  }

  async toggleRecording(): Promise<void> {
    if (this.recording) {
      this.stopRecording(true);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      this.toast.show('Voice recording is not supported in this browser.');
      return;
    }
    const allowed = await this.confirm.confirm({
      title: 'Allow Microphone',
      message: 'Allow this chat to access your microphone so you can record and send a voice message?',
      confirmText: 'Allow',
      cancelText: 'Cancel'
    });
    if (!allowed) return;
    try {
      this.recordingStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.recordingChunks = [];
      this.recordingStartedAt = Date.now();
      this.mediaRecorder = new MediaRecorder(this.recordingStream);
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.recordingChunks.push(event.data);
        }
      };
      this.mediaRecorder.onstop = () => this.finishRecording();
      this.mediaRecorder.start();
      this.recording = true;
      this.toast.show('Recording started. Tap the mic again to send.');
    } catch {
      this.toast.show('Microphone permission was not granted.');
      this.stopRecording(false);
    }
  }

  toggleCallMenu(): void {
    this.callMenuOpen = !this.callMenuOpen;
    this.emojiPickerOpen = false;
    if (this.callMenuOpen) {
      const firstMember = this.callableMembers[0];
      this.selectedCallUserId = this.selectedCallUserId || Number(firstMember?.tenantUserId ?? 0);
    }
  }

  async startCall(callType: 'audio' | 'video'): Promise<void> {
    if (!this.groupId || !this.selectedCallUserId) return;
    const target = this.callableMembers.find((member) => Number(member.tenantUserId) === Number(this.selectedCallUserId));
    if (!target) {
      this.toast.show('Select a group member to call.');
      return;
    }
    if (!this.isEmployeeOnline(target)) {
      this.toast.show(`${this.employeeName(target)} is offline. Sending missed ${callType} call notification.`);
    }
    try {
      await this.realtime.requestCall(this.groupId, this.selectedCallUserId, callType);
      this.callMenuOpen = false;
    } catch {
      this.toast.show('Call API error: unable to start call. Check API server and SignalR connection.', 4500);
    }
  }

  dismissIncomingCall(): void {
    this.incomingCall = undefined;
  }

  async acceptIncomingCall(): Promise<void> {
    const call = this.incomingCall;
    if (!call) return;
    try {
      await this.startPeerCall(call, call.callerUserId, false);
      await this.realtime.acceptCall(call);
      this.incomingCall = undefined;
      this.callStatusText = `Connected with ${call.callerName}`;
    } catch (err) {
      this.callError = this.formatCallError(err);
      this.toast.show(this.callError, 4500);
      this.closePeerCall();
    }
  }

  async rejectIncomingCall(): Promise<void> {
    const call = this.incomingCall;
    if (!call) return;
    this.incomingCall = undefined;
    try {
      await this.realtime.rejectCall(call);
    } catch {
      this.toast.show('Call API error: unable to reject call.', 4500);
    }
  }

  async endActiveCall(): Promise<void> {
    const call = this.activeCall;
    const peerUserId = this.activeCallPeerUserId;
    this.closePeerCall();
    if (call && peerUserId > 0) {
      try {
        await this.realtime.endCall(call.groupId, peerUserId, call.callType);
      } catch {
        this.toast.show('Call API error: unable to notify the other user that the call ended.', 4500);
      }
    }
  }

  isEmployeeOnline(employee: EmployeeItem): boolean {
    return this.onlineUserIds.has(Number(employee.tenantUserId ?? 0));
  }

  formatFileSize(size: number): string {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
    return `${(size / 1024 / 1024).toFixed(1)} MB`;
  }

  sendMessage(): void {
    const text = this.draft.trim();
    if (!text || this.sending || !this.groupId || !this.canPostInCurrentGroup) return;
    this.sendTextMessage(text);
  }

  canEditMessage(message: ChatMessage): boolean {
    return Boolean(message.mine && !message.attachment && !message.system &&
      Date.now() - Date.parse(message.createdAtUtc) <= 15 * 60 * 1000);
  }

  canDeleteMessage(message: ChatMessage): boolean {
    return Boolean(message.mine && !message.system &&
      Date.now() - Date.parse(message.createdAtUtc) <= 60 * 60 * 60 * 1000);
  }

  startEditMessage(message: ChatMessage): void {
    if (!this.canEditMessage(message)) return;
    this.editingMessageId = message.id;
    this.editDraft = message.text;
  }

  cancelEditMessage(): void {
    this.editingMessageId = 0;
    this.editDraft = '';
  }

  saveEditMessage(message: ChatMessage): void {
    const text = this.editDraft.trim();
    if (!text || this.savingMessage || !this.canEditMessage(message)) return;
    this.savingMessage = true;
    this.api.editGroupChatMessage(this.groupId, message.id, text).subscribe({
      next: (updated) => {
        this.mergeMessages([updated]);
        this.cancelEditMessage();
        this.savingMessage = false;
        this.renderMessages();
      },
      error: (error) => {
        this.toast.show(this.formatApiError(error) || 'Message could not be edited.');
        this.savingMessage = false;
      }
    });
  }

  async deleteMessage(message: ChatMessage): Promise<void> {
    if (!this.canDeleteMessage(message)) return;
    const allowed = await this.confirm.confirm({
      title: 'Delete for everyone?',
      message: 'This message will be removed for everyone in the group.',
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });
    if (!allowed) return;
    this.api.deleteGroupChatMessage(this.groupId, message.id).subscribe({
      next: () => {
        this.messages = this.messages.filter((item) => item.id !== message.id);
        this.renderMessages();
      },
      error: (error) => this.toast.show(this.formatApiError(error) || 'Message could not be deleted.')
    });
  }

  private sendTextMessage(text: string): void {
    const optimisticId = this.nextOptimisticId--;
    const optimisticMessage: ChatMessage = {
      id: optimisticId,
      author: this.auth.currentUser() || this.auth.currentUserEmail() || 'You',
      role: 'You',
      time: this.formatMessageTime(new Date().toISOString()),
      createdAtUtc: new Date().toISOString(),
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

  private sendAttachment(attachment: ChatAttachment): void {
    const payload = `${this.attachmentPrefix}${JSON.stringify(attachment)}`;
    const optimisticId = this.nextOptimisticId--;
    const optimisticMessage: ChatMessage = {
      id: optimisticId,
      author: this.auth.currentUser() || this.auth.currentUserEmail() || 'You',
      role: 'You',
      time: this.formatMessageTime(new Date().toISOString()),
      createdAtUtc: new Date().toISOString(),
      text: attachment.kind === 'voice' ? 'Voice message' : attachment.name,
      attachment,
      mine: true
    };
    this.messages = [...this.messages, optimisticMessage];
    this.sending = true;
    this.renderMessages();
    this.api.sendGroupChatMessage(this.groupId, payload).subscribe({
      next: (message) => {
        this.messages = this.messages.filter((item) => item.id !== optimisticId);
        this.mergeMessages([message]);
        this.sending = false;
        this.renderMessages();
      },
      error: () => {
        this.messages = this.messages.filter((item) => item.id !== optimisticId);
        this.toast.show('Attachment was not sent.');
        this.sending = false;
        this.renderMessages();
      }
    });
  }

  private stopRecording(shouldSend: boolean): void {
    const recorder = this.mediaRecorder;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = shouldSend ? () => this.finishRecording() : null;
      recorder.stop();
    }
    this.recording = false;
    this.recordingStream?.getTracks().forEach((track) => track.stop());
    this.recordingStream = undefined;
    this.mediaRecorder = undefined;
    if (!shouldSend) {
      this.recordingChunks = [];
    }
  }

  private finishRecording(): void {
    const chunks = this.recordingChunks;
    this.recordingChunks = [];
    this.recording = false;
    this.recordingStream?.getTracks().forEach((track) => track.stop());
    this.recordingStream = undefined;
    if (chunks.length === 0) return;
    const blob = new Blob(chunks, { type: chunks[0]?.type || 'audio/webm' });
    if (blob.size > 2.5 * 1024 * 1024) {
      this.toast.show('Voice message cannot exceed 2.5 MB.');
      return;
    }
    const durationSeconds = Math.max(1, Math.round((Date.now() - this.recordingStartedAt) / 1000));
    const reader = new FileReader();
    reader.onload = () => {
      this.sendAttachment({
        kind: 'voice',
        name: `Voice message (${durationSeconds}s)`,
        type: blob.type || 'audio/webm',
        size: blob.size,
        dataUrl: String(reader.result || ''),
        durationSeconds
      });
    };
    reader.onerror = () => this.toast.show('Unable to prepare voice message.');
    reader.readAsDataURL(blob);
  }

  private async startPeerCall(call: GroupCallEvent, peerUserId: number, initiator: boolean): Promise<void> {
    this.closePeerCall(false);
    this.activeCall = call;
    this.activeCallPeerUserId = peerUserId;
    this.callPeerName = Number(call.callerUserId) === Number(this.auth.currentUserId()) ? call.targetName : call.callerName;
    this.callStatusText = initiator ? `Calling ${this.callPeerName}...` : `Connecting with ${this.callPeerName}...`;
    this.callError = '';
    this.localCallStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: call.callType === 'video'
    });
    this.remoteCallStream = new MediaStream();
    this.peerConnection = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });
    this.localCallStream.getTracks().forEach((track) => this.peerConnection?.addTrack(track, this.localCallStream!));
    this.peerConnection.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((track) => this.remoteCallStream?.addTrack(track));
      this.attachRemoteStream();
    };
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        void this.realtime.sendCallSignal(call.groupId, peerUserId, call.callType, 'ice', event.candidate);
      }
    };
    this.peerConnection.onconnectionstatechange = () => {
      const state = this.peerConnection?.connectionState;
      if (state === 'connected') {
        this.zone.run(() => this.callStatusText = `Connected with ${this.callPeerName}`);
      }
      if (state === 'failed' || state === 'disconnected') {
        this.zone.run(() => this.callError = 'Call connection failed or disconnected.');
      }
    };
    this.renderMessages();
    setTimeout(() => {
      this.attachLocalStream();
      this.attachRemoteStream();
    }, 0);
    if (initiator) {
      const offer = await this.peerConnection.createOffer();
      await this.peerConnection.setLocalDescription(offer);
      await this.realtime.sendCallSignal(call.groupId, peerUserId, call.callType, 'offer', offer);
    }
  }

  private async handleCallSignal(signal: GroupCallSignalEvent): Promise<void> {
    if (!this.activeCall || !this.peerConnection || signal.groupId !== this.groupId) return;
    if (Number(signal.targetUserId) !== Number(this.auth.currentUserId())) return;
    const data = JSON.parse(signal.data);
    if (signal.signalType === 'offer') {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data));
      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);
      await this.realtime.sendCallSignal(signal.groupId, signal.fromUserId, signal.callType, 'answer', answer);
      return;
    }
    if (signal.signalType === 'answer') {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data));
      return;
    }
    if (signal.signalType === 'ice') {
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(data));
    }
  }

  private attachLocalStream(): void {
    const localVideo = this.localVideo?.nativeElement;
    if (localVideo && this.localCallStream) {
      localVideo.srcObject = this.localCallStream;
    }
  }

  private attachRemoteStream(): void {
    const element = this.activeCall?.callType === 'video'
      ? this.remoteVideo?.nativeElement
      : this.remoteAudio?.nativeElement;
    if (element && this.remoteCallStream) {
      element.srcObject = this.remoteCallStream;
    }
  }

  private closePeerCall(clearActive = true): void {
    this.peerConnection?.close();
    this.peerConnection = undefined;
    this.localCallStream?.getTracks().forEach((track) => track.stop());
    this.remoteCallStream?.getTracks().forEach((track) => track.stop());
    this.localCallStream = undefined;
    this.remoteCallStream = undefined;
    this.activeCallPeerUserId = 0;
    if (clearActive) {
      this.activeCall = undefined;
      this.callStatusText = '';
      this.callError = '';
      this.callPeerName = '';
    }
  }

  private formatCallError(error: unknown): string {
    const raw = error instanceof Error ? error.message : String(error || '');
    const cleaned = raw.replace(/^HubException:\s*/i, '').trim();
    return cleaned ? `Call API error: ${cleaned}` : 'Call API error: unable to process call.';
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
    void this.router.navigateByUrl(this.returnHomeOnClose ? '/' : '/account/groups');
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
    if (this.group) {
      this.openGroupSettings(undefined, this.group);
    }
  }

  openGroupSettings(event: Event | undefined, group: GroupItem): void {
    event?.preventDefault();
    event?.stopPropagation();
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
    this.settingsInviteKeys = new Set<string>();
    this.settingsAdminIds = new Set((group.adminEmployeeIds ?? []).map((id) => Number(id)));
  }

  closeGroupSettings(): void {
    this.settingsGroupId = 0;
    this.settingsInviteKeys = new Set<string>();
    this.settingsMemberSearch = '';
  }

  onSettingsGroupPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!this.canEditSettings) {
      input.value = '';
      return;
    }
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
    if (!this.canEditSettings) return;
    this.settingsGroupPhotoDataUrl = '';
    if (input) input.value = '';
  }

  saveSettingsGroup(): void {
    const settingsGroup = this.settingsGroup;
    const name = this.settingsGroupName.trim();
    if (!settingsGroup || !this.canEditSettings || !name || this.savingSettingsGroup) return;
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
        this.savingSettingsGroup = false;
        this.closeGroupSettings();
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
    if (!settingsGroup || !this.canEditSettings || this.addingSettingsMembers || this.settingsInviteKeys.size === 0) return;
    const candidates = this.settingsInviteCandidates.filter((candidate) => this.settingsInviteKeys.has(candidate.key));
    if (candidates.length === 0) return;
    this.addingSettingsMembers = true;
    forkJoin(
      candidates.map((candidate) =>
        this.api.sendGroupInvite(settingsGroup.groupId, candidate.email, candidate.employeeId > 0 ? candidate.employeeId : undefined)
          .pipe(catchError(() => of(null)))
      )
    ).subscribe({
      next: (results) => {
        const sentCount = results.filter(Boolean).length;
        candidates
          .filter((_, index) => !!results[index])
          .forEach((candidate) => this.localPendingInviteEmails.add(candidate.email.trim().toLowerCase()));
        this.settingsInviteKeys = new Set<string>();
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

  async deleteSettingsGroup(): Promise<void> {
    const settingsGroup = this.settingsGroup;
    if (!settingsGroup || !this.canEditSettings || this.deletingSettingsGroupId) return;
    const confirmed = await this.confirm.confirm({
      title: 'Delete Group',
      message: `Delete ${settingsGroup.name}?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      destructive: true
    });
    if (!confirmed) return;
    this.deletingSettingsGroupId = settingsGroup.groupId;
    this.api.deleteGroup(settingsGroup.groupId).subscribe({
      next: () => {
        this.groups = this.groups.filter((item) => item.groupId !== settingsGroup.groupId);
        if (this.groupId === settingsGroup.groupId) {
          this.cleanupChatConnection();
          this.group = undefined;
          this.groupId = 0;
          this.chatOpen = false;
          this.messages = [];
        }
        this.deletingSettingsGroupId = 0;
        this.closeGroupSettings();
        this.toast.show(`${settingsGroup.name} deleted.`);
        this.router.navigateByUrl('/account/groups');
      },
      error: (err) => {
        this.deletingSettingsGroupId = 0;
        this.toast.show(this.formatApiError(err?.error) || 'Failed to delete group.');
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
    if (!settingsGroup || !this.canEditSettings || this.deletingSettingsMemberId) return;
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

  toggleSettingsInvite(key: string): void {
    if (!this.canEditSettings) return;
    const next = new Set(this.settingsInviteKeys);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.settingsInviteKeys = next;
  }

  isSettingsInviteSelected(key: string): boolean {
    return this.settingsInviteKeys.has(key);
  }

  toggleSettingsAdmin(empId: number): void {
    if (!this.canEditSettings) return;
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
    const system = this.isSystemMessage(message.message);
    const attachment = this.parseAttachment(message.message);
    return {
      id: message.messageId,
      author: message.senderName || 'Member',
      role: mine ? 'You' : 'Member',
      time: this.formatMessageTime(message.createdAtUtc),
      createdAtUtc: message.createdAtUtc,
      text: attachment ? (attachment.kind === 'voice' ? 'Voice message' : attachment.name) : message.message,
      attachment,
      mine,
      system,
      edited: message.edited
    };
  }

  private parseAttachment(text: string): ChatAttachment | undefined {
    if (!text?.startsWith(this.attachmentPrefix)) return undefined;
    try {
      const parsed = JSON.parse(text.slice(this.attachmentPrefix.length)) as Partial<ChatAttachment>;
      if (
        (parsed.kind === 'file' || parsed.kind === 'voice') &&
        typeof parsed.name === 'string' &&
        typeof parsed.type === 'string' &&
        typeof parsed.dataUrl === 'string'
      ) {
        return {
          kind: parsed.kind,
          name: parsed.name,
          type: parsed.type,
          size: Number(parsed.size) || 0,
          dataUrl: parsed.dataUrl,
          durationSeconds: Number(parsed.durationSeconds) || undefined
        };
      }
    } catch {
      return undefined;
    }
    return undefined;
  }

  private isSystemMessage(text: string): boolean {
    const value = (text || '').trim().toLowerCase();
    if (!value) return false;
    return value.includes('created this group') ||
      value.includes('joined this group') ||
      /assigned .+ license to .+\.$/.test(value) ||
      /removed .+ license from .+\.$/.test(value);
  }

  private loadMembers(): void {
    forkJoin({
      employees: this.api.getEmployees().pipe(catchError(() => of([] as EmployeeItem[]))),
      inviteUsers: this.api.getGroupInviteCandidates().pipe(catchError(() => of([] as ApiUser[]))),
      users: this.api.getUsers().pipe(catchError(() => of([] as ApiUser[])))
    }).subscribe({
      next: ({ employees, inviteUsers, users }) => {
        this.employees = employees;
        this.inviteUsers = inviteUsers;
        this.adminEmails = new Set(
          users
            .filter((user) => (user.roles ?? []).some((role) => role.toLowerCase() === 'admin'))
            .map((user) => user.email.trim().toLowerCase())
            .filter(Boolean)
        );
      }
    });
  }

  private isAdminAccount(emailValue: string | undefined, nameValue = ''): boolean {
    const email = (emailValue ?? '').trim().toLowerCase();
    const [localPart = '', domain = ''] = email.split('@');
    const fullName = nameValue.trim().toLowerCase();
    const isPristaAdminEmail = localPart.startsWith('admin') && domain.includes('pristatech');
    const isPristaAdminName = fullName.includes('prista') && fullName.includes('admin');
    return this.adminEmails.has(email) || isPristaAdminEmail || isPristaAdminName;
  }

  private currentEmployeeId(): number {
    const email = this.auth.currentUserEmail().trim().toLowerCase();
    const employee = this.employees.find((item) => item.primaryEmail.trim().toLowerCase() === email);
    return employee?.empId ?? 0;
  }

  private openGroupChat(group: GroupItem, updateUrl: boolean): void {
    this.cleanupChatConnection();
    this.closeGroupSettings();
    this.group = group;
    this.groupId = group.groupId;
    this.chatOpen = true;
    this.messages = this.readCachedMessages(group.groupId);
    this.loading = this.messages.length === 0;
    this.draft = '';
    this.selectedCallUserId = 0;
    this.incomingCall = undefined;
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
    this.deletedMessageSubscription?.unsubscribe();
    this.deletedMessageSubscription = undefined;
    this.onlineUsersSubscription?.unsubscribe();
    this.onlineUsersSubscription = undefined;
    this.incomingCallSubscription?.unsubscribe();
    this.incomingCallSubscription = undefined;
    this.callStatusSubscription?.unsubscribe();
    this.callStatusSubscription = undefined;
    this.callAcceptedSubscription?.unsubscribe();
    this.callAcceptedSubscription = undefined;
    this.callRejectedSubscription?.unsubscribe();
    this.callRejectedSubscription = undefined;
    this.callEndedSubscription?.unsubscribe();
    this.callEndedSubscription = undefined;
    this.callSignalSubscription?.unsubscribe();
    this.callSignalSubscription = undefined;
    this.onlineUserIds = new Set<number>();
    this.callMenuOpen = false;
    this.closePeerCall();
    void this.realtime.disconnect();
    if (this.chatRefreshTimer) {
      clearInterval(this.chatRefreshTimer);
      this.chatRefreshTimer = null;
    }
  }

  private startChatRefresh(): void {
    if (this.chatRefreshTimer || !this.groupId) return;
    this.chatRefreshTimer = setInterval(() => this.loadMessages(false), 12000);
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
    this.deletedMessageSubscription = this.realtime.deletedMessages$.subscribe((deleted) => {
      this.zone.run(() => {
        if (deleted.groupId !== this.groupId) return;
        this.messages = this.messages.filter((message) => message.id !== deleted.messageId);
        this.renderMessages();
      });
    });
    this.onlineUsersSubscription?.unsubscribe();
    this.onlineUsersSubscription = this.realtime.onlineUsers$.subscribe((userIds) => {
      this.zone.run(() => {
        this.onlineUserIds = new Set(userIds);
        this.cdr.markForCheck();
      });
    });
    this.incomingCallSubscription?.unsubscribe();
    this.incomingCallSubscription = this.realtime.incomingCalls$.subscribe((call) => {
      this.zone.run(() => {
        if (call.groupId !== this.groupId) return;
        this.incomingCall = call;
        this.toast.show(`${call.callerName} is calling you (${call.callType}).`);
        this.cdr.markForCheck();
      });
    });
    this.callStatusSubscription?.unsubscribe();
    this.callStatusSubscription = this.realtime.callStatuses$.subscribe((call) => {
      this.zone.run(async () => {
        const status = call.isOnline ? 'online' : 'offline';
        const note = call.isOnline
          ? `${call.targetName} is online. ${call.callType} call notification sent.`
          : `${call.targetName} is offline. Missed ${call.callType} call notification saved.`;
        this.toast.show(`${status}: ${note}`);
        if (call.isOnline && Number(call.callerUserId) === Number(this.auth.currentUserId())) {
          this.activeCall = call;
          this.activeCallPeerUserId = call.targetUserId;
          this.callPeerName = call.targetName;
          this.callStatusText = `Calling ${call.targetName}...`;
          this.callError = '';
        }
      });
    });
    this.callAcceptedSubscription?.unsubscribe();
    this.callAcceptedSubscription = this.realtime.callAccepted$.subscribe((call) => {
      this.zone.run(async () => {
        if (!this.activeCall || call.groupId !== this.groupId) return;
        this.callStatusText = `${call.callerName} accepted the call`;
        if (Number(this.activeCall.callerUserId) === Number(this.auth.currentUserId())) {
          try {
            await this.startPeerCall(this.activeCall, this.activeCallPeerUserId, true);
          } catch (err) {
            this.callError = this.formatCallError(err);
            this.toast.show(this.callError, 4500);
            this.closePeerCall();
          }
        }
      });
    });
    this.callRejectedSubscription?.unsubscribe();
    this.callRejectedSubscription = this.realtime.callRejected$.subscribe((call) => {
      this.zone.run(() => {
        this.toast.show(`${call.callerName} rejected the ${call.callType} call.`);
        this.closePeerCall();
      });
    });
    this.callEndedSubscription?.unsubscribe();
    this.callEndedSubscription = this.realtime.callEnded$.subscribe(() => {
      this.zone.run(() => {
        this.toast.show('Call ended.');
        this.closePeerCall();
      });
    });
    this.callSignalSubscription?.unsubscribe();
    this.callSignalSubscription = this.realtime.callSignals$.subscribe((signal) => {
      this.zone.run(() => void this.handleCallSignal(signal));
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
          this.writeCachedMessages(requestedGroupId, messages);
          this.renderMessages();
        });
      },
      error: () => {
        this.zone.run(() => {
          if (requestedGroupId !== this.groupId || !this.chatOpen) return;
          this.loading = false;
          this.renderMessages();
          if (showNavigationError) {
            this.toast.show('Chat is open. Messages are syncing in the background.', 3500);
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

  private readCachedMessages(groupId: number): ChatMessage[] {
    try {
      const raw = sessionStorage.getItem(`${this.messageCachePrefix}${groupId}`);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((item) => this.toChatMessage(item as GroupChatMessageItem))
        .filter((item) => Number.isFinite(item.id))
        .sort((a, b) => a.id - b.id);
    } catch {
      return [];
    }
  }

  private writeCachedMessages(groupId: number, messages: GroupChatMessageItem[]): void {
    try {
      sessionStorage.setItem(`${this.messageCachePrefix}${groupId}`, JSON.stringify(messages.slice(-50)));
    } catch {
      // Large attachments can exceed storage quota; realtime and API refresh still work.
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

