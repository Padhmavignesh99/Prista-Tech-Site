import { CommonModule } from '@angular/common';
import { ApplicationRef, ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { AccountContextService } from '../core/account-context.service';
import { GroupCallControlEvent, GroupCallControlType, GroupCallEvent, GroupCallSignalEvent, GroupChatRealtimeService } from '../core/group-chat-realtime.service';
import { ApiUser, EmployeeItem, GroupCallHistoryItem, GroupChatMessageItem, GroupItem } from '../core/models';
import { ToastService } from '../core/toast.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { appConfigValues } from '../core/config';

type GroupPrivacy = 'closed' | 'open';

interface ChatMessage {
  id: number;
  author: string;
  role: string;
  time: string;
  createdAtUtc: string;
  text: string;
  attachment?: ChatAttachment;
  callInvitation?: GroupCallInvitation;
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

interface GroupCallInvitation {
  callId: number;
  callType: 'audio' | 'video';
  callerUserId: number;
}

interface VoicePlaybackState {
  currentTime: number;
  duration: number;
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
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="chat-shell" [class.settings-open]="settingsGroup" [class.sidebar-collapsed]="showAccountWorkspace && sidebarCollapsed" [class.header-entry]="!showAccountWorkspace">
      <nav class="chat-workspace-breadcrumb" aria-label="Breadcrumb">
        <button type="button" class="workspace-sidebar-toggle" [attr.aria-label]="sidebarCollapsed ? 'Open group menu' : 'Hide group menu'" (click)="toggleSidebar()"><span aria-hidden="true">{{ sidebarCollapsed ? '☰' : '‹' }}</span></button>
        <a routerLink="/account">Account</a>
        <span aria-hidden="true">/</span>
        <strong>Chat</strong>
      </nav>
      <aside class="group-pane" [class.collapsed]="sidebarCollapsed">
        <header class="group-pane-head">
          <h2>{{ userGroupTitle() }}</h2>
          @if (!accountContext.isGroupAccount()) {
            <div class="pane-actions">
              <button type="button" aria-label="Close group chat" (click)="closeGroupChatPage()">&#10005;</button>
            </div>
          }
        </header>

        <nav class="workspace-side-nav" aria-label="Group navigation">
          <a routerLink="/account/groups" [queryParams]="{ from: 'account' }"><span class="workspace-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M16 20v-1.8a3.2 3.2 0 0 0-3.2-3.2H6.2A3.2 3.2 0 0 0 3 18.2V20M9.5 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM17 11a3 3 0 1 0 0-6M17 15c2.4 0 4 1.4 4 3.5V20"/></svg></span>All Groups</a>
          <a class="active" routerLink="/account/groups/chat" [queryParams]="{ from: 'account' }"><span class="workspace-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 15a4 4 0 0 1-4 4H8l-5 3 1.6-4.8A7 7 0 0 1 2 12c0-3.9 3.8-7 9-7s9 3.1 9 7v3Z"/></svg></span>Chat</a>
          <a routerLink="/account/groups" [queryParams]="{ from: 'account', view: 'invites' }"><span class="workspace-nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 6h18v12H3zM3 7l9 7 9-7"/></svg></span>Group Invited</a>
        </nav>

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

      <aside class="message-groups-pane" aria-label="Group messages">
        <header>
          <h2>Messages</h2>
          <label class="mobile-chat-search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
            <input type="search" name="mobileChatSearch" placeholder="Search chats..." [(ngModel)]="search" />
          </label>
        </header>
        <section class="message-group-list" aria-label="Group conversations">
          @for (item of filteredGroups; track item.groupId) {
            <button type="button" class="message-group-item" [class.active]="item.groupId === groupId && chatOpen" (click)="selectGroup(item)">
              <span class="message-group-avatar">
                @if (item.groupPhotoDataUrl) {
                  <img [src]="item.groupPhotoDataUrl" alt="" />
                } @else {
                  {{ initialsFromName(item.name || 'Group') }}
                }
              </span>
              <span class="message-group-copy">
                <strong>{{ item.name || 'Group Chat' }}</strong>
                <small>{{ item.groupId === groupId ? latestPreview : groupSummary(item) }}</small>
              </span>
              <time>{{ item.groupId === groupId ? (latestTime || 'Now') : '' }}</time>
            </button>
          }
        </section>
        <button type="button" class="mobile-compose-chat" aria-label="Compose a new chat" (click)="search = ''">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h11v4H8v8h7v4H4z"></path><path d="m13 15 7-7-3-3-7 7v3z"></path></svg>
        </button>
        <nav class="mobile-chat-nav" aria-label="Chat navigation">
          <a class="active" routerLink="/account/groups/chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4Z"></path><path d="M8 9h8M8 12h5"></path></svg><span>Chat</span></a>
          <a routerLink="/account/groups"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"></circle><circle cx="17" cy="9" r="2.5"></circle><path d="M3 20c.4-4 2.4-6 6-6s5.6 2 6 6M14 15c3.8-.6 6 1.1 6.5 4.5"></path></svg><span>Teams</span></a>
          <a routerLink="/account"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v6M4 7h6M14 5h5v5h-5zM14 14h5v5h-5zM4 14h5v5H4z"></path></svg><span>Calls</span></a>
          <a routerLink="/account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"></circle><circle cx="12" cy="12" r="1.6"></circle><circle cx="19" cy="12" r="1.6"></circle></svg><span>More</span></a>
        </nav>
      </aside>

      @if (chatOpen) {
      <main class="chat-main">
        <header class="chat-top">
          <button type="button" class="mobile-back" aria-label="Back to chats" (click)="closeChat(true)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
          </button>
          <div class="chat-title">
            <span class="title-group-picture" aria-hidden="true">
              @if (group?.groupPhotoDataUrl) {
                <img [src]="group?.groupPhotoDataUrl" alt="" />
              } @else {
                {{ initialsFromName(group?.name || 'Group') }}
              }
            </span>
            <div class="chat-title-copy">
              <h1>{{ group?.name || 'Group Chat' }}</h1>
              <p>Active now</p>
            </div>
          </div>
          <div class="header-actions">
            <button type="button" class="meeting-action" aria-label="Start an audio call" title="Audio call" (click)="openCallMenu('audio')">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 3.8 9.7 8l-2 2.1a15.7 15.7 0 0 0 6.2 6.2l2.1-2 4.2 2.5v2.6c0 .9-.7 1.6-1.6 1.6C10 20.5 3.5 14 3 5.4c0-.9.7-1.6 1.6-1.6h2.6Z"/></svg>
            </button>
            <button type="button" class="meeting-action" aria-label="Start a video call" title="Video call" (click)="openCallMenu('video')">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3Z"/></svg>
            </button>
            <button type="button" class="header-icon-btn" aria-label="More group actions" aria-haspopup="menu" [attr.aria-expanded]="moreMenuOpen" (click)="toggleMoreMenu()">&#8942;</button>
          </div>
          @if (callMenuOpen) {
            <button type="button" class="popup-dismiss-layer" aria-label="Close call confirmation" (click)="cancelCallMenu()"></button>
            <div class="call-menu" role="dialog" aria-modal="true" [attr.aria-label]="'Confirm ' + pendingCallType + ' call'" (click)="$event.stopPropagation()">
              <strong>Start {{ pendingCallType }} call?</strong>
              <p>A call invitation will be sent to this group.</p>
              <div class="call-menu-actions">
                <button type="button" class="cancel-call" (click)="cancelCallMenu()">Cancel</button>
                <button type="button" (click)="startGroupCall()" [disabled]="startingGroupCall">{{ startingGroupCall ? 'Starting...' : 'Call' }}</button>
              </div>
            </div>
          }
          @if (moreMenuOpen) {
            <button type="button" class="popup-dismiss-layer" aria-label="Close group menu" (click)="closeMoreMenu()"></button>
            <div class="group-more-menu" role="menu" (click)="$event.stopPropagation()">
              <button type="button" role="menuitem" (click)="openInviteFromMenu()" [disabled]="!canManageCurrentGroup"><span aria-hidden="true">&#8853;</span>User Invite</button>
              <button type="button" role="menuitem" (click)="openSettingsFromMenu()" [disabled]="!canManageCurrentGroup"><span aria-hidden="true">&#9881;</span>Group Settings</button>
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
                <article class="message-row" [class.mine]="message.mine" tabindex="0" (contextmenu)="openMessageContextMenu(message.id, $event)" (keydown.shift.f10)="openMessageContextMenuFromKeyboard(message.id, $event)">
                  <span class="message-avatar">{{ initialsFromText(message.author) }}</span>
                  <div class="message-body">
                    <strong class="message-author">{{ message.author }}</strong>
                    @if (editingMessageId === message.id) {
                      <textarea class="message-edit-input" [(ngModel)]="editDraft" rows="2" aria-label="Edit message"></textarea>
                      <div class="message-edit-actions">
                        <button type="button" (click)="cancelEditMessage()">Cancel</button>
                        <button type="button" class="save-edit" (click)="saveEditMessage(message)" [disabled]="savingMessage">Save</button>
                      </div>
                    } @else if (message.callInvitation) {
                      <div class="group-call-message">
                        <span class="group-call-message-icon" aria-hidden="true">{{ message.callInvitation.callType === 'video' ? '&#127909;' : '&#128222;' }}</span>
                        <span class="group-call-message-copy">
                          <strong>{{ message.callInvitation.callType === 'video' ? 'Video' : 'Audio' }} group call</strong>
                          <small>{{ message.mine ? 'You started a group call' : message.author + ' started a group call' }}</small>
                        </span>
                        @if (canJoinGroupCall(message)) {
                          <button type="button" (click)="joinGroupCall(message.callInvitation)" [disabled]="joiningCallId === message.callInvitation.callId || !!activeCall">
                            {{ joiningCallId === message.callInvitation.callId ? 'Joining...' : 'Join' }}
                          </button>
                        }
                      </div>
                    } @else if (message.attachment) {
                      <div class="attachment-message" [class.voice]="message.attachment.kind === 'voice'" [class.media]="isImageAttachment(message.attachment) || isVideoAttachment(message.attachment)">
                        @if (!isAttachmentAvailable(message)) {
                          <div class="attachment-download-card" [class.loading]="isAttachmentDownloading(message.id)">
                            <span class="download-file-type" [class.pdf]="isPdfAttachment(message.attachment)" aria-hidden="true">
                              @if (message.attachment.kind === 'voice') {
                                <span class="mic-icon"></span>
                              } @else {
                                {{ attachmentExtension(message.attachment) }}
                              }
                            </span>
                            <span class="download-file-copy">
                              <strong>{{ message.attachment.name }}</strong>
                              <small>{{ attachmentTypeLabel(message.attachment) }} &bull; {{ formatFileSize(message.attachment.size) }}</small>
                              <em>{{ isAttachmentDownloading(message.id) ? 'Loading attachment...' : 'Load to view' }}</em>
                            </span>
                            <button type="button" class="attachment-download initial-download" [disabled]="isAttachmentDownloading(message.id)" (click)="downloadAndRevealAttachment(message)" [attr.aria-label]="'Load ' + message.attachment.name" title="Load attachment">
                              @if (isAttachmentDownloading(message.id)) { <span aria-hidden="true">...</span> } @else { <span aria-hidden="true">&#8681;</span> }
                            </button>
                          </div>
                        } @else if (message.attachment.kind === 'voice') {
                          <div class="voice-attachment-card">
                            <span class="voice-attachment-icon" aria-hidden="true"><span class="mic-icon"></span></span>
                            <div class="voice-attachment-content">
                              <strong>Voice message</strong>
                              <audio #voiceAudio preload="metadata" [src]="message.attachment.dataUrl" (loadedmetadata)="updateVoiceProgress(message.id, voiceAudio)" (timeupdate)="updateVoiceProgress(message.id, voiceAudio)" (ended)="updateVoiceProgress(message.id, voiceAudio)"></audio>
                              <div class="custom-voice-player">
                                <button type="button" class="voice-play-btn" [attr.aria-label]="isVoicePlaying(message.id) ? 'Pause voice message' : 'Play voice message'" (click)="toggleVoicePlayback(message.id, voiceAudio)">@if (isVoicePlaying(message.id)) { <span>&#10074;&#10074;</span> } @else { <span>&#9654;</span> }</button>
                                <span>{{ formatPlaybackTime(voiceCurrentTime(message.id)) }}</span>
                                <input type="range" min="0" [max]="voiceDuration(message.id) || 1" step="0.1" [value]="voiceCurrentTime(message.id)" aria-label="Voice message position" (input)="seekVoice(voiceAudio, $event)" />
                                <span>{{ formatPlaybackTime(voiceDuration(message.id)) }}</span>
                                <span class="voice-volume" aria-hidden="true">&#128266;</span>
                              </div>
                              <small>{{ message.attachment.durationSeconds || 0 }} sec &bull; {{ formatFileSize(message.attachment.size) }}</small>
                            </div>
                            <a class="attachment-download" [href]="message.attachment.dataUrl" [download]="message.attachment.name" aria-label="Download voice message" title="Download voice message">&#8681;</a>
                          </div>
                        } @else if (isImageAttachment(message.attachment)) {
                          <div class="media-attachment-card image-attachment-card">
                            <a class="media-preview-link" [href]="message.attachment.dataUrl" target="_blank" rel="noopener" aria-label="Open full image">
                              <img [src]="message.attachment.dataUrl" [alt]="message.attachment.name" loading="lazy" />
                            </a>
                            <div class="media-attachment-meta">
                              <span><strong>{{ message.attachment.name }}</strong><small>Image &bull; {{ formatFileSize(message.attachment.size) }}</small></span>
                              <a class="attachment-download" [href]="message.attachment.dataUrl" [download]="message.attachment.name" aria-label="Download image" title="Download image">&#8681;</a>
                            </div>
                          </div>
                        } @else if (isVideoAttachment(message.attachment)) {
                          <div class="media-attachment-card video-attachment-card">
                            <video controls controlsList="nodownload noplaybackrate" disablePictureInPicture playsinline preload="metadata" [src]="message.attachment.dataUrl"></video>
                            <div class="media-attachment-meta">
                              <span><strong>{{ message.attachment.name }}</strong><small>Video &bull; {{ formatFileSize(message.attachment.size) }}</small></span>
                              <a class="attachment-download" [href]="message.attachment.dataUrl" [download]="message.attachment.name" aria-label="Download video" title="Download video">&#8681;</a>
                            </div>
                          </div>
                        } @else if (isAudioAttachment(message.attachment)) {
                          <div class="audio-file-card">
                            <span class="audio-file-icon" aria-hidden="true">
                              <svg viewBox="0 0 24 24"><path d="M9 18V5l10-2v13M9 9l10-2"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></svg>
                            </span>
                            <span class="audio-file-content">
                              <strong>{{ message.attachment.name }}</strong>
                              <small>Audio &bull; {{ formatFileSize(message.attachment.size) }}</small>
                              <audio controls preload="metadata" [src]="message.attachment.dataUrl"></audio>
                            </span>
                          </div>
                        } @else {
                          <div class="document-attachment-card">
                            <span class="document-type-icon" [class.pdf]="isPdfAttachment(message.attachment)" aria-hidden="true">{{ attachmentExtension(message.attachment) }}</span>
                            <span class="document-attachment-copy">
                              <strong>{{ message.attachment.name }}</strong>
                              <small>{{ isPdfAttachment(message.attachment) ? 'PDF document' : 'Document' }} &bull; {{ formatFileSize(message.attachment.size) }}</small>
                            </span>
                            <span class="document-actions">
                              @if (isPdfAttachment(message.attachment)) {
                                <a class="attachment-open" [href]="message.attachment.dataUrl" target="_blank" rel="noopener" aria-label="Open PDF">Open</a>
                              }
                              <a class="attachment-download" [href]="message.attachment.dataUrl" [download]="message.attachment.name" aria-label="Download document" title="Download document">&#8681;</a>
                            </span>
                          </div>
                        }
                      </div>
                    } @else {
                      <p>{{ message.text }}</p>
                      @if (message.edited) { <small class="edited-label">Edited</small> }
                    }
                    <small class="message-time">
                      @if (isMessagePinned(message.id)) { <b class="message-pinned" title="Pinned">&#128204;</b> }
                      {{ message.time }}
                      @if (message.mine) { <span>&#10003;&#10003;</span> }
                    </small>
                    @if (editingMessageId !== message.id && messageMenuId === message.id) {
                      <div class="message-actions context-open">
                          <div class="message-menu-backdrop" aria-hidden="true" (click)="closeMessageMenu()"></div>
                          <div class="message-options-menu" role="menu" [style.left.px]="messageMenuX" [style.top.px]="messageMenuY" (click)="$event.stopPropagation()">
                            <button type="button" role="menuitem" (click)="replyToMessage(message)"><span>&#8617;</span>Reply</button>
                            <button type="button" role="menuitem" (click)="openForwardMessage(message)"><span>&#10150;</span>Forward</button>
                            <button type="button" role="menuitem" (click)="saveMessage(message)"><span>&#128190;</span>Save</button>
                            <button type="button" role="menuitem" (click)="togglePinMessage(message)"><span>&#128204;</span>{{ isMessagePinned(message.id) ? 'Unpin' : 'Pin' }}</button>
                            @if (canEditMessage(message)) {
                              <button type="button" role="menuitem" (click)="startEditMessage(message); closeMessageMenu()"><span>&#9998;</span>Edit</button>
                            }
                            <button type="button" class="danger" role="menuitem" (click)="openDeleteMessage(message)"><span>&#128465;</span>Delete</button>
                          </div>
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
            @if (replyingTo) {
              <div class="reply-preview">
                <span><strong>Replying to {{ replyingTo.author }}</strong><small>{{ messagePreview(replyingTo) }}</small></span>
                <button type="button" aria-label="Cancel reply" (click)="replyingTo = undefined">&times;</button>
              </div>
            }
            <div class="message-input">
            @if (recording) {
              <div class="recording-status" role="status" aria-live="polite">
                <span class="recording-dot" aria-hidden="true"></span>
                <strong>{{ recordingTimeLabel }}</strong>
                <span class="recording-wave" aria-hidden="true">
                  @for (bar of recordingWaveBars; track $index) { <i></i> }
                </span>
                <span>Recording voice message</span>
              </div>
            } @else {
              <button type="button" class="input-icon-btn emoji-btn" aria-label="Emoji" (click)="toggleEmojiPicker()">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8M8.8 9.5h.01M15.2 9.5h.01"/></svg>
              </button>
            @if (emojiPickerOpen) {
              <button type="button" class="emoji-picker-backdrop" aria-label="Close emoji picker" (click)="toggleEmojiPicker()"></button>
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
                @if (!emojiSearch.trim() && activeEmojiCategory !== 'recent' && recentEmojis.length > 0) {
                  <strong class="emoji-section-title emoji-recent-title">Recents</strong>
                  <div class="emoji-recent-row">
                    @for (emoji of recentEmojis.slice(0, 9); track emoji) {
                      <button type="button" (click)="addEmoji(emoji)">{{ emoji }}</button>
                    }
                  </div>
                }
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
              <input #mediaInput type="file" accept="image/*,video/*" hidden (change)="onFileSelected($event)" />
              <input #documentInput type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip" hidden (change)="onFileSelected($event)" />
              <input #audioInput type="file" accept="audio/*" hidden (change)="onFileSelected($event)" />
              <button type="button" class="input-icon-btn attachment-trigger" [class.active]="attachmentMenuOpen" aria-label="Share a file" aria-haspopup="menu" [attr.aria-expanded]="attachmentMenuOpen" (click)="toggleAttachmentMenu()">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8.5 12.5 5.8-5.8a3.2 3.2 0 0 1 4.5 4.5l-7.7 7.7a4.7 4.7 0 0 1-6.7-6.7l7.3-7.3a2.8 2.8 0 0 1 4 4l-7.2 7.2a1 1 0 0 1-1.4-1.4l6.5-6.5"/></svg>
              </button>
              @if (attachmentMenuOpen) {
                <button type="button" class="attachment-menu-backdrop" aria-label="Close share menu" (click)="closeAttachmentMenu()"></button>
                <div class="attachment-menu" role="menu" aria-label="Share content">
                  <header><strong>Share content</strong><small>Choose what you want to send</small></header>
                  <button type="button" role="menuitem" (click)="chooseAttachment(mediaInput, 'camera')">
                    <span class="share-option-icon media-icon"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m4 17 5-4 3 3 2-2 6 4"/></svg></span>
                    <span><strong>Photos &amp; videos</strong><small>JPG, PNG, GIF, MP4 and more</small></span>
                  </button>
                  <button type="button" role="menuitem" (click)="chooseAttachment(documentInput, 'document')">
                    <span class="share-option-icon document-icon"><svg viewBox="0 0 24 24"><path d="M6 2h8l4 4v16H6zM14 2v5h5M9 12h6M9 16h6"/></svg></span>
                    <span><strong>Document</strong><small>PDF, Word, Excel, PowerPoint or ZIP</small></span>
                  </button>
                  <button type="button" role="menuitem" (click)="chooseAttachment(audioInput, 'document')">
                    <span class="share-option-icon audio-icon"><svg viewBox="0 0 24 24"><path d="M9 18V5l10-2v13M9 9l10-2"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></svg></span>
                    <span><strong>Audio file</strong><small>MP3, WAV, M4A and other audio</small></span>
                  </button>
                  <p><span aria-hidden="true">&#128274;</span> Files are shared only with this group.</p>
                </div>
              }
            }
            </div>
            <button
              type="button"
              class="send-btn mic-btn composer-mic"
              [class.recording]="recording"
              [disabled]="sending"
              [attr.aria-label]="recording ? 'Stop voice recording' : (draft.trim() ? 'Send message' : 'Record voice message')"
              (click)="draft.trim() ? sendMessage() : toggleRecording()">
              @if (recording) {
                <span class="recording-stop-icon" aria-hidden="true"></span>
              } @else if (sending) {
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
        <section class="group-settings-backdrop" (click)="closeGroupSettings()">
        <aside class="chat-settings-panel" role="dialog" aria-modal="true" aria-labelledby="group-settings-title" (click)="$event.stopPropagation()">
          <header>
            <div>
              <h2 id="group-settings-title">Group Setting</h2>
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
            <div class="settings-member-list current-settings-member-list">
              @for (emp of settingsMembers; track emp.empId) {
                <div class="settings-member-row current-member-row selected">
                  <span>{{ initials(emp) }}</span>
                  <strong>{{ employeeName(emp) }}</strong>
                  <button type="button" class="settings-member-more" aria-label="Member options" aria-haspopup="menu" [attr.aria-expanded]="settingsMemberMenuId === emp.empId" (click)="toggleSettingsMemberMenu(emp.empId, $event)">&#8942;</button>
                  @if (settingsMemberMenuId === emp.empId) {
                    <button type="button" class="settings-member-menu-backdrop" aria-label="Close member options" (click)="closeSettingsMemberMenu()"></button>
                    <div class="settings-member-options" role="menu" (click)="$event.stopPropagation()">
                      <button type="button" role="menuitem" (click)="changeSettingsMemberAdmin(emp)">
                        <span aria-hidden="true">&#9733;</span>{{ isSettingsAdmin(emp.empId) ? 'Remove Admin' : 'Make as Admin' }}
                      </button>
                      <button type="button" class="danger" role="menuitem" (click)="deleteSettingsMemberFromMenu(emp)" [disabled]="deletingSettingsMemberId === emp.empId">
                        <span aria-hidden="true">&#128465;</span>{{ deletingSettingsMemberId === emp.empId ? 'Deleting...' : 'Delete' }}
                      </button>
                      <button type="button" role="menuitem" (click)="unblockSettingsMember(emp)" [disabled]="!isSettingsMemberBlocked(emp) || unblockingSettingsMemberId === emp.empId">
                        <span aria-hidden="true">&#128275;</span>{{ unblockingSettingsMemberId === emp.empId ? 'Unblocking...' : 'Unblock' }}
                      </button>
                    </div>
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
        </section>
      }
      @if (inviteModalOpen) {
        <section class="invite-modal-backdrop" (click)="closeInviteModal()">
          <div class="invite-modal" role="dialog" aria-modal="true" aria-labelledby="chat-invite-title" (click)="$event.stopPropagation()">
            <header class="invite-modal-head">
              <div>
                <h2 id="chat-invite-title">Invite Team Members</h2>
                <p>Add people to the “{{ group?.name || 'group' }}” workspace.</p>
              </div>
              <button type="button" aria-label="Close invite popup" (click)="closeInviteModal()">&times;</button>
            </header>

            <div class="invite-modal-body">
              <label class="invite-field">
                <span>Add people</span>
                <div class="invite-search-box">
                  <span aria-hidden="true">&#128269;</span>
                  <input type="text" name="chatInviteSearch" placeholder="Search by name or email address..." [(ngModel)]="inviteSearch" />
                </div>
              </label>

              @if (inviteSearch.trim()) {
                <div class="invite-candidate-list" aria-label="Matching employees">
                  @for (candidate of inviteModalCandidates; track candidate.key) {
                    <button type="button" class="invite-candidate" [class.selected]="isInviteCandidateSelected(candidate.key)" (click)="toggleInviteCandidate(candidate)">
                      <span class="invite-candidate-avatar">
                        @if (candidate.profileImageDataUrl) { <img [src]="candidate.profileImageDataUrl" alt="" /> }
                        @else { {{ initialsFromText(candidate.name || candidate.email) }} }
                      </span>
                      <span class="invite-candidate-copy"><strong>{{ candidate.name }}</strong><small>{{ candidate.subtitle }}</small></span>
                      <span class="invite-candidate-action">{{ isInviteCandidateSelected(candidate.key) ? 'Selected' : 'Add' }}</span>
                    </button>
                  }
                  @if (inviteModalCandidates.length === 0) { <p>No available people found.</p> }
                </div>
              }

              <section class="invite-selected-block">
                <span>Invited ({{ inviteSelectedCandidates.length }})</span>
                <div class="invite-selected-chips">
                  @for (candidate of inviteSelectedCandidates; track candidate.key) {
                    <button type="button" (click)="toggleInviteCandidate(candidate)">{{ candidate.name }} <span>&times;</span></button>
                  }
                  @if (inviteSelectedCandidates.length === 0) { <small>No people selected yet</small> }
                </div>
              </section>

              <label class="invite-field invite-note-field">
                <span>Add a personal note <small>Optional</small></span>
                <textarea name="chatInviteNote" rows="3" placeholder="We'd love for you to join our project team..." [(ngModel)]="inviteNote"></textarea>
              </label>
            </div>

            <footer class="invite-modal-actions">
              <button type="button" class="invite-copy-link" (click)="copyInviteLink()">Copy invitation link</button>
              <button type="button" class="invite-cancel" (click)="closeInviteModal()">Cancel</button>
              <button type="button" class="invite-send" [disabled]="sendingInviteModal || inviteSelectedCandidates.length === 0" (click)="sendInviteModalRequests()">
                {{ sendingInviteModal ? 'Sending...' : 'Send Invitations' }}
              </button>
            </footer>
          </div>
        </section>
      }
      @if (deleteTarget) {
        <section class="message-dialog-backdrop" (click)="closeDeleteMessage()">
          <div class="message-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-message-title" (click)="$event.stopPropagation()">
            <header><h2 id="delete-message-title">Delete message?</h2><button type="button" aria-label="Close delete dialog" (click)="closeDeleteMessage()">&times;</button></header>
            <p>Choose where you want this message removed.</p>
            <div class="message-dialog-actions">
              <button type="button" class="secondary" (click)="closeDeleteMessage()">Cancel</button>
              <button type="button" (click)="deleteMessageForMe()">Delete for me</button>
              @if (canDeleteMessage(deleteTarget)) {
                <button type="button" class="danger" (click)="deleteMessageForEveryone()">Delete for everyone</button>
              }
            </div>
          </div>
        </section>
      }
      @if (forwardTarget) {
        <section class="message-dialog-backdrop" (click)="closeForwardMessage()">
          <div class="message-dialog forward-dialog" role="dialog" aria-modal="true" aria-labelledby="forward-message-title" (click)="$event.stopPropagation()">
            <header><h2 id="forward-message-title">Forward message</h2><button type="button" aria-label="Close forward dialog" (click)="closeForwardMessage()">&times;</button></header>
            <p>Select a group conversation.</p>
            <div class="forward-group-list">
              @for (targetGroup of groups; track targetGroup.groupId) {
                <button type="button" (click)="forwardMessageTo(targetGroup)" [disabled]="forwardingMessage">
                  <span>{{ initialsFromName(targetGroup.name) }}</span><strong>{{ targetGroup.name }}</strong><small>{{ targetGroup.employeeCount }} members</small>
                </button>
              }
            </div>
          </div>
        </section>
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
        <div #callPanel class="call-panel" [class.minimized]="callMinimized" role="dialog" aria-modal="true" aria-label="Active group call">
          <header class="call-panel-head">
            <div class="call-identity">
              <span class="call-secure" aria-hidden="true">&#128274;</span>
              <span><strong>{{ group?.name || 'Group call' }}</strong><small>{{ activeCall.callType === 'video' ? 'Video meeting' : 'Audio call' }} &bull; {{ callDurationLabel }}</small></span>
            </div>
            <div class="call-window-actions">
              <button type="button" [attr.aria-label]="callMinimized ? 'Restore call' : 'Minimize call'" (click)="callMinimized = !callMinimized">{{ callMinimized ? 'Restore' : 'Minimize' }}</button>
              <button type="button" aria-label="Full screen" (click)="toggleCallFullscreen(callPanel)">&#9974;</button>
            </div>
          </header>
          <section class="call-stage">
            @if (activeCall.callType === 'video') {
              <div class="video-call-grid" [class.remote-camera-off]="remoteCameraOff">
                <video #remoteVideo autoplay playsinline></video>
                @if (remoteCameraOff) {
                  <div class="remote-video-placeholder"><span>{{ initialsFromText(callPeerName) }}</span><strong>{{ callPeerName }}</strong><small>Camera is off</small></div>
                }
                <div class="local-video-tile" [class.camera-off]="!cameraEnabled">
                  <video #localVideo autoplay muted playsinline></video>
                  @if (!cameraEnabled) { <span>{{ currentInitial }}</span> }
                  <small>You {{ isScreenSharing ? '&bull; Presenting' : '' }}</small>
                </div>
              </div>
            } @else {
              <div class="audio-call-body">
                <span class="call-pulse one"></span><span class="call-pulse two"></span>
                <span class="audio-avatar">{{ initialsFromText(callPeerName) }}</span>
                <strong>{{ callPeerName }}</strong>
                <small>{{ callStatusText }}</small>
              </div>
              <audio #remoteAudio autoplay></audio>
            }
            <div class="call-stage-status">
              <span class="connection-dot" [class.connected]="callConnected"></span>{{ callStatusText }}
              @if (remoteMuted) { <b>{{ callPeerName }} is muted</b> }
              @if (remoteOnHold) { <b>Call is on hold</b> }
              @if (remoteHandRaised) { <b>&#9995; {{ callPeerName }} raised a hand</b> }
            </div>
            @if (captionsEnabled && liveCaption) { <div class="live-caption"><strong>You</strong> {{ liveCaption }}</div> }
            @if (isCallRecording) { <div class="recording-badge"><i></i> Recording {{ callRecordingLabel }}</div> }
            @if (callError) { <p class="call-error">{{ callError }}</p> }
          </section>
          <footer class="call-controls" aria-label="Call controls">
            <button type="button" [class.active]="microphoneMuted" [attr.aria-label]="microphoneMuted ? 'Unmute microphone' : 'Mute microphone'" (click)="toggleCallMicrophone()"><span>{{ microphoneMuted ? '&#128263;' : '&#127908;' }}</span><small>{{ microphoneMuted ? 'Unmute' : 'Mute' }}</small></button>
            @if (activeCall.callType === 'video') {
              <button type="button" [class.active]="!cameraEnabled" [attr.aria-label]="cameraEnabled ? 'Turn camera off' : 'Turn camera on'" (click)="toggleCallCamera()"><span>&#127909;</span><small>{{ cameraEnabled ? 'Camera' : 'Camera off' }}</small></button>
              <button type="button" [class.active]="isScreenSharing" aria-label="Share screen" (click)="toggleScreenShare()"><span>&#128421;</span><small>{{ isScreenSharing ? 'Stop share' : 'Share' }}</small></button>
            }
            <button type="button" [class.active]="isOnHold" aria-label="Hold or resume call" (click)="toggleCallHold()"><span>&#9208;</span><small>{{ isOnHold ? 'Resume' : 'Hold' }}</small></button>
            <button type="button" [class.active]="captionsEnabled" aria-label="Toggle live captions" (click)="toggleLiveCaptions()"><span>CC</span><small>Captions</small></button>
            <button type="button" [class.active]="handRaised" aria-label="Raise hand" (click)="toggleRaiseHand()"><span>&#9995;</span><small>{{ handRaised ? 'Lower' : 'Raise' }}</small></button>
            <button type="button" [class.active]="isCallRecording" aria-label="Record call locally" (click)="toggleCallRecording()"><span>&#9679;</span><small>{{ isCallRecording ? 'Stop' : 'Record' }}</small></button>
            <button type="button" class="more-control" [class.active]="callMoreOpen" aria-label="More call controls" (click)="callMoreOpen = !callMoreOpen"><span>&#8943;</span><small>More</small></button>
            <button type="button" class="end-call-control" aria-label="End call" (click)="endActiveCall()"><span>&#9742;</span><small>Leave</small></button>
            @if (callMoreOpen) {
              <div class="call-more-menu">
                @if (activeCall.callType === 'video') {
                  <button type="button" (click)="switchCallCamera()">&#8635; Switch front/back camera</button>
                  <button type="button" (click)="openCallPictureInPicture()">&#9635; Picture in picture</button>
                }
                <button type="button" [class.active]="lowBandwidthMode" (click)="toggleLowBandwidthMode()">&#8645; Low-bandwidth mode {{ lowBandwidthMode ? 'on' : 'off' }}</button>
                <button type="button" (click)="copyCallLink()">&#128279; Copy meeting link</button>
                <small>Noise suppression and echo cancellation are active.</small>
              </div>
            }
          </footer>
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
    /* Reference Office Suite chat screen from supplied sample. */
    :host{display:block!important;height:100%!important;max-height:100%!important;margin:0!important;background:#f4f7fb!important;color:#07111f!important;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important;overflow:hidden!important}
    .chat-shell{--blue:#075ec8;--blue-2:#2f75ed;--line:#aeb7c5;position:relative!important;width:100%!important;height:100%!important;display:grid!important;grid-template-columns:clamp(190px,20.5vw,260px) minmax(0,1fr)!important;background:linear-gradient(135deg,#f7faff 0%,#f9fbfe 55%,#eef6ff 100%)!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:hidden!important}
    .chat-shell.settings-open{grid-template-columns:clamp(190px,20.5vw,260px) minmax(0,1fr) 300px!important}
    .group-pane{background:#f1f3f6!important;border-right:1px solid var(--line)!important;display:grid!important;grid-template-rows:auto auto minmax(0,1fr)!important;overflow:hidden!important}
    .group-pane-head{height:auto!important;min-height:112px!important;padding:28px!important;background:#f1f3f6!important;display:flex!important;align-items:flex-start!important;border:0!important}
    .group-pane-head:before{content:"▣";width:44px;height:44px;border-radius:8px;background:#050505;color:#fff;display:grid;place-items:center;font-size:20px;font-weight:900;margin-right:12px;flex:0 0 auto}
    .group-pane-head h2{margin:0!important;color:#07111f!important;font-size:22px!important;line-height:1!important;font-weight:900!important}.group-pane-head h2:after{content:"Enterprise Tier";display:block;margin-top:6px;color:#263449;font-size:11px;font-weight:500}
    .pane-actions button{width:34px!important;height:34px!important;background:#fff!important;color:#102037!important;border:1px solid var(--line)!important;border-radius:8px!important;box-shadow:none!important}
    .group-search{height:42px!important;min-height:42px!important;margin:0 28px 22px!important;border:0!important;border-radius:8px!important;background:#fff!important;box-shadow:none!important;display:grid!important;grid-template-columns:34px minmax(0,1fr)!important;color:#64748b!important;padding:0 10px!important}
    .group-search input{height:auto!important;min-height:0!important;border:0!important;background:transparent!important;box-shadow:none!important;padding:0!important;font-size:14px!important}
    .group-list{padding:0 18px 26px!important;overflow:auto!important}.group-list-item{min-height:64px!important;border-radius:8px!important;padding:10px!important;gap:12px!important;background:transparent!important;border-left:0!important}.group-list-item:hover,.group-list-item.active{background:var(--blue-2)!important;color:#fff!important}.group-list-item.active .group-copy small,.group-list-item:hover .group-copy small{color:#eef6ff!important}
    .group-avatar{width:42px!important;height:42px!important;border-radius:6px!important;background:#2f75ed!important;color:#fff!important;font-size:13px!important}.group-copy strong{font-size:15px!important;color:inherit!important}.group-copy small,.group-list-item time{font-size:12px!important;color:#5d6b82!important}
    .chat-main{height:100%!important;min-width:0!important;display:grid!important;grid-template-rows:72px minmax(0,1fr) auto!important;background:transparent!important;overflow:hidden!important}
    .chat-top{height:72px!important;background:transparent!important;color:#07111f!important;border-bottom:0!important;box-shadow:none!important;padding:0 45px!important;display:grid!important;grid-template-columns:48px minmax(0,1fr) auto!important;gap:14px!important;align-items:center!important}
    .channel-icon{width:42px!important;height:42px!important;border-radius:6px!important;background:#2f75ed!important;color:#fff!important;border:0!important;font-size:13px!important}.chat-title h1{margin:0!important;font-size:24px!important;line-height:1.12!important;font-weight:900!important;color:#07111f!important}.chat-title p{margin:4px 0 0!important;color:#5d6b82!important;font-size:13px!important}
    .header-actions,.header-icon-btn{color:#12223a!important;background:transparent!important;box-shadow:none!important}.header-icon-btn{border:0!important}
    .message-list{position:relative!important;padding:24px 45px 28px!important;background:transparent!important;overflow:auto!important}.message-list:before{display:none!important}.date-pill{display:flex!important;align-items:center!important;gap:18px!important;margin:24px 0 36px!important;background:transparent!important;color:#657186!important;text-transform:uppercase!important;font-size:11px!important;font-weight:900!important;box-shadow:none!important}.date-pill:before,.date-pill:after{content:"";height:1px;flex:1;background:var(--line)}
    .secure-pill,.system-pill{width:max-content!important;margin:18px auto!important;border-radius:999px!important;border:1px solid #cbd3df!important;background:#e9edf2!important;color:#07111f!important;padding:5px 22px!important;font-size:11px!important;font-weight:900!important;box-shadow:none!important}
    .message-row{display:grid!important;grid-template-columns:42px minmax(0,1fr)!important;gap:15px!important;margin:24px 0!important}.message-row.mine{grid-template-columns:minmax(0,1fr)!important;justify-items:end!important}.message-row.mine .message-avatar{display:none!important}.message-avatar{width:42px!important;height:42px!important;border-radius:6px!important;background:linear-gradient(135deg,#d8e6f8,#425d78)!important;color:#fff!important}
    .message-body{max-width:520px!important;border:1px solid #cbd3df!important;border-radius:10px!important;background:#fff!important;box-shadow:none!important;padding:18px 20px!important;color:#07111f!important;font-size:15px!important;line-height:1.45!important}.message-row.mine .message-body{background:var(--blue)!important;color:#fff!important;border-color:var(--blue)!important}.message-author{font-size:12px!important;font-weight:900!important;color:inherit!important}.message-body p{margin:.35rem 0 0!important}.message-time{color:#506078!important;font-size:11px!important}.message-row.mine .message-time{color:#dcecff!important}
    .composer{margin:0 45px 10px!important;min-height:62px!important;border:1px solid #cbd3df!important;background:#fff!important;border-radius:16px!important;display:grid!important;grid-template-columns:minmax(0,1fr) 54px!important;gap:15px!important;align-items:center!important;padding:0 10px 0 18px!important;box-shadow:none!important}.message-input{height:auto!important;border:0!important;background:transparent!important;box-shadow:none!important;border-radius:0!important;display:grid!important;grid-template-columns:42px minmax(0,1fr) 42px 42px!important}.message-input input{font-size:15px!important}.composer .input-icon-btn{background:transparent!important;color:#0f2037!important}.send-btn.composer-mic{width:46px!important;min-width:46px!important;height:46px!important;border-radius:12px!important;background:var(--blue)!important;transform:none!important;box-shadow:none!important}
    .locked-composer{margin:0 45px 18px!important;background:#fff!important;border:1px solid #cbd3df!important;border-radius:16px!important}.locked-composer strong{background:transparent!important;color:#075ec8!important;box-shadow:none!important}
    .chat-settings-panel{height:100%!important;border-left:1px solid var(--line)!important;background:rgba(248,250,253,.9)!important;padding:34px 26px!important;display:flex!important;flex-direction:column!important;gap:0!important}.chat-settings-panel header{border-bottom:0!important;padding:0 0 28px!important}.chat-settings-panel h2{font-size:22px!important}.settings-section{border-top:1px solid var(--line)!important;border-left:0!important;border-right:0!important;border-bottom:0!important;border-radius:0!important;background:transparent!important;padding:24px 0!important}.settings-section h3{text-transform:uppercase!important;font-size:12px!important}.settings-save{background:var(--blue)!important;border-radius:8px!important}
    @media(max-width:980px){.chat-shell,.chat-shell.settings-open{grid-template-columns:86px minmax(0,1fr)!important}.group-pane-head{padding:18px 10px!important;justify-content:center!important}.group-pane-head h2,.group-search,.group-copy,.group-item-actions{display:none!important}.group-pane-head:before{margin:0!important}.group-list{padding:0 10px!important}.group-list-item{justify-content:center!important}.chat-shell.settings-open .chat-main{display:grid!important}.chat-settings-panel{position:absolute!important;right:0;top:0;bottom:0;width:min(360px,92vw)!important;z-index:5!important}}
    @media(max-width:700px){:host{margin:-.5rem!important;height:calc(100vh - 80px)!important}.chat-shell{grid-template-columns:1fr!important}.group-pane{display:none!important}.chat-top{padding:0 14px!important}.message-list{padding:18px 14px!important}.composer,.locked-composer{margin:0 14px 12px!important}}
    /* Keep the workspace menu consistent with Group Overview. */
    .chat-shell{grid-template-columns:clamp(175px,18.5vw,245px) minmax(0,1fr)!important}.chat-shell.settings-open{grid-template-columns:clamp(175px,18.5vw,245px) minmax(0,1fr) 300px!important}.group-pane{position:sticky!important;top:0!important;height:100%!important;max-height:100%!important;background:#061f57!important;border-right:1px solid #061f57!important;color:#fff!important;display:flex!important;flex-direction:column!important;padding:28px!important}.group-pane-head{min-height:auto!important;height:auto!important;padding:7px 0 0!important;margin:0 0 46px!important;background:transparent!important}.group-pane-head:before{display:none!important;content:none!important}.group-pane-head h2{display:block!important;color:#fff!important;font-size:22px!important;line-height:1.2!important}.group-pane-head h2:after{display:none!important;content:none!important}.pane-actions,.group-search,.group-list{display:none!important}.workspace-side-nav{display:grid!important;gap:8px!important}.workspace-side-nav a{width:100%!important;min-height:58px!important;padding:0 18px!important;border-radius:10px!important;background:transparent!important;color:rgba(255,255,255,.78)!important;text-decoration:none!important;display:flex!important;align-items:center!important;gap:14px!important;font-size:15px!important;font-weight:800!important}.workspace-side-nav a:hover,.workspace-side-nav a.active{background:#29477e!important;color:#fff!important}.workspace-side-nav span{width:22px!important;text-align:center!important}.chat-main{height:100%!important;min-height:0!important}
    @media(max-width:980px){.chat-shell,.chat-shell.settings-open{grid-template-columns:86px minmax(0,1fr)!important}.group-pane{padding:18px 10px!important}.group-pane-head{justify-content:center!important}.group-pane-head h2{font-size:0!important}.group-pane-head h2:before{content:"UG";width:44px;height:44px;border-radius:8px;background:#29477e;color:#fff;display:grid;place-items:center;font-size:14px}.workspace-side-nav a{justify-content:center!important;font-size:0!important;padding:0!important}.workspace-side-nav span{font-size:16px!important}}
    @media(max-width:700px){:host{margin:0!important;height:100%!important}.group-pane{display:none!important}}
    /* Fit chat inside the permanent site header/footer layout. */
    :host{height:calc(100vh - 8.5rem)!important;min-height:620px!important;max-height:none!important}.chat-shell{height:100%!important;min-height:620px!important}
    @media(max-width:700px){:host{height:calc(100vh - 7rem)!important;min-height:520px!important}.chat-shell{min-height:520px!important}}
    /* Persistent group sidebar toggle and collapsed icon rail. */
    .chat-shell{position:relative!important}.chat-shell.sidebar-collapsed{grid-template-columns:72px minmax(0,1fr)!important}.chat-shell.sidebar-collapsed.settings-open{grid-template-columns:72px minmax(0,1fr) 300px!important}.workspace-sidebar-toggle{position:absolute!important;left:calc(245px - 60px)!important;top:18px!important;z-index:40!important;width:42px!important;height:42px!important;border:1px solid #fff!important;border-radius:9px!important;background:#fff!important;color:#061f57!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:0!important;box-shadow:0 6px 18px rgba(15,23,42,.24)!important;cursor:pointer!important}.workspace-sidebar-toggle span{display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;height:100%!important;color:inherit!important;font-size:25px!important;font-weight:900!important;line-height:1!important;padding-bottom:3px!important}.sidebar-collapsed .workspace-sidebar-toggle{left:36px!important;transform:translateX(-50%)!important}.sidebar-collapsed .workspace-sidebar-toggle span{font-size:19px!important;padding:0!important}.group-pane.collapsed{padding:18px 10px!important;overflow:hidden!important}.group-pane.collapsed .group-pane-head{visibility:hidden!important;margin:0!important}.group-pane.collapsed .workspace-side-nav{margin-top:64px!important;justify-items:center!important;gap:12px!important}.group-pane.collapsed .workspace-side-nav a{width:48px!important;min-width:48px!important;height:48px!important;min-height:48px!important;padding:0!important;justify-content:center!important;gap:0!important;font-size:0!important}.group-pane.collapsed .workspace-side-nav span{width:48px!important;height:48px!important;display:flex!important;align-items:center!important;justify-content:center!important;color:#fff!important;font-size:19px!important}
    @media(max-width:700px){.workspace-sidebar-toggle{display:none!important}}
    /* Reference Messages workspace: conversation list, bubbles and composer. */
    .group-pane:not(.collapsed){background:#f7f8fd!important;color:#101a2f!important;border-right:1px solid #d8deeb!important;padding:0!important}.group-pane:not(.collapsed) .group-pane-head{height:64px!important;min-height:64px!important;margin:0!important;padding:0 18px!important;border-bottom:1px solid #d8deeb!important;background:#fff!important;display:flex!important;align-items:center!important}.group-pane:not(.collapsed) .group-pane-head h2{color:#101a2f!important;font-size:20px!important;font-weight:900!important}.group-pane:not(.collapsed) .pane-actions{display:flex!important;margin-left:auto!important}.group-pane:not(.collapsed) .pane-actions button{border:0!important;background:transparent!important;color:#64748b!important}.group-pane:not(.collapsed) .workspace-side-nav,.group-pane:not(.collapsed) .group-search{display:none!important}.group-pane:not(.collapsed) .group-list{display:block!important;padding:0!important;overflow:auto!important}.group-pane:not(.collapsed) .group-list-item{min-height:78px!important;margin:0!important;padding:12px 10px!important;border:0!important;border-bottom:1px solid #e1e6f0!important;border-radius:0!important;background:transparent!important;display:grid!important;grid-template-columns:42px minmax(0,1fr) auto!important;gap:9px!important;align-items:center!important;cursor:pointer!important}.group-pane:not(.collapsed) .group-list-item.active{border-left:0!important;background:#eaf1ff!important}.group-pane:not(.collapsed) .group-avatar{width:38px!important;height:38px!important;border-radius:9px!important;background:#2f6eea!important;color:#fff!important;font-size:12px!important}.group-pane:not(.collapsed) .group-copy{display:block!important;min-width:0!important}.group-pane:not(.collapsed) .group-copy strong{display:block!important;color:#101a2f!important;font-size:12px!important;font-weight:900!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}.group-pane:not(.collapsed) .group-copy small{display:block!important;margin-top:4px!important;color:#61708a!important;font-size:11px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}.group-pane:not(.collapsed) .group-item-actions{display:block!important;align-self:start!important}.group-pane:not(.collapsed) .group-item-actions time{color:#6c7890!important;font-size:9px!important}
    .chat-top{height:64px!important;min-height:64px!important;grid-template-columns:44px minmax(0,1fr) auto!important;padding:0 18px!important;border-bottom:1px solid #d8deeb!important;background:#fff!important}.channel-icon{width:36px!important;height:36px!important;border-radius:8px!important;background:#2f6eea!important}.chat-title h1{color:#101a2f!important;font-size:14px!important;font-weight:900!important}.chat-title p{margin-top:2px!important;color:#4f607a!important;font-size:10px!important}.header-actions{display:flex!important;align-items:center!important;gap:14px!important}.header-member-stack{display:flex!important;align-items:center!important;padding-left:8px!important}.header-member-stack span,.header-member-stack b{width:28px!important;height:28px!important;margin-left:-8px!important;border:2px solid #fff!important;border-radius:50%!important;background:#d9e7f7!important;color:#173754!important;display:grid!important;place-items:center!important;font-size:9px!important;font-weight:900!important}.header-member-stack b{background:#e6efff!important;color:#2563a8!important}.add-chat-member{color:#51627b!important;text-decoration:none!important;font-size:22px!important}.header-icon-btn{width:30px!important;height:30px!important;color:#51627b!important;font-size:20px!important}
    .chat-main{grid-template-rows:64px minmax(0,1fr) 100px!important;background:#f8faff!important}.message-list{padding:22px 26px 28px!important;background-color:#f8faff!important;background-image:radial-gradient(#d9dfeb .9px,transparent .9px)!important;background-size:14px 14px!important;overflow-y:auto!important}.message-list:before{display:none!important}.date-pill{margin:0 auto 24px!important;padding:4px 14px!important;border-radius:999px!important;background:#fff!important;color:#8490a3!important;box-shadow:0 2px 8px rgba(15,23,42,.08)!important;font-size:9px!important;font-weight:900!important;text-transform:uppercase!important}.secure-pill,.system-pill{display:none!important}.message-row{width:min(76%,620px)!important;display:grid!important;grid-template-columns:36px minmax(0,1fr)!important;gap:10px!important;margin:0 0 22px!important;align-items:start!important}.message-row.mine{width:min(76%,620px)!important;margin-left:auto!important;grid-template-columns:minmax(0,1fr) 36px!important}.message-row.mine .message-avatar{grid-column:2!important;grid-row:1!important}.message-avatar{width:34px!important;height:34px!important;border-radius:50%!important;background:#d9e7f7!important;color:#173754!important;font-size:10px!important;font-weight:900!important}.message-body{position:relative!important;min-width:0!important;border:1px solid #dde3ed!important;border-radius:8px!important;background:#fff!important;padding:15px 16px 21px!important;box-shadow:0 3px 8px rgba(15,23,42,.05)!important;color:#13213a!important}.message-row.mine .message-body{grid-column:1!important;grid-row:1!important;border-color:#c8dcf5!important;background:#eaf4ff!important}.message-author{display:block!important;margin:0 0 7px!important;color:#101a2f!important;font-size:11px!important;font-weight:900!important}.message-body p{margin:0!important;color:#192942!important;font-size:13px!important;line-height:1.45!important}.message-time{position:absolute!important;right:9px!important;bottom:5px!important;color:#718096!important;font-size:8px!important}.message-time span{color:#246ed5!important}.message-actions{position:absolute!important;right:4px!important;top:-20px!important;opacity:0!important;transition:opacity .15s!important}.message-body:hover .message-actions{opacity:1!important}.attachment-message a{min-width:260px!important;border:1px solid #d9e0eb!important;border-radius:7px!important;background:#f8faff!important;padding:11px!important;display:grid!important;grid-template-columns:30px minmax(0,1fr) auto!important;color:#142039!important}.attachment-message a>span{width:28px!important;height:32px!important;border-radius:5px!important;background:#dceaff!important;color:#1761d1!important;display:grid!important;place-items:center!important}.attachment-message a strong{font-size:11px!important}.attachment-message a small{font-size:9px!important}
    .composer{position:relative!important;grid-template-columns:minmax(0,1fr) 44px!important;align-items:center!important;gap:8px!important;min-height:100px!important;margin:0!important;padding:16px 18px 26px!important;border-top:1px solid #d8deeb!important;background:#fff!important}.composer:after{content:"@ MENTION     A  FORMAT"!important;position:absolute!important;left:20px!important;bottom:7px!important;color:#52647d!important;font-size:9px!important;font-weight:800!important;letter-spacing:.04em!important}.message-input{height:54px!important;border:1px solid #c8d3e5!important;border-radius:9px!important;background:#f3f6ff!important;grid-template-columns:36px minmax(0,1fr) 32px 32px!important;padding:0 8px!important}.message-input input{color:#17243a!important;font-size:12px!important}.message-input input::placeholder{color:#99a8bf!important}.input-icon-btn{color:#91a2bd!important}.send-btn.composer-mic{width:42px!important;min-width:42px!important;height:42px!important;border-radius:7px!important;background:#075ec8!important;transform:none!important}.send-btn.composer-mic .send-label{font-size:0!important}.send-btn.composer-mic .send-label:after{content:"➤"!important;color:#fff!important;font-size:20px!important}.locked-composer{margin:0!important;border-radius:0!important}
    @media(max-width:900px){.message-row,.message-row.mine{width:90%!important}.header-member-stack{display:none!important}}
    @media(max-width:700px){.chat-main{grid-template-rows:64px minmax(0,1fr) 86px!important}.message-list{padding:18px 12px!important}.message-row,.message-row.mine{width:96%!important}.composer{min-height:86px!important;padding:12px 10px 22px!important}}
    /* Three-column order: workspace menu, group list, conversation. */
    .chat-shell{grid-template-columns:245px 280px minmax(0,1fr)!important}.chat-shell.settings-open{grid-template-columns:245px 280px minmax(0,1fr) 300px!important}.chat-shell.sidebar-collapsed{grid-template-columns:72px 280px minmax(0,1fr)!important}.chat-shell.sidebar-collapsed.settings-open{grid-template-columns:72px 280px minmax(0,1fr) 300px!important}
    .chat-shell .group-pane:not(.collapsed){width:245px!important;min-width:245px!important;background:#061f57!important;color:#fff!important;border-right:1px solid #061f57!important;padding:28px!important}.chat-shell .group-pane:not(.collapsed) .group-pane-head{height:auto!important;min-height:auto!important;margin:0 0 46px!important;padding:7px 0 0!important;border:0!important;background:transparent!important}.chat-shell .group-pane:not(.collapsed) .group-pane-head h2{color:#fff!important;font-size:22px!important}.chat-shell .group-pane:not(.collapsed) .pane-actions{display:none!important}.chat-shell .group-pane:not(.collapsed) .workspace-side-nav{display:grid!important}.chat-shell .group-pane:not(.collapsed) .group-list,.chat-shell .group-pane:not(.collapsed) .group-search{display:none!important}
    .message-groups-pane{min-width:0!important;height:100%!important;border-right:1px solid #d8deeb!important;background:#f7f8fd!important;display:grid!important;grid-template-rows:64px minmax(0,1fr)!important;overflow:hidden!important}.message-groups-pane>header{display:flex!important;align-items:center!important;justify-content:space-between!important;padding:0 18px!important;border-bottom:1px solid #d8deeb!important;background:#fff!important}.message-groups-pane h2{margin:0!important;color:#101a2f!important;font-size:20px!important;font-weight:900!important}.message-groups-pane>header>span{color:#7c899d!important;font-size:15px!important}.message-group-list{display:block!important;overflow-y:auto!important}.message-group-item{width:100%!important;min-height:78px!important;border:0!important;border-bottom:1px solid #e1e6f0!important;border-radius:0!important;background:transparent!important;padding:12px 10px!important;display:grid!important;grid-template-columns:42px minmax(0,1fr) auto!important;align-items:center!important;gap:9px!important;text-align:left!important;cursor:pointer!important}.message-group-item:hover,.message-group-item.active{background:#eaf1ff!important}.message-group-avatar{width:38px!important;height:38px!important;border-radius:9px!important;background:#2f6eea!important;color:#fff!important;display:grid!important;place-items:center!important;overflow:hidden!important;font-size:12px!important;font-weight:900!important}.message-group-avatar img{width:100%!important;height:100%!important;object-fit:cover!important}.message-group-copy{min-width:0!important;display:block!important}.message-group-copy strong{display:block!important;color:#101a2f!important;font-size:12px!important;font-weight:900!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}.message-group-copy small{display:block!important;margin-top:4px!important;color:#61708a!important;font-size:11px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}.message-group-item time{align-self:start!important;color:#6c7890!important;font-size:9px!important;white-space:nowrap!important}
    @media(max-width:1150px){.chat-shell{grid-template-columns:86px 250px minmax(0,1fr)!important}.chat-shell.settings-open{grid-template-columns:86px 250px minmax(0,1fr)!important}.group-pane{width:86px!important;min-width:86px!important}.chat-shell .group-pane:not(.collapsed){width:86px!important;min-width:86px!important;padding:18px 10px!important}.chat-shell .group-pane:not(.collapsed) .group-pane-head h2{font-size:0!important}.chat-shell .group-pane:not(.collapsed) .workspace-side-nav a{justify-content:center!important;font-size:0!important;padding:0!important}.chat-shell .group-pane:not(.collapsed) .workspace-side-nav span{font-size:16px!important}.chat-shell:not(.sidebar-collapsed) .workspace-sidebar-toggle{left:43px!important;transform:translateX(-50%)!important}.chat-shell.sidebar-collapsed{grid-template-columns:72px 250px minmax(0,1fr)!important}}
    @media(max-width:800px){.chat-shell,.chat-shell.sidebar-collapsed,.chat-shell.settings-open,.chat-shell.sidebar-collapsed.settings-open{grid-template-columns:1fr!important}.group-pane,.message-groups-pane,.workspace-sidebar-toggle{display:none!important}}
    /* Breadcrumb and sidebar control above the complete chat workspace. */
    .chat-shell,.chat-shell.settings-open,.chat-shell.sidebar-collapsed,.chat-shell.sidebar-collapsed.settings-open{grid-template-rows:54px minmax(0,1fr)!important}.chat-workspace-breadcrumb{grid-column:1/-1!important;grid-row:1!important;min-width:0!important;height:54px!important;border-bottom:1px solid #d4dce9!important;background:#fff!important;padding:0 22px!important;display:flex!important;align-items:center!important;gap:9px!important;color:#172033!important;font-size:16px!important}.chat-workspace-breadcrumb a{color:#172033!important;text-decoration:none!important}.chat-workspace-breadcrumb a:hover{text-decoration:underline!important}.chat-workspace-breadcrumb>span{color:#65738a!important}.chat-workspace-breadcrumb>strong{color:#e60000!important;font-weight:500!important}.chat-shell .chat-workspace-breadcrumb .workspace-sidebar-toggle{position:static!important;left:auto!important;top:auto!important;transform:none!important;z-index:auto!important;width:38px!important;height:38px!important;min-width:38px!important;min-height:38px!important;margin:0 10px 0 0!important;border:1px solid #c7d0df!important;border-radius:8px!important;background:#fff!important;color:#061f57!important;box-shadow:0 3px 10px rgba(15,23,42,.10)!important;display:flex!important}.chat-shell .chat-workspace-breadcrumb .workspace-sidebar-toggle span{font-size:21px!important;padding:0!important}.group-pane,.message-groups-pane,.chat-main,.empty-chat,.chat-settings-panel{grid-row:2!important;min-height:0!important}
    @media(max-width:800px){.chat-shell .chat-workspace-breadcrumb .workspace-sidebar-toggle{display:flex!important}.chat-workspace-breadcrumb{padding:0 14px!important}}
    /* Slightly larger chat typography for comfortable everyday reading. */
    .message-group-copy strong{font-size:14px!important}.message-group-copy small{font-size:13px!important}.message-group-item time{font-size:11px!important}
    .chat-title h1{font-size:16px!important}.chat-title p{font-size:12px!important}.header-member-stack span,.header-member-stack b{font-size:11px!important}
    .date-pill{font-size:11px!important}.message-author{font-size:13px!important}.message-body p{font-size:15px!important}.message-time{font-size:11px!important}
    .attachment-message a strong{font-size:13px!important}.attachment-message a small{font-size:11px!important}
    .message-input input{font-size:14px!important}.composer:after{font-size:11px!important}
    /* Professional office workspace finish. */
    :host{--office-navy:#12325b;--office-blue:#2563a8;--office-bg:#f4f6f8;--office-line:#d9e0e8;--office-text:#172033;--office-muted:#5f6f82}
    .chat-shell{background:var(--office-bg)!important}.chat-shell .group-pane:not(.collapsed),.group-pane.collapsed{background:var(--office-navy)!important;border-color:#0d2749!important}.workspace-side-nav a{color:#dbe7f5!important}.workspace-side-nav a:hover,.workspace-side-nav a.active{background:#244a78!important}
    .chat-workspace-breadcrumb{border-color:var(--office-line)!important;box-shadow:0 1px 2px rgba(15,23,42,.04)!important}.chat-workspace-breadcrumb>strong{color:var(--office-blue)!important;font-weight:700!important}.message-groups-pane,.chat-main{background:var(--office-bg)!important}.message-groups-pane>header,.chat-top,.composer{background:#fff!important;border-color:var(--office-line)!important}.message-group-item{background:#fff!important;border-color:#e4e9ef!important}.message-group-item:hover,.message-group-item.active{background:#edf4fb!important}.message-group-item.active{box-shadow:inset 3px 0 0 var(--office-blue)!important}
    .message-list{background-color:var(--office-bg)!important;background-image:none!important}.message-body{border-color:var(--office-line)!important;border-radius:8px!important;box-shadow:0 2px 6px rgba(15,23,42,.05)!important}.message-row.mine .message-body{background:#e8f1fb!important;border-color:#bfd2e8!important}.date-pill{border:1px solid var(--office-line)!important;box-shadow:none!important}.message-input{background:#fff!important;border-color:#bfc9d6!important}.message-input:focus-within{border-color:var(--office-blue)!important;box-shadow:0 0 0 3px rgba(37,99,168,.14)!important}.send-btn.composer-mic{background:var(--office-blue)!important}.chat-settings-panel{background:#fff!important;border-color:var(--office-line)!important}
    button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid rgba(37,99,168,.24)!important;outline-offset:2px!important}
    /* Match the sidebar title row used by Group Overview and Group Invites. */
    .chat-shell .group-pane:not(.collapsed) .group-pane-head{display:flex!important;width:100%!important;min-width:0!important;min-height:48px!important;height:48px!important;align-items:center!important;margin:7px 0 46px!important;padding:0!important}
    .chat-shell .group-pane:not(.collapsed) .group-pane-head h2{min-width:0!important;max-width:100%!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;line-height:1.2!important}
    /* Clean collapsed rail: prevent the breadcrumb control bleeding into it and use white line icons. */
    .chat-workspace-breadcrumb{overflow:hidden!important}.chat-shell .chat-workspace-breadcrumb .workspace-sidebar-toggle{box-sizing:border-box!important;box-shadow:none!important}
    .workspace-nav-icon svg{width:23px!important;height:23px!important;display:block!important;fill:none!important;stroke:currentColor!important;stroke-width:2!important;stroke-linecap:round!important;stroke-linejoin:round!important}
    .group-pane.collapsed .workspace-side-nav span,.group-pane.collapsed .workspace-side-nav svg{color:#fff!important;stroke:#fff!important;opacity:1!important}
    .call-menu{width:min(330px,calc(100vw - 2rem))!important;padding:18px!important;gap:10px!important}.call-menu>strong{font-size:17px!important;color:#172033!important;text-transform:capitalize}.call-menu>p{margin:0!important;color:#64748b!important;font-size:13px!important}.call-menu-actions{margin-top:5px!important}.call-menu-actions .cancel-call{background:#fff!important;color:#334155!important;border:1px solid #cbd5e1!important}
    .chat-top{grid-template-columns:minmax(0,1fr) auto!important}.chat-title{min-width:0!important;padding:0!important;display:flex!important;align-items:center!important;gap:12px!important}.chat-title h1{min-width:0!important;font-size:20px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}.title-group-picture{width:42px;height:42px;min-width:42px;border-radius:8px;background:#dbeafe;color:#075ec8;display:grid;place-items:center;overflow:hidden;font-size:12px;font-weight:900}.title-group-picture img{width:100%;height:100%;object-fit:cover;display:block}.popup-dismiss-layer{position:fixed!important;inset:0!important;width:auto!important;height:auto!important;border:0!important;border-radius:0!important;background:transparent!important;padding:0!important;z-index:4!important;cursor:default!important}.call-menu,.group-more-menu{z-index:5!important}.group-more-menu{position:absolute;right:1rem;top:60px;width:210px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;box-shadow:0 18px 45px rgba(15,23,42,.16);padding:7px;display:grid;gap:3px}.group-more-menu button{width:100%;min-height:42px;border:0;border-radius:7px;background:#fff;color:#172033;display:flex;align-items:center;gap:10px;padding:8px 12px;text-align:left;font-size:14px;font-weight:800;cursor:pointer}.group-more-menu button:hover:not(:disabled),.group-more-menu button:focus-visible{background:#eff6ff;color:#075ec8}.group-more-menu button:disabled{opacity:.5;cursor:not-allowed}.group-more-menu button span{width:22px;color:#075ec8;font-size:18px;text-align:center}
    .header-entry{grid-template:minmax(0,1fr)/280px minmax(0,1fr)!important}.header-entry.settings-open{grid-template-columns:280px minmax(0,1fr) 300px!important}.header-entry>:is(.chat-workspace-breadcrumb,.group-pane){display:none!important}.header-entry>:is(.message-groups-pane,.chat-main,.empty-chat,.chat-settings-panel){grid-row:1!important}@media(max-width:1150px){.chat-shell.header-entry{grid-template-columns:250px minmax(0,1fr)!important}}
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
  directoryUsers: ApiUser[] = [];
  private adminEmails = new Set<string>();
  search = '';
  draft = '';
  editingMessageId = 0;
  editDraft = '';
  savingMessage = false;
  loading = true;
  sending = false;
  chatOpen = false;
  sidebarCollapsed = false;
  showAccountWorkspace = false;
  messages: ChatMessage[] = [];
  emojiPickerOpen = false;
  attachmentMenuOpen = false;
  emojiSearch = '';
  activeEmojiCategory = 'all';
  selectedEmojiTone = '';
  recentEmojis: string[] = [];
  callMenuOpen = false;
  moreMenuOpen = false;
  pendingCallType: 'audio' | 'video' = 'audio';
  startingGroupCall = false;
  joiningCallId = 0;
  unavailableCallIds = new Set<number>();
  selectedCallUserId = 0;
  onlineUserIds = new Set<number>();
  incomingCall?: GroupCallEvent;
  activeCall?: GroupCallEvent;
  callStatusText = '';
  callError = '';
  callPeerName = '';
  callConnected = false;
  callElapsedSeconds = 0;
  callRecordingSeconds = 0;
  microphoneMuted = false;
  cameraEnabled = true;
  isScreenSharing = false;
  isOnHold = false;
  isCallRecording = false;
  lowBandwidthMode = false;
  handRaised = false;
  captionsEnabled = false;
  liveCaption = '';
  remoteMuted = false;
  remoteCameraOff = false;
  remoteOnHold = false;
  remoteHandRaised = false;
  callMinimized = false;
  callMoreOpen = false;
  callHistory: GroupCallHistoryItem[] = [];
  callHistoryLoading = false;
  recording = false;
  recordingElapsedSeconds = 0;
  readonly recordingWaveBars = Array.from({ length: 22 });
  attachmentDownloadIds = new Set<number>();
  attachmentDownloadingIds = new Set<number>();
  messageMenuId = 0;
  messageMenuX = 0;
  messageMenuY = 0;
  replyingTo?: ChatMessage;
  deleteTarget?: ChatMessage;
  forwardTarget?: ChatMessage;
  forwardingMessage = false;
  pinnedMessageIds = new Set<number>();
  hiddenMessageIds = new Set<number>();
  voicePlaybackStates = new Map<number, VoicePlaybackState>();
  voicePlayingIds = new Set<number>();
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
  unblockingSettingsMemberId = 0;
  settingsMemberMenuId = 0;
  deletingSettingsGroupId = 0;
  inviteModalOpen = false;
  inviteSearch = '';
  inviteNote = '';
  inviteSelectedCandidates: SettingsInviteCandidate[] = [];
  sendingInviteModal = false;
  private readonly localPendingInviteEmails = new Set<string>();
  private readonly attachmentPrefix = '__group_chat_attachment__:';
  private readonly callInvitationPrefix = '__group_call_invite__:';
  private readonly messageCachePrefix = 'groupChatMessages:';
  private nextOptimisticId = -1;
  private chatRefreshTimer: ReturnType<typeof setInterval> | null = null;
  private returnHomeOnClose = false;
  private presenceWarningShown = false;
  private routeSubscription?: Subscription;
  private queryParamSubscription?: Subscription;
  private realtimeSubscription?: Subscription;
  private deletedMessageSubscription?: Subscription;
  private onlineUsersSubscription?: Subscription;
  private incomingCallSubscription?: Subscription;
  private callStatusSubscription?: Subscription;
  private callAcceptedSubscription?: Subscription;
  private callRejectedSubscription?: Subscription;
  private callEndedSubscription?: Subscription;
  private callSignalSubscription?: Subscription;
  private callControlSubscription?: Subscription;
  private mediaRecorder?: MediaRecorder;
  private recordingStream?: MediaStream;
  private recordingChunks: Blob[] = [];
  private recordingStartedAt = 0;
  private recordingTimer: ReturnType<typeof setInterval> | null = null;
  private localCallStream?: MediaStream;
  private remoteCallStream?: MediaStream;
  private peerConnection?: RTCPeerConnection;
  private activeCallPeerUserId = 0;
  private callTimer: ReturnType<typeof setInterval> | null = null;
  private outgoingCallTimeout: ReturnType<typeof setTimeout> | null = null;
  private callRecordingTimer: ReturnType<typeof setInterval> | null = null;
  private callMediaRecorder?: MediaRecorder;
  private callRecordingChunks: Blob[] = [];
  private screenShareStream?: MediaStream;
  private speechRecognition?: { start(): void; stop(): void; onresult: ((event: any) => void) | null; onend: (() => void) | null };
  private cameraFacingMode: 'user' | 'environment' = 'user';
  private pendingIceCandidates: RTCIceCandidateInit[] = [];
  readonly emojiToneOptions = [
    { value: '', icon: '👍', label: 'Default skin tone' },
    { value: '🏻', icon: '🏻', label: 'Light skin tone' },
    { value: '🏼', icon: '🏼', label: 'Medium light skin tone' },
    { value: '🏽', icon: '🏽', label: 'Medium skin tone' },
    { value: '🏾', icon: '🏾', label: 'Medium dark skin tone' },
    { value: '🏿', icon: '🏿', label: 'Dark skin tone' }
  ];
  readonly emojiCategories: EmojiCategory[] = [
    { key: 'all', label: 'All Emojis', icon: '✨', emojis: [] },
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
    try {
      this.sidebarCollapsed = localStorage.getItem('group-sidebar-collapsed') === 'true';
    } catch {
      this.sidebarCollapsed = false;
    }
    this.loadRecentEmojis();
    this.returnHomeOnClose = this.route.snapshot.queryParamMap.get('from') === 'profile-chat';
    this.queryParamSubscription = this.route.queryParamMap.subscribe((params) => {
      this.showAccountWorkspace = params.get('from') === 'account';
      this.returnHomeOnClose = params.get('from') === 'profile-chat';
    });
    this.groupId = Number(this.route.snapshot.paramMap.get('groupId') ?? 0);
    this.routeSubscription = this.route.paramMap.subscribe((params) => {
      const routeGroupId = Number(params.get('groupId') ?? 0);
      if (!routeGroupId) {
        this.closeChat(false);
        return;
      }
      if (routeGroupId === this.groupId && this.chatOpen) return;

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
        if (!this.groupId) {
          this.chatOpen = false;
          this.loading = false;
          return;
        }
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

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    try {
      localStorage.setItem('group-sidebar-collapsed', String(this.sidebarCollapsed));
    } catch {
      // Sidebar remains usable when browser storage is unavailable.
    }
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
    this.queryParamSubscription?.unsubscribe();
    this.realtimeSubscription?.unsubscribe();
    this.deletedMessageSubscription?.unsubscribe();
    this.onlineUsersSubscription?.unsubscribe();
    this.incomingCallSubscription?.unsubscribe();
    this.callStatusSubscription?.unsubscribe();
    this.callAcceptedSubscription?.unsubscribe();
    this.callRejectedSubscription?.unsubscribe();
    this.callEndedSubscription?.unsubscribe();
    this.callSignalSubscription?.unsubscribe();
    this.callControlSubscription?.unsubscribe();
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

  get recordingTimeLabel(): string {
    const minutes = Math.floor(this.recordingElapsedSeconds / 60);
    const seconds = this.recordingElapsedSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  }

  get callDurationLabel(): string {
    return this.formatDuration(this.callElapsedSeconds);
  }

  get callRecordingLabel(): string {
    return this.formatDuration(this.callRecordingSeconds);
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
    const allEmojis = this.emojiCategories.flatMap((category) =>
      category.key === 'recent' || category.key === 'all' ? [] : category.emojis);
    const source = query
      ? allEmojis
      : this.activeEmojiCategory === 'recent'
        ? this.recentEmojis
        : this.activeEmojiCategory === 'all'
          ? allEmojis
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

  get inviteModalCandidates(): SettingsInviteCandidate[] {
    const q = this.inviteSearch.trim().toLowerCase();
    if (!q || !this.group) return [];
    const existingIds = new Set((this.group.memberEmployeeIds ?? []).map((id) => Number(id)));
    const pendingIds = new Set((this.group.pendingInviteEmployeeIds ?? []).map((id) => Number(id)));
    const existingEmails = new Set(this.visibleMembers.map((employee) => employee.primaryEmail.trim().toLowerCase()).filter(Boolean));
    const seenEmails = new Set<string>();
    const employeeCandidates = this.employees
      .filter((employee) => employee.isActive !== false)
      .filter((employee) => !this.isAdminAccount(employee.primaryEmail, this.employeeName(employee)))
      .filter((employee) => !existingIds.has(employee.empId) && !pendingIds.has(employee.empId))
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
      .filter((user) => user.isActive !== false && !!user.email?.trim())
      .filter((user) => !this.isAdminAccount(user.email, user.fullName))
      .filter((user) => {
        const email = user.email.trim().toLowerCase();
        const employeeId = Number(user.employeeId ?? 0);
        return !seenEmails.has(email) && !existingEmails.has(email) &&
          !this.localPendingInviteEmails.has(email) &&
          (employeeId <= 0 || (!existingIds.has(employeeId) && !pendingIds.has(employeeId)));
      })
      .map((user) => ({
        key: `user-${user.id || user.email.trim().toLowerCase()}`,
        employeeId: Number(user.employeeId ?? 0),
        email: user.email.trim(),
        name: user.fullName?.trim() || user.email.trim(),
        subtitle: user.email.trim(),
        profileImageDataUrl: user.profileImageDataUrl
      }));
    return [...employeeCandidates, ...userCandidates]
      .filter((candidate) => `${candidate.name} ${candidate.email} ${candidate.subtitle}`.toLowerCase().includes(q))
      .slice(0, 20);
  }

  get visibleMembers(): EmployeeItem[] {
    const memberIds = new Set((this.group?.memberEmployeeIds ?? []).map((id) => Number(id)));
    const matched = this.employees.filter((employee) => memberIds.has(employee.empId));
    return matched.length > 0 ? matched : this.employees.slice(0, Math.max(1, this.group?.employeeCount ?? 1));
  }

  get callableMembers(): EmployeeItem[] {
    const currentUserId = Number(this.auth.currentUserId());
    return this.visibleMembers
      .filter((member) => Number(member.tenantUserId ?? 0) > 0 && Number(member.tenantUserId) !== currentUserId)
      .sort((left, right) => Number(this.isEmployeeOnline(right)) - Number(this.isEmployeeOnline(left)) || this.employeeName(left).localeCompare(this.employeeName(right)));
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
    const settingsGroup = this.settingsGroup;
    if (!settingsGroup) return false;
    if (settingsGroup.canManageMembers === true) return true;
    const currentEmployeeId = this.currentEmployeeId();
    return currentEmployeeId > 0 &&
      (settingsGroup.adminEmployeeIds ?? []).some((id) => Number(id) === currentEmployeeId);
  }

  get canManageCurrentGroup(): boolean {
    if (!this.group) return false;
    if (this.group.canManageMembers === true) return true;
    const currentEmployeeId = this.currentEmployeeId();
    return currentEmployeeId > 0 &&
      (this.group.adminEmployeeIds ?? []).some((id) => Number(id) === currentEmployeeId);
  }

  toggleEmojiPicker(): void {
    this.emojiPickerOpen = !this.emojiPickerOpen;
    this.callMenuOpen = false;
    this.moreMenuOpen = false;
    this.attachmentMenuOpen = false;
    if (this.emojiPickerOpen && this.activeEmojiCategory === 'recent' && this.recentEmojis.length === 0) {
      this.activeEmojiCategory = 'all';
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
      this.activeEmojiCategory = 'all';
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

  async requestFileAccess(input: HTMLInputElement, accessType: 'document' | 'camera'): Promise<void> {
    if (this.sending || !this.groupId || !this.canPostInCurrentGroup) return;
    const allowed = await this.requestOneTimeConsent(accessType);
    if (!allowed) return;
    input.click();
  }

  toggleAttachmentMenu(): void {
    this.attachmentMenuOpen = !this.attachmentMenuOpen;
    this.emojiPickerOpen = false;
    this.callMenuOpen = false;
    this.moreMenuOpen = false;
  }

  closeAttachmentMenu(): void {
    this.attachmentMenuOpen = false;
  }

  chooseAttachment(input: HTMLInputElement, accessType: 'document' | 'camera'): void {
    this.closeAttachmentMenu();
    void this.requestFileAccess(input, accessType);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.groupId || this.sending || !this.canPostInCurrentGroup) return;
    const isMedia = file.type.startsWith('image/') || file.type.startsWith('video/');
    const maxSizeMb = isMedia ? 10 : 5;
    if (file.size > maxSizeMb * 1024 * 1024) {
      this.toast.show(`${isMedia ? 'Image or video' : 'File'} cannot exceed ${maxSizeMb} MB.`);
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
    const allowed = await this.requestOneTimeConsent('microphone');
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
      this.recordingElapsedSeconds = 0;
      this.clearRecordingTimer();
      this.recordingTimer = setInterval(() => {
        this.recordingElapsedSeconds = Math.floor((Date.now() - this.recordingStartedAt) / 1000);
      }, 250);
      this.toast.show('Recording started. Tap the mic again to send.');
    } catch {
      this.toast.show('Microphone permission was not granted.');
      this.stopRecording(false);
    }
  }

  toggleCallMenu(): void {
    this.callMenuOpen = !this.callMenuOpen;
    this.emojiPickerOpen = false;
    this.attachmentMenuOpen = false;
    if (this.callMenuOpen) {
      const firstMember = this.callableMembers.find((member) => this.isEmployeeOnline(member)) ?? this.callableMembers[0];
      this.selectedCallUserId = this.selectedCallUserId || Number(firstMember?.tenantUserId ?? 0);
      this.loadCallHistory();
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
    this.markCallUnavailable(call.callId);
    try {
      await this.realtime.rejectCall(call);
    } catch {
      this.toast.show('Call API error: unable to reject call.', 4500);
    }
  }

  async endActiveCall(): Promise<void> {
    const call = this.activeCall;
    const peerUserId = this.activeCallPeerUserId;
    if (call) {
      this.markCallUnavailable(call.callId);
    }
    this.closePeerCall();
    if (call && peerUserId > 0) {
      try {
        await this.realtime.endCall(call.callId, call.groupId, peerUserId, call.callType);
      } catch {
        this.toast.show('Call API error: unable to notify the other user that the call ended.', 4500);
      }
    } else if (call) {
      try {
        await this.realtime.cancelGroupCall(call.callId, call.groupId);
      } catch {
        this.toast.show('Call API error: unable to close the group call.', 4500);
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

  isImageAttachment(attachment: ChatAttachment): boolean {
    return attachment.kind === 'file' &&
      (attachment.type.toLowerCase().startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(attachment.name));
  }

  isVideoAttachment(attachment: ChatAttachment): boolean {
    return attachment.kind === 'file' &&
      (attachment.type.toLowerCase().startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv|avi)$/i.test(attachment.name));
  }

  isAudioAttachment(attachment: ChatAttachment): boolean {
    return attachment.kind === 'file' &&
      (attachment.type.toLowerCase().startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|oga|flac|opus)$/i.test(attachment.name));
  }

  isPdfAttachment(attachment: ChatAttachment): boolean {
    return attachment.type.toLowerCase() === 'application/pdf' || /\.pdf$/i.test(attachment.name);
  }

  attachmentExtension(attachment: ChatAttachment): string {
    const extension = attachment.name.split('.').pop()?.trim().toUpperCase();
    if (!extension || extension === attachment.name.toUpperCase() || extension.length > 5) return 'FILE';
    return extension;
  }

  attachmentTypeLabel(attachment: ChatAttachment): string {
    if (attachment.kind === 'voice') return 'Voice message';
    if (this.isImageAttachment(attachment)) return 'Image';
    if (this.isVideoAttachment(attachment)) return 'Video';
    if (this.isAudioAttachment(attachment)) return 'Audio';
    if (this.isPdfAttachment(attachment)) return 'PDF document';
    return 'Document';
  }

  isAttachmentAvailable(message: ChatMessage): boolean {
    return message.mine === true || this.attachmentDownloadIds.has(message.id);
  }

  isAttachmentDownloading(messageId: number): boolean {
    return this.attachmentDownloadingIds.has(messageId);
  }

  downloadAndRevealAttachment(message: ChatMessage): void {
    const attachment = message.attachment;
    if (!attachment || this.isAttachmentDownloading(message.id)) return;

    this.attachmentDownloadingIds = new Set(this.attachmentDownloadingIds).add(message.id);
    window.setTimeout(() => {
      const downloading = new Set(this.attachmentDownloadingIds);
      downloading.delete(message.id);
      this.attachmentDownloadingIds = downloading;
      this.attachmentDownloadIds = new Set(this.attachmentDownloadIds).add(message.id);
    }, 350);
  }

  saveMessage(message: ChatMessage): void {
    this.closeMessageMenu();
    if (message.attachment) {
      this.triggerAttachmentDownload(message.attachment);
      this.toast.show('Attachment saved to your device.');
      return;
    }
    const content = `${message.author} - ${message.time}\r\n${message.text}`;
    const blobUrl = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `group-message-${message.id}.txt`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
    this.toast.show('Message saved to your device.');
  }

  toggleVoicePlayback(messageId: number, audio: HTMLAudioElement): void {
    if (audio.paused) {
      void audio.play().then(() => {
        this.voicePlayingIds = new Set(this.voicePlayingIds).add(messageId);
        this.cdr.markForCheck();
      }).catch(() => this.toast.show('Unable to play this voice message.'));
    } else {
      audio.pause();
      const playing = new Set(this.voicePlayingIds);
      playing.delete(messageId);
      this.voicePlayingIds = playing;
    }
  }

  async toggleCallMicrophone(): Promise<void> {
    this.microphoneMuted = !this.microphoneMuted;
    this.localCallStream?.getAudioTracks().forEach((track) => track.enabled = !this.microphoneMuted && !this.isOnHold);
    await this.sendCallControl('muted', this.microphoneMuted);
  }

  async toggleCallCamera(): Promise<void> {
    if (this.activeCall?.callType !== 'video') return;
    this.cameraEnabled = !this.cameraEnabled;
    this.localCallStream?.getVideoTracks().forEach((track) => track.enabled = this.cameraEnabled && !this.isOnHold);
    await this.sendCallControl('camera', this.cameraEnabled);
  }

  async toggleScreenShare(): Promise<void> {
    if (!this.activeCall || this.activeCall.callType !== 'video' || !this.peerConnection) return;
    if (this.isScreenSharing) {
      await this.stopScreenShare();
      return;
    }
    try {
      this.screenShareStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const screenTrack = this.screenShareStream.getVideoTracks()[0];
      const sender = this.peerConnection.getSenders().find((item) => item.track?.kind === 'video');
      if (!screenTrack || !sender) throw new Error('Screen sharing is unavailable for this call.');
      await sender.replaceTrack(screenTrack);
      screenTrack.onended = () => void this.stopScreenShare();
      this.isScreenSharing = true;
      const localVideo = this.localVideo?.nativeElement;
      if (localVideo) localVideo.srcObject = this.screenShareStream;
      await this.sendCallControl('sharing', true);
      this.callMoreOpen = false;
    } catch (error) {
      if ((error as DOMException)?.name !== 'NotAllowedError') this.toast.show('Screen sharing could not be started.');
    }
  }

  async toggleCallHold(): Promise<void> {
    this.isOnHold = !this.isOnHold;
    this.localCallStream?.getAudioTracks().forEach((track) => track.enabled = !this.isOnHold && !this.microphoneMuted);
    this.localCallStream?.getVideoTracks().forEach((track) => track.enabled = !this.isOnHold && this.cameraEnabled);
    this.callStatusText = this.isOnHold ? 'Call on hold' : `Connected with ${this.callPeerName}`;
    await this.sendCallControl('hold', this.isOnHold);
  }

  async toggleRaiseHand(): Promise<void> {
    this.handRaised = !this.handRaised;
    await this.sendCallControl('hand', this.handRaised);
  }

  toggleCallRecording(): void {
    if (this.isCallRecording) {
      this.stopCallRecording(true);
      return;
    }
    if (typeof MediaRecorder === 'undefined' || !this.localCallStream) {
      this.toast.show('Call recording is not supported in this browser.');
      return;
    }
    try {
      const tracks = [
        ...this.localCallStream.getTracks(),
        ...(this.remoteCallStream?.getTracks() ?? [])
      ];
      const stream = new MediaStream(tracks);
      const preferredType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ? 'video/webm;codecs=vp8,opus' : '';
      this.callRecordingChunks = [];
      this.callMediaRecorder = new MediaRecorder(stream, preferredType ? { mimeType: preferredType } : undefined);
      this.callMediaRecorder.ondataavailable = (event) => { if (event.data.size) this.callRecordingChunks.push(event.data); };
      this.callMediaRecorder.onstop = () => this.finishCallRecording();
      this.callMediaRecorder.start(1000);
      this.isCallRecording = true;
      this.callRecordingSeconds = 0;
      this.callRecordingTimer = setInterval(() => this.callRecordingSeconds++, 1000);
      this.toast.show('Local call recording started. Everyone should be informed before recording.');
    } catch {
      this.toast.show('Call recording could not be started.');
    }
  }

  async toggleLowBandwidthMode(): Promise<void> {
    this.lowBandwidthMode = !this.lowBandwidthMode;
    const senders = this.peerConnection?.getSenders() ?? [];
    await Promise.all(senders.map(async (sender) => {
      if (!sender.track) return;
      const parameters = sender.getParameters();
      parameters.encodings = parameters.encodings?.length ? parameters.encodings : [{}];
      parameters.encodings[0].maxBitrate = this.lowBandwidthMode
        ? sender.track.kind === 'video' ? 250_000 : 24_000
        : sender.track.kind === 'video' ? 1_500_000 : 64_000;
      if (sender.track.kind === 'video') parameters.encodings[0].scaleResolutionDownBy = this.lowBandwidthMode ? 2 : 1;
      await sender.setParameters(parameters).catch(() => undefined);
    }));
    await this.sendCallControl('low-bandwidth', this.lowBandwidthMode);
  }

  async switchCallCamera(): Promise<void> {
    if (this.activeCall?.callType !== 'video' || !this.peerConnection) return;
    try {
      this.cameraFacingMode = this.cameraFacingMode === 'user' ? 'environment' : 'user';
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: this.cameraFacingMode } }, audio: false });
      const replacement = stream.getVideoTracks()[0];
      const sender = this.peerConnection.getSenders().find((item) => item.track?.kind === 'video');
      const previous = this.localCallStream?.getVideoTracks()[0];
      if (!replacement || !sender || !this.localCallStream) return;
      await sender.replaceTrack(replacement);
      if (previous) { this.localCallStream.removeTrack(previous); previous.stop(); }
      replacement.enabled = this.cameraEnabled && !this.isOnHold;
      this.localCallStream.addTrack(replacement);
      this.attachLocalStream();
      this.callMoreOpen = false;
    } catch {
      this.toast.show('Another camera is not available on this device.');
    }
  }

  async openCallPictureInPicture(): Promise<void> {
    const video = this.remoteVideo?.nativeElement;
    if (!video || !document.pictureInPictureEnabled) {
      this.toast.show('Picture-in-picture is not available in this browser.');
      return;
    }
    await video.requestPictureInPicture().catch(() => this.toast.show('Picture-in-picture could not be opened.'));
    this.callMoreOpen = false;
  }

  async toggleCallFullscreen(panel: HTMLElement): Promise<void> {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await panel.requestFullscreen().catch(() => this.toast.show('Full screen could not be opened.'));
  }

  toggleLiveCaptions(): void {
    if (this.captionsEnabled) {
      this.captionsEnabled = false;
      this.liveCaption = '';
      this.speechRecognition?.stop();
      return;
    }
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      this.toast.show('Live captions are not supported in this browser.');
      return;
    }
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event: any) => {
      const last = event.results[event.results.length - 1];
      this.zone.run(() => this.liveCaption = String(last?.[0]?.transcript || '').trim());
    };
    recognition.onend = () => { if (this.captionsEnabled) recognition.start(); };
    this.speechRecognition = recognition;
    this.captionsEnabled = true;
    recognition.start();
  }

  async copyCallLink(): Promise<void> {
    const link = `${location.origin}/account/groups/${this.groupId}/chat?call=${this.activeCall?.callId || ''}`;
    await navigator.clipboard.writeText(link).then(
      () => this.toast.show('Meeting link copied.'),
      () => this.toast.show('Meeting link could not be copied.')
    );
    this.callMoreOpen = false;
  }

  openCallMenu(callType: 'audio' | 'video'): void {
    this.callMenuOpen = true;
    this.moreMenuOpen = false;
    this.pendingCallType = callType;
    this.emojiPickerOpen = false;
    this.attachmentMenuOpen = false;
  }

  cancelCallMenu(): void {
    if (this.startingGroupCall) return;
    this.callMenuOpen = false;
  }

  toggleMoreMenu(): void {
    this.moreMenuOpen = !this.moreMenuOpen;
    this.callMenuOpen = false;
    this.emojiPickerOpen = false;
    this.attachmentMenuOpen = false;
  }

  closeMoreMenu(): void {
    this.moreMenuOpen = false;
  }

  openInviteFromMenu(): void {
    this.closeMoreMenu();
    this.openInviteModal();
  }

  openSettingsFromMenu(): void {
    this.closeMoreMenu();
    this.openSettingsForCurrentGroup();
  }

  async startGroupCall(): Promise<void> {
    if (!this.groupId || this.startingGroupCall || this.activeCall) return;
    this.startingGroupCall = true;
    try {
      const call = await this.realtime.startGroupCall(this.groupId, this.pendingCallType);
      this.activeCall = call;
      this.activeCallPeerUserId = 0;
      this.callPeerName = 'Waiting for someone to join';
      this.callStatusText = 'Waiting for someone to join...';
      this.callError = '';
      this.callMenuOpen = false;
      this.toast.show(`${this.pendingCallType === 'video' ? 'Video' : 'Audio'} call started. A Join invitation was sent to the group.`);
    } catch (error) {
      this.toast.show(this.formatCallError(error) || 'Unable to start the group call.', 4500);
    } finally {
      this.startingGroupCall = false;
    }
  }

  async joinGroupCall(invitation: GroupCallInvitation): Promise<void> {
    if (!this.groupId || this.activeCall || this.joiningCallId) return;
    this.joiningCallId = invitation.callId;
    try {
      const call = await this.realtime.joinGroupCall(invitation.callId, this.groupId);
      this.activeCall = call;
      this.activeCallPeerUserId = call.callerUserId;
      this.callPeerName = call.callerName;
      this.callStatusText = `Joining ${call.callerName}...`;
      this.callError = '';
      await this.startPeerCall(call, call.callerUserId, false);
      await this.realtime.acceptCall(call);
    } catch (error) {
      this.markCallUnavailable(invitation.callId);
      this.closePeerCall();
      this.toast.show(this.formatCallError(error) || 'This group call is no longer available.', 4500);
    } finally {
      this.joiningCallId = 0;
    }
  }

  loadCallHistory(): void {
    if (!this.groupId || this.callHistoryLoading) return;
    const requestedGroupId = this.groupId;
    this.callHistoryLoading = true;
    this.api.getGroupCallHistory(requestedGroupId).subscribe({
      next: (history) => {
        if (requestedGroupId !== this.groupId) return;
        this.callHistory = history;
        const unavailableIds = history
          .filter((call) => call.status !== 'ringing')
          .map((call) => Number(call.callId))
          .filter((callId) => callId > 0);
        if (unavailableIds.length > 0) {
          this.unavailableCallIds = new Set([...this.unavailableCallIds, ...unavailableIds]);
        }
        this.callHistoryLoading = false;
      },
      error: () => this.callHistoryLoading = false
    });
  }

  canJoinGroupCall(message: ChatMessage): boolean {
    const invitation = message.callInvitation;
    return Boolean(!message.mine && invitation && !this.unavailableCallIds.has(invitation.callId));
  }

  private markCallUnavailable(callId: number): void {
    const normalizedCallId = Number(callId);
    if (normalizedCallId <= 0 || this.unavailableCallIds.has(normalizedCallId)) return;
    this.unavailableCallIds = new Set(this.unavailableCallIds).add(normalizedCallId);
  }

  formatCallHistoryTime(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  updateVoiceProgress(messageId: number, audio: HTMLAudioElement): void {
    this.voicePlaybackStates = new Map(this.voicePlaybackStates).set(messageId, {
      currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
      duration: Number.isFinite(audio.duration) ? audio.duration : 0
    });
    if (audio.ended) {
      const playing = new Set(this.voicePlayingIds);
      playing.delete(messageId);
      this.voicePlayingIds = playing;
    }
  }

  seekVoice(audio: HTMLAudioElement, event: Event): void {
    audio.currentTime = Number((event.target as HTMLInputElement).value) || 0;
  }

  voiceCurrentTime(messageId: number): number {
    return this.voicePlaybackStates.get(messageId)?.currentTime ?? 0;
  }

  voiceDuration(messageId: number): number {
    return this.voicePlaybackStates.get(messageId)?.duration ?? 0;
  }

  isVoicePlaying(messageId: number): boolean {
    return this.voicePlayingIds.has(messageId);
  }

  formatPlaybackTime(value: number): string {
    const seconds = Math.max(0, Math.floor(value || 0));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  openMessageContextMenu(messageId: number, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const menuWidth = 190;
    const menuHeight = 236;
    this.messageMenuX = Math.max(12, Math.min(event.clientX, window.innerWidth - menuWidth - 12));
    this.messageMenuY = Math.max(12, Math.min(event.clientY, window.innerHeight - menuHeight - 12));
    this.messageMenuId = messageId;
    this.emojiPickerOpen = false;
  }

  openMessageContextMenuFromKeyboard(messageId: number, event: Event): void {
    event.preventDefault();
    const row = event.currentTarget as HTMLElement;
    const bounds = row.getBoundingClientRect();
    this.openMessageContextMenu(messageId, new MouseEvent('contextmenu', {
      clientX: Math.min(bounds.right - 16, window.innerWidth - 24),
      clientY: Math.min(bounds.top + 20, window.innerHeight - 24)
    }));
  }

  closeMessageMenu(): void {
    this.messageMenuId = 0;
  }

  messagePreview(message: ChatMessage): string {
    return (message.attachment ? message.attachment.name : message.text).trim().slice(0, 90);
  }

  replyToMessage(message: ChatMessage): void {
    this.replyingTo = message;
    this.closeMessageMenu();
  }

  openForwardMessage(message: ChatMessage): void {
    this.forwardTarget = message;
    this.closeMessageMenu();
  }

  closeForwardMessage(): void {
    this.forwardTarget = undefined;
    this.forwardingMessage = false;
  }

  forwardMessageTo(targetGroup: GroupItem): void {
    const message = this.forwardTarget;
    if (!message || this.forwardingMessage) return;
    const payload = message.attachment
      ? `${this.attachmentPrefix}${JSON.stringify(message.attachment)}`
      : message.text;
    this.forwardingMessage = true;
    this.api.sendGroupChatMessage(targetGroup.groupId, payload).subscribe({
      next: () => {
        this.forwardingMessage = false;
        this.forwardTarget = undefined;
        this.toast.show(`Message forwarded to ${targetGroup.name}.`);
      },
      error: () => {
        this.forwardingMessage = false;
        this.toast.show('Message could not be forwarded.');
      }
    });
  }

  togglePinMessage(message: ChatMessage): void {
    const pinned = new Set(this.pinnedMessageIds);
    if (pinned.has(message.id)) pinned.delete(message.id);
    else pinned.add(message.id);
    this.pinnedMessageIds = pinned;
    this.persistMessageIds('pinned', pinned);
    this.closeMessageMenu();
    this.toast.show(pinned.has(message.id) ? 'Message pinned.' : 'Message unpinned.');
  }

  isMessagePinned(messageId: number): boolean {
    return this.pinnedMessageIds.has(messageId);
  }

  openDeleteMessage(message: ChatMessage): void {
    this.deleteTarget = message;
    this.closeMessageMenu();
  }

  closeDeleteMessage(): void {
    this.deleteTarget = undefined;
  }

  deleteMessageForMe(): void {
    const message = this.deleteTarget;
    if (!message) return;
    this.hiddenMessageIds = new Set(this.hiddenMessageIds).add(message.id);
    this.persistMessageIds('hidden', this.hiddenMessageIds);
    this.messages = this.messages.filter((item) => item.id !== message.id);
    this.closeDeleteMessage();
    this.renderMessages();
  }

  deleteMessageForEveryone(): void {
    const message = this.deleteTarget;
    if (!message || !this.canDeleteMessage(message)) return;
    this.api.deleteGroupChatMessage(this.groupId, message.id).subscribe({
      next: () => {
        this.messages = this.messages.filter((item) => item.id !== message.id);
        this.closeDeleteMessage();
        this.renderMessages();
        this.toast.show('Message deleted for everyone.');
      },
      error: (error) => this.toast.show(this.formatApiError(error) || 'Message could not be deleted.')
    });
  }

  private triggerAttachmentDownload(attachment: ChatAttachment): void {
    const link = document.createElement('a');
    link.href = attachment.dataUrl;
    link.download = attachment.name;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  sendMessage(): void {
    const text = this.draft.trim();
    if (!text || this.sending || !this.groupId || !this.canPostInCurrentGroup) return;
    const reply = this.replyingTo;
    this.replyingTo = undefined;
    this.sendTextMessage(reply ? `Reply to ${reply.author}: ${this.messagePreview(reply)}\n${text}` : text);
  }

  canEditMessage(message: ChatMessage): boolean {
    return Boolean(message.mine && !message.attachment && !message.callInvitation && !message.system &&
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
    this.clearRecordingTimer();
    const recorder = this.mediaRecorder;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = shouldSend ? () => this.finishRecording() : null;
      recorder.stop();
    }
    this.recording = false;
    this.recordingElapsedSeconds = 0;
    this.recordingStream?.getTracks().forEach((track) => track.stop());
    this.recordingStream = undefined;
    this.mediaRecorder = undefined;
    if (!shouldSend) {
      this.recordingChunks = [];
    }
  }

  private finishRecording(): void {
    this.clearRecordingTimer();
    const chunks = this.recordingChunks;
    this.recordingChunks = [];
    this.recording = false;
    this.recordingElapsedSeconds = 0;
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

  private clearRecordingTimer(): void {
    if (this.recordingTimer) {
      clearInterval(this.recordingTimer);
      this.recordingTimer = null;
    }
  }

  formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remaining = Math.max(0, seconds % 60);
    return hours > 0
      ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
      : `${minutes}:${String(remaining).padStart(2, '0')}`;
  }

  private async sendCallControl(controlType: GroupCallControlType, enabled: boolean): Promise<void> {
    if (!this.activeCall || !this.activeCallPeerUserId) return;
    await this.realtime.sendCallControl(this.activeCall, this.activeCallPeerUserId, controlType, enabled).catch(() => undefined);
  }

  private async stopScreenShare(): Promise<void> {
    if (!this.peerConnection) return;
    const cameraTrack = this.localCallStream?.getVideoTracks()[0];
    const sender = this.peerConnection.getSenders().find((item) => item.track?.kind === 'video');
    if (cameraTrack && sender) await sender.replaceTrack(cameraTrack);
    this.screenShareStream?.getTracks().forEach((track) => track.stop());
    this.screenShareStream = undefined;
    this.isScreenSharing = false;
    this.attachLocalStream();
    await this.sendCallControl('sharing', false);
  }

  private stopCallRecording(download: boolean): void {
    if (this.callRecordingTimer) clearInterval(this.callRecordingTimer);
    this.callRecordingTimer = null;
    const recorder = this.callMediaRecorder;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = download ? () => this.finishCallRecording() : null;
      recorder.stop();
    }
    if (!download) {
      this.callRecordingChunks = [];
      this.callMediaRecorder = undefined;
    }
    this.isCallRecording = false;
    this.callRecordingSeconds = 0;
  }

  private finishCallRecording(): void {
    const chunks = this.callRecordingChunks;
    this.callRecordingChunks = [];
    this.callMediaRecorder = undefined;
    this.isCallRecording = false;
    if (!chunks.length) return;
    const blob = new Blob(chunks, { type: chunks[0]?.type || 'video/webm' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `group-call-${new Date().toISOString().replace(/[:.]/g, '-')}.webm`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.toast.show('Call recording saved to your device.');
  }

  private startCallTimer(): void {
    if (this.callTimer) return;
    this.callConnected = true;
    this.callElapsedSeconds = 0;
    this.callTimer = setInterval(() => this.zone.run(() => this.callElapsedSeconds++), 1000);
  }

  private handleRemoteCallControl(control: GroupCallControlEvent): void {
    if (!this.activeCall || control.callId !== this.activeCall.callId) return;
    if (control.controlType === 'muted') this.remoteMuted = control.enabled;
    if (control.controlType === 'camera') this.remoteCameraOff = !control.enabled;
    if (control.controlType === 'hold') this.remoteOnHold = control.enabled;
    if (control.controlType === 'hand') this.remoteHandRaised = control.enabled;
    if (control.controlType === 'sharing' && control.enabled) this.toast.show(`${this.callPeerName} started presenting.`);
    this.cdr.markForCheck();
  }

  private async startPeerCall(call: GroupCallEvent, peerUserId: number, initiator: boolean): Promise<void> {
    this.closePeerCall(false);
    this.activeCall = call;
    this.activeCallPeerUserId = peerUserId;
    this.callPeerName = Number(call.callerUserId) === Number(this.auth.currentUserId()) ? call.targetName : call.callerName;
    this.callStatusText = initiator ? `Calling ${this.callPeerName}...` : `Connecting with ${this.callPeerName}...`;
    this.callError = '';
    this.localCallStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: call.callType === 'video' ? { facingMode: { ideal: this.cameraFacingMode }, width: { ideal: 1280 }, height: { ideal: 720 } } : false
    });
    this.remoteCallStream = new MediaStream();
    this.peerConnection = new RTCPeerConnection({
      iceServers: appConfigValues.callIceServers
    });
    this.localCallStream.getTracks().forEach((track) => this.peerConnection?.addTrack(track, this.localCallStream!));
    this.peerConnection.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((track) => this.remoteCallStream?.addTrack(track));
      this.attachRemoteStream();
    };
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        void this.realtime.sendCallSignal(call.callId, call.groupId, peerUserId, call.callType, 'ice', event.candidate);
      }
    };
    this.peerConnection.onconnectionstatechange = () => {
      const state = this.peerConnection?.connectionState;
      if (state === 'connected') {
        this.zone.run(() => {
          this.callStatusText = `Connected with ${this.callPeerName}`;
          this.startCallTimer();
        });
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
      await this.realtime.sendCallSignal(call.callId, call.groupId, peerUserId, call.callType, 'offer', offer);
    }
  }

  private async handleCallSignal(signal: GroupCallSignalEvent): Promise<void> {
    if (!this.activeCall || !this.peerConnection || signal.groupId !== this.groupId || signal.callId !== this.activeCall.callId) return;
    if (Number(signal.targetUserId) !== Number(this.auth.currentUserId())) return;
    const data = JSON.parse(signal.data);
    if (signal.signalType === 'offer') {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data));
      await this.flushPendingIceCandidates();
      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);
      await this.realtime.sendCallSignal(signal.callId, signal.groupId, signal.fromUserId, signal.callType, 'answer', answer);
      return;
    }
    if (signal.signalType === 'answer') {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data));
      await this.flushPendingIceCandidates();
      return;
    }
    if (signal.signalType === 'ice') {
      if (!this.peerConnection.remoteDescription) this.pendingIceCandidates.push(data as RTCIceCandidateInit);
      else await this.peerConnection.addIceCandidate(new RTCIceCandidate(data));
    }
  }

  private async flushPendingIceCandidates(): Promise<void> {
    const candidates = this.pendingIceCandidates.splice(0);
    for (const candidate of candidates) {
      await this.peerConnection?.addIceCandidate(new RTCIceCandidate(candidate));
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
    this.stopCallRecording(false);
    this.speechRecognition?.stop();
    this.speechRecognition = undefined;
    if (this.callTimer) clearInterval(this.callTimer);
    this.callTimer = null;
    if (this.outgoingCallTimeout) clearTimeout(this.outgoingCallTimeout);
    this.outgoingCallTimeout = null;
    this.screenShareStream?.getTracks().forEach((track) => track.stop());
    this.screenShareStream = undefined;
    this.peerConnection?.close();
    this.peerConnection = undefined;
    this.localCallStream?.getTracks().forEach((track) => track.stop());
    this.remoteCallStream?.getTracks().forEach((track) => track.stop());
    this.localCallStream = undefined;
    this.remoteCallStream = undefined;
    this.activeCallPeerUserId = 0;
    this.pendingIceCandidates = [];
    this.callConnected = false;
    this.callElapsedSeconds = 0;
    this.microphoneMuted = false;
    this.cameraEnabled = true;
    this.isScreenSharing = false;
    this.isOnHold = false;
    this.lowBandwidthMode = false;
    this.handRaised = false;
    this.captionsEnabled = false;
    this.liveCaption = '';
    this.remoteMuted = false;
    this.remoteCameraOff = false;
    this.remoteOnHold = false;
    this.remoteHandRaised = false;
    this.callMinimized = false;
    this.callMoreOpen = false;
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

  closeChat(updateUrl = false): void {
    this.cleanupChatConnection();
    this.chatOpen = false;
    this.loading = false;
    this.group = undefined;
    this.groupId = 0;
    this.messages = [];
    this.draft = '';
    this.closeGroupSettings();
    if (updateUrl) {
      void this.router.navigateByUrl('/account/groups/chat');
    }
  }

  closeGroupChatPage(): void {
    this.cleanupChatConnection();
    void this.router.navigateByUrl(this.returnHomeOnClose ? '/' : '/account/groups');
  }

  selectGroup(group: GroupItem): void {
    if (this.chatOpen && this.groupId === group.groupId) {
      this.closeChat(true);
      return;
    }
    this.openGroupChat(group, true);
  }

  private async requestOneTimeConsent(accessType: 'document' | 'camera' | 'microphone'): Promise<boolean> {
    const storageKey = `groupChatConsent:${accessType}`;
    try {
      if (localStorage.getItem(storageKey) === 'allowed') return true;
    } catch {
      // Continue with the confirmation when storage is unavailable.
    }

    const copy = {
      document: {
        title: 'Allow Document Access',
        message: 'Allow Group Chat to open your files so you can choose a document to send?'
      },
      camera: {
        title: 'Allow Camera Access',
        message: 'Allow Group Chat to use your camera or photo library so you can share an image?'
      },
      microphone: {
        title: 'Allow Microphone Access',
        message: 'Allow Group Chat to use your microphone so you can record and send a voice message?'
      }
    }[accessType];

    const allowed = await this.confirm.confirm({
      title: copy.title,
      message: copy.message,
      confirmText: 'Allow',
      cancelText: 'Not now'
    });
    if (allowed) {
      try {
        localStorage.setItem(storageKey, 'allowed');
      } catch {
        // Consent remains valid for the current action when storage is unavailable.
      }
    }
    return allowed;
  }

  openInviteModal(): void {
    if (!this.group?.canManageMembers) {
      this.toast.show('Only group admins can invite members.');
      return;
    }
    if (this.employees.length === 0 || this.inviteUsers.length === 0) {
      this.loadMembers();
    }
    this.callMenuOpen = false;
    this.moreMenuOpen = false;
    this.inviteSearch = '';
    this.inviteNote = '';
    this.inviteSelectedCandidates = [];
    this.inviteModalOpen = true;
  }

  closeInviteModal(): void {
    if (this.sendingInviteModal) return;
    this.inviteModalOpen = false;
    this.inviteSearch = '';
    this.inviteNote = '';
    this.inviteSelectedCandidates = [];
  }

  toggleInviteCandidate(candidate: SettingsInviteCandidate): void {
    const exists = this.inviteSelectedCandidates.some((item) => item.key === candidate.key);
    this.inviteSelectedCandidates = exists
      ? this.inviteSelectedCandidates.filter((item) => item.key !== candidate.key)
      : [...this.inviteSelectedCandidates, candidate];
  }

  isInviteCandidateSelected(key: string): boolean {
    return this.inviteSelectedCandidates.some((candidate) => candidate.key === key);
  }

  copyInviteLink(): void {
    if (!this.groupId) return;
    const link = `${window.location.origin}/account/groups/${this.groupId}/add-member`;
    void navigator.clipboard?.writeText(link);
    this.toast.show('Invitation link copied.');
  }

  sendInviteModalRequests(): void {
    if (!this.group || this.sendingInviteModal || this.inviteSelectedCandidates.length === 0) return;
    const candidates = [...this.inviteSelectedCandidates];
    this.sendingInviteModal = true;
    forkJoin(candidates.map((candidate) =>
      this.api.sendGroupInvite(this.groupId, candidate.email, candidate.employeeId > 0 ? candidate.employeeId : undefined)
        .pipe(catchError(() => of(null)))
    )).subscribe({
      next: (results) => {
        const sentCount = results.filter(Boolean).length;
        candidates.filter((_, index) => !!results[index]).forEach((candidate) =>
          this.localPendingInviteEmails.add(candidate.email.trim().toLowerCase()));
        this.sendingInviteModal = false;
        if (sentCount > 0) {
          this.refreshGroupsAfterInvites(this.groupId);
          this.closeInviteModal();
        }
        this.toast.show(sentCount === candidates.length
          ? `${sentCount} invitation${sentCount === 1 ? '' : 's'} sent.`
          : `${sentCount} of ${candidates.length} invitations sent.`);
      },
      error: () => {
        this.sendingInviteModal = false;
        this.toast.show('Unable to send invitations.');
      }
    });
  }

  openSettingsForCurrentGroup(): void {
    this.moreMenuOpen = false;
    if (this.group) {
      this.openGroupSettings(undefined, this.group);
    }
  }

  openSettingsFromTitle(): void {
    if (this.group && this.canManageCurrentGroup) {
      this.openGroupSettings(undefined, this.group);
    }
  }

  openGroupSettings(event: Event | undefined, group: GroupItem): void {
    event?.preventDefault();
    event?.stopPropagation();
    const currentEmployeeId = this.currentEmployeeId();
    const canManage = group.canManageMembers === true ||
      (currentEmployeeId > 0 && (group.adminEmployeeIds ?? []).some((id) => Number(id) === currentEmployeeId));
    if (!canManage) return;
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
    this.settingsMemberMenuId = 0;
  }

  closeGroupSettings(): void {
    this.settingsGroupId = 0;
    this.settingsInviteKeys = new Set<string>();
    this.settingsMemberSearch = '';
    this.settingsMemberMenuId = 0;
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
    if (this.settingsAdminIds.size === 0) {
      this.toast.show('A group must have at least one admin. Make another member an admin first.');
      return;
    }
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
    const savedAdminIds = new Set((settingsGroup.adminEmployeeIds ?? []).map((id) => Number(id)));
    if (savedAdminIds.has(employee.empId) && savedAdminIds.size <= 1) {
      this.toast.show('This is the last group admin. Make another member an admin and save the group before deleting this member.', 5000);
      return;
    }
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

  toggleSettingsMemberMenu(empId: number, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.settingsMemberMenuId = this.settingsMemberMenuId === empId ? 0 : empId;
  }

  closeSettingsMemberMenu(): void {
    this.settingsMemberMenuId = 0;
  }

  changeSettingsMemberAdmin(employee: EmployeeItem): void {
    this.closeSettingsMemberMenu();
    this.toggleSettingsAdmin(employee.empId);
  }

  deleteSettingsMemberFromMenu(employee: EmployeeItem): void {
    this.closeSettingsMemberMenu();
    void this.removeSettingsMember(employee);
  }

  isSettingsMemberBlocked(employee: EmployeeItem): boolean {
    return this.settingsMemberAccount(employee)?.isBlocked === true;
  }

  unblockSettingsMember(employee: EmployeeItem): void {
    const account = this.settingsMemberAccount(employee);
    if (!account?.id || account.isBlocked !== true || this.unblockingSettingsMemberId) return;
    this.closeSettingsMemberMenu();
    this.unblockingSettingsMemberId = employee.empId;
    this.api.unblockUser(account.id).subscribe({
      next: () => {
        this.directoryUsers = this.directoryUsers.map((user) => user.id === account.id ? { ...user, isBlocked: false } : user);
        this.unblockingSettingsMemberId = 0;
        this.toast.show(`${this.employeeName(employee)} unblocked.`);
      },
      error: (error) => {
        this.unblockingSettingsMemberId = 0;
        this.toast.show(this.formatApiError(error?.error) || 'Failed to unblock member.');
      }
    });
  }

  private settingsMemberAccount(employee: EmployeeItem): ApiUser | undefined {
    const employeeId = Number(employee.empId);
    const email = employee.primaryEmail.trim().toLowerCase();
    return this.directoryUsers.find((user) =>
      Number(user.employeeId ?? 0) === employeeId || (!!email && user.email.trim().toLowerCase() === email));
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
      if (next.size <= 1) {
        this.toast.show('A group must have at least one admin. Make another member an admin before removing this admin.', 5000);
        return;
      }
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
    const callInvitation = this.parseCallInvitation(message.message);
    return {
      id: message.messageId,
      author: message.senderName || 'Member',
      role: mine ? 'You' : 'Member',
      time: this.formatMessageTime(message.createdAtUtc),
      createdAtUtc: message.createdAtUtc,
      text: callInvitation
        ? `${callInvitation.callType === 'video' ? 'Video' : 'Audio'} group call`
        : attachment ? (attachment.kind === 'voice' ? 'Voice message' : attachment.name) : message.message,
      attachment,
      callInvitation,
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
        const membershipUserIds = new Map(
          (this.group?.memberUsers ?? []).map((member) => [Number(member.employeeId), Number(member.tenantUserId)])
        );
        this.employees = employees.map((employee) => ({
          ...employee,
          tenantUserId: Number(employee.tenantUserId ?? 0) || membershipUserIds.get(Number(employee.empId)) || undefined
        }));
        this.inviteUsers = inviteUsers;
        this.directoryUsers = users;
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
    this.callHistory = [];
    this.callHistoryLoading = false;
    this.unavailableCallIds = new Set<number>();
    this.hiddenMessageIds = this.readMessageIds('hidden');
    this.pinnedMessageIds = this.readMessageIds('pinned');
    this.chatOpen = true;
    this.messages = this.readCachedMessages(group.groupId);
    this.loading = this.messages.length === 0;
    this.draft = '';
    this.selectedCallUserId = 0;
    this.incomingCall = undefined;
    this.loadMembers();
    this.loadCallHistory();
    this.loadMessages(true);
    this.connectRealtime();
    this.startChatRefresh();
    this.renderMessages();
    if (updateUrl) {
      this.router.navigate(['/account/groups', group.groupId, 'chat'], {
        queryParams: this.showAccountWorkspace ? { from: 'account' } : undefined
      });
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
    this.callControlSubscription?.unsubscribe();
    this.callControlSubscription = undefined;
    this.onlineUserIds = new Set<number>();
    this.callMenuOpen = false;
    this.moreMenuOpen = false;
    this.closePeerCall();
    void this.realtime.disconnect();
    if (this.chatRefreshTimer) {
      clearInterval(this.chatRefreshTimer);
      this.chatRefreshTimer = null;
    }
  }

  private startChatRefresh(): void {
    if (this.chatRefreshTimer || !this.groupId) return;
    this.chatRefreshTimer = setInterval(() => {
      this.loadMessages(false);
      if (this.onlineUserIds.size === 0 && this.groupId > 0) {
        this.realtime.connect(this.groupId).catch(() => {
          if (!this.presenceWarningShown) {
            this.presenceWarningShown = true;
            this.toast.show('Live presence is reconnecting. Messages will continue to sync.');
          }
        });
      }
    }, 12000);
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
        this.presenceWarningShown = false;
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
        if (call.status === 'busy') {
          this.toast.show(`${call.targetName} is currently on another call.`);
          this.closePeerCall();
          return;
        }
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
          if (this.outgoingCallTimeout) clearTimeout(this.outgoingCallTimeout);
          this.outgoingCallTimeout = setTimeout(() => this.zone.run(async () => {
            if (!this.activeCall || this.callConnected) return;
            this.toast.show(`${this.callPeerName} did not answer.`);
            await this.endActiveCall();
          }), 45_000);
        }
      });
    });
    this.callAcceptedSubscription?.unsubscribe();
    this.callAcceptedSubscription = this.realtime.callAccepted$.subscribe((call) => {
      this.zone.run(async () => {
        if (!this.activeCall || call.groupId !== this.groupId) return;
        this.callStatusText = `${call.callerName} accepted the call`;
        if (this.outgoingCallTimeout) clearTimeout(this.outgoingCallTimeout);
        this.outgoingCallTimeout = null;
        if (Number(this.activeCall.callerUserId) === Number(this.auth.currentUserId())) {
          try {
            this.activeCallPeerUserId = call.callerUserId;
            this.callPeerName = call.callerName;
            this.activeCall = {
              ...this.activeCall,
              targetUserId: call.callerUserId,
              targetName: call.callerName,
              status: 'connected'
            };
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
        this.markCallUnavailable(call.callId);
        if (this.activeCall?.callId === call.callId) {
          this.toast.show(`${call.callerName} rejected the ${call.callType} call.`);
          this.closePeerCall();
        }
      });
    });
    this.callEndedSubscription?.unsubscribe();
    this.callEndedSubscription = this.realtime.callEnded$.subscribe((call) => {
      this.zone.run(() => {
        this.markCallUnavailable(call.callId);
        if (this.activeCall?.callId === call.callId) {
          this.toast.show('Call ended.');
          this.closePeerCall();
        }
      });
    });
    this.callSignalSubscription?.unsubscribe();
    this.callSignalSubscription = this.realtime.callSignals$.subscribe((signal) => {
      this.zone.run(() => void this.handleCallSignal(signal));
    });
    this.callControlSubscription?.unsubscribe();
    this.callControlSubscription = this.realtime.callControls$.subscribe((control) => {
      this.zone.run(() => this.handleRemoteCallControl(control));
    });
    this.realtime.connect(this.groupId).catch(() => {
      if (!this.presenceWarningShown) {
        this.presenceWarningShown = true;
        this.toast.show('Live presence is reconnecting. Messages will continue to sync.');
      }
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
      if (this.hiddenMessageIds.has(item.messageId)) continue;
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
        .filter((item) => Number.isFinite(item.id) && !this.hiddenMessageIds.has(item.id))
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

  private parseCallInvitation(text: string): GroupCallInvitation | undefined {
    if (!text?.startsWith(this.callInvitationPrefix)) return undefined;
    try {
      const parsed = JSON.parse(text.slice(this.callInvitationPrefix.length)) as Partial<GroupCallInvitation>;
      const callId = Number(parsed.callId);
      const callerUserId = Number(parsed.callerUserId);
      if (callId > 0 && callerUserId > 0) {
        return {
          callId,
          callerUserId,
          callType: parsed.callType === 'video' ? 'video' : 'audio'
        };
      }
    } catch {
      return undefined;
    }
    return undefined;
  }

  private messageIdsStorageKey(kind: 'hidden' | 'pinned'): string {
    return `groupChat:${kind}:${this.auth.currentUserId()}:${this.groupId}`;
  }

  private readMessageIds(kind: 'hidden' | 'pinned'): Set<number> {
    try {
      const value = JSON.parse(localStorage.getItem(this.messageIdsStorageKey(kind)) || '[]');
      return new Set(Array.isArray(value) ? value.map(Number).filter(Number.isFinite) : []);
    } catch {
      return new Set<number>();
    }
  }

  private persistMessageIds(kind: 'hidden' | 'pinned', values: Set<number>): void {
    try {
      localStorage.setItem(this.messageIdsStorageKey(kind), JSON.stringify([...values]));
    } catch {
      // Message preferences remain active for the current page when storage is unavailable.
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

