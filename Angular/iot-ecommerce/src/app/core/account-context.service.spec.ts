import { beforeEach, describe, expect, it } from 'vitest';
import { firstValueFrom, of } from 'rxjs';
import { AccountContextService } from './account-context.service';
import { ApiService } from './api.service';
import { GroupItem, isOrganizationGroup } from './models';

const storageKey = 'prista:selected-group-account';
const team = { groupId: 10, name: 'Developer Team', privacy: 'closed', isActive: true } as GroupItem;
const selfChat = { groupId: 11, name: 'Message yourself', privacy: 'self', isActive: true } as GroupItem;
const directChat = { groupId: 12, name: 'A friend', privacy: 'direct', isActive: true } as GroupItem;

describe('AccountContextService group account boundaries', () => {
  beforeEach(() => localStorage.removeItem(storageKey));

  it('classifies only organization workspaces as group accounts', () => {
    expect(isOrganizationGroup(team)).toBe(true);
    expect(isOrganizationGroup(selfChat)).toBe(false);
    expect(isOrganizationGroup(directChat)).toBe(false);
  });

  it('never selects a self or direct conversation as the active group account', () => {
    const service = new AccountContextService();
    service.selectGroup(team);
    expect(service.selectedGroupId()).toBe(10);

    service.selectGroup(selfChat);
    expect(service.isGroupAccount()).toBe(false);
    expect(localStorage.getItem(storageKey)).toBeNull();

    service.selectGroup(directChat);
    expect(service.isGroupAccount()).toBe(false);
  });

  it('discards a previously stored Message yourself account selection', () => {
    localStorage.setItem(storageKey, JSON.stringify(selfChat));
    const service = new AccountContextService();
    expect(service.selectedGroup()).toBeNull();
    expect(service.isGroupAccount()).toBe(false);
    expect(localStorage.getItem(storageKey)).toBeNull();
  });
});

describe('organization group data source', () => {
  it('keeps private conversations out of group-management pages', async () => {
    const api = Object.create(ApiService.prototype) as ApiService;
    Object.defineProperty(api, 'getGroups', {
      value: () => of([team, selfChat, directChat])
    });

    await expect(firstValueFrom(api.getOrganizationGroups())).resolves.toEqual([team]);
  });
});
