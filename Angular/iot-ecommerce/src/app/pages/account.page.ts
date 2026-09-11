import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Order, SoftwareApp, Subscription } from '../core/models';
import { ThemeService } from '../core/theme.service';

type AccountTile = {
  title: string;
  icon: string;
  tone: string;
  mobileTone?: string;
  route: string;
  queryParams?: Record<string, string>;
  action: string;
  featured?: boolean;
  requiresPurchasedPlan?: boolean;
  requiresGroupPlan?: boolean;
};

@Component({
  selector: 'app-account-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="account-dashboard">
      <header class="mobile-titlebar">
        <h1>Account Settings</h1>
        <a class="mobile-create-group" routerLink="/account/groups/create"><i class="material-symbols-outlined">add</i>Create Group</a>
      </header>

      <label class="theme-setting mobile-theme-setting">
        <span class="material-symbols-outlined" aria-hidden="true">palette</span>
        <span>Theme</span>
        <select aria-label="Theme" [value]="theme.theme()" (change)="changeTheme($event)">
          <option value="light">Light Mode</option>
          <option value="dark">Dark Mode</option>
        </select>
      </label>

      <div class="desktop-heading">
        <div class="heading-row">
          <h1>Account Settings</h1>
          <div class="heading-actions">
            <label class="theme-setting">
              <span class="material-symbols-outlined" aria-hidden="true">palette</span>
              <span>Theme</span>
              <select aria-label="Theme" [value]="theme.theme()" (change)="changeTheme($event)">
                <option value="light">Light Mode</option>
                <option value="dark">Dark Mode</option>
              </select>
            </label>
            <a routerLink="/account/groups/create"><i class="material-symbols-outlined">add</i>Create Group</a>
          </div>
        </div>
      </div>

      <div class="tiles-grid">
        @for (tile of tiles(); track tile.title) {
          <a class="account-tile" [class.featured]="tile.featured" [style.--tone]="tile.tone" [style.--mobile-tone]="tile.mobileTone || tile.tone" [routerLink]="tile.route" [queryParams]="tile.queryParams">
            <div class="tile-main"><span class="icon-box"><i class="material-symbols-outlined">{{ tile.icon }}</i></span>@if (!tile.featured) { <i class="mobile-chevron material-symbols-outlined">chevron_right</i> }<h3>{{ tile.title }}</h3></div>
            <div class="tile-action"><span>{{ tile.action }}</span><i class="material-symbols-outlined">chevron_right</i></div>
          </a>
        }
      </div>

    </main>
  `,
  styles: `
    :host{display:block;color:#111a2e;font-family:Inter,Arial,sans-serif}*{box-sizing:border-box}a{color:inherit;text-decoration:none}button,input{font:inherit}.account-dashboard{min-height:100vh;padding:58px 40px 40px;background:#f7f9fc}.mobile-titlebar,.mobile-search,.quick-tabs,.mobile-section-heading,.logout-button,.account-mobile-nav,.mobile-only,.mobile-badge,.mobile-status{display:none}.desktop-heading{margin:0 auto 38px;max-width:1520px}.desktop-heading nav{display:flex;align-items:center;gap:11px;margin-bottom:18px;color:#8ca0ba;font-size:15px;font-weight:600}.desktop-heading nav b{height:28px;max-width:116px;padding:5px 11px;border:1px solid #fecaca;border-radius:8px;color:#dc2626;background:#fff1f2;font-weight:600;line-height:1.05}.heading-row{display:flex;align-items:center;justify-content:space-between;gap:28px}.title-line{display:flex;align-items:center;gap:14px}h1{margin:0;font-size:38px;letter-spacing:-1.7px;line-height:1.05}.heading-row p{margin:8px 0 0;color:#667a96;font-size:18px}.live-pill{display:inline-flex;align-items:center;gap:8px;min-width:109px;padding:6px 13px;border:1px solid #9debcf;border-radius:999px;color:#047857;background:#ecfdf5;font-size:14px;line-height:1}.live-pill b{width:8px;height:8px;border-radius:50%;background:#34d399}.heading-actions{display:flex;gap:15px}.heading-actions button,.heading-actions a{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:46px;border:1px solid #d8e0eb;border-radius:10px;background:#fff;color:#344258;padding:0 20px;font-weight:600;box-shadow:0 2px 4px #0f172a14}.heading-actions a{min-width:188px;border-color:#c81925;color:#fff;background:#df1f2a;font-size:17px}.heading-actions i{font-size:20px}
    .theme-setting{display:flex;align-items:center;gap:9px;min-height:46px;padding:0 10px 0 14px;border:1px solid #d8e0eb;border-radius:10px;background:#fff;color:#344258;font-size:14px;font-weight:700;box-shadow:0 2px 4px #0f172a14}.theme-setting>.material-symbols-outlined{color:#75869d;font-size:20px}.theme-setting select{min-width:116px;height:34px;padding:0 28px 0 10px;border:1px solid #d5deea;border-radius:7px;background:#f7f9fc;color:#25334a;font-weight:600;cursor:pointer}.mobile-theme-setting{display:none}.identity-card{position:relative;display:flex;align-items:center;gap:20px;max-width:1520px;min-height:122px;margin:0 auto 40px;padding:25px;border:1px solid #dce5ef;border-radius:20px;background:linear-gradient(105deg,#fff 76%,#f2fcfb);box-shadow:0 2px 4px #0f172a14}.avatar-wrap{position:relative;flex:0 0 auto}.identity-avatar{display:grid;place-items:center;width:72px;height:72px;border-radius:22px;color:#fff;background:linear-gradient(145deg,#07564f,#091729);font-size:24px;font-weight:800}.presence{position:absolute;right:-1px;bottom:0;width:21px;height:21px;border:3px solid #fff;border-radius:50%;background:#10b981}.identity-copy{min-width:0}.identity-name{display:flex;align-items:center;gap:9px;font-size:23px;font-weight:750}.verified{display:none}.role{padding:5px 10px;border:1px solid #fecaca;border-radius:6px;color:#dc2626;background:#fff1f2;font-size:13px;font-weight:500}.identity-copy p{display:flex;align-items:center;gap:10px;margin:5px 0 0;color:#657894;font-size:15px}.identity-copy p b{color:#c9d3df}.mono{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px}.edit-profile,.identity-plan,.switch-org{display:none}.desktop-profile-tools{display:flex;align-items:center;gap:16px;margin-left:auto}.desktop-profile-tools>span{display:flex;align-items:center;gap:7px;width:226px;height:36px;padding:0 15px;border:1px solid #e1e7ef;border-radius:9px;color:#72839a;background:#f5f7fa;font-size:14px}.desktop-profile-tools>span b{color:#144c4c}.desktop-profile-tools>span i{margin-left:auto;color:#f59e0b;font-size:18px}.desktop-profile-tools label{display:flex;align-items:center;width:275px;height:36px;padding:0 12px;border:1px solid #d5deea;border-radius:9px;background:#fff}.desktop-profile-tools label i{color:#91a4bd;font-size:20px}.desktop-profile-tools input{width:100%;border:0;outline:0;color:#344258;background:transparent;padding:0 9px}
    .tiles-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:25px;max-width:1520px;margin:0 auto 40px}.account-tile,.developer-tile{overflow:hidden;min-height:234px;border:1px solid #dce5ef;border-radius:20px;background:#fff;box-shadow:0 2px 3px #0f172a12}.tile-main{position:relative;min-height:175px;padding:30px}.icon-box{display:grid;place-items:center;width:61px;height:61px;border:1px solid color-mix(in srgb,var(--tone) 20%,white);border-radius:15px;color:var(--tone);background:color-mix(in srgb,var(--tone) 8%,white);box-shadow:0 2px 3px #0f172a0d}.icon-box i{font-size:31px;font-variation-settings:'wght' 400}.tile-main h3{margin:27px 0 0;font-size:21px;line-height:1.15}.tile-badge{position:absolute;top:44px;right:30px;min-width:82px;padding:6px 13px;border:1px solid color-mix(in srgb,var(--tone) 25%,white);border-radius:999px;color:var(--tone);background:color-mix(in srgb,var(--tone) 7%,white);font-size:13px;text-align:center}.tile-action{display:flex;align-items:center;justify-content:space-between;min-height:59px;padding:0 30px;border-top:1px solid #e8edf3;color:var(--tone);background:#fbfcfe;font-size:15px;font-weight:600}.tile-action i{font-size:23px}.mobile-chevron{display:none}.developer-tile{--tone:#ff8e96;color:#fff;border-color:#8d1d22;background:linear-gradient(140deg,#8b1c20,#270e1c)}.developer-tile .icon-box{border-color:#ffffff40;color:#74efe5;background:#ffffff1f}.developer-tile .tile-badge{border-color:#a61d25;color:#fda4af;background:#25060d40}.developer-tile .tile-action{border-color:#ffffff14;color:#fda4af;background:#100f1d94}.desktop-status{display:flex;align-items:center;justify-content:space-between;gap:20px;max-width:1520px;min-height:72px;margin:0 auto;padding:0 25px;border:1px solid #dce5ef;border-radius:20px;background:#fff;color:#667a96;box-shadow:0 2px 3px #0f172a0f;font-size:14px}.desktop-status p{display:flex;align-items:center;gap:7px;margin:0}.desktop-status p i{width:13px;height:13px;margin-right:7px;border-radius:50%;background:#10b981}.desktop-status nav{display:flex;gap:35px}@media(max-width:1100px) and (min-width:701px){.tiles-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.desktop-profile-tools label{display:none}}
    @media(max-width:700px){:host{font-family:Inter,Arial,sans-serif}.account-dashboard{width:100vw;min-height:100dvh;overflow-x:hidden;padding:0 21px 118px;background:#f8fafc}.desktop-heading,.desktop-status,.desktop-profile-tools,.desktop-only,.developer-tile,.desktop-badge{display:none}.mobile-only{display:inline}.mobile-titlebar{display:flex;align-items:center;justify-content:space-between;height:99px;margin:0 -21px;padding:21px 26px 15px;border-bottom:1px solid #dfe6ee;background:#f8fafc}.mobile-titlebar span{color:#e71f4b;font-size:14px;font-weight:800;letter-spacing:.2px}.mobile-titlebar h1{margin-top:8px;font-size:29px;letter-spacing:-.5px}.mobile-title-actions{display:flex;align-items:center;gap:17px}.round-action,.mini-avatar{position:relative;display:grid;place-items:center;width:46px;height:46px;border:1px solid #dce4ed;border-radius:50%;background:#fff;box-shadow:0 2px 4px #0f172a14}.round-action i{color:#526277;font-size:23px}.round-action b{position:absolute;top:7px;right:7px;width:10px;height:10px;border:2px solid #fff;border-radius:50%;background:#10b981}.mini-avatar{border:2px solid #164e50;color:#fff;background:#101a2d;font-size:16px;font-weight:700}.identity-card{display:grid;grid-template-columns:auto minmax(0,1fr) auto;width:100%;min-width:0;align-items:center;gap:0 16px;min-height:164px;margin:20px 0;padding:20px;border:0;border-radius:20px;color:#fff;background:linear-gradient(125deg,#111b31,#0b4d4b);box-shadow:0 10px 18px #0f172a29}.identity-avatar{width:61px;height:61px;border:1px solid #147c7a;border-radius:20px;color:#55e0cc;background:#123b48;font-size:22px}.presence{right:-11px;bottom:-11px;width:36px;height:36px;border:5px solid #0c4145;background:#24d0a7;box-shadow:inset 0 0 0 4px #0c6460}.identity-copy{overflow:hidden}.identity-name{gap:5px;color:#fff;font-size:19px;white-space:nowrap}.verified{display:inline;color:#2dd4bf;font-size:17px}.role{display:none}.identity-copy p{gap:7px;margin-top:5px;color:#d8e0e9;font-size:14px;white-space:nowrap}.identity-copy p .mono{color:#2dd4bf;font-size:12px}.edit-profile{display:grid;place-items:center;justify-self:end;width:42px;height:42px;border:1px solid #ffffff24;border-radius:13px;color:#d9e6eb;background:#ffffff1f}.edit-profile i{font-size:20px}.identity-plan,.switch-org{align-self:end;display:flex;align-items:center;height:43px;border-top:1px solid #ffffff1f;padding-top:13px}.identity-plan{grid-column:1/3;gap:12px}.identity-plan b{width:131px;padding:5px 11px;border:1px solid #187d7b;border-radius:999px;color:#5eead4;background:#11686561;font-size:11px}.identity-plan span{color:#d6dde5;font-size:14px}.switch-org{grid-column:3;color:#49e5d1;font-size:14px;font-weight:600;white-space:nowrap}.switch-org i{font-size:20px}
    .mobile-search{display:flex;align-items:center;height:52px;margin:0 0 20px;padding:0 16px;border:1px solid #d8e1eb;border-radius:15px;background:#fff;box-shadow:0 2px 4px #0f172a12}.mobile-search i{color:#8ea2bc;font-size:21px}.mobile-search input{width:100%;border:0;outline:0;padding:0 12px;color:#263246;background:transparent;font-size:16px}.quick-tabs{display:flex;gap:10px;margin:0 -21px 26px;padding:0 21px;overflow:hidden}.quick-tabs a{display:flex;flex:0 0 auto;align-items:center;justify-content:center;gap:8px;height:37px;min-width:118px;padding:0 16px;border:1px solid #d6e0eb;border-radius:999px;color:#334158;background:#fff;font-size:14px}.quick-tabs a.active{border-color:#ed1b4b;color:#fff;background:#ed1b4b;font-weight:700}.quick-tabs i{font-size:17px}.mobile-section-heading{display:flex;align-items:center;justify-content:space-between;margin:0 3px 13px}.mobile-section-heading h2{margin:0;color:#68778d;font-size:15px;letter-spacing:.5px}.mobile-section-heading span{color:#e91d4b;font:13px ui-monospace,SFMono-Regular,Consolas,monospace}.tiles-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin:0}.account-tile{--tone:var(--mobile-tone)!important;min-height:126px;border-radius:17px}.tile-main{min-height:124px;padding:18px}.icon-box{width:51px;height:51px;border-radius:14px}.icon-box i{font-size:27px}.tile-main h3{position:absolute;left:18px;right:8px;bottom:17px;margin:0;color:#243047;font-size:16px;font-weight:500;white-space:nowrap}.mobile-badge{display:block}.tile-badge{top:19px;right:16px;min-width:0;padding:5px 8px;border:0;color:var(--tone);font-size:12px;font-weight:700}.mobile-status{position:absolute;top:20px;right:17px;display:block;width:13px;height:13px;border-radius:50%;background:#10b981}.mobile-status.alert{background:#f59e0b}.mobile-chevron{position:absolute;top:19px;right:15px;display:block;color:#ccd8e5;font-size:23px}.tile-action{display:none}.account-tile.featured{grid-column:1/-1;min-height:90px;border:0;border-radius:18px;background:linear-gradient(100deg,#e8174c,#11182c)}.account-tile.featured .tile-main{display:flex;align-items:center;min-height:90px;padding:17px 18px}.account-tile.featured .icon-box{flex:0 0 auto;border-color:#ffffff4d;color:#fff;background:#ffffff2e}.account-tile.featured h3{position:static;margin-left:18px;color:#fff;font-size:16px;font-weight:600}.account-tile.featured .desktop-badge{display:none}.account-tile.featured .mobile-badge{position:static;display:flex;align-items:center;gap:4px;margin-left:auto;padding:10px 13px;border:1px solid #ffffff40;color:#fff;background:#ffffff29;font-size:13px}.account-tile.featured .mobile-badge:after{content:'›';font-size:22px;line-height:12px}.logout-button{display:flex;align-items:center;justify-content:center;gap:11px;width:100%;height:53px;margin:30px 0 0;border:1px solid #fecdd3;border-radius:15px;color:#e61e4d;background:#fff1f2;box-shadow:0 2px 4px #0f172a0f;font-size:14px;letter-spacing:.2px}.logout-button i{font-size:18px}.account-mobile-nav{position:fixed;z-index:50;right:0;bottom:0;left:0;display:grid;grid-template-columns:repeat(4,1fr);height:80px;border-top:1px solid #dbe3ec;background:#fff}.account-mobile-nav a{position:relative;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:3px;color:#91a4bd;font-size:11px}.account-mobile-nav i{font-size:25px}.account-mobile-nav a.active{color:#ed1748;font-weight:700}.account-mobile-nav a b{position:absolute;top:13px;left:calc(50% + 10px);width:8px;height:8px;border:2px solid #fff;border-radius:50%;background:#ed1748}}
    .account-tile.featured h3{order:2}.account-tile.featured .tile-badge{order:3}
    @media(max-width:390px){.account-dashboard{padding-inline:15px}.mobile-titlebar{margin-inline:-15px;padding-inline:20px}.identity-card{padding:16px;gap:0 11px}.identity-name{font-size:16px}.identity-plan b{width:auto}.quick-tabs{margin-inline:-15px;padding-inline:15px}.tile-main h3{font-size:14px}}
    @media(max-width:700px){.mobile-titlebar{margin-bottom:12px}.mobile-titlebar h1{margin:0;font-size:25px}.mobile-create-group{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:120px;height:42px;padding:0 12px;border-radius:11px;color:#fff;background:#df1f2a;box-shadow:0 2px 4px #0f172a14;font-size:13px;font-weight:700;white-space:nowrap}.mobile-create-group i{font-size:19px}.mobile-theme-setting{display:flex;width:100%;margin:0 0 20px;padding:7px 8px 7px 13px}.mobile-theme-setting>span{font-size:12px}.mobile-theme-setting select{min-width:118px;height:32px;margin-left:auto;font-size:12px}}
    @media(max-width:390px){.mobile-titlebar h1{font-size:22px}.mobile-create-group{min-width:108px;padding-inline:8px;font-size:12px}}
    @media(max-width:700px){.account-dashboard{padding-bottom:80px}}
  `
})
export class AccountPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private hasPurchasedPlan = false;
  private hasGroupPlan = false;

  private readonly allTiles: AccountTile[] = [
    { title:'My Orders', icon:'shopping_bag', tone:'#087f76', mobileTone:'#d91b64', route:'/my-orders', action:'Manage shipments' },
    { title:'My Apps', icon:'desktop_windows', tone:'#0079b5', mobileTone:'#1769e0', route:'/my-apps', queryParams:{from:'account'}, action:'Configure gateways' },
    { title:'My Wishlist', icon:'favorite', tone:'#e41467', mobileTone:'#8d31ff', route:'/wishlist', action:'Review quote drafts' },
    { title:'Account Profile', icon:'person', tone:'#4738e8', route:'/profile', queryParams:{from:'account'}, action:'Edit personal record' },
    { title:'Notifications', icon:'notifications', tone:'#d96f00', route:'/notifications', action:'Alert dispatch log' },
    { title:'Security', icon:'verified_user', tone:'#008a70', route:'/account/security', action:'Review authentication' },
    { title:'Addresses', icon:'location_on', tone:'#ec174c', route:'/account/address', action:'Manage hubs & sites' },
    { title:'Group', icon:'groups', tone:'#1455e8', mobileTone:'#0096b8', route:'/account/groups', queryParams:{from:'account'}, action:'Manage teams' },
    { title:'Chat', icon:'chat_bubble', tone:'#7133ff', route:'/chat', action:'Open concierge chat' },
    { title:'Purchased Licenses', icon:'confirmation_number', tone:'#a64606', route:'/account/license', action:'License inventory pool', requiresPurchasedPlan:true },
    { title:'Assign Licenses', icon:'key', tone:'#d83c00', route:'/account/user', action:'Provision seats now', featured:true, requiresGroupPlan:true }
  ];

  readonly tiles = signal<AccountTile[]>(this.visibleTiles());

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) return;

    forkJoin({
      subscriptions: this.api.getMySubscriptions(true).pipe(catchError(() => of([] as Subscription[]))),
      softwareApps: this.api.getSoftwareApps().pipe(catchError(() => of([] as SoftwareApp[]))),
      orders: this.api.getMyOrders().pipe(catchError(() => of([] as Order[])))
    }).subscribe(({ subscriptions, softwareApps, orders }) => {
      const ownedSubscriptions = this.ownedActiveSubscriptions(subscriptions);
      const paidSoftwareOrders = this.paidSoftwareOrders(orders, softwareApps);
      this.hasPurchasedPlan = ownedSubscriptions.length > 0 || paidSoftwareOrders.length > 0;
      this.hasGroupPlan =
        ownedSubscriptions.some(subscription => this.isGroupPlan(subscription)) ||
        paidSoftwareOrders.some(order => order.items.some(item => this.isGroupPlanType(item.planType)));
      this.tiles.set(this.visibleTiles());
    });
  }

  changeTheme(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.theme.setTheme(value === 'dark' ? 'dark' : 'light');
  }

  private visibleTiles(): AccountTile[] {
    return this.allTiles.filter(tile =>
      (!tile.requiresPurchasedPlan || this.hasPurchasedPlan) &&
      (!tile.requiresGroupPlan || this.hasGroupPlan)
    );
  }

  private ownedActiveSubscriptions(subscriptions: Subscription[]): Subscription[] {
    const now = Date.now();
    return subscriptions.filter(subscription => {
      const expiresAt = Date.parse(subscription.expiredOn);
      // /subscriptions/mine is already scoped to the signed-in tenant user.
      // `createdBy` contains a tenant-user id, while AuthService exposes the
      // identity-user id, so comparing those values hides valid purchases.
      return subscription.isActive !== false &&
        !subscription.isExpired &&
        (!Number.isFinite(expiresAt) || expiresAt >= now);
    });
  }

  private paidSoftwareOrders(orders: Order[], softwareApps: SoftwareApp[]): Order[] {
    const softwareIds = new Set(softwareApps.map(app => Number(app.softwareAppId)).filter(id => id > 0));
    return orders.filter(order =>
      order.paymentStatus === 2 &&
      order.status !== 5 &&
      order.status !== 6 &&
      order.items.some(item => {
        const productKind = (item.productKind || '').trim().toLowerCase();
        // Older group-plan checkouts persisted the default `Physical` kind.
        // Group plans are app-only, so PlanType is authoritative for those rows.
        return softwareIds.has(Number(item.productId)) ||
          productKind.includes('software') ||
          productKind.includes('app') ||
          this.isGroupPlanType(item.planType);
      })
    );
  }

  private isGroupPlan(subscription: Subscription): boolean {
    if (this.isGroupPlanType(subscription.planType)) return true;
    if (subscription.planType?.trim()) return false;
    return Math.max(Number(subscription.noOfLicensesAssigned || 0), Number(subscription.noOfLicenses || 0)) > 1;
  }

  private isGroupPlanType(planType?: string): boolean {
    return (planType || '').trim().toLowerCase().includes('group');
  }
}
