import { Component, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { GroupItem, WorkspaceChatBusinessProfile, WorkspaceChatCallSession, WorkspaceChatContactCard, WorkspaceChatMessage, WorkspaceChatPreference, WorkspaceMeetingIntegration } from '../core/models';
import { WorkspaceCallMergeResult, WorkspaceCallParticipantInfo, WorkspaceChatRealtimeService } from '../core/workspace-chat-realtime.service';
import { WorkspaceChatCryptoService } from '../core/workspace-chat-crypto.service';
import { firstValueFrom, Subscription } from 'rxjs';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Capacitor } from '@capacitor/core';
import { Contacts } from '@capacitor-community/contacts';
import { LocalNotifications } from '@capacitor/local-notifications';
import { NativePushService } from '../core/native-push.service';

interface SpeechResultEventLike { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>; }
interface SpeechRecognitionLike { continuous: boolean; interimResults: boolean; lang: string; onresult?: (event: SpeechResultEventLike) => void; onend?: () => void; onerror?: () => void; start(): void; stop(): void; }
interface AttachmentPreview { message: WorkspaceChatMessage; url: string; safeUrl?: SafeResourceUrl; kind: 'image' | 'video' | 'audio' | 'pdf' | 'text' | 'other'; text?: string; }
interface OfflineChatMessage { clientMessageId: string; groupId: number; body: string; replyToMessageId?: number; queuedAtUtc: string; }
interface CallParticipantView extends WorkspaceCallParticipantInfo { groupId: number; }
interface WorkspaceCallContext {
  groupId: number; groupName: string; callType: 'audio' | 'video'; webinarMode: boolean; accessCode: string; isModerator: boolean;
  participants: Record<string, CallParticipantView>; waitingParticipants: WorkspaceCallParticipantInfo[]; breakoutRooms: string[]; currentBreakoutRoom: string; breakoutRoster: WorkspaceCallParticipantInfo[];
}

@Component({
  selector: 'app-workspace-chat-page',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe],
  template: `
    <section class="messenger-shell" [class.dark-mode]="darkMode()" [class.high-contrast]="highContrast()" [class.reduced-motion]="reducedMotion()" [style.--chat-font-scale]="fontScale()" [attr.lang]="interfaceLanguage()">
      <a class="skip-chat-link" href="#workspace-chat-main">Skip to conversation</a>
      @if (chatLocked()) { <div class="chat-lock-screen" role="dialog" aria-modal="true" aria-labelledby="chat-lock-title"><form (ngSubmit)="unlockChat()"><span>&#128274;</span><h1 id="chat-lock-title">Chat is locked</h1><p>Use your passcode or this device's fingerprint, face, or screen-lock verification.</p><input type="password" name="unlockPasscode" [(ngModel)]="unlockPasscode" inputmode="numeric" autocomplete="off" minlength="4" maxlength="32" placeholder="Passcode" aria-label="Chat passcode" /><button type="submit" [disabled]="unlockPasscode.length < 4">Unlock</button>@if (biometricAvailable()) { <button type="button" class="biometric-unlock" (click)="unlockWithBiometrics()">Use biometric or device unlock</button> }@if (unlockError()) { <small role="alert">{{ unlockError() }}</small> }</form></div> }
      <aside class="app-rail">
        <a class="rail-brand" routerLink="/account">P</a>
        <button class="rail-item active" type="button"><span>▤</span><small>Chat</small></button>
        <a class="rail-item" routerLink="/account/groups"><span>♧</span><small>Teams</small></a>
        <a class="rail-item" routerLink="/account/groups"><span>⌕</span><small>Calls</small></a>
        <a class="rail-item" routerLink="/account"><span>⠿</span><small>Apps</small></a>
        <a class="rail-avatar" routerLink="/profile">ME</a>
      </aside>

      <aside class="conversation-pane" [class.mobile-hidden]="mobileChatOpen()">
        <nav class="chat-breadcrumb" aria-label="Breadcrumb"><a routerLink="/account">Account</a><span>/</span><strong>Chat</strong></nav>
        <header class="pane-header"><strong>Messages</strong><button type="button" aria-label="Start direct chat" (click)="startDirectChat()">↗</button><button type="button" aria-label="Filter">≡</button></header>
        <label class="search-box"><span>⌕</span><input [(ngModel)]="search" placeholder="Search conversations..." /></label>
        <button type="button" class="archive-toggle" (click)="toggleArchivedChats()">{{ showArchived() ? 'Show active chats' : 'Archived chats' }}</button>
        <div class="conversation-list">
          @for (group of filteredGroups(); track group.groupId) {
            <button type="button" class="conversation" [class.selected]="selectedGroup()?.groupId === group.groupId" [class.community-child]="!!group.parentOrganizationGroupId" (click)="openGroup(group)">
              <span class="conversation-avatar" [style.background]="group.groupPhotoDataUrl ? '#fff' : (group.color || '#d9e7f5')">
                @if (group.groupPhotoDataUrl) { <img [src]="group.groupPhotoDataUrl" [alt]="group.name" /> } @else { {{ initials(group.name) }} }
              </span>
              <span class="conversation-copy"><strong>{{ group.privacy === 'channel' ? '# ' : group.privacy === 'broadcast' ? '📣 ' : group.privacy === 'community' ? '◫ ' : group.privacy === 'direct' ? '↔ ' : '' }}{{ group.name }} @if (conversationPreferences()[group.groupId]?.businessLabel; as label) { <em class="business-label">{{ label }}</em> }</strong><small>{{ preview(group) }}</small></span>
              <time>{{ group.lastActivityAtUtc ? (group.lastActivityAtUtc | date:'HH:mm') : 'Today' }}</time>
            </button>
          } @empty { <p class="empty-list">No conversations yet.</p> }
        </div>
      </aside>

       @if (selectedGroup(); as group) {
         <main id="workspace-chat-main" class="chat-pane" [class.mobile-open]="mobileChatOpen()" tabindex="-1">
           <header class="chat-header">
             <button class="back-button" type="button" (click)="closeChat()" aria-label="Back to conversations">‹</button>
             <span class="group-avatar large" [style.background]="group.groupPhotoDataUrl ? '#fff' : (group.color || '#d9e7f5')">
               @if (group.groupPhotoDataUrl) { <img [src]="group.groupPhotoDataUrl" [alt]="group.name" /> } @else { {{ initials(group.name) }} }
             </span>
             <button class="chat-title" type="button" (click)="openDetails()" aria-label="Open chat details"><strong>{{ group.privacy === 'channel' ? '# ' : group.privacy === 'broadcast' ? '📣 ' : '' }}{{ group.name }}</strong><small><i></i>{{ onlineCount() || group.employeeCount || 0 }} Online @if (secretChatEnabled()) { · 🔒 Secret chat }</small></button>
              <div class="chat-actions">
                <button class="call-action" type="button" (click)="startCall('audio')" aria-label="Start audio call"><span aria-hidden="true">&#9742;</span></button>
                <button class="call-action" type="button" (click)="startCall('video')" aria-label="Start video call"><span aria-hidden="true">&#128249;</span></button>
               <button class="call-action" type="button" (click)="toggleMessageSearch()" aria-label="Search messages"><span aria-hidden="true">&#128269;</span></button>
               <button class="menu-trigger" type="button" (click)="toggleMenu()" aria-label="Chat options" [attr.aria-expanded]="menuOpen()">⋮</button>
               @if (menuOpen()) {
                 <div class="chat-menu" role="menu">
                   @for (item of menuItems; track item) {
                     <button type="button" role="menuitem" (click)="menuAction(item)">{{ item }}</button>
                   }
                 </div>
               }
             </div>
          </header>
          @if (messageSearchOpen()) {
            <label class="message-search-bar">
              <span>&#128269;</span>
              <input [(ngModel)]="messageSearch" (ngModelChange)="searchMessages()" placeholder="Search in this conversation" />
              <button type="button" (click)="closeMessageSearch()" aria-label="Close message search">&#10005;</button>
            </label>
          }
          <div class="message-scroll" role="log" aria-live="polite" aria-relevant="additions text" (click)="handleMessageLogClick($event)">
            <span class="today-pill">TODAY</span>
            @if (pendingMeetingInvite(); as invite) { <div class="meeting-invite-banner" role="status"><span><strong>{{ invite.meetingMode === 'webinar' ? 'Webinar' : 'Meeting' }} invitation</strong>Join this {{ invite.callType }} {{ invite.meetingMode }} using code {{ invite.code }}.</span><button type="button" (click)="joinPendingMeeting()">Join</button><button type="button" class="dismiss" (click)="pendingMeetingInvite.set(null)" aria-label="Dismiss invitation">&#10005;</button></div> }
            @if (chatView() !== 'all') { <div class="chat-view-banner"><span>Showing {{ chatView() }} messages</span><button type="button" (click)="chatView.set('all')">Show all</button></div> }
            @for (message of visibleMessages(); track message.id) {
              <article class="message-row" [class.mine]="message.isMine" [class.action-open]="selectedMessageId() === message.id">
                @if (!message.isMine) { <span class="message-avatar">{{ message.senderInitials || initials(message.senderName) }}</span> }
                <div class="message-content">
                  @if (!message.isMine) { <strong class="sender">{{ message.senderName }}</strong> }
                  @if (message.isPinned) { <span class="pinned-label">&#128204; Pinned</span> }
                  @if (message.scheduledForUtc && !message.deliveredAtUtc) { <span class="scheduled-label">&#9201; Scheduled for {{ message.scheduledForUtc | date:'medium' }}</span> }
                  @if (message.isSilent) { <span class="silent-label">Silent</span> }
                  @if (message.replyToMessageId) {
                    <div class="reply-quote"><strong>{{ message.replySenderName }}</strong><span>{{ message.replyPreview }}</span></div>
                  }
                  @if (message.messageType === 'call') {
                    <div class="call-card"><span class="call-icon">☎</span><span><b>{{ message.callStatus?.includes('|webinar') ? 'Video webinar' : (message.callType === 'video' ? 'Video' : 'Audio') + ' group call' }}</b><small>Started by {{ message.senderName }}</small></span><button type="button" (click)="joinCall(message.callType || 'audio', message.callStatus)">Join</button></div>
                  } @else if ((message.messageType === 'audio' || message.messageType === 'video') && message.attachmentUrl) {
                    @if (mediaUrls()[message.id]; as mediaUrl) {
                      @if (message.messageType === 'audio') { <audio class="message-media" [src]="mediaUrl" controls autoplay></audio> }
                      @else { <video class="message-media" [src]="mediaUrl" controls autoplay playsinline></video> }
                    } @else { <button type="button" class="attachment-card" (click)="prepareMedia(message)"><span>{{ message.messageType === 'audio' ? 'AUDIO' : 'VIDEO' }}</span><strong>{{ message.attachmentName || message.body }}</strong><small>Tap to load securely</small></button> }
                  } @else if (message.messageType === 'poll' && message.poll) {
                    <section class="poll-card"><strong>{{ message.poll.question }}</strong><small>{{ message.poll.allowsMultiple ? 'Choose one or more' : 'Choose one' }}</small>@for (option of message.poll.options; track option.id) { <button type="button" [class.voted]="option.votedByMe" (click)="votePoll(option.id)"><span>{{ option.text }}</span><b>{{ option.voteCount }}</b></button> }</section>
                  } @else if (message.messageType === 'task' && message.task) {
                    <section class="task-card" [class.completed]="message.task.status === 'completed'"><div><strong>{{ message.task.title }}</strong>@if (message.task.description) { <p>{{ message.task.description }}</p> }@if (message.task.dueAtUtc) { <small>Due {{ message.task.dueAtUtc | date:'medium' }}</small> }</div><button type="button" (click)="toggleTask(message.task.id)">{{ message.task.status === 'completed' ? 'Reopen' : 'Complete' }}</button></section>
                  } @else if (message.messageType === 'location' && message.attachmentUrl) {
                    <a class="location-card" [href]="message.attachmentUrl" target="_blank" rel="noopener"><span>&#128205;</span><strong>Shared location</strong><small>{{ message.body }}</small></a>
                  } @else if (message.messageType === 'contact') {
                    <div class="contact-card"><span>&#128100;</span><strong>Shared contact</strong><small>{{ message.body }}</small></div>
                  } @else if ((message.messageType === 'cloud' || message.messageType === 'app') && message.attachmentUrl) {
                    <a class="integration-card" [href]="message.attachmentUrl" target="_blank" rel="noopener noreferrer"><span>{{ message.messageType === 'cloud' ? '&#9729;' : '&#129513;' }}</span><div><strong>{{ message.body }}</strong><small>{{ integrationHost(message.attachmentUrl) }}</small></div><b>Open &#8599;</b></a>
                  } @else if ((message.messageType === 'product' || message.messageType === 'order' || message.messageType === 'payment') && message.attachmentUrl) {
                    <a class="integration-card business-card" [href]="message.attachmentUrl"><span>{{ message.messageType === 'product' ? '&#128722;' : message.messageType === 'order' ? '&#128230;' : '&#128179;' }}</span><div><strong>{{ message.body }}</strong><small>{{ message.messageType === 'product' ? 'Product catalog' : message.messageType === 'order' ? 'Order management' : 'Secure payment' }}</small></div><b>Open &#8594;</b></a>
                  } @else if (message.messageType === 'business') {
                    <div class="business-message"><span>&#128188;</span><p><strong>{{ message.callStatus === 'away' ? 'Away message' : message.callStatus === 'greeting' ? 'Greeting' : 'Business profile' }}</strong>{{ message.body }}</p></div>
                  } @else if ((message.messageType === 'gif' || message.messageType === 'sticker' || message.messageType === 'emoji') && message.attachmentUrl) {
                    @if (mediaUrls()[message.id]; as mediaUrl) {
                      <button type="button" class="rich-media-button" [class.sticker-media]="message.messageType === 'sticker'" [class.custom-emoji-media]="message.messageType === 'emoji'" (click)="previewAttachment(message)"><img [src]="mediaUrl" [alt]="message.body" /></button>
                    } @else { <button type="button" class="attachment-card" (click)="prepareMedia(message)"><span>{{ message.messageType === 'gif' ? 'GIF' : (message.messageType === 'emoji' ? 'EMOJI' : 'STICKER') }}</span><strong>{{ message.attachmentName || message.body }}</strong><small>Tap to load securely</small></button> }
                  } @else if ((message.messageType === 'image' || message.messageType === 'file') && message.attachmentUrl) {
                    <button type="button" class="attachment-card" (click)="previewAttachment(message)">
                      <span>{{ message.messageType === 'image' ? 'IMAGE' : 'FILE' }}</span>
                      <strong>{{ message.attachmentName || message.body }}</strong>
                      <small>@if (message.albumId) { Album · }@if (message.fileVersion > 1) { Version {{ message.fileVersion }} · }{{ message.body !== message.attachmentName ? message.body : 'Preview securely' }}</small>
                    </button>
                  } @else { <p class="bubble" [class.secret-message]="message.isEndToEndEncrypted" [innerHTML]="formatMessage(message.decryptedBody || message.body)"></p> }
                  @if (message.messageType === 'text' && !message.isEndToEndEncrypted) { @if (linkPreview(message.body); as preview) { <a class="link-preview" [href]="preview.url" target="_blank" rel="noopener noreferrer"><span>&#128279; {{ preview.host }}</span><strong>{{ preview.title }}</strong><small>{{ preview.url }}</small></a> } }
                  @if (message.reactions.length) {
                    <div class="reaction-list">
                      @for (reaction of message.reactions; track reaction.emoji) {
                        <button type="button" [class.mine]="reaction.mine" (click)="reactTo(message, reaction.emoji)">{{ reaction.emoji }} {{ reaction.count }}</button>
                      }
                    </div>
                  }
                  <button class="message-menu-trigger" type="button" (click)="toggleMessageActions(message.id)" aria-label="Message actions">&#8942;</button>
                  @if (selectedMessageId() === message.id) {
                    <div class="message-actions-menu">
                      <button type="button" (click)="replyTo(message)">Reply</button>
                      <button type="button" (click)="openThread(message)">Thread</button>
                      @if (!message.isEndToEndEncrypted) { <button type="button" (click)="forwardMessage(message)">Forward</button> }
                      <button type="button" (click)="reactTo(message, '👍')">React</button>
                      <button type="button" (click)="toggleStar(message)">{{ message.isStarred ? 'Unstar' : 'Star' }}</button>
                      <button type="button" (click)="togglePin(message)">{{ message.isPinned ? 'Unpin' : 'Pin' }}</button>
                      <button type="button" (click)="copyMessage(message)">Copy</button>
                      @if (message.isMine && message.messageType === 'text' && !message.isEndToEndEncrypted) { <button type="button" (click)="editMessage(message)">Edit</button> }
                      @if (message.isMine) { <button type="button" class="danger" (click)="deleteMessage(message)">Delete</button> }
                      @if (message.attachmentUrl) { <button type="button" (click)="previewAttachment(message)">Preview</button><button type="button" (click)="uploadNewVersion(message)">Upload new version</button><button type="button" (click)="showVersionHistory(message)">Version history</button> }
                      @if (!message.isMine) { <button type="button" (click)="reportMessage(message)">Report</button><button type="button" class="danger" (click)="blockSender(message)">Block sender</button> }
                    </div>
                  }
                  <time>{{ message.isStarred ? '★ ' : '' }}{{ message.sentAtUtc | date:'hh:mm a' }} <span>{{ message.isMine ? '✓✓' : '' }}{{ message.isMine && message.readCount ? ' ' + message.readCount : '' }}</span></time>
                </div>
              </article>
            } @empty { <div class="empty-chat">Select a conversation to start messaging.</div> }
          </div>
          @if (!canPostToSelectedGroup()) { <div class="read-only-channel">Only administrators can publish in this {{ group.privacy }}.</div> }
          <form class="composer" (ngSubmit)="send()" [hidden]="!canPostToSelectedGroup()" (dragover)="allowFileDrop($event)" (drop)="handleFileDrop($event)">
            <button type="button" class="composer-icon" (click)="toggleComposerTools()" aria-label="More message options">+</button>
            <div class="composer-card">
              @if (replyingTo()) {
                <div class="composer-reply"><span><strong>Replying to {{ replyingTo()!.senderName }}</strong>{{ replyingTo()!.body }}</span><button type="button" (click)="cancelReply()" aria-label="Cancel reply">&#10005;</button></div>
              }
              <div class="composer-row">
                <div class="input-wrap">
                  <textarea name="new-draft" [(ngModel)]="draft" (input)="notifyTyping()" (keydown.enter)="handleComposerKeydown($event)" rows="1" wrap="soft" placeholder="Type a message..." aria-label="Message"></textarea>
                  <div class="input-tools" aria-label="Message formatting">
                    <button type="button" (click)="fileInput.click()" aria-label="Attach file">&#128206;</button>
                    <button type="button" (click)="openEmojiPicker()" aria-label="Open emoji picker">&#9786;</button>
                    <button type="button" (click)="mentionMember()" aria-label="Mention">&#64;</button>
                    <button type="button" (click)="toggleBold()" aria-label="Bold"><b>B</b></button>
                    <button type="button" (click)="insertFormatted('italic')" aria-label="Italic"><i>I</i></button>
                    <button type="button" (click)="insertFormatted('strike')" aria-label="Strikethrough"><s>S</s></button>
                    <button type="button" (click)="toggleVoiceRecording()" aria-label="Record voice note">&#127908;</button>
                    <button type="button" (click)="shareLocation()" aria-label="Share location">&#128205;</button>
                    <button type="button" class="quick-action" (click)="startCall('video')">&#9635;&nbsp; Meet Now</button>
                    <button type="button" class="quick-action" (click)="fileInput.click()">&#9636;&nbsp; Share Document</button>
                    <button type="button" class="quick-action" (click)="scheduleMeeting()">&#9672;&nbsp; Schedule</button>
                  </div>
                  <button type="button" class="mobile-emoji" (click)="openEmojiPicker()" aria-label="Open emoji picker">&#9786;</button>
                  <button type="button" class="mobile-attachment" (click)="fileInput.click()" aria-label="Attach file">&#128206;</button>
                </div>
                <button class="send-button" type="submit" [disabled]="!draft.trim()" aria-label="Send message">&#10148;</button>
              </div>
            </div>
            @if (composerToolsOpen()) { <div class="composer-tools-popover"><button type="button" (click)="cameraInput.click()">Camera</button><button type="button" (click)="editImageInput.click()">Edit photo</button><button type="button" (click)="editVideoInput.click()">Trim video</button><button type="button" (click)="generateAiImage()">AI image</button><button type="button" (click)="findRichMedia('gif')">Find GIF</button><button type="button" (click)="gifInput.click()">Upload GIF</button><button type="button" (click)="findRichMedia('sticker')">Find sticker</button><button type="button" (click)="stickerInput.click()">Custom sticker</button><button type="button" (click)="findRichMedia('emoji')">Find custom emoji</button><button type="button" (click)="customEmojiInput.click()">Upload custom emoji</button><button type="button" (click)="insertFormatted('underline')"><u>Underline</u></button><button type="button" (click)="insertFormatted('monospace')"><code>Monospace</code></button><button type="button" (click)="toggleVoiceRecording()">{{ recordingVoice() ? 'Stop recording' : 'Voice note' }}</button><button type="button" (click)="shareLocation()">Current location</button><button type="button" (click)="toggleLiveLocation()">{{ liveLocationSharing() ? 'Stop live location' : 'Live location' }}</button><button type="button" (click)="shareContact()">Contact</button><button type="button" (click)="shareCloudDocument()">Cloud document</button><button type="button" (click)="shareExternalApp()">App integration</button><button type="button" (click)="createPoll()">Poll</button><button type="button" (click)="createApproval()">Approval</button><button type="button" (click)="createTask()">Task</button><button type="button" (click)="chooseQuickReply()">Quick reply</button><button type="button" (click)="suggestSmartReply()">Smart reply</button><button type="button" (click)="scheduleDraftMessage()">Schedule message</button><button type="button" (click)="sendSilentMessage()">Send silently</button></div> }
            <input #fileInput class="file-input" type="file" multiple (change)="shareFile($event)" />
            <input #cameraInput class="file-input" type="file" accept="image/*" capture="environment" (change)="shareFile($event)" />
            <input #editImageInput class="file-input" type="file" accept="image/*" (change)="editPhoto($event)" />
            <input #editVideoInput class="file-input" type="file" accept="video/mp4,video/webm,.mp4,.webm" (change)="trimVideo($event)" />
            <input #gifInput class="file-input" type="file" accept="image/gif,.gif" (change)="shareRichMedia($event, 'gif')" />
            <input #stickerInput class="file-input" type="file" accept="image/png,image/webp,image/gif,.png,.webp,.gif" (change)="shareRichMedia($event, 'sticker')" />
            <input #customEmojiInput class="file-input" type="file" accept="image/png,image/webp,image/gif,.png,.webp,.gif" (change)="shareRichMedia($event, 'emoji')" />
           </form>
           @if (!networkOnline() || offlineQueuedCount()) { <div class="outbox-status" role="status"><span>{{ networkOnline() ? 'Sending queued messages…' : 'Offline' }}</span><small>{{ offlineQueuedCount() }} message(s) safely queued on this device</small>@if (networkOnline()) { <button type="button" (click)="flushOfflineOutbox()">Retry now</button> }</div> }
           @if (recordingVoice()) { <button type="button" class="recording-indicator" (click)="toggleVoiceRecording()"><span></span> Recording voice note · tap to stop</button> }
           @if (typingNames().length) { <div class="typing-indicator" role="status" aria-live="polite">{{ typingNames().join(', ') }} {{ typingNames().length === 1 ? 'is' : 'are' }} typing...</div> }
           @if (callOpen()) {
             <div class="call-overlay" role="dialog" aria-modal="true" aria-label="Group call">
               <section class="call-stage">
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
                 <footer>@if (!waitingForAdmission()) { @if (!webinarMode() || isCallModerator()) { <button type="button" (click)="toggleMicrophone()" [class.off]="microphoneMuted()">{{ microphoneMuted() ? 'Unmute' : 'Mute' }}</button><button type="button" (click)="toggleHold()" [class.off]="callOnHold()">{{ callOnHold() ? 'Resume' : 'Hold' }}</button><button type="button" (click)="toggleNoiseSuppression()" [class.off]="noiseSuppression()">Noise control</button> }<button type="button" (click)="selectAudioOutput()">Speaker</button><button type="button" (click)="shareMeetingInvite()">Share invite</button><button type="button" (click)="addWaitingCall()" [disabled]="!!pendingSecondCall()">Add call</button>@if (heldCalls().length) { <button type="button" (click)="mergeHeldCall()" [disabled]="!isCallModerator()">Merge calls</button> }@if (callType() === 'video' && (!webinarMode() || isCallModerator())) { <button type="button" (click)="toggleCamera()" [class.off]="cameraOff()">{{ cameraOff() ? 'Camera on' : 'Camera off' }}</button><button type="button" (click)="switchCamera()">Switch camera</button><button type="button" (click)="cycleVideoEffect()">Effects: {{ videoEffect() }}</button><button type="button" (click)="selectVirtualBackground()">Background image</button><button type="button" (click)="openPictureInPicture()">Picture in picture</button><button type="button" (click)="toggleScreenShare()" [class.off]="screenSharing()">{{ screenSharing() ? 'Stop sharing' : 'Share screen' }}</button> }@if (isCallModerator()) { <button type="button" (click)="createMeetingPoll()">Poll</button><button type="button" (click)="configureBreakoutRooms()">Breakout rooms</button><button type="button" (click)="openWhiteboard()">Whiteboard</button><button type="button" (click)="enableDialIn()" [disabled]="!meetingIntegration()?.dialInAvailable" [title]="meetingIntegration()?.dialInAvailable ? 'Enable phone dial-in' : 'Dial-in provider is not configured'">{{ meetingIntegration()?.dialInPhoneNumber ? 'Dial-in ready' : 'Join by phone' }}</button><button type="button" (click)="toggleMeetingLiveStream()" [disabled]="!meetingIntegration()?.liveStreamingAvailable" [title]="meetingIntegration()?.liveStreamingAvailable ? 'Stream this meeting' : 'Streaming provider is not configured'">{{ meetingIntegration()?.liveStreamStatus === 'live' || meetingIntegration()?.liveStreamStatus === 'starting' ? 'Stop live stream' : 'Live stream' }}</button> }<button type="button" (click)="toggleRaiseHand()" [class.off]="handRaised()">{{ handRaised() ? 'Lower hand' : 'Raise hand' }}</button><button type="button" (click)="toggleLiveCaptions()" [class.off]="captionsEnabled()">{{ captionsEnabled() ? 'Stop captions' : 'Live captions' }}</button><button type="button" (click)="configureLiveTranslation()" [class.off]="translationLanguage() !== 'off'">Translate: {{ translationLanguage() === 'off' ? 'Off' : translationLanguage() }}</button>@if (callTranscript.length) { <button type="button" (click)="saveMeetingNotes()">Save notes</button> }@if (!webinarMode() || isCallModerator()) { <button type="button" (click)="toggleCallRecording()" [class.off]="recordingCall()">{{ recordingCall() ? 'Stop recording' : 'Record' }}</button> } }<button type="button" class="hang-up" (click)="leaveActiveCall()">{{ waitingForAdmission() ? 'Leave' : 'End call' }}</button>@if (heldCalls().length) { <button type="button" class="hang-up secondary" (click)="endCall()">End all</button> }</footer>
               </section>
             </div>
           }
           @if (attachmentPreview(); as preview) {
             <div class="attachment-preview-backdrop" (click)="closeAttachmentPreview()">
               <section class="attachment-preview-modal" role="dialog" aria-modal="true" aria-label="Attachment preview" (click)="$event.stopPropagation()">
                 <header><span><strong>{{ preview.message.attachmentName || preview.message.body }}</strong><small>Version {{ preview.message.fileVersion || 1 }}</small></span><button type="button" (click)="closeAttachmentPreview()" aria-label="Close preview">×</button></header>
                 <div class="attachment-preview-content">@switch (preview.kind) { @case ('image') { <img [src]="preview.url" [alt]="preview.message.body" /> } @case ('video') { <video [src]="preview.url" controls autoplay playsinline></video> } @case ('audio') { <audio [src]="preview.url" controls autoplay></audio> } @case ('pdf') { <iframe [src]="preview.safeUrl" title="PDF preview"></iframe> } @case ('text') { <pre>{{ preview.text }}</pre> } @default { <p>Preview is unavailable for this file type. You can download it securely.</p> } }</div>
                 @if (preview.message.body !== preview.message.attachmentName) { <p class="attachment-caption">{{ preview.message.body }}</p> }
                 <footer><button type="button" (click)="downloadAttachment(preview.message)">Download</button><button type="button" (click)="showVersionHistory(preview.message)">Version history</button><button type="button" (click)="uploadNewVersion(preview.message)">Upload new version</button></footer>
               </section>
             </div>
           }
           @if (contactCard(); as card) { <div class="contact-qr-backdrop" (click)="contactCard.set(null)"><section class="contact-qr-modal" role="dialog" aria-modal="true" aria-labelledby="contact-qr-title" (click)="$event.stopPropagation()"><button type="button" class="contact-qr-close" (click)="contactCard.set(null)" aria-label="Close contact QR">&#10005;</button><span class="contact-qr-avatar">{{ card.initials || initials(card.displayName) }}</span><h2 id="contact-qr-title">{{ card.displayName }}</h2><p>Scan to start a private PristaTech chat.</p><img [src]="card.qrCodeDataUrl" [alt]="card.displayName + ' contact QR code'" /><button type="button" (click)="shareContactCard(card)">Share contact link</button></section></div> }
           @if (selectedThreadRoot(); as threadRoot) {
             <div class="thread-backdrop" (click)="selectedThreadRoot.set(null)">
               <aside class="thread-panel" role="dialog" aria-modal="true" aria-labelledby="thread-title" (click)="$event.stopPropagation()">
                 <header><span><strong id="thread-title">Thread</strong><small>{{ threadMessages().length - 1 }} {{ threadMessages().length === 2 ? 'reply' : 'replies' }}</small></span><button type="button" (click)="selectedThreadRoot.set(null)" aria-label="Close thread">&#10005;</button></header>
                 <div class="thread-list">
                   @for (item of threadMessages(); track item.id) {
                     <article [class.mine]="item.isMine" [class.thread-root]="item.id === threadRoot.id">
                       <strong>{{ item.senderName }}</strong>
                       <p [innerHTML]="formatMessage(item.decryptedBody || item.body)"></p>
                       @if (item.attachmentName) { <small class="thread-attachment">&#128206; {{ item.attachmentName }}</small> }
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
                 <header class="group-info-header"><h2 id="group-info-title">Group info</h2><button type="button" aria-label="Close group info" (click)="closeDetails()">×</button></header>
                 <span class="group-info-image" [style.background]="group.groupPhotoDataUrl ? '#fff' : (group.color || '#d9e7f5')">@if (group.groupPhotoDataUrl) { <img [src]="group.groupPhotoDataUrl" [alt]="group.name" /> } @else { {{ initials(group.name) }} }</span>
                 <label class="group-name-field"><span>Group name</span><input [(ngModel)]="groupNameDraft" name="groupName" /></label>
                 <div class="group-members-section"><div class="group-section-heading"><strong>Group Member</strong><span>{{ group.employeeCount || 0 }}</span></div><div class="member-stack"><span>ME</span><span>+{{ group.employeeCount || 0 }}</span></div></div>
                 <button class="group-settings-option" type="button" (click)="configureDisappearingMessages()">⚙ Message retention <span>›</span></button>
                 <div class="group-info-actions">@if (group.canManageMembers) { <a class="add-member-button" [routerLink]="['/account/groups', group.groupId, 'add-member']">+ Add member</a> }<button class="save-button" type="button" (click)="saveGroupInfo()">Save</button></div>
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
    </section>
  `,
  styles: `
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
     .back-button{display:grid!important;width:38px;height:44px;min-width:38px;padding:0;border:0;background:transparent;color:#c90018;font-size:38px;line-height:1;place-items:center;cursor:pointer}.chat-title{border:0;background:transparent;text-align:left;padding:0;color:inherit;cursor:pointer}.chat-actions{position:relative}.menu-trigger{font-size:30px!important;line-height:1;padding:4px 10px!important;cursor:pointer}.chat-menu{position:absolute;z-index:20;top:52px;right:0;width:220px;padding:8px 0;border:1px solid #dfe5f1;border-radius:10px;background:#fff;box-shadow:0 14px 30px rgba(31,55,92,.18)}.chat-menu button{display:block;width:100%;padding:10px 16px;border:0;background:#fff;color:#263d5c;text-align:left;font-size:14px;cursor:pointer}.chat-menu button:hover{background:#eef2ff}.details-back{display:none}
     .messenger-shell{grid-template-columns:82px 450px minmax(0,1fr)!important}.details-pane{display:none!important}.chat-header{overflow:visible!important}.group-info-backdrop{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:24px;background:rgba(20,35,62,.35)}.group-info-modal{width:min(430px,calc(100vw - 32px));max-height:calc(100vh - 48px);overflow:auto;padding:24px;border-radius:18px;background:#fff;box-shadow:0 24px 70px rgba(20,35,62,.28)}.group-info-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}.group-info-header h2{margin:0;color:#173a5d;font-size:22px}.group-info-header button{border:0;background:transparent;color:#c90018;font-size:28px;line-height:1;cursor:pointer}.group-info-image{width:104px;height:104px;margin:0 auto 18px;display:grid;place-items:center;border-radius:24px;color:#31577f;font-size:28px;font-weight:700;overflow:hidden}.group-info-image img{width:100%;height:100%;object-fit:cover}.group-name-field{display:grid;gap:7px;margin-bottom:24px;color:#6f7d90;font-size:12px;font-weight:700}.group-name-field input{width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #d6dfec;border-radius:8px;outline:0;color:#173a5d;font-size:17px}.group-section-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;color:#173a5d}.group-section-heading span{color:#6f7d90}.group-members-section{padding:16px 0;border-top:1px solid #edf0f6;border-bottom:1px solid #edf0f6}.group-settings-option{width:100%;display:flex;justify-content:space-between;margin:18px 0;padding:13px 0;border:0;background:transparent;color:#31577f;text-align:left;font-size:15px;cursor:pointer}.group-info-actions{display:flex;justify-content:flex-end;gap:10px}.add-member-button,.save-button{padding:11px 16px;border-radius:8px;cursor:pointer;font-size:14px}.add-member-button{border:1px solid #c90018;background:#fff;color:#c90018}.save-button{border:1px solid #c90018;background:#c90018;color:#fff}
     .chat-menu{width:240px!important;min-width:240px!important;max-width:calc(100vw - 32px)!important;right:0!important;top:56px!important;overflow:hidden}.chat-menu button,.chat-actions .chat-menu button{width:100%!important;min-height:38px!important;padding:9px 16px!important;font:14px/1.3 Open Sans,Arial,sans-serif!important;color:#263d5c!important;white-space:nowrap!important;text-align:left!important;letter-spacing:0!important}.chat-menu button:hover{background:#eef2ff!important}
       @media(max-width:900px){:host .messenger-shell{grid-template-columns:1fr!important}:host .app-rail{display:none!important}:host .conversation-pane{grid-column:1!important;width:100%!important}:host .chat-pane.mobile-open{grid-column:1!important;width:100%!important}:host .chat-pane.mobile-details-hidden{display:none!important}:host .chat-header{overflow:visible!important}:host .chat-menu{top:52px!important;right:0!important;width:240px!important;min-width:240px!important;max-width:calc(100vw - 24px)!important}:host .group-info-backdrop{align-items:end;padding:0}:host .group-info-modal{width:100%;max-height:88dvh;border-radius:20px 20px 0 0;padding:22px;box-sizing:border-box}:host .group-info-header h2{font-size:20px}:host .group-info-actions{flex-wrap:wrap}:host .group-info-actions button{flex:1;min-width:125px}}
       :host .messenger-shell{grid-template-columns:72px 380px minmax(0,1fr)!important;background:#f4f7fb!important;color:#102a43}.app-rail{background:#f8fafc!important;border-right:1px solid #dbe3ed!important}.rail-brand{padding:20px 0 24px!important;color:#c90018!important}.rail-item{min-height:72px!important;color:#526b84!important}.rail-item.active{border-left-color:#c90018!important;background:#fff!important;color:#c90018!important}.conversation-pane{background:#fff!important;border-right:1px solid #dbe3ed!important}.chat-breadcrumb{height:40px!important;padding:0 18px!important;border-bottom:1px solid #e7edf4!important;background:#fff!important}.pane-header{height:68px!important;padding:0 18px!important;border-bottom:1px solid #e7edf4!important}.pane-header strong{font-size:20px!important;color:#102a43!important}.search-box{height:42px!important;margin:14px 16px!important;border:1px solid #dbe3ed!important;border-radius:8px!important;background:#f8fafc!important}.search-box input{font-size:14px!important;color:#102a43!important}.conversation-list{border-top:1px solid #eef2f7!important}.conversation{grid-template-columns:48px minmax(0,1fr) auto!important;gap:12px!important;padding:12px 16px!important;border-bottom:1px solid #eef2f7!important}.conversation:hover{background:#f8fbff!important}.conversation.selected{background:#edf4ff!important;border-left:3px solid #2563eb!important;padding-left:13px!important}.conversation-avatar{width:48px!important;height:48px!important;border-radius:12px!important}.conversation-copy{gap:4px!important}.conversation-copy strong{font-size:14px!important;color:#102a43!important}.conversation-copy small{font-size:12px!important;color:#63788e!important}.conversation time{font-size:11px!important;color:#6b7f93!important}.chat-pane{grid-template-rows:72px minmax(0,1fr) 88px!important;background:#f7f9fc!important}.chat-header{height:72px!important;padding:0 22px!important;background:#fff!important;border-bottom:1px solid #dbe3ed!important;border-right:0!important}.back-button{color:#2563eb!important;font-size:34px!important}.group-avatar.large{width:44px!important;height:44px!important;border-radius:12px!important}.chat-title{gap:3px!important}.chat-title strong{font-size:18px!important;color:#102a43!important}.chat-title small{font-size:12px!important;color:#20834a!important}.chat-actions{gap:6px!important}.chat-actions button,.chat-actions .call-action,.chat-actions .menu-trigger{width:36px!important;height:36px!important;min-width:36px!important;border-radius:9px!important;background:#f8fafc!important;color:#2563eb!important;font-size:20px!important}.chat-actions button:hover{background:#eaf2ff!important}.message-scroll{padding:28px clamp(24px,5vw,72px)!important;gap:22px!important;background:#f7f9fc!important}.today-pill{background:#e8f0ff!important;color:#42658a!important;font-size:12px!important;font-weight:700!important;letter-spacing:.06em!important}.message-row{gap:10px!important}.message-avatar{width:32px!important;height:32px!important;flex-basis:32px!important;background:#dceafe!important}.sender{color:#526b84!important;font-size:12px!important}.bubble{padding:11px 14px!important;border:1px solid #dce5ef!important;border-radius:12px!important;background:#fff!important;color:#203b56!important;box-shadow:0 2px 8px rgba(31,55,80,.05)!important;font-size:14px!important}.mine .bubble{background:#dbeafe!important;border:1px solid #c7dcf7!important;color:#204f82!important}.message-content time{color:#71869a!important}.composer{grid-template-rows:58px!important;padding:14px 20px!important;background:#fff!important;border-top:1px solid #dbe3ed!important}.composer-icon{border:1px solid #b9cbe0!important;background:#fff!important;color:#2563eb!important}.input-wrap{height:48px!important;border:1px solid #d5e0ec!important;border-radius:10px!important;background:#f8fafc!important}.input-wrap input{font-size:14px!important;color:#102a43!important}.send-button{height:44px!important;border-radius:10px!important;background:#2563eb!important}.group-info-backdrop{z-index:1000!important;background:rgba(16,42,67,.42)!important;backdrop-filter:blur(3px)!important}.group-info-modal{width:min(480px,calc(100vw - 40px))!important;padding:28px!important;border:1px solid #e1e8f0!important;border-radius:16px!important;background:#fff!important;box-shadow:0 24px 70px rgba(16,42,67,.28)!important}.group-info-header{margin-bottom:22px!important}.group-info-header h2{font-size:20px!important;color:#102a43!important}.group-info-header button{width:34px!important;height:34px!important;border-radius:8px!important;background:#f8fafc!important;color:#526b84!important;font-size:24px!important}.group-info-image{width:96px!important;height:96px!important;border-radius:18px!important;margin-bottom:18px!important}.group-name-field{color:#526b84!important}.group-name-field input{border:1px solid #d5e0ec!important;border-radius:9px!important;background:#f8fafc!important}.group-members-section{border-color:#e7edf4!important}.group-section-heading strong{color:#102a43!important}.group-settings-option{margin:18px 0!important;border:1px solid #e1e8f0!important;border-radius:9px!important;padding:13px 14px!important;background:#f8fafc!important;color:#2563eb!important}.add-member-button,.save-button{border-radius:9px!important}.save-button{background:#2563eb!important;border-color:#2563eb!important}
        @media(max-width:900px){:host .messenger-shell{grid-template-columns:1fr!important;background:#f7f9fc!important}:host .app-rail{display:none!important}:host .conversation-pane{display:block!important;grid-column:1!important;width:100%!important;background:#fff!important}:host .chat-pane.mobile-open{grid-column:1!important;width:100%!important}:host .conversation-pane.mobile-hidden{display:none!important}:host .chat-breadcrumb{height:42px!important;padding:0 18px!important}:host .pane-header{height:68px!important;padding:0 18px!important}:host .pane-header strong{font-size:20px!important}:host .search-box{height:46px!important;margin:14px 16px!important}:host .conversation{grid-template-columns:54px minmax(0,1fr) auto!important;padding:13px 16px!important}:host .conversation-avatar{width:54px!important;height:54px!important}:host .conversation-copy strong{font-size:15px!important}:host .chat-pane.mobile-open{grid-template-rows:76px minmax(0,1fr) 112px!important}:host .chat-header{height:76px!important;padding:0 12px!important;background:#fff!important}:host .message-scroll{padding:22px 16px 18px!important;gap:22px!important}:host .bubble{font-size:15px!important;padding:12px 14px!important}:host .composer{height:112px!important;min-height:112px!important;padding:18px 12px!important}:host .input-wrap{height:62px!important;border-radius:18px!important}:host .send-button{width:62px!important;min-width:62px!important;height:62px!important;border-radius:18px!important}:host .group-info-modal{width:100%!important;max-height:88dvh!important;padding:22px!important;border-radius:20px 20px 0 0!important}:host .group-info-image{width:88px!important;height:88px!important}}
       :host .chat-title,:host .chat-title:hover,:host .chat-title:focus,:host .chat-title:active{display:grid!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;outline:none!important;text-decoration:none!important;color:#102a43!important;padding:0!important;margin:0 auto 0 0!important;text-align:left!important}
       :host .chat-title strong{background:transparent!important;box-shadow:none!important;color:#102a43!important;font-weight:700!important}
       :host .chat-title small{background:transparent!important;box-shadow:none!important;color:#20834a!important;font-weight:500!important}
       :host .composer>.composer-icon{font-size:0!important;display:grid!important;place-items:center!important;background:#fff!important;color:#2563eb!important;border:1px solid #b9cbe0!important;box-shadow:0 2px 5px rgba(31,55,80,.08)!important}
       :host .composer>.composer-icon::before{content:'\\1F4CE';font-size:21px!important;line-height:1}
       :host .input-wrap>button:first-child{color:#2563eb!important;font-size:0!important}
       :host .input-wrap>button:first-child::before{content:'\\263A';font-size:20px!important}
       :host .input-wrap>button:last-child{color:#526b84!important;font-size:0!important}
       :host .input-wrap>button:last-child::before{content:'\\1F399';font-size:20px!important}
       @media(min-width:901px){
         :host .composer>.composer-icon,:host .composer>.input-wrap,:host .composer>.send-button{display:none!important}
       }
       @media(max-width:900px){
         :host .composer>.composer-icon{display:grid!important;width:42px!important;height:42px!important;border:0!important;background:transparent!important;box-shadow:none!important;color:#111827!important;font-size:30px!important}
         :host .composer>.composer-icon::before{content:'+'!important;font-size:30px!important;line-height:1!important}
         :host .composer>.input-wrap{display:grid!important;height:62px!important;min-height:62px!important;border:1px solid #c2cada!important;border-radius:18px!important;background:#f5f5f7!important;box-shadow:none!important}
         :host .composer>.input-wrap>button:first-child::before{content:'\\263A'!important;font-size:20px!important}
         :host .composer>.input-wrap>button:last-child::before{content:'\\1F4CE'!important;font-size:20px!important}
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
      :host .composer-card .input-wrap > input {
        display: block !important;
        grid-column: 1 / 4 !important;
        grid-row: 1 !important;
        height: 42px !important;
        padding: 0 4px !important;
        font-size: 20px !important;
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
      :host .composer > .input-wrap > button:first-child::before { content: '\\263A' !important; }
      :host .composer > .input-wrap > button:last-child::before { content: '\\1F4CE' !important; }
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
      :host .composer-card .input-wrap input { grid-column: 1 / 3 !important; grid-row: 1 !important; display: block !important; height: 46px !important; padding: 0 4px !important; font-size: 20px !important; }
      :host .input-tools { display: flex !important; grid-column: 1 !important; grid-row: 2 !important; align-items: center !important; gap: 12px !important; }
      :host .input-tools button { display: grid !important; place-items: center !important; width: 22px !important; height: 26px !important; border: 0 !important; background: transparent !important; color: #111827 !important; font-size: 22px !important; padding: 0 !important; }
      :host .send-hint { display: block !important; grid-column: 2 !important; grid-row: 2 !important; align-self: center !important; color: #687080 !important; font-size: 14px !important; white-space: nowrap !important; }
      :host .mobile-emoji, :host .mobile-attachment { display: none !important; }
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
      :host .mobile-emoji, :host .mobile-attachment { display: grid !important; place-items: center !important; width: 42px !important; height: 42px !important; border: 0 !important; background: transparent !important; color: #273548 !important; font-size: 22px !important; padding: 0 !important; }
      :host .mobile-emoji { grid-column: 1 !important; }
      :host .mobile-attachment { grid-column: 3 !important; }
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
      :host .composer-card .mobile-emoji,
      :host .composer-card .mobile-attachment {
        position: absolute !important;
        z-index: 1 !important;
        top: 10px !important;
        display: grid !important;
        width: 42px !important;
        height: 42px !important;
        margin: 0 !important;
        padding: 0 !important;
        place-items: center !important;
        border: 0 !important;
        background: transparent !important;
        color: #273548 !important;
        font-size: 0 !important;
      }
      :host .composer-card .mobile-emoji { left: 8px !important; }
      :host .composer-card .mobile-attachment { right: 8px !important; }
      :host .composer-card .mobile-emoji::before { content: '\\263A' !important; font-size: 22px !important; }
      :host .composer-card .mobile-attachment::before { content: '\\1F4CE' !important; font-size: 21px !important; }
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
    /* Multi-line message entry: wraps at the edge on every screen size. */
    :host .composer-card .input-wrap textarea {
      border: 0 !important;
      outline: 0 !important;
      resize: none !important;
      overflow-y: auto !important;
      background: transparent !important;
      color: #17243a !important;
      font-family: inherit !important;
      line-height: 1.4 !important;
    }
    @media (min-width: 901px) {
      :host .composer-card .input-wrap textarea {
        display: block !important;
        grid-column: 1 / 3 !important;
        grid-row: 1 !important;
        width: 100% !important;
        height: 56px !important;
        padding: 4px !important;
        box-sizing: border-box !important;
        font-size: 18px !important;
      }
    }
    @media (max-width: 900px) {
      :host .composer-card .input-wrap textarea {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 60px !important;
        box-sizing: border-box !important;
        padding: 8px 52px !important;
        font-size: 18px !important;
      }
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
    :host .message-row.action-open .message-menu-trigger { display: grid; place-items: center; }
    :host .message-actions-menu {
      position: absolute;
      z-index: 15;
      top: 28px;
      right: -12px;
      display: grid;
      min-width: 120px;
      padding: 6px;
      border: 1px solid #dce5ef;
      border-radius: 9px;
      background: #fff;
      box-shadow: 0 12px 28px rgba(16,42,67,.18);
    }
    :host .message-actions-menu button { padding: 8px 10px; border: 0; background: transparent; text-align: left; cursor: pointer; }
    :host .message-actions-menu button:hover { background: #f2f6fb; }
    :host .message-actions-menu .danger { color: #c90018; }
    :host .file-input { display: none !important; }
    @media(max-width:900px) {
      :host .message-search-bar { top: 82px; left: 12px; right: 12px; grid-template-columns: 22px minmax(0,1fr) 32px; }
      :host .message-menu-trigger { display: grid; place-items: center; right: -22px; }
      :host .message-actions-menu { right: 0; }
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
    :host .reaction-list button { padding: 2px 7px; border: 1px solid #d5e0ec; border-radius: 999px; background: #fff; cursor: pointer; }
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
    :host .bubble.secret-message { border-left: 4px solid #168446 !important; } :host .bubble.secret-message::before { content: '🔒 '; color: #168446; }
    @media (prefers-reduced-motion: reduce) { :host .messenger-shell *, :host .messenger-shell *::before, :host .messenger-shell *::after { scroll-behavior: auto !important; animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; } }
    @media(max-width:600px) { :host .call-overlay, :host .attachment-preview-backdrop { padding: 0; } :host .call-stage, :host .attachment-preview-modal { width: 100%; height: 100dvh; border-radius: 0; } :host .call-stage>header { gap: 8px; font-size: 13px; } :host .call-stage>header span { text-align: right; } :host .video-grid { grid-template-columns: 1fr; } :host .waiting-room { top: 62px; max-height: 42%; } :host .meeting-poll-panel { right: 8px; bottom: 142px; width: calc(100% - 16px); max-height: 42%; } :host .call-stage footer { max-height: 132px; overflow-y: auto; } :host .attachment-preview-modal>footer { overflow-x: auto; justify-content: flex-start; } }
  `
})
export class WorkspaceChatPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly nativePush = inject(NativePushService);
  private readonly realtime = inject(WorkspaceChatRealtimeService);
  private readonly chatCrypto = inject(WorkspaceChatCryptoService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(Router);
  private readonly realtimeSubscriptions = new Subscription();
  readonly groups = signal<GroupItem[]>([]);
  readonly selectedGroup = signal<GroupItem | null>(null);
   readonly messages = signal<WorkspaceChatMessage[]>([]);
   readonly mobileChatOpen = signal(false);
   readonly detailsOpen = signal(false);
   readonly menuOpen = signal(false);
   readonly messageSearchOpen = signal(false);
   readonly selectedMessageId = signal<number | null>(null);
   readonly replyingTo = signal<WorkspaceChatMessage | null>(null);
   readonly selectedThreadRoot = signal<WorkspaceChatMessage | null>(null);
   readonly onlineCount = signal(0);
   readonly typingNames = signal<string[]>([]);
   readonly callOpen = signal(false);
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
   readonly recordingVoice = signal(false);
   readonly liveLocationSharing = signal(false);
   readonly mediaUrls = signal<Record<number, string>>({});
   readonly attachmentPreview = signal<AttachmentPreview | null>(null);
   readonly callSessions = signal<WorkspaceChatCallSession[]>([]);
   readonly meetingIntegration = signal<WorkspaceMeetingIntegration | null>(null);
   readonly pendingMeetingInvite = signal<{ code: string; callType: 'audio' | 'video'; meetingMode: 'meeting' | 'webinar' } | null>(null);
   readonly contactCard = signal<WorkspaceChatContactCard | null>(null);
   readonly chatLocked = signal(false);
   readonly biometricAvailable = signal(false);
   readonly secretChatEnabled = signal(false);
   readonly highContrast = signal(false);
   readonly reducedMotion = signal(false);
   readonly fontScale = signal('1');
   readonly networkOnline = signal(typeof navigator === 'undefined' || navigator.onLine);
   readonly offlineQueuedCount = signal(0);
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
   readonly chatView = signal<'all' | 'media' | 'pinned' | 'starred'>('all');
   readonly preference = signal<WorkspaceChatPreference>({ isMuted: false, isArchived: false, isPinned: false });
   readonly conversationPreferences = signal<Record<number, WorkspaceChatPreference>>({});
   readonly showArchived = signal(false);
   readonly darkMode = signal(false);
   readonly interfaceLanguage = signal('en-US');
   readonly menuItems = ['Group info', 'Search in chat', 'Group media', 'Pinned messages', 'Starred messages', 'Start webinar', 'Shared wiki', 'My contact QR', 'AI recap', 'Business tools', 'Secret chat', 'Pin chat', 'Notifications', 'Mute notification', 'Archive chat', 'Disappearing messages', 'Chat lock', 'Security & devices', 'Appearance', 'Accessibility', 'Keyboard shortcuts', 'Language', 'Integrations', 'Audit log', 'Cloud backup', 'Export chat', 'Clear chat'];
   groupNameDraft = '';
  search = '';
  messageSearch = '';
  draft = '';
  threadDraft = '';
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
  private bodyPixModel?: import('@tensorflow-models/body-pix').BodyPix;
  private bodyPixModule?: typeof import('@tensorflow-models/body-pix');
  private readonly peers = new Map<string, RTCPeerConnection>();
  private readonly pendingIce = new Map<string, RTCIceCandidateInit[]>();
  private readonly remoteCallStreams = new Map<string, MediaStream>();
  private readonly callContexts = new Map<number, WorkspaceCallContext>();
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
  private whiteboardDrawing = false;
  private whiteboardLast?: { x: number; y: number };
  private speechRecognition?: SpeechRecognitionLike;
  private flushingOfflineOutbox = false;
  callTranscript: string[] = [];

  ngOnInit(): void {
    try {
      this.darkMode.set(localStorage.getItem('workspace-chat-theme') === 'dark');
      this.interfaceLanguage.set(localStorage.getItem('workspace-chat-language') || document.documentElement.lang || navigator.language || 'en-US');
      this.chatLocked.set(Boolean(localStorage.getItem('workspace-chat-passcode-hash')));
      this.highContrast.set(localStorage.getItem('workspace-chat-high-contrast') === 'true');
      this.reducedMotion.set(localStorage.getItem('workspace-chat-reduced-motion') === 'true' || matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.fontScale.set(localStorage.getItem('workspace-chat-font-scale') || '1');
      document.documentElement.lang = this.interfaceLanguage();
    } catch { /* Personalization storage is optional in privacy-restricted browsers. */ }
    void this.refreshBiometricAvailability();
    void this.ensureEncryptionDevice().catch(() => undefined);
    this.loadOfflineOutbox();
    if (navigator.onLine) void this.flushOfflineOutbox();
    this.api.getGroups().subscribe({ next: groups => { this.groups.set(groups); this.openGroupDeepLink(groups); this.openMeetingDeepLink(groups); this.openContactDeepLink(groups); } });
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
    this.realtimeSubscriptions.add(this.realtime.callControlChanged.subscribe(event => {
      if (event.groupId !== this.activeCallGroupId()) return;
      const actionText = event.action === 'hand' ? (event.enabled ? 'raised a hand' : 'lowered a hand') : event.action === 'recording' ? (event.enabled ? 'started recording' : 'stopped recording') : event.action;
      this.callNotice.set(`${event.name || 'Participant'} ${actionText}`);
      if (this.callNoticeTimer) clearTimeout(this.callNoticeTimer);
      this.callNoticeTimer = setTimeout(() => this.callNotice.set(''), 3500);
    }));
    this.realtimeSubscriptions.add(this.realtime.liveCaption.subscribe(event => {
      if (!this.callOpen() || !this.captionsEnabled() || event.groupId !== this.activeCallGroupId() || !event.text.trim()) return;
      this.processLiveCaption(event.name, event.text, event.language);
    }));
    this.realtimeSubscriptions.add(this.realtime.whiteboardStroke.subscribe(stroke => {
      if (stroke.groupId !== this.activeCallGroupId()) return;
      if (!this.whiteboardOpen()) { this.whiteboardOpen.set(true); setTimeout(() => this.drawWhiteboardStroke(stroke)); }
      else this.drawWhiteboardStroke(stroke);
    }));
    this.realtimeSubscriptions.add(this.realtime.whiteboardCleared.subscribe(groupId => { if (groupId === this.activeCallGroupId()) this.clearWhiteboardCanvas(); }));
    void this.realtime.connect();
  }

  ngOnDestroy(): void {
    const groupId = this.selectedGroup()?.groupId;
    if (groupId) void this.realtime.leaveGroup(groupId);
    if (this.typingTimer) clearTimeout(this.typingTimer);
    this.remoteTypingTimers.forEach(timer => clearTimeout(timer));
    this.voiceRecorder?.stop(); this.voiceStream?.getTracks().forEach(track => track.stop());
    this.stopLiveLocation();
    if (this.callNoticeTimer) clearTimeout(this.callNoticeTimer);
    Object.values(this.mediaUrls()).forEach(url => URL.revokeObjectURL(url));
    this.closeAttachmentPreview();
    this.emojiDialog?.remove(); this.emojiDialog = undefined;
    void this.endCall();
    this.realtimeSubscriptions.unsubscribe();
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardShortcut(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.menuOpen.set(false); this.composerToolsOpen.set(false); this.selectedMessageId.set(null); this.selectedThreadRoot.set(null);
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

  @HostListener('document:visibilitychange')
  handleVisibilityChange(): void {
    if (document.hidden) { try { if (localStorage.getItem('workspace-chat-passcode-hash')) this.chatLocked.set(true); } catch { /* Optional local lock. */ } }
  }

  @HostListener('window:online')
  handleNetworkOnline(): void { this.networkOnline.set(true); void this.realtime.connect(); void this.flushOfflineOutbox(); }

  @HostListener('window:offline')
  handleNetworkOffline(): void { this.networkOnline.set(false); }

  filteredGroups(): GroupItem[] {
    const term = this.search.trim().toLowerCase();
    const visible = this.groups()
      .filter(group => this.showArchived() ? this.conversationPreferences()[group.groupId]?.isArchived : !this.conversationPreferences()[group.groupId]?.isArchived)
      .filter(group => !term || group.name.toLowerCase().includes(term))
      .sort((left, right) => Number(this.conversationPreferences()[right.groupId]?.isPinned) - Number(this.conversationPreferences()[left.groupId]?.isPinned));
    const children = new Map<number, GroupItem[]>();
    visible.filter(group => group.parentOrganizationGroupId).forEach(group => children.set(group.parentOrganizationGroupId!, [...(children.get(group.parentOrganizationGroupId!) || []), group]));
    const ordered = visible.filter(group => !group.parentOrganizationGroupId).flatMap(group => [group, ...(children.get(group.groupId) || [])]);
    return [...ordered, ...visible.filter(group => !ordered.some(item => item.groupId === group.groupId))];
  }

  toggleArchivedChats(): void { this.showArchived.update(value => !value); }
  toggleComposerTools(): void { this.composerToolsOpen.update(value => !value); }

  canPostToSelectedGroup(): boolean {
    const group = this.selectedGroup();
    return !group || !['channel', 'broadcast'].includes(group.privacy) || group.canManageMembers;
  }

  startDirectChat(): void {
    this.api.getGroupInviteCandidates().subscribe({ next: users => {
      const activeUsers = users.filter(user => user.isActive).slice(0, 30);
      if (!activeUsers.length) { window.alert('No available users were found.'); return; }
      const choice = window.prompt(`Start a private chat with:\n${activeUsers.map(user => `${user.fullName} — ${user.email}`).join('\n')}`)?.trim().toLowerCase();
      if (!choice) return;
      const target = activeUsers.find(user => user.email.toLowerCase() === choice) || activeUsers.find(user => user.fullName.toLowerCase() === choice) || activeUsers.find(user => user.email.toLowerCase().includes(choice) || user.fullName.toLowerCase().includes(choice));
      const userId = Number(target?.id);
      if (!target || !Number.isFinite(userId) || userId <= 0) { window.alert('User not found. Enter a displayed name or email address.'); return; }
      this.api.createWorkspaceDirectChat(userId).subscribe({
        next: created => this.api.getGroups(true).subscribe({ next: groups => { this.groups.set(groups); const group = groups.find(item => item.groupId === created.groupId); if (group) this.openGroup(group); } }),
        error: () => window.alert('Unable to start the private conversation.')
      });
    } });
  }

   openGroup(group: GroupItem): void {
     const previousGroupId = this.selectedGroup()?.groupId;
     if (previousGroupId && previousGroupId !== group.groupId) this.stopLiveLocation();
     if (previousGroupId && previousGroupId !== group.groupId) void this.realtime.leaveGroup(previousGroupId);
     this.selectedGroup.set(group); this.mobileChatOpen.set(true); this.detailsOpen.set(false); this.menuOpen.set(false); this.messages.set([]); this.replyingTo.set(null); this.selectedThreadRoot.set(null); this.threadDraft = ''; this.onlineCount.set(0); this.chatView.set('all'); this.clearRemoteTyping();
     try { this.secretChatEnabled.set(group.privacy === 'direct' && localStorage.getItem(`workspace-secret-chat-${group.groupId}`) === 'true'); } catch { this.secretChatEnabled.set(false); }
     void this.realtime.joinGroup(group.groupId);
     this.preference.set(this.conversationPreferences()[group.groupId] || { isMuted: false, isArchived: false, isPinned: false });
     this.api.getWorkspaceChatPreference(group.groupId).subscribe({ next: preference => { this.preference.set(preference); this.conversationPreferences.update(items => ({ ...items, [group.groupId]: preference })); } });
     this.api.getWorkspaceChatCallSessions(group.groupId).subscribe({ next: sessions => this.callSessions.set(sessions) });
     this.reloadMessages();
   }

   private reloadMessages(): void {
     const group = this.selectedGroup(); if (!group) return;
     this.api.getWorkspaceChatMessages(group.groupId).subscribe({ next: messages => {
       this.messages.set(messages);
       messages.filter(message => message.isEndToEndEncrypted).forEach(message => void this.decryptMessage(message));
       messages.filter(message => !message.isMine && !message.isRead)
         .forEach(message => this.api.markWorkspaceChatMessageRead(message.id).subscribe());
     } });
   }

   closeMobileChat(): void { this.mobileChatOpen.set(false); }
   closeChat(): void { const groupId = this.selectedGroup()?.groupId; if (groupId) void this.realtime.leaveGroup(groupId); this.selectedGroup.set(null); this.mobileChatOpen.set(false); this.detailsOpen.set(false); this.menuOpen.set(false); this.selectedThreadRoot.set(null); this.threadDraft = ''; }
   openDetails(): void { this.groupNameDraft = this.selectedGroup()?.name || ''; this.detailsOpen.set(true); this.menuOpen.set(false); }
   closeDetails(): void { this.detailsOpen.set(false); }
   saveGroupInfo(): void {
     const group = this.selectedGroup(); const name = this.groupNameDraft.trim();
     if (!group || !name) return;
     if (!group.canManageMembers) { this.detailsOpen.set(false); return; }
     this.api.updateGroup(group.groupId, { name, about: group.about, isActive: group.isActive, adminEmployeeIds: group.adminEmployeeIds, requireAdminApproval: group.requireAdminApproval, muteByDefault: group.muteByDefault, privacy: group.privacy, color: group.color, groupPhotoDataUrl: group.groupPhotoDataUrl, parentOrganizationGroupId: group.parentOrganizationGroupId })
       .subscribe({ next: updated => { this.selectedGroup.set(updated); this.groups.update(items => items.map(item => item.groupId === updated.groupId ? updated : item)); this.detailsOpen.set(false); } });
   }
   toggleMenu(): void { this.menuOpen.update(open => !open); }
   menuAction(item: string): void {
     this.menuOpen.set(false);
     if (item === 'Group info') this.openDetails();
     if (item === 'Search in chat') this.toggleMessageSearch();
     if (item === 'Group media') this.chatView.set('media');
     if (item === 'Pinned messages') this.chatView.set('pinned');
     if (item === 'Starred messages') this.chatView.set('starred');
     if (item === 'Start webinar') void this.startCall('video', 'webinar');
     if (item === 'Shared wiki') this.manageWiki();
     if (item === 'My contact QR') this.showContactCard();
     if (item === 'AI recap') this.showAiRecap();
     if (item === 'Business tools') void this.manageBusinessTools();
     if (item === 'Secret chat') void this.toggleSecretChat();
     if (item === 'Pin chat') this.updatePreference({ isPinned: !this.preference().isPinned });
     if (item === 'Mute notification') this.updatePreference({ isMuted: !this.preference().isMuted });
     if (item === 'Notifications') this.configureNotifications();
     if (item === 'Archive chat') this.updatePreference({ isArchived: !this.preference().isArchived });
     if (item === 'Disappearing messages') this.configureDisappearingMessages();
     if (item === 'Chat lock') void this.configureChatLock();
     if (item === 'Security & devices') void this.router.navigateByUrl('/account/security');
     if (item === 'Appearance') this.toggleAppearance();
     if (item === 'Accessibility') this.configureAccessibility();
     if (item === 'Keyboard shortcuts') this.showKeyboardShortcuts();
     if (item === 'Language') this.configureLanguage();
     if (item === 'Integrations') this.createAutomation();
     if (item === 'Audit log') this.showAuditLog();
     if (item === 'Cloud backup') void this.manageCloudBackup();
     if (item === 'Export chat') this.exportChat();
     if (item === 'Clear chat') this.clearChat();
   }

  visibleMessages(): WorkspaceChatMessage[] {
    switch (this.chatView()) {
      case 'media': return this.messages().filter(message => message.messageType === 'image' || message.messageType === 'file');
      case 'pinned': return this.messages().filter(message => message.isPinned);
      case 'starred': return this.messages().filter(message => message.isStarred);
      default: return this.messages();
    }
  }

  activeMeetingPoll(): WorkspaceChatMessage | null {
    const items = this.activeCallGroupId() === this.selectedGroup()?.groupId ? this.messages() : this.meetingPollMessages();
    for (let index = items.length - 1; index >= 0; index--) {
      const message = items[index];
      if (message.messageType === 'poll' && message.poll && (!message.scheduledForUtc || Boolean(message.deliveredAtUtc))) return message;
    }
    return null;
  }

  createAutomation(): void {
    const group = this.selectedGroup();
    if (!group) return;
    if (!group.canManageMembers) { window.alert('Only group administrators can manage integrations.'); return; }
    const name = window.prompt('Automation or bot name')?.trim(); if (!name) return;
    this.api.createWorkspaceChatAutomation(group.groupId, name).subscribe({
      next: automation => { void navigator.clipboard?.writeText(automation.webhookUrl); window.alert(`Webhook created and copied to the clipboard.\n\nPOST JSON such as {"text":"Build completed"} to:\n${automation.webhookUrl}\n\nThis secret URL is shown only once.`); },
      error: () => window.alert('Unable to create the integration. The name may already be in use.')
    });
  }

  async manageBusinessTools(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    const action = window.prompt('Business tools: profile, catalog, label, greeting, away, order, or payment', 'profile')?.trim().toLowerCase(); if (!action) return;
    if (action === 'label') { const label = window.prompt('Conversation label (leave blank to remove)', this.preference().businessLabel || '')?.trim(); if (label !== undefined) this.updatePreference({ businessLabel: label }); return; }
    if (action === 'catalog') { this.shareCatalogProduct(); return; }
    if (action === 'order' || action === 'payment') { this.shareBusinessTransaction(action); return; }
    if (!['profile', 'greeting', 'away'].includes(action)) { window.alert('Choose profile, catalog, label, greeting, away, order, or payment.'); return; }
    let profile = await this.loadBusinessProfile(group.groupId);
    if (!group.canManageMembers) {
      if (!profile) { window.alert('This conversation does not have a business profile.'); return; }
      window.alert(`${profile.businessName}${profile.category ? ` · ${profile.category}` : ''}\n${profile.description || ''}\n${profile.email || ''}\n${profile.website || ''}\n${profile.address || ''}`); return;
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
      if (action === 'profile' && window.confirm('Business profile saved. Share it in this chat?')) this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: `${saved.businessName}${saved.category ? `\n${saved.category}` : ''}${saved.description ? `\n${saved.description}` : ''}${saved.website ? `\n${saved.website}` : ''}`, messageType: 'business' }).subscribe({ next: message => this.upsertMessage(message) });
      else window.alert(`${action === 'profile' ? 'Business profile' : `${action} automation`} saved.`);
    } catch { window.alert('Unable to save the business settings. Check the email, HTTPS website, and message lengths.'); }
  }

  private async loadBusinessProfile(groupId: number): Promise<WorkspaceChatBusinessProfile | null> { try { return await firstValueFrom(this.api.getWorkspaceChatBusinessProfile(groupId)); } catch { return null; } }

  private shareCatalogProduct(): void {
    const group = this.selectedGroup(); if (!group) return;
    this.api.getProducts().subscribe({ next: products => {
      const available = products.filter(product => product.isActive !== false).slice(0, 30); if (!available.length) { window.alert('No active catalog products are available.'); return; }
      const choice = Number(window.prompt(`Choose a product:\n${available.map((product, index) => `${index + 1}. ${product.title} · ₹${product.price}`).join('\n')}`, '1')); const product = available[choice - 1]; if (!product) return;
      const price = product.discountPrice > 0 ? product.discountPrice : product.price;
      this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: `${product.title} · ₹${price}`, messageType: 'product', attachmentUrl: `/products/${product.productId}`, attachmentName: product.title }).subscribe({ next: message => this.upsertMessage(message) });
    }, error: () => window.alert('Unable to load the product catalog.') });
  }

  private shareBusinessTransaction(type: 'order' | 'payment'): void {
    const group = this.selectedGroup(); if (!group) return; const orderId = Number(window.prompt(`${type === 'order' ? 'Order' : 'Payment'} ID`)); if (!Number.isInteger(orderId) || orderId <= 0) return;
    const body = type === 'order' ? `Order #${orderId}` : `Payment for order #${orderId}`; const attachmentUrl = `/my-orders?orderId=${orderId}`;
    this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body, messageType: type, attachmentUrl, attachmentName: `Order ${orderId}` }).subscribe({ next: message => this.upsertMessage(message) });
  }

  manageWiki(): void {
    const group = this.selectedGroup(); if (!group) return;
    this.api.getWorkspaceChatWiki(group.groupId).subscribe({ next: pages => {
      const menu = pages.length ? pages.map((page, index) => `${index + 1}. ${page.title} (v${page.version}, ${page.updatedByName})`).join('\n') : 'No shared pages yet.';
      const choice = window.prompt(`Shared wiki\n${menu}\n\nEnter a page number, "new", or "delete 1".`)?.trim().toLowerCase(); if (!choice) return;
      if (choice === 'new') {
        const title = window.prompt('Page title')?.trim(); if (!title) return; const body = window.prompt('Page content')?.trim(); if (!body) return;
        this.api.saveWorkspaceChatWiki({ groupId: group.groupId, title, body }).subscribe({ next: page => window.alert(`Saved ${page.title} version ${page.version}.`), error: () => window.alert('Unable to save the shared page. Its title may already exist.') }); return;
      }
      if (choice.startsWith('delete ')) {
        const page = pages[Number(choice.slice(7)) - 1]; if (!page || !window.confirm(`Delete shared page "${page.title}"?`)) return;
        this.api.deleteWorkspaceChatWiki(page.id).subscribe({ next: () => window.alert('Shared page deleted.'), error: () => window.alert('Only group administrators can delete shared pages.') }); return;
      }
      const page = pages[Number(choice) - 1]; if (!page) { window.alert('Page not found.'); return; }
      const title = window.prompt('Page title', page.title)?.trim(); if (!title) return; const body = window.prompt(`Edit ${page.title} (version ${page.version})`, page.body)?.trim(); if (!body || (title === page.title && body === page.body)) return;
      this.api.saveWorkspaceChatWiki({ groupId: group.groupId, id: page.id, title, body, expectedVersion: page.version }).subscribe({ next: saved => window.alert(`Saved ${saved.title} version ${saved.version}.`), error: error => window.alert(error.status === 409 ? 'Someone updated this page. Open it again before saving.' : 'Unable to save the shared page.') });
    }, error: () => window.alert('Unable to load the shared wiki.') });
  }

  showContactCard(): void {
    this.api.getWorkspaceChatContactCard().subscribe({ next: card => this.contactCard.set(card), error: () => window.alert('Unable to create your contact QR code.') });
  }

  async shareContactCard(card: WorkspaceChatContactCard): Promise<void> {
    const text = `Start a private PristaTech chat with ${card.displayName}`;
    try {
      if (navigator.share) await navigator.share({ title: `${card.displayName} on PristaTech`, text, url: card.deepLink });
      else { await navigator.clipboard.writeText(`${text}\n${card.deepLink}`); window.alert('Contact link copied to the clipboard.'); }
    } catch (error) { if ((error as DOMException)?.name !== 'AbortError') window.alert('Unable to share this contact link.'); }
  }

  showAuditLog(): void {
    const group = this.selectedGroup();
    if (!group) return;
    if (!group.canManageMembers) { window.alert('Only group administrators can view the audit log.'); return; }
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
      error: () => window.alert('Unable to load the audit log. Administrator access is required.')
    });
  }

  showAiRecap(): void {
    const group = this.selectedGroup(); if (!group) return;
    this.api.getWorkspaceChatAssistant(group.groupId, 'recap').subscribe({ next: insight => {
      const actions = insight.actionItems.length ? `\n\nAction items\n• ${insight.actionItems.join('\n• ')}` : '';
      const decisions = insight.decisions.length ? `\n\nDecisions\n• ${insight.decisions.join('\n• ')}` : '';
      const recap = `Conversation recap\n\n${insight.summary}${actions}${decisions}`;
      void navigator.clipboard?.writeText(recap); window.alert(`${recap}\n\nCopied to clipboard.`);
    }, error: () => window.alert('Unable to create a recap right now.') });
  }

  suggestSmartReply(): void {
    const group = this.selectedGroup(); if (!group) return;
    this.api.getWorkspaceChatAssistant(group.groupId, 'reply').subscribe({ next: insight => {
      const choice = window.prompt(`Suggested replies:\n${insight.smartReplies.join('\n')}`)?.trim();
      if (choice) this.draft = choice;
      this.composerToolsOpen.set(false);
    } });
  }

  mediaMessages(): WorkspaceChatMessage[] { return this.messages().filter(message => ['image','gif','sticker','emoji','file','audio','video'].includes(message.messageType)); }

  private updatePreference(changes: Partial<Pick<WorkspaceChatPreference, 'isMuted' | 'isArchived' | 'isPinned' | 'disappearingMessagesHours' | 'notificationLevel' | 'notificationSound' | 'showNotificationPreview' | 'businessLabel'>>): void {
    const groupId = this.selectedGroup()?.groupId; if (!groupId) return;
    this.api.updateWorkspaceChatPreference(groupId, changes).subscribe({ next: preference => {
      this.preference.set(preference);
      this.conversationPreferences.update(items => ({ ...items, [groupId]: preference }));
      if (preference.isArchived && !this.showArchived()) this.closeChat();
    } });
  }

  configureDisappearingMessages(): void {
    const current = this.preference().disappearingMessagesHours || 0;
    const value = window.prompt('Auto-hide messages after how many hours? Enter 0 to disable.', String(current));
    if (value === null) return;
    const hours = Number(value); if (!Number.isInteger(hours) || hours < 0 || hours > 8760) { window.alert('Enter a whole number from 0 to 8760.'); return; }
    this.updatePreference({ disappearingMessagesHours: hours });
  }

  configureNotifications(): void {
    const current = this.preference();
    const level = window.prompt('Notification level: all, priority, or none', current.notificationLevel || 'all')?.trim().toLowerCase();
    if (!level || !['all', 'priority', 'none'].includes(level)) return;
    const sound = window.prompt('Notification sound: default, soft, chime, or none', current.notificationSound || 'default')?.trim().toLowerCase();
    if (!sound || !['default', 'soft', 'chime', 'none'].includes(sound)) return;
    const showNotificationPreview = window.confirm('Show message text in notification previews?');
    this.updatePreference({ notificationLevel: level as WorkspaceChatPreference['notificationLevel'], notificationSound: sound as WorkspaceChatPreference['notificationSound'], showNotificationPreview });
    if (level !== 'none') void this.requestBrowserNotificationPermission();
  }

  toggleAppearance(): void {
    this.darkMode.update(value => !value);
    try { localStorage.setItem('workspace-chat-theme', this.darkMode() ? 'dark' : 'light'); } catch { /* Optional persistence. */ }
  }

  configureAccessibility(): void {
    const percentage = window.prompt('Chat text size from 100% to 150%', String(Math.round(Number(this.fontScale()) * 100)));
    if (percentage === null) return;
    const size = Number(percentage); if (!Number.isInteger(size) || size < 100 || size > 150) { window.alert('Choose a whole-number text size from 100 to 150.'); return; }
    const highContrast = window.confirm('Enable high-contrast colors?');
    const reducedMotion = window.confirm('Reduce animation and motion?');
    this.fontScale.set(String(size / 100)); this.highContrast.set(highContrast); this.reducedMotion.set(reducedMotion);
    try {
      localStorage.setItem('workspace-chat-font-scale', this.fontScale());
      localStorage.setItem('workspace-chat-high-contrast', String(highContrast));
      localStorage.setItem('workspace-chat-reduced-motion', String(reducedMotion));
    } catch { /* Accessibility preferences still apply for the current session. */ }
  }

  showKeyboardShortcuts(): void {
    window.alert('Keyboard shortcuts\n\nCtrl/⌘ + K — Search this conversation\nCtrl/⌘ + Shift + M — Mute or unmute in a call\nCtrl/⌘ + / — Show this help\nEnter — Send message\nShift + Enter — New line\nEscape — Close menus or search');
  }

  async toggleSecretChat(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    if (group.privacy !== 'direct') { window.alert('End-to-end encrypted secret mode is available only in one-to-one chats.'); return; }
    const enabled = !this.secretChatEnabled();
    if (enabled) {
      try {
        await this.ensureEncryptionDevice();
        const recipients = await firstValueFrom(this.api.getWorkspaceChatEncryptionRecipients(group.groupId));
        if (new Set(recipients.map(item => item.userId)).size < 2) { window.alert('The other participant must open this direct chat once to register an encryption key.'); return; }
      } catch { window.alert('Secret chat setup is unavailable on this browser or connection.'); return; }
    }
    this.secretChatEnabled.set(enabled);
    try { localStorage.setItem(`workspace-secret-chat-${group.groupId}`, String(enabled)); } catch { /* The setting still applies to this session. */ }
  }

  private async ensureEncryptionDevice(): Promise<void> {
    if (!window.isSecureContext || !crypto.subtle || !window.indexedDB) throw new Error('Secure browser storage is unavailable.');
    const identity = await this.chatCrypto.ensureDeviceIdentity();
    await firstValueFrom(this.api.registerWorkspaceChatDeviceKey(identity));
  }

  async configureChatLock(): Promise<void> {
    let currentHash = ''; try { currentHash = localStorage.getItem('workspace-chat-passcode-hash') || ''; } catch { window.alert('Local chat lock storage is unavailable in this browser.'); return; }
    if (!currentHash) {
      const passcode = window.prompt('Create a chat passcode (4–32 characters)') || ''; if (passcode.length < 4 || passcode.length > 32) { if (passcode) window.alert('Use a passcode between 4 and 32 characters.'); return; }
      const confirmation = window.prompt('Confirm the new chat passcode') || ''; if (confirmation !== passcode) { window.alert('The passcodes do not match.'); return; }
      localStorage.setItem('workspace-chat-passcode-hash', await this.hashPasscode(passcode)); this.unlockPasscode = ''; this.chatLocked.set(true); return;
    }
    const action = window.prompt(`Chat lock: enter lock, change, biometric, or disable${this.biometricAvailable() ? '\nBiometric unlock is enrolled on this device.' : ''}`, 'lock')?.trim().toLowerCase(); if (!action) return;
    if (action === 'lock') { this.unlockPasscode = ''; this.unlockError.set(''); this.chatLocked.set(true); return; }
    if (action === 'biometric') { await this.enrollBiometricUnlock(); return; }
    if (action !== 'change' && action !== 'disable') { window.alert('Enter lock, change, biometric, or disable.'); return; }
    const existing = window.prompt('Enter the current chat passcode') || ''; if (await this.hashPasscode(existing) !== currentHash) { window.alert('Incorrect chat passcode.'); return; }
    if (action === 'disable') { localStorage.removeItem('workspace-chat-passcode-hash'); localStorage.removeItem('workspace-chat-biometric-id'); this.biometricAvailable.set(false); this.chatLocked.set(false); return; }
    const replacement = window.prompt('Enter a new passcode (4–32 characters)') || ''; if (replacement.length < 4 || replacement.length > 32) { window.alert('Use a passcode between 4 and 32 characters.'); return; }
    const confirmation = window.prompt('Confirm the new chat passcode') || ''; if (confirmation !== replacement) { window.alert('The passcodes do not match.'); return; }
    localStorage.setItem('workspace-chat-passcode-hash', await this.hashPasscode(replacement)); window.alert('Chat passcode updated.');
  }

  async unlockChat(): Promise<void> {
    let expected = ''; try { expected = localStorage.getItem('workspace-chat-passcode-hash') || ''; } catch { /* handled below */ }
    if (!expected) { this.chatLocked.set(false); return; }
    if (await this.hashPasscode(this.unlockPasscode) !== expected) { this.unlockError.set('Incorrect passcode.'); this.unlockPasscode = ''; return; }
    this.unlockPasscode = ''; this.unlockError.set(''); this.chatLocked.set(false);
  }

  async unlockWithBiometrics(): Promise<void> {
    let credentialId = ''; try { credentialId = localStorage.getItem('workspace-chat-biometric-id') || ''; } catch { /* handled below */ }
    if (!credentialId || !window.PublicKeyCredential) { this.biometricAvailable.set(false); this.unlockError.set('Biometric unlock is not enrolled on this device.'); return; }
    try {
      const credential = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: this.fromBase64Url(credentialId) }], userVerification: 'required', timeout: 60000 } });
      if (!credential) throw new Error('Device verification was cancelled.');
      this.unlockPasscode = ''; this.unlockError.set(''); this.chatLocked.set(false);
    } catch (error) { this.unlockError.set(error instanceof Error && error.name === 'NotAllowedError' ? 'Device verification was cancelled.' : 'Unable to verify this device. Use your passcode instead.'); }
  }

  private async enrollBiometricUnlock(): Promise<void> {
    if (!window.isSecureContext || !window.PublicKeyCredential || !await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) { window.alert('Fingerprint, face, or device unlock requires a supported browser on HTTPS or localhost.'); return; }
    try {
      const credential = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'PristaTech' },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'workspace-chat-user', displayName: 'PristaTech Chat User' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'discouraged', userVerification: 'required' },
        timeout: 60000, attestation: 'none'
      } }) as PublicKeyCredential | null;
      if (!credential) return;
      localStorage.setItem('workspace-chat-biometric-id', this.toBase64Url(credential.rawId)); this.biometricAvailable.set(true); window.alert('Biometric/device unlock is enabled for chat on this browser.');
    } catch (error) { window.alert(error instanceof Error && error.name === 'NotAllowedError' ? 'Biometric enrollment was cancelled.' : 'Unable to enroll biometric/device unlock.'); }
  }

  private async refreshBiometricAvailability(): Promise<void> {
    try { this.biometricAvailable.set(Boolean(localStorage.getItem('workspace-chat-biometric-id')) && window.isSecureContext && Boolean(window.PublicKeyCredential) && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); }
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
    if (!choice || !languages[choice]) { if (choice) window.alert('Choose one of the displayed language codes.'); return; }
    this.interfaceLanguage.set(choice); document.documentElement.lang = choice; document.documentElement.dir = choice === 'ar-SA' ? 'rtl' : 'ltr';
    try { localStorage.setItem('workspace-chat-language', choice); } catch { /* Optional persistence. */ }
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
    if (message.isSilent || preference.isMuted || preference.notificationLevel === 'none') return;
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
    notification.onclick = () => { window.focus(); notification.close(); };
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
        if (current.display === 'prompt' || current.display === 'prompt-with-rationale') await LocalNotifications.requestPermissions();
      } catch { /* Native notification permission remains optional. */ }
      return;
    }
    if (!('Notification' in window) || Notification.permission !== 'default') return;
    try { await Notification.requestPermission(); } catch { /* Browser notifications remain optional. */ }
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

  private exportChat(): void {
    const group = this.selectedGroup(); if (!group) return;
    this.api.exportWorkspaceChat(group.groupId).subscribe({ next: blob => {
      const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${group.name}-chat.txt`; anchor.click(); URL.revokeObjectURL(url);
    } });
  }

  private async manageCloudBackup(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    const action = window.prompt('Encrypted cloud backup: enter backup, restore, or delete', 'backup')?.trim().toLowerCase(); if (!action) return;
    if (action === 'delete') {
      if (!window.confirm(`Delete your encrypted cloud backup of ${group.name}?`)) return;
      this.api.deleteWorkspaceChatCloudBackup(group.groupId).subscribe({ next: () => window.alert('Cloud backup deleted.'), error: () => window.alert('Unable to delete the cloud backup.') }); return;
    }
    if (action !== 'backup' && action !== 'restore') { window.alert('Enter backup, restore, or delete.'); return; }
    const passphrase = window.prompt(`${action === 'backup' ? 'Create' : 'Enter'} the backup passphrase (minimum 8 characters). This passphrase is never sent to the server.`) || '';
    if (passphrase.length < 8) { window.alert('The backup passphrase must contain at least 8 characters.'); return; }
    try {
      if (action === 'backup') {
        const exportBlob = await firstValueFrom(this.api.exportWorkspaceChat(group.groupId));
        const plain = await exportBlob.arrayBuffer();
        const salt = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await this.deriveBackupKey(passphrase, salt);
        const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
        const saved = await firstValueFrom(this.api.saveWorkspaceChatCloudBackup(group.groupId, this.bytesToBase64(new Uint8Array(encrypted)), this.bytesToBase64(salt), this.bytesToBase64(iv)));
        window.alert(`Encrypted cloud backup saved ${new Date(saved.updatedAtUtc).toLocaleString()}. Keep your passphrase safe; it cannot be recovered.`);
      } else {
        const backup = await firstValueFrom(this.api.getWorkspaceChatCloudBackup(group.groupId));
        const salt = this.base64ToBytes(backup.salt); const iv = this.base64ToBytes(backup.iv);
        const key = await this.deriveBackupKey(passphrase, salt);
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, this.base64ToBytes(backup.encryptedPayload));
        const url = URL.createObjectURL(new Blob([plain], { type: 'text/plain;charset=utf-8' })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${group.name}-restored-${new Date(backup.updatedAtUtc).toISOString().slice(0, 10)}.txt`; anchor.click(); URL.revokeObjectURL(url);
      }
    } catch (error) { window.alert(action === 'restore' ? 'Restore failed. Check the passphrase and try again.' : 'Unable to create the encrypted cloud backup.'); }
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

  closeMessageSearch(): void {
    this.messageSearchOpen.set(false);
    this.messageSearch = '';
    this.searchMessages();
  }

  searchMessages(): void {
    const group = this.selectedGroup();
    if (!group) return;
    this.api.getWorkspaceChatMessages(group.groupId, this.messageSearch).subscribe({ next: messages => this.messages.set(messages) });
  }

  handleMessageLogClick(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target.closest('.hashtag') : null;
    const hashtag = target?.textContent?.trim();
    if (!hashtag?.startsWith('#')) return;
    this.messageSearch = hashtag; this.messageSearchOpen.set(true); this.searchMessages();
  }

  toggleMessageActions(messageId: number): void {
    this.selectedMessageId.update(current => current === messageId ? null : messageId);
  }

  replyTo(message: WorkspaceChatMessage): void {
    this.replyingTo.set(message);
    this.selectedMessageId.set(null);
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
    }, error: () => window.alert('The complete thread could not be loaded. Showing messages already on this device.') });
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
    return result.sort((left, right) => new Date(left.sentAtUtc).getTime() - new Date(right.sentAtUtc).getTime());
  }

  async sendThreadReply(): Promise<void> {
    const group = this.selectedGroup(); const root = this.selectedThreadRoot(); const body = this.threadDraft.trim(); if (!group || !root || !body) return;
    this.threadDraft = '';
    await this.dispatchTextMessage(group, body, root.id, () => { this.threadDraft = body; });
  }

  cancelReply(): void { this.replyingTo.set(null); }

  reactTo(message: WorkspaceChatMessage, emoji: string): void {
    this.api.toggleWorkspaceChatReaction(message.id, emoji).subscribe({ next: updated => this.upsertMessage(updated) });
    this.selectedMessageId.set(null);
  }

  toggleStar(message: WorkspaceChatMessage): void {
    this.api.toggleWorkspaceChatStar(message.id).subscribe({ next: updated => this.upsertMessage(updated) });
    this.selectedMessageId.set(null);
  }

  reportMessage(message: WorkspaceChatMessage): void {
    const reason = window.prompt('Why are you reporting this message?')?.trim();
    if (!reason) return;
    this.api.reportWorkspaceChatMessage(message.id, message.senderUserId, reason).subscribe({ next: () => window.alert('Report submitted for review.') });
    this.selectedMessageId.set(null);
  }

  blockSender(message: WorkspaceChatMessage): void {
    if (!window.confirm(`Block ${message.senderName}? Their messages will be hidden from your chat.`)) return;
    this.api.toggleWorkspaceChatBlock(message.senderUserId).subscribe({ next: result => {
      if (result.blocked) this.messages.update(items => items.filter(item => item.senderUserId !== message.senderUserId));
    } });
    this.selectedMessageId.set(null);
  }

  togglePin(message: WorkspaceChatMessage): void {
    this.api.toggleWorkspaceChatPin(message.id).subscribe({ next: updated => this.upsertMessage(updated) });
    this.selectedMessageId.set(null);
  }

  copyMessage(message: WorkspaceChatMessage): void {
    void navigator.clipboard?.writeText(message.decryptedBody || message.body);
    this.selectedMessageId.set(null);
  }

  forwardMessage(message: WorkspaceChatMessage): void {
    const destinations = this.groups().filter(group => group.groupId !== message.groupId);
    if (!destinations.length) { window.alert('There is no other group to forward this message to.'); return; }
    const name = window.prompt(`Forward to group:\n${destinations.map(group => group.name).join('\n')}`)?.trim().toLowerCase();
    if (!name) return;
    const destination = destinations.find(group => group.name.toLowerCase() === name) || destinations.find(group => group.name.toLowerCase().includes(name));
    if (!destination) { window.alert('Group not found.'); return; }
    this.api.forwardWorkspaceChatMessage(message.id, destination.groupId).subscribe({ next: () => window.alert(`Forwarded to ${destination.name}.`) });
    this.selectedMessageId.set(null);
  }

  editMessage(message: WorkspaceChatMessage): void {
    const body = window.prompt('Edit message', message.body)?.trim();
    if (!body || body === message.body) return;
    this.api.updateWorkspaceChatMessage(message.id, body).subscribe({
      next: updated => this.messages.update(items => items.map(item => item.id === updated.id ? updated : item))
    });
    this.selectedMessageId.set(null);
  }

  deleteMessage(message: WorkspaceChatMessage): void {
    if (!window.confirm('Delete this message?')) return;
    this.api.deleteWorkspaceChatMessage(message.id).subscribe({
      next: () => this.messages.update(items => items.filter(item => item.id !== message.id))
    });
    this.selectedMessageId.set(null);
  }

  async startCall(callType: 'audio' | 'video', meetingMode: 'meeting' | 'webinar' = 'meeting'): Promise<void> {
    const group = this.selectedGroup();
    if (!group) return;
    if (!await this.openCall(callType, true, undefined, meetingMode)) return;
    this.api.sendWorkspaceChatMessage({
      groupId: group.groupId,
      body: meetingMode === 'webinar' ? 'Video webinar started' : `${callType === 'video' ? 'Video' : 'Audio'} group call started`,
      messageType: 'call',
      callType,
      callStatus: `${this.meetingAccessCode()}|${meetingMode}`
    }).subscribe({ next: message => this.upsertMessage(message) });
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
    if (!group || !code) { window.alert('The meeting invitation is not ready yet.'); return; }
    const url = new URL('/chat', window.location.origin); url.searchParams.set('groupId', String(group.groupId)); url.searchParams.set('meetingCode', code); url.searchParams.set('callType', this.callType()); url.searchParams.set('meetingMode', this.webinarMode() ? 'webinar' : 'meeting');
    const text = `Join ${group.name} ${this.webinarMode() ? 'webinar' : this.callType() + ' meeting'}. Access code: ${code}`;
    try {
      if (navigator.share) await navigator.share({ title: `${group.name} meeting`, text, url: url.toString() });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); window.alert('Meeting invitation copied to the clipboard.'); }
    } catch (error) { if ((error as DOMException)?.name !== 'AbortError') window.alert('Unable to share the meeting invitation.'); }
  }

  private loadMeetingIntegrations(groupId: number): void {
    this.api.getWorkspaceMeetingIntegrations(groupId).subscribe({ next: integration => this.meetingIntegration.set(integration), error: () => this.meetingIntegration.set(null) });
  }

  private loadMeetingPolls(groupId: number): void {
    if (groupId === this.selectedGroup()?.groupId) { this.meetingPollMessages.set([]); return; }
    this.api.getWorkspaceChatMessages(groupId).subscribe({ next: messages => this.meetingPollMessages.set(messages.filter(message => message.messageType === 'poll')), error: () => this.meetingPollMessages.set([]) });
  }

  async enableDialIn(): Promise<void> {
    const groupId = this.activeCallGroupId(); const integration = this.meetingIntegration(); if (!groupId || !integration?.dialInAvailable) return;
    if (integration.dialInPhoneNumber) { await this.copyDialInDetails(); return; }
    try { this.meetingIntegration.set(await firstValueFrom(this.api.enableWorkspaceMeetingDialIn(groupId))); }
    catch { window.alert('Unable to enable phone dial-in. Ask an administrator to verify the telephony gateway configuration.'); }
  }

  async copyDialInDetails(): Promise<void> {
    const integration = this.meetingIntegration(); if (!integration?.dialInPhoneNumber) return;
    const value = `Dial ${integration.dialInPhoneNumber}\nAccess code: ${integration.dialInAccessCode || ''}`;
    try { await navigator.clipboard.writeText(value); window.alert('Dial-in details copied to the clipboard.'); }
    catch { window.alert(value); }
  }

  async toggleMeetingLiveStream(): Promise<void> {
    const groupId = this.activeCallGroupId(); const integration = this.meetingIntegration(); if (!groupId || !integration?.liveStreamingAvailable) return;
    if (integration.liveStreamStatus === 'live' || integration.liveStreamStatus === 'starting') {
      if (!window.confirm('Stop the public live stream?')) return;
      try { this.meetingIntegration.set(await firstValueFrom(this.api.stopWorkspaceMeetingLiveStream(groupId))); }
      catch { window.alert('Unable to stop the live stream. Check the provider dashboard before trying again.'); }
      return;
    }
    const selected = window.prompt('Stream platform: YouTube or Facebook', 'YouTube')?.trim().toLowerCase();
    if (!selected) return; if (selected !== 'youtube' && selected !== 'facebook') { window.alert('Choose YouTube or Facebook.'); return; }
    const destinationId = window.prompt('Destination channel/page ID (optional; leave blank to use the provider default)')?.trim() || undefined;
    try { this.meetingIntegration.set(await firstValueFrom(this.api.startWorkspaceMeetingLiveStream(groupId, selected, destinationId))); }
    catch { window.alert('Unable to start the live stream. Ask an administrator to verify the media gateway and destination authorization.'); }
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
    }, error: () => window.alert('This contact link is unavailable or belongs to your own account.') });
  }

  private async openCall(type: 'audio' | 'video', isHost = false, accessCode?: string, meetingMode: 'meeting' | 'webinar' = 'meeting'): Promise<boolean> {
    const group = this.selectedGroup(); const groupId = group?.groupId;
    if (!groupId) return false;
    if (this.callOpen()) { window.alert('You already have an active call. End or leave it before joining another call.'); return false; }
    try {
      this.localMedia = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: type === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: this.facingMode } : false });
      this.rawCameraTrack = this.localMedia.getVideoTracks()[0];
      this.activeCallGroupId.set(groupId); this.activeCallName.set(group?.name || 'Call'); this.callType.set(type); this.webinarMode.set(meetingMode === 'webinar'); this.callOpen.set(true); this.microphoneMuted.set(false); this.cameraOff.set(false);
      this.waitingForAdmission.set(false); this.isCallModerator.set(false); this.meetingAccessCode.set(''); this.waitingParticipants.set([]); this.callParticipants.set({}); this.breakoutRooms.set([]); this.currentBreakoutRoom.set('main'); this.breakoutRoster.set([]); this.callOnHold.set(false); this.noiseSuppression.set(true); this.videoEffect.set('none');
      const result = await this.realtime.joinCall(groupId, type, accessCode, true, meetingMode);
      if (result.error) throw new Error(result.error);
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
      this.rawCameraTrack?.stop(); this.rawCameraTrack = undefined; this.localMedia = undefined; this.callOpen.set(false); this.activeCallGroupId.set(null); this.activeCallName.set('');
      window.alert(error instanceof Error && error.message ? error.message : 'Camera or microphone access is required to join the call.');
      return false;
    }
  }

  private attachLocalVideo(): void {
    setTimeout(() => { const video = document.getElementById('workspace-local-video') as HTMLVideoElement | null; if (video) video.srcObject = this.localMedia || null; });
  }

  private async handleCallAdmission(event: { groupId: number; admitted: boolean; rejected?: boolean; isModerator?: boolean; error?: string; existingParticipants?: WorkspaceCallParticipantInfo[] }): Promise<void> {
    const pending = this.pendingCallRequests.get(event.groupId);
    if (pending) {
      if (!event.admitted) { this.pendingCallRequests.delete(event.groupId); this.pendingSecondCall.set(null); this.joinedCallGroupIds.delete(event.groupId); window.alert(event.error || 'The second call was declined.'); return; }
      await this.activateSecondCall(pending.group, pending.callType, { isModerator: Boolean(event.isModerator), existingParticipants: event.existingParticipants || [], meetingMode: 'meeting' });
      return;
    }
    if (!this.callOpen() || event.groupId !== this.activeCallGroupId()) return;
    if (!event.admitted) { window.alert(event.error || 'Your meeting request was declined.'); await this.endCall(); return; }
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
    catch { window.alert('This participant is no longer waiting.'); }
  }

  async rejectParticipant(connectionId: string): Promise<void> {
    const groupId = this.activeCallGroupId(); if (!groupId) return;
    try { await this.realtime.rejectWaitingParticipant(groupId, connectionId); this.waitingParticipants.update(items => items.filter(item => item.connectionId !== connectionId)); }
    catch { window.alert('This participant is no longer waiting.'); }
  }

  participantName(peerKey: string): string { return this.callParticipants()[peerKey]?.name || 'Participant'; }

  async toggleCoHost(peerKey: string): Promise<void> {
    const participant = this.callParticipants()[peerKey]; const groupId = participant?.groupId; const connectionId = participant?.connectionId;
    if (!groupId || !participant || !connectionId) return;
    try { await this.realtime.setCoHost(groupId, connectionId, !participant.isCoHost); }
    catch { window.alert('Unable to update the co-host role.'); }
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
    const value = window.prompt('Breakout room names separated by commas', this.breakoutRooms().join(', ') || 'Room 1, Room 2')?.trim(); if (!value) return;
    const rooms = value.split(',').map(room => room.trim()).filter(Boolean);
    try { this.breakoutRooms.set(await this.realtime.configureBreakoutRooms(groupId, rooms)); }
    catch { window.alert('Unable to configure breakout rooms.'); }
  }

  async assignBreakoutRoom(peerKeyOrConnectionId: string): Promise<void> {
    const keyedParticipant = this.callParticipants()[peerKeyOrConnectionId]; const connectionId = keyedParticipant?.connectionId || peerKeyOrConnectionId;
    const groupId = keyedParticipant?.groupId || this.activeCallGroupId(); if (!groupId) return;
    if (!this.breakoutRooms().length) await this.configureBreakoutRooms();
    if (!this.breakoutRooms().length) return;
    const participant = keyedParticipant || this.breakoutRoster().find(item => item.connectionId === connectionId);
    const room = window.prompt(`Move ${participant?.name || 'participant'} to:\nmain\n${this.breakoutRooms().join('\n')}`, participant?.roomName || 'main')?.trim(); if (!room) return;
    try { await this.realtime.moveParticipantToBreakout(groupId, connectionId, room); }
    catch { window.alert('Unable to move this participant to the selected room.'); }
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
    if (!available.length) { window.alert('There are no other conversations available for call waiting.'); return; }
    const choice = window.prompt(`Add a call from:\n${available.map((group, index) => `${index + 1}. ${group.name}`).join('\n')}`, '1')?.trim();
    if (!choice) return;
    const target = available[Number(choice) - 1] || available.find(group => group.name.toLowerCase() === choice.toLowerCase());
    if (!target) { window.alert('Choose a conversation from the list.'); return; }
    const code = window.prompt(`Enter the 6-digit meeting code for ${target.name}`)?.trim();
    if (!code || !/^\d{6}$/.test(code)) { if (code) window.alert('Enter the 6-digit meeting code.'); return; }
    const requestedType = window.prompt('Call type: audio or video', this.callType())?.trim().toLowerCase();
    if (requestedType !== 'audio' && requestedType !== 'video') return;
    try {
      if (requestedType === 'video' && !this.localMedia?.getVideoTracks().length) {
        const camera = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: this.facingMode }, audio: false });
        const track = camera.getVideoTracks()[0]; if (track) { this.localMedia?.addTrack(track); this.rawCameraTrack = track; }
      }
      this.pendingCallRequests.set(target.groupId, { group: target, callType: requestedType });
      this.pendingSecondCall.set({ groupId: target.groupId, groupName: target.name });
      const result = await this.realtime.joinCall(target.groupId, requestedType, code, true, 'meeting');
      if (result.error) throw new Error(result.error);
      this.joinedCallGroupIds.add(target.groupId);
      if (result.waiting) { this.callNotice.set(`${target.name} is ringing. Your current call remains active until the host admits you.`); return; }
      await this.activateSecondCall(target, requestedType, result);
    } catch (error) {
      this.pendingCallRequests.delete(target.groupId); this.pendingSecondCall.set(null);
      window.alert(error instanceof Error && error.message ? error.message : 'The second call could not be joined.');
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
    if (!mergeable.length) { window.alert('You must be a host or co-host in both calls before merging them.'); return; }
    const choice = mergeable.length === 1 ? '1' : window.prompt(`Merge with:\n${mergeable.map((call, index) => `${index + 1}. ${call.groupName}`).join('\n')}`, '1')?.trim();
    const secondary = mergeable[Number(choice) - 1]; if (!secondary) return;
    if (!window.confirm(`Merge ${secondary.groupName} into ${this.activeCallName()}? Everyone in both calls will join one conference.`)) return;
    try { await this.realtime.mergeCalls(primaryGroupId, secondary.groupId); }
    catch (error: any) { window.alert(typeof error?.message === 'string' ? error.message : 'The calls could not be merged.'); }
  }

  private async handleCallMerged(event: WorkspaceCallMergeResult): Promise<void> {
    if (!this.joinedCallGroupIds.has(event.primaryGroupId) && !this.joinedCallGroupIds.has(event.secondaryGroupId)) return;
    const wasActive = [event.primaryGroupId, event.secondaryGroupId].includes(this.activeCallGroupId() || 0);
    this.closeCallGroupPeers(event.primaryGroupId); this.closeCallGroupPeers(event.secondaryGroupId);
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
    await this.realtime.leaveCall(groupId); this.joinedCallGroupIds.delete(groupId); this.callContexts.delete(groupId); this.closeCallGroupPeers(groupId);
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
    this.localMedia?.getTracks().forEach(track => track.stop()); this.rawCameraTrack?.stop(); this.rawCameraTrack = undefined; this.localMedia = undefined; this.callOpen.set(false); this.activeCallGroupId.set(null); this.activeCallName.set(''); this.webinarMode.set(false); this.screenSharing.set(false); this.handRaised.set(false); this.recordingCall.set(false); this.whiteboardOpen.set(false); this.waitingForAdmission.set(false); this.isCallModerator.set(false); this.meetingAccessCode.set(''); this.meetingIntegration.set(null); this.meetingPollMessages.set([]); this.waitingParticipants.set([]); this.callParticipants.set({}); this.breakoutRooms.set([]); this.currentBreakoutRoom.set('main'); this.breakoutRoster.set([]); this.callOnHold.set(false); this.videoEffect.set('none');
    await Promise.all(joinedGroupIds.map(id => this.realtime.leaveCall(id)));
    this.joinedCallGroupIds.clear(); this.callContexts.clear(); this.pendingCallRequests.clear(); this.heldCalls.set([]); this.pendingSecondCall.set(null);
    if (groupId) this.api.getWorkspaceChatCallSessions(groupId).subscribe({ next: sessions => this.callSessions.set(sessions) });
  }

  toggleMicrophone(): void {
    if (this.webinarMode() && !this.isCallModerator()) { window.alert('Webinar attendees are listen-only. Raise your hand to request speaking access.'); return; }
    const muted = !this.microphoneMuted();
    this.localMedia?.getAudioTracks().forEach(track => track.enabled = !muted);
    this.microphoneMuted.set(muted);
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
    } catch { window.alert('Noise suppression controls are unavailable for the selected microphone.'); }
  }

  async selectAudioOutput(): Promise<void> {
    try {
      const outputs = (await navigator.mediaDevices.enumerateDevices()).filter(device => device.kind === 'audiooutput');
      if (!outputs.length) { window.alert('No alternate speaker or Bluetooth output is available.'); return; }
      const choice = window.prompt(`Audio output:\n${outputs.map((device, index) => `${index + 1}. ${device.label || `Speaker ${index + 1}`}`).join('\n')}`, '1');
      const selected = outputs[Math.max(0, Number(choice || 1) - 1)]; if (!selected) return;
      const mediaElements = Array.from(document.querySelectorAll('.call-stage video, .call-stage audio')) as Array<HTMLMediaElement & { setSinkId?: (deviceId: string) => Promise<void> }>;
      const supported = mediaElements.filter(element => typeof element.setSinkId === 'function');
      if (!supported.length) { window.alert('This browser does not support selecting an audio output.'); return; }
      await Promise.all(supported.map(element => element.setSinkId!(selected.deviceId)));
    } catch { window.alert('Unable to switch the speaker output.'); }
  }

  cycleVideoEffect(): void {
    const effects: Array<'none' | 'soft' | 'low-light' | 'mono' | 'background-blur' | 'virtual-background'> = ['none', 'soft', 'low-light', 'mono', 'background-blur', 'virtual-background'];
    void this.setVideoEffect(effects[(effects.indexOf(this.videoEffect()) + 1) % effects.length]);
  }

  selectVirtualBackground(): void {
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp';
    input.onchange = () => { const file = input.files?.[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) { window.alert('Choose a background image smaller than 10 MB.'); return; }
      const url = URL.createObjectURL(file); const image = new Image(); image.onload = () => { if (this.virtualBackgroundUrl) URL.revokeObjectURL(this.virtualBackgroundUrl); this.virtualBackgroundUrl = url; this.virtualBackgroundImage = image; void this.setVideoEffect('virtual-background'); }; image.onerror = () => { URL.revokeObjectURL(url); window.alert('Unable to load that background image.'); }; image.src = url;
    }; input.click();
  }

  private async setVideoEffect(effect: 'none' | 'soft' | 'low-light' | 'mono' | 'background-blur' | 'virtual-background'): Promise<void> {
    if (!this.rawCameraTrack || this.callType() !== 'video') return;
    if (this.screenSharing()) { window.alert('Stop screen sharing before changing the camera effect.'); return; }
    this.videoEffect.set(effect);
    try { await this.startVideoEffectProcessing(); }
    catch { this.videoEffect.set('none'); this.stopVideoEffectProcessing(true); window.alert('This video effect is unavailable on this browser or device.'); }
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
    if (!video || !document.pictureInPictureEnabled) { window.alert('Picture-in-picture is unavailable in this browser.'); return; }
    try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else await video.requestPictureInPicture(); }
    catch { window.alert('Unable to open picture-in-picture.'); }
  }

  toggleCamera(): void {
    if (this.webinarMode() && !this.isCallModerator()) { window.alert('Only webinar hosts and co-hosts can publish video.'); return; }
    const off = !this.cameraOff();
    this.localMedia?.getVideoTracks().forEach(track => track.enabled = !off);
    if (this.rawCameraTrack) this.rawCameraTrack.enabled = !off;
    this.cameraOff.set(off);
  }

  async switchCamera(): Promise<void> {
    if (this.callType() !== 'video') return;
    try {
      const effect = this.videoEffect(); this.stopVideoEffectProcessing(true); this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: this.facingMode }, audio: false });
      const nextTrack = stream.getVideoTracks()[0]; const previousTrack = this.rawCameraTrack;
      for (const peer of this.peers.values()) await peer.getSenders().find(sender => sender.track?.kind === 'video')?.replaceTrack(nextTrack);
      if (previousTrack && this.localMedia) { this.localMedia.removeTrack(previousTrack); previousTrack.stop(); } this.rawCameraTrack = nextTrack; if (this.localMedia && !this.localMedia.getVideoTracks().includes(nextTrack)) this.localMedia.addTrack(nextTrack);
      const video = document.getElementById('workspace-local-video') as HTMLVideoElement | null; if (video) video.srcObject = this.localMedia || null;
      if (effect !== 'none') await this.startVideoEffectProcessing();
    } catch { window.alert('Unable to switch cameras on this device.'); }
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
    if (!Recognition) { window.alert('Live captions are not supported by this browser.'); return; }
    const recognition = new Recognition(); recognition.continuous = true; recognition.interimResults = true; recognition.lang = document.documentElement.lang || navigator.language || 'en-US';
    recognition.onresult = event => {
      let interim = '';
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index]; const transcript = result[0]?.transcript?.trim() || '';
        if (result.isFinal && transcript) {
          const groupId = this.activeCallGroupId();
          if (groupId) void this.realtime.sendLiveCaption(groupId, transcript, recognition.lang || 'auto');
          this.processLiveCaption('You', transcript, recognition.lang || 'auto');
        } else interim += `${transcript} `;
      }
      if (interim.trim()) this.liveCaption.set(interim.trim().slice(0, 500));
    };
    recognition.onerror = () => { this.captionsEnabled.set(false); };
    recognition.onend = () => { if (this.captionsEnabled()) { try { recognition.start(); } catch { this.captionsEnabled.set(false); } } };
    this.speechRecognition = recognition; this.callTranscript = []; this.captionsEnabled.set(true);
    try { recognition.start(); } catch { this.captionsEnabled.set(false); window.alert('Unable to start live captions.'); }
  }

  async configureLiveTranslation(): Promise<void> {
    if (this.translationLanguage() !== 'off') { this.translationLanguage.set('off'); return; }
    const target = window.prompt('Translate captions to a language code (examples: en, es, fr, de, hi, ta, te, ja).', this.interfaceLanguage().split('-')[0])?.trim().toLowerCase();
    if (!target) return;
    if (!/^[a-z]{2,3}(-[a-z]{2,4})?$/.test(target)) { window.alert('Enter a valid language code such as en, hi, ta, or fr.'); return; }
    try {
      const status = await firstValueFrom(this.api.getWorkspaceTranslationStatus());
      if (!status.enabled) { window.alert('Live translation needs an administrator-configured translation provider. Live captions remain available without translation.'); return; }
      this.translationLanguage.set(target);
      if (!this.captionsEnabled()) this.toggleLiveCaptions();
    } catch { window.alert('Unable to check the live translation service.'); }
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

  saveMeetingNotes(): void {
    const group = this.groups().find(item => item.groupId === this.activeCallGroupId()) || this.selectedGroup(); const transcript = this.callTranscript.join('\n').trim();
    if (!group || !transcript) return;
    this.api.getWorkspaceChatAssistant(group.groupId, 'meeting', transcript).subscribe({ next: insight => {
      const actions = insight.actionItems.length ? `\n\nAction items\n- ${insight.actionItems.join('\n- ')}` : '';
      const decisions = insight.decisions.length ? `\n\nDecisions\n- ${insight.decisions.join('\n- ')}` : '';
      this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: `Meeting notes\n\n${insight.summary}${actions}${decisions}`, messageType: 'text' }).subscribe({ next: message => this.upsertMessage(message) });
    }, error: () => window.alert('Unable to generate meeting notes.') });
  }

  toggleCallRecording(): void {
    if (this.callRecorder?.state === 'recording') { this.callRecorder.stop(); return; }
    if (!window.confirm('Start recording? Everyone in this call will be notified.')) return;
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
    } catch { window.alert('Call recording is not supported by this browser.'); }
  }

  private saveCallRecording(blob: Blob): void {
    const group = this.groups().find(item => item.groupId === this.activeCallGroupId()) || null; const fileName = `group-call-${new Date().toISOString().replace(/[:.]/g, '-')}.webm`;
    const download = () => { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = fileName; anchor.click(); URL.revokeObjectURL(url); };
    if (!group || !window.confirm('Save this recording securely to the group chat? Choose Cancel to download it only on this device.')) { download(); return; }
    const file = new File([blob], fileName, { type: blob.type || 'video/webm' });
    this.api.uploadWorkspaceChatFile(group.groupId, file).subscribe({ next: upload => {
      this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: 'Meeting recording', messageType: 'video', attachmentUrl: upload.attachmentUrl, attachmentName: upload.attachmentName })
        .subscribe({ next: message => this.upsertMessage(message), error: () => { window.alert('The recording uploaded but could not be posted. A local copy will be downloaded.'); download(); } });
    }, error: () => { window.alert(blob.size > 250 * 1024 * 1024 ? 'Cloud recordings are limited to 250 MB. A local copy will be downloaded.' : 'Cloud upload failed. A local copy will be downloaded.'); download(); } });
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
    const peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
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

  scheduleMeeting(): void {
    const group = this.selectedGroup();
    if (!group) return;
    const scheduledFor = window.prompt('Meeting date and time (for example 2026-08-03 15:00)');
    if (!scheduledFor?.trim()) return;
    const start = new Date(scheduledFor); if (Number.isNaN(start.getTime()) || start <= new Date()) { window.alert('Choose a valid future date and time.'); return; }
    const end = new Date(start.getTime() + 60 * 60 * 1000); const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PristaTech//Workspace Chat//EN','BEGIN:VEVENT',`UID:${crypto.randomUUID()}@pristatech`,`DTSTAMP:${stamp(new Date())}`,`DTSTART:${stamp(start)}`,`DTEND:${stamp(end)}`,`SUMMARY:${group.name.replace(/[\n,;]/g, ' ')} meeting`,`DESCRIPTION:Open PristaTech Chat to join ${group.name.replace(/[\n,;]/g, ' ')}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${group.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-meeting.ics`; anchor.click(); URL.revokeObjectURL(url);
    this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: `Meeting scheduled for ${start.toLocaleString()}` })
      .subscribe({ next: message => this.upsertMessage(message) });
  }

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
    if (files.length) this.shareFiles(files);
    input.value = '';
  }

  allowFileDrop(event: DragEvent): void { if (event.dataTransfer?.types.includes('Files')) event.preventDefault(); }

  handleFileDrop(event: DragEvent): void {
    event.preventDefault(); const files = Array.from(event.dataTransfer?.files || []); if (files.length) this.shareFiles(files);
  }

  private shareFiles(files: File[]): void {
    const caption = window.prompt(files.length > 1 ? 'Album caption (optional)' : 'Caption (optional)')?.trim() || undefined;
    const albumId = files.length > 1 ? crypto.randomUUID() : undefined;
    files.forEach(file => this.uploadSharedFile(file, albumId, caption));
  }

  private uploadSharedFile(file: File, albumId?: string, caption?: string, previousVersionMessageId?: number, messageTypeOverride?: 'gif' | 'sticker' | 'emoji'): void {
    const group = this.selectedGroup(); if (!group) return;
    this.api.uploadWorkspaceChatFile(group.groupId, file).subscribe({ next: upload => {
      this.api.sendWorkspaceChatMessage({
        groupId: group.groupId,
        body: caption || upload.attachmentName,
        messageType: messageTypeOverride || upload.messageType,
        attachmentUrl: upload.attachmentUrl,
        attachmentName: upload.attachmentName,
        albumId,
        previousVersionMessageId
      }).subscribe({ next: message => this.upsertMessage(message) });
    }, error: () => window.alert(`Unable to upload ${file.name}. Check the file type and 250 MB size limit.`) });
    this.composerToolsOpen.set(false);
  }

  shareRichMedia(event: Event, messageType: 'gif' | 'sticker' | 'emoji'): void {
    const input = event.target as HTMLInputElement; const file = input.files?.[0]; input.value = '';
    if (!file) return;
    if (messageType === 'gif' && file.type !== 'image/gif') { window.alert('Choose an animated GIF file.'); return; }
    if (messageType === 'sticker' && !['image/png', 'image/webp', 'image/gif'].includes(file.type)) { window.alert('Custom stickers must be PNG, WebP, or GIF images.'); return; }
    if (messageType === 'sticker' && file.size > 5 * 1024 * 1024) { window.alert('Custom stickers cannot exceed 5 MB.'); return; }
    if (messageType === 'emoji' && !['image/png', 'image/webp', 'image/gif'].includes(file.type)) { window.alert('Custom emoji must be PNG, WebP, or GIF images.'); return; }
    if (messageType === 'emoji' && file.size > 1024 * 1024) { window.alert('Custom emoji cannot exceed 1 MB.'); return; }
    const label = messageType === 'gif' ? 'GIF' : messageType === 'emoji' ? 'Custom emoji' : 'Sticker';
    const caption = window.prompt(`${label} name (optional)`)?.trim() || label;
    this.uploadSharedFile(file, undefined, caption, undefined, messageType);
  }

  findRichMedia(messageType: 'gif' | 'sticker' | 'emoji'): void {
    const group = this.selectedGroup(); if (!group) return;
    const search = window.prompt(`Search this chat's ${messageType === 'gif' ? 'GIF' : messageType === 'emoji' ? 'custom emoji' : 'sticker'} library (leave blank for recent)`)?.trim(); if (search === undefined) return;
    this.api.getWorkspaceChatMediaLibrary(group.groupId, messageType, search).subscribe({ next: items => {
      if (!items.length) { window.alert(`No matching ${messageType}s yet. Upload one to add it to this chat's library.`); return; }
      const choice = Number(window.prompt(`Choose a ${messageType}:\n${items.slice(0, 20).map((item, index) => `${index + 1}. ${item.body || item.attachmentName}`).join('\n')}`, '1'));
      const selected = items[choice - 1]; if (!selected?.attachmentUrl) return;
      this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: selected.body, messageType, attachmentUrl: selected.attachmentUrl, attachmentName: selected.attachmentName }).subscribe({ next: message => this.upsertMessage(message) });
      this.composerToolsOpen.set(false);
    }, error: () => window.alert(`Unable to search the ${messageType} library.`) });
  }

  async generateAiImage(): Promise<void> {
    const group = this.selectedGroup(); if (!group) return;
    const prompt = window.prompt('Describe the image to generate')?.trim(); if (!prompt) return;
    const orientation = window.prompt('Image shape: square, portrait, or landscape', 'square')?.trim().toLowerCase(); if (!orientation) return;
    const size: '1024x1024' | '1024x1536' | '1536x1024' = orientation === 'portrait' ? '1024x1536' : orientation === 'landscape' ? '1536x1024' : '1024x1024';
    this.composerToolsOpen.set(false);
    try {
      const status = await firstValueFrom(this.api.getWorkspaceImageGenerationStatus());
      if (!status.enabled) { window.alert('AI image generation is not configured by an administrator.'); return; }
      const blob = await firstValueFrom(this.api.generateWorkspaceImage(group.groupId, prompt, size));
      const extension = blob.type === 'image/jpeg' ? 'jpg' : blob.type === 'image/webp' ? 'webp' : 'png';
      this.uploadSharedFile(new File([blob], `ai-image-${Date.now()}.${extension}`, { type: blob.type || 'image/png' }), undefined, prompt.slice(0, 240));
    } catch { window.alert('The AI image could not be generated. Try a different prompt or contact your administrator.'); }
  }

  async editPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement; const file = input.files?.[0]; input.value = '';
    if (!file) return;
    const effect = window.prompt('Photo edit: normal, grayscale, sepia, brighter, rotate-left, rotate-right, crop-square, draw, or compress', 'normal')?.trim().toLowerCase();
    if (!effect) return;
    try {
      const supported = ['normal','grayscale','sepia','brighter','rotate-left','rotate-right','crop-square','draw','compress']; if (!supported.includes(effect)) { window.alert('Choose one of the displayed photo-editing options.'); return; }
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
    } catch { window.alert('This image could not be edited in the browser.'); }
  }

  async trimVideo(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement; const file = input.files?.[0]; input.value = ''; if (!file) return;
    const sourceUrl = URL.createObjectURL(file); const video = document.createElement('video'); video.src = sourceUrl; video.playsInline = true;
    try {
      await new Promise<void>((resolve, reject) => { video.onloadedmetadata = () => resolve(); video.onerror = () => reject(new Error('Video metadata is unavailable.')); });
      const start = Number(window.prompt(`Trim start in seconds (duration ${video.duration.toFixed(1)}s)`, '0')); const end = Number(window.prompt('Trim end in seconds', String(Math.min(video.duration, Math.max(1, video.duration)) .toFixed(1))));
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > video.duration + .1) { window.alert('Choose a valid start and end within the video duration.'); return; }
      const capture = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream;
      if (!capture || typeof MediaRecorder === 'undefined') { window.alert('Video trimming is unavailable in this browser.'); return; }
      video.currentTime = start; await new Promise<void>(resolve => { video.onseeked = () => resolve(); });
      const stream = capture.call(video); const mimeType = ['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(type => MediaRecorder.isTypeSupported(type)) || '';
      const chunks: Blob[] = []; const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const output = new Promise<Blob>((resolve, reject) => { recorder.ondataavailable = item => { if (item.data.size) chunks.push(item.data); }; recorder.onerror = () => reject(new Error('Video encoding failed.')); recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || 'video/webm' })); });
      recorder.start(250); await video.play();
      await new Promise<void>(resolve => { const timer = window.setInterval(() => { if (video.currentTime >= end || video.ended) { window.clearInterval(timer); video.pause(); resolve(); } }, 50); });
      recorder.stop(); const blob = await output; stream.getTracks().forEach(track => track.stop()); if (!blob.size) throw new Error('The trimmed video is empty.');
      const caption = window.prompt('Video caption (optional)')?.trim() || undefined; this.uploadSharedFile(new File([blob], `trimmed-${file.name.replace(/\.[^.]+$/, '')}.webm`, { type: blob.type }), undefined, caption);
    } catch { window.alert('This video could not be trimmed in the browser.'); }
    finally { video.pause(); video.removeAttribute('src'); video.load(); URL.revokeObjectURL(sourceUrl); }
  }

  async toggleVoiceRecording(): Promise<void> {
    if (this.voiceRecorder?.state === 'recording') { this.voiceRecorder.stop(); return; }
    try {
      this.voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.voiceChunks = [];
      this.voiceRecorder = new MediaRecorder(this.voiceStream);
      this.voiceRecorder.ondataavailable = event => { if (event.data.size) this.voiceChunks.push(event.data); };
      this.voiceRecorder.onstop = () => {
        const type = this.voiceRecorder?.mimeType || 'audio/webm';
        const blob = new Blob(this.voiceChunks, { type });
        this.voiceStream?.getTracks().forEach(track => track.stop()); this.voiceStream = undefined; this.recordingVoice.set(false);
        if (blob.size) this.uploadSharedFile(new File([blob], `voice-note-${Date.now()}.webm`, { type }));
      };
      this.voiceRecorder.start(); this.recordingVoice.set(true); this.composerToolsOpen.set(false);
    } catch { window.alert('Microphone access is required to record a voice note.'); }
  }

  shareLocation(): void {
    const group = this.selectedGroup(); if (!group || !navigator.geolocation) { window.alert('Location sharing is unavailable on this device.'); return; }
    navigator.geolocation.getCurrentPosition(position => {
      const latitude = position.coords.latitude.toFixed(6); const longitude = position.coords.longitude.toFixed(6);
      this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: `${latitude}, ${longitude}`, messageType: 'location', attachmentUrl: `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}` })
        .subscribe({ next: message => this.upsertMessage(message) });
      this.composerToolsOpen.set(false);
    }, () => window.alert('Allow location access to share your position.'), { enableHighAccuracy: true, timeout: 10000 });
  }

  toggleLiveLocation(): void {
    if (this.liveLocationSharing()) { this.stopLiveLocation(); return; }
    const group = this.selectedGroup();
    if (!group || !navigator.geolocation) { window.alert('Live location is unavailable on this device.'); return; }
    this.liveLocationGroupId = group.groupId; this.liveLocationMessageId = undefined; this.liveLocationLastUpdate = 0; this.liveLocationCreating = false;
    this.liveLocationWatchId = navigator.geolocation.watchPosition(position => this.publishLiveLocation(position), () => {
      this.stopLiveLocation(); window.alert('Allow location access to share your live position.');
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
    this.liveLocationSharing.set(true); this.composerToolsOpen.set(false);
  }

  stopLiveLocation(): void {
    if (this.liveLocationWatchId != null && navigator.geolocation) navigator.geolocation.clearWatch(this.liveLocationWatchId);
    this.liveLocationWatchId = undefined; this.liveLocationMessageId = undefined; this.liveLocationGroupId = undefined; this.liveLocationCreating = false; this.liveLocationLastUpdate = 0; this.liveLocationSharing.set(false);
  }

  private publishLiveLocation(position: GeolocationPosition): void {
    const groupId = this.liveLocationGroupId; if (!groupId || this.selectedGroup()?.groupId !== groupId) { this.stopLiveLocation(); return; }
    const now = Date.now(); if (this.liveLocationMessageId && now - this.liveLocationLastUpdate < 15000) return;
    const latitude = position.coords.latitude.toFixed(6); const longitude = position.coords.longitude.toFixed(6);
    const body = `Live location · ${latitude}, ${longitude} · updated ${new Date(now).toLocaleTimeString()}`;
    const attachmentUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;
    this.liveLocationLastUpdate = now;
    if (this.liveLocationMessageId) {
      this.api.updateWorkspaceChatMessage(this.liveLocationMessageId, body, attachmentUrl).subscribe({ next: message => this.upsertMessage(message) });
    } else if (!this.liveLocationCreating) {
      this.liveLocationCreating = true;
      this.api.sendWorkspaceChatMessage({ groupId, body, messageType: 'location', attachmentUrl }).subscribe({
        next: message => { this.liveLocationMessageId = message.id; this.liveLocationCreating = false; this.upsertMessage(message); },
        error: () => { this.liveLocationCreating = false; this.stopLiveLocation(); window.alert('Unable to start live-location sharing.'); }
      });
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
          window.alert('Contacts permission is required to choose an address-book contact.');
          return;
        }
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
        if (!detail) { window.alert('The selected contact has no phone number or email address.'); return; }
      } catch (error) {
        if ((error as { message?: string })?.message?.toLowerCase().includes('cancel')) return;
        window.alert('Unable to open contacts. You can enter the contact manually in the web app.');
        return;
      }
    } else {
      name = window.prompt('Contact name')?.trim() || ''; if (!name) return;
      detail = window.prompt('Phone number or email')?.trim() || ''; if (!detail) return;
    }
    this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: `${name}\n${detail}`, messageType: 'contact' }).subscribe({ next: message => this.upsertMessage(message) });
    this.composerToolsOpen.set(false);
  }

  shareCloudDocument(): void {
    const group = this.selectedGroup(); if (!group) return;
    const url = window.prompt('Paste a OneDrive, SharePoint, or Google Drive sharing link')?.trim(); if (!url) return;
    let parsed: URL; try { parsed = new URL(url); } catch { window.alert('Enter a valid sharing link.'); return; }
    const host = parsed.hostname.toLowerCase(); const allowed = ['drive.google.com','docs.google.com','1drv.ms','onedrive.live.com','www.onedrive.com'].includes(host) || host.endsWith('.sharepoint.com');
    if (parsed.protocol !== 'https:' || !allowed) { window.alert('Use an HTTPS sharing link from OneDrive, SharePoint, or Google Drive.'); return; }
    const title = window.prompt('Document title', decodeURIComponent(parsed.pathname.split('/').filter(Boolean).at(-1) || 'Cloud document'))?.trim(); if (!title) return;
    this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: title, messageType: 'cloud', attachmentUrl: parsed.toString(), attachmentName: host }).subscribe({ next: message => this.upsertMessage(message) }); this.composerToolsOpen.set(false);
  }

  shareExternalApp(): void {
    const group = this.selectedGroup(); if (!group) return;
    const url = window.prompt('Paste a public HTTPS link from Power BI, CRM, ERP, Jira, or another connected app')?.trim(); if (!url) return;
    let parsed: URL; try { parsed = new URL(url); } catch { window.alert('Enter a valid application link.'); return; }
    if (parsed.protocol !== 'https:' || ['localhost','127.0.0.1','::1'].includes(parsed.hostname) || parsed.hostname.endsWith('.local')) { window.alert('Use a public HTTPS application link.'); return; }
    const title = window.prompt('Integration card title', parsed.hostname)?.trim(); if (!title) return;
    this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: title, messageType: 'app', attachmentUrl: parsed.toString(), attachmentName: parsed.hostname }).subscribe({ next: message => this.upsertMessage(message) }); this.composerToolsOpen.set(false);
  }

  integrationHost(value: string): string { try { return new URL(value).hostname.replace(/^www\./, ''); } catch { return 'External link'; } }

  createPoll(): void {
    const groupId = this.selectedGroup()?.groupId; if (!groupId) return; this.createPollForGroup(groupId, false);
  }

  createMeetingPoll(): void { const groupId = this.activeCallGroupId(); if (groupId) this.createPollForGroup(groupId, true); }

  private createPollForGroup(groupId: number, meetingPoll: boolean): void {
    const question = window.prompt('Poll question')?.trim(); if (!question) return;
    const value = window.prompt('Options separated by commas')?.trim(); if (!value) return;
    const options = value.split(',').map(option => option.trim()).filter(Boolean);
    if (options.length < 2) { window.alert('Enter at least two options.'); return; }
    const allowsMultiple = window.confirm('Allow members to choose multiple options?');
    this.api.createWorkspaceChatPoll(groupId, question, options, allowsMultiple).subscribe({ next: message => { if (message.groupId === this.selectedGroup()?.groupId) this.upsertMessage(message); if (meetingPoll || message.groupId === this.activeCallGroupId()) this.meetingPollMessages.update(items => [...items.filter(item => item.id !== message.id), message]); } });
    this.composerToolsOpen.set(false);
  }

  createApproval(): void {
    const group = this.selectedGroup(); if (!group) return;
    const request = window.prompt('What needs approval?')?.trim(); if (!request) return;
    this.api.createWorkspaceChatPoll(group.groupId, `Approval: ${request}`, ['Approve', 'Request changes', 'Reject'], false).subscribe({ next: message => this.upsertMessage(message) });
    this.composerToolsOpen.set(false);
  }

  chooseQuickReply(): void {
    const defaults = ['Thanks for the update.', 'I will review this and follow up.', 'Approved — please proceed.', 'Could you share more details?', 'Let’s discuss this in a meeting.'];
    let saved: string[] = []; try { saved = JSON.parse(localStorage.getItem('workspace-chat-quick-replies') || '[]'); } catch { saved = []; }
    const replies = [...new Set([...saved.filter(item => typeof item === 'string'), ...defaults])].slice(0, 20);
    const choice = window.prompt(`Quick replies:\n${replies.map((reply, index) => `${index + 1}. ${reply}`).join('\n')}\n\nEnter a number, or type a new reply to save it.`)?.trim(); if (!choice) return;
    const index = Number(choice) - 1; const reply = Number.isInteger(index) && replies[index] ? replies[index] : choice; this.draft = reply;
    if (!replies.includes(reply)) { try { localStorage.setItem('workspace-chat-quick-replies', JSON.stringify([reply, ...saved].slice(0, 15))); } catch { /* Optional persistence. */ } }
    this.composerToolsOpen.set(false);
  }

  votePoll(optionId: number): void {
    this.api.voteWorkspaceChatPoll(optionId).subscribe({ next: message => { if (message.groupId === this.selectedGroup()?.groupId) this.upsertMessage(message); if (message.groupId === this.activeCallGroupId()) this.meetingPollMessages.update(items => [...items.filter(item => item.id !== message.id), message]); } });
  }

  createTask(): void {
    const group = this.selectedGroup(); if (!group) return;
    const title = window.prompt('Task title')?.trim(); if (!title) return;
    const description = window.prompt('Task description (optional)')?.trim() || undefined;
    const due = window.prompt('Due date and time (optional, for example 2026-08-03 15:00)')?.trim();
    const parsedDue = due ? new Date(due) : undefined;
    if (parsedDue && Number.isNaN(parsedDue.getTime())) { window.alert('Enter a valid due date and time.'); return; }
    this.api.createWorkspaceChatTask(group.groupId, title, description, parsedDue?.toISOString()).subscribe({ next: message => this.upsertMessage(message) });
    this.composerToolsOpen.set(false);
  }

  toggleTask(taskId: number): void {
    this.api.toggleWorkspaceChatTask(taskId).subscribe({ next: message => this.upsertMessage(message) });
  }

  prepareMedia(message: WorkspaceChatMessage): void {
    if (!message.attachmentUrl) return;
    this.api.downloadWorkspaceChatFile(message.attachmentUrl).subscribe({ next: blob => {
      const previous = this.mediaUrls()[message.id]; if (previous) URL.revokeObjectURL(previous);
      this.mediaUrls.update(items => ({ ...items, [message.id]: URL.createObjectURL(blob) }));
    } });
  }

  previewAttachment(message: WorkspaceChatMessage): void {
    if (!message.attachmentUrl) return;
    this.api.downloadWorkspaceChatFile(message.attachmentUrl).subscribe({ next: blob => {
      this.closeAttachmentPreview();
      const url = URL.createObjectURL(blob); const name = (message.attachmentName || '').toLowerCase();
      const kind: AttachmentPreview['kind'] = blob.type.startsWith('image/') ? 'image' : blob.type.startsWith('video/') ? 'video' : blob.type.startsWith('audio/') ? 'audio' : blob.type === 'application/pdf' || name.endsWith('.pdf') ? 'pdf' : blob.type.startsWith('text/') || /\.(txt|csv|json|md)$/.test(name) ? 'text' : 'other';
      const preview: AttachmentPreview = { message, url, kind, safeUrl: kind === 'pdf' ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : undefined };
      this.attachmentPreview.set(preview);
      if (kind === 'text') void blob.text().then(text => { if (this.attachmentPreview()?.url === url) this.attachmentPreview.set({ ...preview, text: text.slice(0, 500000) }); });
    }, error: () => window.alert('Unable to load this attachment securely.') });
    this.selectedMessageId.set(null);
  }

  closeAttachmentPreview(): void {
    const preview = this.attachmentPreview(); if (preview?.url) URL.revokeObjectURL(preview.url); this.attachmentPreview.set(null);
  }

  uploadNewVersion(message: WorkspaceChatMessage): void {
    const input = document.createElement('input'); input.type = 'file';
    input.onchange = () => { const file = input.files?.[0]; if (file) this.uploadSharedFile(file, undefined, message.body !== message.attachmentName ? message.body : undefined, message.id, message.messageType === 'gif' || message.messageType === 'sticker' || message.messageType === 'emoji' ? message.messageType : undefined); };
    input.click(); this.selectedMessageId.set(null);
  }

  showVersionHistory(message: WorkspaceChatMessage): void {
    this.api.getWorkspaceChatFileVersions(message.id).subscribe({ next: versions => {
      window.alert(`Version history — ${message.attachmentName || message.body}\n\n${versions.map(version => `v${version.fileVersion || 1} · ${version.senderName} · ${new Date(version.sentAtUtc).toLocaleString()}`).join('\n')}`);
    }, error: () => window.alert('Unable to load version history.') });
    this.selectedMessageId.set(null);
  }

  downloadAttachment(message: WorkspaceChatMessage): void {
    if (!message.attachmentUrl) return;
    this.api.downloadWorkspaceChatFile(message.attachmentUrl).subscribe({ next: blob => {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = message.attachmentName || 'attachment';
      anchor.click();
      URL.revokeObjectURL(url);
    } });
  }

  insertDraft(value: string): void {
    this.draft = `${this.draft}${value}`;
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
    const name = window.prompt('Member name')?.trim();
    if (name) this.insertDraft(`@${name.replace(/\s+/g, '')} `);
  }

  toggleBold(): void {
    const text = window.prompt('Bold text')?.trim();
    if (text) this.insertDraft(`**${text}**`);
  }

  insertFormatted(style: 'italic' | 'underline' | 'strike' | 'monospace'): void {
    const value = window.prompt(`${style} text`)?.trim(); if (!value) return;
    const wrappers = { italic: '_', underline: '++', strike: '~~', monospace: '`' } as const;
    this.insertDraft(`${wrappers[style]}${value}${wrappers[style]}`);
  }

  formatMessage(body: string): string {
    const escaped = body
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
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
    if (keyboardEvent.shiftKey) return;
    keyboardEvent.preventDefault();
    this.send();
  }

  scheduleDraftMessage(): void {
    const group = this.selectedGroup(); const body = this.draft.trim();
    if (!group || !body) { window.alert('Type the message before scheduling it.'); return; }
    const value = window.prompt('Send date and time (for example 2026-08-03 15:00)')?.trim(); if (!value) return;
    const scheduled = new Date(value);
    if (Number.isNaN(scheduled.getTime()) || scheduled <= new Date()) { window.alert('Choose a valid future date and time.'); return; }
    this.draft = ''; this.composerToolsOpen.set(false);
    this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body, scheduledForUtc: scheduled.toISOString(), replyToMessageId: this.replyingTo()?.id })
      .subscribe({ next: message => { this.replyingTo.set(null); this.upsertMessage(message); } });
  }

  sendSilentMessage(): void {
    const group = this.selectedGroup(); const body = this.draft.trim();
    if (!group || !body) { window.alert('Type the message before sending it silently.'); return; }
    this.draft = ''; this.composerToolsOpen.set(false);
    this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body, isSilent: true, replyToMessageId: this.replyingTo()?.id })
      .subscribe({ next: message => { this.replyingTo.set(null); this.upsertMessage(message); } });
  }

  send(): void { void this.sendCurrentDraft(); }

  private async sendCurrentDraft(): Promise<void> {
    const group = this.selectedGroup(); const body = this.draft.trim();
    if (!group || !body) return;
    const reply = this.replyingTo(); const replyToMessageId = reply?.id;
    this.draft = '';
    this.replyingTo.set(null);
    if (this.typingTimer) clearTimeout(this.typingTimer);
    void this.realtime.sendTyping(group.groupId, false);
    await this.dispatchTextMessage(group, body, replyToMessageId, () => { this.draft = body; this.replyingTo.set(reply || null); });
  }

  private async dispatchTextMessage(group: GroupItem, body: string, replyToMessageId: number | undefined, restore: () => void): Promise<void> {
    const queued: OfflineChatMessage = { clientMessageId: crypto.randomUUID(), groupId: group.groupId, body, replyToMessageId, queuedAtUtc: new Date().toISOString() };
    if (this.secretChatEnabled()) {
      if (!navigator.onLine) { restore(); window.alert('Secret messages need a connection to retrieve every recipient device key. Your text remains in the composer.'); return; }
      try {
        await this.ensureEncryptionDevice();
        const recipients = await firstValueFrom(this.api.getWorkspaceChatEncryptionRecipients(group.groupId));
        const encryptedEnvelopes = await this.chatCrypto.encrypt(body, recipients);
        const message = await firstValueFrom(this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body: 'End-to-end encrypted message', messageType: 'text', replyToMessageId, clientMessageId: queued.clientMessageId, encryptedEnvelopes }));
        this.upsertMessage(message);
      } catch (error: any) { restore(); window.alert(typeof error?.error === 'string' ? error.error : 'The secret message could not be encrypted for every participant device.'); }
      return;
    }
    if (!navigator.onLine) { this.queueOfflineMessage(queued); return; }
    try {
      const message = await firstValueFrom(this.api.sendWorkspaceChatMessage({ groupId: group.groupId, body, replyToMessageId, clientMessageId: queued.clientMessageId }));
      this.upsertMessage(message);
    } catch (error: any) {
      if (!navigator.onLine || Number(error?.status) === 0) this.queueOfflineMessage(queued);
      else { restore(); window.alert('The message could not be sent. Review it and try again.'); }
    }
  }

  async flushOfflineOutbox(): Promise<void> {
    if (!navigator.onLine || this.flushingOfflineOutbox) return;
    this.flushingOfflineOutbox = true;
    try {
      while (navigator.onLine) {
        const queued = this.readOfflineOutbox(); const message = queued[0]; if (!message) break;
        try {
          const sent = await firstValueFrom(this.api.sendWorkspaceChatMessage({ groupId: message.groupId, body: message.body, replyToMessageId: message.replyToMessageId, clientMessageId: message.clientMessageId }));
          this.writeOfflineOutbox(queued.slice(1)); if (sent.groupId === this.selectedGroup()?.groupId) this.upsertMessage(sent);
        } catch { break; }
      }
    } finally { this.flushingOfflineOutbox = false; this.offlineQueuedCount.set(this.readOfflineOutbox().length); }
  }

  private queueOfflineMessage(message: OfflineChatMessage): void {
    const queued = this.readOfflineOutbox(); if (!queued.some(item => item.clientMessageId === message.clientMessageId)) queued.push(message);
    this.writeOfflineOutbox(queued);
  }

  private loadOfflineOutbox(): void { this.networkOnline.set(navigator.onLine); this.offlineQueuedCount.set(this.readOfflineOutbox().length); }

  private readOfflineOutbox(): OfflineChatMessage[] {
    try {
      const parsed = JSON.parse(localStorage.getItem('workspace-chat-offline-outbox') || '[]');
      return Array.isArray(parsed) ? parsed.filter(item => typeof item?.clientMessageId === 'string' && Number.isInteger(item?.groupId) && typeof item?.body === 'string') : [];
    } catch { return []; }
  }

  private writeOfflineOutbox(messages: OfflineChatMessage[]): void {
    const retained = messages.slice(-100);
    try { localStorage.setItem('workspace-chat-offline-outbox', JSON.stringify(retained)); } catch { window.alert('This browser could not save the offline message. Copy it before leaving this page.'); }
    this.offlineQueuedCount.set(retained.length);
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

  private upsertMessage(message: WorkspaceChatMessage): void {
    message = this.personalizeRealtimeMessage(message);
    this.messages.update(items => {
      const index = items.findIndex(item => item.id === message.id);
      if (index < 0) return [...items, message];
      return items.map(item => item.id === message.id ? message : item);
    });
    if (message.isEndToEndEncrypted && !message.decryptedBody) void this.decryptMessage(message);
  }

  private personalizeRealtimeMessage(message: WorkspaceChatMessage): WorkspaceChatMessage {
    const currentUserId = this.auth.currentUserId();
    return currentUserId > 0 ? { ...message, isMine: message.senderUserId === currentUserId } : message;
  }

  private async decryptMessage(message: WorkspaceChatMessage): Promise<void> {
    const plaintext = await this.chatCrypto.decrypt(message.encryptedEnvelopes || []);
    const decryptedBody = plaintext || '🔒 This secret message was encrypted for another device.';
    this.messages.update(items => items.map(item => item.id === message.id ? { ...item, decryptedBody } : item));
  }

  initials(value: string): string { return value.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'P'; }
  preview(group: GroupItem): string { return group.about || `${group.employeeCount || 0} members active`; }
}
