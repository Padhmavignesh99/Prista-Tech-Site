import {
  DefaultValueAccessor,
  FormsModule,
  NgControlStatus,
  NgControlStatusGroup,
  NgForm,
  NgModel,
  RequiredValidator,
  ɵNgNoValidate
} from "./chunk-5MLGFKKX.js";
import {
  ApiService
} from "./chunk-JATLN4LS.js";
import {
  ActivatedRoute,
  CommonModule,
  Router,
  RouterLink
} from "./chunk-TMD57DAQ.js";
import "./chunk-T5JTNMUP.js";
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

// src/app/pages/account-site-form.page.ts
function AccountSiteFormPageComponent_Conditional_27_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 11);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r0.error);
  }
}
var AccountSiteFormPageComponent = class _AccountSiteFormPageComponent {
  api = inject(ApiService);
  route = inject(ActivatedRoute);
  router = inject(Router);
  siteId = null;
  name = "";
  addressLine1 = "";
  city = "";
  error = "";
  get isEdit() {
    return this.siteId !== null;
  }
  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get("siteId"));
    if (Number.isFinite(id) && id > 0) {
      this.siteId = id;
      this.api.getSiteById(id).subscribe({
        next: (item) => {
          this.name = item.name;
          this.addressLine1 = item.addressLine1;
          this.city = item.city ?? "";
        },
        error: () => {
          this.error = "Failed to load site.";
        }
      });
    }
  }
  save() {
    this.error = "";
    const payload = { name: this.name.trim(), addressLine1: this.addressLine1.trim(), city: this.city.trim() || void 0, isActive: true };
    const req = this.isEdit ? this.api.updateSite(this.siteId, payload) : this.api.createSite(payload);
    req.subscribe({
      next: () => this.router.navigateByUrl("/account/location"),
      error: (err) => {
        const apiMessage = typeof err.error === "string" ? err.error : err.error?.message;
        this.error = apiMessage?.trim() || `Failed to ${this.isEdit ? "update" : "create"} site.`;
      }
    });
  }
  static \u0275fac = function AccountSiteFormPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountSiteFormPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountSiteFormPageComponent, selectors: [["app-account-site-form-page"]], decls: 28, vars: 7, consts: [[1, "form-shell"], [1, "breadcrumb"], ["routerLink", "/account"], ["routerLink", "/account/location"], [1, "form-card", 3, "ngSubmit"], ["name", "name", "required", "", 3, "ngModelChange", "ngModel"], ["name", "addressLine1", "required", "", 3, "ngModelChange", "ngModel"], ["name", "city", 3, "ngModelChange", "ngModel"], [1, "actions"], ["type", "button", "routerLink", "/account/location"], ["type", "submit"], [1, "error"]], template: function AccountSiteFormPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 0)(1, "p", 1)(2, "a", 2);
      \u0275\u0275text(3, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275text(4, " / ");
      \u0275\u0275elementStart(5, "a", 3);
      \u0275\u0275text(6, "Sites");
      \u0275\u0275elementEnd();
      \u0275\u0275text(7, " / ");
      \u0275\u0275elementStart(8, "span");
      \u0275\u0275text(9);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(10, "h2");
      \u0275\u0275text(11);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(12, "form", 4);
      \u0275\u0275listener("ngSubmit", function AccountSiteFormPageComponent_Template_form_ngSubmit_12_listener() {
        return ctx.save();
      });
      \u0275\u0275elementStart(13, "label");
      \u0275\u0275text(14, "Site Name ");
      \u0275\u0275elementStart(15, "input", 5);
      \u0275\u0275twoWayListener("ngModelChange", function AccountSiteFormPageComponent_Template_input_ngModelChange_15_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.name, $event) || (ctx.name = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(16, "label");
      \u0275\u0275text(17, "Address Line 1 ");
      \u0275\u0275elementStart(18, "input", 6);
      \u0275\u0275twoWayListener("ngModelChange", function AccountSiteFormPageComponent_Template_input_ngModelChange_18_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.addressLine1, $event) || (ctx.addressLine1 = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(19, "label");
      \u0275\u0275text(20, "City ");
      \u0275\u0275elementStart(21, "input", 7);
      \u0275\u0275twoWayListener("ngModelChange", function AccountSiteFormPageComponent_Template_input_ngModelChange_21_listener($event) {
        \u0275\u0275twoWayBindingSet(ctx.city, $event) || (ctx.city = $event);
        return $event;
      });
      \u0275\u0275elementEnd();
      \u0275\u0275controlCreate();
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(22, "div", 8)(23, "button", 9);
      \u0275\u0275text(24, "Cancel");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(25, "button", 10);
      \u0275\u0275text(26);
      \u0275\u0275elementEnd()();
      \u0275\u0275conditionalCreate(27, AccountSiteFormPageComponent_Conditional_27_Template, 2, 1, "p", 11);
      \u0275\u0275elementEnd()();
    }
    if (rf & 2) {
      \u0275\u0275advance(9);
      \u0275\u0275textInterpolate(ctx.isEdit ? "Update" : "Add");
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.isEdit ? "Update Site" : "Add Site");
      \u0275\u0275advance(4);
      \u0275\u0275twoWayProperty("ngModel", ctx.name);
      \u0275\u0275control();
      \u0275\u0275advance(3);
      \u0275\u0275twoWayProperty("ngModel", ctx.addressLine1);
      \u0275\u0275control();
      \u0275\u0275advance(3);
      \u0275\u0275twoWayProperty("ngModel", ctx.city);
      \u0275\u0275control();
      \u0275\u0275advance(5);
      \u0275\u0275textInterpolate(ctx.isEdit ? "Update" : "Create");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.error ? 27 : -1);
    }
  }, dependencies: [CommonModule, FormsModule, \u0275NgNoValidate, DefaultValueAccessor, NgControlStatus, NgControlStatusGroup, RequiredValidator, NgModel, NgForm, RouterLink], styles: ["\n.form-shell[_ngcontent-%COMP%] {\n  max-width: 760px;\n  margin: 0 auto;\n  padding: 1rem;\n}\n.form-card[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .8rem;\n  padding: 1rem;\n  border: 1px solid #d8dde3;\n  border-radius: .5rem;\n  background: #fff;\n}\nlabel[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .35rem;\n}\ninput[_ngcontent-%COMP%] {\n  padding: .45rem;\n  border: 1px solid #c7ced8;\n  border-radius: .3rem;\n}\n.actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: .6rem;\n}\n.actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  padding: .45rem .8rem;\n}\n.error[_ngcontent-%COMP%] {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-site-form.page.css.map */"] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountSiteFormPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-site-form-page", standalone: true, imports: [CommonModule, FormsModule, RouterLink], template: `
    <section class="form-shell">
      <p class="breadcrumb"><a routerLink="/account">Account</a> / <a routerLink="/account/location">Sites</a> / <span>{{ isEdit ? 'Update' : 'Add' }}</span></p>
      <h2>{{ isEdit ? 'Update Site' : 'Add Site' }}</h2>
      <form (ngSubmit)="save()" class="form-card">
        <label>Site Name <input [(ngModel)]="name" name="name" required /></label>
        <label>Address Line 1 <input [(ngModel)]="addressLine1" name="addressLine1" required /></label>
        <label>City <input [(ngModel)]="city" name="city" /></label>
        <div class="actions"><button type="button" routerLink="/account/location">Cancel</button><button type="submit">{{ isEdit ? 'Update' : 'Create' }}</button></div>
        @if (error) { <p class="error">{{ error }}</p> }
      </form>
    </section>
  `, styles: ["/* angular:styles/component:css;c86743ade58ccc57e3ae8e7a82f1436494fa7acea9efe76d4769846c859c9ab5;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-site-form.page.ts */\n.form-shell {\n  max-width: 760px;\n  margin: 0 auto;\n  padding: 1rem;\n}\n.form-card {\n  display: grid;\n  gap: .8rem;\n  padding: 1rem;\n  border: 1px solid #d8dde3;\n  border-radius: .5rem;\n  background: #fff;\n}\nlabel {\n  display: grid;\n  gap: .35rem;\n}\ninput {\n  padding: .45rem;\n  border: 1px solid #c7ced8;\n  border-radius: .3rem;\n}\n.actions {\n  display: flex;\n  gap: .6rem;\n}\n.actions button {\n  padding: .45rem .8rem;\n}\n.error {\n  color: #b00020;\n}\n/*# sourceMappingURL=account-site-form.page.css.map */\n"] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountSiteFormPageComponent, { className: "AccountSiteFormPageComponent", filePath: "src/app/pages/account-site-form.page.ts", lineNumber: 27 });
})();
export {
  AccountSiteFormPageComponent
};
//# debugId=96a042ec-8e6d-55a2-a6a8-39712374cd11
//# sourceMappingURL=chunk-OVQAFFTN.js.map
