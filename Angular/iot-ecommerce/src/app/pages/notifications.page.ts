import { Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AppNotification, NotificationsService } from '../core/notifications.service';

type FilterKey = 'all' | 'unread' | 'devices' | 'security' | 'firmware' | 'system';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet],
  template: `
    <main class="notification-page">
      <header class="page-header">
        <div>
          <div class="breadcrumb"><a routerLink="/account">Account</a><span>›</span><b>Notifications</b></div>
          <div class="title-line"><h1>Notifications</h1><span class="new-count" [class.hot]="notifications.unreadCount()">{{ notifications.unreadCount() }} new</span></div>
        </div>
        <div class="desktop-actions">
          <label class="notification-search"><span class="material-symbols-outlined">search</span><input #searchBox type="search" placeholder="Search alerts & events..." (input)="search.set(searchBox.value)" /></label>
          <button type="button" (click)="notifications.markAllRead()"><span class="material-symbols-outlined green">check</span>Mark all as read</button>
          <button type="button" (click)="preferencesOpen.set(true)"><span class="material-symbols-outlined">settings</span>Preferences</button>
        </div>
        <div class="mobile-actions">
          <button type="button" (click)="notifications.markAllRead()"><span class="material-symbols-outlined">check_circle</span></button>
          <button type="button" (click)="mobileSearchOpen.update(v => !v)"><span class="material-symbols-outlined">search</span></button>
          <button type="button" (click)="preferencesOpen.set(true)"><span class="material-symbols-outlined">settings</span></button>
        </div>
      </header>

      @if (mobileSearchOpen()) { <label class="mobile-search"><span class="material-symbols-outlined">search</span><input #mobileSearch type="search" placeholder="Search alerts & events..." (input)="search.set(mobileSearch.value)" /></label> }

      <section class="filter-bar">
        <label class="notification-type-select">
          <span class="material-symbols-outlined" aria-hidden="true">filter_list</span>
          <span class="select-label">Filter:</span>
          <select aria-label="Filter notifications by type" [value]="selectedFilter()" (change)="selectedFilter.set($any($event.target).value)">
            @for (filter of filters; track filter.key) {
              <option [value]="filter.key">{{ filter.label }}@if (filter.key === 'all') { ({{ notifications.items().length }}) }@if (filter.key === 'unread') { ({{ notifications.unreadCount() }}) }</option>
            }
          </select>
          <span class="chevron material-symbols-outlined" aria-hidden="true">expand_more</span>
        </label>
        <div class="scopes" aria-label="Notification scope filters">
          <label class="scope-select">
            <span>Site:</span>
            <select aria-label="Filter by site" [value]="selectedSite()" (change)="selectedSite.set($any($event.target).value)">
              <option value="all">All Campuses</option>
              <option value="main">Main Campus</option>
              <option value="warehouse">Warehouse</option>
              <option value="remote">Remote Sites</option>
            </select>
            <span class="chevron material-symbols-outlined" aria-hidden="true">expand_more</span>
          </label>
          <label class="scope-select">
            <span>Priority:</span>
            <select aria-label="Filter by priority" [value]="selectedPriority()" (change)="selectedPriority.set($any($event.target).value)">
              <option value="all">All</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
            </select>
            <span class="chevron material-symbols-outlined" aria-hidden="true">expand_more</span>
          </label>
          <label class="scope-select">
            <span>Date:</span>
            <select aria-label="Filter by date" [value]="selectedDate()" (change)="selectedDate.set($any($event.target).value)">
              <option value="1">Past 24 Hours</option>
              <option value="7">Past 7 Days</option>
              <option value="30">Past 30 Days</option>
              <option value="all">All Time</option>
            </select>
            <span class="chevron material-symbols-outlined" aria-hidden="true">expand_more</span>
          </label>
        </div>
      </section>

      <div class="layout">
        <section class="feed">
          <div class="feed-label"><span>FEED ACTIVITY</span><span>{{ visibleItems().length }} ACTIVE EVENTS</span></div>
          @if (!visibleItems().length) {
            <section class="empty-card">
              <div class="empty-toggle"><b>All Caught Up (Empty Feed)</b><span>Sign In Required</span></div>
              <div class="success-icon"><span class="material-symbols-outlined">notifications_active</span><i class="material-symbols-outlined">check</i></div>
              <h2><span class="desktop">You're all caught up!</span><span class="mobile">All Caught Up</span></h2>
              <p class="desktop">All smart devices, building access controllers, and edge telemetry gateways are operating normally. Any critical alerts, energy warnings, or security logs will appear in this feed.</p>
              <p class="mobile">No pending alerts or facility notifications. All connected edge gateways and access hubs are operating smoothly.</p>
              <div class="sync"><span>● All 128 Hubs Synchronized</span><i>•</i><span>● Firmware up-to-date (v4.2.0)</span><i>•</i><span>Last sweep 2 min ago</span></div>
              <div class="empty-actions"><button class="primary" (click)="notifications.refresh()"><span class="material-symbols-outlined">sync</span><span class="desktop">Refresh Feed</span><span class="mobile">Check for Updates</span></button><button class="desktop" (click)="preferencesOpen.set(true)">Notification Preferences</button></div>
            </section>
          } @else {
            <section class="group">
              <div class="group-title"><h2>Today</h2><span>{{ todayItems().length }} updates</span></div>
              @for (item of todayItems(); track item.id) { <ng-container [ngTemplateOutlet]="card" [ngTemplateOutletContext]="{item:item, muted:false}" /> }
            </section>
            @if (earlierItems().length) {
              <section class="group earlier"><div class="group-title"><h2>Earlier</h2><span>{{ earlierItems().length }} updates</span></div>
                @for (item of earlierItems(); track item.id) { <ng-container [ngTemplateOutlet]="card" [ngTemplateOutletContext]="{item:item, muted:true}" /> }
              </section>
            }
            <button class="load-more">Load older notifications</button>
          }

          @if (!auth.isAuthenticated()) {
            <section class="signin-card">
              <div><span class="signin-badge">▣ &nbsp; ENTERPRISE SIGN-IN</span><h2>Sign in to view personalized alerts & audit logs</h2><p>Viewing role-restricted facility events, badge credential alerts, and physical intrusion logs requires an authenticated tenant session.</p></div>
              <div class="signin-actions"><a class="sso" routerLink="/login">● &nbsp; Sign In with SSO</a><a routerLink="/login">✉ &nbsp; Use Work Email</a></div>
              <footer><span>♢ &nbsp; SOC 2 Type II Certified</span><i>•</i><span>SAML 2.0 / Okta / Azure AD / Ping Identity</span><a routerLink="/login">Access guidelines →</a></footer>
            </section>
            <section class="guest-card">
              <header><b><i></i>ACCESSING AS GUEST</b><span>Restricted</span></header><p>Sign in with your corporate account to view real-time device telemetry, critical security alerts, and facility escalations.</p>
              <a routerLink="/login"><span class="material-symbols-outlined">lock</span>Sign in with Corporate SSO</a><a class="email-link" routerLink="/login">Enter Work Email</a>
              <footer><span class="material-symbols-outlined">verified_user</span>Protected by Enterprise Multi-Factor Authentication</footer>
            </section>
          }
        </section>

        <aside>
          <section class="health"><header><h2>System Health Pulse</h2><span>{{ visibleItems().length ? 'Attention' : 'Optimal' }}</span></header><div class="resolved">Alerts Resolved (Today)<b>{{ visibleItems().length ? '98.4%' : '100.0%' }}</b></div><div class="progress"><i></i></div><div class="stats"><div><small>ACTIVE INCIDENTS</small><strong>{{ unreadVisibleCount() }}</strong><span>● {{ unreadVisibleCount() ? 'Action Needed' : 'All Systems Normal' }}</span></div><div><small>CONNECTED HUBS</small><strong>128</strong><span>● {{ unreadVisibleCount() ? '1 Offline' : '0 Offline' }}</span></div></div></section>
          <section class="delivery"><h2>Delivery Channels</h2><p>Choose where high priority alerts are instantly routed.</p>@for (channel of channels; track channel.key) { <button (click)="toggleChannel(channel.key)"><span class="material-symbols-outlined icon">{{ channel.icon }}</span><b>{{ channel.label }}</b><span class="material-symbols-outlined check" [class.on]="channelEnabled(channel.key)">{{ channelEnabled(channel.key) ? 'check_box' : 'check_box_outline_blank' }}</span></button> }<a href="#" (click)="$event.preventDefault(); preferencesOpen.set(true)">Configure escalation rules →</a></section>
        </aside>
      </div>

      <ng-template #card let-item="item" let-muted="muted"><article class="alert-card" [class.unread]="item.unread" [class.muted]="muted" [attr.data-tone]="tone(item)"><span class="alert-icon material-symbols-outlined">{{ icon(item) }}</span><div><div class="meta"><span>{{ categoryLabel(item) }}</span><time>{{ item.time }}</time></div><h3>{{ item.isGroupInviteRequest ? (item.groupName || item.title) : item.title }}</h3><p>{{ item.isGroupInviteRequest ? (item.invitedBy || 'Business admin') + ' sent you a request to join this group.' : item.message }}</p><div class="card-actions">@if(item.isGroupInviteRequest){<button class="urgent" (click)="notifications.acceptGroupInvite(item)">Confirm</button><button (click)="notifications.deleteGroupInvite(item)">Delete Request</button>}@else if(item.actionUrl){<a [routerLink]="item.actionUrl" [class.urgent]="item.unread" (click)="notifications.markRead(item.id)">{{ item.actionLabel || 'View details' }}</a>}</div></div>@if(item.unread){<i class="dot"></i>}</article></ng-template>

      @if (preferencesOpen()) { <div class="backdrop" (click)="preferencesOpen.set(false)"><section class="dialog" (click)="$event.stopPropagation()"><header><h2>Notification Preferences</h2><button (click)="preferencesOpen.set(false)">×</button></header><p>Choose the delivery channels used for critical enterprise alerts.</p>@for(channel of channels;track channel.key){<label><span class="material-symbols-outlined">{{channel.icon}}</span><b>{{channel.label}}</b><input type="checkbox" [checked]="channelEnabled(channel.key)" (change)="toggleChannel(channel.key)" /></label>}<button class="save" (click)="preferencesOpen.set(false)">Save preferences</button></section></div> }

    </main>
  `,
  styleUrl: './notifications.page.css'
})
export class NotificationsPageComponent {
  readonly notifications = inject(NotificationsService); readonly auth = inject(AuthService);
  readonly selectedFilter = signal<FilterKey>('all'); readonly search = signal(''); readonly selectedSite = signal('all'); readonly selectedPriority = signal('all'); readonly selectedDate = signal('7'); readonly mobileSearchOpen = signal(false); readonly preferencesOpen = signal(false); readonly enabledChannels = signal(new Set(['push','email']));
  readonly filters: {key:FilterKey,label:string}[] = [{key:'all',label:'All'},{key:'unread',label:'Unread'},{key:'devices',label:'Device Alerts'},{key:'security',label:'Security & Access'},{key:'firmware',label:'Firmware & Updates'},{key:'system',label:'System & Billing'}];
  readonly channels = [{key:'push',label:'Push Notifications',icon:'smartphone'},{key:'email',label:'Email Critical Digest',icon:'mail'},{key:'sms',label:'SMS Urgent Escalation',icon:'sms'}];
  readonly visibleItems = computed(() => {
    const filter=this.selectedFilter(), query=this.search().trim().toLowerCase(), site=this.selectedSite(), priority=this.selectedPriority(), date=this.selectedDate();
    return this.notifications.items().filter(item => {
      const matchesCategory=filter==='all'||(filter==='unread'?item.unread:this.filterFor(item)===filter);
      const matchesSearch=!query||`${item.title} ${item.message} ${item.category}`.toLowerCase().includes(query);
      const matchesSite=site==='all'||this.siteFor(item)===site;
      const matchesPriority=priority==='all'||this.priorityFor(item)===priority;
      const created=item.createdAtUtc ? Date.parse(item.createdAtUtc) : Date.now();
      const matchesDate=date==='all'||Date.now()-created<=Number(date)*86400000;
      return matchesCategory&&matchesSearch&&matchesSite&&matchesPriority&&matchesDate;
    });
  });
  readonly todayItems=computed(()=>this.visibleItems().slice(0,3)); readonly earlierItems=computed(()=>this.visibleItems().slice(3)); readonly unreadVisibleCount=computed(()=>this.visibleItems().filter(i=>i.unread).length);
  channelEnabled(k:string){return this.enabledChannels().has(k)} toggleChannel(k:string){const n=new Set(this.enabledChannels());n.has(k)?n.delete(k):n.add(k);this.enabledChannels.set(n)}
  categoryLabel(i:AppNotification){if(i.isGroupInviteRequest)return'Security';const f=this.filterFor(i);return f==='devices'?'Device Alert':f==='firmware'?'System Update':f==='security'?'Security':i.category==='License'?'Ecommerce':i.category}
  tone(i:AppNotification){const t=`${i.title} ${i.message}`.toLowerCase();if(/offline|critical|failed|urgent|disconnect/.test(t))return'critical';if(i.isGroupInviteRequest||i.category==='Security'||i.category==='Group')return'security';if(/complete|success|sync|deployed/.test(t))return'success';if(i.category==='License'||i.category==='Order')return'purple';return'default'}
  icon(i:AppNotification){return({critical:'warning',security:'security',success:'check',purple:'inventory_2',default:'upload'} as Record<string,string>)[this.tone(i)]}
  private priorityFor(i:AppNotification):string{const tone=this.tone(i);return tone==='critical'?'critical':i.unread?'high':'normal'}
  private siteFor(i:AppNotification):string{const text=`${i.title} ${i.message}`.toLowerCase();if(/warehouse|sensor array/.test(text))return'warehouse';if(/remote|gateway|edge|hub/.test(text))return'remote';return'main'}
  private filterFor(i:AppNotification):Exclude<FilterKey,'all'|'unread'>{const t=`${i.title} ${i.message} ${i.category}`.toLowerCase();if(i.category==='Security'||i.category==='Group'||/access|credential|security/.test(t))return'security';if(/firmware|update|patch|version|sync/.test(t))return'firmware';if(i.category==='Order'||i.category==='License'||/billing|invoice|renew/.test(t))return'system';return'devices'}
}
