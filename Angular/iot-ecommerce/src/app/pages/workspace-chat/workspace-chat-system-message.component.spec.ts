import { TestBed } from '@angular/core/testing';
import { WorkspaceChatMessage } from '../../core/models';
import { WorkspaceChatSystemMessageComponent, workspaceChatMessageCountsAsUnread, workspaceChatMessageIsSystem } from './workspace-chat-system-message.component';

describe('WorkspaceChatSystemMessageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WorkspaceChatSystemMessageComponent] }).compileComponents();
  });

  it('renders a centered, action-free membership notice', () => {
    const fixture = TestBed.createComponent(WorkspaceChatSystemMessageComponent);
    fixture.componentRef.setInput('message', {
      id: 7,
      groupId: 3,
      senderUserId: 2,
      senderName: 'PristaTech',
      body: 'PristaTech joined via group invitation.',
      messageType: 'system',
      fileVersion: 1,
      isPinned: false,
      reactions: [],
      readCount: 0,
      isStarred: false,
      isSilent: true,
      sentAtUtc: '2026-09-02T17:45:00Z',
      isRead: false,
      isMine: false
    } as WorkspaceChatMessage);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const notice = element.querySelector<HTMLElement>('.system-event-message');
    expect(notice?.textContent).toContain('PristaTech joined via group invitation.');
    expect(notice?.getAttribute('data-message-id')).toBe('7');
    expect(element.querySelector('time')).toBeTruthy();
    expect(element.querySelector('button')).toBeNull();
    expect(element.querySelector('.message-avatar')).toBeNull();
    expect(getComputedStyle(element).alignSelf).toBe('center');
  });

  it('keeps system events out of unread handling', () => {
    const message = {
      messageType: 'system',
      isMine: false,
      isRead: false
    } as WorkspaceChatMessage;

    expect(workspaceChatMessageIsSystem(message)).toBe(true);
    expect(workspaceChatMessageCountsAsUnread(message)).toBe(false);
    expect(workspaceChatMessageCountsAsUnread({ ...message, messageType: 'text' })).toBe(true);
    expect(workspaceChatMessageCountsAsUnread({ ...message, messageType: 'text', isRead: true })).toBe(false);
  });
});
