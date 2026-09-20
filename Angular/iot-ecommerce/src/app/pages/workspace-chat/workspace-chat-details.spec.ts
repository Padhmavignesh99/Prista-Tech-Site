import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../../core/api.service';
import { WorkspaceChatMessage, WorkspaceChatMessageReceipt } from '../../core/models';
import { WorkspaceChatReactionsComponent } from './workspace-chat-reactions.component';
import { WorkspaceChatMessageInfoComponent } from './workspace-chat-message-info.component';
import { WorkspaceChatPageComponent } from '../workspace-chat.page';

const message = { id: 42, groupId: 7, senderUserId: 1, senderName: 'Alice', body: 'Hello', sentAtUtc: '2026-09-16T10:00:00Z', isMine: true, reactions: [] } as unknown as WorkspaceChatMessage;
const people = [
  { userId: 1, name: 'Alice', emoji: '👍' },
  { userId: 2, name: 'Bob', emoji: '👍' },
  { userId: 1, name: 'Alice', emoji: '❤️' }
];

describe('chat details', () => {
  let api: { getWorkspaceChatReactionParticipants: ReturnType<typeof vi.fn>; toggleWorkspaceChatReaction: ReturnType<typeof vi.fn>; getWorkspaceChatMessageReceipts: ReturnType<typeof vi.fn> };
  beforeEach(() => {
    api = { getWorkspaceChatReactionParticipants: vi.fn(() => of(people)), toggleWorkspaceChatReaction: vi.fn(() => of(message)), getWorkspaceChatMessageReceipts: vi.fn(() => of([])) };
    TestBed.configureTestingModule({ imports: [WorkspaceChatReactionsComponent, WorkspaceChatMessageInfoComponent], providers: [{ provide: ApiService, useValue: api }] });
    // jsdom does not implement the native modal focus behavior.
    HTMLDialogElement.prototype.showModal = function() { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function() { this.removeAttribute('open'); };
  });

  function reactions() {
    const fixture = TestBed.createComponent(WorkspaceChatReactionsComponent);
    fixture.componentRef.setInput('message', message);
    fixture.componentRef.setInput('currentUserId', 1);
    fixture.componentRef.setInput('initialEmoji', '👍');
    fixture.detectChanges();
    return fixture;
  }

  it('opens the selected emoji, groups counts, and only offers removal for your entries', () => {
    const fixture = reactions();
    expect(fixture.componentInstance.filter()).toBe('👍');
    expect(fixture.componentInstance.tabs()).toEqual([{ emoji: '👍', count: 2 }, { emoji: '❤️', count: 1 }]);
    expect(fixture.nativeElement.querySelectorAll('button.person')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Bob');
    expect(api.toggleWorkspaceChatReaction).not.toHaveBeenCalled();
    fixture.componentInstance.filter.set(''); fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('button.person')).toHaveLength(2);
  });

  it('removes only your selected emoji and suppresses repeated clicks while pending', () => {
    const pending = new Subject<WorkspaceChatMessage>(); api.toggleWorkspaceChatReaction.mockReturnValue(pending);
    const fixture = reactions(); const component = fixture.componentInstance;
    component.remove(people[1]); expect(api.toggleWorkspaceChatReaction).not.toHaveBeenCalled();
    component.remove(people[0]); component.remove(people[0]);
    expect(api.toggleWorkspaceChatReaction).toHaveBeenCalledExactlyOnceWith(42, '👍', true);
    api.getWorkspaceChatReactionParticipants.mockReturnValue(of([people[1], people[2]]));
    pending.next(message);
    expect(component.participants()).toEqual([people[1], people[2]]);
    expect(component.busy()).toBe(false);
  });

  it('shows retryable removal errors and an empty state after the last reaction is removed', () => {
    const fixture = reactions();
    api.toggleWorkspaceChatReaction.mockReturnValueOnce(throwError(() => new Error('offline')));
    fixture.componentInstance.remove(people[0]); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Unable to remove');
    api.getWorkspaceChatReactionParticipants.mockReturnValue(of([]));
    fixture.componentInstance.retry(); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No reactions yet.');
    expect(fixture.componentInstance.filter()).toBe('');
  });

  it('refreshes on message updates and ignores responses belonging to a previous message', () => {
    const old = new Subject<typeof people>(); api.getWorkspaceChatReactionParticipants.mockReturnValueOnce(old);
    const fixture = reactions();
    api.getWorkspaceChatReactionParticipants.mockReturnValue(of([people[2]]));
    fixture.componentRef.setInput('message', { ...message, id: 43 }); fixture.detectChanges();
    old.next(people);
    expect(fixture.componentInstance.participants()).toEqual([people[2]]);
    expect(api.getWorkspaceChatReactionParticipants).toHaveBeenLastCalledWith(43);
  });

  it('retries reaction loading and restores the focused opener when dismissed', () => {
    const opener = document.createElement('button'); document.body.append(opener); opener.focus();
    api.getWorkspaceChatReactionParticipants.mockReturnValueOnce(throwError(() => new Error('offline')));
    const fixture = reactions();
    expect(fixture.componentInstance.error()).toContain('Unable to load');
    fixture.componentInstance.retry();
    expect(fixture.componentInstance.participants()).toHaveLength(3);
    const closed = vi.fn(); fixture.componentInstance.closed.subscribe(closed);
    fixture.nativeElement.querySelector('dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(closed).toHaveBeenCalledOnce();
    fixture.destroy(); expect(document.activeElement).toBe(opener); opener.remove();
  });

  it('groups receipts by status and shows metadata without requesting receipts for received messages', () => {
    api.getWorkspaceChatMessageReceipts.mockReturnValue(of([
      { userId: 2, name: 'Read User', readAtUtc: message.sentAtUtc, deliveredAtUtc: message.sentAtUtc },
      { userId: 3, name: 'Delivered User', deliveredAtUtc: message.sentAtUtc },
      { userId: 4, name: 'Sent User' }
    ]));
    const fixture = TestBed.createComponent(WorkspaceChatMessageInfoComponent);
    fixture.componentRef.setInput('message', message); fixture.detectChanges();
    expect(fixture.componentInstance.groups().map(group => group.people.length)).toEqual([1, 1, 1]);
    expect(fixture.nativeElement.textContent).toContain('Hello');
    fixture.componentRef.setInput('message', { ...message, id: 43, isMine: false }); fixture.detectChanges();
    expect(api.getWorkspaceChatMessageReceipts).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.receipts()).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain('Alice');
  });

  it('ignores stale receipts, retries errors, and keeps encrypted payloads out of the preview', () => {
    const old = new Subject<WorkspaceChatMessageReceipt[]>(); api.getWorkspaceChatMessageReceipts.mockReturnValueOnce(old);
    const fixture = TestBed.createComponent(WorkspaceChatMessageInfoComponent);
    fixture.componentRef.setInput('message', message); fixture.detectChanges();
    api.getWorkspaceChatMessageReceipts.mockReturnValueOnce(throwError(() => new Error('offline')));
    fixture.componentRef.setInput('message', { ...message, id: 43, isEndToEndEncrypted: true, body: 'CIPHERTEXT' }); fixture.detectChanges();
    old.next([{ userId: 2, name: 'Stale' }]);
    expect(fixture.componentInstance.receipts()).toEqual([]);
    expect(fixture.nativeElement.textContent).not.toContain('CIPHERTEXT');
    expect(fixture.componentInstance.error()).toContain('unavailable');
    fixture.componentInstance.load(); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No delivery receipts yet.');
  });

  it('routes badge clicks and Message Info into details state without toggling reactions or alerts', () => {
    const page = Object.create(WorkspaceChatPageComponent.prototype) as WorkspaceChatPageComponent;
    Object.defineProperties(page, { messageDetails: { value: signal(null) }, selectedMessageId: { value: signal(42) }, messageMenuPosition: { value: signal(null) } });
    const event = new Event('click'); const stop = vi.spyOn(event, 'stopPropagation');
    page.openReactionDetails(message, '👍', event);
    expect(stop).toHaveBeenCalledOnce();
    expect(page.messageDetails()).toEqual({ id: 42, groupId: 7, kind: 'reactions', emoji: '👍' });
    page.showMessageInfo(message);
    expect(page.messageDetails()?.kind).toBe('info');
  });

  it('opens message actions at the right-click position and suppresses the browser menu', () => {
    const page = Object.create(WorkspaceChatPageComponent.prototype) as WorkspaceChatPageComponent;
    const show = vi.fn(); Object.defineProperty(page, 'showMessageActions', { value: show });
    const event = new MouseEvent('contextmenu', { clientX: 150, clientY: 200, cancelable: true });
    page.openMessageContextMenu(42, event);
    expect(event.defaultPrevented).toBe(true);
    expect(show).toHaveBeenCalledWith(42, expect.objectContaining({ x: 150, y: 200 }));
  });
});
