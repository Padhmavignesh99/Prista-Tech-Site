import {
  RouterLink
} from "./chunk-TMD57DAQ.js";
import {
  AuthService
} from "./chunk-T5JTNMUP.js";
import {
  Component,
  Injectable,
  Input,
  input,
  setClassMetadata,
  ɵsetClassDebugInfo,
  ɵɵadvance,
  ɵɵattribute,
  ɵɵclassProp,
  ɵɵconditional,
  ɵɵconditionalCreate,
  ɵɵdefineComponent,
  ɵɵdefineInjectable,
  ɵɵelement,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵinject,
  ɵɵnextContext,
  ɵɵproperty,
  ɵɵpureFunction0,
  ɵɵsanitizeUrl,
  ɵɵtext,
  ɵɵtextInterpolate
} from "./chunk-HMWF3FOG.js";

// src/app/core/workspace-chat-crypto.service.ts
var WorkspaceChatCryptoService = class _WorkspaceChatCryptoService {
  constructor(auth) {
    this.auth = auth;
  }
  auth;
  databaseName = "pristatech-workspace-crypto";
  storeName = "device-identities";
  async ensureDeviceIdentity() {
    let identity = await this.readIdentity();
    if (!identity) {
      const generated = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
      const publicKeyJwk = await crypto.subtle.exportKey("jwk", generated.publicKey);
      const privateKeyJwk = await crypto.subtle.exportKey("jwk", generated.privateKey);
      const privateKey = await crypto.subtle.importKey("jwk", privateKeyJwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]);
      identity = { deviceKeyId: crypto.randomUUID(), privateKey, publicKeyJwk };
      await this.writeIdentity(identity);
    }
    return { deviceKeyId: identity.deviceKeyId, publicKeyJwk: JSON.stringify(identity.publicKeyJwk), deviceName: this.deviceName() };
  }
  async encrypt(plaintext, recipients) {
    if (!plaintext || !recipients.length)
      throw new Error("No encryption recipients are available.");
    const contentKey = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, contentKey, new TextEncoder().encode(plaintext));
    const ephemeral = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
    const ephemeralPublicKeyJwk = JSON.stringify(await crypto.subtle.exportKey("jwk", ephemeral.publicKey));
    const envelopes = [];
    for (const recipient of recipients) {
      const publicKey = await crypto.subtle.importKey("jwk", JSON.parse(recipient.publicKeyJwk), { name: "ECDH", namedCurve: "P-256" }, false, []);
      const wrappingKey = await crypto.subtle.deriveKey({ name: "ECDH", public: publicKey }, ephemeral.privateKey, { name: "AES-KW", length: 256 }, false, ["wrapKey"]);
      const wrappedKey = await crypto.subtle.wrapKey("raw", contentKey, wrappingKey, "AES-KW");
      envelopes.push({ recipientUserId: recipient.userId, recipientDeviceKeyId: recipient.deviceKeyId, ciphertext: this.toBase64(ciphertext), iv: this.toBase64(iv), wrappedKey: this.toBase64(wrappedKey), ephemeralPublicKeyJwk });
    }
    return envelopes;
  }
  async decrypt(envelopes) {
    const identity = await this.readIdentity();
    if (!identity)
      return null;
    const envelope = envelopes.find((item) => item.recipientDeviceKeyId.toLowerCase() === identity.deviceKeyId.toLowerCase());
    if (!envelope)
      return null;
    try {
      const ephemeralPublic = await crypto.subtle.importKey("jwk", JSON.parse(envelope.ephemeralPublicKeyJwk), { name: "ECDH", namedCurve: "P-256" }, false, []);
      const wrappingKey = await crypto.subtle.deriveKey({ name: "ECDH", public: ephemeralPublic }, identity.privateKey, { name: "AES-KW", length: 256 }, false, ["unwrapKey"]);
      const contentKey = await crypto.subtle.unwrapKey("raw", this.fromBase64(envelope.wrappedKey), wrappingKey, "AES-KW", { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: this.fromBase64(envelope.iv) }, contentKey, this.fromBase64(envelope.ciphertext));
      return new TextDecoder().decode(plaintext);
    } catch {
      return null;
    }
  }
  async encryptFile(file, recipients, caption) {
    const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = await file.arrayBuffer();
    const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
    const rawKey = await crypto.subtle.exportKey("raw", key);
    const metadata = { version: 1, key: this.toBase64(rawKey), iv: this.toBase64(iv), name: file.name.slice(0, 240), type: file.type || "application/octet-stream", size: file.size, caption: caption?.trim().slice(0, 1e3) || void 0 };
    const envelopes = await this.encrypt(JSON.stringify(metadata), recipients);
    return { file: new File([ciphertext], `${crypto.randomUUID()}.bin`, { type: "application/octet-stream" }), envelopes };
  }
  async decryptFile(ciphertext, envelopes) {
    const value = await this.decrypt(envelopes);
    if (!value)
      throw new Error("No attachment key is available on this device.");
    const metadata = JSON.parse(value);
    if (metadata.version !== 1 || !metadata.key || !metadata.iv || !metadata.name)
      throw new Error("Invalid encrypted attachment metadata.");
    const key = await crypto.subtle.importKey("raw", this.fromBase64(metadata.key), { name: "AES-GCM" }, false, ["decrypt"]);
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: this.fromBase64(metadata.iv) }, key, await ciphertext.arrayBuffer());
    return { blob: new Blob([plaintext], { type: metadata.type || "application/octet-stream" }), name: metadata.name, caption: metadata.caption };
  }
  async createEpochMaterial(recipients) {
    if (!recipients.length)
      throw new Error("No encryption recipients are available.");
    const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
    const ephemeral = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
    const ephemeralPublicKeyJwk = JSON.stringify(await crypto.subtle.exportKey("jwk", ephemeral.publicKey));
    const envelopes = [];
    for (const recipient of recipients) {
      const publicKey = await crypto.subtle.importKey("jwk", JSON.parse(recipient.publicKeyJwk), { name: "ECDH", namedCurve: "P-256" }, false, []);
      const wrappingKey = await crypto.subtle.deriveKey({ name: "ECDH", public: publicKey }, ephemeral.privateKey, { name: "AES-KW", length: 256 }, false, ["wrapKey"]);
      const wrappedKey = await crypto.subtle.wrapKey("raw", key, wrappingKey, "AES-KW");
      envelopes.push({ recipientUserId: recipient.userId, recipientDeviceKeyId: recipient.deviceKeyId, wrappedKey: this.toBase64(wrappedKey), ephemeralPublicKeyJwk });
    }
    return { key, envelopes };
  }
  async installEpochKey(epochId, envelope) {
    const existing = await this.readStoredKey(`epoch:${epochId}`);
    if (existing)
      return existing;
    const identity = await this.readIdentity();
    if (!identity || envelope.recipientDeviceKeyId.toLowerCase() !== identity.deviceKeyId.toLowerCase())
      throw new Error("This epoch is not addressed to this device.");
    const ephemeralPublic = await crypto.subtle.importKey("jwk", JSON.parse(envelope.ephemeralPublicKeyJwk), { name: "ECDH", namedCurve: "P-256" }, false, []);
    const wrappingKey = await crypto.subtle.deriveKey({ name: "ECDH", public: ephemeralPublic }, identity.privateKey, { name: "AES-KW", length: 256 }, false, ["unwrapKey"]);
    const key = await crypto.subtle.unwrapKey("raw", this.fromBase64(envelope.wrappedKey), wrappingKey, "AES-KW", { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    await this.writeStoredKey(`epoch:${epochId}`, key);
    return key;
  }
  async storeCreatedEpochKey(epochId, key) {
    await this.writeStoredKey(`epoch:${epochId}`, key);
  }
  async encryptWithEpoch(epochId, plaintext) {
    const key = await this.readStoredKey(`epoch:${epochId}`);
    if (!key)
      throw new Error("The conversation key is unavailable on this device.");
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plaintext));
    return { encryptedPayload: this.toBase64(encrypted), encryptionNonce: this.toBase64(iv) };
  }
  async decryptWithEpoch(epochId, encryptedPayload, encryptionNonce) {
    const key = await this.readStoredKey(`epoch:${epochId}`);
    if (!key)
      return null;
    try {
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: this.fromBase64(encryptionNonce) }, key, this.fromBase64(encryptedPayload));
      return new TextDecoder().decode(plain);
    } catch {
      return null;
    }
  }
  async readStoredKey(key) {
    const database = await this.openDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const request = database.transaction(this.storeName, "readonly").objectStore(this.storeName).get(key);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  }
  async writeStoredKey(key, value) {
    const database = await this.openDatabase();
    try {
      await new Promise((resolve, reject) => {
        const request = database.transaction(this.storeName, "readwrite").objectStore(this.storeName).put(value, key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  }
  async openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.databaseName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(this.storeName))
          request.result.createObjectStore(this.storeName);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async readIdentity() {
    const database = await this.openDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const request = database.transaction(this.storeName, "readonly").objectStore(this.storeName).get(this.identityKey());
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  }
  async writeIdentity(identity) {
    const database = await this.openDatabase();
    try {
      await new Promise((resolve, reject) => {
        const request = database.transaction(this.storeName, "readwrite").objectStore(this.storeName).put(identity, this.identityKey());
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  }
  toBase64(value) {
    const bytes = value instanceof ArrayBuffer ? new Uint8Array(value) : new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    let binary = "";
    bytes.forEach((byte) => binary += String.fromCharCode(byte));
    return btoa(binary);
  }
  fromBase64(value) {
    return Uint8Array.from(atob(value), (character) => character.charCodeAt(0)).buffer;
  }
  identityKey() {
    const scope = this.auth.currentUserId() || this.auth.currentUserEmail().trim().toLowerCase() || "anonymous";
    return `workspace-chat-v2:${scope}`;
  }
  deviceName() {
    const platform = navigator.userAgentData?.platform || navigator.platform || "Browser";
    return `${platform} \xB7 ${/Mobile|Android|iPhone|iPad/i.test(navigator.userAgent) ? "Mobile" : "Desktop"} browser`.slice(0, 120);
  }
  static \u0275fac = function WorkspaceChatCryptoService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _WorkspaceChatCryptoService)(\u0275\u0275inject(AuthService));
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _WorkspaceChatCryptoService, factory: _WorkspaceChatCryptoService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(WorkspaceChatCryptoService, [{
    type: Injectable,
    args: [{ providedIn: "root" }]
  }], () => [{ type: AuthService }], null);
})();

// src/app/pages/workspace-chat/workspace-chat-navigation.component.ts
var _c0 = () => ({ view: "groups" });
var _c1 = () => ({ view: "calls" });
var _c2 = () => ({ view: "friends" });
function WorkspaceChatNavigationComponent_Conditional_23_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275element(0, "img", 6);
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275property("src", ctx_r0.profileImage(), \u0275\u0275sanitizeUrl);
  }
}
function WorkspaceChatNavigationComponent_Conditional_24_Template(rf, ctx) {
  if (rf & 1) {
    \u0275\u0275elementStart(0, "span");
    \u0275\u0275text(1);
    \u0275\u0275elementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = \u0275\u0275nextContext();
    \u0275\u0275advance();
    \u0275\u0275textInterpolate(ctx_r0.initials());
  }
}
var WorkspaceChatNavigationComponent = class _WorkspaceChatNavigationComponent {
  active = input(
    "chat",
    ...ngDevMode ? [{ debugName: "active" }] : (
      /* istanbul ignore next */
      []
    )
  );
  profileImage = input(
    "",
    ...ngDevMode ? [{ debugName: "profileImage" }] : (
      /* istanbul ignore next */
      []
    )
  );
  initials = input(
    "ME",
    ...ngDevMode ? [{ debugName: "initials" }] : (
      /* istanbul ignore next */
      []
    )
  );
  static \u0275fac = function WorkspaceChatNavigationComponent_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _WorkspaceChatNavigationComponent)();
  };
  static \u0275cmp = /* @__PURE__ */ \u0275\u0275defineComponent({ type: _WorkspaceChatNavigationComponent, selectors: [["app-workspace-chat-navigation"]], hostAttrs: ["aria-label", "Chat navigation", 1, "app-rail"], inputs: { active: [1, "active"], profileImage: [1, "profileImage"], initials: [1, "initials"] }, decls: 25, vars: 21, consts: [["routerLink", "/", "aria-label", "Go to PristaTech home", "title", "PristaTech home", 1, "rail-brand"], ["src", "/nav-logo.svg", "alt", ""], ["routerLink", "/chat", 1, "rail-item"], ["aria-hidden", "true", 1, "material-symbols-outlined"], ["routerLink", "/chat", 1, "rail-item", 3, "queryParams"], ["routerLink", "/chat/settings/profile", "aria-label", "Open chat profile and settings", "title", "Profile and settings", 1, "rail-avatar"], ["alt", "", 3, "src"]], template: function WorkspaceChatNavigationComponent_Template(rf, ctx) {
    if (rf & 1) {
      \u0275\u0275elementStart(0, "a", 0);
      \u0275\u0275element(1, "img", 1);
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(2, "a", 2)(3, "span", 3);
      \u0275\u0275text(4, "chat");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(5, "small");
      \u0275\u0275text(6, "Chat");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(7, "a", 4)(8, "span", 3);
      \u0275\u0275text(9, "groups");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(10, "small");
      \u0275\u0275text(11, "Groups");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(12, "a", 4)(13, "span", 3);
      \u0275\u0275text(14, "call");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(15, "small");
      \u0275\u0275text(16, "Calls");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(17, "a", 4)(18, "span", 3);
      \u0275\u0275text(19, "person_search");
      \u0275\u0275elementEnd();
      \u0275\u0275elementStart(20, "small");
      \u0275\u0275text(21, "Find friends");
      \u0275\u0275elementEnd()();
      \u0275\u0275elementStart(22, "a", 5);
      \u0275\u0275conditionalCreate(23, WorkspaceChatNavigationComponent_Conditional_23_Template, 1, 1, "img", 6)(24, WorkspaceChatNavigationComponent_Conditional_24_Template, 2, 1, "span");
      \u0275\u0275elementEnd();
    }
    if (rf & 2) {
      \u0275\u0275advance(2);
      \u0275\u0275classProp("active", ctx.active() === "chat");
      \u0275\u0275attribute("aria-current", ctx.active() === "chat" ? "page" : null);
      \u0275\u0275advance(5);
      \u0275\u0275classProp("active", ctx.active() === "groups");
      \u0275\u0275property("queryParams", \u0275\u0275pureFunction0(18, _c0));
      \u0275\u0275attribute("aria-current", ctx.active() === "groups" ? "page" : null);
      \u0275\u0275advance(5);
      \u0275\u0275classProp("active", ctx.active() === "calls");
      \u0275\u0275property("queryParams", \u0275\u0275pureFunction0(19, _c1));
      \u0275\u0275attribute("aria-current", ctx.active() === "calls" ? "page" : null);
      \u0275\u0275advance(5);
      \u0275\u0275classProp("active", ctx.active() === "friends");
      \u0275\u0275property("queryParams", \u0275\u0275pureFunction0(20, _c2));
      \u0275\u0275attribute("aria-current", ctx.active() === "friends" ? "page" : null);
      \u0275\u0275advance(5);
      \u0275\u0275classProp("active", ctx.active() === "settings");
      \u0275\u0275advance();
      \u0275\u0275conditional(ctx.profileImage() ? 23 : 24);
    }
  }, dependencies: [RouterLink], styles: ['\n[_nghost-%COMP%] {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  width: 100px;\n  height: 100dvh;\n  min-height: 0;\n  box-sizing: border-box;\n  background: #e7edf1;\n  border-right: 1px solid #cbd7df;\n  overflow: hidden;\n}\na[_ngcontent-%COMP%] {\n  text-decoration: none;\n}\n.rail-brand[_ngcontent-%COMP%] {\n  display: grid;\n  place-items: center;\n  width: 100%;\n  height: 100px;\n  flex: 0 0 100px;\n}\n.rail-brand[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  display: block;\n  width: 58px;\n  height: 58px;\n  object-fit: contain;\n}\n.rail-item[_ngcontent-%COMP%] {\n  position: relative;\n  display: grid;\n  place-items: center;\n  align-content: center;\n  gap: 8px;\n  width: 100%;\n  min-height: 105px;\n  color: #355d76;\n  font: inherit;\n  box-sizing: border-box;\n}\n.rail-item[_ngcontent-%COMP%]   .material-symbols-outlined[_ngcontent-%COMP%] {\n  font-size: 30px;\n}\n.rail-item[_ngcontent-%COMP%]   small[_ngcontent-%COMP%] {\n  font-size: 15px;\n}\n.rail-item[_ngcontent-%COMP%]:hover, \n.rail-item[_ngcontent-%COMP%]:focus-visible {\n  background: #f4f7f9;\n}\n.rail-item.active[_ngcontent-%COMP%] {\n  color: #1f4f6d;\n  background: #fff;\n  box-shadow: 0 5px 14px rgba(23, 43, 58, .09);\n}\n.rail-item.active[_ngcontent-%COMP%]::before {\n  content: "";\n  position: absolute;\n  left: 9px;\n  top: 18px;\n  bottom: 18px;\n  width: 5px;\n  border-radius: 4px;\n  background: #1f4f6d;\n}\n.rail-avatar[_ngcontent-%COMP%] {\n  display: grid;\n  place-items: center;\n  width: 58px;\n  height: 58px;\n  margin: auto 0 28px;\n  overflow: hidden;\n  border: 2px solid #fff;\n  border-radius: 50%;\n  background: #dce8ef;\n  color: #1f4f6d;\n  font-size: 13px;\n  font-weight: 800;\n  box-shadow: 0 1px 5px rgba(23, 43, 58, .25);\n}\n.rail-avatar[_ngcontent-%COMP%]   img[_ngcontent-%COMP%] {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.rail-avatar.active[_ngcontent-%COMP%] {\n  outline: 3px solid #1f4f6d;\n  outline-offset: 2px;\n}\na[_ngcontent-%COMP%]:focus-visible {\n  outline: 3px solid #86a3b5;\n  outline-offset: -3px;\n}\n@media (max-width: 900px) {\n  [_nghost-%COMP%] {\n    display: none;\n  }\n}\n/*# sourceMappingURL=workspace-chat-navigation.component.css.map */'] });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(WorkspaceChatNavigationComponent, [{
    type: Component,
    args: [{ selector: "app-workspace-chat-navigation", standalone: true, imports: [RouterLink], host: {
      class: "app-rail",
      "aria-label": "Chat navigation"
    }, template: `
    <a class="rail-brand" routerLink="/" aria-label="Go to PristaTech home" title="PristaTech home">
      <img src="/nav-logo.svg" alt="" />
    </a>
    <a class="rail-item" routerLink="/chat" [class.active]="active() === 'chat'" [attr.aria-current]="active() === 'chat' ? 'page' : null">
      <span class="material-symbols-outlined" aria-hidden="true">chat</span><small>Chat</small>
    </a>
    <a class="rail-item" routerLink="/chat" [queryParams]="{ view: 'groups' }" [class.active]="active() === 'groups'" [attr.aria-current]="active() === 'groups' ? 'page' : null">
      <span class="material-symbols-outlined" aria-hidden="true">groups</span><small>Groups</small>
    </a>
    <a class="rail-item" routerLink="/chat" [queryParams]="{ view: 'calls' }" [class.active]="active() === 'calls'" [attr.aria-current]="active() === 'calls' ? 'page' : null">
      <span class="material-symbols-outlined" aria-hidden="true">call</span><small>Calls</small>
    </a>
    <a class="rail-item" routerLink="/chat" [queryParams]="{ view: 'friends' }" [class.active]="active() === 'friends'" [attr.aria-current]="active() === 'friends' ? 'page' : null">
      <span class="material-symbols-outlined" aria-hidden="true">person_search</span><small>Find friends</small>
    </a>
    <a class="rail-avatar" routerLink="/chat/settings/profile" [class.active]="active() === 'settings'" aria-label="Open chat profile and settings" title="Profile and settings">
      @if (profileImage()) { <img [src]="profileImage()" alt="" /> } @else { <span>{{ initials() }}</span> }
    </a>
  `, styles: ['/* angular:styles/component:css;203b6ee9fa01db69a8f8c2552f4ec56d5246b4bae88f67298ecbf10853faa792;D:/AI/CodeX/E-Commerence/Prista-Tech-Site/Angular/iot-ecommerce/src/app/pages/workspace-chat/workspace-chat-navigation.component.ts */\n:host {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  width: 100px;\n  height: 100dvh;\n  min-height: 0;\n  box-sizing: border-box;\n  background: #e7edf1;\n  border-right: 1px solid #cbd7df;\n  overflow: hidden;\n}\na {\n  text-decoration: none;\n}\n.rail-brand {\n  display: grid;\n  place-items: center;\n  width: 100%;\n  height: 100px;\n  flex: 0 0 100px;\n}\n.rail-brand img {\n  display: block;\n  width: 58px;\n  height: 58px;\n  object-fit: contain;\n}\n.rail-item {\n  position: relative;\n  display: grid;\n  place-items: center;\n  align-content: center;\n  gap: 8px;\n  width: 100%;\n  min-height: 105px;\n  color: #355d76;\n  font: inherit;\n  box-sizing: border-box;\n}\n.rail-item .material-symbols-outlined {\n  font-size: 30px;\n}\n.rail-item small {\n  font-size: 15px;\n}\n.rail-item:hover,\n.rail-item:focus-visible {\n  background: #f4f7f9;\n}\n.rail-item.active {\n  color: #1f4f6d;\n  background: #fff;\n  box-shadow: 0 5px 14px rgba(23, 43, 58, .09);\n}\n.rail-item.active::before {\n  content: "";\n  position: absolute;\n  left: 9px;\n  top: 18px;\n  bottom: 18px;\n  width: 5px;\n  border-radius: 4px;\n  background: #1f4f6d;\n}\n.rail-avatar {\n  display: grid;\n  place-items: center;\n  width: 58px;\n  height: 58px;\n  margin: auto 0 28px;\n  overflow: hidden;\n  border: 2px solid #fff;\n  border-radius: 50%;\n  background: #dce8ef;\n  color: #1f4f6d;\n  font-size: 13px;\n  font-weight: 800;\n  box-shadow: 0 1px 5px rgba(23, 43, 58, .25);\n}\n.rail-avatar img {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.rail-avatar.active {\n  outline: 3px solid #1f4f6d;\n  outline-offset: 2px;\n}\na:focus-visible {\n  outline: 3px solid #86a3b5;\n  outline-offset: -3px;\n}\n@media (max-width: 900px) {\n  :host {\n    display: none;\n  }\n}\n/*# sourceMappingURL=workspace-chat-navigation.component.css.map */\n'] }]
  }], null, { active: [{ type: Input, args: [{ isSignal: true, alias: "active", required: false }] }], profileImage: [{ type: Input, args: [{ isSignal: true, alias: "profileImage", required: false }] }], initials: [{ type: Input, args: [{ isSignal: true, alias: "initials", required: false }] }] });
})();
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && \u0275setClassDebugInfo(WorkspaceChatNavigationComponent, { className: "WorkspaceChatNavigationComponent", filePath: "src/app/pages/workspace-chat/workspace-chat-navigation.component.ts", lineNumber: 41 });
})();

export {
  WorkspaceChatCryptoService,
  WorkspaceChatNavigationComponent
};
//# debugId=31acbc82-f97b-5398-a040-badb3b8fe420
//# sourceMappingURL=chunk-XLYIYWX6.js.map
