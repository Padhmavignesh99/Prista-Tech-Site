import {
  ChangeDetectionStrategy,
  Component,
  setClassMetadata,
  signal,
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
  ɵɵinterpolate1,
  ɵɵnamespaceHTML,
  ɵɵnamespaceSVG,
  ɵɵnextContext,
  ɵɵrepeater,
  ɵɵrepeaterCreate,
  ɵɵrepeaterTrackByIdentity,
  ɵɵresetView,
  ɵɵrestoreView,
  ɵɵsanitizeUrl,
  ɵɵtext,
  ɵɵtextInterpolate
} from "./chunk-HMWF3FOG.js";
import "./chunk-7OWJBBAS.js";

// src/app/pages/blog.page.ts
var _forTrack0 = ($index, $item) => $item.title;
var _forTrack1 = ($index, $item) => $item.number;
function BlogPageComponent_For_4_Template(rf, ctx) {
  if (rf & 1) {
    const _r1 = \u0275\u0275getCurrentView();
    \u0275\u0275domElementStart(0, "button", 34);
    \u0275\u0275domListener("click", function BlogPageComponent_For_4_Template_button_click_0_listener() {
      const chip_r2 = \u0275\u0275restoreView(_r1).$implicit;
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.selectChip(chip_r2));
    });
    \u0275\u0275text(1);
    \u0275\u0275domElementEnd();
  }
  if (rf & 2) {
    const chip_r2 = ctx.$implicit;
    const ctx_r2 = \u0275\u0275nextContext();
    \u0275\u0275classProp("active", ctx_r2.activeChip() === chip_r2);
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(chip_r2);
  }
}
function BlogPageComponent_For_35_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275domElementStart(0, "article", 32);
    \u0275\u0275domElement(1, "img", 35);
    \u0275\u0275domElementStart(2, "div", 36)(3, "div", 37)(4, "span");
    \u0275\u0275text(5);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(6, "span");
    \u0275\u0275text(7);
    \u0275\u0275domElementEnd()();
    \u0275\u0275domElementStart(8, "h3");
    \u0275\u0275text(9);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(10, "p");
    \u0275\u0275text(11);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(12, "div", 38)(13, "span");
    \u0275\u0275text(14);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(15, "a", 23);
    \u0275\u0275text(16, "Read article ");
    \u0275\u0275domElementStart(17, "span", 13);
    \u0275\u0275text(18, "\u2197");
    \u0275\u0275domElementEnd()()()()();
  }
  if (rf & 2) {
    const article_r4 = ctx.$implicit;
    const \u0275$index_60_r5 = ctx.$index;
    \u0275\u0275classProp("wide-card", \u0275$index_60_r5 === 0);
    \u0275\u0275advance();
    \u0275\u0275domProperty("src", article_r4.image, \u0275\u0275sanitizeUrl)("alt", article_r4.title);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(article_r4.category);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(article_r4.level);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(article_r4.title);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(article_r4.excerpt);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(article_r4.readTime);
  }
}
function BlogPageComponent_For_44_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275domElementStart(0, "article", 20)(1, "b");
    \u0275\u0275text(2);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(3, "div")(4, "h3");
    \u0275\u0275text(5);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(6, "p");
    \u0275\u0275text(7);
    \u0275\u0275domElementEnd()()();
  }
  if (rf & 2) {
    const item_r6 = ctx.$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r6.number);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(item_r6.title);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(item_r6.meta);
  }
}
function BlogPageComponent_For_51_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275domElementStart(0, "a", 23)(1, "span");
    \u0275\u0275text(2);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(3, "b", 13);
    \u0275\u0275text(4, "\u2193");
    \u0275\u0275domElementEnd()();
  }
  if (rf & 2) {
    const asset_r7 = ctx.$implicit;
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(asset_r7);
  }
}
function BlogPageComponent_For_92_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275domElementStart(0, "article", 32);
    \u0275\u0275domElement(1, "img", 35);
    \u0275\u0275domElementStart(2, "div", 36)(3, "div", 37)(4, "span");
    \u0275\u0275text(5);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(6, "span");
    \u0275\u0275text(7);
    \u0275\u0275domElementEnd()();
    \u0275\u0275domElementStart(8, "h3");
    \u0275\u0275text(9);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(10, "p");
    \u0275\u0275text(11);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(12, "div", 38)(13, "span");
    \u0275\u0275text(14);
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(15, "a", 23);
    \u0275\u0275text(16, "Read article ");
    \u0275\u0275domElementStart(17, "span", 13);
    \u0275\u0275text(18, "\u2192");
    \u0275\u0275domElementEnd()()()()();
  }
  if (rf & 2) {
    const article_r8 = ctx.$implicit;
    \u0275\u0275advance();
    \u0275\u0275domProperty("src", article_r8.image, \u0275\u0275sanitizeUrl)("alt", article_r8.title);
    \u0275\u0275advance(4);
    \u0275\u0275textInterpolate(article_r8.category);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(article_r8.level);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(article_r8.title);
    \u0275\u0275advance(2);
    \u0275\u0275textInterpolate(article_r8.excerpt);
    \u0275\u0275advance(3);
    \u0275\u0275textInterpolate(article_r8.readTime);
  }
}
function BlogPageComponent_Conditional_93_Template(rf, ctx) {
  if (rf & 1) {
    const _r9 = \u0275\u0275getCurrentView();
    \u0275\u0275domElementStart(0, "div", 33)(1, "section", 39)(2, "div", 40)(3, "span");
    \u0275\u0275text(4, "PristaTech Blog");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(5, "b");
    \u0275\u0275text(6, "Choose a desk");
    \u0275\u0275domElementEnd()();
    \u0275\u0275domElementStart(7, "h2", 41);
    \u0275\u0275text(8, "What would you like to explore?");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(9, "p", 42);
    \u0275\u0275text(10, "Select a publication desk to see reporting curated for your work.");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(11, "div", 43)(12, "button", 44);
    \u0275\u0275domListener("click", function BlogPageComponent_Conditional_93_Template_button_click_12_listener() {
      \u0275\u0275restoreView(_r9);
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.selectTrack("hardware"));
    });
    \u0275\u0275domElementStart(13, "span", 45);
    \u0275\u0275namespaceSVG();
    \u0275\u0275domElementStart(14, "svg", 46);
    \u0275\u0275domElement(15, "rect", 47)(16, "path", 48);
    \u0275\u0275domElementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275domElementStart(17, "span", 49)(18, "small");
    \u0275\u0275text(19, "Devices \xB7 Edge \xB7 Infrastructure");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(20, "strong");
    \u0275\u0275text(21, "Hardware ");
    \u0275\u0275domElementStart(22, "em");
    \u0275\u0275text(23, "(IoT)");
    \u0275\u0275domElementEnd()();
    \u0275\u0275domElementStart(24, "span");
    \u0275\u0275text(25, "Connected products, industrial systems and enterprise hardware.");
    \u0275\u0275domElementEnd()();
    \u0275\u0275domElementStart(26, "b", 13);
    \u0275\u0275text(27, "\u2192");
    \u0275\u0275domElementEnd()();
    \u0275\u0275domElementStart(28, "button", 50);
    \u0275\u0275domListener("click", function BlogPageComponent_Conditional_93_Template_button_click_28_listener() {
      \u0275\u0275restoreView(_r9);
      const ctx_r2 = \u0275\u0275nextContext();
      return \u0275\u0275resetView(ctx_r2.selectTrack("software"));
    });
    \u0275\u0275domElementStart(29, "span", 45);
    \u0275\u0275namespaceSVG();
    \u0275\u0275domElementStart(30, "svg", 46);
    \u0275\u0275domElement(31, "rect", 51)(32, "path", 52);
    \u0275\u0275domElementEnd()();
    \u0275\u0275namespaceHTML();
    \u0275\u0275domElementStart(33, "span", 49)(34, "small");
    \u0275\u0275text(35, "Platforms \xB7 Product \xB7 Cloud");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(36, "strong");
    \u0275\u0275text(37, "Software");
    \u0275\u0275domElementEnd();
    \u0275\u0275domElementStart(38, "span");
    \u0275\u0275text(39, "Web Application and App");
    \u0275\u0275domElementEnd()();
    \u0275\u0275domElementStart(40, "b", 13);
    \u0275\u0275text(41, "\u2192");
    \u0275\u0275domElementEnd()()();
    \u0275\u0275domElementStart(42, "span", 53);
    \u0275\u0275text(43, "You can switch desks at any time.");
    \u0275\u0275domElementEnd()()();
  }
}
var DESKS = {
  hardware: {
    eyebrow: "Hardware Intelligence",
    heroTitle: "The Next Generation of Enterprise Silicon: A Clinical Breakdown",
    heroExcerpt: "Inside the edge processors, connected devices and resilient infrastructure shaping the next era of industrial IoT.",
    heroImage: "/blog/hardware-datacenter.png",
    issue: "Issue 08.30.26",
    chips: ["All", "IoT", "Enterprise Hardware", "Infrastructure"],
    articles: [
      {
        category: "Industrial IoT",
        level: "Field Guide",
        title: "Industrial IoT Network Architectures Built for the Real World",
        excerpt: "A practical blueprint for connecting sensors, gateways and cloud systems without sacrificing uptime.",
        readTime: "8 min read",
        image: "/blog/hardware-iot-lab.png"
      },
      {
        category: "Edge Computing",
        level: "Technical",
        title: "Edge Intelligence: Moving Decisions Closer to the Device",
        excerpt: "How local inference reduces latency, bandwidth and operational risk across distributed device fleets.",
        readTime: "6 min read",
        image: "/blog/hardware-datacenter.png"
      },
      {
        category: "Device Operations",
        level: "Explainer",
        title: "Designing Reliable Sensor Fleets at Scale",
        excerpt: "Provisioning, telemetry and lifecycle patterns for hardware that needs to work beyond the lab.",
        readTime: "7 min read",
        image: "/blog/hardware-iot-lab.png"
      },
      {
        category: "Security",
        level: "Deep Dive",
        title: "A Secure Hardware Lifecycle for Connected Products",
        excerpt: "From trusted boot to signed updates, the controls every modern IoT device needs by design.",
        readTime: "10 min read",
        image: "/blog/hardware-datacenter.png"
      }
    ],
    popular: [
      { number: "01", title: "Why edge gateways still matter in 2026", meta: "Architecture \xB7 6 min" },
      { number: "02", title: "Choosing the right protocol for constrained devices", meta: "IoT \xB7 9 min" },
      { number: "03", title: "Inside the modern smart factory stack", meta: "Industry \xB7 7 min" }
    ],
    assets: ["IoT deployment checklist", "Edge gateway comparison", "Device security field guide"],
    editorTitle: "The quiet redesign of the industrial computer"
  },
  software: {
    eyebrow: "Software Intelligence",
    heroTitle: "Modern Application Architecture: From Product Idea to Resilient Platform",
    heroExcerpt: "A clinical look at the web, mobile and cloud decisions that turn ambitious product concepts into dependable software.",
    heroImage: "/blog/software-workstation.png",
    issue: "Issue 08.30.26",
    chips: ["All", "Web Application", "Mobile App", "Cloud"],
    articles: [
      {
        category: "Web Application",
        level: "Architecture",
        title: "Refactoring Legacy Codebases for Modern Scale",
        excerpt: "A staged modernization playbook that improves reliability while the product stays in service.",
        readTime: "9 min read",
        image: "/blog/software-workstation.png"
      },
      {
        category: "Performance",
        level: "Technical",
        title: "Server-Side Rendering for High-Performance Web Apps",
        excerpt: "Where rendering strategy, caching and hydration make the largest measurable difference.",
        readTime: "7 min read",
        image: "/blog/software-app-platform.png"
      },
      {
        category: "Product Design",
        level: "Field Guide",
        title: "One Design System Across Web and Mobile",
        excerpt: "How shared tokens and platform-aware components create consistency without flattening native behavior.",
        readTime: "6 min read",
        image: "/blog/software-app-platform.png"
      },
      {
        category: "Platform",
        level: "Deep Dive",
        title: "Observability That Product Teams Can Actually Use",
        excerpt: "Connecting traces, metrics and user journeys to the decisions engineers make every day.",
        readTime: "8 min read",
        image: "/blog/software-workstation.png"
      }
    ],
    popular: [
      { number: "01", title: "The web platform features ready for production", meta: "Web \xB7 8 min" },
      { number: "02", title: "Native, cross-platform or PWA?", meta: "Mobile \xB7 6 min" },
      { number: "03", title: "A calmer approach to cloud architecture", meta: "Cloud \xB7 10 min" }
    ],
    assets: ["Web performance checklist", "Mobile release playbook", "Cloud architecture worksheet"],
    editorTitle: "Why the best software teams are reducing complexity"
  }
};
var BlogPageComponent = class _BlogPageComponent {
  selectedTrack = signal(
    "hardware",
    ...ngDevMode ? [{ debugName: "selectedTrack" }] : (
      /* istanbul ignore next */
      []
    )
  );
  // Categories are immediately available in the page toolbar, not a chooser dialog.
  pickerOpen = signal(
    false,
    ...ngDevMode ? [{ debugName: "pickerOpen" }] : (
      /* istanbul ignore next */
      []
    )
  );
  activeChip = signal(
    "All",
    ...ngDevMode ? [{ debugName: "activeChip" }] : (
      /* istanbul ignore next */
      []
    )
  );
  desks = DESKS;
  softwareDesk = DESKS.software;
  get desk() {
    return this.desks[this.selectedTrack()];
  }
  selectTrack(track) {
    this.selectedTrack.set(track);
    this.activeChip.set("All");
  }
  selectChip(chip) {
    this.activeChip.set(chip);
  }
  static \u0275fac = function BlogPageComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _BlogPageComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _BlogPageComponent, selectors: [["app-blog-page"]], decls: 94, vars: 17, consts: [[1, "blog-page"], ["aria-label", "Article categories", 1, "chip-bar"], [1, "chip-inner"], ["type", "button", 3, "active"], [1, "editorial-shell"], [1, "content-column"], [1, "lead-story"], [1, "lead-image-wrap"], [3, "src", "alt"], [1, "issue-stamp"], [1, "lead-copy"], [1, "story-meta"], ["href", "#latest"], ["aria-hidden", "true"], ["id", "latest", 1, "section-heading"], [1, "article-grid"], [1, "article-card", 3, "wide-card"], ["aria-label", "Blog highlights", 1, "sidebar"], ["id", "popular", 1, "side-section"], [1, "side-heading"], [1, "popular-row"], [1, "asset-panel"], [1, "panel-kicker"], ["href", "#"], [1, "editor-card"], ["id", "newsletter", 1, "newsletter"], [1, "sr-only"], ["type", "email", "placeholder", "Work email"], ["type", "button"], ["aria-label", "Software app and web application articles", 1, "software-blog-content"], [1, "section-heading"], [1, "lead-story", "software-lead"], [1, "article-card"], ["role", "presentation", 1, "picker-backdrop"], ["type", "button", 3, "click"], ["loading", "lazy", 3, "src", "alt"], [1, "article-copy"], [1, "article-labels"], [1, "article-foot"], ["role", "dialog", "aria-modal", "true", "aria-labelledby", "desk-picker-title", "aria-describedby", "desk-picker-copy", 1, "desk-picker"], [1, "picker-topline"], ["id", "desk-picker-title"], ["id", "desk-picker-copy"], [1, "desk-options"], ["type", "button", 1, "desk-option", "hardware-option", 3, "click"], ["aria-hidden", "true", 1, "option-icon"], ["viewBox", "0 0 32 32"], ["x", "7", "y", "8", "width", "18", "height", "16", "rx", "2"], ["d", "M11 13h10M11 17h10M11 21h6M4 12h3M4 17h3M4 22h3M25 12h3M25 17h3M25 22h3"], [1, "option-copy"], ["type", "button", 1, "desk-option", "software-option", 3, "click"], ["x", "5", "y", "6", "width", "22", "height", "16", "rx", "2"], ["d", "m11 13-3 3 3 3M16 19l4-6M21 13l3 3-3 3M12 27h8"], [1, "picker-note"]], template: function BlogPageComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275domElementStart(0, "div", 0)(1, "div", 1)(2, "div", 2);
      \u0275\u0275repeaterCreate(3, BlogPageComponent_For_4_Template, 2, 3, "button", 3, \u0275\u0275repeaterTrackByIdentity);
      \u0275\u0275domElementEnd()();
      \u0275\u0275domElementStart(5, "main", 4)(6, "section", 5)(7, "article", 6)(8, "div", 7);
      \u0275\u0275domElement(9, "img", 8);
      \u0275\u0275domElementStart(10, "span", 9);
      \u0275\u0275text(11);
      \u0275\u0275domElementEnd()();
      \u0275\u0275domElementStart(12, "div", 10)(13, "div", 11)(14, "span");
      \u0275\u0275text(15);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElement(16, "i");
      \u0275\u0275domElementStart(17, "span");
      \u0275\u0275text(18, "12 min read");
      \u0275\u0275domElementEnd()();
      \u0275\u0275domElementStart(19, "h1");
      \u0275\u0275text(20);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(21, "p");
      \u0275\u0275text(22);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(23, "a", 12);
      \u0275\u0275text(24, "Read the analysis ");
      \u0275\u0275domElementStart(25, "span", 13);
      \u0275\u0275text(26, "\u2192");
      \u0275\u0275domElementEnd()()()();
      \u0275\u0275domElementStart(27, "div", 14)(28, "div")(29, "span");
      \u0275\u0275text(30, "Latest intelligence");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(31, "h2");
      \u0275\u0275text(32);
      \u0275\u0275domElementEnd()()();
      \u0275\u0275domElementStart(33, "div", 15);
      \u0275\u0275repeaterCreate(34, BlogPageComponent_For_35_Template, 19, 9, "article", 16, _forTrack0);
      \u0275\u0275domElementEnd()();
      \u0275\u0275domElementStart(36, "aside", 17)(37, "section", 18)(38, "div", 19)(39, "span");
      \u0275\u0275text(40, "Most popular");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(41, "a", 12);
      \u0275\u0275text(42, "View all");
      \u0275\u0275domElementEnd()();
      \u0275\u0275repeaterCreate(43, BlogPageComponent_For_44_Template, 8, 3, "article", 20, _forTrack1);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(45, "section", 21)(46, "span", 22);
      \u0275\u0275text(47, "Technical assets");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(48, "h2");
      \u0275\u0275text(49, "Built for your next briefing.");
      \u0275\u0275domElementEnd();
      \u0275\u0275repeaterCreate(50, BlogPageComponent_For_51_Template, 5, 1, "a", 23, \u0275\u0275repeaterTrackByIdentity);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(52, "section", 24)(53, "span");
      \u0275\u0275text(54, "Editors\u2019 choice");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(55, "h2");
      \u0275\u0275text(56);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(57, "a", 23);
      \u0275\u0275text(58, "Read the story \u2192");
      \u0275\u0275domElementEnd()();
      \u0275\u0275domElementStart(59, "section", 25)(60, "span");
      \u0275\u0275text(61, "The intelligence memo");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(62, "h2");
      \u0275\u0275text(63, "One essential read, every Friday.");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(64, "p");
      \u0275\u0275text(65, "Technical reporting and practical analysis. No noise.");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(66, "label")(67, "span", 26);
      \u0275\u0275text(68, "Work email");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElement(69, "input", 27);
      \u0275\u0275domElementStart(70, "button", 28);
      \u0275\u0275text(71, "Join");
      \u0275\u0275domElementEnd()()()();
      \u0275\u0275domElementStart(72, "section", 29)(73, "div", 30)(74, "div")(75, "span");
      \u0275\u0275text(76, "Software \xB7 App or Web Application");
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(77, "h2");
      \u0275\u0275text(78);
      \u0275\u0275domElementEnd()()();
      \u0275\u0275domElementStart(79, "article", 31)(80, "div", 7);
      \u0275\u0275domElement(81, "img", 8);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(82, "div", 10)(83, "div", 11)(84, "span");
      \u0275\u0275text(85);
      \u0275\u0275domElementEnd()();
      \u0275\u0275domElementStart(86, "h2");
      \u0275\u0275text(87);
      \u0275\u0275domElementEnd();
      \u0275\u0275domElementStart(88, "p");
      \u0275\u0275text(89);
      \u0275\u0275domElementEnd()()();
      \u0275\u0275domElementStart(90, "div", 15);
      \u0275\u0275repeaterCreate(91, BlogPageComponent_For_92_Template, 19, 7, "article", 32, _forTrack0);
      \u0275\u0275domElementEnd()()();
      \u0275\u0275conditionalCreate(93, BlogPageComponent_Conditional_93_Template, 44, 0, "div", 33);
      \u0275\u0275domElementEnd();
    }
    if (rf & 2) {
      \u0275\u0275advance(3);
      \u0275\u0275repeater(ctx.desk.chips);
      \u0275\u0275advance(3);
      \u0275\u0275attribute("aria-label", \u0275\u0275interpolate1("", ctx.selectedTrack(), " blog articles"));
      \u0275\u0275advance(3);
      \u0275\u0275domProperty("src", ctx.desk.heroImage, \u0275\u0275sanitizeUrl)("alt", ctx.desk.heroTitle);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.desk.issue);
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate(ctx.desk.eyebrow);
      \u0275\u0275advance(5);
      \u0275\u0275textInterpolate(ctx.desk.heroTitle);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.desk.heroExcerpt);
      \u0275\u0275advance(10);
      \u0275\u0275textInterpolate(ctx.selectedTrack() === "hardware" ? "Hardware & IoT" : "Software, Web & App");
      \u0275\u0275advance(2);
      \u0275\u0275repeater(ctx.desk.articles);
      \u0275\u0275advance(9);
      \u0275\u0275repeater(ctx.desk.popular);
      \u0275\u0275advance(7);
      \u0275\u0275repeater(ctx.desk.assets);
      \u0275\u0275advance(6);
      \u0275\u0275textInterpolate(ctx.desk.editorTitle);
      \u0275\u0275advance(22);
      \u0275\u0275textInterpolate(ctx.softwareDesk.heroTitle);
      \u0275\u0275advance(3);
      \u0275\u0275domProperty("src", ctx.softwareDesk.heroImage, \u0275\u0275sanitizeUrl)("alt", ctx.softwareDesk.heroTitle);
      \u0275\u0275advance(4);
      \u0275\u0275textInterpolate(ctx.softwareDesk.eyebrow);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.softwareDesk.heroTitle);
      \u0275\u0275advance(2);
      \u0275\u0275textInterpolate(ctx.softwareDesk.heroExcerpt);
      \u0275\u0275advance(2);
      \u0275\u0275repeater(ctx.softwareDesk.articles);
      \u0275\u0275advance(2);
      \u0275\u0275conditional(ctx.pickerOpen() ? 93 : -1);
    }
  }, styles: ['\n[_nghost-%COMP%] {\n  --%NS%ink: #111827;\n  --%NS%muted: #697386;\n  --%NS%line: #dfe3e8;\n  --%NS%paper: #f4f5f6;\n  --%NS%blue: #155eef;\n  --%NS%navy: #071a2f;\n  display: block;\n  min-height: 100vh;\n  font-family:\n    Arial,\n    Helvetica,\n    sans-serif;\n  color: var(--%NS%ink);\n  background: var(--%NS%paper);\n}\n*[_ngcontent-%COMP%] {\n  box-sizing: border-box;\n}\nbutton[_ngcontent-%COMP%], \ninput[_ngcontent-%COMP%] {\n  font: inherit;\n}\nbutton[_ngcontent-%COMP%], \na[_ngcontent-%COMP%] {\n  -webkit-tap-highlight-color: transparent;\n}\na[_ngcontent-%COMP%] {\n  color: inherit;\n  text-decoration: none;\n}\n.blog-page[_ngcontent-%COMP%] {\n  min-height: 100vh;\n  background: var(--%NS%paper);\n}\n.blog-page[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border-radius: 0;\n  background-color: transparent !important;\n  box-shadow: none !important;\n  color: inherit !important;\n}\n.blog-page[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:hover, \n.blog-page[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:active {\n  background-color: transparent !important;\n  box-shadow: none !important;\n  color: inherit !important;\n}\n.chip-bar[_ngcontent-%COMP%] {\n  display: none;\n}\n.blog-menu-toolbar[_ngcontent-%COMP%] {\n  width: min(1240px, calc(100% - 48px));\n  margin: 0 auto;\n  padding-top: 20px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 18px;\n}\n.track-options-inline[_ngcontent-%COMP%] {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n.track-options-inline[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 1px solid #cbd5e1;\n  border-radius: 999px;\n  background: #fff;\n  color: #344054;\n  cursor: pointer;\n  font: inherit;\n  font-size: 13px;\n  font-weight: 700;\n  padding: 9px 13px;\n}\n.track-options-inline[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%] {\n  background: #075ec8;\n  border-color: #075ec8;\n  color: #fff;\n}\n.software-blog-content[_ngcontent-%COMP%] {\n  grid-column: 1 / -1;\n  margin-top: 52px;\n  padding-top: 36px;\n  border-top: 1px solid #dbe1e8;\n}\n.software-lead[_ngcontent-%COMP%] {\n  margin-bottom: 22px;\n}\n.current-desk[_ngcontent-%COMP%] {\n  min-width: 0;\n  display: flex;\n  align-items: baseline;\n  gap: 10px;\n}\n.current-desk[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  color: #7b8490 !important;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .11em;\n  text-transform: uppercase;\n}\n.current-desk[_ngcontent-%COMP%]    > strong[_ngcontent-%COMP%] {\n  overflow: hidden;\n  color: #172235;\n  font:\n    700 14px/1.2 Georgia,\n    "Times New Roman",\n    serif;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.blog-page[_ngcontent-%COMP%]   .blog-menu-button[_ngcontent-%COMP%], \n.blog-page[_ngcontent-%COMP%]   .blog-menu-button[_ngcontent-%COMP%]:hover, \n.blog-page[_ngcontent-%COMP%]   .blog-menu-button[_ngcontent-%COMP%]:active {\n  width: auto !important;\n  min-height: 40px;\n  flex: 0 0 auto;\n  padding: 0 16px !important;\n  border: 1px solid #071a2f !important;\n  border-radius: 3px;\n  background: #071a2f !important;\n  color: #fff !important;\n  display: inline-flex;\n  align-items: center;\n  gap: 9px;\n  font-size: 10px;\n  font-weight: 800;\n  letter-spacing: .06em;\n  text-transform: uppercase;\n}\n.blog-page[_ngcontent-%COMP%]   .blog-menu-button[_ngcontent-%COMP%]:hover {\n  background: #12345a !important;\n}\n.blog-menu-button[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n  width: 16px;\n  height: 16px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.7;\n}\n.blog-menu-button[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: #fff !important;\n}\n.editorial-shell[_ngcontent-%COMP%] {\n  width: min(1240px, calc(100% - 48px));\n  margin: 0 auto;\n  padding: 18px 0 74px;\n  display: grid;\n  grid-template-columns: minmax(0, 2.15fr) minmax(280px, .85fr);\n  gap: 54px;\n}\n.content-column[_ngcontent-%COMP%] {\n  min-width: 0;\n}\n.lead-story[_ngcontent-%COMP%] {\n  padding-bottom: 48px;\n  border-bottom: 1px solid var(--%NS%line) !important;\n}\n.lead-image-wrap[_ngcontent-%COMP%] {\n  position: relative;\n  overflow: hidden;\n  aspect-ratio: 16 / 7.4;\n  background: #cbd4df;\n}\n.lead-image-wrap[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 100%;\n  display: block;\n  object-fit: cover;\n}\n.issue-stamp[_ngcontent-%COMP%] {\n  position: absolute;\n  right: 0;\n  bottom: 0;\n  padding: 8px 12px;\n  background: rgba(7, 26, 47, .92);\n  color: #fff !important;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.lead-copy[_ngcontent-%COMP%] {\n  padding-top: 25px;\n}\n.story-meta[_ngcontent-%COMP%] {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  color: #697386;\n  font-size: 10px;\n  font-weight: 800;\n  letter-spacing: .1em;\n  text-transform: uppercase;\n}\n.story-meta[_ngcontent-%COMP%]   span[_ngcontent-%COMP%]:first-child {\n  color: var(--%NS%blue) !important;\n}\n.story-meta[_ngcontent-%COMP%]   i[_ngcontent-%COMP%] {\n  width: 3px;\n  height: 3px;\n  border-radius: 50%;\n  background: #aab1ba;\n}\n.lead-copy[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n  max-width: 780px;\n  margin: 12px 0 13px;\n  color: var(--%NS%ink);\n  font:\n    800 clamp(35px, 3.2vw, 52px)/1.03 Georgia,\n    "Times New Roman",\n    serif;\n  letter-spacing: -1.9px;\n}\n.lead-copy[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  max-width: 720px;\n  margin: 0 0 19px;\n  color: #596474 !important;\n  font-size: 15px;\n  line-height: 1.65;\n}\n.lead-copy[_ngcontent-%COMP%]    > a[_ngcontent-%COMP%] {\n  color: var(--%NS%ink);\n  font-size: 12px;\n  font-weight: 800;\n  border-bottom: 1px solid #9da5af;\n  padding-bottom: 4px;\n}\n.lead-copy[_ngcontent-%COMP%]    > a[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: var(--%NS%blue) !important;\n}\n.section-heading[_ngcontent-%COMP%] {\n  margin: 44px 0 22px;\n  display: flex;\n  align-items: flex-end;\n  justify-content: space-between;\n}\n.section-heading[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: var(--%NS%blue) !important;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .13em;\n  text-transform: uppercase;\n}\n.section-heading[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 3px 0 0;\n  color: var(--%NS%ink);\n  font:\n    800 28px/1.1 Georgia,\n    "Times New Roman",\n    serif;\n}\n.section-heading[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n  border: 0;\n  border-bottom: 1px solid #afb5bd !important;\n  padding: 0 0 3px;\n  background: transparent;\n  color: #626c79 !important;\n  font-size: 11px;\n  font-weight: 700;\n  cursor: pointer;\n}\n.article-grid[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 24px;\n}\n.article-card[_ngcontent-%COMP%] {\n  overflow: hidden;\n  border: 1px solid var(--%NS%line) !important;\n  background: #fff !important;\n}\n.article-card.wide-card[_ngcontent-%COMP%] {\n  grid-column: 1 / -1;\n  display: grid;\n  grid-template-columns: 45% 1fr;\n}\n.article-card[_ngcontent-%COMP%]    > img[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 185px;\n  display: block;\n  object-fit: cover;\n}\n.article-card.wide-card[_ngcontent-%COMP%]    > img[_ngcontent-%COMP%] {\n  height: 100%;\n  min-height: 245px;\n}\n.article-copy[_ngcontent-%COMP%] {\n  padding: 20px;\n  display: flex;\n  flex-direction: column;\n}\n.article-labels[_ngcontent-%COMP%] {\n  display: flex;\n  gap: 7px;\n}\n.article-labels[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  padding: 4px 7px;\n  background: #edf3ff;\n  color: #275dbe !important;\n  font-size: 8px;\n  font-weight: 800;\n  letter-spacing: .06em;\n  text-transform: uppercase;\n}\n.article-labels[_ngcontent-%COMP%]   span[_ngcontent-%COMP%]    + span[_ngcontent-%COMP%] {\n  background: #f1f2f4;\n  color: #727b86 !important;\n}\n.article-copy[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 13px 0 9px;\n  color: var(--%NS%ink);\n  font:\n    800 21px/1.17 Georgia,\n    "Times New Roman",\n    serif;\n  letter-spacing: -.35px;\n}\n.article-copy[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0 0 20px;\n  color: #667080 !important;\n  font-size: 12px;\n  line-height: 1.55;\n}\n.article-foot[_ngcontent-%COMP%] {\n  margin-top: auto;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.article-foot[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  color: #8a929d !important;\n  font-size: 9px;\n  text-transform: uppercase;\n}\n.article-foot[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #263345;\n  font-size: 10px;\n  font-weight: 800;\n}\n.article-foot[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: var(--%NS%blue) !important;\n}\n.sidebar[_ngcontent-%COMP%] {\n  min-width: 0;\n}\n.side-section[_ngcontent-%COMP%] {\n  padding-top: 2px;\n}\n.side-heading[_ngcontent-%COMP%] {\n  padding-bottom: 13px;\n  border-bottom: 2px solid var(--%NS%ink);\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n.side-heading[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  color: var(--%NS%ink) !important;\n  font:\n    800 16px Georgia,\n    "Times New Roman",\n    serif;\n}\n.side-heading[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #777f8a;\n  font-size: 9px;\n  text-transform: uppercase;\n  letter-spacing: .08em;\n}\n.popular-row[_ngcontent-%COMP%] {\n  padding: 19px 0;\n  display: grid;\n  grid-template-columns: 35px 1fr;\n  gap: 12px;\n  border-bottom: 1px solid var(--%NS%line) !important;\n}\n.popular-row[_ngcontent-%COMP%]    > b[_ngcontent-%COMP%] {\n  color: #bdc4cd;\n  font:\n    400 22px Georgia,\n    "Times New Roman",\n    serif;\n}\n.popular-row[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n  margin: 0 0 7px;\n  color: var(--%NS%ink);\n  font:\n    700 15px/1.25 Georgia,\n    "Times New Roman",\n    serif;\n}\n.popular-row[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0;\n  color: #87909b !important;\n  font-size: 8px;\n  font-weight: 700;\n  letter-spacing: .06em;\n  text-transform: uppercase;\n}\n.asset-panel[_ngcontent-%COMP%] {\n  margin-top: 35px;\n  padding: 27px !important;\n  background: var(--%NS%navy) !important;\n  color: #fff;\n}\n.panel-kicker[_ngcontent-%COMP%], \n.editor-card[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%], \n.newsletter[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  color: #73a3ff !important;\n  font-size: 8px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.asset-panel[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 8px 0 18px;\n  color: #fff;\n  font:\n    700 23px/1.15 Georgia,\n    "Times New Roman",\n    serif;\n}\n.asset-panel[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  padding: 13px 0;\n  border-top: 1px solid rgba(255, 255, 255, .17);\n  display: flex;\n  justify-content: space-between;\n  color: #dbe7f7;\n  font-size: 10px;\n}\n.asset-panel[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: #dbe7f7 !important;\n}\n.asset-panel[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  color: #76a5ff;\n}\n.editor-card[_ngcontent-%COMP%] {\n  margin-top: 28px;\n  min-height: 192px;\n  padding: 27px !important;\n  background:\n    linear-gradient(\n      145deg,\n      #dce6f3,\n      #f7f9fb) !important;\n}\n.editor-card[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 22px 0 24px;\n  color: #182334;\n  font:\n    700 21px/1.22 Georgia,\n    "Times New Roman",\n    serif;\n}\n.editor-card[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n  color: #1e3f76;\n  font-size: 10px;\n  font-weight: 800;\n}\n.newsletter[_ngcontent-%COMP%] {\n  margin-top: 28px;\n  padding-top: 26px !important;\n  border-top: 2px solid var(--%NS%ink) !important;\n}\n.newsletter[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n  margin: 7px 0;\n  color: var(--%NS%ink);\n  font:\n    700 20px/1.2 Georgia,\n    "Times New Roman",\n    serif;\n}\n.newsletter[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n  margin: 0 0 15px;\n  color: #7b8490 !important;\n  font-size: 10px;\n}\n.newsletter[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] {\n  display: flex;\n}\n.newsletter[_ngcontent-%COMP%]   input[_ngcontent-%COMP%] {\n  min-width: 0;\n  flex: 1;\n  height: 38px;\n  padding: 0 11px;\n  border: 1px solid #cfd4da !important;\n  border-radius: 0 !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  color: #333;\n  font-size: 10px;\n}\n.newsletter[_ngcontent-%COMP%]   button[_ngcontent-%COMP%], \n.newsletter[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:hover, \n.newsletter[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:active {\n  width: 58px;\n  border: 0;\n  background: var(--%NS%ink) !important;\n  color: #fff !important;\n  font-size: 9px;\n  font-weight: 800;\n  text-transform: uppercase;\n}\n.picker-backdrop[_ngcontent-%COMP%] {\n  position: fixed;\n  z-index: 5000;\n  inset: 0;\n  padding: 24px;\n  display: grid;\n  place-items: center;\n  background: rgba(5, 14, 25, .73);\n  -webkit-backdrop-filter: blur(7px);\n  backdrop-filter: blur(7px);\n}\n.desk-picker[_ngcontent-%COMP%] {\n  width: min(760px, 100%);\n  padding: 32px 34px 27px !important;\n  border: 1px solid rgba(255, 255, 255, .6) !important;\n  background: #fff !important;\n  box-shadow: 0 28px 90px rgba(0, 0, 0, .34) !important;\n}\n.picker-topline[_ngcontent-%COMP%] {\n  margin-bottom: 28px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n.picker-topline[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n  color: var(--%NS%blue) !important;\n  font-size: 15px;\n  font-weight: 800;\n  letter-spacing: -.5px;\n}\n.picker-topline[_ngcontent-%COMP%]   b[_ngcontent-%COMP%] {\n  color: #89919c;\n  font-size: 8px;\n  letter-spacing: .13em;\n  text-transform: uppercase;\n}\n.desk-picker[_ngcontent-%COMP%]    > h2[_ngcontent-%COMP%] {\n  margin: 0;\n  color: var(--%NS%ink);\n  font:\n    800 34px/1.08 Georgia,\n    "Times New Roman",\n    serif;\n  letter-spacing: -.7px;\n}\n.desk-picker[_ngcontent-%COMP%]    > p[_ngcontent-%COMP%] {\n  margin: 10px 0 26px;\n  color: #6a7481 !important;\n  font-size: 12px;\n}\n.desk-options[_ngcontent-%COMP%] {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 14px;\n}\n.desk-option[_ngcontent-%COMP%], \n.desk-option[_ngcontent-%COMP%]:active {\n  min-height: 174px;\n  padding: 21px;\n  border: 1px solid #dce1e7 !important;\n  background: #f8f9fa !important;\n  display: grid;\n  grid-template-columns: 45px 1fr 18px;\n  gap: 13px;\n  align-items: start;\n  text-align: left;\n  cursor: pointer;\n  transition:\n    border-color .2s ease,\n    transform .2s ease,\n    box-shadow .2s ease;\n}\n.desk-option[_ngcontent-%COMP%]:hover {\n  border-color: var(--%NS%blue) !important;\n  background: #fff !important;\n  color: inherit !important;\n  transform: translateY(-2px);\n  box-shadow: 0 12px 30px rgba(23, 55, 94, .12) !important;\n}\n.option-icon[_ngcontent-%COMP%] {\n  width: 42px;\n  height: 42px;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  background: #e5edff;\n  color: #175acb !important;\n}\n.option-icon[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n  width: 24px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.5;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n.software-option[_ngcontent-%COMP%]   .option-icon[_ngcontent-%COMP%] {\n  background: #e8f7f0;\n  color: #057a55 !important;\n}\n.option-copy[_ngcontent-%COMP%] {\n  display: flex;\n  flex-direction: column;\n}\n.option-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  margin-bottom: 16px;\n  color: #808995;\n  font-size: 7px;\n  font-weight: 800;\n  letter-spacing: .08em;\n  text-transform: uppercase;\n}\n.option-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n  color: var(--%NS%ink);\n  font:\n    800 22px/1.08 Georgia,\n    "Times New Roman",\n    serif;\n}\n.option-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%]   em[_ngcontent-%COMP%] {\n  color: var(--%NS%blue);\n  font-size: 14px;\n  font-style: normal;\n}\n.option-copy[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  margin-top: 7px;\n  color: #6a7481 !important;\n  font-size: 10px;\n  line-height: 1.45;\n}\n.software-option[_ngcontent-%COMP%]   .option-copy[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n  color: #087456 !important;\n  font-size: 11px;\n  font-weight: 800;\n}\n.desk-option[_ngcontent-%COMP%]    > b[_ngcontent-%COMP%] {\n  color: var(--%NS%blue);\n  font-size: 17px;\n}\n.picker-note[_ngcontent-%COMP%] {\n  margin-top: 20px;\n  display: block;\n  text-align: center;\n  color: #9aa1aa !important;\n  font-size: 9px;\n}\n.sr-only[_ngcontent-%COMP%] {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  padding: 0;\n  margin: -1px;\n  overflow: hidden;\n  clip: rect(0, 0, 0, 0);\n  white-space: nowrap;\n  border: 0;\n}\n.blog-page[_ngcontent-%COMP%]   article.article-card[_ngcontent-%COMP%] {\n  border: 1px solid var(--%NS%line) !important;\n  background: #fff !important;\n}\n.blog-page[_ngcontent-%COMP%]   section.asset-panel[_ngcontent-%COMP%] {\n  background: var(--%NS%navy) !important;\n}\n.blog-page[_ngcontent-%COMP%]   section.editor-card[_ngcontent-%COMP%] {\n  background:\n    linear-gradient(\n      145deg,\n      #dce6f3,\n      #f7f9fb) !important;\n}\n.blog-page[_ngcontent-%COMP%]   section.desk-picker[_ngcontent-%COMP%] {\n  border: 1px solid rgba(255, 255, 255, .6) !important;\n  background: #fff !important;\n  box-shadow: 0 28px 90px rgba(0, 0, 0, .34) !important;\n}\n.blog-page[_ngcontent-%COMP%]   img[_ngcontent-%COMP%]:hover {\n  transform: none;\n  box-shadow: none;\n  filter: none;\n}\n.blog-page[_ngcontent-%COMP%]   button[_ngcontent-%COMP%]:focus-visible, \n.blog-page[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:focus-visible, \n.blog-page[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]:focus-visible {\n  outline: 3px solid rgba(21, 94, 239, .3);\n  outline-offset: 2px;\n}\n@media (max-width: 900px) {\n  .editorial-shell[_ngcontent-%COMP%] {\n    gap: 30px;\n    grid-template-columns: minmax(0, 1.8fr) minmax(240px, .8fr);\n  }\n}\n@media (max-width: 720px) {\n  [_nghost-%COMP%], \n   .blog-page[_ngcontent-%COMP%] {\n    width: 100%;\n    min-height: 100vh;\n  }\n  .chip-bar[_ngcontent-%COMP%] {\n    position: relative;\n    z-index: 10;\n    border-bottom: 1px solid #e5e7eb;\n    background: #fff;\n    display: block;\n  }\n  .chip-inner[_ngcontent-%COMP%] {\n    padding: 10px 16px;\n    display: flex;\n    gap: 8px;\n    overflow-x: auto;\n    scrollbar-width: none;\n  }\n  .chip-inner[_ngcontent-%COMP%]::-webkit-scrollbar {\n    display: none;\n  }\n  .chip-inner[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    width: auto !important;\n    flex: 0 0 auto;\n    padding: 7px 13px;\n    border: 1px solid #e1e5e9 !important;\n    border-radius: 18px;\n    background: #fff !important;\n    color: #697281 !important;\n    font-size: 10px;\n    font-weight: 700;\n  }\n  .chip-inner[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%], \n   .chip-inner[_ngcontent-%COMP%]   button.active[_ngcontent-%COMP%]:hover {\n    border-color: #172235 !important;\n    background: #172235 !important;\n    color: #fff !important;\n  }\n  .blog-menu-toolbar[_ngcontent-%COMP%] {\n    width: 100%;\n    padding: 12px 16px 0;\n    display: grid;\n    grid-template-columns: minmax(0, 1fr) auto;\n    gap: 10px;\n  }\n  .current-desk[_ngcontent-%COMP%] {\n    display: grid;\n    gap: 1px;\n  }\n  .current-desk[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n    font-size: 7px;\n  }\n  .current-desk[_ngcontent-%COMP%]    > strong[_ngcontent-%COMP%] {\n    max-width: 170px;\n    font-size: 12px;\n  }\n  .blog-page[_ngcontent-%COMP%]   .blog-menu-button[_ngcontent-%COMP%], \n   .blog-page[_ngcontent-%COMP%]   .blog-menu-button[_ngcontent-%COMP%]:hover, \n   .blog-page[_ngcontent-%COMP%]   .blog-menu-button[_ngcontent-%COMP%]:active {\n    width: auto !important;\n    min-height: 38px;\n    padding: 0 12px !important;\n    font-size: 8px;\n  }\n  .blog-menu-button[_ngcontent-%COMP%]   svg[_ngcontent-%COMP%] {\n    width: 15px;\n    height: 15px;\n  }\n  .editorial-shell[_ngcontent-%COMP%] {\n    width: 100%;\n    margin: 0;\n    padding: 18px 16px 48px;\n    display: block;\n  }\n  .lead-story[_ngcontent-%COMP%] {\n    padding-bottom: 28px;\n  }\n  .lead-image-wrap[_ngcontent-%COMP%] {\n    aspect-ratio: 1.58;\n  }\n  .issue-stamp[_ngcontent-%COMP%] {\n    padding: 6px 8px;\n    font-size: 7px;\n  }\n  .lead-copy[_ngcontent-%COMP%] {\n    padding-top: 16px;\n  }\n  .story-meta[_ngcontent-%COMP%] {\n    font-size: 8px;\n  }\n  .lead-copy[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%] {\n    margin: 9px 0 9px;\n    font-size: 27px;\n    line-height: 1.05;\n    letter-spacing: -.8px;\n  }\n  .lead-copy[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    margin-bottom: 13px;\n    font-size: 11px;\n    line-height: 1.55;\n  }\n  .lead-copy[_ngcontent-%COMP%]    > a[_ngcontent-%COMP%] {\n    font-size: 10px;\n  }\n  .section-heading[_ngcontent-%COMP%] {\n    margin: 30px 0 16px;\n  }\n  .section-heading[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%] {\n    font-size: 22px;\n  }\n  .section-heading[_ngcontent-%COMP%]   button[_ngcontent-%COMP%] {\n    font-size: 9px;\n  }\n  .article-grid[_ngcontent-%COMP%] {\n    display: block;\n  }\n  .article-card[_ngcontent-%COMP%], \n   .article-card.wide-card[_ngcontent-%COMP%] {\n    margin-bottom: 17px;\n    display: grid;\n    grid-template-columns: 118px minmax(0, 1fr);\n  }\n  .article-card[_ngcontent-%COMP%]    > img[_ngcontent-%COMP%], \n   .article-card.wide-card[_ngcontent-%COMP%]    > img[_ngcontent-%COMP%] {\n    height: 100%;\n    min-height: 166px;\n  }\n  .article-copy[_ngcontent-%COMP%] {\n    min-width: 0;\n    padding: 13px 12px;\n  }\n  .article-labels[_ngcontent-%COMP%] {\n    gap: 4px;\n  }\n  .article-labels[_ngcontent-%COMP%]   span[_ngcontent-%COMP%] {\n    padding: 3px 5px;\n    font-size: 6px;\n  }\n  .article-copy[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%] {\n    margin: 9px 0 6px;\n    font-size: 16px;\n    line-height: 1.14;\n  }\n  .article-copy[_ngcontent-%COMP%]   p[_ngcontent-%COMP%] {\n    margin: 0 0 10px;\n    display: -webkit-box;\n    overflow: hidden;\n    font-size: 9px;\n    line-height: 1.45;\n    -webkit-box-orient: vertical;\n    -webkit-line-clamp: 3;\n  }\n  .article-foot[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n    font-size: 7px;\n  }\n  .article-foot[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {\n    font-size: 8px;\n  }\n  .sidebar[_ngcontent-%COMP%] {\n    display: none;\n  }\n  .picker-backdrop[_ngcontent-%COMP%] {\n    padding: 16px;\n    align-items: center;\n  }\n  .desk-picker[_ngcontent-%COMP%] {\n    max-height: calc(100vh - 32px);\n    overflow-y: auto;\n    padding: 23px 18px 20px !important;\n  }\n  .picker-topline[_ngcontent-%COMP%] {\n    margin-bottom: 18px;\n  }\n  .desk-picker[_ngcontent-%COMP%]    > h2[_ngcontent-%COMP%] {\n    font-size: 27px;\n  }\n  .desk-picker[_ngcontent-%COMP%]    > p[_ngcontent-%COMP%] {\n    margin: 8px 0 18px;\n    font-size: 11px;\n    line-height: 1.45;\n  }\n  .desk-options[_ngcontent-%COMP%] {\n    grid-template-columns: 1fr;\n    gap: 10px;\n  }\n  .desk-option[_ngcontent-%COMP%] {\n    min-height: 128px;\n    padding: 16px;\n    grid-template-columns: 40px 1fr 14px;\n    gap: 10px;\n  }\n  .option-icon[_ngcontent-%COMP%] {\n    width: 38px;\n    height: 38px;\n  }\n  .option-copy[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n    margin-bottom: 8px;\n  }\n  .option-copy[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%] {\n    font-size: 20px;\n  }\n  .option-copy[_ngcontent-%COMP%]    > span[_ngcontent-%COMP%] {\n    margin-top: 5px;\n  }\n  .picker-note[_ngcontent-%COMP%] {\n    margin-top: 14px;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .desk-option[_ngcontent-%COMP%] {\n    transition: none;\n  }\n}\n[_nghost-%COMP%], \n[_nghost-%COMP%]   *[_ngcontent-%COMP%] {\n  color: #000 !important;\n}\n[_nghost-%COMP%]   input[_ngcontent-%COMP%]::placeholder, \n[_nghost-%COMP%]   textarea[_ngcontent-%COMP%]::placeholder {\n  color: #000 !important;\n  opacity: 1;\n}\n/*# sourceMappingURL=blog.page.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(BlogPageComponent, [{
    type: Component,
    args: [{ selector: "app-blog-page", changeDetection: ChangeDetectionStrategy.OnPush, template: `<div class="blog-page">
  <div class="chip-bar" aria-label="Article categories">
    <div class="chip-inner">
      @for (chip of desk.chips; track chip) {
        <button type="button" [class.active]="activeChip() === chip" (click)="selectChip(chip)">{{ chip }}</button>
      }
    </div>
  </div>

  <main class="editorial-shell">
    <section class="content-column" aria-label="{{ selectedTrack() }} blog articles">
      <article class="lead-story">
        <div class="lead-image-wrap">
          <img [src]="desk.heroImage" [alt]="desk.heroTitle" />
          <span class="issue-stamp">{{ desk.issue }}</span>
        </div>
        <div class="lead-copy">
          <div class="story-meta"><span>{{ desk.eyebrow }}</span><i></i><span>12 min read</span></div>
          <h1>{{ desk.heroTitle }}</h1>
          <p>{{ desk.heroExcerpt }}</p>
          <a href="#latest">Read the analysis <span aria-hidden="true">\u2192</span></a>
        </div>
      </article>

      <div class="section-heading" id="latest">
        <div><span>Latest intelligence</span><h2>{{ selectedTrack() === 'hardware' ? 'Hardware & IoT' : 'Software, Web & App' }}</h2></div>
      </div>

      <div class="article-grid">
        @for (article of desk.articles; track article.title; let first = $first) {
          <article class="article-card" [class.wide-card]="first">
            <img [src]="article.image" [alt]="article.title" loading="lazy" />
            <div class="article-copy">
              <div class="article-labels"><span>{{ article.category }}</span><span>{{ article.level }}</span></div>
              <h3>{{ article.title }}</h3>
              <p>{{ article.excerpt }}</p>
              <div class="article-foot"><span>{{ article.readTime }}</span><a href="#">Read article <span aria-hidden="true">\u2197</span></a></div>
            </div>
          </article>
        }
      </div>
    </section>

    <aside class="sidebar" aria-label="Blog highlights">
      <section class="side-section" id="popular">
        <div class="side-heading"><span>Most popular</span><a href="#latest">View all</a></div>
        @for (item of desk.popular; track item.number) {
          <article class="popular-row">
            <b>{{ item.number }}</b><div><h3>{{ item.title }}</h3><p>{{ item.meta }}</p></div>
          </article>
        }
      </section>
      <section class="asset-panel">
        <span class="panel-kicker">Technical assets</span>
        <h2>Built for your next briefing.</h2>
        @for (asset of desk.assets; track asset) {
          <a href="#"><span>{{ asset }}</span><b aria-hidden="true">\u2193</b></a>
        }
      </section>
      <section class="editor-card">
        <span>Editors\u2019 choice</span><h2>{{ desk.editorTitle }}</h2><a href="#">Read the story \u2192</a>
      </section>
      <section class="newsletter" id="newsletter">
        <span>The intelligence memo</span><h2>One essential read, every Friday.</h2>
        <p>Technical reporting and practical analysis. No noise.</p>
        <label><span class="sr-only">Work email</span><input type="email" placeholder="Work email" /><button type="button">Join</button></label>
      </section>
    </aside>
    <section class="software-blog-content" aria-label="Software app and web application articles">
      <div class="section-heading"><div><span>Software \xB7 App or Web Application</span><h2>{{ softwareDesk.heroTitle }}</h2></div></div>
      <article class="lead-story software-lead"><div class="lead-image-wrap"><img [src]="softwareDesk.heroImage" [alt]="softwareDesk.heroTitle" /></div><div class="lead-copy"><div class="story-meta"><span>{{ softwareDesk.eyebrow }}</span></div><h2>{{ softwareDesk.heroTitle }}</h2><p>{{ softwareDesk.heroExcerpt }}</p></div></article>
      <div class="article-grid">@for (article of softwareDesk.articles; track article.title) { <article class="article-card"><img [src]="article.image" [alt]="article.title" loading="lazy" /><div class="article-copy"><div class="article-labels"><span>{{ article.category }}</span><span>{{ article.level }}</span></div><h3>{{ article.title }}</h3><p>{{ article.excerpt }}</p><div class="article-foot"><span>{{ article.readTime }}</span><a href="#">Read article <span aria-hidden="true">\u2192</span></a></div></div></article> }</div>
    </section>
  </main>

  @if (pickerOpen()) {
    <div class="picker-backdrop" role="presentation">
      <section class="desk-picker" role="dialog" aria-modal="true" aria-labelledby="desk-picker-title" aria-describedby="desk-picker-copy">
        <div class="picker-topline"><span>PristaTech Blog</span><b>Choose a desk</b></div>
        <h2 id="desk-picker-title">What would you like to explore?</h2>
        <p id="desk-picker-copy">Select a publication desk to see reporting curated for your work.</p>
        <div class="desk-options">
          <button class="desk-option hardware-option" type="button" (click)="selectTrack('hardware')">
            <span class="option-icon" aria-hidden="true"><svg viewBox="0 0 32 32"><rect x="7" y="8" width="18" height="16" rx="2"></rect><path d="M11 13h10M11 17h10M11 21h6M4 12h3M4 17h3M4 22h3M25 12h3M25 17h3M25 22h3"></path></svg></span>
            <span class="option-copy"><small>Devices \xB7 Edge \xB7 Infrastructure</small><strong>Hardware <em>(IoT)</em></strong><span>Connected products, industrial systems and enterprise hardware.</span></span>
            <b aria-hidden="true">\u2192</b>
          </button>
          <button class="desk-option software-option" type="button" (click)="selectTrack('software')">
            <span class="option-icon" aria-hidden="true"><svg viewBox="0 0 32 32"><rect x="5" y="6" width="22" height="16" rx="2"></rect><path d="m11 13-3 3 3 3M16 19l4-6M21 13l3 3-3 3M12 27h8"></path></svg></span>
            <span class="option-copy"><small>Platforms \xB7 Product \xB7 Cloud</small><strong>Software</strong><span>Web Application and App</span></span>
            <b aria-hidden="true">\u2192</b>
          </button>
        </div>
        <span class="picker-note">You can switch desks at any time.</span>
      </section>
    </div>
  }
</div>
`, styles: ['/* src/app/pages/blog.page.css */\n:host {\n  --ink: #111827;\n  --muted: #697386;\n  --line: #dfe3e8;\n  --paper: #f4f5f6;\n  --blue: #155eef;\n  --navy: #071a2f;\n  display: block;\n  min-height: 100vh;\n  font-family:\n    Arial,\n    Helvetica,\n    sans-serif;\n  color: var(--ink);\n  background: var(--paper);\n}\n* {\n  box-sizing: border-box;\n}\nbutton,\ninput {\n  font: inherit;\n}\nbutton,\na {\n  -webkit-tap-highlight-color: transparent;\n}\na {\n  color: inherit;\n  text-decoration: none;\n}\n.blog-page {\n  min-height: 100vh;\n  background: var(--paper);\n}\n.blog-page button {\n  border-radius: 0;\n  background-color: transparent !important;\n  box-shadow: none !important;\n  color: inherit !important;\n}\n.blog-page button:hover,\n.blog-page button:active {\n  background-color: transparent !important;\n  box-shadow: none !important;\n  color: inherit !important;\n}\n.chip-bar {\n  display: none;\n}\n.blog-menu-toolbar {\n  width: min(1240px, calc(100% - 48px));\n  margin: 0 auto;\n  padding-top: 20px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 18px;\n}\n.track-options-inline {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n.track-options-inline button {\n  border: 1px solid #cbd5e1;\n  border-radius: 999px;\n  background: #fff;\n  color: #344054;\n  cursor: pointer;\n  font: inherit;\n  font-size: 13px;\n  font-weight: 700;\n  padding: 9px 13px;\n}\n.track-options-inline button.active {\n  background: #075ec8;\n  border-color: #075ec8;\n  color: #fff;\n}\n.software-blog-content {\n  grid-column: 1 / -1;\n  margin-top: 52px;\n  padding-top: 36px;\n  border-top: 1px solid #dbe1e8;\n}\n.software-lead {\n  margin-bottom: 22px;\n}\n.current-desk {\n  min-width: 0;\n  display: flex;\n  align-items: baseline;\n  gap: 10px;\n}\n.current-desk > span {\n  color: #7b8490 !important;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .11em;\n  text-transform: uppercase;\n}\n.current-desk > strong {\n  overflow: hidden;\n  color: #172235;\n  font:\n    700 14px/1.2 Georgia,\n    "Times New Roman",\n    serif;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.blog-page .blog-menu-button,\n.blog-page .blog-menu-button:hover,\n.blog-page .blog-menu-button:active {\n  width: auto !important;\n  min-height: 40px;\n  flex: 0 0 auto;\n  padding: 0 16px !important;\n  border: 1px solid #071a2f !important;\n  border-radius: 3px;\n  background: #071a2f !important;\n  color: #fff !important;\n  display: inline-flex;\n  align-items: center;\n  gap: 9px;\n  font-size: 10px;\n  font-weight: 800;\n  letter-spacing: .06em;\n  text-transform: uppercase;\n}\n.blog-page .blog-menu-button:hover {\n  background: #12345a !important;\n}\n.blog-menu-button svg {\n  width: 16px;\n  height: 16px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.7;\n}\n.blog-menu-button span {\n  color: #fff !important;\n}\n.editorial-shell {\n  width: min(1240px, calc(100% - 48px));\n  margin: 0 auto;\n  padding: 18px 0 74px;\n  display: grid;\n  grid-template-columns: minmax(0, 2.15fr) minmax(280px, .85fr);\n  gap: 54px;\n}\n.content-column {\n  min-width: 0;\n}\n.lead-story {\n  padding-bottom: 48px;\n  border-bottom: 1px solid var(--line) !important;\n}\n.lead-image-wrap {\n  position: relative;\n  overflow: hidden;\n  aspect-ratio: 16 / 7.4;\n  background: #cbd4df;\n}\n.lead-image-wrap img {\n  width: 100%;\n  height: 100%;\n  display: block;\n  object-fit: cover;\n}\n.issue-stamp {\n  position: absolute;\n  right: 0;\n  bottom: 0;\n  padding: 8px 12px;\n  background: rgba(7, 26, 47, .92);\n  color: #fff !important;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.lead-copy {\n  padding-top: 25px;\n}\n.story-meta {\n  display: flex;\n  align-items: center;\n  gap: 9px;\n  color: #697386;\n  font-size: 10px;\n  font-weight: 800;\n  letter-spacing: .1em;\n  text-transform: uppercase;\n}\n.story-meta span:first-child {\n  color: var(--blue) !important;\n}\n.story-meta i {\n  width: 3px;\n  height: 3px;\n  border-radius: 50%;\n  background: #aab1ba;\n}\n.lead-copy h1 {\n  max-width: 780px;\n  margin: 12px 0 13px;\n  color: var(--ink);\n  font:\n    800 clamp(35px, 3.2vw, 52px)/1.03 Georgia,\n    "Times New Roman",\n    serif;\n  letter-spacing: -1.9px;\n}\n.lead-copy p {\n  max-width: 720px;\n  margin: 0 0 19px;\n  color: #596474 !important;\n  font-size: 15px;\n  line-height: 1.65;\n}\n.lead-copy > a {\n  color: var(--ink);\n  font-size: 12px;\n  font-weight: 800;\n  border-bottom: 1px solid #9da5af;\n  padding-bottom: 4px;\n}\n.lead-copy > a span {\n  color: var(--blue) !important;\n}\n.section-heading {\n  margin: 44px 0 22px;\n  display: flex;\n  align-items: flex-end;\n  justify-content: space-between;\n}\n.section-heading span {\n  color: var(--blue) !important;\n  font-size: 9px;\n  font-weight: 800;\n  letter-spacing: .13em;\n  text-transform: uppercase;\n}\n.section-heading h2 {\n  margin: 3px 0 0;\n  color: var(--ink);\n  font:\n    800 28px/1.1 Georgia,\n    "Times New Roman",\n    serif;\n}\n.section-heading button {\n  border: 0;\n  border-bottom: 1px solid #afb5bd !important;\n  padding: 0 0 3px;\n  background: transparent;\n  color: #626c79 !important;\n  font-size: 11px;\n  font-weight: 700;\n  cursor: pointer;\n}\n.article-grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 24px;\n}\n.article-card {\n  overflow: hidden;\n  border: 1px solid var(--line) !important;\n  background: #fff !important;\n}\n.article-card.wide-card {\n  grid-column: 1 / -1;\n  display: grid;\n  grid-template-columns: 45% 1fr;\n}\n.article-card > img {\n  width: 100%;\n  height: 185px;\n  display: block;\n  object-fit: cover;\n}\n.article-card.wide-card > img {\n  height: 100%;\n  min-height: 245px;\n}\n.article-copy {\n  padding: 20px;\n  display: flex;\n  flex-direction: column;\n}\n.article-labels {\n  display: flex;\n  gap: 7px;\n}\n.article-labels span {\n  padding: 4px 7px;\n  background: #edf3ff;\n  color: #275dbe !important;\n  font-size: 8px;\n  font-weight: 800;\n  letter-spacing: .06em;\n  text-transform: uppercase;\n}\n.article-labels span + span {\n  background: #f1f2f4;\n  color: #727b86 !important;\n}\n.article-copy h3 {\n  margin: 13px 0 9px;\n  color: var(--ink);\n  font:\n    800 21px/1.17 Georgia,\n    "Times New Roman",\n    serif;\n  letter-spacing: -.35px;\n}\n.article-copy p {\n  margin: 0 0 20px;\n  color: #667080 !important;\n  font-size: 12px;\n  line-height: 1.55;\n}\n.article-foot {\n  margin-top: auto;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.article-foot > span {\n  color: #8a929d !important;\n  font-size: 9px;\n  text-transform: uppercase;\n}\n.article-foot a {\n  color: #263345;\n  font-size: 10px;\n  font-weight: 800;\n}\n.article-foot a span {\n  color: var(--blue) !important;\n}\n.sidebar {\n  min-width: 0;\n}\n.side-section {\n  padding-top: 2px;\n}\n.side-heading {\n  padding-bottom: 13px;\n  border-bottom: 2px solid var(--ink);\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n.side-heading > span {\n  color: var(--ink) !important;\n  font:\n    800 16px Georgia,\n    "Times New Roman",\n    serif;\n}\n.side-heading a {\n  color: #777f8a;\n  font-size: 9px;\n  text-transform: uppercase;\n  letter-spacing: .08em;\n}\n.popular-row {\n  padding: 19px 0;\n  display: grid;\n  grid-template-columns: 35px 1fr;\n  gap: 12px;\n  border-bottom: 1px solid var(--line) !important;\n}\n.popular-row > b {\n  color: #bdc4cd;\n  font:\n    400 22px Georgia,\n    "Times New Roman",\n    serif;\n}\n.popular-row h3 {\n  margin: 0 0 7px;\n  color: var(--ink);\n  font:\n    700 15px/1.25 Georgia,\n    "Times New Roman",\n    serif;\n}\n.popular-row p {\n  margin: 0;\n  color: #87909b !important;\n  font-size: 8px;\n  font-weight: 700;\n  letter-spacing: .06em;\n  text-transform: uppercase;\n}\n.asset-panel {\n  margin-top: 35px;\n  padding: 27px !important;\n  background: var(--navy) !important;\n  color: #fff;\n}\n.panel-kicker,\n.editor-card > span,\n.newsletter > span {\n  color: #73a3ff !important;\n  font-size: 8px;\n  font-weight: 800;\n  letter-spacing: .12em;\n  text-transform: uppercase;\n}\n.asset-panel h2 {\n  margin: 8px 0 18px;\n  color: #fff;\n  font:\n    700 23px/1.15 Georgia,\n    "Times New Roman",\n    serif;\n}\n.asset-panel a {\n  padding: 13px 0;\n  border-top: 1px solid rgba(255, 255, 255, .17);\n  display: flex;\n  justify-content: space-between;\n  color: #dbe7f7;\n  font-size: 10px;\n}\n.asset-panel a span {\n  color: #dbe7f7 !important;\n}\n.asset-panel a b {\n  color: #76a5ff;\n}\n.editor-card {\n  margin-top: 28px;\n  min-height: 192px;\n  padding: 27px !important;\n  background:\n    linear-gradient(\n      145deg,\n      #dce6f3,\n      #f7f9fb) !important;\n}\n.editor-card h2 {\n  margin: 22px 0 24px;\n  color: #182334;\n  font:\n    700 21px/1.22 Georgia,\n    "Times New Roman",\n    serif;\n}\n.editor-card a {\n  color: #1e3f76;\n  font-size: 10px;\n  font-weight: 800;\n}\n.newsletter {\n  margin-top: 28px;\n  padding-top: 26px !important;\n  border-top: 2px solid var(--ink) !important;\n}\n.newsletter h2 {\n  margin: 7px 0;\n  color: var(--ink);\n  font:\n    700 20px/1.2 Georgia,\n    "Times New Roman",\n    serif;\n}\n.newsletter p {\n  margin: 0 0 15px;\n  color: #7b8490 !important;\n  font-size: 10px;\n}\n.newsletter label {\n  display: flex;\n}\n.newsletter input {\n  min-width: 0;\n  flex: 1;\n  height: 38px;\n  padding: 0 11px;\n  border: 1px solid #cfd4da !important;\n  border-radius: 0 !important;\n  background: #fff !important;\n  box-shadow: none !important;\n  color: #333;\n  font-size: 10px;\n}\n.newsletter button,\n.newsletter button:hover,\n.newsletter button:active {\n  width: 58px;\n  border: 0;\n  background: var(--ink) !important;\n  color: #fff !important;\n  font-size: 9px;\n  font-weight: 800;\n  text-transform: uppercase;\n}\n.picker-backdrop {\n  position: fixed;\n  z-index: 5000;\n  inset: 0;\n  padding: 24px;\n  display: grid;\n  place-items: center;\n  background: rgba(5, 14, 25, .73);\n  -webkit-backdrop-filter: blur(7px);\n  backdrop-filter: blur(7px);\n}\n.desk-picker {\n  width: min(760px, 100%);\n  padding: 32px 34px 27px !important;\n  border: 1px solid rgba(255, 255, 255, .6) !important;\n  background: #fff !important;\n  box-shadow: 0 28px 90px rgba(0, 0, 0, .34) !important;\n}\n.picker-topline {\n  margin-bottom: 28px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n.picker-topline span {\n  color: var(--blue) !important;\n  font-size: 15px;\n  font-weight: 800;\n  letter-spacing: -.5px;\n}\n.picker-topline b {\n  color: #89919c;\n  font-size: 8px;\n  letter-spacing: .13em;\n  text-transform: uppercase;\n}\n.desk-picker > h2 {\n  margin: 0;\n  color: var(--ink);\n  font:\n    800 34px/1.08 Georgia,\n    "Times New Roman",\n    serif;\n  letter-spacing: -.7px;\n}\n.desk-picker > p {\n  margin: 10px 0 26px;\n  color: #6a7481 !important;\n  font-size: 12px;\n}\n.desk-options {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 14px;\n}\n.desk-option,\n.desk-option:active {\n  min-height: 174px;\n  padding: 21px;\n  border: 1px solid #dce1e7 !important;\n  background: #f8f9fa !important;\n  display: grid;\n  grid-template-columns: 45px 1fr 18px;\n  gap: 13px;\n  align-items: start;\n  text-align: left;\n  cursor: pointer;\n  transition:\n    border-color .2s ease,\n    transform .2s ease,\n    box-shadow .2s ease;\n}\n.desk-option:hover {\n  border-color: var(--blue) !important;\n  background: #fff !important;\n  color: inherit !important;\n  transform: translateY(-2px);\n  box-shadow: 0 12px 30px rgba(23, 55, 94, .12) !important;\n}\n.option-icon {\n  width: 42px;\n  height: 42px;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  background: #e5edff;\n  color: #175acb !important;\n}\n.option-icon svg {\n  width: 24px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.5;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n.software-option .option-icon {\n  background: #e8f7f0;\n  color: #057a55 !important;\n}\n.option-copy {\n  display: flex;\n  flex-direction: column;\n}\n.option-copy small {\n  margin-bottom: 16px;\n  color: #808995;\n  font-size: 7px;\n  font-weight: 800;\n  letter-spacing: .08em;\n  text-transform: uppercase;\n}\n.option-copy strong {\n  color: var(--ink);\n  font:\n    800 22px/1.08 Georgia,\n    "Times New Roman",\n    serif;\n}\n.option-copy strong em {\n  color: var(--blue);\n  font-size: 14px;\n  font-style: normal;\n}\n.option-copy > span {\n  margin-top: 7px;\n  color: #6a7481 !important;\n  font-size: 10px;\n  line-height: 1.45;\n}\n.software-option .option-copy > span {\n  color: #087456 !important;\n  font-size: 11px;\n  font-weight: 800;\n}\n.desk-option > b {\n  color: var(--blue);\n  font-size: 17px;\n}\n.picker-note {\n  margin-top: 20px;\n  display: block;\n  text-align: center;\n  color: #9aa1aa !important;\n  font-size: 9px;\n}\n.sr-only {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  padding: 0;\n  margin: -1px;\n  overflow: hidden;\n  clip: rect(0, 0, 0, 0);\n  white-space: nowrap;\n  border: 0;\n}\n.blog-page article.article-card {\n  border: 1px solid var(--line) !important;\n  background: #fff !important;\n}\n.blog-page section.asset-panel {\n  background: var(--navy) !important;\n}\n.blog-page section.editor-card {\n  background:\n    linear-gradient(\n      145deg,\n      #dce6f3,\n      #f7f9fb) !important;\n}\n.blog-page section.desk-picker {\n  border: 1px solid rgba(255, 255, 255, .6) !important;\n  background: #fff !important;\n  box-shadow: 0 28px 90px rgba(0, 0, 0, .34) !important;\n}\n.blog-page img:hover {\n  transform: none;\n  box-shadow: none;\n  filter: none;\n}\n.blog-page button:focus-visible,\n.blog-page a:focus-visible,\n.blog-page input:focus-visible {\n  outline: 3px solid rgba(21, 94, 239, .3);\n  outline-offset: 2px;\n}\n@media (max-width: 900px) {\n  .editorial-shell {\n    gap: 30px;\n    grid-template-columns: minmax(0, 1.8fr) minmax(240px, .8fr);\n  }\n}\n@media (max-width: 720px) {\n  :host,\n  .blog-page {\n    width: 100%;\n    min-height: 100vh;\n  }\n  .chip-bar {\n    position: relative;\n    z-index: 10;\n    border-bottom: 1px solid #e5e7eb;\n    background: #fff;\n    display: block;\n  }\n  .chip-inner {\n    padding: 10px 16px;\n    display: flex;\n    gap: 8px;\n    overflow-x: auto;\n    scrollbar-width: none;\n  }\n  .chip-inner::-webkit-scrollbar {\n    display: none;\n  }\n  .chip-inner button {\n    width: auto !important;\n    flex: 0 0 auto;\n    padding: 7px 13px;\n    border: 1px solid #e1e5e9 !important;\n    border-radius: 18px;\n    background: #fff !important;\n    color: #697281 !important;\n    font-size: 10px;\n    font-weight: 700;\n  }\n  .chip-inner button.active,\n  .chip-inner button.active:hover {\n    border-color: #172235 !important;\n    background: #172235 !important;\n    color: #fff !important;\n  }\n  .blog-menu-toolbar {\n    width: 100%;\n    padding: 12px 16px 0;\n    display: grid;\n    grid-template-columns: minmax(0, 1fr) auto;\n    gap: 10px;\n  }\n  .current-desk {\n    display: grid;\n    gap: 1px;\n  }\n  .current-desk > span {\n    font-size: 7px;\n  }\n  .current-desk > strong {\n    max-width: 170px;\n    font-size: 12px;\n  }\n  .blog-page .blog-menu-button,\n  .blog-page .blog-menu-button:hover,\n  .blog-page .blog-menu-button:active {\n    width: auto !important;\n    min-height: 38px;\n    padding: 0 12px !important;\n    font-size: 8px;\n  }\n  .blog-menu-button svg {\n    width: 15px;\n    height: 15px;\n  }\n  .editorial-shell {\n    width: 100%;\n    margin: 0;\n    padding: 18px 16px 48px;\n    display: block;\n  }\n  .lead-story {\n    padding-bottom: 28px;\n  }\n  .lead-image-wrap {\n    aspect-ratio: 1.58;\n  }\n  .issue-stamp {\n    padding: 6px 8px;\n    font-size: 7px;\n  }\n  .lead-copy {\n    padding-top: 16px;\n  }\n  .story-meta {\n    font-size: 8px;\n  }\n  .lead-copy h1 {\n    margin: 9px 0 9px;\n    font-size: 27px;\n    line-height: 1.05;\n    letter-spacing: -.8px;\n  }\n  .lead-copy p {\n    margin-bottom: 13px;\n    font-size: 11px;\n    line-height: 1.55;\n  }\n  .lead-copy > a {\n    font-size: 10px;\n  }\n  .section-heading {\n    margin: 30px 0 16px;\n  }\n  .section-heading h2 {\n    font-size: 22px;\n  }\n  .section-heading button {\n    font-size: 9px;\n  }\n  .article-grid {\n    display: block;\n  }\n  .article-card,\n  .article-card.wide-card {\n    margin-bottom: 17px;\n    display: grid;\n    grid-template-columns: 118px minmax(0, 1fr);\n  }\n  .article-card > img,\n  .article-card.wide-card > img {\n    height: 100%;\n    min-height: 166px;\n  }\n  .article-copy {\n    min-width: 0;\n    padding: 13px 12px;\n  }\n  .article-labels {\n    gap: 4px;\n  }\n  .article-labels span {\n    padding: 3px 5px;\n    font-size: 6px;\n  }\n  .article-copy h3 {\n    margin: 9px 0 6px;\n    font-size: 16px;\n    line-height: 1.14;\n  }\n  .article-copy p {\n    margin: 0 0 10px;\n    display: -webkit-box;\n    overflow: hidden;\n    font-size: 9px;\n    line-height: 1.45;\n    -webkit-box-orient: vertical;\n    -webkit-line-clamp: 3;\n  }\n  .article-foot > span {\n    font-size: 7px;\n  }\n  .article-foot a {\n    font-size: 8px;\n  }\n  .sidebar {\n    display: none;\n  }\n  .picker-backdrop {\n    padding: 16px;\n    align-items: center;\n  }\n  .desk-picker {\n    max-height: calc(100vh - 32px);\n    overflow-y: auto;\n    padding: 23px 18px 20px !important;\n  }\n  .picker-topline {\n    margin-bottom: 18px;\n  }\n  .desk-picker > h2 {\n    font-size: 27px;\n  }\n  .desk-picker > p {\n    margin: 8px 0 18px;\n    font-size: 11px;\n    line-height: 1.45;\n  }\n  .desk-options {\n    grid-template-columns: 1fr;\n    gap: 10px;\n  }\n  .desk-option {\n    min-height: 128px;\n    padding: 16px;\n    grid-template-columns: 40px 1fr 14px;\n    gap: 10px;\n  }\n  .option-icon {\n    width: 38px;\n    height: 38px;\n  }\n  .option-copy small {\n    margin-bottom: 8px;\n  }\n  .option-copy strong {\n    font-size: 20px;\n  }\n  .option-copy > span {\n    margin-top: 5px;\n  }\n  .picker-note {\n    margin-top: 14px;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .desk-option {\n    transition: none;\n  }\n}\n:host,\n:host * {\n  color: #000 !important;\n}\n:host input::placeholder,\n:host textarea::placeholder {\n  color: #000 !important;\n  opacity: 1;\n}\n/*# sourceMappingURL=blog.page.css.map */\n'] }]
  }], null, null);
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(BlogPageComponent, { className: "BlogPageComponent", filePath: "src/app/pages/blog.page.ts", lineNumber: 136 });
})();
export {
  BlogPageComponent
};
//# debugId=9f17650f-814e-5860-a6c5-fb2283e12013
//# sourceMappingURL=chunk-JHHJOB6N.js.map
