import { signal } from '@angular/core';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { GroupItem } from '../../core/models';
import { WorkspaceChatPageComponent } from '../workspace-chat.page';

const selfGroup = { groupId: 11, name: 'Message yourself', privacy: 'self', lastMessagePreview: 'Remember this' } as GroupItem;
const directGroup = { groupId: 12, name: 'A friend', privacy: 'direct' } as GroupItem;

function createPage(groups: GroupItem[] = []): WorkspaceChatPageComponent {
  const page = Object.create(WorkspaceChatPageComponent.prototype) as WorkspaceChatPageComponent;
  Object.defineProperties(page, {
    groups: { value: signal(groups) },
    selectedGroup: { value: signal<GroupItem | null>(null) },
    selfChatBusy: { value: signal(false) },
    selfChatError: { value: signal('') },
    showArchived: { value: signal(false) },
    conversationFilter: { value: signal<'all' | 'unread'>('all') },
    conversationPreferences: { value: signal({}) },
    conversationDrafts: { value: signal({}) },
    preference: { value: signal({ isMuted: false, isArchived: false, isPinned: false }) },
    auth: { value: { currentUser: () => 'Padhma Vignesh' } },
    accountContext: { value: { isGroupAccount: () => false, selectedGroupId: () => 0, syncGroups: vi.fn() } }
  });
  page.search = '';
  return page;
}

describe('workspace self chat', () => {
  it('shows the shortcut in the personal All list and respects search and list modes', () => {
    const page = createPage();
    expect(page.showSelfChatShortcut()).toBe(true);
    page.search = 'padhma';
    expect(page.showSelfChatShortcut()).toBe(true);
    page.search = 'unrelated';
    expect(page.showSelfChatShortcut()).toBe(false);
    page.search = '';
    page.conversationFilter.set('unread');
    expect(page.showSelfChatShortcut()).toBe(false);
    page.conversationFilter.set('all');
    page.showArchived.set(true);
    expect(page.showSelfChatShortcut()).toBe(false);
  });

  it('keeps the self conversation out of the ordinary conversation loop', () => {
    const page = createPage([selfGroup, directGroup]);
    expect(page.filteredGroups()).toEqual([directGroup]);
    expect(page.selfChatGroup()).toBe(selfGroup);
    expect(page.selfChatPreview()).toBe('Remember this');
  });

  it('creates the self chat once, refreshes groups, and opens it', () => {
    const page = createPage();
    const openGroup = vi.fn();
    (page as any).openGroup = openGroup;
    (page as any).api = {
      createWorkspaceSelfChat: vi.fn(() => of({ groupId: 11, name: 'Message yourself' })),
      getGroups: vi.fn(() => of([selfGroup]))
    };

    page.openSelfChat();

    expect((page as any).api.createWorkspaceSelfChat).toHaveBeenCalledTimes(1);
    expect((page as any).api.getGroups).toHaveBeenCalledWith(true);
    expect(page.selfChatBusy()).toBe(false);
    expect(openGroup).toHaveBeenCalledWith(selfGroup);
  });

  it('removes call, contact, report, block, and delete actions from the self-chat menu', () => {
    const page = createPage([selfGroup]);
    page.selectedGroup.set(selfGroup);
    const labels = page.chatMenuItems().map(item => item.label);
    expect(labels).toContain('Chat info');
    expect(labels).toContain('Clear chat');
    expect(labels).not.toContain('Audio call');
    expect(labels).not.toContain('Video call');
    expect(labels).not.toContain('Send call link');
    expect(labels).not.toContain('Report');
    expect(labels).not.toContain('Block');
    expect(labels).not.toContain('Delete chat');
  });
});
