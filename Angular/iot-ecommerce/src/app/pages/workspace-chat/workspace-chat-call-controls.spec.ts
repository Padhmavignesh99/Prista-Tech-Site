import { signal } from '@angular/core';
import { EmployeeItem, GroupItem } from '../../core/models';
import { WorkspaceChatPageComponent } from '../workspace-chat.page';

function createControls(): WorkspaceChatPageComponent {
  const component = Object.create(WorkspaceChatPageComponent.prototype) as WorkspaceChatPageComponent;
  Object.defineProperties(component, {
    inCallChatOpen: { value: signal(false) },
    callMoreMenuOpen: { value: signal(false) }
  });
  return component;
}

describe('workspace chat call controls', () => {
  it('opens in-call chat only after the chat control is used', () => {
    const component = createControls();
    expect(component.inCallChatOpen()).toBe(false);
    component.toggleInCallChat();
    expect(component.inCallChatOpen()).toBe(true);
    component.toggleInCallChat();
    expect(component.inCallChatOpen()).toBe(false);
  });

  it('closes the More menu when opening in-call chat', () => {
    const component = createControls();
    component.callMoreMenuOpen.set(true);
    component.toggleInCallChat();
    expect(component.callMoreMenuOpen()).toBe(false);
    expect(component.inCallChatOpen()).toBe(true);
  });

  it('toggles the secondary meeting tools menu', () => {
    const component = createControls();
    component.toggleCallMoreMenu();
    expect(component.callMoreMenuOpen()).toBe(true);
    component.toggleCallMoreMenu();
    expect(component.callMoreMenuOpen()).toBe(false);
  });

  it('recognizes the protected group owner from the member-to-user mapping', () => {
    const component = createControls();
    const group = {
      ownerUserId: 42,
      createdByUserId: 42,
      memberUsers: [{ employeeId: 7, tenantUserId: 42 }]
    } as GroupItem;
    const owner = { empId: 7 } as EmployeeItem;
    const member = { empId: 8, tenantUserId: 51 } as EmployeeItem;

    expect(component.isGroupOwner(group, owner)).toBe(true);
    expect(component.isGroupOwner(group, member)).toBe(false);
  });
});
