import {
  ApiService
} from "./chunk-5YBYGT4Z.js";
import "./chunk-R74ERU33.js";
import {
  ChangeDetectionStrategy,
  Component,
  catchError,
  computed,
  finalize,
  inject,
  of,
  setClassMetadata,
  signal,
  switchMap,
  timer,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵattribute,
  ɵɵclassProp,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵdefineComponent,
  ɵɵdomElement,
  ɵɵdomElementEnd,
  ɵɵdomElementStart,
  ɵɵdomListener,
  ɵɵdomProperty,
  ɵɵgetCurrentView,
  ɵɵnamespaceHTML,
  ɵɵnamespaceSVG,
  ɵɵnextContext,
  ɵɵpureFunction0,
  ɵɵrepeater,
  ɵɵrepeaterCreate,
  ɵɵrepeaterTrackByIdentity,
  ɵɵrepeaterTrackByIndex,
  ɵɵresetView,
  ɵɵrestoreView,
  ɵɵsanitizeUrl,
  ɵɵtext,
  ɵɵtextInterpolate,
  ɵɵtextInterpolate1,
  ɵɵtextInterpolate2
} from "./chunk-HMWF3FOG.js";
import "./chunk-Z3WJJQMP.js";
import "./chunk-7OWJBBAS.js";

// src/app/pages/latest-news.page.ts
var _c0 = () => [1, 2, 3, 4, 5, 6];
var _c1 = () => [];
var _forTrack0 = ($index, $item) => $item.url;
function LatestNewsPageComponent_Conditional_18_For_9_Conditional_0_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275domElementStart(0, "a", 18)(1, "span");
    \u0275\u0275text(2);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(3, "div")(4, "small");
    \u0275\u0275text(5);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(6, "h2");
    \u0275\u0275text(7);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(8, "b");
    \u0275\u0275text(9, "Open article \u2197");
    \u0275\u0275domElementEnd()()();
  }
  if (rf & 2) {
    const ctx_r1 = \u0275\u0275nextContext();
    const item_r3 = ctx_r1.$implicit;
    const \u0275$index_44_r4 = ctx_r1.$index;
    const ctx_r4 = \u0275\u0275nextContext(2);
    \u0275\u0275domProperty("href", item_r3.url, \u0275\u0275sanitizeUrl);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("0", \u0275$index_44_r4 + 1);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2("", item_r3.source, " \xB7 ", ctx_r4.formatDay(item_r3.publishedAtUtc));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r3.title);
  }
}
function LatestNewsPageComponent_Conditional_18_For_9_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275conditionalCreate(0, LatestNewsPageComponent_Conditional_18_For_9_Conditional_0_Template, 10, 5, "a", 18);
  }
  if (rf & 2) {
    const \u0275$index_44_r4 = ctx.$index;
    const ctx_r4 = \u0275\u0275nextContext(2);
    \u0275\u0275conditional(\u0275$index_44_r4 === ctx_r4.activeHighlight() ? 0 : -1);
  }
}
function LatestNewsPageComponent_Conditional_18_For_15_Template(rf, ctx) {
  if (rf & 1) {
    const _r6 = \u0275\u0275getCurrentView();
    \u0275\u0275domElementStart(0, "button", 19);
    \u0275\u0275domListener("click", function LatestNewsPageComponent_Conditional_18_For_15_Template_button_click_0_listener() {
      const \u0275$index_69_r7 = \u0275\u0275restoreView(_r6).$index;
      const ctx_r4 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r4.selectHighlight(\u0275$index_69_r7));
    });
    \u0275\u0275domElementEnd();
  }
  if (rf & 2) {
    const \u0275$index_69_r7 = ctx.$index;
    const ctx_r4 = \u0275\u0275nextContext(2);
    \u0275\u0275classProp("active", ctx_r4.activeHighlight() === \u0275$index_69_r7);
    \u0275\u0275attribute("aria-label", "Show highlighted news " + (\u0275$index_69_r7 + 1));
  }
}
function LatestNewsPageComponent_Conditional_18_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275domElementStart(0, "section", 4)(1, "div", 13)(2, "span");
    \u0275\u0275text(3, "Top 3 news");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(4, "strong");
    \u0275\u0275text(5, "Featured daily reports");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(6, "small");
    \u0275\u0275text(7);
    \u0275\u0275domElementEnd()();
    \u0275\u0275repeaterCreate(8, LatestNewsPageComponent_Conditional_18_For_9_Template, 1, 1, null, null, _forTrack0);
    \u0275\u0275domElementStart(10, "div", 14)(11, "button", 15);
    \u0275\u0275domListener("click", function LatestNewsPageComponent_Conditional_18_Template_button_click_11_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r4 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r4.previousHighlight());
    });
    \u0275\u0275text(12, "\u2190");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(13, "div");
    \u0275\u0275repeaterCreate(14, LatestNewsPageComponent_Conditional_18_For_15_Template, 1, 3, "button", 16, _forTrack0);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(16, "button", 17);
    \u0275\u0275domListener("click", function LatestNewsPageComponent_Conditional_18_Template_button_click_16_listener() {
      \u0275\u0275restoreView(_r1);
      const ctx_r4 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r4.nextHighlight());
    });
    \u0275\u0275text(17, "\u2192");
    \u0275\u0275domElementEnd()()();
  }
  if (rf & 2) {
    const ctx_r4 = \u0275\u0275nextContext();
    \u0275\u0275advance(7);
    \u0275\u0275textInterpolate2("", ctx_r4.activeHighlight() + 1, " / ", ctx_r4.highlights().length);
    \u0275\u0275advance();
    \u0275\u0275repeater(ctx_r4.highlights());
    \u0275\u0275advance(6);
    \u0275\u0275repeater(ctx_r4.highlights());
  }
}
function LatestNewsPageComponent_Conditional_34_For_10_Conditional_0_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275domElementStart(0, "a", 25)(1, "span", 26);
    \u0275\u0275text(2);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(3, "div")(4, "span");
    \u0275\u0275text(5);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(6, "h3");
    \u0275\u0275text(7);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(8, "p");
    \u0275\u0275text(9);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(10, "b");
    \u0275\u0275text(11, "Open article \u2197");
    \u0275\u0275domElementEnd()()();
  }
  if (rf & 2) {
    const ctx_r8 = \u0275\u0275nextContext();
    const item_r10 = ctx_r8.$implicit;
    const \u0275$index_116_r11 = ctx_r8.$index;
    const ctx_r4 = \u0275\u0275nextContext(2);
    \u0275\u0275domProperty("href", item_r10.url, \u0275\u0275sanitizeUrl);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate1("0", \u0275$index_116_r11 + 1);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate2("", item_r10.source, " \xB7 ", ctx_r4.formatDay(item_r10.publishedAtUtc));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r10.title);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r10.summary || "Read the full report from the original publisher.");
  }
}
function LatestNewsPageComponent_Conditional_34_For_10_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275conditionalCreate(0, LatestNewsPageComponent_Conditional_34_For_10_Conditional_0_Template, 12, 6, "a", 25);
  }
  if (rf & 2) {
    const \u0275$index_116_r11 = ctx.$index;
    const ctx_r4 = \u0275\u0275nextContext(2);
    \u0275\u0275conditional(\u0275$index_116_r11 === ctx_r4.activeHighlight() ? 0 : -1);
  }
}
function LatestNewsPageComponent_Conditional_34_For_16_Template(rf, ctx) {
  if (rf & 1) {
    const _r12 = \u0275\u0275getCurrentView();
    \u0275\u0275domElementStart(0, "button", 19);
    \u0275\u0275domListener("click", function LatestNewsPageComponent_Conditional_34_For_16_Template_button_click_0_listener() {
      const \u0275$index_144_r13 = \u0275\u0275restoreView(_r12).$index;
      const ctx_r4 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r4.selectHighlight(\u0275$index_144_r13));
    });
    \u0275\u0275domElementEnd();
  }
  if (rf & 2) {
    const \u0275$index_144_r13 = ctx.$index;
    const ctx_r4 = \u0275\u0275nextContext(2);
    \u0275\u0275classProp("active", ctx_r4.activeHighlight() === \u0275$index_144_r13);
    \u0275\u0275attribute("aria-label", "Show highlight " + (\u0275$index_144_r13 + 1));
  }
}
function LatestNewsPageComponent_Conditional_34_Template(rf, ctx) {
  if (rf & 1) {
    const _r8 = \u0275\u0275getCurrentView();
    \u0275\u0275domElementStart(0, "section", 9)(1, "div", 20)(2, "div")(3, "span");
    \u0275\u0275text(4, "Top stories");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(5, "h2", 21);
    \u0275\u0275text(6, "Today's highlights");
    \u0275\u0275domElementEnd()();
    \u0275\u0275domElementStart(7, "span");
    \u0275\u0275text(8);
    \u0275\u0275domElementEnd()();
    \u0275\u0275repeaterCreate(9, LatestNewsPageComponent_Conditional_34_For_10_Template, 1, 1, null, null, _forTrack0);
    \u0275\u0275domElementStart(11, "div", 22)(12, "button", 23);
    \u0275\u0275domListener("click", function LatestNewsPageComponent_Conditional_34_Template_button_click_12_listener() {
      \u0275\u0275restoreView(_r8);
      const ctx_r4 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r4.previousHighlight());
    });
    \u0275\u0275text(13, "\u2190 Previous");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(14, "div");
    \u0275\u0275repeaterCreate(15, LatestNewsPageComponent_Conditional_34_For_16_Template, 1, 3, "button", 16, _forTrack0);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(17, "button", 24);
    \u0275\u0275domListener("click", function LatestNewsPageComponent_Conditional_34_Template_button_click_17_listener() {
      \u0275\u0275restoreView(_r8);
      const ctx_r4 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r4.nextHighlight());
    });
    \u0275\u0275text(18, "Next \u2192");
    \u0275\u0275domElementEnd()()();
  }
  if (rf & 2) {
    const ctx_r4 = \u0275\u0275nextContext();
    \u0275\u0275advance(8);
    \u0275\u0275textInterpolate2("", ctx_r4.activeHighlight() + 1, " / ", ctx_r4.highlights().length);
    \u0275\u0275advance();
    \u0275\u0275repeater(ctx_r4.highlights());
    \u0275\u0275advance(6);
    \u0275\u0275repeater(ctx_r4.highlights());
  }
}
function LatestNewsPageComponent_Conditional_43_For_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275domElement(0, "span");
  }
}
function LatestNewsPageComponent_Conditional_43_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275domElementStart(0, "div", 11);
    \u0275\u0275repeaterCreate(1, LatestNewsPageComponent_Conditional_43_For_2_Template, 1, 0, "span", null, \u0275\u0275repeaterTrackByIdentity);
    \u0275\u0275domElementEnd();
  }
  if (rf & 2) {
    \u0275\u0275advance();
    \u0275\u0275repeater(\u0275\u0275pureFunction0(0, _c0));
  }
}
function LatestNewsPageComponent_Conditional_44_For_2_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275domElementStart(0, "a", 28)(1, "span", 30)(2, "b");
    \u0275\u0275text(3, "IT");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(4, "i");
    \u0275\u0275text(5);
    \u0275\u0275domElementEnd();
    \u0275\u0275namespaceSVG();
    \u0275\u0275domElementStart(6, "svg", 31);
    \u0275\u0275domElement(7, "path", 32);
    \u0275\u0275domElementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275domElementStart(8, "span", 33)(9, "span", 34)(10, "b");
    \u0275\u0275text(11);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElement(12, "i");
    \u0275\u0275domElementStart(13, "span");
    \u0275\u0275text(14);
    \u0275\u0275domElementEnd()();
    \u0275\u0275domElementStart(15, "strong");
    \u0275\u0275text(16);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(17, "span", 35);
    \u0275\u0275text(18);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(19, "span", 36);
    \u0275\u0275text(20, "Read full article ");
    \u0275\u0275domElementStart(21, "b", 37);
    \u0275\u0275text(22, "\u2192");
    \u0275\u0275domElementEnd()()()();
  }
  if (rf & 2) {
    const item_r14 = ctx.$implicit;
    const ctx_r4 = \u0275\u0275nextContext(2);
    \u0275\u0275domProperty("href", item_r14.url, \u0275\u0275sanitizeUrl);
    \u0275\u0275advance(5);
    \u0275\u0275textInterpolate(ctx_r4.regionTitle());
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(item_r14.source);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(ctx_r4.formatDay(item_r14.publishedAtUtc));
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r14.title);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate2("", ctx_r4.formatDate(item_r14.publishedAtUtc), " \xB7 ", ctx_r4.formatTime(item_r14.publishedAtUtc));
  }
}
function LatestNewsPageComponent_Conditional_44_Conditional_3_For_4_Template(rf, ctx) {
  if (rf & 1) {
    const _r16 = \u0275\u0275getCurrentView();
    \u0275\u0275domElementStart(0, "button", 7);
    \u0275\u0275domListener("click", function LatestNewsPageComponent_Conditional_44_Conditional_3_For_4_Template_button_click_0_listener() {
      const $index_r17 = \u0275\u0275restoreView(_r16).$index;
      const ctx_r4 = \u0275\u0275nextContext(3);
      return \u0275\u0275resetView(ctx_r4.goToPage($index_r17 + 1));
    });
    \u0275\u0275text(1);
    \u0275\u0275domElementEnd();
  }
  if (rf & 2) {
    const $index_r17 = ctx.$index;
    const ctx_r4 = \u0275\u0275nextContext(3);
    \u0275\u0275classProp("active", ctx_r4.currentPage() === $index_r17 + 1);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate($index_r17 + 1);
  }
}
function LatestNewsPageComponent_Conditional_44_Conditional_3_Template(rf, ctx) {
  if (rf & 1) {
    const _r15 = \u0275\u0275getCurrentView();
    \u0275\u0275domElementStart(0, "nav", 29)(1, "button", 3);
    \u0275\u0275domListener("click", function LatestNewsPageComponent_Conditional_44_Conditional_3_Template_button_click_1_listener() {
      \u0275\u0275restoreView(_r15);
      const ctx_r4 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r4.goToPage(ctx_r4.currentPage() - 1));
    });
    \u0275\u0275text(2, "\u2190 Previous");
    \u0275\u0275domElementEnd();
    \u0275\u0275repeaterCreate(3, LatestNewsPageComponent_Conditional_44_Conditional_3_For_4_Template, 2, 3, "button", 38, \u0275\u0275repeaterTrackByIndex);
    \u0275\u0275domElementStart(5, "button", 3);
    \u0275\u0275domListener("click", function LatestNewsPageComponent_Conditional_44_Conditional_3_Template_button_click_5_listener() {
      \u0275\u0275restoreView(_r15);
      const ctx_r4 = \u0275\u0275nextContext(2);
      return \u0275\u0275resetView(ctx_r4.goToPage(ctx_r4.currentPage() + 1));
    });
    \u0275\u0275text(6, "Next \u2192");
    \u0275\u0275domElementEnd()();
  }
  if (rf & 2) {
    const ctx_r4 = \u0275\u0275nextContext(2);
    \u0275\u0275advance();
    \u0275\u0275domProperty("disabled", ctx_r4.currentPage() === 1);
    \u0275\u0275advance(2);
    \u0275\u0275repeater(\u0275\u0275pureFunction0(2, _c1).constructor(ctx_r4.totalPages()));
    \u0275\u0275advance(2);
    \u0275\u0275domProperty("disabled", ctx_r4.currentPage() === ctx_r4.totalPages());
  }
}
function LatestNewsPageComponent_Conditional_44_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275domElementStart(0, "section", 27);
    \u0275\u0275repeaterCreate(1, LatestNewsPageComponent_Conditional_44_For_2_Template, 23, 7, "a", 28, _forTrack0);
    \u0275\u0275domElementEnd();
    \u0275\u0275conditionalCreate(3, LatestNewsPageComponent_Conditional_44_Conditional_3_Template, 7, 3, "nav", 29);
  }
  if (rf & 2) {
    const ctx_r4 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275repeater(ctx_r4.pagedNews());
    \u0275\u0275advance(2);
    \u0275\u0275conditional(ctx_r4.totalPages() > 1 ? 3 : -1);
  }
}
function LatestNewsPageComponent_Conditional_45_Template(rf, ctx) {
  if (rf & 1) {
    const _r18 = \u0275\u0275getCurrentView();
    \u0275\u0275domElementStart(0, "section", 12)(1, "b");
    \u0275\u0275text(2, "Live feed unavailable");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(3, "h2");
    \u0275\u0275text(4, "No daily reports were returned for this edition.");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(5, "p");
    \u0275\u0275text(6);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(7, "button", 7);
    \u0275\u0275domListener("click", function LatestNewsPageComponent_Conditional_45_Template_button_click_7_listener() {
      \u0275\u0275restoreView(_r18);
      const ctx_r4 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r4.refreshNow());
    });
    \u0275\u0275text(8, "Try again");
    \u0275\u0275domElementEnd()();
  }
  if (rf & 2) {
    const ctx_r4 = \u0275\u0275nextContext();
    \u0275\u0275advance(6);
    \u0275\u0275textInterpolate(ctx_r4.error() || "Try the other edition or refresh the live feed.");
  }
}
var LatestNewsPageComponent = class _LatestNewsPageComponent {
  api = inject(ApiService);
  refreshSubscription;
  refreshEveryMs = 24 * 60 * 60 * 1e3;
  region = signal(
    "world",
    ...ngDevMode ? [{ debugName: "region" }] : (
      /* istanbul ignore next */
      []
    )
  );
  news = signal(
    [],
    ...ngDevMode ? [{ debugName: "news" }] : (
      /* istanbul ignore next */
      []
    )
  );
  loading = signal(
    true,
    ...ngDevMode ? [{ debugName: "loading" }] : (
      /* istanbul ignore next */
      []
    )
  );
  refreshing = signal(
    false,
    ...ngDevMode ? [{ debugName: "refreshing" }] : (
      /* istanbul ignore next */
      []
    )
  );
  error = signal(
    "",
    ...ngDevMode ? [{ debugName: "error" }] : (
      /* istanbul ignore next */
      []
    )
  );
  lastUpdated = signal(
    null,
    ...ngDevMode ? [{ debugName: "lastUpdated" }] : (
      /* istanbul ignore next */
      []
    )
  );
  currentPage = signal(
    1,
    ...ngDevMode ? [{ debugName: "currentPage" }] : (
      /* istanbul ignore next */
      []
    )
  );
  activeHighlight = signal(
    0,
    ...ngDevMode ? [{ debugName: "activeHighlight" }] : (
      /* istanbul ignore next */
      []
    )
  );
  pageSize = 6;
  regionTitle = computed(
    () => this.region() === "world" ? "World" : "India",
    ...ngDevMode ? [{ debugName: "regionTitle" }] : (
      /* istanbul ignore next */
      []
    )
  );
  highlights = computed(
    () => this.news().slice(0, 3),
    ...ngDevMode ? [{ debugName: "highlights" }] : (
      /* istanbul ignore next */
      []
    )
  );
  feedNews = computed(
    () => this.news().slice(3),
    ...ngDevMode ? [{ debugName: "feedNews" }] : (
      /* istanbul ignore next */
      []
    )
  );
  totalPages = computed(
    () => Math.max(1, Math.ceil(this.feedNews().length / this.pageSize)),
    ...ngDevMode ? [{ debugName: "totalPages" }] : (
      /* istanbul ignore next */
      []
    )
  );
  pagedNews = computed(
    () => {
      const start = (this.currentPage() - 1) * this.pageSize;
      return this.feedNews().slice(start, start + this.pageSize);
    },
    ...ngDevMode ? [{ debugName: "pagedNews" }] : (
      /* istanbul ignore next */
      []
    )
  );
  constructor() {
    this.startAutomaticRefresh();
  }
  ngOnDestroy() {
    this.refreshSubscription?.unsubscribe();
  }
  selectRegion(value) {
    if (value !== this.region()) {
      this.region.set(value);
      this.currentPage.set(1);
      this.activeHighlight.set(0);
      this.startAutomaticRefresh();
    }
  }
  refreshNow() {
    this.startAutomaticRefresh(true);
  }
  previousHighlight() {
    const count = this.highlights().length;
    if (count)
      this.activeHighlight.update((index) => (index - 1 + count) % count);
  }
  nextHighlight() {
    const count = this.highlights().length;
    if (count)
      this.activeHighlight.update((index) => (index + 1) % count);
  }
  selectHighlight(index) {
    if (index >= 0 && index < this.highlights().length)
      this.activeHighlight.set(index);
  }
  goToPage(page) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      document.querySelector(".feed-heading")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
  formatDay(value) {
    return this.validDate(value)?.toLocaleDateString("en-IN", { weekday: "long" }) ?? "Recent";
  }
  formatDate(value) {
    return this.validDate(value)?.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) ?? "Date unavailable";
  }
  formatTime(value) {
    return this.validDate(value)?.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) ?? "";
  }
  updatedLabel() {
    const value = this.lastUpdated();
    return value ? value.toLocaleString("en-IN", { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "Waiting for live update";
  }
  startAutomaticRefresh(manual = false) {
    this.refreshSubscription?.unsubscribe();
    this.loading.set(this.news().length === 0);
    this.refreshing.set(manual || this.news().length > 0);
    this.error.set("");
    this.refreshSubscription = timer(0, this.refreshEveryMs).pipe(switchMap(() => this.api.getLatestNews(this.region()).pipe(catchError(() => {
      this.error.set("Live news is temporarily unavailable. Please try again shortly.");
      return of([]);
    }), finalize(() => {
      this.loading.set(false);
      this.refreshing.set(false);
    })))).subscribe((items) => {
      this.news.set([...items].sort((a, b) => new Date(b.publishedAtUtc).getTime() - new Date(a.publishedAtUtc).getTime()));
      this.currentPage.set(1);
      this.activeHighlight.set(0);
      this.lastUpdated.set(/* @__PURE__ */ new Date());
      this.loading.set(false);
      this.refreshing.set(false);
    });
  }
  validDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  static \u0275fac = function LatestNewsPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _LatestNewsPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _LatestNewsPageComponent, selectors: [["app-latest-news-page"]], decls: 46, vars: 13, consts: [[1, "news-page"], [1, "news-hero"], [1, "eyebrow"], ["type", "button", 3, "click", "disabled"], ["aria-label", "Top three news", 1, "hero-highlights"], ["aria-label", "News filters", 1, "filter-bar"], [1, "filter-group"], ["type", "button", 3, "click"], [1, "result-label"], ["aria-labelledby", "highlights-title", 1, "highlights"], [1, "feed-heading"], ["aria-label", "Loading latest news", 1, "loading-grid"], [1, "empty-state"], [1, "hero-highlights-heading"], [1, "hero-highlight-controls"], ["type", "button", "aria-label", "Previous highlighted news", 3, "click"], ["type", "button", 1, "highlight-dot", 3, "active"], ["type", "button", "aria-label", "Next highlighted news", 3, "click"], ["target", "_blank", "rel", "noopener noreferrer", 1, "hero-highlight-slide", 3, "href"], ["type", "button", 1, "highlight-dot", 3, "click"], [1, "highlights-heading"], ["id", "highlights-title"], [1, "highlight-controls"], ["type", "button", "aria-label", "Previous highlight", 3, "click"], ["type", "button", "aria-label", "Next highlight", 3, "click"], ["target", "_blank", "rel", "noopener noreferrer", 1, "highlight-slide", 3, "href"], [1, "highlight-number"], ["aria-live", "polite", 1, "news-grid"], ["target", "_blank", "rel", "noopener noreferrer", 1, "news-card", 3, "href"], ["aria-label", "Latest news pages", 1, "pagination"], [1, "card-visual"], ["viewBox", "0 0 160 90", "aria-hidden", "true"], ["d", "M20 15h120v60H20zM20 31h120M45 45l-10 8 10 8M115 45l10 8-10 8M70 64l18-24M8 53h12M140 53h12"], [1, "card-copy"], [1, "card-meta"], [1, "card-date"], [1, "read-brief"], ["aria-hidden", "true"], ["type", "button", 3, "active"]], template: function LatestNewsPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275domElementStart(0, "div", 0)(1, "header", 1)(2, "div")(3, "span", 2);
      \u0275\u0275text(4, "PristaTech Newsroom");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(5, "h1");
      \u0275\u0275text(6, "Daily Technology & IT news, clearly briefed.");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(7, "p");
      \u0275\u0275text(8, "Follow current technology, information technology, artificial intelligence, cybersecurity, cloud, software, semiconductor, and IoT reports from verified publishers.");
      \u0275\u0275domElementEnd()();
      \u0275\u0275domElementStart(9, "aside")(10, "span");
      \u0275\u0275text(11, "Live daily coverage");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(12, "strong");
      \u0275\u0275text(13);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(14, "small");
      \u0275\u0275text(15);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(16, "button", 3);
      \u0275\u0275domListener("click", function LatestNewsPageComponent_Template_button_click_16_listener() {
        return ctx.refreshNow();
      });
      \u0275\u0275text(17);
      \u0275\u0275domElementEnd()();
      \u0275\u0275conditionalCreate(18, LatestNewsPageComponent_Conditional_18_Template, 18, 2, "section", 4);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(19, "main")(20, "section", 5)(21, "div", 6)(22, "span");
      \u0275\u0275text(23, "Edition");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(24, "div")(25, "button", 7);
      \u0275\u0275domListener("click", function LatestNewsPageComponent_Template_button_click_25_listener() {
        return ctx.selectRegion("world");
      });
      \u0275\u0275text(26, "World");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(27, "button", 7);
      \u0275\u0275domListener("click", function LatestNewsPageComponent_Template_button_click_27_listener() {
        return ctx.selectRegion("india");
      });
      \u0275\u0275text(28, "India");
      \u0275\u0275domElementEnd()()();
      \u0275\u0275domElementStart(29, "div", 8)(30, "span");
      \u0275\u0275text(31, "Showing");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(32, "strong");
      \u0275\u0275text(33);
      \u0275\u0275domElementEnd()()();
      \u0275\u0275conditionalCreate(34, LatestNewsPageComponent_Conditional_34_Template, 19, 2, "section", 9);
      \u0275\u0275domElementStart(35, "section", 10)(36, "div")(37, "span");
      \u0275\u0275text(38, "News intelligence");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(39, "h2");
      \u0275\u0275text(40, "Latest Technology & IT news");
      \u0275\u0275domElementEnd()();
      \u0275\u0275domElementStart(41, "p");
      \u0275\u0275text(42);
      \u0275\u0275domElementEnd()();
      \u0275\u0275conditionalCreate(43, LatestNewsPageComponent_Conditional_43_Template, 3, 1, "div", 11)(44, LatestNewsPageComponent_Conditional_44_Template, 4, 1)(45, LatestNewsPageComponent_Conditional_45_Template, 9, 1, "section", 12);
      \u0275\u0275domElementEnd()();
    }
    if (rf & 2) {
      \u0275\u0275advance(13);
      \u0275\u0275textInterpolate1("Technology & IT \xB7 ", ctx.regionTitle());
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate1("Updated ", ctx.updatedLabel());
      \u0275\u0275advance();
      \u0275\u0275domProperty("disabled", ctx.refreshing());
      \u0275\u0275advance();
      \u0275\u0275textInterpolate(ctx.refreshing() ? "Refreshing\u2026" : "Refresh now");
      \u0275\u0275advance();
      \u0275\u0275conditional(!ctx.loading() && ctx.highlights().length ? 18 : -1);
      \u0275\u0275advance(7);
      \u0275\u0275classProp("active", ctx.region() === "world");
      \u0275\u0275advance(2);
      \u0275\u0275classProp("active", ctx.region() === "india");
      \u0275\u0275advance(6);
      \u0275\u0275textInterpolate1("All Technology & IT \xB7 ", ctx.regionTitle(), " \xB7 Daily");
      \u0275\u0275advance();
      \u0275\u0275conditional(false ? 34 : -1);
      \u0275\u0275advance(8);
      \u0275\u0275textInterpolate1("", ctx.feedNews().length, " reports \xB7 6 per page");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.loading() ? 43 : ctx.news().length ? 44 : 45);
    }
  }, styles: ['\n[_nghost-%COMP%] {\n  --%NS%ink: #111827;\n  --%NS%muted: #687386;\n  --%NS%line: #dde3ea;\n  --%NS%paper: #f4f6f8;\n  --%NS%blue: #155eef;\n  --%NS%navy: #071e36;\n  display: block;\n  background: var(--%NS%paper);\n  color: var(--%NS%ink);\n  font-family:\n    Arial,\n    Helvetica,\n    sans-serif;\n}\n*[_ngcontent-%COMP%] {\n  box-sizing: border-box;\n}\nbutton[_ngcontent-%COMP%], \na[_ngcontent-%COMP%] {\n  font: inherit;\n  -webkit-tap-highlight-color: transparent;\n}\n.news-page[_ngcontent-%COMP%] {\n  min-height: 80vh;\n}\n.news-hero[_ngcontent-%COMP%] {\n  padding: clamp(45px, 6vw, 82px) max(24px, calc((100% - 1240px) / 2));\n  background: var(--%NS%navy);\n  color: #fff;\n  display: grid;\n  grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.6fr);\n  gap: 70px;\n  align-items: end;\n}\n.eyebrow[_ngcontent-%COMP%], \n.feed-heading[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: #ffbe22;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: 0.15em;\n  text-transform: uppercase;\n}\n.news-hero[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  max-width: 850px;\n  margin: 13px 0 17px;\n  font:\n    800 clamp(39px, 5vw, 68px)/0.98 Georgia,\n    "Times New Roman",\n    serif;\n  letter-spacing: -2px;\n}\n.news-hero[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  max-width: 760px;\n  margin: 0;\n  color: #c5d5e5;\n  font-size: 15px;\n  line-height: 1.65;\n}\n.news-hero[_ngcontent-%COMP%]   aside[_ngcontent-%COMP%] {\n  padding: 24px;\n  border-left: 1px solid rgba(255, 255, 255, 0.22);\n  display: grid;\n  gap: 7px;\n}\n.news-hero[_ngcontent-%COMP%]   aside[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  color: #ffbe22;\n  font-size: 8px;\n  font-weight: 800;\n  letter-spacing: 0.13em;\n  text-transform: uppercase;\n}\n.news-hero[_ngcontent-%COMP%]   aside[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font: 700 23px Georgia, serif;\n}\n.news-hero[_ngcontent-%COMP%]   aside[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #aebfd0;\n  font-size: 10px;\n}\n.news-hero[_ngcontent-%COMP%]   aside[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  width: max-content;\n  margin-top: 9px;\n  padding: 9px 12px;\n  border: 1px solid rgba(255, 255, 255, 0.35);\n  background: transparent;\n  color: #fff;\n  font-size: 9px;\n  font-weight: 800;\n  text-transform: uppercase;\n  cursor: pointer;\n}\n.news-hero[_ngcontent-%COMP%]   aside[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:disabled {\n  opacity: 0.55;\n}\n.hero-highlights[_ngcontent-%COMP%] {\n  grid-column: 1 / -1;\n  margin-top: 12px;\n  padding-top: 22px;\n  border-top: 1px solid rgba(255, 255, 255, .2);\n}\n.hero-highlights-heading[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 11px;\n  margin-bottom: 12px;\n}\n.hero-highlights-heading[_ngcontent-%COMP%]   span[_ngcontent-%COMP%], \n.hero-highlights-heading[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #ffbe22;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.hero-highlights-heading[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font: 700 16px Georgia, serif;\n}\n.hero-highlights-heading[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  margin-left: auto;\n  color: #b9d5f2;\n}\n.hero-highlight-slide[_ngcontent-%COMP%] {\n  padding: 17px 20px;\n  background: rgba(255, 255, 255, .07);\n  color: #fff;\n  text-decoration: none;\n  display: grid;\n  grid-template-columns: 45px minmax(0, 1fr);\n  gap: 15px;\n}\n.hero-highlight-slide[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  color: #ffbe22;\n  font: 800 27px Georgia, serif;\n}\n.hero-highlight-slide[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  color: #b9d5f2;\n  font-size: 8px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.hero-highlight-slide[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  max-width: 950px;\n  margin: 7px 0;\n  font: 700 clamp(19px, 2.2vw, 29px)/1.1 Georgia, serif;\n}\n.hero-highlight-slide[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  color: #ffbe22;\n  font-size: 10px;\n}\n.hero-highlight-controls[_ngcontent-%COMP%] {\n  margin-top: 10px;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  gap: 15px;\n}\n.hero-highlight-controls[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 7px;\n}\n.hero-highlight-controls[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  min-width: 28px;\n  border: 0;\n  background: transparent;\n  color: #fff;\n  cursor: pointer;\n  font-weight: 800;\n}\n.hero-highlight-controls[_ngcontent-%COMP%]   .highlight-dot[_ngcontent-%COMP%] {\n  min-width: 8px;\n  width: 8px;\n  height: 8px;\n  padding: 0;\n  border-radius: 50%;\n  background: #8095aa;\n}\n.hero-highlight-controls[_ngcontent-%COMP%]   .highlight-dot.active[_ngcontent-%COMP%] {\n  background: #ffbe22;\n}\nmain[_ngcontent-%COMP%] {\n  width: min(1240px, calc(100% - 48px));\n  margin: 0 auto;\n  padding: 34px 0 80px;\n}\n.category-tabs[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 14px;\n}\n.category-tabs[_ngcontent-%COMP%]    > button[_ngcontent-%COMP%] {\n  min-height: 96px;\n  padding: 18px 22px;\n  border: 1px solid var(--%NS%line);\n  background: #fff;\n  color: var(--%NS%ink);\n  display: grid;\n  grid-template-columns: 48px 1fr;\n  align-items: center;\n  gap: 15px;\n  text-align: left;\n  cursor: pointer;\n}\n.category-tabs[_ngcontent-%COMP%]    > button.active[_ngcontent-%COMP%] {\n  border-color: var(--%NS%blue);\n  box-shadow: inset 0 -3px var(--%NS%blue);\n}\n.tab-icon[_ngcontent-%COMP%] {\n  width: 44px;\n  height: 44px;\n  border-radius: 50%;\n  background: #eaf0ff;\n  color: #1659c8;\n  display: grid;\n  place-items: center;\n  font-size: 16px;\n  font-weight: 800;\n}\n.category-tabs[_ngcontent-%COMP%]    > button[_ngcontent-%COMP%]    + button[_ngcontent-%COMP%]   .tab-icon[_ngcontent-%COMP%] {\n  background: #e7f7f0;\n  color: #087457;\n}\n.category-tabs[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  display: block;\n  margin-bottom: 6px;\n  color: #89919e;\n  font-size: 7px;\n  font-weight: 800;\n  letter-spacing: 0.1em;\n  text-transform: uppercase;\n}\n.category-tabs[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font: 800 21px Georgia, serif;\n}\n.category-tabs[_ngcontent-%COMP%]   em[_ngcontent-%COMP%] {\n  color: var(--%NS%blue);\n  font-size: 13px;\n  font-style: normal;\n}\n.category-tabs[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n  display: block;\n  margin-top: 4px;\n  color: #087457;\n  font-size: 10px;\n  font-style: normal;\n  font-weight: 800;\n}\n.filter-bar[_ngcontent-%COMP%] {\n  margin-top: 20px;\n  padding: 17px 20px;\n  border: 1px solid var(--%NS%line);\n  background: #fff;\n  display: flex;\n  align-items: end;\n  gap: 28px;\n}\n.filter-group[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%], \n.result-label[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  display: block;\n  margin-bottom: 7px;\n  color: #89919e;\n  font-size: 7px;\n  font-weight: 800;\n  letter-spacing: 0.12em;\n  text-transform: uppercase;\n}\n.filter-group[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n  display: flex;\n  border: 1px solid #d7dde4;\n}\n.filter-group[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  min-height: 34px;\n  padding: 0 16px;\n  border: 0;\n  border-right: 1px solid #d7dde4;\n  background: #fff;\n  color: #657080;\n  font-size: 10px;\n  font-weight: 800;\n  cursor: pointer;\n}\n.filter-group[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:last-child {\n  border-right: 0;\n}\n.filter-group[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n  background: var(--%NS%ink);\n  color: #fff;\n}\n.result-label[_ngcontent-%COMP%] {\n  margin-left: auto;\n  text-align: right;\n}\n.result-label[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  font: 700 13px Georgia, serif;\n}\n.highlights[_ngcontent-%COMP%] {\n  margin-top: 34px;\n  padding: 24px;\n  background: #fff;\n  border: 1px solid var(--%NS%line);\n}\n.highlights-heading[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: end;\n  justify-content: space-between;\n  margin-bottom: 18px;\n}\n.highlights-heading[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: var(--%NS%blue);\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.highlights-heading[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 5px 0 0;\n  font: 800 29px/1.05 Georgia, serif;\n}\n.highlight-slide[_ngcontent-%COMP%] {\n  min-height: 225px;\n  padding: clamp(22px, 4vw, 48px);\n  background:\n    linear-gradient(\n      120deg,\n      #071e36,\n      #164b7a);\n  color: #fff;\n  text-decoration: none;\n  display: grid;\n  grid-template-columns: 74px minmax(0, 1fr);\n  gap: 24px;\n}\n.highlight-number[_ngcontent-%COMP%] {\n  color: #ffbe22;\n  font: 800 37px Georgia, serif;\n}\n.highlight-slide[_ngcontent-%COMP%]   div[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  color: #b9d5f2;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.highlight-slide[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  max-width: 900px;\n  margin: 11px 0;\n  font: 800 clamp(24px, 3vw, 39px)/1.05 Georgia, serif;\n}\n.highlight-slide[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  max-width: 800px;\n  margin: 0;\n  color: #d6e7f6;\n  font-size: 13px;\n  line-height: 1.55;\n}\n.highlight-slide[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  display: inline-block;\n  margin-top: 18px;\n  color: #ffbe22;\n  font-size: 11px;\n}\n.highlight-controls[_ngcontent-%COMP%] {\n  padding-top: 15px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n.highlight-controls[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 7px;\n}\n.highlight-controls[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 0;\n  background: transparent;\n  color: var(--%NS%ink);\n  cursor: pointer;\n  font-size: 11px;\n  font-weight: 800;\n}\n.highlight-controls[_ngcontent-%COMP%]   .highlight-dot[_ngcontent-%COMP%] {\n  width: 8px;\n  height: 8px;\n  padding: 0;\n  border-radius: 50%;\n  background: #cbd5e1;\n}\n.highlight-controls[_ngcontent-%COMP%]   .highlight-dot.active[_ngcontent-%COMP%] {\n  background: var(--%NS%blue);\n}\n.feed-heading[_ngcontent-%COMP%] {\n  margin: 48px 0 22px;\n  display: flex;\n  align-items: end;\n  justify-content: space-between;\n}\n.feed-heading[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: var(--%NS%blue);\n}\n.feed-heading[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 5px 0 0;\n  font: 800 32px/1.05 Georgia, serif;\n}\n.feed-heading[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0;\n  color: #7a8491;\n  font-size: 10px;\n}\n.news-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 18px;\n}\n.news-card[_ngcontent-%COMP%] {\n  min-width: 0;\n  min-height: 380px;\n  padding: 0;\n  border: 1px solid var(--%NS%line);\n  background: #fff;\n  color: inherit;\n  text-decoration: none;\n  display: flex;\n  flex-direction: column;\n  text-align: left;\n  cursor: pointer;\n  transition: transform 0.2s ease, box-shadow 0.2s ease;\n}\n.news-card[_ngcontent-%COMP%]:hover {\n  transform: translateY(-3px);\n  box-shadow: 0 15px 35px rgba(18, 41, 66, 0.12);\n}\n.card-visual[_ngcontent-%COMP%] {\n  position: relative;\n  overflow: hidden;\n  height: 155px;\n  padding: 18px;\n  background:\n    linear-gradient(\n      145deg,\n      #e5edff,\n      #cbd9ef);\n  display: flex;\n  justify-content: space-between;\n}\n.card-visual[data-category=software][_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      145deg,\n      #e6f6ef,\n      #cce8dc);\n}\n.card-visual[_ngcontent-%COMP%]    > b[_ngcontent-%COMP%] {\n  position: relative;\n  z-index: 1;\n  color: #1552b5;\n  font: 800 23px Georgia, serif;\n}\n.card-visual[data-category=software][_ngcontent-%COMP%]    > b[_ngcontent-%COMP%] {\n  color: #087457;\n}\n.card-visual[_ngcontent-%COMP%]    > i[_ngcontent-%COMP%] {\n  position: relative;\n  z-index: 1;\n  height: max-content;\n  padding: 5px 8px;\n  background: rgba(255, 255, 255, 0.75);\n  color: #43536a;\n  font-size: 7px;\n  font-style: normal;\n  font-weight: 800;\n  letter-spacing: 0.12em;\n  text-transform: uppercase;\n}\n.card-visual[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n  position: absolute;\n  width: 170px;\n  right: 9px;\n  bottom: -4px;\n  fill: none;\n  stroke: #1d5eaf;\n  stroke-width: 1.5;\n  opacity: 0.38;\n}\n.card-visual[data-category=software][_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n  stroke: #078160;\n}\n.card-copy[_ngcontent-%COMP%] {\n  min-height: 225px;\n  padding: 21px;\n  display: flex;\n  flex-direction: column;\n}\n.card-meta[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  color: #858e9b;\n  font-size: 8px;\n  font-weight: 800;\n  letter-spacing: 0.06em;\n  text-transform: uppercase;\n}\n.card-meta[_ngcontent-%COMP%]    > b[_ngcontent-%COMP%] {\n  max-width: 62%;\n  overflow: hidden;\n  color: var(--%NS%blue);\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.card-meta[_ngcontent-%COMP%]    > i[_ngcontent-%COMP%] {\n  width: 3px;\n  height: 3px;\n  border-radius: 50%;\n  background: #aeb6c0;\n}\n.card-copy[_ngcontent-%COMP%]    > strong[_ngcontent-%COMP%] {\n  margin: 15px 0 11px;\n  color: #152033;\n  font: 800 21px/1.18 Georgia, serif;\n}\n.card-date[_ngcontent-%COMP%] {\n  color: #7b8592;\n  font-size: 9px;\n}\n.read-brief[_ngcontent-%COMP%] {\n  margin-top: auto;\n  padding-top: 20px;\n  color: #24364d;\n  font-size: 10px;\n  font-weight: 800;\n}\n.read-brief[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  margin-left: 5px;\n  color: var(--%NS%blue);\n}\n.pagination[_ngcontent-%COMP%] {\n  margin-top: 34px;\n  display: flex;\n  justify-content: center;\n  flex-wrap: wrap;\n  gap: 7px;\n}\n.pagination[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  min-width: 36px;\n  height: 36px;\n  padding: 0 12px;\n  border: 1px solid #cfd8e3;\n  background: #fff;\n  color: var(--%NS%ink);\n  cursor: pointer;\n  font-size: 11px;\n  font-weight: 800;\n}\n.pagination[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n  border-color: var(--%NS%blue);\n  background: var(--%NS%blue);\n  color: #fff;\n}\n.pagination[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:disabled {\n  cursor: not-allowed;\n  opacity: .45;\n}\n.loading-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 18px;\n}\n.loading-grid[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  height: 380px;\n  background:\n    linear-gradient(\n      100deg,\n      #e5e8ec 30%,\n      #f4f5f6 45%,\n      #e5e8ec 60%);\n  background-size: 300% 100%;\n  animation: _ngcontent-%COMP%_shimmer 1.3s infinite;\n}\n.empty-state[_ngcontent-%COMP%] {\n  padding: 80px 24px;\n  border: 1px solid var(--%NS%line);\n  background: #fff;\n  text-align: center;\n}\n.empty-state[_ngcontent-%COMP%]    > b[_ngcontent-%COMP%] {\n  color: var(--%NS%blue);\n  font-size: 8px;\n  letter-spacing: 0.13em;\n  text-transform: uppercase;\n}\n.empty-state[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 10px 0;\n  font: 800 29px Georgia, serif;\n}\n.empty-state[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  color: var(--%NS%muted);\n  font-size: 12px;\n}\n.empty-state[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  padding: 11px 16px;\n  border: 0;\n  background: var(--%NS%navy);\n  color: #fff;\n  font-size: 10px;\n  font-weight: 800;\n  cursor: pointer;\n}\n@keyframes _ngcontent-%COMP%_shimmer {\n  0% {\n    background-position: 100% 0;\n  }\n  100% {\n    background-position: 0 0;\n  }\n}\n@media (max-width: 800px) {\n  .news-hero[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n    gap: 30px;\n  }\n  .news-hero[_ngcontent-%COMP%]   aside[_ngcontent-%COMP%] {\n    border-left: 0;\n    border-top: 1px solid rgba(255, 255, 255, 0.22);\n    padding-left: 0;\n  }\n  .news-grid[_ngcontent-%COMP%], \n   .loading-grid[_ngcontent-%COMP%] {\n    grid-template-columns: repeat(2, 1fr);\n  }\n  .highlight-slide[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n    gap: 8px;\n  }\n}\n@media (max-width: 600px) {\n  .news-hero[_ngcontent-%COMP%] {\n    padding: 38px 18px;\n  }\n  .news-hero[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n    font-size: 38px;\n    letter-spacing: -1px;\n  }\n  .news-hero[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    font-size: 12px;\n  }\n  main[_ngcontent-%COMP%] {\n    width: 100%;\n    padding: 20px 16px 55px;\n  }\n  .category-tabs[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .filter-bar[_ngcontent-%COMP%] {\n    align-items: stretch;\n    gap: 16px;\n    flex-direction: column;\n  }\n  .filter-group[_ngcontent-%COMP%]    > div[_ngcontent-%COMP%] {\n    width: 100%;\n  }\n  .filter-group[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    flex: 1;\n  }\n  .result-label[_ngcontent-%COMP%] {\n    margin-left: 0;\n    text-align: left;\n  }\n  .feed-heading[_ngcontent-%COMP%] {\n    margin-top: 36px;\n  }\n  .highlights[_ngcontent-%COMP%] {\n    margin-top: 22px;\n    padding: 15px;\n  }\n  .highlights-heading[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n    font-size: 24px;\n  }\n  .highlight-slide[_ngcontent-%COMP%] {\n    padding: 24px;\n  }\n  .highlight-slide[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n    font-size: 25px;\n  }\n  .feed-heading[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n    font-size: 25px;\n  }\n  .feed-heading[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .news-grid[_ngcontent-%COMP%], \n   .loading-grid[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n  }\n  .news-card[_ngcontent-%COMP%] {\n    min-height: 340px;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .news-card[_ngcontent-%COMP%] {\n    transition: none;\n  }\n  .loading-grid[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    animation: none;\n  }\n}\n/*# sourceMappingURL=latest-news.page.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(LatestNewsPageComponent, [{
    type: Component,
    args: [{ selector: "app-latest-news-page", changeDetection: ChangeDetectionStrategy.OnPush, template: `<div class="news-page">
  <header class="news-hero">
    <div><span class="eyebrow">PristaTech Newsroom</span><h1>Daily Technology &amp; IT news, clearly briefed.</h1><p>Follow current technology, information technology, artificial intelligence, cybersecurity, cloud, software, semiconductor, and IoT reports from verified publishers.</p></div>
    <aside><span>Live daily coverage</span><strong>Technology &amp; IT \xB7 {{ regionTitle() }}</strong><small>Updated {{ updatedLabel() }}</small><button type="button" [disabled]="refreshing()" (click)="refreshNow()">{{ refreshing() ? 'Refreshing\u2026' : 'Refresh now' }}</button></aside>
    @if (!loading() && highlights().length) {
      <section class="hero-highlights" aria-label="Top three news">
        <div class="hero-highlights-heading"><span>Top 3 news</span><strong>Featured daily reports</strong><small>{{ activeHighlight() + 1 }} / {{ highlights().length }}</small></div>
        @for (item of highlights(); track item.url; let index = $index) {
          @if (index === activeHighlight()) {
            <a class="hero-highlight-slide" [href]="item.url" target="_blank" rel="noopener noreferrer"><span>0{{ index + 1 }}</span><div><small>{{ item.source }} \xB7 {{ formatDay(item.publishedAtUtc) }}</small><h2>{{ item.title }}</h2><b>Open article \u2197</b></div></a>
          }
        }
        <div class="hero-highlight-controls"><button type="button" (click)="previousHighlight()" aria-label="Previous highlighted news">\u2190</button><div>@for (item of highlights(); track item.url; let index = $index) { <button type="button" class="highlight-dot" [class.active]="activeHighlight() === index" (click)="selectHighlight(index)" [attr.aria-label]="'Show highlighted news ' + (index + 1)"></button> }</div><button type="button" (click)="nextHighlight()" aria-label="Next highlighted news">\u2192</button></div>
      </section>
    }
  </header>

  <main>
    <section class="filter-bar" aria-label="News filters">
      <div class="filter-group"><span>Edition</span><div><button type="button" [class.active]="region() === 'world'" (click)="selectRegion('world')">World</button><button type="button" [class.active]="region() === 'india'" (click)="selectRegion('india')">India</button></div></div>
      <div class="result-label"><span>Showing</span><strong>All Technology &amp; IT \xB7 {{ regionTitle() }} \xB7 Daily</strong></div>
    </section>

    @if (false) {
      <section class="highlights" aria-labelledby="highlights-title">
        <div class="highlights-heading"><div><span>Top stories</span><h2 id="highlights-title">Today's highlights</h2></div><span>{{ activeHighlight() + 1 }} / {{ highlights().length }}</span></div>
        @for (item of highlights(); track item.url; let index = $index) {
          @if (index === activeHighlight()) {
            <a class="highlight-slide" [href]="item.url" target="_blank" rel="noopener noreferrer">
              <span class="highlight-number">0{{ index + 1 }}</span><div><span>{{ item.source }} \xB7 {{ formatDay(item.publishedAtUtc) }}</span><h3>{{ item.title }}</h3><p>{{ item.summary || 'Read the full report from the original publisher.' }}</p><b>Open article \u2197</b></div>
            </a>
          }
        }
        <div class="highlight-controls"><button type="button" (click)="previousHighlight()" aria-label="Previous highlight">\u2190 Previous</button><div>@for (item of highlights(); track item.url; let index = $index) { <button type="button" class="highlight-dot" [class.active]="activeHighlight() === index" (click)="selectHighlight(index)" [attr.aria-label]="'Show highlight ' + (index + 1)"></button> }</div><button type="button" (click)="nextHighlight()" aria-label="Next highlight">Next \u2192</button></div>
      </section>
    }

    <section class="feed-heading"><div><span>News intelligence</span><h2>Latest Technology &amp; IT news</h2></div><p>{{ feedNews().length }} reports \xB7 6 per page</p></section>

    @if (loading()) {
      <div class="loading-grid" aria-label="Loading latest news">@for (item of [1,2,3,4,5,6]; track item) { <span></span> }</div>
    } @else if (news().length) {
      <section class="news-grid" aria-live="polite">
        @for (item of pagedNews(); track item.url) {
          <a class="news-card" [href]="item.url" target="_blank" rel="noopener noreferrer">
            <span class="card-visual"><b>IT</b><i>{{ regionTitle() }}</i><svg viewBox="0 0 160 90" aria-hidden="true"><path d="M20 15h120v60H20zM20 31h120M45 45l-10 8 10 8M115 45l10 8-10 8M70 64l18-24M8 53h12M140 53h12"></path></svg></span>
            <span class="card-copy"><span class="card-meta"><b>{{ item.source }}</b><i></i><span>{{ formatDay(item.publishedAtUtc) }}</span></span><strong>{{ item.title }}</strong><span class="card-date">{{ formatDate(item.publishedAtUtc) }} \xB7 {{ formatTime(item.publishedAtUtc) }}</span><span class="read-brief">Read full article <b aria-hidden="true">\u2192</b></span></span>
          </a>
        }
      </section>
      @if (totalPages() > 1) {
        <nav class="pagination" aria-label="Latest news pages"><button type="button" (click)="goToPage(currentPage() - 1)" [disabled]="currentPage() === 1">\u2190 Previous</button>@for (page of [].constructor(totalPages()); track $index) { <button type="button" [class.active]="currentPage() === $index + 1" (click)="goToPage($index + 1)">{{ $index + 1 }}</button> }<button type="button" (click)="goToPage(currentPage() + 1)" [disabled]="currentPage() === totalPages()">Next \u2192</button></nav>
      }
    } @else {
      <section class="empty-state"><b>Live feed unavailable</b><h2>No daily reports were returned for this edition.</h2><p>{{ error() || 'Try the other edition or refresh the live feed.' }}</p><button type="button" (click)="refreshNow()">Try again</button></section>
    }
  </main>

</div>
`, styles: ['/* src/app/pages/latest-news.page.css */\n:host {\n  --ink: #111827;\n  --muted: #687386;\n  --line: #dde3ea;\n  --paper: #f4f6f8;\n  --blue: #155eef;\n  --navy: #071e36;\n  display: block;\n  background: var(--paper);\n  color: var(--ink);\n  font-family:\n    Arial,\n    Helvetica,\n    sans-serif;\n}\n* {\n  box-sizing: border-box;\n}\nbutton,\na {\n  font: inherit;\n  -webkit-tap-highlight-color: transparent;\n}\n.news-page {\n  min-height: 80vh;\n}\n.news-hero {\n  padding: clamp(45px, 6vw, 82px) max(24px, calc((100% - 1240px) / 2));\n  background: var(--navy);\n  color: #fff;\n  display: grid;\n  grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.6fr);\n  gap: 70px;\n  align-items: end;\n}\n.eyebrow,\n.feed-heading span {\n  color: #ffbe22;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: 0.15em;\n  text-transform: uppercase;\n}\n.news-hero h1 {\n  max-width: 850px;\n  margin: 13px 0 17px;\n  font:\n    800 clamp(39px, 5vw, 68px)/0.98 Georgia,\n    "Times New Roman",\n    serif;\n  letter-spacing: -2px;\n}\n.news-hero p {\n  max-width: 760px;\n  margin: 0;\n  color: #c5d5e5;\n  font-size: 15px;\n  line-height: 1.65;\n}\n.news-hero aside {\n  padding: 24px;\n  border-left: 1px solid rgba(255, 255, 255, 0.22);\n  display: grid;\n  gap: 7px;\n}\n.news-hero aside > span {\n  color: #ffbe22;\n  font-size: 8px;\n  font-weight: 800;\n  letter-spacing: 0.13em;\n  text-transform: uppercase;\n}\n.news-hero aside strong {\n  font: 700 23px Georgia, serif;\n}\n.news-hero aside small {\n  color: #aebfd0;\n  font-size: 10px;\n}\n.news-hero aside button {\n  width: max-content;\n  margin-top: 9px;\n  padding: 9px 12px;\n  border: 1px solid rgba(255, 255, 255, 0.35);\n  background: transparent;\n  color: #fff;\n  font-size: 9px;\n  font-weight: 800;\n  text-transform: uppercase;\n  cursor: pointer;\n}\n.news-hero aside button:disabled {\n  opacity: 0.55;\n}\n.hero-highlights {\n  grid-column: 1 / -1;\n  margin-top: 12px;\n  padding-top: 22px;\n  border-top: 1px solid rgba(255, 255, 255, .2);\n}\n.hero-highlights-heading {\n  display: flex;\n  align-items: center;\n  gap: 11px;\n  margin-bottom: 12px;\n}\n.hero-highlights-heading span,\n.hero-highlights-heading small {\n  color: #ffbe22;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.hero-highlights-heading strong {\n  font: 700 16px Georgia, serif;\n}\n.hero-highlights-heading small {\n  margin-left: auto;\n  color: #b9d5f2;\n}\n.hero-highlight-slide {\n  padding: 17px 20px;\n  background: rgba(255, 255, 255, .07);\n  color: #fff;\n  text-decoration: none;\n  display: grid;\n  grid-template-columns: 45px minmax(0, 1fr);\n  gap: 15px;\n}\n.hero-highlight-slide > span {\n  color: #ffbe22;\n  font: 800 27px Georgia, serif;\n}\n.hero-highlight-slide small {\n  color: #b9d5f2;\n  font-size: 8px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.hero-highlight-slide h2 {\n  max-width: 950px;\n  margin: 7px 0;\n  font: 700 clamp(19px, 2.2vw, 29px)/1.1 Georgia, serif;\n}\n.hero-highlight-slide b {\n  color: #ffbe22;\n  font-size: 10px;\n}\n.hero-highlight-controls {\n  margin-top: 10px;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  gap: 15px;\n}\n.hero-highlight-controls > div {\n  display: flex;\n  gap: 7px;\n}\n.hero-highlight-controls button {\n  min-width: 28px;\n  border: 0;\n  background: transparent;\n  color: #fff;\n  cursor: pointer;\n  font-weight: 800;\n}\n.hero-highlight-controls .highlight-dot {\n  min-width: 8px;\n  width: 8px;\n  height: 8px;\n  padding: 0;\n  border-radius: 50%;\n  background: #8095aa;\n}\n.hero-highlight-controls .highlight-dot.active {\n  background: #ffbe22;\n}\nmain {\n  width: min(1240px, calc(100% - 48px));\n  margin: 0 auto;\n  padding: 34px 0 80px;\n}\n.category-tabs {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 14px;\n}\n.category-tabs > button {\n  min-height: 96px;\n  padding: 18px 22px;\n  border: 1px solid var(--line);\n  background: #fff;\n  color: var(--ink);\n  display: grid;\n  grid-template-columns: 48px 1fr;\n  align-items: center;\n  gap: 15px;\n  text-align: left;\n  cursor: pointer;\n}\n.category-tabs > button.active {\n  border-color: var(--blue);\n  box-shadow: inset 0 -3px var(--blue);\n}\n.tab-icon {\n  width: 44px;\n  height: 44px;\n  border-radius: 50%;\n  background: #eaf0ff;\n  color: #1659c8;\n  display: grid;\n  place-items: center;\n  font-size: 16px;\n  font-weight: 800;\n}\n.category-tabs > button + button .tab-icon {\n  background: #e7f7f0;\n  color: #087457;\n}\n.category-tabs small {\n  display: block;\n  margin-bottom: 6px;\n  color: #89919e;\n  font-size: 7px;\n  font-weight: 800;\n  letter-spacing: 0.1em;\n  text-transform: uppercase;\n}\n.category-tabs strong {\n  font: 800 21px Georgia, serif;\n}\n.category-tabs em {\n  color: var(--blue);\n  font-size: 13px;\n  font-style: normal;\n}\n.category-tabs i {\n  display: block;\n  margin-top: 4px;\n  color: #087457;\n  font-size: 10px;\n  font-style: normal;\n  font-weight: 800;\n}\n.filter-bar {\n  margin-top: 20px;\n  padding: 17px 20px;\n  border: 1px solid var(--line);\n  background: #fff;\n  display: flex;\n  align-items: end;\n  gap: 28px;\n}\n.filter-group > span,\n.result-label > span {\n  display: block;\n  margin-bottom: 7px;\n  color: #89919e;\n  font-size: 7px;\n  font-weight: 800;\n  letter-spacing: 0.12em;\n  text-transform: uppercase;\n}\n.filter-group > div {\n  display: flex;\n  border: 1px solid #d7dde4;\n}\n.filter-group button {\n  min-height: 34px;\n  padding: 0 16px;\n  border: 0;\n  border-right: 1px solid #d7dde4;\n  background: #fff;\n  color: #657080;\n  font-size: 10px;\n  font-weight: 800;\n  cursor: pointer;\n}\n.filter-group button:last-child {\n  border-right: 0;\n}\n.filter-group button.active {\n  background: var(--ink);\n  color: #fff;\n}\n.result-label {\n  margin-left: auto;\n  text-align: right;\n}\n.result-label strong {\n  font: 700 13px Georgia, serif;\n}\n.highlights {\n  margin-top: 34px;\n  padding: 24px;\n  background: #fff;\n  border: 1px solid var(--line);\n}\n.highlights-heading {\n  display: flex;\n  align-items: end;\n  justify-content: space-between;\n  margin-bottom: 18px;\n}\n.highlights-heading span {\n  color: var(--blue);\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.highlights-heading h2 {\n  margin: 5px 0 0;\n  font: 800 29px/1.05 Georgia, serif;\n}\n.highlight-slide {\n  min-height: 225px;\n  padding: clamp(22px, 4vw, 48px);\n  background:\n    linear-gradient(\n      120deg,\n      #071e36,\n      #164b7a);\n  color: #fff;\n  text-decoration: none;\n  display: grid;\n  grid-template-columns: 74px minmax(0, 1fr);\n  gap: 24px;\n}\n.highlight-number {\n  color: #ffbe22;\n  font: 800 37px Georgia, serif;\n}\n.highlight-slide div > span {\n  color: #b9d5f2;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.highlight-slide h3 {\n  max-width: 900px;\n  margin: 11px 0;\n  font: 800 clamp(24px, 3vw, 39px)/1.05 Georgia, serif;\n}\n.highlight-slide p {\n  max-width: 800px;\n  margin: 0;\n  color: #d6e7f6;\n  font-size: 13px;\n  line-height: 1.55;\n}\n.highlight-slide b {\n  display: inline-block;\n  margin-top: 18px;\n  color: #ffbe22;\n  font-size: 11px;\n}\n.highlight-controls {\n  padding-top: 15px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n.highlight-controls > div {\n  display: flex;\n  gap: 7px;\n}\n.highlight-controls button {\n  border: 0;\n  background: transparent;\n  color: var(--ink);\n  cursor: pointer;\n  font-size: 11px;\n  font-weight: 800;\n}\n.highlight-controls .highlight-dot {\n  width: 8px;\n  height: 8px;\n  padding: 0;\n  border-radius: 50%;\n  background: #cbd5e1;\n}\n.highlight-controls .highlight-dot.active {\n  background: var(--blue);\n}\n.feed-heading {\n  margin: 48px 0 22px;\n  display: flex;\n  align-items: end;\n  justify-content: space-between;\n}\n.feed-heading span {\n  color: var(--blue);\n}\n.feed-heading h2 {\n  margin: 5px 0 0;\n  font: 800 32px/1.05 Georgia, serif;\n}\n.feed-heading p {\n  margin: 0;\n  color: #7a8491;\n  font-size: 10px;\n}\n.news-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 18px;\n}\n.news-card {\n  min-width: 0;\n  min-height: 380px;\n  padding: 0;\n  border: 1px solid var(--line);\n  background: #fff;\n  color: inherit;\n  text-decoration: none;\n  display: flex;\n  flex-direction: column;\n  text-align: left;\n  cursor: pointer;\n  transition: transform 0.2s ease, box-shadow 0.2s ease;\n}\n.news-card:hover {\n  transform: translateY(-3px);\n  box-shadow: 0 15px 35px rgba(18, 41, 66, 0.12);\n}\n.card-visual {\n  position: relative;\n  overflow: hidden;\n  height: 155px;\n  padding: 18px;\n  background:\n    linear-gradient(\n      145deg,\n      #e5edff,\n      #cbd9ef);\n  display: flex;\n  justify-content: space-between;\n}\n.card-visual[data-category=software] {\n  background:\n    linear-gradient(\n      145deg,\n      #e6f6ef,\n      #cce8dc);\n}\n.card-visual > b {\n  position: relative;\n  z-index: 1;\n  color: #1552b5;\n  font: 800 23px Georgia, serif;\n}\n.card-visual[data-category=software] > b {\n  color: #087457;\n}\n.card-visual > i {\n  position: relative;\n  z-index: 1;\n  height: max-content;\n  padding: 5px 8px;\n  background: rgba(255, 255, 255, 0.75);\n  color: #43536a;\n  font-size: 7px;\n  font-style: normal;\n  font-weight: 800;\n  letter-spacing: 0.12em;\n  text-transform: uppercase;\n}\n.card-visual svg {\n  position: absolute;\n  width: 170px;\n  right: 9px;\n  bottom: -4px;\n  fill: none;\n  stroke: #1d5eaf;\n  stroke-width: 1.5;\n  opacity: 0.38;\n}\n.card-visual[data-category=software] svg {\n  stroke: #078160;\n}\n.card-copy {\n  min-height: 225px;\n  padding: 21px;\n  display: flex;\n  flex-direction: column;\n}\n.card-meta {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  color: #858e9b;\n  font-size: 8px;\n  font-weight: 800;\n  letter-spacing: 0.06em;\n  text-transform: uppercase;\n}\n.card-meta > b {\n  max-width: 62%;\n  overflow: hidden;\n  color: var(--blue);\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.card-meta > i {\n  width: 3px;\n  height: 3px;\n  border-radius: 50%;\n  background: #aeb6c0;\n}\n.card-copy > strong {\n  margin: 15px 0 11px;\n  color: #152033;\n  font: 800 21px/1.18 Georgia, serif;\n}\n.card-date {\n  color: #7b8592;\n  font-size: 9px;\n}\n.read-brief {\n  margin-top: auto;\n  padding-top: 20px;\n  color: #24364d;\n  font-size: 10px;\n  font-weight: 800;\n}\n.read-brief b {\n  margin-left: 5px;\n  color: var(--blue);\n}\n.pagination {\n  margin-top: 34px;\n  display: flex;\n  justify-content: center;\n  flex-wrap: wrap;\n  gap: 7px;\n}\n.pagination button {\n  min-width: 36px;\n  height: 36px;\n  padding: 0 12px;\n  border: 1px solid #cfd8e3;\n  background: #fff;\n  color: var(--ink);\n  cursor: pointer;\n  font-size: 11px;\n  font-weight: 800;\n}\n.pagination button.active {\n  border-color: var(--blue);\n  background: var(--blue);\n  color: #fff;\n}\n.pagination button:disabled {\n  cursor: not-allowed;\n  opacity: .45;\n}\n.loading-grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 18px;\n}\n.loading-grid span {\n  height: 380px;\n  background:\n    linear-gradient(\n      100deg,\n      #e5e8ec 30%,\n      #f4f5f6 45%,\n      #e5e8ec 60%);\n  background-size: 300% 100%;\n  animation: shimmer 1.3s infinite;\n}\n.empty-state {\n  padding: 80px 24px;\n  border: 1px solid var(--line);\n  background: #fff;\n  text-align: center;\n}\n.empty-state > b {\n  color: var(--blue);\n  font-size: 8px;\n  letter-spacing: 0.13em;\n  text-transform: uppercase;\n}\n.empty-state h2 {\n  margin: 10px 0;\n  font: 800 29px Georgia, serif;\n}\n.empty-state p {\n  color: var(--muted);\n  font-size: 12px;\n}\n.empty-state button {\n  padding: 11px 16px;\n  border: 0;\n  background: var(--navy);\n  color: #fff;\n  font-size: 10px;\n  font-weight: 800;\n  cursor: pointer;\n}\n@keyframes shimmer {\n  0% {\n    background-position: 100% 0;\n  }\n  100% {\n    background-position: 0 0;\n  }\n}\n@media (max-width: 800px) {\n  .news-hero {\n    grid-template-columns: 1fr;\n    gap: 30px;\n  }\n  .news-hero aside {\n    border-left: 0;\n    border-top: 1px solid rgba(255, 255, 255, 0.22);\n    padding-left: 0;\n  }\n  .news-grid,\n  .loading-grid {\n    grid-template-columns: repeat(2, 1fr);\n  }\n  .highlight-slide {\n    grid-template-columns: 1fr;\n    gap: 8px;\n  }\n}\n@media (max-width: 600px) {\n  .news-hero {\n    padding: 38px 18px;\n  }\n  .news-hero h1 {\n    font-size: 38px;\n    letter-spacing: -1px;\n  }\n  .news-hero p {\n    font-size: 12px;\n  }\n  main {\n    width: 100%;\n    padding: 20px 16px 55px;\n  }\n  .category-tabs {\n    grid-template-columns: 1fr;\n  }\n  .filter-bar {\n    align-items: stretch;\n    gap: 16px;\n    flex-direction: column;\n  }\n  .filter-group > div {\n    width: 100%;\n  }\n  .filter-group button {\n    flex: 1;\n  }\n  .result-label {\n    margin-left: 0;\n    text-align: left;\n  }\n  .feed-heading {\n    margin-top: 36px;\n  }\n  .highlights {\n    margin-top: 22px;\n    padding: 15px;\n  }\n  .highlights-heading h2 {\n    font-size: 24px;\n  }\n  .highlight-slide {\n    padding: 24px;\n  }\n  .highlight-slide h3 {\n    font-size: 25px;\n  }\n  .feed-heading h2 {\n    font-size: 25px;\n  }\n  .feed-heading p {\n    display: none;\n  }\n  .news-grid,\n  .loading-grid {\n    grid-template-columns: 1fr;\n  }\n  .news-card {\n    min-height: 340px;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .news-card {\n    transition: none;\n  }\n  .loading-grid span {\n    animation: none;\n  }\n}\n/*# sourceMappingURL=latest-news.page.css.map */\n'] }]
  }], () => [], null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(LatestNewsPageComponent, { className: "LatestNewsPageComponent", filePath: "src/app/pages/latest-news.page.ts", lineNumber: 14 });
})();
export {
  LatestNewsPageComponent
};
//# debugId=3451ad81-8bce-5316-90c4-8a36e87c56b3
//# sourceMappingURL=chunk-3OIQGTEC.js.map
