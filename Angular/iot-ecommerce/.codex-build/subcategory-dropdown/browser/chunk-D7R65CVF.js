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
  ɵɵtwoWayBindingSet,
  ɵɵtwoWayListener,
  ɵɵtwoWayProperty
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import "./chunk-7OWJBBAS.js";

// src/app/pages/account-designations.page.ts
var _forTrack0 = ($index, $item) => $item.designationId;
function AccountDesignationsPageComponent_For_22_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 14)(1, "p");
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 17)(4, "button", 18);
    \u0275\u0275listener("click", function AccountDesignationsPageComponent_For_22_Template_button_click_4_listener() {
      const item_r2 = \u0275\u0275restoreView(_r1).$implicit;
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.editDesignation(item_r2));
    });
    \u0275\u0275elementStart(5, "span", 11);
    \u0275\u0275text(6, "edit");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "button", 19);
    \u0275\u0275listener("click", function AccountDesignationsPageComponent_For_22_Template_button_click_7_listener() {
      const item_r2 = \u0275\u0275restoreView(_r1).$implicit;
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.deleteDesignation(item_r2));
    });
    \u0275\u0275elementStart(8, "span", 11);
    \u0275\u0275text(9, "delete");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const item_r2 = ctx.$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r2.name);
  }
}
function AccountDesignationsPageComponent_Conditional_23_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 15);
    \u0275\u0275text(1, "No designations found.");
    \u0275\u0275elementEnd();
  }
}
function AccountDesignationsPageComponent_Conditional_24_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 15);
    \u0275\u0275text(1, "Loading designations...");
    \u0275\u0275elementEnd();
  }
}
function AccountDesignationsPageComponent_Conditional_25_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 16);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r2.error);
  }
}
var AccountDesignationsPageComponent = class _AccountDesignationsPageComponent {
  api = inject(ApiService);
  router = inject(Router);
  confirm = inject(ConfirmDialogService);
  designations = [];
  search = "";
  loading = false;
  error = "";
  get filtered() {
    const q = this.search.trim().toLowerCase();
    return q ? this.designations.filter((x) => x.name.toLowerCase().includes(q)) : this.designations;
  }
  ngOnInit() {
    this.load();
  }
  load() {
    this.loading = true;
    this.error = "";
    this.api.getDesignations().subscribe({ next: (res) => {
      this.designations = res;
      this.loading = false;
    }, error: () => {
      this.error = "Failed to load designations.";
      this.loading = false;
    } });
  }
  addDesignation() {
    this.router.navigateByUrl("/account/designation/add");
  }
  editDesignation(item) {
    this.router.navigateByUrl(`/account/designation/${item.designationId}/edit`);
  }
  async deleteDesignation(item) {
    const ok = await this.confirm.confirm({ title: "Delete Designation", message: `Delete designation "${item.name}"?`, confirmText: "Delete", cancelText: "Cancel", destructive: true });
    if (!ok)
      return;
    this.api.deleteDesignation(item.designationId).subscribe({
      next: () => {
        this.designations = this.designations.filter((x) => x.designationId !== item.designationId);
      }
    });
  }
  static \u0275fac = function AccountDesignationsPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountDesignationsPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountDesignationsPageComponent, selectors: [["app-account-designations-page"]], decls: 26, vars: 4, consts: [[1, "designations-shell"], [1, "breadcrumb"], ["routerLink", "/account"], [1, "sep"], [1, "active"], [1, "designations-card"], [1, "designations-head"], [1, "head-actions"], [1, "search-wrap"], ["type", "text", "placeholder", "Search", 3, "ngModelChange", "ngModel"], ["type", "button", "aria-label", "Search designations", 1, "search-btn"], ["aria-hidden", "true", 1, "material-symbols-outlined"], ["type", "button", 1, "add-btn", 3, "click"], [1, "designations-body"], [1, "item-card"], [1, "status"], [1, "status", "error"], [1, "item-actions"], ["type", "button", "aria-label", "Edit designation", 1, "icon-btn", "edit-btn", 3, "click"], ["type", "button", "aria-label", "Delete designation", 1, "icon-btn", "delete-btn", 3, "click"]], template: function AccountDesignationsPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 0)(1, "p", 1)(2, "a", 2);
      \u0275\u0275text(3, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(4, "span", 3);
      \u0275\u0275text(5, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(6, "span", 4);
      \u0275\u0275text(7, "Designations");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(8, "div", 5)(9, "div", 6)(10, "h2");
      \u0275\u0275text(11, "Designations");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(12, "div", 7)(13, "div", 8)(14, "input", 9);
      \u0275\u0275twoWayListener("ngModelChange", function AccountDesignationsPageComponent_Template_input_ngModelChange_14_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.search, $event) || (ctx.search = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(15, "button", 10)(16, "span", 11);
      \u0275\u0275text(17, "search");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(18, "button", 12);
      \u0275\u0275listener("click", function AccountDesignationsPageComponent_Template_button_click_18_listener() {
        return ctx.addDesignation();
      });
      \u0275\u0275text(19, "Add");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(20, "div", 13);
      \u0275\u0275repeaterCreate(21, AccountDesignationsPageComponent_For_22_Template, 10, 1, "article", 14, _forTrack0);
      \u0275\u0275conditionalCreate(23, AccountDesignationsPageComponent_Conditional_23_Template, 2, 0, "p", 15);
      \u0275\u0275conditionalCreate(24, AccountDesignationsPageComponent_Conditional_24_Template, 2, 0, "p", 15);
      \u0275\u0275conditionalCreate(25, AccountDesignationsPageComponent_Conditional_25_Template, 2, 1, "p", 16);
      \u0275\u0275elementEnd()()();
    }
    if (rf & 2) {
      \u0275\u0275advance(14);
      \u0275\u0275twoWayProperty("ngModel", ctx.search);
      \u0275\u0275control();
      \u0275\u0275advance(7);
      \u0275\u0275repeater(ctx.filtered);
      \u0275\u0275advance(2);
      \u0275\u0275conditional(!ctx.loading && !ctx.error && ctx.filtered.length === 0 ? 23 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.loading ? 24 : -1);
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.error ? 25 : -1);
    }
  }, dependencies: [RouterLink, FormsModule, DefaultValueAccessor, NgControlStatus, NgModel], styles: ["\n[_nghost-%COMP%] {\n  display: block;\n}\n.designations-shell[_ngcontent-%COMP%] {\n  max-width: 1680px;\n  margin: 0 auto;\n  padding: .9rem .75rem 1.2rem;\n  color: #2f2f2f;\n}\n.breadcrumb[_ngcontent-%COMP%] {\n  margin: 0 0 .75rem;\n  font-size: 1.24rem;\n  font-weight: 500;\n}\n.breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: inherit;\n  text-decoration: none;\n}\n.sep[_ngcontent-%COMP%] {\n  padding: 0 .45rem;\n  color: #444;\n}\n.active[_ngcontent-%COMP%] {\n  color: #e30000;\n}\n.designations-card[_ngcontent-%COMP%] {\n  border: 1px solid #e5e8ec;\n  border-radius: .45rem;\n  background: #f7f8fa;\n  min-height: 320px;\n  display: grid;\n  grid-template-rows: auto 1fr;\n  overflow: hidden;\n}\n.designations-head[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .7rem;\n  border-bottom: 1px solid #e5e8ec;\n  background: #f5f6f8;\n  padding: .62rem .8rem;\n}\n.head-actions[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: .75rem;\n  width: min(700px, 100%);\n}\n.search-wrap[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 56px;\n  border: 1px solid #d8dde3;\n  background: #fff;\n  border-radius: .3rem;\n  overflow: hidden;\n  flex: 1;\n}\n.search-wrap[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  border: none;\n  outline: none;\n  font-size: .95rem;\n  padding: .45rem .65rem;\n}\n.search-btn[_ngcontent-%COMP%] {\n  border: none;\n  border-left: 1px solid #d8dde3;\n  background: #fff;\n}\n.add-btn[_ngcontent-%COMP%] {\n  border: none;\n  border-radius: .3rem;\n  min-width: 70px;\n  padding: .38rem .65rem;\n  background: #11a247;\n  color: #fff;\n}\n.designations-body[_ngcontent-%COMP%] {\n  padding: .8rem;\n  display: flex;\n  flex-wrap: wrap;\n  gap: .8rem;\n  align-content: flex-start;\n}\n.item-card[_ngcontent-%COMP%] {\n  width: min(290px, 100%);\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #f5f6f8;\n  padding: .6rem .75rem;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.item-card[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0;\n}\n.item-actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: .55rem;\n}\n.icon-btn[_ngcontent-%COMP%] {\n  border: none;\n  border-radius: .35rem;\n  width: 30px;\n  height: 30px;\n}\n.edit-btn[_ngcontent-%COMP%] {\n  background: #ececec;\n}\n.delete-btn[_ngcontent-%COMP%] {\n  background: #f9e7eb;\n}\n.status[_ngcontent-%COMP%] {\n  margin: .4rem;\n}\n.error[_ngcontent-%COMP%] {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-designations.page.css.map */"] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountDesignationsPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-designations-page", standalone: true, imports: [RouterLink, FormsModule], template: `
    <section class="designations-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a><span class="sep">/</span><span class="active">Designations</span></p>
      <div class="designations-card">
        <div class="designations-head">
          <h2>Designations</h2>
          <div class="head-actions">
            <div class="search-wrap"><input type="text" placeholder="Search" [(ngModel)]="search" /><button type="button" class="search-btn" aria-label="Search designations"><span class="material-symbols-outlined" aria-hidden="true">search</span></button></div>
            <button type="button" class="add-btn" (click)="addDesignation()">Add</button>
          </div>
        </div>
        <div class="designations-body">
          @for (item of filtered; track item.designationId) {
            <article class="item-card">
              <p>{{ item.name }}</p>
              <div class="item-actions">
                <button type="button" class="icon-btn edit-btn" (click)="editDesignation(item)" aria-label="Edit designation"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button>
                <button type="button" class="icon-btn delete-btn" (click)="deleteDesignation(item)" aria-label="Delete designation"><span class="material-symbols-outlined" aria-hidden="true">delete</span></button>
              </div>
            </article>
          }
          @if (!loading && !error && filtered.length === 0) { <p class="status">No designations found.</p> }
          @if (loading) { <p class="status">Loading designations...</p> }
          @if (error) { <p class="status error">{{ error }}</p> }
        </div>
      </div>
    </section>
  `, styles: ["/* angular:styles/component:css;e08e9917943c1a2ef6e78d33eb17f469800e142a429008199601ab7d6c4c6b9f;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-designations.page.ts */\n:host {\n  display: block;\n}\n.designations-shell {\n  max-width: 1680px;\n  margin: 0 auto;\n  padding: .9rem .75rem 1.2rem;\n  color: #2f2f2f;\n}\n.breadcrumb {\n  margin: 0 0 .75rem;\n  font-size: 1.24rem;\n  font-weight: 500;\n}\n.breadcrumb a {\n  color: inherit;\n  text-decoration: none;\n}\n.sep {\n  padding: 0 .45rem;\n  color: #444;\n}\n.active {\n  color: #e30000;\n}\n.designations-card {\n  border: 1px solid #e5e8ec;\n  border-radius: .45rem;\n  background: #f7f8fa;\n  min-height: 320px;\n  display: grid;\n  grid-template-rows: auto 1fr;\n  overflow: hidden;\n}\n.designations-head {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .7rem;\n  border-bottom: 1px solid #e5e8ec;\n  background: #f5f6f8;\n  padding: .62rem .8rem;\n}\n.head-actions {\n  display: flex;\n  align-items: center;\n  gap: .75rem;\n  width: min(700px, 100%);\n}\n.search-wrap {\n  display: grid;\n  grid-template-columns: 1fr 56px;\n  border: 1px solid #d8dde3;\n  background: #fff;\n  border-radius: .3rem;\n  overflow: hidden;\n  flex: 1;\n}\n.search-wrap input {\n  border: none;\n  outline: none;\n  font-size: .95rem;\n  padding: .45rem .65rem;\n}\n.search-btn {\n  border: none;\n  border-left: 1px solid #d8dde3;\n  background: #fff;\n}\n.add-btn {\n  border: none;\n  border-radius: .3rem;\n  min-width: 70px;\n  padding: .38rem .65rem;\n  background: #11a247;\n  color: #fff;\n}\n.designations-body {\n  padding: .8rem;\n  display: flex;\n  flex-wrap: wrap;\n  gap: .8rem;\n  align-content: flex-start;\n}\n.item-card {\n  width: min(290px, 100%);\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #f5f6f8;\n  padding: .6rem .75rem;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.item-card p {\n  margin: 0;\n}\n.item-actions {\n  display: flex;\n  gap: .55rem;\n}\n.icon-btn {\n  border: none;\n  border-radius: .35rem;\n  width: 30px;\n  height: 30px;\n}\n.edit-btn {\n  background: #ececec;\n}\n.delete-btn {\n  background: #f9e7eb;\n}\n.status {\n  margin: .4rem;\n}\n.error {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-designations.page.css.map */\n"] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountDesignationsPageComponent, { className: "AccountDesignationsPageComponent", filePath: "src/app/pages/account-designations.page.ts", lineNumber: 42 });
})();
export {
  AccountDesignationsPageComponent
};
//# debugId=ac52b01a-7515-5965-b007-12938904654e
//# sourceMappingURL=chunk-D7R65CVF.js.map
