import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountContextService } from '../../core/account-context.service';

@Component({
  selector: 'app-workspace-chat-navigation',
  standalone: true,
  imports: [RouterLink],
  host: {
    class: 'app-rail',
    'aria-label': 'Chat navigation'
  },
  template: `
    <a class="rail-brand" [routerLink]="brandRoute" [attr.aria-label]="accountContext.isGroupAccount() ? 'Open My Group' : 'Go to PristaTech home'" [attr.title]="accountContext.isGroupAccount() ? 'My Group' : 'PristaTech home'">
      <img src="/nav-logo.svg" alt="" />
    </a>
    <a class="rail-item" routerLink="/chat" [class.active]="active() === 'chat'" [attr.aria-current]="active() === 'chat' ? 'page' : null">
      <span class="material-symbols-outlined" aria-hidden="true">chat</span><small>Chat</small>
    </a>
    <a class="rail-item" routerLink="/chat" [queryParams]="{ view: 'groups' }" [class.active]="active() === 'groups'" [attr.aria-current]="active() === 'groups' ? 'page' : null">
      <span class="material-symbols-outlined" aria-hidden="true">groups</span><small>Groups</small>
    </a>
    <a class="rail-item" routerLink="/chat" [queryParams]="{ view: 'calls' }" [class.active]="active() === 'calls'" [attr.aria-current]="active() === 'calls' ? 'page' : null">
      <span class="material-symbols-outlined" aria-hidden="true">call</span><small>Calls</small>
    </a>
    <a class="rail-item" routerLink="/chat" [queryParams]="{ view: 'friends' }" [class.active]="active() === 'friends'" [attr.aria-current]="active() === 'friends' ? 'page' : null">
      <span class="material-symbols-outlined" aria-hidden="true">person_search</span><small>Find friends</small>
    </a>
    <a class="rail-item" routerLink="/chat-brain" [class.active]="active() === 'brain'" [attr.aria-current]="active() === 'brain' ? 'page' : null">
      <span class="material-symbols-outlined" aria-hidden="true">neurology</span><small>Chat Brain</small>
    </a>
    <a class="rail-avatar" routerLink="/chat/settings/profile" [class.active]="active() === 'settings'" aria-label="Open chat profile and settings" title="Profile and settings">
      @if (profileImage()) { <img [src]="profileImage()" alt="" /> } @else { <span>{{ initials() }}</span> }
    </a>
  `,
  styles: [`
    :host{display:flex;flex-direction:column;align-items:center;width:100px;height:100dvh;min-height:0;box-sizing:border-box;background:var(--chat-rail-bg,#e7edf1);border-right:1px solid var(--chat-royal-strong,#cbd7df);overflow:hidden}
    a{text-decoration:none}.rail-brand{display:grid;place-items:center;width:100%;height:100px;flex:0 0 100px;background:#fff;border-bottom:1px solid var(--chat-royal-line,#cbd7df)}.rail-brand img{display:block;width:58px;height:58px;object-fit:contain}
    .rail-item{position:relative;display:grid;place-items:center;align-content:center;gap:5px;width:100%;min-height:82px;color:var(--chat-rail-text,#355d76);font:inherit;box-sizing:border-box}.rail-item .material-symbols-outlined{font-size:28px}.rail-item small{font-size:12px}.rail-item:hover,.rail-item:focus-visible{background:var(--chat-rail-hover,#f4f7f9)}.rail-item.active{color:var(--chat-rail-active,#1f4f6d);background:#fff;box-shadow:none}.rail-item.active::before{content:"";position:absolute;left:9px;top:14px;bottom:14px;width:5px;border-radius:4px;background:var(--chat-rail-active,#1f4f6d)}
    .rail-avatar{display:grid;place-items:center;width:58px;height:58px;margin:auto 0 28px;overflow:hidden;border:2px solid #fff;border-radius:50%;background:var(--chat-royal-soft,#dce8ef);color:var(--chat-royal-strong,#1f4f6d);font-size:13px;font-weight:800;box-shadow:0 1px 5px rgba(23,43,58,.25)}.rail-avatar img{width:100%;height:100%;object-fit:cover}.rail-avatar.active{outline:3px solid #fff;outline-offset:2px}
    a:focus-visible{outline:3px solid #fff;outline-offset:-3px}
    @media(max-width:900px){:host{display:none}}
  `]
})
export class WorkspaceChatNavigationComponent {
  readonly accountContext = inject(AccountContextService);
  readonly active = input<'chat' | 'groups' | 'calls' | 'friends' | 'brain' | 'settings'>('chat');
  readonly profileImage = input('');
  readonly initials = input('ME');

  get brandRoute(): string {
    return this.accountContext.isGroupAccount() ? '/account/groups' : '/';
  }
}
