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

// src/app/pages/account-departments.page.ts
var _forTrack0 = ($index, $item) => $item.departmentId;
function AccountDepartmentsPageComponent_For_22_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 14)(1, "p");
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 17)(4, "button", 18);
    \u0275\u0275listener("click", function AccountDepartmentsPageComponent_For_22_Template_button_click_4_listener() {
      const item_r2 = \u0275\u0275restoreView(_r1).$implicit;
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.editDepartment(item_r2));
    });
    \u0275\u0275elementStart(5, "span", 11);
    \u0275\u0275text(6, "edit");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(7, "button", 19);
    \u0275\u0275listener("click", function AccountDepartmentsPageComponent_For_22_Template_button_click_7_listener() {
      const item_r2 = \u0275\u0275restoreView(_r1).$implicit;
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.deleteDepartment(item_r2));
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
function AccountDepartmentsPageComponent_Conditional_23_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 15);
    \u0275\u0275text(1, "No departments found.");
    \u0275\u0275elementEnd();
  }
}
function AccountDepartmentsPageComponent_Conditional_24_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 15);
    \u0275\u0275text(1, "Loading departments...");
    \u0275\u0275elementEnd();
  }
}
function AccountDepartmentsPageComponent_Conditional_25_Template(rf, ctx) {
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
var AccountDepartmentsPageComponent = class _AccountDepartmentsPageComponent {
  api = inject(ApiService);
  router = inject(Router);
  confirm = inject(ConfirmDialogService);
  departments = [];
  search = "";
  loading = false;
  error = "";
  get filtered() {
    const q = this.search.trim().toLowerCase();
    return q ? this.departments.filter((x) => x.name.toLowerCase().includes(q)) : this.departments;
  }
  ngOnInit() {
    this.load();
  }
  load() {
    this.loading = true;
    this.error = "";
    this.api.getDepartments().subscribe({ next: (res) => {
      this.departments = res;
      this.loading = false;
    }, error: () => {
      this.error = "Failed to load departments.";
      this.loading = false;
    } });
  }
  addDepartment() {
    this.router.navigateByUrl("/account/department/add");
  }
  editDepartment(item) {
    this.router.navigateByUrl(`/account/department/${item.departmentId}/edit`);
  }
  async deleteDepartment(item) {
    const ok = await this.confirm.confirm({ title: "Delete Department", message: `Delete department "${item.name}"?`, confirmText: "Delete", cancelText: "Cancel", destructive: true });
    if (!ok)
      return;
    this.api.deleteDepartment(item.departmentId).subscribe({
      next: () => {
        this.departments = this.departments.filter((x) => x.departmentId !== item.departmentId);
      }
    });
  }
  static \u0275fac = function AccountDepartmentsPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountDepartmentsPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountDepartmentsPageComponent, selectors: [["app-account-departments-page"]], decls: 26, vars: 4, consts: [[1, "departments-shell"], [1, "breadcrumb"], ["routerLink", "/account"], [1, "sep"], [1, "active"], [1, "departments-card"], [1, "departments-head"], [1, "departments-actions"], [1, "search-wrap"], ["type", "text", "placeholder", "Search", 3, "ngModelChange", "ngModel"], ["type", "button", "aria-label", "Search departments", 1, "search-btn"], ["aria-hidden", "true", 1, "material-symbols-outlined"], ["type", "button", 1, "add-btn", 3, "click"], [1, "departments-body"], [1, "department-item"], [1, "status"], [1, "status", "error"], [1, "department-item-actions"], ["type", "button", "aria-label", "Edit department", 1, "icon-btn", "edit-btn", 3, "click"], ["type", "button", "aria-label", "Delete department", 1, "icon-btn", "delete-btn", 3, "click"]], template: function AccountDepartmentsPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 0)(1, "p", 1)(2, "a", 2);
      \u0275\u0275text(3, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(4, "span", 3);
      \u0275\u0275text(5, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(6, "span", 4);
      \u0275\u0275text(7, "Departments");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(8, "div", 5)(9, "div", 6)(10, "h2");
      \u0275\u0275text(11, "Departments");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(12, "div", 7)(13, "div", 8)(14, "input", 9);
      \u0275\u0275twoWayListener("ngModelChange", function AccountDepartmentsPageComponent_Template_input_ngModelChange_14_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.search, $event) || (ctx.search = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(15, "button", 10)(16, "span", 11);
      \u0275\u0275text(17, "search");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(18, "button", 12);
      \u0275\u0275listener("click", function AccountDepartmentsPageComponent_Template_button_click_18_listener() {
        return ctx.addDepartment();
      });
      \u0275\u0275text(19, "Add");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(20, "div", 13);
      \u0275\u0275repeaterCreate(21, AccountDepartmentsPageComponent_For_22_Template, 10, 1, "article", 14, _forTrack0);
      \u0275\u0275conditionalCreate(23, AccountDepartmentsPageComponent_Conditional_23_Template, 2, 0, "p", 15);
      \u0275\u0275conditionalCreate(24, AccountDepartmentsPageComponent_Conditional_24_Template, 2, 0, "p", 15);
      \u0275\u0275conditionalCreate(25, AccountDepartmentsPageComponent_Conditional_25_Template, 2, 1, "p", 16);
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
  }, dependencies: [RouterLink, FormsModule, DefaultValueAccessor, NgControlStatus, NgModel], styles: ["\n[_nghost-%COMP%] {\n  display: block;\n}\n.departments-shell[_ngcontent-%COMP%] {\n  max-width: 1680px;\n  margin: 0 auto;\n  padding: .9rem .75rem 1.2rem;\n  color: #2f2f2f;\n}\n.breadcrumb[_ngcontent-%COMP%] {\n  margin: 0 0 .75rem;\n  font-size: 1.24rem;\n  font-weight: 500;\n}\n.breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: inherit;\n  text-decoration: none;\n}\n.sep[_ngcontent-%COMP%] {\n  padding: 0 .45rem;\n  color: #444;\n}\n.active[_ngcontent-%COMP%] {\n  color: #e30000;\n}\n.departments-card[_ngcontent-%COMP%] {\n  border: 1px solid #e5e8ec;\n  border-radius: .45rem;\n  background: #f7f8fa;\n  min-height: 320px;\n  display: grid;\n  grid-template-rows: auto 1fr;\n  overflow: hidden;\n}\n.departments-head[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .7rem;\n  border-bottom: 1px solid #e5e8ec;\n  padding: .62rem .8rem;\n  background: #f5f6f8;\n}\n.departments-actions[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: .75rem;\n  width: min(700px, 100%);\n}\n.search-wrap[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 56px;\n  border: 1px solid #d8dde3;\n  background: #fff;\n  border-radius: .3rem;\n  overflow: hidden;\n  flex: 1;\n}\n.search-wrap[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  border: none;\n  outline: none;\n  font-size: .95rem;\n  padding: .45rem .65rem;\n}\n.search-btn[_ngcontent-%COMP%] {\n  border: none;\n  background: #fff;\n  border-left: 1px solid #d8dde3;\n}\n.add-btn[_ngcontent-%COMP%] {\n  border: none;\n  border-radius: .3rem;\n  min-width: 70px;\n  padding: .38rem .65rem;\n  background: #11a247;\n  color: #fff;\n}\n.departments-body[_ngcontent-%COMP%] {\n  padding: .8rem;\n  display: flex;\n  flex-wrap: wrap;\n  gap: .8rem;\n  align-content: flex-start;\n}\n.department-item[_ngcontent-%COMP%] {\n  width: min(290px, 100%);\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #f5f6f8;\n  padding: .6rem .75rem;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.department-item[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0;\n}\n.department-item-actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: .55rem;\n}\n.icon-btn[_ngcontent-%COMP%] {\n  border: none;\n  border-radius: .35rem;\n  width: 30px;\n  height: 30px;\n}\n.edit-btn[_ngcontent-%COMP%] {\n  background: #ececec;\n}\n.delete-btn[_ngcontent-%COMP%] {\n  background: #f9e7eb;\n}\n.status[_ngcontent-%COMP%] {\n  margin: .4rem;\n}\n.error[_ngcontent-%COMP%] {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-departments.page.css.map */"] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountDepartmentsPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-departments-page", standalone: true, imports: [RouterLink, FormsModule], template: `
    <section class="departments-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a><span class="sep">/</span><span class="active">Departments</span></p>
      <div class="departments-card">
        <div class="departments-head">
          <h2>Departments</h2>
          <div class="departments-actions">
            <div class="search-wrap"><input type="text" placeholder="Search" [(ngModel)]="search" /><button type="button" class="search-btn" aria-label="Search departments"><span class="material-symbols-outlined" aria-hidden="true">search</span></button></div>
            <button type="button" class="add-btn" (click)="addDepartment()">Add</button>
          </div>
        </div>
        <div class="departments-body">
          @for (item of filtered; track item.departmentId) {
            <article class="department-item">
              <p>{{ item.name }}</p>
              <div class="department-item-actions">
                <button type="button" class="icon-btn edit-btn" (click)="editDepartment(item)" aria-label="Edit department"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button>
                <button type="button" class="icon-btn delete-btn" (click)="deleteDepartment(item)" aria-label="Delete department"><span class="material-symbols-outlined" aria-hidden="true">delete</span></button>
              </div>
            </article>
          }
          @if (!loading && !error && filtered.length === 0) { <p class="status">No departments found.</p> }
          @if (loading) { <p class="status">Loading departments...</p> }
          @if (error) { <p class="status error">{{ error }}</p> }
        </div>
      </div>
    </section>
  `, styles: ["/* angular:styles/component:css;c655b486fa959736fbd1ef6af017b6bca0b9cd0dd5fbf3a0324874f25fa0e454;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-departments.page.ts */\n:host {\n  display: block;\n}\n.departments-shell {\n  max-width: 1680px;\n  margin: 0 auto;\n  padding: .9rem .75rem 1.2rem;\n  color: #2f2f2f;\n}\n.breadcrumb {\n  margin: 0 0 .75rem;\n  font-size: 1.24rem;\n  font-weight: 500;\n}\n.breadcrumb a {\n  color: inherit;\n  text-decoration: none;\n}\n.sep {\n  padding: 0 .45rem;\n  color: #444;\n}\n.active {\n  color: #e30000;\n}\n.departments-card {\n  border: 1px solid #e5e8ec;\n  border-radius: .45rem;\n  background: #f7f8fa;\n  min-height: 320px;\n  display: grid;\n  grid-template-rows: auto 1fr;\n  overflow: hidden;\n}\n.departments-head {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .7rem;\n  border-bottom: 1px solid #e5e8ec;\n  padding: .62rem .8rem;\n  background: #f5f6f8;\n}\n.departments-actions {\n  display: flex;\n  align-items: center;\n  gap: .75rem;\n  width: min(700px, 100%);\n}\n.search-wrap {\n  display: grid;\n  grid-template-columns: 1fr 56px;\n  border: 1px solid #d8dde3;\n  background: #fff;\n  border-radius: .3rem;\n  overflow: hidden;\n  flex: 1;\n}\n.search-wrap input {\n  border: none;\n  outline: none;\n  font-size: .95rem;\n  padding: .45rem .65rem;\n}\n.search-btn {\n  border: none;\n  background: #fff;\n  border-left: 1px solid #d8dde3;\n}\n.add-btn {\n  border: none;\n  border-radius: .3rem;\n  min-width: 70px;\n  padding: .38rem .65rem;\n  background: #11a247;\n  color: #fff;\n}\n.departments-body {\n  padding: .8rem;\n  display: flex;\n  flex-wrap: wrap;\n  gap: .8rem;\n  align-content: flex-start;\n}\n.department-item {\n  width: min(290px, 100%);\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #f5f6f8;\n  padding: .6rem .75rem;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.department-item p {\n  margin: 0;\n}\n.department-item-actions {\n  display: flex;\n  gap: .55rem;\n}\n.icon-btn {\n  border: none;\n  border-radius: .35rem;\n  width: 30px;\n  height: 30px;\n}\n.edit-btn {\n  background: #ececec;\n}\n.delete-btn {\n  background: #f9e7eb;\n}\n.status {\n  margin: .4rem;\n}\n.error {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-departments.page.css.map */\n"] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountDepartmentsPageComponent, { className: "AccountDepartmentsPageComponent", filePath: "src/app/pages/account-departments.page.ts", lineNumber: 42 });
})();
export {
  AccountDepartmentsPageComponent
};
//# debugId=5084bfd2-2520-50ce-9158-dc2b8defc9c8
//# sourceMappingURL=chunk-36DYZ52O.js.map
