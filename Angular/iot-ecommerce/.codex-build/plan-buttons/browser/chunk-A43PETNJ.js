import {
  RouterLink
} from "./chunk-NAVZJYAE.js";
import {
  appConfigValues
} from "./chunk-XX4Q2LGQ.js";
import {
  Component,
  Input,
  setClassMetadata,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵclassProp,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵdefineComponent,
  ɵɵelement,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵnextContext,
  ɵɵproperty,
  ɵɵrepeater,
  ɵɵrepeaterCreate,
  ɵɵrepeaterTrackByIndex,
  ɵɵsanitizeUrl,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtextInterpolate1
} from "./chunk-HMWF3FOG.js";

// src/app/shared/cms-block-renderer.component.ts
var _forTrack0 = ($index, $item) => $item.cmsBlockId;
function CmsBlockRendererComponent_For_1_Case_0_Conditional_8_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 9);
    \u0275\u0275text(1);
    \u0275\u0275elementStart(2, "span", 12);
    \u0275\u0275text(3, "\u2192");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext(2).$implicit;
    \u0275\u0275property("routerLink", block_r1.content["primaryUrl"]);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("", block_r1.content["primaryLabel"], " ");
  }
}
function CmsBlockRendererComponent_For_1_Case_0_Conditional_9_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 10);
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext(2).$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275property("src", ctx_r1.imageUrl(block_r1), \u0275\u0275sanitizeUrl)("alt", block_r1.content["imageAlt"] || block_r1.content["title"]);
  }
}
function CmsBlockRendererComponent_For_1_Case_0_Conditional_10_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "div", 11)(1, "b");
    \u0275\u0275text(2);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext(2).$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(block_r1.content["visualLabel"] || "PristaTech");
  }
}
function CmsBlockRendererComponent_For_1_Case_0_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 7)(1, "div")(2, "span", 8);
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "h1");
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "p");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275conditionalCreate(8, CmsBlockRendererComponent_For_1_Case_0_Conditional_8_Template, 4, 2, "a", 9);
    \u0275\u0275elementEnd();
    \u0275\u0275conditionalCreate(9, CmsBlockRendererComponent_For_1_Case_0_Conditional_9_Template, 1, 2, "img", 10)(10, CmsBlockRendererComponent_For_1_Case_0_Conditional_10_Template, 3, 1, "div", 11);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275classProp("has-image", ctx_r1.imageUrl(block_r1));
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(block_r1.content["eyebrow"]);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(block_r1.content["title"]);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(block_r1.content["summary"]);
    \u0275\u0275advance();
    \u0275\u0275conditional(block_r1.content["primaryLabel"] && block_r1.content["primaryUrl"] ? 8 : -1);
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.imageUrl(block_r1) ? 9 : 10);
  }
}
function CmsBlockRendererComponent_For_1_Case_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 1)(1, "h2");
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "p");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(block_r1.content["heading"]);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(block_r1.content["body"]);
  }
}
function CmsBlockRendererComponent_For_1_Case_2_Conditional_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 10);
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext(2).$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275property("src", ctx_r1.imageUrl(block_r1), \u0275\u0275sanitizeUrl)("alt", block_r1.content["imageAlt"] || block_r1.content["heading"]);
  }
}
function CmsBlockRendererComponent_For_1_Case_2_Conditional_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "div", 14);
  }
}
function CmsBlockRendererComponent_For_1_Case_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 13);
    \u0275\u0275conditionalCreate(1, CmsBlockRendererComponent_For_1_Case_2_Conditional_1_Template, 1, 2, "img", 10)(2, CmsBlockRendererComponent_For_1_Case_2_Conditional_2_Template, 1, 0, "div", 14);
    \u0275\u0275elementStart(3, "div")(4, "span", 8);
    \u0275\u0275text(5);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(6, "h2");
    \u0275\u0275text(7);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(8, "p");
    \u0275\u0275text(9);
    \u0275\u0275elementEnd()()();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275classProp("image-right", block_r1.content["imagePosition"] === "right");
    \u0275\u0275advance();
    \u0275\u0275conditional(ctx_r1.imageUrl(block_r1) ? 1 : 2);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(block_r1.content["eyebrow"]);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(block_r1.content["heading"]);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(block_r1.content["body"]);
  }
}
function CmsBlockRendererComponent_For_1_Case_3_For_8_Conditional_7_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 9);
    \u0275\u0275text(1, "Explore \u2192");
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const card_r3 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275property("routerLink", card_r3.url);
  }
}
function CmsBlockRendererComponent_For_1_Case_3_For_8_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "article")(1, "span");
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "h3");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "p");
    \u0275\u0275text(6);
    \u0275\u0275elementEnd();
    \u0275\u0275conditionalCreate(7, CmsBlockRendererComponent_For_1_Case_3_For_8_Conditional_7_Template, 2, 1, "a", 9);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const card_r3 = ctx.$implicit;
    const $index_r4 = ctx.$index;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate($index_r4 + 1 < 10 ? "0" + ($index_r4 + 1) : $index_r4 + 1);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(card_r3.title);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(card_r3.text);
    \u0275\u0275advance();
    \u0275\u0275conditional(card_r3.url ? 7 : -1);
  }
}
function CmsBlockRendererComponent_For_1_Case_3_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 3)(1, "header")(2, "h2");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "p");
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(6, "div", 15);
    \u0275\u0275repeaterCreate(7, CmsBlockRendererComponent_For_1_Case_3_For_8_Template, 8, 4, "article", null, \u0275\u0275repeaterTrackByIndex);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(block_r1.content["heading"]);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(block_r1.content["intro"]);
    \u0275\u0275advance(2);
    \u0275\u0275repeater(ctx_r1.cards(block_r1));
  }
}
function CmsBlockRendererComponent_For_1_Case_4_For_5_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "article")(1, "strong");
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const item_r5 = ctx.$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r5.value);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r5.label);
  }
}
function CmsBlockRendererComponent_For_1_Case_4_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 4)(1, "h2");
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "div");
    \u0275\u0275repeaterCreate(4, CmsBlockRendererComponent_For_1_Case_4_For_5_Template, 5, 2, "article", null, \u0275\u0275repeaterTrackByIndex);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(block_r1.content["heading"]);
    \u0275\u0275advance(2);
    \u0275\u0275repeater(ctx_r1.items(block_r1));
  }
}
function CmsBlockRendererComponent_For_1_Case_5_For_5_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "details")(1, "summary");
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "p");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const item_r6 = ctx.$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r6.question);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r6.answer);
  }
}
function CmsBlockRendererComponent_For_1_Case_5_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 5)(1, "header")(2, "h2");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd()();
    \u0275\u0275repeaterCreate(4, CmsBlockRendererComponent_For_1_Case_5_For_5_Template, 5, 2, "details", null, \u0275\u0275repeaterTrackByIndex);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(block_r1.content["heading"]);
    \u0275\u0275advance();
    \u0275\u0275repeater(ctx_r1.items(block_r1));
  }
}
function CmsBlockRendererComponent_For_1_Case_6_For_6_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 9)(1, "strong");
    \u0275\u0275text(2);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(3, "span");
    \u0275\u0275text(4);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(5, "b", 12);
    \u0275\u0275text(6, "\u2197");
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const item_r7 = ctx.$implicit;
    \u0275\u0275property("routerLink", item_r7.url || "/contact");
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r7.title);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r7.description);
  }
}
function CmsBlockRendererComponent_For_1_Case_6_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 3)(1, "header")(2, "h2");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd()();
    \u0275\u0275elementStart(4, "div", 16);
    \u0275\u0275repeaterCreate(5, CmsBlockRendererComponent_For_1_Case_6_For_6_Template, 7, 3, "a", 9, \u0275\u0275repeaterTrackByIndex);
    \u0275\u0275elementEnd()();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext().$implicit;
    const ctx_r1 = \u0275\u0275nextContext();
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(block_r1.content["heading"]);
    \u0275\u0275advance(2);
    \u0275\u0275repeater(ctx_r1.items(block_r1));
  }
}
function CmsBlockRendererComponent_For_1_Case_7_Conditional_6_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "a", 9);
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext(2).$implicit;
    \u0275\u0275property("routerLink", block_r1.content["primaryUrl"]);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate1("", block_r1.content["primaryLabel"] || "Learn more", " \u2192");
  }
}
function CmsBlockRendererComponent_For_1_Case_7_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "section", 6)(1, "div")(2, "h2");
    \u0275\u0275text(3);
    \u0275\u0275elementEnd();
    \u0275\u0275elementStart(4, "p");
    \u0275\u0275text(5);
    \u0275\u0275elementEnd()();
    \u0275\u0275conditionalCreate(6, CmsBlockRendererComponent_For_1_Case_7_Conditional_6_Template, 2, 2, "a", 9);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const block_r1 = \u0275\u0275nextContext().$implicit;
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(block_r1.content["title"]);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(block_r1.content["text"]);
    \u0275\u0275advance();
    \u0275\u0275conditional(block_r1.content["primaryUrl"] ? 6 : -1);
  }
}
function CmsBlockRendererComponent_For_1_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275conditionalCreate(0, CmsBlockRendererComponent_For_1_Case_0_Template, 11, 7, "section", 0)(1, CmsBlockRendererComponent_For_1_Case_1_Template, 5, 2, "section", 1)(2, CmsBlockRendererComponent_For_1_Case_2_Template, 10, 6, "section", 2)(3, CmsBlockRendererComponent_For_1_Case_3_Template, 9, 2, "section", 3)(4, CmsBlockRendererComponent_For_1_Case_4_Template, 6, 1, "section", 4)(5, CmsBlockRendererComponent_For_1_Case_5_Template, 6, 1, "section", 5)(6, CmsBlockRendererComponent_For_1_Case_6_Template, 7, 1, "section", 3)(7, CmsBlockRendererComponent_For_1_Case_7_Template, 7, 3, "section", 6);
  }
  if (rf & 2) {
    let tmp_10_0;
    const block_r1 = ctx.$implicit;
    \u0275\u0275conditional((tmp_10_0 = block_r1.blockType) === "hero" ? 0 : tmp_10_0 === "richText" ? 1 : tmp_10_0 === "imageText" ? 2 : tmp_10_0 === "featureCards" ? 3 : tmp_10_0 === "stats" ? 4 : tmp_10_0 === "faq" ? 5 : tmp_10_0 === "resources" ? 6 : tmp_10_0 === "cta" ? 7 : -1);
  }
}
var CmsBlockRendererComponent = class _CmsBlockRendererComponent {
  blocks = [];
  region = "main";
  visibleBlocks() {
    return this.blocks.filter((x) => x.region === this.region).sort((a, b) => a.sortOrder - b.sortOrder);
  }
  cards(block) {
    return Array.isArray(block.content["cards"]) ? block.content["cards"] : [];
  }
  items(block) {
    return Array.isArray(block.content["items"]) ? block.content["items"] : [];
  }
  imageUrl(block) {
    const direct = String(block.content["imageUrl"] ?? "");
    const mediaId = Number(block.content["mediaId"] ?? 0);
    return direct || (mediaId ? `${appConfigValues.apiBaseUrl}/cms/media/${mediaId}` : "");
  }
  static \u0275fac = function CmsBlockRendererComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _CmsBlockRendererComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _CmsBlockRendererComponent, selectors: [["app-cms-block-renderer"]], inputs: { blocks: "blocks", region: "region" }, decls: 2, vars: 0, consts: [[1, "cms-block", "cms-hero", 3, "has-image"], [1, "cms-block", "cms-copy"], [1, "cms-block", "cms-image-text", 3, "image-right"], [1, "cms-block", "cms-section"], [1, "cms-block", "cms-stats"], [1, "cms-block", "cms-section", "cms-faq"], [1, "cms-block", "cms-cta"], [1, "cms-block", "cms-hero"], [1, "eyebrow"], [3, "routerLink"], [3, "src", "alt"], ["aria-hidden", "true", 1, "fallback-visual"], ["aria-hidden", "true"], [1, "cms-block", "cms-image-text"], ["aria-hidden", "true", 1, "fallback-panel"], [1, "card-grid"], [1, "resource-grid"]], template: function CmsBlockRendererComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275repeaterCreate(0, CmsBlockRendererComponent_For_1_Template, 8, 1, null, null, _forTrack0);
    }
    if (rf & 2) {
      \u0275\u0275repeater(ctx.visibleBlocks());
    }
  }, dependencies: [RouterLink], styles: ['\n[_nghost-%COMP%] {\n  display: block;\n}\n.cms-block[_ngcontent-%COMP%] {\n  font-family:\n    "Manrope",\n    "Segoe UI",\n    sans-serif;\n  color: #102f43;\n  max-width: 1450px;\n  margin: 0 auto 28px;\n}\n.cms-hero[_ngcontent-%COMP%] {\n  min-height: 430px;\n  padding: clamp(34px, 6vw, 80px);\n  box-sizing: border-box;\n  border-radius: 28px;\n  display: grid;\n  grid-template-columns: minmax(0, 1.2fr) minmax(240px, .8fr);\n  align-items: center;\n  gap: 35px;\n  color: #fff;\n  background:\n    radial-gradient(\n      circle at 85% 15%,\n      rgba(255, 47, 39, .32),\n      transparent 28%),\n    linear-gradient(\n      125deg,\n      #082d45,\n      #0e5a6c);\n  box-shadow: 0 24px 55px rgba(7, 45, 67, .2);\n}\n.cms-hero[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  font-size: clamp(2.4rem, 5vw, 5rem);\n  line-height: 1;\n  margin: 14px 0 18px;\n  letter-spacing: -.05em;\n}\n.cms-hero[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  font-size: 1.12rem;\n  line-height: 1.7;\n  color: #d9e7ed;\n  max-width: 760px;\n}\n.eyebrow[_ngcontent-%COMP%] {\n  color: #ffca28;\n  font-weight: 900;\n  letter-spacing: .14em;\n  text-transform: uppercase;\n  font-size: .76rem;\n}\n.cms-hero[_ngcontent-%COMP%]   a[_ngcontent-%COMP%], \n.cms-cta[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  display: inline-flex;\n  margin-top: 20px;\n  padding: 13px 19px;\n  border-radius: 10px;\n  background: #ff2d26;\n  color: #fff;\n  text-decoration: none;\n  font-weight: 900;\n}\n.cms-hero[_ngcontent-%COMP%]   img[_ngcontent-%COMP%], \n.fallback-visual[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 310px;\n  border-radius: 22px;\n  object-fit: cover;\n}\n.fallback-visual[_ngcontent-%COMP%] {\n  display: grid;\n  place-items: center;\n  background:\n    linear-gradient(\n      135deg,\n      rgba(255, 255, 255, .07),\n      rgba(255, 202, 40, .2));\n  border: 1px solid rgba(255, 255, 255, .2);\n  transform: rotate(-3deg);\n}\n.fallback-visual[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  font-size: clamp(1.5rem, 3vw, 3rem);\n  transform: rotate(3deg);\n  padding: 20px;\n  text-align: center;\n}\n.cms-copy[_ngcontent-%COMP%], \n.cms-section[_ngcontent-%COMP%], \n.cms-image-text[_ngcontent-%COMP%], \n.cms-stats[_ngcontent-%COMP%] {\n  padding: clamp(26px, 4vw, 54px);\n  background: #fff;\n  border: 1px solid #dce6eb;\n  border-radius: 22px;\n}\n.cms-copy[_ngcontent-%COMP%] {\n  max-width: 1050px;\n}\n.cms-copy[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%], \n.cms-section[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%], \n.cms-image-text[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%], \n.cms-stats[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%], \n.cms-cta[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  font-size: clamp(1.8rem, 3vw, 3rem);\n  margin: 0 0 14px;\n  letter-spacing: -.035em;\n}\n.cms-copy[_ngcontent-%COMP%]   p[_ngcontent-%COMP%], \n.cms-section[_ngcontent-%COMP%]   header[_ngcontent-%COMP%]   p[_ngcontent-%COMP%], \n.cms-image-text[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  font-size: 1.05rem;\n  line-height: 1.75;\n  color: #607480;\n  white-space: pre-line;\n}\n.cms-image-text[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  align-items: center;\n  gap: 40px;\n}\n.cms-image-text.image-right[_ngcontent-%COMP%]    > img[_ngcontent-%COMP%], \n.cms-image-text.image-right[_ngcontent-%COMP%]    > .fallback-panel[_ngcontent-%COMP%] {\n  order: 2;\n}\n.cms-image-text[_ngcontent-%COMP%]   img[_ngcontent-%COMP%], \n.fallback-panel[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 330px;\n  object-fit: cover;\n  border-radius: 18px;\n}\n.fallback-panel[_ngcontent-%COMP%] {\n  background:\n    radial-gradient(\n      circle at 30% 30%,\n      #ffca28,\n      transparent 20%),\n    linear-gradient(\n      135deg,\n      #0d5267,\n      #0d2d43);\n}\n.cms-section[_ngcontent-%COMP%]   header[_ngcontent-%COMP%] {\n  max-width: 800px;\n  margin-bottom: 25px;\n}\n.card-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 16px;\n}\n.card-grid[_ngcontent-%COMP%]   article[_ngcontent-%COMP%] {\n  padding: 24px;\n  border-radius: 16px;\n  background: #f1f6f8;\n}\n.card-grid[_ngcontent-%COMP%]   article[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  color: #e82e26;\n  font-weight: 950;\n}\n.card-grid[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 12px 0 8px;\n}\n.card-grid[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  color: #607480;\n  line-height: 1.55;\n}\n.card-grid[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #d92720;\n  font-weight: 850;\n  text-decoration: none;\n}\n.cms-stats[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}\n.cms-stats[_ngcontent-%COMP%]   article[_ngcontent-%COMP%] {\n  padding: 25px;\n  border-left: 4px solid #ff2d26;\n  background: #f2f7f9;\n}\n.cms-stats[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  display: block;\n  font-size: 2.6rem;\n}\n.cms-stats[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: #627680;\n}\n.cms-faq[_ngcontent-%COMP%]   details[_ngcontent-%COMP%] {\n  border-top: 1px solid #dce6eb;\n  padding: 17px 0;\n}\n.cms-faq[_ngcontent-%COMP%]   summary[_ngcontent-%COMP%] {\n  font-weight: 850;\n  cursor: pointer;\n}\n.cms-faq[_ngcontent-%COMP%]   details[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  color: #607480;\n  line-height: 1.6;\n}\n.resource-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(2, 1fr);\n  gap: 14px;\n}\n.resource-grid[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr auto;\n  padding: 20px;\n  border-radius: 14px;\n  background: #f2f7f9;\n  color: #15364a;\n  text-decoration: none;\n}\n.resource-grid[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  grid-column: 1;\n  color: #667985;\n  margin-top: 5px;\n}\n.resource-grid[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  grid-row: 1/3;\n  grid-column: 2;\n  color: #ef3128;\n}\n.cms-cta[_ngcontent-%COMP%] {\n  padding: clamp(30px, 5vw, 60px);\n  border-radius: 24px;\n  background: #102f43;\n  color: #fff;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 25px;\n}\n.cms-cta[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  color: #d5e3e9;\n  margin: 0;\n}\n.cms-cta[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  margin: 0;\n  white-space: nowrap;\n}\n@media (max-width: 850px) {\n  .cms-hero[_ngcontent-%COMP%], \n   .cms-image-text[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .cms-image-text.image-right[_ngcontent-%COMP%]    > img[_ngcontent-%COMP%], \n   .cms-image-text.image-right[_ngcontent-%COMP%]    > .fallback-panel[_ngcontent-%COMP%] {\n    order: 0;\n  }\n  .card-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .cms-stats[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%], \n   .resource-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n}\n@media (max-width: 560px) {\n  .cms-block[_ngcontent-%COMP%] {\n    border-radius: 16px;\n    margin-bottom: 16px;\n  }\n  .cms-hero[_ngcontent-%COMP%] {\n    padding: 28px 20px;\n  }\n  .cms-hero[_ngcontent-%COMP%]   img[_ngcontent-%COMP%], \n   .fallback-visual[_ngcontent-%COMP%] {\n    height: 220px;\n  }\n  .cms-cta[_ngcontent-%COMP%] {\n    align-items: flex-start;\n    flex-direction: column;\n  }\n}\n/*# sourceMappingURL=cms-block-renderer.component.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(CmsBlockRendererComponent, [{
    type: Component,
    args: [{ selector: "app-cms-block-renderer", imports: [RouterLink], template: `@for (block of visibleBlocks(); track block.cmsBlockId) {
  @switch (block.blockType) {
    @case ('hero') {
      <section class="cms-block cms-hero" [class.has-image]="imageUrl(block)">
        <div><span class="eyebrow">{{ block.content['eyebrow'] }}</span><h1>{{ block.content['title'] }}</h1><p>{{ block.content['summary'] }}</p>
          @if (block.content['primaryLabel'] && block.content['primaryUrl']) { <a [routerLink]="block.content['primaryUrl']">{{ block.content['primaryLabel'] }} <span aria-hidden="true">\u2192</span></a> }
        </div>
        @if (imageUrl(block)) { <img [src]="imageUrl(block)" [alt]="block.content['imageAlt'] || block.content['title']" /> }
        @else { <div class="fallback-visual" aria-hidden="true"><b>{{ block.content['visualLabel'] || 'PristaTech' }}</b></div> }
      </section>
    }
    @case ('richText') { <section class="cms-block cms-copy"><h2>{{ block.content['heading'] }}</h2><p>{{ block.content['body'] }}</p></section> }
    @case ('imageText') {
      <section class="cms-block cms-image-text" [class.image-right]="block.content['imagePosition'] === 'right'">
        @if (imageUrl(block)) { <img [src]="imageUrl(block)" [alt]="block.content['imageAlt'] || block.content['heading']" /> }
        @else { <div class="fallback-panel" aria-hidden="true"></div> }
        <div><span class="eyebrow">{{ block.content['eyebrow'] }}</span><h2>{{ block.content['heading'] }}</h2><p>{{ block.content['body'] }}</p></div>
      </section>
    }
    @case ('featureCards') {
      <section class="cms-block cms-section"><header><h2>{{ block.content['heading'] }}</h2><p>{{ block.content['intro'] }}</p></header><div class="card-grid">
        @for (card of cards(block); track $index) { <article><span>{{ $index + 1 < 10 ? '0' + ($index + 1) : $index + 1 }}</span><h3>{{ card.title }}</h3><p>{{ card.text }}</p>@if(card.url){<a [routerLink]="card.url">Explore \u2192</a>}</article> }
      </div></section>
    }
    @case ('stats') { <section class="cms-block cms-stats"><h2>{{ block.content['heading'] }}</h2><div>@for(item of items(block);track $index){<article><strong>{{ item.value }}</strong><span>{{ item.label }}</span></article>}</div></section> }
    @case ('faq') { <section class="cms-block cms-section cms-faq"><header><h2>{{ block.content['heading'] }}</h2></header>@for(item of items(block);track $index){<details><summary>{{ item.question }}</summary><p>{{ item.answer }}</p></details>}</section> }
    @case ('resources') { <section class="cms-block cms-section"><header><h2>{{ block.content['heading'] }}</h2></header><div class="resource-grid">@for(item of items(block);track $index){<a [routerLink]="item.url || '/contact'"><strong>{{ item.title }}</strong><span>{{ item.description }}</span><b aria-hidden="true">\u2197</b></a>}</div></section> }
    @case ('cta') { <section class="cms-block cms-cta"><div><h2>{{ block.content['title'] }}</h2><p>{{ block.content['text'] }}</p></div>@if(block.content['primaryUrl']){<a [routerLink]="block.content['primaryUrl']">{{ block.content['primaryLabel'] || 'Learn more' }} \u2192</a>}</section> }
  }
}
`, styles: ['/* src/app/shared/cms-block-renderer.component.css */\n:host {\n  display: block;\n}\n.cms-block {\n  font-family:\n    "Manrope",\n    "Segoe UI",\n    sans-serif;\n  color: #102f43;\n  max-width: 1450px;\n  margin: 0 auto 28px;\n}\n.cms-hero {\n  min-height: 430px;\n  padding: clamp(34px, 6vw, 80px);\n  box-sizing: border-box;\n  border-radius: 28px;\n  display: grid;\n  grid-template-columns: minmax(0, 1.2fr) minmax(240px, .8fr);\n  align-items: center;\n  gap: 35px;\n  color: #fff;\n  background:\n    radial-gradient(\n      circle at 85% 15%,\n      rgba(255, 47, 39, .32),\n      transparent 28%),\n    linear-gradient(\n      125deg,\n      #082d45,\n      #0e5a6c);\n  box-shadow: 0 24px 55px rgba(7, 45, 67, .2);\n}\n.cms-hero h1 {\n  font-size: clamp(2.4rem, 5vw, 5rem);\n  line-height: 1;\n  margin: 14px 0 18px;\n  letter-spacing: -.05em;\n}\n.cms-hero p {\n  font-size: 1.12rem;\n  line-height: 1.7;\n  color: #d9e7ed;\n  max-width: 760px;\n}\n.eyebrow {\n  color: #ffca28;\n  font-weight: 900;\n  letter-spacing: .14em;\n  text-transform: uppercase;\n  font-size: .76rem;\n}\n.cms-hero a,\n.cms-cta a {\n  display: inline-flex;\n  margin-top: 20px;\n  padding: 13px 19px;\n  border-radius: 10px;\n  background: #ff2d26;\n  color: #fff;\n  text-decoration: none;\n  font-weight: 900;\n}\n.cms-hero img,\n.fallback-visual {\n  width: 100%;\n  height: 310px;\n  border-radius: 22px;\n  object-fit: cover;\n}\n.fallback-visual {\n  display: grid;\n  place-items: center;\n  background:\n    linear-gradient(\n      135deg,\n      rgba(255, 255, 255, .07),\n      rgba(255, 202, 40, .2));\n  border: 1px solid rgba(255, 255, 255, .2);\n  transform: rotate(-3deg);\n}\n.fallback-visual b {\n  font-size: clamp(1.5rem, 3vw, 3rem);\n  transform: rotate(3deg);\n  padding: 20px;\n  text-align: center;\n}\n.cms-copy,\n.cms-section,\n.cms-image-text,\n.cms-stats {\n  padding: clamp(26px, 4vw, 54px);\n  background: #fff;\n  border: 1px solid #dce6eb;\n  border-radius: 22px;\n}\n.cms-copy {\n  max-width: 1050px;\n}\n.cms-copy h2,\n.cms-section h2,\n.cms-image-text h2,\n.cms-stats h2,\n.cms-cta h2 {\n  font-size: clamp(1.8rem, 3vw, 3rem);\n  margin: 0 0 14px;\n  letter-spacing: -.035em;\n}\n.cms-copy p,\n.cms-section header p,\n.cms-image-text p {\n  font-size: 1.05rem;\n  line-height: 1.75;\n  color: #607480;\n  white-space: pre-line;\n}\n.cms-image-text {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  align-items: center;\n  gap: 40px;\n}\n.cms-image-text.image-right > img,\n.cms-image-text.image-right > .fallback-panel {\n  order: 2;\n}\n.cms-image-text img,\n.fallback-panel {\n  width: 100%;\n  height: 330px;\n  object-fit: cover;\n  border-radius: 18px;\n}\n.fallback-panel {\n  background:\n    radial-gradient(\n      circle at 30% 30%,\n      #ffca28,\n      transparent 20%),\n    linear-gradient(\n      135deg,\n      #0d5267,\n      #0d2d43);\n}\n.cms-section header {\n  max-width: 800px;\n  margin-bottom: 25px;\n}\n.card-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 16px;\n}\n.card-grid article {\n  padding: 24px;\n  border-radius: 16px;\n  background: #f1f6f8;\n}\n.card-grid article > span {\n  color: #e82e26;\n  font-weight: 950;\n}\n.card-grid h3 {\n  margin: 12px 0 8px;\n}\n.card-grid p {\n  color: #607480;\n  line-height: 1.55;\n}\n.card-grid a {\n  color: #d92720;\n  font-weight: 850;\n  text-decoration: none;\n}\n.cms-stats > div {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}\n.cms-stats article {\n  padding: 25px;\n  border-left: 4px solid #ff2d26;\n  background: #f2f7f9;\n}\n.cms-stats strong {\n  display: block;\n  font-size: 2.6rem;\n}\n.cms-stats span {\n  color: #627680;\n}\n.cms-faq details {\n  border-top: 1px solid #dce6eb;\n  padding: 17px 0;\n}\n.cms-faq summary {\n  font-weight: 850;\n  cursor: pointer;\n}\n.cms-faq details p {\n  color: #607480;\n  line-height: 1.6;\n}\n.resource-grid {\n  display: grid;\n  grid-template-columns: repeat(2, 1fr);\n  gap: 14px;\n}\n.resource-grid a {\n  display: grid;\n  grid-template-columns: 1fr auto;\n  padding: 20px;\n  border-radius: 14px;\n  background: #f2f7f9;\n  color: #15364a;\n  text-decoration: none;\n}\n.resource-grid span {\n  grid-column: 1;\n  color: #667985;\n  margin-top: 5px;\n}\n.resource-grid b {\n  grid-row: 1/3;\n  grid-column: 2;\n  color: #ef3128;\n}\n.cms-cta {\n  padding: clamp(30px, 5vw, 60px);\n  border-radius: 24px;\n  background: #102f43;\n  color: #fff;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 25px;\n}\n.cms-cta p {\n  color: #d5e3e9;\n  margin: 0;\n}\n.cms-cta a {\n  margin: 0;\n  white-space: nowrap;\n}\n@media (max-width: 850px) {\n  .cms-hero,\n  .cms-image-text {\n    grid-template-columns: 1fr;\n  }\n  .cms-image-text.image-right > img,\n  .cms-image-text.image-right > .fallback-panel {\n    order: 0;\n  }\n  .card-grid {\n    grid-template-columns: 1fr;\n  }\n  .cms-stats > div,\n  .resource-grid {\n    grid-template-columns: 1fr;\n  }\n}\n@media (max-width: 560px) {\n  .cms-block {\n    border-radius: 16px;\n    margin-bottom: 16px;\n  }\n  .cms-hero {\n    padding: 28px 20px;\n  }\n  .cms-hero img,\n  .fallback-visual {\n    height: 220px;\n  }\n  .cms-cta {\n    align-items: flex-start;\n    flex-direction: column;\n  }\n}\n/*# sourceMappingURL=cms-block-renderer.component.css.map */\n'] }]
  }], null, { blocks: [{
    type: Input,
    args: [{ required: true }]
  }], region: [{
    type: Input
  }] });
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(CmsBlockRendererComponent, { className: "CmsBlockRendererComponent", filePath: "src/app/shared/cms-block-renderer.component.ts", lineNumber: 12 });
})();

export {
  CmsBlockRendererComponent
};
//# debugId=1751f640-39dc-5597-bc23-98a5a7d7f30d
//# sourceMappingURL=chunk-A43PETNJ.js.map
