import './polyfills.server.mjs';
import {
  APP_BOOTSTRAP_LISTENER,
  ApplicationRef,
  CSP_NONCE,
  Console,
  DOCUMENT,
  DestroyRef,
  EnvironmentInjector,
  Inject,
  Injectable,
  InjectionToken,
  Injector,
  NgModule,
  NgZone,
  Observable,
  PendingTasks,
  ResourceImpl,
  RuntimeError,
  Service,
  TracingService,
  TransferState,
  assertInInjectionContext,
  catchError,
  computed,
  concatMap,
  encapsulateResourceError,
  filter,
  finalize,
  formatRuntimeError,
  from,
  inject,
  linkedSignal,
  makeEnvironmentProviders,
  makeStateKey,
  map,
  of,
  performanceMarkFeature,
  runInInjectionContext,
  setClassMetadata,
  signal,
  switchMap,
  tap,
  throwError,
  truncateMiddle,
  untracked,
  ɵɵdefineInjectable,
  ɵɵdefineInjector,
  ɵɵdefineNgModule,
  ɵɵdefineService,
  ɵɵinject
} from "./chunk-N4XKZIJT.mjs";
import {
  Capacitor
} from "./chunk-2D63VZSU.mjs";
import {
  __spreadProps,
  __spreadValues
} from "./chunk-R4VSMBN2.mjs";

// node_modules/@angular/common/fesm2022/_xhr-chunk.mjs
/**
 * @license Angular v22.1.3
 * (c) 2010-2026 Google LLC. https://angular.dev/
 * License: MIT
 */
function parseCookieValue(cookieStr, name) {
  name = encodeURIComponent(name);
  for (const cookie of cookieStr.split(";")) {
    const eqIndex = cookie.indexOf("=");
    const [cookieName, cookieValue] = eqIndex == -1 ? [cookie, ""] : [cookie.slice(0, eqIndex), cookie.slice(eqIndex + 1)];
    if (cookieName.trim() !== name) {
      continue;
    }
    let value = cookieValue;
    try {
      value = decodeURIComponent(cookieValue);
    } catch {
    }
    if (value.length > 1 && value[0] === '"' && value[value.length - 1] === '"') {
      value = value.slice(1, -1);
    }
    return value;
  }
  return null;
}
var BrowserXhr = class _BrowserXhr {
  build() {
    return new XMLHttpRequest();
  }
  static \u0275fac = function BrowserXhr_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _BrowserXhr)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineService({
    token: _BrowserXhr,
    factory: _BrowserXhr.\u0275fac
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(BrowserXhr, [{
    type: Service
  }], null, null);
})();
var XhrFactory = class _XhrFactory {
  static \u0275fac = function XhrFactory_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _XhrFactory)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _XhrFactory,
    factory: function XhrFactory_Factory(__ngFactoryType__) {
      let __ngConditionalFactory__ = null;
      if (__ngFactoryType__) {
        __ngConditionalFactory__ = new (__ngFactoryType__ || _XhrFactory)();
      } else {
        __ngConditionalFactory__ = \u0275\u0275inject(BrowserXhr);
      }
      return __ngConditionalFactory__;
    },
    providedIn: "root"
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(XhrFactory, [{
    type: Injectable,
    args: [{
      providedIn: "root",
      useExisting: BrowserXhr
    }]
  }], null, null);
})();

// node_modules/@angular/common/fesm2022/_platform_location-chunk.mjs
/**
 * @license Angular v22.1.3
 * (c) 2010-2026 Google LLC. https://angular.dev/
 * License: MIT
 */
var _DOM = null;
function getDOM() {
  return _DOM;
}
function setRootDomAdapter(adapter) {
  _DOM ??= adapter;
}
var DomAdapter = class {
};
var PlatformLocation = class _PlatformLocation {
  historyGo(relativePosition) {
    throw new Error(ngDevMode ? "Not implemented" : "");
  }
  static \u0275fac = function PlatformLocation_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _PlatformLocation)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _PlatformLocation,
    factory: () => (() => inject(BrowserPlatformLocation))(),
    providedIn: "platform"
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(PlatformLocation, [{
    type: Injectable,
    args: [{
      providedIn: "platform",
      useFactory: () => inject(BrowserPlatformLocation)
    }]
  }], null, null);
})();
var LOCATION_INITIALIZED = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "Location Initialized" : "");
var BrowserPlatformLocation = class _BrowserPlatformLocation extends PlatformLocation {
  _location;
  _history;
  _doc = inject(DOCUMENT);
  constructor() {
    super();
    this._location = window.location;
    this._history = window.history;
  }
  getBaseHrefFromDOM() {
    return getDOM().getBaseHref(this._doc);
  }
  onPopState(fn) {
    const window2 = getDOM().getGlobalEventTarget(this._doc, "window");
    window2.addEventListener("popstate", fn, false);
    return () => window2.removeEventListener("popstate", fn);
  }
  onHashChange(fn) {
    const window2 = getDOM().getGlobalEventTarget(this._doc, "window");
    window2.addEventListener("hashchange", fn, false);
    return () => window2.removeEventListener("hashchange", fn);
  }
  get href() {
    return this._location.href;
  }
  get protocol() {
    return this._location.protocol;
  }
  get hostname() {
    return this._location.hostname;
  }
  get port() {
    return this._location.port;
  }
  get pathname() {
    return this._location.pathname;
  }
  get search() {
    return this._location.search;
  }
  get hash() {
    return this._location.hash;
  }
  set pathname(newPath) {
    this._location.pathname = newPath;
  }
  pushState(state, title, url) {
    this._history.pushState(state, title, url);
  }
  replaceState(state, title, url) {
    this._history.replaceState(state, title, url);
  }
  forward() {
    this._history.forward();
  }
  back() {
    this._history.back();
  }
  historyGo(relativePosition = 0) {
    this._history.go(relativePosition);
  }
  getState() {
    return this._history.state;
  }
  static \u0275fac = function BrowserPlatformLocation_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _BrowserPlatformLocation)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _BrowserPlatformLocation,
    factory: () => (() => new _BrowserPlatformLocation())(),
    providedIn: "platform"
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(BrowserPlatformLocation, [{
    type: Injectable,
    args: [{
      providedIn: "platform",
      useFactory: () => new BrowserPlatformLocation()
    }]
  }], () => [], null);
})();

// node_modules/@angular/common/fesm2022/_module-chunk.mjs
/**
 * @license Angular v22.1.3
 * (c) 2010-2026 Google LLC. https://angular.dev/
 * License: MIT
 */
var HttpHeaders = class _HttpHeaders {
  headers;
  normalizedNames = /* @__PURE__ */ new Map();
  lazyInit;
  lazyUpdate = null;
  constructor(headers) {
    if (!headers) {
      this.headers = /* @__PURE__ */ new Map();
    } else if (typeof headers === "string") {
      this.lazyInit = () => {
        this.headers = /* @__PURE__ */ new Map();
        headers.split("\n").forEach((line) => {
          const index = line.indexOf(":");
          if (index > 0) {
            const name = line.slice(0, index);
            const value = line.slice(index + 1).trim();
            this.addHeaderEntry(name, value);
          }
        });
      };
    } else if (typeof Headers !== "undefined" && headers instanceof Headers) {
      this.headers = /* @__PURE__ */ new Map();
      headers.forEach((value, name) => {
        this.addHeaderEntry(name, value);
      });
    } else {
      this.lazyInit = () => {
        if (typeof ngDevMode === "undefined" || ngDevMode) {
          assertValidHeaders(headers);
        }
        this.headers = /* @__PURE__ */ new Map();
        Object.entries(headers).forEach(([name, values]) => {
          this.setHeaderEntries(name, values);
        });
      };
    }
  }
  has(name) {
    this.init();
    return this.headers.has(name.toLowerCase());
  }
  get(name) {
    this.init();
    const values = this.headers.get(name.toLowerCase());
    return values && values.length > 0 ? values[0] : null;
  }
  keys() {
    this.init();
    return Array.from(this.normalizedNames.values());
  }
  getAll(name) {
    this.init();
    return this.headers.get(name.toLowerCase()) || null;
  }
  append(name, value) {
    return this.clone({
      name,
      value,
      op: "a"
    });
  }
  set(name, value) {
    return this.clone({
      name,
      value,
      op: "s"
    });
  }
  delete(name, value) {
    return this.clone({
      name,
      value,
      op: "d"
    });
  }
  maybeSetNormalizedName(name, lcName) {
    if (!this.normalizedNames.has(lcName)) {
      this.normalizedNames.set(lcName, name);
    }
  }
  init() {
    if (!!this.lazyInit) {
      if (this.lazyInit instanceof _HttpHeaders) {
        this.copyFrom(this.lazyInit);
      } else {
        this.lazyInit();
      }
      this.lazyInit = null;
      if (!!this.lazyUpdate) {
        this.lazyUpdate.forEach((update) => this.applyUpdate(update));
        this.lazyUpdate = null;
      }
    }
  }
  copyFrom(other) {
    other.init();
    for (const [key, values] of other.headers.entries()) {
      this.headers.set(key, values);
      this.normalizedNames.set(key, other.normalizedNames.get(key));
    }
  }
  clone(update) {
    const clone = new _HttpHeaders();
    clone.lazyInit = !!this.lazyInit && this.lazyInit instanceof _HttpHeaders ? this.lazyInit : this;
    clone.lazyUpdate = (this.lazyUpdate || []).concat([update]);
    return clone;
  }
  applyUpdate(update) {
    const key = update.name.toLowerCase();
    switch (update.op) {
      case "a":
      case "s":
        let value = update.value;
        if (typeof value === "string") {
          value = [value];
        }
        if (value.length === 0) {
          return;
        }
        this.maybeSetNormalizedName(update.name, key);
        const base = update.op === "a" ? (this.headers.get(key) || []).slice() : [];
        base.push(...value);
        this.headers.set(key, base);
        break;
      case "d":
        const toDelete = update.value;
        if (toDelete === void 0) {
          this.headers.delete(key);
          this.normalizedNames.delete(key);
        } else {
          const valuesToDelete = Array.isArray(toDelete) ? toDelete : [toDelete];
          let existing = this.headers.get(key);
          if (!existing) {
            return;
          }
          existing = existing.filter((value2) => valuesToDelete.indexOf(value2) === -1);
          if (existing.length === 0) {
            this.headers.delete(key);
            this.normalizedNames.delete(key);
          } else {
            this.headers.set(key, existing);
          }
        }
        break;
    }
  }
  addHeaderEntry(name, value) {
    const key = name.toLowerCase();
    this.maybeSetNormalizedName(name, key);
    if (this.headers.has(key)) {
      this.headers.get(key).push(value);
    } else {
      this.headers.set(key, [value]);
    }
  }
  setHeaderEntries(name, values) {
    const headerValues = (Array.isArray(values) ? values : [values]).map((value) => value.toString());
    const key = name.toLowerCase();
    this.headers.set(key, headerValues);
    this.maybeSetNormalizedName(name, key);
  }
  forEach(fn) {
    this.init();
    Array.from(this.normalizedNames.keys()).forEach((key) => fn(this.normalizedNames.get(key), this.headers.get(key)));
  }
};
function assertValidHeaders(headers) {
  for (const [key, value] of Object.entries(headers)) {
    if (!(typeof value === "string" || typeof value === "number") && !Array.isArray(value)) {
      throw new Error(`Unexpected value of the \`${key}\` header provided. Expecting either a string, a number or an array, but got: \`${value}\`.`);
    }
  }
}
var HttpContext = class {
  map = /* @__PURE__ */ new Map();
  set(token, value) {
    this.map.set(token, value);
    return this;
  }
  get(token) {
    if (!this.map.has(token)) {
      this.map.set(token, token.defaultValue());
    }
    return this.map.get(token);
  }
  delete(token) {
    this.map.delete(token);
    return this;
  }
  has(token) {
    return this.map.has(token);
  }
  keys() {
    return this.map.keys();
  }
};
var HttpUrlEncodingCodec = class {
  encodeKey(key) {
    return standardEncoding(key);
  }
  encodeValue(value) {
    return standardEncoding(value);
  }
  decodeKey(key) {
    return decodeURIComponent(key);
  }
  decodeValue(value) {
    return decodeURIComponent(value);
  }
};
function paramParser(rawParams, codec) {
  const map2 = /* @__PURE__ */ new Map();
  if (rawParams.length > 0) {
    const params = rawParams.replace(/^\?/, "").split("&");
    params.forEach((param) => {
      const eqIdx = param.indexOf("=");
      const [key, val] = eqIdx == -1 ? [codec.decodeKey(param), ""] : [codec.decodeKey(param.slice(0, eqIdx)), codec.decodeValue(param.slice(eqIdx + 1))];
      const list = map2.get(key) || [];
      list.push(val);
      map2.set(key, list);
    });
  }
  return map2;
}
var STANDARD_ENCODING_REGEX = /%(\d[a-f0-9])/gi;
var STANDARD_ENCODING_REPLACEMENTS = {
  "40": "@",
  "3A": ":",
  "24": "$",
  "2C": ",",
  "3B": ";",
  "3D": "=",
  "3F": "?",
  "2F": "/"
};
function standardEncoding(v) {
  return encodeURIComponent(v).replace(STANDARD_ENCODING_REGEX, (s, t) => STANDARD_ENCODING_REPLACEMENTS[t] ?? s);
}
function valueToString(value) {
  return `${value}`;
}
var HttpParams = class _HttpParams {
  map;
  encoder;
  updates = null;
  cloneFrom = null;
  constructor(options = {}) {
    this.encoder = options.encoder || new HttpUrlEncodingCodec();
    if (options.fromString) {
      if (options.fromObject) {
        throw new RuntimeError(2805, ngDevMode && "Cannot specify both fromString and fromObject.");
      }
      this.map = paramParser(options.fromString, this.encoder);
    } else if (!!options.fromObject) {
      this.map = /* @__PURE__ */ new Map();
      Object.keys(options.fromObject).forEach((key) => {
        const value = options.fromObject[key];
        const values = Array.isArray(value) ? value.map(valueToString) : [valueToString(value)];
        this.map.set(key, values);
      });
    } else {
      this.map = null;
    }
  }
  has(param) {
    this.init();
    return this.map.has(param);
  }
  get(param) {
    this.init();
    const res = this.map.get(param);
    return !!res ? res[0] : null;
  }
  getAll(param) {
    this.init();
    return this.map.get(param) || null;
  }
  keys() {
    this.init();
    return Array.from(this.map.keys());
  }
  append(param, value) {
    return this.clone({
      param,
      value,
      op: "a"
    });
  }
  appendAll(params) {
    const updates = [];
    Object.keys(params).forEach((param) => {
      const value = params[param];
      if (Array.isArray(value)) {
        value.forEach((_value) => {
          updates.push({
            param,
            value: _value,
            op: "a"
          });
        });
      } else {
        updates.push({
          param,
          value,
          op: "a"
        });
      }
    });
    return this.clone(updates);
  }
  set(param, value) {
    return this.clone({
      param,
      value,
      op: "s"
    });
  }
  delete(param, value) {
    return this.clone({
      param,
      value,
      op: "d"
    });
  }
  toString() {
    this.init();
    return this.keys().map((key) => {
      const eKey = this.encoder.encodeKey(key);
      return this.map.get(key).map((value) => eKey + "=" + this.encoder.encodeValue(value)).join("&");
    }).filter((param) => param !== "").join("&");
  }
  clone(update) {
    const clone = new _HttpParams({
      encoder: this.encoder
    });
    clone.cloneFrom = this.cloneFrom || this;
    clone.updates = (this.updates || []).concat(update);
    return clone;
  }
  init() {
    if (this.map === null) {
      this.map = /* @__PURE__ */ new Map();
    }
    if (this.cloneFrom !== null) {
      this.cloneFrom.init();
      for (const [key, values] of this.cloneFrom.map.entries()) {
        this.map.set(key, values);
      }
      this.updates.forEach((update) => {
        switch (update.op) {
          case "a":
          case "s":
            const base = update.op === "a" ? (this.map.get(update.param) || []).slice() : [];
            base.push(valueToString(update.value));
            this.map.set(update.param, base);
            break;
          case "d":
            if (update.value !== void 0) {
              const base2 = (this.map.get(update.param) || []).slice();
              const idx = base2.indexOf(valueToString(update.value));
              if (idx !== -1) {
                base2.splice(idx, 1);
              }
              if (base2.length > 0) {
                this.map.set(update.param, base2);
              } else {
                this.map.delete(update.param);
              }
            } else {
              this.map.delete(update.param);
              break;
            }
        }
      });
      this.cloneFrom = this.updates = null;
    }
  }
};
function mightHaveBody(method) {
  switch (method) {
    case "DELETE":
    case "GET":
    case "HEAD":
    case "OPTIONS":
    case "JSONP":
      return false;
    default:
      return true;
  }
}
function isArrayBuffer(value) {
  return typeof ArrayBuffer !== "undefined" && value instanceof ArrayBuffer;
}
function isBlob(value) {
  return typeof Blob !== "undefined" && value instanceof Blob;
}
function isFormData(value) {
  return typeof FormData !== "undefined" && value instanceof FormData;
}
function isUrlSearchParams(value) {
  return typeof URLSearchParams !== "undefined" && value instanceof URLSearchParams;
}
var CONTENT_TYPE_HEADER = "Content-Type";
var ACCEPT_HEADER = "Accept";
var TEXT_CONTENT_TYPE = "text/plain";
var JSON_CONTENT_TYPE = "application/json";
var ACCEPT_HEADER_VALUE = `${JSON_CONTENT_TYPE}, ${TEXT_CONTENT_TYPE}, */*`;
var HttpRequest = class _HttpRequest {
  url;
  body = null;
  headers;
  context;
  reportProgress = false;
  reportUploadProgress = false;
  reportDownloadProgress = false;
  withCredentials = false;
  credentials;
  keepalive = false;
  cache;
  priority;
  mode;
  redirect;
  referrer;
  integrity;
  referrerPolicy;
  responseType = "json";
  method;
  params;
  urlWithParams;
  transferCache;
  timeout;
  constructor(method, url, third, fourth) {
    this.url = url;
    this.method = method.toUpperCase();
    let options;
    if (mightHaveBody(this.method) || !!fourth) {
      this.body = third !== void 0 ? third : null;
      options = fourth;
    } else {
      options = third;
    }
    if (options) {
      this.reportProgress = !!options.reportProgress;
      this.reportUploadProgress = !!options.reportUploadProgress;
      this.reportDownloadProgress = !!options.reportDownloadProgress;
      this.withCredentials = !!options.withCredentials;
      this.keepalive = !!options.keepalive;
      if (!!options.responseType) {
        this.responseType = options.responseType;
      }
      if (options.headers) {
        this.headers = options.headers;
      }
      if (options.context) {
        this.context = options.context;
      }
      if (options.params) {
        this.params = options.params;
      }
      if (options.priority) {
        this.priority = options.priority;
      }
      if (options.cache) {
        this.cache = options.cache;
      }
      if (options.credentials) {
        this.credentials = options.credentials;
      }
      if (typeof options.timeout === "number") {
        if (options.timeout < 1 || !Number.isInteger(options.timeout)) {
          throw new RuntimeError(2822, ngDevMode ? "`timeout` must be a positive integer value" : "");
        }
        this.timeout = options.timeout;
      }
      if (options.mode) {
        this.mode = options.mode;
      }
      if (options.redirect) {
        this.redirect = options.redirect;
      }
      if (options.integrity) {
        this.integrity = options.integrity;
      }
      if (options.referrer !== void 0) {
        this.referrer = options.referrer;
      }
      if (options.referrerPolicy) {
        this.referrerPolicy = options.referrerPolicy;
      }
      this.transferCache = options.transferCache;
    }
    this.headers ??= new HttpHeaders();
    this.context ??= new HttpContext();
    if (!this.params) {
      this.params = new HttpParams();
      this.urlWithParams = url;
    } else {
      const params = this.params.toString();
      if (params.length === 0) {
        this.urlWithParams = url;
      } else {
        let urlWithoutFragment = url;
        let fragment = "";
        const hashIdx = url.indexOf("#");
        if (hashIdx !== -1) {
          fragment = url.substring(hashIdx);
          urlWithoutFragment = url.substring(0, hashIdx);
        }
        const qIdx = urlWithoutFragment.indexOf("?");
        const sep = qIdx === -1 ? "?" : qIdx < urlWithoutFragment.length - 1 ? "&" : "";
        this.urlWithParams = urlWithoutFragment + sep + params + fragment;
      }
    }
  }
  serializeBody() {
    if (this.body === null) {
      return null;
    }
    if (typeof this.body === "string" || isArrayBuffer(this.body) || isBlob(this.body) || isFormData(this.body) || isUrlSearchParams(this.body)) {
      return this.body;
    }
    if (this.body instanceof HttpParams) {
      return this.body.toString();
    }
    if (typeof this.body === "object" || typeof this.body === "boolean" || Array.isArray(this.body)) {
      return JSON.stringify(this.body);
    }
    return this.body.toString();
  }
  detectContentTypeHeader() {
    if (this.body === null) {
      return null;
    }
    if (isFormData(this.body)) {
      return null;
    }
    if (isBlob(this.body)) {
      return this.body.type || null;
    }
    if (isArrayBuffer(this.body)) {
      return null;
    }
    if (typeof this.body === "string") {
      return TEXT_CONTENT_TYPE;
    }
    if (this.body instanceof HttpParams) {
      return "application/x-www-form-urlencoded;charset=UTF-8";
    }
    if (typeof this.body === "object" || typeof this.body === "number" || typeof this.body === "boolean") {
      return JSON_CONTENT_TYPE;
    }
    return null;
  }
  clone(update = {}) {
    const method = update.method || this.method;
    const url = update.url || this.url;
    const responseType = update.responseType || this.responseType;
    const keepalive = update.keepalive ?? this.keepalive;
    const priority = update.priority || this.priority;
    const cache = update.cache || this.cache;
    const mode = update.mode || this.mode;
    const redirect = update.redirect || this.redirect;
    const credentials = update.credentials || this.credentials;
    const referrer = update.referrer ?? this.referrer;
    const integrity = update.integrity || this.integrity;
    const referrerPolicy = update.referrerPolicy || this.referrerPolicy;
    const transferCache = update.transferCache ?? this.transferCache;
    const timeout = update.timeout ?? this.timeout;
    const body = update.body !== void 0 ? update.body : this.body;
    const withCredentials = update.withCredentials ?? this.withCredentials;
    const reportProgress = update.reportProgress ?? this.reportProgress;
    const reportUploadProgress = update.reportUploadProgress ?? this.reportUploadProgress;
    const reportDownloadProgress = update.reportDownloadProgress ?? this.reportDownloadProgress;
    let headers = update.headers || this.headers;
    let params = update.params || this.params;
    const context = update.context ?? this.context;
    if (update.setHeaders !== void 0) {
      headers = Object.keys(update.setHeaders).reduce((headers2, name) => headers2.set(name, update.setHeaders[name]), headers);
    }
    if (update.setParams) {
      params = Object.keys(update.setParams).reduce((params2, param) => params2.set(param, update.setParams[param]), params);
    }
    return new _HttpRequest(method, url, body, {
      params,
      headers,
      context,
      reportProgress,
      reportUploadProgress,
      reportDownloadProgress,
      responseType,
      withCredentials,
      transferCache,
      keepalive,
      cache,
      priority,
      timeout,
      mode,
      redirect,
      credentials,
      referrer,
      integrity,
      referrerPolicy
    });
  }
};
var HttpEventType;
(function(HttpEventType2) {
  HttpEventType2[HttpEventType2["Sent"] = 0] = "Sent";
  HttpEventType2[HttpEventType2["UploadProgress"] = 1] = "UploadProgress";
  HttpEventType2[HttpEventType2["ResponseHeader"] = 2] = "ResponseHeader";
  HttpEventType2[HttpEventType2["DownloadProgress"] = 3] = "DownloadProgress";
  HttpEventType2[HttpEventType2["Response"] = 4] = "Response";
  HttpEventType2[HttpEventType2["User"] = 5] = "User";
})(HttpEventType || (HttpEventType = {}));
var HttpResponseBase = class {
  headers;
  status;
  statusText;
  url;
  ok;
  type;
  redirected;
  responseType;
  constructor(init, defaultStatus = 200, defaultStatusText = "OK") {
    this.headers = init.headers || new HttpHeaders();
    this.status = init.status !== void 0 ? init.status : defaultStatus;
    this.statusText = init.statusText || defaultStatusText;
    this.url = init.url || null;
    this.redirected = init.redirected;
    this.responseType = init.responseType;
    this.ok = this.status >= 200 && this.status < 300;
  }
};
var HttpHeaderResponse = class _HttpHeaderResponse extends HttpResponseBase {
  constructor(init = {}) {
    super(init);
  }
  type = HttpEventType.ResponseHeader;
  clone(update = {}) {
    return new _HttpHeaderResponse({
      headers: update.headers || this.headers,
      status: update.status !== void 0 ? update.status : this.status,
      statusText: update.statusText || this.statusText,
      url: update.url || this.url || void 0
    });
  }
};
var HttpResponse = class _HttpResponse extends HttpResponseBase {
  body;
  constructor(init = {}) {
    super(init);
    this.body = init.body !== void 0 ? init.body : null;
  }
  type = HttpEventType.Response;
  clone(update = {}) {
    return new _HttpResponse({
      body: update.body !== void 0 ? update.body : this.body,
      headers: update.headers || this.headers,
      status: update.status !== void 0 ? update.status : this.status,
      statusText: update.statusText || this.statusText,
      url: update.url || this.url || void 0,
      redirected: update.redirected ?? this.redirected,
      responseType: update.responseType ?? this.responseType
    });
  }
};
var HttpErrorResponse = class extends HttpResponseBase {
  name = "HttpErrorResponse";
  message;
  error;
  ok = false;
  constructor(init) {
    super(init, 0, "Unknown Error");
    if (this.status >= 200 && this.status < 300) {
      this.message = `Http failure during parsing for ${init.url || "(unknown url)"}`;
    } else {
      this.message = `Http failure response for ${init.url || "(unknown url)"}: ${init.status} ${init.statusText}`;
    }
    this.error = init.error || null;
  }
};
var HTTP_STATUS_CODE_OK = 200;
var HTTP_STATUS_CODE_NO_CONTENT = 204;
var HttpStatusCode;
(function(HttpStatusCode2) {
  HttpStatusCode2[HttpStatusCode2["Continue"] = 100] = "Continue";
  HttpStatusCode2[HttpStatusCode2["SwitchingProtocols"] = 101] = "SwitchingProtocols";
  HttpStatusCode2[HttpStatusCode2["Processing"] = 102] = "Processing";
  HttpStatusCode2[HttpStatusCode2["EarlyHints"] = 103] = "EarlyHints";
  HttpStatusCode2[HttpStatusCode2["Ok"] = 200] = "Ok";
  HttpStatusCode2[HttpStatusCode2["Created"] = 201] = "Created";
  HttpStatusCode2[HttpStatusCode2["Accepted"] = 202] = "Accepted";
  HttpStatusCode2[HttpStatusCode2["NonAuthoritativeInformation"] = 203] = "NonAuthoritativeInformation";
  HttpStatusCode2[HttpStatusCode2["NoContent"] = 204] = "NoContent";
  HttpStatusCode2[HttpStatusCode2["ResetContent"] = 205] = "ResetContent";
  HttpStatusCode2[HttpStatusCode2["PartialContent"] = 206] = "PartialContent";
  HttpStatusCode2[HttpStatusCode2["MultiStatus"] = 207] = "MultiStatus";
  HttpStatusCode2[HttpStatusCode2["AlreadyReported"] = 208] = "AlreadyReported";
  HttpStatusCode2[HttpStatusCode2["ImUsed"] = 226] = "ImUsed";
  HttpStatusCode2[HttpStatusCode2["MultipleChoices"] = 300] = "MultipleChoices";
  HttpStatusCode2[HttpStatusCode2["MovedPermanently"] = 301] = "MovedPermanently";
  HttpStatusCode2[HttpStatusCode2["Found"] = 302] = "Found";
  HttpStatusCode2[HttpStatusCode2["SeeOther"] = 303] = "SeeOther";
  HttpStatusCode2[HttpStatusCode2["NotModified"] = 304] = "NotModified";
  HttpStatusCode2[HttpStatusCode2["UseProxy"] = 305] = "UseProxy";
  HttpStatusCode2[HttpStatusCode2["Unused"] = 306] = "Unused";
  HttpStatusCode2[HttpStatusCode2["TemporaryRedirect"] = 307] = "TemporaryRedirect";
  HttpStatusCode2[HttpStatusCode2["PermanentRedirect"] = 308] = "PermanentRedirect";
  HttpStatusCode2[HttpStatusCode2["BadRequest"] = 400] = "BadRequest";
  HttpStatusCode2[HttpStatusCode2["Unauthorized"] = 401] = "Unauthorized";
  HttpStatusCode2[HttpStatusCode2["PaymentRequired"] = 402] = "PaymentRequired";
  HttpStatusCode2[HttpStatusCode2["Forbidden"] = 403] = "Forbidden";
  HttpStatusCode2[HttpStatusCode2["NotFound"] = 404] = "NotFound";
  HttpStatusCode2[HttpStatusCode2["MethodNotAllowed"] = 405] = "MethodNotAllowed";
  HttpStatusCode2[HttpStatusCode2["NotAcceptable"] = 406] = "NotAcceptable";
  HttpStatusCode2[HttpStatusCode2["ProxyAuthenticationRequired"] = 407] = "ProxyAuthenticationRequired";
  HttpStatusCode2[HttpStatusCode2["RequestTimeout"] = 408] = "RequestTimeout";
  HttpStatusCode2[HttpStatusCode2["Conflict"] = 409] = "Conflict";
  HttpStatusCode2[HttpStatusCode2["Gone"] = 410] = "Gone";
  HttpStatusCode2[HttpStatusCode2["LengthRequired"] = 411] = "LengthRequired";
  HttpStatusCode2[HttpStatusCode2["PreconditionFailed"] = 412] = "PreconditionFailed";
  HttpStatusCode2[HttpStatusCode2["PayloadTooLarge"] = 413] = "PayloadTooLarge";
  HttpStatusCode2[HttpStatusCode2["UriTooLong"] = 414] = "UriTooLong";
  HttpStatusCode2[HttpStatusCode2["UnsupportedMediaType"] = 415] = "UnsupportedMediaType";
  HttpStatusCode2[HttpStatusCode2["RangeNotSatisfiable"] = 416] = "RangeNotSatisfiable";
  HttpStatusCode2[HttpStatusCode2["ExpectationFailed"] = 417] = "ExpectationFailed";
  HttpStatusCode2[HttpStatusCode2["ImATeapot"] = 418] = "ImATeapot";
  HttpStatusCode2[HttpStatusCode2["MisdirectedRequest"] = 421] = "MisdirectedRequest";
  HttpStatusCode2[HttpStatusCode2["UnprocessableEntity"] = 422] = "UnprocessableEntity";
  HttpStatusCode2[HttpStatusCode2["Locked"] = 423] = "Locked";
  HttpStatusCode2[HttpStatusCode2["FailedDependency"] = 424] = "FailedDependency";
  HttpStatusCode2[HttpStatusCode2["TooEarly"] = 425] = "TooEarly";
  HttpStatusCode2[HttpStatusCode2["UpgradeRequired"] = 426] = "UpgradeRequired";
  HttpStatusCode2[HttpStatusCode2["PreconditionRequired"] = 428] = "PreconditionRequired";
  HttpStatusCode2[HttpStatusCode2["TooManyRequests"] = 429] = "TooManyRequests";
  HttpStatusCode2[HttpStatusCode2["RequestHeaderFieldsTooLarge"] = 431] = "RequestHeaderFieldsTooLarge";
  HttpStatusCode2[HttpStatusCode2["UnavailableForLegalReasons"] = 451] = "UnavailableForLegalReasons";
  HttpStatusCode2[HttpStatusCode2["InternalServerError"] = 500] = "InternalServerError";
  HttpStatusCode2[HttpStatusCode2["NotImplemented"] = 501] = "NotImplemented";
  HttpStatusCode2[HttpStatusCode2["BadGateway"] = 502] = "BadGateway";
  HttpStatusCode2[HttpStatusCode2["ServiceUnavailable"] = 503] = "ServiceUnavailable";
  HttpStatusCode2[HttpStatusCode2["GatewayTimeout"] = 504] = "GatewayTimeout";
  HttpStatusCode2[HttpStatusCode2["HttpVersionNotSupported"] = 505] = "HttpVersionNotSupported";
  HttpStatusCode2[HttpStatusCode2["VariantAlsoNegotiates"] = 506] = "VariantAlsoNegotiates";
  HttpStatusCode2[HttpStatusCode2["InsufficientStorage"] = 507] = "InsufficientStorage";
  HttpStatusCode2[HttpStatusCode2["LoopDetected"] = 508] = "LoopDetected";
  HttpStatusCode2[HttpStatusCode2["NotExtended"] = 510] = "NotExtended";
  HttpStatusCode2[HttpStatusCode2["NetworkAuthenticationRequired"] = 511] = "NetworkAuthenticationRequired";
})(HttpStatusCode || (HttpStatusCode = {}));
var XSSI_PREFIX$1 = /^\)\]\}',?\n/;
var DEFAULT_SSR_MAX_RESPONSE_BODY_SIZE = 1024 * 1024;
var HTTP_FETCH_MAX_RESPONSE_SIZE = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "HTTP_FETCH_MAX_RESPONSE_SIZE" : "", {
  factory: () => true ? DEFAULT_SSR_MAX_RESPONSE_BODY_SIZE : null
});
var FetchBackend = class _FetchBackend {
  fetchImpl = inject(FetchFactory, {
    optional: true
  })?.fetch ?? ((...args) => globalThis.fetch(...args));
  ngZone = inject(NgZone);
  destroyRef = inject(DestroyRef);
  maxResponseSize = inject(HTTP_FETCH_MAX_RESPONSE_SIZE);
  handle(request) {
    return new Observable((observer) => {
      const aborter = new AbortController();
      let done = false;
      const wrappedObserver = {
        next: (val) => {
          if (val.type === HttpEventType.Response) {
            done = true;
          }
          observer.next(val);
        },
        error: (err) => {
          done = true;
          observer.error(err);
        },
        complete: () => {
          done = true;
          observer.complete();
        }
      };
      this.doRequest(request, aborter.signal, wrappedObserver).then(noop, (error) => wrappedObserver.error(new HttpErrorResponse({
        error
      })));
      let timeoutId;
      if (request.timeout) {
        timeoutId = this.ngZone.runOutsideAngular(() => setTimeout(() => {
          if (!aborter.signal.aborted) {
            aborter.abort(new DOMException("signal timed out", "TimeoutError"));
          }
        }, request.timeout));
      }
      return () => {
        if (timeoutId !== void 0) {
          clearTimeout(timeoutId);
        }
        if (!done && !aborter.signal.aborted) {
          aborter.abort();
        }
      };
    });
  }
  async doRequest(request, signal2, observer) {
    const init = this.createRequestInit(request);
    let response;
    try {
      const fetchPromise = this.ngZone.runOutsideAngular(() => this.fetchImpl(request.urlWithParams, __spreadValues({
        signal: signal2
      }, init)));
      silenceSuperfluousUnhandledPromiseRejection(fetchPromise);
      observer.next({
        type: HttpEventType.Sent
      });
      response = await fetchPromise;
    } catch (error) {
      observer.error(new HttpErrorResponse({
        error,
        status: error.status ?? 0,
        statusText: error.statusText,
        url: request.urlWithParams,
        headers: error.headers
      }));
      return;
    }
    const headers = new HttpHeaders(response.headers);
    const statusText = response.statusText;
    const url = response.url || request.urlWithParams;
    let status = response.status;
    let body = null;
    const reportDownloadProgress = request.reportProgress || request.reportDownloadProgress;
    if (reportDownloadProgress) {
      observer.next(new HttpHeaderResponse({
        headers,
        status,
        statusText,
        url
      }));
    }
    if (response.body) {
      const contentType = response.headers.get(CONTENT_TYPE_HEADER) ?? "";
      const contentLength = response.headers.get("content-length");
      const contentLengthValue = contentLength !== null ? Number(contentLength) : NaN;
      if (this.maxResponseSize !== null && Number.isFinite(contentLengthValue) && contentLengthValue > this.maxResponseSize) {
        await response.body.cancel();
        throwBodyTooLargeError(this.maxResponseSize);
      }
      const chunks = [];
      const reader = response.body.getReader();
      let receivedLength = 0;
      let decoder;
      let partialText;
      const reqZone = typeof Zone !== "undefined" && Zone.current;
      let canceled = false;
      await this.ngZone.runOutsideAngular(async () => {
        while (true) {
          if (this.destroyRef.destroyed) {
            await reader.cancel();
            canceled = true;
            break;
          }
          const {
            done,
            value
          } = await reader.read();
          if (done) {
            break;
          }
          chunks.push(value);
          receivedLength += value.length;
          if (this.maxResponseSize !== null && receivedLength > this.maxResponseSize) {
            await reader.cancel();
            throwBodyTooLargeError(this.maxResponseSize);
          }
          if (reportDownloadProgress) {
            partialText = request.responseType === "text" ? (partialText ?? "") + (decoder ??= getTextDecoder(contentType)).decode(value, {
              stream: true
            }) : void 0;
            const reportProgress = () => observer.next({
              type: HttpEventType.DownloadProgress,
              total: Number.isFinite(contentLengthValue) ? contentLengthValue : void 0,
              loaded: receivedLength,
              partialText
            });
            reqZone ? reqZone.run(reportProgress) : reportProgress();
          }
        }
      });
      if (canceled) {
        observer.complete();
        return;
      }
      const chunksAll = this.concatChunks(chunks, receivedLength);
      try {
        body = this.parseBody(request, chunksAll, contentType, status);
      } catch (error) {
        observer.error(new HttpErrorResponse({
          error,
          headers: new HttpHeaders(response.headers),
          status: response.status,
          statusText: response.statusText,
          url: response.url || request.urlWithParams
        }));
        return;
      }
    }
    if (status === 0) {
      status = body ? HTTP_STATUS_CODE_OK : 0;
    }
    const ok = status >= 200 && status < 300;
    const redirected = response.redirected;
    const responseType = response.type;
    if (ok) {
      observer.next(new HttpResponse({
        body,
        headers,
        status,
        statusText,
        url,
        redirected,
        responseType
      }));
      observer.complete();
    } else {
      observer.error(new HttpErrorResponse({
        error: body,
        headers,
        status,
        statusText,
        url,
        redirected,
        responseType
      }));
    }
  }
  parseBody(request, binContent, contentType, status) {
    switch (request.responseType) {
      case "json":
        const text = new TextDecoder().decode(binContent).replace(XSSI_PREFIX$1, "");
        if (text === "") {
          return null;
        }
        try {
          return JSON.parse(text);
        } catch (e) {
          if (status < 200 || status >= 300) {
            return text;
          }
          throw e;
        }
      case "text":
        return getTextDecoder(contentType).decode(binContent);
      case "blob":
        return new Blob([binContent], {
          type: contentType
        });
      case "arraybuffer":
        return binContent.buffer;
    }
  }
  createRequestInit(req) {
    if (req.reportUploadProgress) {
      throw new RuntimeError(2824, ngDevMode && "The FetchBackend does not support upload progress reporting. Please use `withXhr()` on your `provideHttpClient()` configuration if you want to report upload progress.");
    }
    const headers = {};
    let credentials;
    credentials = req.credentials;
    if (req.withCredentials) {
      (typeof ngDevMode === "undefined" || ngDevMode) && warningOptionsMessage(req);
      credentials = "include";
    }
    req.headers.forEach((name, values) => headers[name] = values.join(","));
    if (!req.headers.has(ACCEPT_HEADER)) {
      headers[ACCEPT_HEADER] = ACCEPT_HEADER_VALUE;
    }
    if (!req.headers.has(CONTENT_TYPE_HEADER)) {
      const detectedType = req.detectContentTypeHeader();
      if (detectedType !== null) {
        headers[CONTENT_TYPE_HEADER] = detectedType;
      }
    }
    return {
      body: req.serializeBody(),
      method: req.method,
      headers,
      credentials,
      keepalive: req.keepalive,
      cache: req.cache,
      priority: req.priority,
      mode: req.mode,
      redirect: req.redirect,
      referrer: req.referrer,
      integrity: req.integrity,
      referrerPolicy: req.referrerPolicy
    };
  }
  concatChunks(chunks, totalLength) {
    const chunksAll = new Uint8Array(totalLength);
    let position = 0;
    for (const chunk of chunks) {
      chunksAll.set(chunk, position);
      position += chunk.length;
    }
    return chunksAll;
  }
  static \u0275fac = function FetchBackend_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _FetchBackend)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineService({
    token: _FetchBackend,
    factory: _FetchBackend.\u0275fac
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(FetchBackend, [{
    type: Service
  }], null, null);
})();
var FetchFactory = class {
};
function noop() {
}
function warningOptionsMessage(req) {
  if (req.credentials && req.withCredentials) {
    console.warn(formatRuntimeError(2819, `Angular detected that a \`HttpClient\` request has both \`withCredentials: true\` and \`credentials: '${req.credentials}'\` options. The \`withCredentials\` option is overriding the explicit \`credentials\` setting to 'include'. Consider removing \`withCredentials\` and using \`credentials: '${req.credentials}'\` directly for clarity.`));
  }
}
function silenceSuperfluousUnhandledPromiseRejection(promise) {
  promise.then(noop, noop);
}
function throwBodyTooLargeError(maxResponseSize) {
  throw new RuntimeError(-2825, ngDevMode && `Fetch response body exceeded the configured buffer limit (${maxResponseSize} bytes).`);
}
var CHARSET_REGEX = /charset=\s*["']?([^;"'\s]+)["']?/i;
function getTextDecoder(contentType) {
  const match = contentType.match(CHARSET_REGEX);
  if (match !== null) {
    try {
      return new TextDecoder(match[1]);
    } catch {
    }
  }
  return new TextDecoder();
}
var XSRF_ENABLED = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "XSRF_ENABLED" : "", {
  factory: () => true
});
var XSRF_DEFAULT_COOKIE_NAME = "XSRF-TOKEN";
var XSRF_COOKIE_NAME = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "XSRF_COOKIE_NAME" : "", {
  factory: () => XSRF_DEFAULT_COOKIE_NAME
});
var XSRF_DEFAULT_HEADER_NAME = "X-XSRF-TOKEN";
var XSRF_HEADER_NAME = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "XSRF_HEADER_NAME" : "", {
  factory: () => XSRF_DEFAULT_HEADER_NAME
});
var HttpXsrfCookieExtractor = class _HttpXsrfCookieExtractor {
  cookieName = inject(XSRF_COOKIE_NAME);
  doc = inject(DOCUMENT);
  lastCookieString = "";
  lastToken = null;
  parseCount = 0;
  getToken() {
    if (true) {
      return null;
    }
    const cookieString = this.doc.cookie || "";
    if (cookieString !== this.lastCookieString) {
      this.parseCount++;
      this.lastToken = parseCookieValue(cookieString, this.cookieName);
      this.lastCookieString = cookieString;
    }
    return this.lastToken;
  }
  static \u0275fac = function HttpXsrfCookieExtractor_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpXsrfCookieExtractor)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineService({
    token: _HttpXsrfCookieExtractor,
    factory: _HttpXsrfCookieExtractor.\u0275fac
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpXsrfCookieExtractor, [{
    type: Service
  }], null, null);
})();
var HttpXsrfTokenExtractor = class _HttpXsrfTokenExtractor {
  static \u0275fac = function HttpXsrfTokenExtractor_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpXsrfTokenExtractor)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _HttpXsrfTokenExtractor,
    factory: function HttpXsrfTokenExtractor_Factory(__ngFactoryType__) {
      let __ngConditionalFactory__ = null;
      if (__ngFactoryType__) {
        __ngConditionalFactory__ = new (__ngFactoryType__ || _HttpXsrfTokenExtractor)();
      } else {
        __ngConditionalFactory__ = \u0275\u0275inject(HttpXsrfCookieExtractor);
      }
      return __ngConditionalFactory__;
    },
    providedIn: "root"
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpXsrfTokenExtractor, [{
    type: Injectable,
    args: [{
      providedIn: "root",
      useExisting: HttpXsrfCookieExtractor
    }]
  }], null, null);
})();
function xsrfInterceptorFn(req, next) {
  if (!inject(XSRF_ENABLED) || req.method === "GET" || req.method === "HEAD") {
    return next(req);
  }
  try {
    const locationHref = inject(PlatformLocation).href;
    const {
      origin: locationOrigin
    } = new URL(locationHref);
    const {
      origin: requestOrigin
    } = new URL(req.url, locationOrigin);
    if (locationOrigin !== requestOrigin) {
      return next(req);
    }
  } catch {
    return next(req);
  }
  const token = inject(HttpXsrfTokenExtractor).getToken();
  const headerName = inject(XSRF_HEADER_NAME);
  if (token != null && !req.headers.has(headerName)) {
    req = req.clone({
      headers: req.headers.set(headerName, token)
    });
  }
  return next(req);
}
var HttpXsrfInterceptor = class _HttpXsrfInterceptor {
  injector = inject(EnvironmentInjector);
  intercept(initialRequest, next) {
    return runInInjectionContext(this.injector, () => xsrfInterceptorFn(initialRequest, (downstreamRequest) => next.handle(downstreamRequest)));
  }
  static \u0275fac = function HttpXsrfInterceptor_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpXsrfInterceptor)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _HttpXsrfInterceptor,
    factory: _HttpXsrfInterceptor.\u0275fac
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpXsrfInterceptor, [{
    type: Injectable
  }], null, null);
})();
function interceptorChainEndFn(req, finalHandlerFn) {
  return finalHandlerFn(req);
}
function adaptLegacyInterceptorToChain(chainTailFn, interceptor) {
  return (initialRequest, finalHandlerFn) => interceptor.intercept(initialRequest, {
    handle: (downstreamRequest) => chainTailFn(downstreamRequest, finalHandlerFn)
  });
}
function chainedInterceptorFn(chainTailFn, interceptorFn, injector) {
  return (initialRequest, finalHandlerFn) => runInInjectionContext(injector, () => interceptorFn(initialRequest, (downstreamRequest) => chainTailFn(downstreamRequest, finalHandlerFn)));
}
var HTTP_INTERCEPTORS = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "HTTP_INTERCEPTORS" : "");
var HTTP_INTERCEPTOR_FNS = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "HTTP_INTERCEPTOR_FNS" : "", {
  factory: () => [xsrfInterceptorFn]
});
var HTTP_ROOT_INTERCEPTOR_FNS = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "HTTP_ROOT_INTERCEPTOR_FNS" : "");
var REQUESTS_CONTRIBUTE_TO_STABILITY = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "REQUESTS_CONTRIBUTE_TO_STABILITY" : "", {
  factory: () => true
});
function legacyInterceptorFnFactory() {
  let chain = null;
  return (req, handler) => {
    if (chain === null) {
      const interceptors = inject(HTTP_INTERCEPTORS, {
        optional: true
      }) ?? [];
      chain = interceptors.reduceRight(adaptLegacyInterceptorToChain, interceptorChainEndFn);
    }
    const pendingTasks = inject(PendingTasks);
    const contributeToStability = inject(REQUESTS_CONTRIBUTE_TO_STABILITY);
    if (contributeToStability) {
      const removeTask = pendingTasks.add();
      return chain(req, handler).pipe(finalize(removeTask));
    } else {
      return chain(req, handler);
    }
  };
}
var HttpBackend = class _HttpBackend {
  static \u0275fac = function HttpBackend_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpBackend)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _HttpBackend,
    factory: function HttpBackend_Factory(__ngFactoryType__) {
      let __ngConditionalFactory__ = null;
      if (__ngFactoryType__) {
        __ngConditionalFactory__ = new (__ngFactoryType__ || _HttpBackend)();
      } else {
        __ngConditionalFactory__ = \u0275\u0275inject(FetchBackend);
      }
      return __ngConditionalFactory__;
    },
    providedIn: "root"
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpBackend, [{
    type: Injectable,
    args: [{
      providedIn: "root",
      useExisting: FetchBackend
    }]
  }], null, null);
})();
var fetchBackendWarningDisplayed = false;
var HttpInterceptorHandler = class _HttpInterceptorHandler {
  backend;
  injector;
  chain = null;
  pendingTasks = inject(PendingTasks);
  contributeToStability = inject(REQUESTS_CONTRIBUTE_TO_STABILITY);
  constructor(backend, injector) {
    this.backend = backend;
    this.injector = injector;
    if ((typeof ngDevMode === "undefined" || ngDevMode) && !fetchBackendWarningDisplayed) {
      const isTestingBackend = this.backend.isTestingBackend;
      if (!(this.backend instanceof FetchBackend) && !isTestingBackend) {
        fetchBackendWarningDisplayed = true;
        injector.get(Console).warn(formatRuntimeError(2801, "Angular detected that `HttpClient` is not configured to use `fetch` APIs. It's strongly recommended to enable `fetch` for applications that use Server-Side Rendering for better performance and compatibility. To enable `fetch`, remove the `withXhr()` feature from the `provideHttpClient()` call"));
      }
    }
  }
  handle(initialRequest) {
    if (this.chain === null) {
      const parentHandler = this.injector.get(HttpHandler, null, {
        skipSelf: true
      });
      const isDelegating = parentHandler !== null && this.backend === parentHandler;
      const rootInterceptorFns = this.injector.get(HTTP_ROOT_INTERCEPTOR_FNS, [], isDelegating ? {
        self: true
      } : void 0);
      const dedupedInterceptorFns = Array.from(/* @__PURE__ */ new Set([...this.injector.get(HTTP_INTERCEPTOR_FNS), ...rootInterceptorFns]));
      this.chain = dedupedInterceptorFns.reduceRight((nextSequencedFn, interceptorFn) => chainedInterceptorFn(nextSequencedFn, interceptorFn, this.injector), interceptorChainEndFn);
    }
    const chain = this.chain;
    if (this.contributeToStability) {
      const removeTask = this.pendingTasks.add();
      return untracked(() => chain(initialRequest, (downstreamRequest) => this.backend.handle(downstreamRequest))).pipe(finalize(removeTask));
    } else {
      return untracked(() => chain(initialRequest, (downstreamRequest) => this.backend.handle(downstreamRequest)));
    }
  }
  static \u0275fac = function HttpInterceptorHandler_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpInterceptorHandler)(\u0275\u0275inject(HttpBackend), \u0275\u0275inject(EnvironmentInjector));
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _HttpInterceptorHandler,
    factory: _HttpInterceptorHandler.\u0275fac,
    providedIn: "root"
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpInterceptorHandler, [{
    type: Injectable,
    args: [{
      providedIn: "root"
    }]
  }], () => [{
    type: HttpBackend
  }, {
    type: EnvironmentInjector
  }], null);
})();
var HttpHandler = class _HttpHandler {
  static \u0275fac = function HttpHandler_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpHandler)();
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _HttpHandler,
    factory: function HttpHandler_Factory(__ngFactoryType__) {
      let __ngConditionalFactory__ = null;
      if (__ngFactoryType__) {
        __ngConditionalFactory__ = new (__ngFactoryType__ || _HttpHandler)();
      } else {
        __ngConditionalFactory__ = \u0275\u0275inject(HttpInterceptorHandler);
      }
      return __ngConditionalFactory__;
    },
    providedIn: "root"
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpHandler, [{
    type: Injectable,
    args: [{
      providedIn: "root",
      useExisting: HttpInterceptorHandler
    }]
  }], null, null);
})();
function addBody(options, body) {
  return __spreadValues({
    body
  }, options);
}
var HttpClient = class _HttpClient {
  handler;
  constructor(handler) {
    this.handler = handler;
  }
  request(first, url, options = {}) {
    let req;
    if (first instanceof HttpRequest) {
      req = first;
    } else {
      let headers = void 0;
      if (options.headers instanceof HttpHeaders) {
        headers = options.headers;
      } else {
        headers = new HttpHeaders(options.headers);
      }
      let params = void 0;
      if (!!options.params) {
        if (options.params instanceof HttpParams) {
          params = options.params;
        } else {
          params = new HttpParams({
            fromObject: options.params
          });
        }
      }
      req = new HttpRequest(first, url, options.body !== void 0 ? options.body : null, {
        headers,
        context: options.context,
        params,
        reportProgress: options.reportProgress,
        reportUploadProgress: options.reportUploadProgress,
        reportDownloadProgress: options.reportDownloadProgress,
        responseType: options.responseType || "json",
        withCredentials: options.withCredentials,
        transferCache: options.transferCache,
        keepalive: options.keepalive,
        priority: options.priority,
        cache: options.cache,
        mode: options.mode,
        redirect: options.redirect,
        credentials: options.credentials,
        referrer: options.referrer,
        referrerPolicy: options.referrerPolicy,
        integrity: options.integrity,
        timeout: options.timeout
      });
    }
    const events$ = of(req).pipe(concatMap((req2) => this.handler.handle(req2)));
    if (first instanceof HttpRequest || options.observe === "events") {
      return events$;
    }
    const res$ = events$.pipe(filter((event) => event instanceof HttpResponse));
    switch (options.observe || "body") {
      case "body":
        switch (req.responseType) {
          case "arraybuffer":
            return res$.pipe(map((res) => {
              if (res.body !== null && !(res.body instanceof ArrayBuffer)) {
                throw new RuntimeError(2806, ngDevMode && "Response is not an ArrayBuffer.");
              }
              return res.body;
            }));
          case "blob":
            return res$.pipe(map((res) => {
              if (res.body !== null && !(res.body instanceof Blob)) {
                throw new RuntimeError(2807, ngDevMode && "Response is not a Blob.");
              }
              return res.body;
            }));
          case "text":
            return res$.pipe(map((res) => {
              if (res.body !== null && typeof res.body !== "string") {
                throw new RuntimeError(2808, ngDevMode && "Response is not a string.");
              }
              return res.body;
            }));
          case "json":
          default:
            return res$.pipe(map((res) => res.body));
        }
      case "response":
        return res$;
      default:
        throw new RuntimeError(2809, ngDevMode && `Unreachable: unhandled observe type ${options.observe}}`);
    }
  }
  delete(url, options = {}) {
    return this.request("DELETE", url, options);
  }
  get(url, options = {}) {
    return this.request("GET", url, options);
  }
  head(url, options = {}) {
    return this.request("HEAD", url, options);
  }
  jsonp(url, callbackParam) {
    return this.request("JSONP", url, {
      params: new HttpParams().append(callbackParam, "JSONP_CALLBACK"),
      observe: "body",
      responseType: "json"
    });
  }
  options(url, options = {}) {
    return this.request("OPTIONS", url, options);
  }
  patch(url, body, options = {}) {
    return this.request("PATCH", url, addBody(options, body));
  }
  post(url, body, options = {}) {
    return this.request("POST", url, addBody(options, body));
  }
  put(url, body, options = {}) {
    return this.request("PUT", url, addBody(options, body));
  }
  static \u0275fac = function HttpClient_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpClient)(\u0275\u0275inject(HttpHandler));
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _HttpClient,
    factory: _HttpClient.\u0275fac,
    providedIn: "root"
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpClient, [{
    type: Injectable,
    args: [{
      providedIn: "root"
    }]
  }], () => [{
    type: HttpHandler
  }], null);
})();
var nextRequestId = 0;
var foreignDocument;
var JSONP_ERR_NO_CALLBACK = "JSONP injected script did not invoke callback.";
var JSONP_ERR_WRONG_METHOD = "JSONP requests must use JSONP request method.";
var JSONP_ERR_WRONG_RESPONSE_TYPE = "JSONP requests must use Json response type.";
var JSONP_ERR_HEADERS_NOT_SUPPORTED = "JSONP requests do not support headers.";
var JSONP_ERR_UNSAFE_URL = "JSONP requests only support absolute URLs with HTTP(S) protocols.";
var JsonpCallbackContext = class {
};
function jsonpCallbackContext() {
  if (typeof window === "object") {
    return window;
  }
  return {};
}
var JsonpClientBackend = class _JsonpClientBackend {
  callbackMap;
  document;
  resolvedPromise = Promise.resolve();
  nonce = inject(CSP_NONCE, {
    optional: true
  });
  constructor(callbackMap, document) {
    this.callbackMap = callbackMap;
    this.document = document;
    if (typeof ngDevMode === "undefined" || ngDevMode) {
      console.warn("JSONP support is deprecated as it can cause XSS vulnerabilities, and will be removed in a future version of Angular. Please use standard HTTP requests instead.");
    }
  }
  nextCallback() {
    return `ng_jsonp_callback_${nextRequestId++}`;
  }
  handle(req) {
    if (req.method !== "JSONP") {
      throw new RuntimeError(2810, ngDevMode && JSONP_ERR_WRONG_METHOD);
    } else if (req.responseType !== "json") {
      throw new RuntimeError(2811, ngDevMode && JSONP_ERR_WRONG_RESPONSE_TYPE);
    }
    if (req.headers.keys().length > 0) {
      throw new RuntimeError(2812, ngDevMode && JSONP_ERR_HEADERS_NOT_SUPPORTED);
    }
    if (!this.isAllowedJsonpUrl(req.urlWithParams)) {
      throw new RuntimeError(2826, ngDevMode && JSONP_ERR_UNSAFE_URL);
    }
    return new Observable((observer) => {
      const callback = this.nextCallback();
      const url = req.urlWithParams.replace(/=JSONP_CALLBACK(&|$)/, `=${callback}$1`);
      const node = this.document.createElement("script");
      node.src = url;
      if (this.nonce) {
        node.setAttribute("nonce", this.nonce);
      }
      let body = null;
      let finished = false;
      this.callbackMap[callback] = (data) => {
        delete this.callbackMap[callback];
        body = data;
        finished = true;
      };
      const cleanup = () => {
        node.removeEventListener("load", onLoad);
        node.removeEventListener("error", onError);
        node.remove();
        delete this.callbackMap[callback];
      };
      const onLoad = () => {
        this.resolvedPromise.then(() => {
          cleanup();
          if (!finished) {
            observer.error(new HttpErrorResponse({
              url,
              status: 0,
              statusText: "JSONP Error",
              error: new Error(JSONP_ERR_NO_CALLBACK)
            }));
            return;
          }
          observer.next(new HttpResponse({
            body,
            status: HTTP_STATUS_CODE_OK,
            statusText: "OK",
            url
          }));
          observer.complete();
        });
      };
      const onError = (error) => {
        cleanup();
        observer.error(new HttpErrorResponse({
          error,
          status: 0,
          statusText: "JSONP Error",
          url
        }));
      };
      node.addEventListener("load", onLoad);
      node.addEventListener("error", onError);
      this.document.body.appendChild(node);
      observer.next({
        type: HttpEventType.Sent
      });
      return () => {
        if (!finished) {
          this.removeListeners(node);
        }
        cleanup();
      };
    });
  }
  removeListeners(script) {
    foreignDocument ??= this.document.implementation.createHTMLDocument();
    foreignDocument.adoptNode(script);
  }
  isAllowedJsonpUrl(url) {
    return /^https?:\/\//i.test(url);
  }
  static \u0275fac = function JsonpClientBackend_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _JsonpClientBackend)(\u0275\u0275inject(JsonpCallbackContext), \u0275\u0275inject(DOCUMENT));
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _JsonpClientBackend,
    factory: _JsonpClientBackend.\u0275fac
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(JsonpClientBackend, [{
    type: Injectable
  }], () => [{
    type: JsonpCallbackContext
  }, {
    type: void 0,
    decorators: [{
      type: Inject,
      args: [DOCUMENT]
    }]
  }], null);
})();
function jsonpInterceptorFn(req, next) {
  if (req.method === "JSONP") {
    return inject(JsonpClientBackend).handle(req);
  }
  return next(req);
}
var JsonpInterceptor = class _JsonpInterceptor {
  injector;
  constructor(injector) {
    this.injector = injector;
  }
  intercept(initialRequest, next) {
    return runInInjectionContext(this.injector, () => jsonpInterceptorFn(initialRequest, (downstreamRequest) => next.handle(downstreamRequest)));
  }
  static \u0275fac = function JsonpInterceptor_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _JsonpInterceptor)(\u0275\u0275inject(EnvironmentInjector));
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _JsonpInterceptor,
    factory: _JsonpInterceptor.\u0275fac
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(JsonpInterceptor, [{
    type: Injectable
  }], () => [{
    type: EnvironmentInjector
  }], null);
})();
var XSSI_PREFIX = /^\)\]\}',?\n/;
function validateXhrCompatibility(req) {
  const unsupportedOptions = [{
    property: "keepalive",
    errorCode: 2813
  }, {
    property: "cache",
    errorCode: 2814
  }, {
    property: "priority",
    errorCode: 2815
  }, {
    property: "mode",
    errorCode: 2816
  }, {
    property: "redirect",
    errorCode: 2817
  }, {
    property: "credentials",
    errorCode: 2818
  }, {
    property: "integrity",
    errorCode: 2820
  }, {
    property: "referrer",
    errorCode: 2821
  }, {
    property: "referrerPolicy",
    errorCode: 2823
  }];
  for (const {
    property,
    errorCode
  } of unsupportedOptions) {
    if (req[property]) {
      console.warn(formatRuntimeError(errorCode, `Angular detected that a \`HttpClient\` request with the \`${property}\` option was sent using XHR, which does not support it. To use the \`${property}\` option, use the Fetch API by removing \`withXhr()\` from the \`provideHttpClient()\` call.`));
    }
  }
}
var HttpXhrBackend = class _HttpXhrBackend {
  xhrFactory;
  tracingService = inject(TracingService, {
    optional: true
  });
  constructor(xhrFactory) {
    this.xhrFactory = xhrFactory;
  }
  maybePropagateTrace(fn) {
    return this.tracingService?.propagate ? this.tracingService.propagate(fn) : fn;
  }
  handle(req) {
    if (req.method === "JSONP") {
      throw new RuntimeError(-2800, (typeof ngDevMode === "undefined" || ngDevMode) && `Cannot make a JSONP request without JSONP support. To fix the problem, either add the \`withJsonpSupport()\` call (if \`provideHttpClient()\` is used) or import the \`HttpClientJsonpModule\` in the root NgModule.`);
    }
    ngDevMode && validateXhrCompatibility(req);
    const xhrFactory = this.xhrFactory;
    const source = xhrFactory.\u0275loadImpl ? from(xhrFactory.\u0275loadImpl()) : of(null);
    return source.pipe(switchMap(() => {
      return new Observable((observer) => {
        const xhr = xhrFactory.build();
        xhr.open(req.method, req.urlWithParams);
        if (req.withCredentials) {
          xhr.withCredentials = true;
        }
        req.headers.forEach((name, values) => xhr.setRequestHeader(name, values.join(",")));
        if (!req.headers.has(ACCEPT_HEADER)) {
          xhr.setRequestHeader(ACCEPT_HEADER, ACCEPT_HEADER_VALUE);
        }
        if (!req.headers.has(CONTENT_TYPE_HEADER)) {
          const detectedType = req.detectContentTypeHeader();
          if (detectedType !== null) {
            xhr.setRequestHeader(CONTENT_TYPE_HEADER, detectedType);
          }
        }
        if (req.timeout) {
          xhr.timeout = req.timeout;
        }
        if (req.responseType) {
          const responseType = req.responseType.toLowerCase();
          xhr.responseType = responseType !== "json" ? responseType : "text";
        }
        const reqBody = req.serializeBody();
        let headerResponse = null;
        const partialFromXhr = () => {
          if (headerResponse !== null) {
            return headerResponse;
          }
          const statusText = xhr.statusText || "OK";
          const headers = new HttpHeaders(xhr.getAllResponseHeaders());
          const url = xhr.responseURL || req.url;
          headerResponse = new HttpHeaderResponse({
            headers,
            status: xhr.status,
            statusText,
            url
          });
          return headerResponse;
        };
        const onLoad = this.maybePropagateTrace(() => {
          let {
            headers,
            status,
            statusText,
            url
          } = partialFromXhr();
          let body = null;
          if (status !== HTTP_STATUS_CODE_NO_CONTENT) {
            body = typeof xhr.response === "undefined" ? xhr.responseText : xhr.response;
          }
          if (status === 0) {
            status = !!body ? HTTP_STATUS_CODE_OK : 0;
          }
          let ok = status >= 200 && status < 300;
          if (req.responseType === "json" && typeof body === "string") {
            const originalBody = body;
            body = body.replace(XSSI_PREFIX, "");
            try {
              body = body !== "" ? JSON.parse(body) : null;
            } catch (error) {
              body = originalBody;
              if (ok) {
                ok = false;
                body = {
                  error,
                  text: body
                };
              }
            }
          }
          if (ok) {
            observer.next(new HttpResponse({
              body,
              headers,
              status,
              statusText,
              url: url || void 0
            }));
            observer.complete();
          } else {
            observer.error(new HttpErrorResponse({
              error: body,
              headers,
              status,
              statusText,
              url: url || void 0
            }));
          }
        });
        const onError = this.maybePropagateTrace((error) => {
          const {
            url
          } = partialFromXhr();
          const res = new HttpErrorResponse({
            error,
            status: xhr.status || 0,
            statusText: xhr.statusText || "Unknown Error",
            url: url || void 0
          });
          observer.error(res);
        });
        let onTimeout = onError;
        if (req.timeout) {
          onTimeout = this.maybePropagateTrace((_) => {
            const {
              url
            } = partialFromXhr();
            const res = new HttpErrorResponse({
              error: new DOMException("Request timed out", "TimeoutError"),
              status: xhr.status || 0,
              statusText: xhr.statusText || "Request timeout",
              url: url || void 0
            });
            observer.error(res);
          });
        }
        let sentHeaders = false;
        const onDownProgress = this.maybePropagateTrace((event) => {
          if (!sentHeaders) {
            observer.next(partialFromXhr());
            sentHeaders = true;
          }
          let progressEvent = {
            type: HttpEventType.DownloadProgress,
            loaded: event.loaded
          };
          if (event.lengthComputable) {
            progressEvent.total = event.total;
          }
          if (req.responseType === "text" && !!xhr.responseText) {
            progressEvent.partialText = xhr.responseText;
          }
          observer.next(progressEvent);
        });
        const onUpProgress = this.maybePropagateTrace((event) => {
          let progress = {
            type: HttpEventType.UploadProgress,
            loaded: event.loaded
          };
          if (event.lengthComputable) {
            progress.total = event.total;
          }
          observer.next(progress);
        });
        xhr.addEventListener("load", onLoad);
        xhr.addEventListener("error", onError);
        xhr.addEventListener("timeout", onTimeout);
        xhr.addEventListener("abort", onError);
        const reportUploadProgress = req.reportProgress || req.reportUploadProgress;
        const reportDownloadProgress = req.reportProgress || req.reportDownloadProgress;
        if (reportDownloadProgress) {
          xhr.addEventListener("progress", onDownProgress);
        }
        if (reportUploadProgress && reqBody !== null && xhr.upload) {
          xhr.upload.addEventListener("progress", onUpProgress);
        }
        xhr.send(reqBody);
        observer.next({
          type: HttpEventType.Sent
        });
        return () => {
          xhr.removeEventListener("error", onError);
          xhr.removeEventListener("abort", onError);
          xhr.removeEventListener("load", onLoad);
          xhr.removeEventListener("timeout", onTimeout);
          if (reportDownloadProgress) {
            xhr.removeEventListener("progress", onDownProgress);
          }
          if (reportUploadProgress && reqBody !== null && xhr.upload) {
            xhr.upload.removeEventListener("progress", onUpProgress);
          }
          if (xhr.readyState !== xhr.DONE) {
            xhr.abort();
          }
        };
      });
    }));
  }
  static \u0275fac = function HttpXhrBackend_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpXhrBackend)(\u0275\u0275inject(XhrFactory));
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({
    token: _HttpXhrBackend,
    factory: _HttpXhrBackend.\u0275fac,
    providedIn: "root"
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpXhrBackend, [{
    type: Injectable,
    args: [{
      providedIn: "root"
    }]
  }], () => [{
    type: XhrFactory
  }], null);
})();
var HttpFeatureKind;
(function(HttpFeatureKind2) {
  HttpFeatureKind2[HttpFeatureKind2["Interceptors"] = 0] = "Interceptors";
  HttpFeatureKind2[HttpFeatureKind2["LegacyInterceptors"] = 1] = "LegacyInterceptors";
  HttpFeatureKind2[HttpFeatureKind2["CustomXsrfConfiguration"] = 2] = "CustomXsrfConfiguration";
  HttpFeatureKind2[HttpFeatureKind2["NoXsrfProtection"] = 3] = "NoXsrfProtection";
  HttpFeatureKind2[HttpFeatureKind2["JsonpSupport"] = 4] = "JsonpSupport";
  HttpFeatureKind2[HttpFeatureKind2["RequestsMadeViaParent"] = 5] = "RequestsMadeViaParent";
  HttpFeatureKind2[HttpFeatureKind2["Fetch"] = 6] = "Fetch";
  HttpFeatureKind2[HttpFeatureKind2["Xhr"] = 7] = "Xhr";
})(HttpFeatureKind || (HttpFeatureKind = {}));
function makeHttpFeature(kind, providers) {
  return {
    \u0275kind: kind,
    \u0275providers: providers
  };
}
function provideHttpClient(...features) {
  if (ngDevMode) {
    const featureKinds = new Set(features.map((f) => f.\u0275kind));
    if (featureKinds.has(HttpFeatureKind.NoXsrfProtection) && featureKinds.has(HttpFeatureKind.CustomXsrfConfiguration)) {
      throw new Error(`Configuration error: found both withXsrfConfiguration() and withNoXsrfProtection() in the same call to provideHttpClient(), which is a contradiction.`);
    }
    const hasBackendOverride = featureKinds.has(HttpFeatureKind.Fetch) || featureKinds.has(HttpFeatureKind.Xhr);
    if (featureKinds.has(HttpFeatureKind.RequestsMadeViaParent) && hasBackendOverride) {
      throw new Error(`Configuration error: withRequestsMadeViaParent() cannot be combined with withFetch() or withXhr() in the same call to provideHttpClient().`);
    }
  }
  const providers = [HttpClient, FetchBackend, HttpInterceptorHandler, {
    provide: HttpHandler,
    useExisting: HttpInterceptorHandler
  }, {
    provide: HttpBackend,
    useFactory: () => {
      return inject(FetchBackend);
    }
  }, {
    provide: HTTP_INTERCEPTOR_FNS,
    useValue: xsrfInterceptorFn,
    multi: true
  }];
  for (const feature of features) {
    providers.push(...feature.\u0275providers);
  }
  return makeEnvironmentProviders(providers);
}
function withInterceptors(interceptorFns) {
  return makeHttpFeature(HttpFeatureKind.Interceptors, interceptorFns.map((interceptorFn) => {
    return {
      provide: HTTP_INTERCEPTOR_FNS,
      useValue: interceptorFn,
      multi: true
    };
  }));
}
var LEGACY_INTERCEPTOR_FN = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "LEGACY_INTERCEPTOR_FN" : "");
function withInterceptorsFromDi() {
  return makeHttpFeature(HttpFeatureKind.LegacyInterceptors, [{
    provide: LEGACY_INTERCEPTOR_FN,
    useFactory: legacyInterceptorFnFactory
  }, {
    provide: HTTP_INTERCEPTOR_FNS,
    useExisting: LEGACY_INTERCEPTOR_FN,
    multi: true
  }]);
}
function withXsrfConfiguration({
  cookieName,
  headerName
}) {
  const providers = [];
  if (cookieName !== void 0) {
    providers.push({
      provide: XSRF_COOKIE_NAME,
      useValue: cookieName
    });
  }
  if (headerName !== void 0) {
    providers.push({
      provide: XSRF_HEADER_NAME,
      useValue: headerName
    });
  }
  return makeHttpFeature(HttpFeatureKind.CustomXsrfConfiguration, providers);
}
function withNoXsrfProtection() {
  return makeHttpFeature(HttpFeatureKind.NoXsrfProtection, [{
    provide: XSRF_ENABLED,
    useValue: false
  }]);
}
function withJsonpSupport() {
  return makeHttpFeature(HttpFeatureKind.JsonpSupport, [JsonpClientBackend, {
    provide: JsonpCallbackContext,
    useFactory: jsonpCallbackContext
  }, {
    provide: HTTP_INTERCEPTOR_FNS,
    useValue: jsonpInterceptorFn,
    multi: true
  }]);
}
function withXhr() {
  return makeHttpFeature(HttpFeatureKind.Xhr, [HttpXhrBackend, {
    provide: HttpBackend,
    useExisting: HttpXhrBackend
  }]);
}
var HttpClientXsrfModule = class _HttpClientXsrfModule {
  static disable() {
    return {
      ngModule: _HttpClientXsrfModule,
      providers: [withNoXsrfProtection().\u0275providers]
    };
  }
  static withOptions(options = {}) {
    return {
      ngModule: _HttpClientXsrfModule,
      providers: withXsrfConfiguration(options).\u0275providers
    };
  }
  static \u0275fac = function HttpClientXsrfModule_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpClientXsrfModule)();
  };
  static \u0275mod = /* @__PURE__ */ \u0275\u0275defineNgModule({
    type: _HttpClientXsrfModule
  });
  static \u0275inj = /* @__PURE__ */ \u0275\u0275defineInjector({
    providers: [HttpXsrfInterceptor, {
      provide: HTTP_INTERCEPTORS,
      useExisting: HttpXsrfInterceptor,
      multi: true
    }, {
      provide: HttpXsrfTokenExtractor,
      useClass: HttpXsrfCookieExtractor
    }, withXsrfConfiguration({
      cookieName: XSRF_DEFAULT_COOKIE_NAME,
      headerName: XSRF_DEFAULT_HEADER_NAME
    }).\u0275providers, {
      provide: XSRF_ENABLED,
      useValue: true
    }]
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpClientXsrfModule, [{
    type: NgModule,
    args: [{
      providers: [HttpXsrfInterceptor, {
        provide: HTTP_INTERCEPTORS,
        useExisting: HttpXsrfInterceptor,
        multi: true
      }, {
        provide: HttpXsrfTokenExtractor,
        useClass: HttpXsrfCookieExtractor
      }, withXsrfConfiguration({
        cookieName: XSRF_DEFAULT_COOKIE_NAME,
        headerName: XSRF_DEFAULT_HEADER_NAME
      }).\u0275providers, {
        provide: XSRF_ENABLED,
        useValue: true
      }]
    }]
  }], null, null);
})();
var HttpClientModule = class _HttpClientModule {
  static \u0275fac = function HttpClientModule_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpClientModule)();
  };
  static \u0275mod = /* @__PURE__ */ \u0275\u0275defineNgModule({
    type: _HttpClientModule
  });
  static \u0275inj = /* @__PURE__ */ \u0275\u0275defineInjector({
    providers: [provideHttpClient(withInterceptorsFromDi(), withXhr())]
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpClientModule, [{
    type: NgModule,
    args: [{
      providers: [provideHttpClient(withInterceptorsFromDi(), withXhr())]
    }]
  }], null, null);
})();
var HttpClientJsonpModule = class _HttpClientJsonpModule {
  static \u0275fac = function HttpClientJsonpModule_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _HttpClientJsonpModule)();
  };
  static \u0275mod = /* @__PURE__ */ \u0275\u0275defineNgModule({
    type: _HttpClientJsonpModule
  });
  static \u0275inj = /* @__PURE__ */ \u0275\u0275defineInjector({
    providers: [withJsonpSupport().\u0275providers]
  });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(HttpClientJsonpModule, [{
    type: NgModule,
    args: [{
      providers: [withJsonpSupport().\u0275providers]
    }]
  }], null, null);
})();

// node_modules/@angular/common/fesm2022/http.mjs
/**
 * @license Angular v22.1.3
 * (c) 2010-2026 Google LLC. https://angular.dev/
 * License: MIT
 */
var HTTP_TRANSFER_CACHE_ORIGIN_MAP = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "HTTP_TRANSFER_CACHE_ORIGIN_MAP" : "");
var BODY = "b";
var HEADERS = "h";
var STATUS = "s";
var STATUS_TEXT = "st";
var REQ_URL = "u";
var RESPONSE_TYPE = "rt";
var CACHE_OPTIONS = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "HTTP_TRANSFER_STATE_CACHE_OPTIONS" : "");
var ALLOWED_METHODS = ["GET", "HEAD"];
function canUseOrCacheRequest(req, options) {
  const {
    isCacheActive,
    filter: filter2,
    includePostRequests,
    includeRequestsWithAuthHeaders,
    includeRequestsWithCredentials,
    includeNonCacheableRequests
  } = options;
  const {
    transferCache: requestOptions,
    method: requestMethod
  } = req;
  if (!isCacheActive || requestOptions === false || requestMethod === "POST" && !includePostRequests && !requestOptions || requestMethod !== "POST" && !ALLOWED_METHODS.includes(requestMethod) || !includeRequestsWithAuthHeaders && hasAuthHeaders(req) || !includeRequestsWithCredentials && hasOutgoingCredentials(req) || !includeNonCacheableRequests && (hasUncacheableCacheControl(req.headers) || isNonCacheableRequest(req.cache)) || filter2?.(req) === false) {
    return false;
  }
  return true;
}
function getHeadersToInclude(options, requestOptions) {
  return typeof requestOptions === "object" && requestOptions.includeHeaders ? requestOptions.includeHeaders : options.includeHeaders;
}
function retrieveStateFromCache(req, options, transferState, originMap, storeKey, skipUseCacheChecks = false) {
  if (!skipUseCacheChecks && !canUseOrCacheRequest(req, options)) {
    return null;
  }
  if (false) {
    throw new RuntimeError(2803, ngDevMode && "Angular detected that the `HTTP_TRANSFER_CACHE_ORIGIN_MAP` token is configured and present in the client side code. Please ensure that this token is only provided in the server code of the application.");
  }
  if (!storeKey) {
    const requestUrl = originMap ? mapRequestOriginUrl(req.url, originMap) : req.url;
    storeKey = makeCacheKey(req, requestUrl);
  }
  const response = transferState.get(storeKey, null);
  if (!response) {
    return null;
  }
  const {
    [BODY]: undecodedBody,
    [RESPONSE_TYPE]: responseType,
    [HEADERS]: httpHeaders,
    [STATUS]: status,
    [STATUS_TEXT]: statusText,
    [REQ_URL]: url
  } = response;
  let body = undecodedBody;
  switch (responseType) {
    case "arraybuffer":
      body = fromBase64(undecodedBody);
      break;
    case "blob":
      body = new Blob([fromBase64(undecodedBody)]);
      break;
  }
  let headers = new HttpHeaders(httpHeaders);
  if (typeof ngDevMode === "undefined" || ngDevMode) {
    const {
      transferCache: requestOptions
    } = req;
    const headersToInclude = getHeadersToInclude(options, requestOptions);
    headers = appendMissingHeadersDetection(req.url, headers, headersToInclude ?? []);
  }
  return new HttpResponse({
    body,
    headers,
    status,
    statusText,
    url
  });
}
function transferCacheInterceptorFn(req, next) {
  const options = inject(CACHE_OPTIONS);
  if (!canUseOrCacheRequest(req, options)) {
    return next(req);
  }
  const transferState = inject(TransferState);
  const originMap = inject(HTTP_TRANSFER_CACHE_ORIGIN_MAP, {
    optional: true
  });
  const requestUrl = originMap ? mapRequestOriginUrl(req.url, originMap) : req.url;
  const storeKey = makeCacheKey(req, requestUrl);
  const cachedResponse = retrieveStateFromCache(req, options, transferState, null, storeKey, true);
  if (cachedResponse) {
    return of(cachedResponse);
  }
  const event$ = next(req);
  if (true) {
    return event$.pipe(tap((event) => {
      if (event instanceof HttpResponse) {
        const {
          headers,
          body,
          status,
          statusText
        } = event;
        if (!options.includeNonCacheableRequests && (hasUncacheableCacheControl(headers) || hasSetCookieHeader(headers))) {
          return;
        }
        const {
          transferCache: requestOptions,
          responseType
        } = req;
        const headersToInclude = getHeadersToInclude(options, requestOptions);
        transferState.set(storeKey, {
          [BODY]: responseType === "arraybuffer" || responseType === "blob" ? toBase64(body) : body,
          [HEADERS]: getFilteredHeaders(headers, headersToInclude),
          [STATUS]: status,
          [STATUS_TEXT]: statusText,
          [REQ_URL]: requestUrl,
          [RESPONSE_TYPE]: responseType
        });
      }
    }));
  }
  return event$;
}
function hasAuthHeaders(req) {
  const headers = req.headers;
  return headers.has("authorization") || headers.has("proxy-authorization") || headers.has("cookie");
}
var UNCACHEABLE_CACHE_CONTROL_DIRECTIVES = /* @__PURE__ */ new Set(["no-store", "private", "no-cache"]);
function hasUncacheableCacheControl(headers) {
  const cacheControl = headers.get("cache-control");
  if (!cacheControl) {
    return false;
  }
  return cacheControl.split(",").some((directive) => {
    const directiveName = directive.split("=", 1)[0].trim().toLowerCase();
    return UNCACHEABLE_CACHE_CONTROL_DIRECTIVES.has(directiveName);
  });
}
function hasSetCookieHeader(headers) {
  return headers.has("set-cookie");
}
function isNonCacheableRequest(cache) {
  return cache === "no-cache" || cache === "no-store";
}
function hasOutgoingCredentials(req) {
  const {
    withCredentials,
    credentials
  } = req;
  return withCredentials || credentials === "include" || credentials === "same-origin";
}
function getFilteredHeaders(headers, includeHeaders) {
  if (!includeHeaders) {
    return {};
  }
  const headersMap = {};
  for (const key of includeHeaders) {
    const values = headers.getAll(key);
    if (values !== null) {
      headersMap[key] = values;
    }
  }
  return headersMap;
}
function sortAndConcatParams(params) {
  const searchParams = new URLSearchParams(params instanceof URLSearchParams ? params : params.toString());
  searchParams.sort();
  return searchParams.toString();
}
function makeCacheKey(request, mappedRequestUrl) {
  const {
    params,
    method,
    responseType
  } = request;
  const encodedParams = sortAndConcatParams(params);
  let serializedBody = request.serializeBody();
  if (serializedBody instanceof URLSearchParams) {
    serializedBody = sortAndConcatParams(serializedBody);
  } else if (typeof serializedBody !== "string") {
    serializedBody = "";
  }
  const key = [method, responseType, mappedRequestUrl, serializedBody, encodedParams].join("\0");
  const hash = generateHash(key);
  return makeStateKey(hash);
}
function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const CHUNK_SIZE = 32768;
  let binaryString = "";
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, i + CHUNK_SIZE);
    binaryString += String.fromCharCode.apply(null, chunk);
  }
  return btoa(binaryString);
}
function fromBase64(base64) {
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return bytes.buffer;
}
function withHttpTransferCache(cacheOptions) {
  return [{
    provide: CACHE_OPTIONS,
    useFactory: () => {
      performanceMarkFeature("NgHttpTransferCache");
      return __spreadValues({
        isCacheActive: true
      }, cacheOptions);
    }
  }, {
    provide: HTTP_ROOT_INTERCEPTOR_FNS,
    useValue: transferCacheInterceptorFn,
    multi: true
  }, {
    provide: APP_BOOTSTRAP_LISTENER,
    multi: true,
    useFactory: () => {
      const appRef = inject(ApplicationRef);
      const cacheState = inject(CACHE_OPTIONS);
      return () => {
        appRef.whenStable().then(() => {
          cacheState.isCacheActive = false;
        });
      };
    }
  }];
}
function appendMissingHeadersDetection(url, headers, headersToInclude) {
  const warningProduced = /* @__PURE__ */ new Set();
  return new Proxy(headers, {
    get(target, prop) {
      const value = Reflect.get(target, prop);
      const methods = /* @__PURE__ */ new Set(["get", "has", "getAll"]);
      if (typeof value !== "function" || !methods.has(prop)) {
        return value;
      }
      return (headerName) => {
        const key = (prop + ":" + headerName).toLowerCase();
        if (!headersToInclude.includes(headerName) && !warningProduced.has(key)) {
          warningProduced.add(key);
          const truncatedUrl = truncateMiddle(url);
          console.warn(formatRuntimeError(-2802, `Angular detected that the \`${headerName}\` header is accessed, but the value of the header was not transferred from the server to the client by the HttpTransferCache. To include the value of the \`${headerName}\` header for the \`${truncatedUrl}\` request, use the \`includeHeaders\` list. The \`includeHeaders\` can be defined either on a request level by adding the \`transferCache\` parameter, or on an application level by adding the \`httpCacheTransfer.includeHeaders\` argument to the \`provideClientHydration()\` call. `));
        }
        return value.apply(target, [headerName]);
      };
    }
  });
}
function mapRequestOriginUrl(url, originMap) {
  const origin = new URL(url, "resolve://").origin;
  const mappedOrigin = originMap[origin];
  if (!mappedOrigin) {
    return url;
  }
  if (typeof ngDevMode === "undefined" || ngDevMode) {
    verifyMappedOrigin(mappedOrigin);
  }
  return url.replace(origin, mappedOrigin);
}
function verifyMappedOrigin(url) {
  if (new URL(url, "resolve://").pathname !== "/") {
    throw new RuntimeError(2804, `Angular detected a URL with a path segment in the value provided for the \`HTTP_TRANSFER_CACHE_ORIGIN_MAP\` token: ${url}. The map should only contain origins without any other segments.`);
  }
}
var SHA256_ROUND_CONSTANTS = /* @__PURE__ */ new Uint32Array([1116352408, 1899447441, 3049323471, 3921009573, 961987163, 1508970993, 2453635748, 2870763221, 3624381080, 310598401, 607225278, 1426881987, 1925078388, 2162078206, 2614888103, 3248222580, 3835390401, 4022224774, 264347078, 604807628, 770255983, 1249150122, 1555081692, 1996064986, 2554220882, 2821834349, 2952996808, 3210313671, 3336571891, 3584528711, 113926993, 338241895, 666307205, 773529912, 1294757372, 1396182291, 1695183700, 1986661051, 2177026350, 2456956037, 2730485921, 2820302411, 3259730800, 3345764771, 3516065817, 3600352804, 4094571909, 275423344, 430227734, 506948616, 659060556, 883997877, 958139571, 1322822218, 1537002063, 1747873779, 1955562222, 2024104815, 2227730452, 2361852424, 2428436474, 2756734187, 3204031479, 3329325298]);
var textEncoder;
function generateHash(value) {
  textEncoder ??= new TextEncoder();
  const inputBytes = textEncoder.encode(value);
  let hashState0 = 1779033703;
  let hashState1 = 3144134277;
  let hashState2 = 1013904242;
  let hashState3 = 2773480762;
  let hashState4 = 1359893119;
  let hashState5 = 2600822924;
  let hashState6 = 528734635;
  let hashState7 = 1541459225;
  const messageLengthInBits = inputBytes.length * 8;
  const paddedLengthInBytes = (inputBytes.length + 8 >> 6) + 1 << 6;
  const paddedBytes = new Uint8Array(paddedLengthInBytes);
  paddedBytes.set(inputBytes);
  paddedBytes[inputBytes.length] = 128;
  const paddedBytesView = new DataView(paddedBytes.buffer);
  const lowBits = messageLengthInBits >>> 0;
  const highBits = messageLengthInBits / 4294967296 >>> 0;
  paddedBytesView.setUint32(paddedLengthInBytes - 8, highBits, false);
  paddedBytesView.setUint32(paddedLengthInBytes - 4, lowBits, false);
  const messageSchedule = new Uint32Array(64);
  for (let chunkOffset = 0; chunkOffset < paddedLengthInBytes; chunkOffset += 64) {
    for (let i = 0; i < 16; i++) {
      messageSchedule[i] = paddedBytesView.getUint32(chunkOffset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const prevWord15 = messageSchedule[i - 15];
      const sigma0 = ((prevWord15 >>> 7 | prevWord15 << 25) ^ (prevWord15 >>> 18 | prevWord15 << 14) ^ prevWord15 >>> 3) >>> 0;
      const prevWord2 = messageSchedule[i - 2];
      const sigma1 = ((prevWord2 >>> 17 | prevWord2 << 15) ^ (prevWord2 >>> 19 | prevWord2 << 13) ^ prevWord2 >>> 10) >>> 0;
      messageSchedule[i] = messageSchedule[i - 16] + sigma0 + messageSchedule[i - 7] + sigma1 >>> 0;
    }
    let workingStateA = hashState0;
    let workingStateB = hashState1;
    let workingStateC = hashState2;
    let workingStateD = hashState3;
    let workingStateE = hashState4;
    let workingStateF = hashState5;
    let workingStateG = hashState6;
    let workingStateH = hashState7;
    for (let i = 0; i < 64; i++) {
      const capitalSigma1 = ((workingStateE >>> 6 | workingStateE << 26) ^ (workingStateE >>> 11 | workingStateE << 21) ^ (workingStateE >>> 25 | workingStateE << 7)) >>> 0;
      const chFunction = (workingStateE & workingStateF ^ ~workingStateE & workingStateG) >>> 0;
      const temp1 = workingStateH + capitalSigma1 + chFunction + SHA256_ROUND_CONSTANTS[i] + messageSchedule[i] >>> 0;
      const capitalSigma0 = ((workingStateA >>> 2 | workingStateA << 30) ^ (workingStateA >>> 13 | workingStateA << 19) ^ (workingStateA >>> 22 | workingStateA << 10)) >>> 0;
      const majFunction = (workingStateA & workingStateB ^ workingStateA & workingStateC ^ workingStateB & workingStateC) >>> 0;
      const temp2 = capitalSigma0 + majFunction >>> 0;
      workingStateH = workingStateG;
      workingStateG = workingStateF;
      workingStateF = workingStateE;
      workingStateE = workingStateD + temp1 >>> 0;
      workingStateD = workingStateC;
      workingStateC = workingStateB;
      workingStateB = workingStateA;
      workingStateA = temp1 + temp2 >>> 0;
    }
    hashState0 = hashState0 + workingStateA >>> 0;
    hashState1 = hashState1 + workingStateB >>> 0;
    hashState2 = hashState2 + workingStateC >>> 0;
    hashState3 = hashState3 + workingStateD >>> 0;
    hashState4 = hashState4 + workingStateE >>> 0;
    hashState5 = hashState5 + workingStateF >>> 0;
    hashState6 = hashState6 + workingStateG >>> 0;
    hashState7 = hashState7 + workingStateH >>> 0;
  }
  return [hashState0, hashState1, hashState2, hashState3, hashState4, hashState5, hashState6, hashState7].map((x) => x.toString(16).padStart(8, "0")).join("");
}
var httpResource = (() => {
  const jsonFn = makeHttpResourceFn("json");
  jsonFn.arrayBuffer = makeHttpResourceFn("arraybuffer");
  jsonFn.blob = makeHttpResourceFn("blob");
  jsonFn.text = makeHttpResourceFn("text");
  return jsonFn;
})();
function makeHttpResourceFn(responseType) {
  return function httpResource2(request, options) {
    if (ngDevMode && !options?.injector) {
      assertInInjectionContext(httpResource2);
    }
    const injector = options?.injector ?? inject(Injector);
    const cacheOptions = injector.get(CACHE_OPTIONS, null, {
      optional: true
    });
    const transferState = injector.get(TransferState, null, {
      optional: true
    });
    const originMap = injector.get(HTTP_TRANSFER_CACHE_ORIGIN_MAP, null, {
      optional: true
    });
    const getInitialStream = (req) => {
      if (cacheOptions && transferState && req) {
        const cachedResponse = retrieveStateFromCache(req, cacheOptions, transferState, originMap);
        if (cachedResponse) {
          try {
            const body = cachedResponse.body;
            const parsed = options?.parse ? options.parse(body) : body;
            return signal({
              value: parsed
            });
          } catch (e) {
            if (typeof ngDevMode === "undefined" || ngDevMode) {
              console.warn(`Angular detected an error while parsing the cached response for the httpResource at \`${req.url}\`. The resource will fall back to its default value and try again asynchronously.`, e);
            }
          }
        }
      }
      return void 0;
    };
    return new HttpResourceImpl(injector, (ctx) => normalizeRequest(ctx, request, responseType), options?.defaultValue, options?.debugName, options?.parse, options?.equal, getInitialStream);
  };
}
function normalizeRequest(ctx, request, responseType) {
  let unwrappedRequest = typeof request === "function" ? request(ctx) : request;
  if (unwrappedRequest === void 0) {
    return void 0;
  } else if (typeof unwrappedRequest === "string") {
    unwrappedRequest = {
      url: unwrappedRequest
    };
  }
  const headers = unwrappedRequest.headers instanceof HttpHeaders ? unwrappedRequest.headers : new HttpHeaders(unwrappedRequest.headers);
  const params = unwrappedRequest.params instanceof HttpParams ? unwrappedRequest.params : new HttpParams({
    fromObject: unwrappedRequest.params
  });
  return new HttpRequest(unwrappedRequest.method ?? "GET", unwrappedRequest.url, unwrappedRequest.body ?? null, {
    headers,
    params,
    reportProgress: unwrappedRequest.reportProgress,
    withCredentials: unwrappedRequest.withCredentials,
    keepalive: unwrappedRequest.keepalive,
    cache: unwrappedRequest.cache,
    priority: unwrappedRequest.priority,
    mode: unwrappedRequest.mode,
    redirect: unwrappedRequest.redirect,
    responseType,
    context: unwrappedRequest.context,
    transferCache: unwrappedRequest.transferCache,
    credentials: unwrappedRequest.credentials,
    referrer: unwrappedRequest.referrer,
    referrerPolicy: unwrappedRequest.referrerPolicy,
    integrity: unwrappedRequest.integrity,
    timeout: unwrappedRequest.timeout
  });
}
var HttpResourceImpl = class extends ResourceImpl {
  client;
  _headers = linkedSignal(__spreadProps(__spreadValues({}, ngDevMode ? {
    debugName: "_headers"
  } : {}), {
    source: this.extRequest,
    computation: () => void 0
  }));
  _progress = linkedSignal(__spreadProps(__spreadValues({}, ngDevMode ? {
    debugName: "_progress"
  } : {}), {
    source: this.extRequest,
    computation: () => void 0
  }));
  _statusCode = linkedSignal(__spreadProps(__spreadValues({}, ngDevMode ? {
    debugName: "_statusCode"
  } : {}), {
    source: this.extRequest,
    computation: () => void 0
  }));
  headers = computed(() => this.status() === "resolved" || this.status() === "error" ? this._headers() : void 0, ...ngDevMode ? [{
    debugName: "headers"
  }] : []);
  progress = this._progress.asReadonly();
  statusCode = this._statusCode.asReadonly();
  constructor(injector, request, defaultValue, debugName, parse, equal, getInitialStream) {
    super(request, ({
      params: request2,
      abortSignal
    }) => {
      let sub;
      let aborted = false;
      const onAbort = () => {
        aborted = true;
        sub?.unsubscribe();
      };
      abortSignal.addEventListener("abort", onAbort);
      const stream = signal({
        value: void 0
      }, ...ngDevMode ? [{
        debugName: "stream"
      }] : []);
      let resolve;
      const promise = new Promise((r) => resolve = r);
      const send = (value) => {
        stream.set(value);
        resolve?.(stream);
        resolve = void 0;
      };
      sub = this.client.request(request2).subscribe({
        next: (event) => {
          switch (event.type) {
            case HttpEventType.Response:
              this._headers.set(event.headers);
              this._statusCode.set(event.status);
              try {
                send({
                  value: parse ? parse(event.body) : event.body
                });
              } catch (error) {
                send({
                  error: encapsulateResourceError(error)
                });
              }
              break;
            case HttpEventType.DownloadProgress:
              this._progress.set(event);
              break;
          }
        },
        error: (error) => {
          if (error instanceof HttpErrorResponse) {
            this._headers.set(error.headers);
            this._statusCode.set(error.status);
          }
          send({
            error
          });
          abortSignal.removeEventListener("abort", onAbort);
        },
        complete: () => {
          if (resolve) {
            send({
              error: new RuntimeError(991, ngDevMode && "Resource completed before producing a value")
            });
          }
          abortSignal.removeEventListener("abort", onAbort);
        }
      });
      if (aborted) {
        sub.unsubscribe();
      }
      return promise;
    }, defaultValue, equal, debugName, injector, void 0, getInitialStream);
    this.client = injector.get(HttpClient);
  }
  set(value) {
    super.set(value);
    this._headers.set(void 0);
    this._progress.set(void 0);
    this._statusCode.set(void 0);
  }
};

// src/app/core/config.ts
function resolveApiBaseUrl() {
  const normalize = (value) => {
    const trimmed = value.trim().replace(/\/+$/, "");
    if (!trimmed) {
      return "";
    }
    return trimmed.toLowerCase().endsWith("/api") ? trimmed : `${trimmed}/api`;
  };
  const runtime = globalThis.__APP_CONFIG__;
  const runtimeUrl = normalize(runtime?.apiBaseUrl || "");
  if (runtimeUrl) {
    return runtimeUrl;
  }
  if (typeof window === "undefined") {
    const serverUrl = normalize(globalThis.process?.env?.["API_BASE_URL"] || "http://localhost:5200");
    return serverUrl;
  }
  const protocol = window.location.protocol;
  const host = window.location.hostname;
  const port = window.location.port;
  const isLocalHost = host === "localhost" || host === "127.0.0.1";
  if (isLocalHost) {
    return "/api";
  }
  try {
    const localOverride = normalize(typeof localStorage === "undefined" ? "" : localStorage.getItem("apiBaseUrl") || "");
    if (localOverride) {
      return localOverride;
    }
  } catch {
  }
  const portSegment = port ? `:${port}` : "";
  return `${protocol}//${host}${portSegment}/api`;
}
function resolveCallIceServers() {
  const runtime = globalThis.__APP_CONFIG__;
  if (Array.isArray(runtime?.callIceServers) && runtime.callIceServers.length > 0) {
    return runtime.callIceServers;
  }
  return [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ];
}
var appConfigValues = {
  apiBaseUrl: resolveApiBaseUrl(),
  appName: "PristaTech",
  googleClientId: "REPLACE_WITH_GOOGLE_WEB_CLIENT_ID",
  callIceServers: resolveCallIceServers()
};

// src/app/core/models.ts
var TENANT_TYPE_ADMIN_CODE = "ADMIN";
var TENANT_TYPE_USER_CODE = "USER";
var TENANT_TYPE_BUSINESS_CODE = "BUSINESS";

// src/app/core/api.mappers.ts
var allowedTenantTypeCodes = /* @__PURE__ */ new Set([
  TENANT_TYPE_ADMIN_CODE,
  TENANT_TYPE_USER_CODE,
  TENANT_TYPE_BUSINESS_CODE
]);
function asObject(value) {
  return value && typeof value === "object" ? value : {};
}
function pick(obj, ...keys) {
  for (const key of keys) {
    if (obj[key] !== void 0 && obj[key] !== null) {
      return obj[key];
    }
  }
  return void 0;
}
function toStringValue(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}
function toNumberValue(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}
function toOptionalNumberValue(value) {
  if (value === void 0 || value === null || value === "") {
    return void 0;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : void 0;
}
function toBooleanValue(value, fallback = false) {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") {
      return true;
    }
    if (normalized === "false") {
      return false;
    }
  }
  if (typeof value === "number") {
    return value !== 0;
  }
  return fallback;
}
function toOrderStatusValue(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
    const map2 = {
      pending: 1,
      confirmed: 2,
      shipped: 3,
      delivered: 4,
      cancelled: 5,
      canceled: 5,
      returned: 6
    };
    return map2[normalized] ?? 0;
  }
  return 0;
}
function toPaymentStatusValue(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
    const map2 = {
      unpaid: 1,
      paid: 2,
      failed: 3,
      refunded: 4
    };
    return map2[normalized] ?? 0;
  }
  return 0;
}
function toStringArray(value) {
  if (Array.isArray(value)) {
    return value.filter((item) => typeof item === "string").map((item) => item.trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value.split(/[\r\n,;]+/g).map((item) => item.trim()).filter(Boolean);
  }
  return [];
}
function toNumberArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => toNumberValue(item)).filter((item) => item > 0);
}
function normalizeOrderItem(raw) {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, "id", "Id")),
    orderId: toNumberValue(pick(obj, "orderId", "OrderId")),
    productId: toNumberValue(pick(obj, "productId", "ProductId")),
    planType: toStringValue(pick(obj, "planType", "PlanType")) || void 0,
    quantity: toNumberValue(pick(obj, "quantity", "Quantity")),
    unitPrice: toNumberValue(pick(obj, "unitPrice", "UnitPrice")),
    productTitle: toStringValue(pick(obj, "productTitle", "ProductTitle")) || void 0,
    sku: toStringValue(pick(obj, "sku", "Sku")) || void 0,
    productKind: toStringValue(pick(obj, "productKind", "ProductKind")) || void 0,
    productLogoUrl: toStringValue(pick(obj, "productLogoUrl", "ProductLogoUrl")) || void 0
  };
}
function normalizeOrderShipment(raw) {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, "id", "Id")),
    carrier: toStringValue(pick(obj, "carrier", "Carrier")),
    trackingNumber: toStringValue(pick(obj, "trackingNumber", "TrackingNumber")),
    status: toStringValue(pick(obj, "status", "Status")),
    dispatchedAtUtc: toStringValue(pick(obj, "dispatchedAtUtc", "DispatchedAtUtc")) || void 0,
    deliveredAtUtc: toStringValue(pick(obj, "deliveredAtUtc", "DeliveredAtUtc")) || void 0,
    updatedAtUtc: toStringValue(pick(obj, "updatedAtUtc", "UpdatedAtUtc"))
  };
}
function normalizeOrder(raw) {
  const obj = asObject(raw);
  const itemsRaw = pick(obj, "items", "Items");
  const items = Array.isArray(itemsRaw) ? itemsRaw.map((item) => normalizeOrderItem(item)) : [];
  const shipmentsRaw = pick(obj, "shipments", "Shipments");
  const shipments = Array.isArray(shipmentsRaw) ? shipmentsRaw.map((item) => normalizeOrderShipment(item)) : [];
  return {
    id: toNumberValue(pick(obj, "id", "Id")),
    userId: toStringValue(pick(obj, "userId", "UserId")),
    shippingAddress: toStringValue(pick(obj, "shippingAddress", "ShippingAddress")),
    subtotalAmount: toNumberValue(pick(obj, "subtotalAmount", "SubtotalAmount")),
    shippingPrice: toNumberValue(pick(obj, "shippingPrice", "ShippingPrice")),
    discountPrice: toNumberValue(pick(obj, "discountPrice", "DiscountPrice")),
    totalAmount: toNumberValue(pick(obj, "totalAmount", "TotalAmount")),
    status: toOrderStatusValue(pick(obj, "status", "Status")),
    paymentStatus: toPaymentStatusValue(pick(obj, "paymentStatus", "PaymentStatus")),
    razorpayOrderId: toStringValue(pick(obj, "razorpayOrderId", "RazorpayOrderId")) || void 0,
    createdAtUtc: toStringValue(pick(obj, "createdAtUtc", "CreatedAtUtc")),
    updatedAtUtc: toStringValue(pick(obj, "updatedAtUtc", "UpdatedAtUtc")),
    items,
    shipments
  };
}
function normalizeProduct(raw) {
  const obj = asObject(raw);
  const shippingPrice = toNumberValue(pick(obj, "shippingPrice", "ShippingPrice"));
  const discountPrice = toNumberValue(pick(obj, "discountPrice", "DiscountPrice"));
  const gstTax = toNumberValue(pick(obj, "gstTax", "GstTax"));
  return {
    productId: toNumberValue(pick(obj, "productId", "ProductId")),
    title: toStringValue(pick(obj, "title", "Title")),
    productCategoryId: toNumberValue(pick(obj, "productCategoryId", "ProductCategoryId")),
    productCategoryName: toStringValue(pick(obj, "productCategoryName", "ProductCategoryName")),
    subcategoryId: toNumberValue(pick(obj, "subcategoryId", "SubcategoryId")) || void 0,
    logoFileNameBase64: toStringValue(pick(obj, "logoFileNameBase64", "LogoFileNameBase64")) || void 0,
    logoUrl: toStringValue(pick(obj, "logoUrl", "LogoUrl")) || void 0,
    productPreviewImagesBase64: toStringArray(pick(obj, "productPreviewImagesBase64", "ProductPreviewImagesBase64")),
    productPreviewImageUrls: toStringArray(pick(obj, "productPreviewImageUrls", "ProductPreviewImageUrls")),
    productPdfBase64: toStringValue(pick(obj, "productPdfBase64", "ProductPdfBase64")) || void 0,
    isApp: toBooleanValue(pick(obj, "isApp", "IsApp"), false),
    siteUrl: toStringValue(pick(obj, "siteUrl", "SiteUrl")) || void 0,
    softwareDriveUrl: toStringValue(pick(obj, "softwareDriveUrl", "SoftwareDriveUrl")) || void 0,
    shortDescription: toStringValue(pick(obj, "shortDescription", "ShortDescription")) || void 0,
    productDescription: toStringValue(pick(obj, "productDescription", "ProductDescription")) || void 0,
    features: toStringValue(pick(obj, "features", "Features")) || void 0,
    uniformity: toStringValue(pick(obj, "uniformity", "Uniformity")) || void 0,
    enhancedPerformance: toStringValue(pick(obj, "enhancedPerformance", "EnhancedPerformance")) || void 0,
    qualityImprovement: toStringValue(pick(obj, "qualityImprovement", "QualityImprovement")) || void 0,
    efficiency: toStringValue(pick(obj, "efficiency", "Efficiency")) || void 0,
    scope: toStringValue(pick(obj, "scope", "Scope")) || void 0,
    whatisit: toStringValue(pick(obj, "whatisit", "Whatisit")),
    keyFeatures: toStringValue(pick(obj, "keyFeatures", "KeyFeatures")),
    whereisused: toStringValue(pick(obj, "whereisused", "Whereisused")),
    youtubeVideoLink: toStringValue(pick(obj, "youtubeVideoLink", "YoutubeVideoLink")) || void 0,
    shippingPrice,
    discountPrice,
    gstTax,
    price: toNumberValue(pick(obj, "price", "Price")),
    sensorTypes: toStringArray(pick(obj, "sensorTypes", "SensorTypes")),
    interfaceTypes: toStringArray(pick(obj, "interfaceTypes", "InterfaceTypes")),
    isHomeBanner: toBooleanValue(pick(obj, "isHomeBanner", "IsHomeBanner"), false),
    isSmallBanner: toBooleanValue(pick(obj, "isSmallBanner", "IsSmallBanner"), false),
    showUserReviews: toBooleanValue(pick(obj, "showUserReviews", "ShowUserReviews"), false),
    showUserReviewForm: toBooleanValue(pick(obj, "showUserReviewForm", "ShowUserReviewForm"), false),
    isUpcoming: toBooleanValue(pick(obj, "isUpcoming", "IsUpcoming"), false),
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true),
    productPlans: mapProductPlans(pick(obj, "productPlans", "ProductPlans"))
  };
}
function normalizeProductReview(raw) {
  const obj = asObject(raw);
  return {
    productReviewId: toNumberValue(pick(obj, "productReviewId", "ProductReviewId")),
    productId: toNumberValue(pick(obj, "productId", "ProductId")),
    reviewer: toStringValue(pick(obj, "reviewer", "Reviewer")),
    rating: toNumberValue(pick(obj, "rating", "Rating")),
    reason: toStringValue(pick(obj, "reason", "Reason")),
    createdAtUtc: toStringValue(pick(obj, "createdAtUtc", "CreatedAtUtc"))
  };
}
function normalizeProductCategory(raw) {
  const obj = asObject(raw);
  return {
    productCategoryId: toNumberValue(pick(obj, "productCategoryId", "ProductCategoryId")),
    title: toStringValue(pick(obj, "title", "Title")),
    type: toStringValue(pick(obj, "type", "Type", "categoryType", "CategoryType"), "Product"),
    subcategoryId: toNumberValue(pick(obj, "subcategoryId", "SubcategoryId")) || void 0,
    whatWeOffer: toStringValue(pick(obj, "whatWeOffer", "WhatWeOffer")) || void 0,
    watchVideoLinks: toStringArray(pick(obj, "watchVideoLinks", "WatchVideoLinks")),
    downloadFiles: toStringArray(pick(obj, "downloadFiles", "DownloadFiles")),
    softwareFiles: toStringArray(pick(obj, "softwareFiles", "SoftwareFiles")),
    tools: toStringArray(pick(obj, "tools", "Tools")),
    imageBase64: toStringValue(pick(obj, "imageBase64", "ImageBase64")) || void 0,
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true)
  };
}
function normalizeProductSubcategory(raw) {
  const obj = asObject(raw);
  return {
    productSubcategoryId: toNumberValue(pick(obj, "productSubcategoryId", "ProductSubcategoryId")),
    title: toStringValue(pick(obj, "title", "Title")),
    productCategoryId: toNumberValue(pick(obj, "productCategoryId", "ProductCategoryId")),
    productCategoryName: toStringValue(pick(obj, "productCategoryName", "ProductCategoryName")),
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true)
  };
}
function normalizeUser(raw) {
  const obj = asObject(raw);
  return {
    id: toStringValue(pick(obj, "id", "Id")),
    employeeId: toNumberValue(pick(obj, "employeeId", "EmployeeId")) || void 0,
    email: toStringValue(pick(obj, "email", "Email")),
    alternateEmailId: toStringValue(pick(obj, "alternateEmailId", "AlternateEmailId")) || void 0,
    fullName: toStringValue(pick(obj, "fullName", "FullName")),
    profileImageDataUrl: toStringValue(pick(obj, "profileImageDataUrl", "ProfileImageDataUrl")) || void 0,
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true),
    isBlocked: toBooleanValue(pick(obj, "isBlocked", "IsBlocked"), false),
    lastLoginAtUtc: toStringValue(pick(obj, "lastLoginAtUtc", "LastLoginAtUtc")) || void 0,
    blockedAtUtc: toStringValue(pick(obj, "blockedAtUtc", "BlockedAtUtc")) || void 0,
    blockReason: toStringValue(pick(obj, "blockReason", "BlockReason")) || void 0,
    deleteRequestedAtUtc: toStringValue(pick(obj, "deleteRequestedAtUtc", "DeleteRequestedAtUtc")) || void 0,
    deleteScheduledAtUtc: toStringValue(pick(obj, "deleteScheduledAtUtc", "DeleteScheduledAtUtc")) || void 0,
    deletedAtUtc: toStringValue(pick(obj, "deletedAtUtc", "DeletedAtUtc")) || void 0,
    deleteConfirm: toBooleanValue(pick(obj, "deleteConfirm", "DeleteConfirm"), false),
    deactivatedAtUtc: toStringValue(pick(obj, "deactivatedAtUtc", "DeactivatedAtUtc")) || void 0,
    createdAtUtc: toStringValue(pick(obj, "createdAtUtc", "CreatedAtUtc")),
    roles: toStringArray(pick(obj, "roles", "Roles"))
  };
}
function normalizeNewsItem(raw) {
  const obj = asObject(raw);
  return {
    title: toStringValue(pick(obj, "title", "Title")),
    url: toStringValue(pick(obj, "url", "Url")),
    publishedAtUtc: toStringValue(pick(obj, "publishedAtUtc", "PublishedAtUtc")),
    source: toStringValue(pick(obj, "source", "Source")),
    summary: toStringValue(pick(obj, "summary", "Summary")) || void 0
  };
}
function normalizeUserAddress(raw) {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, "id", "Id")),
    userId: toStringValue(pick(obj, "userId", "UserId")),
    addressLine: toStringValue(pick(obj, "addressLine", "AddressLine")),
    area: toStringValue(pick(obj, "area", "Area")),
    landmark: toStringValue(pick(obj, "landmark", "Landmark")),
    countryId: toNumberValue(pick(obj, "countryId", "CountryId")),
    countryName: toStringValue(pick(obj, "countryName", "CountryName")),
    stateId: toNumberValue(pick(obj, "stateId", "StateId")),
    stateName: toStringValue(pick(obj, "stateName", "StateName")),
    pincode: toStringValue(pick(obj, "pincode", "Pincode")),
    isDefault: toBooleanValue(pick(obj, "isDefault", "IsDefault"), false),
    createdAtUtc: toStringValue(pick(obj, "createdAtUtc", "CreatedAtUtc")),
    updatedAtUtc: toStringValue(pick(obj, "updatedAtUtc", "UpdatedAtUtc"))
  };
}
function normalizeCareerSubmission(raw) {
  const obj = asObject(raw);
  return {
    careerSubmissionId: toNumberValue(pick(obj, "careerSubmissionId", "CareerSubmissionId")),
    fullName: toStringValue(pick(obj, "fullName", "FullName")),
    email: toStringValue(pick(obj, "email", "Email")),
    phone: toStringValue(pick(obj, "phone", "Phone")) || void 0,
    position: toStringValue(pick(obj, "position", "Position")),
    experienceYears: toNumberValue(pick(obj, "experienceYears", "ExperienceYears")),
    message: toStringValue(pick(obj, "message", "Message")) || void 0,
    isRead: toBooleanValue(pick(obj, "isRead", "IsRead"), false),
    readAtUtc: toStringValue(pick(obj, "readAtUtc", "ReadAtUtc")) || void 0,
    createdAtUtc: toStringValue(pick(obj, "createdAtUtc", "CreatedAtUtc")),
    resumeFileName: toStringValue(pick(obj, "resumeFileName", "ResumeFileName")) || void 0
  };
}
function normalizeAddressCountry(raw) {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, "id", "Id")),
    name: toStringValue(pick(obj, "name", "Name"))
  };
}
function normalizeAddressState(raw) {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, "id", "Id")),
    countryId: toNumberValue(pick(obj, "countryId", "CountryId")),
    name: toStringValue(pick(obj, "name", "Name"))
  };
}
function normalizeCancellation(raw) {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, "id", "Id")),
    orderId: toNumberValue(pick(obj, "orderId", "OrderId")),
    userId: toStringValue(pick(obj, "userId", "UserId")),
    reason: toStringValue(pick(obj, "reason", "Reason")),
    status: toNumberValue(pick(obj, "status", "Status")),
    reviewedByUserId: toStringValue(pick(obj, "reviewedByUserId", "ReviewedByUserId")) || void 0,
    reviewComment: toStringValue(pick(obj, "reviewComment", "ReviewComment")) || void 0,
    createdAtUtc: toStringValue(pick(obj, "createdAtUtc", "CreatedAtUtc")),
    reviewedAtUtc: toStringValue(pick(obj, "reviewedAtUtc", "ReviewedAtUtc")) || void 0
  };
}
function normalizeSoftwareApp(raw) {
  const obj = asObject(raw);
  return {
    softwareAppId: toNumberValue(pick(obj, "softwareAppId", "SoftwareAppId")),
    code: toStringValue(pick(obj, "code", "Code")),
    name: toStringValue(pick(obj, "name", "Name")),
    subtitle: toStringValue(pick(obj, "subtitle", "Subtitle")),
    description: toStringValue(pick(obj, "description", "Description")),
    category: toStringValue(pick(obj, "category", "Category")),
    price: toNumberValue(pick(obj, "price", "Price")),
    isNewRelease: toBooleanValue(pick(obj, "isNewRelease", "IsNewRelease"), false),
    isInstalled: toBooleanValue(pick(obj, "isInstalled", "IsInstalled"), false),
    iconBackground: toStringValue(pick(obj, "iconBackground", "IconBackground")) || void 0,
    iconGlyph: toStringValue(pick(obj, "iconGlyph", "IconGlyph")) || void 0,
    heroBackground: toStringValue(pick(obj, "heroBackground", "HeroBackground")) || void 0,
    heroKicker: toStringValue(pick(obj, "heroKicker", "HeroKicker")) || void 0,
    licenseStartOn: toStringValue(pick(obj, "licenseStartOn", "LicenseStartOn")) || void 0,
    licenseEndOn: toStringValue(pick(obj, "licenseEndOn", "LicenseEndOn")) || void 0,
    isLicenseExpired: toBooleanValue(pick(obj, "isLicenseExpired", "IsLicenseExpired"), false),
    siteUrl: toStringValue(pick(obj, "siteUrl", "SiteUrl", "launchUrl", "LaunchUrl")) || void 0,
    launchUrl: toStringValue(pick(obj, "launchUrl", "LaunchUrl")) || void 0,
    planType: toStringValue(pick(obj, "planType", "PlanType")) || void 0,
    licenseCount: toNumberValue(pick(obj, "licenseCount", "LicenseCount")) || void 0,
    appPlanKey: toStringValue(pick(obj, "appPlanKey", "AppPlanKey")) || void 0
  };
}
function normalizeTenantType(raw) {
  const obj = asObject(raw);
  const rawCode = toStringValue(pick(obj, "code", "Code")).toUpperCase();
  const normalizedCode = rawCode === "ENTERPRISE" ? TENANT_TYPE_USER_CODE : rawCode;
  const normalizedName = normalizedCode === TENANT_TYPE_ADMIN_CODE ? "Admin" : normalizedCode === TENANT_TYPE_USER_CODE ? "User" : normalizedCode === TENANT_TYPE_BUSINESS_CODE ? "Business" : toStringValue(pick(obj, "name", "Name"));
  return {
    tenantTypeId: toNumberValue(pick(obj, "tenantTypeId", "TenantTypeId")),
    code: normalizedCode,
    name: normalizedName,
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true)
  };
}
function normalizeTenantCountry(raw) {
  const obj = asObject(raw);
  return {
    countryId: toNumberValue(pick(obj, "countryId", "CountryId")),
    code: toStringValue(pick(obj, "code", "Code")),
    name: toStringValue(pick(obj, "name", "Name")),
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true)
  };
}
function normalizeTenantState(raw) {
  const obj = asObject(raw);
  return {
    stateId: toNumberValue(pick(obj, "stateId", "StateId")),
    countryId: toNumberValue(pick(obj, "countryId", "CountryId")),
    name: toStringValue(pick(obj, "name", "Name")),
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true)
  };
}
function normalizeTenantTimeZone(raw) {
  const obj = asObject(raw);
  return {
    timeZoneId: toNumberValue(pick(obj, "timeZoneId", "TimeZoneId")),
    name: toStringValue(pick(obj, "name", "Name")),
    utcOffset: toStringValue(pick(obj, "utcOffset", "UtcOffset")) || void 0,
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true)
  };
}
function normalizeTenantLookup(raw) {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, "id", "Id")),
    name: toStringValue(pick(obj, "name", "Name"))
  };
}
function normalizeTenantAddress(raw) {
  const obj = asObject(raw);
  return {
    addressId: toNumberValue(pick(obj, "addressId", "AddressId")),
    tenantId: toNumberValue(pick(obj, "tenantId", "TenantId")),
    fullName: toStringValue(pick(obj, "fullName", "FullName")),
    line1: toStringValue(pick(obj, "line1", "Line1")),
    line2: toStringValue(pick(obj, "line2", "Line2")) || void 0,
    landmark: toStringValue(pick(obj, "landmark", "Landmark")) || void 0,
    email: toStringValue(pick(obj, "email", "Email")),
    phone: toStringValue(pick(obj, "phone", "Phone")),
    countryId: toNumberValue(pick(obj, "countryId", "CountryId")),
    stateId: toNumberValue(pick(obj, "stateId", "StateId")),
    town: toStringValue(pick(obj, "town", "Town")),
    pincode: toStringValue(pick(obj, "pincode", "Pincode"))
  };
}
function normalizeTenantUser(raw) {
  const obj = asObject(raw);
  return {
    userId: toNumberValue(pick(obj, "userId", "UserId")),
    tenantId: toNumberValue(pick(obj, "tenantId", "TenantId")),
    employeeId: toNumberValue(pick(obj, "employeeId", "EmployeeId")) || void 0,
    firstName: toStringValue(pick(obj, "firstName", "FirstName")),
    lastName: toStringValue(pick(obj, "lastName", "LastName")) || void 0,
    displayName: toStringValue(pick(obj, "displayName", "DisplayName")),
    userName: toStringValue(pick(obj, "userName", "UserName")),
    phone: toStringValue(pick(obj, "phone", "Phone")) || void 0,
    countryId: toNumberValue(pick(obj, "countryId", "CountryId")) || void 0,
    timeZoneId: toNumberValue(pick(obj, "timeZoneId", "TimeZoneId")) || void 0,
    isAdmin: toBooleanValue(pick(obj, "isAdmin", "IsAdmin"), false),
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true),
    isEmailVerified: toBooleanValue(pick(obj, "isEmailVerified", "IsEmailVerified"), false),
    createdOn: toStringValue(pick(obj, "createdOn", "CreatedOn"))
  };
}
function normalizeTenantDetail(raw) {
  const obj = asObject(raw);
  const addressesRaw = pick(obj, "addresses", "Addresses");
  const usersRaw = pick(obj, "users", "Users");
  return {
    tenantId: toNumberValue(pick(obj, "tenantId", "TenantId")),
    tenantTypeId: toNumberValue(pick(obj, "tenantTypeId", "TenantTypeId")),
    tenantGuid: toStringValue(pick(obj, "tenantGuid", "TenantGuid")),
    organization: toStringValue(pick(obj, "organization", "Organization")) || void 0,
    contactName: toStringValue(pick(obj, "contactName", "ContactName")),
    phone: toStringValue(pick(obj, "phone", "Phone")) || void 0,
    email: toStringValue(pick(obj, "email", "Email")),
    countryId: toNumberValue(pick(obj, "countryId", "CountryId")),
    dbserver: toStringValue(pick(obj, "dbserver", "Dbserver")),
    dbname: toStringValue(pick(obj, "dbname", "Dbname")),
    dbusername: toStringValue(pick(obj, "dbusername", "Dbusername")),
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true),
    addresses: Array.isArray(addressesRaw) ? addressesRaw.map((item) => normalizeTenantAddress(item)) : [],
    users: Array.isArray(usersRaw) ? usersRaw.map((item) => normalizeTenantUser(item)) : []
  };
}
function mapAuthResponse(raw) {
  const obj = asObject(raw);
  return {
    token: toStringValue(pick(obj, "token", "Token")),
    userId: toNumberValue(pick(obj, "userId", "UserId")),
    email: toStringValue(pick(obj, "email", "Email")),
    fullName: toStringValue(pick(obj, "fullName", "FullName")),
    roles: toStringArray(pick(obj, "roles", "Roles")),
    profileImageDataUrl: toStringValue(pick(obj, "profileImageDataUrl", "ProfileImageDataUrl")) || void 0,
    requiresTwoFactor: toBooleanValue(pick(obj, "requiresTwoFactor", "RequiresTwoFactor"), false),
    twoFactorToken: toStringValue(pick(obj, "twoFactorToken", "TwoFactorToken")) || void 0,
    twoFactorMethod: toStringValue(pick(obj, "twoFactorMethod", "TwoFactorMethod")) || void 0
  };
}
function mapTwoFactorSecurityStatus(raw) {
  const obj = asObject(raw);
  return {
    twoFactorEnabled: toBooleanValue(pick(obj, "twoFactorEnabled", "TwoFactorEnabled"), false),
    twoFactorMethod: toStringValue(pick(obj, "twoFactorMethod", "TwoFactorMethod")) || void 0,
    email: toStringValue(pick(obj, "email", "Email")),
    maskedEmail: toStringValue(pick(obj, "maskedEmail", "MaskedEmail"))
  };
}
function mapOrders(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeOrder(item)) : [];
}
function mapOrder(raw) {
  return normalizeOrder(raw);
}
function mapProducts(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeProduct(item)) : [];
}
function mapProduct(raw) {
  return normalizeProduct(raw);
}
function mapProductReviews(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeProductReview(item)) : [];
}
function mapProductReview(raw) {
  return normalizeProductReview(raw);
}
function mapProductCategories(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeProductCategory(item)) : [];
}
function mapProductCategory(raw) {
  return normalizeProductCategory(raw);
}
function mapProductSubcategories(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeProductSubcategory(item)) : [];
}
function mapProductSubcategory(raw) {
  return normalizeProductSubcategory(raw);
}
function mapUsers(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeUser(item)) : [];
}
function mapUser(raw) {
  return normalizeUser(raw);
}
function mapUserAddresses(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeUserAddress(item)) : [];
}
function mapCareerSubmission(raw) {
  return normalizeCareerSubmission(raw);
}
function mapCareerSubmissions(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeCareerSubmission(item)) : [];
}
function mapUserAddress(raw) {
  return normalizeUserAddress(raw);
}
function mapAddressCountries(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeAddressCountry(item)) : [];
}
function mapAddressStates(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeAddressState(item)) : [];
}
function mapNews(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeNewsItem(item)) : [];
}
function mapCancellation(raw) {
  return normalizeCancellation(raw);
}
function mapCancellations(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeCancellation(item)) : [];
}
function normalizeProductPlan(raw) {
  const obj = asObject(raw);
  const discount = toOptionalNumberValue(pick(obj, "discount", "Discount"));
  const groupPlanMonth = toOptionalNumberValue(pick(obj, "groupPlanMonth", "GroupPlanMonth"));
  const groupPlanPrice = toOptionalNumberValue(pick(obj, "groupPlanPrice", "GroupPlanPrice"));
  const groupNoOfLicenses = toOptionalNumberValue(pick(obj, "groupNoOfLicenses", "GroupNoOfLicenses"));
  const planPointsRaw = pick(obj, "planPoints", "PlanPoints");
  const planPoints = Array.isArray(planPointsRaw) ? planPointsRaw.map((point) => toStringValue(point).trim()).filter(Boolean) : [];
  return {
    productPlanId: toNumberValue(pick(obj, "productPlanId", "ProductPlanId")),
    productId: toNumberValue(pick(obj, "productId", "ProductId")),
    planType: String(pick(obj, "planType", "PlanType") ?? "Individual").toLowerCase() === "group" ? "Group" : "Individual",
    durationInMonths: toNumberValue(pick(obj, "durationInMonths", "DurationInMonths")),
    noOfLicensesAssigned: Math.max(1, toNumberValue(pick(obj, "noOfLicensesAssigned", "NoOfLicensesAssigned"), 1)),
    price: toNumberValue(pick(obj, "price", "Price")),
    discount,
    groupPlanMonth,
    groupPlanPrice,
    groupNoOfLicenses,
    freePlan: toBooleanValue(pick(obj, "freePlan", "FreePlan"), false),
    freeMonth: toOptionalNumberValue(pick(obj, "freeMonth", "FreeMonth")),
    planPoints,
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true)
  };
}
function normalizeSubscription(raw) {
  const obj = asObject(raw);
  const noOfLicensesAssigned = Math.max(
    1,
    toNumberValue(
      pick(obj, "noOfLicensesAssigned", "NoOfLicensesAssigned", "noOfLicenses", "NoOfLicenses"),
      1
    )
  );
  return {
    subscriptionId: toNumberValue(pick(obj, "subscriptionId", "SubscriptionId")),
    tenantId: toNumberValue(pick(obj, "tenantId", "TenantId")),
    productId: toNumberValue(pick(obj, "productId", "ProductId")),
    productTitle: toStringValue(pick(obj, "productTitle", "ProductTitle")),
    productPlanId: toNumberValue(pick(obj, "productPlanId", "ProductPlanId")),
    durationInMonths: toNumberValue(pick(obj, "durationInMonths", "DurationInMonths")),
    noOfLicenses: toNumberValue(pick(obj, "noOfLicenses", "NoOfLicenses")),
    noOfLicensesAssigned,
    planType: toStringValue(pick(obj, "planType", "PlanType")) || void 0,
    licenseBundleName: toStringValue(pick(obj, "licenseBundleName", "LicenseBundleName")) || void 0,
    startOn: toStringValue(pick(obj, "startOn", "StartOn")),
    expiredOn: toStringValue(pick(obj, "expiredOn", "ExpiredOn")),
    isExpired: toBooleanValue(pick(obj, "isExpired", "IsExpired"), false),
    isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true),
    paymentId: toNumberValue(pick(obj, "paymentId", "PaymentId")) || void 0,
    razorPayPaymentId: toStringValue(pick(obj, "razorPayPaymentId", "RazorPayPaymentId")) || void 0,
    createdBy: toNumberValue(pick(obj, "createdBy", "CreatedBy")) || void 0,
    cancelAtPeriodEnd: toBooleanValue(pick(obj, "cancelAtPeriodEnd", "CancelAtPeriodEnd"), false),
    cancelledOn: toStringValue(pick(obj, "cancelledOn", "CancelledOn")) || void 0,
    logoUrl: toStringValue(pick(obj, "logoUrl", "LogoUrl")) || void 0
  };
}
function mapSoftwareApps(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeSoftwareApp(item)) : [];
}
function mapProductPlans(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeProductPlan(item)) : [];
}
function mapSubscriptions(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeSubscription(item)) : [];
}
function mapSubscription(raw) {
  return normalizeSubscription(raw);
}
function mapTenantTypes(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((item) => normalizeTenantType(item)).filter((item) => allowedTenantTypeCodes.has(item.code.toUpperCase())).sort((a, b) => {
    const aRank = a.code.toUpperCase() === TENANT_TYPE_ADMIN_CODE ? 0 : 1;
    const bRank = b.code.toUpperCase() === TENANT_TYPE_ADMIN_CODE ? 0 : 1;
    if (aRank !== bRank) {
      return aRank - bRank;
    }
    return a.name.localeCompare(b.name);
  });
}
function mapTenantCountries(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeTenantCountry(item)) : [];
}
function mapTenantStates(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeTenantState(item)) : [];
}
function mapTenantTimeZones(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeTenantTimeZone(item)) : [];
}
function mapTenantLookups(raw) {
  return Array.isArray(raw) ? raw.map((item) => normalizeTenantLookup(item)) : [];
}
function mapTenantDetail(raw) {
  return normalizeTenantDetail(raw);
}
function mapDepartments(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      departmentId: toNumberValue(pick(obj, "departmentId", "DepartmentId")),
      name: toStringValue(pick(obj, "name", "Name")),
      isActive: toBooleanValue(pick(obj, "isActive", "IsActive"))
    };
  });
}
function mapDesignations(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      designationId: toNumberValue(pick(obj, "designationId", "DesignationId")),
      name: toStringValue(pick(obj, "name", "Name")),
      isActive: toBooleanValue(pick(obj, "isActive", "IsActive"))
    };
  });
}
function mapLocations(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      locationId: toNumberValue(pick(obj, "locationId", "LocationId")),
      name: toStringValue(pick(obj, "name", "Name")),
      addressLine1: toStringValue(pick(obj, "addressLine1", "AddressLine1")),
      city: toStringValue(pick(obj, "city", "City")) || void 0,
      isActive: toBooleanValue(pick(obj, "isActive", "IsActive"))
    };
  });
}
function mapOrgUsers(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      userId: toNumberValue(pick(obj, "userId", "UserId")),
      tenantUserId: toNumberValue(pick(obj, "tenantUserId", "TenantUserId")),
      firstName: toStringValue(pick(obj, "firstName", "FirstName")),
      lastName: toStringValue(pick(obj, "lastName", "LastName")) || void 0,
      isActive: toBooleanValue(pick(obj, "isActive", "IsActive"))
    };
  });
}
function mapDevices(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      deviceId: toNumberValue(pick(obj, "deviceId", "DeviceId")),
      name: toStringValue(pick(obj, "name", "Name")),
      uid: toStringValue(pick(obj, "uid", "Uid")),
      createdBy: toNumberValue(pick(obj, "createdBy", "CreatedBy")),
      isActive: toBooleanValue(pick(obj, "isActive", "IsActive"))
    };
  });
}
function mapVariables(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      variableId: toNumberValue(pick(obj, "variableId", "VariableId")),
      deviceId: toNumberValue(pick(obj, "deviceId", "DeviceId")),
      name: toStringValue(pick(obj, "name", "Name")),
      createdBy: toNumberValue(pick(obj, "createdBy", "CreatedBy")),
      isActive: toBooleanValue(pick(obj, "isActive", "IsActive"))
    };
  });
}
function mapEmployees(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      empId: toNumberValue(pick(obj, "empId", "EmpId")),
      tenantUserId: toNumberValue(pick(obj, "tenantUserId", "TenantUserId")) || void 0,
      empCode: toStringValue(pick(obj, "empCode", "EmpCode")),
      firstName: toStringValue(pick(obj, "firstName", "FirstName")),
      lastName: toStringValue(pick(obj, "lastName", "LastName")) || void 0,
      primaryEmail: toStringValue(pick(obj, "primaryEmail", "PrimaryEmail")),
      departmentId: toNumberValue(pick(obj, "departmentId", "DepartmentId")),
      designationId: toNumberValue(pick(obj, "designationId", "DesignationId")),
      siteId: toNumberValue(pick(obj, "siteId", "SiteId", "locationId", "LocationId")),
      password: toStringValue(pick(obj, "password", "Password")) || void 0,
      confirmPassword: toStringValue(pick(obj, "confirmPassword", "ConfirmPassword")) || void 0,
      profileImageDataUrl: toStringValue(pick(obj, "profileImageDataUrl", "ProfileImageDataUrl")) || void 0,
      isActive: toBooleanValue(pick(obj, "isActive", "IsActive"))
    };
  });
}
function mapSites(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      siteId: toNumberValue(pick(obj, "siteId", "SiteId", "locationId", "LocationId")),
      name: toStringValue(pick(obj, "name", "Name")),
      addressLine1: toStringValue(pick(obj, "addressLine1", "AddressLine1")),
      city: toStringValue(pick(obj, "city", "City")) || void 0,
      isActive: toBooleanValue(pick(obj, "isActive", "IsActive"))
    };
  });
}
function mapAssignLicenses(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    const allowedLicenses = Math.max(0, toNumberValue(pick(obj, "allowedLicenses", "AllowedLicenses")));
    const assignedLicenses = Math.max(0, toNumberValue(pick(obj, "assignedLicenses", "AssignedLicenses")));
    const remainingLicensesRaw = toNumberValue(pick(obj, "remainingLicenses", "RemainingLicenses"));
    const remainingLicenses = Math.max(0, Number.isFinite(remainingLicensesRaw) ? remainingLicensesRaw : allowedLicenses - assignedLicenses);
    return {
      assignLicenseId: toNumberValue(pick(obj, "assignLicenseId", "AssignLicenseId")),
      tenantUserId: toNumberValue(pick(obj, "tenantUserId", "TenantUserId")),
      empId: toNumberValue(pick(obj, "empId", "EmpId")) || void 0,
      subscriptionId: toNumberValue(pick(obj, "subscriptionId", "SubscriptionId")),
      groupId: toNumberValue(pick(obj, "groupId", "GroupId")) || void 0,
      isActive: toBooleanValue(pick(obj, "isActive", "IsActive")),
      assignedOn: toStringValue(pick(obj, "assignedOn", "AssignedOn")),
      allowedLicenses,
      assignedLicenses,
      remainingLicenses,
      empCode: toStringValue(pick(obj, "empCode", "EmpCode")) || void 0,
      employeeName: toStringValue(pick(obj, "employeeName", "EmployeeName")) || void 0,
      employeeEmail: toStringValue(pick(obj, "employeeEmail", "EmployeeEmail")) || void 0,
      productTitle: toStringValue(pick(obj, "productTitle", "ProductTitle")) || void 0,
      planType: toStringValue(pick(obj, "planType", "PlanType")) || void 0,
      licenseBundleName: toStringValue(pick(obj, "licenseBundleName", "LicenseBundleName")) || void 0
    };
  });
}
function mapAssignLicensePageData(raw) {
  const obj = asObject(raw);
  return {
    groups: mapGroups(pick(obj, "groups", "Groups")),
    members: mapEmployees(pick(obj, "members", "Members")),
    licenses: mapSubscriptions(pick(obj, "licenses", "Licenses")),
    assignments: mapAssignLicenses(pick(obj, "assignments", "Assignments")),
    generatedAtUtc: toStringValue(pick(obj, "generatedAtUtc", "GeneratedAtUtc"))
  };
}
function mapRazorpayOrder(raw) {
  const obj = asObject(raw);
  return {
    key: toStringValue(pick(obj, "key", "Key")),
    orderId: toNumberValue(pick(obj, "orderId", "OrderId")),
    razorpayOrderId: toStringValue(pick(obj, "razorpayOrderId", "RazorpayOrderId")),
    amount: toNumberValue(pick(obj, "amount", "Amount")),
    currency: toStringValue(pick(obj, "currency", "Currency"))
  };
}
function mapMessage(raw) {
  const obj = asObject(raw);
  const message = toStringValue(pick(obj, "message", "Message"));
  return { message: message || "Success" };
}
function mapGroupLicenseAssignResult(raw) {
  const obj = asObject(raw);
  return {
    groupId: toNumberValue(pick(obj, "groupId", "GroupId")),
    groupName: toStringValue(pick(obj, "groupName", "GroupName")),
    subscriptionId: toNumberValue(pick(obj, "subscriptionId", "SubscriptionId")),
    requestedUsers: toNumberValue(pick(obj, "requestedUsers", "RequestedUsers")),
    assignedUsers: toNumberValue(pick(obj, "assignedUsers", "AssignedUsers")),
    skippedUsers: toNumberValue(pick(obj, "skippedUsers", "SkippedUsers")),
    remainingLicenses: toNumberValue(pick(obj, "remainingLicenses", "RemainingLicenses"))
  };
}
function mapGroups(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      groupId: toNumberValue(pick(obj, "groupId", "GroupId")),
      name: toStringValue(pick(obj, "name", "Name")),
      about: toStringValue(pick(obj, "about", "About")),
      privacy: toStringValue(pick(obj, "privacy", "Privacy"), "closed"),
      color: toStringValue(pick(obj, "color", "Color")) || void 0,
      groupPhotoDataUrl: toStringValue(pick(obj, "groupPhotoDataUrl", "GroupPhotoDataUrl")) || void 0,
      requireAdminApproval: toBooleanValue(pick(obj, "requireAdminApproval", "RequireAdminApproval"), true),
      muteByDefault: toBooleanValue(pick(obj, "muteByDefault", "MuteByDefault"), false),
      messagePermission: toStringValue(pick(obj, "messagePermission", "MessagePermission"), "all-members") === "admins-only" ? "admins-only" : "all-members",
      isActive: toBooleanValue(pick(obj, "isActive", "IsActive"), true),
      createdByUserId: toNumberValue(pick(obj, "createdByUserId", "CreatedByUserId")) || void 0,
      ownerUserId: toNumberValue(pick(obj, "ownerUserId", "OwnerUserId")) || void 0,
      createdOnUtc: toStringValue(pick(obj, "createdOnUtc", "CreatedOnUtc")) || void 0,
      unreadCount: toNumberValue(pick(obj, "unreadCount", "UnreadCount")),
      adminEmployeeIds: toNumberArray(pick(obj, "adminEmployeeIds", "AdminEmployeeIds")),
      memberEmployeeIds: toNumberArray(pick(obj, "memberEmployeeIds", "MemberEmployeeIds")),
      memberTenantUserIds: toNumberArray(pick(obj, "memberTenantUserIds", "MemberTenantUserIds")),
      pendingInviteEmployeeIds: toNumberArray(pick(obj, "pendingInviteEmployeeIds", "PendingInviteEmployeeIds")),
      employeeCount: toNumberValue(pick(obj, "employeeCount", "EmployeeCount")),
      pendingInvites: toNumberValue(pick(obj, "pendingInvites", "PendingInvites")),
      canManageMembers: toBooleanValue(pick(obj, "canManageMembers", "CanManageMembers"), false),
      lastActivityAtUtc: toStringValue(pick(obj, "lastActivityAtUtc", "LastActivityAtUtc")) || void 0,
      lastMessagePreview: toStringValue(pick(obj, "lastMessagePreview", "LastMessagePreview")) || void 0,
      parentOrganizationGroupId: toNumberValue(pick(obj, "parentOrganizationGroupId", "ParentOrganizationGroupId")) || void 0,
      memberJoinedAtUtc: toStringValue(pick(obj, "memberJoinedAtUtc", "MemberJoinedAtUtc")) || void 0,
      memberUsers: (Array.isArray(pick(obj, "memberUsers", "MemberUsers")) ? pick(obj, "memberUsers", "MemberUsers") : []).map((item2) => {
        const member = asObject(item2);
        return {
          employeeId: toNumberValue(pick(member, "employeeId", "EmployeeId")),
          tenantUserId: toNumberValue(pick(member, "tenantUserId", "TenantUserId"))
        };
      }).filter((item2) => item2.employeeId > 0 && item2.tenantUserId > 0)
    };
  });
}
function mapGroupInvites(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      userInviteId: toNumberValue(pick(obj, "userInviteId", "UserInviteId")),
      groupId: toNumberValue(pick(obj, "groupId", "GroupId")),
      groupName: toStringValue(pick(obj, "groupName", "GroupName")),
      email: toStringValue(pick(obj, "email", "Email")),
      createdOn: toStringValue(pick(obj, "createdOn", "CreatedOn")),
      isAccepted: toBooleanValue(pick(obj, "isAccepted", "IsAccepted"), false),
      invitedBy: toStringValue(pick(obj, "invitedBy", "InvitedBy"))
    };
  });
}
function mapGroupInvite(raw) {
  return mapGroupInvites([raw])[0];
}
function mapEmailSendResult(raw) {
  const obj = asObject(raw);
  const sent = toBooleanValue(pick(obj, "sent", "Sent"), false);
  const reason = toStringValue(pick(obj, "reason", "Reason"));
  const error = toStringValue(pick(obj, "error", "Error"));
  return __spreadValues({ sent, reason: reason || "" }, error ? { error } : {});
}
function toRegisterPayload(fullName, email, alternateEmailId, password, profileImageDataUrl) {
  return {
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    alternateEmailId: alternateEmailId?.trim().toLowerCase() || void 0,
    password,
    profileImageDataUrl: profileImageDataUrl || void 0,
    tenantTypeCode: TENANT_TYPE_USER_CODE
  };
}
function toLoginPayload(email, password) {
  return {
    email: email.trim().toLowerCase(),
    password
  };
}
function toGoogleAuthPayload(idToken) {
  return { idToken: idToken.trim() };
}
function toCheckoutPayload(shippingAddress, shippingAddressId, shippingPrice, discountPrice, items) {
  return {
    shippingAddress: shippingAddress.trim() || void 0,
    shippingAddressId: shippingAddressId ?? void 0,
    shippingPrice: Number(shippingPrice),
    discountPrice: Number(discountPrice),
    items: items.map((item) => ({
      productId: Number(item.productId),
      productPlanId: Number.isFinite(Number(item.productPlanId)) && Number(item.productPlanId) > 0 ? Number(item.productPlanId) : void 0,
      quantity: Number(item.quantity),
      isGroupPlan: item.isGroupPlan === true
    }))
  };
}
function toProductPayload(payload) {
  return {
    title: payload.title.trim(),
    productCategoryId: Number(payload.productCategoryId),
    subcategoryId: payload.subcategoryId ? Number(payload.subcategoryId) : void 0,
    logoFileNameBase64: payload.logoFileNameBase64?.trim() || void 0,
    productPreviewImagesBase64: (payload.productPreviewImagesBase64 ?? []).map((item) => item.trim()).filter(Boolean),
    productPdfBase64: payload.productPdfBase64?.trim() || void 0,
    isApp: typeof payload.isApp === "boolean" ? !!payload.isApp : void 0,
    siteUrl: payload.siteUrl?.trim() || void 0,
    softwareDriveUrl: payload.softwareDriveUrl?.trim() || void 0,
    shortDescription: payload.shortDescription?.trim() || void 0,
    productDescription: payload.productDescription?.trim() || void 0,
    features: payload.features?.trim() || void 0,
    uniformity: payload.uniformity?.trim() || void 0,
    enhancedPerformance: payload.enhancedPerformance?.trim() || void 0,
    qualityImprovement: payload.qualityImprovement?.trim() || void 0,
    efficiency: payload.efficiency?.trim() || void 0,
    scope: payload.scope?.trim() || void 0,
    whatisit: payload.whatisit.trim(),
    keyFeatures: payload.keyFeatures.trim(),
    whereisused: payload.whereisused.trim(),
    youtubeVideoLink: payload.youtubeVideoLink?.trim() || void 0,
    shippingPrice: Number(payload.shippingPrice),
    gstTax: Number(payload.gstTax),
    sensorTypes: payload.sensorTypes.map((item) => item.trim()).filter(Boolean),
    interfaceTypes: payload.interfaceTypes.map((item) => item.trim()).filter(Boolean),
    isUpcoming: !!payload.isUpcoming,
    isActive: payload.isActive
  };
}
function toProductCategoryPayload(payload) {
  return {
    title: payload.title.trim(),
    type: payload.type?.trim() || payload.categoryType?.trim() || void 0,
    categoryType: payload.type?.trim() || payload.categoryType?.trim() || void 0,
    subcategoryId: payload.subcategoryId ? Number(payload.subcategoryId) : void 0,
    whatWeOffer: payload.whatWeOffer?.trim() || void 0,
    isActive: !!payload.isActive,
    imageBase64: payload.imageBase64?.trim() || void 0,
    watchVideoLinks: (payload.watchVideoLinks ?? []).map((item) => item.trim()).filter(Boolean),
    downloadFiles: (payload.downloadFiles ?? []).map((item) => item.trim()).filter(Boolean),
    softwareFiles: (payload.softwareFiles ?? []).map((item) => item.trim()).filter(Boolean),
    tools: (payload.tools ?? []).map((item) => item.trim()).filter(Boolean)
  };
}
function toUserUpdatePayload(payload) {
  return {
    fullName: payload.fullName.trim(),
    alternateEmailId: payload.alternateEmailId?.trim().toLowerCase() || void 0,
    isActive: !!payload.isActive,
    role: payload.role === "Admin" ? "Admin" : "User",
    isBlocked: payload.isBlocked,
    blockReason: payload.blockReason?.trim() || void 0
  };
}
function toUserCreatePayload(payload) {
  return {
    fullName: payload.fullName.trim(),
    email: payload.email.trim().toLowerCase(),
    alternateEmailId: payload.alternateEmailId?.trim().toLowerCase() || void 0,
    password: payload.password,
    role: payload.role === "Admin" ? "Admin" : "User",
    isBlocked: payload.isBlocked,
    blockReason: payload.blockReason?.trim() || void 0
  };
}
function toResetPasswordPayload(newPassword) {
  return { newPassword: newPassword.trim() };
}
function toProfilePayload(payload) {
  return {
    fullName: payload.fullName.trim(),
    profileImageDataUrl: payload.profileImageDataUrl || void 0
  };
}
function toUserAddressPayload(payload) {
  return {
    addressLine: payload.addressLine.trim(),
    area: payload.area.trim(),
    landmark: payload.landmark.trim(),
    countryId: Number(payload.countryId),
    stateId: Number(payload.stateId),
    pincode: payload.pincode.trim(),
    isDefault: !!payload.isDefault
  };
}
function toRazorpayOrderPayload(orderId) {
  return { orderId: Number(orderId) };
}
function toRazorpayVerifyPayload(payload) {
  return {
    orderId: Number(payload.orderId),
    razorpayOrderId: payload.razorpayOrderId,
    razorpayPaymentId: payload.razorpayPaymentId,
    razorpaySignature: payload.razorpaySignature
  };
}
function toCancellationRequestPayload(reason) {
  return { reason: reason.trim() };
}
function toCancellationReviewPayload(status, reviewComment) {
  return {
    status: Number(status),
    reviewComment: reviewComment?.trim() || void 0
  };
}

// src/app/core/auth.service.ts
var TOKEN_KEY = "prista_token";
var ROLES_KEY = "prista_roles";
var USER_KEY = "prista_user";
var USER_IMAGE_KEY = "prista_user_image";
var USER_EMAIL_KEY = "prista_user_email";
var USER_ID_KEY = "prista_user_id";
var FORCED_STANDARD_USER_EMAIL = "padhmavignesh99@gmail.com";
function storageGet(key) {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}
function storageSet(key, value) {
  try {
    if (typeof localStorage !== "undefined")
      localStorage.setItem(key, value);
  } catch {
  }
}
function storageRemove(key) {
  try {
    if (typeof localStorage !== "undefined")
      localStorage.removeItem(key);
  } catch {
  }
}
function storedRoles() {
  try {
    return JSON.parse(storageGet(ROLES_KEY) ?? "[]");
  } catch {
    return [];
  }
}
function isNativeClient() {
  return typeof window !== "undefined" && Capacitor.isNativePlatform();
}
var AuthService = class _AuthService {
  constructor(http) {
    this.http = http;
    if (!isNativeClient())
      storageRemove(TOKEN_KEY);
  }
  http;
  tokenSignal = signal(
    isNativeClient() ? storageGet(TOKEN_KEY) : null,
    ...ngDevMode ? [{ debugName: "tokenSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  authenticatedSignal = signal(
    isNativeClient() ? !!storageGet(TOKEN_KEY) : !!storageGet(USER_EMAIL_KEY),
    ...ngDevMode ? [{ debugName: "authenticatedSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  rolesSignal = signal(
    storedRoles(),
    ...ngDevMode ? [{ debugName: "rolesSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  userSignal = signal(
    storageGet(USER_KEY) ?? "",
    ...ngDevMode ? [{ debugName: "userSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  userEmailSignal = signal(
    storageGet(USER_EMAIL_KEY) ?? "",
    ...ngDevMode ? [{ debugName: "userEmailSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  userImageSignal = signal(
    storageGet(USER_IMAGE_KEY) ?? "",
    ...ngDevMode ? [{ debugName: "userImageSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  userIdSignal = signal(
    Number(storageGet(USER_ID_KEY)) || 0,
    ...ngDevMode ? [{ debugName: "userIdSignal" }] : (
      /* istanbul ignore next */
      []
    )
  );
  isAuthenticated = computed(
    () => this.authenticatedSignal(),
    ...ngDevMode ? [{ debugName: "isAuthenticated" }] : (
      /* istanbul ignore next */
      []
    )
  );
  isAdmin = computed(
    () => this.rolesSignal().some((r) => r.toLowerCase() === "admin"),
    ...ngDevMode ? [{ debugName: "isAdmin" }] : (
      /* istanbul ignore next */
      []
    )
  );
  currentUser = computed(
    () => this.userSignal(),
    ...ngDevMode ? [{ debugName: "currentUser" }] : (
      /* istanbul ignore next */
      []
    )
  );
  currentUserEmail = computed(
    () => this.userEmailSignal(),
    ...ngDevMode ? [{ debugName: "currentUserEmail" }] : (
      /* istanbul ignore next */
      []
    )
  );
  currentUserImage = computed(
    () => this.userImageSignal(),
    ...ngDevMode ? [{ debugName: "currentUserImage" }] : (
      /* istanbul ignore next */
      []
    )
  );
  currentUserId = computed(
    () => this.userIdSignal() || this.resolveUserIdFromToken(this.tokenSignal()),
    ...ngDevMode ? [{ debugName: "currentUserId" }] : (
      /* istanbul ignore next */
      []
    )
  );
  register(fullName, email, alternateEmailId, password, profileImageDataUrl) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/register`, toRegisterPayload(fullName, email, alternateEmailId, password, profileImageDataUrl)).pipe(map((res) => mapAuthResponse(res)));
  }
  login(email, password) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/login`, toLoginPayload(email, password)).pipe(map((res) => mapAuthResponse(res))).pipe(tap((res) => this.setSession(res)));
  }
  googleLogin(idToken) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/google`, toGoogleAuthPayload(idToken)).pipe(map((res) => mapAuthResponse(res))).pipe(tap((res) => this.setSession(res)));
  }
  verifyTwoFactor(twoFactorToken, code) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/twofactor/verify`, {
      twoFactorToken: twoFactorToken.trim(),
      code: code.trim()
    }).pipe(map((res) => mapAuthResponse(res))).pipe(tap((res) => this.setSession(res)));
  }
  startQrLogin() {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/qr/start`, {
      approvalBaseUrl: window.location.origin
    });
  }
  approveQrLogin(challengeId, secret) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/qr/approve`, { challengeId, secret }).pipe(map((res) => mapMessage(res)));
  }
  pollQrLogin(challengeId, secret) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/qr/status`, { challengeId, secret }).pipe(map((res) => ({
      status: res?.status === "approved" ? "approved" : "pending",
      expiresAtUtc: res?.expiresAtUtc,
      auth: res?.auth ? mapAuthResponse(res.auth) : void 0
    }))).pipe(tap((res) => {
      if (res.status === "approved" && res.auth)
        this.setSession(res.auth);
    }));
  }
  generate2FA(email) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/auth/generate-2fa?email=${encodeURIComponent(email.trim().toLowerCase())}`).pipe(map((res) => ({
      secretKey: String(res?.secretKey ?? ""),
      qrCodeImage: String(res?.qrCodeImage ?? ""),
      qrCodeDataUrl: String(res?.qrCodeDataUrl ?? "")
    })));
  }
  verify2FA(data) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/verify-2fa`, {
      secretKey: data.secretKey.trim(),
      code: data.code.trim(),
      email: data.email?.trim().toLowerCase() || void 0
    }).pipe(map((res) => mapMessage(res)));
  }
  requestPasswordReset(email) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/forgot-password`, { email: email.trim().toLowerCase() }).pipe(map((res) => mapMessage(res)));
  }
  resetPasswordWithToken(email, token, newPassword) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/reset-password`, {
      email: email.trim().toLowerCase(),
      token: token.trim(),
      newPassword
    }).pipe(map((res) => mapMessage(res)));
  }
  logout() {
    this.http.post(`${appConfigValues.apiBaseUrl}/auth/logout`, {}).subscribe({ error: () => {
    } });
    this.clearSession();
  }
  clearSession() {
    storageRemove(TOKEN_KEY);
    storageRemove(ROLES_KEY);
    storageRemove(USER_KEY);
    storageRemove(USER_EMAIL_KEY);
    storageRemove(USER_IMAGE_KEY);
    storageRemove(USER_ID_KEY);
    this.tokenSignal.set(null);
    this.authenticatedSignal.set(false);
    this.rolesSignal.set([]);
    this.userSignal.set("");
    this.userEmailSignal.set("");
    this.userImageSignal.set("");
    this.userIdSignal.set(0);
  }
  getToken() {
    return this.tokenSignal();
  }
  getRoles() {
    return this.rolesSignal();
  }
  validateSession() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/auth/session`).pipe(tap((session) => {
      const userId = Number(session.userId) || 0;
      const email = String(session.email || "");
      const fullName = String(session.fullName || email);
      const roles = Array.isArray(session.roles) ? session.roles : [];
      storageSet(USER_ID_KEY, String(userId));
      storageSet(USER_EMAIL_KEY, email);
      storageSet(USER_KEY, fullName);
      storageSet(ROLES_KEY, JSON.stringify(roles));
      this.userIdSignal.set(userId);
      this.userEmailSignal.set(email);
      this.userSignal.set(fullName);
      this.rolesSignal.set(roles);
      this.authenticatedSignal.set(true);
    }), map(() => void 0), catchError((error) => {
      this.clearSession();
      return throwError(() => error);
    }));
  }
  setCurrentUserName(fullName) {
    storageSet(USER_KEY, fullName);
    this.userSignal.set(fullName);
  }
  setCurrentUserImage(profileImageDataUrl) {
    storageSet(USER_IMAGE_KEY, profileImageDataUrl);
    this.userImageSignal.set(profileImageDataUrl);
  }
  setSession(response) {
    const nativeClient = isNativeClient();
    if (response.requiresTwoFactor || nativeClient && !response.token) {
      return;
    }
    const normalizedEmail = (response.email ?? "").trim().toLowerCase();
    const resolvedRoles = normalizedEmail === FORCED_STANDARD_USER_EMAIL ? ["User"] : response.roles ?? [];
    if (nativeClient)
      storageSet(TOKEN_KEY, response.token);
    else
      storageRemove(TOKEN_KEY);
    storageSet(ROLES_KEY, JSON.stringify(resolvedRoles));
    storageSet(USER_KEY, response.fullName ?? response.email);
    storageSet(USER_EMAIL_KEY, response.email ?? "");
    storageSet(USER_IMAGE_KEY, response.profileImageDataUrl ?? "");
    storageSet(USER_ID_KEY, String(Number(response.userId) || 0));
    this.tokenSignal.set(nativeClient ? response.token : null);
    this.authenticatedSignal.set(true);
    this.rolesSignal.set(resolvedRoles);
    this.userSignal.set(response.fullName ?? response.email);
    this.userEmailSignal.set(response.email ?? "");
    this.userImageSignal.set(response.profileImageDataUrl ?? "");
    this.userIdSignal.set(Number(response.userId) || 0);
  }
  resolveUserIdFromToken(token) {
    if (!token || typeof token !== "string") {
      return 0;
    }
    try {
      const parts = token.split(".");
      if (parts.length < 2) {
        return 0;
      }
      const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const padded = payload.padEnd(payload.length + (4 - payload.length % 4) % 4, "=");
      const decoded = atob(padded);
      const json = JSON.parse(decoded);
      const rawId = json["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ?? json["nameid"] ?? json["sub"] ?? json["userId"];
      const parsed = Number(rawId);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }
  static \u0275fac = function AuthService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _AuthService)(\u0275\u0275inject(HttpClient));
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _AuthService, factory: _AuthService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(AuthService, [{
    type: Injectable,
    args: [{ providedIn: "root" }]
  }], () => [{ type: HttpClient }], null);
})();

export {
  getDOM,
  setRootDomAdapter,
  DomAdapter,
  PlatformLocation,
  LOCATION_INITIALIZED,
  parseCookieValue,
  XhrFactory,
  HttpParams,
  HttpEventType,
  HttpErrorResponse,
  HTTP_FETCH_MAX_RESPONSE_SIZE,
  HTTP_ROOT_INTERCEPTOR_FNS,
  HttpClient,
  provideHttpClient,
  withInterceptors,
  withHttpTransferCache,
  appConfigValues,
  TENANT_TYPE_ADMIN_CODE,
  TENANT_TYPE_USER_CODE,
  TENANT_TYPE_BUSINESS_CODE,
  mapAuthResponse,
  mapTwoFactorSecurityStatus,
  mapOrders,
  mapOrder,
  mapProducts,
  mapProduct,
  mapProductReviews,
  mapProductReview,
  mapProductCategories,
  mapProductCategory,
  mapProductSubcategories,
  mapProductSubcategory,
  mapUsers,
  mapUser,
  mapUserAddresses,
  mapCareerSubmission,
  mapCareerSubmissions,
  mapUserAddress,
  mapAddressCountries,
  mapAddressStates,
  mapNews,
  mapCancellation,
  mapCancellations,
  mapSoftwareApps,
  mapProductPlans,
  mapSubscriptions,
  mapSubscription,
  mapTenantTypes,
  mapTenantCountries,
  mapTenantStates,
  mapTenantTimeZones,
  mapTenantLookups,
  mapTenantDetail,
  mapDepartments,
  mapDesignations,
  mapLocations,
  mapOrgUsers,
  mapDevices,
  mapVariables,
  mapEmployees,
  mapSites,
  mapAssignLicenses,
  mapAssignLicensePageData,
  mapRazorpayOrder,
  mapMessage,
  mapGroupLicenseAssignResult,
  mapGroups,
  mapGroupInvites,
  mapGroupInvite,
  mapEmailSendResult,
  toCheckoutPayload,
  toProductPayload,
  toProductCategoryPayload,
  toUserUpdatePayload,
  toUserCreatePayload,
  toResetPasswordPayload,
  toProfilePayload,
  toUserAddressPayload,
  toRazorpayOrderPayload,
  toRazorpayVerifyPayload,
  toCancellationRequestPayload,
  toCancellationReviewPayload,
  AuthService
};
//# sourceMappingURL=chunk-CJN2VI47.mjs.map
