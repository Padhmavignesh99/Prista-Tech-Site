import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ApiUser,
  GroupInviteItem,
  WorkspaceChatContact,
  WorkspaceChatContactRequest
} from '../../core/models';

export type WorkspaceChatRequestTab = 'find' | 'individual' | 'group';

@Component({
  selector: 'app-workspace-chat-request-center',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="request-center" aria-labelledby="request-center-title">
      <header>
        <button type="button" class="back" (click)="close.emit()" aria-label="Back to conversations">
          <span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>
        </button>
        <h2 id="request-center-title">New chat</h2>
        <button type="button" class="refresh" (click)="reload.emit()" [disabled]="loading" aria-label="Refresh requests">
          <span class="material-symbols-outlined" [class.spin]="loading" aria-hidden="true">refresh</span>
        </button>
      </header>

      <label class="directory-search">
        <span class="material-symbols-outlined" aria-hidden="true">search</span>
        <input [(ngModel)]="query" name="friend-search" type="search" placeholder="Search name or email" autocomplete="off" />
      </label>

      <nav class="request-tabs" aria-label="New chat sections">
        <button type="button" [class.active]="tab === 'find'" (click)="tab = 'find'">Find friends</button>
        <button type="button" [class.active]="tab === 'individual'" (click)="tab = 'individual'">
          Individual @if (individualRequests.length) { <b>{{ badge(individualRequests.length) }}</b> }
        </button>
        <button type="button" [class.active]="tab === 'group'" (click)="tab = 'group'">
          Groups @if (pendingGroupInvites().length) { <b>{{ badge(pendingGroupInvites().length) }}</b> }
        </button>
      </nav>

      @if (error) {
        <div class="state error" role="alert">
          <span class="material-symbols-outlined" aria-hidden="true">cloud_off</span>
          <p>{{ error }}</p>
          <button type="button" (click)="reload.emit()">Try again</button>
        </div>
      } @else if (loading) {
        <div class="state" role="status">
          <span class="material-symbols-outlined spin" aria-hidden="true">progress_activity</span>
          <p>Loading contacts and requests...</p>
        </div>
      } @else {
        <div class="request-list" aria-live="polite">
          @if (tab === 'find') {
            @if (filteredContacts().length) { <h3>Contacts</h3> }
            @for (friend of filteredContacts(); track friend.userId) {
              <article>
                <span class="avatar">{{ initials(friend.displayName) }}</span>
                <div><strong>{{ friend.displayName }}</strong><small>{{ friend.email }}</small></div>
                <button type="button" class="primary" (click)="message.emit(friend)">Message</button>
              </article>
            }
            @if (filteredCandidates().length) { <h3>People in your workspace</h3> }
            @for (user of filteredCandidates(); track user.id) {
              <article>
                <span class="avatar">{{ initials(user.fullName) }}</span>
                <div><strong>{{ user.fullName }}</strong><small>{{ user.email }}</small></div>
                <button type="button" class="primary" [disabled]="isPending(user.email) || busy === 'friend:' + user.id" (click)="addFriend.emit(user)">
                  {{ isPending(user.email) ? 'Request sent' : busy === 'friend:' + user.id ? 'Sending...' : 'Add friend' }}
                </button>
              </article>
            }
            @if (!filteredContacts().length && !filteredCandidates().length) {
              <div class="state"><span class="material-symbols-outlined" aria-hidden="true">person_search</span><p>{{ query.trim() ? 'No matching workspace users.' : 'No friends or workspace users are available.' }}</p></div>
            }
          } @else if (tab === 'individual') {
            @for (request of filteredIndividualRequests(); track request.id) {
              <article>
                <span class="avatar">{{ initials(request.requesterName) }}</span>
                <div><strong>{{ request.requesterName }}</strong><small>{{ request.requesterEmail }}</small></div>
                <div class="row-actions">
                  <button type="button" [disabled]="busy === 'individual:' + request.id" (click)="declineIndividual.emit(request)">Decline</button>
                  <button type="button" class="primary" [disabled]="busy === 'individual:' + request.id" (click)="acceptIndividual.emit(request)">{{ busy === 'individual:' + request.id ? 'Working...' : 'Accept' }}</button>
                </div>
              </article>
            } @empty {
              <div class="state"><span class="material-symbols-outlined" aria-hidden="true">person_check</span><p>{{ query.trim() ? 'No matching individual requests.' : 'No individual chat requests.' }}</p></div>
            }
          } @else {
            @for (invite of filteredGroupInvites(); track invite.userInviteId) {
              <article>
                <span class="avatar group"><span class="material-symbols-outlined" aria-hidden="true">group</span></span>
                <div><strong>{{ invite.groupName }}</strong><small>Invited by {{ invite.invitedBy || 'Group admin' }}</small></div>
                <div class="row-actions">
                  <button type="button" [disabled]="busy === 'group:' + invite.userInviteId" (click)="declineGroup.emit(invite)">Decline</button>
                  <button type="button" class="primary" [disabled]="busy === 'group:' + invite.userInviteId" (click)="acceptGroup.emit(invite)">{{ busy === 'group:' + invite.userInviteId ? 'Working...' : 'Join' }}</button>
                </div>
              </article>
            } @empty {
              <div class="state"><span class="material-symbols-outlined" aria-hidden="true">group_add</span><p>{{ query.trim() ? 'No matching group requests.' : 'No group chat requests.' }}</p></div>
            }
          }
        </div>
      }
    </section>
  `,
  styles: [`
    :host { display: block; height: 100%; min-height: 0; }
    .request-center { display: grid; grid-template-rows: 72px auto auto minmax(0,1fr); height: 100%; min-height: 0; background: #fff; color: #111b21; font-family: Arial,sans-serif; }
    header { display: flex; align-items: center; gap: 18px; padding: 0 18px; background: #008069; color: #fff; }
    header h2 { flex: 1; margin: 0; font-size: 20px; font-weight: 500; }
    header button { display: grid; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; place-items: center; background: transparent; color: inherit; cursor: pointer; }
    header button:hover, header button:focus-visible { background: rgba(255,255,255,.14); outline: none; }
    .directory-search { display: flex; align-items: center; gap: 14px; height: 40px; margin: 12px 14px; padding: 0 14px; border-radius: 8px; background: #f0f2f5; color: #54656f; }
    .directory-search input { width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: #111b21; font: 14px Arial,sans-serif; }
    .request-tabs { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); padding: 0 10px; border-bottom: 1px solid #e9edef; }
    .request-tabs button { position: relative; min-height: 48px; padding: 8px 5px; border: 0; border-bottom: 3px solid transparent; background: #fff; color: #54656f; font: 600 12px/1.2 Arial,sans-serif; cursor: pointer; }
    .request-tabs button.active { border-bottom-color: #008069; color: #008069; }
    .request-tabs b { display: inline-grid; min-width: 19px; height: 19px; margin-left: 3px; padding: 0 4px; border-radius: 10px; place-items: center; background: #25d366; color: #fff; font-size: 10px; box-sizing: border-box; }
    .request-list { min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
    .request-list h3 { margin: 0; padding: 17px 20px 8px; color: #008069; font-size: 13px; font-weight: 500; }
    article { display: grid; grid-template-columns: 48px minmax(0,1fr) auto; align-items: center; gap: 12px; min-height: 70px; padding: 8px 14px; border-bottom: 1px solid #f0f2f5; }
    article > div:not(.row-actions) { display: grid; min-width: 0; gap: 4px; }
    article strong, article small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    article strong { font-size: 15px; font-weight: 500; }
    article small { color: #667781; font-size: 12px; }
    .avatar { display: grid; width: 48px; height: 48px; border-radius: 50%; place-items: center; background: #dfe5e7; color: #3b4a54; font-size: 14px; font-weight: 600; }
    .avatar.group { background: #00a884; color: #fff; }
    article button, .state button { min-height: 34px; padding: 7px 10px; border: 1px solid #d1d7db; border-radius: 7px; background: #fff; color: #008069; font: 600 12px Arial,sans-serif; cursor: pointer; }
    article button.primary { border-color: #008069; background: #008069; color: #fff; }
    article button:disabled, .state button:disabled { opacity: .55; cursor: default; }
    .row-actions { display: flex; gap: 6px; }
    .state { display: grid; justify-items: center; align-content: center; gap: 10px; min-height: 180px; padding: 24px; color: #667781; text-align: center; }
    .state span { font-size: 38px; color: #8696a0; }
    .state p { margin: 0; font-size: 14px; }
    .state.error { color: #b42318; }
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @media(max-width:520px) { article { grid-template-columns: 44px minmax(0,1fr); } .avatar { width:44px;height:44px; } article > button, .row-actions { grid-column: 2; justify-self: start; } }
  `]
})
export class WorkspaceChatRequestCenterComponent {
  @Input() candidates: ApiUser[] = [];
  @Input() contacts: WorkspaceChatContact[] = [];
  @Input() individualRequests: WorkspaceChatContactRequest[] = [];
  @Input() groupInvites: GroupInviteItem[] = [];
  @Input() pendingEmails: string[] = [];
  @Input() currentUserId = 0;
  @Input() loading = false;
  @Input() error = '';
  @Input() busy: string | null = null;

  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly reload = new EventEmitter<void>();
  @Output() readonly message = new EventEmitter<WorkspaceChatContact>();
  @Output() readonly addFriend = new EventEmitter<ApiUser>();
  @Output() readonly acceptIndividual = new EventEmitter<WorkspaceChatContactRequest>();
  @Output() readonly declineIndividual = new EventEmitter<WorkspaceChatContactRequest>();
  @Output() readonly acceptGroup = new EventEmitter<GroupInviteItem>();
  @Output() readonly declineGroup = new EventEmitter<GroupInviteItem>();

  tab: WorkspaceChatRequestTab = 'find';
  query = '';

  filteredContacts(): WorkspaceChatContact[] {
    const term = this.normalizedQuery();
    return this.contacts.filter(item => !term || this.matches(item.displayName, item.email, term));
  }

  filteredCandidates(): ApiUser[] {
    const term = this.normalizedQuery();
    const contactIds = new Set(this.contacts.map(item => Number(item.userId)));
    const contactEmails = new Set(this.contacts.map(item => item.email.toLowerCase()));
    return this.candidates.filter(user => Number(user.id) !== this.currentUserId && !contactIds.has(Number(user.id)) && !contactEmails.has(user.email.toLowerCase()) && (!term || this.matches(user.fullName, user.email, term))).slice(0, 50);
  }

  filteredIndividualRequests(): WorkspaceChatContactRequest[] {
    const term = this.normalizedQuery();
    return this.individualRequests.filter(item => !term || this.matches(item.requesterName, item.requesterEmail, term));
  }

  pendingGroupInvites(): GroupInviteItem[] { return this.groupInvites.filter(item => !item.isAccepted); }

  filteredGroupInvites(): GroupInviteItem[] {
    const term = this.normalizedQuery();
    return this.pendingGroupInvites().filter(item => !term || this.matches(item.groupName, item.invitedBy || '', term));
  }

  isPending(email: string): boolean { return this.pendingEmails.includes(email.toLowerCase()); }
  badge(count: number): string { return count > 99 ? '99+' : String(count); }

  initials(name: string): string {
    return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || '?';
  }

  private normalizedQuery(): string { return this.query.trim().toLowerCase(); }
  private matches(name: string, email: string, term: string): boolean { return name.toLowerCase().includes(term) || email.toLowerCase().includes(term); }
}
