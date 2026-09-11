import {
  DefaultValueAccessor,
  FormsModule,
  NgControlStatus,
  NgControlStatusGroup,
  NgForm,
  NgModel,
  RequiredValidator,
  ɵNgNoValidate
} from "./chunk-VNV7IJRM.js";
import {
  ApiService
} from "./chunk-5YBYGT4Z.js";
import {
  ActivatedRoute,
  CommonModule,
  Router,
  RouterLink
} from "./chunk-CGYYL5IW.js";
import "./chunk-R74ERU33.js";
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
  ɵɵlistener,
  ɵɵnextContext,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtwoWayBindingSet,
  ɵɵtwoWayListener,
  ɵɵtwoWayProperty
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import "./chunk-7OWJBBAS.js";

// src/app/pages/account-designation-form.page.ts
function AccountDesignationFormPageComponent_Conditional_21_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 9);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r0.error);
  }
}
var AccountDesignationFormPageComponent = class _AccountDesignationFormPageComponent {
  api = inject(ApiService);
  route = inject(ActivatedRoute);
  router = inject(Router);
  designationId = null;
  name = "";
  error = "";
  get isEdit() {
    return this.designationId !== null;
  }
  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get("designationId"));
    if (Number.isFinite(id) && id > 0) {
      this.designationId = id;
      this.api.getDesignationById(id).subscribe({ next: (item) => this.name = item.name, error: () => this.error = "Failed to load designation." });
    }
  }
  save() {
    this.error = "";
    const payload = { name: this.name.trim(), isActive: true };
    const req = this.isEdit ? this.api.updateDesignation(this.designationId, payload) : this.api.createDesignation(payload);
    req.subscribe({ next: () => this.router.navigateByUrl("/account/designation"), error: () => this.error = `Failed to ${this.isEdit ? "update" : "create"} designation.` });
  }
  static \u0275fac = function AccountDesignationFormPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountDesignationFormPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountDesignationFormPageComponent, selectors: [["app-account-designation-form-page"]], decls: 22, vars: 5, consts: [[1, "form-shell"], [1, "breadcrumb"], ["routerLink", "/account"], ["routerLink", "/account/designation"], [1, "form-card", 3, "ngSubmit"], ["name", "name", "required", "", 3, "ngModelChange", "ngModel"], [1, "actions"], ["type", "button", "routerLink", "/account/designation"], ["type", "submit"], [1, "error"]], template: function AccountDesignationFormPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 0)(1, "p", 1)(2, "a", 2);
      \u0275\u0275text(3, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275text(4, " / ");
      \u0275\u0275elementStart(5, "a", 3);
      \u0275\u0275text(6, "Designations");
      \u0275\u0275elementEnd();
      \u0275\u0275text(7, " / ");
      \u0275\u0275elementStart(8, "span");
      \u0275\u0275text(9);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(10, "h2");
      \u0275\u0275text(11);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(12, "form", 4);
      \u0275\u0275listener("ngSubmit", function AccountDesignationFormPageComponent_Template_form_ngSubmit_12_listener() {
        return ctx.save();
      });
      \u0275\u0275elementStart(13, "label");
      \u0275\u0275text(14, "Designation Name ");
      \u0275\u0275elementStart(15, "input", 5);
      \u0275\u0275twoWayListener("ngModelChange", function AccountDesignationFormPageComponent_Template_input_ngModelChange_15_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.name, $event) || (ctx.name = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(16, "div", 6)(17, "button", 7);
      \u0275\u0275text(18, "Cancel");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(19, "button", 8);
      \u0275\u0275text(20);
      \u0275\u0275elementEnd()();
      \u0275\u0275conditionalCreate(21, AccountDesignationFormPageComponent_Conditional_21_Template, 2, 1, "p", 9);
      \u0275\u0275elementEnd()();
    }
    if (rf & 2) {
      \u0275\u0275advance(9);
      \u0275\u0275textInterpolate(ctx.isEdit ? "Update" : "Add");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.isEdit ? "Update Designation" : "Add Designation");
      \u0275\u0275advance(4);
      \u0275\u0275twoWayProperty("ngModel", ctx.name);
      \u0275\u0275control();
      \u0275\u0275advance(5);
      \u0275\u0275textInterpolate(ctx.isEdit ? "Update" : "Create");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.error ? 21 : -1);
    }
  }, dependencies: [CommonModule, FormsModule, \u0275NgNoValidate, DefaultValueAccessor, NgControlStatus, NgControlStatusGroup, RequiredValidator, NgModel, NgForm, RouterLink], styles: ["\n.form-shell[_ngcontent-%COMP%] {\n  max-width: 760px;\n  margin: 0 auto;\n  padding: 1rem;\n}\n.form-card[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .8rem;\n  padding: 1rem;\n  border: 1px solid #d8dde3;\n  border-radius: .5rem;\n  background: #fff;\n}\nlabel[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .35rem;\n}\ninput[_ngcontent-%COMP%] {\n  padding: .45rem;\n  border: 1px solid #c7ced8;\n  border-radius: .3rem;\n}\n.actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: .6rem;\n}\n.actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  padding: .45rem .8rem;\n}\n.error[_ngcontent-%COMP%] {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-designation-form.page.css.map */"] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountDesignationFormPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-designation-form-page", standalone: true, imports: [CommonModule, FormsModule, RouterLink], template: `
    <section class="form-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a> / <a routerLink="/account/designation">Designations</a> / <span>{{ isEdit ? 'Update' : 'Add' }}</span></p>
      <h2>{{ isEdit ? 'Update Designation' : 'Add Designation' }}</h2>
      <form (ngSubmit)="save()" class="form-card">
        <label>Designation Name <input [(ngModel)]="name" name="name" required /></label>
        <div class="actions"><button type="button" routerLink="/account/designation">Cancel</button><button type="submit">{{ isEdit ? 'Update' : 'Create' }}</button></div>
        @if (error) { <p class="error">{{ error }}</p> }
      </form>
    </section>
  `, styles: ["/* angular:styles/component:css;c86743ade58ccc57e3ae8e7a82f1436494fa7acea9efe76d4769846c859c9ab5;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-designation-form.page.ts */\n.form-shell {\n  max-width: 760px;\n  margin: 0 auto;\n  padding: 1rem;\n}\n.form-card {\n  display: grid;\n  gap: .8rem;\n  padding: 1rem;\n  border: 1px solid #d8dde3;\n  border-radius: .5rem;\n  background: #fff;\n}\nlabel {\n  display: grid;\n  gap: .35rem;\n}\ninput {\n  padding: .45rem;\n  border: 1px solid #c7ced8;\n  border-radius: .3rem;\n}\n.actions {\n  display: flex;\n  gap: .6rem;\n}\n.actions button {\n  padding: .45rem .8rem;\n}\n.error {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-designation-form.page.css.map */\n"] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountDesignationFormPageComponent, { className: "AccountDesignationFormPageComponent", filePath: "src/app/pages/account-designation-form.page.ts", lineNumber: 24 });
})();
export {
  AccountDesignationFormPageComponent
};
//# debugId=fc7ad0da-63b1-58ad-9974-4d3c113387a2
//# sourceMappingURL=chunk-2MUXGUNJ.js.map
