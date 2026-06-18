import { Component, effect, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AppNotification, NotificationsService } from '../core/notifications.service';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet],
  template: `
    <section class="notifications-shell">
      <div class="notifications-head">
        <div>
          <p class="breadcrumb">
            <a routerLink="/account">Account</a>
            <span class="sep">/</span>
            <span class="active">Notifications</span>
          </p>
          <h2>Notifications</h2>
        </div>
        <button type="button" (click)="notifications.markAllRead()">Mark all as read</button>
      </div>

      <div class="notification-layout">
        <aside class="notification-rail" aria-label="Notification filters">
          <button type="button" class="rail-item active">All</button>
          <button type="button" class="rail-item">Unread</button>
          <button type="button" class="rail-item">Orders</button>
          <button type="button" class="rail-item">Account</button>
        </aside>

        <div class="notification-feed">
          <h3>Today</h3>
          @for (item of todayItems(); track item.id) {
            <ng-container [ngTemplateOutlet]="notificationRow" [ngTemplateOutletContext]="{ item: item, muted: false }"></ng-container>
          }

          <h3>Earlier</h3>
          @for (item of earlierItems(); track item.id) {
            <ng-container [ngTemplateOutlet]="notificationRow" [ngTemplateOutletContext]="{ item: item, muted: true }"></ng-container>
          }
        </div>
      </div>

      <ng-template #notificationRow let-item="item" let-muted="muted">
        @if (item.isGroupInviteRequest) {
          <article class="request-card" [class.unread]="item.unread">
            <span class="avatar request-avatar">{{ inviteInitials(item) }}</span>
            <div class="notification-copy">
              <div class="notification-line">
                <h4>{{ item.groupName || 'Group request' }}</h4>
                <span class="time">{{ item.time }}</span>
              </div>
              <p>{{ item.invitedBy || 'Business admin' }} sent you a request to join this group.</p>
              <div class="request-actions">
                <button
                  type="button"
                  class="confirm-action"
                  (click)="acceptInvite(item)"
                  [disabled]="notifications.activeInviteActionId() === item.groupInviteId">
                  {{ notifications.activeInviteActionId() === item.groupInviteId ? 'Joining...' : 'Confirm' }}
                </button>
                <button
                  type="button"
                  class="delete-action"
                  (click)="deleteInvite(item)"
                  [disabled]="notifications.activeInviteActionId() === item.groupInviteId">
                  Delete Request
                </button>
              </div>
            </div>
          </article>
        } @else {
          <article class="notification-card" [class.unread]="item.unread">
            <span class="avatar" [class.muted]="muted">{{ item.avatarText }}</span>
            <div class="notification-copy">
              <div class="notification-line">
                <h4>{{ item.title }}</h4>
                @if (item.unread) {
                  <span class="dot" aria-label="Unread"></span>
                }
              </div>
              <p>{{ item.message }}</p>
              <span class="time">{{ item.time }}</span>
            </div>
            @if (item.actionUrl) {
              <a class="action" [routerLink]="item.actionUrl" (click)="notifications.markRead(item.id)">
                {{ item.actionLabel || 'Open' }}
              </a>
            }
          </article>
        }
      </ng-template>
    </section>
  `,
  styles: `
    .notifications-shell { max-width: 1180px; margin: 0 auto; padding: 1.35rem 1rem 2rem; color: #111827; }
    .notifications-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.1rem; }
    .breadcrumb {
      margin: 0 0 .9rem;
      font-size: 1.28rem;
      font-weight: 500;
      color: #2f2f2f;
      line-height: 1.2;
    }
    .breadcrumb a { color: inherit; text-decoration: none; }
    .breadcrumb .sep {
      padding: 0 .45rem;
      color: #444;
      font-weight: 400;
    }
    .breadcrumb .active { color: #e30000; }
    h2 { margin: 0; font-size: 2rem; letter-spacing: 0; }
    .notifications-head button {
      border: 1px solid #111827;
      border-radius: .55rem;
      background: #fff;
      color: #111827;
      padding: .58rem .9rem;
      font-weight: 700;
      cursor: pointer;
    }
    .notification-layout { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 1.2rem; align-items: start; }
    .notification-rail { position: sticky; top: calc(var(--header-height, 5.3rem) + 1rem); display: grid; gap: .35rem; }
    .rail-item {
      border: 0;
      background: transparent;
      color: #334155;
      text-align: left;
      padding: .7rem .85rem;
      border-radius: .45rem;
      font-weight: 700;
      cursor: pointer;
    }
    .rail-item.active,
    .rail-item:hover { background: #eef2ff; color: #111827; }
    .notification-feed { display: grid; gap: .75rem; }
    .notification-feed h3 { margin: .25rem 0; font-size: 1rem; color: #475569; }
    .notification-card,
    .request-card {
      display: grid;
      grid-template-columns: 52px minmax(0, 1fr) auto;
      gap: .85rem;
      align-items: center;
      padding: .95rem;
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: .55rem;
      box-shadow: 0 10px 22px rgba(15, 23, 42, .05);
    }
    .notification-card.unread,
    .request-card.unread { background: #f5f8ff; border-color: #c7d2fe; }
    .request-card { grid-template-columns: 58px minmax(0, 1fr); align-items: start; border-radius: .25rem; }
    .avatar {
      width: 52px;
      height: 52px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #111827;
      color: #fff;
      font-weight: 800;
      letter-spacing: 0;
    }
    .avatar.muted { background: #e5e7eb; color: #111827; }
    .request-avatar {
      border-radius: .2rem;
      background: linear-gradient(135deg, #214d8f, #6aa1d8);
    }
    .notification-copy { min-width: 0; display: grid; gap: .18rem; }
    .notification-line { display: flex; align-items: center; gap: .5rem; min-width: 0; }
    h4 { margin: 0; font-size: 1rem; line-height: 1.3; }
    p { margin: 0; color: #475569; line-height: 1.35; }
    .time { color: #64748b; font-size: .88rem; font-weight: 600; }
    .dot { width: .55rem; height: .55rem; border-radius: 999px; background: #2563eb; flex: 0 0 auto; }
    .action {
      color: #111827;
      border: 1px solid #111827;
      border-radius: .45rem;
      padding: .45rem .7rem;
      text-decoration: none;
      font-weight: 700;
      white-space: nowrap;
    }
    .action:hover { background: #111827; color: #fff; }
    .request-actions {
      display: flex;
      gap: .55rem;
      flex-wrap: wrap;
      margin-top: .45rem;
    }
    .request-actions button {
      min-height: 34px;
      border-radius: .15rem;
      padding: 0 .9rem;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }
    .request-actions button:disabled { opacity: .65; cursor: not-allowed; }
    .confirm-action { border: 1px solid #1f4e8c; background: #315c9a; color: #fff; }
    .delete-action { border: 1px solid #c7cbd3; background: #f5f6f8; color: #374151; }
    @media (max-width: 780px) {
      .notification-layout { grid-template-columns: 1fr; }
      .notification-rail { position: static; display: flex; overflow-x: auto; padding-bottom: .2rem; }
      .rail-item { white-space: nowrap; }
      .notification-card,
      .request-card { grid-template-columns: 44px minmax(0, 1fr); align-items: start; }
      .avatar { width: 44px; height: 44px; }
      .action { grid-column: 2; justify-self: start; }
    }
  `
})
export class NotificationsPageComponent {
  readonly notifications = inject(NotificationsService);

  private readonly markDisplayedUnreadAsRead = effect(() => {
    if (this.notifications.unreadCount() > 0) {
      this.notifications.markDisplayedUnreadAsRead();
    }
  });

  todayItems(): AppNotification[] {
    return this.notifications.items().slice(0, 2);
  }

  earlierItems(): AppNotification[] {
    return this.notifications.items().slice(2);
  }

  acceptInvite(item: AppNotification): void {
    this.notifications.acceptGroupInvite(item);
  }

  deleteInvite(item: AppNotification): void {
    this.notifications.deleteGroupInvite(item);
  }

  inviteInitials(item: AppNotification): string {
    const name = (item.groupName || item.title || 'Group').trim();
    const parts = name.split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? 'G';
    const second = parts.length > 1 ? parts[1]?.[0] : parts[0]?.[1];
    return `${first}${second ?? ''}`.toUpperCase();
  }
}
