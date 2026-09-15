import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { WorkspaceChatMessage } from '../../core/models';

export function workspaceChatMessageIsSystem(message: WorkspaceChatMessage): boolean {
  return message.messageType === 'system';
}

export function workspaceChatMessageCountsAsUnread(message: WorkspaceChatMessage): boolean {
  return !workspaceChatMessageIsSystem(message) && !message.isMine && !message.isRead;
}

@Component({
  selector: 'app-workspace-chat-system-message',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="system-event-message" [attr.data-message-id]="message().id" role="status">
      <span>{{ message().body }}</span>
      <time>{{ message().sentAtUtc | date:'shortTime' }}</time>
    </div>
  `,
  styles: [`
    :host { align-self: center; display: block; max-width: min(80%, 560px); }
    .system-event-message { display: flex; align-items: center; gap: 8px; padding: 7px 12px; border: 1px solid var(--chat-system-line,#d8dee5); border-radius: 9px; background: var(--chat-system-bg,#eef1f4); color: var(--chat-system-text,#4b5965); font-size: 12px; line-height: 1.35; text-align: center; box-shadow: none; }
    time { flex: 0 0 auto; color: var(--chat-system-text,#74808a); font-size: 10px; }
    @media (max-width: 900px) { :host { max-width: 90%; } .system-event-message { font-size: 11px; } }
  `]
})
export class WorkspaceChatSystemMessageComponent {
  readonly message = input.required<WorkspaceChatMessage>();
}
