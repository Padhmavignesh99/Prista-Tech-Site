import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GroupInviteItem, WorkspaceChatContact, WorkspaceChatContactRequest, WorkspaceChatDirectoryUser } from '../../core/models';

export type WorkspaceChatRequestTab = 'search' | 'friends' | 'incoming' | 'sent' | 'groups';

@Component({
  selector: 'app-workspace-chat-request-center', standalone: true, imports: [FormsModule], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="request-center" aria-labelledby="request-center-title" tabindex="-1">
      <header><button type="button" class="back" (click)="close.emit()" aria-label="Back to conversations"><span class="material-symbols-outlined">arrow_back</span></button><div><h2 id="request-center-title">Find friends</h2><p>Find anyone with an active PristaTech account</p></div><button type="button" class="refresh" (click)="reload.emit()" [disabled]="loading" aria-label="Refresh"><span class="material-symbols-outlined">refresh</span></button></header>
      <form class="directory-search" (submit)="runSearch($event)"><span class="material-symbols-outlined">search</span><input [(ngModel)]="query" name="friend-search" type="search" placeholder="Enter exact full name or email" autocomplete="off" aria-label="Search by exact full name or email" /><button type="submit" [disabled]="loading || !query.trim()">Search</button></form>
      <nav class="request-tabs" aria-label="Friend sections"><button type="button" [class.active]="tab === 'search'" (click)="tab='search'">Search</button><button type="button" [class.active]="tab === 'friends'" (click)="tab='friends'">Friends</button><button type="button" [class.active]="tab === 'incoming'" (click)="tab='incoming'">Incoming @if(incomingRequests().length){<b>{{badge(incomingRequests().length)}}</b>}</button><button type="button" [class.active]="tab === 'sent'" (click)="tab='sent'">Sent @if(sentRequests().length){<b>{{badge(sentRequests().length)}}</b>}</button><button type="button" [class.active]="tab === 'groups'" (click)="tab='groups'">Group invites @if(pendingGroupInvites().length){<b>{{badge(pendingGroupInvites().length)}}</b>}</button></nav>
      @if (error) { <div class="state error" role="alert"><span class="material-symbols-outlined">cloud_off</span><p>{{error}}</p><button type="button" (click)="reload.emit()">Try again</button></div> }
      @else if (loading) { <div class="state" role="status"><span class="material-symbols-outlined spin">progress_activity</span><p>Loading...</p></div> }
      @else { <div class="request-list" aria-live="polite">
        @if (friendshipNotice) { <article class="friendship-notice"><span class="avatar">{{initials(friendshipNotice.displayName)}}</span><div><strong>You and {{friendshipNotice.displayName}} are now friends</strong><small>Let’s start chatting.</small></div><button type="button" class="primary" (click)="message.emit(friendshipNotice)">Message</button></article> }
        @if (tab === 'search') {
          @for (user of candidates; track user.userId) { <article><span class="avatar">@if(user.profileImageDataUrl){<img [src]="user.profileImageDataUrl" alt="" />}@else { {{initials(user.displayName)}} }</span><div><strong>{{user.displayName}}</strong><small>{{user.maskedEmail}}</small></div>@if(user.relationshipState === 'friends'){<button type="button" class="primary" (click)="messageDirectory.emit(user)">Message</button>}@else if(user.relationshipState === 'outgoing-pending'){<button type="button" disabled>Request sent</button>}@else if(user.relationshipState === 'incoming-pending'){<button type="button" (click)="tab='incoming'">Respond to request</button>}@else{<button type="button" class="primary" [disabled]="busy === 'friend:' + user.userId" (click)="addFriend.emit(user)">{{busy === 'friend:' + user.userId ? 'Sending...' : 'Add friend'}}</button>}</article>
          } @empty { <div class="state"><span class="material-symbols-outlined">person_search</span><p>{{searchRan ? 'No exact PristaTech user match was found.' : 'Enter a complete name or email address to search.'}}</p></div> }
        } @else if (tab === 'friends') {
          @for(friend of contacts; track friend.userId){<article><span class="avatar">{{initials(friend.displayName)}}</span><div><strong>{{friend.displayName}}</strong><small>{{friend.email}}</small></div><button type="button" class="primary" (click)="message.emit(friend)">Message</button></article>}@empty{<div class="state"><span class="material-symbols-outlined">group</span><p>Your accepted friends will appear here.</p></div>}
        } @else if (tab === 'incoming') {
          @for(request of incomingRequests(); track request.id){<article><span class="avatar">{{initials(request.otherName)}}</span><div><strong>{{request.otherName}}</strong><small>{{request.otherEmail}}</small></div><div class="row-actions"><button type="button" [disabled]="busy === 'individual:' + request.id" (click)="declineIndividual.emit(request)">Decline</button><button type="button" class="primary" [disabled]="busy === 'individual:' + request.id" (click)="acceptIndividual.emit(request)">Accept</button></div></article>}@empty{<div class="state"><span class="material-symbols-outlined">person_check</span><p>No incoming friend requests.</p></div>}
        } @else if (tab === 'sent') {
          @for(request of sentRequests(); track request.id){<article><span class="avatar">{{initials(request.otherName)}}</span><div><strong>{{request.otherName}}</strong><small>{{request.otherEmail}}</small></div><button type="button" [disabled]="busy === 'individual:' + request.id" (click)="cancelIndividual.emit(request)">Cancel request</button></article>}@empty{<div class="state"><span class="material-symbols-outlined">outbox</span><p>No sent requests.</p></div>}
        } @else {
          @for(invite of pendingGroupInvites(); track invite.userInviteId){<article><span class="avatar group"><span class="material-symbols-outlined">group</span></span><div><strong>{{invite.groupName}}</strong><small>Invited by {{invite.invitedBy || 'Group admin'}}</small></div><div class="row-actions"><button type="button" (click)="declineGroup.emit(invite)">Decline</button><button type="button" class="primary" (click)="acceptGroup.emit(invite)">Join</button></div></article>}@empty{<div class="state"><span class="material-symbols-outlined">group_add</span><p>No group invitations.</p></div>}
        }
      </div> }
    </section>`,
  styles: [`
    :host{display:block;height:100%;min-height:0}.request-center{display:grid;grid-template-rows:86px 68px auto minmax(0,1fr);height:100%;background:var(--chat-request-bg,#f5f7f9);color:var(--chat-request-deep,#071426);font-family:Arial,sans-serif}header{display:flex;align-items:center;gap:16px;padding:0 28px;border-bottom:1px solid var(--chat-request-line,#c9ced6);background:var(--chat-request-header-bg,#fff);color:var(--chat-request-header-text,#111);box-shadow:none}header>div{flex:1}h2,p{margin:0}header h2{font-size:27px}header p{margin-top:4px;color:var(--chat-request-header-text,#111);font-size:13px}header button{display:grid;width:42px;height:42px;border:0;border-radius:50%;place-items:center;background:transparent;color:var(--chat-request-header-text,#111)}.back{display:none!important}.directory-search{display:flex;align-items:center;gap:12px;margin:11px 28px;padding-left:14px;border:1px solid var(--chat-request-line,#c9ced6);border-radius:10px;background:#fff}.directory-search input{flex:1;min-width:0;border:0;outline:0;font-size:15px}.directory-search button,.request-list button,.state button{min-height:38px;padding:8px 14px;border:1px solid var(--chat-request-line,#8f959e);border-radius:6px;background:#fff;color:#111;font-weight:700}.directory-search button{align-self:stretch;border:0;border-left:1px solid var(--chat-request-line,#d8dde3);border-radius:0 9px 9px 0;background:#111;color:#fff}.request-tabs{display:flex;overflow-x:auto;padding:0 28px;border-bottom:1px solid var(--chat-request-line,#c9ced6)}.request-tabs button{flex:1;min-width:105px;min-height:54px;border:0;border-bottom:3px solid transparent;background:transparent;font-weight:700;color:#111}.request-tabs button.active{border-bottom-color:#111;color:#111}.request-tabs b{padding:2px 6px;border-radius:10px;background:#111;color:#fff}.request-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;gap:18px;overflow:auto;padding:24px 28px}.request-list article{display:grid;grid-template-columns:58px minmax(0,1fr) auto;align-items:center;gap:13px;min-height:94px;padding:15px;border:1px solid var(--chat-request-line,#c9ced6);border-radius:8px;background:#fff}.request-list article>div{display:grid;gap:4px;min-width:0}.request-list strong,.request-list small{overflow:hidden;text-overflow:ellipsis}.request-list small{color:#111}.avatar{display:grid;width:58px;height:58px;overflow:hidden;border-radius:14px;place-items:center;background:#dfe8ff;color:#111;font-weight:800}.avatar img{width:100%;height:100%;object-fit:cover}.avatar.group{background:#111;color:#fff}.request-list button.primary{border-color:#111;background:#111;color:#fff}.row-actions{display:flex!important;gap:7px}.friendship-notice{grid-column:1/-1!important;border-color:var(--chat-request-line,#77b99b)!important;background:#eef2ff!important}.state{grid-column:1/-1;display:grid;justify-items:center;align-content:center;gap:10px;min-height:190px;color:#111;text-align:center}.state>span{font-size:40px;color:#111}.error{color:#111}.spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
    @media(max-width:900px){.request-center{grid-template-rows:86px 70px auto minmax(0,1fr)}header{padding:0 18px}.back{display:grid!important}.refresh{display:none!important}.directory-search{margin:10px 18px}.request-tabs{padding:0 12px}.request-list{display:block;padding:18px}.request-list article{margin-bottom:12px}.friendship-notice{display:grid!important}}@media(max-width:560px){.request-list article{grid-template-columns:50px minmax(0,1fr)}.avatar{width:50px;height:50px}.request-list article>button,.row-actions{grid-column:2;justify-self:start}}
  `]
})
export class WorkspaceChatRequestCenterComponent implements OnChanges {
  @Input() candidates: WorkspaceChatDirectoryUser[] = [];
  @Input() contacts: WorkspaceChatContact[] = [];
  @Input() individualRequests: WorkspaceChatContactRequest[] = [];
  @Input() groupInvites: GroupInviteItem[] = [];
  @Input() friendshipNotice: WorkspaceChatContact | null = null;
  @Input() searchRan = false;
  @Input() loading = false;
  @Input() error = '';
  @Input() busy: string | null = null;
  @Output() readonly close = new EventEmitter<void>();
  @Output() readonly reload = new EventEmitter<void>();
  @Output() readonly search = new EventEmitter<string>();
  @Output() readonly message = new EventEmitter<WorkspaceChatContact>();
  @Output() readonly messageDirectory = new EventEmitter<WorkspaceChatDirectoryUser>();
  @Output() readonly addFriend = new EventEmitter<WorkspaceChatDirectoryUser>();
  @Output() readonly acceptIndividual = new EventEmitter<WorkspaceChatContactRequest>();
  @Output() readonly declineIndividual = new EventEmitter<WorkspaceChatContactRequest>();
  @Output() readonly cancelIndividual = new EventEmitter<WorkspaceChatContactRequest>();
  @Output() readonly acceptGroup = new EventEmitter<GroupInviteItem>();
  @Output() readonly declineGroup = new EventEmitter<GroupInviteItem>();
  tab: WorkspaceChatRequestTab = 'search'; query = '';
  ngOnChanges(changes: SimpleChanges): void { if (changes['friendshipNotice']?.currentValue) this.tab = 'friends'; }
  incomingRequests(): WorkspaceChatContactRequest[] { return this.individualRequests.filter(item => item.direction === 'incoming'); }
  sentRequests(): WorkspaceChatContactRequest[] { return this.individualRequests.filter(item => item.direction === 'outgoing'); }
  pendingGroupInvites(): GroupInviteItem[] { return this.groupInvites.filter(item => !item.isAccepted); }
  runSearch(event: Event): void { event.preventDefault(); const value = this.query.trim(); if (value) { this.tab = 'search'; this.search.emit(value); } }
  badge(count:number):string{return count>99?'99+':String(count)}
  initials(name:string):string{return name.trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]?.toUpperCase()).join('')||'?'}
}
