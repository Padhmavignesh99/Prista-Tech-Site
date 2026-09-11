import {
  ConfirmDialogService
} from "./chunk-HS4H6AQT.js";
import {
  DefaultValueAccessor,
  FormsModule,
  NgControlStatus,
  NgModel
} from "./chunk-VNV7IJRM.js";
import {
  ApiService
} from "./chunk-5YBYGT4Z.js";
import {
  Router,
  RouterLink
} from "./chunk-CGYYL5IW.js";
import "./chunk-R74ERU33.js";
import {
  Component,
  forkJoin,
  inject,
  setClassMetadata,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵcontrol,
  ɵɵcontrolCreate,
  ɵɵdefineComponent,
  ɵɵelement,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵgetCurrentView,
  ɵɵlistener,
  ɵɵnamespaceHTML,
  ɵɵnamespaceSVG,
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

// src/app/pages/account-employees.page.ts
var _forTrack0 = ($index, $item) => $item.empId;
function AccountEmployeesPageComponent_For_22_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 14)(1, "p", 17);
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div", 18)(4, "div", 19);
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(5, "svg", 20);
    \u0275\u0275element(6, "circle", 21)(7, "circle", 22)(8, "path", 23);
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(9, "div", 24)(10, "h3");
    \u0275\u0275text(11);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(12, "p");
    \u0275\u0275text(13);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(14, "div", 25)(15, "button", 26);
    \u0275\u0275listener("click", function AccountEmployeesPageComponent_For_22_Template_button_click_15_listener() {
      const emp_r2 = \u0275\u0275restoreView(_r1).$implicit;
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.editEmployee(emp_r2));
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(16, "svg", 27);
    \u0275\u0275element(17, "path", 28);
    \u0275\u0275elementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275elementStart(18, "button", 29);
    \u0275\u0275listener("click", function AccountEmployeesPageComponent_For_22_Template_button_click_18_listener() {
      const emp_r2 = \u0275\u0275restoreView(_r1).$implicit;
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.deleteEmployee(emp_r2));
    });
    \u0275\u0275namespaceSVG();
    \u0275\u0275elementStart(19, "svg", 27);
    \u0275\u0275element(20, "path", 30);
    \u0275\u0275elementEnd()()()()();
  }
  if (rf & 2) {
    const emp_r2 = ctx.$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(emp_r2.empCode);
    \u0275\u0275advance(9);
    \u0275\u0275textInterpolate2("", emp_r2.firstName, " ", emp_r2.lastName ?? "");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(emp_r2.primaryEmail);
  }
}
function AccountEmployeesPageComponent_Conditional_23_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 15);
    \u0275\u0275text(1, "No employees found.");
    \u0275\u0275elementEnd();
  }
}
function AccountEmployeesPageComponent_Conditional_24_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 15);
    \u0275\u0275text(1, "Loading employees...");
    \u0275\u0275elementEnd();
  }
}
function AccountEmployeesPageComponent_Conditional_25_Template(rf, ctx) {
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
var AccountEmployeesPageComponent = class _AccountEmployeesPageComponent {
  api = inject(ApiService);
  router = inject(Router);
  confirm = inject(ConfirmDialogService);
  employees = [];
  departments = [];
  designations = [];
  sites = [];
  search = "";
  loading = false;
  error = "";
  get filtered() {
    const q = this.search.trim().toLowerCase();
    return q ? this.employees.filter((x) => `${x.empCode} ${x.firstName} ${x.lastName ?? ""} ${x.primaryEmail}`.toLowerCase().includes(q)) : this.employees;
  }
  ngOnInit() {
    this.loading = true;
    this.error = "";
    forkJoin({
      departments: this.api.getDepartments(),
      designations: this.api.getDesignations(),
      sites: this.api.getSites(),
      employees: this.api.getEmployees()
    }).subscribe({
      next: (res) => {
        this.departments = res.departments;
        this.designations = res.designations;
        this.sites = res.sites;
        this.employees = res.employees;
        this.loading = false;
      },
      error: () => {
        this.error = "Failed to load employees.";
        this.loading = false;
      }
    });
  }
  addEmployee() {
    this.router.navigateByUrl("/account/employee/add");
  }
  editEmployee(emp) {
    this.router.navigateByUrl(`/account/employee/${emp.empId}/edit`);
  }
  async deleteEmployee(emp) {
    const ok = await this.confirm.confirm({ title: "Delete Employee", message: `Delete employee ${emp.empCode}?`, confirmText: "Delete", cancelText: "Cancel", destructive: true });
    if (!ok)
      return;
    this.api.deleteEmployee(emp.empId).subscribe({
      next: () => {
        this.employees = this.employees.filter((x) => x.empId !== emp.empId);
      }
    });
  }
  static \u0275fac = function AccountEmployeesPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountEmployeesPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountEmployeesPageComponent, selectors: [["app-account-employees-page"]], decls: 26, vars: 4, consts: [[1, "employees-shell"], [1, "breadcrumb"], ["routerLink", "/account"], [1, "sep"], [1, "active"], [1, "employees-card"], [1, "employees-head"], [1, "head-actions"], [1, "search-wrap"], ["type", "text", "placeholder", "Search", 3, "ngModelChange", "ngModel"], ["type", "button", "aria-label", "Search employees", 1, "search-btn"], ["aria-hidden", "true", 1, "material-symbols-outlined"], ["type", "button", 1, "add-btn", 3, "click"], [1, "employees-body"], [1, "employee-item"], [1, "status"], [1, "status", "error"], [1, "emp-code"], [1, "emp-content"], ["aria-hidden", "true", 1, "avatar"], ["viewBox", "0 0 40 40", "fill", "none"], ["cx", "20", "cy", "20", "r", "18", "stroke", "#222", "stroke-width", "1.5"], ["cx", "20", "cy", "15", "r", "7", "stroke", "#222", "stroke-width", "1.5"], ["d", "M7 33c2.5-6.5 8-10 13-10s10.5 3.5 13 10", "stroke", "#222", "stroke-width", "1.5", "stroke-linecap", "round"], [1, "emp-text"], [1, "emp-actions"], ["type", "button", "aria-label", "Edit employee", 1, "action-btn", "edit-btn", 3, "click"], ["viewBox", "0 0 24 24", "aria-hidden", "true", "focusable", "false"], ["d", "M3 17.25V21h3.75L18.81 8.94l-3.75-3.75L3 17.25Zm17.71-10.04a1 1 0 0 0 0-1.41l-2.5-2.5a1 1 0 0 0-1.41 0l-1.29 1.29 3.75 3.75 1.45-1.13Z"], ["type", "button", "aria-label", "Delete employee", 1, "action-btn", "delete-btn", 3, "click"], ["d", "M9 3h6l1 2h4v2H4V5h4l1-2Zm1 6h2v9h-2V9Zm4 0h2v9h-2V9ZM7 9h2v9H7V9Zm-1 12h12a2 2 0 0 0 2-2V7H4v12a2 2 0 0 0 2 2Z"]], template: function AccountEmployeesPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 0)(1, "p", 1)(2, "a", 2);
      \u0275\u0275text(3, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(4, "span", 3);
      \u0275\u0275text(5, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(6, "span", 4);
      \u0275\u0275text(7, "Employees");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(8, "div", 5)(9, "div", 6)(10, "h2");
      \u0275\u0275text(11, "Employees");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(12, "div", 7)(13, "div", 8)(14, "input", 9);
      \u0275\u0275twoWayListener("ngModelChange", function AccountEmployeesPageComponent_Template_input_ngModelChange_14_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.search, $event) || (ctx.search = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementStart(15, "button", 10)(16, "span", 11);
      \u0275\u0275text(17, "search");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(18, "button", 12);
      \u0275\u0275listener("click", function AccountEmployeesPageComponent_Template_button_click_18_listener() {
        return ctx.addEmployee();
      });
      \u0275\u0275text(19, "Add");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(20, "div", 13);
      \u0275\u0275repeaterCreate(21, AccountEmployeesPageComponent_For_22_Template, 21, 4, "article", 14, _forTrack0);
      \u0275\u0275conditionalCreate(23, AccountEmployeesPageComponent_Conditional_23_Template, 2, 0, "p", 15);
      \u0275\u0275conditionalCreate(24, AccountEmployeesPageComponent_Conditional_24_Template, 2, 0, "p", 15);
      \u0275\u0275conditionalCreate(25, AccountEmployeesPageComponent_Conditional_25_Template, 2, 1, "p", 16);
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
  }, dependencies: [RouterLink, FormsModule, DefaultValueAccessor, NgControlStatus, NgModel], styles: ["\n[_nghost-%COMP%] {\n  display: block;\n}\n.employees-shell[_ngcontent-%COMP%] {\n  max-width: 1680px;\n  margin: 0 auto;\n  padding: .9rem .75rem 1.2rem;\n  color: #2f2f2f;\n}\n.breadcrumb[_ngcontent-%COMP%] {\n  margin: 0 0 .75rem;\n  font-size: 1.24rem;\n  font-weight: 500;\n}\n.breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: inherit;\n  text-decoration: none;\n}\n.sep[_ngcontent-%COMP%] {\n  padding: 0 .45rem;\n  color: #444;\n}\n.active[_ngcontent-%COMP%] {\n  color: #e30000;\n}\n.employees-card[_ngcontent-%COMP%] {\n  border: 1px solid #e5e8ec;\n  border-radius: .45rem;\n  background: #f7f8fa;\n  min-height: 430px;\n  display: grid;\n  grid-template-rows: auto 1fr;\n  overflow: hidden;\n}\n.employees-head[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .7rem;\n  border-bottom: 1px solid #e5e8ec;\n  background: #f5f6f8;\n  padding: .62rem .8rem;\n}\n.head-actions[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: .75rem;\n  width: min(700px, 100%);\n}\n.search-wrap[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 56px;\n  border: 1px solid #d8dde3;\n  background: #fff;\n  border-radius: .3rem;\n  overflow: hidden;\n  flex: 1;\n}\n.search-wrap[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  border: none;\n  outline: none;\n  font-size: .95rem;\n  padding: .45rem .65rem;\n}\n.search-btn[_ngcontent-%COMP%] {\n  border: none;\n  border-left: 1px solid #d8dde3;\n  background: #fff;\n}\n.add-btn[_ngcontent-%COMP%] {\n  border: none;\n  border-radius: .3rem;\n  min-width: 70px;\n  padding: .38rem .65rem;\n  background: #11a247;\n  color: #fff;\n}\n.employees-body[_ngcontent-%COMP%] {\n  padding: .8rem;\n  display: flex;\n  flex-wrap: wrap;\n  gap: .8rem;\n}\n.employee-item[_ngcontent-%COMP%] {\n  width: min(360px, 100%);\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #f5f6f8;\n  overflow: visible;\n}\n.emp-code[_ngcontent-%COMP%] {\n  margin: 0;\n  padding: .42rem .55rem;\n  font-size: .9rem;\n  border-bottom: 1px solid #e0e5ea;\n  background: #f5f6f8;\n  color: #0f2033;\n}\n.emp-content[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: auto 1fr auto;\n  gap: .55rem;\n  align-items: center;\n  padding: .5rem .55rem;\n}\n.avatar[_ngcontent-%COMP%] {\n  width: 50px;\n  height: 50px;\n  border: 1px solid #222;\n  border-radius: .35rem;\n  display: grid;\n  place-items: center;\n  background: #fff;\n}\n.avatar[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n  width: 38px;\n  height: 38px;\n}\n.emp-text[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 0 0 .1rem;\n  font-size: 1rem;\n  font-weight: 500;\n  color: #111;\n}\n.emp-text[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: .9rem;\n}\n.emp-actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: .45rem;\n  align-items: center;\n  justify-content: flex-end;\n}\n.action-btn[_ngcontent-%COMP%] {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  border: 1px solid #d0d7de;\n  background: #fff;\n  border-radius: 999px;\n  width: 34px;\n  height: 34px;\n  padding: 0;\n  line-height: 1;\n  cursor: pointer;\n}\n.action-btn[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n  width: 16px;\n  height: 16px;\n  fill: currentColor;\n  display: block;\n}\n.action-btn[_ngcontent-%COMP%]:hover {\n  background: #f3f6f9;\n}\n.action-btn[_ngcontent-%COMP%]:focus-visible {\n  outline: 2px solid #8db4ff;\n  outline-offset: 1px;\n}\n.edit-btn[_ngcontent-%COMP%] {\n  color: #0f4f9c;\n  border-color: #b9d2f4;\n}\n.delete-btn[_ngcontent-%COMP%] {\n  color: #b42318;\n  border-color: #f0c7c2;\n  background: #fff7f6;\n}\n.delete-btn[_ngcontent-%COMP%]:hover {\n  background: #fdeceb;\n}\n.status[_ngcontent-%COMP%] {\n  margin: .4rem;\n}\n.error[_ngcontent-%COMP%] {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-employees.page.css.map */"] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountEmployeesPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-employees-page", standalone: true, imports: [RouterLink, FormsModule], template: `
    <section class="employees-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a><span class="sep">/</span><span class="active">Employees</span></p>
      <div class="employees-card">
        <div class="employees-head">
          <h2>Employees</h2>
          <div class="head-actions">
            <div class="search-wrap"><input type="text" placeholder="Search" [(ngModel)]="search" /><button type="button" class="search-btn" aria-label="Search employees"><span class="material-symbols-outlined" aria-hidden="true">search</span></button></div>
            <button type="button" class="add-btn" (click)="addEmployee()">Add</button>
          </div>
        </div>
        <div class="employees-body">
          @for (emp of filtered; track emp.empId) {
            <article class="employee-item">
              <p class="emp-code">{{ emp.empCode }}</p>
              <div class="emp-content">
                <div class="avatar" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="18" stroke="#222" stroke-width="1.5"/><circle cx="20" cy="15" r="7" stroke="#222" stroke-width="1.5"/><path d="M7 33c2.5-6.5 8-10 13-10s10.5 3.5 13 10" stroke="#222" stroke-width="1.5" stroke-linecap="round"/></svg></div>
                <div class="emp-text"><h3>{{ emp.firstName }} {{ emp.lastName ?? '' }}</h3><p>{{ emp.primaryEmail }}</p></div>
                <div class="emp-actions">
                  <button type="button" class="action-btn edit-btn" (click)="editEmployee(emp)" aria-label="Edit employee">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path d="M3 17.25V21h3.75L18.81 8.94l-3.75-3.75L3 17.25Zm17.71-10.04a1 1 0 0 0 0-1.41l-2.5-2.5a1 1 0 0 0-1.41 0l-1.29 1.29 3.75 3.75 1.45-1.13Z"></path>
                    </svg>
                  </button>
                  <button type="button" class="action-btn delete-btn" (click)="deleteEmployee(emp)" aria-label="Delete employee">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm1 6h2v9h-2V9Zm4 0h2v9h-2V9ZM7 9h2v9H7V9Zm-1 12h12a2 2 0 0 0 2-2V7H4v12a2 2 0 0 0 2 2Z"></path>
                    </svg>
                  </button>
                </div>
              </div>
            </article>
          }
          @if (!loading && !error && filtered.length === 0) { <p class="status">No employees found.</p> }
          @if (loading) { <p class="status">Loading employees...</p> }
          @if (error) { <p class="status error">{{ error }}</p> }
        </div>
      </div>
    </section>
  `, styles: ["/* angular:styles/component:css;8d2df3355360f6c94675c6e17a6d562d078f6269d8e2182be0258a3c8600a69e;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-employees.page.ts */\n:host {\n  display: block;\n}\n.employees-shell {\n  max-width: 1680px;\n  margin: 0 auto;\n  padding: .9rem .75rem 1.2rem;\n  color: #2f2f2f;\n}\n.breadcrumb {\n  margin: 0 0 .75rem;\n  font-size: 1.24rem;\n  font-weight: 500;\n}\n.breadcrumb a {\n  color: inherit;\n  text-decoration: none;\n}\n.sep {\n  padding: 0 .45rem;\n  color: #444;\n}\n.active {\n  color: #e30000;\n}\n.employees-card {\n  border: 1px solid #e5e8ec;\n  border-radius: .45rem;\n  background: #f7f8fa;\n  min-height: 430px;\n  display: grid;\n  grid-template-rows: auto 1fr;\n  overflow: hidden;\n}\n.employees-head {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .7rem;\n  border-bottom: 1px solid #e5e8ec;\n  background: #f5f6f8;\n  padding: .62rem .8rem;\n}\n.head-actions {\n  display: flex;\n  align-items: center;\n  gap: .75rem;\n  width: min(700px, 100%);\n}\n.search-wrap {\n  display: grid;\n  grid-template-columns: 1fr 56px;\n  border: 1px solid #d8dde3;\n  background: #fff;\n  border-radius: .3rem;\n  overflow: hidden;\n  flex: 1;\n}\n.search-wrap input {\n  border: none;\n  outline: none;\n  font-size: .95rem;\n  padding: .45rem .65rem;\n}\n.search-btn {\n  border: none;\n  border-left: 1px solid #d8dde3;\n  background: #fff;\n}\n.add-btn {\n  border: none;\n  border-radius: .3rem;\n  min-width: 70px;\n  padding: .38rem .65rem;\n  background: #11a247;\n  color: #fff;\n}\n.employees-body {\n  padding: .8rem;\n  display: flex;\n  flex-wrap: wrap;\n  gap: .8rem;\n}\n.employee-item {\n  width: min(360px, 100%);\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #f5f6f8;\n  overflow: visible;\n}\n.emp-code {\n  margin: 0;\n  padding: .42rem .55rem;\n  font-size: .9rem;\n  border-bottom: 1px solid #e0e5ea;\n  background: #f5f6f8;\n  color: #0f2033;\n}\n.emp-content {\n  display: grid;\n  grid-template-columns: auto 1fr auto;\n  gap: .55rem;\n  align-items: center;\n  padding: .5rem .55rem;\n}\n.avatar {\n  width: 50px;\n  height: 50px;\n  border: 1px solid #222;\n  border-radius: .35rem;\n  display: grid;\n  place-items: center;\n  background: #fff;\n}\n.avatar svg {\n  width: 38px;\n  height: 38px;\n}\n.emp-text h3 {\n  margin: 0 0 .1rem;\n  font-size: 1rem;\n  font-weight: 500;\n  color: #111;\n}\n.emp-text p {\n  margin: 0;\n  font-size: .9rem;\n}\n.emp-actions {\n  display: flex;\n  gap: .45rem;\n  align-items: center;\n  justify-content: flex-end;\n}\n.action-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  border: 1px solid #d0d7de;\n  background: #fff;\n  border-radius: 999px;\n  width: 34px;\n  height: 34px;\n  padding: 0;\n  line-height: 1;\n  cursor: pointer;\n}\n.action-btn svg {\n  width: 16px;\n  height: 16px;\n  fill: currentColor;\n  display: block;\n}\n.action-btn:hover {\n  background: #f3f6f9;\n}\n.action-btn:focus-visible {\n  outline: 2px solid #8db4ff;\n  outline-offset: 1px;\n}\n.edit-btn {\n  color: #0f4f9c;\n  border-color: #b9d2f4;\n}\n.delete-btn {\n  color: #b42318;\n  border-color: #f0c7c2;\n  background: #fff7f6;\n}\n.delete-btn:hover {\n  background: #fdeceb;\n}\n.status {\n  margin: .4rem;\n}\n.error {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-employees.page.css.map */\n"] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountEmployeesPageComponent, { className: "AccountEmployeesPageComponent", filePath: "src/app/pages/account-employees.page.ts", lineNumber: 55 });
})();
export {
  AccountEmployeesPageComponent
};
//# debugId=440844eb-2d43-507e-9487-d6ac59efa49a
//# sourceMappingURL=chunk-EBR4ZO2A.js.map
