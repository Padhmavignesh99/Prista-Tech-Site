import {
  ConfirmDialogService
} from "./chunk-HS4H6AQT.js";
import {
  DefaultValueAccessor,
  FormsModule,
  NgControlStatus,
  NgModel
} from "./chunk-JGSEDJ7T.js";
import {
  ApiService
} from "./chunk-WESS4JIT.js";
import {
  Router,
  RouterLink
} from "./chunk-NAVZJYAE.js";
import "./chunk-XX4Q2LGQ.js";
import {
  Component,
  inject,
  setClassMetadata,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵcontrol,
  ɵɵcontrolCreate,
  ɵɵdefineComponent,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵgetCurrentView,
  ɵɵlistener,
  ɵɵnextContext,
  ɵɵrepeater,
  ɵɵrepeaterCreate,
  ɵɵresetView,
  ɵɵrestoreView,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtextInterpolate2,
  ɵɵtwoWayBindingSet,
  ɵɵtwoWayListener,
  ɵɵtwoWayProperty
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import "./chunk-7OWJBBAS.js";

// src/app/pages/account-sites.page.ts
var _forTrack0 = ($index, $item) => $item.siteId;
function AccountSitesPageComponent_Conditional_21_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 14);
    \u0275\u0275text(1, "Loading sites...");
    \u0275\u0275elementEnd();
  }
}
function AccountSitesPageComponent_Conditional_22_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 15);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r0.error);
  }
}
function AccountSitesPageComponent_Conditional_23_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 14);
    \u0275\u0275text(1, "No sites found.");
    \u0275\u0275elementEnd();
  }
}
function AccountSitesPageComponent_Conditional_24_For_1_Template(rf, ctx) {
  if (rf & 1) {
    const _r2 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 16)(1, "p");
    \u0275\u0275text(2);
    \u0275\u0275elementStart(3, "span", 17);
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(5, "div", 18)(6, "button", 19);
    \u0275\u0275listener("click", function AccountSitesPageComponent_Conditional_24_For_1_Template_button_click_6_listener() {
      const site_r3 = \u0275\u0275restoreView(_r2).$implicit;
      const ctx_r0 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r0.editSite(site_r3));
    });
    \u0275\u0275elementStart(7, "span", 11);
    \u0275\u0275text(8, "edit");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(9, "button", 20);
    \u0275\u0275listener("click", function AccountSitesPageComponent_Conditional_24_For_1_Template_button_click_9_listener() {
      const site_r3 = \u0275\u0275restoreView(_r2).$implicit;
      const ctx_r0 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r0.deleteSite(site_r3));
    });
    \u0275\u0275elementStart(10, "span", 11);
    \u0275\u0275text(11, "delete");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const site_r3 = ctx.$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(site_r3.name);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate2("", site_r3.addressLine1, "", site_r3.city ? " | " + site_r3.city : "");
  }
}
function AccountSitesPageComponent_Conditional_24_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275repeaterCreate(0, AccountSitesPageComponent_Conditional_24_For_1_Template, 12, 3, "article", 16, _forTrack0);
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275repeater(ctx_r0.filtered);
  }
}
var AccountSitesPageComponent = class _AccountSitesPageComponent {
  api = inject(ApiService);
  router = inject(Router);
  confirm = inject(ConfirmDialogService);
  sites = [];
  search = "";
  loading = false;
  error = "";
  get filtered() {
    const q = this.search.trim().toLowerCase();
    if (!q)
      return this.sites;
    return this.sites.filter((x) => `${x.name} ${x.addressLine1} ${x.city ?? ""}`.toLowerCase().includes(q));
  }
  ngOnInit() {
    this.load();
  }
  load() {
    this.loading = true;
    this.error = "";
    this.api.getSites().subscribe({
      next: (res) => {
        this.sites = res;
        this.loading = false;
      },
      error: () => {
        this.error = "Failed to load sites.";
        this.loading = false;
      }
    });
  }
  addSite() {
    this.router.navigateByUrl("/account/location/add");
  }
  editSite(site) {
    this.router.navigateByUrl(`/account/location/${site.siteId}/edit`);
  }
  async deleteSite(site) {
    const ok = await this.confirm.confirm({ title: "Delete Site", message: `Delete site "${site.name}"?`, confirmText: "Delete", cancelText: "Cancel", destructive: true });
    if (!ok)
      return;
    this.api.deleteSite(site.siteId).subscribe({
      next: () => {
        this.sites = this.sites.filter((x) => x.siteId !== site.siteId);
      }
    });
  }
  static \u0275fac = function AccountSitesPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountSitesPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountSitesPageComponent, selectors: [["app-account-sites-page"]], decls: 25, vars: 2, consts: [[1, "sites-shell"], [1, "breadcrumb"], ["routerLink", "/account"], [1, "sep"], [1, "active"], [1, "sites-card"], [1, "sites-head"], [1, "sites-actions"], [1, "search-wrap"], ["type", "text", "placeholder", "Search", "aria-label", "Search sites", 3, "ngModelChange", "ngModel"], ["type", "button", "aria-label", "Search", 1, "search-btn"], ["aria-hidden", "true", 1, "material-symbols-outlined"], ["type", "button", 1, "add-btn", 3, "click"], [1, "sites-body"], [1, "status"], [1, "status", "error"], [1, "site-item"], [1, "meta"], [1, "site-item-actions"], ["type", "button", "aria-label", "Edit site", 1, "icon-btn", "edit-btn", 3, "click"], ["type", "button", "aria-label", "Delete site", 1, "icon-btn", "delete-btn", 3, "click"]], template: function AccountSitesPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 0)(1, "p", 1)(2, "a", 2);
      \u0275\u0275text(3, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(4, "span", 3);
      \u0275\u0275text(5, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(6, "span", 4);
      \u0275\u0275text(7, "Sites");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(8, "div", 5)(9, "div", 6)(10, "h2");
      \u0275\u0275text(11, "Sites");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(12, "div", 7)(13, "div", 8)(14, "input", 9);
      \u0275\u0275twoWayListener("ngModelChange", function AccountSitesPageComponent_Template_input_ngModelChange_14_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.search, $event) || (ctx.search = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(15, "button", 10)(16, "span", 11);
      \u0275\u0275text(17, "search");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(18, "button", 12);
      \u0275\u0275listener("click", function AccountSitesPageComponent_Template_button_click_18_listener() {
        return ctx.addSite();
      });
      \u0275\u0275text(19, "Add");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(20, "div", 13);
      \u0275\u0275conditionalCreate(21, AccountSitesPageComponent_Conditional_21_Template, 2, 0, "p", 14)(22, AccountSitesPageComponent_Conditional_22_Template, 2, 1, "p", 15)(23, AccountSitesPageComponent_Conditional_23_Template, 2, 0, "p", 14)(24, AccountSitesPageComponent_Conditional_24_Template, 2, 0);
      \u0275\u0275elementEnd()()();
    }
    if (rf & 2) {
      \u0275\u0275advance(14);
      \u0275\u0275twoWayProperty("ngModel", ctx.search);
      \u0275\u0275control();
      \u0275\u0275advance(7);
      \u0275\u0275conditional(ctx.loading ? 21 : ctx.error ? 22 : ctx.filtered.length === 0 ? 23 : 24);
    }
  }, dependencies: [RouterLink, FormsModule, DefaultValueAccessor, NgControlStatus, NgModel], styles: ["\n[_nghost-%COMP%] {\n  display: block;\n}\n.sites-shell[_ngcontent-%COMP%] {\n  max-width: 1680px;\n  margin: 0 auto;\n  padding: .9rem .75rem 1.2rem;\n  color: #2f2f2f;\n}\n.breadcrumb[_ngcontent-%COMP%] {\n  margin: 0 0 .75rem;\n  font-size: 1.24rem;\n  font-weight: 500;\n  color: #2f2f2f;\n  line-height: 1.2;\n}\n.breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: inherit;\n  text-decoration: none;\n}\n.breadcrumb[_ngcontent-%COMP%]   .sep[_ngcontent-%COMP%] {\n  padding: 0 .45rem;\n  color: #444;\n  font-weight: 400;\n}\n.breadcrumb[_ngcontent-%COMP%]   .active[_ngcontent-%COMP%] {\n  color: #e30000;\n}\n.sites-card[_ngcontent-%COMP%] {\n  border: 1px solid #e5e8ec;\n  border-radius: .45rem;\n  background: #f7f8fa;\n  min-height: 320px;\n  display: grid;\n  grid-template-rows: auto 1fr;\n  overflow: hidden;\n}\n.sites-head[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .7rem;\n  border-bottom: 1px solid #e5e8ec;\n  padding: .62rem .8rem;\n  background: #f5f6f8;\n}\n.sites-head[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 1.1rem;\n  font-weight: 500;\n  color: #1f2227;\n}\n.sites-actions[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: .75rem;\n  width: min(700px, 100%);\n}\n.search-wrap[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 56px;\n  border: 1px solid #d8dde3;\n  background: #fff;\n  border-radius: .3rem;\n  overflow: hidden;\n  flex: 1;\n}\n.search-wrap[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  border: none;\n  outline: none;\n  font-size: .95rem;\n  color: #3a3f45;\n  padding: .45rem .65rem;\n  background: #fff;\n}\n.search-btn[_ngcontent-%COMP%] {\n  border: none;\n  background: #fff;\n  border-left: 1px solid #d8dde3;\n  font-size: .95rem;\n  color: #111;\n  cursor: pointer;\n}\n.add-btn[_ngcontent-%COMP%] {\n  border: none;\n  border-radius: .3rem;\n  min-width: 70px;\n  padding: .38rem .65rem;\n  background: #11a247;\n  color: #fff;\n  font-size: .95rem;\n  font-weight: 500;\n  cursor: pointer;\n}\n.sites-body[_ngcontent-%COMP%] {\n  padding: .8rem;\n  display: flex;\n  flex-wrap: wrap;\n  gap: .8rem;\n  align-content: flex-start;\n}\n.site-item[_ngcontent-%COMP%] {\n  width: min(380px, 100%);\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #f5f6f8;\n  padding: .6rem .75rem;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .6rem;\n}\n.site-item[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: .95rem;\n  font-weight: 500;\n  color: #2f353c;\n  display: flex;\n  flex-direction: column;\n}\n.meta[_ngcontent-%COMP%] {\n  font-size: .8rem;\n  font-weight: 400;\n  color: #556170;\n}\n.site-item-actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: .55rem;\n}\n.icon-btn[_ngcontent-%COMP%] {\n  border: none;\n  border-radius: .35rem;\n  width: 30px;\n  height: 30px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-size: .9rem;\n  cursor: pointer;\n  line-height: 1;\n}\n.edit-btn[_ngcontent-%COMP%] {\n  background: #ececec;\n  color: #111;\n}\n.delete-btn[_ngcontent-%COMP%] {\n  background: #f9e7eb;\n  color: #2f0d14;\n}\n.status[_ngcontent-%COMP%] {\n  margin: .4rem;\n  color: #2f353c;\n}\n.status.error[_ngcontent-%COMP%] {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-sites.page.css.map */"] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountSitesPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-sites-page", standalone: true, imports: [RouterLink, FormsModule], template: `
    <section class="sites-shell">
      <p class="breadcrumb">
        <a routerLink="/account">Account</a>
        <span class="sep">/</span>
        <span class="active">Sites</span>
      </p>

      <div class="sites-card">
        <div class="sites-head">
          <h2>Sites</h2>
          <div class="sites-actions">
            <div class="search-wrap">
              <input type="text" placeholder="Search" aria-label="Search sites" [(ngModel)]="search" />
              <button type="button" class="search-btn" aria-label="Search"><span class="material-symbols-outlined" aria-hidden="true">search</span></button>
            </div>
            <button type="button" class="add-btn" (click)="addSite()">Add</button>
          </div>
        </div>

        <div class="sites-body">
          @if (loading) {
            <p class="status">Loading sites...</p>
          } @else if (error) {
            <p class="status error">{{ error }}</p>
          } @else if (filtered.length === 0) {
            <p class="status">No sites found.</p>
          } @else {
            @for (site of filtered; track site.siteId) {
              <article class="site-item">
                <p>{{ site.name }}<span class="meta">{{ site.addressLine1 }}{{ site.city ? ' | ' + site.city : '' }}</span></p>
                <div class="site-item-actions">
                  <button type="button" class="icon-btn edit-btn" aria-label="Edit site" (click)="editSite(site)"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button>
                  <button type="button" class="icon-btn delete-btn" aria-label="Delete site" (click)="deleteSite(site)"><span class="material-symbols-outlined" aria-hidden="true">delete</span></button>
                </div>
              </article>
            }
          }
        </div>
      </div>
    </section>
  `, styles: ["/* angular:styles/component:css;947961400989f9579929620c8fe61b6face0d45e234784ab9db3879030512d23;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-sites.page.ts */\n:host {\n  display: block;\n}\n.sites-shell {\n  max-width: 1680px;\n  margin: 0 auto;\n  padding: .9rem .75rem 1.2rem;\n  color: #2f2f2f;\n}\n.breadcrumb {\n  margin: 0 0 .75rem;\n  font-size: 1.24rem;\n  font-weight: 500;\n  color: #2f2f2f;\n  line-height: 1.2;\n}\n.breadcrumb a {\n  color: inherit;\n  text-decoration: none;\n}\n.breadcrumb .sep {\n  padding: 0 .45rem;\n  color: #444;\n  font-weight: 400;\n}\n.breadcrumb .active {\n  color: #e30000;\n}\n.sites-card {\n  border: 1px solid #e5e8ec;\n  border-radius: .45rem;\n  background: #f7f8fa;\n  min-height: 320px;\n  display: grid;\n  grid-template-rows: auto 1fr;\n  overflow: hidden;\n}\n.sites-head {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .7rem;\n  border-bottom: 1px solid #e5e8ec;\n  padding: .62rem .8rem;\n  background: #f5f6f8;\n}\n.sites-head h2 {\n  margin: 0;\n  font-size: 1.1rem;\n  font-weight: 500;\n  color: #1f2227;\n}\n.sites-actions {\n  display: flex;\n  align-items: center;\n  gap: .75rem;\n  width: min(700px, 100%);\n}\n.search-wrap {\n  display: grid;\n  grid-template-columns: 1fr 56px;\n  border: 1px solid #d8dde3;\n  background: #fff;\n  border-radius: .3rem;\n  overflow: hidden;\n  flex: 1;\n}\n.search-wrap input {\n  border: none;\n  outline: none;\n  font-size: .95rem;\n  color: #3a3f45;\n  padding: .45rem .65rem;\n  background: #fff;\n}\n.search-btn {\n  border: none;\n  background: #fff;\n  border-left: 1px solid #d8dde3;\n  font-size: .95rem;\n  color: #111;\n  cursor: pointer;\n}\n.add-btn {\n  border: none;\n  border-radius: .3rem;\n  min-width: 70px;\n  padding: .38rem .65rem;\n  background: #11a247;\n  color: #fff;\n  font-size: .95rem;\n  font-weight: 500;\n  cursor: pointer;\n}\n.sites-body {\n  padding: .8rem;\n  display: flex;\n  flex-wrap: wrap;\n  gap: .8rem;\n  align-content: flex-start;\n}\n.site-item {\n  width: min(380px, 100%);\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #f5f6f8;\n  padding: .6rem .75rem;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .6rem;\n}\n.site-item p {\n  margin: 0;\n  font-size: .95rem;\n  font-weight: 500;\n  color: #2f353c;\n  display: flex;\n  flex-direction: column;\n}\n.meta {\n  font-size: .8rem;\n  font-weight: 400;\n  color: #556170;\n}\n.site-item-actions {\n  display: flex;\n  gap: .55rem;\n}\n.icon-btn {\n  border: none;\n  border-radius: .35rem;\n  width: 30px;\n  height: 30px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-size: .9rem;\n  cursor: pointer;\n  line-height: 1;\n}\n.edit-btn {\n  background: #ececec;\n  color: #111;\n}\n.delete-btn {\n  background: #f9e7eb;\n  color: #2f0d14;\n}\n.status {\n  margin: .4rem;\n  color: #2f353c;\n}\n.status.error {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-sites.page.css.map */\n"] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountSitesPageComponent, { className: "AccountSitesPageComponent", filePath: "src/app/pages/account-sites.page.ts", lineNumber: 81 });
})();
export {
  AccountSitesPageComponent
};
//# debugId=5ce2c447-262b-5dfb-99b3-ad72dc15b26f
//# sourceMappingURL=chunk-OBI3VLBY.js.map
