import { Component, OnChanges, OnDestroy, SimpleChanges, computed, inject, input, output, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { WorkspaceChatMessage, WorkspaceChatReactionParticipant } from '../../core/models';
import { WorkspaceChatDetailsDialogDirective, chatDetailsStyles, chatPersonInitials } from './workspace-chat-details-dialog';

@Component({
  selector: 'app-workspace-chat-reactions', standalone: true,
  imports: [WorkspaceChatDetailsDialogDirective],
  template: `
    <dialog [chatDetailsDialog]="message().id" aria-labelledby="reaction-title" (cancel)="$event.preventDefault(); closed.emit()" (keydown.escape)="$event.stopPropagation()" (click)="$event.target === $event.currentTarget && closed.emit()">
      <header><h2 id="reaction-title">Reactions</h2><button type="button" aria-label="Close reactions" (click)="closed.emit()">×</button></header>
      <nav aria-label="Filter reactions">
        <button type="button" [attr.aria-pressed]="filter() === ''" (click)="filter.set('')">All {{ participants().length }}</button>
        @for (tab of tabs(); track tab.emoji) {
          <button type="button" [attr.aria-label]="tab.emoji + ' reactions: ' + tab.count" [attr.aria-pressed]="filter() === tab.emoji" (click)="filter.set(tab.emoji)">{{ tab.emoji }} {{ tab.count }}</button>
        }
      </nav>
      <div class="body" [attr.aria-busy]="loading()">
        @if (loading()) { <p role="status">Loading reactions…</p> }
        @if (error()) { <p class="error" role="alert">{{ error() }} <button type="button" (click)="retry()">Retry</button></p> }
        @for (person of visible(); track person.userId + ':' + person.emoji) {
          @if (person.userId === currentUserId()) {
            <button type="button" class="person" [disabled]="busy() || loading()" (click)="remove(person)" [attr.aria-label]="'Remove your ' + person.emoji + ' reaction'">
              <span class="avatar" aria-hidden="true">{{ initials(person.name) }}</span><span class="name">You<small>Tap to remove</small></span><span>{{ person.emoji }}</span>
            </button>
          } @else {
            <div class="person"><span class="avatar" aria-hidden="true">{{ initials(person.name) }}</span><span class="name">{{ person.name }}</span><span>{{ person.emoji }}</span></div>
          }
        }
        @if (!loading() && !error() && !visible().length) { <p role="status">No reactions yet.</p> }
      </div>
    </dialog>
  `,
  styles: [chatDetailsStyles, `
    dialog { width: min(440px, calc(100vw - 32px)); max-height: min(620px, calc(100dvh - 48px)); border-radius: 16px; }
    dialog[open] { display: flex; flex-direction: column; }
    nav { display: flex; flex-shrink: 0; gap: 6px; overflow-x: auto; padding: 8px 16px; border-bottom: 1px solid #e5edf4; }
    :host dialog nav button { flex-shrink: 0; padding: 8px 12px; }
    :host dialog nav button[aria-pressed=true] { background: #e8f3ff !important; color: #185a91 !important; box-shadow: inset 0 -3px #2878bd; }
    @media(max-width:900px) { dialog { width: 100%; max-width: 100%; margin: auto 0 0; max-height: 85dvh; border-radius: 18px 18px 0 0; padding-bottom: env(safe-area-inset-bottom); } }
  `]
})
export class WorkspaceChatReactionsComponent implements OnChanges, OnDestroy {
  private readonly api = inject(ApiService);
  readonly message = input.required<WorkspaceChatMessage>();
  readonly currentUserId = input.required<number>();
  readonly initialEmoji = input('');
  readonly closed = output<void>();
  readonly updated = output<WorkspaceChatMessage>();
  readonly participants = signal<WorkspaceChatReactionParticipant[]>([]);
  readonly filter = signal('');
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly initials = chatPersonInitials;
  readonly tabs = computed(() => {
    const counts = new Map<string, number>();
    for (const person of this.participants()) counts.set(person.emoji, (counts.get(person.emoji) || 0) + 1);
    return Array.from(counts, ([emoji, count]) => ({ emoji, count }));
  });
  readonly visible = computed(() => this.participants().filter(person => !this.filter() || person.emoji === this.filter()));
  private loadSubscription?: Subscription;
  private removalSubscription?: Subscription;
  private failedRemoval: WorkspaceChatReactionParticipant | null = null;
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialEmoji']) this.filter.set(this.initialEmoji());
    if (changes['message']) {
      if (changes['message'].previousValue?.id !== this.message().id) {
        this.removalSubscription?.unsubscribe(); this.busy.set(false); this.failedRemoval = null; this.participants.set([]);
      }
      this.load();
    }
  }
  load(): void {
    this.loadSubscription?.unsubscribe(); this.loading.set(true); this.error.set('');
    this.loadSubscription = this.api.getWorkspaceChatReactionParticipants(this.message().id).subscribe({
      next: people => {
        this.participants.set(people); this.loading.set(false);
        if (!people.some(person => person.emoji === this.filter())) this.filter.set('');
      },
      error: () => { this.loading.set(false); this.error.set('Unable to load reactions.'); }
    });
  }
  remove(person: WorkspaceChatReactionParticipant): void {
    if (person.userId !== this.currentUserId() || this.busy() || this.loading()) return;
    this.busy.set(true); this.error.set(''); this.failedRemoval = null;
    this.removalSubscription = this.api.toggleWorkspaceChatReaction(this.message().id, person.emoji, true).subscribe({
      next: message => { this.busy.set(false); this.updated.emit(message); this.load(); },
      error: () => { this.busy.set(false); this.failedRemoval = person; this.error.set('Unable to remove your reaction.'); }
    });
  }
  retry(): void { if (this.failedRemoval) this.remove(this.failedRemoval); else this.load(); }
  ngOnDestroy(): void { this.loadSubscription?.unsubscribe(); this.removalSubscription?.unsubscribe(); }
}
