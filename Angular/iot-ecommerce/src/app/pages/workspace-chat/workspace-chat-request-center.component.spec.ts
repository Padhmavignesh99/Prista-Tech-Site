import { ApiUser, GroupInviteItem, WorkspaceChatContact, WorkspaceChatContactRequest } from '../../core/models';
import { WorkspaceChatRequestCenterComponent } from './workspace-chat-request-center.component';

describe('WorkspaceChatRequestCenterComponent', () => {
  function component(): WorkspaceChatRequestCenterComponent {
    const value = new WorkspaceChatRequestCenterComponent();
    value.currentUserId = 1;
    value.contacts = [{ userId: 2, displayName: 'Anita Rao', email: 'anita@example.com', acceptedAtUtc: '', directGroupId: 22 }] as WorkspaceChatContact[];
    value.candidates = [
      { id: '1', fullName: 'Current User', email: 'me@example.com', isActive: true, deleteConfirm: false, createdAtUtc: '', roles: [] },
      { id: '2', fullName: 'Anita Rao', email: 'anita@example.com', isActive: true, deleteConfirm: false, createdAtUtc: '', roles: [] },
      { id: '3', fullName: 'Bala Kumar', email: 'bala@example.com', isActive: true, deleteConfirm: false, createdAtUtc: '', roles: [] }
    ] as ApiUser[];
    return value;
  }

  it('finds workspace users by name or email and excludes self and existing contacts', () => {
    const value = component();
    expect(value.filteredCandidates().map(item => item.id)).toEqual(['3']);
    value.query = 'BALA';
    expect(value.filteredCandidates().map(item => item.email)).toEqual(['bala@example.com']);
    value.query = 'anita@';
    expect(value.filteredContacts().map(item => item.userId)).toEqual([2]);
  });

  it('tracks sent requests case-insensitively', () => {
    const value = component();
    value.pendingEmails = ['bala@example.com'];
    expect(value.isPending('BALA@EXAMPLE.COM')).toBe(true);
  });

  it('filters individual and pending group requests independently', () => {
    const value = component();
    value.individualRequests = [{ id: 7, requesterName: 'Chitra', requesterEmail: 'chitra@example.com' }] as WorkspaceChatContactRequest[];
    value.groupInvites = [
      { userInviteId: 8, groupId: 80, groupName: 'Design', isAccepted: false, invitedBy: 'Admin' },
      { userInviteId: 9, groupId: 90, groupName: 'Joined', isAccepted: true, invitedBy: 'Admin' }
    ] as GroupInviteItem[];
    expect(value.filteredIndividualRequests()).toHaveLength(1);
    expect(value.pendingGroupInvites().map(item => item.groupId)).toEqual([80]);
  });
});
