import { applicationStorage } from './application-storage';
import { Injectable, computed, signal } from '@angular/core';
import { GroupItem, isOrganizationGroup } from './models';

@Injectable({ providedIn: 'root' })
export class AccountContextService {
  private readonly storageKey = 'prista:selected-group-account';
  private readonly selectedGroupSignal = signal<GroupItem | null>(this.readStoredGroup());

  readonly selectedGroup = this.selectedGroupSignal.asReadonly();
  readonly selectedGroupId = computed(() => this.selectedGroupSignal()?.groupId ?? 0);
  readonly isGroupAccount = computed(() => this.selectedGroupId() > 0);
  private readonly stopRestore = applicationStorage.onRestore(() => this.selectedGroupSignal.set(this.readStoredGroup()));
  ngOnDestroy(): void { this.stopRestore(); }

  selectGroup(group: GroupItem): void {
    if (!isOrganizationGroup(group)) {
      this.clearGroup();
      return;
    }
    this.selectedGroupSignal.set(group);
    this.writeStoredGroup(group);
  }

  clearGroup(): void {
    this.selectedGroupSignal.set(null);
    this.removeStoredGroup();
  }

  syncGroups(groups: GroupItem[]): void {
    const selectedId = this.selectedGroupId();
    if (selectedId <= 0) {
      return;
    }

    const latest = groups.find((group) =>
      group.groupId === selectedId && group.isActive !== false && isOrganizationGroup(group)
    );
    if (!latest) {
      this.clearGroup();
      return;
    }

    this.selectGroup(latest);
  }

  private readStoredGroup(): GroupItem | null {
    if (typeof applicationStorage === 'undefined') {
      return null;
    }

    try {
      const raw = applicationStorage.getItem(this.storageKey);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as GroupItem;
      if (Number(parsed?.groupId || 0) <= 0 || !isOrganizationGroup(parsed)) {
        applicationStorage.removeItem(this.storageKey);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private writeStoredGroup(group: GroupItem): void {
    if (typeof applicationStorage === 'undefined') {
      return;
    }
    try {
      applicationStorage.setItem(this.storageKey, JSON.stringify(group));
    } catch {
      // Ignore storage failures; the in-memory selection still works.
    }
  }

  private removeStoredGroup(): void {
    if (typeof applicationStorage === 'undefined') {
      return;
    }
    try {
      applicationStorage.removeItem(this.storageKey);
    } catch {
      // Ignore storage failures; the in-memory selection still works.
    }
  }
}
