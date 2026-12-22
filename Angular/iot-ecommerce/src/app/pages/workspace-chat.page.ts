import { appConfigValues } from '../core/config';
import { applicationStorage } from '../core/application-storage';
import { WorkspaceChatPhotoEditorComponent } from './workspace-chat/workspace-chat-photo-editor.component';
import { WorkspaceChatReactionsComponent } from './workspace-chat/workspace-chat-reactions.component';
import { WorkspaceChatMessageInfoComponent } from './workspace-chat/workspace-chat-message-info.component';
import { Component, HostListener, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { AccountContextService } from '../core/account-context.service';
import { ApiUser, EmployeeItem, GroupInviteItem, GroupItem, WorkspaceChatBusinessProfile, WorkspaceChatCallSession, WorkspaceChatContact, WorkspaceChatContactCard, WorkspaceChatContactRequest, WorkspaceChatDirectoryUser, WorkspaceChatEncryptedEnvelopeRequest, WorkspaceChatMessage, WorkspaceChatPermissionSet, WorkspaceChatPreference, WorkspaceChatSearchFilters, WorkspaceChatSearchResult, WorkspaceMeetingIntegration } from '../core/models';
import { WorkspaceCallMergeResult, WorkspaceCallParticipantInfo, WorkspaceChatRealtimeService, WorkspaceInCallMessage } from '../core/workspace-chat-realtime.service';
import { WorkspaceChatCryptoService } from '../core/workspace-chat-crypto.service';
import { firstValueFrom, Subscription } from 'rxjs';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Capacitor } from '@capacitor/core';
import { WorkspaceChatMessageMenuComponent } from './workspace-chat/workspace-chat-message-menu.component';
import { WorkspaceChatRequestCenterComponent } from './workspace-chat/workspace-chat-request-center.component';
import { WorkspaceChatNavigationComponent } from './workspace-chat/workspace-chat-navigation.component';
import { WorkspaceChatSystemMessageComponent, workspaceChatMessageCountsAsUnread, workspaceChatMessageIsSystem } from './workspace-chat/workspace-chat-system-message.component';
import { WorkspaceChatDeviceCapability, WorkspaceChatDevicePermissionStore } from './workspace-chat/workspace-chat-device-permissions';
import { WORKSPACE_CHAT_TEXT_MAX_GRAPHEMES, workspaceChatGraphemes } from './workspace-chat/workspace-chat-message-limits';
import { suppressLegacyEncryptedPreview, workspaceChatMessageIsReadable } from './workspace-chat/workspace-chat-readable-message';
import { Contacts } from '@capacitor-community/contacts';
import { LocalNotifications } from '@capacitor/local-notifications';
import { NativePushService } from '../core/native-push.service';
import { HttpEventType } from '@angular/common/http';
import { ToastService } from '../core/toast.service';

interface SpeechResultEventLike { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>; }
interface SpeechRecognitionLike { continuous: boolean; interimResults: boolean; lang: string; onresult?: (event: SpeechResultEventLike) => void; onend?: () => void; onerror?: () => void; start(): void; stop(): void; }
interface AttachmentPreview { message: WorkspaceChatMessage; url: string; safeUrl?: SafeResourceUrl; kind: 'image' | 'video' | 'audio' | 'pdf' | 'text' | 'other'; text?: string; ownsUrl?: boolean; }
interface OfflineChatMessage { clientMessageId: string; groupId: number; body: string; replyToMessageId?: number; queuedAtUtc: string; encryptEndToEnd?: boolean; }
interface ConversationDraft { body: string; replyToMessageId?: number; cursorPosition: number; attachmentIds: string[]; updatedAtUtc: string; }
interface OfflineChatAttachment { id: string; clientMessageId: string; groupId: number; name: string; type: string; size: number; durationSeconds?: number; width?: number; height?: number; caption?: string; albumId?: string; previousVersionMessageId?: number; messageTypeOverride?: 'gif' | 'sticker' | 'emoji' | 'voice'; queuedAtUtc: string; status: 'queued' | 'uploading' | 'paused' | 'failed'; progress: number; error?: string; encryptEndToEnd?: boolean; encryptedEnvelopes?: WorkspaceChatEncryptedEnvelopeRequest[]; blob: Blob; }
interface CallParticipantView extends WorkspaceCallParticipantInfo { groupId: number; }
interface WorkspaceCallContext {
  groupId: number; groupName: string; callType: 'audio' | 'video'; webinarMode: boolean; accessCode: string; isModerator: boolean;
  participants: Record<string, CallParticipantView>; waitingParticipants: WorkspaceCallParticipantInfo[]; breakoutRooms: string[]; currentBreakoutRoom: string; breakoutRoster: WorkspaceCallParticipantInfo[];
}
interface InCallMessage extends WorkspaceInCallMessage { isMine: boolean; }
interface WorkspaceCallHistoryEntry { session: WorkspaceChatCallSession; group: GroupItem; }
interface WorkspaceCallDialog { title: string; message: string; icon: string; confirmLabel: string; inputLabel?: string; placeholder?: string; }
type ComposerTextFormat = 'bold' | 'italic' | 'underline' | 'strike' | 'monospace';
const CHAT_LIMITS = {
  textCharacters: WORKSPACE_CHAT_TEXT_MAX_GRAPHEMES,
  emojiCharacters: 1_000,
  voiceSeconds: 15 * 60,
  videoSeconds: 5 * 60,
  imageBytes: 25 * 1024 * 1024,
  audioBytes: 100 * 1024 * 1024,
  documentBytes: 100 * 1024 * 1024,
  videoBytes: 500 * 1024 * 1024,
  filesPerAlbum: 10,
  imagesPerAlbum: 30,
  videosPerAlbum: 10
} as const;

@Component({
  selector: 'app-workspace-chat-page',
  host: { id: 'workspace-chat-page' },
  standalone: true,
  imports: [WorkspaceChatPhotoEditorComponent, WorkspaceChatReactionsComponent, WorkspaceChatMessageInfoComponent, FormsModule, RouterLink, DatePipe, WorkspaceChatMessageMenuComponent, WorkspaceChatRequestCenterComponent, WorkspaceChatNavigationComponent, WorkspaceChatSystemMessageComponent],
  template: `
    @if (groupPhotoSource(); as source) {
      <app-workspace-chat-photo-editor [source]="source" (applied)="applyGroupPhotoCrop($event)" (cancelled)="groupPhotoSource.set(null)" />
    }

    @if (detailsMessage(); as message) {
      @if (messageDetails()?.kind === 'reactions') {
        <app-workspace-chat-reactions [message]="message" [currentUserId]="currentChatUserId()" [initialEmoji]="messageDetails()?.emoji || ''" (closed)="messageDetails.set(null)" (updated)="applyReactionUpdate($event)" />
      } @else {
        <app-workspace-chat-message-info [message]="message" (closed)="messageDetails.set(null)" />
      }
    }

    <section class="messenger-shell royal-blue-theme" [class.calls-mode]="activeSection() === 'calls'" [class.groups-mode]="activeSection() === 'groups'" [class.chat-open]="activeSection() === 'chat' && !!selectedGroup() && mobileChatOpen()" [class.request-center-mode]="directChatPanelOpen()" [class.dark-mode]="darkMode()" [class.high-contrast]="highContrast()" [class.reduced-motion]="reducedMotion()" [style.--chat-font-scale]="fontScale()" [attr.lang]="interfaceLanguage()">
      <a class="skip-chat-link" href="#workspace-chat-main">Skip to conversation</a>
      @if (chatLocked()) { <div class="chat-lock-screen" role="dialog" aria-modal="true" aria-labelledby="chat-lock-title"><form (ngSubmit)="unlockChat()"><span>&#128274;</span><h1 id="chat-lock-title">Chat is locked</h1><p>Use your passcode or this device's fingerprint, face, or screen-lock verification.</p><input type="password" name="unlockPasscode" [(ngModel)]="unlockPasscode" inputmode="numeric" autocomplete="off" minlength="4" maxlength="32" placeholder="Passcode" aria-label="Chat passcode" /><button type="submit" [disabled]="unlockPasscode.length < 4">Unlock</button>@if (biometricAvailable()) { <button type="button" class="biometric-unlock" (click)="unlockWithBiometrics()">Use biometric or device unlock</button> }@if (unlockError()) { <small role="alert">{{ unlockError() }}</small> }</form></div> }
      <app-workspace-chat-navigation [active]="directChatPanelOpen() ? 'friends' : activeSection()" [profileImage]="userProfileImage()" [initials]="currentUserInitials()" />

      @if (activeSection() === 'calls') {
        <main id="workspace-chat-main" class="calls-history-page" tabindex="-1">
          <header class="calls-history-header">
            <div><nav class="chat-section-breadcrumb" aria-label="Breadcrumb"><a routerLink="/account">Account</a><span aria-hidden="true">/</span><a routerLink="/chat">Chat</a><span aria-hidden="true">/</span><strong aria-current="page">Calls</strong></nav><h1>Call history</h1><p>Group and individual calls from all your conversations</p></div>
            <button type="button" (click)="loadAllCallHistory()" [disabled]="callHistoryLoading()" aria-label="Refresh call history"><span class="material-symbols-outlined" aria-hidden="true">refresh</span><span class="call-refresh-label">Refresh</span></button>
          </header>
          <section class="calls-history-toolbar" aria-label="Call history filters">
            <label><span class="material-symbols-outlined" aria-hidden="true">search</span><input [(ngModel)]="callHistorySearch" placeholder="Search calls or participants" /></label>
            <div role="group" aria-label="Call type"><button type="button" [class.active]="callHistoryFilter() === 'all'" (click)="callHistoryFilter.set('all')">All calls</button><button type="button" [class.active]="callHistoryFilter() === 'group'" (click)="callHistoryFilter.set('group')">Group calls</button><button type="button" [class.active]="callHistoryFilter() === 'individual'" (click)="callHistoryFilter.set('individual')">Individual calls</button></div>
          </section>
          <section class="calls-history-list" aria-live="polite">
            <header class="call-history-columns" aria-hidden="true"><span>Contact</span><span>Date</span><span>Duration / actions</span></header>
            @if (callHistoryLoading()) { <div class="call-history-state"><span class="material-symbols-outlined spin" aria-hidden="true">progress_activity</span><strong>Loading call history…</strong></div> }
            @else if (callHistoryError()) { <div class="call-history-state error"><span class="material-symbols-outlined" aria-hidden="true">cloud_off</span><strong>{{ callHistoryError() }}</strong><button type="button" (click)="loadAllCallHistory()">Try again</button></div> }
            @else {
              @for (entry of filteredCallHistory(); track entry.session.id) {
                <article class="call-history-row">
                  <span class="call-history-avatar" [style.background]="entry.group.groupPhotoDataUrl ? '#fff' : (entry.group.color || '#dbeafe')">
                    @if (entry.group.groupPhotoDataUrl) { <img [src]="entry.group.groupPhotoDataUrl" [alt]="entry.group.name" /> } @else { {{ initials(entry.group.name) }} }
                    <i class="material-symbols-outlined" aria-hidden="true">{{ entry.session.callType === 'video' ? 'videocam' : 'call' }}</i>
                  </span>
                  <div class="call-history-copy">
                    <div><strong>{{ entry.group.name }}</strong><span class="call-kind">{{ entry.group.privacy === 'direct' ? 'Individual' : 'Group' }}</span>@if (entry.session.meetingMode === 'webinar') { <span class="call-kind webinar">Webinar</span> }</div>
                    <p><span class="material-symbols-outlined" [class.active-call]="entry.session.status === 'active'" aria-hidden="true">{{ entry.session.status === 'active' ? 'arrow_outward' : 'call_received' }}</span>{{ callStatusLabel(entry) }} · {{ entry.session.callType === 'video' ? 'Video' : 'Audio' }} call</p>
                    <small>{{ callParticipantSummary(entry.session) }}</small>
                  </div>
                  <div class="call-history-meta"><time>{{ entry.session.startedAtUtc | date:'medium' }}</time><small>{{ callDuration(entry.session) }}</small></div>
                  <div class="call-history-actions"><button type="button" (click)="openCallConversation(entry)" aria-label="Open chat with {{ entry.group.name }}"><span class="material-symbols-outlined" aria-hidden="true">chat</span><span>Chat</span></button><button type="button" class="redial" (click)="redial(entry)" [attr.aria-label]="'Start ' + entry.session.callType + ' call with ' + entry.group.name"><span class="material-symbols-outlined" aria-hidden="true">{{ entry.session.callType === 'video' ? 'videocam' : 'call' }}</span><span>Call</span></button></div>
                </article>
              } @empty { <div class="call-history-state"><span class="material-symbols-outlined" aria-hidden="true">phone_missed</span><strong>No calls found</strong><p>{{ callHistorySearch.trim() || callHistoryFilter() !== 'all' ? 'Try changing your search or filter.' : 'Your group and individual calls will appear here.' }}</p></div> }
            }
          </section>
        </main>
      }

      @if (activeSection() === 'groups') {
        <main id="workspace-chat-main" class="groups-workspace-page" tabindex="-1">
          <header class="groups-hub-header"><div><nav class="chat-section-breadcrumb" aria-label="Breadcrumb"><a routerLink="/account">Account</a><span aria-hidden="true">/</span><a routerLink="/chat">Chat</a><span aria-hidden="true">/</span><strong aria-current="page">Groups</strong></nav><h1>Groups</h1><p>Your group and individual conversations in one place</p></div><a routerLink="/account/groups"><span class="material-symbols-outlined">settings</span>Manage groups</a></header>
          <section class="groups-hub-section"><header><div><span class="material-symbols-outlined">groups</span><h2>Group chats</h2></div><b>{{groupConversations().length}}</b></header><div class="groups-hub-grid">@for(group of groupConversations(); track group.groupId){<button type="button" (click)="openGroupsConversation(group)"><span class="groups-hub-avatar" [style.background]="group.color || '#dbeafe'">{{initials(group.name)}}</span><span><strong>{{group.name}}</strong><small>{{preview(group)}}</small></span><span class="material-symbols-outlined">chevron_right</span></button>}@empty{<p>No group conversations yet. Use Manage groups to create one.</p>}</div></section>
          <section class="groups-hub-section"><header><div><span class="material-symbols-outlined">person</span><h2>Individual chats</h2></div><b>{{individualConversations().length}}</b></header><div class="groups-hub-grid">@for(group of individualConversations(); track group.groupId){<button type="button" (click)="openGroupsConversation(group)"><span class="groups-hub-avatar individual">{{initials(group.name)}}</span><span><strong>{{group.name}}</strong><small>{{preview(group)}}</small></span><span class="material-symbols-outlined">chevron_right</span></button>}@empty{<p>Accepted friends will appear here for individual chat.</p>}</div></section>
        </main>
      }

      <aside class="conversation-pane" [class.mobile-hidden]="mobileChatOpen()">
        @if (directChatPanelOpen()) {
          <app-workspace-chat-request-center
            [candidates]="directChatCandidates()" [contacts]="chatContacts()" [individualRequests]="chatContactRequests()" [groupInvites]="chatGroupInvites()" [friendshipNotice]="friendshipNotice()" [searchRan]="directorySearchRan()"
            [loading]="requestCenterLoading()" [error]="requestCenterError()" [busy]="requestCenterBusy()"
            (close)="closeRequestCenter()" (reload)="loadRequestCenter()" (search)="searchFriendDirectory($event)" (message)="openFriendChat($event)" (messageDirectory)="openDirectoryFriendChat($event)" (addFriend)="sendFriendRequest($event)"
            (acceptIndividual)="acceptContactRequest($event)" (declineIndividual)="declineContactRequest($event)" (cancelIndividual)="declineContactRequest($event)" (acceptGroup)="acceptGroupChatInvite($event)" (declineGroup)="declineGroupChatInvite($event)" />
        } @else {
        <header class="pane-header"><button class="list-back" type="button" routerLink="/account" aria-label="Back"><svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg></button><a class="mobile-list-identity" [routerLink]="brandRoute" [attr.aria-label]="isGroupAccount() ? 'Open My Group' : 'Open home page'"><span class="mobile-list-avatar">@if (userProfileImage()) { <img [src]="userProfileImage()" alt="" /> } @else { {{ currentUserInitials() }} }</span><strong>PristaTech</strong></a><nav class="pane-title-breadcrumb" aria-label="Breadcrumb"><a routerLink="/account">Account</a><span aria-hidden="true">/</span><strong aria-current="page">Chat</strong></nav><button [hidden]="isGroupAccount()" type="button" aria-label="Search all messages" (click)="openGlobalSearch()"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg></button><button [hidden]="isGroupAccount()" class="new-chat-trigger" type="button" aria-label="Find friends and chat requests" (click)="toggleDirectChatPanel()"><svg viewBox="0 0 24 24"><path d="M4 20h15a1 1 0 0 0 1-1V5a1 1 0 0 0-1 1H5a1 1 0 0 0-1 1v15Z"/><path d="m8 16 8-8 2 2-8 8-3 1 1-3Z"/></svg>@if (requestCount()) { <b class="request-count">{{ requestCount() > 99 ? '99+' : requestCount() }}</b> }</button></header>
        <label class="search-box"><span><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg></span><input [(ngModel)]="search" placeholder="Search conversations..." /></label>
        <div [hidden]="isGroupAccount()" class="conversation-tabs" aria-label="Conversation filters"><button [class.active]="conversationFilter() === 'all'" type="button" (click)="conversationFilter.set('all')">All</button><button [class.active]="conversationFilter() === 'unread'" type="button" (click)="conversationFilter.set('unread')">Unread</button><button type="button" (click)="toggleArchivedChats()">{{ showArchived() ? 'Active chats' : 'Archived chats' }}</button></div>
        <div class="conversation-list">
          @if (showSelfChatShortcut()) {
            <button type="button" class="conversation self-conversation" [class.selected]="isSelectedSelfChat()" [disabled]="selfChatBusy()" [attr.aria-current]="isSelectedSelfChat() ? 'true' : null" (click)="openSelfChat()">
              <span class="conversation-avatar self-avatar">
                @if (userProfileImage()) { <img [src]="userProfileImage()" alt="" /> } @else { {{ currentUserInitials() }} }
                <i class="material-symbols-outlined" aria-hidden="true">bookmark</i>
              </span>
              <span class="conversation-copy"><strong>Message yourself <em class="self-you-label">You</em></strong><small>{{ selfChatBusy() ? 'Opening your private chat…' : selfChatPreview() }}</small></span>
              <time>@if (selfChatGroup()?.lastActivityAtUtc) { {{ selfChatGroup()?.lastActivityAtUtc | date:'HH:mm' }} } @else { <span class="material-symbols-outlined self-chevron" aria-hidden="true">chevron_right</span> }</time>
            </button>
            @if (selfChatError()) { <p class="self-chat-error" role="alert">{{ selfChatError() }}</p> }
          }
          @for (group of filteredGroups(); track group.groupId) {
            <button type="button" class="conversation" [class.selected]="selectedGroup()?.groupId === group.groupId" [class.community-child]="!!group.parentOrganizationGroupId" [attr.aria-current]="selectedGroup()?.groupId === group.groupId ? 'true' : null" (click)="toggleGroupFromList(group)" (contextmenu)="openConversationContextMenu(group, $event)">
              <span class="conversation-avatar" [style.background]="group.groupPhotoDataUrl ? '#fff' : (group.color || '#d9e7f5')">
                @if (group.groupPhotoDataUrl) { <img [src]="group.groupPhotoDataUrl" [alt]="group.name" /> } @else { {{ initials(group.name) }} }
              </span>
              <span class="conversation-copy"><strong>{{ group.privacy === 'channel' ? '# ' : group.privacy === 'broadcast' ? '📣 ' : group.privacy === 'community' ? '◫ ' : group.privacy === 'direct' ? '↔ ' : '' }}{{ group.name }} @if (conversationPreferences()[group.groupId]?.businessLabel; as label) { <em class="business-label">{{ label }}</em> }</strong><small>{{ preview(group) }}</small></span>
              <time>{{ group.lastActivityAtUtc ? (group.lastActivityAtUtc | date:'HH:mm') : 'Today' }} @if (group.unreadCount) { <b class="unread-badge" [attr.aria-label]="group.unreadCount + ' unread messages'">{{ group.unreadCount > 99 ? '99+' : group.unreadCount }}</b> }</time>
            </button>
          } @empty { <p class="empty-list">No conversations yet.</p> }
        </div>
        }
      </aside>

      @if (globalSearchOpen()) {
        <div class="global-search-backdrop" (click)="closeGlobalSearch()">
          <section class="global-search-panel" role="dialog" aria-modal="true" aria-labelledby="global-search-title" (click)="$event.stopPropagation()">
            <header><h2 id="global-search-title">Search all messages</h2><button type="button" (click)="closeGlobalSearch()" aria-label="Close"><span class="material-symbols-outlined">close</span></button></header>
            <form (ngSubmit)="runGlobalSearch()">
              <input [(ngModel)]="globalSearchQuery" name="global-search-query" placeholder="Words or filename" autofocus />
              <select [(ngModel)]="globalSearchGroupId" name="global-search-group"><option [ngValue]="undefined">All conversations</option>@for (item of groups(); track item.groupId) { <option [ngValue]="item.groupId">{{ item.name }}</option> }</select>
              <input [(ngModel)]="globalSearchSenderId" name="global-search-sender" type="number" min="1" placeholder="Sender user ID" />
              <input [(ngModel)]="globalSearchFrom" name="global-search-from" type="date" aria-label="From date" />
              <input [(ngModel)]="globalSearchTo" name="global-search-to" type="date" aria-label="To date" />
              <select [(ngModel)]="globalSearchFileType" name="global-search-type"><option value="">Any content</option><option value="image">Images</option><option value="video">Videos</option><option value="audio">Voice and audio</option><option value="file">Files</option><option value="links">Links</option></select>
              <label><input [(ngModel)]="globalSearchLinks" name="global-search-links" type="checkbox" /> Links</label><label><input [(ngModel)]="globalSearchMentions" name="global-search-mentions" type="checkbox" /> Mentions</label><label><input [(ngModel)]="globalSearchReactions" name="global-search-reactions" type="checkbox" /> Reactions</label>
              <button type="submit">Search</button>
            </form>
            <p class="encrypted-search-note">Search covers readable messages and attachment details you are authorized to access.</p>
            <div class="global-search-results">
              @if (globalSearchLoading()) { <p role="status">Searching…</p> }
              @for (result of globalSearchResults(); track result.message.id) { <button type="button" (click)="openSearchResult(result)"><strong>{{ result.groupName }} · {{ result.message.senderName }}</strong><span>{{ result.message.attachmentName || result.message.body }}</span><time>{{ result.message.sentAtUtc | date:'medium' }}</time></button> }
              @if (!globalSearchLoading() && globalSearchRan() && !globalSearchResults().length) { <p>No matching messages found.</p> }
              @if (globalSearchHasMore()) { <button type="button" class="load-more-search" (click)="loadMoreGlobalSearch()">Load more</button> }
            </div>
          </section>
        </div>
      }

       @if (selectedGroup(); as group) {
         <main id="workspace-chat-main" class="chat-pane" [class.mobile-open]="mobileChatOpen()" tabindex="-1">
           <header class="chat-header">
             <button class="back-button" type="button" (click)="closeChat()" aria-label="Back to conversations"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
             <span class="group-avatar large" [style.background]="group.groupPhotoDataUrl ? '#fff' : (group.color || '#d9e7f5')">
               @if (isSelfChat() && userProfileImage()) { <img [src]="userProfileImage()" alt="" /> } @else if (group.groupPhotoDataUrl) { <img [src]="group.groupPhotoDataUrl" [alt]="group.name" /> } @else { {{ isSelfChat() ? currentUserInitials() : initials(group.name) }} }
             </span>
             <button class="chat-title" type="button" (click)="openDetails()" [attr.aria-label]="isSelfChat() ? 'Open self-chat info' : (isDirectChat() ? 'Open contact info' : 'Open group info')" aria-haspopup="dialog" [attr.aria-expanded]="detailsOpen()"><strong>{{ group.privacy === 'channel' ? '# ' : group.privacy === 'broadcast' ? '📣 ' : '' }}{{ directChatContact()?.displayName || group.name }}</strong><small>@if (isSelfChat()) { <span class="member-role">You</span><span class="secret-chat-status"><span class="material-symbols-outlined" aria-hidden="true">lock</span>Private personal conversation</span> } @else { @if (isDirectChat()) { <span class="member-role">Friend</span> }<span class="online-status">{{ onlineCount() || group.employeeCount || 0 }} Online</span><span class="secret-chat-status"><span class="material-symbols-outlined" aria-hidden="true">lock</span>{{ isDirectChat() ? 'Private' : 'Secret' }} chat</span> }</small></button>
              <div class="chat-actions">
                @if (!isSelfChat()) {
                  <button class="call-action audio-call-action" type="button" (click)="startCall('audio')" aria-label="Start audio call" title="Start audio call"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h4l2 5-3 2c1.5 3 3 4.5 6 6l2-3 4 2v4c0 1-1 2-2 2C10 20 4 14 4 5c0-1 1-2 2-2Z"/></svg><span class="call-action-label">Audio</span></button>
                  <button class="call-action video-call-action" type="button" (click)="startCall('video')" aria-label="Start video call" title="Start video call"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="1"/><path d="m16 10 5-3v10l-5-3"/></svg><span class="call-action-label">Video</span></button>
                }
               <button class="call-action search-action" type="button" (click)="toggleMessageSearch()" aria-label="Search messages"><span class="material-symbols-outlined" aria-hidden="true">search</span></button>
               <button class="menu-trigger" type="button" (click)="toggleMenu()" aria-label="Chat options" [attr.aria-expanded]="menuOpen()"><span class="material-symbols-outlined" aria-hidden="true">more_vert</span></button>
               @if (menuOpen()) {
                 <div class="chat-menu" [class.context-menu]="!!chatMenuPosition()" [style.left.px]="chatMenuPosition()?.left" [style.top.px]="chatMenuPosition()?.top" role="menu" [attr.aria-label]="isDirectChat() ? 'Individual chat options' : 'Group chat options'" (keydown)="handlePopupMenuKeydown($event)">
                   @for (item of chatMenuItems(); track item.label) {
                     @if (item.dividerBefore) { <div class="chat-menu-divider" role="separator"></div> }
                     <button type="button" role="menuitem" [class.danger]="item.danger" (click)="menuAction(item.label)"><span class="material-symbols-outlined" aria-hidden="true">{{ chatMenuIcon(item.label) }}</span><span class="chat-menu-label">{{ item.label }}</span>@if (item.submenu) { <span class="material-symbols-outlined chat-menu-chevron" aria-hidden="true">chevron_right</span> }</button>
                   }
                 </div>
               }
             </div>
          </header>
          @if (messageSearchOpen()) {
            <label class="message-search-bar">
              <span>&#128269;</span>
              <input [(ngModel)]="messageSearch" (ngModelChange)="searchMessages()" placeholder="Search in this conversation" />
              <button type="button" (click)="closeMessageSearch()" aria-label="Close message search"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
            </label>
          }
          @if (settingsDialog(); as dialog) {
            <div class="chat-settings-backdrop" (click)="closeSettingsDialog()"><section class="chat-settings-dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
              <header><div><span class="material-symbols-outlined" aria-hidden="true">{{ dialog === 'conversation' ? 'settings' : dialog === 'notifications' ? 'notifications' : dialog === 'retention' ? 'schedule' : dialog === 'privacy' ? 'shield' : dialog === 'clear' ? 'delete_sweep' : dialog === 'delete' ? 'delete_forever' : 'logout' }}</span><h2>{{ settingsDialogTitle(dialog) }}</h2></div><button type="button" (click)="closeSettingsDialog()" aria-label="Close"><span class="material-symbols-outlined" aria-hidden="true">close</span></button></header>
              @if (dialog === 'conversation') { <div class="dialog-form conversation-settings"><p>Manage this {{ isDirectChat() ? 'private chat' : 'group conversation' }}.</p><button type="button" (click)="openSettingsDialog('notifications')"><span class="material-symbols-outlined" aria-hidden="true">notifications</span>Notification settings</button><button type="button" (click)="openSettingsDialog('retention')"><span class="material-symbols-outlined" aria-hidden="true">timer</span>Disappearing messages</button><button type="button" (click)="openSettingsDialog('privacy')"><span class="material-symbols-outlined" aria-hidden="true">shield</span>Advanced chat privacy</button></div> }
              @if (dialog === 'notifications') { <div class="dialog-form"><label>Notify me about<select [(ngModel)]="notificationLevelDraft"><option value="all">All messages</option><option value="priority">Priority messages only</option><option value="none">No notifications</option></select></label><label>Notification sound<select [(ngModel)]="notificationSoundDraft"><option value="default">Default</option><option value="soft">Soft</option><option value="chime">Chime</option><option value="none">Silent</option></select></label><label class="dialog-check"><input type="checkbox" [(ngModel)]="notificationPreviewDraft" /> Show message text in notification previews</label></div> }
              @if (dialog === 'retention') { <div class="dialog-form"><p>Choose how long messages stay visible in this conversation.</p><label>Message retention<select [(ngModel)]="retentionHoursDraft"><option [ngValue]="0">Off</option><option [ngValue]="24">24 hours</option><option [ngValue]="168">7 days</option><option [ngValue]="2160">90 days</option></select></label></div> }
              @if (dialog === 'privacy') { <div class="dialog-form"><p>{{ isDirectChat() ? 'Manage this private conversation without exposing either person’s history.' : 'Members and permissions are managed from Group info. Export and media-sharing policies follow your organization’s controls.' }}</p><div class="dialog-info"><span class="material-symbols-outlined" aria-hidden="true">verified_user</span><span>{{ isDirectChat() ? 'You can block the contact or report an unsafe message from the message menu.' : (selectedGroup()?.canManageMembers ? 'You can manage this group’s members and permissions.' : 'Only a group administrator can change privacy controls.') }}</span></div></div> }
              @if (dialog === 'clear') { <div class="dialog-form"><p>{{ isSelfChat() ? 'This clears the messages from your personal conversation. The Message yourself shortcut will remain available.' : 'This removes the conversation from your account. Other members will keep their messages.' }}</p></div> }
              @if (dialog === 'exit') { <div class="dialog-form"><p>Leave <strong>{{ selectedGroup()?.name }}</strong>? You can rejoin only if an administrator invites you again.</p></div> }
              @if (dialog === 'delete') { <div class="dialog-form"><p>Delete <strong>{{ selectedGroup()?.name }}</strong> for every member? This cannot be undone.</p></div> }
              <footer><button type="button" class="secondary" (click)="closeSettingsDialog()">{{ dialog === 'conversation' ? 'Close' : 'Cancel' }}</button>@if (dialog === 'notifications') { <button type="button" (click)="saveNotificationPreferences()">Save preferences</button> } @else if (dialog === 'retention') { <button type="button" (click)="saveRetentionPreference()">Save retention</button> } @else if (dialog === 'privacy') { <button type="button" (click)="openPrivacyDetails()">Open {{ isDirectChat() ? 'contact info' : 'group info' }}</button> } @else if (dialog === 'clear') { <button type="button" class="danger" (click)="confirmClearChat()">Clear chat</button> } @else if (dialog === 'delete') { <button type="button" class="danger" (click)="confirmDeleteGroup()">Delete group</button> } @else if (dialog === 'exit') { <button type="button" class="danger" (click)="confirmLeaveGroup()">Leave group</button> }</footer>
            </section></div>
          }
          @if (scheduledCallOpen()) { <div class="schedule-call-backdrop" (click)="scheduledCallOpen.set(false)"><section class="schedule-call-dialog" role="dialog" aria-modal="true" aria-labelledby="schedule-call-title" (click)="$event.stopPropagation()"><header><strong id="schedule-call-title">Schedule a call</strong><button type="button" (click)="scheduledCallOpen.set(false)" aria-label="Close">×</button></header><label>Call title<input [(ngModel)]="scheduledCallTitle" name="scheduled-call-title" maxlength="120" placeholder="Team check-in" /></label><label>Date and time<input [(ngModel)]="scheduledCallDateTime" name="scheduled-call-datetime" type="datetime-local" /></label><div class="schedule-call-options"><label><input [(ngModel)]="scheduledCallType" name="scheduled-call-type" type="radio" value="audio" /> Audio</label><label><input [(ngModel)]="scheduledCallType" name="scheduled-call-type" type="radio" value="video" /> Video</label><label>Duration<select [(ngModel)]="scheduledCallDuration" name="scheduled-call-duration"><option [ngValue]="15">15 min</option><option [ngValue]="30">30 min</option><option [ngValue]="60">1 hour</option></select></label></div><footer><button type="button" (click)="scheduledCallOpen.set(false)">Cancel</button><button type="button" class="primary" (click)="createScheduledCall()">Schedule call</button></footer></section></div> }
          <div class="message-scroll" role="log" aria-live="polite" aria-relevant="additions text" (scroll)="handleMessageScroll($event)" (click)="handleMessageLogClick($event)" (contextmenu)="openChatContextMenu($event)">
            @if (latestPinnedMessage(); as pinned) {
              <div class="pinned-message-bar" role="region" aria-label="Pinned message">
                <span class="material-symbols-outlined" aria-hidden="true">push_pin</span>
                <button type="button" class="pinned-message-copy" (click)="goToPinnedMessage(pinned)"><strong>{{ pinned.senderName }}</strong><small>{{ pinnedMessagePreview(pinned) }}</small></button>
                <button type="button" class="pinned-message-trigger" (click)="togglePinnedMessageMenu($event)" aria-label="Pinned message options" [attr.aria-expanded]="pinnedMessageMenuOpen()"><span class="material-symbols-outlined" aria-hidden="true">keyboard_arrow_down</span></button>
                @if (pinnedMessageMenuOpen()) {
                  <div class="pinned-message-menu" role="menu" (click)="$event.stopPropagation()" (keydown)="handlePopupMenuKeydown($event)">
                    <button type="button" role="menuitem" (click)="unpinFromBanner(pinned)"><span class="material-symbols-outlined" aria-hidden="true">keep_off</span>Unpin</button>
                    <button type="button" role="menuitem" (click)="goToPinnedMessage(pinned)"><span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>Go to message</button>
                  </div>
                }
              </div>
            }
            @if (loadingOlderMessages()) { <div class="history-status" role="status">Loading older messages…</div> }
            @else if (!hasOlderMessages() && messages().length) { <div class="history-status">Beginning of conversation</div> }
            <span class="today-pill">TODAY</span>
            @if (pendingMeetingInvite(); as invite) { <div class="meeting-invite-banner" role="status"><span><strong>{{ invite.meetingMode === 'webinar' ? 'Webinar' : 'Meeting' }} invitation</strong>Join this {{ invite.callType }} {{ invite.meetingMode }} using code {{ invite.code }}.</span><button type="button" (click)="joinPendingMeeting()">Join</button><button type="button" class="dismiss" (click)="pendingMeetingInvite.set(null)" aria-label="Dismiss invitation"><span class="material-symbols-outlined" aria-hidden="true">close</span></button></div> }
            @if (chatView() !== 'all') { <div class="chat-view-banner"><span>Showing {{ chatView() }} messages</span><button type="button" (click)="chatView.set('all')">Show all</button></div> }
            @if (chatView() === 'media') { <nav class="media-filter-tabs" aria-label="Media filter"><button type="button" [class.active]="mediaFilter() === 'all'" (click)="mediaFilter.set('all')">All</button><button type="button" [class.active]="mediaFilter() === 'image'" (click)="mediaFilter.set('image')">Photos</button><button type="button" [class.active]="mediaFilter() === 'video'" (click)="mediaFilter.set('video')">Videos</button><button type="button" [class.active]="mediaFilter() === 'audio'" (click)="mediaFilter.set('audio')">Audio</button><button type="button" [class.active]="mediaFilter() === 'file'" (click)="mediaFilter.set('file')">Files</button><button type="button" [class.active]="mediaFilter() === 'fun'" (click)="mediaFilter.set('fun')">GIFs & stickers</button></nav> }
            @for (message of visibleMessages(); track message.id) {
              @if (firstUnreadMessageId() === message.id) { <div class="unread-divider" role="status">Unread messages</div> }
              @if (message.messageType === 'system') {
                <app-workspace-chat-system-message [message]="message" />
              } @else {
              <article class="message-row" tabindex="-1" [attr.data-message-id]="message.id" [class.mine]="message.isMine" [class.action-open]="selectedMessageId() === message.id" (contextmenu)="openMessageContextMenu(message.id, $event)">
                @if (!message.isMine) { <span class="message-avatar">{{ message.senderInitials || initials(message.senderName) }}</span> }
                <div class="message-content">
                  <div class="message-meta">
                    @if (!message.isMine) { <strong class="sender">{{ message.senderName }}</strong> }
                    <time>{{ message.isStarred ? '★ ' : '' }}{{ message.sentAtUtc | date:'hh:mm a' }}</time>
                    @if (message.isMine) { <strong class="self-label">You</strong> }
                  </div>
                  <div class="message-payload" [attr.data-message-type]="message.messageType">
                  @if (message.isPinned) { <span class="pinned-label"><span class="material-symbols-outlined" aria-hidden="true">push_pin</span> Pinned</span> }
                  @if (message.scheduledForUtc && !message.deliveredAtUtc) { <span class="scheduled-label"><span class="material-symbols-outlined" aria-hidden="true">schedule</span> Scheduled for {{ message.scheduledForUtc | date:'medium' }}</span> }
                  @if (message.isSilent) { <span class="silent-label">Silent</span> }
                  @if (message.isEndToEndEncrypted) { <span class="encrypted-label" title="End-to-end encrypted"><span class="material-symbols-outlined" aria-hidden="true">lock</span> End-to-end encrypted</span> }
                   @if (message.replyToMessageId && message.replyPreview) {
                    <button type="button" class="reply-quote" (click)="jumpToMessage(message.replyToMessageId!)"><strong>{{ message.replySenderName }}</strong><span>{{ message.replyPreview }}</span></button>
                  }
                  @if (message.messageType === 'call') {
                    <div class="call-card" [class.ended]="scheduledCallState(message) === 'expired' || (!isScheduledCall(message) && !canJoinCall(message))"><span class="call-icon"><span class="material-symbols-outlined" aria-hidden="true">{{ message.callType === 'video' ? 'videocam' : 'call' }}</span></span><span><b>{{ message.decryptedBody || message.body }}</b><small>@if (isScheduledCall(message)) { {{ scheduledCallStatusLabel(message) }} } @else { {{ canJoinCall(message) ? 'Started by ' + message.senderName : 'Call ended' }} }</small></span>@if (isScheduledCall(message) && scheduledCallState(message) === 'active') { <button type="button" (click)="joinScheduledCall(message)">Join</button> } @else if (isScheduledCall(message) && scheduledCallState(message) === 'upcoming') { <span class="call-ended-label"><span class="material-symbols-outlined" aria-hidden="true">schedule</span> Scheduled</span> } @else if (!isScheduledCall(message) && canJoinCall(message)) { <button type="button" (click)="joinCall(message.callType || 'audio', message.callStatus)">Join</button> } @else { <span class="call-ended-label"><span class="material-symbols-outlined" aria-hidden="true">{{ isScheduledCall(message) ? 'event_busy' : 'call_end' }}</span>{{ isScheduledCall(message) ? 'Meeting expired' : 'Ended' }}</span> }</div>
                  } @else if ((message.messageType === 'audio' || message.messageType === 'voice' || message.messageType === 'video') && message.attachmentUrl) {
                    @if (mediaUrls()[message.id]; as mediaUrl) {
                      @if (message.messageType === 'audio' || message.messageType === 'voice') {
                        <div class="audio-message-card">
                          <audio #audioPlayer [src]="mediaUrl" preload="metadata" (play)="playingMediaId.set(message.id)" (pause)="mediaPaused(message.id)" (ended)="mediaEnded(message.id)" (timeupdate)="updateMediaProgress(message.id, audioPlayer)"></audio>
                          <button type="button" class="media-play-button audio-play-button" (click)="toggleMediaPlayback(message.id, audioPlayer)" [attr.aria-label]="playingMediaId() === message.id ? 'Pause audio message' : 'Play audio message'">
                            <span class="material-symbols-outlined" aria-hidden="true">{{ playingMediaId() === message.id ? 'pause' : 'play_arrow' }}</span>
                          </button>
                          <span class="audio-waveform" aria-hidden="true">
                            @for (bar of audioWaveformBars; track $index) { <i [style.height.px]="bar" [class.played]="$index / audioWaveformBars.length <= mediaProgress(message.id)"></i> }
                          </span>
                          <span class="media-duration">{{ formatMediaDuration(message.attachmentDurationSeconds || audioPlayer.duration) }}</span>
                        </div>
                      } @else {
                        <div class="video-message-card" role="button" tabindex="0" aria-label="Open video message" (click)="openVideoPreview(message)" (keydown.enter)="openVideoPreview(message)" (keydown.space)="openVideoPreview(message); $event.preventDefault()">
                          <video class="message-video" [src]="mediaUrl" preload="metadata" muted playsinline></video>
                          <span class="media-play-button video-play-button" aria-hidden="true">
                            <span class="material-symbols-outlined">play_arrow</span>
                          </span>
                          @if ((message.decryptedBody || message.body) && (message.decryptedBody || message.body) !== message.attachmentName) { <p class="media-caption">{{ message.decryptedBody || message.body }}</p> }
                        </div>
                      }
                     } @else { <button type="button" class="attachment-card media-load-card" (click)="prepareMedia(message)"><span class="material-symbols-outlined">{{ message.messageType === 'video' ? 'play_circle' : 'graphic_eq' }}</span><strong>{{ message.attachmentName || message.body }}</strong><small>Tap to load {{ message.messageType === 'video' ? 'video' : 'audio' }}</small></button> }
                  } @else if (message.messageType === 'poll' && message.poll) {
                    <section class="poll-card"><strong>{{ message.poll.question }}</strong><small>{{ message.poll.allowsMultiple ? 'Choose one or more' : 'Choose one' }}</small>@for (option of message.poll.options; track option.id) { <button type="button" [class.voted]="option.votedByMe" (click)="votePoll(option.id)"><span>{{ option.text }}</span><b>{{ option.voteCount }}</b></button> }</section>
                  } @else if (message.messageType === 'task' && message.task) {
                    <section class="task-card" [class.completed]="message.task.status === 'completed'"><div><strong>{{ message.task.title }}</strong>@if (message.task.description) { <p>{{ message.task.description }}</p> }@if (message.task.dueAtUtc) { <small>Due {{ message.task.dueAtUtc | date:'medium' }}</small> }</div><button type="button" (click)="toggleTask(message.task.id)">{{ message.task.status === 'completed' ? 'Reopen' : 'Complete' }}</button></section>
                  } @else if (message.messageType === 'location' && (message.decryptedAttachmentUrl || message.attachmentUrl)) {
                    <a class="location-card" [href]="message.decryptedAttachmentUrl || message.attachmentUrl" target="_blank" rel="noopener"><span>&#128205;</span><strong>Shared location</strong><small>{{ message.decryptedBody || message.body }}</small></a>
                  } @else if (message.messageType === 'contact') {
                    <div class="contact-card"><span>&#128100;</span><strong>Shared contact</strong><small>{{ message.decryptedBody || message.body }}</small></div>
                  } @else if ((message.messageType === 'cloud' || message.messageType === 'app') && (message.decryptedAttachmentUrl || message.attachmentUrl)) {
                    <a class="integration-card" [href]="message.decryptedAttachmentUrl || message.attachmentUrl" target="_blank" rel="noopener noreferrer"><span>{{ message.messageType === 'cloud' ? '&#9729;' : '&#129513;' }}</span><div><strong>{{ message.decryptedBody || message.body }}</strong><small>{{ integrationHost(message.decryptedAttachmentUrl || message.attachmentUrl || '') }}</small></div><b>Open &#8599;</b></a>
                  } @else if ((message.messageType === 'product' || message.messageType === 'order' || message.messageType === 'payment') && (message.decryptedAttachmentUrl || message.attachmentUrl)) {
                    <a class="integration-card business-card" [href]="message.decryptedAttachmentUrl || message.attachmentUrl"><span>{{ message.messageType === 'product' ? '&#128722;' : message.messageType === 'order' ? '&#128230;' : '&#128179;' }}</span><div><strong>{{ message.decryptedBody || message.body }}</strong><small>{{ message.messageType === 'product' ? 'Product catalog' : message.messageType === 'order' ? 'Order management' : 'Secure payment' }}</small></div><b>Open &#8594;</b></a>
                  } @else if (message.messageType === 'business') {
                    <div class="business-message"><span>&#128188;</span><p><strong>{{ message.callStatus === 'away' ? 'Away message' : message.callStatus === 'greeting' ? 'Greeting' : 'Business profile' }}</strong>{{ message.decryptedBody || message.body }}</p></div>
                  } @else if ((message.messageType === 'gif' || message.messageType === 'sticker' || message.messageType === 'emoji') && message.attachmentUrl) {
                    @if (mediaUrls()[message.id]; as mediaUrl) {
                      <button type="button" class="rich-media-button" [class.sticker-media]="message.messageType === 'sticker'" [class.custom-emoji-media]="message.messageType === 'emoji'" (click)="previewAttachment(message)"><img [src]="mediaUrl" [alt]="message.decryptedBody || message.body" /></button>
                     } @else { <button type="button" class="attachment-card" (click)="prepareMedia(message)"><span>{{ message.messageType === 'gif' ? 'GIF' : (message.messageType === 'emoji' ? 'EMOJI' : 'STICKER') }}</span><strong>{{ message.attachmentName || message.body }}</strong><small>Tap to load</small></button> }
                  } @else if (message.messageType === 'image' && message.attachmentUrl) {
                    @if (mediaUrls()[message.id]; as mediaUrl) {
                      <button type="button" class="inline-image-card" (click)="previewAttachment(message)" aria-label="Open image preview">
                        <img [src]="mediaUrl" [alt]="message.decryptedBody || message.body || message.attachmentName || 'Shared image'" />
                        @if ((message.decryptedBody || message.body) && (message.decryptedBody || message.body) !== message.attachmentName) { <span class="media-caption">{{ message.decryptedBody || message.body }}</span> }
                      </button>
                    } @else {
                      <button type="button" class="attachment-card media-load-card" (click)="prepareMedia(message)"><span class="material-symbols-outlined">image</span><strong>{{ message.attachmentName || message.body }}</strong><small>Tap to load image</small></button>
                    }
                  } @else if (message.messageType === 'file' && message.attachmentUrl) {
                    <button type="button" class="attachment-card" (click)="previewAttachment(message)">
                      <span>FILE</span><strong>{{ message.attachmentName || message.body }}</strong>
                      <small>@if (message.albumId) { Album · }@if (message.fileVersion > 1) { Version {{ message.fileVersion }} · }{{ (message.decryptedBody || message.body) !== message.attachmentName ? (message.decryptedBody || message.body) : 'Preview' }}</small>
                    </button>
                  } @else { <p class="bubble" [class.tombstone]="message.isTombstoned" [innerHTML]="formatMessage(message.isTombstoned ? 'This message was deleted' : (message.decryptedBody || message.body))"></p> }
                  @if (message.messageType === 'text') { @if (linkPreview(message.decryptedBody || message.body); as preview) { <a class="link-preview" [href]="preview.url" target="_blank" rel="noopener noreferrer"><span>&#128279; {{ preview.host }}</span><strong>{{ preview.title }}</strong><small>{{ preview.url }}</small></a> } }
                    <time class="message-time-mobile">{{ message.sentAtUtc | date:'hh:mm a' }} <span>{{ message.isMine ? '✓✓' : '' }}</span></time>
                  </div>
                  @if (message.reactions.length) {
                    <div class="reaction-list">
                      @for (reaction of message.reactions; track reaction.emoji) {
                        <button type="button" [class.mine]="reaction.mine" (click)="openReactionDetails(message, reaction.emoji, $event)" [attr.aria-label]="'View ' + reaction.emoji + ' reactions: ' + reaction.count">{{ reaction.emoji }} {{ reaction.count }}</button>
                      }
                    </div>
                  }
                  @if (message.messageType !== 'call') { <button class="message-menu-trigger" type="button" (click)="toggleMessageActions(message.id, $event)" aria-label="Message actions"><span class="material-symbols-outlined" aria-hidden="true">keyboard_arrow_down</span></button> }
                  @if (selectedMessageId() === message.id) {
                    <app-workspace-chat-message-menu [message]="message" [position]="messageMenuPosition()" (info)="showMessageInfo(message)" (reply)="replyTo(message)" (copy)="copyMessage(message)" (forward)="forwardMessage(message)" (react)="reactTo(message, $event)" (moreReactions)="openMessageReactionPicker(message)" (pin)="togglePin(message)" (star)="toggleStar(message)" (save)="toggleSave(message)" (edit)="editMessage(message)" (deleteForMe)="deleteMessageForMe(message)" (deleteForEveryone)="deleteMessage(message)" />
                  }
                </div>
              </article>
              }
            } @empty {
              @if (isDirectChat()) {
                <section class="friendship-start" role="status">
                  <span class="material-symbols-outlined" aria-hidden="true">handshake</span>
                  <h2>You and {{ group.name }} are now friends</h2>
                  <p>Your friend request was accepted. Let&rsquo;s start chatting.</p>
                  <button type="button" (click)="focusComposer()">Send your first message</button>
                </section>
              } @else { <div class="empty-chat">No messages yet. Start the conversation.</div> }
            }
          </div>
          @if (!canPostToSelectedGroup()) { <div class="read-only-channel">{{ group.privacy === 'channel' || group.privacy === 'broadcast' ? 'Only administrators can publish in this ' + group.privacy + '.' : 'Only group admins can send messages. An admin can change this in Group info.' }}</div> }
          <form class="composer" (ngSubmit)="send()" [hidden]="!canPostToSelectedGroup()" (dragover)="allowFileDrop($event)" (drop)="handleFileDrop($event)">
            <div class="composer-card">
              @if (replyingTo()) {
                <div class="composer-reply"><span><strong>Replying to {{ replyingTo()!.senderName }}</strong>{{ replyingTo()!.body }}</span><button type="button" (click)="cancelReply()" aria-label="Cancel reply"><span class="material-symbols-outlined" aria-hidden="true">close</span></button></div>
              }
              <div class="composer-row">
                <div class="input-wrap">
                  <div #composerEditor class="composer-editor" data-composer-editor contenteditable="true" role="textbox" aria-multiline="true" aria-label="Message (up to 65,536 characters)" aria-describedby="composer-character-count" data-placeholder="Type a message..." (input)="syncDraftFromComposer($event)" (paste)="handleComposerPaste($event)" (keydown)="handleComposerKeydown($event)" (keyup)="syncToolbarState()" (mouseup)="syncToolbarState()"></div>
                  <small id="composer-character-count" class="composer-character-count" [class.near-limit]="messageCharacterCount() >= activeMessageLimit() * 0.9" [class.at-limit]="messageCharacterCount() >= activeMessageLimit()">{{ messageCharacterCount() }}/{{ activeMessageLimit() }}</small>
                  <div class="input-tools" aria-label="Message tools">
                    <button type="button" class="composer-icon composer-plus-button" (click)="toggleComposerTools()" [attr.aria-expanded]="composerToolsOpen()" aria-controls="composer-plus-menu" aria-label="More message options" title="More message options"><span class="material-symbols-outlined" aria-hidden="true">add</span></button>
                    <button type="button" class="composer-toolbar-action format-button text-tools-button" [class.active]="composerFormatOpen()" [attr.aria-expanded]="composerFormatOpen()" aria-controls="composer-format-menu" (mousedown)="$event.preventDefault()" (click)="toggleComposerFormatTools()" aria-label="Text formatting" title="Text formatting"><span class="text-format-glyph" aria-hidden="true">T</span></button>
                    <button type="button" class="composer-toolbar-action mention-toolbar-button" [class.active]="mentionPickerOpen()" (click)="mentionMember()" [attr.aria-expanded]="mentionPickerOpen()" aria-controls="mention-member-picker" aria-label="Mention a group member" title="Mention"><span class="material-symbols-outlined" aria-hidden="true">alternate_email</span></button>
                    @if (!isSelfChat()) { <button type="button" class="composer-toolbar-action schedule-call-button" (click)="openScheduledCallFromMenu()" aria-haspopup="dialog" aria-label="Schedule a call" title="Schedule call"><span class="material-symbols-outlined" aria-hidden="true">calendar_clock</span></button> }
                    <button type="button" class="composer-toolbar-action composer-emoji-button" [class.active]="mediaPickerOpen()" (click)="toggleMediaPicker()" [attr.aria-expanded]="mediaPickerOpen()" aria-label="Open emoji, GIF and sticker picker" title="Emoji, GIF and stickers"><svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14.5c1 1.3 2.4 2 4 2s3-.7 4-2M9 9h.01M15 9h.01"/></svg></button>
                    <button type="button" class="composer-toolbar-action voice-note-button" (click)="toggleVoiceRecording()" aria-label="Record voice note" title="Record voice note"><svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M8 21h8"/></svg></button>
                  </div>
                  @if (mentionPickerOpen()) {
                    <section id="mention-member-picker" class="mention-picker" role="listbox" aria-label="Mention a group member" [attr.aria-activedescendant]="mentionCandidates()[mentionActiveIndex()] ? 'mention-member-' + mentionCandidates()[mentionActiveIndex()].empId : null">
                      <input [(ngModel)]="mentionSearch" (ngModelChange)="resetMentionSelection()" (keydown)="handleMentionPickerKeydown($event)" name="mention-search" placeholder="Search members" aria-label="Search group members" autocomplete="off" />
                      <div class="mention-options">
                        @for (member of mentionCandidates(); track member.empId) {
                          <button [id]="'mention-member-' + member.empId" type="button" role="option" [attr.aria-selected]="$index === mentionActiveIndex()" [class.active]="$index === mentionActiveIndex()" (mousedown)="$event.preventDefault()" (click)="selectMention(member)"><span>{{ employeeInitials(member) }}</span><strong>{{ employeeName(member) }}</strong><small>{{ member.primaryEmail }}</small></button>
                        } @empty { <p>No group members found.</p> }
                      </div>
                    </section>
                  }
                  <button type="button" class="mobile-attachment" (click)="fileInput.click()" aria-label="Attach file"><svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m21.4 11.6-8.9 8.9a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.4-8.4"/></svg></button>
                </div>
                <button class="send-button" type="submit" [disabled]="!draft.trim() || sendingMessage()" [attr.aria-busy]="sendingMessage()" [attr.aria-label]="sendingMessage() ? 'Sending message' : 'Send message'"><svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 18-8-8 18-2.5-7.5L3 11Z"/><path d="m10.5 13.5 4-4"/></svg></button>
              </div>
              @if (composerSendError()) { <div class="composer-send-error" role="alert"><span>{{ composerSendError() }}</span><button type="button" (click)="retryComposerSend()">Retry</button><button type="button" class="dismiss" (click)="composerSendError.set('')" aria-label="Dismiss send error"><span class="material-symbols-outlined" aria-hidden="true">close</span></button></div> }
              <small class="composer-encryption-state"><span class="material-symbols-outlined" aria-hidden="true">{{ endToEndEncryptionEnabled() ? 'lock' : 'lock_open' }}</span>{{ endToEndEncryptionEnabled() ? 'New chat content is end-to-end encrypted' : 'End-to-end encryption is off for new chat content' }}</small>
            </div>
            <small class="composer-encryption-state mobile-encryption-state"><span class="material-symbols-outlined" aria-hidden="true">{{ endToEndEncryptionEnabled() ? 'lock' : 'lock_open' }}</span>{{ endToEndEncryptionEnabled() ? 'End-to-end encrypted' : 'Encryption off' }}</small>
            @if (composerToolsOpen()) { <div id="composer-plus-menu" class="composer-tools-popover whatsapp-attach-menu" role="menu" aria-label="More message options"><button type="button" role="menuitem" (click)="openMentionPickerFromMenu($event)"><span class="attach-icon mention material-symbols-outlined">alternate_email</span>Mention</button>@if (!isSelfChat()) { <button type="button" role="menuitem" (click)="openScheduledCallFromMenu()"><span class="attach-icon event material-symbols-outlined">calendar_month</span>Schedule call</button><button type="button" role="menuitem" (click)="sendCallLinkFromMenu()"><span class="attach-icon call-link material-symbols-outlined">link</span>Send call link</button> }<button type="button" role="menuitem" [disabled]="!canSendMedia()" (click)="openFilePickerFromMenu(fileInput)"><span class="attach-icon document material-symbols-outlined">description</span>Document</button><button type="button" role="menuitem" [disabled]="!canSendMedia()" (click)="openFilePickerFromMenu(mediaInput)"><span class="attach-icon photo material-symbols-outlined">image</span>Photos &amp; videos</button><button type="button" role="menuitem" [disabled]="!canSendMedia()" (click)="openFilePickerFromMenu(cameraInput)"><span class="attach-icon camera material-symbols-outlined">photo_camera</span>Camera</button><button type="button" role="menuitem" [disabled]="!canSendMedia()" (click)="openFilePickerFromMenu(audioInput)"><span class="attach-icon audio material-symbols-outlined">headphones</span>Audio</button><button type="button" role="menuitem" (click)="shareContactFromMenu()"><span class="attach-icon contact material-symbols-outlined">person</span>Contact</button><button type="button" role="menuitem" [disabled]="!canCreatePolls()" (click)="createPollFromMenu()"><span class="attach-icon poll material-symbols-outlined">format_list_bulleted</span>Poll</button><button type="button" role="menuitem" [disabled]="!canSendMedia()" (click)="openFilePickerFromMenu(stickerInput)"><span class="attach-icon sticker material-symbols-outlined">add</span>New sticker</button></div> }
            @if (composerFormatOpen()) { <div id="composer-format-menu" class="composer-tools-popover composer-format-popover" role="menu" aria-label="Text formatting"><button type="button" role="menuitem" [class.format-active]="isTextFormatActive('bold')" (mousedown)="$event.preventDefault()" (click)="toggleBold()"><b>B</b> Bold</button><button type="button" role="menuitem" [class.format-active]="isTextFormatActive('italic')" (mousedown)="$event.preventDefault()" (click)="insertFormatted('italic')"><i>I</i> Italics</button><button type="button" role="menuitem" [class.format-active]="isTextFormatActive('strike')" (mousedown)="$event.preventDefault()" (click)="insertFormatted('strike')"><s>S</s> Strikeout</button></div> }
            @if (mediaPickerOpen()) { <section class="media-picker" aria-label="Emoji, GIF and sticker picker"><button type="button" class="picker-close floating" (click)="mediaPickerOpen.set(false)" aria-label="Close picker">×</button>@if (mediaPickerTab() === 'emoji') { <div class="full-emoji-picker-host" role="group" aria-label="All emoji">@if (!fullEmojiPickerReady()) { <p class="emoji-loading">Loading the complete emoji library…</p> }</div> } @else { <header class="rich-media-header"><strong>{{ mediaPickerTab() === 'gif' ? 'GIFs' : 'Stickers' }}</strong></header><label><span class="material-symbols-outlined" aria-hidden="true">search</span><input [(ngModel)]="mediaPickerSearch" name="media-picker-search" [placeholder]="mediaPickerTab() === 'gif' ? 'Search GIFs' : 'Search stickers'" /></label><div class="media-library"><button type="button" class="library-tile" (click)="findRichMedia(mediaPickerTab())"><b>{{ mediaPickerTab() === 'gif' ? 'GIF' : '✦' }}</b><span>Browse chat library</span></button><button type="button" class="library-tile" (click)="mediaPickerTab() === 'gif' ? gifInput.click() : stickerInput.click()"><b>＋</b><span>Upload {{ mediaPickerTab() === 'gif' ? 'GIF' : 'sticker' }}</span></button></div> }<footer><button type="button" [class.active]="mediaPickerTab() === 'emoji'" (click)="selectMediaPickerTab('emoji')">☺</button><button type="button" [class.active]="mediaPickerTab() === 'gif'" (click)="selectMediaPickerTab('gif')">GIF</button><button type="button" [class.active]="mediaPickerTab() === 'sticker'" (click)="selectMediaPickerTab('sticker')">◔</button></footer></section> }
            <input #fileInput class="file-input" type="file" multiple (change)="shareFile($event)" />
            <input #mediaInput class="file-input" type="file" accept="image/*,video/*" multiple (change)="shareFile($event)" />
            <input #audioInput class="file-input" type="file" accept="audio/*" multiple (change)="shareFile($event)" />
            <input #cameraInput class="file-input" type="file" accept="image/*" capture="environment" (change)="shareFile($event)" />
            <input #editImageInput class="file-input" type="file" accept="image/*" (change)="editPhoto($event)" />
            <input #editVideoInput class="file-input" type="file" accept="video/mp4,video/webm,.mp4,.webm" (change)="trimVideo($event)" />
            <input #gifInput class="file-input" type="file" accept="image/gif,.gif" (change)="shareRichMedia($event, 'gif')" />
            <input #stickerInput class="file-input" type="file" accept="image/png,image/webp,image/gif,.png,.webp,.gif" (change)="shareRichMedia($event, 'sticker')" />
            <input #customEmojiInput class="file-input" type="file" accept="image/png,image/webp,image/gif,.png,.webp,.gif" (change)="shareRichMedia($event, 'emoji')" />
           </form>
           @if (!networkOnline() || offlineQueuedCount()) { <div class="outbox-status" role="status"><span>{{ networkOnline() ? 'Outbox' : 'Offline' }}</span><small>{{ offlineQueuedCount() }} item(s) queued on this device</small>@if (networkOnline()) { <button type="button" (click)="flushOfflineOutbox()">Retry all</button> }@for (item of offlineAttachments(); track item.id) { @if (item.groupId === group.groupId) { <article class="outbox-upload"><strong>{{ item.name }}</strong><progress [value]="item.progress" max="100"></progress><small>{{ item.status }} · {{ item.progress }}%</small>@if (item.status === 'uploading') { <button type="button" (click)="pauseOfflineAttachment(item.id)">Pause</button> } @else { <button type="button" (click)="retryOfflineAttachment(item.id)">Retry</button> }<button type="button" (click)="cancelOfflineAttachment(item.id)">Cancel</button></article> } }</div> }
           @if (recordingVoice()) { <button type="button" class="recording-indicator" (click)="toggleVoiceRecording()"><span></span> Recording voice note · tap to stop</button> }
           @if (typingNames().length) { <div class="typing-indicator" role="status" aria-live="polite">{{ typingNames().join(', ') }} {{ typingNames().length === 1 ? 'is' : 'are' }} typing...</div> }
           @if (callOpen()) {
             <div class="call-overlay" role="dialog" aria-modal="true" aria-label="Group call">
               <section class="call-stage" [class.chat-open]="inCallChatOpen()">
                 @if (inCallChatOpen()) { <aside class="in-call-chat" aria-label="In-call chat">
                   <header><strong><span class="material-symbols-outlined" aria-hidden="true">{{ endToEndEncryptionEnabled() ? 'lock' : 'chat' }}</span> In-call Chat</strong><button type="button" (click)="inCallChatOpen.set(false)" aria-label="Close in-call chat"><span class="material-symbols-outlined" aria-hidden="true">close</span></button></header>
                   <div class="in-call-chat-messages">
                     @for (message of inCallMessages(); track message.sentAtUtc + message.senderUserId + message.body) {
                       <article [class.mine]="message.isMine"><strong>{{ message.senderName }}</strong><time>{{ message.sentAtUtc | date:'shortTime' }}</time><p>{{ message.body }}</p></article>
                     } @empty { <p class="in-call-chat-empty">No messages yet. Start the conversation.</p> }
                   </div>
                   <form (ngSubmit)="sendInCallMessage()"><textarea name="in-call-draft" [(ngModel)]="inCallDraft" maxlength="1000" placeholder="Message everyone in this call" aria-label="In-call message"></textarea><button type="submit" [disabled]="!inCallDraft.trim()" aria-label="Send in-call message"><span class="material-symbols-outlined" aria-hidden="true">send</span></button><div><button type="button" (click)="appendInCallEmoji()" aria-label="Add emoji"><span class="material-symbols-outlined" aria-hidden="true">mood</span></button></div></form>
                 </aside> }
                 <header><strong>{{ webinarMode() ? 'Webinar' : (callType() === 'video' ? 'Video' : 'Audio') + ' call' }} · {{ activeCallName() || group.name }} @if (currentBreakoutRoom() !== 'main') { · {{ currentBreakoutRoom() }} }</strong><span>@if (meetingAccessCode()) { Code: {{ meetingAccessCode() }} · }{{ remotePeerIds().length + 1 }} participant(s)</span></header>
                 @if (heldCalls().length || pendingSecondCall()) { <nav class="call-waiting-bar" aria-label="Call waiting">@if (pendingSecondCall(); as pending) { <span><b>{{ pending.groupName }}</b> · waiting for admission <button type="button" (click)="cancelPendingCall()">Cancel</button></span> }@for (held of heldCalls(); track held.groupId) { <button type="button" (click)="switchToHeldCall(held.groupId)"><b>{{ held.groupName }}</b><small>On hold · tap to switch</small></button> }</nav> }
                 @if (waitingForAdmission()) {
                   <div class="meeting-wait"><span>&#9203;</span><strong>Waiting for the host</strong><p>Your request was sent. You will join automatically when admitted.</p></div>
                 } @else {
                   <div class="video-grid" [class.audio-only]="callType() === 'audio'">
                     <div class="video-tile"><video id="workspace-local-video" autoplay muted playsinline></video><span>You {{ isCallModerator() ? '· Host' : '' }}</span></div>
                     @for (peerId of remotePeerIds(); track peerId) { <div class="video-tile"><video [id]="remoteVideoId(peerId)" autoplay playsinline></video><span>{{ participantName(peerId) }} {{ callParticipants()[peerId]?.isCoHost ? '· Co-host' : '' }}</span>@if (isCallModerator()) { <div class="participant-controls"><button type="button" (click)="toggleCoHost(peerId)">{{ callParticipants()[peerId]?.isCoHost ? 'Remove co-host' : 'Make co-host' }}</button>@if (breakoutRooms().length) { <button type="button" (click)="assignBreakoutRoom(peerId)">Move room</button> }</div> }</div> }
                   </div>
                 }
                 @if (isCallModerator() && waitingParticipants().length) { <aside class="waiting-room"><strong>Waiting room ({{ waitingParticipants().length }})</strong>@for (participant of waitingParticipants(); track participant.connectionId) { <div><span>{{ participant.name }}</span><button type="button" (click)="admitParticipant(participant.connectionId)">Admit</button><button type="button" class="reject" (click)="rejectParticipant(participant.connectionId)">Reject</button></div> }</aside> }
                 @if (activeMeetingPoll(); as pollMessage) { <aside class="meeting-poll-panel" aria-label="Meeting poll"><header><span><strong>Live poll</strong><small>{{ pollMessage.poll!.allowsMultiple ? 'Choose one or more' : 'Choose one' }}</small></span>@if (isCallModerator()) { <button type="button" (click)="createMeetingPoll()">New poll</button> }</header><p>{{ pollMessage.poll!.question }}</p>@for (option of pollMessage.poll!.options; track option.id) { <button type="button" class="meeting-poll-option" [class.voted]="option.votedByMe" (click)="votePoll(option.id)"><span>{{ option.text }}</span><b>{{ option.voteCount }}</b></button> }</aside> }
                 @if (isCallModerator() && breakoutRoster().length) { <aside class="breakout-roster"><strong>Breakout assignments</strong>@for (participant of breakoutRoster(); track participant.connectionId) { <div><span>{{ participant.name }} · {{ participant.roomName || 'main' }}</span><button type="button" (click)="assignBreakoutRoom(participant.connectionId)">Move</button></div> }</aside> }
                 @if (whiteboardOpen()) { <section class="whiteboard-panel"><header><strong>Shared whiteboard</strong><label>Color <input type="color" [(ngModel)]="whiteboardColor" /></label><button type="button" (click)="clearWhiteboard()">Clear</button><button type="button" (click)="whiteboardOpen.set(false)">Close</button></header><canvas id="workspace-whiteboard" width="1000" height="600" (pointerdown)="whiteboardPointerDown($event)" (pointermove)="whiteboardPointerMove($event)" (pointerup)="whiteboardPointerUp()" (pointerleave)="whiteboardPointerUp()"></canvas></section> }
                 @if (meetingIntegration(); as integration) { @if (integration.dialInPhoneNumber || integration.liveStreamStatus) { <aside class="meeting-integration-status">@if (integration.dialInPhoneNumber) { <span><strong>Join by phone</strong><a [href]="'tel:' + integration.dialInPhoneNumber">{{ integration.dialInPhoneNumber }}</a> · code {{ integration.dialInAccessCode }}</span><button type="button" (click)="copyDialInDetails()">Copy</button> }@if (integration.liveStreamStatus) { <span><strong>{{ integration.liveStreamPlatform === 'youtube' ? 'YouTube' : 'Facebook' }} stream</strong>{{ integration.liveStreamStatus }}@if (integration.liveStreamPlaybackUrl) { · <a [href]="integration.liveStreamPlaybackUrl" target="_blank" rel="noopener noreferrer">Watch</a> }</span> }</aside> } }
                 @if (callNotice()) { <div class="call-notice">{{ callNotice() }}</div> }
                 @if (webinarMode() && !isCallModerator() && !waitingForAdmission()) { <div class="webinar-audience-note" role="status"><strong>Listen-only attendee</strong><span>Raise your hand to request speaking access from a host.</span></div> }
                 @if (liveCaption()) { <div class="live-caption" role="status" aria-live="assertive"><strong>Live caption</strong> {{ liveCaption() }}</div> }
                 <footer class="call-command-bar">
                   @if (!waitingForAdmission()) {
                     @if (!webinarMode() || isCallModerator()) { <button type="button" class="primary-call-control" (click)="toggleMicrophone()" [class.off]="microphoneMuted()"><span class="material-symbols-outlined">{{ microphoneMuted() ? 'mic_off' : 'mic' }}</span><small>{{ microphoneMuted() ? 'Unmute' : 'Mute' }}</small></button> }
                     @if (callType() === 'video' && (!webinarMode() || isCallModerator())) { <button type="button" class="primary-call-control" (click)="toggleCamera()" [class.off]="cameraOff()"><span class="material-symbols-outlined">{{ cameraOff() ? 'videocam_off' : 'videocam' }}</span><small>{{ cameraOff() ? 'Start video' : 'Stop video' }}</small></button> }
                     <button type="button" class="primary-call-control" (click)="selectAudioOutput()"><span class="material-symbols-outlined">volume_up</span><small>Speaker</small></button>
                     @if (callType() === 'video' && (!webinarMode() || isCallModerator())) { <button type="button" class="primary-call-control" (click)="toggleScreenShare()" [class.off]="screenSharing()"><span class="material-symbols-outlined">{{ screenSharing() ? 'stop_screen_share' : 'present_to_all' }}</span><small>{{ screenSharing() ? 'Stop share' : 'Share' }}</small></button> }
                     <button type="button" class="primary-call-control" (click)="toggleInCallChat()" [class.active]="inCallChatOpen()"><span class="material-symbols-outlined">chat</span><small>Chat</small></button>
                     <button type="button" class="primary-call-control" (click)="toggleRaiseHand()" [class.active]="handRaised()"><span class="material-symbols-outlined">front_hand</span><small>{{ handRaised() ? 'Lower hand' : 'Raise hand' }}</small></button>
                     <button type="button" class="primary-call-control more-control" (click)="toggleCallMoreMenu()" [class.active]="callMoreMenuOpen()" aria-haspopup="menu" [attr.aria-expanded]="callMoreMenuOpen()"><span class="material-symbols-outlined">menu</span><small>More</small></button>
                   }
                   <button type="button" class="hang-up" (click)="leaveActiveCall()"><span class="material-symbols-outlined">call_end</span><small>{{ waitingForAdmission() ? 'Leave' : 'End' }}</small></button>
                   @if (callMoreMenuOpen() && !waitingForAdmission()) { <section class="call-more-menu" role="menu" aria-label="More meeting controls">
                     <header><strong>Meeting tools</strong><button type="button" (click)="callMoreMenuOpen.set(false)" aria-label="Close meeting tools"><span class="material-symbols-outlined">close</span></button></header>
                     @if (!webinarMode() || isCallModerator()) { <button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); toggleHold()"><span class="material-symbols-outlined">pause_circle</span>{{ callOnHold() ? 'Resume call' : 'Hold call' }}</button><button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); toggleNoiseSuppression()"><span class="material-symbols-outlined">graphic_eq</span>Noise control</button> }
                     <button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); shareMeetingInvite()"><span class="material-symbols-outlined">ios_share</span>Share invite</button>
                     <button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); addWaitingCall()" [disabled]="!!pendingSecondCall()"><span class="material-symbols-outlined">add_call</span>Add call</button>
                     @if (heldCalls().length) { <button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); mergeHeldCall()" [disabled]="!isCallModerator()"><span class="material-symbols-outlined">call_merge</span>Merge calls</button> }
                     @if (callType() === 'video' && (!webinarMode() || isCallModerator())) { <button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); switchCamera()"><span class="material-symbols-outlined">cameraswitch</span>Switch camera</button><button type="button" role="menuitem" (click)="cycleVideoEffect()"><span class="material-symbols-outlined">auto_fix_high</span>Effects: {{ videoEffect() }}</button><button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); selectVirtualBackground()"><span class="material-symbols-outlined">background_replace</span>Background image</button><button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); openPictureInPicture()"><span class="material-symbols-outlined">picture_in_picture_alt</span>Picture in picture</button> }
                     @if (isCallModerator()) { <button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); createMeetingPoll()"><span class="material-symbols-outlined">poll</span>Poll</button><button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); configureBreakoutRooms()"><span class="material-symbols-outlined">groups</span>Breakout rooms</button><button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); openWhiteboard()"><span class="material-symbols-outlined">draw</span>Whiteboard</button><button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); enableDialIn()" [disabled]="!meetingIntegration()?.dialInAvailable"><span class="material-symbols-outlined">dialpad</span>{{ meetingIntegration()?.dialInPhoneNumber ? 'Dial-in ready' : 'Join by phone' }}</button><button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); toggleMeetingLiveStream()" [disabled]="!meetingIntegration()?.liveStreamingAvailable"><span class="material-symbols-outlined">cast</span>{{ meetingIntegration()?.liveStreamStatus === 'live' || meetingIntegration()?.liveStreamStatus === 'starting' ? 'Stop live stream' : 'Live stream' }}</button> }
                     <button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); toggleLiveCaptions()"><span class="material-symbols-outlined">closed_caption</span>{{ captionsEnabled() ? 'Stop captions' : 'Live captions' }}</button><button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); configureLiveTranslation()"><span class="material-symbols-outlined">translate</span>Translate: {{ translationLanguage() === 'off' ? 'Off' : translationLanguage() }}</button>
                     @if (callTranscript.length) { <button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); saveMeetingNotes()"><span class="material-symbols-outlined">note_add</span>Save notes</button> }
                     @if (!webinarMode() || isCallModerator()) { <button type="button" role="menuitem" (click)="callMoreMenuOpen.set(false); toggleCallRecording()"><span class="material-symbols-outlined">radio_button_checked</span>{{ recordingCall() ? 'Stop recording' : 'Record' }}</button> }
                     @if (heldCalls().length) { <button type="button" class="danger" role="menuitem" (click)="callMoreMenuOpen.set(false); endCall()"><span class="material-symbols-outlined">call_end</span>End all calls</button> }
                   </section> }
                 </footer>
                 @if (callDialog(); as dialog) { <div class="call-dialog-backdrop" (click)="resolveCallDialog(null)"><form class="call-dialog" (ngSubmit)="resolveCallDialog(dialog.inputLabel ? callDialogValue : 'confirm')" (click)="$event.stopPropagation()"><header><span class="material-symbols-outlined">{{ dialog.icon }}</span><div><strong>{{ dialog.title }}</strong><small>{{ dialog.message }}</small></div><button type="button" (click)="resolveCallDialog(null)" aria-label="Close"><span class="material-symbols-outlined">close</span></button></header>@if (dialog.inputLabel) { <label>{{ dialog.inputLabel }}<input name="call-dialog-value" [(ngModel)]="callDialogValue" [placeholder]="dialog.placeholder || ''" autocomplete="off" /></label> }<footer><button type="button" (click)="resolveCallDialog(null)">Cancel</button><button type="submit" class="primary" [disabled]="dialog.inputLabel && !callDialogValue.trim()">{{ dialog.confirmLabel }}</button></footer></form></div> }
               </section>
             </div>
           }
           @if (attachmentPreview(); as preview) {
             @if (preview.kind === 'video') {
               <div class="video-lightbox-backdrop" (click)="closeAttachmentPreview()">
                 <section class="video-lightbox" role="dialog" aria-modal="true" aria-labelledby="video-lightbox-title" (click)="$event.stopPropagation()">
                   <header class="video-lightbox-toolbar">
                     <span class="video-lightbox-avatar">{{ preview.message.senderInitials || initials(preview.message.senderName) }}</span>
                     <span class="video-lightbox-title"><strong id="video-lightbox-title">{{ preview.message.attachmentName || 'Video message' }}</strong><small>{{ preview.message.senderName }} · {{ preview.message.sentAtUtc | date:'medium' }}</small></span>
                     <button type="button" class="video-lightbox-action" (click)="downloadAttachment(preview.message)" aria-label="Download video" title="Download"><span class="material-symbols-outlined" aria-hidden="true">download</span></button>
                     <button type="button" class="video-lightbox-close" (click)="closeAttachmentPreview()" aria-label="Close video"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
                   </header>
                   <div class="video-lightbox-stage"><video [src]="preview.url" controls autoplay playsinline></video></div>
                   @if (preview.message.body && preview.message.body !== preview.message.attachmentName) { <p class="video-lightbox-caption">{{ preview.message.body }}</p> }
                 </section>
               </div>
             } @else {
               <div class="attachment-preview-backdrop" (click)="closeAttachmentPreview()">
                 <section class="attachment-preview-modal" role="dialog" aria-modal="true" aria-label="Attachment preview" (click)="$event.stopPropagation()">
                   <header><span><strong>{{ preview.message.attachmentName || preview.message.body }}</strong><small>Version {{ preview.message.fileVersion || 1 }}</small></span><button type="button" (click)="closeAttachmentPreview()" aria-label="Close preview"><span class="material-symbols-outlined" aria-hidden="true">close</span></button></header>
                   <div class="attachment-preview-content">@switch (preview.kind) { @case ('image') { <img [src]="preview.url" [alt]="preview.message.body" /> } @case ('audio') { <audio [src]="preview.url" controls autoplay></audio> } @case ('pdf') { <iframe [src]="preview.safeUrl" title="PDF preview"></iframe> } @case ('text') { <pre>{{ preview.text }}</pre> } @default { <p>Preview is unavailable for this file type. You can download it securely.</p> } }</div>
                   @if (preview.message.body !== preview.message.attachmentName) { <p class="attachment-caption">{{ preview.message.body }}</p> }
                   <footer><button type="button" (click)="downloadAttachment(preview.message)">Download</button><button type="button" (click)="showVersionHistory(preview.message)">Version history</button><button type="button" (click)="uploadNewVersion(preview.message)">Upload new version</button></footer>
                 </section>
               </div>
             }
           }
           @if (contactCard(); as card) { <div class="contact-qr-backdrop" (click)="contactCard.set(null)"><section class="contact-qr-modal" role="dialog" aria-modal="true" aria-labelledby="contact-qr-title" (click)="$event.stopPropagation()"><button type="button" class="contact-qr-close" (click)="contactCard.set(null)" aria-label="Close contact QR"><span class="material-symbols-outlined" aria-hidden="true">close</span></button><span class="contact-qr-avatar">{{ card.initials || initials(card.displayName) }}</span><h2 id="contact-qr-title">{{ card.displayName }}</h2><p>Scan to start a private PristaTech chat.</p><img [src]="card.qrCodeDataUrl" [alt]="card.displayName + ' contact QR code'" /><button type="button" (click)="shareContactCard(card)">Share contact link</button></section></div> }
           @if (selectedThreadRoot(); as threadRoot) {
             <div class="thread-backdrop" (click)="selectedThreadRoot.set(null)">
               <aside class="thread-panel" role="dialog" aria-modal="true" aria-labelledby="thread-title" (click)="$event.stopPropagation()">
                 <header><span><strong id="thread-title">Thread</strong><small>{{ threadMessages().length - 1 }} {{ threadMessages().length === 2 ? 'reply' : 'replies' }}</small></span><button type="button" (click)="selectedThreadRoot.set(null)" aria-label="Close thread"><span class="material-symbols-outlined" aria-hidden="true">close</span></button></header>
                 <div class="thread-list">
                   @for (item of threadMessages(); track item.id) {
                     <article [class.mine]="item.isMine" [class.thread-root]="item.id === threadRoot.id">
                       <strong>{{ item.senderName }}</strong>
                       <p [innerHTML]="formatMessage(item.decryptedBody || item.body)"></p>
                       @if (item.attachmentName) { <small class="thread-attachment"><span class="material-symbols-outlined" aria-hidden="true">attach_file</span> {{ item.attachmentName }}</small> }
                       <time>{{ item.sentAtUtc | date:'short' }}</time>
                     </article>
                   }
                 </div>
                 @if (canPostToSelectedGroup()) {
                   <form (ngSubmit)="sendThreadReply()"><textarea [(ngModel)]="threadDraft" name="threadDraft" rows="2" placeholder="Reply in thread" aria-label="Reply in thread"></textarea><button type="submit" [disabled]="!threadDraft.trim()">Send</button></form>
                 } @else { <p class="thread-read-only">Only administrators can reply in this {{ group.privacy }}.</p> }
               </aside>
             </div>
           }
           @if (detailsOpen()) {
             <div class="group-info-backdrop" (click)="closeDetails()">
               <section class="group-info-modal" role="dialog" aria-modal="true" aria-labelledby="group-info-title" (click)="$event.stopPropagation()">
                 <header class="group-info-header"><button type="button" [attr.aria-label]="routedInfoPage() ? 'Back to conversation' : (isSelfChat() ? 'Close self-chat info' : (isDirectChat() ? 'Close contact info' : 'Close group info'))" (click)="closeDetails()"><span class="material-symbols-outlined" aria-hidden="true">{{ routedInfoPage() ? 'arrow_back' : 'close' }}</span></button><h2 id="group-info-title">{{ isSelfChat() ? 'Message yourself' : (isDirectChat() ? 'Contact info' : 'Group info') }}</h2></header>
                 <section class="group-whatsapp-profile">
                   @if (isSelfChat()) {
                     <div class="group-photo-editor"><span class="group-info-image self-info-image">@if (userProfileImage()) { <img [src]="userProfileImage()" alt="" /> } @else { {{ currentUserInitials() }} }</span></div>
                     <div class="group-info-field"><span><small>Private space</small><strong>Message yourself</strong><small>{{ currentUserName() }}</small></span><span class="member-role">You</span></div>
                     <p>Private personal conversation <span class="material-symbols-outlined" aria-hidden="true">lock</span> Only you can see this chat</p>
                   } @else if (isDirectChat()) {
                     <div class="group-photo-editor"><span class="group-info-image" [style.background]="group.groupPhotoDataUrl ? '#fff' : (group.color || '#d9e7f5')">@if (group.groupPhotoDataUrl) { <img [src]="group.groupPhotoDataUrl" [alt]="directChatContact()?.displayName || group.name" /> } @else { {{ initials(directChatContact()?.displayName || group.name) }} }</span></div>
                     <div class="group-info-field"><span><small>Friend</small><strong>{{ directChatContact()?.displayName || group.name }}</strong><small>{{ directChatContact()?.email || 'Accepted contact' }}</small></span><span class="member-role">Friend</span></div>
                     <p>Private conversation <span class="material-symbols-outlined" aria-hidden="true">lock</span> Secure chat</p>
                   } @else {
                   <div class="group-photo-editor">
                     <input #groupPhotoInput type="file" accept="image/*" hidden (change)="onGroupInfoPhotoSelected($event)" />
                     <span class="group-info-image" [style.background]="groupPhotoDraft ? '#fff' : (group.color || '#d9e7f5')">@if (groupPhotoDraft) { <img [src]="groupPhotoDraft" [alt]="group.name" /> } @else { {{ initials(groupNameDraft || group.name) }} }</span>
                     @if (group.canManageMembers) { <button type="button" class="group-field-edit photo-edit" (click)="beginGroupInfoEdit('photo')" aria-label="Edit group photo"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button> }
                   </div>
                   @if (groupInfoError()) { <p class="group-photo-error" role="alert">{{ groupInfoError() }}</p> }
                   @if (groupInfoEditingField() === 'photo') { <div class="group-field-editor photo-field-editor"><button type="button" class="secondary" (click)="groupPhotoInput.click()"><span class="material-symbols-outlined" aria-hidden="true">photo_camera</span> Choose photo</button>@if (groupPhotoDraft) { <button type="button" class="secondary" (click)="deleteGroupInfoPhoto(groupPhotoInput)"><span class="material-symbols-outlined" aria-hidden="true">delete</span> Remove</button> }<button type="button" class="field-save" [disabled]="groupInfoSaving()" (click)="saveGroupInfoField('photo')">Save</button><button type="button" class="field-cancel" (click)="cancelGroupInfoEdit()">Cancel</button></div> }
                   <div class="group-info-field">
                     <span><small>{{ isDirectChat() ? 'Contact name' : 'Group name' }}</small>@if (groupInfoEditingField() === 'name') { <input [(ngModel)]="groupNameDraft" name="groupName" aria-label="Group name" /> } @else { <strong>{{ group.name }}</strong> }</span>
                     @if (group.canManageMembers) { @if (groupInfoEditingField() === 'name') { <button type="button" class="field-save" [disabled]="groupInfoSaving()" (click)="saveGroupInfoField('name')">Save</button><button type="button" class="field-cancel" (click)="cancelGroupInfoEdit()">Cancel</button> } @else { <button type="button" class="group-field-edit" (click)="beginGroupInfoEdit('name')" aria-label="Edit group name"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button> } }
                   </div>
                   @if (!isDirectChat()) { <div class="group-info-field"><span><small>Group description</small>@if (groupInfoEditingField() === 'about') { <textarea [(ngModel)]="groupAboutDraft" name="groupAbout" rows="2" aria-label="Group description"></textarea> } @else { <strong>{{ group.about || 'No group description' }}</strong> }</span>@if (group.canManageMembers) { @if (groupInfoEditingField() === 'about') { <button type="button" class="field-save" [disabled]="groupInfoSaving()" (click)="saveGroupInfoField('about')">Save</button><button type="button" class="field-cancel" (click)="cancelGroupInfoEdit()">Cancel</button> } @else { <button type="button" class="group-field-edit" (click)="beginGroupInfoEdit('about')" aria-label="Edit group description"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button> } }</div> }
                   @if (group.canManageMembers && !isDirectChat() && group.privacy !== 'channel' && group.privacy !== 'broadcast') { <div class="group-info-field"><span><small>Who can send messages</small>@if (groupInfoEditingField() === 'permission') { <select [(ngModel)]="groupMessagePermissionDraft" name="groupMessagePermission" aria-label="Who can send messages"><option value="all-members">All members</option><option value="admins-only">Only admins</option></select> } @else { <strong>{{ group.messagePermission === 'admins-only' ? 'Only admins' : 'All members' }}</strong> }</span>@if (groupInfoEditingField() === 'permission') { <button type="button" class="field-save" [disabled]="groupInfoSaving()" (click)="saveGroupInfoField('permission')">Save</button><button type="button" class="field-cancel" (click)="cancelGroupInfoEdit()">Cancel</button> } @else { <button type="button" class="group-field-edit" (click)="beginGroupInfoEdit('permission')" aria-label="Edit message permission"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button> }</div> }
                   <p>{{ isDirectChat() ? 'Private conversation' : 'Group · ' + (group.employeeCount || 0) + ' members' }}</p>
                 <div class="group-quick-actions">@if (group.canManageMembers) { <button type="button" (click)="focusGroupInviteSearch()"><span class="material-symbols-outlined" aria-hidden="true">group_add</span><small>Invite</small></button> }<button type="button" (click)="focusGroupMemberSearch()"><span class="material-symbols-outlined" aria-hidden="true">search</span><small>Search</small></button></div>
                   }
                 </section>
                 <section class="group-media-card"><button type="button" (click)="chatView.set('media'); closeDetails()"><span class="material-symbols-outlined" aria-hidden="true">perm_media</span><b>Media, links and docs</b><small>{{ mediaMessages().length }}</small></button><div class="group-media-preview">@for (message of mediaMessages().slice(-4); track message.id) { @if (message.attachmentUrl) { <img [src]="message.attachmentUrl" [alt]="message.attachmentName || 'Shared media'" /> } }</div></section>
                 <section class="group-option-list"><button type="button" (click)="chatView.set('starred'); closeDetails()"><span class="material-symbols-outlined" aria-hidden="true">star_outline</span>Starred messages</button><button type="button" (click)="openSettingsDialog('notifications'); closeDetails()"><span class="material-symbols-outlined" aria-hidden="true">notifications_none</span><span>Notification settings<small>{{ notificationSummary() }}</small></span></button>@if (isDirectChat() || isSelfChat()) { <button type="button" (click)="toggleDirectChatLock()"><span class="material-symbols-outlined" aria-hidden="true">lock</span><span>Chat lock<small>{{ preference().isChatLocked ? 'On' : 'Off' }}</small></span></button><button type="button" (click)="openSettingsDialog('retention'); closeDetails()"><span class="material-symbols-outlined" aria-hidden="true">timer</span><span>Disappearing messages<small>{{ retentionSummary() }}</small></span></button><button type="button" (click)="toggleMediaVisibility()"><span class="material-symbols-outlined" aria-hidden="true">perm_media</span><span>Media visibility<small>{{ preference().mediaVisible === false ? 'Hidden' : 'Visible' }}</small></span></button> } @else { <button type="button" (click)="openSettingsDialog('privacy'); closeDetails()"><span class="material-symbols-outlined" aria-hidden="true">shield</span><span>Advanced chat privacy<small>On</small></span></button> }</section>
                 @if (!isDirectChat() && !isSelfChat()) { <div class="group-members-section">
                   <div class="group-section-heading"><strong>Group members</strong><span>{{ group.employeeCount || 0 }}</span></div>
                   <div class="group-member-list">
                     @for (member of groupMembers(); track member.empId) {
                       <div class="group-member-row">
                         <span class="group-member-avatar" aria-hidden="true">{{ employeeInitials(member) }}</span>
                         <div class="group-member-copy"><strong>{{ employeeName(member) }}</strong><small>{{ member.primaryEmail }}</small></div>
                         @if (!isDirectChat() && isGroupOwner(group, member)) { <span class="member-role owner-role">Owner</span> }
                         @else if (!isDirectChat() && isGroupAdmin(group, member.empId)) { <span class="member-role">Admin</span> }
                         @if (group.canManageMembers && !isGroupOwner(group, member)) {
                           <div class="member-menu">
                             <button type="button" class="member-menu-trigger" aria-label="Member options" [attr.aria-expanded]="memberActionMenuId() === member.empId" (click)="toggleMemberActionMenu(member.empId, $event)" [disabled]="memberActionBusy() === member.empId"><span class="material-symbols-outlined" aria-hidden="true">more_vert</span></button>
                             @if (memberActionMenuId() === member.empId) {
                               <div class="member-action-menu" role="menu" (click)="$event.stopPropagation()">
                                 <button type="button" role="menuitem" (click)="runMemberMenuAction('admin', member)">{{ isGroupAdmin(group, member.empId) ? 'Remove admin' : 'Make admin' }}</button>
                                 <button type="button" role="menuitem" (click)="runMemberMenuAction('remove', member)">Remove member</button>
                                 <button type="button" role="menuitem" class="danger" [disabled]="!memberTenantUserId(group, member)" (click)="runMemberMenuAction('block', member)">{{ isMemberBlocked(group, member) ? 'Unblock member' : 'Block member' }}</button>
                               </div>
                             }
                           </div>
                         }
                       </div>
                     } @empty { <p class="empty-members">No active members found.</p> }
                   </div>
                   @if (group.canManageMembers) {
                     <div class="add-member-inline">
                       <input type="search" name="groupMemberSearch" [(ngModel)]="groupMemberSearch" placeholder="Search users by name or email" aria-label="Search users by name or email" autocomplete="off" />
                       @if (groupMemberSearch.trim()) {
                         <div class="add-member-results">
                           @for (employee of groupMemberSearchResults(group); track employee.empId) {
                             @if (isGroupMember(group, employee.empId)) {
                               <div class="group-member-row member-search-result"><span class="group-member-avatar">{{ employeeInitials(employee) }}</span><div class="group-member-copy"><b>{{ employeeName(employee) }}</b><small>{{ employee.primaryEmail }}</small></div><span class="member-role">Member</span></div>
                             } @else {
                               <button type="button" (click)="addGroupMember(employee)" [disabled]="memberActionBusy() === employee.empId"><span>{{ employeeInitials(employee) }}</span><b>{{ employeeName(employee) }} · {{ employee.primaryEmail }}</b><small>+ Add</small></button>
                             }
                           } @empty { <p>No users found.</p> }
                         </div>
                       }
                     </div>
                   }
                 </div> }
                 @if (!isDirectChat() && !isSelfChat()) { <button class="group-settings-option" type="button" (click)="configureDisappearingMessages()">⚙ Message retention <span>›</span></button> }
                 @if (group.canManageMembers && !isDirectChat() && !isSelfChat()) { <button class="group-settings-option" type="button" (click)="manageGroupPermissions()">🛡 Group permissions <span>›</span></button><button class="group-settings-option" type="button" (click)="createReusableInvite()">🔗 Invite link & QR code <span>›</span></button> }
                 @if (group.canManageMembers && !isDirectChat() && !isSelfChat()) {
                   <section class="group-members-section group-invite-section" aria-labelledby="group-invite-heading">
                     <div class="group-section-heading"><strong id="group-invite-heading">Group invite</strong><span class="material-symbols-outlined" aria-hidden="true">mail</span></div>
                     <p>Search a user by name or email, then send an invitation to join this group.</p>
                     <div class="add-member-inline">
                       <input type="search" name="groupInviteSearch" [(ngModel)]="groupInviteSearch" placeholder="Search user by name or email" aria-label="Search user by name or email for a group invitation" autocomplete="off" />
                       @if (groupInviteSearch.trim()) {
                         <div class="group-member-list group-invite-results" aria-label="Group invite search results">
                         @for (user of groupInviteSearchResults(group); track user.id) {
                           <div class="group-member-row group-invite-result">
                             <span class="group-member-avatar" aria-hidden="true">{{ userInitials(user) }}</span>
                             <div class="group-member-copy"><strong>{{ user.fullName || user.email }}</strong><small>{{ user.email }}</small></div>
                             @if (isGroupInvitePending(group, user)) {
                               <span class="member-role">Invited</span>
                             } @else {
                               <button class="member-role" type="button" (click)="sendGroupInvite(group, user)" [disabled]="groupInviteBusyEmail() === user.email.toLowerCase()">{{ groupInviteBusyEmail() === user.email.toLowerCase() ? 'Sending…' : 'Invite' }}</button>
                             }
                           </div>
                         } @empty { <p>No users found for this email or name.</p> }
                         </div>
                       }
                     </div>
                     @if (groupInviteNotice()) { <p class="group-invite-notice">{{ groupInviteNotice() }}</p> }
                   </section>
                 }
               </section>
             </div>
           }
         </main>
      } @else { <main id="workspace-chat-main" class="chat-pane empty-pane" tabindex="-1"><p>Select a conversation</p></main> }

       @if (selectedGroup(); as group) {
         <aside class="details-pane" [class.mobile-details-open]="detailsOpen()">
           <button class="details-back" type="button" (click)="closeDetails()">‹ Back to chat</button>
           <h3>Team Details</h3><span class="details-image" [style.background]="group.groupPhotoDataUrl ? '#fff' : (group.color || '#d9e7f5')">@if (group.groupPhotoDataUrl) { <img [src]="group.groupPhotoDataUrl" [alt]="group.name" /> } @else { {{ initials(group.name) }} }</span>
          <h2>{{ group.name }}</h2><p>{{ group.about || 'Shared Engineering & DevOps' }}</p><h4>MEMBERS</h4><div class="member-stack"><span>ME</span><span>+{{ group.employeeCount || 0 }}</span></div><h4>SHARED FILES</h4>@for (message of mediaMessages().slice(-5); track message.id) { <button class="shared-file-item" type="button" (click)="downloadAttachment(message)">{{ message.attachmentName || message.body }}</button> } @empty { <p>No shared files yet.</p> }<h4>RECENT CALLS</h4>@for (session of callSessions().slice(0, 3); track session.id) { <div class="call-history-item"><strong>{{ session.callType === 'video' ? 'Video' : 'Audio' }} · {{ session.status }}</strong><small>{{ session.startedAtUtc | date:'short' }} · {{ session.participants.length }} participant(s)</small><button type="button" (click)="downloadAttendance(session)">Attendance CSV</button></div> } @empty { <p>No call history yet.</p> }@if (group.canManageMembers) { <button class="leave-button" type="button" (click)="deleteCurrentGroup()">Delete Team</button> } @else { <button class="leave-button" type="button" (click)="leaveCurrentGroup()">Leave Team</button> }
        </aside>
      }
      <nav class="mobile-primary-nav" aria-label="Chat navigation"><a routerLink="/chat" aria-label="Chat" [class.active]="activeSection() === 'chat' && !directChatPanelOpen()" [attr.aria-current]="activeSection() === 'chat' && !directChatPanelOpen() ? 'page' : null"><span><svg viewBox="0 0 24 24"><path d="M4 4h16v14H7l-3 3V4Z"/><path d="M7 8h10M7 12h7"/></svg></span><span class="mobile-nav-label">Chat</span></a><a routerLink="/chat" [queryParams]="{ view: 'groups' }" aria-label="Groups" [class.active]="activeSection() === 'groups' && !directChatPanelOpen()" [attr.aria-current]="activeSection() === 'groups' && !directChatPanelOpen() ? 'page' : null"><span><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 19c0-3 2-5 6-5s6 2 6 5M15 15c3 0 5 1 5 4"/></svg></span><span class="mobile-nav-label">Groups</span></a><a routerLink="/chat" [queryParams]="{ view: 'calls' }" aria-label="Calls" [class.active]="activeSection() === 'calls' && !directChatPanelOpen()" [attr.aria-current]="activeSection() === 'calls' && !directChatPanelOpen() ? 'page' : null"><span><svg viewBox="0 0 24 24"><path d="M6 3h4l2 5-3 2c1.5 3 3 4.5 6 6l2-3 4 2v4c0 1-1 2-2 2C10 20 4 14 4 5c0-1 1-2 2-2Z"/></svg></span><span class="mobile-nav-label">Calls</span></a><a routerLink="/chat" [queryParams]="{ view: 'friends' }" aria-label="Find" [class.active]="directChatPanelOpen()" [attr.aria-current]="directChatPanelOpen() ? 'page' : null"><span><svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="3"/><path d="M4 19c0-3 2-5 6-5 2.1 0 3.7.6 4.7 1.7"/><circle cx="18" cy="17" r="3"/><path d="m20.2 19.2 2.3 2.3"/></svg></span><span class="mobile-nav-label">Find</span></a><a routerLink="/chat-brain" aria-label="Chat Brain"><span class="material-symbols-outlined">neurology</span><span class="mobile-nav-label">Brain</span></a></nav>
    </section>
  `,
  styles: `
    :host .groups-workspace-page{grid-column:2/-1;min-width:0;height:100dvh;overflow:auto;padding:36px clamp(24px,4vw,64px) 90px;background:#f4f7fa;color:#0f172a;box-sizing:border-box}
    :host .groups-hub-header{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:32px}:host .groups-hub-header h1{margin:0;font-size:36px}:host .groups-hub-header p{margin:7px 0 0;color:#64748b}:host .groups-hub-header>a{display:flex;align-items:center;gap:8px;padding:12px 17px;border-radius:8px;background:#082b73;color:#fff;text-decoration:none;font-weight:700}
    :host .groups-hub-section{margin-bottom:28px;border:1px solid #d7dee7;border-radius:14px;background:#fff;overflow:hidden}:host .groups-hub-section>header{display:flex;align-items:center;justify-content:space-between;padding:20px 24px;border-bottom:1px solid #e5eaf0}:host .groups-hub-section>header>div{display:flex;align-items:center;gap:11px}:host .groups-hub-section h2{margin:0;font-size:22px}:host .groups-hub-section>header b{display:grid;min-width:30px;height:30px;place-items:center;border-radius:15px;background:#e7eef9;color:#082b73}
    :host .groups-hub-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;padding:20px}:host .groups-hub-grid>button{display:grid;grid-template-columns:54px minmax(0,1fr) auto;align-items:center;gap:13px;min-height:82px;padding:13px;border:1px solid #dce3ea;border-radius:10px;background:#fff;text-align:left;cursor:pointer}:host .groups-hub-grid>button:hover{border-color:#7c96b6;background:#f8fbff}:host .groups-hub-grid>button>span:nth-child(2){display:grid;gap:5px;min-width:0}:host .groups-hub-grid strong,:host .groups-hub-grid small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}:host .groups-hub-grid small{color:#64748b}:host .groups-hub-avatar{display:grid;width:54px;height:54px;place-items:center;border-radius:14px;font-weight:800}:host .groups-hub-avatar.individual{border-radius:50%;background:#dcfce7;color:#166534}:host .groups-hub-grid>p{grid-column:1/-1;color:#64748b}
    :host .self-conversation{border-bottom:1px solid #dbe5ec;background:linear-gradient(90deg,rgba(26,86,219,.08),transparent 72%)}
    :host .self-conversation:disabled{cursor:wait;opacity:.78}
    :host .self-avatar{position:relative;background:#e8efff!important;color:#164e9f}
    :host .self-avatar i{position:absolute;right:-2px;bottom:-2px;display:grid;width:20px;height:20px;place-items:center;border:2px solid #fff;border-radius:50%;background:#174ea6;color:#fff;font-size:12px;font-style:normal}
    :host .self-you-label{display:inline-flex;margin-left:5px;padding:2px 6px;border-radius:999px;background:#dbeafe;color:#174ea6;font-size:10px;font-style:normal;vertical-align:middle}
    :host .self-info-image{background:#e8efff;color:#174ea6}
    :host .self-chevron{font-size:20px;color:#64748b}
    :host .self-chat-error{margin:6px 18px 10px;color:#b42318;font-size:12px}
    @media(max-width:900px){:host .groups-workspace-page{grid-column:1;padding:24px 18px 96px}:host .groups-hub-header{align-items:flex-start}:host .groups-hub-header h1{font-size:29px}:host .groups-hub-header>a{padding:10px;font-size:0}:host .groups-hub-header>a span{font-size:25px}:host .groups-hub-grid{grid-template-columns:1fr;padding:14px}}
    :host{display:block;height:100%;font-family:Open Sans,Arial,sans-serif;color:#111827}.messenger-shell{height:100%;display:grid;grid-template-columns:82px 450px minmax(0,1fr) 330px;background:#f7f8ff}.app-rail{display:flex;flex-direction:column;align-items:center;background:#eef1ff;border-right:1px solid #efb3b8}.rail-brand{font-size:26px;font-weight:800;color:#d00018;text-decoration:none;padding:22px 0 28px}.rail-item{width:100%;min-height:83px;border:0;background:transparent;color:#31577f;text-decoration:none;display:grid;place-items:center;align-content:center;gap:5px;font:inherit}.rail-item span{font-size:29px;line-height:1}.rail-item small{font-size:13px}.rail-item.active{color:#d00018;border-left:4px solid #d00018;background:#fff}.rail-avatar{margin-top:auto;margin-bottom:24px;border:1px solid #efb3b8;border-radius:14px;padding:12px 7px;color:#31577f;text-decoration:none;font-size:11px}.conversation-pane,.details-pane{background:#fff;border-right:1px solid #efb3b8;min-width:0}.pane-header,.chat-header{height:78px;border-bottom:1px solid #efb3b8;display:flex;align-items:center;padding:0 20px;gap:14px}.pane-header strong{font-size:22px;margin-right:auto}.pane-header button,.chat-actions button{border:0;background:transparent;color:#144d81;font-size:25px}.search-box{height:46px;margin:20px;border-radius:7px;background:#eef1ff;display:flex;align-items:center;padding:0 15px;gap:12px;color:#1c527f}.search-box input{border:0;outline:0;background:transparent;width:100%;font-size:16px}.conversation-list{border-top:1px solid #edf0f8}.conversation{width:100%;display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:13px;align-items:center;padding:14px 20px;border:0;border-bottom:1px solid #edf0f8;background:#fff;text-align:left}.conversation.selected{background:#eaf0ff;border-left:4px solid #1769b0;padding-left:16px}.conversation-avatar,.group-avatar{display:grid;place-items:center;color:#24577e;border-radius:15px;font-weight:700}.conversation-avatar{width:58px;height:58px}.conversation-copy{display:grid;gap:5px;min-width:0}.conversation-copy strong{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.conversation-copy small{color:#536b85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.conversation time{font-size:12px;color:#c90018}.empty-list{padding:20px;color:#65778b}.chat-pane{min-width:0;display:grid;grid-template-rows:78px minmax(0,1fr) 105px;background:#f0f3ff}.chat-header{background:#fff;border-right:1px solid #efb3b8}.back-button{display:none}.group-avatar.large{width:48px;height:48px;font-size:14px}.chat-title{display:grid;gap:4px;margin-right:auto}.chat-title strong{font-size:20px}.chat-title small{color:#168446}.chat-title i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#20c467;margin-right:6px}.chat-actions{display:flex;gap:20px}.message-scroll{overflow:auto;padding:30px clamp(22px,5vw,86px);display:flex;flex-direction:column;gap:24px}.today-pill{align-self:center;background:#dce7ff;color:#31577f;padding:7px 20px;border-radius:18px}.message-row{display:flex;gap:12px;max-width:78%;align-items:flex-start}.message-row.mine{align-self:flex-end;max-width:65%;justify-content:flex-end}.message-avatar{width:34px;height:34px;flex:0 0 34px;border-radius:50%;display:grid;place-items:center;background:#b8d5ff;color:#31577f}.message-content{min-width:0}.sender{display:block;margin:0 0 6px 4px;color:#213b5c;font-size:13px}.bubble{margin:0;padding:13px 17px;border:1px solid #efb3b8;border-radius:12px;background:#fff;color:#472f2f;font-size:16px;line-height:1.45;white-space:pre-wrap}.mine .bubble{background:#d3e1ff;border:0;color:#31577f}.message-content time{display:block;text-align:right;color:#31577f;font-size:11px;margin:4px 5px}.message-image{display:block;max-width:100%;max-height:340px;border:1px solid #efb3b8;border-radius:12px;object-fit:cover}.call-card{display:grid;grid-template-columns:58px 1fr auto;align-items:center;gap:14px;padding:18px;border:1px solid #efb3b8;border-radius:12px;background:#fff}.call-icon{width:46px;height:46px;display:grid;place-items:center;border-radius:14px;background:#dce7ff;color:#c90018;font-size:25px}.call-card b,.call-card small{display:block}.call-card small{color:#31577f;margin-top:3px}.call-card button,.send-button{background:#c90018;color:#fff;border:0;border-radius:7px;padding:12px 22px;font-size:16px}.composer{display:grid;grid-template-columns:48px minmax(0,1fr) 60px;grid-template-rows:58px;gap:6px 14px;align-items:center;padding:13px 20px;background:#fff;border-top:1px solid #efb3b8}.composer-icon{border:2px solid #31577f;border-radius:50%;background:#fff;color:#31577f;font-size:26px}.input-wrap{height:54px;display:grid;grid-template-columns:40px 1fr 40px;align-items:center;border:1px solid #c8d5e5;border-radius:12px;background:#fff;padding:0 8px}.input-wrap button{border:0;background:transparent;font-size:24px;color:#31577f}.input-wrap input{border:0;outline:0;font-size:16px;min-width:0}.send-button{height:48px;padding:0}.send-button:disabled{opacity:.5}.details-pane{padding:26px 20px;border-left:1px solid #efb3b8;border-right:0}.details-pane h3{margin:0 0 28px;font-size:18px}.details-image{width:110px;height:110px;border-radius:22px;display:grid;place-items:center;margin:0 auto 18px;font-size:28px;color:#31577f}.details-pane h2{text-align:center;margin:0;font-size:21px}.details-pane>p{text-align:center;color:#765f5f}.details-pane h4{margin-top:35px;color:#765f5f;font-size:12px;letter-spacing:.08em}.member-stack{display:flex;gap:8px}.member-stack span{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#dce7ff;color:#31577f;font-size:11px}.leave-button{width:100%;padding:12px;border:1px solid #c90018;background:#fff;color:#c90018}.empty-pane{place-items:center}.empty-chat{margin:auto;color:#66758a}
    @media(max-width:900px){.messenger-shell{grid-template-columns:1fr}.app-rail,.details-pane{display:none}.conversation-pane{border:0}.conversation-pane.mobile-hidden{display:none}.chat-pane{display:none}.chat-pane.mobile-open{display:grid;height:100dvh}.back-button{display:block;border:0;background:transparent;font-size:42px;color:#31577f;line-height:1}.chat-header{height:82px;padding:0 14px;gap:10px}.chat-title strong{font-size:18px}.chat-actions{gap:5px}.chat-actions button{font-size:23px}.message-scroll{padding:28px 22px 20px;gap:26px}.message-row,.message-row.mine{max-width:100%;width:100%}.mine .bubble{max-width:85%}.composer{grid-template-columns:42px minmax(0,1fr) 54px;gap:7px;padding:10px 10px 18px}.composer small{display:none}.input-wrap{height:52px;border-radius:25px}.send-button{height:52px;border-radius:16px}.call-card{grid-template-columns:46px 1fr auto;padding:12px;gap:10px}.call-card button{padding:10px 14px}.today-pill{font-size:13px}.conversation{padding:14px 22px}.conversation-avatar{width:62px;height:62px}.conversation{grid-template-columns:62px minmax(0,1fr) auto}.search-box{height:58px;margin:22px;border:1px solid #efb3b8;background:#eef1ff}.pane-header{height:82px;padding:0 22px}.pane-header strong{font-size:24px}}
    @media (max-width: 900px) {
      :host .messenger-shell { height: 100dvh !important; min-height: 0 !important; overflow: hidden !important; }
       :host .chat-pane.mobile-open { height: 100dvh !important; min-height: 0 !important; grid-template-rows: 76px minmax(0, 1fr) 112px !important; }
       :host .chat-header { display: grid !important; grid-template-columns: 34px 44px minmax(0, 1fr) 96px !important; height: 76px !important; min-height: 76px !important; padding: 0 12px !important; gap: 8px !important; overflow: visible !important; }
       :host .chat-header .back-button { display: grid !important; width: 34px !important; height: 40px !important; min-width: 34px !important; margin: 0 !important; padding: 0 !important; place-items: center !important; border: 0 !important; border-radius: 0 !important; background: transparent !important; color: #31577f !important; font-size: 34px !important; line-height: 1 !important; box-shadow: none !important; }
       :host .chat-header .group-avatar.large { width: 44px !important; height: 44px !important; min-width: 44px !important; border-radius: 8px !important; background: #ed1b24 !important; color: #fff !important; font-size: 0 !important; }
      :host .chat-header .group-avatar.large::after { content: '▦'; font-size: 32px; }
       :host .chat-title { min-width: 0 !important; max-width: none !important; gap: 2px !important; margin: 0 !important; overflow: hidden !important; }
       :host .chat-title strong { display: block !important; max-width: 100% !important; overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important; font-size: 17px !important; line-height: 1.15 !important; }
       :host .chat-title small { font-size: 12px !important; white-space: nowrap !important; }
       :host .chat-actions { display: flex !important; gap: 2px !important; min-width: 96px !important; justify-content: flex-end !important; }
       :host .chat-actions button { width: 30px !important; height: 40px !important; min-width: 30px !important; padding: 0 !important; border: 0 !important; background: transparent !important; color: #c90018 !important; font-size: 21px !important; box-shadow: none !important; }
       :host .chat-actions .call-action span { display: inline-block !important; line-height: 1 !important; }
       :host .message-scroll { min-height: 0 !important; padding: 24px 16px 20px !important; gap: 24px !important; overflow-y: auto !important; overflow-x: hidden !important; }
       :host .today-pill { margin: 0 auto 20px !important; padding: 7px 24px !important; font-size: 13px !important; }
      :host .message-row { width: 100% !important; max-width: 100% !important; margin: 0 !important; }
      :host .message-row.mine { width: 100% !important; max-width: 100% !important; }
      :host .bubble { max-width: 100% !important; padding: 18px 26px !important; border-radius: 15px !important; font-size: 17px !important; }
      :host .mine .bubble { max-width: 78% !important; padding: 18px 24px !important; }
      :host .call-card { width: 100% !important; min-height: 112px !important; box-sizing: border-box !important; grid-template-columns: 72px minmax(0, 1fr) auto !important; padding: 20px !important; gap: 16px !important; }
      :host .call-icon { width: 72px !important; height: 72px !important; border-radius: 20px !important; }
      :host .call-card b { font-size: 18px !important; }
      :host .call-card small { font-size: 15px !important; }
      :host .call-card button { min-width: 106px !important; height: 58px !important; padding: 0 !important; background: #c90018 !important; color: #fff !important; }
       :host .composer { display: grid !important; grid-template-columns: 48px minmax(0, 1fr) 74px !important; grid-template-rows: 72px !important; gap: 0 16px !important; min-height: 112px !important; height: 112px !important; box-sizing: border-box !important; padding: 20px !important; background: #f9f9ff !important; border-top: 1px solid #efb3b8 !important; }
      :host .composer .composer-icon { display: grid !important; width: 42px !important; height: 42px !important; min-width: 42px !important; padding: 0 !important; place-items: center !important; border: 3px solid #31577f !important; border-radius: 50% !important; background: #fff !important; color: #31577f !important; font-size: 30px !important; line-height: 1 !important; }
      :host .input-wrap { display: grid !important; grid-template-columns: 48px minmax(0, 1fr) 42px !important; width: 100% !important; height: 72px !important; min-height: 72px !important; box-sizing: border-box !important; padding: 0 10px !important; border: 0 !important; border-radius: 30px !important; background: #eef2ff !important; }
      :host .input-wrap button { width: 42px !important; height: 42px !important; min-width: 42px !important; padding: 0 !important; border: 0 !important; background: transparent !important; color: #31577f !important; font-size: 28px !important; }
      :host .input-wrap input { width: 100% !important; height: 68px !important; min-height: 0 !important; margin: 0 !important; padding: 0 6px !important; border: 0 !important; outline: 0 !important; background: transparent !important; box-shadow: none !important; color: #17243a !important; font-size: 20px !important; }
      :host .send-button, :host .send-button:disabled { display: grid !important; width: 74px !important; min-width: 74px !important; height: 74px !important; min-height: 74px !important; padding: 0 !important; place-items: center !important; border: 0 !important; border-radius: 25px !important; background: #c90018 !important; color: #fff !important; font-size: 30px !important; opacity: 1 !important; }
      :host .composer small { display: block !important; min-width: 0 !important; overflow: hidden !important; white-space: nowrap !important; color: #aec9f3 !important; font-size: 10px !important; letter-spacing: .18em !important; }
      :host .composer small:last-child { grid-column: 2 / 4 !important; text-align: right !important; color: #aec9f3 !important; }
    }
    .conversation-pane{position:relative}.chat-breadcrumb{height:42px;display:flex;align-items:center;gap:6px;padding:0 20px;border-bottom:1px solid #edf0f8;color:#6b7a8d;font-size:13px}.chat-breadcrumb a{color:#31577f;text-decoration:none}.chat-breadcrumb strong{color:#c90018;font-weight:700}.conversation-avatar img,.group-avatar img,.details-image img{width:100%;height:100%;display:block;object-fit:cover;border-radius:inherit}.details-image img{border-radius:22px}
     @media(max-width:900px){:host .chat-breadcrumb{height:46px!important;padding:0 22px!important;background:#fff!important;font-size:13px!important}:host .conversation-pane{height:100dvh!important;overflow:hidden!important}:host .conversation-pane .conversation-list{overflow:auto!important;height:calc(100dvh - 46px - 82px - 102px)!important}:host .conversation-avatar img{width:100%!important;height:100%!important;object-fit:cover!important;border-radius:inherit!important}:host .group-avatar.large img{width:100%!important;height:100%!important;object-fit:cover!important;border-radius:inherit!important}}
     .back-button{display:grid!important;width:38px;height:44px;min-width:38px;padding:0;border:0;background:transparent;color:#c90018;font-size:38px;line-height:1;place-items:center;cursor:pointer}.chat-title{border:0;background:transparent;text-align:left;padding:0;color:inherit;cursor:pointer}.chat-actions{position:relative}.menu-trigger{font-size:30px!important;line-height:1;padding:4px 10px!important;cursor:pointer}.chat-menu{position:absolute;z-index:20;top:52px;right:0;width:220px;padding:8px 0;border:1px solid #dfe5f1;border-radius:10px;background:#fff;box-shadow:0 14px 30px rgba(31,55,92,.18)}.chat-menu button{display:block;width:100%;padding:10px 16px;border:0;background:#fff;color:#263d5c;text-align:left;font-size:14px;cursor:pointer}.chat-menu button:hover{background:#eef2ff}.chat-menu-divider{height:1px;margin:7px 0;background:#e6ebf2}.chat-menu button.danger{color:#c62828}.chat-menu button.danger:hover{background:#fff1f1}.details-back{display:none}
    .messenger-shell{grid-template-columns:82px 450px minmax(0,1fr)!important}.details-pane{display:none!important}.chat-header{overflow:visible!important}.group-info-backdrop{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:24px;background:rgba(20,35,62,.35)}.group-info-modal{width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 48px);overflow:auto;padding:24px;border-radius:18px;background:#fff;box-shadow:0 24px 70px rgba(20,35,62,.28)}.group-info-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}.group-info-header h2{margin:0;color:#173a5d;font-size:22px}.group-info-header button{border:0;background:transparent;color:#c90018;font-size:28px;line-height:1;cursor:pointer}.group-photo-editor{display:grid;justify-items:center;margin:0 auto 18px}.group-info-image{width:104px;height:104px;display:grid;place-items:center;border-radius:24px;color:#31577f;font-size:28px;font-weight:700;overflow:hidden}.group-info-image img{width:100%;height:100%;object-fit:cover}.group-photo-actions{display:flex;gap:8px;margin-top:9px}.group-photo-actions button{display:inline-flex;align-items:center;gap:4px;padding:5px 8px;border:1px solid #ccd9e8;border-radius:7px;background:#fff;color:#31577f;font:inherit;font-size:12px;cursor:pointer}.group-photo-actions button span{font-size:16px}.group-photo-actions .delete-group-photo{border-color:#f1b9bd;color:#c90018}.group-name-field{display:grid;gap:7px;margin-bottom:24px;color:#6f7d90;font-size:12px;font-weight:700}.group-name-field input{width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #d6dfec;border-radius:8px;outline:0;color:#173a5d;font-size:17px}.group-section-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;color:#173a5d}.group-section-heading span{color:#6f7d90}.group-members-section{padding:16px 0;border-top:1px solid #edf0f6;border-bottom:1px solid #edf0f6}.group-member-list{display:grid;gap:8px;max-height:290px;overflow:auto;padding-right:3px}.group-member-row{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px;border:1px solid #e4eaf2;border-radius:10px;background:#fbfcfe}.group-member-avatar{width:38px;height:38px;display:grid;place-items:center;border-radius:50%;background:#dceafe;color:#28578b;font-size:12px;font-weight:700}.group-member-copy{min-width:0;display:grid;gap:2px}.group-member-copy strong,.group-member-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.group-member-copy small{color:#70829a;font-size:11px}.member-role{padding:3px 7px;border-radius:10px;background:#e5efff;color:#2563eb;font-size:11px;font-weight:700}.member-menu{position:relative}.member-menu-trigger{display:grid;place-items:center;width:30px;height:30px;padding:0!important;border:0!important;border-radius:50%;background:transparent!important;color:#526b84!important;cursor:pointer}.member-menu-trigger:hover,.member-menu-trigger[aria-expanded=true]{background:#eaf2ff!important;color:#2563eb!important}.member-menu-trigger span{font-size:20px}.member-action-menu{position:absolute;z-index:10;top:32px;right:0;min-width:156px;padding:5px 0;border:1px solid #dce5ef;border-radius:9px;background:#fff;box-shadow:0 8px 22px rgba(24,52,80,.18)}.member-action-menu button{display:block;width:100%;padding:9px 13px;border:0;background:#fff;color:#203b56;text-align:left;font:inherit;font-size:13px;cursor:pointer}.member-action-menu button:hover{background:#f1f6ff}.member-action-menu button.danger{color:#c90018}.member-action-menu button:disabled{opacity:.5;cursor:not-allowed}.empty-members,.add-member-results p{margin:4px 0;color:#70829a;font-size:13px}.add-member-inline{position:relative;margin-top:12px}.add-member-inline input{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #d6dfec;border-radius:8px;outline:0;font:inherit}.add-member-results{margin-top:6px;border:1px solid #dce5ef;border-radius:8px;background:#fff;overflow:hidden}.add-member-results button{width:100%;display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 10px;border:0;border-bottom:1px solid #edf0f6;background:#fff;text-align:left;cursor:pointer}.add-member-results button:last-child{border-bottom:0}.add-member-results button span{width:28px;height:28px;display:grid;place-items:center;border-radius:50%;background:#dceafe;color:#28578b;font-size:10px}.add-member-results button b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}.add-member-results button small{color:#2563eb}.group-settings-option{width:100%;display:flex;justify-content:space-between;margin:18px 0;padding:13px 0;border:0;background:transparent;color:#31577f;text-align:left;font-size:15px;cursor:pointer}.group-info-actions{display:flex;justify-content:flex-end;gap:10px}.add-member-button,.save-button{padding:11px 16px;border-radius:8px;cursor:pointer;font-size:14px}.add-member-button{border:1px solid #c90018;background:#fff;color:#c90018}.save-button{border:1px solid #c90018;background:#c90018;color:#fff}
     .chat-menu{width:240px!important;min-width:240px!important;max-width:calc(100vw - 32px)!important;right:0!important;top:56px!important;overflow:hidden}.chat-menu button,.chat-actions .chat-menu button{width:100%!important;min-height:38px!important;padding:9px 16px!important;font:14px/1.3 Open Sans,Arial,sans-serif!important;color:#263d5c!important;white-space:nowrap!important;text-align:left!important;letter-spacing:0!important}.chat-menu button:hover{background:#eef2ff!important}
       @media(max-width:900px){:host .messenger-shell{grid-template-columns:1fr!important}:host .app-rail{display:none!important}:host .conversation-pane{grid-column:1!important;width:100%!important}:host .chat-pane.mobile-open{grid-column:1!important;width:100%!important}:host .chat-pane.mobile-details-hidden{display:none!important}:host .chat-header{overflow:visible!important}:host .chat-menu{top:52px!important;right:0!important;width:240px!important;min-width:240px!important;max-width:calc(100vw - 24px)!important}:host .group-info-backdrop{align-items:end;padding:0}:host .group-info-modal{width:100%;max-height:88dvh;border-radius:20px 20px 0 0;padding:22px;box-sizing:border-box}:host .group-info-header h2{font-size:20px}:host .group-info-actions{flex-wrap:wrap}:host .group-info-actions button{flex:1;min-width:125px}}
       :host .messenger-shell{grid-template-columns:72px 380px minmax(0,1fr)!important;background:#f4f7fb!important;color:#102a43}.app-rail{background:#f8fafc!important;border-right:1px solid #dbe3ed!important}.rail-brand{padding:20px 0 24px!important;color:#c90018!important}.rail-item{min-height:72px!important;color:#526b84!important}.rail-item.active{border-left-color:#c90018!important;background:#fff!important;color:#c90018!important}.conversation-pane{background:#fff!important;border-right:1px solid #dbe3ed!important}.chat-breadcrumb{height:40px!important;padding:0 18px!important;border-bottom:1px solid #e7edf4!important;background:#fff!important}.pane-header{height:68px!important;padding:0 18px!important;border-bottom:1px solid #e7edf4!important}.pane-header strong{font-size:20px!important;color:#102a43!important}.search-box{height:42px!important;margin:14px 16px!important;border:1px solid #dbe3ed!important;border-radius:8px!important;background:#f8fafc!important}.search-box input{font-size:14px!important;color:#102a43!important}.conversation-list{border-top:1px solid #eef2f7!important}.conversation{grid-template-columns:48px minmax(0,1fr) auto!important;gap:12px!important;padding:12px 16px!important;border-bottom:1px solid #eef2f7!important}.conversation:hover{background:#f8fbff!important}.conversation.selected{background:#edf4ff!important;border-left:3px solid #2563eb!important;padding-left:13px!important}.conversation-avatar{width:48px!important;height:48px!important;border-radius:12px!important}.conversation-copy{gap:4px!important}.conversation-copy strong{font-size:14px!important;color:#102a43!important}.conversation-copy small{font-size:12px!important;color:#63788e!important}.conversation time{font-size:11px!important;color:#6b7f93!important}.chat-pane{grid-template-rows:72px minmax(0,1fr) 88px!important;background:#f7f9fc!important}.chat-header{height:72px!important;padding:0 22px!important;background:#fff!important;border-bottom:1px solid #dbe3ed!important;border-right:0!important}.back-button{color:#2563eb!important;font-size:34px!important}.group-avatar.large{width:44px!important;height:44px!important;border-radius:12px!important}.chat-title{gap:3px!important}.chat-title strong{font-size:18px!important;color:#102a43!important}.chat-title small{font-size:12px!important;color:#20834a!important}.chat-actions{gap:6px!important}.chat-actions button,.chat-actions .call-action,.chat-actions .menu-trigger{width:36px!important;height:36px!important;min-width:36px!important;border-radius:9px!important;background:#f8fafc!important;color:#2563eb!important;font-size:20px!important}.chat-actions button:hover{background:#eaf2ff!important}.message-scroll{padding:28px clamp(24px,5vw,72px)!important;gap:22px!important;background:#f7f9fc!important}.today-pill{background:#e8f0ff!important;color:#42658a!important;font-size:12px!important;font-weight:700!important;letter-spacing:.06em!important}.message-row{gap:10px!important}.message-avatar{width:32px!important;height:32px!important;flex-basis:32px!important;background:#dceafe!important}.sender{color:#526b84!important;font-size:12px!important}.bubble{padding:11px 14px!important;border:1px solid #dce5ef!important;border-radius:12px!important;background:#fff!important;color:#203b56!important;box-shadow:0 2px 8px rgba(31,55,80,.05)!important;font-size:14px!important}.mine .bubble{background:#dbeafe!important;border:1px solid #c7dcf7!important;color:#204f82!important}.message-content time{color:#71869a!important}.composer{grid-template-rows:58px!important;padding:14px 20px!important;background:#fff!important;border-top:1px solid #dbe3ed!important}.composer-icon{border:1px solid #b9cbe0!important;background:#fff!important;color:#2563eb!important}.input-wrap{height:48px!important;border:1px solid #d5e0ec!important;border-radius:10px!important;background:#f8fafc!important}.input-wrap input{font-size:14px!important;color:#102a43!important}.send-button{height:44px!important;border-radius:10px!important;background:#2563eb!important}.group-info-backdrop{z-index:1000!important;background:rgba(16,42,67,.42)!important;backdrop-filter:blur(3px)!important}.group-info-modal{width:min(480px,calc(100vw - 40px))!important;padding:28px!important;border:1px solid #e1e8f0!important;border-radius:16px!important;background:#fff!important;box-shadow:0 24px 70px rgba(16,42,67,.28)!important}.group-info-header{margin-bottom:22px!important}.group-info-header h2{font-size:20px!important;color:#102a43!important}.group-info-header button{width:34px!important;height:34px!important;border-radius:8px!important;background:#f8fafc!important;color:#526b84!important;font-size:24px!important}.group-info-image{width:96px!important;height:96px!important;border-radius:18px!important;margin-bottom:18px!important}.group-name-field{color:#526b84!important}.group-name-field input{border:1px solid #d5e0ec!important;border-radius:9px!important;background:#f8fafc!important}.group-members-section{border-color:#e7edf4!important}.group-section-heading strong{color:#102a43!important}.group-settings-option{margin:18px 0!important;border:1px solid #e1e8f0!important;border-radius:9px!important;padding:13px 14px!important;background:#f8fafc!important;color:#2563eb!important}.add-member-button,.save-button{border-radius:9px!important}.save-button{background:#2563eb!important;border-color:#2563eb!important}
        @media(max-width:900px){:host .messenger-shell{grid-template-columns:1fr!important;background:#f7f9fc!important}:host .app-rail{display:none!important}:host .conversation-pane{display:block!important;grid-column:1!important;width:100%!important;background:#fff!important}:host .chat-pane.mobile-open{grid-column:1!important;width:100%!important}:host .conversation-pane.mobile-hidden{display:none!important}:host .chat-breadcrumb{height:42px!important;padding:0 18px!important}:host .pane-header{height:68px!important;padding:0 18px!important}:host .pane-header strong{font-size:20px!important}:host .search-box{height:46px!important;margin:14px 16px!important}:host .conversation{grid-template-columns:54px minmax(0,1fr) auto!important;padding:13px 16px!important}:host .conversation-avatar{width:54px!important;height:54px!important}:host .conversation-copy strong{font-size:15px!important}:host .chat-pane.mobile-open{grid-template-rows:76px minmax(0,1fr) 112px!important}:host .chat-header{height:76px!important;padding:0 12px!important;background:#fff!important}:host .message-scroll{padding:22px 16px 18px!important;gap:22px!important}:host .bubble{font-size:15px!important;padding:12px 14px!important}:host .composer{height:112px!important;min-height:112px!important;padding:18px 12px!important}:host .input-wrap{height:62px!important;border-radius:18px!important}:host .send-button{width:62px!important;min-width:62px!important;height:62px!important;border-radius:18px!important}:host .group-info-modal{width:100%!important;max-height:88dvh!important;padding:22px!important;border-radius:20px 20px 0 0!important}:host .group-info-image{width:88px!important;height:88px!important}}
       :host .chat-title,:host .chat-title:hover,:host .chat-title:focus,:host .chat-title:active{display:grid!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;outline:none!important;text-decoration:none!important;color:#102a43!important;padding:0!important;margin:0 auto 0 0!important;text-align:left!important}
       :host .chat-title strong{background:transparent!important;box-shadow:none!important;color:#102a43!important;font-weight:700!important}
       :host .chat-title small{background:transparent!important;box-shadow:none!important;color:#20834a!important;font-weight:500!important}
       @media(min-width:901px){
         :host .composer>.composer-icon,:host .composer>.input-wrap,:host .composer>.send-button{display:none!important}
       }
       @media(max-width:900px){
         :host .composer>.input-wrap{display:grid!important;height:62px!important;min-height:62px!important;border:1px solid #c2cada!important;border-radius:18px!important;background:#f5f5f7!important;box-shadow:none!important}
         :host .composer>.send-button{display:grid!important;width:62px!important;min-width:62px!important;height:62px!important;border-radius:18px!important;background:#d90017!important;color:#fff!important;opacity:1!important}
         :host .composer>.send-button:disabled{background:#f0f0f0!important;color:#9ca3af!important}
       }
       :host .chat-pane{grid-template-rows:78px minmax(0,1fr) auto!important}
       .composer{display:block!important;height:auto!important;min-height:0!important;padding:0 0 22px!important;background:#fbfaf9!important;border-top:0!important}
       .composer-card{width:min(1120px,calc(100% - 48px));margin:0 auto 16px;padding:20px 30px;border:1px solid #bdc8d8;border-radius:10px;background:#fff;box-sizing:border-box}
       .composer-label{display:block;margin:0 0 16px 2px;color:#687080;font-size:15px;letter-spacing:.08em}
       .composer-row{display:grid;grid-template-columns:minmax(0,1fr) 60px;align-items:center;gap:10px}
       .composer-card .input-wrap{display:grid;grid-template-columns:40px minmax(0,1fr) auto;grid-template-rows:1fr 28px;height:106px;box-sizing:border-box;padding:12px 14px;border:1px solid #b9c6d9;border-radius:10px;background:#f1eff0}
       .composer-card .input-wrap>button{font-size:23px;color:#111827}
       .composer-card .input-wrap input{grid-column:1 / 4;grid-row:1;height:42px;font-size:20px;color:#334155;background:transparent}
       .composer-card .input-tools{grid-column:1 / 3;grid-row:2;display:flex;align-items:center;gap:12px}
       .composer-card .input-tools button{border:0;background:transparent;color:#111827;font-size:22px;padding:0}
       .composer-card .send-hint{grid-column:3;grid-row:2;align-self:center;color:#687080;font-size:14px;white-space:nowrap}
       .composer-card .send-button{width:60px;height:60px;border-radius:16px;background:#07549a;font-size:28px;box-shadow:0 9px 16px rgba(7,84,154,.2)}
       .composer-card .send-button:disabled{opacity:1;background:#07549a;color:#fff}
       .quick-actions{display:flex;gap:10px;margin-top:14px}
       .quick-actions button{border:0;border-radius:18px;padding:8px 16px;background:#e4e3e4;color:#26364d;font-size:14px}
       .composer>.composer-icon,.composer>.input-wrap,.composer>.send-button{display:none}
       @media(max-width:900px){
         :host .composer{display:grid!important;grid-template-columns:42px minmax(0,1fr) 54px!important;grid-template-rows:72px!important;gap:7px!important;height:112px!important;min-height:112px!important;padding:20px 10px!important;background:#fff!important;border-top:1px solid #c7cdd8!important;box-sizing:border-box!important}
         :host .composer-card{display:none!important}
         :host .composer>.composer-icon,:host .composer>.input-wrap,:host .composer>.send-button{display:grid!important}
         :host .composer>.composer-icon{grid-column:1!important;grid-row:1!important}
         :host .composer>.input-wrap{grid-column:2!important;grid-row:1!important}
         :host .composer>.send-button{grid-column:3!important;grid-row:1!important}
       }
    /* Final isolated composer layout. These rules deliberately override the
       older chat styles so desktop and mobile cannot render each other's UI. */
    @media (min-width: 901px) {
      :host .chat-pane { grid-template-rows: 72px minmax(0, 1fr) 236px !important; }
      :host .composer {
        display: flex !important;
        align-items: flex-end !important;
        min-height: 0 !important;
        height: 236px !important;
        padding: 0 0 20px !important;
        background: #fbfaf9 !important;
        border: 0 !important;
      }
      :host .composer-card {
        display: block !important;
        width: min(1120px, calc(100% - 48px)) !important;
        margin: 0 auto !important;
        padding: 20px 30px !important;
        border: 1px solid #bdc8d8 !important;
        border-radius: 10px !important;
        background: #fff !important;
        box-sizing: border-box !important;
      }
      :host .composer-label { margin: 0 0 16px 1px !important; font-size: 15px !important; }
      :host .composer-row { display: grid !important; grid-template-columns: minmax(0, 1fr) 60px !important; gap: 10px !important; }
      :host .composer-card .input-wrap {
        display: grid !important;
        grid-template-columns: 36px minmax(0, 1fr) auto !important;
        grid-template-rows: 42px 34px !important;
        height: 108px !important;
        padding: 10px 16px !important;
        border: 1px solid #b9c6d9 !important;
        border-radius: 10px !important;
        background: #f1eff0 !important;
        box-sizing: border-box !important;
      }
      :host .composer-card .input-tools {
        display: flex !important;
        grid-column: 1 / 3 !important;
        grid-row: 2 !important;
        align-items: center !important;
        gap: 12px !important;
      }
      :host .composer-card .input-tools button { display: inline-grid !important; place-items: center !important; width: 24px !important; height: 28px !important; }
      :host .composer-card .send-hint { display: block !important; grid-column: 3 !important; grid-row: 2 !important; align-self: center !important; }
      :host .composer-card .send-button { display: grid !important; width: 60px !important; height: 60px !important; min-width: 60px !important; border-radius: 16px !important; background: #07549a !important; color: #fff !important; }
      :host .quick-actions { display: flex !important; margin-top: 14px !important; }
      :host .composer > .composer-icon,
      :host .composer > .input-wrap,
      :host .composer > .send-button { display: none !important; }
    }
    @media (max-width: 900px) {
      :host .chat-pane.mobile-open { grid-template-rows: 76px minmax(0, 1fr) 112px !important; }
      :host .composer-card { display: none !important; }
      :host .composer {
        display: grid !important;
        grid-template-columns: 42px minmax(0, 1fr) 62px !important;
        grid-template-rows: 62px !important;
        align-items: center !important;
        gap: 10px !important;
        height: 112px !important;
        min-height: 112px !important;
        padding: 20px 18px !important;
        background: #fff !important;
        border-top: 1px solid #c7cdd8 !important;
        box-sizing: border-box !important;
      }
      :host .composer > .composer-icon,
      :host .composer > .input-wrap,
      :host .composer > .send-button { display: grid !important; }
      :host .composer > .composer-icon { grid-column: 1 !important; width: 42px !important; height: 42px !important; border: 0 !important; background: transparent !important; box-shadow: none !important; }
      :host .composer > .composer-icon::before { content: '+' !important; font-size: 32px !important; color: #1f2937 !important; }
      :host .composer > .input-wrap { grid-column: 2 !important; grid-template-columns: 42px minmax(0, 1fr) 42px !important; width: 100% !important; height: 62px !important; padding: 0 8px !important; border: 1px solid #c2cada !important; border-radius: 18px !important; background: #f5f5f7 !important; box-sizing: border-box !important; }
      :host .composer > .input-wrap input { display: block !important; height: 60px !important; padding: 0 6px !important; font-size: 18px !important; }
      :host .composer > .send-button { grid-column: 3 !important; width: 62px !important; min-width: 62px !important; height: 62px !important; border-radius: 18px !important; background: #d90017 !important; color: #fff !important; }
      :host .composer > .send-button:disabled { background: #f0f0f0 !important; color: #9ca3af !important; opacity: 1 !important; }
    }
    /* Single responsive composer: the only rendered composer markup. */
    @media (min-width: 901px) {
      :host .composer { display: flex !important; align-items: flex-end !important; height: 236px !important; padding: 0 0 20px !important; background: #fbfaf9 !important; }
      :host .composer > .composer-icon { display: none !important; }
      :host .composer-card { display: block !important; width: min(1120px, calc(100% - 48px)) !important; margin: 0 auto !important; padding: 20px 30px !important; border: 1px solid #bdc8d8 !important; border-radius: 10px !important; background: #fff !important; box-sizing: border-box !important; }
      :host .composer-row { display: grid !important; grid-template-columns: minmax(0, 1fr) 60px !important; gap: 10px !important; }
      :host .composer-card .input-wrap { display: grid !important; grid-template-columns: minmax(0, 1fr) auto !important; grid-template-rows: 46px 38px !important; height: 108px !important; padding: 8px 16px !important; border: 1px solid #b9c6d9 !important; border-radius: 10px !important; background: #f1eff0 !important; box-sizing: border-box !important; }
      :host .input-tools { display: flex !important; grid-column: 1 !important; grid-row: 2 !important; align-items: center !important; gap: 12px !important; }
      :host .input-tools button { display: grid !important; place-items: center !important; width: 22px !important; height: 26px !important; border: 0 !important; background: transparent !important; color: #111827 !important; font-size: 22px !important; padding: 0 !important; }
      :host .send-hint { display: block !important; grid-column: 2 !important; grid-row: 2 !important; align-self: center !important; color: #687080 !important; font-size: 14px !important; white-space: nowrap !important; }
      :host .mobile-attachment { display: none !important; }
      :host .composer-card .send-button { display: grid !important; width: 60px !important; height: 60px !important; min-width: 60px !important; border-radius: 16px !important; background: #07549a !important; color: #fff !important; }
      :host .quick-actions { display: flex !important; gap: 10px !important; margin-top: 14px !important; }
    }
    @media (max-width: 900px) {
      :host .composer { display: grid !important; grid-template-columns: 42px minmax(0, 1fr) 62px !important; grid-template-rows: 62px !important; gap: 10px !important; height: 112px !important; min-height: 112px !important; padding: 20px 18px !important; background: #fff !important; border-top: 1px solid #c7cdd8 !important; box-sizing: border-box !important; }
      :host .composer > .composer-icon { display: grid !important; grid-column: 1 !important; place-items: center !important; width: 42px !important; height: 42px !important; border: 0 !important; background: transparent !important; color: #1f2937 !important; font-size: 32px !important; box-shadow: none !important; }
      :host .composer-card, :host .composer-row { display: contents !important; }
      :host .composer-label, :host .input-tools, :host .send-hint, :host .quick-actions { display: none !important; }
      :host .composer-card .input-wrap { display: grid !important; grid-column: 2 !important; grid-template-columns: 42px minmax(0, 1fr) 42px !important; align-items: center !important; width: 100% !important; height: 62px !important; padding: 0 8px !important; border: 1px solid #c2cada !important; border-radius: 18px !important; background: #f5f5f7 !important; box-sizing: border-box !important; }
      :host .composer-card .input-wrap input { display: block !important; grid-column: 2 !important; grid-row: auto !important; height: 60px !important; padding: 0 6px !important; font-size: 18px !important; }
      :host .composer-card .send-button { display: grid !important; grid-column: 3 !important; place-items: center !important; width: 62px !important; min-width: 62px !important; height: 62px !important; border-radius: 18px !important; background: #d90017 !important; color: #fff !important; }
      :host .composer-card .send-button:disabled { background: #f0f0f0 !important; color: #9ca3af !important; opacity: 1 !important; }
    }
    @media (max-width: 900px) {
      :host .composer > .composer-icon {
        font-size: 0 !important;
      }
      :host .composer > .composer-icon::before {
        content: '+' !important;
        display: block !important;
        font-size: 32px !important;
        line-height: 1 !important;
      }
      :host .composer-card .input-wrap {
        position: relative !important;
        display: block !important;
        grid-column: 2 !important;
        grid-row: 1 !important;
        width: 100% !important;
        height: 62px !important;
        min-height: 62px !important;
        padding: 0 !important;
        overflow: hidden !important;
      }
      :host .composer-card .input-wrap input {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 60px !important;
        box-sizing: border-box !important;
        padding: 0 52px !important;
        font-size: 18px !important;
      }
    }
    @media (min-width: 901px) {
      :host .chat-pane { grid-template-rows: 72px minmax(0, 1fr) 150px !important; }
      :host .composer { height: 150px !important; padding: 0 0 16px !important; }
      :host .composer-card { width: min(1120px, calc(100% - 48px)) !important; padding: 10px 18px !important; }
      :host .composer-row { grid-template-columns: minmax(0, 1fr) 60px !important; }
      :host .composer-card .input-wrap {
        grid-template-rows: 56px 28px !important;
        height: 96px !important;
        padding: 5px 12px !important;
      }
      :host .composer-card .input-wrap input { height: 42px !important; font-size: 18px !important; }
      :host .input-tools { gap: 10px !important; overflow: hidden !important; }
      :host .input-tools .quick-action {
        display: inline-flex !important;
        align-items: center !important;
        width: auto !important;
        height: 28px !important;
        padding: 0 10px !important;
        border: 0 !important;
        border-radius: 14px !important;
        background: #e4e3e4 !important;
        color: #26364d !important;
        font-size: 13px !important;
        white-space: nowrap !important;
      }
      :host .composer-label, :host .send-hint, :host .quick-actions { display: none !important; }
      :host .composer-card .send-button { align-self: center !important; }
    }
    :host .chat-pane { position: relative; }
    :host .message-search-bar {
      position: absolute;
      z-index: 12;
      top: 80px;
      right: 20px;
      display: grid;
      grid-template-columns: 24px minmax(180px, 320px) 32px;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
      border: 1px solid #d5e0ec;
      border-radius: 10px;
      background: #fff;
      box-shadow: 0 10px 24px rgba(16,42,67,.16);
    }
    :host .message-search-bar input { border: 0; outline: 0; font: inherit; }
    :host .message-search-bar button { border: 0; background: transparent; cursor: pointer; }
    :host .message-content { position: relative; }
    :host .message-menu-trigger {
      position: absolute;
      top: -4px;
      right: -28px;
      display: none;
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: 50%;
      background: #fff;
      color: #526b84;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(16,42,67,.12);
    }
    :host .message-row:hover .message-menu-trigger,
    :host .message-row:focus-within .message-menu-trigger,
    :host .message-row.action-open .message-menu-trigger { display: grid; place-items: center; }
    :host .message-actions-menu {
      position: fixed;
      z-index: 100;
      display: grid;
      min-width: 120px;
      max-width: calc(100vw - 16px);
      padding: 6px;
      border: 1px solid #dce5ef;
      border-radius: 9px;
      background: #fff;
      box-shadow: 0 12px 28px rgba(16,42,67,.18);
      overflow-y: auto;
    }
    :host .message-actions-menu button { padding: 8px 10px; border: 0; background: transparent; text-align: left; cursor: pointer; }
    :host .message-actions-menu button:hover { background: #f2f6fb; }
    :host .message-actions-menu .danger { color: #c90018; }
    :host .file-input { display: none !important; }
    :host .encrypted-label { display: inline-flex; align-items: center; gap: 3px; margin-bottom: 4px; color: #16824b; font-size: 10px; font-weight: 700; }
    :host .encrypted-label .material-symbols-outlined { font-size: 12px; }
    :host .composer-encryption-state { display: flex; align-items: center; gap: 5px; margin-top: 5px; color: #60758a; font-size: 11px; }
    :host .composer-encryption-state .material-symbols-outlined { color: #16824b; font-size: 14px; }
    :host .mobile-encryption-state { display: none; }
    @media(max-width:900px) {
      :host .message-search-bar { top: 82px; left: 12px; right: 12px; grid-template-columns: 22px minmax(0,1fr) 32px; }
      :host .message-menu-trigger { display: grid; place-items: center; right: -22px; }
      :host .message-actions-menu { min-width: 116px; }
      :host .composer { position: relative; }
      :host .composer-card > .composer-encryption-state { display: none; }
      :host .mobile-encryption-state { position: absolute; right: 20px; bottom: 3px; display: flex; margin: 0; }
    }
    :host .attachment-card {
      display: grid;
      grid-template-columns: 48px minmax(0, 1fr);
      gap: 2px 12px;
      width: min(360px, 100%);
      padding: 12px;
      border: 1px solid #d5e0ec;
      border-radius: 12px;
      background: #fff;
      color: #203b56;
      text-align: left;
      cursor: pointer;
    }
    :host .attachment-card > span { grid-row: 1 / 3; display: grid; place-items: center; border-radius: 9px; background: #e8f0ff; color: #2563eb; font-size: 11px; font-weight: 800; }
    :host .attachment-card strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    :host .attachment-card small { color: #71869a; }
    :host .message-media { display: block; width: min(420px,100%); max-height: 320px; border-radius: 12px; background: #102337; }
    :host audio.message-media { min-width: 280px; background: transparent; }
    :host .location-card, :host .contact-card { display: grid; grid-template-columns: 42px minmax(0,1fr); gap: 2px 10px; width: min(340px,100%); padding: 12px; border: 1px solid #d5e0ec; border-radius: 12px; background: #fff; color: #203b56; text-decoration: none; }
    :host .location-card > span, :host .contact-card > span { grid-row: 1 / 3; display: grid; place-items: center; font-size: 24px; }
    :host .location-card small, :host .contact-card small { white-space: pre-line; color: #607b94; }
    :host .poll-card, :host .task-card { display: grid; gap: 8px; width: min(380px,100%); padding: 14px; border: 1px solid #d5e0ec; border-radius: 12px; background: #fff; color: #203b56; }
    :host .poll-card > small { color: #607b94; }
    :host .poll-card button { display: flex; justify-content: space-between; gap: 10px; padding: 9px 11px; border: 1px solid #d5e0ec; border-radius: 8px; background: #f7faff; text-align: left; cursor: pointer; }
    :host .poll-card button.voted { border-color: #2878c8; background: #e8f3ff; }
    :host .task-card { grid-template-columns: minmax(0,1fr) auto; align-items: center; }
    :host .task-card p { margin: 5px 0; color: #526b84; white-space: pre-wrap; }
    :host .task-card button { padding: 8px 11px; border: 0; border-radius: 8px; background: #2878c8; color: #fff; cursor: pointer; }
    :host .task-card.completed strong { text-decoration: line-through; color: #6f8090; }
    :host .composer-tools-popover { position: absolute; z-index: 30; left: 20px; bottom: 88px; display: grid; min-width: 150px; padding: 6px; border: 1px solid #d5e0ec; border-radius: 12px; background: #fff; box-shadow: 0 12px 30px rgba(16,42,67,.2); }
    :host .composer-tools-popover button { padding: 9px 12px; border: 0; background: transparent; text-align: left; cursor: pointer; }
    :host .composer-tools-popover button:hover { background: #edf5fd; }
    :host .recording-indicator { position: absolute; left: 82px; bottom: 82px; padding: 7px 11px; border: 0; border-radius: 999px; background: #fff0f2; color: #c90018; cursor: pointer; box-shadow: 0 4px 14px rgba(201,0,24,.15); }
    :host .recording-indicator span { display: inline-block; width: 8px; height: 8px; margin-right: 6px; border-radius: 50%; background: #d5132b; animation: recording-pulse 1s infinite; }
    @keyframes recording-pulse { 50% { opacity: .35; } }
    :host ::ng-deep .bubble code { padding: 1px 4px; border-radius: 4px; background: #e8edf3; font-family: Consolas,monospace; }
    :host ::ng-deep .bubble .mention { color: #07549a; font-weight: 700; }
    :host ::ng-deep .bubble .hashtag { padding: 0; border: 0; background: transparent; color: #2563eb; font: inherit; cursor: pointer; }
    :host .pinned-label { display: block; margin: 0 0 4px; color: #765b00; font-size: 11px; font-weight: 700; }
    :host .scheduled-label, :host .silent-label { display: inline-block; margin: 0 5px 5px 0; padding: 2px 6px; border-radius: 999px; background: #fff3cc; color: #765b00; font-size: 11px; font-weight: 700; }
    :host .silent-label { background: #e8edf3; color: #526b84; }
    :host .chat-view-banner { align-self: center; display: flex; align-items: center; gap: 10px; padding: 7px 12px; border-radius: 999px; background: #e8f0ff; color: #31577f; font-size: 12px; }
    :host .chat-view-banner button { border: 0; background: transparent; color: #c90018; font-weight: 700; cursor: pointer; }
    :host .archive-toggle { display: block; margin: -12px 20px 12px auto; border: 0; background: transparent; color: #07549a; font-weight: 700; cursor: pointer; }
    :host .shared-file-item { display: block; width: 100%; padding: 8px 0; overflow: hidden; border: 0; background: transparent; color: #31577f; text-align: left; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
    :host .call-history-item { display: grid; gap: 3px; margin-bottom: 8px; padding: 8px; border-radius: 8px; background: #edf5fd; color: #31577f; }
    :host .call-history-item small { color: #607b94; }
    :host .add-member-button { text-decoration: none; }
    :host .reply-quote { display: grid; gap: 2px; max-width: 360px; margin-bottom: 5px; padding: 7px 10px; border-left: 3px solid #2878c8; border-radius: 7px; background: #edf5fd; color: #526b84; font-size: 12px; }
    :host .reply-quote strong { color: #07549a; }
    :host .reply-quote span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    :host .reaction-list { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
    :host .reaction-list button { min-height: 32px; padding: 2px 7px; border: 1px solid #d5e0ec; border-radius: 999px; background: #fff; cursor: pointer; }
    @media(max-width:900px) { :host .reaction-list button { min-height: 44px; min-width: 44px; } }
    :host .reaction-list button.mine { border-color: #66a7e8; background: #e8f3ff; }
    :host .composer-reply { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 6px 10px; border-left: 3px solid #2878c8; background: #edf5fd; color: #526b84; font-size: 12px; }
    :host .composer-reply span { display: grid; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    :host .composer-reply strong { color: #07549a; }
    :host .composer-reply button { border: 0; background: transparent; cursor: pointer; }
    :host .typing-indicator { position: absolute; right: 24px; bottom: 82px; color: #607b94; font-size: 12px; font-style: italic; }
    :host .read-only-channel { display: grid; place-items: center; padding: 14px; border-top: 1px solid #d7e0ea; background: #fff; color: #526b84; text-align: center; }
    :host .conversation.community-child { padding-left: 34px !important; border-left: 3px solid #dbe7f5; }
    @media(max-width:900px) { :host .typing-indicator { right: 14px; bottom: 73px; } :host .composer-tools-popover { left: 10px; bottom: 78px; } }
    :host .call-overlay { position: fixed; z-index: 1000; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(4,18,34,.82); }
    :host .call-stage { position: relative; display: grid; grid-template-rows: auto minmax(0,1fr) auto; width: min(980px,100%); height: min(720px,92dvh); overflow: hidden; border-radius: 18px; background: #102337; color: #fff; box-shadow: 0 24px 70px rgba(0,0,0,.45); }
    :host .call-stage header { display: flex; justify-content: space-between; padding: 18px 22px; background: #0a1928; }
    :host .call-stage header span { color: #9fb6ca; }
    :host .video-grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(240px,1fr)); gap: 10px; padding: 10px; overflow: auto; }
    :host .video-tile { position: relative; min-height: 180px; overflow: hidden; border-radius: 12px; background: #1b354c; }
    :host .video-tile video { width: 100%; height: 100%; object-fit: cover; }
    :host .video-tile span { position: absolute; left: 10px; bottom: 8px; padding: 3px 7px; border-radius: 5px; background: rgba(0,0,0,.55); }
    :host .video-tile .participant-controls { position: absolute; right: 10px; top: 10px; display: flex; gap: 5px; }
    :host .video-tile .participant-controls button { padding: 7px 10px; border: 0; border-radius: 7px; background: rgba(255,255,255,.9); color: #17334b; cursor: pointer; }
    :host .audio-only .video-tile { min-height: 220px; background: radial-gradient(circle,#315d80,#142c41); }
    :host .audio-only video { visibility: hidden; }
    :host .meeting-wait { display: grid; place-content: center; justify-items: center; padding: 28px; text-align: center; }
    :host .meeting-wait>span { font-size: 52px; }
    :host .meeting-wait strong { margin-top: 14px; font-size: 24px; }
    :host .meeting-wait p { max-width: 440px; color: #b9ccdc; }
    :host .waiting-room { position: absolute; z-index: 3; top: 68px; right: 12px; width: min(310px,calc(100% - 24px)); max-height: 55%; overflow: auto; padding: 14px; border-radius: 12px; background: #fff; color: #17334b; box-shadow: 0 12px 35px rgba(0,0,0,.4); }
    :host .waiting-room>strong { display: block; margin-bottom: 8px; }
    :host .waiting-room>div { display: grid; grid-template-columns: minmax(0,1fr) auto auto; align-items: center; gap: 6px; padding: 8px 0; border-top: 1px solid #dce5ed; }
    :host .waiting-room button { padding: 6px 9px; border: 0; border-radius: 6px; background: #1876c2; color: #fff; cursor: pointer; }
    :host .waiting-room button.reject { background: #d5132b; }
    :host .meeting-poll-panel { position: absolute; z-index: 4; right: 12px; bottom: 92px; display: grid; gap: 8px; width: min(330px,calc(100% - 24px)); max-height: calc(100% - 175px); overflow: auto; padding: 14px; border-radius: 12px; background: #fff; color: #17334b; box-shadow: 0 12px 35px rgba(0,0,0,.4); box-sizing: border-box; } :host .meeting-poll-panel header { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0; background: transparent; color: inherit; } :host .meeting-poll-panel header span { display: grid; color: inherit; } :host .meeting-poll-panel header small { color: #607b94; } :host .meeting-poll-panel header button { padding: 6px 9px; border: 0; border-radius: 7px; background: #176fba; color: #fff; cursor: pointer; } :host .meeting-poll-panel p { margin: 2px 0; font-weight: 700; } :host .meeting-poll-option { display: flex; justify-content: space-between; gap: 8px; padding: 9px 10px; border: 1px solid #ccd9e5; border-radius: 8px; background: #f7fafc; color: #17334b; text-align: left; cursor: pointer; } :host .meeting-poll-option.voted { border-color: #176fba; background: #e6f3ff; }
    :host .breakout-roster { position: absolute; z-index: 3; top: 68px; left: 12px; width: min(300px,calc(100% - 24px)); max-height: 45%; overflow: auto; padding: 12px; border-radius: 12px; background: #fff; color: #17334b; box-shadow: 0 12px 35px rgba(0,0,0,.4); }
    :host .breakout-roster>strong { display: block; margin-bottom: 7px; } :host .breakout-roster>div { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 0; border-top: 1px solid #dce5ed; } :host .breakout-roster button { padding: 6px 9px; border: 0; border-radius: 6px; background: #1876c2; color: #fff; }
    :host .call-stage footer { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; padding: 14px; background: #0a1928; }
    :host .call-stage footer button { min-width: 92px; padding: 11px 16px; border: 0; border-radius: 999px; background: #fff; cursor: pointer; }
    :host .call-stage footer button:disabled { opacity: .45; cursor: not-allowed; }
    :host .call-stage footer button.off { background: #f5c7cc; }
    :host .call-stage footer .hang-up { background: #d5132b; color: #fff; }
    :host .call-notice { padding: 8px 14px; background: #17334b; color: #d8ebfa; text-align: center; }
    :host .meeting-integration-status { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px 18px; padding: 8px 14px; background: #102f47; color: #d8ebfa; font-size: 13px; } :host .meeting-integration-status span { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; } :host .meeting-integration-status a { color: #77c3ff; } :host .meeting-integration-status button { padding: 5px 10px; border: 0; border-radius: 999px; cursor: pointer; }
    :host .outbox-status { display: flex; align-items: center; gap: 8px; padding: 5px 12px; border-top: 1px solid #d7e1eb; background: #fff8df; color: #6f5310; font-size: 12px; } :host .outbox-status small { margin-right: auto; } :host .outbox-status button { padding: 4px 8px; border: 1px solid #bc8f1c; border-radius: 6px; background: #fff; color: #6f5310; }
    :host .webinar-audience-note { display: flex; justify-content: center; gap: 8px; padding: 9px 14px; background: #17334b; color: #d8ebfa; text-align: center; }
    :host .webinar-audience-note strong { color: #77c3ff; }
    :host .live-caption { position: absolute; z-index: 2; left: 50%; bottom: 86px; max-width: min(680px,90%); transform: translateX(-50%); padding: 9px 14px; border-radius: 8px; background: rgba(0,0,0,.78); color: #fff; text-align: center; }
    :host .live-caption strong { color: #77c3ff; }
    :host .attachment-preview-backdrop { position: fixed; z-index: 1100; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(8,22,38,.72); backdrop-filter: blur(3px); }
    :host .attachment-preview-modal { display: grid; grid-template-rows: auto minmax(0,1fr) auto auto; width: min(920px,100%); height: min(760px,92dvh); overflow: hidden; border-radius: 16px; background: #fff; color: #17243a; box-shadow: 0 24px 70px rgba(0,0,0,.42); }
    :host .attachment-preview-modal>header { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; border-bottom: 1px solid #dce5ed; }
    :host .attachment-preview-modal>header span { display: grid; min-width: 0; } :host .attachment-preview-modal>header strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } :host .attachment-preview-modal>header small { color: #687b8e; }
    :host .attachment-preview-modal>header button { width: 36px; height: 36px; border: 0; border-radius: 8px; background: #edf2f7; font-size: 24px; cursor: pointer; }
    :host .attachment-preview-content { display: grid; place-items: center; min-height: 0; overflow: auto; padding: 16px; background: #eef2f6; }
    :host .attachment-preview-content img, :host .attachment-preview-content video { max-width: 100%; max-height: 100%; object-fit: contain; }
    :host .attachment-preview-content iframe { width: 100%; height: 100%; min-height: 420px; border: 0; background: #fff; }
    :host .attachment-preview-content audio { width: min(620px,100%); } :host .attachment-preview-content pre { width: 100%; min-height: 100%; margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
    :host .attachment-caption { margin: 0; padding: 10px 18px; border-top: 1px solid #dce5ed; }
    :host .attachment-preview-modal>footer { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 18px; border-top: 1px solid #dce5ed; }
    :host .attachment-preview-modal>footer button { padding: 9px 13px; border: 0; border-radius: 7px; background: #176fba; color: #fff; cursor: pointer; }
    :host .rich-media-button { display: block; max-width: min(360px,75vw); padding: 0; overflow: hidden; border: 0; border-radius: 14px; background: transparent; cursor: pointer; }
    :host .rich-media-button img { display: block; max-width: 100%; max-height: 360px; object-fit: contain; }
    :host .rich-media-button.sticker-media img { width: 180px; height: 180px; object-fit: contain; }
    :host .rich-media-button.custom-emoji-media img { width: 56px; height: 56px; object-fit: contain; }
    :host .link-preview { display: grid; gap: 3px; max-width: min(440px,75vw); margin-top: 5px; padding: 10px 12px; overflow: hidden; border-left: 4px solid #2878c8; border-radius: 8px; background: #eaf3fc; color: #204f82; text-decoration: none; }
    :host .link-preview span, :host .link-preview small { overflow: hidden; color: #60778e; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; } :host .link-preview strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    :host .integration-card { display: grid; grid-template-columns: 42px minmax(0,1fr) auto; align-items: center; gap: 10px; max-width: min(480px,80vw); padding: 12px; border: 1px solid #cbd9e8; border-radius: 10px; background: #fff; color: #204f82; text-decoration: none; box-sizing: border-box; } :host .integration-card>span { font-size: 28px; } :host .integration-card div { display: grid; min-width: 0; } :host .integration-card strong, :host .integration-card small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } :host .integration-card small { color: #60778e; } :host .integration-card>b { font-size: 12px; }
    :host .business-card { border-color: #b9dfca; background: #f4fff8; color: #17613a; } :host .business-message { display:flex; gap:10px; max-width:min(480px,80vw); padding:12px 14px; border:1px solid #b9dfca; border-radius:10px; background:#f4fff8; color:#234d37; } :host .business-message>span { font-size:24px; } :host .business-message p { display:grid; gap:3px; margin:0; white-space:pre-wrap; } :host .business-label { display:inline-block; max-width:90px; margin-left:4px; padding:2px 6px; border-radius:999px; background:#e6f7ed; color:#187443; overflow:hidden; text-overflow:ellipsis; vertical-align:middle; font-size:10px; font-style:normal; }
    :host .contact-qr-backdrop { position: fixed; z-index: 1100; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(8,18,32,.62); }
    :host .contact-qr-modal { position: relative; display: grid; justify-items: center; width: min(360px,100%); padding: 28px; border-radius: 18px; background: #fff; color: #17243a; text-align: center; box-sizing: border-box; }
    :host .contact-qr-modal img { width: min(240px,80vw); height: min(240px,80vw); margin: 12px 0; } :host .contact-qr-avatar { width: 58px; height: 58px; display: grid; place-items: center; border-radius: 50%; background: #dceafe; color: #204f82; font-weight: 800; } :host .contact-qr-modal h2 { margin: 10px 0 0; } :host .contact-qr-modal p { color: #60778e; } :host .contact-qr-modal>button:not(.contact-qr-close) { padding: 10px 14px; border: 0; border-radius: 8px; background: #176fba; color: #fff; } :host .contact-qr-close { position: absolute; top: 10px; right: 10px; border: 0; background: transparent; font-size: 20px; }
    :host .chat-lock-screen { position: fixed; z-index: 2000; inset: 0; display: grid; place-items: center; padding: 20px; background: #0b1322; }
    :host .chat-lock-screen form { display: grid; justify-items: center; width: min(380px,100%); padding: 30px; border: 1px solid #304057; border-radius: 18px; background: #111c2e; color: #e5edf7; box-sizing: border-box; } :host .chat-lock-screen form>span { font-size: 46px; } :host .chat-lock-screen h1 { margin: 12px 0 4px; } :host .chat-lock-screen p { color: #a9bad0; text-align: center; } :host .chat-lock-screen input { width: 100%; min-height: 46px; padding: 0 12px; border: 1px solid #4a5e78; border-radius: 8px; background: #17243a; color: #fff; box-sizing: border-box; } :host .chat-lock-screen button { width: 100%; min-height: 44px; margin-top: 12px; border: 0; border-radius: 8px; background: #2878c8; color: #fff; } :host .chat-lock-screen small { margin-top: 10px; color: #ff9da7; }
    :host .chat-lock-screen button.biometric-unlock { border: 1px solid #4a5e78; background: #17243a; }
    :host .meeting-invite-banner { position: sticky; top: 0; z-index: 3; display: flex; align-items: center; gap: 10px; width: min(620px,100%); margin: 0 auto; padding: 10px 12px; border: 1px solid #9ec5f0; border-radius: 10px; background: #edf6ff; color: #204f82; box-sizing: border-box; }
    :host .meeting-invite-banner span { display: grid; margin-right: auto; } :host .meeting-invite-banner button { padding: 8px 10px; border: 0; border-radius: 7px; background: #176fba; color: #fff; cursor: pointer; } :host .meeting-invite-banner .dismiss { background: transparent; color: #526b84; }
    :host .call-history-item button { margin-top: 6px; padding: 5px 8px; border: 1px solid #b9cbe0; border-radius: 6px; background: #fff; color: #176fba; cursor: pointer; }
    :host .messenger-shell.dark-mode { color-scheme: dark; background: #0f172a !important; color: #e5edf7 !important; }
    :host .dark-mode .app-rail, :host .dark-mode .conversation-pane, :host .dark-mode .details-pane, :host .dark-mode .chat-header, :host .dark-mode .composer, :host .dark-mode .composer-card, :host .dark-mode .group-info-modal { background: #111c2e !important; color: #e5edf7 !important; border-color: #304057 !important; }
    :host .dark-mode .chat-pane, :host .dark-mode .message-scroll { background: #0b1322 !important; }
    :host .dark-mode .conversation, :host .dark-mode .chat-menu, :host .dark-mode .composer-tools-popover, :host .dark-mode .attachment-preview-modal { background: #111c2e !important; color: #e5edf7 !important; border-color: #304057 !important; }
    :host .dark-mode .conversation:hover, :host .dark-mode .conversation.selected, :host .dark-mode .chat-menu button:hover, :host .dark-mode .composer-tools-popover button:hover { background: #1a2a42 !important; }
    :host .dark-mode .conversation-copy strong, :host .dark-mode .chat-title strong, :host .dark-mode .pane-header strong, :host .dark-mode .bubble, :host .dark-mode textarea { color: #e5edf7 !important; }
    :host .dark-mode .bubble, :host .dark-mode .input-wrap, :host .dark-mode textarea, :host .dark-mode .search-box { background: #17243a !important; border-color: #3a4c65 !important; }
    :host .dark-mode .mine .bubble { background: #173d68 !important; }
    :host .whiteboard-panel { position: absolute; z-index: 4; inset: 58px 10px 82px; display: grid; grid-template-rows: auto minmax(0,1fr); overflow: hidden; border-radius: 12px; background: #fff; color: #203b56; box-shadow: 0 14px 40px rgba(0,0,0,.35); }
    :host .whiteboard-panel header { display: flex; align-items: center; gap: 10px; padding: 9px 12px; background: #edf5fd; }
    :host .whiteboard-panel header strong { margin-right: auto; }
    :host .whiteboard-panel header label { display: flex; align-items: center; gap: 5px; }
    :host .whiteboard-panel header button { padding: 6px 9px; border: 0; border-radius: 6px; background: #2878c8; color: #fff; cursor: pointer; }
    :host .whiteboard-panel canvas { width: 100%; height: 100%; background: #fff; touch-action: none; cursor: crosshair; }
    :host .skip-chat-link { position: fixed; z-index: 3000; top: 8px; left: 8px; padding: 10px 14px; border-radius: 7px; background: #111827; color: #fff; transform: translateY(-150%); transition: transform .15s; } :host .skip-chat-link:focus { transform: translateY(0); }
    :host .messenger-shell :is(button,a,input,textarea,select):focus-visible { outline: 3px solid #ffbf47 !important; outline-offset: 3px !important; }
    :host .messenger-shell .bubble { font-size: calc(14px * var(--chat-font-scale, 1)) !important; } :host .messenger-shell .input-wrap input, :host .messenger-shell textarea { font-size: calc(16px * var(--chat-font-scale, 1)) !important; } :host .messenger-shell .conversation-copy strong, :host .messenger-shell .chat-title strong { font-size: calc(15px * var(--chat-font-scale, 1)) !important; } :host .messenger-shell .conversation-copy small, :host .messenger-shell .chat-title small, :host .messenger-shell .message-content time { font-size: calc(12px * var(--chat-font-scale, 1)) !important; } :host .messenger-shell .chat-menu button, :host .messenger-shell .composer-tools-popover button, :host .messenger-shell .quick-actions button { font-size: calc(14px * var(--chat-font-scale, 1)) !important; }
    :host .messenger-shell.high-contrast { color-scheme: dark; background: #000 !important; color: #fff !important; } :host .high-contrast :is(.app-rail,.conversation-pane,.chat-pane,.chat-header,.message-scroll,.composer,.composer-card,.conversation,.chat-menu,.composer-tools-popover,.input-wrap,.bubble,.group-info-modal) { border-color: #fff !important; background: #000 !important; color: #fff !important; } :host .high-contrast .mine .bubble, :host .high-contrast .conversation.selected { background: #003b70 !important; } :host .high-contrast :is(strong,small,time,input,textarea,button,a) { color: #fff !important; } :host .high-contrast .send-button { border: 2px solid #fff !important; background: #005fcc !important; }
    :host .messenger-shell.reduced-motion *, :host .messenger-shell.reduced-motion *::before, :host .messenger-shell.reduced-motion *::after { scroll-behavior: auto !important; animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
    @media (prefers-reduced-motion: reduce) { :host .messenger-shell *, :host .messenger-shell *::before, :host .messenger-shell *::after { scroll-behavior: auto !important; animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; } }
    @media(max-width:600px) { :host .call-overlay, :host .attachment-preview-backdrop { padding: 0; } :host .call-stage, :host .attachment-preview-modal { width: 100%; height: 100dvh; border-radius: 0; } :host .call-stage>header { gap: 8px; font-size: 13px; } :host .call-stage>header span { text-align: right; } :host .video-grid { grid-template-columns: 1fr; } :host .waiting-room { top: 62px; max-height: 42%; } :host .meeting-poll-panel { right: 8px; bottom: 142px; width: calc(100% - 16px); max-height: 42%; } :host .call-stage footer { max-height: 132px; overflow-y: auto; } :host .attachment-preview-modal>footer { overflow-x: auto; justify-content: flex-start; } }

    /* Conference and in-call chat treatment, matching the supplied desktop and mobile references. */
    :host .in-call-chat { display: none; }
    @media (min-width: 901px) {
      :host .call-overlay { padding: 0; place-items: stretch; background: #283248; }
      :host .call-stage { width: 100%; height: 100dvh; border-radius: 0; background: #283248; box-shadow: none; }
      :host .call-stage > header { min-height: 76px; margin-right: 400px; padding: 0 34px; align-items: center; background: #283248; font-size: 18px; box-sizing: border-box; }
      :host .call-stage > header strong { display: flex; align-items: center; gap: 14px; font-size: 22px; letter-spacing: -.02em; }
      :host .call-stage > header strong::before { content: '◰'; color: #fff; font-size: 25px; }
      :host .call-stage > header span { color: #e4e9f4; }
      :host .video-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: minmax(190px, 1fr); gap: 14px; margin-right: 400px; padding: 20px 30px 28px; }
      :host .video-tile { min-height: 0; border: 1px solid #f4f6ff; border-radius: 8px; background: #182133; }
      :host .video-tile:first-child { border: 3px solid #1554f6; box-shadow: 0 0 12px rgba(33,91,255,.8); }
      :host .video-tile span { left: 12px; bottom: 12px; padding: 9px 15px; border-radius: 5px; background: rgba(238,241,255,.92); color: #121827; font-size: 15px; font-weight: 600; }
      :host .call-stage > footer { min-height: 94px; margin: 0 400px 26px 0; padding: 14px; background: transparent; }
      :host .call-stage > footer button { display: none; min-width: 62px; height: 62px; padding: 0 16px; border-radius: 14px; background: #f2f3ff; color: #172034; font-size: 0; }
      :host .call-stage > footer button:nth-of-type(-n+5), :host .call-stage > footer .hang-up { display: grid; place-items: center; }
      :host .call-stage > footer button:nth-of-type(-n+5)::after { font-family: 'Material Symbols Outlined'; font-size: 28px; line-height: 1; }
      :host .call-stage > footer button:nth-of-type(1)::after { content: 'mic'; }
      :host .call-stage > footer button:nth-of-type(2)::after { content: 'pause_circle'; }
      :host .call-stage > footer button:nth-of-type(3)::after { content: 'graphic_eq'; }
      :host .call-stage > footer button:nth-of-type(4)::after { content: 'volume_up'; }
      :host .call-stage > footer button:nth-of-type(5)::after { content: 'share'; }
      :host .call-stage > footer .hang-up { min-width: 146px; background: #d41218; color: #fff; font-size: 16px; font-weight: 700; }
      :host .call-stage:not(.chat-open) > header, :host .call-stage:not(.chat-open) > footer { margin-right: 0; }
      :host .call-stage:not(.chat-open) .video-grid { margin-right: 0; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
      :host .in-call-chat { position: absolute; z-index: 8; top: 0; right: 0; bottom: 0; display: grid; grid-template-rows: 88px minmax(0,1fr) 144px; width: 400px; border-left: 1px solid #c8ccdf; background: #faf9ff; color: #171b2b; }
      :host .in-call-chat > header { display: flex; align-items: center; justify-content: space-between; padding: 0 24px; border-bottom: 1px solid #c8ccdf; background: #f4f4ff; color: #111827; }
      :host .in-call-chat > header strong { font-size: 24px; } :host .in-call-chat > header strong span { color: #0f4df1; } :host .in-call-chat > header button { border: 0; background: transparent; color: #34394b; font-size: 32px; cursor: pointer; }
      :host .in-call-chat-messages { display: grid; align-content: start; gap: 20px; overflow: auto; padding: 24px 20px; }
      :host .in-call-chat-messages article { max-width: 88%; } :host .in-call-chat-messages article.mine { justify-self: end; } :host .in-call-chat-messages strong { font-size: 14px; letter-spacing: .04em; } :host .in-call-chat-messages time { margin-left: 8px; color: #41485d; font-size: 13px; } :host .in-call-chat-messages p { margin: 8px 0 0; padding: 12px 15px; border: 1px solid #a9befd; border-radius: 5px; background: #edf0ff; font-size: 15px; line-height: 1.35; } :host .in-call-chat-messages article.mine p { border: 0; background: #1351ec; color: #fff; } :host .in-call-chat-empty { color: #687087; text-align: center; }
      :host .in-call-chat form { position: relative; display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 8px; padding: 18px 20px 34px; border-top: 1px solid #c8ccdf; } :host .in-call-chat textarea { height: 48px; padding: 13px 42px 13px 14px; border: 1px solid #b8c0dc; border-radius: 9px; background: #eef0ff; color: #252a3d; resize: none; box-sizing: border-box; } :host .in-call-chat form > button { width: 46px; border: 0; background: transparent; color: #0d4df4; font-size: 29px; } :host .in-call-chat form > div { position: absolute; left: 28px; bottom: 8px; display: flex; gap: 16px; } :host .in-call-chat form > div button { border: 0; background: transparent; color: #182039; font-size: 21px; }
    }
    @media (max-width: 900px) {
      :host .call-overlay { padding: 0; background: #080a0f; } :host .call-stage { grid-template-rows: 88px minmax(0,1fr) 124px; width: 100%; height: 100dvh; border-radius: 0; background: #080a0f; } :host .call-stage > header { align-items: start; padding: 22px 20px 8px; background: linear-gradient(#1f2128,#686a6f 72%,transparent); } :host .call-stage > header strong { display: grid; font-size: 23px; line-height: 1.1; } :host .call-stage > header span { font-size: 13px; }
      :host .in-call-chat { display: none; } :host .video-grid { grid-template-columns: repeat(4, minmax(92px,1fr)); grid-template-rows: minmax(0,1fr) 94px; gap: 8px; padding: 0 10px 8px; overflow-x: auto; } :host .video-tile { min-width: 92px; min-height: 0; border-radius: 6px; } :host .video-tile:first-child { grid-column: 1 / -1; min-width: 0; border: 1px solid #eee; } :host .video-tile span { left: 8px; bottom: 8px; font-size: 12px; }
      :host .call-stage > footer { flex-wrap: nowrap; gap: 12px; padding: 18px 16px 28px; overflow-x: auto; background: #f5f5fa; } :host .call-stage > footer button { display: none; min-width: 58px; height: 58px; padding: 0; border-radius: 50%; font-size: 0; } :host .call-stage > footer button:nth-of-type(-n+5), :host .call-stage > footer .hang-up { display: grid; place-items: center; } :host .call-stage > footer button:nth-of-type(-n+5)::after { font-family: 'Material Symbols Outlined'; font-size: 25px; line-height: 1; } :host .call-stage > footer button:nth-of-type(1)::after { content: 'mic'; } :host .call-stage > footer button:nth-of-type(2)::after { content: 'pause_circle'; } :host .call-stage > footer button:nth-of-type(3)::after { content: 'graphic_eq'; } :host .call-stage > footer button:nth-of-type(4)::after { content: 'volume_up'; } :host .call-stage > footer button:nth-of-type(5)::after { content: 'share'; } :host .call-stage > footer .hang-up { min-width: 72px; background: #ef493f; } :host .call-stage > footer .hang-up::after { content: 'call_end'; font-family: 'Material Symbols Outlined'; font-size: 28px; }
    }

    /* Keep the composer fixed in the chat layout; long conversations scroll only the message region. */
    :host, :host .messenger-shell { height: 100dvh !important; min-height: 0 !important; overflow: hidden !important; }
    :host .chat-pane { height: 100% !important; min-height: 0 !important; overflow: hidden !important; }
    :host .message-scroll { min-height: 0 !important; overflow-y: auto !important; overscroll-behavior: contain; }
    /* Material-style action symbols: use real controls, never text glyph fallbacks. */
    :host .action-icon { width: 22px !important; height: 22px !important; display: block !important; fill: none !important; stroke: currentColor !important; stroke-width: 2 !important; stroke-linecap: round !important; stroke-linejoin: round !important; }
    :host .chat-actions .call-action svg { width: 25px !important; height: 25px !important; stroke-width: 2.25 !important; }
    :host .send-button .action-icon { width: 26px !important; height: 26px !important; }
    :host .send-button::after { content: none !important; }
    @media (min-width: 901px) {
      :host .composer-card .input-tools { display: flex !important; position: absolute !important; left: 18px !important; right: 18px !important; bottom: 12px !important; align-items: center !important; gap: 6px !important; }
      :host .composer-card .input-wrap::after { content: none !important; }
      :host .composer-card .input-tools button { display: grid !important; place-items: center !important; width: 34px !important; height: 34px !important; padding: 0 !important; border: 0 !important; border-radius: 8px !important; background: transparent !important; color: #34465b !important; cursor: pointer !important; }
      :host .composer-card .input-tools button:hover, :host .composer-card .input-tools button:focus-visible { background: #e7f0fb !important; color: #004495 !important; outline: 2px solid #004495 !important; outline-offset: 1px !important; }
      :host .composer-card .input-tools .action-icon { width: 21px !important; height: 21px !important; }
    }
    @media (max-width: 900px) {
      :host .mobile-attachment .action-icon { width: 22px !important; height: 22px !important; }
      :host .mobile-attachment::before { content: none !important; }
    }
    /* Keep composer controls inside the bordered message box at every viewport. */
    @media (min-width: 901px) {
      :host .composer-card .input-wrap { display: grid !important; grid-template-columns: minmax(0,1fr) !important; grid-template-rows: minmax(0,1fr) 42px !important; height: 116px !important; padding: 0 12px !important; overflow: hidden !important; }
      :host .composer-card .input-wrap textarea { position: static !important; grid-row: 1 !important; width: 100% !important; height: 100% !important; min-height: 0 !important; padding: 15px 4px 8px !important; border: 0 !important; border-bottom: 1px solid #d5dae2 !important; box-sizing: border-box !important; }
      :host .composer-card .input-tools { position: static !important; grid-row: 2 !important; grid-column: 1 !important; display: flex !important; width: 100% !important; min-width: 0 !important; box-sizing: border-box !important; align-items: center !important; gap: 6px !important; min-height: 42px !important; padding: 0 !important; border: 0 !important; overflow-x: auto !important; overflow-y: hidden !important; }
      :host .composer-card .input-tools button { width: 36px !important; height: 34px !important; min-width: 36px !important; flex: 0 0 36px !important; }
    }
    @media (max-width: 900px) {
      :host .composer-card .input-wrap { display: grid !important; grid-template-columns: minmax(0,1fr) !important; grid-template-rows: 42px 32px !important; height: 76px !important; padding: 0 8px !important; overflow: hidden !important; }
      :host .composer-card .input-wrap textarea { position: static !important; grid-row: 1 !important; width: 100% !important; height: 42px !important; min-height: 0 !important; padding: 10px 4px !important; border: 0 !important; border-bottom: 1px solid #d5dae2 !important; box-sizing: border-box !important; }
      :host .composer-card .input-tools { position: static !important; grid-row: 2 !important; grid-column: 1 !important; display: flex !important; width: 100% !important; min-width: 0 !important; box-sizing: border-box !important; align-items: center !important; gap: 3px !important; min-height: 32px !important; padding: 0 !important; border: 0 !important; overflow-x: auto !important; overflow-y: hidden !important; scrollbar-width: none !important; }
      :host .composer-card .input-tools::-webkit-scrollbar { display: none !important; }
      :host .composer-card .input-tools button { width: 30px !important; height: 30px !important; min-width: 30px !important; flex: 0 0 30px !important; }
      :host .composer-card .input-tools .action-icon { width: 19px !important; height: 19px !important; }
    }
    :host .chat-actions .call-action:nth-child(3) { display: grid !important; place-items: center !important; }
    :host .chat-actions .search-action .material-symbols-outlined { font-size: 25px !important; line-height: 1 !important; }

    /* WhatsApp Web inspired group-info side sheet. */
    :host .group-info-backdrop{z-index:1200!important;display:block!important;padding:0!important;background:rgba(0,0,0,.14)!important;backdrop-filter:none!important}
    :host .group-info-modal{position:absolute!important;top:0!important;right:0!important;width:min(580px,100vw)!important;height:100dvh!important;max-height:none!important;box-sizing:border-box!important;padding:0 26px 34px!important;border:0!important;border-radius:0!important;background:#fff!important;box-shadow:-7px 0 26px rgba(11,20,26,.12)!important;overflow-y:auto!important;color:#111b21!important;font-family:Arial,sans-serif!important}
    :host .group-info-header{position:sticky!important;z-index:20!important;top:0!important;display:flex!important;justify-content:flex-start!important;gap:25px!important;height:78px!important;margin:0 -26px!important;padding:0 26px!important;border-bottom:1px solid #e9edef!important;background:#fff!important;box-sizing:border-box!important}
    :host .group-info-header button{width:34px!important;height:34px!important;padding:0!important;border:0!important;border-radius:50%!important;background:transparent!important;color:#111b21!important;font-size:24px!important}.group-info-header h2{font-size:20px!important;font-weight:400!important;color:#111b21!important}
    :host .group-whatsapp-profile{display:grid!important;justify-items:center!important;padding:30px 0 22px!important}.group-photo-editor{margin:0!important;position:relative!important}.group-info-image{width:150px!important;height:150px!important;margin:0!important;border-radius:50%!important;color:#54656f!important;font-size:42px!important}.group-photo-actions{position:absolute!important;right:-12px!important;bottom:-4px!important;margin:0!important;gap:4px!important}.group-photo-actions button{display:grid!important;place-items:center!important;width:34px!important;height:34px!important;padding:0!important;border:0!important;border-radius:50%!important;background:#00a884!important;color:#fff!important;box-shadow:0 2px 7px rgba(0,0,0,.18)!important}.group-photo-actions button span{font-size:18px!important}.group-photo-actions .delete-group-photo{background:#f15c6d!important}
    :host .group-name-field{display:block!important;margin:23px 0 0!important;color:#111b21!important}.group-name-field input{width:auto!important;max-width:100%!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;color:#111b21!important;text-align:center!important;font-size:26px!important;font-weight:400!important}.group-name-field input:focus{outline:1px solid #00a884!important;border-radius:4px!important}.group-whatsapp-profile>p{margin:10px 0 0!important;color:#667781!important;font-size:15px!important}.group-whatsapp-profile>p b{color:#008069!important}
    :host .group-quick-actions{display:flex!important;gap:32px!important;margin-top:20px!important}.group-quick-actions button{display:grid!important;justify-items:center!important;gap:6px!important;width:68px!important;padding:0!important;border:0!important;background:transparent!important;color:#111b21!important;font:inherit!important;cursor:pointer!important}.group-quick-actions button>span{display:grid!important;place-items:center!important;width:56px!important;height:56px!important;border-radius:50%!important;background:#f0f2f5!important;font-size:27px!important}.group-quick-actions button small{font-size:13px!important;color:#3b4a54!important}
    :host .group-about-card{width:100%!important;display:flex!important;align-items:center!important;justify-content:space-between!important;padding:20px 0!important;border:0!important;border-bottom:1px solid #e9edef!important;background:#fff!important;color:#111b21!important;text-align:left!important;font:inherit!important;font-size:17px!important}.group-about-card>span:first-child{max-width:84%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.group-about-card>span:last-child{color:#667781!important}
    :host .group-media-card{padding:22px 0 26px!important;border-bottom:1px solid #e9edef!important}.group-media-card>button{display:grid!important;grid-template-columns:36px minmax(0,1fr) auto!important;align-items:center!important;width:100%!important;padding:0!important;border:0!important;background:#fff!important;color:#111b21!important;text-align:left!important;font:inherit!important;font-size:17px!important;cursor:pointer!important}.group-media-card>button>span{color:#667781!important;font-size:26px!important}.group-media-card>button small{color:#667781!important}.group-media-preview{display:flex!important;gap:8px!important;overflow:hidden!important;margin-top:18px!important}.group-media-preview img{width:92px!important;height:92px!important;flex:0 0 92px!important;border-radius:8px!important;object-fit:cover!important;background:#f0f2f5!important}
    :host .group-option-list{display:grid!important;padding:13px 0!important;border-bottom:1px solid #e9edef!important}.group-option-list button{display:grid!important;grid-template-columns:42px minmax(0,1fr)!important;align-items:center!important;min-height:62px!important;padding:8px 0!important;border:0!important;background:#fff!important;color:#111b21!important;text-align:left!important;font:inherit!important;font-size:17px!important;cursor:pointer!important}.group-option-list button>span:first-child{color:#667781!important;font-size:25px!important}.group-option-list small{display:block!important;margin-top:3px!important;color:#667781!important;font-size:14px!important}
    :host .group-members-section{padding:25px 0 0!important;border:0!important}.group-section-heading{margin-bottom:18px!important}.group-section-heading strong{font-size:16px!important;font-weight:600!important;color:#667781!important}.group-section-heading span{color:#667781!important;font-size:16px!important}.group-member-list{max-height:none!important;gap:0!important;overflow:visible!important;padding:0!important}.group-member-row{grid-template-columns:56px minmax(0,1fr) auto auto!important;min-height:72px!important;gap:12px!important;padding:10px 0!important;border:0!important;border-radius:0!important;background:#fff!important}.group-member-avatar{width:56px!important;height:56px!important;background:#d9fdd3!important;color:#008069!important;font-size:18px!important}.group-member-copy{gap:4px!important}.group-member-copy strong{font-size:17px!important;font-weight:400!important;color:#111b21!important}.group-member-copy small{font-size:14px!important;color:#667781!important}.member-role{align-self:center!important;padding:4px 8px!important;border-radius:4px!important;background:#d9fdd3!important;color:#008069!important;font-size:12px!important}.member-menu{align-self:center!important}.member-menu-trigger{width:38px!important;height:38px!important;color:#667781!important}.member-menu-trigger:hover,.member-menu-trigger[aria-expanded=true]{background:#f0f2f5!important;color:#111b21!important}.member-action-menu{top:38px!important;min-width:180px!important;border:0!important;border-radius:3px!important;box-shadow:0 4px 15px rgba(11,20,26,.24)!important}.member-action-menu button{padding:12px 16px!important;font-size:15px!important}.add-member-inline{margin:8px 0 22px!important}.add-member-inline input{border-color:#d1d7db!important;border-radius:8px!important;padding:12px!important}.add-member-results{border:0!important;box-shadow:0 2px 8px rgba(11,20,26,.15)!important}.group-settings-option{display:none!important}.group-info-actions{justify-content:flex-start!important;margin:0!important;padding:18px 0!important;border-top:1px solid #e9edef!important}.add-member-button{display:none!important}.save-button{padding:10px 22px!important;border:0!important;border-radius:20px!important;background:#00a884!important;color:#fff!important}
    @media(max-width:900px){:host .group-info-modal{width:100vw!important}:host .group-info-header{height:64px!important}:host .group-info-image{width:120px!important;height:120px!important}:host .group-whatsapp-profile{padding-top:22px!important}}
    :host .group-info-field{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:8px;width:min(100%,560px);margin:10px auto;padding:11px 13px;border-radius:10px;background:#f8fafc;text-align:left}.group-info-field>span{display:grid;gap:3px;min-width:0}.group-info-field small{color:#667781;font-size:12px}.group-info-field strong{overflow:hidden;color:#111b21;font-size:15px;font-weight:500;text-overflow:ellipsis;white-space:nowrap}.group-info-field input,.group-info-field textarea,.group-info-field select{width:100%;box-sizing:border-box;border:1px solid #b9d7d3;border-radius:7px;background:#fff;color:#111b21;font:inherit;padding:8px}.group-info-field textarea{resize:vertical}.group-field-edit,.field-save,.field-cancel,.photo-field-editor button{border:0;border-radius:8px;cursor:pointer}.group-field-edit{display:grid;place-items:center;width:34px;height:34px;background:#e8f3f1;color:#008069}.field-save{padding:8px 12px;background:#00a884;color:#fff;font-weight:700}.field-cancel,.photo-field-editor .secondary{padding:8px 10px;background:#edf2f3;color:#425466}.photo-edit{position:absolute;right:0;bottom:2px;border-radius:50%;box-shadow:0 2px 7px rgba(0,0,0,.18)}.photo-field-editor{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin:10px auto}.photo-field-editor .secondary{display:flex;align-items:center;gap:5px}.photo-field-editor .material-symbols-outlined{font-size:18px}.group-info-actions{display:none!important}.conversation-settings button{display:flex;align-items:center;gap:10px;width:100%;padding:12px;border:0;border-radius:8px;background:#f5f8fb;color:#173b5b;font:inherit;text-align:left;cursor:pointer}.conversation-settings button:hover{background:#e8f3f1}.conversation-settings button+button{margin-top:8px}.conversation-settings button span{color:#008069}
    :host .composer-format-popover{left:112px!important;bottom:88px!important;min-width:170px!important}.composer-format-popover button{display:flex!important;align-items:center!important;gap:12px!important}.composer-format-popover button> :is(b,i,s){display:inline-grid;width:20px;text-align:center}.composer-format-popover button.format-active{background:#e5f6f1!important;color:#008069!important}.whatsapp-attach-menu .attach-icon.mention{background:#5965d8}.whatsapp-attach-menu .attach-icon.location{background:#e25c69}.whatsapp-attach-menu .attach-icon.files{background:#3d8fd1}
    /* WhatsApp-like contextual menus in the conversation. */
    :host .chat-menu{top:52px!important;width:255px!important;padding:8px 0!important;border:0!important;border-radius:10px!important;box-shadow:0 4px 18px rgba(11,20,26,.22)!important;background:#fff!important}.chat-menu.context-menu{position:fixed!important;right:auto!important;z-index:1300!important}.chat-menu button,:host .chat-actions .chat-menu button{display:flex!important;align-items:center!important;gap:14px!important;min-height:45px!important;padding:10px 18px!important;background:#fff!important;color:#111b21!important;font:16px/1.3 Arial,sans-serif!important}.chat-menu button span{color:#54656f!important;font-size:21px!important}.chat-menu button:hover{background:#f5f6f6!important}.chat-menu-divider{margin:6px 0!important;background:#e9edef!important}.chat-menu button.danger{color:#d20a3a!important}
    :host .chat-actions > .chat-menu:not(.context-menu){top:calc(100% + 8px)!important;right:0!important;z-index:300!important;max-height:calc(100dvh - 190px)!important;box-sizing:border-box!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain;scrollbar-gutter:stable}
    @media(max-width:900px){:host .chat-actions > .chat-menu:not(.context-menu){top:calc(100% + 6px)!important;max-height:calc(100dvh - 130px)!important}}
    :host .message-actions-menu{min-width:272px!important;padding:8px 0!important;border:0!important;border-radius:10px!important;background:#fff!important;box-shadow:0 5px 20px rgba(11,20,26,.25)!important}.message-actions-menu button{display:grid!important;grid-template-columns:26px minmax(0,1fr)!important;column-gap:15px!important;align-items:center!important;min-height:46px!important;padding:10px 20px!important;color:#111b21!important;font:16px/1.3 Arial,sans-serif!important;white-space:nowrap!important}.message-actions-menu button:hover{background:#f5f6f6!important}.message-actions-menu button::before{display:grid!important;place-items:center!important;width:26px!important;height:26px!important;font-family:'Material Symbols Outlined';font-size:21px;line-height:1;color:#54656f}.message-actions-menu button:nth-child(1)::before{content:'reply'}.message-actions-menu button:nth-child(2)::before{content:'forum'}.message-actions-menu button:nth-child(3)::before{content:'forward'}.message-actions-menu button:nth-child(4)::before{content:'mood'}.message-actions-menu button:nth-child(5)::before{content:'star_outline'}.message-actions-menu button:nth-child(6)::before{content:'push_pin'}.message-actions-menu button:nth-child(7)::before{content:'content_copy'}.message-actions-menu .danger::before{color:#d20a3a}.message-actions-menu .danger{color:#d20a3a!important}
    :host .message-menu-trigger{top:3px!important;right:3px!important;width:30px!important;height:30px!important;border-radius:50%!important;background:rgba(255,255,255,.9)!important;color:#54656f!important;box-shadow:none!important}.message-row.mine .message-menu-trigger{background:rgba(255,255,255,.8)!important}.message-menu-trigger span{font-size:22px!important}
    :host .composer{position:relative!important;z-index:90!important;overflow:visible!important}:host .composer-card .input-wrap{overflow:visible!important}
    :host .composer-card .input-tools .composer-plus-button{display:grid!important;place-items:center!important;border:1px solid #b7cadc!important;border-radius:50%!important;background:#f4f8fc!important;color:#07549a!important;font-size:0!important}.composer-plus-button .material-symbols-outlined{font-size:22px!important;line-height:1}.composer-plus-button[aria-expanded=true]{background:#dbeafe!important;color:#004495!important;box-shadow:inset 0 0 0 1px #07549a!important}
    :host .composer-card .input-tools .format-button.format-active { background: #dbeafe !important; color: #004495 !important; box-shadow: inset 0 0 0 2px #07549a !important; }
    :host .composer-card .composer-editor { grid-column: 1 / 3; grid-row: 1; min-width: 0; min-height: 42px; max-height: 92px; overflow-y: auto; padding: 7px 4px; outline: 0; color: #1f2937; font: inherit; line-height: 1.45; white-space: pre-wrap; word-break: break-word; }
    :host .composer-card .composer-editor:empty::before { content: attr(data-placeholder); color: #7a8494; pointer-events: none; }
    :host .composer-card .composer-editor:focus { outline: 2px solid #b9e5eb; outline-offset: 2px; border-radius: 5px; }
    :host .composer-card .input-wrap { position: relative; }
    :host .mention-picker { position: absolute; z-index: 60; left: 12px; bottom: calc(100% + 8px); display: grid; width: min(340px, calc(100vw - 48px)); max-height: 330px; padding: 8px; border: 1px solid #d8e2ed; border-radius: 12px; background: #fff; box-shadow: 0 12px 28px rgba(16,42,67,.2); box-sizing: border-box; }
    :host .mention-picker > input { width: 100%; padding: 9px 11px; border: 1px solid #c9d5e4; border-radius: 8px; box-sizing: border-box; color: #1f2937; font: inherit; outline: none; }
    :host .mention-picker > input:focus { border-color: #07549a; box-shadow: 0 0 0 2px #dbeafe; }
    :host .mention-options { display: grid; max-height: 238px; margin-top: 6px; overflow-y: auto; }
    :host .mention-options button { display: grid; grid-template-columns: 34px minmax(0, 1fr); grid-template-rows: auto auto; column-gap: 9px; align-items: center; width: 100%; padding: 8px; border: 0; border-radius: 8px; background: transparent; color: #23354a; text-align: left; cursor: pointer; }
    :host .mention-options button:hover, :host .mention-options button.active, :host .mention-options button:focus-visible { background: #edf5fd; outline: none; }
    :host .mention-options button > span { grid-row: 1 / 3; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #dbeafe; color: #07549a; font-size: 11px; font-weight: 800; }
    :host .mention-options strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; }
    :host .mention-options small { overflow: hidden; color: #718096; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
    :host .mention-options p { margin: 12px 8px; color: #718096; font-size: 13px; }
    :host .whatsapp-attach-menu { position:absolute!important; z-index:80!important; left:24px!important; bottom:calc(100% + 8px)!important; display:grid!important; width:205px!important; padding:8px 0!important; border:0!important; border-radius:12px!important; background:#fff!important; box-shadow:0 5px 20px rgba(11,20,26,.22)!important; }
    :host .whatsapp-attach-menu button { display:flex!important; align-items:center!important; gap:14px!important; min-height:45px!important; padding:8px 18px!important; border:0!important; background:#fff!important; color:#25323b!important; font:16px/1.2 Arial,sans-serif!important; text-align:left!important; }
    :host .whatsapp-attach-menu button:hover { background:#f5f6f6!important; }
    :host .attach-icon { display:grid; place-items:center; width:20px; height:20px; border-radius:5px; color:#fff; font-size:15px; font-weight:700; line-height:1; }
    :host .attach-icon.document { background:#7c5cff; } :host .attach-icon.photo { background:#2486f7; } :host .attach-icon.camera { background:#f23d78; } :host .attach-icon.audio { background:#ff6943; } :host .attach-icon.contact { background:#1495dc; border-radius:50%; } :host .attach-icon.poll { background:#f7ae25; } :host .attach-icon.event { background:#ff3f80; } :host .attach-icon.call-link { background:#176fba; } :host .attach-icon.sticker { background:#00b987; border-radius:50%; }
    :host .media-picker { position:absolute; z-index:90; left:max(16px, calc(50% - 360px)); bottom:calc(100% + 12px); width:min(700px, calc(100vw - 32px)); overflow:hidden; border:1px solid #e0e5e8; border-radius:16px; background:#fff; box-shadow:0 8px 28px rgba(11,20,26,.25); }
   :host .media-picker header { display:flex; align-items:center; gap:4px; padding:10px 14px 0; border:0; }
    :host .joined-group-divider { align-self:center; display:flex; align-items:center; gap:7px; max-width:min(520px,90%); margin:2px auto 10px; padding:8px 13px; border-radius:8px; background:#fff7d5; color:#56616a; box-shadow:0 1px 2px rgba(11,20,26,.08); font-size:12px; text-align:center; }
    :host .joined-group-divider span { color:#e5a000; font-size:18px; }
    :host .message-actions-menu button { display:flex!important; grid-template-columns:none!important; align-items:center!important; gap:15px!important; }
    :host .message-actions-menu button::before { display:none!important; }
    :host .message-actions-menu button > span { width:26px; color:#54656f; font-size:21px; }
    :host .message-actions-menu .danger > span { color:#d20a3a; }
    :host .message-menu-divider { height:1px; margin:6px 0; background:#e9edef; }
    :host :is(.chat-menu,.message-actions-menu,.whatsapp-attach-menu,.composer-format-popover,.member-action-menu) > button {
      box-sizing:border-box!important;
      justify-content:flex-start!important;
      justify-items:start!important;
      text-align:left!important;
    }
    :host .media-picker header button { min-height:38px; padding:0 14px; border:0; border-bottom:3px solid transparent; background:transparent; color:#667781; font:600 14px Arial,sans-serif; cursor:pointer; }
    :host .media-picker header button.active { border-bottom-color:#00a884; color:#111b21; } :host .media-picker header .picker-close { margin-left:auto; padding:0 7px; color:#54656f; font-size:26px; font-weight:400; }
    :host .media-picker>label { display:flex; align-items:center; gap:10px; margin:13px 18px; padding:0 13px; border:2px solid #00a884; border-radius:24px; color:#667781; }
    :host .media-picker>label span { font-size:23px; } :host .media-picker>label input { width:100%; height:46px; border:0; outline:0; color:#263238; font:16px Arial,sans-serif; }
    :host .emoji-grid { display:grid; grid-template-columns:repeat(9, 1fr); gap:6px; max-height:290px; padding:4px 20px 18px; overflow:auto; }
    :host .emoji-grid button { display:grid; place-items:center; aspect-ratio:1; border:0; border-radius:8px; background:transparent; font-size:29px; cursor:pointer; } :host .emoji-grid button:hover { background:#f0f2f5; }
    :host .media-library { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; min-height:160px; padding:8px 20px 22px; }
    :host .library-tile { display:grid; place-items:center; gap:8px; min-height:130px; border:1px solid #e1e6e9; border-radius:10px; background:#f7f9fa; color:#40525d; font:14px Arial,sans-serif; cursor:pointer; } :host .library-tile:hover { border-color:#00a884; background:#effaf7; }
    :host .library-tile b { color:#00a884; font-size:34px; } :host .media-picker footer { display:flex; justify-content:center; gap:50px; padding:11px; border-top:1px solid #e9edef; color:#667781; font:700 14px Arial,sans-serif; }
    @media(max-width:900px) { :host .media-picker { left:16px; bottom:98px; } :host .whatsapp-attach-menu { left:16px!important; bottom:90px!important; } :host .emoji-grid { grid-template-columns:repeat(8,1fr); max-height:235px; } }
    @media (max-width: 900px) { :host .composer-card .composer-editor { grid-column: 1; grid-row: 1; height: 42px; min-height: 0; max-height: 42px; padding: 10px 4px; box-sizing: border-box; } }
    :host .unread-badge { display:inline-grid;place-items:center;min-width:18px;height:18px;margin-top:5px;padding:0 4px;border-radius:10px;background:#00a884;color:#fff;font-size:10px;line-height:1;box-sizing:border-box; }
    :host .calls-mode>.conversation-pane,:host .calls-mode>.chat-pane{display:none!important}
    :host .calls-history-page{grid-column:2/-1;min-width:0;display:grid;grid-template-rows:auto auto minmax(0,1fr);overflow:hidden;background:#f7f9fc;color:#102a43;outline:0}
    :host .calls-history-header{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:24px 34px 20px;border-bottom:1px solid #dbe3ed;background:#fff}
    :host .calls-history-header nav{display:flex;gap:7px;margin-bottom:11px;color:#6b7a8d;font-size:13px}:host .calls-history-header nav a{color:#31577f}:host .calls-history-header nav strong{color:#c90018}
    :host .calls-history-header h1{margin:0;font-size:28px}:host .calls-history-header p{margin:5px 0 0;color:#63788e;font-size:14px}
    :host .calls-history-header>button{display:flex;align-items:center;gap:7px;padding:10px 15px;border:1px solid #cbd8e6;border-radius:9px;background:#fff;color:#2563eb;cursor:pointer}:host .calls-history-header>button:disabled{opacity:.55}:host .calls-history-header>button span{font-size:19px}
    :host .calls-history-toolbar{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:16px 34px;border-bottom:1px solid #e3e9f0;background:#fff}
    :host .calls-history-toolbar>label{display:flex;align-items:center;gap:9px;width:min(430px,45%);height:42px;padding:0 13px;border:1px solid #d5e0ec;border-radius:9px;background:#f8fafc;box-sizing:border-box}:host .calls-history-toolbar input{min-width:0;width:100%;border:0;outline:0;background:transparent}
    :host .calls-history-toolbar>div{display:flex;gap:5px;padding:4px;border-radius:10px;background:#eef2f7}:host .calls-history-toolbar>div button{padding:8px 13px;border:0;border-radius:7px;background:transparent;color:#526b84;cursor:pointer}:host .calls-history-toolbar>div button.active{background:#fff;color:#c90018;box-shadow:0 1px 4px #ccd5df}
    :host .calls-history-list{overflow-y:auto;padding:20px 34px}
    :host .call-history-row{display:grid;grid-template-columns:58px minmax(230px,1fr) minmax(170px,auto) auto;gap:17px;align-items:center;margin-bottom:11px;padding:17px 19px;border:1px solid #dfe7ef;border-radius:13px;background:#fff}
    :host .call-history-avatar{position:relative;display:grid;place-items:center;width:54px;height:54px;border-radius:14px;color:#28578b;font-size:13px;font-weight:800}:host .call-history-avatar img{width:100%;height:100%;border-radius:inherit;object-fit:cover}:host .call-history-avatar i{position:absolute;right:-6px;bottom:-5px;display:grid;place-items:center;width:23px;height:23px;border:2px solid #fff;border-radius:50%;background:#2563eb;color:#fff;font-size:13px;font-style:normal}
    :host .call-history-copy{min-width:0}:host .call-history-copy>div{display:flex;align-items:center;gap:7px;min-width:0}:host .call-history-copy strong{overflow:hidden;color:#102a43;text-overflow:ellipsis;white-space:nowrap;font-size:15px}:host .call-kind{padding:3px 7px;border-radius:10px;background:#e8f0ff;color:#315f92;font-size:10px;font-weight:700;text-transform:uppercase}:host .call-history-copy p{display:flex;align-items:center;gap:5px;margin:5px 0 3px;color:#536b85;font-size:13px}:host .call-history-copy p span{color:#667b90;font-size:16px}:host .call-history-copy p span.active-call{color:#18a058}:host .call-history-copy small{display:block;overflow:hidden;color:#7a8da0;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
    :host .call-history-meta{display:grid;text-align:right;color:#435c76;font-size:12px}:host .call-history-meta small{color:#7a8da0}
    :host .call-history-actions{display:flex;gap:7px}:host .call-history-actions button{display:flex;align-items:center;gap:5px;padding:8px 10px;border:1px solid #d5e0ec;border-radius:8px;background:#fff;color:#526b84;cursor:pointer}:host .call-history-actions button.redial{background:#edf4ff;color:#07549a}:host .call-history-actions span.material-symbols-outlined{font-size:18px}
    :host .call-history-state{display:grid;justify-items:center;gap:10px;margin:70px auto;color:#63788e;text-align:center}:host .call-history-state>span{font-size:44px;color:#9bb0c5}:host .call-history-state strong{color:#263d5c}:host .call-history-state p{margin:0}:host .call-history-state button{padding:8px 14px;border:0;border-radius:8px;background:#2563eb;color:#fff}:host .call-history-state.error>span{color:#c90018}:host .spin{animation:call-history-spin 1s linear infinite}@keyframes call-history-spin{to{transform:rotate(360deg)}}
    :host .calls-mobile-nav{display:none}
    @media(max-width:900px){:host .calls-history-page{grid-column:1;grid-template-rows:auto auto minmax(0,1fr) 67px;height:100dvh}:host .calls-history-header{padding:18px 16px 14px}:host .calls-history-header h1{font-size:23px}:host .calls-history-header p{font-size:12px}:host .calls-history-header>button{padding:8px;font-size:0}:host .calls-history-header>button span{font-size:21px}:host .calls-history-toolbar{display:grid;padding:12px 16px;gap:10px}:host .calls-history-toolbar>label{width:100%}:host .calls-history-toolbar>div{width:100%;box-sizing:border-box}:host .calls-history-toolbar>div button{flex:1;padding:8px 5px;font-size:11px}:host .calls-history-list{padding:12px 12px 22px}:host .call-history-row{grid-template-columns:49px minmax(0,1fr) auto;gap:12px;padding:14px 12px}:host .call-history-avatar{width:47px;height:47px}:host .call-history-meta{grid-column:2;text-align:left}:host .call-history-actions{grid-column:3;grid-row:1/3;display:grid}:host .call-history-actions button{width:39px;height:36px;justify-content:center;padding:0}:host .call-history-actions button>span:last-child{display:none}:host .calls-mobile-nav{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid #dbe3ed;background:#fff}:host .calls-mobile-nav :is(a,button){display:grid;place-items:center;align-content:center;gap:2px;border:0;background:#fff;color:#526b84;text-decoration:none;font:11px Open Sans,Arial,sans-serif}:host .calls-mobile-nav :is(a,button) span{font-size:21px}:host .calls-mobile-nav .active{color:#c90018}:host .call-kind{font-size:9px}}

    /* Premium enterprise messenger visual specification. Functionality stays unchanged. */
    :host{--enterprise-ink:#071426;--enterprise-muted:#4b5563;--enterprise-line:#c9ced6;--enterprise-canvas:#f5f7f9;--enterprise-blue:#082b73;font-family:Arial,"Helvetica Neue",sans-serif!important}
    :host .messenger-shell{background:var(--enterprise-canvas)!important;color:#171a1f!important}
    :host .messenger-shell.chat-open{display:grid!important;grid-template-columns:1fr!important;padding:70px clamp(24px,6vw,120px)!important;box-sizing:border-box!important}
    :host .chat-open>.app-rail,:host .chat-open>.conversation-pane,:host .chat-open>.details-pane{display:none!important}
    :host .chat-open>.chat-pane{display:grid!important;grid-column:1!important;grid-template-rows:100px minmax(0,1fr) 88px!important;width:min(1120px,100%)!important;height:calc(100dvh - 140px)!important;min-height:620px!important;margin:auto!important;overflow:hidden!important;border:1px solid var(--enterprise-line)!important;border-radius:10px!important;background:#fff!important;box-shadow:none!important}
    :host .chat-open .chat-header{height:100px!important;min-height:100px!important;padding:0 34px!important;border:0!important;border-bottom:1px solid var(--enterprise-line)!important;background:#f8f9fb!important;box-sizing:border-box!important}
    :host .chat-open .back-button{display:grid!important;place-items:center!important;width:34px!important;height:44px!important;color:#343a40!important;font-size:42px!important}
    :host .chat-open .group-avatar.large{width:54px!important;height:54px!important;border-radius:10px!important}
    :host .chat-open .chat-title strong{color:#171a1f!important;font-size:25px!important;font-weight:500!important}
    :host .chat-open .chat-title small{color:#4b5563!important;font-size:14px!important}
    :host .chat-open .chat-title i{background:#21b47e!important}
    :host .chat-open .chat-actions{gap:14px!important}
    :host .chat-open .chat-actions>.call-action,:host .chat-open .chat-actions>.menu-trigger{width:42px!important;height:42px!important;border:0!important;border-radius:0!important;background:transparent!important;color:#30343a!important}
    :host .chat-open .chat-actions>.search-action{display:none!important}
    :host .chat-open .chat-actions svg{width:25px!important;height:25px!important;stroke:currentColor!important;fill:none!important;stroke-width:1.8!important}
    :host .chat-open .message-scroll{padding:42px 30px 28px!important;gap:28px!important;background:#fff!important}
    :host .chat-open .today-pill{display:flex!important;align-items:center!important;gap:20px!important;width:100%!important;padding:0!important;background:transparent!important;color:#62666d!important;font-size:13px!important;font-weight:600!important;letter-spacing:.06em!important}
    :host .chat-open .today-pill::before,:host .chat-open .today-pill::after{content:"";height:1px;flex:1;background:#cfd3d9}
    :host .chat-open .message-row{width:min(84%,900px)!important;max-width:none!important;gap:18px!important}
    :host .chat-open .message-row.mine{width:min(78%,900px)!important;align-self:flex-end!important}
    :host .chat-open .message-avatar{width:50px!important;height:50px!important;flex:0 0 50px!important;border-radius:10px!important;background:#e5e7eb!important;color:#374151!important}
    :host .chat-open .sender{margin:0 0 7px 4px!important;color:#20242a!important;font-size:14px!important;font-weight:600!important}
    :host .chat-open .bubble{padding:20px!important;border:1px solid #c9ced6!important;border-radius:10px!important;background:#eef0f2!important;color:#292d33!important;box-shadow:0 1px 3px rgba(0,0,0,.08)!important;font-size:17px!important;line-height:1.45!important}
    :host .chat-open .mine .bubble{border-color:var(--enterprise-ink)!important;background:var(--enterprise-ink)!important;color:#fff!important}
    :host .chat-open .message-content time{margin:7px 4px 0!important;color:#343a40!important;font-size:13px!important}
    :host .chat-open .attachment-card{min-width:320px!important;padding:15px!important;border:1px solid var(--enterprise-line)!important;border-radius:9px!important;background:#eef0f2!important;color:#252a31!important;box-shadow:0 1px 3px rgba(0,0,0,.08)!important}
    :host .chat-open .composer{grid-template-columns:48px minmax(0,1fr) 64px!important;grid-template-rows:64px!important;height:88px!important;min-height:88px!important;padding:11px 28px!important;border-top:1px solid var(--enterprise-line)!important;background:#fff!important;box-sizing:border-box!important}
    :host .chat-open .composer-card{display:contents!important}
    :host .chat-open .input-wrap{height:58px!important;border:1px solid #bfc5ce!important;border-radius:14px!important;background:#f3f4f6!important}
    :host .chat-open .composer-editor{font-size:17px!important}
    :host .chat-open .send-button{width:64px!important;height:64px!important;border-radius:15px!important;background:var(--enterprise-ink)!important;color:#fff!important}
    :host .chat-open .composer-icon{border:0!important;color:#343a40!important}

    :host .request-center-mode>.app-rail,:host .request-center-mode>.chat-pane,:host .request-center-mode>.details-pane{display:none!important}
    :host .request-center-mode>.conversation-pane{display:block!important;grid-column:1/-1!important;width:min(1120px,calc(100% - 64px))!important;height:calc(100dvh - 140px)!important;margin:70px auto!important;overflow:hidden!important;border:1px solid var(--enterprise-line)!important;border-radius:10px!important;background:#fff!important}

    :host .calls-mode{display:block!important;padding:0!important;background:var(--enterprise-canvas)!important}
    :host .calls-mode>.app-rail{display:none!important}
    :host .calls-history-page{display:grid!important;grid-template-rows:auto auto minmax(0,1fr)!important;width:100%!important;height:100dvh!important;padding:34px 50px!important;box-sizing:border-box!important;background:var(--enterprise-canvas)!important}
    :host .calls-history-header{padding:0 0 28px!important;border:0!important;background:transparent!important}
    :host .calls-history-header nav{display:none!important}
    :host .calls-history-header h1{color:var(--enterprise-ink)!important;font-size:40px!important;font-weight:700!important}
    :host .calls-history-header p{color:#4c5158!important;font-size:16px!important}
    :host .calls-history-header>button{border-color:var(--enterprise-line)!important;background:#fff!important;color:var(--enterprise-ink)!important}
    :host .calls-history-toolbar{justify-content:flex-end!important;padding:0 0 28px!important;border:0!important;background:transparent!important}
    :host .calls-history-toolbar>label{margin-right:auto!important;background:#fff!important}
    :host .calls-history-toolbar>div{gap:10px!important;padding:0!important;background:transparent!important}
    :host .calls-history-toolbar>div button{min-width:112px!important;padding:12px 18px!important;border:1px solid var(--enterprise-line)!important;border-radius:15px!important;background:#fff!important;color:#40444b!important;font-weight:600!important}
    :host .calls-history-toolbar>div button.active{border-color:var(--enterprise-ink)!important;background:var(--enterprise-ink)!important;color:#fff!important;box-shadow:none!important}
    :host .calls-history-list{padding:0!important;overflow:auto!important;border:1px solid var(--enterprise-line)!important;border-radius:12px!important;background:#fff!important}
    :host .call-history-columns{display:grid;grid-template-columns:64px minmax(300px,1fr) 180px 130px;gap:16px;padding:20px 30px;border-bottom:1px solid var(--enterprise-line);color:#454950;font-size:13px;font-weight:700;text-transform:uppercase}
    :host .call-history-columns span:first-child{grid-column:1/3}:host .call-history-columns span:nth-child(2){grid-column:3}:host .call-history-columns span:last-child{grid-column:4}
    :host .call-history-row{grid-template-columns:64px minmax(300px,1fr) 180px 130px!important;gap:16px!important;margin:0!important;padding:22px 30px!important;border:0!important;border-bottom:1px solid #d8dce2!important;border-radius:0!important;background:#fff!important}
    :host .call-history-row:last-child{border-bottom:0!important}
    :host .call-history-avatar{width:52px!important;height:52px!important;border-radius:10px!important}
    :host .call-history-avatar i{right:auto!important;bottom:auto!important;left:-1px!important;top:-1px!important;width:52px!important;height:52px!important;border:0!important;border-radius:10px!important;background:rgba(219,234,254,.9)!important;color:var(--enterprise-ink)!important}
    :host .call-history-avatar img+:is(i){opacity:0;transition:opacity .2s}:host .call-history-row:hover .call-history-avatar img+:is(i){opacity:.88}
    :host .call-history-copy strong{color:var(--enterprise-ink)!important;font-size:22px!important;font-weight:500!important}
    :host .call-kind,:host .call-history-copy small{display:none!important}
    :host .call-history-copy p{margin:5px 0 0!important;font-size:15px!important}
    :host .call-history-meta{text-align:left!important;color:#2f343b!important;font-size:14px!important}
    :host .call-history-actions{justify-content:flex-end!important}
    :host .call-history-actions button{border:0!important;background:transparent!important;color:#33383f!important}
    :host .call-history-actions button:first-child{display:none!important}
    :host .call-history-actions button>span:last-child{display:none!important}

    @media(max-width:900px){
      :host .messenger-shell.chat-open{padding:0!important}
      :host .chat-open>.chat-pane{grid-template-rows:114px minmax(0,1fr) 120px!important;width:100%!important;height:100dvh!important;min-height:0!important;margin:0!important;border:0!important;border-radius:0!important}
      :host .chat-open .chat-header{grid-template-columns:42px 58px minmax(0,1fr) 145px!important;height:114px!important;min-height:114px!important;padding:0 28px!important;gap:14px!important}
      :host .chat-open .back-button{width:42px!important;font-size:48px!important}
      :host .chat-open .group-avatar.large{width:58px!important;height:58px!important;border-radius:14px!important}
      :host .chat-open .chat-title strong{max-width:none!important;font-size:29px!important}
      :host .chat-open .chat-title small{font-size:16px!important}
      :host .chat-open .chat-actions>.call-action,:host .chat-open .chat-actions>.menu-trigger{width:38px!important;min-width:38px!important;height:44px!important;font-size:29px!important}
      :host .chat-open .message-scroll{padding:52px 30px 28px!important;gap:30px!important;background:#f7f8fa!important}
      :host .chat-open .today-pill{width:auto!important;padding:8px 18px!important;border-radius:22px!important;background:#eceeef!important;font-size:16px!important;font-weight:400!important;letter-spacing:0!important}
      :host .chat-open .today-pill::before,:host .chat-open .today-pill::after{display:none!important}
      :host .chat-open .message-row{width:84%!important;max-width:84%!important}
      :host .chat-open .message-row.mine{width:82%!important;max-width:82%!important}
      :host .chat-open .message-avatar{display:none!important}
      :host .chat-open .sender{display:none!important}
      :host .chat-open .bubble{padding:17px 20px!important;border-radius:7px!important;background:#fff!important;font-size:20px!important;line-height:1.4!important}
      :host .chat-open .mine .bubble{background:var(--enterprise-ink)!important}
      :host .chat-open .message-content time{font-size:15px!important}
      :host .chat-open .composer{grid-template-columns:54px minmax(0,1fr) 78px!important;grid-template-rows:78px!important;height:120px!important;min-height:120px!important;padding:20px 30px!important;gap:14px!important}
      :host .chat-open .input-wrap{height:78px!important;border-radius:15px!important}
      :host .chat-open .composer-editor{font-size:20px!important}
      :host .chat-open .send-button{width:78px!important;height:78px!important;border-radius:20px!important}

      :host .request-center-mode>.conversation-pane{grid-column:1!important;width:100%!important;height:100dvh!important;margin:0!important;border:0!important;border-radius:0!important}

      :host .calls-history-page{grid-template-rows:auto auto minmax(0,1fr)!important;height:100dvh!important;padding:40px 0 0!important;background:#f7f8fa!important}
      :host .calls-history-header{padding:0 30px 34px!important}
      :host .calls-history-header::before{content:"‹";display:block;margin-bottom:36px;color:#353a40;font-size:52px;font-weight:300;line-height:.7}
      :host .calls-history-header h1{font-size:41px!important;font-weight:500!important}
      :host .calls-history-header p,:host .calls-history-header>button{display:none!important}
      :host .calls-history-toolbar{display:block!important;padding:0 30px!important;border-bottom:1px solid #d5d9df!important}
      :host .calls-history-toolbar>label{position:absolute!important;top:35px!important;right:28px!important;width:48px!important;height:48px!important;padding:0!important;border:0!important;background:transparent!important}
      :host .calls-history-toolbar>label input{display:none!important}
      :host .calls-history-toolbar>label span{font-size:36px!important}
      :host .calls-history-toolbar>div{justify-content:flex-start!important;gap:36px!important}
      :host .calls-history-toolbar>div button{display:none!important;min-width:0!important;padding:0 0 17px!important;border:0!important;border-bottom:3px solid transparent!important;border-radius:0!important;background:transparent!important;color:#3e4248!important;font-size:28px!important;font-weight:400!important}
      :host .calls-history-toolbar>div button:nth-child(1),:host .calls-history-toolbar>div button:nth-child(2){display:block!important}
      :host .calls-history-toolbar>div button.active{border-bottom-color:var(--enterprise-ink)!important;background:transparent!important;color:#111!important}
      :host .calls-history-list{border:0!important;border-radius:0!important;background:#fff!important}
      :host .calls-history-list::before{content:"TODAY";padding:18px 30px!important;border-bottom:1px solid #d5d9df!important;background:#f7f8fa!important;font-size:16px!important;letter-spacing:.05em!important}
      :host .call-history-row{grid-template-columns:88px minmax(0,1fr) 52px!important;min-height:156px!important;padding:20px 30px!important;box-sizing:border-box!important}
      :host .call-history-avatar{width:86px!important;height:86px!important;border-radius:15px!important}
      :host .call-history-avatar i{display:none!important}
      :host .call-history-copy strong{font-size:27px!important}
      :host .call-history-copy p{font-size:20px!important}
      :host .call-history-meta{grid-column:3!important;grid-row:1!important;align-self:start!important;text-align:right!important;font-size:18px!important}
      :host .call-history-meta small{display:none!important}
      :host .call-history-actions{grid-column:3!important;grid-row:1!important;align-self:end!important;display:block!important}
      :host .call-history-actions button.redial{display:grid!important;width:48px!important;height:48px!important;place-items:center!important}
      :host .call-history-actions button.redial span{font-size:31px!important}
      :host .calls-mobile-nav{display:none!important}
    }

    /* Responsive messenger layout layer. Color values use the office palette;
       the final theme section below supplies the shared semantic tokens. */
    :host {
      --candy-pink:#1f4f6d;
      --candy-pink-soft:#dce8ef;
      --candy-lilac:#f2f5f7;
      --candy-bubble:#e9eff3;
      --candy-purple:#536979;
      --candy-ink:#172b3a;
      font-family:Arial,"Helvetica Neue",sans-serif!important;
    }
    :host .messenger-shell,
    :host .messenger-shell.chat-open {
      display:grid!important;
      grid-template-columns:100px 400px minmax(0,1fr)!important;
      width:100%!important;
      height:100dvh!important;
      min-height:0!important;
      padding:0!important;
      overflow:hidden!important;
      background:var(--candy-lilac)!important;
      color:var(--candy-ink)!important;
      box-sizing:border-box!important;
    }
    :host .chat-open>.app-rail,
    :host .chat-open>.conversation-pane {display:flex!important}
    :host .chat-open>.conversation-pane {display:block!important}
    :host .app-rail {
      grid-column:1!important;
      display:flex!important;
      width:100px!important;
      background:#e7edf1!important;
      border-right:1px solid #cbd7df!important;
    }
    :host .rail-brand {
      display:grid!important;
      width:100%!important;
      height:100px!important;
      padding:0!important;
      place-items:center!important;
      color:var(--candy-pink)!important;
    }
    :host .rail-brand span {font-size:38px!important}
    :host .rail-brand img {display:block!important;width:46px!important;height:46px!important;object-fit:contain!important}
    :host .rail-item {
      position:relative!important;
      min-height:105px!important;
      color:var(--candy-purple)!important;
      gap:8px!important;
    }
    :host .rail-item>span {font-size:28px!important}
    :host .rail-item small {font-size:14px!important}
    :host .rail-item.active {
      border:0!important;
      background:transparent!important;
      color:var(--candy-pink)!important;
    }
    :host .rail-item.active::before {
      content:"";position:absolute;left:9px;top:18px;bottom:18px;width:5px;
      border-radius:4px;background:var(--candy-pink);
    }
    :host .rail-avatar {margin-bottom:29px!important}
    :host .conversation-pane {
      grid-column:2!important;
      width:400px!important;
      height:100dvh!important;
      overflow:hidden!important;
      border:0!important;
      border-right:1px solid #cbd7df!important;
      background:#fff!important;
      box-sizing:border-box!important;
    }
    :host .chat-breadcrumb,
    :host .conversation-tabs {display:none!important}
    :host .pane-header {
      display:flex!important;
      height:54px!important;
      padding:0 22px!important;
      border:0!important;
      border-bottom:1px solid #d9e0e8!important;
      background:#fff!important;
      box-sizing:border-box!important;
    }
    :host .pane-title-breadcrumb {display:flex;align-items:center;gap:9px;margin-right:auto;font-size:16px;line-height:1;color:#172033}
    :host .pane-title-breadcrumb a {color:inherit;text-decoration:none}
    :host .pane-title-breadcrumb a:hover,
    :host .pane-title-breadcrumb a:focus-visible {color:#2563a8;text-decoration:underline;text-underline-offset:4px}
    :host .pane-title-breadcrumb span {color:#5f6f82;font-weight:400}
    :host .pane-title-breadcrumb strong {font-size:inherit!important;color:#2563a8!important;font-weight:700!important}
    :host .mobile-list-identity {display:none}
    :host .pane-header .list-back,
    :host .pane-header button[aria-label="Search all messages"] {display:none!important}
    :host .new-chat-trigger {display:none!important}
    :host .search-box {
      height:58px!important;
      margin:0 29px 18px!important;
      padding:0 21px!important;
      gap:14px!important;
      border:0!important;
      border-radius:31px!important;
      background:#e8eef2!important;
      color:var(--candy-purple)!important;
      box-sizing:border-box!important;
    }
    :host .search-box svg {width:25px!important;height:25px!important;stroke:currentColor;fill:none;stroke-width:2}
    :host .search-box input {font-size:17px!important;color:var(--candy-ink)!important}
    :host .conversation-list {
      height:calc(100dvh - 176px)!important;
      padding:10px 14px 20px!important;
      overflow-y:auto!important;
      border:0!important;
      box-sizing:border-box!important;
    }
    :host .conversation {
      grid-template-columns:62px minmax(0,1fr) auto!important;
      gap:13px!important;
      min-height:90px!important;
      margin:0 0 4px!important;
      padding:13px 15px!important;
      border:0!important;
      border-radius:20px!important;
      background:#fff!important;
      box-sizing:border-box!important;
    }
    :host .conversation.selected {
      padding-left:15px!important;
      border-left:5px solid var(--candy-pink)!important;
      border-radius:20px!important;
      background:#edf2f5!important;
    }
    :host .conversation-avatar {
      width:58px!important;height:58px!important;border-radius:50%!important;
      color:#17253b!important;font-size:18px!important;
    }
    :host .conversation-copy {gap:6px!important}
    :host .conversation-copy strong {font-size:17px!important;color:var(--candy-ink)!important}
    :host .conversation-copy small {font-size:16px!important;color:var(--candy-purple)!important}
    :host .conversation time {align-self:start;padding-top:6px;color:var(--candy-purple)!important;font-size:13px!important}
    :host .unread-badge {background:var(--candy-pink)!important}
    :host .mobile-chat-nav {display:none!important}

    :host .chat-open>.chat-pane,
    :host .chat-pane {
      grid-column:3!important;
      display:grid!important;
      grid-template-rows:100px minmax(0,1fr) 100px!important;
      width:100%!important;
      height:100dvh!important;
      min-height:0!important;
      margin:0!important;
      overflow:hidden!important;
      border:0!important;
      border-radius:0!important;
      background:#f8fafb!important;
      box-shadow:none!important;
    }
    :host .chat-header,
    :host .chat-open .chat-header {
      display:flex!important;
      height:100px!important;
      min-height:100px!important;
      padding:0 28px!important;
      gap:14px!important;
      border:0!important;
      border-bottom:1px solid #cbd7df!important;
      background:#f8fafb!important;
      box-sizing:border-box!important;
    }
    :host .back-button {display:none!important}
    :host .group-avatar.large,
    :host .chat-open .group-avatar.large {width:50px!important;height:50px!important;border-radius:50%!important}
    :host .chat-title {gap:5px!important}
    :host .chat-title strong,
    :host .chat-open .chat-title strong {font-size:20px!important;font-weight:700!important;color:var(--candy-ink)!important}
    :host .chat-title small,
    :host .chat-open .chat-title small {font-size:14px!important;color:var(--candy-purple)!important}
    :host .chat-actions,
    :host .chat-open .chat-actions {gap:22px!important}
    :host .chat-actions>.call-action,
    :host .chat-actions>.menu-trigger,
    :host .chat-open .chat-actions>.call-action,
    :host .chat-open .chat-actions>.menu-trigger {
      display:grid!important;width:34px!important;min-width:34px!important;height:42px!important;
      padding:0!important;place-items:center!important;border:0!important;background:transparent!important;
      color:var(--candy-purple)!important;
    }
    :host .chat-actions svg {width:25px!important;height:25px!important;stroke:currentColor!important;fill:none!important;stroke-width:2!important}
    :host .chat-actions .search-action {display:none!important}
    :host .menu-trigger {font-size:0!important}
    :host .menu-trigger::after {content:none!important}
    :host .menu-trigger .material-symbols-outlined {font-size:28px!important;line-height:1!important}
    :host .message-scroll,
    :host .chat-open .message-scroll {
      min-height:0!important;
      padding:32px clamp(30px,5vw,80px) 26px!important;
      gap:28px!important;
      overflow-y:auto!important;
      background:#f8fafb!important;
    }
    :host .today-pill,
    :host .chat-open .today-pill {
      width:auto!important;margin:0 auto 3px!important;padding:8px 16px!important;
      border-radius:18px!important;background:#e9eff3!important;color:var(--candy-purple)!important;
      font-size:13px!important;font-weight:400!important;letter-spacing:0!important;
    }
    :host .today-pill::before,:host .today-pill::after {display:none!important}
    :host .message-row,
    :host .chat-open .message-row {width:min(78%,820px)!important;max-width:none!important;gap:12px!important}
    :host .message-row.mine,
    :host .chat-open .message-row.mine {width:min(72%,760px)!important;max-width:none!important;align-self:flex-end!important}
    :host .message-avatar,
    :host .chat-open .message-avatar {width:38px!important;height:38px!important;flex:0 0 38px!important;border-radius:50%!important}
    :host .sender,
    :host .chat-open .sender {margin:0 0 6px 10px!important;color:var(--candy-purple)!important;font-size:14px!important;font-weight:400!important}
    :host .bubble,
    :host .chat-open .bubble {
      padding:17px 20px!important;border:0!important;border-radius:28px 28px 28px 2px!important;
      background:var(--candy-bubble)!important;color:#233746!important;box-shadow:none!important;
      font-size:17px!important;line-height:1.45!important;
    }
    :host .mine .bubble,
    :host .chat-open .mine .bubble {
      border:0!important;border-radius:28px 28px 2px 28px!important;
      background:var(--candy-pink)!important;color:#fff!important;
      box-shadow:0 3px 7px rgba(31,79,109,.18)!important;
    }
    :host .message-content time,
    :host .chat-open .message-content time {margin:6px 10px 0!important;color:var(--candy-purple)!important;font-size:12px!important}
    :host .message-image {border:0!important;border-radius:26px!important}
    :host .composer,
    :host .chat-open .composer {
      display:block!important;height:100px!important;min-height:100px!important;padding:16px 30px!important;
      border-top:0!important;background:#f8fafb!important;box-sizing:border-box!important;
    }
    :host .composer-card {display:block!important;width:100%!important}
    :host .composer-row {display:grid!important;grid-template-columns:minmax(0,1fr) 58px!important;gap:12px!important;align-items:center!important}
    :host .input-wrap,
    :host .chat-open .input-wrap {
      position:relative!important;display:block!important;height:64px!important;padding:0!important;
      overflow:visible!important;border:1px solid #cbd7df!important;border-radius:34px!important;background:#fff!important;
    }
    :host .composer-editor,
    :host .chat-open .composer-editor {
      display:block!important;width:100%!important;height:62px!important;min-height:62px!important;max-height:62px!important;
      padding:20px 62px 16px 72px!important;overflow:hidden!important;border:0!important;box-sizing:border-box!important;
      color:var(--candy-ink)!important;font-size:16px!important;line-height:1.4!important;
    }
    :host .input-tools {position:absolute!important;inset:0!important;display:block!important;pointer-events:none!important}
    :host .input-tools>button {display:none!important}
    :host .input-tools>.composer-plus-button {
      position:absolute!important;left:16px!important;top:14px!important;display:grid!important;width:34px!important;height:34px!important;
      place-items:center!important;border:2px solid var(--candy-pink)!important;border-radius:50%!important;
      background:transparent!important;color:var(--candy-pink)!important;pointer-events:auto!important;
    }
    :host .send-button,
    :host .send-button:disabled,
    :host .chat-open .send-button {
      display:grid!important;width:52px!important;min-width:52px!important;height:52px!important;margin:0!important;padding:0!important;
      place-items:center!important;border:0!important;border-radius:50%!important;background:var(--candy-pink)!important;
      color:#fff!important;opacity:1!important;box-shadow:0 4px 10px rgba(31,79,109,.18)!important;
    }
    :host .send-button .action-icon {width:29px!important;height:29px!important;stroke:currentColor!important;fill:none!important;stroke-width:2!important}

    @media(max-width:900px) {
      :host .messenger-shell,
      :host .messenger-shell.chat-open {grid-template-columns:1fr!important;width:100vw!important;background:#f8fafb!important}
      :host .app-rail,:host .details-pane {display:none!important}
      :host .conversation-pane,
      :host .chat-open>.conversation-pane {
        grid-column:1!important;width:100%!important;height:100dvh!important;border:0!important;background:#f8fafb!important;
      }
      :host .conversation-pane.mobile-hidden {display:none!important}

      :host .chat-pane {display:none!important}
      :host .chat-pane.mobile-open,
      :host .chat-open>.chat-pane {
        grid-column:1!important;display:grid!important;grid-template-rows:115px minmax(0,1fr) 123px!important;
        width:100%!important;height:100dvh!important;border:0!important;background:#fff!important;
      }
      :host .chat-header,
      :host .chat-open .chat-header {
        display:grid!important;grid-template-columns:64px 72px minmax(0,1fr) auto!important;
        height:115px!important;min-height:115px!important;padding:0 27px!important;gap:13px!important;background:#f8fafb!important;
      }
      :host .back-button,
      :host .chat-open .back-button {
        display:grid!important;width:54px!important;height:54px!important;padding:0!important;place-items:center!important;
        border:0!important;background:transparent!important;color:var(--candy-pink)!important;font-size:0!important;
      }
      :host .back-button::after {content:"arrow_back";font-family:"Material Symbols Outlined";font-size:40px!important}
      :host .group-avatar.large,
      :host .chat-open .group-avatar.large {width:70px!important;height:70px!important;border-radius:50%!important}
      :host .chat-title strong,
      :host .chat-open .chat-title strong {max-width:260px!important;font-size:30px!important}
      :host .chat-title small,
      :host .chat-open .chat-title small {font-size:21px!important}
      :host .chat-actions,:host .chat-open .chat-actions {gap:9px!important;min-width:0!important}
      :host .chat-actions>.call-action,:host .chat-actions>.menu-trigger,
      :host .chat-open .chat-actions>.call-action,:host .chat-open .chat-actions>.menu-trigger {width:46px!important;min-width:46px!important;height:54px!important}
      :host .chat-actions svg {width:33px!important;height:33px!important}
      :host .menu-trigger .material-symbols-outlined {font-size:32px!important}
      :host .message-scroll,
      :host .chat-open .message-scroll {
        padding:44px 29px 30px!important;gap:30px!important;background:#fff!important;
      }
      :host .today-pill,:host .chat-open .today-pill {padding:10px 24px!important;font-size:19px!important;font-weight:700!important}
      :host .message-row,
      :host .chat-open .message-row {width:82%!important;max-width:82%!important;gap:14px!important}
      :host .message-row.mine,
      :host .chat-open .message-row.mine {width:82%!important;max-width:82%!important}
      :host .message-avatar,
      :host .chat-open .message-avatar {display:grid!important;width:54px!important;height:54px!important;flex:0 0 54px!important;align-self:end!important}
      :host .sender {display:none!important}
      :host .bubble,
      :host .chat-open .bubble {padding:22px 29px!important;border-radius:30px 30px 30px 2px!important;font-size:27px!important;line-height:1.45!important}
      :host .mine .bubble,
      :host .chat-open .mine .bubble {border-radius:30px 30px 2px 30px!important}
      :host .message-content time,
      :host .chat-open .message-content time {margin:8px 8px 0!important;font-size:17px!important}
      :host .message-image {border-radius:28px!important}
      :host .composer,
      :host .chat-open .composer {
        height:123px!important;min-height:123px!important;padding:20px 28px!important;border-top:1px solid #cbd7df!important;background:#f8fafb!important;
      }
      :host .composer-row {grid-template-columns:minmax(0,1fr) 72px!important;gap:13px!important}
      :host .input-wrap,
      :host .chat-open .input-wrap {height:82px!important;border-radius:43px!important}
      :host .composer-editor,
      :host .chat-open .composer-editor {height:80px!important;min-height:80px!important;max-height:80px!important;padding:25px 65px 20px 80px!important;font-size:27px!important}
      :host .input-tools>.composer-plus-button {left:24px!important;top:22px!important;width:36px!important;height:36px!important}
      :host .send-button,:host .send-button:disabled,:host .chat-open .send-button {width:72px!important;min-width:72px!important;height:72px!important}
      :host .send-button .action-icon {width:38px!important;height:38px!important}
    }

    @media(max-width:560px) {
      :host .chat-pane.mobile-open,:host .chat-open>.chat-pane {grid-template-rows:82px minmax(0,1fr) 88px!important}
      :host .chat-header,:host .chat-open .chat-header {grid-template-columns:41px 52px minmax(0,1fr) auto!important;height:82px!important;min-height:82px!important;padding:0 16px!important;gap:8px!important}
      :host .back-button,:host .chat-open .back-button {width:38px!important;height:45px!important}
      :host .back-button::after {font-size:30px!important}
      :host .group-avatar.large,:host .chat-open .group-avatar.large {width:50px!important;height:50px!important}
      :host .chat-title strong,:host .chat-open .chat-title strong {max-width:145px!important;font-size:20px!important}
      :host .chat-title small,:host .chat-open .chat-title small {font-size:15px!important}
      :host .chat-actions>.call-action,:host .chat-actions>.menu-trigger,:host .chat-open .chat-actions>.call-action,:host .chat-open .chat-actions>.menu-trigger {width:31px!important;min-width:31px!important;height:42px!important}
      :host .chat-actions svg {width:25px!important;height:25px!important}
      :host .menu-trigger .material-symbols-outlined {font-size:27px!important}
      :host .message-scroll,:host .chat-open .message-scroll {padding:32px 18px 20px!important;gap:22px!important}
      :host .today-pill,:host .chat-open .today-pill {padding:8px 18px!important;font-size:14px!important}
      :host .message-row,:host .chat-open .message-row,:host .message-row.mine,:host .chat-open .message-row.mine {width:86%!important;max-width:86%!important}
      :host .message-avatar,:host .chat-open .message-avatar {width:38px!important;height:38px!important;flex-basis:38px!important}
      :host .bubble,:host .chat-open .bubble {padding:16px 20px!important;border-radius:22px 22px 22px 2px!important;font-size:19px!important}
      :host .mine .bubble,:host .chat-open .mine .bubble {border-radius:22px 22px 2px 22px!important}
      :host .message-content time,:host .chat-open .message-content time {font-size:12px!important}
      :host .composer,:host .chat-open .composer {height:88px!important;min-height:88px!important;padding:13px 16px!important}
      :host .composer-row {grid-template-columns:minmax(0,1fr) 52px!important;gap:8px!important}
      :host .input-wrap,:host .chat-open .input-wrap {height:62px!important}
      :host .composer-editor,:host .chat-open .composer-editor {height:60px!important;min-height:60px!important;max-height:60px!important;padding:18px 52px 14px 58px!important;font-size:19px!important}
      :host .input-tools>.composer-plus-button {left:15px!important;top:14px!important;width:32px!important;height:32px!important}
      :host .send-button,:host .send-button:disabled,:host .chat-open .send-button {width:52px!important;min-width:52px!important;height:52px!important}
      :host .send-button .action-icon {width:29px!important;height:29px!important}
    }

    /* Keep the existing Calls and request-center destinations independent from
       the chat-only reference skin. */
    :host .messenger-shell.calls-mode {display:grid!important;grid-template-columns:100px minmax(0,1fr)!important;padding:0!important}
    :host .calls-mode>.app-rail {display:flex!important;grid-column:1!important}
    :host .calls-mode>.conversation-pane,
    :host .calls-mode>.chat-pane {display:none!important}
    :host .calls-mode>.calls-history-page {display:grid!important;grid-column:2!important;width:100%!important;height:100dvh!important}
    :host .messenger-shell.request-center-mode {display:grid!important;grid-template-columns:100px minmax(0,1fr)!important;padding:0!important}
    :host .request-center-mode>.app-rail {display:flex!important;grid-column:1!important}
    :host .request-center-mode>.chat-pane,
    :host .request-center-mode>.details-pane {display:none!important}
    :host .request-center-mode>.conversation-pane {
      display:block!important;grid-column:2!important;width:100%!important;height:100dvh!important;
      margin:0!important;border:0!important;border-radius:0!important;
    }
    @media(max-width:900px) {
      :host .messenger-shell.calls-mode {grid-template-columns:1fr!important}
      :host .calls-mode>.calls-history-page {grid-column:1!important}
      :host .call-history-columns {display:none!important}
      :host .messenger-shell.request-center-mode {grid-template-columns:1fr!important}
      :host .request-center-mode>.app-rail {display:none!important}
      :host .request-center-mode>.conversation-pane {width:100%!important;height:100dvh!important;margin:0!important;border:0!important;border-radius:0!important}
    }

    /* Reference popup menus and full emoji tray. */
    :host .chat-menu {width:268px!important;padding:9px 0!important;border:1px solid #e2e5e7!important;border-radius:14px!important;overflow-y:auto!important;background:#fff!important;box-shadow:0 5px 20px rgba(11,20,26,.18)!important}
    :host .chat-menu button {gap:14px!important;min-height:45px!important;padding:9px 18px!important;color:#202124!important;font-size:16px!important}
    :host .chat-menu button>.material-symbols-outlined:first-child {width:24px!important;flex:0 0 24px!important;color:#111b21!important;font-size:22px!important}
    :host .chat-menu .chat-menu-label {min-width:0!important;flex:1!important;color:inherit!important;font:inherit!important;white-space:nowrap!important}
    :host .chat-menu .chat-menu-chevron {width:18px!important;margin-left:auto!important;color:#111b21!important;font-size:18px!important}
    :host .chat-menu-divider {height:1px!important;margin:6px 15px!important;background:#e4e7e9!important}
    :host .chat-menu.context-menu {max-height:calc(100dvh - 16px)!important}

    :host .whatsapp-attach-menu {width:205px!important;padding:8px 0!important;border:1px solid #e2e5e7!important;border-radius:13px!important}
    :host .whatsapp-attach-menu button {gap:14px!important;min-height:45px!important;padding:8px 18px!important;color:#24292f!important}
    :host .whatsapp-attach-menu .attach-icon {width:20px!important;height:20px!important;flex:0 0 20px!important;border-radius:4px!important;color:#fff!important;font-size:16px!important;font-weight:400!important}
    :host .whatsapp-attach-menu .attach-icon.contact,
    :host .whatsapp-attach-menu .attach-icon.sticker {border-radius:50%!important}

    :host .media-picker {left:clamp(14px,4vw,46px)!important;bottom:calc(100% + 12px)!important;width:min(700px,calc(100vw - 32px))!important;height:min(605px,calc(100dvh - 155px))!important;display:grid!important;grid-template-rows:auto auto minmax(0,1fr) 50px!important;border-radius:17px!important}
    :host .media-picker .emoji-category-tabs {display:grid!important;grid-template-columns:repeat(9,minmax(38px,1fr)) 34px!important;gap:3px!important;padding:10px 17px 0!important}
    :host .media-picker .emoji-category-tabs button {display:grid!important;place-items:center!important;min-width:0!important;height:38px!important;padding:0!important;color:#687076!important;font-size:23px!important;font-weight:400!important}
    :host .media-picker .emoji-category-tabs button.active {border-bottom:3px solid #00a884!important;color:#111b21!important}
    :host .media-picker .emoji-category-tabs .picker-close {border-bottom-color:transparent!important;font-size:25px!important}
    :host .media-picker>label {height:52px!important;margin:10px 18px 12px!important;border:2px solid #00a884!important;border-radius:28px!important}
    :host .media-picker>label input {height:48px!important}
    :host .emoji-scroll {min-height:0!important;overflow-y:auto!important;scrollbar-color:#c4c8ca transparent!important}
    :host .emoji-section h3 {margin:10px 20px 5px!important;color:#667079!important;font:600 16px Arial,sans-serif!important}
    :host .emoji-section .emoji-grid {display:grid!important;grid-template-columns:repeat(12,minmax(38px,1fr))!important;gap:4px!important;max-height:none!important;padding:3px 18px 8px!important;overflow:visible!important}
    :host .emoji-section .emoji-grid button {min-width:0!important;font-size:30px!important}
    :host .media-picker footer {display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:0!important;padding:0!important;border-top:1px solid #e4e7e9!important}
    :host .media-picker footer button {border:0!important;background:#fff!important;color:#687076!important;font:600 14px Arial,sans-serif!important;cursor:pointer!important}
    :host .media-picker footer button.active {background:#f4f5f5!important;color:#111b21!important}
    :host .composer-emoji-button .action-icon {width:22px!important;height:22px!important}
    @media(max-width:900px) {
      :host .media-picker {left:16px!important;bottom:calc(100% + 8px)!important;width:calc(100vw - 32px)!important;height:min(540px,calc(100dvh - 135px))!important}
      :host .emoji-section .emoji-grid {grid-template-columns:repeat(8,minmax(34px,1fr))!important}
    }
    @media(max-width:560px) {
      :host .media-picker {left:8px!important;width:calc(100vw - 16px)!important;height:min(470px,calc(100dvh - 115px))!important}
      :host .media-picker .emoji-category-tabs {grid-template-columns:repeat(9,minmax(28px,1fr))!important;padding-inline:8px!important}
      :host .media-picker .emoji-category-tabs .picker-close {display:none!important}
      :host .emoji-section .emoji-grid {grid-template-columns:repeat(7,minmax(32px,1fr))!important;padding-inline:10px!important}
      :host .emoji-section .emoji-grid button {font-size:26px!important}
    }

    /* Balanced padding around every composer action. */
    :host .composer-card .input-tools {
      gap:8px!important;
      padding:4px 52px 6px 4px!important;
    }
    :host .composer-card .input-tools>.composer-plus-button,
    :host .composer-card .input-tools>.composer-toolbar-action {
      width:36px!important;height:36px!important;min-width:36px!important;flex-basis:36px!important;
      margin:0!important;padding:6px!important;box-sizing:border-box!important;
    }
    :host .composer-card .input-tools>button:disabled {opacity:.42!important;cursor:not-allowed!important}
    :host .composer-character-count {
      position:absolute;right:15px;bottom:10px;z-index:2;color:#78838b;font:11px/1 Arial,sans-serif;pointer-events:none;
    }
    :host .composer-character-count.near-limit {color:#b26a00;font-weight:700}
    :host .composer-character-count.at-limit {color:#c62828}
    :host .whatsapp-attach-menu button:disabled {opacity:.45!important;background:#fff!important;cursor:not-allowed!important}

    /* emoji-picker-element supplies the complete current Unicode emoji data,
       search, skin tones, recents, and categories used by major chat apps. */
    :host .media-picker {grid-template-rows:auto auto minmax(0,1fr) 50px!important}
    :host .full-emoji-picker-host {grid-row:1/4;min-width:0;min-height:0;overflow:hidden;background:#fff}
    :host .full-emoji-picker-host>.complete-emoji-picker {display:block;width:100%!important;height:100%!important}
    :host .emoji-loading {display:grid;height:100%;margin:0;place-items:center;color:#667781;font:14px Arial,sans-serif}
    :host .media-picker>.picker-close.floating {position:absolute;top:8px;right:8px;z-index:4;width:32px;height:32px;border:0;border-radius:50%;background:rgba(255,255,255,.94);color:#54656f;font-size:25px;line-height:1;cursor:pointer;box-shadow:0 1px 5px rgba(11,20,26,.16)}
    :host .rich-media-header {display:flex;align-items:center;min-height:54px;padding:0 22px;border-bottom:1px solid #e9edef;color:#111b21}
    @media(max-width:900px) {
      :host .composer-card .input-tools {gap:7px!important;padding:4px 48px 6px 4px!important}
    }
    @media(max-width:560px) {
      :host .composer-card .input-tools {gap:5px!important;padding:2px 42px 4px 2px!important}
      :host .composer-card .input-tools>.composer-plus-button,
      :host .composer-card .input-tools>.composer-toolbar-action {width:30px!important;height:30px!important;min-width:30px!important;flex-basis:30px!important;padding:5px!important}
      :host .composer-character-count {right:10px;bottom:8px;font-size:9px}
    }

    /* Professional office palette: a calm navy/slate system that is visually
       distinct from WhatsApp green, Teams purple, and the former candy skin. */
    :host {
      --office-primary:#1f4f6d;
      --office-primary-strong:#173a52;
      --office-primary-soft:#dce8ef;
      --office-line:#cbd7df;
      --office-ink:#172b3a;
      --office-muted:#536979;
      --office-hover:#e3ebf0;
      --office-danger:#b42318;
    }
    :host .rail-item:hover {background:#dce5eb!important;color:var(--office-primary-strong)!important}
    :host .conversation:hover {background:#edf2f5!important}
    :host .chat-actions button:hover {background:var(--office-primary-soft)!important}
    :host .message-avatar,
    :host .chat-open .message-avatar {background:#d9e4eb!important;color:var(--office-primary-strong)!important}
    :host .composer-card .input-tools>.composer-toolbar-action {color:var(--office-muted)!important}
    :host .chat-menu,
    :host .whatsapp-attach-menu,
    :host .media-picker {border-color:var(--office-line)!important;background:#fff!important;box-shadow:0 10px 28px rgba(23,58,82,.18)!important}
    :host .chat-menu button,
    :host .whatsapp-attach-menu button {background:#fff!important;color:var(--office-ink)!important}
    :host .chat-menu button>.material-symbols-outlined:first-child,
    :host .chat-menu .chat-menu-chevron {color:var(--office-primary-strong)!important}
    :host .chat-menu button:hover,
    :host .whatsapp-attach-menu button:hover {background:var(--office-hover)!important}
    :host .chat-menu-divider,
    :host .media-picker footer {border-color:var(--office-line)!important;background-color:var(--office-line)!important}
    :host .chat-menu button.danger {color:var(--office-danger)!important}
    :host .attach-icon.document,
    :host .attach-icon.photo,
    :host .attach-icon.camera,
    :host .attach-icon.audio,
    :host .attach-icon.contact,
    :host .attach-icon.poll,
    :host .attach-icon.event,
    :host .attach-icon.sticker,
    :host .attach-icon.mention,
    :host .attach-icon.location,
    :host .attach-icon.files {background:var(--office-primary)!important}
    :host .whatsapp-attach-menu button:nth-child(even) .attach-icon {background:#58778a!important}
    :host .media-picker .emoji-category-tabs button.active {border-bottom-color:var(--office-primary)!important;color:var(--office-primary-strong)!important}
    :host .media-picker>label {border-color:var(--office-primary)!important}
    :host .media-picker footer button.active {background:var(--office-primary-soft)!important;color:var(--office-primary-strong)!important}
    :host .full-emoji-picker-host>.complete-emoji-picker {
      --border-color:var(--office-line);
      --button-hover-background:var(--office-hover);
      --indicator-color:var(--office-primary);
      --input-border-color:#7895a7;
      --outline-color:var(--office-primary);
    }
    :host .group-info-modal,
    :host .chat-settings-dialog {border-color:var(--office-line)!important;background:#f8fafb!important;color:var(--office-ink)!important;box-shadow:0 24px 70px rgba(23,58,82,.22)!important}
    :host .group-info-header,
    :host .chat-settings-dialog>header {border-color:var(--office-line)!important;background:#f8fafb!important}
    :host .group-info-header h2,
    :host .group-member-copy strong,
    :host .group-info-field strong {color:var(--office-ink)!important}
    :host .group-photo-actions button {background:var(--office-primary)!important;color:#fff!important}
    :host .group-name-field input:focus {outline-color:var(--office-primary)!important}
    :host .group-whatsapp-profile>p b {color:var(--office-primary)!important}
    :host .group-member-avatar,
    :host .member-role {background:var(--office-primary-soft)!important;color:var(--office-primary-strong)!important}
    :host .member-menu-trigger:hover,
    :host .member-menu-trigger[aria-expanded="true"] {background:var(--office-primary-soft)!important;color:var(--office-primary-strong)!important}
    :host .group-info-field input,
    :host .group-info-field textarea,
    :host .group-info-field select,
    :host .add-member-inline input {border-color:var(--office-line)!important;color:var(--office-ink)!important}
    :host .group-field-edit,
    :host .conversation-settings button:hover {background:var(--office-primary-soft)!important;color:var(--office-primary-strong)!important}
    :host .field-save,
    :host .save-button {background:var(--office-primary)!important;color:#fff!important}
    :host .conversation-settings button span {color:var(--office-primary)!important}
    :host .composer-format-popover button.format-active {background:var(--office-primary-soft)!important;color:var(--office-primary-strong)!important}
    :host .media-picker header button.active {border-bottom-color:var(--office-primary)!important;color:var(--office-primary-strong)!important}
    :host .library-tile:hover {border-color:var(--office-primary)!important;background:#edf3f6!important}
    :host .library-tile b {color:var(--office-primary)!important}
    :host :is(button,a,input,textarea,[contenteditable="true"]):focus-visible {outline:3px solid #86a3b5!important;outline-offset:2px!important}

    /* Final composer layout: one contained row on wide screens, with the
       editor, actions, counter, and send control sharing the same baseline. */
    :host .chat-pane,
    :host .chat-open>.chat-pane {grid-template-rows:100px minmax(0,1fr) auto!important}
    :host .composer,
    :host .chat-open .composer {
      display:block!important;height:auto!important;min-height:94px!important;
      padding:13px 28px!important;border-top:1px solid var(--office-line)!important;
      background:#f8fafb!important;box-sizing:border-box!important;
    }
    :host .composer-card {display:block!important;width:100%!important}
    :host .composer-row {
      display:grid!important;grid-template-columns:minmax(0,1fr) 58px!important;
      gap:12px!important;align-items:center!important;
    }
    :host .composer-card .input-wrap,
    :host .chat-open .composer-card .input-wrap {
      position:relative!important;display:grid!important;
      grid-template-columns:auto minmax(0,1fr)!important;grid-template-rows:64px!important;
      align-items:center!important;width:100%!important;height:64px!important;
      padding:0 12px!important;overflow:visible!important;box-sizing:border-box!important;
      border:1px solid #b7c7d1!important;border-radius:17px!important;background:#fff!important;
      transition:border-color .16s ease,box-shadow .16s ease!important;
    }
    :host .composer-card .input-wrap:focus-within {
      border-color:var(--office-primary)!important;
      box-shadow:0 0 0 3px rgba(31,79,109,.14)!important;
    }
    :host .composer-card .input-tools {
      position:static!important;inset:auto!important;grid-column:1!important;grid-row:1!important;
      display:flex!important;width:auto!important;height:40px!important;
      align-items:center!important;gap:5px!important;padding:0 12px 0 0!important;
      border-right:1px solid #dce4e9!important;box-sizing:border-box!important;
      transform:none!important;pointer-events:auto!important;
    }
    :host .composer-card .input-tools>.composer-plus-button,
    :host .composer-card .input-tools>.composer-toolbar-action {
      display:grid!important;place-items:center!important;pointer-events:auto!important;
      width:34px!important;height:34px!important;min-width:34px!important;flex:0 0 34px!important;
      margin:0!important;padding:5px!important;
    }
    :host .composer-card .composer-editor,
    :host .chat-open .composer-card .composer-editor {
      position:static!important;grid-column:2!important;grid-row:1!important;
      width:100%!important;height:62px!important;min-height:62px!important;max-height:62px!important;
      padding:19px 68px 17px 14px!important;overflow-y:auto!important;
      border:0!important;border-bottom:0!important;outline:0!important;box-shadow:none!important;
      box-sizing:border-box!important;color:var(--office-ink)!important;font-size:17px!important;line-height:24px!important;
    }
    :host .composer-card .composer-editor:focus-visible {outline:0!important;outline-offset:0!important}
    :host .composer-character-count {right:14px!important;bottom:8px!important}
    :host .send-button,
    :host .send-button:disabled,
    :host .chat-open .send-button {
      align-self:center!important;width:58px!important;min-width:58px!important;
      height:58px!important;min-height:58px!important;margin:0!important;border-radius:50%!important;
    }
    :host .composer-reply {
      margin:0 70px 8px 0!important;border-radius:8px!important;
      border:1px solid #d5e1e8!important;border-left:4px solid var(--office-primary)!important;
    }

    @media(max-width:700px) {
      :host .chat-pane.mobile-open,
      :host .chat-open>.chat-pane {grid-template-rows:82px minmax(0,1fr) auto!important}
      :host .composer,
      :host .chat-open .composer {min-height:106px!important;padding:10px 12px!important}
      :host .composer-row {grid-template-columns:minmax(0,1fr) 50px!important;gap:8px!important}
      :host .composer-card .input-wrap,
      :host .chat-open .composer-card .input-wrap {
        grid-template-columns:minmax(0,1fr)!important;grid-template-rows:46px 36px!important;
        height:82px!important;padding:0 9px!important;border-radius:17px!important;
      }
      :host .composer-card .composer-editor,
      :host .chat-open .composer-card .composer-editor {
        grid-column:1!important;grid-row:1!important;height:46px!important;min-height:46px!important;max-height:46px!important;
        padding:11px 54px 8px 6px!important;font-size:17px!important;line-height:24px!important;
      }
      :host .composer-card .input-tools {
        grid-column:1!important;grid-row:2!important;width:100%!important;height:36px!important;
        gap:3px!important;padding:0 42px 0 0!important;border-top:1px solid #e3e9ed!important;border-right:0!important;
      }
      :host .composer-card .input-tools>.composer-plus-button,
      :host .composer-card .input-tools>.composer-toolbar-action {
        width:30px!important;height:30px!important;min-width:30px!important;flex-basis:30px!important;padding:4px!important;
      }
      :host .composer-character-count {right:9px!important;bottom:10px!important;font-size:9px!important}
      :host .send-button,
      :host .send-button:disabled,
      :host .chat-open .send-button {width:50px!important;min-width:50px!important;height:50px!important;min-height:50px!important}
      :host .composer-reply {margin-right:58px!important}
    }

    /* Grow with multiline messages, then scroll internally at the cap. */
    :host .composer-row {align-items:end!important}
    :host .composer-card .input-wrap,
    :host .chat-open .composer-card .input-wrap {
      grid-template-rows:minmax(64px,auto)!important;
      height:auto!important;min-height:64px!important;max-height:176px!important;
    }
    :host .composer-card .composer-editor,
    :host .chat-open .composer-card .composer-editor {
      height:auto!important;min-height:62px!important;max-height:174px!important;
      overflow-x:hidden!important;overflow-y:auto!important;
      white-space:pre-wrap!important;overflow-wrap:anywhere!important;word-break:break-word!important;
    }
    @media(max-width:700px) {
      :host .composer-card .input-wrap,
      :host .chat-open .composer-card .input-wrap {
        grid-template-rows:minmax(46px,auto) 36px!important;
        height:auto!important;min-height:82px!important;max-height:176px!important;
      }
      :host .composer-card .composer-editor,
      :host .chat-open .composer-card .composer-editor {
        height:auto!important;min-height:46px!important;max-height:138px!important;
        padding-right:8px!important;
      }
    }
    :host .composer-card .input-wrap>.mobile-attachment {display:none!important}
    :host .composer-card .input-wrap>.mobile-attachment::before,
    :host .composer-card .input-wrap>.mobile-attachment::after {content:none!important;display:none!important}
    :host .composer-send-error {display:flex;align-items:center;gap:10px;margin:8px 70px 0 0;padding:8px 10px;border:1px solid #efb3b8;border-radius:9px;background:#fff5f5;color:#9f1239;font-size:13px}
    :host .composer-send-error>span:first-child {min-width:0;flex:1;overflow-wrap:anywhere}
    :host .composer-send-error button {border:0;border-radius:6px;padding:6px 10px;background:#9f1239;color:#fff;font:inherit;font-weight:700}
    :host .composer-send-error .dismiss {display:grid;place-items:center;width:28px;height:28px;padding:0;background:transparent;color:#9f1239}
    :host .composer-send-error .dismiss span {font-size:19px}
    :host .send-button[aria-busy="true"] .action-icon {animation:composer-send-pulse .8s ease-in-out infinite alternate}
    @keyframes composer-send-pulse {to{opacity:.35;transform:translateY(-1px)}}
    @media(max-width:700px) {
      :host .composer-card .input-wrap>.mobile-attachment {position:absolute!important;right:7px!important;bottom:3px!important;z-index:3!important;display:grid!important;place-items:center!important;width:32px!important;height:32px!important;padding:5px!important;border:0!important;border-radius:50%!important;background:transparent!important;color:var(--office-primary)!important;font-size:0!important}
      :host .composer-card .input-wrap>.mobile-attachment .action-icon {display:block!important;width:22px!important;height:22px!important;fill:none!important;stroke:currentColor!important;stroke-width:2!important}
      :host .composer-send-error {margin-right:58px}
    }

    :host .mobile-thread-brand,
    :host .mobile-thread-nav {display:none}

    /* Mobile conversation list matched to the supplied 487px reference. */
    @media(max-width:700px) {
      :host .messenger-shell,
      :host .messenger-shell.chat-open {
        width:100vw!important;height:100dvh!important;min-height:0!important;
        overflow:hidden!important;background:#f7f8fa!important;
      }
      :host .conversation-pane,
      :host .chat-open>.conversation-pane {
        position:relative!important;display:block!important;width:100%!important;height:100dvh!important;
        overflow:hidden!important;background:#f7f8fa!important;
      }
      :host .conversation-pane.mobile-hidden {display:none!important}
      :host .pane-header {
        display:flex!important;align-items:center!important;width:100%!important;height:76px!important;
        padding:0 20px!important;border:0!important;background:#f7f8fa!important;box-sizing:border-box!important;
      }
      :host .pane-header .list-back,
      :host .pane-header .new-chat-trigger {display:none!important}
      :host .mobile-list-identity {
        display:flex!important;min-width:0!important;align-items:center!important;gap:15px!important;
        color:#10243a!important;
      }
      :host .mobile-list-avatar {
        display:grid!important;place-items:center!important;width:40px!important;height:40px!important;
        flex:0 0 40px!important;overflow:hidden!important;border:1px solid #c7d0d8!important;border-radius:50%!important;
        background:#e2e9ee!important;color:#24465e!important;font-size:12px!important;font-weight:800!important;
      }
      :host .mobile-list-avatar img {display:block!important;width:100%!important;height:100%!important;object-fit:cover!important}
      :host .mobile-list-identity>strong {
        overflow:hidden!important;color:#10243a!important;font-size:25px!important;font-weight:700!important;
        line-height:1.1!important;text-overflow:ellipsis!important;white-space:nowrap!important;
      }
      :host .pane-header button[aria-label="Search all messages"] {
        display:grid!important;place-items:center!important;width:44px!important;height:44px!important;
        margin-left:auto!important;padding:8px!important;border:0!important;border-radius:50%!important;
        background:transparent!important;color:#343b42!important;
      }
      :host .pane-header button[aria-label="Search all messages"] svg {
        display:block!important;width:28px!important;height:28px!important;fill:none!important;
        stroke:currentColor!important;stroke-width:2.3!important;
      }
      :host .search-box {
        display:flex!important;align-items:center!important;width:auto!important;height:60px!important;
        margin:14px 20px 19px!important;padding:0 23px!important;gap:16px!important;
        border:0!important;border-radius:16px!important;background:#f0f1f3!important;
        color:#3f474f!important;box-shadow:none!important;box-sizing:border-box!important;
      }
      :host .search-box span {display:grid!important;place-items:center!important;width:24px!important;height:24px!important}
      :host .search-box svg {width:24px!important;height:24px!important;stroke-width:2.2!important}
      :host .search-box input {
        min-width:0!important;height:100%!important;padding:0!important;border:0!important;outline:0!important;
        background:transparent!important;color:#31373d!important;font-size:18px!important;font-weight:400!important;
      }
      :host .search-box input::placeholder {color:#3f454b!important;opacity:1!important}
      :host .conversation-list {
        width:100%!important;height:calc(100dvh - 248px)!important;min-height:0!important;
        padding:0 0 8px!important;overflow-x:hidden!important;overflow-y:auto!important;
        border:0!important;background:#fff!important;box-sizing:border-box!important;
      }
      :host .conversation {
        display:grid!important;grid-template-columns:60px minmax(0,1fr) auto!important;align-items:center!important;
        width:100%!important;min-height:91px!important;margin:0!important;padding:15px 20px!important;gap:20px!important;
        border:0!important;border-radius:0!important;background:#fff!important;box-shadow:none!important;
        text-align:left!important;
      }
      :host .conversation:hover,
      :host .conversation:focus-visible {background:#f2f3f4!important}
      :host .conversation.selected {
        padding:15px 20px!important;border:0!important;border-left:0!important;border-radius:0!important;
        background:#e9ecef!important;box-shadow:none!important;
      }
      :host .conversation-avatar {
        position:relative!important;width:60px!important;height:60px!important;border-radius:50%!important;
        color:#17334b!important;font-size:18px!important;
      }
      :host .conversation-avatar img {width:100%!important;height:100%!important;border-radius:inherit!important;object-fit:cover!important}
      :host .conversation-copy {display:grid!important;align-content:center!important;gap:6px!important;min-width:0!important}
      :host .conversation-copy strong {
        overflow:hidden!important;color:#1b1f23!important;font-size:20px!important;font-weight:600!important;
        line-height:24px!important;text-overflow:ellipsis!important;white-space:nowrap!important;
      }
      :host .conversation-copy small {
        overflow:hidden!important;color:#44505a!important;font-size:18px!important;font-weight:400!important;
        line-height:22px!important;text-overflow:ellipsis!important;white-space:nowrap!important;
      }
      :host .conversation time {
        align-self:start!important;min-width:43px!important;padding:8px 0 0!important;color:#3d444a!important;
        font-size:14px!important;font-weight:400!important;line-height:18px!important;text-align:right!important;
      }
      :host .unread-badge {
        min-width:20px!important;height:20px!important;margin:6px 0 0 auto!important;padding:0 5px!important;
        border-radius:10px!important;font-size:11px!important;box-sizing:border-box!important;
      }
      :host .mobile-chat-nav {
        position:absolute!important;z-index:50!important;right:0!important;bottom:0!important;left:0!important;
        display:grid!important;grid-template-columns:repeat(4,1fr)!important;width:100%!important;
        height:79px!important;padding:0 7px max(2px,env(safe-area-inset-bottom))!important;
        overflow:visible!important;border:1px solid #ccd2d8!important;border-bottom:0!important;
        border-radius:13px 13px 0 0!important;background:#fbfcfd!important;
        box-shadow:0 -1px 3px rgba(20,31,43,.04)!important;box-sizing:border-box!important;
      }
      :host .mobile-chat-nav a {
        position:relative!important;display:grid!important;place-items:center!important;align-content:center!important;
        gap:3px!important;min-width:0!important;color:#343a40!important;font-size:14px!important;font-weight:400!important;
        line-height:18px!important;text-decoration:none!important;
      }
      :host .mobile-chat-nav a>span {
        display:grid!important;place-items:center!important;width:44px!important;height:32px!important;
        border-radius:0!important;background:transparent!important;
      }
      :host .mobile-chat-nav a.active {color:#075cff!important;font-weight:400!important}
      :host .mobile-chat-nav a.active>span {background:transparent!important}
      :host .mobile-chat-nav a.active::before {
        content:""!important;position:absolute!important;top:-1px!important;left:50%!important;
        width:58px!important;height:4px!important;border-radius:0 0 4px 4px!important;
        background:#075cff!important;transform:translateX(-50%)!important;
      }
      :host .mobile-chat-nav svg {
        width:27px!important;height:27px!important;fill:none!important;stroke:currentColor!important;stroke-width:2!important;
      }
    }

    /* Authoritative mobile conversation chrome. Keep this final in the component
       stylesheet so legacy responsive declarations cannot restore the site header,
       call shortcuts, or the expanded composer. */
    @media(max-width:900px) {
      :host .messenger-shell.chat-open {
        display:grid!important;grid-template-columns:1fr!important;width:100vw!important;height:100dvh!important;
        padding:0!important;overflow:hidden!important;background:#f7f8fa!important;
      }
      :host .messenger-shell.chat-open>.app-rail,
      :host .messenger-shell.chat-open>.conversation-pane,
      :host .messenger-shell.chat-open>.details-pane {display:none!important}
      :host .messenger-shell.chat-open>.chat-pane.mobile-open {
        display:grid!important;grid-column:1!important;grid-template-rows:72px minmax(0,1fr) 76px 68px!important;
        width:100vw!important;height:100dvh!important;min-width:0!important;max-width:none!important;
        padding:0!important;overflow:hidden!important;background:#f7f8fa!important;
      }
      :host .mobile-thread-brand {display:none!important}
      :host .chat-pane.mobile-open>.chat-header {
        grid-row:1!important;display:grid!important;grid-template-columns:30px 36px minmax(0,1fr) 90px!important;
        align-items:center!important;width:100%!important;height:72px!important;min-height:72px!important;
        padding:0 7px!important;gap:3px!important;overflow:visible!important;box-sizing:border-box!important;
        border:0!important;border-bottom:1px solid #d8dde2!important;background:#fff!important;
      }
      :host .chat-pane.mobile-open .back-button {
        display:grid!important;place-items:center!important;width:30px!important;height:42px!important;min-width:30px!important;
        padding:0!important;border:0!important;background:transparent!important;color:#26343d!important;font-size:0!important;
      }
      :host .chat-pane.mobile-open .back-button::after {content:none!important}
      :host .chat-pane.mobile-open .back-button>.material-symbols-outlined {font-size:27px!important;line-height:1!important}
      :host .chat-pane.mobile-open .group-avatar.large {
        width:36px!important;height:36px!important;min-width:36px!important;border:0!important;border-radius:50%!important;
      }
      :host .chat-pane.mobile-open .chat-title {
        display:grid!important;align-content:center!important;gap:1px!important;min-width:0!important;margin:0!important;
        padding:0!important;border:0!important;background:transparent!important;color:#18232b!important;text-align:left!important;
      }
      :host .chat-pane.mobile-open .chat-title strong {
        display:block!important;max-width:100%!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;
        color:#18232b!important;font-size:14.5px!important;font-weight:600!important;line-height:20px!important;
      }
      :host .chat-pane.mobile-open .chat-title small {
        display:flex!important;align-items:center!important;gap:7px!important;overflow:hidden!important;color:#60717c!important;
        font-size:11px!important;line-height:15px!important;white-space:nowrap!important;
      }
      :host .chat-pane.mobile-open .secret-chat-status {display:flex!important;align-items:center!important;gap:2px!important}
      :host .chat-pane.mobile-open .secret-chat-status br {display:none!important}
      :host .chat-pane.mobile-open .secret-chat-status>.material-symbols-outlined {font-size:14px!important}
      :host .chat-pane.mobile-open .chat-actions {
        display:grid!important;grid-template-columns:repeat(3,30px)!important;align-items:center!important;
        width:90px!important;min-width:90px!important;margin:0!important;gap:0!important;
      }
      :host .chat-pane.mobile-open .chat-actions>.call-action {
        display:grid!important;place-items:center!important;width:30px!important;min-width:30px!important;height:42px!important;
        padding:0!important;border:0!important;border-radius:50%!important;background:transparent!important;color:#284b62!important;
      }
      :host .chat-pane.mobile-open .chat-actions>.search-action {display:none!important}
      :host .chat-pane.mobile-open .chat-actions>.call-action svg {width:22px!important;height:22px!important}
      :host .chat-pane.mobile-open .chat-actions>.menu-trigger {
        display:grid!important;place-items:center!important;width:30px!important;min-width:30px!important;height:42px!important;
        padding:0!important;border:0!important;border-radius:50%!important;background:transparent!important;color:#303b43!important;
        box-shadow:none!important;
      }
      :host .chat-pane.mobile-open .menu-trigger .material-symbols-outlined {font-size:27px!important}
      :host .chat-pane.mobile-open>.message-scroll {
        grid-row:2!important;min-height:0!important;padding:18px 12px 14px!important;gap:16px!important;
        overflow-x:hidden!important;overflow-y:auto!important;background:#f5f7f8!important;
      }
      :host .chat-pane.mobile-open .message-row,
      :host .chat-pane.mobile-open .message-row.mine {width:auto!important;max-width:88%!important;min-width:0!important}
      :host .chat-pane.mobile-open .message-row.mine {align-self:flex-end!important}
      :host .chat-pane.mobile-open .message-content {width:auto!important;max-width:100%!important;min-width:0!important}
      :host .chat-pane.mobile-open .message-row.mine .message-content {display:grid!important;justify-items:end!important}
      :host .chat-pane.mobile-open .bubble {
        width:auto!important;max-width:100%!important;padding:10px 13px!important;border-radius:15px 15px 15px 4px!important;
        font-size:14px!important;line-height:1.42!important;overflow-wrap:anywhere!important;
      }
      :host .chat-pane.mobile-open .mine .bubble {border-radius:15px 15px 4px 15px!important}
      :host .chat-pane.mobile-open .call-card {
        grid-template-columns:38px minmax(0,1fr) auto!important;width:100%!important;min-width:0!important;
        padding:10px!important;gap:9px!important;box-sizing:border-box!important;
      }
      :host .chat-pane.mobile-open .call-card>* {min-width:0!important}
      :host .chat-pane.mobile-open .attachment-card {width:min(100%,360px)!important;min-width:0!important}
      :host .chat-pane.mobile-open>.composer {
        grid-row:3!important;display:block!important;width:100%!important;height:76px!important;min-height:76px!important;
        padding:8px 10px!important;box-sizing:border-box!important;border:0!important;border-top:1px solid #d8dde2!important;background:#fff!important;
      }
      :host .chat-pane.mobile-open .composer-card {
        display:block!important;width:100%!important;height:60px!important;min-width:0!important;margin:0!important;padding:0!important;
      }
      :host .chat-pane.mobile-open .composer-card .composer-row {
        display:grid!important;grid-template-columns:minmax(0,1fr) 48px!important;align-items:center!important;gap:7px!important;
        width:100%!important;height:60px!important;min-width:0!important;margin:0!important;padding:0!important;
      }
      :host .chat-pane.mobile-open .composer-card .input-wrap {
        position:relative!important;display:grid!important;grid-template-columns:102px minmax(0,1fr)!important;grid-template-rows:58px!important;
        grid-column:1!important;grid-row:1!important;
        width:100%!important;height:58px!important;min-height:58px!important;max-height:58px!important;
        padding:0 7px!important;overflow:hidden!important;box-sizing:border-box!important;
        border:1px solid #cfd5da!important;border-radius:30px!important;background:#f0f2f3!important;
      }
      :host .chat-pane.mobile-open .composer-card .input-tools {
        position:static!important;grid-column:1!important;grid-row:1!important;display:flex!important;align-items:center!important;
        width:102px!important;height:58px!important;min-height:0!important;gap:0!important;padding:0!important;border:0!important;background:transparent!important;
      }
      :host .chat-pane.mobile-open .composer-card .input-tools>.composer-toolbar-action,
      :host .chat-pane.mobile-open .composer-card .input-tools>.composer-plus-button {display:none!important}
      :host .chat-pane.mobile-open .composer-card .input-tools>.composer-plus-button,
      :host .chat-pane.mobile-open .composer-card .input-tools>.composer-emoji-button,
      :host .chat-pane.mobile-open .composer-card .input-tools>.voice-note-button {
        display:grid!important;place-items:center!important;flex:0 0 34px!important;width:34px!important;height:34px!important;min-width:34px!important;
        position:static!important;inset:auto!important;
        margin:0!important;padding:0!important;border:0!important;background:transparent!important;color:#34424b!important;box-shadow:none!important;
      }
      :host .chat-pane.mobile-open .composer-card .composer-plus-button .material-symbols-outlined {font-size:28px!important}
      :host .chat-pane.mobile-open .composer-card .input-tools .action-icon {width:23px!important;height:23px!important}
      :host .chat-pane.mobile-open .composer-card .composer-editor {
        grid-column:2!important;grid-row:1!important;width:100%!important;height:56px!important;min-height:56px!important;max-height:56px!important;
        padding:15px 5px!important;overflow:hidden!important;box-sizing:border-box!important;font-size:15px!important;line-height:26px!important;white-space:nowrap!important;
      }
      :host .chat-pane.mobile-open .composer-character-count,
      :host .chat-pane.mobile-open .input-wrap>.mobile-attachment {display:none!important}
      :host .chat-pane.mobile-open .send-button,
      :host .chat-pane.mobile-open .send-button:disabled {
        display:grid!important;place-items:center!important;width:48px!important;min-width:48px!important;max-width:48px!important;
        grid-column:2!important;grid-row:1!important;
        height:48px!important;min-height:48px!important;margin:0!important;padding:0!important;border-radius:50%!important;
        background:#123a56!important;color:#fff!important;box-shadow:0 2px 7px rgba(18,58,86,.24)!important;
      }
      :host .chat-pane.mobile-open .send-button .action-icon {width:25px!important;height:25px!important}
      :host .chat-pane.mobile-open .whatsapp-attach-menu {
        position:absolute!important;z-index:1500!important;left:10px!important;right:auto!important;top:auto!important;bottom:76px!important;
        width:230px!important;max-height:min(480px,58dvh)!important;overflow-y:auto!important;
      }
      :host .chat-pane.mobile-open .mention-picker {left:10px!important;bottom:76px!important;width:calc(100vw - 20px)!important}
      :host .chat-pane.mobile-open>.mobile-thread-nav {
        position:static!important;grid-row:4!important;display:grid!important;grid-template-columns:repeat(4,1fr)!important;
        width:100%!important;height:68px!important;min-height:68px!important;padding:0 5px max(2px,env(safe-area-inset-bottom))!important;
        border:0!important;border-top:1px solid #d2d7dc!important;border-radius:0!important;background:#fff!important;box-shadow:none!important;
      }
      :host .chat-pane.mobile-open>.mobile-thread-nav a {
        position:relative!important;display:grid!important;place-items:center!important;align-content:center!important;gap:1px!important;
        color:#3d474e!important;font-size:12px!important;line-height:16px!important;text-decoration:none!important;
      }
      :host .chat-pane.mobile-open>.mobile-thread-nav a>span {display:grid!important;place-items:center!important;width:38px!important;height:28px!important}
      :host .chat-pane.mobile-open>.mobile-thread-nav svg {width:23px!important;height:23px!important}
      :host .chat-pane.mobile-open>.mobile-thread-nav a.active {color:#075cff!important}
      :host .chat-pane.mobile-open>.mobile-thread-nav a.active::before {
        content:''!important;position:absolute!important;top:0!important;left:50%!important;width:54px!important;height:3px!important;
        background:#075cff!important;transform:translateX(-50%)!important;
      }
    }

    /* Reference message system: one visual language for text, photos, video and audio. */
    :host .chat-open .message-scroll {overflow-x:hidden!important;background:#f4f5f7!important;gap:18px!important}
    :host .chat-open .message-row,
    :host .chat-open .message-row.mine {width:fit-content!important;max-width:min(82%,900px)!important;align-items:flex-start!important;gap:11px!important}
    :host .chat-open .message-row.mine {align-self:flex-end!important;justify-content:flex-end!important;flex-direction:row!important}
    :host .chat-open .message-avatar {width:34px!important;height:34px!important;flex:0 0 34px!important;border-radius:50%!important;background:#cfe3f7!important;color:#164f78!important;font-size:12px!important}
    :host .chat-open .message-content {position:relative!important;display:grid!important;width:fit-content!important;min-width:0!important;max-width:100%!important}
    :host .chat-open .message-meta {display:flex!important;align-items:center!important;gap:8px!important;min-height:20px!important;margin:0 3px 5px!important;color:#59636e!important}
    :host .chat-open .message-row.mine .message-meta {justify-content:flex-end!important}
    :host .chat-open .message-meta .sender,
    :host .chat-open .message-meta .self-label {display:inline!important;margin:0!important;color:#252b31!important;font-size:13px!important;font-weight:700!important}
    :host .chat-open .message-meta time {display:inline!important;margin:0!important;color:#717b85!important;font-size:12px!important;text-align:left!important}
    :host .chat-open .message-payload {position:relative!important;display:grid!important;width:fit-content!important;max-width:100%!important;min-width:0!important}
    :host .chat-open .message-row.mine .message-payload {justify-self:end!important}
    :host .chat-open .message-time-mobile {display:none!important}
    :host .chat-open .bubble {box-sizing:border-box!important;max-width:620px!important;margin:0!important;padding:12px 16px!important;border:1px solid #c8cdd2!important;border-radius:9px!important;background:#fff!important;color:#202428!important;box-shadow:0 1px 2px rgba(16,24,40,.04)!important;font-size:15px!important;line-height:1.48!important;overflow-wrap:anywhere!important}
    :host .chat-open .message-row.mine .bubble {border-color:#b9d1eb!important;background:#d7e9fb!important;color:#172c3f!important}
    :host .chat-open :is(.inline-image-card,.video-message-card,.audio-message-card,.media-load-card) {box-sizing:border-box!important;border:1px solid #c8cdd2!important;border-radius:9px!important;background:#fff!important;color:#202428!important;box-shadow:0 1px 3px rgba(16,24,40,.06)!important}
    :host .chat-open .message-row.mine :is(.inline-image-card,.video-message-card,.audio-message-card,.media-load-card) {border-color:#b9d1eb!important;background:#d7e9fb!important}
    :host .chat-open .inline-image-card {display:grid!important;width:540px!important;max-width:100%!important;min-width:260px!important;margin:0!important;padding:9px!important;overflow:hidden!important;text-align:left!important;cursor:pointer!important}
    :host .chat-open .inline-image-card img {display:block!important;width:100%!important;max-height:360px!important;border-radius:6px!important;object-fit:cover!important}
    :host .chat-open .media-caption {margin:0!important;padding:9px 4px 2px!important;color:#252b31!important;font-size:14px!important;line-height:1.4!important;text-align:left!important}
    :host .chat-open .video-message-card {position:relative!important;width:540px!important;max-width:100%!important;min-width:300px!important;padding:9px!important;overflow:hidden!important}
    :host .chat-open .message-video {display:block!important;width:100%!important;aspect-ratio:16/9!important;max-height:360px!important;border-radius:6px!important;background:#1f252a!important;object-fit:cover!important}
    :host .chat-open .media-play-button {display:grid!important;place-items:center!important;border:0!important;cursor:pointer!important}
    :host .chat-open .video-play-button {position:absolute!important;z-index:2!important;left:50%!important;top:50%!important;width:62px!important;height:62px!important;border-radius:50%!important;background:rgba(255,255,255,.86)!important;color:#1465a7!important;box-shadow:0 3px 16px rgba(0,0,0,.24)!important;transform:translate(-50%,-50%)!important}
    :host .chat-open .video-play-button .material-symbols-outlined {font-size:38px!important}
    :host .chat-open .audio-message-card {display:grid!important;grid-template-columns:44px minmax(140px,1fr) auto!important;align-items:center!important;gap:11px!important;width:390px!important;max-width:100%!important;min-width:300px!important;min-height:66px!important;padding:10px 14px!important}
    :host .chat-open .audio-message-card audio {display:none!important}
    :host .chat-open .audio-play-button {width:42px!important;height:42px!important;border-radius:50%!important;background:#246aa8!important;color:#fff!important}
    :host .chat-open .audio-play-button .material-symbols-outlined {font-size:28px!important}
    :host .chat-open .audio-waveform {display:flex!important;align-items:center!important;gap:2px!important;height:38px!important;overflow:hidden!important}
    :host .chat-open .audio-waveform i {display:block!important;flex:1 1 3px!important;min-width:2px!important;max-width:4px!important;border-radius:2px!important;background:#a9b4bf!important;transition:background .15s ease!important}
    :host .chat-open .audio-waveform i.played {background:#246aa8!important}
    :host .chat-open .media-duration {color:#59636e!important;font-size:12px!important;font-variant-numeric:tabular-nums!important}
    :host .chat-open .media-load-card {display:grid!important;grid-template-columns:44px minmax(0,1fr)!important;grid-template-rows:auto auto!important;column-gap:12px!important;width:390px!important;max-width:100%!important;min-width:280px!important;padding:12px 14px!important;text-align:left!important}
    :host .chat-open .media-load-card>.material-symbols-outlined {grid-row:1/3!important;align-self:center!important;display:grid!important;place-items:center!important;width:42px!important;height:42px!important;border-radius:50%!important;background:#246aa8!important;color:#fff!important;font-size:25px!important}
    :host .chat-open .media-load-card strong {overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}
    :host .chat-open .media-load-card small {color:#68737e!important}
    :host .chat-open .message-menu-trigger {top:21px!important}

    @media(max-width:900px) {
      :host .chat-open .message-scroll {padding:18px 12px 16px!important;gap:16px!important;background:#f4f5f7!important}
      :host .chat-open .message-row,
      :host .chat-open .message-row.mine {width:fit-content!important;max-width:88%!important;gap:8px!important}
      :host .chat-open .message-row:not(.mine) {padding-right:0!important;box-sizing:border-box!important}
      :host .chat-open .message-row.mine {padding-left:0!important;box-sizing:border-box!important}
      :host .chat-open .message-avatar {width:32px!important;height:32px!important;flex-basis:32px!important}
      :host .chat-open .message-content {width:fit-content!important;max-width:100%!important}
      :host .chat-open .message-meta {display:none!important}
      :host .chat-open .message-payload {width:fit-content!important;max-width:100%!important}
      :host .chat-open .message-time-mobile {position:absolute!important;z-index:4!important;right:12px!important;bottom:9px!important;display:block!important;margin:0!important;color:#68737e!important;font-size:11px!important;line-height:16px!important;text-align:right!important;pointer-events:none!important}
      :host .chat-open .message-time-mobile span {color:#246aa8!important;font-size:11px!important}
      :host .chat-open .bubble {width:auto!important;max-width:100%!important;min-height:58px!important;padding:14px 16px 34px!important;border-radius:9px!important;font-size:15px!important;line-height:1.5!important}
      :host .chat-open .inline-image-card,
      :host .chat-open .video-message-card {width:min(76vw,350px)!important;max-width:100%!important;min-width:0!important;border-radius:9px!important}
      :host .chat-open .inline-image-card {padding:8px 8px 34px!important}
      :host .chat-open .inline-image-card:has(.media-caption) {padding-bottom:32px!important}
      :host .chat-open .inline-image-card img {max-height:300px!important;border-radius:6px!important}
      :host .chat-open .video-message-card {padding:8px 8px 34px!important}
      :host .chat-open .message-video {max-height:280px!important}
      :host .chat-open .video-play-button {top:calc(50% - 13px)!important;width:54px!important;height:54px!important}
      :host .chat-open .video-play-button .material-symbols-outlined {font-size:34px!important}
      :host .chat-open .media-caption {padding:8px 4px 0!important;font-size:14px!important}
      :host .chat-open .audio-message-card {width:min(78vw,350px)!important;max-width:100%!important;min-width:0!important;min-height:76px!important;grid-template-columns:42px minmax(105px,1fr) auto!important;gap:9px!important;padding:10px 12px 24px!important}
      :host .chat-open .audio-message-card .media-duration {align-self:start!important;padding-top:4px!important}
      :host .chat-open :is(.contact-card,.location-card,.integration-card,.business-message,.poll-card,.task-card) {width:min(76vw,350px)!important;max-width:100%!important;box-sizing:border-box!important}
      :host .chat-open .media-load-card {width:min(78vw,350px)!important;max-width:100%!important;min-width:0!important;padding:12px 14px 35px!important}
      :host .chat-open .message-menu-trigger {top:0!important;right:-3px!important}
    }

    /* Full-screen video viewer, following Teams and WhatsApp media-preview behavior. */
    :host .video-message-card {cursor:pointer!important}
    :host .video-message-card:focus-visible {outline:3px solid #2f80ed!important;outline-offset:3px!important}
    :host .video-lightbox-backdrop {position:fixed;z-index:2600;inset:0;display:grid;place-items:stretch;background:rgba(8,10,13,.96);backdrop-filter:blur(8px)}
    :host .video-lightbox {display:grid;grid-template-rows:68px minmax(0,1fr) auto;width:100%;height:100dvh;min-width:0;min-height:0;overflow:hidden;background:#0b0d10;color:#fff}
    :host .video-lightbox-toolbar {z-index:2;display:grid;grid-template-columns:42px minmax(0,1fr) 44px 44px;align-items:center;gap:10px;padding:0 18px;border-bottom:1px solid rgba(255,255,255,.12);background:#1b1e23;box-sizing:border-box}
    :host .video-lightbox-avatar {display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#d8e9fa;color:#164f78;font-size:12px;font-weight:700}
    :host .video-lightbox-title {display:grid;min-width:0;gap:2px}
    :host .video-lightbox-title strong,:host .video-lightbox-title small {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    :host .video-lightbox-title strong {color:#fff;font-size:15px}
    :host .video-lightbox-title small {color:#b8bec7;font-size:12px}
    :host .video-lightbox-action,:host .video-lightbox-close {display:grid;place-items:center;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:transparent;color:#fff;cursor:pointer}
    :host .video-lightbox-action:hover,:host .video-lightbox-close:hover {background:rgba(255,255,255,.12)}
    :host .video-lightbox-action .material-symbols-outlined,:host .video-lightbox-close .material-symbols-outlined {font-size:25px}
    :host .video-lightbox-stage {display:grid;place-items:center;min-width:0;min-height:0;padding:24px;background:#050607;box-sizing:border-box}
    :host .video-lightbox-stage video {display:block;width:auto;height:auto;max-width:100%;max-height:100%;border-radius:4px;background:#000;box-shadow:0 12px 44px rgba(0,0,0,.5)}
    :host .video-lightbox-caption {max-width:920px;margin:0 auto;padding:12px 22px 16px;color:#e6e9ed;font-size:14px;line-height:1.45;text-align:center;box-sizing:border-box}
    @media(max-width:600px) {
      :host .video-lightbox {grid-template-rows:58px minmax(0,1fr) auto}
      :host .video-lightbox-toolbar {grid-template-columns:34px minmax(0,1fr) 38px 38px;gap:6px;padding:0 8px}
      :host .video-lightbox-avatar {width:32px;height:32px;font-size:10px}
      :host .video-lightbox-title strong {font-size:14px}
      :host .video-lightbox-title small {font-size:10px}
      :host .video-lightbox-action,:host .video-lightbox-close {width:36px;height:36px}
      :host .video-lightbox-stage {padding:0}
      :host .video-lightbox-stage video {width:100%;max-height:100%;border-radius:0;box-shadow:none}
      :host .video-lightbox-caption {padding:10px 14px max(12px,env(safe-area-inset-bottom));font-size:13px;text-align:left}
    }

    @media(max-width:900px) {
      :host .mobile-list-identity {color:inherit;text-decoration:none}
      :host .group-info-backdrop {position:fixed!important;inset:0!important;display:block!important;padding:0!important;background:#f0f2f5!important;backdrop-filter:none!important}
      :host .group-info-modal {width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0 18px max(24px,env(safe-area-inset-bottom))!important;border:0!important;border-radius:0!important;box-sizing:border-box!important;box-shadow:none!important;background:#f0f2f5!important;overflow-y:auto!important}
      :host .group-info-header {position:sticky!important;z-index:12!important;top:0!important;height:64px!important;margin:0 -18px!important;padding:0 14px!important;box-sizing:border-box!important;background:#fff!important;border-bottom:1px solid #e9edef!important}
      :host .group-info-header button {background:transparent!important}
    }

    /* Chat-only Royal Blue theme. This layer is scoped to the messenger shell so
       none of the storefront, account, header or footer palettes are affected. */
    :host .royal-blue-theme {
      --chat-royal:#4169e1;
      --chat-royal-strong:#8eafff;
      --chat-royal-deep:#111;
      --chat-royal-soft:#dfe8ff;
      --chat-royal-pale:#f3f6ff;
      --chat-royal-line:#b8c9f7;
      --chat-royal-muted:#111;
      --chat-rail-bg:#dfe8ff;
      --chat-rail-text:#111;
      --chat-rail-active:#111;
      --chat-rail-hover:#cbd9ff;
      --chat-request-bg:#f3f6ff;
      --chat-request-accent:#111;
      --chat-request-deep:#111;
      --chat-request-line:#b8c9f7;
      --chat-request-header-bg:#dfe8ff;
      --chat-request-header-text:#111;
      --chat-system-bg:#e8eeff;
      --chat-system-line:#b8c9f7;
      --chat-system-text:#111;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) {
      background:var(--chat-royal-pale)!important;
      color:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) * {
      color:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(button,.button) {
      color:#111!important;
      box-shadow:none!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast)>.app-rail {
      background:var(--chat-rail-bg)!important;
      border-color:var(--chat-royal-strong)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .conversation-pane {
      border-color:var(--chat-royal-line)!important;
      background:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .pane-header {
      border-color:var(--chat-royal-line)!important;
      background:var(--chat-royal-soft)!important;
      color:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .pane-title-breadcrumb,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .pane-title-breadcrumb a,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .pane-title-breadcrumb span,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .pane-title-breadcrumb strong,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .mobile-list-identity,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .pane-header button {
      color:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .mobile-list-avatar {
      border-color:rgba(255,255,255,.7)!important;
      background:var(--chat-royal-soft)!important;
      color:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .search-box {
      border:1px solid var(--chat-royal-line)!important;
      background:var(--chat-royal-soft)!important;
      color:var(--chat-royal-strong)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .conversation:hover {
      background:var(--chat-royal-pale)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .conversation.selected {
      border-left-color:var(--chat-royal)!important;
      background:var(--chat-royal-soft)!important;
      box-shadow:none!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.unread-badge,.request-count) {
      background:var(--chat-royal)!important;
      color:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-pane,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .message-scroll {
      background:var(--chat-royal-pale)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-header {
      position:sticky!important;
      top:0!important;
      z-index:10!important;
      border-color:var(--chat-royal-line)!important;
      background:var(--chat-royal-soft)!important;
      color:#111!important;
      box-shadow:none!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-title {
      position:static!important;
      align-self:center!important;
      min-width:0!important;
      max-width:100%!important;
      margin:0 auto 0 0!important;
      padding:0!important;
      border:0!important;
      border-radius:0!important;
      background:transparent!important;
      color:#111!important;
      box-shadow:none!important;
      transform:none!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-title :is(strong,small),
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-actions :is(button,.call-action,.menu-trigger),
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .back-button {
      color:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-open .chat-actions > :is(button,.call-action,.menu-trigger) {
      background:transparent!important;
      color:#111!important;
      box-shadow:none!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-actions .chat-menu button {
      background:#fff!important;
      color:#111!important;
      box-shadow:none!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-actions .chat-menu button:hover {
      background:var(--chat-royal-soft)!important;
      color:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .today-pill {
      border:1px solid var(--chat-royal-line)!important;
      background:var(--chat-royal-soft)!important;
      color:var(--chat-royal-strong)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-open .bubble {
      border-color:var(--chat-royal-line)!important;
      background:#fff!important;
      color:var(--chat-royal-deep)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-open .message-row.mine .bubble {
      border-color:var(--chat-royal)!important;
      background:var(--chat-royal)!important;
      color:#fff!important;
      box-shadow:0 5px 16px rgba(39,71,181,.22)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-open .message-row.mine .bubble * {
      color:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-open .message-row.mine :is(.inline-image-card,.video-message-card,.audio-message-card,.media-load-card) {
      border-color:var(--chat-royal)!important;
      background:var(--chat-royal-soft)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.audio-play-button,.media-load-card>.material-symbols-outlined,.video-play-button) {
      background:#111!important;
      color:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .audio-waveform i.played {
      background:var(--chat-royal)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .composer {
      border-color:var(--chat-royal-line)!important;
      background:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .input-wrap {
      border-color:var(--chat-royal-line)!important;
      background:#fff!important;
      box-shadow:0 0 0 3px rgba(65,105,225,.06)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .input-wrap:focus-within {
      border-color:var(--chat-royal)!important;
      box-shadow:0 0 0 3px rgba(65,105,225,.16)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.composer-plus-button,.input-tools button) {
      color:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.send-button,.send-button:disabled),
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .chat-pane.mobile-open :is(.send-button,.send-button:disabled) {
      background:#111!important;
      color:#fff!important;
      box-shadow:none!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.mobile-chat-nav,.mobile-thread-nav,.calls-mobile-nav) {
      border-color:var(--chat-royal-line)!important;
      background:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.mobile-chat-nav,.mobile-thread-nav,.calls-mobile-nav) .active {
      color:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.mobile-chat-nav,.mobile-thread-nav) .active::before {
      background:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.groups-workspace-page,.calls-history-page) {
      background:var(--chat-royal-pale)!important;
      color:var(--chat-royal-deep)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.groups-hub-header>a,.calls-history-toolbar>div button.active,.call-history-actions .redial) {
      border-color:#111!important;
      background:#111!important;
      color:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.groups-hub-section>header b,.groups-hub-avatar.individual,.call-kind) {
      background:var(--chat-royal-soft)!important;
      color:#111!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.groups-hub-section,.groups-hub-grid>button,.calls-history-list,.call-history-row) {
      border-color:var(--chat-royal-line)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.chat-settings-dialog,.global-search-panel,.group-info-modal,.attachment-preview-modal,.contact-qr-modal) {
      border-color:var(--chat-royal-line)!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.dialog-primary,.global-search-form button,.save-button,.add-member-button,.contact-qr-modal>button:not(.contact-qr-close)) {
      border-color:#111!important;
      background:#111!important;
      color:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.call-card button,.group-photo-actions button,.field-save,.photo-field-editor button,.library-tile,.media-picker button) {
      border-color:#111!important;
      background:#fff!important;
      color:#111!important;
      box-shadow:none!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.call-card button,.group-photo-actions button:first-child,.field-save) {
      background:#111!important;
      color:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .whatsapp-attach-menu .attach-icon {
      background:#111!important;
      color:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.send-button,.dialog-primary,.global-search-form button,.save-button,.add-member-button,.groups-hub-header>a,.calls-history-toolbar>div button.active,.call-history-actions .redial,.contact-qr-modal>button:not(.contact-qr-close)) *,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(.unread-badge,.request-count) {
      color:#fff!important;
    }
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) :is(button,a,input,textarea,select):focus-visible {
      outline-color:var(--chat-royal)!important;
    }

    /* Keep the mobile thread in normal flow as messages and drafts grow. */
    @media(max-width:900px) {
      :host .messenger-shell.chat-open>.chat-pane.mobile-open {
        display:flex!important;flex-direction:column!important;
      }
      :host .chat-pane.mobile-open>.chat-header {
        flex:0 0 72px!important;gap:5px!important;
      }
      :host .chat-pane.mobile-open .group-avatar.large::after {content:none!important}
      :host .chat-pane.mobile-open .group-avatar.large {font-size:13px!important;line-height:1!important;overflow:hidden!important}
      :host .chat-pane.mobile-open .chat-title small {gap:6px!important;font-size:11px!important;line-height:16px!important}
      :host .chat-pane.mobile-open .secret-chat-status {white-space:nowrap!important}
      :host .chat-pane.mobile-open>.message-scroll {flex:1 1 0!important;gap:12px!important}
      :host .chat-pane.mobile-open .message-row {flex:0 0 auto!important;max-width:92%!important}
      :host .chat-pane.mobile-open .message-avatar {align-self:flex-start!important;margin-top:22px!important}
      :host .chat-pane.mobile-open .message-content {display:block!important;min-width:0!important}
      :host .chat-pane.mobile-open .message-payload {display:block!important;min-width:104px!important;max-width:100%!important}
      :host .chat-pane.mobile-open .bubble {
        min-height:0!important;padding:12px 32px 12px 12px!important;
        font-size:calc(15px * var(--chat-font-scale,1))!important;line-height:1.55!important;
        white-space:pre-wrap!important;overflow-wrap:anywhere!important;word-break:normal!important;
      }
      :host .chat-pane.mobile-open .message-time-mobile {
        position:static!important;display:flex!important;justify-content:flex-end!important;align-items:center!important;
        gap:5px!important;margin:4px 4px 0!important;white-space:nowrap!important;font-size:11px!important;line-height:16px!important;
      }
      :host .chat-pane.mobile-open .message-meta {display:none!important}
      :host .chat-pane.mobile-open .message-row:not(.mine) .message-meta {display:flex!important;min-height:0!important;margin-bottom:4px!important}
      :host .chat-pane.mobile-open .message-meta time {display:none!important}
      :host .chat-pane.mobile-open .message-meta .sender {overflow-wrap:anywhere!important}
      :host .chat-pane.mobile-open .today-pill {padding:6px 12px!important;font-size:11px!important;line-height:16px!important;letter-spacing:.03em!important}
      :host .chat-pane.mobile-open>.composer {
        position:relative!important;flex:0 0 auto!important;height:auto!important;min-height:0!important;padding:10px 12px 8px!important;
      }
      :host .chat-pane.mobile-open .composer-card {
        height:auto!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;
      }
      :host .chat-pane.mobile-open .composer-card .composer-row {height:auto!important;align-items:end!important;gap:8px!important}
      :host .chat-pane.mobile-open .composer-card .input-wrap {
        grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto 40px!important;
        height:auto!important;min-height:88px!important;max-height:none!important;padding:0 8px 4px!important;border-radius:18px!important;
      }
      :host .chat-pane.mobile-open .composer-card .composer-editor {
        grid-column:1!important;grid-row:1!important;height:auto!important;min-height:44px!important;max-height:120px!important;
        padding:12px 6px 6px!important;overflow-x:hidden!important;overflow-y:auto!important;
        font-size:16px!important;line-height:24px!important;white-space:pre-wrap!important;overflow-wrap:anywhere!important;
      }
      :host .chat-pane.mobile-open .composer-card .input-tools {grid-column:1!important;grid-row:2!important;width:auto!important;height:40px!important;gap:4px!important}
      :host .chat-pane.mobile-open .composer-card .input-tools>button {width:40px!important;min-width:40px!important;height:40px!important;flex-basis:40px!important}
      :host .chat-pane.mobile-open .composer-card>.composer-encryption-state {display:none!important}
      :host .chat-pane.mobile-open>.composer>.mobile-encryption-state {
        position:static!important;display:flex!important;justify-content:center!important;margin:7px 0 0!important;
        font-size:11px!important;line-height:16px!important;letter-spacing:normal!important;
      }
      :host .chat-pane.mobile-open .composer-reply {margin-bottom:8px!important}
      :host .chat-pane.mobile-open .composer-send-error {margin-right:0!important;flex-wrap:wrap!important}
      :host .chat-pane.mobile-open .whatsapp-attach-menu,
      :host .chat-pane.mobile-open .mention-picker {bottom:calc(100% + 8px)!important}
      :host .chat-pane.mobile-open>.mobile-thread-nav {
        flex:0 0 auto!important;height:calc(60px + env(safe-area-inset-bottom))!important;min-height:60px!important;box-sizing:border-box!important;
      }
    }

    /* One mobile navigation row shared by every chat section. */
    :host .groups-mode>.conversation-pane,
    :host .groups-mode>.chat-pane {display:none!important}
    :host .mobile-primary-nav {display:none}
    @media(max-width:900px) {
      :host .messenger-shell[class] {
        display:grid!important;grid-template-columns:minmax(0,1fr)!important;
        grid-template-rows:minmax(0,1fr) auto!important;height:100dvh!important;
        min-height:0!important;padding:0!important;overflow:hidden!important;
      }
      :host .messenger-shell[class]>.app-rail {display:none!important}
      :host .messenger-shell[class]>.conversation-pane,
      :host .messenger-shell[class]>.chat-pane.mobile-open,
      :host .messenger-shell[class]>.calls-history-page,
      :host .messenger-shell[class]>.groups-workspace-page {
        grid-column:1!important;grid-row:1!important;height:100%!important;min-height:0!important;
        max-height:100%!important;width:100%!important;box-sizing:border-box!important;
      }
      :host .messenger-shell:not(.chat-open):not(.calls-mode):not(.groups-mode)>.conversation-pane {
        display:flex!important;flex-direction:column!important;
      }
      :host .conversation-pane>.pane-header,
      :host .conversation-pane>.search-box,
      :host .conversation-pane>.conversation-tabs {flex-shrink:0!important}
      :host .conversation-pane>.conversation-list {flex:1 1 0!important;min-height:0!important;height:auto!important;padding-bottom:12px!important;overflow:auto!important}
      :host .conversation-pane>app-workspace-chat-request-center {flex:1 1 0;min-height:0;width:100%}
      :host .mobile-primary-nav {
        grid-column:1;grid-row:2;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));
        min-height:64px;padding:0 8px env(safe-area-inset-bottom,0px);box-sizing:content-box;
        border-top:1px solid var(--chat-royal-line,#d5dded);border-radius:12px 12px 0 0;
        background:var(--chat-header-bg,#fff);color:var(--chat-rail-text,#111);z-index:5;
      }
      :host .mobile-primary-nav a {position:relative;display:grid;place-items:center;align-content:center;gap:3px;min-height:64px;color:inherit;text-decoration:none;font-size:13px}
      :host .mobile-primary-nav a>span {display:grid;place-items:center}
      :host .mobile-primary-nav svg {width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
      :host .mobile-primary-nav a.active::before {content:'';position:absolute;top:0;left:50%;transform:translateX(-50%);width:46px;height:3px;border-radius:0 0 4px 4px;background:currentColor}
      :host .mobile-primary-nav a:focus-visible {outline:2px solid currentColor;outline-offset:-4px;border-radius:6px}
      :host .groups-workspace-page {padding:22px 16px!important;overflow:auto!important}
      :host .calls-history-page {padding:0!important;overflow:hidden!important;grid-template-rows:auto auto minmax(0,1fr)!important}
      :host .calls-history-header {gap:12px!important;padding:22px 16px 12px!important;align-items:center!important}
      :host .calls-history-header::before {content:none!important}
      :host .calls-history-header .call-refresh-label {display:none!important}
      :host .calls-history-header>div {min-width:0}
      :host .calls-history-header h1 {font-size:26px!important;font-weight:700!important;line-height:1.2!important;margin:0!important}
      :host .calls-history-header p {display:block!important;margin:7px 0 0!important;font-size:13px!important;line-height:1.5!important}
      :host .calls-history-header>button {display:grid!important;place-items:center!important;flex:0 0 44px!important;width:44px!important;height:44px!important;padding:0!important;font-size:0!important;border-radius:10px!important}
      :host .calls-history-toolbar {display:grid!important;gap:12px!important;padding:4px 16px 16px!important}
      :host .calls-history-toolbar>label {position:static!important;display:flex!important;width:100%!important;min-width:0!important;height:44px!important;gap:8px!important;padding:0 12px!important;border:1px solid var(--chat-royal-line,#d5dded)!important;border-radius:10px!important;background:#fff!important;box-sizing:border-box!important}
      :host .calls-history-toolbar>label span {font-size:22px!important;flex-shrink:0}
      :host .calls-history-toolbar>label input {display:block!important;min-width:0!important;width:100%!important;font-size:16px!important}
      :host .calls-history-toolbar>div {display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important;width:100%!important}
      :host .calls-history-toolbar>div button {display:block!important;min-width:0!important;min-height:42px!important;padding:8px 4px!important;border:1px solid var(--chat-royal-line,#d5dded)!important;border-radius:8px!important;font-size:12px!important;line-height:18px!important;font-weight:600!important}
      :host .calls-history-list {min-height:0!important;overflow:auto!important}
      :host .calls-history-list::before {content:none!important}
      :host .call-history-row {grid-template-columns:44px minmax(0,1fr) 44px!important;gap:7px 12px!important;min-height:0!important;padding:16px!important}
      :host .call-history-avatar {grid-column:1;grid-row:1/3;width:44px!important;height:44px!important;align-self:start}
      :host .call-history-copy {grid-column:2;grid-row:1}
      :host .call-history-copy strong {font-size:15px!important;font-weight:600!important}
      :host .call-history-copy p {font-size:12px!important;line-height:18px!important;flex-wrap:wrap}
      :host .call-history-meta {grid-column:2!important;grid-row:2!important;text-align:left!important;font-size:11px!important;line-height:17px!important;gap:2px}
      :host .call-history-meta small {display:block!important}
      :host .call-history-actions {grid-column:3!important;grid-row:1/3!important;align-self:center!important}
      :host .call-history-actions button.redial {width:44px!important;height:44px!important;border-radius:50%!important}
      :host .call-history-actions button.redial span {font-size:22px!important}
      :host .call-history-state {margin:0!important;padding:48px 24px!important;line-height:1.6!important}
    }

    @media(max-width:700px) {
      :host .messenger-shell .pane-header {
        flex-wrap:wrap!important;height:auto!important;min-height:100px!important;
        padding:12px 20px!important;gap:8px 12px!important;
      }
      :host .pane-header .pane-title-breadcrumb {
        display:flex!important;order:-1;flex:0 0 100%;min-width:0;margin:0;
        min-height:24px;font-size:14px;line-height:24px;
      }
      :host .pane-header .pane-title-breadcrumb strong {margin:0!important}
    }

    :host .groups-hub-header .chat-section-breadcrumb,
    :host .calls-history-header .chat-section-breadcrumb {
      display:flex!important;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 16px;
      color:inherit;font-size:14px;line-height:22px;
    }
    :host .chat-section-breadcrumb a {color:inherit;text-decoration:none}
    :host .chat-section-breadcrumb a:hover {text-decoration:underline;text-underline-offset:3px}
    :host .chat-section-breadcrumb strong {font-size:inherit!important;font-weight:700}
    :host .chat-title:focus-visible {outline:2px solid currentColor;outline-offset:4px;border-radius:4px}
    @media(min-width:901px) {
      :host .messenger-shell:not(.calls-mode):not(.groups-mode):not(.request-center-mode)>.conversation-pane {display:flex!important;flex-direction:column;min-height:0}
      :host .conversation-pane>.pane-header {flex-shrink:0}
      :host .conversation-pane>.search-box {flex-shrink:0;margin:18px 29px 22px!important}
      :host .conversation-pane>.conversation-list {flex:1 1 0;min-height:0;height:auto!important}
    }

    /* The wrapper owns the search border and keyboard focus treatment. */
    :host .messenger-shell .calls-history-toolbar>label input,
    :host .messenger-shell .calls-history-toolbar>label input:focus,
    :host .messenger-shell .calls-history-toolbar>label input:focus-visible {
      border:0!important;border-radius:0!important;background:transparent!important;
      box-shadow:none!important;outline:0!important;padding:0!important;min-height:24px;
    }
    :host .messenger-shell .calls-history-toolbar>label:focus-within {
      border-color:var(--chat-royal,#4263eb)!important;
      box-shadow:0 0 0 2px var(--chat-royal,#4263eb)!important;
    }
    /* Final avatar geometry and member action columns, shared by all themes. */
    :host :is(.conversation-avatar,.group-avatar,.group-info-image,.details-image,.group-member-avatar,.message-avatar,.groups-hub-avatar,.call-history-avatar,.contact-qr-avatar,.video-lightbox-avatar,.mobile-list-avatar) {
      aspect-ratio:1!important;flex-shrink:0!important;border-radius:50%!important;box-sizing:border-box!important;
    }
    :host :is(.conversation-avatar,.group-avatar,.group-info-image,.details-image,.group-member-avatar,.message-avatar,.groups-hub-avatar,.contact-qr-avatar,.video-lightbox-avatar,.mobile-list-avatar) {overflow:hidden!important}
    :host :is(.conversation-avatar,.group-avatar,.group-info-image,.details-image,.group-member-avatar,.groups-hub-avatar,.call-history-avatar,.mobile-list-avatar) img {
      display:block!important;width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;object-fit:cover!important;border-radius:50%!important;
    }
    :host .call-history-avatar i {border-radius:50%!important}
    :host .group-member-row {grid-template-columns:56px minmax(0,1fr) auto 44px!important;align-items:center!important}
    :host .group-member-row>.group-member-avatar {grid-column:1;grid-row:1}
    :host .group-member-row>.group-member-copy {grid-column:2;grid-row:1;min-width:0}
    :host .group-member-copy :is(strong,b,small) {display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    :host .group-member-row>.member-role {grid-column:3;grid-row:1;white-space:nowrap}
    :host .group-member-row>.member-menu {grid-column:4;grid-row:1;justify-self:end;align-self:center!important}
    :host .member-menu-trigger {width:44px!important;height:44px!important;display:grid!important;place-items:center!important;padding:0!important}
    :host .group-photo-error {color:#b42318!important;font-size:14px;overflow-wrap:anywhere}
    @media(max-width:480px) {
      :host .group-member-row {grid-template-columns:40px minmax(0,1fr) auto 44px!important;gap:6px!important}
      :host .group-member-avatar {width:40px!important;height:40px!important}
      :host .group-member-copy small {font-size:12px!important}
      :host .group-member-row>.member-role {font-size:11px!important;padding:4px!important}
    }

    /* Polished, office-ready call controls. */
    :host .chat-actions>.call-action:not(.search-action),
    :host .chat-open .chat-actions>.call-action:not(.search-action) {
      display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:8px!important;
      width:auto!important;min-width:88px!important;height:42px!important;padding:0 14px!important;
      border:1px solid #cbd5e1!important;border-radius:10px!important;background:#fff!important;color:#243b53!important;
      box-shadow:0 1px 2px rgba(15,23,42,.06)!important;font:600 13px/1 Arial,"Helvetica Neue",sans-serif!important;
      letter-spacing:.01em!important;cursor:pointer!important;transition:background-color .16s ease,border-color .16s ease,box-shadow .16s ease,transform .16s ease!important;
    }
    :host .chat-actions>.call-action:not(.search-action) svg {width:19px!important;height:19px!important;flex:0 0 19px!important;stroke:currentColor!important;stroke-width:1.9!important}
    :host .chat-actions>.call-action:not(.search-action):hover {border-color:#8da2b8!important;background:#f8fafc!important;box-shadow:0 4px 12px rgba(15,23,42,.1)!important;transform:translateY(-1px)!important}
    :host .chat-actions>.video-call-action:not(.search-action) {border-color:#345ee8!important;background:#345ee8!important;color:#fff!important;box-shadow:0 3px 10px rgba(52,94,232,.22)!important}
    :host .chat-actions>.video-call-action:not(.search-action):hover {border-color:#294dcc!important;background:#294dcc!important;box-shadow:0 5px 14px rgba(52,94,232,.28)!important}
    :host .chat-actions>.call-action:not(.search-action):active {transform:translateY(0)!important;box-shadow:0 1px 3px rgba(15,23,42,.12)!important}
    :host .chat-actions>.call-action:not(.search-action):focus-visible {outline:3px solid rgba(52,94,232,.24)!important;outline-offset:2px!important}
    :host .dark-mode .chat-actions>.call-action:not(.search-action) {border-color:#475569!important;background:#1e293b!important;color:#e2e8f0!important}
    :host .dark-mode .chat-actions>.video-call-action:not(.search-action) {border-color:#6280ee!important;background:#4667df!important;color:#fff!important}
    :host .high-contrast .chat-actions>.call-action:not(.search-action) {border:2px solid currentColor!important;box-shadow:none!important}
    @media(max-width:900px) {
      :host .chat-pane.mobile-open .chat-actions {grid-template-columns:repeat(3,36px)!important;width:108px!important;gap:0!important}
      :host .chat-pane.mobile-open .chat-actions>.call-action:not(.search-action),
      :host .chat-open .chat-actions>.call-action:not(.search-action) {
        display:grid!important;place-items:center!important;width:36px!important;min-width:36px!important;height:36px!important;padding:0!important;
        border-color:transparent!important;border-radius:10px!important;background:transparent!important;color:#334155!important;box-shadow:none!important;
      }
      :host .chat-pane.mobile-open .chat-actions>.video-call-action:not(.search-action) {background:#345ee8!important;color:#fff!important;box-shadow:0 2px 7px rgba(52,94,232,.24)!important}
      :host .chat-pane.mobile-open .chat-actions>.call-action:not(.search-action) svg {width:20px!important;height:20px!important}
      :host .chat-actions .call-action-label {display:none!important}
    }
    @media(prefers-reduced-motion:reduce) {
      :host .chat-actions>.call-action:not(.search-action) {transition:none!important}
    }

    /* Premium conference toolbar for the active audio/video call screen. */
    :host .call-stage>footer {
      position:relative!important;z-index:12!important;align-self:center!important;justify-self:center!important;
      display:flex!important;align-items:center!important;justify-content:center!important;flex-wrap:nowrap!important;gap:6px!important;
      width:max-content!important;max-width:calc(100% - 40px)!important;min-height:72px!important;height:auto!important;
      margin:0 auto 22px!important;padding:8px!important;overflow-x:auto!important;overflow-y:hidden!important;
      border:1px solid rgba(255,255,255,.12)!important;border-radius:18px!important;
      background:rgba(15,23,42,.94)!important;box-shadow:0 18px 48px rgba(2,6,23,.35),inset 0 1px rgba(255,255,255,.08)!important;
      backdrop-filter:blur(18px)!important;scrollbar-width:none!important;box-sizing:border-box!important;
    }
    :host .call-stage>footer::-webkit-scrollbar {display:none!important}
    :host .call-stage.chat-open>footer {max-width:calc(100% - 440px)!important;transform:translateX(-200px)!important}
    :host .call-stage>footer button {
      position:relative!important;display:none!important;place-items:center!important;flex:0 0 auto!important;
      width:52px!important;min-width:52px!important;height:52px!important;margin:0!important;padding:0!important;
      border:1px solid rgba(255,255,255,.1)!important;border-radius:14px!important;background:#273449!important;color:#f8fafc!important;
      box-shadow:none!important;font-size:0!important;cursor:pointer!important;
      transition:background-color .16s ease,border-color .16s ease,transform .16s ease!important;
    }
    :host .call-stage>footer button:nth-of-type(-n+5),
    :host .call-stage>footer .hang-up {display:grid!important}
    :host .call-stage>footer button:nth-of-type(-n+5)::after {
      font-family:'Material Symbols Outlined'!important;font-size:24px!important;font-weight:400!important;line-height:1!important;
    }
    :host .call-stage>footer button:hover {border-color:rgba(255,255,255,.24)!important;background:#34435a!important;transform:translateY(-1px)!important}
    :host .call-stage>footer button:active {transform:translateY(0)!important}
    :host .call-stage>footer button.off {border-color:rgba(248,113,113,.34)!important;background:#4b2831!important;color:#fecaca!important}
    :host .call-stage>footer button.off::before {content:'';position:absolute;width:28px;height:2px;border-radius:2px;background:#f87171;transform:rotate(-42deg)}
    :host .call-stage>footer .hang-up {
      grid-auto-flow:column!important;gap:8px!important;width:auto!important;min-width:118px!important;padding:0 17px!important;
      border-color:#dc2626!important;border-radius:14px!important;background:#dc2626!important;color:#fff!important;
      box-shadow:0 7px 18px rgba(220,38,38,.28)!important;font-size:14px!important;font-weight:700!important;
    }
    :host .call-stage>footer .hang-up::before {content:'call_end';font-family:'Material Symbols Outlined';font-size:22px;font-weight:400;line-height:1}
    :host .call-stage>footer .hang-up::after {content:none!important}
    :host .call-stage>footer .hang-up:hover {border-color:#b91c1c!important;background:#b91c1c!important}
    :host .call-stage>footer button:focus-visible {outline:3px solid #93c5fd!important;outline-offset:3px!important}
    :host .in-call-chat>header button {display:grid!important;place-items:center!important;width:40px!important;height:40px!important;padding:0!important;border:1px solid #d7deea!important;border-radius:10px!important;background:#fff!important}
    :host .in-call-chat form>button {display:grid!important;place-items:center!important;width:48px!important;height:48px!important;border-radius:12px!important;background:#315ee7!important;color:#fff!important;cursor:pointer!important}
    :host .in-call-chat form>button:disabled {background:#dce3ef!important;color:#8b98aa!important;cursor:not-allowed!important}
    @media(max-width:900px) {
      :host .call-stage>footer,
      :host .call-stage.chat-open>footer {
        width:calc(100% - 24px)!important;max-width:none!important;min-height:68px!important;margin:0 12px max(12px,env(safe-area-inset-bottom))!important;
        padding:8px!important;gap:5px!important;border-radius:16px!important;background:rgba(15,23,42,.97)!important;transform:none!important;
      }
      :host .call-stage>footer button {width:44px!important;min-width:44px!important;height:44px!important;border-radius:12px!important}
      :host .call-stage>footer button:nth-of-type(-n+5)::after {font-size:22px!important}
      :host .call-stage>footer .hang-up {min-width:48px!important;width:48px!important;padding:0!important;border-radius:12px!important;font-size:0!important}
      :host .call-stage>footer .hang-up::before {font-size:23px!important}
    }
    @media(max-width:390px) {
      :host .call-stage>footer {justify-content:flex-start!important}
      :host .call-stage>footer button {width:42px!important;min-width:42px!important;height:42px!important}
      :host .call-stage>footer .hang-up {width:46px!important;min-width:46px!important}
    }

    /* Keep every meeting action reachable; the dock scrolls instead of hiding controls. */
    :host .call-stage>footer {justify-content:flex-start!important;scroll-snap-type:x proximity!important;overscroll-behavior-x:contain!important}
    :host .call-stage>footer button,
    :host .call-stage>footer button:nth-of-type(n+6) {
      display:inline-flex!important;align-items:center!important;justify-content:center!important;flex-direction:column!important;gap:4px!important;
      width:auto!important;min-width:76px!important;height:56px!important;padding:6px 10px!important;
      color:#e8edf5!important;font:600 10px/1.15 Arial,"Helvetica Neue",sans-serif!important;text-align:center!important;
      white-space:nowrap!important;scroll-snap-align:start!important;box-sizing:border-box!important;
    }
    :host .call-stage>footer button:nth-of-type(-n+5) {min-width:64px!important;padding:5px 8px!important}
    :host .call-stage>footer button:nth-of-type(-n+5)::after {font-size:22px!important}
    :host .call-stage>footer button:disabled {display:inline-flex!important;opacity:.42!important;filter:saturate(.45)!important;cursor:not-allowed!important}
    :host .call-stage>footer .hang-up {
      position:sticky!important;right:0!important;z-index:2!important;display:inline-flex!important;flex-direction:row!important;
      min-width:116px!important;height:56px!important;padding:0 16px!important;font-size:13px!important;
      box-shadow:-10px 0 14px rgba(15,23,42,.94),0 7px 18px rgba(220,38,38,.28)!important;
    }
    :host .call-stage>footer .hang-up.secondary {right:0!important;min-width:92px!important;background:#7f1d1d!important;border-color:#991b1b!important}
    @media(max-width:900px) {
      :host .call-stage>footer {justify-content:flex-start!important;padding-right:8px!important}
      :host .call-stage>footer button,
      :host .call-stage>footer button:nth-of-type(n+6) {min-width:68px!important;width:auto!important;height:48px!important;padding:5px 8px!important;font-size:9px!important;border-radius:11px!important}
      :host .call-stage>footer button:nth-of-type(-n+5) {min-width:54px!important}
      :host .call-stage>footer button:nth-of-type(-n+5)::after {font-size:20px!important}
      :host .call-stage>footer .hang-up {min-width:52px!important;width:52px!important;height:48px!important;padding:0!important;font-size:0!important;box-shadow:-8px 0 12px rgba(15,23,42,.96),0 5px 14px rgba(220,38,38,.28)!important}
      :host .call-stage>footer .hang-up.secondary {min-width:58px!important;width:58px!important;font-size:9px!important}
    }

    /* Final call-dock geometry: stay inside the viewport and never clip behind OS/browser chrome. */
    :host .call-overlay .call-stage>footer {
      position:absolute!important;left:50%!important;right:auto!important;bottom:max(18px,env(safe-area-inset-bottom))!important;
      display:flex!important;flex-wrap:wrap!important;align-content:center!important;justify-content:center!important;
      width:min(1120px,calc(100% - 48px))!important;max-width:none!important;min-height:72px!important;max-height:148px!important;
      margin:0!important;padding:9px!important;overflow-x:hidden!important;overflow-y:auto!important;
      border:1px solid rgba(148,163,184,.3)!important;border-radius:20px!important;
      background:rgba(10,18,32,.96)!important;box-shadow:0 18px 52px rgba(0,0,0,.4)!important;
      transform:translateX(-50%)!important;box-sizing:border-box!important;
    }
    :host .call-overlay .call-stage.chat-open>footer {
      left:calc((100% - 400px) / 2)!important;width:min(960px,calc(100% - 448px))!important;transform:translateX(-50%)!important;
    }
    :host .call-overlay .call-stage>footer button,
    :host .royal-blue-theme .call-overlay .call-stage>footer button,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .call-overlay .call-stage>footer button {
      display:inline-flex!important;flex:0 0 auto!important;align-items:center!important;justify-content:center!important;
      min-width:72px!important;height:56px!important;padding:6px 10px!important;
      border:1px solid #475569!important;border-radius:13px!important;background:#263449!important;color:#f8fafc!important;
      box-shadow:0 1px 2px rgba(0,0,0,.2)!important;font:600 10px/1.15 Arial,"Helvetica Neue",sans-serif!important;
      opacity:1!important;visibility:visible!important;
    }
    :host .call-overlay .call-stage>footer button:hover {border-color:#718198!important;background:#35465f!important;color:#fff!important}
    :host .call-overlay .call-stage>footer button.off {border-color:#b4535a!important;background:#4a252c!important;color:#fee2e2!important}
    :host .call-overlay .call-stage>footer button:disabled {border-color:#334155!important;background:#1b2638!important;color:#8491a3!important;opacity:.72!important}
    :host .call-overlay .call-stage>footer .hang-up,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .call-overlay .call-stage>footer .hang-up {
      position:static!important;order:99!important;min-width:112px!important;border-color:#ef3340!important;background:#df202b!important;color:#fff!important;
      box-shadow:0 6px 16px rgba(223,32,43,.3)!important;
    }
    :host .call-overlay .call-stage>footer .hang-up:hover {border-color:#ff5963!important;background:#c91520!important}
    :host .call-overlay .video-grid {padding-bottom:170px!important}
    @media(max-width:900px) {
      :host .call-overlay .call-stage>footer,
      :host .call-overlay .call-stage.chat-open>footer {
        left:12px!important;right:12px!important;bottom:max(10px,env(safe-area-inset-bottom))!important;
        justify-content:flex-start!important;flex-wrap:nowrap!important;width:auto!important;max-width:none!important;min-height:68px!important;max-height:68px!important;
        padding:7px 8px 10px!important;gap:6px!important;overflow-x:auto!important;overflow-y:hidden!important;
        border-radius:16px!important;transform:none!important;scrollbar-width:thin!important;scrollbar-color:#64748b transparent!important;
      }
      :host .call-overlay .call-stage>footer::-webkit-scrollbar {display:block!important;height:3px!important}
      :host .call-overlay .call-stage>footer::-webkit-scrollbar-thumb {border-radius:3px!important;background:#64748b!important}
      :host .call-overlay .call-stage>footer button,
      :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .call-overlay .call-stage>footer button {
        min-width:62px!important;width:auto!important;height:48px!important;padding:5px 8px!important;border-radius:11px!important;font-size:9px!important;
      }
      :host .call-overlay .call-stage>footer button:nth-of-type(-n+5) {min-width:54px!important}
      :host .call-overlay .call-stage>footer .hang-up,
      :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .call-overlay .call-stage>footer .hang-up {
        position:sticky!important;right:0!important;min-width:50px!important;width:50px!important;padding:0!important;font-size:0!important;
        box-shadow:-9px 0 12px rgba(10,18,32,.96),0 5px 14px rgba(223,32,43,.28)!important;
      }
      :host .call-overlay .video-grid {padding-bottom:88px!important}
    }

    /* Meet-style primary command bar and overflow tools. */
    :host .call-overlay .call-stage>.call-command-bar,
    :host .call-overlay .call-stage.chat-open>.call-command-bar {
      left:calc((100% - (var(--call-chat-width,0px))) / 2)!important;bottom:max(18px,env(safe-area-inset-bottom))!important;
      display:flex!important;justify-content:center!important;align-items:center!important;flex-wrap:nowrap!important;
      width:max-content!important;max-width:calc(100% - var(--call-chat-width,0px) - 32px)!important;height:76px!important;min-height:76px!important;
      padding:8px 10px!important;gap:4px!important;overflow:visible!important;border-radius:20px!important;
    }
    :host .call-overlay .call-stage.chat-open {--call-chat-width:400px}
    :host .call-command-bar>.primary-call-control,
    :host .call-command-bar>.hang-up,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .call-command-bar>.primary-call-control,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .call-command-bar>.hang-up {
      position:relative!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;
      width:68px!important;min-width:68px!important;height:58px!important;padding:5px 4px!important;gap:3px!important;
      border:0!important;border-radius:13px!important;background:transparent!important;color:#e8eef8!important;box-shadow:none!important;
      font:600 11px/1.1 Arial,"Helvetica Neue",sans-serif!important;cursor:pointer!important;
    }
    :host .call-command-bar>.primary-call-control::before,
    :host .call-command-bar>.primary-call-control::after {display:none!important;content:none!important}
    :host .call-command-bar>.primary-call-control>.material-symbols-outlined {font-size:25px!important;line-height:28px!important;color:inherit!important}
    :host .call-command-bar>.primary-call-control>small,
    :host .call-command-bar>.hang-up>small {display:block!important;color:inherit!important;font:inherit!important;white-space:nowrap!important}
    :host .call-command-bar>.primary-call-control:hover {background:#25344a!important;color:#fff!important}
    :host .call-command-bar>.primary-call-control.active {background:#173f66!important;color:#93c5fd!important}
    :host .call-command-bar>.primary-call-control.off {background:#4b252d!important;color:#fecaca!important}
    :host .call-command-bar>.hang-up,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .call-command-bar>.hang-up {
      position:relative!important;right:auto!important;order:0!important;width:68px!important;min-width:68px!important;height:58px!important;padding:5px 4px!important;
      border-radius:13px!important;background:#dc2626!important;color:#fff!important;box-shadow:none!important;font-size:11px!important;
    }
    :host .call-command-bar>.hang-up::before,:host .call-command-bar>.hang-up::after {display:none!important;content:none!important}
    :host .call-command-bar>.hang-up>.material-symbols-outlined {font-size:25px!important;line-height:28px!important}
    :host .call-more-menu {
      position:absolute!important;z-index:30!important;right:74px!important;bottom:calc(100% + 12px)!important;
      display:grid!important;grid-template-columns:repeat(2,minmax(180px,1fr))!important;align-content:start!important;
      width:min(430px,calc(100vw - 40px))!important;max-height:min(520px,calc(100dvh - 130px))!important;padding:10px!important;gap:4px!important;
      overflow:auto!important;border:1px solid #d8e0ea!important;border-radius:16px!important;background:#fff!important;color:#172033!important;
      box-shadow:0 22px 60px rgba(0,0,0,.32)!important;box-sizing:border-box!important;
    }
    :host .call-more-menu>header {grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;padding:6px 8px 10px;border-bottom:1px solid #e5eaf0;margin-bottom:4px}
    :host .call-more-menu>header strong {font-size:15px!important;color:#172033!important}
    :host .call-more-menu>header button {display:grid!important;place-items:center!important;width:34px!important;min-width:34px!important;height:34px!important;padding:0!important;border:0!important;border-radius:9px!important;background:#f1f5f9!important;color:#334155!important}
    :host .call-more-menu>button,
    :host .royal-blue-theme:not(.dark-mode):not(.high-contrast) .call-more-menu>button {
      display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;
      width:100%!important;min-width:0!important;height:44px!important;padding:0 11px!important;gap:10px!important;
      border:0!important;border-radius:9px!important;background:#fff!important;color:#27364a!important;box-shadow:none!important;
      font:600 12px/1.2 Arial,"Helvetica Neue",sans-serif!important;text-align:left!important;white-space:normal!important;
    }
    :host .call-more-menu>button::before,:host .call-more-menu>button::after {display:none!important;content:none!important}
    :host .call-more-menu>button>.material-symbols-outlined {font-size:20px!important;color:#52657b!important}
    :host .call-more-menu>button:hover {background:#eef4ff!important;color:#173d76!important}
    :host .call-more-menu>button:disabled {background:#f8fafc!important;color:#94a3b8!important;opacity:1!important}
    :host .call-more-menu>button.danger {color:#b4232c!important}
    :host .call-dialog-backdrop {position:fixed;z-index:2200;inset:0;display:grid;place-items:center;padding:20px;background:rgba(7,14,26,.62);backdrop-filter:blur(5px)}
    :host .call-dialog {width:min(460px,100%);padding:22px;border:1px solid #dbe3ee;border-radius:18px;background:#fff;color:#172033;box-shadow:0 26px 80px rgba(0,0,0,.34);box-sizing:border-box}
    :host .call-dialog>header {display:grid;grid-template-columns:44px minmax(0,1fr) 36px;align-items:start;gap:12px;margin-bottom:20px}
    :host .call-dialog>header>span {display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:#eaf1ff;color:#315ee7;font-size:24px}
    :host .call-dialog>header>div {display:grid;gap:5px}.call-dialog>header strong{font-size:19px}.call-dialog>header small{color:#64748b;font-size:13px;line-height:1.45}
    :host .call-dialog>header>button {display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:9px;background:#f1f5f9;color:#475569;cursor:pointer}
    :host .call-dialog>label {display:grid;gap:7px;color:#344256;font-size:12px;font-weight:700}
    :host .call-dialog>label input {width:100%;height:44px;padding:0 12px;border:1px solid #bac6d6;border-radius:10px;background:#fff;color:#172033;font:14px Arial,sans-serif;box-sizing:border-box;outline:0}
    :host .call-dialog>label input:focus {border-color:#315ee7;box-shadow:0 0 0 3px rgba(49,94,231,.14)}
    :host .call-dialog>footer {position:static!important;display:flex!important;justify-content:flex-end!important;width:auto!important;height:auto!important;min-height:0!important;max-height:none!important;margin:22px 0 0!important;padding:0!important;gap:9px!important;overflow:visible!important;border:0!important;background:transparent!important;box-shadow:none!important;transform:none!important}
    :host .call-dialog>footer button {display:inline-flex!important;width:auto!important;min-width:92px!important;height:40px!important;padding:0 15px!important;border:1px solid #cbd5e1!important;border-radius:9px!important;background:#fff!important;color:#334155!important;font:700 13px Arial,sans-serif!important}
    :host .call-dialog>footer button.primary {border-color:#315ee7!important;background:#315ee7!important;color:#fff!important}
    /* Keep call dialogs readable even when meeting/theme header rules are active. */
    :host .call-overlay .call-dialog-backdrop>.call-dialog {background:#fff!important;color:#172033!important}
    :host .call-overlay .call-dialog-backdrop>.call-dialog>header {background:#fff!important;color:#172033!important}
    :host .call-overlay .call-dialog-backdrop>.call-dialog>header strong {color:#172033!important}
    :host .call-overlay .call-dialog-backdrop>.call-dialog>header small {color:#64748b!important}
    :host .call-overlay .call-dialog-backdrop>.call-dialog>label {color:#344256!important}
    :host .call-overlay .call-dialog-backdrop>.call-dialog>label input {background:#fff!important;color:#172033!important;-webkit-text-fill-color:#172033!important}
    :host .call-overlay .call-dialog-backdrop>.call-dialog>footer {background:transparent!important;color:#172033!important}
    @media(max-width:900px) {
      :host .call-overlay .call-stage>.call-command-bar,:host .call-overlay .call-stage.chat-open>.call-command-bar {--call-chat-width:0px;left:10px!important;right:10px!important;width:auto!important;max-width:none!important;height:70px!important;min-height:70px!important;padding:7px 5px!important;gap:1px!important;transform:none!important;overflow:visible!important}
      :host .call-command-bar>.primary-call-control,:host .call-command-bar>.hang-up {flex:1 1 0!important;width:auto!important;min-width:45px!important;height:54px!important;padding:4px 2px!important;font-size:9px!important}
      :host .call-command-bar>.primary-call-control>.material-symbols-outlined,:host .call-command-bar>.hang-up>.material-symbols-outlined {font-size:22px!important;line-height:25px!important}
      :host .call-more-menu {position:fixed!important;left:10px!important;right:10px!important;bottom:92px!important;grid-template-columns:1fr!important;width:auto!important;max-height:62dvh!important;border-radius:18px!important}
      :host .call-dialog-backdrop {align-items:end;padding:0}
      :host .call-dialog {width:100%;padding:20px;border-radius:20px 20px 0 0}
    }
    @media(max-width:560px) {
      :host .call-overlay .call-stage>.call-command-bar,:host .call-overlay .call-stage.chat-open>.call-command-bar {height:60px!important;min-height:60px!important;padding:6px 4px!important}
      :host .call-command-bar>.primary-call-control,:host .call-command-bar>.hang-up {min-width:0!important;height:46px!important;padding:3px 1px!important}
      :host .call-command-bar>.primary-call-control>small,:host .call-command-bar>.hang-up>small {display:none!important}
      :host .call-command-bar>.primary-call-control>.material-symbols-outlined,:host .call-command-bar>.hang-up>.material-symbols-outlined {font-size:23px!important;line-height:28px!important}
      :host .call-more-menu {bottom:80px!important}
      :host .call-overlay .video-grid {padding-bottom:72px!important}
    }
    @media(max-width:900px) {
      :host .call-stage.chat-open>.in-call-chat {
        position:absolute!important;z-index:24!important;inset:0 0 82px!important;display:grid!important;
        grid-template-rows:64px minmax(0,1fr) 92px!important;width:100%!important;height:auto!important;
        border:0!important;background:#f8fafc!important;color:#172033!important;
      }
      :host .call-stage.chat-open>.in-call-chat>header {display:flex!important;align-items:center!important;justify-content:space-between!important;padding:0 16px!important;border-bottom:1px solid #dbe3ee!important;background:#fff!important}
      :host .call-stage.chat-open>.in-call-chat>header strong {font-size:18px!important}
      :host .call-stage.chat-open>.in-call-chat>.in-call-chat-messages {padding:16px!important}
      :host .call-stage.chat-open>.in-call-chat form {padding:12px!important;background:#fff!important}
      :host .call-stage.chat-open>.in-call-chat form>div {display:none!important}
    }

    @media(max-width:767px) {
      :host,
      :host .messenger-shell[class],
      :host .messenger-shell.chat-open {
        height:100%!important;
        max-height:100%!important;
      }
    }

    @media(max-width:900px) {
      :host :is(.mobile-primary-nav,.mobile-chat-nav,.mobile-thread-nav,.calls-mobile-nav) :is(a,button) {
        font-size:0!important;
        line-height:0!important;
        gap:0!important;
      }

      :host .mobile-primary-nav .mobile-nav-label {
        display:none!important;
      }
    }

  `
})
export class WorkspaceChatPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly devicePermissions = new WorkspaceChatDevicePermissionStore(() => this.auth.currentUserId());
  private readonly nativePush = inject(NativePushService);
  private readonly realtime = inject(WorkspaceChatRealtimeService);
  private readonly chatCrypto = inject(WorkspaceChatCryptoService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly accountContext = inject(AccountContextService);
  private readonly toast = inject(ToastService);
  private readonly realtimeSubscriptions = new Subscription();
  readonly groups = signal<GroupItem[]>([]);
  readonly selectedGroup = signal<GroupItem | null>(null);
  readonly activeSection = signal<'chat' | 'groups' | 'calls'>('chat');
  readonly showAccountNavigation = signal(false);

  get brandRoute(): string {
    return this.accountContext.isGroupAccount() ? '/account/groups' : '/';
  }
  readonly allCallSessions = signal<WorkspaceCallHistoryEntry[]>([]);
  readonly callHistoryLoading = signal(false);
  readonly callHistoryError = signal('');
  readonly callHistoryFilter = signal<'all' | 'group' | 'individual'>('all');
  callHistorySearch = '';
   readonly messages = signal<WorkspaceChatMessage[]>([]);
   readonly mobileChatOpen = signal(false);
   readonly directChatPanelOpen = signal(false);
    readonly directChatCandidates = signal<WorkspaceChatDirectoryUser[]>([]);
    readonly chatContacts = signal<WorkspaceChatContact[]>([]);
    readonly directChatContact = signal<WorkspaceChatContact | null>(null);
    readonly chatContactRequests = signal<WorkspaceChatContactRequest[]>([]);
    readonly chatGroupInvites = signal<GroupInviteItem[]>([]);
    readonly directorySearchRan = signal(false);
    readonly friendshipNotice = signal<WorkspaceChatContact | null>(null);
    readonly requestCenterLoading = signal(false);
    readonly requestCenterError = signal('');
    readonly requestCenterBusy = signal<string | null>(null);
   readonly detailsOpen = signal(false);
   readonly routedInfoPage = signal(false);
   readonly menuOpen = signal(false);
   readonly chatMenuPosition = signal<{ left: number; top: number } | null>(null);
   readonly settingsDialog = signal<'conversation' | 'notifications' | 'retention' | 'privacy' | 'clear' | 'exit' | 'delete' | null>(null);
   readonly messageSearchOpen = signal(false);
   readonly globalSearchOpen = signal(false);
   readonly globalSearchLoading = signal(false);
   readonly globalSearchRan = signal(false);
   readonly globalSearchResults = signal<WorkspaceChatSearchResult[]>([]);
   readonly globalSearchHasMore = signal(false);
   readonly loadingOlderMessages = signal(false);
   readonly hasOlderMessages = signal(false);
   readonly selectedMessageId = signal<number | null>(null);
   readonly firstUnreadMessageId = signal<number | null>(null);
    readonly messageMenuPosition = signal<{ left: number; top: number; maxHeight: number } | null>(null);
    readonly pinnedMessageMenuOpen = signal(false);
   readonly replyingTo = signal<WorkspaceChatMessage | null>(null);
   readonly selectedThreadRoot = signal<WorkspaceChatMessage | null>(null);
   readonly onlineCount = signal(0);
   readonly typingNames = signal<string[]>([]);
   readonly callOpen = signal(false);
   readonly inCallChatOpen = signal(false);
   readonly callMoreMenuOpen = signal(false);
   readonly callDialog = signal<WorkspaceCallDialog | null>(null);
   callDialogValue = '';
   private callDialogResolver?: (value: string | null) => void;
   readonly inCallMessages = signal<InCallMessage[]>([]);
   inCallDraft = '';
   readonly activeCallGroupId = signal<number | null>(null);
   readonly activeCallName = signal('');
   readonly heldCalls = signal<WorkspaceCallContext[]>([]);
   readonly pendingSecondCall = signal<{ groupId: number; groupName: string } | null>(null);
   readonly callType = signal<'audio' | 'video'>('audio');
   readonly webinarMode = signal(false);
   readonly microphoneMuted = signal(false);
   readonly cameraOff = signal(false);
   readonly callOnHold = signal(false);
   readonly noiseSuppression = signal(true);
   readonly videoEffect = signal<'none' | 'soft' | 'low-light' | 'mono' | 'background-blur' | 'virtual-background'>('none');
   readonly remotePeerIds = signal<string[]>([]);
   readonly waitingForAdmission = signal(false);
   readonly isCallModerator = signal(false);
   readonly meetingAccessCode = signal('');
   readonly waitingParticipants = signal<WorkspaceCallParticipantInfo[]>([]);
   readonly callParticipants = signal<Record<string, CallParticipantView>>({});
   readonly meetingPollMessages = signal<WorkspaceChatMessage[]>([]);
   readonly breakoutRooms = signal<string[]>([]);
   readonly currentBreakoutRoom = signal('main');
   readonly breakoutRoster = signal<WorkspaceCallParticipantInfo[]>([]);
    readonly composerToolsOpen = signal(false);
   readonly mediaPickerOpen = signal(false);
   readonly fullEmojiPickerReady = signal(false);
    readonly reactionPickerMessage = signal<WorkspaceChatMessage | null>(null);
   readonly composerFormatOpen = signal(false);
   readonly mediaPickerTab = signal<'emoji' | 'gif' | 'sticker'>('emoji');
   mediaPickerSearch = '';
   readonly recordingVoice = signal(false);
   readonly sendingMessage = signal(false);
   readonly composerSendError = signal('');
   readonly liveLocationSharing = signal(false);
   readonly mediaUrls = signal<Record<number, string>>({});
   readonly playingMediaId = signal<number | null>(null);
   readonly mediaPlaybackProgress = signal<Record<number, number>>({});
   readonly audioWaveformBars = [12, 20, 29, 17, 25, 34, 21, 14, 28, 37, 24, 16, 31, 22, 35, 18, 27, 13, 23, 32, 19, 26, 15, 30, 21, 12, 25, 18] as const;
   readonly attachmentPreview = signal<AttachmentPreview | null>(null);
   readonly callSessions = signal<WorkspaceChatCallSession[]>([]);
   readonly meetingIntegration = signal<WorkspaceMeetingIntegration | null>(null);
   readonly pendingMeetingInvite = signal<{ code: string; callType: 'audio' | 'video'; meetingMode: 'meeting' | 'webinar' } | null>(null);
   readonly scheduledCallOpen = signal(false);
   readonly meetingNow = signal(Date.now());
   scheduledCallTitle = '';
   scheduledCallDateTime = '';
   scheduledCallType: 'audio' | 'video' = 'video';
   scheduledCallDuration = 30;
   readonly contactCard = signal<WorkspaceChatContactCard | null>(null);
   readonly chatLocked = signal(false);
   readonly biometricAvailable = signal(false);
   readonly highContrast = signal(false);
   readonly reducedMotion = signal(false);
   readonly endToEndEncryptionEnabled = signal(false);
   readonly fontScale = signal('1');
   readonly networkOnline = signal(typeof navigator === 'undefined' || navigator.onLine);
   readonly offlineQueuedCount = signal(0);
   readonly offlineAttachments = signal<OfflineChatAttachment[]>([]);
   readonly unlockError = signal('');
   readonly screenSharing = signal(false);
   readonly handRaised = signal(false);
   readonly recordingCall = signal(false);
   readonly callNotice = signal('');
   readonly captionsEnabled = signal(false);
   readonly liveCaption = signal('');
   readonly translationLanguage = signal('off');
   readonly whiteboardOpen = signal(false);
   whiteboardColor = '#d5132b';
   readonly chatView = signal<'all' | 'media' | 'pinned' | 'starred' | 'saved'>('all');
   readonly mediaFilter = signal<'all' | 'image' | 'video' | 'audio' | 'file' | 'fun'>('all');
   readonly preference = signal<WorkspaceChatPreference>({ isMuted: false, isArchived: false, isPinned: false });
   readonly chatPermissions = signal<WorkspaceChatPermissionSet>({ sendMessages: 'all-members', sendMedia: 'all-members', editInfo: 'admins-only', addMembers: 'admins-only', pinMessages: 'admins-only', createPolls: 'all-members', mentionEveryone: 'admins-only', removeMessages: 'admins-only' });
   readonly chatTextLimit = CHAT_LIMITS.textCharacters;
   readonly conversationPreferences = signal<Record<number, WorkspaceChatPreference>>({});
   readonly showArchived = signal(false);
   readonly conversationFilter = signal<'all' | 'unread'>('all');
   readonly selfChatBusy = signal(false);
   readonly selfChatError = signal('');
   readonly darkMode = signal(false);
   readonly interfaceLanguage = signal('en-US');
   groupNameDraft = '';
   groupAboutDraft = '';
   groupPhotoDraft = '';
   readonly groupPhotoSource = signal<string | null>(null);
   readonly groupInfoError = signal('');
   readonly groupInfoSaving = signal(false);
   private groupPhotoSequence = 0;
   private groupEditSequence = 0;
   private groupPhotoReader?: FileReader;
   private discardGroupPhotoAdjustment(): void {
     ++this.groupPhotoSequence; ++this.groupEditSequence;
     this.groupPhotoReader?.abort(); this.groupPhotoReader = undefined;
     this.groupPhotoSource.set(null); this.groupInfoError.set('');
   }
   applyGroupPhotoCrop(dataUrl: string): void {
     if (!this.selectedGroup()?.canManageMembers || this.groupInfoEditingField() !== 'photo' || !this.groupPhotoSource()) return;
     this.groupPhotoDraft = dataUrl; this.groupPhotoSource.set(null);
   }

   groupMessagePermissionDraft: 'all-members' | 'admins-only' = 'all-members';
   readonly groupInfoEditingField = signal<'name' | 'about' | 'permission' | 'photo' | null>(null);
   groupMemberSearch = '';
   groupInviteSearch = '';
   readonly groupMembers = signal<EmployeeItem[]>([]);
   readonly groupEmployees = signal<EmployeeItem[]>([]);
   readonly groupInviteCandidates = signal<ApiUser[]>([]);
   readonly groupInviteBusyEmail = signal<string | null>(null);
   readonly groupInviteNotice = signal('');
   readonly groupInvitedEmails = signal<string[]>([]);
   readonly memberActionBusy = signal<number | null>(null);
   readonly memberActionMenuId = signal<number | null>(null);
   readonly blockedMemberUserIds = signal<number[]>([]);
  search = '';
  messageSearch = '';
  globalSearchQuery = '';
  private lastFriendDirectoryQuery = '';
  globalSearchSenderId?: number;
  globalSearchFrom = '';
  globalSearchTo = '';
  globalSearchFileType = '';
  globalSearchGroupId?: number;
  globalSearchLinks = false;
  globalSearchMentions = false;
  globalSearchReactions = false;
  draft = '';
  mentionSearch = '';
  readonly mentionPickerOpen = signal(false);
  readonly mentionActiveIndex = signal(0);
  readonly activeTextFormats = signal<Set<ComposerTextFormat>>(new Set());
  threadDraft = '';
  notificationLevelDraft: 'all' | 'priority' | 'none' = 'all';
  notificationSoundDraft: 'default' | 'soft' | 'chime' | 'none' = 'default';
  notificationPreviewDraft = true;
  retentionHoursDraft = 0;
  unlockPasscode = '';
  private typingTimer?: ReturnType<typeof setTimeout>;
  private captionSequence = 0;
  private readonly remoteTypingTimers = new Map<number, ReturnType<typeof setTimeout>>();
  private readonly remoteTypingUsers = new Map<number, string>();
  private localMedia?: MediaStream;
  private rawCameraTrack?: MediaStreamTrack;
  private processedVideoTrack?: MediaStreamTrack;
  private effectSourceVideo?: HTMLVideoElement;
  private effectCanvas?: HTMLCanvasElement;
  private effectPersonCanvas?: HTMLCanvasElement;
  private effectMaskCanvas?: HTMLCanvasElement;
  private effectFrameId?: number;
  private effectGeneration = 0;
  private virtualBackgroundImage?: HTMLImageElement;
  private virtualBackgroundUrl?: string;
  private emojiDialog?: HTMLDialogElement;
  private embeddedEmojiPicker?: HTMLElement;
  private voiceRecordingLimitTimer?: ReturnType<typeof setTimeout>;
  private bodyPixModel?: import('@tensorflow-models/body-pix').BodyPix;
  private bodyPixModule?: typeof import('@tensorflow-models/body-pix');
  private readonly peers = new Map<string, RTCPeerConnection>();
  private readonly pendingIce = new Map<string, RTCIceCandidateInit[]>();
  private readonly remoteCallStreams = new Map<string, MediaStream>();
  private readonly callContexts = new Map<number, WorkspaceCallContext>();
  private readonly callRelays = new Map<number, RTCIceServer>();
  private readonly joinedCallGroupIds = new Set<number>();
  private readonly pendingCallRequests = new Map<number, { group: GroupItem; callType: 'audio' | 'video' }>();
  private voiceRecorder?: MediaRecorder;
  private voiceStream?: MediaStream;
  private voiceChunks: Blob[] = [];
  private liveLocationWatchId?: number;
  private liveLocationMessageId?: number;
  private liveLocationGroupId?: number;
  private liveLocationCreating = false;
  private liveLocationLastUpdate = 0;
  private displayMedia?: MediaStream;
  private callRecorder?: MediaRecorder;
  private callRecordingChunks: Blob[] = [];
  private facingMode: 'user' | 'environment' = 'user';
  private callNoticeTimer?: ReturnType<typeof setTimeout>;
  private scheduledCallBoundaryTimer?: ReturnType<typeof setTimeout>;
  private messageLoadSequence = 0;
  private readonly loadingMediaIds = new Set<number>();
  private olderMessagesCursor?: string;
  private globalSearchCursor?: string;
  private readonly conversationDrafts = signal<Record<number, ConversationDraft>>({});
  private readonly attachmentUploadSubscriptions = new Map<string, Subscription>();
  private highlightedMessageId?: number;
  private whiteboardDrawing = false;
  private whiteboardLast?: { x: number; y: number };
  private speechRecognition?: SpeechRecognitionLike;
  private flushingOfflineOutbox = false;
  private routedConversationId?: number;
  private readonly epochInstallation = new Map<number, Promise<void>>();
  private readonly epochSetup = new Map<number, Promise<number>>();
  private encryptionDeviceSetup?: Promise<void>;
  private encryptionPreferenceLoad: Promise<void> = Promise.resolve();
  callTranscript: string[] = [];
  private stopStorageRestore?: () => void;

  ngOnInit(): void {
    this.stopStorageRestore = applicationStorage.onRestore(() => { this.loadConversationDrafts(); this.refreshOfflineCount(); });
    this.routedInfoPage.set(this.route.snapshot.data['mobileInfoPage'] === true);
    try {
      this.darkMode.set(applicationStorage.getItem('workspace-chat-theme') === 'dark');
      this.interfaceLanguage.set(applicationStorage.getItem('workspace-chat-language') || document.documentElement.lang || navigator.language || 'en-US');
      this.chatLocked.set(Boolean(applicationStorage.getItem('workspace-chat-passcode-hash')));
      this.highContrast.set(applicationStorage.getItem('workspace-chat-high-contrast') === 'true');
      this.reducedMotion.set(applicationStorage.getItem('workspace-chat-reduced-motion') === 'true' || matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.fontScale.set(applicationStorage.getItem('workspace-chat-font-scale') || '1');
      document.documentElement.lang = this.interfaceLanguage();
    } catch { /* Personalization storage is optional in privacy-restricted browsers. */ }
    this.loadConversationDrafts();
    this.encryptionPreferenceLoad = firstValueFrom(this.api.getWorkspaceChatUserSettings())
      .then(settings => this.endToEndEncryptionEnabled.set(settings.endToEndEncryptionEnabled))
      .catch(() => this.endToEndEncryptionEnabled.set(false));
    void this.ensureEncryptionDevice().catch(() => undefined);
    const routeGroupId = Number(this.route.snapshot.paramMap.get('groupId'));
    this.routedConversationId = Number.isInteger(routeGroupId) && routeGroupId > 0 ? routeGroupId : undefined;
    this.route.queryParamMap.subscribe(params => {
      this.showAccountNavigation.set(params.get('from') === 'account');
      if (this.isGroupAccount()) {
        this.activeSection.set('chat');
        this.directChatPanelOpen.set(false);
        this.mobileChatOpen.set(false);
        if (params.get('view')) void this.router.navigate([], { relativeTo: this.route, queryParams: { view: null }, queryParamsHandling: 'merge', replaceUrl: true });
        return;
      }
      const view = params.get('view');
      if (view === 'calls') {
        this.directChatPanelOpen.set(false);
        this.activeSection.set('calls');
        this.mobileChatOpen.set(false);
        void this.loadAllCallHistory();
        setTimeout(() => document.querySelector<HTMLElement>('.calls-history-page')?.focus());
      } else if (view === 'groups') {
        this.directChatPanelOpen.set(false);
        this.activeSection.set('groups');
        this.mobileChatOpen.set(false);
      } else if (view === 'friends') {
        this.activeSection.set('chat');
        this.mobileChatOpen.set(false);
        this.directChatPanelOpen.set(true);
        void this.loadRequestCenter();
        setTimeout(() => document.querySelector<HTMLElement>('.request-center')?.focus());
      } else {
        this.activeSection.set('chat');
        this.directChatPanelOpen.set(false);
      }
    });
    void this.refreshBiometricAvailability();
    this.loadOfflineOutbox();
    if (navigator.onLine) void this.flushOfflineOutbox();
    const inviteToken = this.route.snapshot.queryParamMap.get('invite')?.trim();
    if (inviteToken) {
      this.api.joinWorkspaceChatInvite(inviteToken).subscribe({
        next: () => { void this.router.navigate(['/chat'], { replaceUrl: true }); this.loadConversationGroups(true); },
        error: () => { this.toast.show('This group invite is invalid, expired, or has been revoked.'); void this.router.navigate(['/chat'], { replaceUrl: true }); this.loadConversationGroups(); }
      });
    } else this.loadConversationGroups();
    if (!this.isGroupAccount()) void this.loadRequestCenter(false);
    this.api.getWorkspaceChatPreferences().subscribe({ next: preferences => {
      this.conversationPreferences.set(Object.fromEntries(preferences.filter(item => item.groupId != null).map(item => [Number(item.groupId), item])));
    } });
    this.realtimeSubscriptions.add(this.realtime.messageCreated.subscribe(message => {
      const personalized = this.personalizeRealtimeMessage(message);
      if (personalized.groupId === this.selectedGroup()?.groupId) { if (personalized.isEndToEndEncrypted && !personalized.isMine) this.api.getWorkspaceChatMessage(personalized.id).subscribe({ next: refreshed => this.upsertMessage(refreshed) }); else this.upsertMessage(personalized); if (!personalized.isMine) this.handleIncomingNotification(personalized); }
    }));
    this.realtimeSubscriptions.add(this.realtime.messageUpdated.subscribe(message => {
      if (message.groupId === this.selectedGroup()?.groupId) this.api.getWorkspaceChatMessage(message.id).subscribe({ next: updated => this.upsertMessage(updated) });
    }));
    this.realtimeSubscriptions.add(this.realtime.messageDeleted.subscribe(messageId => {
      this.messages.update(items => items.filter(item => item.id !== messageId));
    }));
    this.realtimeSubscriptions.add(this.realtime.contactStatusChanged.subscribe(() => {
      void this.loadRequestCenter(false); this.loadConversationGroups(true);
      if (this.lastFriendDirectoryQuery) this.api.searchWorkspaceChatDirectory(this.lastFriendDirectoryQuery).subscribe({ next: users => this.directChatCandidates.set(users) });
    }));
    this.realtimeSubscriptions.add(this.realtime.messageRead.subscribe(event => {
      this.messages.update(items => items.map(item => item.id === event.messageId ? { ...item, isRead: true, readCount: event.readCount } : item));
    }));
    this.realtimeSubscriptions.add(this.realtime.presenceChanged.subscribe(event => {
      if (event.groupId === this.selectedGroup()?.groupId) this.onlineCount.set(event.onlineCount);
    }));
    this.realtimeSubscriptions.add(this.realtime.userTyping.subscribe(event => {
      if (event.groupId !== this.selectedGroup()?.groupId) return;
      const previousTimer = this.remoteTypingTimers.get(event.userId);
      if (previousTimer) clearTimeout(previousTimer);
      if (event.isTyping) {
        this.remoteTypingUsers.set(event.userId, event.name);
        this.remoteTypingTimers.set(event.userId, setTimeout(() => this.removeTypingUser(event.userId), 3000));
      } else {
        this.remoteTypingUsers.delete(event.userId);
        this.remoteTypingTimers.delete(event.userId);
      }
      this.typingNames.set([...this.remoteTypingUsers.values()]);
    }));
    this.realtimeSubscriptions.add(this.realtime.callOffer.subscribe(event => void this.receiveCallOffer(event)));
    this.realtimeSubscriptions.add(this.realtime.callAnswer.subscribe(event => void this.receiveCallAnswer(event)));
    this.realtimeSubscriptions.add(this.realtime.iceCandidate.subscribe(event => void this.receiveIceCandidate(event)));
    this.realtimeSubscriptions.add(this.realtime.callParticipantJoined.subscribe(event => {
      if (!this.joinedCallGroupIds.has(event.groupId)) return;
      const key = this.callPeerKey(event.groupId, event.connectionId); const participant = { ...event, groupId: event.groupId };
      if (event.groupId === this.activeCallGroupId()) this.callParticipants.update(items => ({ ...items, [key]: participant }));
      else { const context = this.callContexts.get(event.groupId); if (context) { context.participants = { ...context.participants, [key]: participant }; this.callContexts.set(event.groupId, context); this.refreshHeldCalls(); } }
      if (event.groupId === this.activeCallGroupId() && this.isCallModerator()) this.breakoutRoster.update(items => [...items.filter(item => item.connectionId !== event.connectionId), event]);
    }));
    this.realtimeSubscriptions.add(this.realtime.callParticipantLeft.subscribe(event => {
      if (!this.joinedCallGroupIds.has(event.groupId)) return; const key = this.callPeerKey(event.groupId, event.connectionId); this.removePeer(key);
      if (event.groupId === this.activeCallGroupId()) { this.callParticipants.update(items => { const next = { ...items }; delete next[key]; return next; }); if (!event.movedToRoom) this.breakoutRoster.update(items => items.filter(item => item.connectionId !== event.connectionId)); }
      else { const context = this.callContexts.get(event.groupId); if (context) { const participants = { ...context.participants }; delete participants[key]; context.participants = participants; this.callContexts.set(event.groupId, context); this.refreshHeldCalls(); } }
    }));
    this.realtimeSubscriptions.add(this.realtime.waitingParticipant.subscribe(event => {
      if (event.groupId !== this.activeCallGroupId() || !this.isCallModerator()) return;
      this.waitingParticipants.update(items => items.some(item => item.connectionId === event.connectionId) ? items : [...items, { ...event, isCoHost: false, roomName: 'main' }]);
    }));
    this.realtimeSubscriptions.add(this.realtime.waitingParticipantLeft.subscribe(event => {
      if (event.groupId === this.activeCallGroupId()) this.waitingParticipants.update(items => items.filter(item => item.connectionId !== event.connectionId));
    }));
    this.realtimeSubscriptions.add(this.realtime.callAdmissionChanged.subscribe(event => void this.handleCallAdmission(event)));
    this.realtimeSubscriptions.add(this.realtime.callMerged.subscribe(event => void this.handleCallMerged(event)));
    this.realtimeSubscriptions.add(this.realtime.scheduledCallExpired.subscribe(event => void this.handleScheduledCallExpired(event.groupId)));
    this.realtimeSubscriptions.add(this.realtime.groupMembershipChanged.subscribe(event => {
      const currentUserId = this.auth.currentUserId();
      if ((event.action === 'deleted' || ((event.action === 'removed' || event.action === 'left') && event.userId === currentUserId)) && event.groupId === this.selectedGroup()?.groupId) { this.stopLiveLocation(); this.closeChat(); this.loadConversationGroups(true); }
      else if (event.groupId === this.selectedGroup()?.groupId) {
        this.loadGroupMembers(this.selectedGroup()!);
        if (event.action === 'joined') this.reloadMessages();
      }
      if (event.action === 'joined') this.loadConversationGroups(true);
    }));
    this.realtimeSubscriptions.add(this.realtime.inCallMessage.subscribe(message => this.receiveInCallMessage(message)));
    this.realtimeSubscriptions.add(this.realtime.coHostChanged.subscribe(event => {
      if (!this.joinedCallGroupIds.has(event.groupId)) return; const key = this.callPeerKey(event.groupId, event.connectionId); const participant = { ...event, groupId: event.groupId };
      if (event.groupId === this.activeCallGroupId()) { this.callParticipants.update(items => ({ ...items, [key]: participant })); if (event.connectionId === this.realtime.currentConnectionId()) { this.isCallModerator.set(event.isCoHost); if (this.webinarMode()) void this.applyWebinarModeratorRole(event.isCoHost); } }
      else { const context = this.callContexts.get(event.groupId); if (context) { context.participants = { ...context.participants, [key]: participant }; if (event.connectionId === this.realtime.currentConnectionId()) context.isModerator = event.isCoHost; this.callContexts.set(event.groupId, context); this.refreshHeldCalls(); } }
    }));
    this.realtimeSubscriptions.add(this.realtime.breakoutRoomsChanged.subscribe(event => { if (event.groupId === this.activeCallGroupId()) this.breakoutRooms.set(event.rooms); }));
    this.realtimeSubscriptions.add(this.realtime.breakoutAssignment.subscribe(event => void this.handleBreakoutAssignment(event)));
    this.realtimeSubscriptions.add(this.realtime.breakoutParticipantMoved.subscribe(event => {
      if (event.groupId !== this.activeCallGroupId() || !this.isCallModerator()) return;
      this.breakoutRoster.update(items => [...items.filter(item => item.connectionId !== event.connectionId), event]);
    }));
    this.realtimeSubscriptions.add(this.realtime.messagesChanged.subscribe(groupId => {
      if (groupId === this.selectedGroup()?.groupId) this.reloadMessages();
      if (groupId === this.activeCallGroupId() && groupId !== this.selectedGroup()?.groupId) this.loadMeetingPolls(groupId);
    }));
    this.realtimeSubscriptions.add(this.realtime.groupReconnected.subscribe(groupId => {
      if (groupId === this.selectedGroup()?.groupId) this.reloadMessages();
    }));
    this.realtimeSubscriptions.add(this.realtime.callControlChanged.subscribe(event => {
      if (event.groupId !== this.activeCallGroupId()) return;
      const actionText = event.action === 'hand' ? (event.enabled ? 'raised a hand' : 'lowered a hand') : event.action === 'recording' ? (event.enabled ? 'started recording' : 'stopped recording') : event.action;
      this.callNotice.set(`${event.name || 'Participant'} ${actionText}`);
      if (this.callNoticeTimer) clearTimeout(this.callNoticeTimer);
      this.callNoticeTimer = setTimeout(() => this.callNotice.set(''), 3500);
    }));
    this.realtimeSubscriptions.add(this.realtime.liveCaption.subscribe(event => {
      if (!this.callOpen() || !this.captionsEnabled() || event.groupId !== this.activeCallGroupId()) return;
      this.receiveLiveCaption(event);
    }));
    this.realtimeSubscriptions.add(this.realtime.whiteboardStroke.subscribe(stroke => {
      if (stroke.groupId !== this.activeCallGroupId()) return;
      if (!this.whiteboardOpen()) { this.whiteboardOpen.set(true); setTimeout(() => this.drawWhiteboardStroke(stroke)); }
      else this.drawWhiteboardStroke(stroke);
    }));
    this.realtimeSubscriptions.add(this.realtime.whiteboardCleared.subscribe(groupId => { if (groupId === this.activeCallGroupId()) this.clearWhiteboardCanvas(); }));
    void this.realtime.connect();
  }

  private loadConversationGroups(forceRefresh = false): void {
    this.api.getGroups(forceRefresh).subscribe({ next: groups => {
      this.accountContext.syncGroups(groups);
      this.groups.set(groups);
      this.enforceGroupAccountConversation(groups);
      this.openRoutedMobileConversation(groups);
      if (this.activeSection() === 'calls') void this.loadAllCallHistory();
      this.hydrateMissingConversationPreviews(groups);
      this.openGroupDeepLink(groups);
      this.openMeetingDeepLink(groups);
      this.openContactDeepLink(groups);
    } });
  }

  ngOnDestroy(): void {
    this.stopStorageRestore?.();
     this.discardGroupPhotoAdjustment();
    if (this.scheduledCallBoundaryTimer) clearTimeout(this.scheduledCallBoundaryTimer);
    const groupId = this.selectedGroup()?.groupId;
    if (groupId) void this.realtime.leaveGroup(groupId);
    if (this.typingTimer) clearTimeout(this.typingTimer);
    this.remoteTypingTimers.forEach(timer => clearTimeout(timer));
    this.attachmentUploadSubscriptions.forEach(subscription => subscription.unsubscribe()); this.attachmentUploadSubscriptions.clear();
    if (this.voiceRecordingLimitTimer) clearTimeout(this.voiceRecordingLimitTimer);
    this.voiceRecorder?.stop(); this.voiceStream?.getTracks().forEach(track => track.stop());
    this.stopLiveLocation();
    if (this.callNoticeTimer) clearTimeout(this.callNoticeTimer);
    Object.values(this.mediaUrls()).forEach(url => URL.revokeObjectURL(url));
    this.closeAttachmentPreview();
    this.emojiDialog?.remove(); this.emojiDialog = undefined;
    this.embeddedEmojiPicker?.remove(); this.embeddedEmojiPicker = undefined;
    void this.endCall();
    this.realtimeSubscriptions.unsubscribe();
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardShortcut(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.attachmentPreview()) { event.preventDefault(); this.closeAttachmentPreview(); return; }
      this.menuOpen.set(false); this.chatMenuPosition.set(null); this.pinnedMessageMenuOpen.set(false); this.composerToolsOpen.set(false); this.composerFormatOpen.set(false); this.mediaPickerOpen.set(false); this.reactionPickerMessage.set(null); this.mentionPickerOpen.set(false); this.selectedMessageId.set(null); this.messageMenuPosition.set(null); this.selectedThreadRoot.set(null); this.closeSettingsDialog();
      if (this.messageSearchOpen()) this.closeMessageSearch();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); this.toggleMessageSearch();
    }
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'm' && this.callOpen() && !this.waitingForAdmission()) {
      event.preventDefault(); this.toggleMicrophone();
    }
    if ((event.ctrlKey || event.metaKey) && event.key === '/') { event.preventDefault(); this.showKeyboardShortcuts(); }
  }

  @HostListener('document:click', ['$event'])
  closeTransientPanelsOnOutsideClick(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (!target.closest('.chat-actions, .chat-title')) { this.menuOpen.set(false); this.chatMenuPosition.set(null); }
    if (!target.closest('.message-actions-menu, .message-menu-trigger')) { this.selectedMessageId.set(null); this.messageMenuPosition.set(null); }
    if (!target.closest('.pinned-message-bar')) this.pinnedMessageMenuOpen.set(false);
    if (!target.closest('.composer-tools-popover, .composer-icon')) this.composerToolsOpen.set(false);
    if (!target.closest('.composer-format-popover, .text-tools-button')) this.composerFormatOpen.set(false);
    if (!target.closest('.media-picker, [title="Emoji, GIF and stickers"]')) { this.mediaPickerOpen.set(false); this.reactionPickerMessage.set(null); }
    if (!target.closest('.mention-picker, .mention-menu-trigger, [title="Mention"]')) this.mentionPickerOpen.set(false);
    if (!target.closest('.member-action-menu, .member-menu-trigger')) this.memberActionMenuId.set(null);
  }

  @HostListener('document:visibilitychange')
  handleVisibilityChange(): void {
    if (document.hidden) { try { if (applicationStorage.getItem('workspace-chat-passcode-hash')) this.chatLocked.set(true); } catch { /* Optional local lock. */ } }
  }

  @HostListener('window:online')
  handleNetworkOnline(): void { this.networkOnline.set(true); void this.realtime.connect(); void this.flushOfflineOutbox(); }

  @HostListener('window:offline')
  handleNetworkOffline(): void { this.networkOnline.set(false); }

  showChat(): void {
    this.activeSection.set('chat');
    this.directChatPanelOpen.set(false);
    if (this.route.snapshot.queryParamMap.has('view')) {
      void this.router.navigate([], { relativeTo: this.route, queryParams: { view: null }, queryParamsHandling: 'merge' });
    }
  }

  showCalls(): void {
    if (this.isGroupAccount()) { this.showChat(); return; }
    this.activeSection.set('calls');
    this.directChatPanelOpen.set(false);
    this.mobileChatOpen.set(false);
    void this.loadAllCallHistory();
    setTimeout(() => document.querySelector<HTMLElement>('.calls-history-page')?.focus());
    if (this.route.snapshot.queryParamMap.get('view') !== 'calls') {
      void this.router.navigate([], { relativeTo: this.route, queryParams: { view: 'calls' }, queryParamsHandling: 'merge' });
    }
  }

  showGroups(): void {
    if (this.isGroupAccount()) { this.showChat(); return; }
    this.activeSection.set('groups');
    this.directChatPanelOpen.set(false);
    this.mobileChatOpen.set(false);
    if (this.route.snapshot.queryParamMap.get('view') !== 'groups') {
      void this.router.navigate([], { relativeTo: this.route, queryParams: { view: 'groups' }, queryParamsHandling: 'merge' });
    }
  }

  async loadAllCallHistory(): Promise<void> {
    if (this.callHistoryLoading()) return;
    if (!this.groups().length) { this.allCallSessions.set([]); return; }
    this.callHistoryLoading.set(true);
    this.callHistoryError.set('');
    try {
      const callableGroups = this.groups().filter(group => group.privacy !== 'self');
      const results = await Promise.all(callableGroups.map(async group => {
        try {
          const sessions = await firstValueFrom(this.api.getWorkspaceChatCallSessions(group.groupId));
          return sessions.map(session => ({ session, group } satisfies WorkspaceCallHistoryEntry));
        } catch { return null; }
      }));
      const successful = results.filter((items): items is WorkspaceCallHistoryEntry[] => items !== null);
      this.allCallSessions.set(successful.flat().sort((left, right) => new Date(right.session.startedAtUtc).getTime() - new Date(left.session.startedAtUtc).getTime()));
      if (callableGroups.length && !successful.length) this.callHistoryError.set('Call history could not be loaded.');
    } finally {
      this.callHistoryLoading.set(false);
    }
  }

  filteredCallHistory(): WorkspaceCallHistoryEntry[] {
    const filter = this.callHistoryFilter();
    const term = this.callHistorySearch.trim().toLowerCase();
    return this.allCallSessions().filter(entry => {
      const kindMatches = filter === 'all' || (filter === 'individual' ? entry.group.privacy === 'direct' : entry.group.privacy !== 'direct');
      const textMatches = !term || entry.group.name.toLowerCase().includes(term) || entry.session.participants.some(participant => participant.name.toLowerCase().includes(term));
      return kindMatches && textMatches;
    });
  }

  callStatusLabel(entry: WorkspaceCallHistoryEntry): string {
    if (entry.session.status === 'active') return 'Ongoing';
    return entry.session.participants.some(participant => participant.userId === this.currentChatUserId()) ? 'Completed' : 'Missed';
  }

  callParticipantSummary(session: WorkspaceChatCallSession): string {
    if (!session.participants.length) return 'No participants joined';
    const names = session.participants.map(participant => participant.userId === this.currentChatUserId() ? 'You' : participant.name);
    const visible = names.slice(0, 3).join(', ');
    return names.length > 3 ? `${visible} +${names.length - 3} more` : visible;
  }

  callDuration(session: WorkspaceChatCallSession): string {
    if (session.status === 'active') return 'In progress';
    if (!session.endedAtUtc) return 'Duration unavailable';
    const seconds = Math.max(0, Math.round((new Date(session.endedAtUtc).getTime() - new Date(session.startedAtUtc).getTime()) / 1000));
    const hours = Math.floor(seconds / 3600); const minutes = Math.floor((seconds % 3600) / 60); const remainder = seconds % 60;
    return hours ? `${hours} hr ${minutes} min` : minutes ? `${minutes} min ${remainder} sec` : `${remainder} sec`;
  }

  openCallConversation(entry: WorkspaceCallHistoryEntry): void {
    this.showChat();
    this.openGroup(entry.group);
  }

  redial(entry: WorkspaceCallHistoryEntry): void {
    this.openCallConversation(entry);
    void this.startCall(entry.session.callType);
  }

  filteredGroups(): GroupItem[] {
    const term = this.search.trim().toLowerCase();
    const visible = this.groups()
      .filter(group => group.privacy !== 'self')
      .filter(group => !this.isGroupAccount() || group.groupId === this.groupAccountId())
      .filter(group => this.showArchived() ? this.conversationPreferences()[group.groupId]?.isArchived : !this.conversationPreferences()[group.groupId]?.isArchived)
      .filter(group => !this.conversationPreferences()[group.groupId]?.isHidden && !this.conversationPreferences()[group.groupId]?.isDeletedLocally)
      .filter(group => this.conversationFilter() === 'all' || Boolean(group.unreadCount) || Boolean(this.conversationPreferences()[group.groupId]?.markedUnreadAtUtc))
      .filter(group => !term || group.name.toLowerCase().includes(term))
      .sort((left, right) => Number(this.conversationPreferences()[right.groupId]?.isPinned) - Number(this.conversationPreferences()[left.groupId]?.isPinned) ||
        new Date(right.lastActivityAtUtc || 0).getTime() - new Date(left.lastActivityAtUtc || 0).getTime());
    const children = new Map<number, GroupItem[]>();
    visible.filter(group => group.parentOrganizationGroupId).forEach(group => children.set(group.parentOrganizationGroupId!, [...(children.get(group.parentOrganizationGroupId!) || []), group]));
    const ordered = visible.filter(group => !group.parentOrganizationGroupId).flatMap(group => [group, ...(children.get(group.groupId) || [])]);
    return [...ordered, ...visible.filter(group => !ordered.some(item => item.groupId === group.groupId))];
  }

  selfChatGroup(): GroupItem | undefined { return this.groups().find(group => group.privacy === 'self'); }
  isSelectedSelfChat(): boolean { return this.selectedGroup()?.privacy === 'self'; }
  showSelfChatShortcut(): boolean {
    if (this.isGroupAccount() || this.showArchived() || this.conversationFilter() !== 'all') return false;
    const term = this.search.trim().toLowerCase();
    if (!term) return true;
    return `message yourself ${this.auth.currentUser()} you`.toLowerCase().includes(term);
  }
  selfChatPreview(): string {
    const group = this.selfChatGroup();
    return group ? this.preview(group) : 'Send messages, notes and files to yourself';
  }
  openSelfChat(): void {
    if (this.selfChatBusy() || this.isGroupAccount()) return;
    this.selfChatError.set('');
    const existing = this.selfChatGroup();
    if (existing) { this.openGroup(existing); return; }
    this.selfChatBusy.set(true);
    this.api.createWorkspaceSelfChat().subscribe({
      next: created => this.api.getGroups(true).subscribe({
        next: groups => {
          this.accountContext.syncGroups(groups); this.groups.set(groups); this.selfChatBusy.set(false);
          const group = groups.find(item => item.groupId === created.groupId && item.privacy === 'self');
          if (group) this.openGroup(group);
          else this.selfChatError.set('Your private chat was created, but could not be opened. Try again.');
        },
        error: () => { this.selfChatBusy.set(false); this.selfChatError.set('Your private chat was created, but conversations could not be refreshed.'); }
      }),
      error: () => { this.selfChatBusy.set(false); this.selfChatError.set('Unable to open your private chat. Try again.'); }
    });
  }

  isGroupAccount(): boolean { return this.accountContext.isGroupAccount(); }

  private groupAccountId(): number { return this.accountContext.selectedGroupId(); }

  private enforceGroupAccountConversation(groups: GroupItem[]): void {
    if (!this.isGroupAccount()) return;
    const group = groups.find(item => item.groupId === this.groupAccountId());
    if (!group) {
      this.closeChat();
      return;
    }
    this.directChatPanelOpen.set(false);
    this.globalSearchOpen.set(false);
    if (this.selectedGroup()?.groupId !== group.groupId) this.openGroup(group, false);
  }

  groupConversations(): GroupItem[] { return this.groups().filter(group => group.privacy !== 'direct' && group.privacy !== 'self').sort((a,b) => new Date(b.lastActivityAtUtc || 0).getTime() - new Date(a.lastActivityAtUtc || 0).getTime()); }
  individualConversations(): GroupItem[] { return this.groups().filter(group => group.privacy === 'direct').sort((a,b) => new Date(b.lastActivityAtUtc || 0).getTime() - new Date(a.lastActivityAtUtc || 0).getTime()); }
  openGroupsConversation(group: GroupItem): void { this.showChat(); this.openGroup(group); }

  private hydrateMissingConversationPreviews(groups: GroupItem[]): void {
    groups.filter(group => !group.lastMessagePreview).forEach(group => {
      this.api.getWorkspaceChatMessages(group.groupId, undefined, undefined, 20).subscribe({ next: page => { const messages = page.items;
        const latest = messages.reduce<WorkspaceChatMessage | null>((current, message) =>
          !current || new Date(message.sentAtUtc).getTime() > new Date(current.sentAtUtc).getTime() ? message : current, null);
        if (!latest) return;
        this.groups.update(items => items.map(item => item.groupId === group.groupId ? {
          ...item,
          lastActivityAtUtc: latest.sentAtUtc,
          lastMessagePreview: this.messageListPreview(latest)
        } : item));
      }});
    });
  }

  toggleArchivedChats(): void { this.showArchived.update(value => !value); }
  toggleComposerTools(): void { this.mediaPickerOpen.set(false); this.composerFormatOpen.set(false); this.mentionPickerOpen.set(false); this.composerToolsOpen.update(value => !value); }
  toggleComposerFormatTools(): void { this.mediaPickerOpen.set(false); this.composerToolsOpen.set(false); this.mentionPickerOpen.set(false); this.composerFormatOpen.update(value => !value); }
  toggleMediaPicker(): void {
    this.reactionPickerMessage.set(null); this.composerToolsOpen.set(false); this.composerFormatOpen.set(false); this.mentionPickerOpen.set(false);
    this.mediaPickerOpen.update(value => !value);
    if (this.mediaPickerOpen() && this.mediaPickerTab() === 'emoji') this.mountFullEmojiPicker();
  }

  selectMediaPickerTab(tab: 'emoji' | 'gif' | 'sticker'): void {
    this.mediaPickerTab.set(tab);
    if (tab === 'emoji') this.mountFullEmojiPicker();
  }

  async mountFullEmojiPicker(): Promise<void> {
    await new Promise(resolve => setTimeout(resolve));
    const host = document.querySelector<HTMLElement>('.full-emoji-picker-host');
    if (!host) return;
    if (this.embeddedEmojiPicker) {
      host.appendChild(this.embeddedEmojiPicker);
      this.fullEmojiPickerReady.set(true);
      return;
    }
    try {
      const { default: Picker } = await import('emoji-picker-element/picker');
      const picker = new Picker() as HTMLElement;
      picker.className = 'complete-emoji-picker';
      picker.style.width = '100%'; picker.style.height = '100%';
      picker.addEventListener('emoji-click', ((event: CustomEvent<{ unicode?: string }>) => {
        const emoji = event.detail.unicode;
        if (emoji) this.insertPickerEmoji(emoji);
      }) as EventListener);
      this.embeddedEmojiPicker = picker;
      host.appendChild(picker);
      this.fullEmojiPickerReady.set(true);
    } catch {
      this.fullEmojiPickerReady.set(false);
      host.textContent = 'The complete emoji library could not be loaded.';
    }
  }
  insertPickerEmoji(emoji: string): void {
    const reactionTarget = this.reactionPickerMessage();
    if (reactionTarget) {
      this.reactTo(reactionTarget, emoji);
      this.reactionPickerMessage.set(null); this.mediaPickerOpen.set(false);
      return;
    }
    this.insertDraft(emoji);
  }

  canPostToSelectedGroup(): boolean {
    const group = this.selectedGroup();
    return !group || group.canManageMembers || (group.privacy !== 'channel' && group.privacy !== 'broadcast' && this.chatPermissions().sendMessages === 'all-members');
  }

  canSendMedia(): boolean { const group = this.selectedGroup(); return !group || group.canManageMembers || this.chatPermissions().sendMedia === 'all-members'; }
  canCreatePolls(): boolean { const group = this.selectedGroup(); return !group || group.canManageMembers || this.chatPermissions().createPolls === 'all-members'; }

  toggleDirectChatPanel(): void {
    if (this.isGroupAccount()) return;
    if (this.directChatPanelOpen()) { this.closeRequestCenter(); return; }
    this.directChatPanelOpen.set(true);
    this.menuOpen.set(false);
    this.chatMenuPosition.set(null);
    void this.loadRequestCenter();
    if (this.route.snapshot.queryParamMap.get('view') !== 'friends') {
      void this.router.navigate([], { relativeTo: this.route, queryParams: { view: 'friends' }, queryParamsHandling: 'merge' });
    }
  }

  closeRequestCenter(): void {
    this.directChatPanelOpen.set(false);
    this.requestCenterError.set('');
    this.friendshipNotice.set(null);
    if (this.route.snapshot.queryParamMap.get('view') === 'friends') {
      void this.router.navigate([], { relativeTo: this.route, queryParams: { view: null }, queryParamsHandling: 'merge' });
    }
  }

  requestCount(): number { return this.chatContactRequests().filter(item => item.direction === 'incoming').length + this.chatGroupInvites().filter(item => !item.isAccepted).length; }

  async loadRequestCenter(showLoading = true): Promise<void> {
    if (this.requestCenterLoading()) return;
    if (showLoading) this.requestCenterLoading.set(true);
    this.requestCenterError.set('');
    try {
      const [contacts, requests, invites] = await Promise.all([
        firstValueFrom(this.api.getWorkspaceChatContacts()),
        firstValueFrom(this.api.getWorkspaceChatContactRequests()),
        firstValueFrom(this.api.getMyGroupInvites())
      ]);
      this.chatContacts.set(contacts);
      this.chatContactRequests.set(requests);
      this.chatGroupInvites.set(invites.filter(item => !item.isAccepted));
    } catch {
      if (showLoading) this.requestCenterError.set('Contacts and chat requests could not be loaded.');
    } finally { this.requestCenterLoading.set(false); }
  }

  searchFriendDirectory(query: string): void {
    if (this.requestCenterBusy()) return;
    this.lastFriendDirectoryQuery = query.trim();
    this.requestCenterLoading.set(true); this.requestCenterError.set(''); this.directorySearchRan.set(true);
    this.api.searchWorkspaceChatDirectory(this.lastFriendDirectoryQuery).subscribe({ next: users => { this.directChatCandidates.set(users); this.requestCenterLoading.set(false); }, error: error => { this.directChatCandidates.set([]); this.requestCenterLoading.set(false); this.requestCenterError.set(typeof error?.error === 'string' ? error.error : 'Unable to search the PristaTech directory.'); } });
  }

  sendFriendRequest(user: WorkspaceChatDirectoryUser): void {
    if (this.requestCenterBusy()) return;
    this.requestCenterBusy.set(`friend:${user.userId}`);
    this.api.sendWorkspaceChatContactRequest(user.userId).subscribe({
      next: request => { this.chatContactRequests.update(items => [...items.filter(item => item.id !== request.id), request]); this.directChatCandidates.update(items => items.map(item => item.userId === user.userId ? { ...item, relationshipState: request.direction === 'incoming' ? 'incoming-pending' : 'outgoing-pending', requestId: request.id } : item)); this.requestCenterBusy.set(null); },
      error: error => { this.requestCenterBusy.set(null); this.requestCenterError.set(typeof error?.error === 'string' ? error.error : 'Unable to send the friend request.'); }
    });
  }

  acceptContactRequest(request: WorkspaceChatContactRequest): void {
    if (this.requestCenterBusy()) return;
    this.requestCenterBusy.set(`individual:${request.id}`);
    this.api.acceptWorkspaceChatContactRequest(request.id).subscribe({ next: accepted => {
      this.chatContactRequests.update(items => items.filter(item => item.id !== request.id));
      this.api.getWorkspaceChatContacts().subscribe({ next: contacts => { this.chatContacts.set(contacts); this.friendshipNotice.set(contacts.find(item => item.userId === accepted.otherUserId) || null); } });
      this.api.getGroups(true).subscribe({ next: groups => { this.groups.set(groups); this.requestCenterBusy.set(null); }, error: () => this.requestCenterBusy.set(null) });
    }, error: () => { this.requestCenterBusy.set(null); this.requestCenterError.set('Unable to accept this friend request.'); } });
  }

  openDirectoryFriendChat(user: WorkspaceChatDirectoryUser): void {
    const friend = this.chatContacts().find(item => item.userId === user.userId);
    if (friend) this.openFriendChat(friend);
  }

  declineContactRequest(request: WorkspaceChatContactRequest): void {
    if (this.requestCenterBusy()) return;
    this.requestCenterBusy.set(`individual:${request.id}`);
    this.api.declineWorkspaceChatContactRequest(request.id).subscribe({
      next: () => { this.chatContactRequests.update(items => items.filter(item => item.id !== request.id)); this.requestCenterBusy.set(null); },
      error: () => { this.requestCenterBusy.set(null); this.requestCenterError.set(request.direction === 'outgoing' ? 'Unable to cancel this friend request.' : 'Unable to decline this friend request.'); }
    });
  }

  acceptGroupChatInvite(invite: GroupInviteItem): void {
    if (this.requestCenterBusy()) return;
    this.requestCenterBusy.set(`group:${invite.userInviteId}`);
    this.api.acceptGroupInvite(invite.userInviteId).subscribe({
      next: accepted => {
        this.chatGroupInvites.update(items => items.filter(item => item.userInviteId !== invite.userInviteId));
        this.api.getGroups(true).subscribe({
          next: groups => { this.groups.set(groups); this.requestCenterBusy.set(null); const group = groups.find(item => item.groupId === accepted.groupId); if (group) { this.closeRequestCenter(); this.openGroup(group); } },
          error: () => { this.requestCenterBusy.set(null); this.requestCenterError.set('The group was joined, but conversations could not be refreshed.'); }
        });
      },
      error: () => { this.requestCenterBusy.set(null); this.requestCenterError.set('Unable to join this group.'); }
    });
  }

  declineGroupChatInvite(invite: GroupInviteItem): void {
    if (this.requestCenterBusy()) return;
    this.requestCenterBusy.set(`group:${invite.userInviteId}`);
    this.api.deleteGroupInvite(invite.userInviteId).subscribe({
      next: () => { this.chatGroupInvites.update(items => items.filter(item => item.userInviteId !== invite.userInviteId)); this.requestCenterBusy.set(null); },
      error: () => { this.requestCenterBusy.set(null); this.requestCenterError.set('Unable to decline this group invitation.'); }
    });
  }

  openFriendChat(friend: WorkspaceChatContact): void {
    this.api.getGroups(true).subscribe({ next: groups => { this.groups.set(groups); const direct = groups.find(item => item.groupId === friend.directGroupId); if (direct) { this.directChatPanelOpen.set(false); this.openGroup(direct); } } });
  }

  currentChatUserId(): number { return this.auth.currentUserId(); }
  userProfileImage(): string { return this.auth.currentUserImage().trim(); }
  currentUserName(): string { return this.auth.currentUser().trim() || 'You'; }
  currentUserInitials(): string { return this.initials(this.auth.currentUser().trim() || 'Me'); }

  startDirectChat(): void {
    this.api.getGroupInviteCandidates().subscribe({ next: users => {
      const activeUsers = users.filter(user => user.isActive).slice(0, 30);
      if (!activeUsers.length) { this.toast.show('No available users were found.'); return; }
      const choice = window.prompt(`Start a private chat with:\n${activeUsers.map(user => `${user.fullName} — ${user.email}`).join('\n')}`)?.trim().toLowerCase();
      if (!choice) return;
      const target = activeUsers.find(user => user.email.toLowerCase() === choice) || activeUsers.find(user => user.fullName.toLowerCase() === choice) || activeUsers.find(user => user.email.toLowerCase().includes(choice) || user.fullName.toLowerCase().includes(choice));
      const userId = Number(target?.id);
      if (!target || !Number.isFinite(userId) || userId <= 0) { this.toast.show('User not found. Enter a displayed name or email address.'); return; }
      this.api.createWorkspaceDirectChat(userId).subscribe({
        next: created => this.api.getGroups(true).subscribe({ next: groups => { this.groups.set(groups); const group = groups.find(item => item.groupId === created.groupId); if (group) this.openGroup(group); } }),
        error: err => {
          if (err?.status !== 403) { this.toast.show('Unable to start the private conversation.'); return; }
          this.api.sendWorkspaceChatContactRequest(userId).subscribe({
            next: () => this.toast.show(`Connection request sent to ${target.fullName}. They must approve it before private messaging is available.`),
            error: requestError => this.toast.show(typeof requestError?.error === 'string' ? requestError.error : 'Unable to send the connection request.')
          });
        }
      });
    } });
  }

   toggleGroupFromList(group: GroupItem): void {
     if (this.selectedGroup()?.groupId === group.groupId) {
       this.closeChat();
       return;
     }
     this.openGroup(group);
   }

   openConversationContextMenu(group: GroupItem, event: MouseEvent): void {
     event.preventDefault();
     event.stopPropagation();
     if (this.selectedGroup()?.groupId !== group.groupId) this.openGroup(group);
     const width = 272; const height = group.privacy === 'self' ? 390 : (group.privacy === 'direct' ? 660 : 510);
     this.chatMenuPosition.set({
       left: Math.max(8, Math.min(event.clientX, window.innerWidth - width - 8)),
       top: Math.max(8, Math.min(event.clientY, window.innerHeight - height - 8))
     });
     this.selectedMessageId.set(null);
     this.messageMenuPosition.set(null);
     this.menuOpen.set(true);
   }

   openGroup(group: GroupItem, updateMobileRoute = true): void {
     this.discardGroupPhotoAdjustment();
     if (this.isGroupAccount() && group.groupId !== this.groupAccountId()) return;
     if (updateMobileRoute && this.usesSeparateMobileConversationPage() && this.routedConversationId !== group.groupId) {
       void this.router.navigate(['/chat/conversation', group.groupId]);
       return;
     }
     const previousGroupId = this.selectedGroup()?.groupId;
     if (previousGroupId) this.saveCurrentDraft();
     if (previousGroupId && previousGroupId !== group.groupId) this.stopLiveLocation();
     if (previousGroupId && previousGroupId !== group.groupId) void this.realtime.leaveGroup(previousGroupId);
     this.clearLoadedMessageMedia();
     this.selectedGroup.set(group); this.directChatContact.set(null); this.mobileChatOpen.set(true); this.detailsOpen.set(false); this.menuOpen.set(false); this.pinnedMessageMenuOpen.set(false); this.mentionPickerOpen.set(false); this.mentionSearch = ''; this.messages.set([]); this.firstUnreadMessageId.set(null); this.replyingTo.set(null); this.selectedThreadRoot.set(null); this.threadDraft = ''; this.onlineCount.set(0); this.chatView.set('all'); this.mediaFilter.set('all'); this.olderMessagesCursor = undefined; this.hasOlderMessages.set(false); this.clearRemoteTyping();
     void this.realtime.joinGroup(group.groupId);
     this.preference.set(this.conversationPreferences()[group.groupId] || { isMuted: false, isArchived: false, isPinned: false });
     this.chatPermissions.set({ sendMessages: group.messagePermission || 'all-members', sendMedia: 'all-members', editInfo: 'admins-only', addMembers: 'admins-only', pinMessages: 'admins-only', createPolls: 'all-members', mentionEveryone: 'admins-only', removeMessages: 'admins-only' });
     this.api.getWorkspaceChatPermissions(group.groupId).subscribe({ next: permissions => { if (this.selectedGroup()?.groupId === group.groupId) this.chatPermissions.set(permissions); } });
     this.api.getWorkspaceChatPreference(group.groupId).subscribe({ next: preference => { this.preference.set(preference); this.conversationPreferences.update(items => ({ ...items, [group.groupId]: preference })); if ((group.privacy === 'direct' || group.privacy === 'self') && preference.isChatLocked) { this.unlockPasscode = ''; this.unlockError.set(''); this.chatLocked.set(true); } } });
     this.api.getWorkspaceChatCallSessions(group.groupId).subscribe({ next: sessions => this.callSessions.set(sessions) });
     if (group.privacy === 'direct') this.loadDirectChatContact(group.groupId);
     this.loadGroupMembers(group);
     this.reloadMessages();
     this.restoreConversationDraft(group.groupId);
   }

   private loadDirectChatContact(groupId: number): void {
     const apply = (contacts: WorkspaceChatContact[]) => {
       this.chatContacts.set(contacts);
       if (this.selectedGroup()?.groupId === groupId) this.directChatContact.set(contacts.find(contact => contact.directGroupId === groupId) || null);
     };
     const cached = this.chatContacts().find(contact => contact.directGroupId === groupId);
     if (cached) this.directChatContact.set(cached);
     this.api.getWorkspaceChatContacts().subscribe({ next: apply, error: () => { if (this.selectedGroup()?.groupId === groupId) this.directChatContact.set(cached || null); } });
   }

   private openRoutedMobileConversation(groups: GroupItem[]): void {
     const groupId = this.routedConversationId;
     if (this.isGroupAccount() && groupId && groupId !== this.groupAccountId()) {
       void this.router.navigate(['/chat'], { replaceUrl: true });
       return;
     }
     if (!groupId || this.selectedGroup()?.groupId === groupId) return;
     const group = groups.find(item => item.groupId === groupId);
     if (group) {
       this.openGroup(group, false);
       if (this.routedInfoPage()) this.openDetails(false);
     }
     else if (this.usesSeparateMobileConversationPage()) void this.router.navigate(['/chat'], { replaceUrl: true });
   }

   private usesSeparateMobileConversationPage(): boolean {
     return typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches;
   }

   private reloadMessages(): void {
     const group = this.selectedGroup(); if (!group) return;
     const groupId = group.groupId;
     const requestSequence = ++this.messageLoadSequence;
     this.api.getWorkspaceChatMessages(group.groupId).subscribe({ next: page => { const messages = page.items;
       if (requestSequence !== this.messageLoadSequence || this.selectedGroup()?.groupId !== groupId) return;
       // Keep messages received through SignalR while this request was in flight. This is
       // especially important immediately after accepting a group invitation.
       const loaded = messages.map(message => this.personalizeRealtimeMessage(message));
       const byId = new Map(loaded.map(message => [message.id, message]));
       this.messages().forEach(message => { if (!byId.has(message.id)) byId.set(message.id, message); });
       const visibleMessages = [...byId.values()].sort((left, right) => new Date(left.sentAtUtc).getTime() - new Date(right.sentAtUtc).getTime());
       this.messages.set(visibleMessages);
       this.preloadInlineMedia(visibleMessages);
       this.olderMessagesCursor = page.nextCursor;
       this.hasOlderMessages.set(page.hasMore);
       this.scheduleScheduledCallBoundary();
       const firstUnread = messages.find(message => workspaceChatMessageCountsAsUnread(message) && this.isMessageReadable(message));
       this.firstUnreadMessageId.set(firstUnread?.id ?? null);
       messages.filter(message => message.isEndToEndEncrypted).forEach(message => void this.decryptMessage(message));
       messages.filter(workspaceChatMessageCountsAsUnread)
         .forEach(message => this.api.markWorkspaceChatMessageRead(message.id).subscribe());
       this.groups.update(items => items.map(item => item.groupId === groupId ? { ...item, unreadCount: 0 } : item));
       setTimeout(() => this.scrollToUnreadOrLatest(firstUnread?.id), 0);
     } });
   }

   private scrollToUnreadOrLatest(messageId?: number): void {
     const scroll = document.querySelector<HTMLElement>('.message-scroll');
     if (!scroll) return;
     const target = messageId ? scroll.querySelector<HTMLElement>(`[data-message-id="${messageId}"]`) : null;
     if (target) { target.scrollIntoView({ block: 'start', behavior: 'auto' }); return; }
     scroll.scrollTop = scroll.scrollHeight;
   }

   handleMessageScroll(event: Event): void {
     const scroll = event.currentTarget as HTMLElement;
     if (scroll.scrollTop <= 180 && this.hasOlderMessages() && !this.loadingOlderMessages()) void this.loadOlderMessages(scroll);
   }

   private async loadOlderMessages(scroll: HTMLElement): Promise<void> {
     const group = this.selectedGroup(); const cursor = this.olderMessagesCursor;
     if (!group || !cursor || this.loadingOlderMessages()) return;
     this.loadingOlderMessages.set(true);
     const oldHeight = scroll.scrollHeight; const oldTop = scroll.scrollTop;
     try {
       const page = await firstValueFrom(this.api.getWorkspaceChatMessages(group.groupId, undefined, cursor));
       if (this.selectedGroup()?.groupId !== group.groupId) return;
       const merged = new Map<number, WorkspaceChatMessage>();
       [...page.items, ...this.messages()].forEach(item => merged.set(item.id, this.personalizeRealtimeMessage(item)));
       const sortedMessages = [...merged.values()].sort((a, b) => new Date(a.sentAtUtc).getTime() - new Date(b.sentAtUtc).getTime() || a.id - b.id);
       this.messages.set(sortedMessages);
       this.preloadInlineMedia(sortedMessages);
       this.olderMessagesCursor = page.nextCursor; this.hasOlderMessages.set(page.hasMore);
       page.items.filter(item => item.isEndToEndEncrypted).forEach(item => void this.decryptMessage(item));
       requestAnimationFrame(() => { scroll.scrollTop = oldTop + (scroll.scrollHeight - oldHeight); });
     } finally { this.loadingOlderMessages.set(false); }
   }

   async jumpToMessage(messageId: number): Promise<void> {
     const sequence = ++this.messageLoadSequence;
     try {
       const page = await firstValueFrom(this.api.getWorkspaceChatMessageContext(messageId));
       if (sequence !== this.messageLoadSequence) return;
       const target = page.items.find(item => item.id === messageId); if (!target) return;
       const targetGroup = this.groups().find(item => item.groupId === target.groupId);
       if (targetGroup && this.selectedGroup()?.groupId !== target.groupId) { this.openGroup(targetGroup); ++this.messageLoadSequence; }
       const personalized = page.items.map(item => this.personalizeRealtimeMessage(item));
       this.messages.set(personalized); this.olderMessagesCursor = page.nextCursor; this.hasOlderMessages.set(page.hasMore);
       this.preloadInlineMedia(personalized);
       personalized.filter(item => item.isEndToEndEncrypted).forEach(item => void this.decryptMessage(item));
       this.highlightedMessageId = messageId;
       setTimeout(() => {
         const element = document.querySelector<HTMLElement>(`[data-message-id="${messageId}"]`);
         element?.scrollIntoView({ block: 'center', behavior: 'smooth' }); element?.classList.add('jump-highlight');
         setTimeout(() => element?.classList.remove('jump-highlight'), 2200);
       });
     } catch { this.toast.show('That message is no longer available or is outside your visible history.'); }
   }

   closeMobileChat(): void { this.mobileChatOpen.set(false); }
   closeChat(): void {
     this.discardGroupPhotoAdjustment(); const returnToListRoute = !!this.routedConversationId; const groupId = this.selectedGroup()?.groupId; if (groupId) { this.saveCurrentDraft(); void this.realtime.leaveGroup(groupId); } this.clearLoadedMessageMedia(); this.selectedGroup.set(null); this.mobileChatOpen.set(false); this.detailsOpen.set(false); this.menuOpen.set(false); this.pinnedMessageMenuOpen.set(false); this.mentionPickerOpen.set(false); this.selectedThreadRoot.set(null); this.threadDraft = ''; if (returnToListRoute) void this.router.navigate(['/chat']); }
   openDetails(updateMobileRoute = true): void {
     const group = this.selectedGroup();
     if (updateMobileRoute && group && this.usesSeparateMobileConversationPage() && !this.routedInfoPage()) {
       void this.router.navigate(['/chat/conversation', group.groupId, 'info']);
       return;
     }
     this.groupNameDraft = group?.name || '';
     this.groupAboutDraft = group?.about || '';
     this.groupPhotoDraft = group?.groupPhotoDataUrl || '';
     this.groupMessagePermissionDraft = group?.messagePermission || 'all-members';
     this.groupMemberSearch = '';
     this.groupInviteSearch = '';
     this.groupInviteNotice.set('');
     this.groupInvitedEmails.set([]);
     this.groupInfoEditingField.set(null);
     this.memberActionMenuId.set(null);
     this.groupMembers.set([]);
     if (group) {
       this.loadGroupMembers(group);
       if (group.canManageMembers) this.loadGroupInviteCandidates(group.groupId);
     }
     this.detailsOpen.set(true); this.menuOpen.set(false);
   }
   closeDetails(): void {
     this.discardGroupPhotoAdjustment();
     this.memberActionMenuId.set(null);
     this.detailsOpen.set(false);
     if (this.routedInfoPage()) {
       const groupId = this.selectedGroup()?.groupId || this.routedConversationId;
       void this.router.navigate(groupId ? ['/chat/conversation', groupId] : ['/chat']);
     }
   }
   private loadGroupMembers(group: GroupItem): void {
     this.api.getEmployees().subscribe({ next: employees => {
       if (this.selectedGroup()?.groupId !== group.groupId) return;
       const memberIds = new Set((group.memberEmployeeIds || []).map(Number));
       this.groupEmployees.set(employees);
       this.groupMembers.set(employees.filter(employee => memberIds.has(employee.empId)));
     }});
   }
   focusGroupMemberSearch(): void {
     setTimeout(() => document.querySelector<HTMLInputElement>('input[name="groupMemberSearch"]')?.focus(), 0);
   }
   focusGroupInviteSearch(): void {
     setTimeout(() => document.querySelector<HTMLInputElement>('input[name="groupInviteSearch"]')?.focus(), 0);
   }
   private loadGroupInviteCandidates(groupId: number): void {
     this.api.getGroupInviteCandidatesForGroup(groupId).subscribe({
       // The API already removes MyAdmin identities. Do not hide an account merely
       // because it has administrator permissions in its own regular tenant.
       next: users => this.groupInviteCandidates.set(users.filter(user =>
         user.isActive && !!user.email)),
       error: () => this.groupInviteCandidates.set([])
     });
   }
   beginGroupInfoEdit(field: 'name' | 'about' | 'permission' | 'photo'): void {
     if (this.groupInfoSaving()) return;
     this.discardGroupPhotoAdjustment();
     const group = this.selectedGroup();
     if (!group?.canManageMembers) return;
     this.groupNameDraft = group.name;
     this.groupAboutDraft = group.about || '';
     this.groupPhotoDraft = group.groupPhotoDataUrl || '';
     this.groupMessagePermissionDraft = group.messagePermission || 'all-members';
     this.groupInfoEditingField.set(field);
   }
   cancelGroupInfoEdit(): void {
     this.discardGroupPhotoAdjustment();
     const group = this.selectedGroup();
     this.groupNameDraft = group?.name || '';
     this.groupAboutDraft = group?.about || '';
     this.groupPhotoDraft = group?.groupPhotoDataUrl || '';
     this.groupMessagePermissionDraft = group?.messagePermission || 'all-members';
     this.groupInfoEditingField.set(null);
   }
   saveGroupInfoField(field: 'name' | 'about' | 'permission' | 'photo'): void {
     const group = this.selectedGroup();
     const name = field === 'name' ? this.groupNameDraft.trim() : group?.name;
     if (!group || !name || !group.canManageMembers || this.groupInfoSaving() || this.groupPhotoSource()) return;
     const editSequence = this.groupEditSequence;
     this.groupInfoSaving.set(true); this.groupInfoError.set('');
     this.api.updateGroup(group.groupId, {
       name,
       about: field === 'about' ? this.groupAboutDraft.trim() : group.about,
       isActive: group.isActive,
       adminEmployeeIds: group.adminEmployeeIds,
       requireAdminApproval: group.requireAdminApproval,
       muteByDefault: group.muteByDefault,
       messagePermission: field === 'permission' ? this.groupMessagePermissionDraft : group.messagePermission,
       privacy: group.privacy,
       color: group.color,
       groupPhotoDataUrl: field === 'photo' ? this.groupPhotoDraft || null : group.groupPhotoDataUrl,
       parentOrganizationGroupId: group.parentOrganizationGroupId
     }).subscribe({ next: updated => {
       this.groupInfoSaving.set(false);
       if (this.selectedGroup()?.groupId !== group.groupId || editSequence !== this.groupEditSequence) return;
       this.applyGroupUpdate(updated);
       this.groupNameDraft = updated.name;
       this.groupAboutDraft = updated.about || '';
       this.groupPhotoDraft = updated.groupPhotoDataUrl || '';
       this.groupMessagePermissionDraft = updated.messagePermission || 'all-members';
       this.groupInfoEditingField.set(null);
     }, error: () => {
       this.groupInfoSaving.set(false);
       if (this.selectedGroup()?.groupId === group.groupId && editSequence === this.groupEditSequence) this.groupInfoError.set('Unable to save changes. Your draft is kept; please try again.');
     }});
   }
   onGroupInfoPhotoSelected(event: Event): void {
     const input = event.target as HTMLInputElement;
     const file = input.files?.[0]; input.value = '';
     if (!file || !this.selectedGroup()?.canManageMembers || this.groupInfoEditingField() !== 'photo' || this.groupInfoSaving()) return;
     this.discardGroupPhotoAdjustment();
     if (!file.type.startsWith('image/')) { this.groupInfoError.set('Select an image file for the group picture.'); return; }
     if (file.size > 2 * 1024 * 1024) { this.groupInfoError.set('Group picture cannot exceed 2 MB.'); return; }
     const sequence = this.groupPhotoSequence;
     const groupId = this.selectedGroup()?.groupId;
     const reader = this.groupPhotoReader = new FileReader();
     reader.onload = () => {
       if (sequence !== this.groupPhotoSequence || this.selectedGroup()?.groupId !== groupId) return;
       this.groupPhotoReader = undefined;
       this.groupPhotoSource.set(String(reader.result || ''));
     };
     reader.onerror = () => {
       if (sequence !== this.groupPhotoSequence) return;
       this.groupPhotoReader = undefined; this.groupInfoError.set('Unable to read this picture. Choose another image.');
     };
     reader.readAsDataURL(file);
   }
   deleteGroupInfoPhoto(input?: HTMLInputElement): void {
     if (this.groupInfoSaving()) return;
     this.discardGroupPhotoAdjustment();
     if (!this.groupPhotoDraft || !window.confirm('Remove this group picture? Select Save to confirm the change.')) return;
     this.groupPhotoDraft = '';
     if (input) input.value = '';
   }
   employeeName(employee: EmployeeItem): string { return `${employee.firstName || ''} ${employee.lastName || ''}`.trim() || employee.primaryEmail; }
   employeeInitials(employee: EmployeeItem): string {
     const name = this.employeeName(employee).split(/\s+/).filter(Boolean);
     return `${name[0]?.[0] || '?'}${name[1]?.[0] || ''}`.toUpperCase();
   }
   isGroupAdmin(group: GroupItem, employeeId: number): boolean { return (group.adminEmployeeIds || []).map(Number).includes(Number(employeeId)); }
   memberTenantUserId(group: GroupItem, employee: EmployeeItem): number | undefined {
     return employee.tenantUserId || group.memberUsers?.find(member => Number(member.employeeId) === employee.empId)?.tenantUserId;
   }
   isGroupOwner(group: GroupItem, employee: EmployeeItem): boolean {
     const ownerUserId = Number(group.ownerUserId || group.createdByUserId || 0);
     return ownerUserId > 0 && Number(this.memberTenantUserId(group, employee) || 0) === ownerUserId;
   }
   isMemberBlocked(group: GroupItem, employee: EmployeeItem): boolean {
     const userId = this.memberTenantUserId(group, employee);
     return !!userId && this.blockedMemberUserIds().includes(userId);
   }
   toggleMemberActionMenu(employeeId: number, event: MouseEvent): void {
     event.stopPropagation();
     this.memberActionMenuId.update(openId => openId === employeeId ? null : employeeId);
   }
   runMemberMenuAction(action: 'admin' | 'remove' | 'block', employee: EmployeeItem): void {
     this.memberActionMenuId.set(null);
     if (action === 'admin') this.toggleGroupAdmin(employee);
     if (action === 'remove') this.removeGroupMember(employee);
     if (action === 'block') this.blockGroupMember(employee);
   }
   isGroupMember(group: GroupItem, employeeId: number): boolean {
     return (group.memberEmployeeIds || []).map(Number).includes(Number(employeeId));
   }
   groupMemberSearchResults(group: GroupItem): EmployeeItem[] {
     const query = this.groupMemberSearch.trim().toLowerCase();
     if (!query) return [];
     return this.groupEmployees()
       .filter(employee => `${employee.empCode} ${this.employeeName(employee)} ${employee.primaryEmail}`.toLowerCase().includes(query))
       .slice(0, 6);
   }
   groupInviteSearchResults(group: GroupItem): ApiUser[] {
     const query = this.groupInviteSearch.trim().toLowerCase();
     if (!query) return [];
     const memberUserIds = new Set((group.memberTenantUserIds || []).map(Number));
     return this.groupInviteCandidates()
       .filter(user => `${user.fullName} ${user.email} ${user.alternateEmailId || ''}`.toLowerCase().includes(query))
       .filter(user => !memberUserIds.has(Number(user.id)) && !this.isGroupMember(group, Number(user.employeeId || 0)))
       .slice(0, 8);
   }
   userInitials(user: ApiUser): string {
     const name = (user.fullName || user.email).trim().split(/\s+/).filter(Boolean);
     return `${name[0]?.[0] || '?'}${name[1]?.[0] || ''}`.toUpperCase();
   }
   isGroupInvitePending(group: GroupItem, user: ApiUser): boolean {
     const employeeId = Number(user.employeeId || 0);
     return (employeeId > 0 && (group.pendingInviteEmployeeIds || []).map(Number).includes(employeeId)) ||
       this.groupInvitedEmails().includes(user.email.trim().toLowerCase());
   }
   sendGroupInvite(group: GroupItem, user: ApiUser): void {
     const email = user.email.trim().toLowerCase();
     if (!email || this.groupInviteBusyEmail() || this.isGroupInvitePending(group, user)) return;
     this.groupInviteNotice.set('');
     this.groupInviteBusyEmail.set(email);
     const employeeId = Number(user.employeeId || 0);
     const tenantUserId = Number(user.id || 0);
     this.api.sendGroupInvite(group.groupId, email, employeeId > 0 ? employeeId : undefined, tenantUserId > 0 ? tenantUserId : undefined).subscribe({
       next: () => {
         this.groupInvitedEmails.update(emails => [...new Set([...emails, email])]);
         this.groupInviteNotice.set(`Invitation sent to ${user.fullName || email}.`);
         this.groupInviteBusyEmail.set(null);
         this.api.getGroups(true).subscribe({ next: groups => {
           this.groups.set(groups);
           const updated = groups.find(item => item.groupId === group.groupId);
           if (updated) this.applyGroupUpdate(updated);
         }});
       },
       error: error => {
         this.groupInviteBusyEmail.set(null);
         this.groupInviteNotice.set(typeof error?.error === 'string' ? error.error : 'Unable to send the invitation.');
       }
     });
   }
   private applyGroupUpdate(updated: GroupItem): void {
     const current = this.groups().find(item => item.groupId === updated.groupId) || this.selectedGroup();
     const merged = {
       ...updated,
       lastActivityAtUtc: current?.lastActivityAtUtc || updated.lastActivityAtUtc,
       lastMessagePreview: current?.lastMessagePreview || updated.lastMessagePreview
     };
     this.selectedGroup.set(merged);
     this.groups.update(items => items.map(item => item.groupId === merged.groupId ? merged : item));
     const memberIds = new Set((merged.memberEmployeeIds || []).map(Number));
     this.groupMembers.set(this.groupEmployees().filter(employee => memberIds.has(employee.empId)));
   }
   addGroupMember(employee: EmployeeItem): void {
     const group = this.selectedGroup();
     if (!group || !group.canManageMembers || this.memberActionBusy()) return;
     this.memberActionBusy.set(employee.empId);
     this.api.addGroupMembers(group.groupId, { employeeIds: [employee.empId] }).subscribe({
       next: updated => { this.applyGroupUpdate(updated); this.groupMemberSearch = ''; this.memberActionBusy.set(null); },
       error: () => { this.memberActionBusy.set(null); this.toast.show(`Unable to add ${this.employeeName(employee)}.`); }
     });
   }
   removeGroupMember(employee: EmployeeItem): void {
     const group = this.selectedGroup();
     if (!group || !group.canManageMembers || this.memberActionBusy()) return;
     if (this.isGroupOwner(group, employee)) { this.toast.show('The group owner cannot be removed. Transfer ownership first.'); return; }
     if (!window.confirm(`Remove ${this.employeeName(employee)} from ${group.name}?`)) return;
     this.memberActionBusy.set(employee.empId);
     this.api.deleteGroupMember(group.groupId, employee.empId).subscribe({
       next: updated => { this.applyGroupUpdate(updated); this.memberActionBusy.set(null); },
       error: () => { this.memberActionBusy.set(null); this.toast.show(`Unable to remove ${this.employeeName(employee)}.`); }
     });
   }
   toggleGroupAdmin(employee: EmployeeItem): void {
     const group = this.selectedGroup();
     if (!group || !group.canManageMembers || this.memberActionBusy()) return;
     if (this.isGroupOwner(group, employee)) { this.toast.show('The group owner must remain an admin.'); return; }
     const adminIds = new Set((group.adminEmployeeIds || []).map(Number));
     const wasAdmin = adminIds.has(employee.empId);
     if (wasAdmin) adminIds.delete(employee.empId); else adminIds.add(employee.empId);
     this.memberActionBusy.set(employee.empId);
     this.api.updateGroup(group.groupId, { name: group.name, about: group.about, isActive: group.isActive, adminEmployeeIds: [...adminIds], requireAdminApproval: group.requireAdminApproval, muteByDefault: group.muteByDefault, messagePermission: group.messagePermission, privacy: group.privacy, color: group.color, groupPhotoDataUrl: group.groupPhotoDataUrl, parentOrganizationGroupId: group.parentOrganizationGroupId }).subscribe({
       next: updated => { this.applyGroupUpdate(updated); this.memberActionBusy.set(null); },
       error: () => { this.memberActionBusy.set(null); this.toast.show(`Unable to ${wasAdmin ? 'remove admin access from' : 'make'} ${this.employeeName(employee)} an admin.`); }
     });
   }
   blockGroupMember(employee: EmployeeItem): void {
     const group = this.selectedGroup(); const userId = group ? this.memberTenantUserId(group, employee) : undefined;
     if (!group || !userId || this.memberActionBusy()) return;
     const blocked = this.isMemberBlocked(group, employee);
     if (!window.confirm(`${blocked ? 'Unblock' : 'Block'} ${this.employeeName(employee)}? ${blocked ? 'Their messages will be visible in your chat again.' : 'Their messages will be hidden from your chat.'}`)) return;
     this.memberActionBusy.set(employee.empId);
     this.api.toggleWorkspaceChatBlock(userId).subscribe({
       next: result => { if (result.blocked) this.messages.update(items => items.filter(item => item.senderUserId !== userId)); this.blockedMemberUserIds.update(ids => result.blocked ? [...new Set([...ids, userId])] : ids.filter(id => id !== userId)); this.memberActionBusy.set(null); },
       error: () => { this.memberActionBusy.set(null); this.toast.show(`Unable to ${blocked ? 'unblock' : 'block'} ${this.employeeName(employee)}.`); }
     });
   }
   isDirectChat(): boolean { return this.selectedGroup()?.privacy === 'direct'; }
   isSelfChat(): boolean { return this.selectedGroup()?.privacy === 'self'; }
   chatMenuItems(): Array<{ label: string; dividerBefore?: boolean; danger?: boolean; submenu?: boolean }> {
     const group = this.selectedGroup();
     if (!group) return [];
     if (this.isSelfChat()) return [
       { label: 'Chat info' }, { label: 'Search' }, { label: 'Select messages' }, { label: 'Disappearing messages' },
       { label: this.preference().isPinned ? 'Remove from favourites' : 'Add to favourites' },
       { label: this.preference().businessLabel ? 'Change list' : 'Add to list', submenu: true }, { label: 'Close chat' },
       { label: 'Clear chat', dividerBefore: true }
     ];
     if (!this.isDirectChat()) return [
       { label: 'Add member' }, { label: 'Group info' }, { label: 'Search' }, { label: 'Select messages' },
       { label: this.preference().isMuted ? 'Unmute notifications' : 'Mute notifications', submenu: true },
       { label: this.preference().isPinned ? 'Remove from favourites' : 'Add to favourites' },
       { label: 'Add to list', submenu: true }, { label: 'Close chat' },
       { label: 'Audio call', dividerBefore: true }, { label: 'Video call' }, { label: 'Send call link' },
       { label: 'Clear chat', dividerBefore: true }, { label: 'Exit group' }
     ];
     return [
       { label: 'Contact info' }, { label: 'Search' }, { label: 'Select messages' },
       { label: this.preference().isMuted ? 'Unmute notifications' : 'Mute notifications', submenu: true },
       { label: 'Disappearing messages' },
       { label: this.preference().isPinned ? 'Remove from favourites' : 'Add to favourites' },
       { label: this.preference().businessLabel ? 'Change list' : 'Add to list', submenu: true }, { label: 'Close chat' },
       { label: 'Audio call', dividerBefore: true }, { label: 'Video call' }, { label: 'Send call link' },
       { label: 'Report', dividerBefore: true }, { label: 'Block' }, { label: 'Clear chat' }, { label: 'Delete chat' }
     ];
   }
   toggleMenu(): void {
     this.chatMenuPosition.set(null); this.pinnedMessageMenuOpen.set(false); this.selectedMessageId.set(null); this.messageMenuPosition.set(null); this.menuOpen.update(open => !open);
     if (this.menuOpen()) setTimeout(() => document.querySelector<HTMLElement>('.chat-actions > .chat-menu button')?.focus());
   }
   handlePopupMenuKeydown(event: KeyboardEvent): void {
     const menu = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
     const buttons = menu ? Array.from(menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')) : [];
     if (!buttons.length) return;
     const activeIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
     let nextIndex = activeIndex;
     if (event.key === 'ArrowDown') nextIndex = (activeIndex + 1 + buttons.length) % buttons.length;
     else if (event.key === 'ArrowUp') nextIndex = (activeIndex - 1 + buttons.length) % buttons.length;
     else if (event.key === 'Home') nextIndex = 0;
     else if (event.key === 'End') nextIndex = buttons.length - 1;
     else if (event.key === 'Escape') { this.menuOpen.set(false); this.chatMenuPosition.set(null); return; }
     else return;
     event.preventDefault(); buttons[nextIndex]?.focus();
   }
  openChatContextMenu(event: MouseEvent): void {
     const element = event.target instanceof Element ? event.target : null;
     if (!element || element.closest('.message-row, button, a, input, textarea, audio, video')) return;
     event.preventDefault();
     const width = 272; const height = this.isSelfChat() ? 390 : (this.isDirectChat() ? 660 : 510);
     this.chatMenuPosition.set({ left: Math.max(8, Math.min(event.clientX, window.innerWidth - width - 8)), top: Math.max(8, Math.min(event.clientY, window.innerHeight - height - 8)) });
     this.selectedMessageId.set(null); this.messageMenuPosition.set(null); this.menuOpen.set(true);
   }
   chatMenuIcon(item: string): string {
     const icons: Record<string, string> = {
       'Add member': 'person_add', 'Group info': 'info', 'Contact info': 'info', 'Chat info': 'info', 'Search': 'search', 'Select messages': 'select_check_box',
       'Mute notifications': 'notifications_off', 'Unmute notifications': 'notifications', 'Disappearing messages': 'timer',
       'Add to favourites': 'favorite_border', 'Remove from favourites': 'heart_check', 'Add to list': 'photo_library', 'Change list': 'photo_library',
       'Close chat': 'cancel', 'Clear chat': 'remove_circle_outline', 'Exit group': 'logout', 'Audio call': 'call', 'Video call': 'videocam', 'Send call link': 'link',
       'Report': 'thumb_down', 'Block': 'block', 'Delete chat': 'delete'
     };
     return icons[item] || 'more_horiz';
   }
   menuAction(item: string): void {
     const group = this.selectedGroup(); if (!group) return;
     this.menuOpen.set(false); this.chatMenuPosition.set(null);
     if (item === 'Add member' || item === 'Group info' || item === 'Contact info' || item === 'Chat info') this.openDetails();
     if (item === 'Search') this.toggleMessageSearch();
     if (item === 'Select messages') this.enableMessageSelection();
     if (item === 'Mute notifications' || item === 'Unmute notifications') this.updatePreference({ isMuted: item === 'Mute notifications' });
     if (item === 'Disappearing messages') this.openSettingsDialog('retention');
     if (item === 'Add to favourites' || item === 'Remove from favourites') this.updatePreference({ isPinned: item === 'Add to favourites' });
     if (item === 'Add to list' || item === 'Change list') this.changeConversationList();
     if (item === 'Close chat') this.closeChat();
     if (item === 'Clear chat') this.openSettingsDialog('clear');
     if (item === 'Audio call') void this.startCall('audio');
     if (item === 'Video call') void this.startCall('video');
     if (item === 'Send call link') void this.sendCallLink();
      const received = [...this.messages()].reverse().find(message => !message.isMine && !message.isTombstoned && this.isMessageReadable(message));
     if (item === 'Report' && received) this.reportMessage(received);
     if (item === 'Block') {
       const friend = this.directChatContact();
       if (this.isDirectChat() && friend) this.blockDirectContact(friend);
       else if (received) this.blockSender(received);
     }
     if (item === 'Delete chat' && window.confirm('Delete this chat from your list? A new message can make it visible again.')) { this.api.clearWorkspaceChat(group.groupId).subscribe({ next: () => { this.updatePreference({ isDeletedLocally: true }); this.closeChat(); } }); }
     if (item === 'Exit group') this.openSettingsDialog('exit');
   }

   private enableMessageSelection(): void {
     this.chatView.set('all');
     this.toast.show('Choose a message with its arrow menu, then use the available message actions.');
   }

  private changeConversationList(): void {
     const value = window.prompt('List name (leave blank to remove)', this.preference().businessLabel || '')?.trim();
     if (value !== undefined) this.updatePreference({ businessLabel: value || undefined });
   }

  visibleMessages(): WorkspaceChatMessage[] {
    const query = this.messageSearch.trim().toLocaleLowerCase();
    const readable = this.messages().filter(message => this.isMessageReadable(message));
    const source = query ? readable.filter(message => [message.decryptedBody, message.body, message.attachmentName, message.poll?.question, message.task?.title, message.task?.description]
      .some(value => value?.toLocaleLowerCase().includes(query))) : readable;
    switch (this.chatView()) {
      case 'media': return source.filter(message => ['image','gif','sticker','emoji','file','audio','voice','video','location','contact','cloud','app'].includes(message.messageType));
      case 'pinned': return source.filter(message => message.isPinned);
      case 'starred': return source.filter(message => message.isStarred);
      case 'saved': return source.filter(message => message.isSaved);
      default: return source;
    }
  }

  private blockDirectContact(friend: WorkspaceChatContact): void {
    if (!window.confirm(`Block ${friend.displayName}? Their messages will be hidden from your chat.`)) return;
    this.api.toggleWorkspaceChatBlock(friend.userId).subscribe({ next: result => {
      if (result.blocked) this.messages.update(items => items.filter(item => item.senderUserId !== friend.userId));
    } });
  }

  activeMeetingPoll(): WorkspaceChatMessage | null {
    const items = (this.activeCallGroupId() === this.selectedGroup()?.groupId ? this.messages() : this.meetingPollMessages()).filter(message => this.isMessageReadable(message));
    for (let index = items.length - 1; index >= 0; index--) {
      const message = items[index];
      if (message.messageType === 'poll' && message.poll && (!message.scheduledForUtc || Boolean(message.deliveredAtUtc))) return message;
    }
    return null;
  }

  createAutomation(): void {
    const group = this.selectedGroup();
    if (!group) return;
    if (!group.canManageMembers) { this.toast.show('Only group administrators can manage integrations.'); return; }
    const name = window.prompt('Automation or bot name')?.trim(); if (!name) return;
    this.api.createWorkspaceChatAutomation(group.groupId, name).subscribe({
      next: automation => { void navigator.clipboard?.writeText(automation.webhookUrl); this.toast.show(`Webhook created and copied to the clipboard.\n\nPOST JSON such as {"text":"Build completed"} to:\n${automation.webhookUrl}\n\nThis secret URL is shown only once.`); },
      error: () => this.toast.show('Unable to create the integration. The name may already be in use.')
    });
  }

  async manageBusinessTools(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    const action = window.prompt('Business tools: profile, catalog, label, greeting, away, order, or payment', 'profile')?.trim().toLowerCase(); if (!action) return;
    if (action === 'label') { const label = window.prompt('Conversation label (leave blank to remove)', this.preference().businessLabel || '')?.trim(); if (label !== undefined) this.updatePreference({ businessLabel: label }); return; }
    if (action === 'catalog') { this.shareCatalogProduct(); return; }
    if (action === 'order' || action === 'payment') { this.shareBusinessTransaction(action); return; }
    if (!['profile', 'greeting', 'away'].includes(action)) { this.toast.show('Choose profile, catalog, label, greeting, away, order, or payment.'); return; }
    let profile = await this.loadBusinessProfile(group.groupId);
    if (!group.canManageMembers) {
      if (!profile) { this.toast.show('This conversation does not have a business profile.'); return; }
      this.toast.show(`${profile.businessName}${profile.category ? ` · ${profile.category}` : ''}\n${profile.description || ''}\n${profile.email || ''}\n${profile.website || ''}\n${profile.address || ''}`); return;
    }
    profile ||= { groupId: group.groupId, businessName: group.name, greetingEnabled: false, awayEnabled: false, updatedAtUtc: '' };
    if (action === 'greeting' || action === 'away') {
      const current = action === 'greeting' ? profile.greetingMessage : profile.awayMessage;
      const text = window.prompt(`${action === 'greeting' ? 'Greeting' : 'Away'} message. Enter OFF to disable.`, current || '')?.trim(); if (text === undefined) return;
      if (action === 'greeting') { profile.greetingEnabled = text.toLowerCase() !== 'off' && text.length > 0; profile.greetingMessage = profile.greetingEnabled ? text : undefined; }
      else { profile.awayEnabled = text.toLowerCase() !== 'off' && text.length > 0; profile.awayMessage = profile.awayEnabled ? text : undefined; }
    } else {
      const businessName = window.prompt('Business name', profile.businessName)?.trim(); if (!businessName) return;
      profile.businessName = businessName; profile.category = window.prompt('Business category', profile.category || '')?.trim() || undefined; profile.description = window.prompt('Business description', profile.description || '')?.trim() || undefined; profile.email = window.prompt('Business email', profile.email || '')?.trim() || undefined; profile.website = window.prompt('HTTPS website', profile.website || '')?.trim() || undefined; profile.address = window.prompt('Business address', profile.address || '')?.trim() || undefined;
    }
    try {
      const saved = await firstValueFrom(this.api.saveWorkspaceChatBusinessProfile({ groupId: profile.groupId, businessName: profile.businessName, category: profile.category, description: profile.description, email: profile.email, website: profile.website, address: profile.address, greetingEnabled: profile.greetingEnabled, greetingMessage: profile.greetingMessage, awayEnabled: profile.awayEnabled, awayMessage: profile.awayMessage }));
      if (action === 'profile' && window.confirm('Business profile saved. Share it in this chat?')) await this.sendStructuredMessage(group.groupId, 'business', `${saved.businessName}${saved.category ? `\n${saved.category}` : ''}${saved.description ? `\n${saved.description}` : ''}${saved.website ? `\n${saved.website}` : ''}`);
      else this.toast.show(`${action === 'profile' ? 'Business profile' : `${action} automation`} saved.`);
    } catch { this.toast.show('Unable to save the business settings. Check the email, HTTPS website, and message lengths.'); }
  }

  private async loadBusinessProfile(groupId: number): Promise<WorkspaceChatBusinessProfile | null> { try { return await firstValueFrom(this.api.getWorkspaceChatBusinessProfile(groupId)); } catch { return null; } }

  private shareCatalogProduct(): void {
    const group = this.selectedGroup(); if (!group) return;
    this.api.getProducts().subscribe({ next: products => {
      const available = products.filter(product => product.isActive !== false).slice(0, 30); if (!available.length) { this.toast.show('No active catalog products are available.'); return; }
      const choice = Number(window.prompt(`Choose a product:\n${available.map((product, index) => `${index + 1}. ${product.title} · ₹${product.price}`).join('\n')}`, '1')); const product = available[choice - 1]; if (!product) return;
      const price = product.discountPrice > 0 ? product.discountPrice : product.price;
      void this.sendStructuredMessage(group.groupId, 'product', `${product.title} · ₹${price}`, `/products/${product.productId}`, product.title);
    }, error: () => this.toast.show('Unable to load the product catalog.') });
  }

  private shareBusinessTransaction(type: 'order' | 'payment'): void {
    const group = this.selectedGroup(); if (!group) return; const orderId = Number(window.prompt(`${type === 'order' ? 'Order' : 'Payment'} ID`)); if (!Number.isInteger(orderId) || orderId <= 0) return;
    const body = type === 'order' ? `Order #${orderId}` : `Payment for order #${orderId}`; const attachmentUrl = `/my-orders?orderId=${orderId}`;
    void this.sendStructuredMessage(group.groupId, type, body, attachmentUrl, `Order ${orderId}`);
  }

  manageWiki(): void {
    const group = this.selectedGroup(); if (!group) return;
    this.api.getWorkspaceChatWiki(group.groupId).subscribe({ next: pages => {
      const menu = pages.length ? pages.map((page, index) => `${index + 1}. ${page.title} (v${page.version}, ${page.updatedByName})`).join('\n') : 'No shared pages yet.';
      const choice = window.prompt(`Shared wiki\n${menu}\n\nEnter a page number, "new", or "delete 1".`)?.trim().toLowerCase(); if (!choice) return;
      if (choice === 'new') {
        const title = window.prompt('Page title')?.trim(); if (!title) return; const body = window.prompt('Page content')?.trim(); if (!body) return;
        this.api.saveWorkspaceChatWiki({ groupId: group.groupId, title, body }).subscribe({ next: page => this.toast.show(`Saved ${page.title} version ${page.version}.`), error: () => this.toast.show('Unable to save the shared page. Its title may already exist.') }); return;
      }
      if (choice.startsWith('delete ')) {
        const page = pages[Number(choice.slice(7)) - 1]; if (!page || !window.confirm(`Delete shared page "${page.title}"?`)) return;
        this.api.deleteWorkspaceChatWiki(page.id).subscribe({ next: () => this.toast.show('Shared page deleted.'), error: () => this.toast.show('Only group administrators can delete shared pages.') }); return;
      }
      const page = pages[Number(choice) - 1]; if (!page) { this.toast.show('Page not found.'); return; }
      const title = window.prompt('Page title', page.title)?.trim(); if (!title) return; const body = window.prompt(`Edit ${page.title} (version ${page.version})`, page.body)?.trim(); if (!body || (title === page.title && body === page.body)) return;
      this.api.saveWorkspaceChatWiki({ groupId: group.groupId, id: page.id, title, body, expectedVersion: page.version }).subscribe({ next: saved => this.toast.show(`Saved ${saved.title} version ${saved.version}.`), error: error => this.toast.show(error.status === 409 ? 'Someone updated this page. Open it again before saving.' : 'Unable to save the shared page.') });
    }, error: () => this.toast.show('Unable to load the shared wiki.') });
  }

  showContactCard(): void {
    this.api.getWorkspaceChatContactCard().subscribe({ next: card => this.contactCard.set(card), error: () => this.toast.show('Unable to create your contact QR code.') });
  }

  async shareContactCard(card: WorkspaceChatContactCard): Promise<void> {
    const text = `Start a private PristaTech chat with ${card.displayName}`;
    try {
      if (navigator.share) await navigator.share({ title: `${card.displayName} on PristaTech`, text, url: card.deepLink });
      else { await navigator.clipboard.writeText(`${text}\n${card.deepLink}`); this.toast.show('Contact link copied to the clipboard.'); }
    } catch (error) { if ((error as DOMException)?.name !== 'AbortError') this.toast.show('Unable to share this contact link.'); }
  }

  showAuditLog(): void {
    const group = this.selectedGroup();
    if (!group) return;
    if (!group.canManageMembers) { this.toast.show('Only group administrators can view the audit log.'); return; }
    this.api.getWorkspaceChatAudit(group.groupId).subscribe({
      next: events => {
        const report = events.length
          ? events.map(event => `${new Date(event.createdAtUtc).toLocaleString()}  User ${event.actorUserId}  ${event.action}${event.messageId ? `  Message ${event.messageId}` : ''}${event.details ? `  ${event.details}` : ''}`).join('\n')
          : 'No audited activity has been recorded yet.';
        const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
        anchor.href = url; anchor.download = `${group.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-audit-log.txt`; anchor.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.toast.show('Unable to load the audit log. Administrator access is required.')
    });
  }

  showAiRecap(): void {
    const group = this.selectedGroup(); if (!group) return;
    this.api.getWorkspaceChatAssistant(group.groupId, 'recap').subscribe({ next: result => this.toast.show([result.summary, ...result.decisions.map(item => `Decision: ${item}`), ...result.actionItems.map(item => `Action: ${item}`)].filter(Boolean).join('\n\n') || 'No recap is available yet.'), error: () => this.toast.show('The chat recap could not be generated.') });
  }

  suggestSmartReply(): void {
    this.composerToolsOpen.set(false);
    const group = this.selectedGroup(); if (!group) return;
    this.api.getWorkspaceChatAssistant(group.groupId, 'reply').subscribe({ next: result => { if (result.smartReplies[0]) this.restoreComposer(result.smartReplies[0]); else this.toast.show('No smart reply is available yet.'); }, error: () => this.toast.show('A smart reply could not be generated.') });
  }

  mediaMessages(): WorkspaceChatMessage[] {
    const all = this.messages().filter(message => this.isMessageReadable(message) && ['image', 'gif', 'sticker', 'emoji', 'file', 'audio', 'voice', 'video', 'cloud'].includes(message.messageType));
    switch (this.mediaFilter()) {
      case 'image': return all.filter(message => message.messageType === 'image');
      case 'video': return all.filter(message => message.messageType === 'video');
      case 'audio': return all.filter(message => message.messageType === 'audio' || message.messageType === 'voice');
      case 'file': return all.filter(message => message.messageType === 'file' || message.messageType === 'cloud');
      case 'fun': return all.filter(message => ['gif', 'sticker', 'emoji'].includes(message.messageType));
      default: return all;
    }
  }

  private updatePreference(changes: Partial<WorkspaceChatPreference> & { markAsUnread?: boolean }): void {
    const groupId = this.selectedGroup()?.groupId; if (!groupId) return;
    this.api.updateWorkspaceChatPreference(groupId, changes).subscribe({ next: preference => {
      this.preference.set(preference);
      this.conversationPreferences.update(items => ({ ...items, [groupId]: preference }));
      if (preference.isArchived && !this.showArchived()) this.closeChat();
    } });
  }

  configureDisappearingMessages(): void {
    this.openSettingsDialog('retention');
  }

  notificationSummary(): string {
    const level = this.preference().notificationLevel || 'all';
    return level === 'none' ? 'Off' : level === 'priority' ? 'Priority only' : 'All messages';
  }

  retentionSummary(): string {
    const hours = this.preference().disappearingMessagesHours || 0;
    if (!hours) return 'Off';
    if (hours === 24) return '24 hours';
    if (hours === 168) return '7 days';
    if (hours === 2160) return '90 days';
    return `${hours} hours`;
  }

  async toggleDirectChatLock(): Promise<void> {
    if (!this.isDirectChat() && !this.isSelfChat()) return;
    if (this.preference().isChatLocked) { this.updatePreference({ isChatLocked: false }); return; }
    await this.configureChatLock();
    try {
      if (applicationStorage.getItem('workspace-chat-passcode-hash')) this.updatePreference({ isChatLocked: true });
    } catch { /* configureChatLock has already shown the relevant error. */ }
  }

  toggleMediaVisibility(): void {
    if (this.isDirectChat() || this.isSelfChat()) this.updatePreference({ mediaVisible: this.preference().mediaVisible === false });
  }

  async manageGroupPermissions(): Promise<void> {
    const group = this.selectedGroup(); if (!group?.canManageMembers) return;
    try {
      const current = await firstValueFrom(this.api.getWorkspaceChatPermissions(group.groupId));
      const fields: Array<[keyof WorkspaceChatPermissionSet, string]> = [['sendMessages','send messages'],['sendMedia','send media and files'],['editInfo','edit group info'],['addMembers','add members'],['pinMessages','pin messages'],['createPolls','create polls'],['mentionEveryone','use @all'],['removeMessages','remove others’ messages']];
      const next = { ...current };
      for (const [key, label] of fields) next[key] = window.confirm(`Allow all members to ${label}?\n\nOK = all members · Cancel = admins only`) ? 'all-members' : 'admins-only';
      await firstValueFrom(this.api.updateWorkspaceChatPermissions(group.groupId, next)); this.toast.show('Group permissions updated.');
    } catch { this.toast.show('Group permissions could not be loaded or saved.'); }
  }

  async createReusableInvite(): Promise<void> {
    const group = this.selectedGroup(); if (!group?.canManageMembers) return;
    const days = Number(window.prompt('Invite expires after how many days?', '7')); if (!Number.isFinite(days) || days <= 0 || days > 365) return;
    try {
      const invite = await firstValueFrom(this.api.createWorkspaceChatInvite(group.groupId, Math.round(days * 24)));
      if (invite.inviteUrl) await navigator.clipboard?.writeText(invite.inviteUrl);
      if (invite.qrCodeDataUrl && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(invite.qrCodeDataUrl)) { const popup = window.open('', '_blank', 'width=460,height=560'); if (popup) { popup.opener = null; popup.document.title = `${group.name} invite`; popup.document.body.innerHTML = `<main style="font-family:Arial;text-align:center;padding:32px"><h1>${this.escapeHtml(group.name)}</h1><img alt="Group invite QR code" style="max-width:340px" src="${invite.qrCodeDataUrl}"><p>Expires ${new Date(invite.expiresAtUtc).toLocaleString()}</p><p style="word-break:break-all">${this.escapeHtml(invite.inviteUrl)}</p></main>`; } }
      this.toast.show('The invite link was copied. Opening it requires an active registered account.');
    } catch { this.toast.show('Unable to create the invite link.'); }
  }

  configureAdvancedChatPrivacy(): void {
    this.openSettingsDialog('privacy');
  }

  configureNotifications(): void {
    this.openSettingsDialog('notifications');
  }

  openSettingsDialog(dialog: 'conversation' | 'notifications' | 'retention' | 'privacy' | 'clear' | 'exit' | 'delete'): void {
    const current = this.preference();
    this.notificationLevelDraft = current.notificationLevel || 'all'; this.notificationSoundDraft = current.notificationSound || 'default'; this.notificationPreviewDraft = current.showNotificationPreview !== false;
    this.retentionHoursDraft = current.disappearingMessagesHours || 0; this.settingsDialog.set(dialog);
  }

  closeSettingsDialog(): void { this.settingsDialog.set(null); }

  saveNotificationPreferences(): void {
    this.updatePreference({ notificationLevel: this.notificationLevelDraft, notificationSound: this.notificationSoundDraft, showNotificationPreview: this.notificationPreviewDraft });
    if (this.notificationLevelDraft !== 'none') void this.requestBrowserNotificationPermission(); this.closeSettingsDialog();
  }

  saveRetentionPreference(): void { this.updatePreference({ disappearingMessagesHours: this.retentionHoursDraft }); this.closeSettingsDialog(); }

  openPrivacyDetails(): void { this.closeSettingsDialog(); this.openDetails(); }

  confirmClearChat(): void { const groupId = this.selectedGroup()?.groupId; if (!groupId) return; this.api.clearWorkspaceChat(groupId).subscribe({ next: () => { this.messages.set([]); this.closeSettingsDialog(); } }); }

  confirmLeaveGroup(): void { const group = this.selectedGroup(); if (!group) return; this.api.leaveGroup(group.groupId).subscribe({ next: () => { this.groups.update(items => items.filter(item => item.groupId !== group.groupId)); this.closeSettingsDialog(); this.closeChat(); } }); }

  confirmDeleteGroup(): void { const group = this.selectedGroup(); if (!group || !group.canManageMembers) return; this.api.deleteGroup(group.groupId).subscribe({ next: () => { this.groups.update(items => items.filter(item => item.groupId !== group.groupId)); this.closeSettingsDialog(); this.closeChat(); } }); }

  settingsDialogTitle(dialog: NonNullable<ReturnType<typeof this.settingsDialog>>): string {
    if (dialog === 'conversation') return this.isDirectChat() || this.isSelfChat() ? 'Chat settings' : 'Group settings';
    if (dialog === 'notifications') return 'Notification preferences';
    if (dialog === 'retention') return 'Disappearing messages';
    if (dialog === 'privacy') return 'Advanced chat privacy';
    if (dialog === 'clear') return 'Clear conversation';
    if (dialog === 'delete') return 'Delete group';
    return 'Leave group';
  }

  toggleAppearance(): void {
    this.darkMode.update(value => !value);
    try { applicationStorage.setItem('workspace-chat-theme', this.darkMode() ? 'dark' : 'light'); } catch { /* Optional persistence. */ }
  }

  configureAccessibility(): void {
    const percentage = window.prompt('Mobile app text size from 100% to 150%', String(Math.round(Number(this.fontScale()) * 100)));
    if (percentage === null) return;
    const size = Number(percentage); if (!Number.isInteger(size) || size < 100 || size > 150) { this.toast.show('Choose a whole-number text size from 100 to 150.'); return; }
    const highContrast = window.confirm('Enable high-contrast colors?');
    const reducedMotion = window.confirm('Reduce animation and motion?');
    this.fontScale.set(String(size / 100)); this.highContrast.set(highContrast); this.reducedMotion.set(reducedMotion);
    try {
      document.documentElement.style.setProperty('--app-mobile-font-scale', this.fontScale());
      applicationStorage.setItem('app-mobile-font-scale', this.fontScale());
      applicationStorage.setItem('workspace-chat-font-scale', this.fontScale());
      applicationStorage.setItem('workspace-chat-high-contrast', String(highContrast));
      applicationStorage.setItem('workspace-chat-reduced-motion', String(reducedMotion));
    } catch { /* Accessibility preferences still apply for the current session. */ }
  }

  showKeyboardShortcuts(): void {
    this.toast.show('Keyboard shortcuts\n\nCtrl/⌘ + K — Search this conversation\nCtrl/⌘ + Shift + M — Mute or unmute in a call\nCtrl/⌘ + / — Show this help\nEnter — Send message\nShift + Enter — New line\nEscape — Close menus or search');
  }

  private ensureEncryptionDevice(): Promise<void> {
    if (this.encryptionDeviceSetup) return this.encryptionDeviceSetup;
    const setup = (async () => {
      if (!window.isSecureContext || !crypto.subtle || !window.indexedDB) throw new Error('End-to-end encryption requires a secure browser with protected local storage.');
      const identity = await this.chatCrypto.ensureDeviceIdentity();
      await firstValueFrom(this.api.registerWorkspaceChatDeviceKey(identity));
    })();
    this.encryptionDeviceSetup = setup.catch(error => { this.encryptionDeviceSetup = undefined; throw error; });
    return this.encryptionDeviceSetup;
  }

  private ensureConversationEpoch(groupId: number): Promise<number> {
    const pending = this.epochSetup.get(groupId); if (pending) return pending;
    const setup = this.prepareConversationEpoch(groupId).finally(() => this.epochSetup.delete(groupId));
    this.epochSetup.set(groupId, setup); return setup;
  }

  private async prepareConversationEpoch(groupId: number): Promise<number> {
    await this.ensureEncryptionDevice();
    try {
      const epoch = await firstValueFrom(this.api.getCurrentWorkspaceChatEncryptionEpoch(groupId));
      await this.installConversationEpoch(epoch.id, epoch.envelopes);
      return epoch.id;
    } catch (error: any) {
      if (Number(error?.status) !== 404) throw error;
    }
    const recipients = await firstValueFrom(this.api.getWorkspaceChatEncryptionRecipients(groupId));
    const material = await this.chatCrypto.createEpochMaterial(recipients);
    try {
      const epoch = await firstValueFrom(this.api.createWorkspaceChatEncryptionEpoch(groupId, 'user-enabled', material.envelopes));
      await this.chatCrypto.storeCreatedEpochKey(epoch.id, material.key);
      return epoch.id;
    } catch (error: any) {
      if (Number(error?.status) !== 409) throw error;
      const epoch = await firstValueFrom(this.api.getCurrentWorkspaceChatEncryptionEpoch(groupId));
      await this.installConversationEpoch(epoch.id, epoch.envelopes);
      return epoch.id;
    }
  }

  private async protectedTextFields(groupId: number, body: string, encryptEndToEnd?: boolean): Promise<{ body: string; encryptionEpochId?: number; encryptedPayload?: string; encryptionNonce?: string; encryptedPayloadVersion?: number }> {
    await this.encryptionPreferenceLoad;
    encryptEndToEnd ??= this.endToEndEncryptionEnabled();
    if (!encryptEndToEnd) return { body };
    const encryptionEpochId = await this.ensureConversationEpoch(groupId);
    const encrypted = await this.chatCrypto.encryptWithEpoch(encryptionEpochId, body);
    return { body: 'End-to-end encrypted message', encryptionEpochId, encryptedPayload: encrypted.encryptedPayload, encryptionNonce: encrypted.encryptionNonce, encryptedPayloadVersion: 1 };
  }

  private async protectedStructuredFields(groupId: number, payload: { kind: 'structured'; body: string; url?: string; name?: string }): Promise<{ encrypted: boolean; body: string; attachmentUrl?: string; attachmentName?: string; encryptionEpochId?: number; encryptedPayload?: string; encryptionNonce?: string; encryptedPayloadVersion?: number }> {
    await this.encryptionPreferenceLoad;
    if (!this.endToEndEncryptionEnabled()) return { encrypted: false, body: payload.body, attachmentUrl: payload.url, attachmentName: payload.name };
    const protectedFields = await this.protectedTextFields(groupId, JSON.stringify({ version: 1, ...payload }), true);
    return { encrypted: true, ...protectedFields };
  }

  private async protectedEnvelopePayload(groupId: number, payload: object): Promise<WorkspaceChatEncryptedEnvelopeRequest[] | undefined> {
    await this.encryptionPreferenceLoad;
    if (!this.endToEndEncryptionEnabled()) return undefined;
    await this.ensureEncryptionDevice();
    const recipients = await firstValueFrom(this.api.getWorkspaceChatEncryptionRecipients(groupId));
    return this.chatCrypto.encrypt(JSON.stringify({ version: 1, ...payload }), recipients);
  }

  private installConversationEpoch(epochId: number, envelopes: Array<{ recipientDeviceKeyId: string; wrappedKey: string; ephemeralPublicKeyJwk: string }>): Promise<void> {
    const pending = this.epochInstallation.get(epochId); if (pending) return pending;
    const install = (async () => {
      let installed = false;
      for (const envelope of envelopes) { try { await this.chatCrypto.installEpochKey(epochId, envelope); installed = true; break; } catch { /* Try another device envelope owned by this user. */ } }
      if (!installed) throw new Error('No conversation key envelope is available for this device.');
    })().finally(() => this.epochInstallation.delete(epochId));
    this.epochInstallation.set(epochId, install); return install;
  }

  async configureChatLock(): Promise<void> {
    let currentHash = ''; try { currentHash = applicationStorage.getItem('workspace-chat-passcode-hash') || ''; } catch { this.toast.show('Local chat lock storage is unavailable in this browser.'); return; }
    if (!currentHash) {
      const passcode = window.prompt('Create a chat passcode (4–32 characters)') || ''; if (passcode.length < 4 || passcode.length > 32) { if (passcode) this.toast.show('Use a passcode between 4 and 32 characters.'); return; }
      const confirmation = window.prompt('Confirm the new chat passcode') || ''; if (confirmation !== passcode) { this.toast.show('The passcodes do not match.'); return; }
      applicationStorage.setItem('workspace-chat-passcode-hash', await this.hashPasscode(passcode)); this.unlockPasscode = ''; this.chatLocked.set(true); return;
    }
    const action = window.prompt(`Chat lock: enter lock, change, biometric, or disable${this.biometricAvailable() ? '\nBiometric unlock is enrolled on this device.' : ''}`, 'lock')?.trim().toLowerCase(); if (!action) return;
    if (action === 'lock') { this.unlockPasscode = ''; this.unlockError.set(''); this.chatLocked.set(true); return; }
    if (action === 'biometric') { await this.enrollBiometricUnlock(); return; }
    if (action !== 'change' && action !== 'disable') { this.toast.show('Enter lock, change, biometric, or disable.'); return; }
    const existing = window.prompt('Enter the current chat passcode') || ''; if (await this.hashPasscode(existing) !== currentHash) { this.toast.show('Incorrect chat passcode.'); return; }
    if (action === 'disable') { applicationStorage.removeItem('workspace-chat-passcode-hash'); applicationStorage.removeItem('workspace-chat-biometric-id'); this.biometricAvailable.set(false); this.chatLocked.set(false); return; }
    const replacement = window.prompt('Enter a new passcode (4–32 characters)') || ''; if (replacement.length < 4 || replacement.length > 32) { this.toast.show('Use a passcode between 4 and 32 characters.'); return; }
    const confirmation = window.prompt('Confirm the new chat passcode') || ''; if (confirmation !== replacement) { this.toast.show('The passcodes do not match.'); return; }
    applicationStorage.setItem('workspace-chat-passcode-hash', await this.hashPasscode(replacement)); this.toast.show('Chat passcode updated.');
  }

  async unlockChat(): Promise<void> {
    let expected = ''; try { expected = applicationStorage.getItem('workspace-chat-passcode-hash') || ''; } catch { /* handled below */ }
    if (!expected) { this.chatLocked.set(false); return; }
    if (await this.hashPasscode(this.unlockPasscode) !== expected) { this.unlockError.set('Incorrect passcode.'); this.unlockPasscode = ''; return; }
    this.unlockPasscode = ''; this.unlockError.set(''); this.chatLocked.set(false);
  }

  async unlockWithBiometrics(): Promise<void> {
    let credentialId = ''; try { credentialId = applicationStorage.getItem('workspace-chat-biometric-id') || ''; } catch { /* handled below */ }
    if (!credentialId || !window.PublicKeyCredential) { this.biometricAvailable.set(false); this.unlockError.set('Biometric unlock is not enrolled on this device.'); return; }
    try {
      const credential = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: this.fromBase64Url(credentialId) }], userVerification: 'required', timeout: 60000 } });
      if (!credential) throw new Error('Device verification was cancelled.');
      this.unlockPasscode = ''; this.unlockError.set(''); this.chatLocked.set(false);
    } catch (error) { this.unlockError.set(error instanceof Error && error.name === 'NotAllowedError' ? 'Device verification was cancelled.' : 'Unable to verify this device. Use your passcode instead.'); }
  }

  private async enrollBiometricUnlock(): Promise<void> {
    if (!window.isSecureContext || !window.PublicKeyCredential || !await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) { this.toast.show('Fingerprint, face, or device unlock requires a supported browser on HTTPS or localhost.'); return; }
    try {
      const credential = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'PristaTech' },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'workspace-chat-user', displayName: 'PristaTech Chat User' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'discouraged', userVerification: 'required' },
        timeout: 60000, attestation: 'none'
      } }) as PublicKeyCredential | null;
      if (!credential) return;
      applicationStorage.setItem('workspace-chat-biometric-id', this.toBase64Url(credential.rawId)); this.biometricAvailable.set(true); this.toast.show('Biometric/device unlock is enabled for chat on this browser.');
    } catch (error) { this.toast.show(error instanceof Error && error.name === 'NotAllowedError' ? 'Biometric enrollment was cancelled.' : 'Unable to enroll biometric/device unlock.'); }
  }

  private async refreshBiometricAvailability(): Promise<void> {
    try { this.biometricAvailable.set(Boolean(applicationStorage.getItem('workspace-chat-biometric-id')) && window.isSecureContext && Boolean(window.PublicKeyCredential) && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); }
    catch { this.biometricAvailable.set(false); }
  }

  private toBase64Url(value: ArrayBuffer): string { return btoa(String.fromCharCode(...new Uint8Array(value))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, ''); }
  private fromBase64Url(value: string): ArrayBuffer { const normalized = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '='); return Uint8Array.from(atob(normalized), character => character.charCodeAt(0)).buffer; }

  private async hashPasscode(value: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`PristaTech.WorkspaceChat.Lock.v1:${value}`));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  configureLanguage(): void {
    const languages: Record<string, string> = { 'en-US': 'English', 'hi-IN': 'Hindi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu', 'ml-IN': 'Malayalam', 'kn-IN': 'Kannada', 'es-ES': 'Spanish', 'fr-FR': 'French', 'de-DE': 'German', 'ar-SA': 'Arabic', 'ja-JP': 'Japanese' };
    const choice = window.prompt(`Language and live-caption locale:\n${Object.entries(languages).map(([code, name]) => `${code} — ${name}`).join('\n')}`, this.interfaceLanguage())?.trim();
    if (!choice || !languages[choice]) { if (choice) this.toast.show('Choose one of the displayed language codes.'); return; }
    this.interfaceLanguage.set(choice); document.documentElement.lang = choice; document.documentElement.dir = choice === 'ar-SA' ? 'rtl' : 'ltr';
    try { applicationStorage.setItem('workspace-chat-language', choice); } catch { /* Optional persistence. */ }
  }

  private playNotificationSound(): void {
    const sound = this.preference().notificationSound || 'default'; if (this.preference().isMuted || sound === 'none') return;
    try {
      const context = new AudioContext(); const oscillator = context.createOscillator(); const gain = context.createGain();
      oscillator.type = sound === 'soft' ? 'sine' : sound === 'chime' ? 'triangle' : 'square'; oscillator.frequency.value = sound === 'chime' ? 880 : sound === 'soft' ? 520 : 700;
      gain.gain.setValueAtTime(.0001, context.currentTime); gain.gain.exponentialRampToValueAtTime(.08, context.currentTime + .01); gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .22);
      oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + .24); oscillator.onended = () => void context.close();
    } catch { /* Sound is optional when browser autoplay policy blocks it. */ }
  }

  private handleIncomingNotification(message: WorkspaceChatMessage): void {
    const preference = this.preference();
    if (workspaceChatMessageIsSystem(message) || !this.isMessageReadable(message) || message.isSilent || preference.isMuted || preference.notificationLevel === 'none') return;
    const priority = message.messageType === 'call' || Boolean(message.replyToMessageId) || message.messageType === 'task' || message.messageType === 'poll' || /(^|\s)@\S+/.test(message.body);
    if (preference.notificationLevel === 'priority' && !priority) return;
    this.playNotificationSound();
    if (!document.hidden) return;
    const group = this.selectedGroup();
    const preview = preference.showNotificationPreview === false ? 'New message' : this.notificationPreview(message);
    if (Capacitor.isNativePlatform()) {
      void LocalNotifications.schedule({ notifications: [{
        id: Math.abs(message.id % 2_147_483_000) || Math.floor(Date.now() % 2_147_483_000),
        title: `${message.senderName}${group ? ` · ${group.name}` : ''}`,
        body: preview,
        sound: 'default',
        group: `workspace-chat-${message.groupId}`,
        threadIdentifier: `workspace-chat-${message.groupId}`,
        autoCancel: true,
        extra: { route: '/chat', groupId: message.groupId, messageId: message.id }
      }] }).catch(() => undefined);
      return;
    }
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const notification = new Notification(`${message.senderName}${group ? ` · ${group.name}` : ''}`, { body: preview, icon: '/favicon.ico', tag: `workspace-chat-${message.groupId}`, silent: true });
    notification.onclick = () => {
      window.focus(); notification.close();
      const target = this.groups().find(item => item.groupId === message.groupId);
      if (target && this.selectedGroup()?.groupId !== target.groupId) this.openGroup(target);
      if (target) void this.jumpToMessage(message.id);
    };
  }

  private notificationPreview(message: WorkspaceChatMessage): string {
    if (message.messageType === 'text') return message.body.slice(0, 180);
    if (message.messageType === 'call') return `${message.callType === 'video' ? 'Video' : 'Audio'} call invitation`;
    if (message.messageType === 'task') return `Task: ${message.body}`.slice(0, 180);
    if (message.messageType === 'poll') return `Poll: ${message.body}`.slice(0, 180);
    return message.attachmentName || message.body || `New ${message.messageType}`;
  }

  private async requestBrowserNotificationPermission(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      try {
        await this.nativePush.requestPermissionAndRegister();
        const current = await LocalNotifications.checkPermissions();
        const result = current.display === 'prompt' || current.display === 'prompt-with-rationale' ? await LocalNotifications.requestPermissions() : current;
        if (result.display === 'granted') this.devicePermissions.grant('notifications');
      } catch { /* Native notification permission remains optional. */ }
      return;
    }
    if (!('Notification' in window) || Notification.permission !== 'default') return;
    try { if (await Notification.requestPermission() === 'granted') this.devicePermissions.grant('notifications'); } catch { /* Browser notifications remain optional. */ }
  }

  leaveCurrentGroup(): void {
    const group = this.selectedGroup(); if (!group || !window.confirm(`Leave ${group.name}?`)) return;
    this.api.leaveGroup(group.groupId).subscribe({ next: () => { this.groups.update(items => items.filter(item => item.groupId !== group.groupId)); this.closeChat(); } });
  }

  deleteCurrentGroup(): void {
    const group = this.selectedGroup(); if (!group || !window.confirm(`Delete ${group.name} for every member?`)) return;
    this.api.deleteGroup(group.groupId).subscribe({ next: () => { this.groups.update(items => items.filter(item => item.groupId !== group.groupId)); this.closeChat(); } });
  }

  private clearChat(): void {
    const groupId = this.selectedGroup()?.groupId; if (!groupId || !window.confirm('Clear this chat for your account?')) return;
    this.api.clearWorkspaceChat(groupId).subscribe({ next: () => this.messages.set([]) });
  }

  private async exportChat(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    const passphrase = window.prompt('Create an export passphrase (minimum 8 characters). It never leaves this device.') || '';
    if (passphrase.length < 8) { this.toast.show('The export passphrase must contain at least 8 characters.'); return; }
    const salt = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await this.deriveBackupKey(passphrase, salt); const plaintext = new TextEncoder().encode(this.buildLocalExportText(group));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
    const bundle = JSON.stringify({ version: 1, kdf: 'PBKDF2-SHA256-250000', cipher: 'AES-256-GCM', salt: this.bytesToBase64(salt), iv: this.bytesToBase64(iv), ciphertext: this.bytesToBase64(new Uint8Array(ciphertext)) });
    const url = URL.createObjectURL(new Blob([bundle], { type: 'application/json' })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${group.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-chat.e2ee.json`; anchor.click(); URL.revokeObjectURL(url);
  }

  private buildLocalExportText(group: GroupItem): string {
    const lines = [`Conversation: ${group.name}`, `Exported locally: ${new Date().toISOString()}`, ''];
    for (const message of this.messages()) {
      if (!this.isMessageReadable(message)) continue;
      if (message.isTombstoned) { lines.push(`[${message.sentAtUtc}] ${message.senderName}: [deleted]`); continue; }
      const content = message.decryptedBody || message.poll?.question || message.task?.title || message.attachmentName || message.body;
      lines.push(`[${message.sentAtUtc}] ${message.senderName}: ${content}`);
    }
    return lines.join('\n');
  }

  private async manageCloudBackup(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    const action = window.prompt('Encrypted cloud backup: enter backup, restore, or delete', 'backup')?.trim().toLowerCase(); if (!action) return;
    if (action === 'delete') {
      if (!window.confirm(`Delete your encrypted cloud backup of ${group.name}?`)) return;
      this.api.deleteWorkspaceChatCloudBackup(group.groupId).subscribe({ next: () => this.toast.show('Cloud backup deleted.'), error: () => this.toast.show('Unable to delete the cloud backup.') }); return;
    }
    if (action !== 'backup' && action !== 'restore') { this.toast.show('Enter backup, restore, or delete.'); return; }
    const passphrase = window.prompt(`${action === 'backup' ? 'Create' : 'Enter'} the backup passphrase (minimum 8 characters). This passphrase is never sent to the server.`) || '';
    if (passphrase.length < 8) { this.toast.show('The backup passphrase must contain at least 8 characters.'); return; }
    try {
      if (action === 'backup') {
        const plain = new TextEncoder().encode(this.buildLocalExportText(group));
        const salt = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await this.deriveBackupKey(passphrase, salt);
        const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
        const saved = await firstValueFrom(this.api.saveWorkspaceChatCloudBackup(group.groupId, this.bytesToBase64(new Uint8Array(encrypted)), this.bytesToBase64(salt), this.bytesToBase64(iv)));
        this.toast.show(`Encrypted cloud backup saved ${new Date(saved.updatedAtUtc).toLocaleString()}. Keep your passphrase safe; it cannot be recovered.`);
      } else {
        const backup = await firstValueFrom(this.api.getWorkspaceChatCloudBackup(group.groupId));
        const salt = this.base64ToBytes(backup.salt); const iv = this.base64ToBytes(backup.iv);
        const key = await this.deriveBackupKey(passphrase, salt);
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, this.base64ToBytes(backup.encryptedPayload));
        const url = URL.createObjectURL(new Blob([plain], { type: 'text/plain;charset=utf-8' })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${group.name}-restored-${new Date(backup.updatedAtUtc).toISOString().slice(0, 10)}.txt`; anchor.click(); URL.revokeObjectURL(url);
      }
    } catch (error) { this.toast.show(action === 'restore' ? 'Restore failed. Check the passphrase and try again.' : 'Unable to create the encrypted cloud backup.'); }
  }

  private async deriveBackupKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  private bytesToBase64(value: Uint8Array): string { let binary = ''; for (let offset = 0; offset < value.length; offset += 32768) binary += String.fromCharCode(...value.subarray(offset, offset + 32768)); return btoa(binary); }
  private base64ToBytes(value: string): Uint8Array<ArrayBuffer> { const binary = atob(value); const bytes = new Uint8Array(new ArrayBuffer(binary.length)); for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index); return bytes; }

  toggleMessageSearch(): void {
    this.messageSearchOpen.update(open => !open);
    if (!this.messageSearchOpen()) this.closeMessageSearch();
  }

  openGlobalSearch(): void {
    if (this.isGroupAccount()) return;
    this.globalSearchOpen.set(true); this.globalSearchRan.set(false);
  }
  closeGlobalSearch(): void { this.globalSearchOpen.set(false); }

  private globalFilters(cursor?: string): WorkspaceChatSearchFilters {
    const to = this.globalSearchTo ? new Date(`${this.globalSearchTo}T23:59:59.999`).toISOString() : undefined;
    return {
      query: this.globalSearchQuery.trim() || undefined,
      senderUserId: this.globalSearchSenderId ? Number(this.globalSearchSenderId) : undefined,
      fromUtc: this.globalSearchFrom ? new Date(`${this.globalSearchFrom}T00:00:00`).toISOString() : undefined,
      toUtc: to,
      fileType: this.globalSearchFileType || undefined,
      hasLinks: this.globalSearchLinks || undefined,
      hasMentions: this.globalSearchMentions || undefined,
      hasReactions: this.globalSearchReactions || undefined,
      groupId: this.globalSearchGroupId,
      cursor,
      pageSize: 50
    };
  }

  async runGlobalSearch(append = false): Promise<void> {
    if (this.isGroupAccount()) return;
    if (this.globalSearchLoading()) return;
    this.globalSearchLoading.set(true); this.globalSearchRan.set(true);
    try {
      const page = await firstValueFrom(this.api.searchWorkspaceChat(this.globalFilters(append ? this.globalSearchCursor : undefined)));
      const readable = page.items.filter(item => !item.message.isEndToEndEncrypted);
      this.globalSearchResults.update(items => append ? [...items, ...readable] : readable);
      this.globalSearchCursor = page.nextCursor; this.globalSearchHasMore.set(page.hasMore);
    } catch { if (!append) this.globalSearchResults.set([]); this.toast.show('Message search could not be completed.'); }
    finally { this.globalSearchLoading.set(false); }
  }

  loadMoreGlobalSearch(): void { void this.runGlobalSearch(true); }

  openSearchResult(result: WorkspaceChatSearchResult): void {
    if (this.isGroupAccount() && result.message.groupId !== this.groupAccountId()) return;
    const group = this.groups().find(item => item.groupId === result.message.groupId);
    if (!group) return;
    this.closeGlobalSearch();
    if (this.selectedGroup()?.groupId !== group.groupId) this.openGroup(group);
    void this.jumpToMessage(result.message.id);
  }

  closeMessageSearch(): void {
    this.messageSearchOpen.set(false);
    this.messageSearch = '';
    this.searchMessages();
  }

  searchMessages(): void {
    // The template reads this local query through visibleMessages(). Plaintext is never sent to the API.
  }

  handleMessageLogClick(event: MouseEvent): void {
    const element = event.target instanceof Element ? event.target : null;
    if (!element) return;
    const hashtag = element.closest('.hashtag')?.textContent?.trim();
    if (hashtag?.startsWith('#')) { this.messageSearch = hashtag; this.messageSearchOpen.set(true); this.searchMessages(); return; }
    if (!element.closest('.message-actions-menu, .message-menu-trigger')) { this.selectedMessageId.set(null); this.messageMenuPosition.set(null); }
  }

  openMessageContextMenu(messageId: number, event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('.message-actions-menu, .reaction-strip, input, textarea, a, audio, video')) return;
    event.preventDefault(); event.stopPropagation();
    const row = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const rect = event.clientX || event.clientY ? new DOMRect(event.clientX, event.clientY, 0, 0) : row?.getBoundingClientRect();
    if (rect) this.showMessageActions(messageId, rect);
  }

  toggleMessageActions(messageId: number, event: MouseEvent): void {
    if (this.selectedMessageId() === messageId) {
      this.selectedMessageId.set(null);
      this.messageMenuPosition.set(null);
      return;
    }

    const trigger = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    if (!trigger) return;
    this.showMessageActions(messageId, trigger.getBoundingClientRect());
  }

  private showMessageActions(messageId: number, triggerRect: DOMRect): void {
    const headerBottom = document.querySelector<HTMLElement>('.chat-header')?.getBoundingClientRect().bottom ?? 8;
    const composerTop = document.querySelector<HTMLElement>('.composer')?.getBoundingClientRect().top ?? (window.innerHeight - 8);
    const safeTop = Math.max(8, headerBottom + 8);
    const safeBottom = Math.min(window.innerHeight - 8, composerTop - 8);
    const roomAbove = Math.max(64, triggerRect.top - safeTop - 6);
    const roomBelow = Math.max(64, safeBottom - triggerRect.bottom - 6);
    const openAbove = roomBelow < 260 && roomAbove > roomBelow;
    const maxHeight = Math.floor(openAbove ? roomAbove : roomBelow);
    const menuHeight = Math.min(420, maxHeight);
    const top = openAbove ? Math.max(safeTop, triggerRect.top - menuHeight - 6) : triggerRect.bottom + 6;
    const menuWidth = 272; const message = this.messages().find(item => item.id === messageId);
    const preferredLeft = message?.isMine ? triggerRect.right - menuWidth : triggerRect.left;
    const left = Math.max(8, Math.min(preferredLeft, window.innerWidth - menuWidth - 8));

    this.menuOpen.set(false); this.chatMenuPosition.set(null); this.pinnedMessageMenuOpen.set(false);
    this.messageMenuPosition.set({ left, top, maxHeight });
    this.selectedMessageId.set(messageId);
    setTimeout(() => document.querySelector<HTMLElement>('app-workspace-chat-message-menu .menu button')?.focus());
  }

  replyTo(message: WorkspaceChatMessage): void {
    this.replyingTo.set(message);
    this.selectedMessageId.set(null);
    this.saveCurrentDraft();
  }

  openThread(message: WorkspaceChatMessage): void {
    let root = message; const visited = new Set<number>();
    while (root.replyToMessageId && !visited.has(root.id)) {
      visited.add(root.id); const parent = this.messages().find(item => item.id === root.replyToMessageId); if (!parent) break; root = parent;
    }
    this.selectedThreadRoot.set(root); this.selectedMessageId.set(null); this.threadDraft = '';
    this.api.getWorkspaceChatThread(root.id).subscribe({ next: thread => {
      if (this.selectedThreadRoot()?.id !== root.id) return;
      thread.forEach(item => { this.upsertMessage(item); if (item.isEndToEndEncrypted) void this.decryptMessage(item); });
      this.selectedThreadRoot.set(thread.find(item => item.id === root.id) || root);
    }, error: () => this.toast.show('The complete thread could not be loaded. Showing messages already on this device.') });
  }

  threadMessages(): WorkspaceChatMessage[] {
    const root = this.selectedThreadRoot(); if (!root) return [];
    const included = new Set<number>([root.id]); const result = [root]; let changed = true;
    while (changed) {
      changed = false;
      for (const message of this.messages()) {
        if (message.id !== root.id && !included.has(message.id) && message.replyToMessageId && included.has(message.replyToMessageId)) { included.add(message.id); result.push(message); changed = true; }
      }
    }
    return result.filter(message => this.isMessageReadable(message)).sort((left, right) => new Date(left.sentAtUtc).getTime() - new Date(right.sentAtUtc).getTime());
  }

  async sendThreadReply(): Promise<void> {
    const group = this.selectedGroup(); const root = this.selectedThreadRoot(); const body = this.threadDraft.trim(); if (!group || !root || !body) return;
    this.threadDraft = '';
    await this.dispatchTextMessage(group, body, root.id, () => { this.threadDraft = body; });
  }

  cancelReply(): void { this.replyingTo.set(null); this.saveCurrentDraft(); }

  readonly messageDetails = signal<{ id: number; groupId: number; kind: 'reactions' | 'info'; emoji?: string } | null>(null);
  readonly detailsMessage = computed(() => {
    const selection = this.messageDetails();
    if (!selection || selection.groupId !== this.selectedGroup()?.groupId) return null;
    return this.messages().find(message => message.id === selection.id && !message.isTombstoned) || null;
  });
  private readonly closeUnavailableDetails = effect(() => {
    if (this.messageDetails() && !this.detailsMessage()) this.messageDetails.set(null);
  });

  openReactionDetails(message: WorkspaceChatMessage, emoji: string, event: Event): void {
    event.stopPropagation();
    this.selectedMessageId.set(null); this.messageMenuPosition.set(null);
    this.messageDetails.set({ id: message.id, groupId: message.groupId, kind: 'reactions', emoji });
  }

  applyReactionUpdate(message: WorkspaceChatMessage): void { this.upsertMessage(message, false); }

  reactTo(message: WorkspaceChatMessage, emoji: string): void {
    this.api.toggleWorkspaceChatReaction(message.id, emoji).subscribe({ next: updated => this.upsertMessage(updated, false) });
    this.selectedMessageId.set(null);
    this.messageMenuPosition.set(null);
  }

  openMessageReactionPicker(message: WorkspaceChatMessage): void {
    this.selectedMessageId.set(null);
    this.messageMenuPosition.set(null);
    this.reactionPickerMessage.set(message);
    this.mediaPickerTab.set('emoji');
    this.mediaPickerSearch = '';
    this.mediaPickerOpen.set(true);
    this.mountFullEmojiPicker();
  }

  toggleStar(message: WorkspaceChatMessage): void {
    this.api.toggleWorkspaceChatStar(message.id).subscribe({ next: updated => this.upsertMessage(updated) });
    this.selectedMessageId.set(null);
  }

  reportMessage(message: WorkspaceChatMessage): void {
    const reason = window.prompt('Why are you reporting this message?')?.trim();
    if (!reason) return;
    this.api.reportWorkspaceChatMessage(message.id, message.senderUserId, reason).subscribe({ next: () => this.toast.show('Report submitted for review.') });
    this.selectedMessageId.set(null);
  }

  blockSender(message: WorkspaceChatMessage): void {
    if (!window.confirm(`Block ${message.senderName}? Their messages will be hidden from your chat.`)) return;
    this.api.toggleWorkspaceChatBlock(message.senderUserId).subscribe({ next: result => {
      if (result.blocked) this.messages.update(items => items.filter(item => item.senderUserId !== message.senderUserId));
    } });
    this.selectedMessageId.set(null);
  }

  showMessageInfo(message: WorkspaceChatMessage): void {
    this.selectedMessageId.set(null); this.messageMenuPosition.set(null);
    this.messageDetails.set({ id: message.id, groupId: message.groupId, kind: 'info' });
  }

  askAboutMessage(message: WorkspaceChatMessage): void {
    const group = this.selectedGroup(); const question = window.prompt('What would you like to ask about this message?')?.trim(); if (!group || !question) return;
    this.api.getWorkspaceChatAssistant(group.groupId, 'reply', `Message: ${message.decryptedBody || message.body}\nQuestion: ${question}`).subscribe({ next: result => this.toast.show(result.summary || result.smartReplies[0] || 'No answer is available.'), error: () => this.toast.show('The assistant could not review this message.') });
    this.selectedMessageId.set(null);
  }

  togglePin(message: WorkspaceChatMessage): void {
    this.api.toggleWorkspaceChatPin(message.id).subscribe({ next: updated => this.upsertMessage(updated) });
    this.selectedMessageId.set(null);
  }

  latestPinnedMessage(): WorkspaceChatMessage | null {
    const pinned = this.messages().filter(message => message.isPinned && !message.isTombstoned && this.isMessageReadable(message));
    return pinned.length ? pinned[pinned.length - 1] : null;
  }

  pinnedMessagePreview(message: WorkspaceChatMessage): string {
    return (message.decryptedBody || message.attachmentName || message.body || 'Pinned message').trim().slice(0, 120);
  }

  togglePinnedMessageMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.menuOpen.set(false);
    this.selectedMessageId.set(null);
    this.messageMenuPosition.set(null);
    this.pinnedMessageMenuOpen.update(open => !open);
    if (this.pinnedMessageMenuOpen()) setTimeout(() => document.querySelector<HTMLElement>('.pinned-message-menu button')?.focus());
  }

  unpinFromBanner(message: WorkspaceChatMessage): void {
    this.pinnedMessageMenuOpen.set(false);
    this.togglePin(message);
  }

  goToPinnedMessage(message: WorkspaceChatMessage): void {
    this.pinnedMessageMenuOpen.set(false);
    void this.jumpToMessage(message.id);
  }

  toggleSave(message: WorkspaceChatMessage): void {
    this.api.toggleWorkspaceChatSave(message.id).subscribe({ next: result => this.messages.update(items => items.map(item => item.id === message.id ? { ...item, isSaved: result.saved } : item)) });
    this.selectedMessageId.set(null);
  }

  copyMessage(message: WorkspaceChatMessage): void {
    void navigator.clipboard?.writeText(message.decryptedBody || message.body);
    this.selectedMessageId.set(null);
  }

  async forwardMessage(message: WorkspaceChatMessage): Promise<void> {
    const destinations = this.groups().filter(group => group.groupId !== message.groupId);
    if (!destinations.length) { this.toast.show('There is no other group to forward this message to.'); return; }
    const name = window.prompt(`Forward to group:\n${destinations.map(group => group.name).join('\n')}`)?.trim().toLowerCase();
    if (!name) return;
    const destination = destinations.find(group => group.name.toLowerCase() === name) || destinations.find(group => group.name.toLowerCase().includes(name));
    if (!destination) { this.toast.show('Group not found.'); return; }
    try {
      const forwardedBody = message.decryptedBody || message.body;
      const protectedFields = await this.protectedTextFields(destination.groupId, forwardedBody);
      await firstValueFrom(this.api.sendWorkspaceChatMessage({ groupId: destination.groupId, ...protectedFields, messageType: 'text', plaintextLength: this.messageCharacterCount(forwardedBody), emojiOnly: this.isEmojiOnlyMessage(forwardedBody), mentionsEveryone: this.mentionsEveryone(forwardedBody) }));
      this.toast.show(`Forwarded to ${destination.name}.`);
    } catch { this.toast.show('The message could not be forwarded.'); }
    this.selectedMessageId.set(null);
  }

  async editMessage(message: WorkspaceChatMessage): Promise<void> {
    const original = message.decryptedBody || message.body; const body = window.prompt('Edit message', original)?.trim();
    if (!body || body === original) return;
    try {
      await this.encryptionPreferenceLoad;
      if (message.isEndToEndEncrypted || this.endToEndEncryptionEnabled()) {
        const encryptionEpochId = await this.ensureConversationEpoch(message.groupId);
        const encrypted = await this.chatCrypto.encryptWithEpoch(encryptionEpochId, body);
        const updated = await firstValueFrom(this.api.updateWorkspaceChatMessage(message.id, 'End-to-end encrypted message', undefined, undefined, { encryptionEpochId, encryptedPayload: encrypted.encryptedPayload, encryptionNonce: encrypted.encryptionNonce, encryptedPayloadVersion: 1 }));
        this.upsertMessage({ ...updated, decryptedBody: body });
      } else {
        const updated = await firstValueFrom(this.api.updateWorkspaceChatMessage(message.id, body)); this.upsertMessage(updated);
      }
    } catch (error: any) { this.toast.show(this.chatSendErrorMessage(error) || 'The edited message could not be saved.'); }
    this.selectedMessageId.set(null);
  }

  deleteMessage(message: WorkspaceChatMessage): void {
    if (!window.confirm('Delete this message for everyone? A deletion marker will remain.')) return;
    this.api.deleteWorkspaceChatMessageForEveryone(message.id).subscribe({ next: updated => this.upsertMessage(updated) });
    this.selectedMessageId.set(null);
  }

  deleteMessageForMe(message: WorkspaceChatMessage): void {
    if (!window.confirm('Delete this message only from your view?')) return;
    this.api.deleteWorkspaceChatMessageForMe(message.id).subscribe({ next: () => this.messages.update(items => items.filter(item => item.id !== message.id)) });
    this.selectedMessageId.set(null);
  }

  async startCall(callType: 'audio' | 'video', meetingMode: 'meeting' | 'webinar' = 'meeting'): Promise<void> {
    const group = this.selectedGroup();
    if (!group || group.privacy === 'self') return;
    if (!await this.openCall(callType, true, undefined, meetingMode)) return;
    await this.sendStructuredMessage(group.groupId, 'call', meetingMode === 'webinar' ? 'Video webinar started' : `${callType === 'video' ? 'Video' : 'Audio'} group call started`, undefined, undefined, { callType, callStatus: `${this.meetingAccessCode()}|${meetingMode}` });
  }

  canJoinCall(message: WorkspaceChatMessage): boolean {
    if (message.messageType !== 'call') return false;
    const meetingMode = message.callStatus?.split('|')[1] === 'webinar' ? 'webinar' : 'meeting';
    const sentAt = new Date(message.sentAtUtc).getTime();
    return this.callSessions().some(session => session.status === 'active'
      && session.callType === (message.callType === 'video' ? 'video' : 'audio')
      && session.meetingMode === meetingMode
      && Math.abs(new Date(session.startedAtUtc).getTime() - sentAt) < 10 * 60 * 1000);
  }

  isScheduledCall(message: WorkspaceChatMessage): boolean { return message.messageType === 'call' && Boolean(message.callStatus?.includes('|scheduled')); }

  scheduledCallState(message: WorkspaceChatMessage): 'upcoming' | 'active' | 'expired' {
    const now = this.meetingNow();
    if (!this.isScheduledCall(message)) return 'expired';
    const start = new Date(message.scheduledForUtc || message.sentAtUtc).getTime();
    const durationMinutes = Math.max(1, Number(message.callStatus?.split('|')[0]) || 30);
    if (!Number.isFinite(start)) return 'expired';
    if (now < start) return 'upcoming';
    return now < start + durationMinutes * 60_000 ? 'active' : 'expired';
  }

  scheduledCallStatusLabel(message: WorkspaceChatMessage): string {
    const state = this.scheduledCallState(message);
    if (state === 'upcoming') return `Scheduled for ${new Date(message.scheduledForUtc || message.sentAtUtc).toLocaleString()}`;
    if (state === 'active') return 'Meeting is in progress — join now';
    return 'Meeting expired';
  }

  async joinScheduledCall(message: WorkspaceChatMessage): Promise<void> {
    if (this.scheduledCallState(message) !== 'active') return;
    await this.openCall(message.callType || 'audio', true, undefined, 'meeting', message.id);
  }

  private scheduleScheduledCallBoundary(): void {
    if (this.scheduledCallBoundaryTimer) clearTimeout(this.scheduledCallBoundaryTimer);
    const now = Date.now();
    const nextBoundary = this.messages().filter(message => this.isScheduledCall(message)).flatMap(message => {
      const start = new Date(message.scheduledForUtc || message.sentAtUtc).getTime();
      const durationMinutes = Math.max(1, Number(message.callStatus?.split('|')[0]) || 30);
      return Number.isFinite(start) ? [start, start + durationMinutes * 60_000] : [];
    }).filter(boundary => boundary > now).sort((left, right) => left - right)[0];
    if (nextBoundary === undefined) return;
    this.scheduledCallBoundaryTimer = setTimeout(() => {
      this.meetingNow.set(Date.now());
      this.scheduleScheduledCallBoundary();
    }, Math.max(0, nextBoundary - now + 25));
  }

  private async handleScheduledCallExpired(groupId: number): Promise<void> {
    this.meetingNow.set(Date.now());
    this.scheduleScheduledCallBoundary();
    if (groupId === this.selectedGroup()?.groupId) this.api.getWorkspaceChatCallSessions(groupId).subscribe({ next: sessions => this.callSessions.set(sessions) });
    if (!this.joinedCallGroupIds.has(groupId)) return;
    if (groupId === this.activeCallGroupId()) { await this.leaveActiveCall(); return; }
    this.closeCallGroupPeers(groupId);
    this.joinedCallGroupIds.delete(groupId);
    this.callContexts.delete(groupId);
    this.pendingCallRequests.delete(groupId);
    this.refreshHeldCalls();
  }

  async joinCall(callType: string, invitationCode?: string): Promise<void> {
    const parts = (invitationCode || '').split('|'); const meetingMode = parts[1] === 'webinar' ? 'webinar' : 'meeting';
    let accessCode = /^\d{6}$/.test(parts[0] || '') ? parts[0] : undefined;
    if (!accessCode) accessCode = window.prompt('Enter the 6-digit meeting code')?.trim() || undefined;
    if (!accessCode) return;
    await this.openCall(callType === 'video' ? 'video' : 'audio', false, accessCode, meetingMode);
  }

  async joinPendingMeeting(): Promise<void> {
    const invite = this.pendingMeetingInvite(); if (!invite) return;
    this.pendingMeetingInvite.set(null);
    await this.openCall(invite.callType, false, invite.code, invite.meetingMode);
  }

  async shareMeetingInvite(): Promise<void> {
    const group = this.groups().find(item => item.groupId === this.activeCallGroupId()) || this.selectedGroup(); const code = this.meetingAccessCode();
    if (!group || !code) { await this.showCallMessage('Invite unavailable', 'The meeting invitation is not ready yet.', 'link_off'); return; }
    const url = new URL('/chat', window.location.origin); url.searchParams.set('groupId', String(group.groupId)); url.searchParams.set('meetingCode', code); url.searchParams.set('callType', this.callType()); url.searchParams.set('meetingMode', this.webinarMode() ? 'webinar' : 'meeting');
    const text = `Join ${group.name} ${this.webinarMode() ? 'webinar' : this.callType() + ' meeting'}. Access code: ${code}`;
    try {
      if (navigator.share) await navigator.share({ title: `${group.name} meeting`, text, url: url.toString() });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); await this.showCallMessage('Invitation copied', 'The meeting link and access code were copied to the clipboard.', 'content_copy'); }
    } catch (error) { if ((error as DOMException)?.name !== 'AbortError') await this.showCallMessage('Invite not shared', 'Unable to share the meeting invitation.', 'error'); }
  }

  async sendCallLink(): Promise<void> {
    const group = this.selectedGroup();
    if (!group || group.privacy === 'self') return;
    if (this.activeCallGroupId() !== group.groupId || !this.meetingAccessCode()) {
      await this.startCall('video');
    }
    if (this.activeCallGroupId() === group.groupId && this.meetingAccessCode()) {
      await this.shareMeetingInvite();
    }
  }

  private loadMeetingIntegrations(groupId: number): void {
    this.api.getWorkspaceMeetingIntegrations(groupId).subscribe({ next: integration => this.meetingIntegration.set(integration), error: () => this.meetingIntegration.set(null) });
  }

  private loadMeetingPolls(groupId: number): void {
    if (groupId === this.selectedGroup()?.groupId) { this.meetingPollMessages.set([]); return; }
    this.api.getWorkspaceChatMessages(groupId, undefined, undefined, 100).subscribe({ next: page => this.meetingPollMessages.set(page.items.filter(message => message.messageType === 'poll')), error: () => this.meetingPollMessages.set([]) });
  }

  async enableDialIn(): Promise<void> {
    const groupId = this.activeCallGroupId(); const integration = this.meetingIntegration(); if (!groupId || !integration?.dialInAvailable) return;
    if (integration.dialInPhoneNumber) { await this.copyDialInDetails(); return; }
    try { this.meetingIntegration.set(await firstValueFrom(this.api.enableWorkspaceMeetingDialIn(groupId))); }
    catch { await this.showCallMessage('Dial-in unavailable', 'Unable to enable phone dial-in. Ask an administrator to verify the telephony gateway configuration.', 'error'); }
  }

  async copyDialInDetails(): Promise<void> {
    const integration = this.meetingIntegration(); if (!integration?.dialInPhoneNumber) return;
    const value = `Dial ${integration.dialInPhoneNumber}\nAccess code: ${integration.dialInAccessCode || ''}`;
    try { await navigator.clipboard.writeText(value); await this.showCallMessage('Dial-in copied', 'The phone number and access code were copied to the clipboard.', 'content_copy'); }
    catch { await this.showCallMessage('Dial-in details', value, 'dialpad'); }
  }

  async toggleMeetingLiveStream(): Promise<void> {
    const groupId = this.activeCallGroupId(); const integration = this.meetingIntegration(); if (!groupId || !integration?.liveStreamingAvailable) return;
    if (integration.liveStreamStatus === 'live' || integration.liveStreamStatus === 'starting') {
      if (!await this.openCallConfirm('Stop live stream?', 'Viewers will no longer be able to watch this meeting.', 'Stop stream', 'cast')) return;
      try { this.meetingIntegration.set(await firstValueFrom(this.api.stopWorkspaceMeetingLiveStream(groupId))); }
      catch { await this.showCallMessage('Stream not stopped', 'Unable to stop the live stream. Check the provider dashboard before trying again.', 'error'); }
      return;
    }
    const selected = (await this.openCallPrompt({ title: 'Start live stream', message: 'Choose YouTube or Facebook.', icon: 'cast', inputLabel: 'Streaming platform', placeholder: 'YouTube or Facebook' }, 'YouTube'))?.trim().toLowerCase();
    if (!selected) return; if (selected !== 'youtube' && selected !== 'facebook') { await this.showCallMessage('Platform not supported', 'Choose YouTube or Facebook.', 'error'); return; }
    const destinationValue = (await this.openCallPrompt({ title: 'Stream destination', message: 'Enter a destination ID, or keep “default” to use the configured destination.', icon: 'podcasts', inputLabel: 'Channel or page ID', placeholder: 'default' }, 'default'))?.trim();
    if (!destinationValue) return;
    const destinationId = destinationValue.toLowerCase() === 'default' ? undefined : destinationValue;
    try { this.meetingIntegration.set(await firstValueFrom(this.api.startWorkspaceMeetingLiveStream(groupId, selected, destinationId))); }
    catch { await this.showCallMessage('Stream not started', 'Unable to start the live stream. Ask an administrator to verify the media gateway and destination authorization.', 'error'); }
  }

  private openMeetingDeepLink(groups: GroupItem[]): void {
    const query = new URLSearchParams(window.location.search); const groupId = Number(query.get('groupId')); const code = query.get('meetingCode') || '';
    if (!Number.isInteger(groupId) || !/^\d{6}$/.test(code)) return;
    const group = groups.find(item => item.groupId === groupId); if (!group) return;
    const callType = query.get('callType') === 'video' ? 'video' : 'audio'; const meetingMode = query.get('meetingMode') === 'webinar' ? 'webinar' : 'meeting';
    this.openGroup(group); this.pendingMeetingInvite.set({ code, callType, meetingMode });
  }

  private openGroupDeepLink(groups: GroupItem[]): void {
    const groupId = Number(new URLSearchParams(window.location.search).get('groupId'));
    if (!Number.isInteger(groupId) || groupId <= 0) return;
    const group = groups.find(item => item.groupId === groupId);
    if (group) this.openGroup(group);
  }

  private openContactDeepLink(groups: GroupItem[]): void {
    const userId = Number(new URLSearchParams(window.location.search).get('contactUserId')); if (!Number.isInteger(userId) || userId <= 0) return;
    this.api.createWorkspaceDirectChat(userId).subscribe({ next: created => {
      const existing = groups.find(group => group.groupId === created.groupId);
      if (existing) this.openGroup(existing);
      else this.api.getGroups(true).subscribe({ next: refreshed => { this.groups.set(refreshed); const direct = refreshed.find(group => group.groupId === created.groupId); if (direct) this.openGroup(direct); } });
    }, error: () => this.toast.show('This contact link is unavailable or belongs to your own account.') });
  }

  private async acquireUserMedia(constraints: MediaStreamConstraints, capabilities: Array<'microphone' | 'camera'>): Promise<MediaStream> {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera and microphone access are unavailable in this browser.');
    for (const capability of capabilities) {
      const state = await this.browserPermissionState(capability);
      if (state === 'denied') throw new Error(`${capability === 'camera' ? 'Camera' : 'Microphone'} access is blocked. Enable it once in the browser site settings.`);
    }
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    const granted: WorkspaceChatDeviceCapability[] = [];
    if (capabilities.includes('microphone') && stream.getAudioTracks().length) granted.push('microphone');
    if (capabilities.includes('camera') && stream.getVideoTracks().length) granted.push('camera');
    this.devicePermissions.grant(...granted);
    return stream;
  }

  private async browserPermissionState(capability: 'microphone' | 'camera'): Promise<PermissionState | 'unsupported'> {
    if (!navigator.permissions?.query) return 'unsupported';
    try {
      const status = await navigator.permissions.query({ name: capability as PermissionName });
      return status.state;
    } catch { return 'unsupported'; }
  }

  private async openCall(type: 'audio' | 'video', isHost = false, accessCode?: string, meetingMode: 'meeting' | 'webinar' = 'meeting', scheduledCallMessageId?: number): Promise<boolean> {
    const group = this.selectedGroup(); const groupId = group?.groupId;
    if (!groupId) return false;
    if (this.callOpen()) { this.toast.show('You already have an active call. End or leave it before joining another call.'); return false; }
    try {
      this.localMedia = await this.acquireUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: type === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: this.facingMode } : false }, type === 'video' ? ['microphone', 'camera'] : ['microphone']);
      this.rawCameraTrack = this.localMedia.getVideoTracks()[0];
      this.activeCallGroupId.set(groupId); this.activeCallName.set(group?.name || 'Call'); this.callType.set(type); this.webinarMode.set(meetingMode === 'webinar'); this.callOpen.set(true); this.inCallChatOpen.set(false); this.callMoreMenuOpen.set(false); this.inCallMessages.set([]); this.inCallDraft = ''; this.microphoneMuted.set(false); this.cameraOff.set(false);
      this.waitingForAdmission.set(false); this.isCallModerator.set(false); this.meetingAccessCode.set(''); this.waitingParticipants.set([]); this.callParticipants.set({}); this.breakoutRooms.set([]); this.currentBreakoutRoom.set('main'); this.breakoutRoster.set([]); this.callOnHold.set(false); this.noiseSuppression.set(true); this.videoEffect.set('none');
      const result = await this.realtime.joinCall(groupId, type, accessCode, !scheduledCallMessageId, meetingMode, scheduledCallMessageId);
      if (result.error) throw new Error(result.error);
      if (result.admitted && result.relay) this.callRelays.set(groupId, result.relay);
      this.joinedCallGroupIds.add(groupId);
      this.webinarMode.set(result.meetingMode === 'webinar'); this.waitingForAdmission.set(result.waiting); this.isCallModerator.set(result.isModerator); this.meetingAccessCode.set(result.accessCode || accessCode || '');
      this.loadMeetingIntegrations(groupId);
      this.loadMeetingPolls(groupId);
      if (result.meetingMode === 'webinar' && !result.isModerator) this.localMedia?.getTracks().forEach(track => track.enabled = false);
      this.callParticipants.set(Object.fromEntries((result.existingParticipants || []).map(participant => [this.callPeerKey(groupId, participant.connectionId), { ...participant, groupId }])));
      this.breakoutRoster.set(result.existingParticipants || []);
      if (result.admitted) {
        this.attachLocalVideo();
        for (const participant of result.existingParticipants || []) await this.createOffer(groupId, participant.connectionId);
      }
      this.storeActiveCallContext();
      return true;
    } catch (error) {
      this.localMedia?.getTracks().forEach(track => track.stop());
      this.rawCameraTrack?.stop(); this.rawCameraTrack = undefined; this.localMedia = undefined; this.callOpen.set(false); this.inCallChatOpen.set(false); this.callMoreMenuOpen.set(false); this.inCallMessages.set([]); this.inCallDraft = ''; this.activeCallGroupId.set(null); this.activeCallName.set('');
      this.toast.show(error instanceof Error && error.message ? error.message : 'Camera or microphone access is required to join the call.');
      return false;
    }
  }

  private attachLocalVideo(): void {
    setTimeout(() => { const video = document.getElementById('workspace-local-video') as HTMLVideoElement | null; if (video) video.srcObject = this.localMedia || null; });
  }

  private async handleCallAdmission(event: { groupId: number; relay?: RTCIceServer; admitted: boolean; rejected?: boolean; isModerator?: boolean; error?: string; existingParticipants?: WorkspaceCallParticipantInfo[] }): Promise<void> {
    const pending = this.pendingCallRequests.get(event.groupId);
    if (event.admitted && event.relay && (pending || this.joinedCallGroupIds.has(event.groupId))) this.callRelays.set(event.groupId, event.relay);
    if (pending) {
      if (!event.admitted) { this.pendingCallRequests.delete(event.groupId); this.pendingSecondCall.set(null); this.joinedCallGroupIds.delete(event.groupId); this.toast.show(event.error || 'The second call was declined.'); return; }
      await this.activateSecondCall(pending.group, pending.callType, { isModerator: Boolean(event.isModerator), existingParticipants: event.existingParticipants || [], meetingMode: 'meeting' });
      return;
    }
    if (!this.callOpen() || event.groupId !== this.activeCallGroupId()) return;
    if (!event.admitted) { this.toast.show(event.error || 'Your meeting request was declined.'); await this.endCall(); return; }
    this.waitingForAdmission.set(false); this.isCallModerator.set(Boolean(event.isModerator));
    const participants = event.existingParticipants || [];
    this.callParticipants.set(Object.fromEntries(participants.map(participant => [this.callPeerKey(event.groupId, participant.connectionId), { ...participant, groupId: event.groupId }])));
    this.breakoutRoster.set(participants);
    this.attachLocalVideo();
    for (const participant of participants) await this.createOffer(event.groupId, participant.connectionId);
    this.storeActiveCallContext();
  }

  async admitParticipant(connectionId: string): Promise<void> {
    const groupId = this.activeCallGroupId(); if (!groupId) return;
    try { await this.realtime.admitWaitingParticipant(groupId, connectionId); this.waitingParticipants.update(items => items.filter(item => item.connectionId !== connectionId)); }
    catch { this.toast.show('This participant is no longer waiting.'); }
  }

  async rejectParticipant(connectionId: string): Promise<void> {
    const groupId = this.activeCallGroupId(); if (!groupId) return;
    try { await this.realtime.rejectWaitingParticipant(groupId, connectionId); this.waitingParticipants.update(items => items.filter(item => item.connectionId !== connectionId)); }
    catch { this.toast.show('This participant is no longer waiting.'); }
  }

  participantName(peerKey: string): string { return this.callParticipants()[peerKey]?.name || 'Participant'; }

  async toggleCoHost(peerKey: string): Promise<void> {
    const participant = this.callParticipants()[peerKey]; const groupId = participant?.groupId; const connectionId = participant?.connectionId;
    if (!groupId || !participant || !connectionId) return;
    try { await this.realtime.setCoHost(groupId, connectionId, !participant.isCoHost); }
    catch { this.toast.show('Unable to update the co-host role.'); }
  }

  private async applyWebinarModeratorRole(isModerator: boolean): Promise<void> {
    this.localMedia?.getAudioTracks().forEach(track => track.enabled = isModerator && !this.microphoneMuted());
    this.localMedia?.getVideoTracks().forEach(track => track.enabled = isModerator && !this.cameraOff());
    if (this.rawCameraTrack) this.rawCameraTrack.enabled = isModerator && !this.cameraOff();
    const participants = Object.values(this.callParticipants()); this.peers.forEach(peer => peer.close()); this.peers.clear(); this.pendingIce.clear(); this.remotePeerIds.set([]);
    for (const participant of participants) await this.createOffer(participant.groupId, participant.connectionId);
  }

  async configureBreakoutRooms(): Promise<void> {
    const groupId = this.activeCallGroupId(); if (!groupId) return;
    const value = (await this.openCallPrompt({ title: 'Breakout rooms', message: 'Create rooms for focused team discussions.', icon: 'groups', inputLabel: 'Room names separated by commas', placeholder: 'Design, Engineering, Operations' }, this.breakoutRooms().join(', ') || 'Room 1, Room 2'))?.trim(); if (!value) return;
    const rooms = value.split(',').map(room => room.trim()).filter(Boolean);
    try { this.breakoutRooms.set(await this.realtime.configureBreakoutRooms(groupId, rooms)); }
    catch { await this.showCallMessage('Breakout rooms unavailable', 'Unable to configure breakout rooms. Please try again.', 'error'); }
  }

  async assignBreakoutRoom(peerKeyOrConnectionId: string): Promise<void> {
    const keyedParticipant = this.callParticipants()[peerKeyOrConnectionId]; const connectionId = keyedParticipant?.connectionId || peerKeyOrConnectionId;
    const groupId = keyedParticipant?.groupId || this.activeCallGroupId(); if (!groupId) return;
    if (!this.breakoutRooms().length) await this.configureBreakoutRooms();
    if (!this.breakoutRooms().length) return;
    const participant = keyedParticipant || this.breakoutRoster().find(item => item.connectionId === connectionId);
    const room = (await this.openCallPrompt({ title: 'Move participant', message: `Choose a room for ${participant?.name || 'this participant'}. Available: main, ${this.breakoutRooms().join(', ')}`, icon: 'move_up', inputLabel: 'Room name' }, participant?.roomName || 'main'))?.trim(); if (!room) return;
    try { await this.realtime.moveParticipantToBreakout(groupId, connectionId, room); }
    catch { await this.showCallMessage('Move unsuccessful', 'Unable to move this participant to the selected room.', 'error'); }
  }

  private async handleBreakoutAssignment(event: { groupId: number; roomName: string; existingParticipants: WorkspaceCallParticipantInfo[] }): Promise<void> {
    if (!this.callOpen() || event.groupId !== this.activeCallGroupId()) return;
    this.peers.forEach(peer => peer.close()); this.peers.clear(); this.pendingIce.clear(); this.remotePeerIds.set([]);
    this.currentBreakoutRoom.set(event.roomName || 'main');
    this.callParticipants.set(Object.fromEntries((event.existingParticipants || []).map(participant => [this.callPeerKey(event.groupId, participant.connectionId), { ...participant, groupId: event.groupId }])));
    for (const participant of event.existingParticipants || []) await this.createOffer(event.groupId, participant.connectionId);
    this.callNotice.set(event.roomName === 'main' ? 'Returned to the main meeting' : `Moved to breakout room: ${event.roomName}`);
  }

  async addWaitingCall(): Promise<void> {
    if (!this.callOpen() || this.pendingSecondCall()) return;
    const available = this.groups().filter(group => !this.joinedCallGroupIds.has(group.groupId));
    if (!available.length) { await this.showCallMessage('No calls available', 'There are no other conversations available for call waiting.', 'info'); return; }
    const choice = (await this.openCallPrompt({ title: 'Add another call', message: available.map((group, index) => `${index + 1}. ${group.name}`).join(' · '), icon: 'add_call', inputLabel: 'Conversation number or name' }, '1'))?.trim();
    if (!choice) return;
    const target = available[Number(choice) - 1] || available.find(group => group.name.toLowerCase() === choice.toLowerCase());
    if (!target) { await this.showCallMessage('Conversation not found', 'Choose a conversation from the displayed list.', 'error'); return; }
    const code = (await this.openCallPrompt({ title: 'Meeting code', message: `Join the call in ${target.name}.`, icon: 'dialpad', inputLabel: 'Six-digit code', placeholder: '000000' }))?.trim();
    if (!code || !/^\d{6}$/.test(code)) { if (code) await this.showCallMessage('Invalid meeting code', 'Enter the six-digit meeting code.', 'error'); return; }
    const requestedType = (await this.openCallPrompt({ title: 'Call type', message: 'Choose audio or video.', icon: 'call', inputLabel: 'Type', placeholder: 'audio or video' }, this.callType()))?.trim().toLowerCase();
    if (requestedType !== 'audio' && requestedType !== 'video') return;
    try {
      if (requestedType === 'video' && !this.localMedia?.getVideoTracks().length) {
        const camera = await this.acquireUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: this.facingMode }, audio: false }, ['camera']);
        const track = camera.getVideoTracks()[0]; if (track) { this.localMedia?.addTrack(track); this.rawCameraTrack = track; }
      }
      this.pendingCallRequests.set(target.groupId, { group: target, callType: requestedType });
      this.pendingSecondCall.set({ groupId: target.groupId, groupName: target.name });
      const result = await this.realtime.joinCall(target.groupId, requestedType, code, true, 'meeting');
      if (result.error) throw new Error(result.error);
      if (result.admitted && result.relay) this.callRelays.set(target.groupId, result.relay);
      this.joinedCallGroupIds.add(target.groupId);
      if (result.waiting) { this.callNotice.set(`${target.name} is ringing. Your current call remains active until the host admits you.`); return; }
      await this.activateSecondCall(target, requestedType, result);
    } catch (error) {
      this.pendingCallRequests.delete(target.groupId); this.pendingSecondCall.set(null);
      await this.showCallMessage('Call not joined', error instanceof Error && error.message ? error.message : 'The second call could not be joined.', 'error');
    }
  }

  private async activateSecondCall(group: GroupItem, requestedType: 'audio' | 'video', result: { isModerator: boolean; accessCode?: string; existingParticipants?: WorkspaceCallParticipantInfo[]; meetingMode: 'meeting' | 'webinar' }): Promise<void> {
    const previousGroupId = this.activeCallGroupId(); this.storeActiveCallContext();
    if (previousGroupId) await this.setCallGroupHeld(previousGroupId, true);
    const participants = Object.fromEntries((result.existingParticipants || []).map(participant => [this.callPeerKey(group.groupId, participant.connectionId), { ...participant, groupId: group.groupId }]));
    const context: WorkspaceCallContext = { groupId: group.groupId, groupName: group.name, callType: requestedType, webinarMode: result.meetingMode === 'webinar', accessCode: result.accessCode || '', isModerator: result.isModerator, participants, waitingParticipants: [], breakoutRooms: [], currentBreakoutRoom: 'main', breakoutRoster: result.existingParticipants || [] };
    this.callContexts.set(group.groupId, context); this.pendingCallRequests.delete(group.groupId); this.pendingSecondCall.set(null);
    this.activateCallContext(context);
    for (const participant of result.existingParticipants || []) await this.createOffer(group.groupId, participant.connectionId);
  }

  async switchToHeldCall(groupId: number): Promise<void> {
    const target = this.callContexts.get(groupId); const currentGroupId = this.activeCallGroupId();
    if (!target || !currentGroupId || currentGroupId === groupId) return;
    this.storeActiveCallContext(); await this.setCallGroupHeld(currentGroupId, true); this.activateCallContext(target); await this.setCallGroupHeld(groupId, false);
    void this.realtime.sendCallControl(currentGroupId, 'hold', true); void this.realtime.sendCallControl(groupId, 'hold', false);
  }

  async mergeHeldCall(): Promise<void> {
    const primaryGroupId = this.activeCallGroupId(); const mergeable = this.heldCalls().filter(call => call.isModerator);
    if (!primaryGroupId || !this.isCallModerator()) return;
    if (!mergeable.length) { await this.showCallMessage('Cannot merge calls', 'You must be a host or co-host in both calls before merging them.', 'info'); return; }
    const choice = mergeable.length === 1 ? '1' : (await this.openCallPrompt({ title: 'Merge calls', message: mergeable.map((call, index) => `${index + 1}. ${call.groupName}`).join(' · '), icon: 'call_merge', inputLabel: 'Call number' }, '1'))?.trim();
    const secondary = mergeable[Number(choice) - 1]; if (!secondary) return;
    if (!await this.openCallConfirm('Merge these calls?', `${secondary.groupName} will join ${this.activeCallName()} as one conference.`, 'Merge calls', 'call_merge')) return;
    try { await this.realtime.mergeCalls(primaryGroupId, secondary.groupId); }
    catch (error: any) { await this.showCallMessage('Calls not merged', typeof error?.message === 'string' ? error.message : 'The calls could not be merged.', 'error'); }
  }

  private async handleCallMerged(event: WorkspaceCallMergeResult): Promise<void> {
    if (!this.joinedCallGroupIds.has(event.primaryGroupId) && !this.joinedCallGroupIds.has(event.secondaryGroupId)) return;
    const wasActive = [event.primaryGroupId, event.secondaryGroupId].includes(this.activeCallGroupId() || 0);
    this.closeCallGroupPeers(event.primaryGroupId); this.closeCallGroupPeers(event.secondaryGroupId);
    const secondaryRelay = this.callRelays.get(event.secondaryGroupId);
    if (secondaryRelay && !this.callRelays.has(event.primaryGroupId)) this.callRelays.set(event.primaryGroupId, secondaryRelay);
    this.callRelays.delete(event.secondaryGroupId);
    this.joinedCallGroupIds.delete(event.secondaryGroupId); this.joinedCallGroupIds.add(event.primaryGroupId); this.callContexts.delete(event.secondaryGroupId); this.pendingCallRequests.delete(event.secondaryGroupId);
    if (this.pendingSecondCall()?.groupId === event.secondaryGroupId) this.pendingSecondCall.set(null);
    const ownConnectionId = this.realtime.currentConnectionId(); const participants = Object.fromEntries(event.participants.filter(participant => participant.connectionId !== ownConnectionId).map(participant => [this.callPeerKey(event.primaryGroupId, participant.connectionId), { ...participant, groupId: event.primaryGroupId }]));
    const self = event.participants.find(participant => participant.connectionId === ownConnectionId); const existing = this.callContexts.get(event.primaryGroupId);
    const context: WorkspaceCallContext = { groupId: event.primaryGroupId, groupName: event.primaryGroupName, callType: event.callType, webinarMode: event.meetingMode === 'webinar', accessCode: existing?.accessCode || '', isModerator: Boolean(self?.isCoHost), participants, waitingParticipants: [], breakoutRooms: existing?.breakoutRooms || [], currentBreakoutRoom: 'main', breakoutRoster: event.participants.filter(participant => participant.connectionId !== ownConnectionId) };
    this.callContexts.set(event.primaryGroupId, context);
    if (wasActive) this.activateCallContext(context); else this.refreshHeldCalls();
    for (const participant of event.participants) {
      if (!ownConnectionId || participant.connectionId === ownConnectionId || ownConnectionId.localeCompare(participant.connectionId) >= 0) continue;
      await this.createOffer(event.primaryGroupId, participant.connectionId);
    }
    this.callNotice.set(`Calls merged into ${event.primaryGroupName}.`);
  }

  async cancelPendingCall(): Promise<void> {
    const pending = this.pendingSecondCall(); if (!pending) return;
    await this.realtime.leaveCall(pending.groupId); this.joinedCallGroupIds.delete(pending.groupId); this.pendingCallRequests.delete(pending.groupId); this.pendingSecondCall.set(null);
  }

  private storeActiveCallContext(): void {
    const groupId = this.activeCallGroupId(); if (!groupId) return;
    const context: WorkspaceCallContext = { groupId, groupName: this.activeCallName(), callType: this.callType(), webinarMode: this.webinarMode(), accessCode: this.meetingAccessCode(), isModerator: this.isCallModerator(), participants: { ...this.callParticipants() }, waitingParticipants: [...this.waitingParticipants()], breakoutRooms: [...this.breakoutRooms()], currentBreakoutRoom: this.currentBreakoutRoom(), breakoutRoster: [...this.breakoutRoster()] };
    this.callContexts.set(groupId, context); this.refreshHeldCalls();
  }

  private activateCallContext(context: WorkspaceCallContext): void {
    this.activeCallGroupId.set(context.groupId); this.activeCallName.set(context.groupName); this.callType.set(context.callType); this.webinarMode.set(context.webinarMode); this.meetingAccessCode.set(context.accessCode); this.isCallModerator.set(context.isModerator); this.callParticipants.set({ ...context.participants }); this.waitingParticipants.set([...context.waitingParticipants]); this.breakoutRooms.set([...context.breakoutRooms]); this.currentBreakoutRoom.set(context.currentBreakoutRoom); this.breakoutRoster.set([...context.breakoutRoster]); this.callOnHold.set(false); this.waitingForAdmission.set(false); this.refreshHeldCalls(); this.loadMeetingIntegrations(context.groupId); this.loadMeetingPolls(context.groupId); this.refreshActiveRemotePeers(); this.attachLocalVideo();
  }

  private refreshHeldCalls(): void { const active = this.activeCallGroupId(); this.heldCalls.set([...this.callContexts.values()].filter(context => context.groupId !== active)); }

  private async setCallGroupHeld(groupId: number, held: boolean): Promise<void> {
    const context = this.callContexts.get(groupId); const tracks = this.localMedia?.getTracks() || [];
    for (const [peerKey, peer] of this.peers) {
      if (!peerKey.startsWith(`${groupId}:`)) continue;
      for (const sender of peer.getSenders()) {
        const kind = sender.track?.kind || peer.getTransceivers().find(item => item.sender === sender)?.receiver.track.kind;
        const source = tracks.find(track => track.kind === kind && (kind !== 'video' || context?.callType === 'video')) || null;
        await sender.replaceTrack(held ? null : source);
      }
    }
    if (groupId === this.activeCallGroupId()) this.callOnHold.set(held);
  }

  private refreshActiveRemotePeers(): void {
    const groupId = this.activeCallGroupId(); const keys = groupId ? [...this.peers.keys()].filter(key => key.startsWith(`${groupId}:`)) : [];
    this.remotePeerIds.set(keys);
    setTimeout(() => keys.forEach(key => { const video = document.getElementById(this.remoteVideoId(key)) as HTMLVideoElement | null; const stream = this.remoteCallStreams.get(key); if (video && stream) video.srcObject = stream; }));
  }

  async leaveActiveCall(): Promise<void> {
    const groupId = this.activeCallGroupId(); if (!groupId) return;
    const remaining = [...this.callContexts.values()].filter(context => context.groupId !== groupId);
    if (!remaining.length) { await this.endCall(); return; }
    await this.realtime.leaveCall(groupId); this.joinedCallGroupIds.delete(groupId); this.callRelays.delete(groupId); this.callContexts.delete(groupId); this.closeCallGroupPeers(groupId);
    const next = remaining[0]; this.activateCallContext(next); await this.setCallGroupHeld(next.groupId, false); void this.realtime.sendCallControl(next.groupId, 'hold', false);
  }

  private closeCallGroupPeers(groupId: number): void {
    [...this.peers.keys()].filter(key => key.startsWith(`${groupId}:`)).forEach(key => this.removePeer(key));
  }

  async endCall(): Promise<void> {
    const groupId = this.activeCallGroupId(); const joinedGroupIds = [...this.joinedCallGroupIds];
    if (this.callRecorder?.state === 'recording') this.callRecorder.stop();
    this.captionsEnabled.set(false); this.speechRecognition?.stop(); this.speechRecognition = undefined; this.liveCaption.set(''); this.callTranscript = [];
    this.displayMedia?.getTracks().forEach(track => track.stop()); this.displayMedia = undefined;
    this.stopVideoEffectProcessing(false);
    if (this.virtualBackgroundUrl) URL.revokeObjectURL(this.virtualBackgroundUrl);
    this.virtualBackgroundUrl = undefined; this.virtualBackgroundImage = undefined;
    this.peers.forEach(peer => peer.close()); this.peers.clear(); this.pendingIce.clear(); this.remoteCallStreams.clear(); this.remotePeerIds.set([]);
    this.localMedia?.getTracks().forEach(track => track.stop()); this.rawCameraTrack?.stop(); this.rawCameraTrack = undefined; this.localMedia = undefined; this.callOpen.set(false); this.inCallChatOpen.set(false); this.callMoreMenuOpen.set(false); this.resolveCallDialog(null); this.inCallMessages.set([]); this.inCallDraft = ''; this.activeCallGroupId.set(null); this.activeCallName.set(''); this.webinarMode.set(false); this.screenSharing.set(false); this.handRaised.set(false); this.recordingCall.set(false); this.whiteboardOpen.set(false); this.waitingForAdmission.set(false); this.isCallModerator.set(false); this.meetingAccessCode.set(''); this.meetingIntegration.set(null); this.meetingPollMessages.set([]); this.waitingParticipants.set([]); this.callParticipants.set({}); this.breakoutRooms.set([]); this.currentBreakoutRoom.set('main'); this.breakoutRoster.set([]); this.callOnHold.set(false); this.videoEffect.set('none');
    await Promise.all(joinedGroupIds.map(id => this.realtime.leaveCall(id)));
    this.joinedCallGroupIds.clear(); this.callRelays.clear(); this.callContexts.clear(); this.pendingCallRequests.clear(); this.heldCalls.set([]); this.pendingSecondCall.set(null);
    if (groupId) this.api.getWorkspaceChatCallSessions(groupId).subscribe({ next: sessions => this.callSessions.set(sessions) });
  }

  toggleMicrophone(): void {
    if (this.webinarMode() && !this.isCallModerator()) { this.toast.show('Webinar attendees are listen-only. Raise your hand to request speaking access.'); return; }
    const muted = !this.microphoneMuted();
    this.localMedia?.getAudioTracks().forEach(track => track.enabled = !muted);
    this.microphoneMuted.set(muted);
  }

  toggleInCallChat(): void {
    this.callMoreMenuOpen.set(false);
    this.inCallChatOpen.update(open => !open);
  }

  toggleCallMoreMenu(): void {
    this.callMoreMenuOpen.update(open => !open);
  }

  resolveCallDialog(value: string | null): void {
    const resolve = this.callDialogResolver;
    this.callDialogResolver = undefined;
    this.callDialog.set(null);
    if (resolve) resolve(value);
  }

  private openCallPrompt(dialog: Omit<WorkspaceCallDialog, 'confirmLabel'> & { confirmLabel?: string }, initialValue = ''): Promise<string | null> {
    this.resolveCallDialog(null);
    this.callMoreMenuOpen.set(false);
    this.callDialogValue = initialValue;
    this.callDialog.set({ ...dialog, confirmLabel: dialog.confirmLabel || 'Continue' });
    setTimeout(() => document.querySelector<HTMLInputElement>('.call-dialog input')?.focus());
    return new Promise(resolve => this.callDialogResolver = resolve);
  }

  private async openCallConfirm(title: string, message: string, confirmLabel = 'Confirm', icon = 'info'): Promise<boolean> {
    return (await this.openCallPrompt({ title, message, icon, confirmLabel })) === 'confirm';
  }

  private async showCallMessage(title: string, message: string, icon = 'info'): Promise<void> {
    await this.openCallPrompt({ title, message, icon, confirmLabel: 'Close' });
  }

  toggleHold(): void {
    const groupId = this.activeCallGroupId(); if (!groupId) return;
    const held = !this.callOnHold(); this.callOnHold.set(held);
    void this.setCallGroupHeld(groupId, held);
    void this.realtime.sendCallControl(groupId, 'hold', held);
  }

  async toggleNoiseSuppression(): Promise<void> {
    const enabled = !this.noiseSuppression();
    try {
      for (const track of this.localMedia?.getAudioTracks() || []) await track.applyConstraints({ echoCancellation: enabled, noiseSuppression: enabled, autoGainControl: enabled } as MediaTrackConstraints);
      this.noiseSuppression.set(enabled);
    } catch { await this.showCallMessage('Noise control unavailable', 'Noise suppression controls are unavailable for the selected microphone.', 'error'); }
  }

  async selectAudioOutput(): Promise<void> {
    try {
      const outputs = (await navigator.mediaDevices.enumerateDevices()).filter(device => device.kind === 'audiooutput');
      if (!outputs.length) { await this.showCallMessage('No audio outputs', 'No alternate speaker or Bluetooth output is available.', 'speaker'); return; }
      const choice = await this.openCallPrompt({ title: 'Audio output', message: outputs.map((device, index) => `${index + 1}. ${device.label || `Speaker ${index + 1}`}`).join(' · '), icon: 'speaker', inputLabel: 'Output number' }, '1');
      const selected = outputs[Math.max(0, Number(choice || 1) - 1)]; if (!selected) return;
      const mediaElements = Array.from(document.querySelectorAll('.call-stage video, .call-stage audio')) as Array<HTMLMediaElement & { setSinkId?: (deviceId: string) => Promise<void> }>;
      const supported = mediaElements.filter(element => typeof element.setSinkId === 'function');
      if (!supported.length) { await this.showCallMessage('Speaker selection unavailable', 'This browser does not support selecting an audio output.', 'info'); return; }
      await Promise.all(supported.map(element => element.setSinkId!(selected.deviceId)));
    } catch { await this.showCallMessage('Speaker not changed', 'Unable to switch the speaker output.', 'error'); }
  }

  cycleVideoEffect(): void {
    const effects: Array<'none' | 'soft' | 'low-light' | 'mono' | 'background-blur' | 'virtual-background'> = ['none', 'soft', 'low-light', 'mono', 'background-blur', 'virtual-background'];
    void this.setVideoEffect(effects[(effects.indexOf(this.videoEffect()) + 1) % effects.length]);
  }

  selectVirtualBackground(): void {
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp';
    input.onchange = () => { const file = input.files?.[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) { this.toast.show('Choose a background image smaller than 10 MB.'); return; }
      const url = URL.createObjectURL(file); const image = new Image(); image.onload = () => { if (this.virtualBackgroundUrl) URL.revokeObjectURL(this.virtualBackgroundUrl); this.virtualBackgroundUrl = url; this.virtualBackgroundImage = image; void this.setVideoEffect('virtual-background'); }; image.onerror = () => { URL.revokeObjectURL(url); this.toast.show('Unable to load that background image.'); }; image.src = url;
    }; input.click();
  }

  private async setVideoEffect(effect: 'none' | 'soft' | 'low-light' | 'mono' | 'background-blur' | 'virtual-background'): Promise<void> {
    if (!this.rawCameraTrack || this.callType() !== 'video') return;
    if (this.screenSharing()) { await this.showCallMessage('Effect unavailable', 'Stop screen sharing before changing the camera effect.', 'info'); return; }
    this.videoEffect.set(effect);
    try { await this.startVideoEffectProcessing(); }
    catch { this.videoEffect.set('none'); this.stopVideoEffectProcessing(true); await this.showCallMessage('Effect unavailable', 'This video effect is unavailable on this browser or device.', 'error'); }
  }

  private async startVideoEffectProcessing(): Promise<void> {
    const effect = this.videoEffect(); this.stopVideoEffectProcessing(effect === 'none'); if (effect === 'none') return;
    const rawTrack = this.rawCameraTrack; const localMedia = this.localMedia; if (!rawTrack || !localMedia) return;
    const generation = ++this.effectGeneration;
    const settings = rawTrack.getSettings(); const width = Math.min(settings.width || 1280, 960); const height = Math.min(settings.height || 720, 540);
    const source = document.createElement('video'); source.muted = true; source.playsInline = true; source.srcObject = new MediaStream([rawTrack]); this.effectSourceVideo = source; await source.play();
    if (generation !== this.effectGeneration || !this.callOpen() || rawTrack !== this.rawCameraTrack) { source.pause(); source.srcObject = null; return; }
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; const context = canvas.getContext('2d', { alpha: false }); if (!context || typeof canvas.captureStream !== 'function') throw new Error('Canvas video capture is unavailable.');
    this.effectCanvas = canvas; this.effectPersonCanvas = document.createElement('canvas'); this.effectPersonCanvas.width = width; this.effectPersonCanvas.height = height; this.effectMaskCanvas = document.createElement('canvas');
    if (effect === 'background-blur' || effect === 'virtual-background') await this.loadBodyPix();
    if (generation !== this.effectGeneration || !this.callOpen() || rawTrack !== this.rawCameraTrack) { source.pause(); source.srcObject = null; return; }
    const processed = canvas.captureStream(24).getVideoTracks()[0]; this.processedVideoTrack = processed;
    localMedia.getVideoTracks().forEach(track => localMedia.removeTrack(track)); localMedia.addTrack(processed);
    await Promise.all([...this.peers.values()].map(peer => peer.getSenders().find(sender => sender.track?.kind === 'video')?.replaceTrack(processed)));
    this.attachLocalVideo();
    const render = async () => {
      if (generation !== this.effectGeneration || processed.readyState === 'ended') return;
      try {
        if (effect === 'background-blur' || effect === 'virtual-background') {
          const segmentation = await this.bodyPixModel!.segmentPerson(source, { internalResolution: 'low', segmentationThreshold: .7, flipHorizontal: false });
          if (generation !== this.effectGeneration) return;
          if (effect === 'background-blur') this.bodyPixModule!.drawBokehEffect(canvas, source, segmentation, 8, 3, false);
          else this.drawVirtualBackground(context, source, segmentation);
        } else {
          context.save(); context.clearRect(0, 0, width, height); context.filter = effect === 'soft' ? 'blur(2px) saturate(1.08)' : effect === 'low-light' ? 'brightness(1.35) contrast(1.08) saturate(1.08)' : 'grayscale(1) contrast(1.1)'; context.drawImage(source, 0, 0, width, height); context.restore();
        }
      } catch { /* Keep the previous frame while a transient segmentation frame fails. */ }
      if (generation === this.effectGeneration) this.effectFrameId = requestAnimationFrame(() => void render());
    };
    await render();
  }

  private async loadBodyPix(): Promise<void> {
    if (this.bodyPixModel && this.bodyPixModule) return;
    this.callNotice.set('Loading background effects…');
    const tf = await import('@tensorflow/tfjs-core'); await import('@tensorflow/tfjs-backend-webgl'); await tf.setBackend('webgl'); await tf.ready();
    this.bodyPixModule = await import('@tensorflow-models/body-pix');
    this.bodyPixModel = await this.bodyPixModule.load({ architecture: 'MobileNetV1', outputStride: 16, multiplier: .5, quantBytes: 2 });
    this.callNotice.set('Background effects ready');
  }

  private drawVirtualBackground(context: CanvasRenderingContext2D, source: HTMLVideoElement, segmentation: import('@tensorflow-models/body-pix').SemanticPersonSegmentation): void {
    const width = context.canvas.width; const height = context.canvas.height; const personCanvas = this.effectPersonCanvas!; const personContext = personCanvas.getContext('2d')!;
    const maskCanvas = this.effectMaskCanvas!; maskCanvas.width = segmentation.width; maskCanvas.height = segmentation.height; maskCanvas.getContext('2d')!.putImageData(this.bodyPixModule!.toMask(segmentation, { r: 255, g: 255, b: 255, a: 255 }, { r: 0, g: 0, b: 0, a: 0 }), 0, 0);
    context.save(); context.clearRect(0, 0, width, height); if (this.virtualBackgroundImage) this.drawImageCover(context, this.virtualBackgroundImage, width, height); else { const gradient = context.createLinearGradient(0, 0, width, height); gradient.addColorStop(0, '#123c69'); gradient.addColorStop(1, '#6b2d78'); context.fillStyle = gradient; context.fillRect(0, 0, width, height); } context.restore();
    personContext.clearRect(0, 0, width, height); personContext.drawImage(source, 0, 0, width, height); personContext.globalCompositeOperation = 'destination-in'; personContext.drawImage(maskCanvas, 0, 0, width, height); personContext.globalCompositeOperation = 'source-over'; context.drawImage(personCanvas, 0, 0);
  }

  private drawImageCover(context: CanvasRenderingContext2D, image: HTMLImageElement, width: number, height: number): void {
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight); const drawWidth = image.naturalWidth * scale; const drawHeight = image.naturalHeight * scale;
    context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
  }

  private stopVideoEffectProcessing(restoreRaw: boolean): void {
    this.effectGeneration++; if (this.effectFrameId) cancelAnimationFrame(this.effectFrameId); this.effectFrameId = undefined;
    this.effectSourceVideo?.pause(); if (this.effectSourceVideo) this.effectSourceVideo.srcObject = null; this.effectSourceVideo = undefined; this.effectCanvas = undefined; this.effectPersonCanvas = undefined; this.effectMaskCanvas = undefined;
    const processed = this.processedVideoTrack; this.processedVideoTrack = undefined;
    if (processed && this.localMedia) this.localMedia.removeTrack(processed); processed?.stop();
    if (restoreRaw && this.rawCameraTrack && this.localMedia && this.rawCameraTrack.readyState === 'live') {
      if (!this.localMedia.getVideoTracks().includes(this.rawCameraTrack)) this.localMedia.addTrack(this.rawCameraTrack);
      this.peers.forEach(peer => { void peer.getSenders().find(sender => sender.track?.kind === 'video')?.replaceTrack(this.rawCameraTrack || null); }); this.attachLocalVideo();
    }
  }

  async openPictureInPicture(): Promise<void> {
    const video = document.getElementById('workspace-local-video') as HTMLVideoElement | null;
    if (!video || !document.pictureInPictureEnabled) { await this.showCallMessage('Picture-in-picture unavailable', 'Picture-in-picture is unavailable in this browser.', 'info'); return; }
    try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else await video.requestPictureInPicture(); }
    catch { await this.showCallMessage('Picture-in-picture unavailable', 'Unable to open picture-in-picture.', 'error'); }
  }

  toggleCamera(): void {
    if (this.webinarMode() && !this.isCallModerator()) { this.toast.show('Only webinar hosts and co-hosts can publish video.'); return; }
    const off = !this.cameraOff();
    this.localMedia?.getVideoTracks().forEach(track => track.enabled = !off);
    if (this.rawCameraTrack) this.rawCameraTrack.enabled = !off;
    this.cameraOff.set(off);
  }

  async switchCamera(): Promise<void> {
    if (this.callType() !== 'video') return;
    try {
      const effect = this.videoEffect(); this.stopVideoEffectProcessing(true); this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
      const stream = await this.acquireUserMedia({ video: { facingMode: this.facingMode }, audio: false }, ['camera']);
      const nextTrack = stream.getVideoTracks()[0]; const previousTrack = this.rawCameraTrack;
      for (const peer of this.peers.values()) await peer.getSenders().find(sender => sender.track?.kind === 'video')?.replaceTrack(nextTrack);
      if (previousTrack && this.localMedia) { this.localMedia.removeTrack(previousTrack); previousTrack.stop(); } this.rawCameraTrack = nextTrack; if (this.localMedia && !this.localMedia.getVideoTracks().includes(nextTrack)) this.localMedia.addTrack(nextTrack);
      const video = document.getElementById('workspace-local-video') as HTMLVideoElement | null; if (video) video.srcObject = this.localMedia || null;
      if (effect !== 'none') await this.startVideoEffectProcessing();
    } catch { await this.showCallMessage('Camera not switched', 'Unable to switch cameras on this device.', 'error'); }
  }

  async toggleScreenShare(): Promise<void> {
    if (this.screenSharing()) { await this.stopScreenShare(); return; }
    try {
      this.displayMedia = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const track = this.displayMedia.getVideoTracks()[0];
      for (const peer of this.peers.values()) await peer.getSenders().find(sender => sender.track?.kind === 'video')?.replaceTrack(track);
      const video = document.getElementById('workspace-local-video') as HTMLVideoElement | null; if (video) video.srcObject = this.displayMedia;
      track.onended = () => void this.stopScreenShare(); this.screenSharing.set(true);
    } catch { this.screenSharing.set(false); }
  }

  private async stopScreenShare(): Promise<void> {
    const cameraTrack = this.localMedia?.getVideoTracks()[0] || this.rawCameraTrack || null;
    for (const peer of this.peers.values()) await peer.getSenders().find(sender => sender.track?.kind === 'video')?.replaceTrack(cameraTrack);
    this.displayMedia?.getTracks().forEach(track => track.stop()); this.displayMedia = undefined;
    const video = document.getElementById('workspace-local-video') as HTMLVideoElement | null; if (video) video.srcObject = this.localMedia || null;
    this.screenSharing.set(false);
  }

  toggleRaiseHand(): void {
    const groupId = this.activeCallGroupId(); if (!groupId) return;
    const raised = !this.handRaised(); this.handRaised.set(raised); void this.realtime.sendCallControl(groupId, 'hand', raised);
  }

  toggleLiveCaptions(): void {
    if (this.captionsEnabled()) { this.captionsEnabled.set(false); this.speechRecognition?.stop(); this.liveCaption.set(''); return; }
    const speechWindow = window as typeof window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) { void this.showCallMessage('Captions unavailable', 'Live captions are not supported by this browser.', 'info'); return; }
    const recognition = new Recognition(); recognition.continuous = true; recognition.interimResults = true; recognition.lang = document.documentElement.lang || navigator.language || 'en-US';
    recognition.onresult = event => {
      let interim = '';
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index]; const transcript = result[0]?.transcript?.trim() || '';
        if (result.isFinal && transcript) {
          const groupId = this.activeCallGroupId();
          if (groupId) void this.sendLiveCaption(groupId, transcript, recognition.lang || 'auto');
          this.processLiveCaption('You', transcript, recognition.lang || 'auto');
        } else interim += `${transcript} `;
      }
      if (interim.trim()) this.liveCaption.set(interim.trim().slice(0, 500));
    };
    recognition.onerror = () => { this.captionsEnabled.set(false); };
    recognition.onend = () => { if (this.captionsEnabled()) { try { recognition.start(); } catch { this.captionsEnabled.set(false); } } };
    this.speechRecognition = recognition; this.callTranscript = []; this.captionsEnabled.set(true);
    try { recognition.start(); } catch { this.captionsEnabled.set(false); void this.showCallMessage('Captions not started', 'Unable to start live captions.', 'error'); }
  }

  async configureLiveTranslation(): Promise<void> {
    if (this.translationLanguage() !== 'off') { this.translationLanguage.set('off'); return; }
    const language = (await this.openCallPrompt({ title: 'Live translation', message: 'Translate live captions during this meeting.', icon: 'translate', inputLabel: 'Language code', placeholder: 'For example: en, hi, ta', confirmLabel: 'Start translation' }, 'en'))?.trim().toLowerCase();
    if (language && /^[a-z]{2,3}(?:-[a-z]{2})?$/.test(language)) this.translationLanguage.set(language);
    else if (language) await this.showCallMessage('Invalid language code', 'Enter a two or three letter language code, such as en, hi, or ta.', 'error');
  }

  private processLiveCaption(name: string, text: string, sourceLanguage: string): void {
    const caption = text.trim().slice(0, 500); if (!caption) return;
    this.callTranscript.push(`${name}: ${caption}`);
    const target = this.translationLanguage(); const groupId = this.activeCallGroupId(); const sequence = ++this.captionSequence;
    if (!groupId || target === 'off' || sourceLanguage.toLowerCase().startsWith(target.toLowerCase())) { this.liveCaption.set(`${name}: ${caption}`); return; }
    this.liveCaption.set(`${name}: ${caption} · Translating…`);
    this.api.translateWorkspaceCaption(groupId, caption, sourceLanguage || 'auto', target).subscribe({
      next: result => { if (sequence === this.captionSequence) this.liveCaption.set(`${name}: ${result.translatedText}`.slice(0, 500)); },
      error: () => { if (sequence === this.captionSequence) this.liveCaption.set(`${name}: ${caption}`); }
    });
  }

  private async sendLiveCaption(groupId: number, text: string, language: string): Promise<void> {
    try { await this.realtime.sendLiveCaption(groupId, text.slice(0, 500), language); }
    catch { this.callNotice.set('Live captions could not be shared with participants.'); }
  }

  private receiveLiveCaption(event: { groupId: number; name: string; text: string; language: string }): void {
    if (event.text) this.processLiveCaption(event.name, event.text, event.language);
  }

  async saveMeetingNotes(): Promise<void> {
    const group = this.groups().find(item => item.groupId === this.activeCallGroupId()) || this.selectedGroup(); const transcript = this.callTranscript.join('\n').trim();
    if (!group || !transcript) return;
    void this.dispatchTextMessage(group, `Meeting notes\n\n${transcript}`, undefined, () => undefined);
    await this.showCallMessage('Notes shared', 'The meeting notes were shared in the conversation.', 'note_add');
  }

  async toggleCallRecording(): Promise<void> {
    if (this.callRecorder?.state === 'recording') { this.callRecorder.stop(); return; }
    if (!await this.openCallConfirm('Start recording?', 'Everyone in this meeting will be notified that recording has started.', 'Start recording', 'radio_button_checked')) return;
    const tracks = [...(this.localMedia?.getTracks() || [])];
    this.peers.forEach(peer => peer.getReceivers().forEach(receiver => { if (receiver.track) tracks.push(receiver.track); }));
    if (!tracks.length) return;
    try {
      this.callRecordingChunks = []; this.callRecorder = new MediaRecorder(new MediaStream(tracks));
      this.callRecorder.ondataavailable = event => { if (event.data.size) this.callRecordingChunks.push(event.data); };
      this.callRecorder.onstop = () => {
        this.recordingCall.set(false); const blob = new Blob(this.callRecordingChunks, { type: this.callRecorder?.mimeType || 'video/webm' });
        const groupId = this.activeCallGroupId(); if (groupId) void this.realtime.sendCallControl(groupId, 'recording', false);
        if (blob.size) this.saveCallRecording(blob);
      };
      this.callRecorder.start(1000); this.recordingCall.set(true); const groupId = this.activeCallGroupId(); if (groupId) void this.realtime.sendCallControl(groupId, 'recording', true);
    } catch { await this.showCallMessage('Recording unavailable', 'Call recording is not supported by this browser.', 'error'); }
  }

  private saveCallRecording(blob: Blob): void {
    const group = this.groups().find(item => item.groupId === this.activeCallGroupId()) || null; const fileName = `group-call-${new Date().toISOString().replace(/[:.]/g, '-')}.webm`;
    const download = () => { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = fileName; anchor.click(); URL.revokeObjectURL(url); };
    if (!group || !window.confirm('Save this recording securely to the group chat? Choose Cancel to download it only on this device.')) { download(); return; }
    const file = new File([blob], fileName, { type: blob.type || 'video/webm' });
    void this.uploadSharedFile(file, undefined, 'Meeting recording');
  }

  openWhiteboard(): void { this.whiteboardOpen.set(true); }

  whiteboardPointerDown(event: PointerEvent): void {
    this.whiteboardDrawing = true; this.whiteboardLast = this.normalizedWhiteboardPoint(event);
    (event.currentTarget as HTMLCanvasElement).setPointerCapture(event.pointerId);
  }

  whiteboardPointerMove(event: PointerEvent): void {
    if (!this.whiteboardDrawing || !this.whiteboardLast) return;
    const next = this.normalizedWhiteboardPoint(event); const stroke = { groupId: this.activeCallGroupId() || 0, fromX: this.whiteboardLast.x, fromY: this.whiteboardLast.y, toX: next.x, toY: next.y, color: this.whiteboardColor };
    this.drawWhiteboardStroke(stroke); this.whiteboardLast = next;
    if (stroke.groupId) void this.realtime.sendWhiteboardStroke(stroke.groupId, stroke.fromX, stroke.fromY, stroke.toX, stroke.toY, stroke.color);
  }

  whiteboardPointerUp(): void { this.whiteboardDrawing = false; this.whiteboardLast = undefined; }

  clearWhiteboard(): void { const groupId = this.activeCallGroupId(); if (groupId) void this.realtime.clearWhiteboard(groupId); }

  private clearWhiteboardCanvas(): void { const canvas = document.getElementById('workspace-whiteboard') as HTMLCanvasElement | null; canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height); }

  private normalizedWhiteboardPoint(event: PointerEvent): { x: number; y: number } {
    const canvas = event.currentTarget as HTMLCanvasElement; const bounds = canvas.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)), y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)) };
  }

  private drawWhiteboardStroke(stroke: { fromX: number; fromY: number; toX: number; toY: number; color: string }): void {
    const canvas = document.getElementById('workspace-whiteboard') as HTMLCanvasElement | null; const context = canvas?.getContext('2d'); if (!canvas || !context) return;
    context.beginPath(); context.moveTo(stroke.fromX * canvas.width, stroke.fromY * canvas.height); context.lineTo(stroke.toX * canvas.width, stroke.toY * canvas.height); context.strokeStyle = stroke.color || '#111827'; context.lineWidth = 3; context.lineCap = 'round'; context.stroke();
  }

  private callPeerKey(groupId: number, connectionId: string): string { return `${groupId}:${connectionId}`; }
  remoteVideoId(peerKey: string): string { return `workspace-remote-${peerKey.replace(/[^a-zA-Z0-9_-]/g, '-')}`; }

  private createPeer(groupId: number, connectionId: string): RTCPeerConnection {
    const peerKey = this.callPeerKey(groupId, connectionId); const existing = this.peers.get(peerKey); if (existing) return existing;
    const relay = this.callRelays.get(groupId);
    const iceServers = relay ? [...appConfigValues.callIceServers, relay] : appConfigValues.callIceServers;
    const peer = new RTCPeerConnection({ iceServers });
    const context = this.callContexts.get(groupId); const canPublish = !(context?.webinarMode ?? this.webinarMode()) || (context?.isModerator ?? this.isCallModerator());
    if (canPublish) this.localMedia?.getTracks().filter(track => track.kind !== 'video' || (context?.callType ?? this.callType()) === 'video').forEach(track => { const sender = peer.addTrack(track, this.localMedia!); if (groupId !== this.activeCallGroupId() || this.callOnHold()) void sender.replaceTrack(null); });
    peer.onicecandidate = event => { if (event.candidate) void this.realtime.sendIceCandidate(groupId, connectionId, event.candidate); };
    peer.ontrack = event => {
      const stream = event.streams[0] || new MediaStream([event.track]); this.remoteCallStreams.set(peerKey, stream);
      if (groupId === this.activeCallGroupId()) { this.remotePeerIds.update(ids => ids.includes(peerKey) ? ids : [...ids, peerKey]); setTimeout(() => { const video = document.getElementById(this.remoteVideoId(peerKey)) as HTMLVideoElement | null; if (video) video.srcObject = stream; }); }
    };
    peer.onconnectionstatechange = () => { if (['failed','closed','disconnected'].includes(peer.connectionState)) this.removePeer(peerKey); };
    this.peers.set(peerKey, peer); return peer;
  }

  private async createOffer(groupId: number, connectionId: string): Promise<void> {
    const peer = this.createPeer(groupId, connectionId); const offer = await peer.createOffer(); await peer.setLocalDescription(offer);
    if (offer.sdp) await this.realtime.sendCallOffer(groupId, connectionId, offer.sdp);
  }

  private async receiveCallOffer(event: { groupId: number; fromConnectionId: string; sdp: string }): Promise<void> {
    if (!this.callOpen() || !this.joinedCallGroupIds.has(event.groupId)) return;
    const peerKey = this.callPeerKey(event.groupId, event.fromConnectionId); const peer = this.createPeer(event.groupId, event.fromConnectionId); await peer.setRemoteDescription({ type: 'offer', sdp: event.sdp }); await this.flushIce(peerKey);
    const answer = await peer.createAnswer(); await peer.setLocalDescription(answer); if (answer.sdp) await this.realtime.sendCallAnswer(event.groupId, event.fromConnectionId, answer.sdp);
  }

  private async receiveCallAnswer(event: { groupId: number; fromConnectionId: string; sdp: string }): Promise<void> {
    if (!this.joinedCallGroupIds.has(event.groupId)) return;
    const peerKey = this.callPeerKey(event.groupId, event.fromConnectionId); const peer = this.peers.get(peerKey); if (!peer) return;
    await peer.setRemoteDescription({ type: 'answer', sdp: event.sdp }); await this.flushIce(peerKey);
  }

  private async receiveIceCandidate(event: { groupId: number; fromConnectionId: string; candidate: string; sdpMid?: string; sdpMLineIndex?: number }): Promise<void> {
    if (!this.joinedCallGroupIds.has(event.groupId)) return;
    const peerKey = this.callPeerKey(event.groupId, event.fromConnectionId);
    const candidate: RTCIceCandidateInit = { candidate: event.candidate, sdpMid: event.sdpMid, sdpMLineIndex: event.sdpMLineIndex };
    const peer = this.peers.get(peerKey);
    if (peer?.remoteDescription) await peer.addIceCandidate(candidate); else this.pendingIce.set(peerKey, [...(this.pendingIce.get(peerKey) || []), candidate]);
  }

  private async flushIce(peerId: string): Promise<void> { const peer = this.peers.get(peerId); for (const candidate of this.pendingIce.get(peerId) || []) await peer?.addIceCandidate(candidate); this.pendingIce.delete(peerId); }
  private removePeer(peerId: string): void { this.peers.get(peerId)?.close(); this.peers.delete(peerId); this.pendingIce.delete(peerId); this.remoteCallStreams.delete(peerId); this.remotePeerIds.update(ids => ids.filter(id => id !== peerId)); }

  openScheduledCallDialog(): void {
    if (this.isSelfChat()) return;
    const start = new Date(Date.now() + 60 * 60 * 1000); start.setMinutes(0, 0, 0);
    this.scheduledCallTitle = '';
    this.scheduledCallDateTime = start.toISOString().slice(0, 16);
    this.scheduledCallType = 'video'; this.scheduledCallDuration = 30;
    this.scheduledCallOpen.set(true);
  }

  async createScheduledCall(): Promise<void> {
    const group = this.selectedGroup();
    if (!group || group.privacy === 'self') return;
    const start = new Date(this.scheduledCallDateTime); if (Number.isNaN(start.getTime()) || start <= new Date()) { this.toast.show('Choose a future date and time.'); return; }
    const title = this.scheduledCallTitle.trim() || `${group.name} ${this.scheduledCallType} call`;
    const end = new Date(start.getTime() + this.scheduledCallDuration * 60 * 1000); const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PristaTech//Workspace Chat//EN','BEGIN:VEVENT',`UID:${crypto.randomUUID()}@pristatech`,`DTSTAMP:${stamp(new Date())}`,`DTSTART:${stamp(start)}`,`DTEND:${stamp(end)}`,`SUMMARY:${group.name.replace(/[\n,;]/g, ' ')} meeting`,`DESCRIPTION:Open PristaTech Chat to join ${group.name.replace(/[\n,;]/g, ' ')}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${group.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-meeting.ics`; anchor.click(); URL.revokeObjectURL(url);
    const message = await this.sendStructuredMessage(group.groupId, 'call', `${title} · ${start.toLocaleString()}`, undefined, undefined, { callType: this.scheduledCallType, callStatus: `${this.scheduledCallDuration}|scheduled`, scheduledForUtc: start.toISOString() });
    if (message) this.scheduledCallOpen.set(false);
  }

  scheduleMeeting(): void { this.openScheduledCallDialog(); }

  downloadAttendance(session: WorkspaceChatCallSession): void {
    const escapeCsv = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = [['Name','User ID','Role','Room','Joined','Left','Duration seconds'], ...session.participants.map(participant => {
      const left = participant.leftAtUtc ? new Date(participant.leftAtUtc) : new Date(); const joined = new Date(participant.joinedAtUtc);
      return [participant.name, participant.userId, participant.isCoHost ? 'Co-host' : participant.userId === session.hostUserId ? 'Host' : 'Participant', participant.roomName || 'main', joined.toISOString(), participant.leftAtUtc || '', Math.max(0, Math.round((left.getTime() - joined.getTime()) / 1000))];
    })];
    const csv = rows.map(row => row.map(escapeCsv).join(',')).join('\r\n'); const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `meeting-${session.id}-attendance.csv`; anchor.click(); URL.revokeObjectURL(url);
  }

  shareFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    if (files.length) { this.devicePermissions.grant('files'); this.shareFiles(files); }
    input.value = '';
  }

  allowFileDrop(event: DragEvent): void { if (event.dataTransfer?.types.includes('Files')) event.preventDefault(); }

  handleFileDrop(event: DragEvent): void {
    event.preventDefault(); const files = Array.from(event.dataTransfer?.files || []); if (files.length) { this.devicePermissions.grant('files'); this.shareFiles(files); }
  }

  private async shareFiles(files: File[]): Promise<void> {
    const images = files.filter(file => file.type.startsWith('image/')).length;
    const videos = files.filter(file => file.type.startsWith('video/')).length;
    const otherFiles = files.length - images - videos;
    if (images > CHAT_LIMITS.imagesPerAlbum) { this.toast.show(`You can send up to ${CHAT_LIMITS.imagesPerAlbum} images at once.`); return; }
    if (videos > CHAT_LIMITS.videosPerAlbum) { this.toast.show(`You can send up to ${CHAT_LIMITS.videosPerAlbum} videos at once.`); return; }
    if (otherFiles > CHAT_LIMITS.filesPerAlbum) { this.toast.show(`You can send up to ${CHAT_LIMITS.filesPerAlbum} files at once.`); return; }
    for (const file of files) {
      const validationError = await this.attachmentValidationError(file);
      if (validationError) { this.toast.show(`${file.name}: ${validationError}`); return; }
    }
    const caption = window.prompt(files.length > 1 ? 'Album caption (optional)' : 'Caption (optional)')?.trim() || undefined;
    const albumId = files.length > 1 ? crypto.randomUUID() : undefined;
    files.forEach(file => this.uploadSharedFile(file, albumId, caption));
  }

  private async attachmentValidationError(file: File, messageTypeOverride?: 'gif' | 'sticker' | 'emoji' | 'voice'): Promise<string | null> {
    const kind = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'document';
    const maximum = kind === 'image' ? CHAT_LIMITS.imageBytes : kind === 'video' ? CHAT_LIMITS.videoBytes : kind === 'audio' ? CHAT_LIMITS.audioBytes : CHAT_LIMITS.documentBytes;
    if (file.size > maximum) return `${kind === 'image' ? 'Images' : kind === 'video' ? 'Videos' : kind === 'audio' ? 'Audio files' : 'Documents'} cannot exceed ${Math.round(maximum / 1024 / 1024)} MB.`;
    if (kind === 'video') {
      const duration = await this.mediaDuration(file);
      if (duration > CHAT_LIMITS.videoSeconds) return `Video messages cannot be longer than ${CHAT_LIMITS.videoSeconds / 60} minutes.`;
    }
    if (messageTypeOverride === 'voice') {
      const duration = await this.mediaDuration(file);
      if (duration > CHAT_LIMITS.voiceSeconds) return `Voice notes cannot be longer than ${CHAT_LIMITS.voiceSeconds / 60} minutes.`;
    }
    return null;
  }

  private async readAttachmentMetadata(file: File): Promise<{ durationSeconds?: number; width?: number; height?: number }> {
    const metadata: { durationSeconds?: number; width?: number; height?: number } = {};
    if (file.type.startsWith('audio/') || file.type.startsWith('video/')) metadata.durationSeconds = await this.mediaDuration(file);
    if (file.type.startsWith('image/')) {
      try { const bitmap = await createImageBitmap(file); metadata.width = bitmap.width; metadata.height = bitmap.height; bitmap.close(); } catch { /* Dimensions are optional for unsupported image codecs. */ }
    } else if (file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file); const video = document.createElement('video'); video.preload = 'metadata';
      try { await new Promise<void>((resolve, reject) => { video.onloadedmetadata = () => resolve(); video.onerror = () => reject(); video.src = url; }); metadata.width = video.videoWidth || undefined; metadata.height = video.videoHeight || undefined; }
      catch { /* Dimensions are optional when browser metadata decoding fails. */ }
      finally { URL.revokeObjectURL(url); video.remove(); }
    }
    return metadata;
  }

  private mediaDuration(file: File): Promise<number> {
    return new Promise(resolve => {
      const element = document.createElement(file.type.startsWith('audio/') ? 'audio' : 'video');
      const url = URL.createObjectURL(file); const finish = (duration = 0) => { URL.revokeObjectURL(url); element.remove(); resolve(Number.isFinite(duration) ? duration : 0); };
      element.preload = 'metadata'; element.onloadedmetadata = () => finish(element.duration); element.onerror = () => finish(); element.src = url;
    });
  }

  private async uploadSharedFile(file: File, albumId?: string, caption?: string, previousVersionMessageId?: number, messageTypeOverride?: 'gif' | 'sticker' | 'emoji' | 'voice'): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    try {
      await this.encryptionPreferenceLoad;
      if (!this.canSendMedia()) throw new Error('Only group administrators can send media in this conversation.');
      const validationError = await this.attachmentValidationError(file, messageTypeOverride);
      if (validationError) throw new Error(validationError);
      const metadata = await this.readAttachmentMetadata(file);
      const encryptEndToEnd = this.endToEndEncryptionEnabled();
      if (!navigator.onLine) {
        await this.queueOfflineAttachment({ id: crypto.randomUUID(), clientMessageId: crypto.randomUUID(), groupId: group.groupId, name: file.name, type: file.type, size: file.size, durationSeconds: metadata.durationSeconds, width: metadata.width, height: metadata.height, caption, albumId, previousVersionMessageId, messageTypeOverride, queuedAtUtc: new Date().toISOString(), status: 'queued', progress: 0, encryptEndToEnd, blob: file });
        this.composerToolsOpen.set(false); return;
      }
      let uploadFile = file;
      let encryptedEnvelopes: WorkspaceChatEncryptedEnvelopeRequest[] | undefined;
      if (encryptEndToEnd) {
        await this.ensureEncryptionDevice();
        const recipients = await firstValueFrom(this.api.getWorkspaceChatEncryptionRecipients(group.groupId));
        const encrypted = await this.chatCrypto.encryptFile(file, recipients, caption);
        uploadFile = encrypted.file; encryptedEnvelopes = encrypted.envelopes;
      }
      const upload = await firstValueFrom(this.api.uploadWorkspaceChatFile(group.groupId, uploadFile));
      const message = await firstValueFrom(this.api.sendWorkspaceChatMessage({
        groupId: group.groupId,
        body: encryptEndToEnd ? 'End-to-end encrypted attachment' : caption || file.name,
        messageType: messageTypeOverride || (file.type.startsWith('image/') ? 'image' : file.type.startsWith('audio/') ? 'audio' : file.type.startsWith('video/') ? 'video' : 'file'),
        attachmentUrl: upload.attachmentUrl,
        attachmentName: encryptEndToEnd ? 'Encrypted attachment' : file.name,
        attachmentSizeBytes: file.size,
        attachmentMimeType: encryptEndToEnd ? 'application/octet-stream' : file.type || 'application/octet-stream',
        attachmentDurationSeconds: metadata.durationSeconds,
        attachmentWidth: encryptEndToEnd ? undefined : metadata.width,
        attachmentHeight: encryptEndToEnd ? undefined : metadata.height,
        albumId,
        previousVersionMessageId,
        encryptedEnvelopes,
        encryptedAttachmentMetadata: encryptEndToEnd ? 'v1' : undefined
      }));
      this.upsertMessage(encryptEndToEnd ? { ...message, decryptedBody: caption || file.name, attachmentName: file.name } : message);
    } catch (error: any) { this.toast.show(`${navigator.onLine ? 'Unable to upload' : 'Unable to queue'} ${file.name}. ${error?.message || 'Try again.'}`); }
    this.composerToolsOpen.set(false);
  }

  shareRichMedia(event: Event, messageType: 'gif' | 'sticker' | 'emoji'): void {
    const input = event.target as HTMLInputElement; const file = input.files?.[0]; input.value = '';
    if (!file) return;
    if (messageType === 'gif' && file.type !== 'image/gif') { this.toast.show('Choose an animated GIF file.'); return; }
    if (messageType === 'sticker' && !['image/png', 'image/webp', 'image/gif'].includes(file.type)) { this.toast.show('Custom stickers must be PNG, WebP, or GIF images.'); return; }
    if (messageType === 'sticker' && file.size > 5 * 1024 * 1024) { this.toast.show('Custom stickers cannot exceed 5 MB.'); return; }
    if (messageType === 'emoji' && !['image/png', 'image/webp', 'image/gif'].includes(file.type)) { this.toast.show('Custom emoji must be PNG, WebP, or GIF images.'); return; }
    if (messageType === 'emoji' && file.size > 1024 * 1024) { this.toast.show('Custom emoji cannot exceed 1 MB.'); return; }
    const label = messageType === 'gif' ? 'GIF' : messageType === 'emoji' ? 'Custom emoji' : 'Sticker';
    const caption = window.prompt(`${label} name (optional)`)?.trim() || label;
    this.uploadSharedFile(file, undefined, caption, undefined, messageType);
  }

  findRichMedia(messageType: 'gif' | 'sticker' | 'emoji'): void {
    const group = this.selectedGroup(); if (!group) return;
    const search = window.prompt(`Search this chat's ${messageType === 'gif' ? 'GIF' : messageType === 'emoji' ? 'custom emoji' : 'sticker'} library (leave blank for recent)`)?.trim(); if (search === undefined) return;
    this.api.getWorkspaceChatMediaLibrary(group.groupId, messageType, search).subscribe({ next: async items => {
      if (!items.length) { this.toast.show(`No matching ${messageType}s yet. Upload one to add it to this chat's library.`); return; }
      const choice = Number(window.prompt(`Choose a ${messageType}:\n${items.slice(0, 20).map((item, index) => `${index + 1}. ${item.body || item.attachmentName}`).join('\n')}`, '1'));
      const selected = items[choice - 1]; if (!selected?.attachmentUrl) return;
      try {
        const encryptedBlob = await firstValueFrom(this.api.downloadWorkspaceChatFile(selected.attachmentUrl));
        const decrypted = selected.isEndToEndEncrypted ? await this.chatCrypto.decryptFile(encryptedBlob, selected.encryptedEnvelopes || []) : { blob: encryptedBlob, name: selected.attachmentName || 'attachment', caption: selected.decryptedBody || selected.body };
        await this.uploadSharedFile(new File([decrypted.blob], decrypted.name, { type: decrypted.blob.type }), undefined, decrypted.caption || selected.decryptedBody, undefined, messageType);
      } catch { this.toast.show('This media cannot be decrypted on this device. Ask the sender to share it again.'); }
      this.composerToolsOpen.set(false);
    }, error: () => this.toast.show(`Unable to search the ${messageType} library.`) });
  }

  async generateAiImage(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    const prompt = window.prompt('Describe the image to generate')?.trim(); if (!prompt) return;
    const orientation = window.prompt('Image shape: square, portrait, or landscape', 'square')?.trim().toLowerCase(); if (!orientation) return;
    const size: '1024x1024' | '1024x1536' | '1536x1024' = orientation === 'portrait' ? '1024x1536' : orientation === 'landscape' ? '1536x1024' : '1024x1024';
    this.composerToolsOpen.set(false);
    try {
      const status = await firstValueFrom(this.api.getWorkspaceImageGenerationStatus());
      if (!status.enabled) { this.toast.show('AI image generation is not configured by an administrator.'); return; }
      const blob = await firstValueFrom(this.api.generateWorkspaceImage(group.groupId, prompt, size));
      const extension = blob.type === 'image/jpeg' ? 'jpg' : blob.type === 'image/webp' ? 'webp' : 'png';
      this.uploadSharedFile(new File([blob], `ai-image-${Date.now()}.${extension}`, { type: blob.type || 'image/png' }), undefined, prompt.slice(0, 240));
    } catch { this.toast.show('The AI image could not be generated. Try a different prompt or contact your administrator.'); }
  }

  async editPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement; const file = input.files?.[0]; input.value = '';
    if (!file) return;
    const effect = window.prompt('Photo edit: normal, grayscale, sepia, brighter, rotate-left, rotate-right, crop-square, draw, or compress', 'normal')?.trim().toLowerCase();
    if (!effect) return;
    try {
      const supported = ['normal','grayscale','sepia','brighter','rotate-left','rotate-right','crop-square','draw','compress']; if (!supported.includes(effect)) { this.toast.show('Choose one of the displayed photo-editing options.'); return; }
      const bitmap = await createImageBitmap(file); const rotate = effect === 'rotate-left' || effect === 'rotate-right'; const crop = effect === 'crop-square'; const cropSize = Math.min(bitmap.width, bitmap.height);
      const canvas = document.createElement('canvas'); canvas.width = crop ? cropSize : rotate ? bitmap.height : bitmap.width; canvas.height = crop ? cropSize : rotate ? bitmap.width : bitmap.height;
      const context = canvas.getContext('2d'); if (!context) throw new Error('Canvas is unavailable.');
      if (effect === 'grayscale') context.filter = 'grayscale(1)';
      if (effect === 'sepia') context.filter = 'sepia(1)';
      if (effect === 'brighter') context.filter = 'brightness(1.25) contrast(1.05)';
      if (crop) context.drawImage(bitmap, (bitmap.width - cropSize) / 2, (bitmap.height - cropSize) / 2, cropSize, cropSize, 0, 0, cropSize, cropSize);
      else if (rotate) { context.translate(canvas.width / 2, canvas.height / 2); context.rotate(effect === 'rotate-left' ? -Math.PI / 2 : Math.PI / 2); context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2); }
      else context.drawImage(bitmap, 0, 0);
      if (effect === 'draw') { const annotation = window.prompt('Text to draw on the photo')?.trim(); if (annotation) { context.font = `700 ${Math.max(24, Math.round(canvas.width / 24))}px sans-serif`; context.lineWidth = Math.max(4, Math.round(canvas.width / 300)); context.strokeStyle = '#000'; context.fillStyle = '#fff'; context.textAlign = 'center'; context.strokeText(annotation, canvas.width / 2, canvas.height * .88, canvas.width * .9); context.fillText(annotation, canvas.width / 2, canvas.height * .88, canvas.width * .9); } }
      bitmap.close();
      const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Image encoding failed.')), outputType, effect === 'compress' ? .68 : .94));
      const caption = window.prompt('Caption (optional)')?.trim() || undefined;
      this.uploadSharedFile(new File([blob], `edited-${file.name.replace(/\.[^.]+$/, outputType === 'image/png' ? '.png' : '.jpg')}`, { type: outputType }), undefined, caption);
    } catch { this.toast.show('This image could not be edited in the browser.'); }
  }

  async trimVideo(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement; const file = input.files?.[0]; input.value = ''; if (!file) return;
    const sourceUrl = URL.createObjectURL(file); const video = document.createElement('video'); video.src = sourceUrl; video.playsInline = true;
    try {
      await new Promise<void>((resolve, reject) => { video.onloadedmetadata = () => resolve(); video.onerror = () => reject(new Error('Video metadata is unavailable.')); });
      const start = Number(window.prompt(`Trim start in seconds (duration ${video.duration.toFixed(1)}s)`, '0')); const end = Number(window.prompt('Trim end in seconds', String(Math.min(video.duration, Math.max(1, video.duration)) .toFixed(1))));
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > video.duration + .1) { this.toast.show('Choose a valid start and end within the video duration.'); return; }
      const capture = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
      if (!capture || typeof MediaRecorder === 'undefined') { this.toast.show('Video trimming is unavailable in this browser.'); return; }
      video.currentTime = start; await new Promise<void>(resolve => { video.onseeked = () => resolve(); });
      const stream = capture.call(video); const mimeType = ['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(type => MediaRecorder.isTypeSupported(type)) || '';
      const chunks: Blob[] = []; const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const output = new Promise<Blob>((resolve, reject) => { recorder.ondataavailable = item => { if (item.data.size) chunks.push(item.data); }; recorder.onerror = () => reject(new Error('Video encoding failed.')); recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || 'video/webm' })); });
      recorder.start(250); await video.play();
      await new Promise<void>(resolve => { const timer = window.setInterval(() => { if (video.currentTime >= end || video.ended) { window.clearInterval(timer); video.pause(); resolve(); } }, 50); });
      recorder.stop(); const blob = await output; stream.getTracks().forEach(track => track.stop()); if (!blob.size) throw new Error('The trimmed video is empty.');
      const caption = window.prompt('Video caption (optional)')?.trim() || undefined; this.uploadSharedFile(new File([blob], `trimmed-${file.name.replace(/\.[^.]+$/, '')}.webm`, { type: blob.type }), undefined, caption);
    } catch { this.toast.show('This video could not be trimmed in the browser.'); }
    finally { video.pause(); video.removeAttribute('src'); video.load(); URL.revokeObjectURL(sourceUrl); }
  }

  async toggleVoiceRecording(): Promise<void> {
    if (this.voiceRecorder?.state === 'recording') { this.voiceRecorder.stop(); return; }
    try {
      this.voiceStream = await this.acquireUserMedia({ audio: true }, ['microphone']);
      this.voiceChunks = [];
      this.voiceRecorder = new MediaRecorder(this.voiceStream);
      this.voiceRecorder.ondataavailable = event => { if (event.data.size) this.voiceChunks.push(event.data); };
      this.voiceRecorder.onstop = () => {
        if (this.voiceRecordingLimitTimer) clearTimeout(this.voiceRecordingLimitTimer); this.voiceRecordingLimitTimer = undefined;
        const type = this.voiceRecorder?.mimeType || 'audio/webm';
        const blob = new Blob(this.voiceChunks, { type });
        this.voiceStream?.getTracks().forEach(track => track.stop()); this.voiceStream = undefined; this.recordingVoice.set(false);
        if (blob.size) this.uploadSharedFile(new File([blob], `voice-note-${Date.now()}.webm`, { type }), undefined, undefined, undefined, 'voice');
      };
      this.voiceRecorder.start(); this.recordingVoice.set(true); this.composerToolsOpen.set(false);
      this.voiceRecordingLimitTimer = setTimeout(() => {
        if (this.voiceRecorder?.state === 'recording') { this.voiceRecorder.stop(); this.toast.show('Voice notes are limited to 15 minutes.'); }
      }, CHAT_LIMITS.voiceSeconds * 1000);
    } catch { this.toast.show('Microphone access is required to record a voice note.'); }
  }

  shareLocation(): void {
    const group = this.selectedGroup(); if (!group || !navigator.geolocation) { this.toast.show('Location sharing is unavailable on this device.'); return; }
    navigator.geolocation.getCurrentPosition(position => {
      this.devicePermissions.grant('location');
      const latitude = position.coords.latitude.toFixed(6); const longitude = position.coords.longitude.toFixed(6);
      const url = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;
      void this.sendStructuredMessage(group.groupId, 'location', `${latitude}, ${longitude}`, url);
      this.composerToolsOpen.set(false);
    }, () => this.toast.show('Allow location access to share your position.'), { enableHighAccuracy: true, timeout: 10000 });
  }

  toggleLiveLocation(): void {
    if (this.liveLocationSharing()) { this.stopLiveLocation(); return; }
    const group = this.selectedGroup();
    if (!group || !navigator.geolocation) { this.toast.show('Live location is unavailable on this device.'); return; }
    this.liveLocationGroupId = group.groupId; this.liveLocationMessageId = undefined; this.liveLocationLastUpdate = 0; this.liveLocationCreating = false;
    this.liveLocationWatchId = navigator.geolocation.watchPosition(position => { this.devicePermissions.grant('location'); void this.publishLiveLocation(position); }, () => {
      this.stopLiveLocation(); this.toast.show('Allow location access to share your live position.');
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
    this.liveLocationSharing.set(true); this.composerToolsOpen.set(false);
  }

  stopLiveLocation(): void {
    if (this.liveLocationWatchId != null && navigator.geolocation) navigator.geolocation.clearWatch(this.liveLocationWatchId);
    this.liveLocationWatchId = undefined; this.liveLocationMessageId = undefined; this.liveLocationGroupId = undefined; this.liveLocationCreating = false; this.liveLocationLastUpdate = 0; this.liveLocationSharing.set(false);
  }

  private async publishLiveLocation(position: GeolocationPosition): Promise<void> {
    const groupId = this.liveLocationGroupId; if (!groupId || this.selectedGroup()?.groupId !== groupId) { this.stopLiveLocation(); return; }
    const now = Date.now(); if (this.liveLocationMessageId && now - this.liveLocationLastUpdate < 15000) return;
    const latitude = position.coords.latitude.toFixed(6); const longitude = position.coords.longitude.toFixed(6);
    const body = `Live location · ${latitude}, ${longitude} · updated ${new Date(now).toLocaleTimeString()}`;
    const attachmentUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;
    this.liveLocationLastUpdate = now;
    if (this.liveLocationMessageId) {
      try {
        await this.encryptionPreferenceLoad;
        if (this.endToEndEncryptionEnabled()) {
          const encryptionEpochId = await this.ensureConversationEpoch(groupId);
          const encrypted = await this.chatCrypto.encryptWithEpoch(encryptionEpochId, JSON.stringify({ version: 1, kind: 'structured', body, url: attachmentUrl }));
          const message = await firstValueFrom(this.api.updateWorkspaceChatMessage(this.liveLocationMessageId, 'End-to-end encrypted message', undefined, undefined, { encryptionEpochId, encryptedPayload: encrypted.encryptedPayload, encryptionNonce: encrypted.encryptionNonce, encryptedPayloadVersion: 1 }));
          this.upsertMessage({ ...message, decryptedBody: body, decryptedAttachmentUrl: attachmentUrl });
        } else {
          const message = await firstValueFrom(this.api.updateWorkspaceChatMessage(this.liveLocationMessageId, body, attachmentUrl));
          this.upsertMessage(message);
        }
      } catch { this.stopLiveLocation(); this.toast.show('The live location could not be updated. Start sharing again.'); }
    } else if (!this.liveLocationCreating) {
      this.liveLocationCreating = true;
      try {
        const message = await this.sendStructuredMessage(groupId, 'location', body, attachmentUrl, undefined, { expiresAtUtc: new Date(now + 60 * 60 * 1000).toISOString() });
        this.liveLocationMessageId = message?.id; this.liveLocationCreating = false;
      } catch { this.liveLocationCreating = false; this.stopLiveLocation(); this.toast.show('Unable to start live-location sharing.'); }
    }
  }

  async shareContact(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    let name = '';
    let detail = '';
    if (Capacitor.isNativePlatform()) {
      try {
        let permission = await Contacts.checkPermissions();
        if (permission.contacts === 'prompt' || permission.contacts === 'prompt-with-rationale') permission = await Contacts.requestPermissions();
        if (permission.contacts !== 'granted' && permission.contacts !== 'limited') {
          this.toast.show('Contacts permission is required to choose an address-book contact.');
          return;
        }
        this.devicePermissions.grant('contacts');
        const result = await Contacts.pickContact({ projection: { name: true, phones: true, emails: true, organization: true } });
        const contact = result.contact;
        name = contact.name?.display?.trim()
          || [contact.name?.given, contact.name?.family].filter(Boolean).join(' ').trim()
          || contact.organization?.company?.trim()
          || 'Contact';
        detail = contact.phones?.find(item => item.isPrimary)?.number?.trim()
          || contact.phones?.find(item => item.number?.trim())?.number?.trim()
          || contact.emails?.find(item => item.isPrimary)?.address?.trim()
          || contact.emails?.find(item => item.address?.trim())?.address?.trim()
          || '';
        if (!detail) { this.toast.show('The selected contact has no phone number or email address.'); return; }
      } catch (error) {
        if ((error as { message?: string })?.message?.toLowerCase().includes('cancel')) return;
        this.toast.show('Unable to open contacts. You can enter the contact manually in the web app.');
        return;
      }
    } else {
      name = window.prompt('Contact name')?.trim() || ''; if (!name) return;
      detail = window.prompt('Phone number or email')?.trim() || ''; if (!detail) return;
    }
    await this.sendStructuredMessage(group.groupId, 'contact', `${name}\n${detail}`);
    this.composerToolsOpen.set(false);
  }

  shareCloudDocument(): void {
    const group = this.selectedGroup(); if (!group) return;
    const url = window.prompt('Paste a OneDrive, SharePoint, or Google Drive sharing link')?.trim(); if (!url) return;
    let parsed: URL; try { parsed = new URL(url); } catch { this.toast.show('Enter a valid sharing link.'); return; }
    const host = parsed.hostname.toLowerCase(); const allowed = ['drive.google.com','docs.google.com','1drv.ms','onedrive.live.com','www.onedrive.com'].includes(host) || host.endsWith('.sharepoint.com');
    if (parsed.protocol !== 'https:' || !allowed) { this.toast.show('Use an HTTPS sharing link from OneDrive, SharePoint, or Google Drive.'); return; }
    const title = window.prompt('Document title', decodeURIComponent(parsed.pathname.split('/').filter(Boolean).at(-1) || 'Cloud document'))?.trim(); if (!title) return;
    void this.sendStructuredMessage(group.groupId, 'cloud', title, parsed.toString(), host); this.composerToolsOpen.set(false);
  }

  shareExternalApp(): void {
    const group = this.selectedGroup(); if (!group) return;
    const url = window.prompt('Paste a public HTTPS link from Power BI, CRM, ERP, Jira, or another connected app')?.trim(); if (!url) return;
    let parsed: URL; try { parsed = new URL(url); } catch { this.toast.show('Enter a valid application link.'); return; }
    if (parsed.protocol !== 'https:' || ['localhost','127.0.0.1','::1'].includes(parsed.hostname) || parsed.hostname.endsWith('.local')) { this.toast.show('Use a public HTTPS application link.'); return; }
    const title = window.prompt('Integration card title', parsed.hostname)?.trim(); if (!title) return;
    void this.sendStructuredMessage(group.groupId, 'app', title, parsed.toString(), parsed.hostname); this.composerToolsOpen.set(false);
  }

  integrationHost(value: string): string { try { return new URL(value).hostname.replace(/^www\./, ''); } catch { return 'External link'; } }

  private async sendStructuredMessage(groupId: number, messageType: 'location' | 'contact' | 'cloud' | 'app' | 'business' | 'product' | 'order' | 'payment' | 'call', body: string, url?: string, name?: string, routing: { callType?: 'audio' | 'video'; callStatus?: string; scheduledForUtc?: string; expiresAtUtc?: string } = {}): Promise<WorkspaceChatMessage | undefined> {
    try {
      const protectedFields = await this.protectedStructuredFields(groupId, { kind: 'structured', body, url, name });
      const message = await firstValueFrom(this.api.sendWorkspaceChatMessage({ groupId, body: protectedFields.body, messageType, attachmentUrl: protectedFields.attachmentUrl, attachmentName: protectedFields.attachmentName, encryptionEpochId: protectedFields.encryptionEpochId, encryptedPayload: protectedFields.encryptedPayload, encryptionNonce: protectedFields.encryptionNonce, encryptedPayloadVersion: protectedFields.encryptedPayloadVersion, ...routing }));
      const readable = protectedFields.encrypted ? { ...message, decryptedBody: body, decryptedAttachmentUrl: url, attachmentName: name } : message;
      this.upsertMessage(readable);
      return readable;
    } catch (error: any) {
      this.toast.show(this.chatSendErrorMessage(error) || 'This content could not be saved.');
      return undefined;
    }
  }

  createPoll(): void {
    const groupId = this.selectedGroup()?.groupId; if (!groupId) return;
    if (!this.canCreatePolls()) { this.toast.show('Only group administrators can create polls in this conversation.'); return; }
    this.createPollForGroup(groupId, false);
  }

  createMeetingPoll(): void { const groupId = this.activeCallGroupId(); if (groupId) void this.createPollForGroup(groupId, true); }

  private async createPollForGroup(groupId: number, meetingPoll: boolean): Promise<void> {
    const question = (await this.openCallPrompt({ title: meetingPoll ? 'Create meeting poll' : 'Create poll', message: 'Ask a clear question for participants to answer.', icon: 'poll', inputLabel: 'Question', placeholder: 'What should the team prioritize?' }))?.trim(); if (!question) return;
    const value = (await this.openCallPrompt({ title: 'Poll options', message: 'Provide at least two answer choices.', icon: 'format_list_bulleted', inputLabel: 'Options separated by commas', placeholder: 'Option one, Option two' }))?.trim(); if (!value) return;
    const options = value.split(',').map(option => option.trim()).filter(Boolean);
    if (options.length < 2) { await this.showCallMessage('More options required', 'Enter at least two poll options.', 'error'); return; }
    const allowsMultiple = await this.openCallConfirm('Multiple selections?', 'Allow participants to choose more than one option?', 'Allow multiple', 'checklist');
    try {
      const encryptedEnvelopes = await this.protectedEnvelopePayload(groupId, { kind: 'poll', question, options });
      const requestQuestion = encryptedEnvelopes?.length ? 'Encrypted poll' : question;
      const requestOptions = encryptedEnvelopes?.length ? options.map((_, index) => `Option ${index + 1}`) : options;
      const message = await firstValueFrom(this.api.createWorkspaceChatPoll(groupId, requestQuestion, requestOptions, allowsMultiple, encryptedEnvelopes));
      const readable = encryptedEnvelopes?.length && message.poll ? { ...message, decryptedBody: question, poll: { ...message.poll, question, options: message.poll.options.map((option, index) => ({ ...option, text: options[index] || option.text })) } } : message;
      if (readable.groupId === this.selectedGroup()?.groupId) this.upsertMessage(readable);
      if (meetingPoll || readable.groupId === this.activeCallGroupId()) this.meetingPollMessages.update(items => [...items.filter(item => item.id !== readable.id), readable]);
    } catch (error: any) { await this.showCallMessage('Poll not created', this.chatSendErrorMessage(error) || 'The poll could not be saved.', 'error'); }
    this.composerToolsOpen.set(false);
  }

  async createApproval(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    const request = window.prompt('What needs approval?')?.trim(); if (!request) return;
    const question = `Approval: ${request}`; const options = ['Approve', 'Request changes', 'Reject'];
    try {
      const encryptedEnvelopes = await this.protectedEnvelopePayload(group.groupId, { kind: 'poll', question, options });
      const requestQuestion = encryptedEnvelopes?.length ? 'Encrypted poll' : question;
      const requestOptions = encryptedEnvelopes?.length ? options.map((_, index) => `Option ${index + 1}`) : options;
      const message = await firstValueFrom(this.api.createWorkspaceChatPoll(group.groupId, requestQuestion, requestOptions, false, encryptedEnvelopes));
      this.upsertMessage(encryptedEnvelopes?.length && message.poll ? { ...message, decryptedBody: question, poll: { ...message.poll, question, options: message.poll.options.map((option, index) => ({ ...option, text: options[index] || option.text })) } } : message);
    } catch (error: any) { this.toast.show(this.chatSendErrorMessage(error) || 'The approval could not be saved.'); }
    this.composerToolsOpen.set(false);
  }

  chooseQuickReply(): void {
    const defaults = ['Thanks for the update.', 'I will review this and follow up.', 'Approved — please proceed.', 'Could you share more details?', 'Let’s discuss this in a meeting.'];
    let saved: string[] = []; try { saved = JSON.parse(applicationStorage.getItem('workspace-chat-quick-replies') || '[]'); } catch { saved = []; }
    const replies = [...new Set([...saved.filter(item => typeof item === 'string'), ...defaults])].slice(0, 20);
    const choice = window.prompt(`Quick replies:\n${replies.map((reply, index) => `${index + 1}. ${reply}`).join('\n')}\n\nEnter a number, or type a new reply to save it.`)?.trim(); if (!choice) return;
    const index = Number(choice) - 1; const reply = Number.isInteger(index) && replies[index] ? replies[index] : choice; this.draft = reply;
    if (!replies.includes(reply)) { try { applicationStorage.setItem('workspace-chat-quick-replies', JSON.stringify([reply, ...saved].slice(0, 15))); } catch { /* Optional persistence. */ } }
    this.composerToolsOpen.set(false);
  }

  votePoll(optionId: number): void {
    this.api.voteWorkspaceChatPoll(optionId).subscribe({ next: message => { if (message.groupId === this.selectedGroup()?.groupId) this.upsertMessage(message); if (message.groupId === this.activeCallGroupId()) this.meetingPollMessages.update(items => [...items.filter(item => item.id !== message.id), message]); } });
  }

  async createTask(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    const title = window.prompt('Task title')?.trim(); if (!title) return;
    const description = window.prompt('Task description (optional)')?.trim() || undefined;
    const due = window.prompt('Due date and time (optional, for example 2026-08-03 15:00)')?.trim();
    const parsedDue = due ? new Date(due) : undefined;
    if (parsedDue && Number.isNaN(parsedDue.getTime())) { this.toast.show('Enter a valid due date and time.'); return; }
    try {
      const encryptedEnvelopes = await this.protectedEnvelopePayload(group.groupId, { kind: 'task', title, description });
      const message = await firstValueFrom(this.api.createWorkspaceChatTask(group.groupId, encryptedEnvelopes?.length ? 'Encrypted task' : title, encryptedEnvelopes?.length ? undefined : description, parsedDue?.toISOString(), encryptedEnvelopes));
      this.upsertMessage(encryptedEnvelopes?.length && message.task ? { ...message, decryptedBody: title, task: { ...message.task, title, description } } : message);
    } catch (error: any) { this.toast.show(this.chatSendErrorMessage(error) || 'The task could not be saved.'); }
    this.composerToolsOpen.set(false);
  }

  toggleTask(taskId: number): void {
    this.api.toggleWorkspaceChatTask(taskId).subscribe({ next: message => this.upsertMessage(message) });
  }

  prepareMedia(message: WorkspaceChatMessage): void {
    if (!message.attachmentUrl || this.mediaUrls()[message.id] || this.loadingMediaIds.has(message.id)) return;
    this.loadingMediaIds.add(message.id);
    this.api.downloadWorkspaceChatFile(message.attachmentUrl).subscribe({ next: async encryptedBlob => {
      try {
        if (this.selectedGroup()?.groupId !== message.groupId) return;
        const blob = message.isEndToEndEncrypted ? (await this.chatCrypto.decryptFile(encryptedBlob, message.encryptedEnvelopes || [])).blob : encryptedBlob;
        const previous = this.mediaUrls()[message.id]; if (previous) URL.revokeObjectURL(previous);
        this.mediaUrls.update(items => ({ ...items, [message.id]: URL.createObjectURL(blob) }));
      } finally { this.loadingMediaIds.delete(message.id); }
    }, error: () => this.loadingMediaIds.delete(message.id) });
  }

  private preloadInlineMedia(messages: WorkspaceChatMessage[]): void {
    messages.slice(-12).forEach(message => {
      const inlineType = message.messageType === 'image' || message.messageType === 'audio' || message.messageType === 'voice' || message.messageType === 'video';
      if (inlineType && message.attachmentUrl && (message.attachmentSizeBytes || 0) <= 25 * 1024 * 1024) this.prepareMedia(message);
    });
  }

  mediaProgress(messageId: number): number {
    return this.mediaPlaybackProgress()[messageId] ?? 0;
  }

  toggleMediaPlayback(messageId: number, media: HTMLMediaElement): void {
    if (!media.paused) { media.pause(); return; }
    const currentId = this.playingMediaId();
    if (currentId !== null && currentId !== messageId) {
      document.querySelector<HTMLMediaElement>(`[data-message-id="${currentId}"] audio, [data-message-id="${currentId}"] video`)?.pause();
    }
    void media.play().catch(() => this.playingMediaId.set(null));
  }

  updateMediaProgress(messageId: number, media: HTMLMediaElement): void {
    const progress = Number.isFinite(media.duration) && media.duration > 0 ? Math.min(1, media.currentTime / media.duration) : 0;
    this.mediaPlaybackProgress.update(items => ({ ...items, [messageId]: progress }));
  }

  mediaPaused(messageId: number): void {
    if (this.playingMediaId() === messageId) this.playingMediaId.set(null);
  }

  mediaEnded(messageId: number): void {
    this.mediaPaused(messageId);
    this.mediaPlaybackProgress.update(items => ({ ...items, [messageId]: 0 }));
  }

  formatMediaDuration(seconds?: number): string {
    const totalSeconds = Number.isFinite(seconds) && Number(seconds) > 0 ? Math.round(Number(seconds)) : 0;
    return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
  }

  private clearLoadedMessageMedia(): void {
    Object.values(this.mediaUrls()).forEach(url => URL.revokeObjectURL(url));
    this.mediaUrls.set({});
    this.closeAttachmentPreview();
  }

  previewAttachment(message: WorkspaceChatMessage): void {
    if (!message.attachmentUrl) return;
    this.api.downloadWorkspaceChatFile(message.attachmentUrl).subscribe({ next: async encryptedBlob => {
      this.closeAttachmentPreview();
      const decrypted = message.isEndToEndEncrypted ? await this.chatCrypto.decryptFile(encryptedBlob, message.encryptedEnvelopes || []) : { blob: encryptedBlob, name: message.attachmentName || 'attachment' }; const blob = decrypted.blob;
      const url = URL.createObjectURL(blob); const name = (message.attachmentName || '').toLowerCase();
      const kind: AttachmentPreview['kind'] = blob.type.startsWith('image/') ? 'image' : blob.type.startsWith('video/') ? 'video' : blob.type.startsWith('audio/') ? 'audio' : blob.type === 'application/pdf' || name.endsWith('.pdf') ? 'pdf' : blob.type.startsWith('text/') || /\.(txt|csv|json|md)$/.test(name) ? 'text' : 'other';
      const preview: AttachmentPreview = { message, url, kind, safeUrl: kind === 'pdf' ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : undefined };
      this.attachmentPreview.set(preview);
      if (kind === 'text') void blob.text().then(text => { if (this.attachmentPreview()?.url === url) this.attachmentPreview.set({ ...preview, text: text.slice(0, 500000) }); });
    }, error: () => this.toast.show('Unable to load this attachment securely.') });
    this.selectedMessageId.set(null);
  }

  openVideoPreview(message: WorkspaceChatMessage): void {
    const loadedUrl = this.mediaUrls()[message.id];
    if (!loadedUrl) { this.previewAttachment(message); return; }
    this.closeAttachmentPreview();
    this.attachmentPreview.set({ message, url: loadedUrl, kind: 'video', ownsUrl: false });
    this.selectedMessageId.set(null);
    setTimeout(() => document.querySelector<HTMLButtonElement>('.video-lightbox-close')?.focus());
  }

  closeAttachmentPreview(): void {
    const preview = this.attachmentPreview(); if (preview?.url && preview.ownsUrl !== false) URL.revokeObjectURL(preview.url); this.attachmentPreview.set(null);
  }

  uploadNewVersion(message: WorkspaceChatMessage): void {
    const input = document.createElement('input'); input.type = 'file';
    input.onchange = () => { const file = input.files?.[0]; if (file) { const caption = message.decryptedBody || message.body; this.uploadSharedFile(file, undefined, caption !== message.attachmentName ? caption : undefined, message.id, message.messageType === 'gif' || message.messageType === 'sticker' || message.messageType === 'emoji' || message.messageType === 'voice' ? message.messageType : undefined); } };
    input.click(); this.selectedMessageId.set(null);
  }

  showVersionHistory(message: WorkspaceChatMessage): void {
    this.api.getWorkspaceChatFileVersions(message.id).subscribe({ next: versions => {
      this.toast.show(`Version history — ${message.attachmentName || message.body}\n\n${versions.map(version => `v${version.fileVersion || 1} · ${version.senderName} · ${new Date(version.sentAtUtc).toLocaleString()}`).join('\n')}`);
    }, error: () => this.toast.show('Unable to load version history.') });
    this.selectedMessageId.set(null);
  }

  downloadAttachment(message: WorkspaceChatMessage): void {
    if (!message.attachmentUrl) return;
    this.api.downloadWorkspaceChatFile(message.attachmentUrl).subscribe({ next: async encryptedBlob => {
      const decrypted = message.isEndToEndEncrypted ? await this.chatCrypto.decryptFile(encryptedBlob, message.encryptedEnvelopes || []) : { blob: encryptedBlob, name: message.attachmentName || 'attachment' }; const blob = decrypted.blob;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = decrypted.name;
      anchor.click();
      URL.revokeObjectURL(url);
    } });
  }

  insertDraft(value: string): void {
    const editor = this.composerEditor();
    if (!editor) { this.draft = `${this.draft}${value}`; return; }
    editor.focus();
    if (!document.execCommand('insertText', false, value)) {
      const selection = window.getSelection();
      const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
      if (range && editor.contains(range.commonAncestorContainer)) {
        range.deleteContents();
        const text = document.createTextNode(value);
        range.insertNode(text);
        range.setStartAfter(text); range.collapse(true);
        selection?.removeAllRanges(); selection?.addRange(range);
      } else editor.append(value);
    }
    this.syncDraftFromComposer();
    this.syncToolbarState();
  }

  async openEmojiPicker(): Promise<void> {
    if (this.emojiDialog?.isConnected) { this.emojiDialog.showModal(); return; }
    try {
      const { default: Picker } = await import('emoji-picker-element/picker');
      const dialog = document.createElement('dialog'); dialog.className = 'workspace-emoji-dialog'; dialog.setAttribute('aria-label', 'Choose an emoji');
      const close = document.createElement('button'); close.type = 'button'; close.className = 'workspace-emoji-close'; close.textContent = '×'; close.setAttribute('aria-label', 'Close emoji picker');
      const picker = new Picker();
      picker.addEventListener('emoji-click', ((event: CustomEvent<{ unicode?: string }>) => { if (event.detail.unicode) this.insertDraft(event.detail.unicode); }) as EventListener);
      close.addEventListener('click', () => dialog.close()); dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); }); dialog.addEventListener('close', () => { dialog.remove(); if (this.emojiDialog === dialog) this.emojiDialog = undefined; }, { once: true });
      dialog.append(close, picker); document.body.appendChild(dialog); this.emojiDialog = dialog; dialog.showModal();
    } catch {
      const emoji = window.prompt('Paste or enter an emoji')?.trim(); if (emoji) this.insertDraft(emoji);
    }
  }

  mentionMember(): void {
    this.composerToolsOpen.set(false);
    this.composerFormatOpen.set(false);
    this.mediaPickerOpen.set(false);
    this.mentionSearch = '';
    this.mentionPickerOpen.update(open => !open);
    this.mentionActiveIndex.set(0);
    if (this.mentionPickerOpen() && !this.groupMembers().length) {
      const group = this.selectedGroup();
      if (group) this.loadGroupMembers(group);
    }
    if (this.mentionPickerOpen()) setTimeout(() => document.querySelector<HTMLInputElement>('input[name="mention-search"]')?.focus(), 0);
  }

  openMentionPickerFromMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.composerToolsOpen.set(false);
    this.composerFormatOpen.set(false);
    this.mediaPickerOpen.set(false);
    this.mentionSearch = '';
    this.mentionActiveIndex.set(0);
    this.mentionPickerOpen.set(true);
    const group = this.selectedGroup();
    if (group) this.loadGroupMembers(group);
    setTimeout(() => document.querySelector<HTMLInputElement>('input[name="mention-search"]')?.focus(), 0);
  }

  openFilePickerFromMenu(input: HTMLInputElement): void {
    this.composerToolsOpen.set(false);
    input.click();
  }

  shareContactFromMenu(): void {
    this.composerToolsOpen.set(false);
    void this.shareContact();
  }

  createPollFromMenu(): void {
    this.composerToolsOpen.set(false);
    this.createPoll();
  }

  shareLocationFromMenu(): void {
    this.composerToolsOpen.set(false);
    this.shareLocation();
  }

  openScheduledCallFromMenu(): void {
    this.composerToolsOpen.set(false);
    this.composerFormatOpen.set(false);
    this.mediaPickerOpen.set(false);
    this.mentionPickerOpen.set(false);
    if (!this.isSelfChat()) this.openScheduledCallDialog();
  }

  sendCallLinkFromMenu(): void {
    this.composerToolsOpen.set(false);
    this.composerFormatOpen.set(false);
    this.mediaPickerOpen.set(false);
    this.mentionPickerOpen.set(false);
    if (!this.isSelfChat()) void this.sendCallLink();
  }

  mentionCandidates(): EmployeeItem[] {
    const query = this.mentionSearch.trim().toLowerCase();
    return this.groupMembers()
      .filter(member => !query || `${this.employeeName(member)} ${member.primaryEmail}`.toLowerCase().includes(query));
  }

  resetMentionSelection(): void { this.mentionActiveIndex.set(0); }

  handleMentionPickerKeydown(event: KeyboardEvent): void {
    const candidates = this.mentionCandidates();
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!candidates.length) return;
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      this.mentionActiveIndex.set((this.mentionActiveIndex() + direction + candidates.length) % candidates.length);
      return;
    }
    if (event.key === 'Enter' && candidates[this.mentionActiveIndex()]) {
      event.preventDefault();
      this.selectMention(candidates[this.mentionActiveIndex()]);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.mentionPickerOpen.set(false);
      this.composerEditor()?.focus();
    }
  }

  selectMention(member: EmployeeItem): void {
    const username = this.employeeName(member).replace(/\s+/g, '');
    this.insertDraft(`@${username} `);
    this.mentionPickerOpen.set(false);
    this.mentionSearch = '';
    this.mentionActiveIndex.set(0);
  }

  toggleBold(): void {
    this.applyTextFormat('bold');
  }

  insertFormatted(style: Exclude<ComposerTextFormat, 'bold'>): void {
    this.applyTextFormat(style);
  }

  isTextFormatActive(style: ComposerTextFormat): boolean {
    return this.activeTextFormats().has(style);
  }

  private applyTextFormat(style: ComposerTextFormat): void {
    const editor = this.composerEditor();
    if (!editor) return;
    editor.focus();
    const command: Record<ComposerTextFormat, string> = { bold: 'bold', italic: 'italic', underline: 'underline', strike: 'strikeThrough', monospace: 'formatBlock' };
    document.execCommand(command[style], false, style === 'monospace' ? 'pre' : undefined);
    this.syncDraftFromComposer();
    this.syncToolbarState();
  }

  syncDraftFromComposer(event?: Event): void {
    const editor = event?.currentTarget instanceof HTMLDivElement ? event.currentTarget : this.composerEditor();
    if (!editor) return;
    const serialized = this.serializeComposerNode(editor).replace(/\n+$/, '');
    const limited = this.truncateMessage(serialized);
    this.draft = limited;
    if (this.composerSendError()) this.composerSendError.set('');
    if (limited !== serialized) {
      editor.innerHTML = this.formatMessage(this.draft);
      this.setComposerCursor(this.draft.length);
    }
    const mentionQuery = this.activeMentionQuery(this.draft);
    if (mentionQuery !== null) {
      this.mentionSearch = mentionQuery;
      this.mentionActiveIndex.set(0);
      this.mentionPickerOpen.set(true);
    } else if (this.mentionPickerOpen()) {
      this.mentionPickerOpen.set(false);
    }
    this.notifyTyping();
    this.saveCurrentDraft();
  }

  private activeMentionQuery(value: string): string | null {
    const match = value.match(/(?:^|\s)@([^\s@]*)$/);
    return match ? match[1] : null;
  }

  syncToolbarState(): void {
    const active = new Set<ComposerTextFormat>();
    if (document.queryCommandState('bold')) active.add('bold');
    if (document.queryCommandState('italic')) active.add('italic');
    if (document.queryCommandState('strikeThrough')) active.add('strike');
    this.activeTextFormats.set(active);
  }

  focusComposer(): void { setTimeout(() => this.composerEditor()?.focus()); }

  private composerEditor(): HTMLDivElement | null {
    return document.querySelector<HTMLDivElement>('[data-composer-editor]');
  }

  private serializeComposerNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || '';
    if (!(node instanceof HTMLElement)) return '';
    const content = Array.from(node.childNodes).map(child => this.serializeComposerNode(child)).join('');
    const tag = node.tagName;
    if (tag === 'BR') return '\n';
    if (tag === 'B' || tag === 'STRONG') return `**${content}**`;
    if (tag === 'I' || tag === 'EM') return `_${content}_`;
    if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') return `~~${content}~~`;
    if (tag === 'U') return `++${content}++`;
    if (tag === 'CODE' || tag === 'PRE') return `\`${content}\``;
    return tag === 'DIV' || tag === 'P' ? `${content}\n` : content;
  }

  private clearComposer(): void {
    this.draft = '';
    const editor = this.composerEditor();
    if (editor) editor.innerHTML = '';
    this.activeTextFormats.set(new Set());
    this.saveCurrentDraft();
  }

  private restoreComposer(body: string): void {
    this.draft = body;
    const editor = this.composerEditor();
    if (editor) editor.innerHTML = this.formatMessage(body);
    this.activeTextFormats.set(new Set());
    this.saveCurrentDraft();
  }

  private loadConversationDrafts(): void {
    try {
      const value = JSON.parse(applicationStorage.getItem('workspace-chat-conversation-drafts-v1') || '{}') as Record<string, ConversationDraft>;
      const drafts: Record<number, ConversationDraft> = {};
      Object.entries(value || {}).forEach(([key, draft]) => {
        const groupId = Number(key);
        if (Number.isInteger(groupId) && groupId > 0 && draft && typeof draft.body === 'string') drafts[groupId] = { body: draft.body, replyToMessageId: Number(draft.replyToMessageId) || undefined, cursorPosition: Math.max(0, Number(draft.cursorPosition) || 0), attachmentIds: Array.isArray(draft.attachmentIds) ? draft.attachmentIds.filter(id => typeof id === 'string') : [], updatedAtUtc: draft.updatedAtUtc || new Date().toISOString() };
      });
      this.conversationDrafts.set(drafts);
    } catch { this.conversationDrafts.set({}); }
  }

  private saveCurrentDraft(): void {
    const groupId = this.selectedGroup()?.groupId; if (!groupId) return;
    const current = this.conversationDrafts()[groupId];
    const draft: ConversationDraft = { body: this.draft, replyToMessageId: this.replyingTo()?.id, cursorPosition: this.composerCursorPosition(), attachmentIds: current?.attachmentIds || [], updatedAtUtc: new Date().toISOString() };
    const next = { ...this.conversationDrafts() };
    if (!draft.body.trim() && !draft.replyToMessageId && !draft.attachmentIds.length) delete next[groupId]; else next[groupId] = draft;
    this.conversationDrafts.set(next);
    try { applicationStorage.setItem('workspace-chat-conversation-drafts-v1', JSON.stringify(next)); } catch { /* Draft autosave is best effort in restricted browsers. */ }
  }

  private restoreConversationDraft(groupId: number): void {
    const saved = this.conversationDrafts()[groupId];
    this.draft = saved?.body || '';
    setTimeout(() => {
      const editor = this.composerEditor(); if (!editor) return;
      editor.innerHTML = this.draft ? this.formatMessage(this.draft) : '';
      this.setComposerCursor(saved?.cursorPosition ?? this.draft.length);
    });
    if (saved?.replyToMessageId) this.api.getWorkspaceChatMessage(saved.replyToMessageId).subscribe({ next: message => { if (this.selectedGroup()?.groupId === groupId) this.replyingTo.set(message); } });
  }

  private composerCursorPosition(): number {
    const editor = this.composerEditor(); const selection = window.getSelection();
    if (!editor || !selection?.rangeCount || !editor.contains(selection.anchorNode)) return this.draft.length;
    const range = selection.getRangeAt(0).cloneRange(); range.selectNodeContents(editor); range.setEnd(selection.anchorNode!, selection.anchorOffset); return range.toString().length;
  }

  private setComposerCursor(position: number): void {
    const editor = this.composerEditor(); if (!editor) return;
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT); let remaining = Math.max(0, position); let node: Node | null = walker.nextNode();
    while (node) { const length = node.textContent?.length || 0; if (remaining <= length) { const range = document.createRange(); range.setStart(node, remaining); range.collapse(true); const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range); return; } remaining -= length; node = walker.nextNode(); }
    const range = document.createRange(); range.selectNodeContents(editor); range.collapse(false); const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range);
  }

  formatMessage(body: string): string {
    const escaped = this.escapeHtml(body);
    return escaped
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/\+\+(.+?)\+\+/g, '<u>$1</u>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/_(.+?)_/g, '<em>$1</em>')
      .replace(/(^|\s)(@[\w.-]+)/g, '$1<span class="mention">$2</span>')
      .replace(/(^|\s)(#[\w-]+)/g, '$1<button type="button" class="hashtag" title="Search $2">$2</button>')
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/\n/g, '<br>');
  }

  linkPreview(body: string): { url: string; host: string; title: string } | null {
    const match = body.match(/https?:\/\/[^\s<>()]+/i); if (!match) return null;
    try { const url = new URL(match[0]); if (url.protocol !== 'https:' && url.protocol !== 'http:') return null; const path = decodeURIComponent(url.pathname).replace(/[-_/]+/g, ' ').trim(); return { url: url.toString(), host: url.hostname.replace(/^www\./, ''), title: path || url.hostname }; }
    catch { return null; }
  }

  notifyTyping(): void {
    const groupId = this.selectedGroup()?.groupId;
    if (!groupId) return;
    void this.realtime.sendTyping(groupId, true);
    if (this.typingTimer) clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => void this.realtime.sendTyping(groupId, false), 1200);
  }

  handleComposerKeydown(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.isComposing) return;
    const candidates = this.mentionCandidates();
    if (this.mentionPickerOpen()) {
      if (keyboardEvent.key === 'ArrowDown' || keyboardEvent.key === 'ArrowUp') {
        keyboardEvent.preventDefault();
        if (candidates.length) {
          const direction = keyboardEvent.key === 'ArrowDown' ? 1 : -1;
          this.mentionActiveIndex.set((this.mentionActiveIndex() + direction + candidates.length) % candidates.length);
        }
        return;
      }
      if ((keyboardEvent.key === 'Enter' || keyboardEvent.key === 'Tab') && candidates[this.mentionActiveIndex()]) {
        keyboardEvent.preventDefault();
        this.selectMention(candidates[this.mentionActiveIndex()]);
        return;
      }
      if (keyboardEvent.key === 'Escape') { keyboardEvent.preventDefault(); this.mentionPickerOpen.set(false); return; }
    }
    if (keyboardEvent.key !== 'Enter' || keyboardEvent.shiftKey) return;
    keyboardEvent.preventDefault();
    this.send();
  }

  handleComposerPaste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text/plain');
    if (text === undefined) return;
    event.preventDefault();
    this.insertDraft(text.replace(/\r\n?/g, '\n'));
  }

  scheduleDraftMessage(): void {
    const group = this.selectedGroup(); const body = this.draft.trim();
    if (!group || !body) { this.toast.show('Type the message before scheduling it.'); return; }
    if (!this.validateTextMessage(body)) return;
    const value = window.prompt('Send date and time (for example 2026-08-03 15:00)')?.trim(); if (!value) return;
    const scheduled = new Date(value);
    if (Number.isNaN(scheduled.getTime()) || scheduled <= new Date()) { this.toast.show('Choose a valid future date and time.'); return; }
    this.clearComposer(); this.composerToolsOpen.set(false);
    const reply = this.replyingTo(); this.replyingTo.set(null); this.saveCurrentDraft();
    void this.dispatchTextMessage(group, body, reply?.id, () => { this.restoreComposer(body); this.replyingTo.set(reply || null); this.saveCurrentDraft(); }, { scheduledForUtc: scheduled.toISOString() });
  }

  sendSilentMessage(): void {
    const group = this.selectedGroup(); const body = this.draft.trim();
    if (!group || !body) { this.toast.show('Type the message before sending it silently.'); return; }
    if (!this.validateTextMessage(body)) return;
    this.clearComposer(); this.composerToolsOpen.set(false);
    const reply = this.replyingTo(); this.replyingTo.set(null); this.saveCurrentDraft();
    void this.dispatchTextMessage(group, body, reply?.id, () => { this.restoreComposer(body); this.replyingTo.set(reply || null); this.saveCurrentDraft(); }, { isSilent: true });
  }

  send(): void { void this.sendCurrentDraft(); }

  appendInCallEmoji(): void { this.inCallDraft = `${this.inCallDraft} 🙂`; }

  async sendInCallMessage(): Promise<void> {
    const groupId = this.activeCallGroupId(); const body = this.inCallDraft.trim();
    if (!groupId || !body) return;
    this.inCallDraft = '';
    try {
      await this.encryptionPreferenceLoad;
      const protectedFields = await this.protectedTextFields(groupId, body, this.endToEndEncryptionEnabled());
      await this.realtime.sendInCallMessage(groupId, protectedFields);
    }
    catch (error: any) { this.inCallDraft = body; this.callNotice.set(this.chatSendErrorMessage(error) || 'Unable to send the in-call message.'); }
  }

  private async receiveInCallMessage(message: WorkspaceInCallMessage): Promise<void> {
    if (message.groupId !== this.activeCallGroupId() || !message.body) return;
    let body = message.body;
    if (message.encryptionEpochId && message.encryptedPayload && message.encryptionNonce) {
      body = await this.chatCrypto.decryptWithEpoch(message.encryptionEpochId, message.encryptedPayload, message.encryptionNonce) || '';
      if (!body) {
        try {
          const epoch = await firstValueFrom(this.api.getWorkspaceChatEncryptionEpoch(message.encryptionEpochId));
          await this.installConversationEpoch(epoch.id, epoch.envelopes);
          body = await this.chatCrypto.decryptWithEpoch(message.encryptionEpochId, message.encryptedPayload, message.encryptionNonce) || '';
        } catch { body = ''; }
      }
      if (!body) body = 'Encrypted message unavailable on this device.';
    }
    this.inCallMessages.update(items => [...items, { ...message, body, isMine: message.senderUserId === this.auth.currentUserId() }].slice(-200));
  }

  private async sendCurrentDraft(): Promise<void> {
    if (this.sendingMessage()) return;
    const group = this.selectedGroup(); const body = this.draft;
    if (!group || !body.trim()) return;
    if (!this.validateTextMessage(body)) return;
    const reply = this.replyingTo(); const replyToMessageId = reply?.id;
    this.sendingMessage.set(true);
    this.composerSendError.set('');
    if (this.typingTimer) clearTimeout(this.typingTimer);
    void this.realtime.sendTyping(group.groupId, false);
    try {
      const sent = await this.dispatchTextMessage(group, body, replyToMessageId, () => undefined, {}, true);
      if (sent && this.selectedGroup()?.groupId === group.groupId && this.draft === body) {
        this.clearComposer();
        if (this.replyingTo()?.id === reply?.id) this.replyingTo.set(null);
        this.saveCurrentDraft();
      }
    } finally {
      this.sendingMessage.set(false);
    }
  }

  retryComposerSend(): void { if (!this.sendingMessage()) void this.sendCurrentDraft(); }

  private async dispatchTextMessage(group: GroupItem, body: string, replyToMessageId: number | undefined, restore: () => void, options: { scheduledForUtc?: string; isSilent?: boolean } = {}, inlineError = false): Promise<boolean> {
    const clientMessageId = crypto.randomUUID();
    await this.encryptionPreferenceLoad;
    const encryptEndToEnd = this.endToEndEncryptionEnabled();
    if (!navigator.onLine) { this.queueOfflineMessage({ clientMessageId, groupId: group.groupId, body, replyToMessageId, queuedAtUtc: new Date().toISOString(), encryptEndToEnd }); return true; }
    try {
      const protectedFields = await this.protectedTextFields(group.groupId, body, encryptEndToEnd);
      const message = await firstValueFrom(this.api.sendWorkspaceChatMessage({ groupId: group.groupId, ...protectedFields, messageType: 'text', plaintextLength: this.messageCharacterCount(body), emojiOnly: this.isEmojiOnlyMessage(body), mentionsEveryone: this.mentionsEveryone(body), replyToMessageId, clientMessageId, ...options }));
      this.upsertMessage(encryptEndToEnd ? { ...message, decryptedBody: body } : message);
      return true;
    } catch (error: any) {
      restore();
      const message = this.chatSendErrorMessage(error);
      if (inlineError) this.composerSendError.set(message); else this.toast.show(message);
      return false;
    }
  }

  private validateTextMessage(body: string): boolean {
    const maximum = this.messageLimit(body);
    if (this.messageCharacterCount(body) > maximum) {
      this.toast.show(`${maximum === CHAT_LIMITS.emojiCharacters ? 'Emoji-only messages' : 'Messages'} can contain up to ${maximum.toLocaleString()} characters.`);
      return false;
    }
    const group = this.selectedGroup();
    if (group?.privacy !== 'direct' && !group?.canManageMembers && this.mentionsEveryone(body) && this.chatPermissions().mentionEveryone !== 'all-members') {
      this.toast.show('Only group administrators can mention everyone in this chat.');
      return false;
    }
    return true;
  }

  messageCharacterCount(value = this.draft): number { return this.messageSegments(value).length; }
  activeMessageLimit(): number { return this.messageLimit(this.draft); }

  private messageLimit(value: string): number { return this.isEmojiOnlyMessage(value) ? CHAT_LIMITS.emojiCharacters : CHAT_LIMITS.textCharacters; }
  private truncateMessage(value: string): string { const segments = this.messageSegments(value); return segments.slice(0, this.messageLimit(value)).join(''); }
  private messageSegments(value: string): string[] {
    return workspaceChatGraphemes(value);
  }
  private isEmojiOnlyMessage(value: string): boolean {
    const compact = value.replace(/\s/g, '');
    return compact.length > 0 && /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\uFE0F|\u200D)+$/u.test(compact);
  }
  private mentionsEveryone(value: string): boolean { return /(?:^|\s)@(all|everyone)\b/i.test(value); }

  private chatSendErrorMessage(error: any): string {
    const payload = error?.error;
    if (typeof payload === 'string' && payload.trim()) return payload.trim();
    if (typeof payload?.detail === 'string' && payload.detail.trim()) return payload.detail.trim();
    if (payload?.errors && typeof payload.errors === 'object') {
      const validationMessage = Object.values(payload.errors).flat().find(value => typeof value === 'string' && value.trim());
      if (typeof validationMessage === 'string') return validationMessage;
    }
    if (typeof payload?.title === 'string' && payload.title.trim() && payload.title !== 'One or more validation errors occurred.') return payload.title.trim();
    if (Number(error?.status) === 0) return 'The message could not reach the chat service. Check your connection and retry.';
    if (typeof error?.message === 'string' && error.message.trim() && !/^Http failure response/i.test(error.message)) return error.message.trim();
    return 'The message could not be sent. Review it and try again.';
  }

  async flushOfflineOutbox(): Promise<void> {
    if (!navigator.onLine || this.flushingOfflineOutbox) return;
    this.flushingOfflineOutbox = true;
    try {
      while (navigator.onLine) {
        const queued = this.readOfflineOutbox(); const message = queued[0]; if (!message) break;
        try {
          const protectedFields = await this.protectedTextFields(message.groupId, message.body, message.encryptEndToEnd === true);
          const sent = await firstValueFrom(this.api.sendWorkspaceChatMessage({ groupId: message.groupId, ...protectedFields, plaintextLength: this.messageCharacterCount(message.body), emojiOnly: this.isEmojiOnlyMessage(message.body), mentionsEveryone: this.mentionsEveryone(message.body), replyToMessageId: message.replyToMessageId, clientMessageId: message.clientMessageId }));
          this.writeOfflineOutbox(queued.slice(1)); if (sent.groupId === this.selectedGroup()?.groupId) this.upsertMessage(message.encryptEndToEnd ? { ...sent, decryptedBody: message.body } : sent);
        } catch { break; }
      }
    } finally {
      this.flushingOfflineOutbox = false; this.refreshOfflineCount();
      this.offlineAttachments().filter(item => item.status === 'queued' || item.status === 'failed').forEach(item => this.startOfflineAttachmentUpload(item));
    }
  }

  private queueOfflineMessage(message: OfflineChatMessage): void {
    const queued = this.readOfflineOutbox(); if (!queued.some(item => item.clientMessageId === message.clientMessageId)) queued.push(message);
    this.writeOfflineOutbox(queued);
  }

  private loadOfflineOutbox(): void { this.networkOnline.set(navigator.onLine); this.refreshOfflineCount(); void this.loadOfflineAttachments(); }

  private readOfflineOutbox(): OfflineChatMessage[] {
    try {
      const parsed = JSON.parse(applicationStorage.getItem('workspace-chat-offline-outbox') || '[]');
      return Array.isArray(parsed) ? parsed.filter(item => typeof item?.clientMessageId === 'string' && Number.isInteger(item?.groupId) && typeof item?.body === 'string') : [];
    } catch { return []; }
  }

  private writeOfflineOutbox(messages: OfflineChatMessage[]): void {
    const retained = messages.slice(-100);
    try { applicationStorage.setItem('workspace-chat-offline-outbox', JSON.stringify(retained)); } catch { this.toast.show('This browser could not save the offline message. Copy it before leaving this page.'); }
    this.refreshOfflineCount();
  }

  private refreshOfflineCount(): void { this.offlineQueuedCount.set(this.readOfflineOutbox().length + this.offlineAttachments().length); }

  private openOfflineAttachmentDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('workspace-chat-offline-v1', 1);
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('attachments')) request.result.createObjectStore('attachments', { keyPath: 'id' }); };
      request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
  }

  private async loadOfflineAttachments(): Promise<void> {
    try {
      const db = await this.openOfflineAttachmentDb();
      const items = await new Promise<OfflineChatAttachment[]>((resolve, reject) => { const request = db.transaction('attachments', 'readonly').objectStore('attachments').getAll(); request.onsuccess = () => resolve(request.result as OfflineChatAttachment[]); request.onerror = () => reject(request.error); });
      const normalized = items.map(item => ({ ...item, size: item.size || Math.max(0, item.blob?.size || 0), ...(item.status === 'uploading' ? { status: 'queued' as const, progress: 0 } : {}) }));
      this.offlineAttachments.set(normalized.sort((a, b) => a.queuedAtUtc.localeCompare(b.queuedAtUtc))); this.refreshOfflineCount();
      if (navigator.onLine) normalized.filter(item => item.status !== 'paused').forEach(item => this.startOfflineAttachmentUpload(item));
    } catch { /* IndexedDB may be unavailable in private browsing. */ }
  }

  private async putOfflineAttachment(item: OfflineChatAttachment): Promise<void> {
    const db = await this.openOfflineAttachmentDb();
    await new Promise<void>((resolve, reject) => { const request = db.transaction('attachments', 'readwrite').objectStore('attachments').put(item); request.onsuccess = () => resolve(); request.onerror = () => reject(request.error); });
  }

  private async queueOfflineAttachment(item: OfflineChatAttachment): Promise<void> {
    await this.putOfflineAttachment(item); this.offlineAttachments.update(items => [...items.filter(existing => existing.id !== item.id), item]);
    const groupDraft = this.conversationDrafts()[item.groupId] || { body: '', cursorPosition: 0, attachmentIds: [], updatedAtUtc: item.queuedAtUtc };
    this.conversationDrafts.update(items => ({ ...items, [item.groupId]: { ...groupDraft, attachmentIds: [...new Set([...groupDraft.attachmentIds, item.id])], updatedAtUtc: new Date().toISOString() } }));
    try { applicationStorage.setItem('workspace-chat-conversation-drafts-v1', JSON.stringify(this.conversationDrafts())); } catch { /* optional */ }
    this.refreshOfflineCount();
  }

  private async startOfflineAttachmentUpload(item: OfflineChatAttachment): Promise<void> {
    if (!navigator.onLine || item.status === 'paused' || this.attachmentUploadSubscriptions.has(item.id)) return;
    let prepared = item;
    if (item.encryptEndToEnd && !item.encryptedEnvelopes?.length) {
      try {
        await this.ensureEncryptionDevice();
        const recipients = await firstValueFrom(this.api.getWorkspaceChatEncryptionRecipients(item.groupId));
        const encrypted = await this.chatCrypto.encryptFile(new File([item.blob], item.name, { type: item.type || item.blob.type }), recipients, item.caption);
        prepared = { ...item, blob: encrypted.file, encryptedEnvelopes: encrypted.envelopes };
        await this.putOfflineAttachment(prepared);
      } catch (error: any) {
        this.updateOfflineAttachment({ ...item, status: 'failed', progress: 0, error: error?.message || 'The queued attachment cannot be recovered on this device.' });
        return;
      }
    }
    const uploading = { ...prepared, status: 'uploading' as const, progress: Math.max(1, prepared.progress) };
    this.updateOfflineAttachment(uploading);
    const uploadFile = prepared.encryptedEnvelopes?.length
      ? new File([prepared.blob], `${prepared.id}.bin`, { type: 'application/octet-stream' })
      : new File([prepared.blob], prepared.name, { type: prepared.type || prepared.blob.type || 'application/octet-stream' });
    const uploadMetadata = prepared.encryptedEnvelopes?.length ? uploadFile : { name: prepared.name, type: prepared.type, size: prepared.size || prepared.blob.size };
    const subscription = this.api.uploadWorkspaceChatFileWithProgress(prepared.groupId, uploadFile, uploadMetadata).subscribe({
      next: event => {
        if (event.type === HttpEventType.UploadProgress) this.updateOfflineAttachment({ ...uploading, progress: event.total ? Math.min(90, Math.round(event.loaded * 90 / event.total)) : 45 });
        if (event.type === HttpEventType.Response && event.body) void this.finishOfflineAttachment(prepared, event.body.attachmentUrl);
      },
      error: error => { this.attachmentUploadSubscriptions.delete(prepared.id); this.updateOfflineAttachment({ ...prepared, status: 'failed', progress: 0, error: error?.message || 'Upload failed' }); }
    });
    this.attachmentUploadSubscriptions.set(prepared.id, subscription);
  }

  private async finishOfflineAttachment(item: OfflineChatAttachment, attachmentUrl: string): Promise<void> {
    try {
      const messageType = item.messageTypeOverride || (item.type.startsWith('image/') ? 'image' : item.type.startsWith('audio/') ? 'audio' : item.type.startsWith('video/') ? 'video' : 'file');
      const encrypted = Boolean(item.encryptedEnvelopes?.length);
      const message = await firstValueFrom(this.api.sendWorkspaceChatMessage({ groupId: item.groupId, body: encrypted ? 'End-to-end encrypted attachment' : item.caption || item.name, messageType, attachmentUrl, attachmentName: encrypted ? 'Encrypted attachment' : item.name, attachmentSizeBytes: item.size, attachmentMimeType: encrypted ? 'application/octet-stream' : item.type || 'application/octet-stream', attachmentDurationSeconds: item.durationSeconds, attachmentWidth: encrypted ? undefined : item.width, attachmentHeight: encrypted ? undefined : item.height, albumId: item.albumId, previousVersionMessageId: item.previousVersionMessageId, clientMessageId: item.clientMessageId, encryptedEnvelopes: item.encryptedEnvelopes, encryptedAttachmentMetadata: encrypted ? 'v1' : undefined }));
      if (message.groupId === this.selectedGroup()?.groupId) this.upsertMessage(encrypted ? { ...message, decryptedBody: item.caption || item.name, attachmentName: item.name } : message);
      await this.deleteOfflineAttachment(item.id);
    } catch (error: any) { this.updateOfflineAttachment({ ...item, status: 'failed', progress: 90, error: error?.message || 'Message creation failed' }); }
    finally { this.attachmentUploadSubscriptions.get(item.id)?.unsubscribe(); this.attachmentUploadSubscriptions.delete(item.id); }
  }

  private updateOfflineAttachment(item: OfflineChatAttachment): void {
    this.offlineAttachments.update(items => items.map(existing => existing.id === item.id ? item : existing)); void this.putOfflineAttachment(item); this.refreshOfflineCount();
  }

  pauseOfflineAttachment(id: string): void { this.attachmentUploadSubscriptions.get(id)?.unsubscribe(); this.attachmentUploadSubscriptions.delete(id); const item = this.offlineAttachments().find(value => value.id === id); if (item) this.updateOfflineAttachment({ ...item, status: 'paused' }); }
  retryOfflineAttachment(id: string): void { const item = this.offlineAttachments().find(value => value.id === id); if (!item) return; const queued = { ...item, status: 'queued' as const, progress: 0, error: undefined }; this.updateOfflineAttachment(queued); this.startOfflineAttachmentUpload(queued); }
  cancelOfflineAttachment(id: string): void { this.attachmentUploadSubscriptions.get(id)?.unsubscribe(); this.attachmentUploadSubscriptions.delete(id); void this.deleteOfflineAttachment(id); }

  private async deleteOfflineAttachment(id: string): Promise<void> {
    try { const db = await this.openOfflineAttachmentDb(); await new Promise<void>((resolve, reject) => { const request = db.transaction('attachments', 'readwrite').objectStore('attachments').delete(id); request.onsuccess = () => resolve(); request.onerror = () => reject(request.error); }); } catch { /* keep UI usable */ }
    this.offlineAttachments.update(items => items.filter(item => item.id !== id));
    this.conversationDrafts.update(items => Object.fromEntries(Object.entries(items).flatMap(([groupId, draft]) => { const updated = { ...draft, attachmentIds: draft.attachmentIds.filter(value => value !== id) }; return updated.body.trim() || updated.replyToMessageId || updated.attachmentIds.length ? [[groupId, updated]] : []; })) as Record<number, ConversationDraft>);
    try { applicationStorage.setItem('workspace-chat-conversation-drafts-v1', JSON.stringify(this.conversationDrafts())); } catch { /* optional */ }
    this.refreshOfflineCount();
  }

  private removeTypingUser(userId: number): void {
    this.remoteTypingUsers.delete(userId);
    this.remoteTypingTimers.delete(userId);
    this.typingNames.set([...this.remoteTypingUsers.values()]);
  }

  private clearRemoteTyping(): void {
    this.remoteTypingTimers.forEach(timer => clearTimeout(timer));
    this.remoteTypingTimers.clear();
    this.remoteTypingUsers.clear();
    this.typingNames.set([]);
  }

  private upsertMessage(message: WorkspaceChatMessage, scrollToOwnMessage = true): void {
    message = this.personalizeRealtimeMessage(message);
    this.messages.update(items => {
      const index = items.findIndex(item => item.id === message.id);
      if (index < 0) return [...items, message];
      return items.map(item => item.id === message.id ? message : item);
    });
    const sentAt = new Date(message.sentAtUtc).getTime();
    const preview = this.messageListPreview(message);
    this.groups.update(groups => groups.map(group => {
      if (group.groupId !== message.groupId) return group;
      const currentActivity = new Date(group.lastActivityAtUtc || 0).getTime();
      return sentAt >= currentActivity ? {
        ...group,
        lastActivityAtUtc: message.sentAtUtc,
        ...(preview ? { lastMessagePreview: preview } : {})
      } : group;
    }));
    this.scheduleScheduledCallBoundary();
    this.preloadInlineMedia([message]);
    if (message.isEndToEndEncrypted && !message.decryptedBody) void this.decryptMessage(message);
    if (scrollToOwnMessage && !this.messageDetails() && message.isMine && message.groupId === this.selectedGroup()?.groupId) {
      setTimeout(() => this.scrollToLatest('smooth'), 0);
    }
  }

  private scrollToLatest(behavior: ScrollBehavior = 'auto'): void {
    const scroll = document.querySelector<HTMLElement>('.message-scroll');
    if (!scroll) return;
    scroll.scrollTo({ top: scroll.scrollHeight, behavior });
  }

  private messageListPreview(message: WorkspaceChatMessage): string {
    if (!this.isMessageReadable(message)) return '';
    const previews: Record<string, string> = {
      image: 'Photo', video: 'Video', audio: 'Voice message', voice: 'Voice message', location: 'Location',
      contact: 'Contact', poll: 'Poll', task: 'Task', call: 'Call', gif: 'GIF', sticker: 'Sticker', emoji: 'Emoji'
    };
    if (message.messageType === 'file') return message.attachmentName || 'File';
    return previews[message.messageType] || (message.decryptedBody || message.body || 'Message').trim();
  }

  private personalizeRealtimeMessage(message: WorkspaceChatMessage): WorkspaceChatMessage {
    const currentUserId = this.auth.currentUserId();
    const normalizeUtc = (value: string | undefined): string | undefined => value && !/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? `${value}Z` : value;
    const normalized = {
      ...message,
      sentAtUtc: normalizeUtc(message.sentAtUtc) || message.sentAtUtc,
      scheduledForUtc: normalizeUtc(message.scheduledForUtc),
      deliveredAtUtc: normalizeUtc(message.deliveredAtUtc),
      editedAtUtc: normalizeUtc(message.editedAtUtc)
    };
    return currentUserId > 0 ? { ...normalized, isMine: normalized.senderUserId === currentUserId } : normalized;
  }

  private async decryptMessage(message: WorkspaceChatMessage): Promise<void> {
    let plaintext: string | null = null;
    if (message.encryptionEpochId && message.encryptedPayload && message.encryptionNonce) {
      plaintext = await this.chatCrypto.decryptWithEpoch(message.encryptionEpochId, message.encryptedPayload, message.encryptionNonce);
      if (!plaintext) {
        try { const epoch = await firstValueFrom(this.api.getWorkspaceChatEncryptionEpoch(message.encryptionEpochId)); await this.installConversationEpoch(epoch.id, epoch.envelopes); plaintext = await this.chatCrypto.decryptWithEpoch(message.encryptionEpochId, message.encryptedPayload, message.encryptionNonce); }
        catch { plaintext = null; }
      }
    } else plaintext = await this.chatCrypto.decrypt(message.encryptedEnvelopes || []);
    if (plaintext) {
      try {
        const structured = JSON.parse(plaintext) as { version?: number; kind?: string; body?: string; url?: string; name?: string; question?: string; options?: string[]; title?: string; description?: string };
        if (structured.version === 1 && structured.kind === 'task' && structured.title && message.task) {
          const task = { ...message.task, title: structured.title, description: structured.description };
          this.applyLegacyPlaintext(message, { decryptedBody: structured.title, task });
          return;
        }
        if (structured.version === 1 && structured.kind === 'poll' && structured.question && structured.options && message.poll) {
          const poll = { ...message.poll, question: structured.question, options: message.poll.options.map((option, index) => ({ ...option, text: structured.options?.[index] || option.text })) };
          this.applyLegacyPlaintext(message, { decryptedBody: structured.question, poll });
          return;
        }
        if (structured.version === 1 && structured.kind === 'structured' && structured.body) {
          this.applyLegacyPlaintext(message, { decryptedBody: structured.body, decryptedAttachmentUrl: structured.url, attachmentName: structured.name || message.attachmentName });
          return;
        }
      } catch { /* Ordinary encrypted text is not JSON. */ }
    }
    if (plaintext && message.encryptedAttachmentMetadata) {
      try {
        const metadata = JSON.parse(plaintext) as { version?: number; name?: string; caption?: string };
        if (metadata.version === 1 && metadata.name) {
          this.applyLegacyPlaintext(message, { attachmentName: metadata.name, decryptedBody: metadata.caption || metadata.name });
          return;
        }
      } catch { /* An invalid attachment envelope remains unavailable on this device. */ }
    }
    if (plaintext) this.applyLegacyPlaintext(message, { decryptedBody: plaintext });
  }

  private applyLegacyPlaintext(message: WorkspaceChatMessage, changes: Partial<WorkspaceChatMessage>): void {
    const readable = { ...message, ...changes };
    this.messages.update(items => items.map(item => item.id === message.id ? { ...item, ...changes } : item));
    const preview = this.messageListPreview(readable); if (!preview) return;
    const sentAt = new Date(message.sentAtUtc).getTime();
    this.groups.update(groups => groups.map(group => group.groupId === message.groupId && sentAt >= new Date(group.lastActivityAtUtc || 0).getTime() ? { ...group, lastMessagePreview: preview } : group));
  }

  private isMessageReadable(message: WorkspaceChatMessage): boolean {
    return workspaceChatMessageIsReadable(message);
  }

  initials(value: string): string { return value.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'P'; }
  private escapeHtml(value: string): string { return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character] || character)); }
  preview(group: GroupItem): string { const draft = this.conversationDrafts()[group.groupId]; const readablePreview = suppressLegacyEncryptedPreview(group.lastMessagePreview); return draft ? `Draft: ${draft.body.trim() || (draft.attachmentIds.length ? 'Attachment' : 'Reply')}` : readablePreview || 'No messages yet'; }
}
