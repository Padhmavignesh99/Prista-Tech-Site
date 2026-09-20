import { Component, OnChanges, OnDestroy, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { WorkspaceChatMessage, WorkspaceChatMessageReceipt } from '../../core/models';
import { WorkspaceChatDetailsDialogDirective, chatDetailsPreview, chatDetailsStyles, chatPersonInitials } from './workspace-chat-details-dialog';

@Component({
  selector: 'app-workspace-chat-message-info', standalone: true,
  imports: [DatePipe, WorkspaceChatDetailsDialogDirective],
  template: `
    <dialog [chatDetailsDialog]="message().id" aria-labelledby="message-info-title" (cancel)="$event.preventDefault(); closed.emit()" (keydown.escape)="$event.stopPropagation()">
      <header><button type="button" aria-label="Back to conversation" (click)="closed.emit()">←</button><h2 id="message-info-title">Message Info</h2></header>
      <div class="body" [attr.aria-busy]="loading()">
        <p class="preview">{{ preview(message()) }}</p>
        <p><strong>{{ message().senderName }}</strong><small>Sent {{ message().sentAtUtc | date:'medium' }}</small></p>
        @if (loading()) { <p role="status">Loading message details…</p> }
        @if (error()) { <p class="error" role="alert">{{ error() }} <button type="button" (click)="load()">Retry</button></p> }
        @if (message().isMine && !loading() && !error()) {
          @for (group of groups(); track group.label) {
            @if (group.people.length) {
              <h3>{{ group.label }} · {{ group.people.length }}</h3>
              @for (person of group.people; track person.userId) {
                <div class="person"><span class="avatar" aria-hidden="true">{{ initials(person.name) }}</span><span class="name">{{ person.name }}
                  @if (person.readAtUtc) { <small>Read {{ person.readAtUtc | date:'medium' }}</small> }
                  @if (person.deliveredAtUtc) { <small>Delivered {{ person.deliveredAtUtc | date:'medium' }}</small> }
                  @if (!person.readAtUtc && !person.deliveredAtUtc) { <small>Awaiting delivery</small> }
                </span></div>
              }
            }
          }
          @if (!receipts().length) { <p>No delivery receipts yet.</p> }
        }
      </div>
    </dialog>
  `,
  styles: [chatDetailsStyles, `
    dialog { margin: 0 0 0 auto; width: 400px; max-width: 100vw; height: 100dvh; max-height: 100dvh; border-radius: 16px 0 0 16px; }
    dialog[open] { display: flex; flex-direction: column; }
    h3 { font-size: 15px; border-top: 1px solid #e5edf4; padding-top: 18px; }
    @media(max-width:900px) { dialog { width: 100%; border-radius: 0; padding-top: env(safe-area-inset-top); padding-bottom: env(safe-area-inset-bottom); } }
  `]
})
export class WorkspaceChatMessageInfoComponent implements OnChanges, OnDestroy {
  private readonly api = inject(ApiService);
  readonly message = input.required<WorkspaceChatMessage>();
  readonly closed = output<void>();
  readonly receipts = signal<WorkspaceChatMessageReceipt[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly preview = chatDetailsPreview;
  readonly initials = chatPersonInitials;
  readonly groups = computed(() => [
    { label: 'Read', people: this.receipts().filter(person => !!person.readAtUtc) },
    { label: 'Delivered', people: this.receipts().filter(person => !person.readAtUtc && !!person.deliveredAtUtc) },
    { label: 'Sent', people: this.receipts().filter(person => !person.readAtUtc && !person.deliveredAtUtc) }
  ]);
  private subscription?: Subscription;
  ngOnChanges(): void { this.load(); }
  load(): void {
    this.subscription?.unsubscribe(); this.receipts.set([]); this.error.set(''); this.loading.set(false);
    if (!this.message().isMine) return;
    this.loading.set(true);
    this.subscription = this.api.getWorkspaceChatMessageReceipts(this.message().id).subscribe({
      next: receipts => { this.receipts.set(receipts); this.loading.set(false); },
      error: () => { this.error.set('Message receipt details are unavailable.'); this.loading.set(false); }
    });
  }
  ngOnDestroy(): void { this.subscription?.unsubscribe(); }
}
