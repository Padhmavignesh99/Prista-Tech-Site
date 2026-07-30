import { Component, computed, effect, inject, signal } from '@angular/core';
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
        <button type="button" class="desktop-mark-all" (click)="notifications.markAllRead()">Mark all as read</button>
      </div>

      <div class="notification-layout">
        <aside class="notification-rail" aria-label="Notification filters">
          <div class="mobile-filter-row">
            <button
              type="button"
              class="filter-trigger"
              [attr.aria-expanded]="filterMenuOpen()"
              (click)="toggleFilterMenu()"
            >
              Filters <span aria-hidden="true">{{ filterMenuOpen() ? '⌃' : '⌄' }}</span>
            </button>
            <button type="button" class="mobile-mark-all" (click)="notifications.markAllRead()">Mark as read</button>
          </div>
          @if (filterMenuOpen()) {
            <div class="filter-menu">
              <button type="button" class="rail-item" [class.active]="selectedFilter() === 'all'" (click)="setFilter('all')">All</button>
              <button type="button" class="rail-item" [class.active]="selectedFilter() === 'unread'" (click)="setFilter('unread')">Unread</button>
              <button type="button" class="rail-item" [class.active]="selectedFilter() === 'orders'" (click)="setFilter('orders')">Orders</button>
              <button type="button" class="rail-item" [class.active]="selectedFilter() === 'account'" (click)="setFilter('account')">Account</button>
            </div>
          }
        </aside>

        <div class="notification-feed">
          <h3>Today</h3>
          <div class="mobile-filter-placement">
            <button type="button" class="filter-trigger" [attr.aria-expanded]="filterMenuOpen()" (click)="toggleFilterMenu()">
              Filters <span aria-hidden="true">{{ filterMenuOpen() ? '⌃' : '⌄' }}</span>
            </button>
            <button type="button" class="mobile-mark-all" (click)="notifications.markAllRead()">Mark as read</button>
            @if (filterMenuOpen()) {
              <div class="filter-menu mobile-filter-menu">
                <button type="button" class="rail-item" [class.active]="selectedFilter() === 'all'" (click)="setFilter('all')">All</button>
                <button type="button" class="rail-item" [class.active]="selectedFilter() === 'unread'" (click)="setFilter('unread')">Unread</button>
                <button type="button" class="rail-item" [class.active]="selectedFilter() === 'orders'" (click)="setFilter('orders')">Orders</button>
                <button type="button" class="rail-item" [class.active]="selectedFilter() === 'account'" (click)="setFilter('account')">Account</button>
              </div>
            }
          </div>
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
    .notification-rail { position: sticky; top: calc(var(--header-height, 5.3rem) + 1rem); position: relative; width: 210px; }
    .mobile-filter-row { display: block; }
    .mobile-filter-placement { display: none; }
    .mobile-mark-all { display: none; }
    .filter-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 42px;
      border: 1px solid #cfd6e2;
      border-radius: .6rem;
      background: #fff;
      color: #334155;
      padding: .55rem .75rem;
      font-size: .9rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 3px 8px rgba(15, 23, 42, .06);
      transition: border-color .18s ease, box-shadow .18s ease, background .18s ease;
    }
    .filter-trigger:hover,
    .filter-trigger[aria-expanded='true'] { border-color: #7180d4; box-shadow: 0 0 0 3px rgba(83, 99, 200, .12); }
    .filter-trigger span { color: #64748b; font-size: 1rem; line-height: 1; }
    .filter-menu {
      position: absolute;
      z-index: 5;
      top: calc(100% + .45rem);
      left: 0;
      width: 100%;
      padding: .45rem;
      border: 1px solid #cfd6e2;
      border-radius: .7rem;
      background: #fff;
      box-shadow: 0 14px 28px rgba(15, 23, 42, .16);
    }
    .rail-item {
      width: 100%;
      display: block;
      border: 0;
      background: transparent;
      color: #475569;
      text-align: left;
      padding: .62rem .7rem;
      border-radius: .45rem;
      font-size: .88rem;
      font-weight: 600;
      cursor: pointer;
    }
    .rail-item.active,
    .rail-item:hover { background: #eeedff; color: #4657b6; }
    .rail-item:focus-visible { outline: 2px solid #6674d4; outline-offset: -2px; }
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
      .notifications-shell {
        padding: 1.15rem 1.1rem 2.35rem;
      }
      .notifications-head {
        align-items: center;
        flex-wrap: nowrap;
        gap: .7rem;
        margin-bottom: .85rem;
      }
      .breadcrumb {
        margin-bottom: .55rem;
        font-size: 1rem;
      }
      h2 { font-size: 2rem; line-height: 1.05; }
      .notifications-head button {
        flex: 0 0 auto;
        padding: .62rem .78rem;
        border-color: #edf0f4;
        box-shadow: 0 2px 7px rgba(15, 23, 42, .06);
        font-size: .92rem;
      }
      .desktop-mark-all { display: none !important; }
      .notification-layout { display: block; }
      .notification-rail {
        /* Keep the popup anchored to the filter control on small screens. */
        position: relative;
        width: 100%;
        margin-bottom: 1rem;
        display: none;
      }
      .mobile-filter-row { display: flex; align-items: center; gap: .7rem; width: 100%; }
      .filter-trigger { flex: 1 1 auto; width: auto; min-height: 46px; padding: .65rem .85rem; font-size: .92rem; }
      .mobile-filter-placement { position: relative; display: flex; align-items: center; gap: .7rem; margin: -.15rem 0 .7rem; }
      .mobile-filter-placement .filter-trigger { flex: 1 1 auto; }
      .mobile-mark-all { display: inline-flex !important; flex: 0 0 auto !important; align-items: center !important; justify-content: center !important; width: auto !important; min-width: 104px !important; max-width: 125px !important; min-height: 38px !important; padding: 0 .65rem !important; border: 1px solid #e30000 !important; border-radius: .55rem !important; background: #fff !important; color: #d00000 !important; font-size: .68rem !important; font-weight: 700 !important; white-space: nowrap !important; cursor: pointer !important; }
      .mobile-filter-placement .mobile-mark-all { background: #e30000 !important; color: #fff !important; }
      .mobile-filter-menu { top: calc(100% + .35rem) !important; left: 0 !important; right: auto !important; width: calc(100% - 130px) !important; z-index: 30 !important; }
      .filter-menu {
        top: calc(100% + .35rem);
        left: 0;
        right: 0;
        width: auto;
        padding: .5rem;
        z-index: 20;
      }
      .notification-feed { gap: 1rem; }
      .notification-feed h3 {
        margin: 0 0 .1rem;
        font-size: 1.05rem;
      }
      .notification-card,
      .request-card {
        grid-template-columns: 56px minmax(0, 1fr);
        align-items: start;
        padding: 0 .15rem;
        border: 0;
        border-radius: 0;
        background: transparent;
        box-shadow: none;
      }
      .notification-card.unread,
      .request-card.unread { background: transparent; border-color: transparent; }
      .avatar { width: 52px; height: 52px; }
      .notification-copy { gap: .16rem; }
      h4 { font-size: 1rem; }
      p { font-size: 1rem; }
      .time { font-size: .88rem; font-weight: 500; color: #94a3b8; }
      .action {
        grid-column: 2;
        justify-self: stretch;
        width: 100%;
        box-sizing: border-box;
        margin-top: .75rem;
        padding: .62rem .7rem;
        text-align: center;
        border: 2px solid #e1e5ea;
        border-radius: .55rem;
        font-size: 1rem;
      }
      .notification-feed > h3:nth-of-type(2) { margin-top: 1rem; }
    }
  `
})
export class NotificationsPageComponent {
  readonly notifications = inject(NotificationsService);
  readonly selectedFilter = signal<'all' | 'unread' | 'orders' | 'account'>('all');
  readonly filterMenuOpen = signal(false);
  private readonly filteredItems = computed(() => {
    const filter = this.selectedFilter();
    const items = this.notifications.items();
    if (filter === 'unread') return items.filter((item) => item.unread);
    if (filter === 'orders') return items.filter((item) => item.category === 'Order');
    if (filter === 'account') return items.filter((item) => item.category !== 'Order');
    return items;
  });

  private readonly markDisplayedUnreadAsRead = effect(() => {
    if (this.notifications.unreadCount() > 0) {
      this.notifications.markDisplayedUnreadAsRead();
    }
  });

  todayItems(): AppNotification[] {
    return this.filteredItems().slice(0, 2);
  }

  earlierItems(): AppNotification[] {
    return this.filteredItems().slice(2);
  }

  setFilter(filter: 'all' | 'unread' | 'orders' | 'account'): void {
    this.selectedFilter.set(filter);
    this.filterMenuOpen.set(false);
  }

  toggleFilterMenu(): void {
    this.filterMenuOpen.update((open) => !open);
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
