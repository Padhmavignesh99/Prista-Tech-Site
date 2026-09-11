import {
  ToastService
} from "./chunk-CPFASULI.js";
import {
  ConfirmDialogService
} from "./chunk-HS4H6AQT.js";
import {
  ApiService
} from "./chunk-JATLN4LS.js";
import {
  Router,
  RouterLink
} from "./chunk-TMD57DAQ.js";
import {
  AuthService
} from "./chunk-T5JTNMUP.js";
import {
  Component,
  computed,
  setClassMetadata,
  signal,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵdefineComponent,
  ɵɵdirectiveInject,
  ɵɵelement,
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
  ɵɵtextInterpolate1,
  ɵɵtextInterpolate2
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import "./chunk-7OWJBBAS.js";

// src/app/pages/account-addresses.page.ts
var _forTrack0 = ($index, $item) => $item.id;
function AccountAddressesPageComponent_Conditional_15_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 9);
    \u0275\u0275text(1, "Loading addresses...");
    \u0275\u0275elementEnd();
  }
}
function AccountAddressesPageComponent_Conditional_16_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "div", 10)(1, "div", 15);
    \u0275\u0275text(2, "location_on");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "p");
    \u0275\u0275text(4, "No addresses found. Click ");
    \u0275\u0275elementStart(5, "button", 16);
    \u0275\u0275listener("click", function AccountAddressesPageComponent_Conditional_16_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r1 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r1.goToAddAddress());
    });
    \u0275\u0275text(6, "Add");
    \u0275\u0275elementEnd();
    \u0275\u0275element(7, "br");
    \u0275\u0275text(8, "to create one.");
    \u0275\u0275elementEnd();
    \u0275\u0275element(9, "div", 17);
    \u0275\u0275elementEnd();
  }
}
function AccountAddressesPageComponent_Conditional_17_For_1_Conditional_3_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span", 19);
    \u0275\u0275text(1, "Default");
    \u0275\u0275elementEnd();
  }
}
function AccountAddressesPageComponent_Conditional_17_For_1_Template(rf, ctx) {
  if (rf & 1) {
    const _r3 = \u0275\u0275getCurrentView();
    \u0275\u0275elementStart(0, "article", 18)(1, "h3");
    \u0275\u0275text(2);
    \u0275\u0275conditionalCreate(3, AccountAddressesPageComponent_Conditional_17_For_1_Conditional_3_Template, 2, 0, "span", 19);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "p")(5, "span");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275element(7, "br");
    \u0275\u0275elementStart(8, "span");
    \u0275\u0275text(9);
    \u0275\u0275elementEnd();
    \u0275\u0275element(10, "br");
    \u0275\u0275elementStart(11, "span");
    \u0275\u0275text(12);
    \u0275\u0275elementEnd();
    \u0275\u0275element(13, "br");
    \u0275\u0275elementStart(14, "span");
    \u0275\u0275text(15);
    \u0275\u0275elementEnd();
    \u0275\u0275element(16, "br");
    \u0275\u0275elementStart(17, "span");
    \u0275\u0275text(18);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(19, "div", 20)(20, "button", 21);
    \u0275\u0275listener("click", function AccountAddressesPageComponent_Conditional_17_For_1_Template_button_click_20_listener() {
      const address_r4 = \u0275\u0275restoreView(_r3).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.goToEditAddress(address_r4.id));
    });
    \u0275\u0275elementStart(21, "span", 22);
    \u0275\u0275text(22, "edit");
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(23, "button", 23);
    \u0275\u0275listener("click", function AccountAddressesPageComponent_Conditional_17_For_1_Template_button_click_23_listener() {
      const address_r4 = \u0275\u0275restoreView(_r3).$implicit;
      const ctx_r1 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r1.deleteAddress(address_r4));
    });
    \u0275\u0275elementStart(24, "span", 22);
    \u0275\u0275text(25, "delete");
    \u0275\u0275elementEnd()()()();
  }
  if (rf & 2) {
    const address_r4 = ctx.$implicit;
    const ctx_r1 = \u0275\u0275nextContext(2);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1(" ", ctx_r1.displayName(), " ");
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.defaultAddressId() === address_r4.id ? 3 : -1);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(address_r4.addressLine);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(address_r4.area);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(address_r4.landmark);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(address_r4.stateName);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2("", address_r4.countryName, " - ", address_r4.pincode);
  }
}
function AccountAddressesPageComponent_Conditional_17_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275repeaterCreate(0, AccountAddressesPageComponent_Conditional_17_For_1_Template, 26, 8, "article", 18, _forTrack0);
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275repeater(ctx_r1.addresses());
  }
}
function AccountAddressesPageComponent_Conditional_18_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 11);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r1.pageMessage());
  }
}
var AccountAddressesPageComponent = class _AccountAddressesPageComponent {
  constructor(api, auth, toast, confirm, router) {
    this.api = api;
    this.auth = auth;
    this.toast = toast;
    this.confirm = confirm;
    this.router = router;
  }
  api;
  auth;
  toast;
  confirm;
  router;
  addresses = signal(
    [],
    ...ngDevMode ? [{ debugName: "addresses" }] : (
      /* istanbul ignore next */
      []
    )
  );
  loading = signal(
    false,
    ...ngDevMode ? [{ debugName: "loading" }] : (
      /* istanbul ignore next */
      []
    )
  );
  pageMessage = signal(
    "",
    ...ngDevMode ? [{ debugName: "pageMessage" }] : (
      /* istanbul ignore next */
      []
    )
  );
  defaultAddressId = computed(
    () => this.addresses().find((item) => item.isDefault)?.id ?? null,
    ...ngDevMode ? [{ debugName: "defaultAddressId" }] : (
      /* istanbul ignore next */
      []
    )
  );
  ngOnInit() {
    if (!this.auth.isAuthenticated()) {
      this.toast.show("Login is required.");
      void this.router.navigateByUrl("/login");
      return;
    }
    this.loadAddresses();
  }
  goToAddAddress() {
    void this.router.navigate(["/shipping-address"], { queryParams: { returnUrl: "/account/address" } });
  }
  goToEditAddress(addressId) {
    void this.router.navigate(["/shipping-address", addressId], { queryParams: { returnUrl: "/account/address" } });
  }
  async deleteAddress(address) {
    const shouldDelete = await this.confirm.confirm({
      title: "Delete address",
      message: "Confirm to delete address?",
      confirmText: "Yes",
      cancelText: "No",
      destructive: true
    });
    if (!shouldDelete) {
      return;
    }
    this.api.deleteMyAddress(address.id).subscribe({
      next: () => {
        this.toast.show("Address deleted successfully.");
        this.addresses.set(this.addresses().filter((x) => x.id !== address.id));
      },
      error: () => {
        this.toast.show("Unable to delete address.");
      }
    });
  }
  displayName() {
    return this.auth.currentUser().trim() || "Address";
  }
  loadAddresses() {
    this.loading.set(true);
    this.pageMessage.set("");
    this.api.getMyAddresses().subscribe({
      next: (items) => {
        this.addresses.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.pageMessage.set("Unable to load addresses.");
      }
    });
  }
  static \u0275fac = function AccountAddressesPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AccountAddressesPageComponent)(\u0275\u0275directiveInject(ApiService), \u0275\u0275directiveInject(AuthService), \u0275\u0275directiveInject(ToastService), \u0275\u0275directiveInject(ConfirmDialogService), \u0275\u0275directiveInject(Router));
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _AccountAddressesPageComponent, selectors: [["app-account-addresses-page"]], decls: 36, vars: 2, consts: [[1, "addresses-shell"], [1, "breadcrumb"], ["routerLink", "/account"], [1, "sep"], [1, "active"], [1, "addresses-card"], [1, "addresses-head"], ["type", "button", 1, "add-btn", 3, "click"], [1, "addresses-body"], [1, "status-text"], [1, "empty-state"], [1, "status-text", "error"], ["aria-label", "Account support", 1, "support-cards"], [1, "support-icon"], ["aria-hidden", "true", 1, "support-icon", "shield", "material-symbols-outlined"], ["aria-hidden", "true", 1, "empty-icon", "material-symbols-outlined"], ["type", "button", 3, "click"], ["aria-hidden", "true", 1, "empty-illustration"], [1, "address-item"], [1, "default-badge"], [1, "address-actions"], ["type", "button", "aria-label", "Edit address", 3, "click"], ["aria-hidden", "true", 1, "material-symbols-outlined"], ["type", "button", "aria-label", "Delete address", 3, "click"]], template: function AccountAddressesPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "section", 0)(1, "p", 1)(2, "a", 2);
      \u0275\u0275text(3, "Account");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(4, "span", 3);
      \u0275\u0275text(5, "/");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(6, "span", 4);
      \u0275\u0275text(7, "Addresses");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(8, "div", 5)(9, "div", 6)(10, "h2");
      \u0275\u0275text(11, "Addresses");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(12, "button", 7);
      \u0275\u0275listener("click", function AccountAddressesPageComponent_Template_button_click_12_listener() {
        return ctx.goToAddAddress();
      });
      \u0275\u0275text(13, "Add");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(14, "div", 8);
      \u0275\u0275conditionalCreate(15, AccountAddressesPageComponent_Conditional_15_Template, 2, 0, "p", 9)(16, AccountAddressesPageComponent_Conditional_16_Template, 10, 0, "div", 10)(17, AccountAddressesPageComponent_Conditional_17_Template, 2, 0);
      \u0275\u0275conditionalCreate(18, AccountAddressesPageComponent_Conditional_18_Template, 2, 1, "p", 11);
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(19, "div", 12)(20, "article")(21, "span", 13);
      \u0275\u0275text(22, "?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(23, "div")(24, "strong");
      \u0275\u0275text(25, "Help Center");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(26, "small");
      \u0275\u0275text(27, "Need help with delivery?");
      \u0275\u0275elementEnd()()();
      \u0275\u0275elementStart(28, "article")(29, "span", 14);
      \u0275\u0275text(30, "shield");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(31, "div")(32, "strong");
      \u0275\u0275text(33, "Security");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(34, "small");
      \u0275\u0275text(35, "Manage your data");
      \u0275\u0275elementEnd()()()()();
    }
    if (rf & 2) {
      \u0275\u0275advance(15);
      \u0275\u0275conditional(ctx.loading() ? 15 : ctx.addresses().length === 0 ? 16 : 17);
      \u0275\u0275advance(3);
      \u0275\u0275conditional(ctx.pageMessage() ? 18 : -1);
    }
  }, dependencies: [RouterLink], styles: ['\n[_nghost-%COMP%] {\n  display: block;\n}\n.addresses-shell[_ngcontent-%COMP%] {\n  max-width: 1680px;\n  margin: 0 auto;\n  padding: .9rem .75rem 1.2rem;\n  color: #2f2f2f;\n}\n.breadcrumb[_ngcontent-%COMP%] {\n  margin: 0 0 .75rem;\n  font-size: 1.24rem;\n  font-weight: 500;\n}\n.breadcrumb[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: inherit;\n  text-decoration: none;\n}\n.sep[_ngcontent-%COMP%] {\n  padding: 0 .45rem;\n  color: #444;\n  font-weight: 400;\n}\n.active[_ngcontent-%COMP%] {\n  color: #e30000;\n}\n.addresses-card[_ngcontent-%COMP%] {\n  border: 1px solid #e5e8ec;\n  border-radius: .45rem;\n  background: #f7f8fa;\n  min-height: 430px;\n  display: grid;\n  grid-template-rows: auto 1fr;\n  overflow: hidden;\n}\n.addresses-head[_ngcontent-%COMP%] {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .7rem;\n  border-bottom: 1px solid #e5e8ec;\n  background: #f5f6f8;\n  padding: .62rem .8rem;\n}\n.addresses-head[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: 1.1rem;\n  font-weight: 500;\n}\n.add-btn[_ngcontent-%COMP%] {\n  border: none;\n  border-radius: .3rem;\n  min-width: 70px;\n  padding: .38rem .65rem;\n  background: #e30000;\n  color: #fff;\n  font-size: .95rem;\n  font-weight: 500;\n  cursor: pointer;\n}\n.addresses-body[_ngcontent-%COMP%] {\n  padding: .8rem;\n  display: flex;\n  flex-wrap: wrap;\n  gap: .8rem;\n  align-content: flex-start;\n}\n.status-text[_ngcontent-%COMP%] {\n  margin: 0;\n  color: #3e4f62;\n  font-size: .9rem;\n  padding: .25rem 0;\n}\n.status-text.error[_ngcontent-%COMP%] {\n  color: #aa2d2d;\n}\n.address-item[_ngcontent-%COMP%] {\n  width: min(300px, 100%);\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #f5f6f8;\n  padding: .65rem .75rem .45rem;\n  display: grid;\n  grid-template-rows: auto 1fr auto;\n  min-height: 160px;\n}\n.address-item[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 0 0 .3rem;\n  font-size: 1rem;\n  font-weight: 600;\n  color: #171717;\n}\n.default-badge[_ngcontent-%COMP%] {\n  margin-left: .45rem;\n  font-size: .7rem;\n  font-weight: 600;\n  color: #117a45;\n}\n.address-item[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0;\n  font-size: .86rem;\n  font-style: italic;\n  line-height: 1.2;\n  color: #2d2f33;\n}\n.address-actions[_ngcontent-%COMP%] {\n  display: flex;\n  gap: .35rem;\n  justify-content: flex-end;\n  align-self: end;\n  margin-top: .35rem;\n}\n.address-actions[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: none;\n  background: transparent;\n  font-size: .9rem;\n  color: #2f0d14;\n  cursor: pointer;\n  padding: 0;\n  line-height: 1;\n}\n.empty-state[_ngcontent-%COMP%] {\n  width: 100%;\n  display: grid;\n  place-items: center;\n  gap: 1rem;\n  padding: 4rem 1rem 1rem;\n  text-align: center;\n}\n.empty-icon[_ngcontent-%COMP%] {\n  width: 6.5rem;\n  height: 6.5rem;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  background: #e8f2fc;\n  color: #e5bfc3;\n  font-size: 2.3rem;\n  transform: rotate(45deg);\n}\n.empty-state[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 1rem 0 1.2rem;\n  color: #4b2725;\n  font-size: 1.05rem;\n  line-height: 1.5;\n}\n.empty-state[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 0;\n  padding: 0;\n  background: none;\n  color: #e30000;\n  font: inherit;\n  font-weight: 700;\n  cursor: pointer;\n}\n.empty-illustration[_ngcontent-%COMP%] {\n  width: min(360px, 90%);\n  height: 205px;\n  border-radius: 1rem;\n  background:\n    linear-gradient(\n      180deg,\n      rgba(217, 229, 238, .85),\n      rgba(255, 255, 255, .98)),\n    url(/1.jpg) center / cover;\n  opacity: .72;\n}\n.support-cards[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(2, 1fr);\n  gap: 1.2rem;\n  margin-top: 1.8rem;\n}\n.support-cards[_ngcontent-%COMP%]   article[_ngcontent-%COMP%] {\n  min-height: 6.5rem;\n  padding: 1.15rem 1.2rem;\n  border: 1px solid #f0aaa3;\n  border-radius: 1rem;\n  background: #eef7ff;\n  display: flex;\n  gap: .8rem;\n  align-items: flex-start;\n}\n.support-cards[_ngcontent-%COMP%]   article[_ngcontent-%COMP%]   div[_ngcontent-%COMP%] {\n  display: grid;\n  gap: .25rem;\n}\n.support-cards[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font-size: 1.05rem;\n  font-weight: 500;\n}\n.support-cards[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #5c302d;\n  font-size: .84rem;\n}\n.support-icon[_ngcontent-%COMP%] {\n  width: 1.6rem;\n  height: 1.6rem;\n  border: 2px solid #df0000;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  color: #df0000;\n  font-weight: 800;\n  font-size: 1.1rem;\n}\n.support-icon.shield[_ngcontent-%COMP%] {\n  border-radius: .3rem .3rem .8rem .8rem;\n}\n@media (max-width: 767px) {\n  .addresses-shell[_ngcontent-%COMP%] {\n    padding: 1.15rem 0 .7rem;\n  }\n  .breadcrumb[_ngcontent-%COMP%] {\n    padding: 0 1rem;\n    margin-bottom: 1.6rem;\n    font-size: 1rem;\n  }\n  .addresses-card[_ngcontent-%COMP%] {\n    margin: 0;\n    min-height: 695px;\n    border-radius: 1rem;\n    border-color: #f1aaa3;\n    background: #fff;\n  }\n  .addresses-head[_ngcontent-%COMP%] {\n    padding: 1.25rem 1.3rem;\n    background: #fff;\n    border-color: #f1aaa3;\n  }\n  .addresses-head[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n    font-size: 1.45rem;\n    font-weight: 500;\n  }\n  .add-btn[_ngcontent-%COMP%] {\n    min-width: 106px;\n    padding: .65rem .85rem;\n    font-size: 1rem;\n    font-weight: 700;\n  }\n  .add-btn[_ngcontent-%COMP%]::before {\n    content: "+";\n    margin-right: .6rem;\n    font-size: 1.35rem;\n  }\n  .empty-state[_ngcontent-%COMP%] {\n    padding-top: 5.2rem;\n    gap: .7rem;\n  }\n  .empty-icon[_ngcontent-%COMP%] {\n    width: 6.5rem;\n    height: 6.5rem;\n  }\n  .empty-state[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    font-size: 1.05rem;\n  }\n  .empty-illustration[_ngcontent-%COMP%] {\n    height: 205px;\n  }\n  .support-cards[_ngcontent-%COMP%] {\n    gap: 1.2rem;\n    margin: 1.9rem 0 1.2rem;\n    padding: 0 0;\n  }\n  .support-cards[_ngcontent-%COMP%]   article[_ngcontent-%COMP%] {\n    padding: 1.15rem 1rem;\n  }\n}\n/*# sourceMappingURL=account-addresses.page.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AccountAddressesPageComponent, [{
    type: Component,
    args: [{ selector: "app-account-addresses-page", standalone: true, imports: [RouterLink], template: `
    <section class="addresses-shell">
      <p class="breadcrumb">
        <a routerLink="/account">Account</a>
        <span class="sep">/</span>
        <span class="active">Addresses</span>
      </p>

      <div class="addresses-card">
        <div class="addresses-head">
          <h2>Addresses</h2>
          <button type="button" class="add-btn" (click)="goToAddAddress()">Add</button>
        </div>

        <div class="addresses-body">
          @if (loading()) {
            <p class="status-text">Loading addresses...</p>
          } @else if (addresses().length === 0) {
            <div class="empty-state">
              <div class="empty-icon material-symbols-outlined" aria-hidden="true">location_on</div>
              <p>No addresses found. Click <button type="button" (click)="goToAddAddress()">Add</button><br />to create one.</p>
              <div class="empty-illustration" aria-hidden="true"></div>
            </div>
          } @else {
            @for (address of addresses(); track address.id) {
              <article class="address-item">
                <h3>
                  {{ displayName() }}
                  @if (defaultAddressId() === address.id) {
                    <span class="default-badge">Default</span>
                  }
                </h3>
                <p>
                  <span>{{ address.addressLine }}</span><br />
                  <span>{{ address.area }}</span><br />
                  <span>{{ address.landmark }}</span><br />
                  <span>{{ address.stateName }}</span><br />
                  <span>{{ address.countryName }} - {{ address.pincode }}</span>
                </p>
                <div class="address-actions">
                  <button type="button" aria-label="Edit address" (click)="goToEditAddress(address.id)"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button>
                  <button type="button" aria-label="Delete address" (click)="deleteAddress(address)"><span class="material-symbols-outlined" aria-hidden="true">delete</span></button>
                </div>
              </article>
            }
          }
          @if (pageMessage()) {
            <p class="status-text error">{{ pageMessage() }}</p>
          }
        </div>
      </div>

      <div class="support-cards" aria-label="Account support">
        <article><span class="support-icon">?</span><div><strong>Help Center</strong><small>Need help with delivery?</small></div></article>
        <article><span class="support-icon shield material-symbols-outlined" aria-hidden="true">shield</span><div><strong>Security</strong><small>Manage your data</small></div></article>
      </div>
    </section>
  `, styles: ['/* angular:styles/component:css;6f580f2d313b802b5363c6045c1f97b9a2878c14cac68eb2876623ee3e0ab1fb;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/account-addresses.page.ts */\n:host {\n  display: block;\n}\n.addresses-shell {\n  max-width: 1680px;\n  margin: 0 auto;\n  padding: .9rem .75rem 1.2rem;\n  color: #2f2f2f;\n}\n.breadcrumb {\n  margin: 0 0 .75rem;\n  font-size: 1.24rem;\n  font-weight: 500;\n}\n.breadcrumb a {\n  color: inherit;\n  text-decoration: none;\n}\n.sep {\n  padding: 0 .45rem;\n  color: #444;\n  font-weight: 400;\n}\n.active {\n  color: #e30000;\n}\n.addresses-card {\n  border: 1px solid #e5e8ec;\n  border-radius: .45rem;\n  background: #f7f8fa;\n  min-height: 430px;\n  display: grid;\n  grid-template-rows: auto 1fr;\n  overflow: hidden;\n}\n.addresses-head {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: .7rem;\n  border-bottom: 1px solid #e5e8ec;\n  background: #f5f6f8;\n  padding: .62rem .8rem;\n}\n.addresses-head h2 {\n  margin: 0;\n  font-size: 1.1rem;\n  font-weight: 500;\n}\n.add-btn {\n  border: none;\n  border-radius: .3rem;\n  min-width: 70px;\n  padding: .38rem .65rem;\n  background: #e30000;\n  color: #fff;\n  font-size: .95rem;\n  font-weight: 500;\n  cursor: pointer;\n}\n.addresses-body {\n  padding: .8rem;\n  display: flex;\n  flex-wrap: wrap;\n  gap: .8rem;\n  align-content: flex-start;\n}\n.status-text {\n  margin: 0;\n  color: #3e4f62;\n  font-size: .9rem;\n  padding: .25rem 0;\n}\n.status-text.error {\n  color: #aa2d2d;\n}\n.address-item {\n  width: min(300px, 100%);\n  border: 1px solid #d8dde3;\n  border-radius: .35rem;\n  background: #f5f6f8;\n  padding: .65rem .75rem .45rem;\n  display: grid;\n  grid-template-rows: auto 1fr auto;\n  min-height: 160px;\n}\n.address-item h3 {\n  margin: 0 0 .3rem;\n  font-size: 1rem;\n  font-weight: 600;\n  color: #171717;\n}\n.default-badge {\n  margin-left: .45rem;\n  font-size: .7rem;\n  font-weight: 600;\n  color: #117a45;\n}\n.address-item p {\n  margin: 0;\n  font-size: .86rem;\n  font-style: italic;\n  line-height: 1.2;\n  color: #2d2f33;\n}\n.address-actions {\n  display: flex;\n  gap: .35rem;\n  justify-content: flex-end;\n  align-self: end;\n  margin-top: .35rem;\n}\n.address-actions button {\n  border: none;\n  background: transparent;\n  font-size: .9rem;\n  color: #2f0d14;\n  cursor: pointer;\n  padding: 0;\n  line-height: 1;\n}\n.empty-state {\n  width: 100%;\n  display: grid;\n  place-items: center;\n  gap: 1rem;\n  padding: 4rem 1rem 1rem;\n  text-align: center;\n}\n.empty-icon {\n  width: 6.5rem;\n  height: 6.5rem;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  background: #e8f2fc;\n  color: #e5bfc3;\n  font-size: 2.3rem;\n  transform: rotate(45deg);\n}\n.empty-state p {\n  margin: 1rem 0 1.2rem;\n  color: #4b2725;\n  font-size: 1.05rem;\n  line-height: 1.5;\n}\n.empty-state p button {\n  border: 0;\n  padding: 0;\n  background: none;\n  color: #e30000;\n  font: inherit;\n  font-weight: 700;\n  cursor: pointer;\n}\n.empty-illustration {\n  width: min(360px, 90%);\n  height: 205px;\n  border-radius: 1rem;\n  background:\n    linear-gradient(\n      180deg,\n      rgba(217, 229, 238, .85),\n      rgba(255, 255, 255, .98)),\n    url(/1.jpg) center / cover;\n  opacity: .72;\n}\n.support-cards {\n  display: grid;\n  grid-template-columns: repeat(2, 1fr);\n  gap: 1.2rem;\n  margin-top: 1.8rem;\n}\n.support-cards article {\n  min-height: 6.5rem;\n  padding: 1.15rem 1.2rem;\n  border: 1px solid #f0aaa3;\n  border-radius: 1rem;\n  background: #eef7ff;\n  display: flex;\n  gap: .8rem;\n  align-items: flex-start;\n}\n.support-cards article div {\n  display: grid;\n  gap: .25rem;\n}\n.support-cards strong {\n  font-size: 1.05rem;\n  font-weight: 500;\n}\n.support-cards small {\n  color: #5c302d;\n  font-size: .84rem;\n}\n.support-icon {\n  width: 1.6rem;\n  height: 1.6rem;\n  border: 2px solid #df0000;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  color: #df0000;\n  font-weight: 800;\n  font-size: 1.1rem;\n}\n.support-icon.shield {\n  border-radius: .3rem .3rem .8rem .8rem;\n}\n@media (max-width: 767px) {\n  .addresses-shell {\n    padding: 1.15rem 0 .7rem;\n  }\n  .breadcrumb {\n    padding: 0 1rem;\n    margin-bottom: 1.6rem;\n    font-size: 1rem;\n  }\n  .addresses-card {\n    margin: 0;\n    min-height: 695px;\n    border-radius: 1rem;\n    border-color: #f1aaa3;\n    background: #fff;\n  }\n  .addresses-head {\n    padding: 1.25rem 1.3rem;\n    background: #fff;\n    border-color: #f1aaa3;\n  }\n  .addresses-head h2 {\n    font-size: 1.45rem;\n    font-weight: 500;\n  }\n  .add-btn {\n    min-width: 106px;\n    padding: .65rem .85rem;\n    font-size: 1rem;\n    font-weight: 700;\n  }\n  .add-btn::before {\n    content: "+";\n    margin-right: .6rem;\n    font-size: 1.35rem;\n  }\n  .empty-state {\n    padding-top: 5.2rem;\n    gap: .7rem;\n  }\n  .empty-icon {\n    width: 6.5rem;\n    height: 6.5rem;\n  }\n  .empty-state p {\n    font-size: 1.05rem;\n  }\n  .empty-illustration {\n    height: 205px;\n  }\n  .support-cards {\n    gap: 1.2rem;\n    margin: 1.9rem 0 1.2rem;\n    padding: 0 0;\n  }\n  .support-cards article {\n    padding: 1.15rem 1rem;\n  }\n}\n/*# sourceMappingURL=account-addresses.page.css.map */\n'] }]
  }], () => [{ type: ApiService }, { type: AuthService }, { type: ToastService }, { type: ConfirmDialogService }, { type: Router }], null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(AccountAddressesPageComponent, { className: "AccountAddressesPageComponent", filePath: "src/app/pages/account-addresses.page.ts", lineNumber: 204 });
})();
export {
  AccountAddressesPageComponent
};
//# debugId=756a33ff-b11f-5cd2-ad26-59f9e0cbccc5
//# sourceMappingURL=chunk-23K6JLKF.js.map
