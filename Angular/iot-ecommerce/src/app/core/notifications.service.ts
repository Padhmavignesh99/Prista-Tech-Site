import { applicationStorage } from './application-storage';
import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, map, of } from 'rxjs';
import { appConfigValues } from './config';
import { AuthService } from './auth.service';
import { ApiService } from './api.service';

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  time: string;
  createdAtUtc?: string;
  category: 'Order' | 'License' | 'Offer' | 'Support' | 'Security' | 'Group' | 'Chat';
  unread: boolean;
  avatarText: string;
  actionLabel?: string;
  actionUrl?: string;
  groupInviteId?: number;
  groupId?: number;
  groupName?: string;
  invitedBy?: string;
  isGroupInviteRequest: boolean;
}

interface NotificationResponse {
  id?: number;
  title?: string;
  message?: string;
  category?: string;
  unread?: boolean;
  createdAtUtc?: string;
  actionLabel?: string;
  actionUrl?: string;
  groupInviteId?: number;
  groupId?: number;
  groupName?: string;
  invitedBy?: string;
  isGroupInviteRequest?: boolean;
}

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly notificationSignal = signal<AppNotification[]>([]);
  private readonly inviteActionSignal = signal(0);
  private readonly groupInviteChangeSignal = signal(0);
  private readonly nowSignal = signal(Date.now());
  private readonly pendingDisplayedReadIds = new Set<number>();
  private readonly displayedReadDelayMs = 1200;
  private loadedForUserId = 0;

  readonly items = computed(() => {
    const now = this.nowSignal();
    return this.notificationSignal().map((item) => ({
      ...item,
      time: this.relativeTime(item.createdAtUtc, now)
    }));
  });
  readonly unreadCount = computed(() => this.notificationSignal().filter((item) => item.unread).length);
  readonly recentItems = computed(() => this.items().slice(0, 5));
  readonly activeInviteActionId = computed(() => this.inviteActionSignal());
  readonly groupInviteChangeVersion = computed(() => this.groupInviteChangeSignal());

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(applicationStorage.onRestore(() => this.nowSignal.set(Date.now())));
    if (typeof window !== 'undefined') {
      const timer = window.setInterval(() => this.nowSignal.set(Date.now()), 60000);
      destroy.onDestroy(() => window.clearInterval(timer));
    }
  }

  private readonly syncForSession = effect(() => {
    const isAuthenticated = this.auth.isAuthenticated();
    const userId = this.auth.currentUserId();
    if (!isAuthenticated || !userId) {
      this.loadedForUserId = 0;
      this.notificationSignal.set([]);
      return;
    }
    if (this.loadedForUserId === userId) {
      return;
    }
    this.loadedForUserId = userId;
    this.refresh();
  });

  refresh(): void {
    if (!this.auth.isAuthenticated()) {
      this.notificationSignal.set([]);
      return;
    }

    this.http.get<NotificationResponse[]>(`${appConfigValues.apiBaseUrl}/notifications`)
      .pipe(
        map((items) => (items ?? []).map((item) => this.mapNotification(item))),
        catchError(() => of([] as AppNotification[]))
      )
      .subscribe((items) => this.notificationSignal.set(items));
  }

  markRead(id: number): void {
    this.notificationSignal.update((items) =>
      items.map((item) => item.id === id ? { ...item, unread: false } : item)
    );
    if (id < 0) {
      this.rememberDisplayedInviteRead(Math.abs(id));
      return;
    }
    this.http.put(`${appConfigValues.apiBaseUrl}/notifications/${id}/read`, {}).subscribe({ error: () => undefined });
  }

  markAllRead(): void {
    this.notificationSignal.update((items) => items.map((item) => ({ ...item, unread: false })));
    this.notificationSignal()
      .filter((item) => item.isGroupInviteRequest)
      .forEach((item) => this.rememberDisplayedInviteRead(item.groupInviteId ?? Math.abs(item.id)));
    this.http.put(`${appConfigValues.apiBaseUrl}/notifications/read-all`, {}).subscribe({ error: () => undefined });
  }

  markDisplayedUnreadAsRead(): void {
    const unreadItems = this.notificationSignal().filter((item) => item.unread);
    if (unreadItems.length === 0) return;

    const idsToMark = unreadItems
      .map((item) => item.id)
      .filter((id) => !this.pendingDisplayedReadIds.has(id));
    if (idsToMark.length === 0) return;

    idsToMark.forEach((id) => this.pendingDisplayedReadIds.add(id));

    window.setTimeout(() => {
      this.notificationSignal.update((items) =>
        items.map((item) => idsToMark.includes(item.id) ? { ...item, unread: false } : item)
      );

      idsToMark.forEach((id) => {
        this.pendingDisplayedReadIds.delete(id);
        if (id < 0) {
          this.rememberDisplayedInviteRead(Math.abs(id));
          return;
        }
        this.http.put(`${appConfigValues.apiBaseUrl}/notifications/${id}/read`, {}).subscribe({ error: () => undefined });
      });
    }, this.displayedReadDelayMs);
  }

  acceptGroupInvite(item: AppNotification): void {
    const inviteId = Number(item.groupInviteId ?? Math.abs(item.id));
    if (!item.isGroupInviteRequest || inviteId <= 0 || this.inviteActionSignal()) return;

    this.inviteActionSignal.set(inviteId);
    this.api.acceptGroupInvite(inviteId)
      .pipe(finalize(() => this.inviteActionSignal.set(0)))
      .subscribe({
        next: () => {
          this.groupInviteChangeSignal.update((value) => value + 1);
          this.refresh();
        },
        error: () => undefined
      });
  }

  deleteGroupInvite(item: AppNotification): void {
    const inviteId = Number(item.groupInviteId ?? Math.abs(item.id));
    if (!item.isGroupInviteRequest || inviteId <= 0 || this.inviteActionSignal()) return;

    this.inviteActionSignal.set(inviteId);
    this.api.deleteGroupInvite(inviteId)
      .pipe(finalize(() => this.inviteActionSignal.set(0)))
      .subscribe({
        next: () => {
          this.groupInviteChangeSignal.update((value) => value + 1);
          this.refresh();
        },
        error: () => undefined
      });
  }

  private mapNotification(item: NotificationResponse): AppNotification {
    const category = this.normalizeCategory(item.category);
    const id = Number(item.id ?? 0);
    const groupInviteId = Number(item.groupInviteId ?? 0) || undefined;
    const isGroupInviteRequest = item.isGroupInviteRequest === true;
    return {
      id,
      title: String(item.title ?? 'Notification'),
      message: String(item.message ?? ''),
      time: this.relativeTime(item.createdAtUtc, this.nowSignal()),
      createdAtUtc: item.createdAtUtc,
      category,
      unread: isGroupInviteRequest
        ? !this.hasDisplayedInviteRead(groupInviteId ?? Math.abs(id))
        : item.unread !== false,
      avatarText: category === 'License' ? 'LC' : category.slice(0, 2).toUpperCase(),
      actionLabel: item.actionLabel,
      actionUrl: item.actionUrl,
      groupInviteId,
      groupId: Number(item.groupId ?? 0) || undefined,
      groupName: item.groupName,
      invitedBy: item.invitedBy,
      isGroupInviteRequest
    };
  }

  private normalizeCategory(value: string | undefined): AppNotification['category'] {
    const normalized = (value ?? '').trim().toLowerCase();
    if (normalized === 'order') return 'Order';
    if (normalized === 'license') return 'License';
    if (normalized === 'offer') return 'Offer';
    if (normalized === 'support') return 'Support';
    if (normalized === 'security') return 'Security';
    if (normalized === 'group') return 'Group';
    if (normalized === 'chat') return 'Chat';
    return 'License';
  }

  private relativeTime(value: string | undefined, now = Date.now()): string {
    const created = this.parseServerUtc(value);
    if (!Number.isFinite(created)) return 'Just now';
    const diffMs = now - created;
    const minutes = Math.max(0, Math.floor(diffMs / 60000));
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    const days = Math.floor(hours / 24);
    return days === 1 ? 'Yesterday' : `${days} days ago`;
  }

  private parseServerUtc(value: string | undefined): number {
    const trimmed = (value ?? '').trim();
    if (!trimmed) return Number.NaN;
    const hasTimeZone = /(?:z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
    return Date.parse(hasTimeZone ? trimmed : `${trimmed}Z`);
  }

  private displayedInviteReadKey(): string {
    return `pristatech.displayedInviteReads.${this.auth.currentUserId() || 'guest'}`;
  }

  private displayedInviteReads(): Set<number> {
    if (typeof applicationStorage === 'undefined') return new Set<number>();
    try {
      const raw = applicationStorage.getItem(this.displayedInviteReadKey());
      const ids = JSON.parse(raw || '[]');
      return new Set(Array.isArray(ids) ? ids.map((id) => Number(id)).filter((id) => id > 0) : []);
    } catch {
      return new Set<number>();
    }
  }

  private hasDisplayedInviteRead(inviteId: number): boolean {
    if (!Number.isFinite(inviteId) || inviteId <= 0) return false;
    return this.displayedInviteReads().has(inviteId);
  }

  private rememberDisplayedInviteRead(inviteId: number): void {
    if (!Number.isFinite(inviteId) || inviteId <= 0 || typeof applicationStorage === 'undefined') return;
    const ids = this.displayedInviteReads();
    ids.add(inviteId);
    applicationStorage.setItem(this.displayedInviteReadKey(), JSON.stringify([...ids]));
  }
}
