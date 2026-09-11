import {
  takeUntilDestroyed
} from "./chunk-WIPO535X.js";
import {
  CmsBlockRendererComponent
} from "./chunk-A43PETNJ.js";
import {
  ApiService
} from "./chunk-WESS4JIT.js";
import {
  ActivatedRoute
} from "./chunk-NAVZJYAE.js";
import "./chunk-XX4Q2LGQ.js";
import {
  Component,
  DestroyRef,
  catchError,
  inject,
  of,
  setClassMetadata,
  signal,
  switchMap,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵdefineComponent,
  ɵɵelement,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵproperty,
  ɵɵtext
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import "./chunk-7OWJBBAS.js";

// src/app/pages/cms-custom.page.ts
function CmsCustomPageComponent_Conditional_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "app-cms-block-renderer", 1);
  }
  if (rf & 2) {
    \u0275\u0275property("blocks", ctx.blocks);
  }
}
function CmsCustomPageComponent_Conditional_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section")(1, "h1");
    \u0275\u0275text(2, "Content unavailable");
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "p");
    \u0275\u0275text(4, "This page does not exist or has not been published.");
    \u0275\u0275elementEnd()();
  }
}
var CmsCustomPageComponent = class _CmsCustomPageComponent {
  api = inject(ApiService);
  route = inject(ActivatedRoute);
  destroyRef = inject(DestroyRef);
  page = signal(
    null,
    ...ngDevMode ? [{ debugName: "page" }] : (
      /* istanbul ignore next */
      []
    )
  );
  constructor() {
    this.route.url.pipe(switchMap(() => this.api.getCmsPageByPath("/pages/" + (this.route.snapshot.paramMap.get("slug") || "")).pipe(catchError(() => of(null)))), takeUntilDestroyed(this.destroyRef)).subscribe((page) => this.page.set(page));
  }
  static \u0275fac = function CmsCustomPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _CmsCustomPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _CmsCustomPageComponent, selectors: [["app-cms-custom-page"]], decls: 3, vars: 1, consts: [[1, "custom-shell"], ["region", "main", 3, "blocks"]], template: function CmsCustomPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "main", 0);
      \u0275\u0275conditionalCreate(1, CmsCustomPageComponent_Conditional_1_Template, 1, 1, "app-cms-block-renderer", 1)(2, CmsCustomPageComponent_Conditional_2_Template, 5, 0, "section");
      \u0275\u0275elementEnd();
    }
    if (rf & 2) {
      let tmp_0_0;
      \u0275\u0275advance();
      \u0275\u0275conditional((tmp_0_0 = ctx.page()?.revision) ? 1 : 2, tmp_0_0);
    }
  }, dependencies: [CmsBlockRendererComponent], styles: ["\n[_nghost-%COMP%] {\n  display: block;\n  background: #f3f7f9;\n  min-height: 70vh;\n}\n.custom-shell[_ngcontent-%COMP%] {\n  padding: clamp(18px, 4vw, 58px) clamp(12px, 4vw, 62px) 70px;\n}\n.custom-shell[_ngcontent-%COMP%]    > section[_ngcontent-%COMP%] {\n  min-height: 55vh;\n  display: grid;\n  place-content: center;\n  text-align: center;\n  color: #657984;\n}\n/*# sourceMappingURL=cms-custom.page.css.map */"] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(CmsCustomPageComponent, [{
    type: Component,
    args: [{ selector: "app-cms-custom-page", imports: [CmsBlockRendererComponent], template: `<main class="custom-shell">@if(page()?.revision;as revision){<app-cms-block-renderer [blocks]="revision.blocks" region="main"/>}@else{<section><h1>Content unavailable</h1><p>This page does not exist or has not been published.</p></section>}</main>`, styles: ["/* angular:styles/component:css;227dc2e149f3d25fe211f4a124b47d652e9a67a1db974611a2625a999fcbbe53;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/cms-custom.page.ts */\n:host {\n  display: block;\n  background: #f3f7f9;\n  min-height: 70vh;\n}\n.custom-shell {\n  padding: clamp(18px, 4vw, 58px) clamp(12px, 4vw, 62px) 70px;\n}\n.custom-shell > section {\n  min-height: 55vh;\n  display: grid;\n  place-content: center;\n  text-align: center;\n  color: #657984;\n}\n/*# sourceMappingURL=cms-custom.page.css.map */\n"] }]
  }], () => [], null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(CmsCustomPageComponent, { className: "CmsCustomPageComponent", filePath: "src/app/pages/cms-custom.page.ts", lineNumber: 10 });
})();
export {
  CmsCustomPageComponent
};
//# debugId=9d57055c-418f-50b2-9c4f-449c5e549e34
//# sourceMappingURL=chunk-QJ7TC6KI.js.map
