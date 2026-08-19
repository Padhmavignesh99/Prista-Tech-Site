import { test } from '@playwright/test';

const group = { groupId: 1, name: 'PristaTech Developer Team', about: '1 members active', privacy: 'closed', color: '#ffffff', requireAdminApproval: false, muteByDefault: false, adminEmployeeIds: [], memberEmployeeIds: [], memberTenantUserIds: [], pendingInviteEmployeeIds: [], employeeCount: 1, pendingInvites: 0, canManageMembers: true };
const makeMessage = (id, senderName, body, isMine, minute) => ({ id, groupId: 1, senderUserId: isMine ? 1 : id + 10, senderName, senderInitials: senderName.split(' ').map(x => x[0]).join(''), body, messageType: 'text', fileVersion: 1, isPinned: false, reactions: [], readCount: 1, isStarred: false, isSilent: false, sentAtUtc: `2026-08-14T09:${minute}:00.000Z`, isRead: true, isMine });
const messages = [makeMessage(1, 'Sarah J.', `Has anyone reviewed the latest PR\nfor the authentication module? I'm\ngetting a weird token error on\nstaging.`, false, '14'), makeMessage(2, 'You', 'I looked at it briefly. The token expiration\nlogic seems to be misconfigured in the\nstaging environment variables.', true, '18'), makeMessage(3, 'David M.', 'I attached the error logs from the\nserver here.', false, '25'), makeMessage(4, 'You', 'Thanks, taking a look now.', true, '27')];

test('captures the reference chat conversation', async ({ page }) => {
  await page.setViewportSize({ width: 353, height: 768 });
  await page.route('**/organization/groups', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify([group]) }));
  await page.route('**/workspace-chat/preferences/all', route => route.fulfill({ contentType: 'application/json', body: '[]' }));
  await page.route('**/workspace-chat?groupId=1*', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify(messages) }));
  await page.goto('http://localhost:4200/chat');
  await page.getByRole('button', { name: /PristaTech Developer Team/ }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'artifacts/chat-visual-check/chat-conversation-mocked.png' });
});
