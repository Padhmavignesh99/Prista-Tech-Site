import { ChangeDetectionStrategy, Component, EventEmitter, input, Output } from '@angular/core';
import { WorkspaceChatMessage } from '../../core/models';

@Component({
  selector: 'app-workspace-chat-message-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!message().isTombstoned) {
      <div class="reaction-strip" role="toolbar" aria-label="React to message" [style.left.px]="reactionLeft()" [style.top.px]="reactionTop()">
        @for (emoji of quickReactions; track emoji) { <button type="button" (click)="react.emit(emoji)" [attr.aria-label]="'React with ' + emoji">{{ emoji }}</button> }
        <button type="button" class="more-reactions" (click)="moreReactions.emit()" aria-label="More reactions"><span class="material-symbols-outlined" aria-hidden="true">add</span></button>
      </div>
    }
    <div class="menu message-actions-menu" role="menu" aria-label="Message actions" [style.left.px]="position()?.left" [style.top.px]="position()?.top" [style.max-height.px]="position()?.maxHeight" (keydown)="handleKeydown($event)">
      <button type="button" role="menuitem" (click)="info.emit()"><span class="material-symbols-outlined">info</span>Message info</button>
      @if (!message().isTombstoned) {
        <button type="button" role="menuitem" (click)="reply.emit()"><span class="material-symbols-outlined">reply</span>Reply</button>
        <button type="button" role="menuitem" (click)="copy.emit()"><span class="material-symbols-outlined">content_copy</span>Copy</button>
        <button type="button" role="menuitem" (click)="forward.emit()"><span class="material-symbols-outlined">forward</span>Forward securely</button>
        <button type="button" role="menuitem" (click)="moreReactions.emit()"><span class="material-symbols-outlined">add_reaction</span>React</button>
        <button type="button" role="menuitem" (click)="pin.emit()"><span class="material-symbols-outlined">push_pin</span>{{ message().isPinned ? 'Unpin' : 'Pin' }}</button>
        <button type="button" role="menuitem" (click)="star.emit()"><span class="material-symbols-outlined">star_outline</span>{{ message().isStarred ? 'Unstar' : 'Star' }}</button>
        <button type="button" role="menuitem" (click)="save.emit()"><span class="material-symbols-outlined">bookmark</span>{{ message().isSaved ? 'Unsave' : 'Save' }}</button>
        @if (message().isMine && message().messageType === 'text') { <button type="button" role="menuitem" (click)="edit.emit()"><span class="material-symbols-outlined">edit</span>Edit</button> }
      }
      <div class="divider" role="separator"></div>
      <button type="button" role="menuitem" class="danger" (click)="deleteForMe.emit()"><span class="material-symbols-outlined">delete</span>Delete for me</button>
      @if (!message().isTombstoned && message().isMine) { <button type="button" role="menuitem" class="danger" (click)="deleteForEveryone.emit()"><span class="material-symbols-outlined">delete_forever</span>Delete for everyone</button> }
    </div>
  `,
  styles: [`
    :host { display: contents; }
    .reaction-strip { position: fixed; z-index: 1401; display: flex; align-items: center; gap: 2px; padding: 5px 8px; border-radius: 24px; background: #fff; box-shadow: 0 5px 20px rgba(11,20,26,.22); }
    .reaction-strip button { display: grid; width: 38px; min-height: 38px; padding: 0; border-radius: 50%; place-items: center; font-size: 22px; }
    .reaction-strip button:hover, .reaction-strip button:focus-visible { background: #f0f2f5; outline: none; transform: scale(1.12); }
    .reaction-strip .more-reactions { color: #111b21; }
    .reaction-strip .more-reactions span { width: auto; color: inherit; font-size: 24px; }
    .menu { position: fixed; z-index: 1400; display: grid; justify-items: stretch; min-width: 272px; overflow-y: auto; padding: 8px 0; border-radius: 10px; background: #fff; box-shadow: 0 5px 20px rgba(11,20,26,.25); }
    .menu button { display: flex !important; align-items: center !important; justify-content: flex-start !important; gap: 15px; width: 100%; min-height: 46px; padding: 10px 20px; border: 0; background: #fff !important; color: #111 !important; font: 16px/1.3 Arial,sans-serif; text-align: left !important; cursor: pointer; }
    .menu button:hover, .menu button:focus-visible { background: #f5f6f6 !important; color: #111 !important; outline: 2px solid #315d80; outline-offset: -2px; }
    .menu button span { width: 26px; flex: 0 0 26px; color: #343b42 !important; font-size: 21px; text-align: left; }
    .menu .danger, .menu .danger span { color: #111 !important; }
    .divider { height: 1px; margin: 6px 0; background: #e9edef; }
  `]
})
export class WorkspaceChatMessageMenuComponent {
  readonly quickReactions = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
  readonly message = input.required<WorkspaceChatMessage>();
  readonly position = input<{ left: number; top: number; maxHeight: number } | null>(null);
  @Output() readonly info = new EventEmitter<void>();
  @Output() readonly reply = new EventEmitter<void>();
  @Output() readonly copy = new EventEmitter<void>();
  @Output() readonly forward = new EventEmitter<void>();
  @Output() readonly react = new EventEmitter<string>();
  @Output() readonly moreReactions = new EventEmitter<void>();
  @Output() readonly pin = new EventEmitter<void>();
  @Output() readonly star = new EventEmitter<void>();
  @Output() readonly save = new EventEmitter<void>();
  @Output() readonly edit = new EventEmitter<void>();
  @Output() readonly deleteForMe = new EventEmitter<void>();
  @Output() readonly deleteForEveryone = new EventEmitter<void>();

  reactionLeft(): number {
    const position = this.position();
    return position ? Math.max(8, Math.min(position.left - 12, window.innerWidth - 302)) : 8;
  }

  reactionTop(): number {
    const position = this.position();
    return position ? Math.max(8, position.top - 54) : 8;
  }

  handleKeydown(event: KeyboardEvent): void {
    const menu = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const buttons = menu ? Array.from(menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')) : [];
    if (!buttons.length) return;
    const activeIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex = activeIndex;
    if (event.key === 'ArrowDown') nextIndex = (activeIndex + 1 + buttons.length) % buttons.length;
    else if (event.key === 'ArrowUp') nextIndex = (activeIndex - 1 + buttons.length) % buttons.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = buttons.length - 1;
    else return;
    event.preventDefault(); buttons[nextIndex]?.focus();
  }
}
