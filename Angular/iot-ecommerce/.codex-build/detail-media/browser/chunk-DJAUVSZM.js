import {
  ActivatedRoute,
  Router,
  RouterLink
} from "./chunk-CGYYL5IW.js";
import {
  AuthService
} from "./chunk-R74ERU33.js";
import {
  Component,
  setClassMetadata,
  signal,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵclassProp,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵdefineComponent,
  ɵɵdirectiveInject,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵlistener,
  ɵɵnextContext,
  ɵɵproperty,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtextInterpolate1
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import "./chunk-7OWJBBAS.js";

// src/app/pages/qr-login-approval.page.ts
function QrLoginApprovalPageComponent_Conditional_10_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "p", 9);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275classProp("error", ctx_r0.isError());
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r0.message());
  }
}
var QR_APPROVAL_KEY = "prista_qr_login_approval";
var QrLoginApprovalPageComponent = class _QrLoginApprovalPageComponent {
  constructor(auth, route, router) {
    this.auth = auth;
    this.route = route;
    this.router = router;
  }
  auth;
  route;
  router;
  challengeId = "";
  secret = "";
  loading = signal(
    false,
    ...ngDevMode ? [{ debugName: "loading" }] : (
      /* istanbul ignore next */
      []
    )
  );
  message = signal(
    "",
    ...ngDevMode ? [{ debugName: "message" }] : (
      /* istanbul ignore next */
      []
    )
  );
  isError = signal(
    false,
    ...ngDevMode ? [{ debugName: "isError" }] : (
      /* istanbul ignore next */
      []
    )
  );
  ngOnInit() {
    const fragment = new URLSearchParams(this.route.snapshot.fragment ?? "");
    this.challengeId = fragment.get("challenge")?.trim() ?? "";
    this.secret = fragment.get("secret")?.trim() ?? "";
    if (this.challengeId && this.secret) {
      sessionStorage.setItem(QR_APPROVAL_KEY, JSON.stringify({ challengeId: this.challengeId, secret: this.secret }));
    } else {
      try {
        const saved = JSON.parse(sessionStorage.getItem(QR_APPROVAL_KEY) ?? "{}");
        this.challengeId = saved.challengeId?.trim() ?? "";
        this.secret = saved.secret?.trim() ?? "";
      } catch {
        sessionStorage.removeItem(QR_APPROVAL_KEY);
      }
    }
    if (!this.challengeId || !this.secret) {
      this.isError.set(true);
      this.message.set("This QR link is incomplete. Scan a new code.");
      return;
    }
    if (!this.auth.isAuthenticated()) {
      void this.router.navigate(["/login"], { queryParams: { returnUrl: "/qr-login" }, replaceUrl: true });
    }
  }
  approve() {
    if (!this.challengeId || !this.secret || this.loading())
      return;
    this.loading.set(true);
    this.message.set("");
    this.auth.approveQrLogin(this.challengeId, this.secret).subscribe({
      next: (result) => {
        this.loading.set(false);
        this.isError.set(false);
        this.message.set(result.message || "Sign-in approved.");
        sessionStorage.removeItem(QR_APPROVAL_KEY);
        this.challengeId = "";
        this.secret = "";
      },
      error: (error) => {
        this.loading.set(false);
        this.isError.set(true);
        this.message.set(typeof error?.error?.message === "string" ? error.error.message : "Unable to approve this sign-in. Scan a new code.");
      }
    });
  }
  static \u0275fac = function QrLoginApprovalPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _QrLoginApprovalPageComponent)(\u0275\u0275directiveInject(AuthService), \u0275\u0275directiveInject(ActivatedRoute), \u0275\u0275directiveInject(Router));
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _QrLoginApprovalPageComponent, selectors: [["app-qr-login-approval-page"]], decls: 16, vars: 3, consts: [[1, "approval-shell"], [1, "approval-card"], ["aria-hidden", "true", 1, "device-icon"], [1, "eyebrow"], [1, "copy"], [1, "message", 3, "error"], [1, "actions"], ["type", "button", "routerLink", "/", 1, "cancel"], ["type", "button", 1, "approve", 3, "click", "disabled"], [1, "message"]], template: function QrLoginApprovalPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "main", 0)(1, "section", 1)(2, "div", 2);
      \u0275\u0275text(3, "\u25A3");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(4, "p", 3);
      \u0275\u0275text(5, "SECURE DEVICE SIGN-IN");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(6, "h1");
      \u0275\u0275text(7, "Approve QR sign-in?");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(8, "p", 4);
      \u0275\u0275text(9, "Only approve if you just scanned a code shown on a device you trust. This grants that device access to your account.");
      \u0275\u0275elementEnd();
      \u0275\u0275conditionalCreate(10, QrLoginApprovalPageComponent_Conditional_10_Template, 2, 3, "p", 5);
      \u0275\u0275elementStart(11, "div", 6)(12, "button", 7);
      \u0275\u0275text(13, "Cancel");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(14, "button", 8);
      \u0275\u0275listener("click", function QrLoginApprovalPageComponent_Template_button_click_14_listener() {
        return ctx.approve();
      });
      \u0275\u0275text(15);
      \u0275\u0275elementEnd()()()();
    }
    if (rf & 2) {
      \u0275\u0275advance(10);
      \u0275\u0275conditional(ctx.message() ? 10 : -1);
      \u0275\u0275advance(4);
      \u0275\u0275property("disabled", ctx.loading() || !ctx.challengeId || !ctx.secret);
      \u0275\u0275advance();
      \u0275\u0275textInterpolate1(" ", ctx.loading() ? "Approving\u2026" : "Approve sign-in", " ");
    }
  }, dependencies: [RouterLink], styles: ["\n[_nghost-%COMP%] {\n  display: block;\n  min-height: 100dvh;\n  background:\n    radial-gradient(\n      circle at 50% 10%,\n      #17395c,\n      #091526 68%);\n  color: #e9f2ff;\n}\n.approval-shell[_ngcontent-%COMP%] {\n  min-height: 100dvh;\n  display: grid;\n  place-items: center;\n  padding: 1rem;\n}\n.approval-card[_ngcontent-%COMP%] {\n  width: min(100%, 430px);\n  padding: 2rem;\n  border: 1px solid rgba(143, 185, 225, .25);\n  border-radius: 16px;\n  background: rgba(12, 29, 49, .94);\n  box-shadow: 0 24px 70px rgba(0, 0, 0, .42);\n  text-align: center;\n}\n.device-icon[_ngcontent-%COMP%] {\n  width: 68px;\n  height: 68px;\n  margin: 0 auto 1rem;\n  display: grid;\n  place-items: center;\n  border-radius: 18px;\n  background: #e8f4ff;\n  color: #0b5ea8;\n  font-size: 2rem;\n}\n.eyebrow[_ngcontent-%COMP%] {\n  margin: 0;\n  color: #7fc4ff;\n  letter-spacing: .13em;\n  font: 800 .7rem ui-monospace, monospace;\n}\nh1[_ngcontent-%COMP%] {\n  margin: .7rem 0;\n  font-size: clamp(1.7rem, 7vw, 2.25rem);\n}\n.copy[_ngcontent-%COMP%] {\n  margin: 0;\n  color: #bdcada;\n  line-height: 1.55;\n}\n.message[_ngcontent-%COMP%] {\n  margin: 1rem 0 0;\n  padding: .7rem;\n  border-radius: 8px;\n  background: #123c2d;\n  color: #a9f0ca;\n  font-weight: 700;\n}\n.message.error[_ngcontent-%COMP%] {\n  background: #4b1f28;\n  color: #ffd2d8;\n}\n.actions[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 1.4fr;\n  gap: .75rem;\n  margin-top: 1.5rem;\n}\nbutton[_ngcontent-%COMP%] {\n  min-height: 48px;\n  border-radius: 8px;\n  font-weight: 800;\n  cursor: pointer;\n}\n.cancel[_ngcontent-%COMP%] {\n  border: 1px solid #8191a5;\n  background: transparent;\n  color: #dbe7f5;\n}\n.approve[_ngcontent-%COMP%] {\n  border: 0;\n  background: #eef7ff;\n  color: #064f8e;\n}\nbutton[_ngcontent-%COMP%]:disabled {\n  opacity: .55;\n  cursor: not-allowed;\n}\n@media (max-width: 420px) {\n  .approval-card[_ngcontent-%COMP%] {\n    padding: 1.35rem;\n  }\n  .actions[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n}\n/*# sourceMappingURL=qr-login-approval.page.css.map */"] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(QrLoginApprovalPageComponent, [{
    type: Component,
    args: [{ selector: "app-qr-login-approval-page", standalone: true, imports: [RouterLink], template: `
    <main class="approval-shell">
      <section class="approval-card">
        <div class="device-icon" aria-hidden="true">\u25A3</div>
        <p class="eyebrow">SECURE DEVICE SIGN-IN</p>
        <h1>Approve QR sign-in?</h1>
        <p class="copy">Only approve if you just scanned a code shown on a device you trust. This grants that device access to your account.</p>
        @if (message()) { <p class="message" [class.error]="isError()">{{ message() }}</p> }
        <div class="actions">
          <button type="button" class="cancel" routerLink="/">Cancel</button>
          <button type="button" class="approve" (click)="approve()" [disabled]="loading() || !challengeId || !secret">
            {{ loading() ? 'Approving\u2026' : 'Approve sign-in' }}
          </button>
        </div>
      </section>
    </main>
  `, styles: ["/* angular:styles/component:css;07d95c5698b72e487f1db48faa1a191878e2a431aaf890d1d9b077c00a312231;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/qr-login-approval.page.ts */\n:host {\n  display: block;\n  min-height: 100dvh;\n  background:\n    radial-gradient(\n      circle at 50% 10%,\n      #17395c,\n      #091526 68%);\n  color: #e9f2ff;\n}\n.approval-shell {\n  min-height: 100dvh;\n  display: grid;\n  place-items: center;\n  padding: 1rem;\n}\n.approval-card {\n  width: min(100%, 430px);\n  padding: 2rem;\n  border: 1px solid rgba(143, 185, 225, .25);\n  border-radius: 16px;\n  background: rgba(12, 29, 49, .94);\n  box-shadow: 0 24px 70px rgba(0, 0, 0, .42);\n  text-align: center;\n}\n.device-icon {\n  width: 68px;\n  height: 68px;\n  margin: 0 auto 1rem;\n  display: grid;\n  place-items: center;\n  border-radius: 18px;\n  background: #e8f4ff;\n  color: #0b5ea8;\n  font-size: 2rem;\n}\n.eyebrow {\n  margin: 0;\n  color: #7fc4ff;\n  letter-spacing: .13em;\n  font: 800 .7rem ui-monospace, monospace;\n}\nh1 {\n  margin: .7rem 0;\n  font-size: clamp(1.7rem, 7vw, 2.25rem);\n}\n.copy {\n  margin: 0;\n  color: #bdcada;\n  line-height: 1.55;\n}\n.message {\n  margin: 1rem 0 0;\n  padding: .7rem;\n  border-radius: 8px;\n  background: #123c2d;\n  color: #a9f0ca;\n  font-weight: 700;\n}\n.message.error {\n  background: #4b1f28;\n  color: #ffd2d8;\n}\n.actions {\n  display: grid;\n  grid-template-columns: 1fr 1.4fr;\n  gap: .75rem;\n  margin-top: 1.5rem;\n}\nbutton {\n  min-height: 48px;\n  border-radius: 8px;\n  font-weight: 800;\n  cursor: pointer;\n}\n.cancel {\n  border: 1px solid #8191a5;\n  background: transparent;\n  color: #dbe7f5;\n}\n.approve {\n  border: 0;\n  background: #eef7ff;\n  color: #064f8e;\n}\nbutton:disabled {\n  opacity: .55;\n  cursor: not-allowed;\n}\n@media (max-width: 420px) {\n  .approval-card {\n    padding: 1.35rem;\n  }\n  .actions {\n    grid-template-columns: 1fr;\n  }\n}\n/*# sourceMappingURL=qr-login-approval.page.css.map */\n"] }]
  }], () => [{ type: AuthService }, { type: ActivatedRoute }, { type: Router }], null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(QrLoginApprovalPageComponent, { className: "QrLoginApprovalPageComponent", filePath: "src/app/pages/qr-login-approval.page.ts", lineNumber: 46 });
})();
export {
  QrLoginApprovalPageComponent
};
//# debugId=63c88cb0-cfba-53b1-966b-00fdefe9171b
//# sourceMappingURL=chunk-DJAUVSZM.js.map
