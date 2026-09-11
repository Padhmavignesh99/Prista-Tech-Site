import {
  AuthService,
  HttpClient,
  HttpParams,
  appConfigValues,
  mapAddressCountries,
  mapAddressStates,
  mapAssignLicensePageData,
  mapAssignLicenses,
  mapAuthResponse,
  mapCancellation,
  mapCancellations,
  mapCareerSubmission,
  mapCareerSubmissions,
  mapDepartments,
  mapDesignations,
  mapDevices,
  mapEmailSendResult,
  mapEmployees,
  mapGroupInvite,
  mapGroupInvites,
  mapGroupLicenseAssignResult,
  mapGroups,
  mapLocations,
  mapMessage,
  mapNews,
  mapOrder,
  mapOrders,
  mapOrgUsers,
  mapProduct,
  mapProductCategories,
  mapProductCategory,
  mapProductPlans,
  mapProductReview,
  mapProductReviews,
  mapProductSubcategories,
  mapProductSubcategory,
  mapProducts,
  mapRazorpayOrder,
  mapSites,
  mapSoftwareApps,
  mapSubscription,
  mapSubscriptions,
  mapTenantCountries,
  mapTenantDetail,
  mapTenantLookups,
  mapTenantStates,
  mapTenantTimeZones,
  mapTenantTypes,
  mapTwoFactorSecurityStatus,
  mapUser,
  mapUserAddress,
  mapUserAddresses,
  mapUsers,
  mapVariables,
  toCancellationRequestPayload,
  toCancellationReviewPayload,
  toCheckoutPayload,
  toProductCategoryPayload,
  toProductPayload,
  toProfilePayload,
  toRazorpayOrderPayload,
  toRazorpayVerifyPayload,
  toResetPasswordPayload,
  toUserAddressPayload,
  toUserCreatePayload,
  toUserUpdatePayload
} from "./chunk-R74ERU33.js";
import {
  Injectable,
  catchError,
  map,
  setClassMetadata,
  shareReplay,
  tap,
  throwError,
  ɵɵdefineInjectable,
  ɵɵinject
} from "./chunk-HMWF3FOG.js";
import {
  __spreadValues
} from "./chunk-7OWJBBAS.js";

// src/app/core/api.service.ts
var ApiService = class _ApiService {
  constructor(http, auth) {
    this.http = http;
    this.auth = auth;
  }
  http;
  auth;
  static commonDepartmentNames = /* @__PURE__ */ new Set(["operations", "engineering", "hr"]);
  static commonDesignationNames = /* @__PURE__ */ new Set(["manager", "executive", "engineer"]);
  static commonSiteNames = /* @__PURE__ */ new Set(["head office"]);
  productListCache = /* @__PURE__ */ new Map();
  orgListCache = /* @__PURE__ */ new Map();
  userListCache = /* @__PURE__ */ new Map();
  mySubscriptionsCache$;
  clearProductCaches() {
    this.productListCache.clear();
  }
  clearOrgCaches() {
    this.orgListCache.clear();
  }
  clearUserCaches() {
    this.userListCache.clear();
  }
  getCachedOrgList(cacheKey, url, mapper) {
    const scopedCacheKey = this.currentUserScopedCacheKey(cacheKey);
    const existing = this.orgListCache.get(scopedCacheKey);
    if (existing) {
      return existing;
    }
    const request$ = this.http.get(url).pipe(map((res) => mapper(res)), catchError((error) => {
      this.orgListCache.delete(scopedCacheKey);
      return throwError(() => error);
    }), shareReplay(1));
    this.orgListCache.set(scopedCacheKey, request$);
    return request$;
  }
  currentUserScopedCacheKey(cacheKey) {
    const userId = this.auth.currentUserId();
    const email = (this.auth.currentUserEmail() || "").trim().toLowerCase();
    return `${userId || email || "anonymous"}:${cacheKey}`;
  }
  getCachedUserList(cacheKey, url, mapper) {
    const existing = this.userListCache.get(cacheKey);
    if (existing) {
      return existing;
    }
    const request$ = this.http.get(url).pipe(map((res) => mapper(res)), catchError((error) => {
      this.userListCache.delete(cacheKey);
      return throwError(() => error);
    }), shareReplay(1));
    this.userListCache.set(cacheKey, request$);
    return request$;
  }
  checkout(shippingAddress, shippingAddressId, shippingPrice, discountPrice, items) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/orders/checkout`, toCheckoutPayload(shippingAddress, shippingAddressId, shippingPrice, discountPrice, items)).pipe(map((res) => mapOrder(res)));
  }
  createCheckoutQuote(shippingAddressId, items, couponCode) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/v2/checkout/quotes`, {
      shippingAddressId: shippingAddressId ?? void 0,
      couponCode: couponCode?.trim() || void 0,
      items
    });
  }
  createOrderFromQuote(quoteId, idempotencyKey) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/v2/orders`, { quoteId }, { headers: { "Idempotency-Key": idempotencyKey } });
  }
  getMyOrders() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/orders/mine`).pipe(map((res) => mapOrders(res)));
  }
  getOrders() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/orders`).pipe(map((res) => mapOrders(res)));
  }
  getOrderById(id) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/orders/${id}`).pipe(map((res) => mapOrder(res)));
  }
  updateOrderShippingAddress(id, shippingAddressId, shippingAddress = "") {
    return this.http.put(`${appConfigValues.apiBaseUrl}/orders/${id}/shipping-address`, {
      shippingAddressId: shippingAddressId ?? void 0,
      shippingAddress: shippingAddress.trim() || void 0
    }).pipe(map((res) => mapOrder(res)));
  }
  updateOrderStatus(id, status) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/orders/${id}/status?status=${status}`, {}).pipe(map((res) => mapOrder(res)));
  }
  deleteOrder(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/orders/${id}`);
  }
  getProducts(includeInactive = false, upcoming, homeBannerOnly, smallBannerOnly, isApp) {
    const params = new URLSearchParams();
    if (includeInactive) {
      params.set("includeInactive", "true");
    }
    if (typeof upcoming === "boolean") {
      params.set("upcoming", String(upcoming));
    }
    if (typeof homeBannerOnly === "boolean") {
      params.set("homeBannerOnly", String(homeBannerOnly));
    }
    if (typeof smallBannerOnly === "boolean") {
      params.set("smallBannerOnly", String(smallBannerOnly));
    }
    if (typeof isApp === "boolean") {
      params.set("isApp", String(isApp));
    }
    const query = params.toString();
    const url = query ? `${appConfigValues.apiBaseUrl}/products?${query}` : `${appConfigValues.apiBaseUrl}/products`;
    const cacheKey = query || "__default__";
    const existing = this.productListCache.get(cacheKey);
    if (existing) {
      return existing;
    }
    const request$ = this.http.get(url).pipe(map((res) => mapProducts(res)), catchError((error) => {
      this.productListCache.delete(cacheKey);
      return throwError(() => error);
    }), shareReplay(1));
    this.productListCache.set(cacheKey, request$);
    return request$;
  }
  getProductById(id, includeInactive = false) {
    const suffix = includeInactive ? "?includeInactive=true" : "";
    return this.http.get(`${appConfigValues.apiBaseUrl}/products/${id}${suffix}`).pipe(map((res) => mapProduct(res)));
  }
  getProductPdfUrl(id, includeInactive = false) {
    const suffix = includeInactive ? "?includeInactive=true" : "";
    return `${appConfigValues.apiBaseUrl}/products/${id}/pdf${suffix}`;
  }
  createProduct(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/products`, toProductPayload(payload)).pipe(map((res) => mapProduct(res)), tap(() => this.clearProductCaches()));
  }
  updateProduct(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/products/${id}`, toProductPayload(payload)).pipe(map((res) => mapProduct(res)), tap(() => this.clearProductCaches()));
  }
  deleteProduct(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/products/${id}`).pipe(tap(() => this.clearProductCaches()));
  }
  getProductReviews(productId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/products/${productId}/reviews`).pipe(map((res) => mapProductReviews(res)));
  }
  createProductReview(productId, payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/products/${productId}/reviews`, {
      reviewer: payload.reviewer,
      rating: payload.rating,
      reason: payload.reason
    }).pipe(map((res) => mapProductReview(res)));
  }
  setProductHomeBanner(id, enabled) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/products/${id}/home-banner?enabled=${enabled}`, {}).pipe(map((res) => mapProduct(res)), tap(() => this.clearProductCaches()));
  }
  setProductSmallBanner(id, enabled) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/products/${id}/small-banner?enabled=${enabled}`, {}).pipe(map((res) => mapProduct(res)), tap(() => this.clearProductCaches()));
  }
  setProductReviewVisibility(id, enabled) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/products/${id}/user-reviews?enabled=${enabled}`, {}).pipe(map((res) => mapProduct(res)), tap(() => this.clearProductCaches()));
  }
  setProductReviewFormVisibility(id, enabled) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/products/${id}/user-review-form?enabled=${enabled}`, {}).pipe(map((res) => mapProduct(res)), tap(() => this.clearProductCaches()));
  }
  getProductCategories(includeInactive = false) {
    const suffix = includeInactive ? "?includeInactive=true" : "";
    return this.http.get(`${appConfigValues.apiBaseUrl}/productcategories${suffix}`).pipe(map((res) => mapProductCategories(res)));
  }
  createProductCategory(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/productcategories`, toProductCategoryPayload(payload)).pipe(map((res) => mapProductCategory(res)));
  }
  updateProductCategory(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/productcategories/${id}`, toProductCategoryPayload(payload)).pipe(map((res) => mapProductCategory(res)));
  }
  deleteProductCategory(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/productcategories/${id}`);
  }
  getProductSubcategories(categoryId, includeInactive = false) {
    const params = [];
    if (categoryId && Number.isFinite(categoryId)) {
      params.push(`categoryId=${categoryId}`);
    }
    if (includeInactive) {
      params.push("includeInactive=true");
    }
    const suffix = params.length > 0 ? `?${params.join("&")}` : "";
    return this.http.get(`${appConfigValues.apiBaseUrl}/productsubcategories${suffix}`).pipe(map((res) => mapProductSubcategories(res)));
  }
  getSoftwareApps() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/softwareapps`).pipe(map((res) => mapSoftwareApps(res)));
  }
  getProductPlans(productId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/productplans?productId=${Number(productId)}`).pipe(map((res) => mapProductPlans(res)));
  }
  replaceProductPlans(productId, plans) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/productplans/${Number(productId)}`, plans).pipe(map((res) => mapProductPlans(res)));
  }
  getMySubscriptions(forceRefresh = false) {
    if (forceRefresh) {
      this.mySubscriptionsCache$ = void 0;
    }
    if (this.mySubscriptionsCache$) {
      return this.mySubscriptionsCache$;
    }
    this.mySubscriptionsCache$ = this.http.get(`${appConfigValues.apiBaseUrl}/subscriptions/mine`).pipe(map((res) => mapSubscriptions(res)), catchError((error) => {
      this.mySubscriptionsCache$ = void 0;
      return throwError(() => error);
    }), shareReplay(1));
    return this.mySubscriptionsCache$;
  }
  createSubscription(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/subscriptions`, {
      productPlanId: Number(payload.productPlanId),
      noOfLicenses: Number(payload.noOfLicenses)
    }).pipe(map((res) => mapSubscription(res)), tap(() => {
      this.mySubscriptionsCache$ = void 0;
      this.clearOrgCaches();
    }));
  }
  cancelSubscription(subscriptionId) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/subscriptions/${Number(subscriptionId)}/cancel`, {}).pipe(map((res) => mapMessage(res)), tap(() => {
      this.mySubscriptionsCache$ = void 0;
      this.clearOrgCaches();
    }));
  }
  getTenantTypes() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/tenantmanagement/tenant-types`).pipe(map((res) => mapTenantTypes(res)));
  }
  getDepartments() {
    return this.getCachedOrgList("departments", `${appConfigValues.apiBaseUrl}/organization/departments`, (res) => mapDepartments(res).filter((item) => !_ApiService.commonDepartmentNames.has(item.name.trim().toLowerCase())));
  }
  getDepartmentById(id) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/departments/${id}`).pipe(map((res) => mapDepartments([res])[0]));
  }
  createDepartment(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/departments`, payload).pipe(map((res) => mapDepartments([res])[0]), tap(() => this.clearOrgCaches()));
  }
  updateDepartment(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/organization/departments/${id}`, payload).pipe(map((res) => mapDepartments([res])[0]), tap(() => this.clearOrgCaches()));
  }
  deleteDepartment(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/organization/departments/${id}`).pipe(tap(() => this.clearOrgCaches()));
  }
  getDesignations() {
    return this.getCachedOrgList("designations", `${appConfigValues.apiBaseUrl}/organization/designations`, (res) => mapDesignations(res).filter((item) => !_ApiService.commonDesignationNames.has(item.name.trim().toLowerCase())));
  }
  getDesignationById(id) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/designations/${id}`).pipe(map((res) => mapDesignations([res])[0]));
  }
  createDesignation(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/designations`, payload).pipe(map((res) => mapDesignations([res])[0]), tap(() => this.clearOrgCaches()));
  }
  updateDesignation(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/organization/designations/${id}`, payload).pipe(map((res) => mapDesignations([res])[0]), tap(() => this.clearOrgCaches()));
  }
  deleteDesignation(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/organization/designations/${id}`).pipe(tap(() => this.clearOrgCaches()));
  }
  getSites() {
    return this.getCachedOrgList("sites", `${appConfigValues.apiBaseUrl}/organization/sites`, (res) => mapSites(res).filter((item) => !_ApiService.commonSiteNames.has(item.name.trim().toLowerCase())));
  }
  getSiteById(id) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/sites/${id}`).pipe(map((res) => mapSites([res])[0]));
  }
  createSite(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/sites`, payload).pipe(map((res) => mapSites([res])[0]), tap(() => this.clearOrgCaches()));
  }
  updateSite(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/organization/sites/${id}`, payload).pipe(map((res) => mapSites([res])[0]), tap(() => this.clearOrgCaches()));
  }
  deleteSite(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/organization/sites/${id}`).pipe(tap(() => this.clearOrgCaches()));
  }
  getLocations() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/locations`).pipe(map((res) => mapLocations(res)));
  }
  getOrgUsers() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/users`).pipe(map((res) => mapOrgUsers(res)));
  }
  getDevices() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/devices`).pipe(map((res) => mapDevices(res)));
  }
  getVariables() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/variables`).pipe(map((res) => mapVariables(res)));
  }
  getEmployees() {
    return this.getCachedOrgList("employees", `${appConfigValues.apiBaseUrl}/organization/employees`, (res) => mapEmployees(res));
  }
  getGroups(forceRefresh = false) {
    if (forceRefresh) {
      this.clearOrgCaches();
    }
    return this.getCachedOrgList("groups", `${appConfigValues.apiBaseUrl}/organization/groups`, (res) => mapGroups(res));
  }
  getGroupInviteCandidates() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/group-invite-candidates`).pipe(map((res) => mapUsers(res)));
  }
  getSiteNavigation() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/sitecontent/navigation`);
  }
  getSiteContentPage(section, topic) {
    const suffix = topic ? `?topic=${encodeURIComponent(topic)}` : "";
    return this.http.get(`${appConfigValues.apiBaseUrl}/sitecontent/${section}${suffix}`);
  }
  getAdminSiteContent() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/sitecontent/admin/all`);
  }
  updateSiteMenuSection(section, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/sitecontent/admin/sections/${section}`, payload);
  }
  createSiteMenuGroup(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/sitecontent/admin/groups`, payload);
  }
  updateSiteMenuGroup(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/sitecontent/admin/groups/${id}`, payload);
  }
  deleteSiteMenuGroup(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/sitecontent/admin/groups/${id}`);
  }
  createSiteMenuTopic(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/sitecontent/admin/topics`, payload);
  }
  updateSiteMenuTopic(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/sitecontent/admin/topics/${id}`, payload);
  }
  deleteSiteMenuTopic(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/sitecontent/admin/topics/${id}`);
  }
  upsertSiteContentEntry(payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/sitecontent/admin/entries`, payload);
  }
  getCmsPageByKey(routeKey) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/cms/pages/by-key/${encodeURIComponent(routeKey)}`);
  }
  getCmsPageByPath(path) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/cms/pages/by-path?path=${encodeURIComponent(path)}`);
  }
  getCmsNavigation() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/cms/navigation`);
  }
  getCmsAdminData() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/cms/admin/all`);
  }
  getCmsAdminPage(id, preview = true) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${id}?preview=${preview}`);
  }
  createCmsPage(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/cms/admin/pages`, payload);
  }
  updateCmsPage(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${id}`, payload);
  }
  deleteCmsPage(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${id}`);
  }
  restoreCmsPage(id) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${id}/restore`, {});
  }
  publishCmsPage(id) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${id}/publish`, {});
  }
  upsertCmsBlock(pageId, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${pageId}/blocks`, payload);
  }
  deleteCmsBlock(pageId, blockId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${pageId}/blocks/${blockId}`);
  }
  reorderCmsBlocks(pageId, blockIds, region) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${pageId}/blocks/reorder`, { blockIds, region });
  }
  seedCmsContent() {
    return this.http.post(`${appConfigValues.apiBaseUrl}/cms/admin/seed`, {});
  }
  upsertCmsNavigation(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/cms/admin/navigation`, payload);
  }
  deleteCmsNavigation(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/cms/admin/navigation/${id}`);
  }
  uploadCmsMedia(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/cms/admin/media`, payload);
  }
  deleteCmsMedia(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/cms/admin/media/${id}`);
  }
  getGroupInviteCandidatesForGroup(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/group-invite-candidates`, { params: { groupId: String(Number(groupId)) } }).pipe(map((res) => mapUsers(res)));
  }
  createGroup(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/groups`, payload).pipe(map((res) => mapGroups([res])[0]), tap(() => this.clearOrgCaches()));
  }
  updateGroup(groupId, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}`, payload).pipe(map((res) => mapGroups([res])[0]), tap(() => this.clearOrgCaches()));
  }
  addGroupMembers(groupId, payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}/members`, payload).pipe(map((res) => mapGroups([res])[0]), tap(() => this.clearOrgCaches()));
  }
  deleteGroupMember(groupId, empId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}/members/${Number(empId)}`).pipe(map((res) => mapGroups([res])[0]), tap(() => this.clearOrgCaches()));
  }
  deleteGroup(groupId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}`).pipe(tap(() => this.clearOrgCaches()));
  }
  sendGroupInvite(groupId, email, employeeId, tenantUserId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}/invites`, { email, employeeId, tenantUserId }).pipe(map((res) => mapGroupInvite(res)), tap(() => this.clearOrgCaches()));
  }
  getMyGroupInvites() {
    return this.getCachedOrgList("groupInvites", `${appConfigValues.apiBaseUrl}/organization/group-invites/mine`, (res) => mapGroupInvites(res));
  }
  acceptGroupInvite(userInviteId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/group-invites/${Number(userInviteId)}/accept`, {}).pipe(map((res) => mapGroupInvite(res)), tap(() => this.clearOrgCaches()));
  }
  deleteGroupInvite(userInviteId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/organization/group-invites/${Number(userInviteId)}`).pipe(tap(() => this.clearOrgCaches()));
  }
  getGroupCallHistory(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}/calls`);
  }
  createWorkspaceDirectChat(userId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/direct`, { userId }).pipe(tap(() => this.clearOrgCaches()));
  }
  getWorkspaceChatContactRequests() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/contacts/requests`);
  }
  searchWorkspaceChatDirectory(query) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/directory?query=${encodeURIComponent(query.trim())}`);
  }
  getWorkspaceChatContacts() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/contacts`);
  }
  sendWorkspaceChatContactRequest(recipientUserId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/contacts/requests`, { recipientUserId });
  }
  acceptWorkspaceChatContactRequest(id) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/contacts/requests/${Number(id)}/accept`, {});
  }
  declineWorkspaceChatContactRequest(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/workspace-chat/contacts/requests/${Number(id)}`);
  }
  createWorkspaceChatAutomation(groupId, name) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/automations`, { groupId, name });
  }
  getWorkspaceChatAssistant(groupId, mode, text) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/assistant`, { groupId, mode, text });
  }
  leaveGroup(groupId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}/leave`, {}).pipe(tap(() => this.clearOrgCaches()));
  }
  getWorkspaceChatMessages(groupId, search, cursor, pageSize = 50) {
    const query = new URLSearchParams({ groupId: String(Number(groupId)) });
    if (search?.trim())
      query.set("search", search.trim());
    if (cursor)
      query.set("cursor", cursor);
    query.set("pageSize", String(pageSize));
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat?${query.toString()}`);
  }
  getWorkspaceChatMessageContext(messageId, radius = 40) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/context?radius=${Number(radius)}`);
  }
  searchWorkspaceChat(filters) {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== void 0 && value !== null && value !== "")
        query.set(key, String(value));
    });
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/search?${query.toString()}`);
  }
  getWorkspaceChatUserSettings() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/settings`);
  }
  updateWorkspaceChatUserSettings(request) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/workspace-chat/settings`, request);
  }
  deleteWorkspaceChatMessageForMe(messageId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/delete-for-me`, {});
  }
  deleteWorkspaceChatMessageForEveryone(messageId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/delete-for-everyone`, {});
  }
  toggleWorkspaceChatSave(messageId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/save`, {});
  }
  getWorkspaceChatMessageReceipts(messageId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/receipts`);
  }
  getWorkspaceChatPermissions(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/groups/${Number(groupId)}/permissions`);
  }
  updateWorkspaceChatPermissions(groupId, request) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/workspace-chat/groups/${Number(groupId)}/permissions`, request);
  }
  createWorkspaceChatInvite(groupId, expiresInHours = 168) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/groups/${Number(groupId)}/invites`, { expiresInHours });
  }
  getWorkspaceChatInvites(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/groups/${Number(groupId)}/invites`);
  }
  revokeWorkspaceChatInvite(inviteId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/workspace-chat/invites/${Number(inviteId)}`);
  }
  joinWorkspaceChatInvite(token) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/invites/${encodeURIComponent(token)}/join`, {});
  }
  getWorkspaceChatMessage(messageId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}`);
  }
  getWorkspaceChatThread(messageId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/thread`);
  }
  sendWorkspaceChatMessage(request) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat`, request);
  }
  registerWorkspaceChatDeviceKey(request) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/device-key`, request);
  }
  getWorkspaceChatEncryptionDevices() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/devices`);
  }
  revokeWorkspaceChatEncryptionDevice(deviceKeyId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/device-key/${encodeURIComponent(deviceKeyId)}`);
  }
  getCurrentWorkspaceChatEncryptionEpoch(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/epochs/current?groupId=${Number(groupId)}`);
  }
  getWorkspaceChatEncryptionEpoch(epochId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/epochs/${Number(epochId)}`);
  }
  createWorkspaceChatEncryptionEpoch(groupId, reason, envelopes) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/epochs`, { groupId, reason, envelopes });
  }
  getWorkspaceChatEncryptionRecipients(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/recipients?groupId=${Number(groupId)}`);
  }
  getWorkspaceChatFileVersions(messageId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/versions`);
  }
  getWorkspaceChatMediaLibrary(groupId, type, search) {
    const query = new URLSearchParams({ groupId: String(Number(groupId)), type });
    if (search?.trim())
      query.set("search", search.trim());
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/media-library?${query.toString()}`);
  }
  updateWorkspaceChatMessage(messageId, body, attachmentUrl, encryptedEnvelopes, epoch) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}`, __spreadValues({ body, attachmentUrl, encryptedEnvelopes }, epoch));
  }
  deleteWorkspaceChatMessage(messageId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}`);
  }
  markWorkspaceChatMessageRead(messageId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/read`, {});
  }
  toggleWorkspaceChatPin(messageId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/pin`, {});
  }
  toggleWorkspaceChatReaction(messageId, emoji) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/reactions`, { emoji });
  }
  toggleWorkspaceChatStar(messageId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/star`, {});
  }
  forwardWorkspaceChatMessage(messageId, groupId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/forward`, { groupId });
  }
  getWorkspaceChatPreference(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/preferences?groupId=${Number(groupId)}`);
  }
  getWorkspaceChatPreferences() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/preferences/all`);
  }
  getWorkspaceChatAudit(groupId, take = 200) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/audit?groupId=${Number(groupId)}&take=${Number(take)}`);
  }
  getWorkspaceChatWiki(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/wiki?groupId=${Number(groupId)}`);
  }
  getWorkspaceChatContactCard() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/contact-card`);
  }
  saveWorkspaceChatWiki(request) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/wiki`, request);
  }
  deleteWorkspaceChatWiki(pageId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/workspace-chat/wiki/${Number(pageId)}`);
  }
  getWorkspaceChatCallSessions(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/calls?groupId=${Number(groupId)}`);
  }
  getWorkspaceMeetingIntegrations(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/calls/integrations?groupId=${Number(groupId)}`);
  }
  enableWorkspaceMeetingDialIn(groupId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/calls/dial-in`, { groupId });
  }
  startWorkspaceMeetingLiveStream(groupId, platform, destinationId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/calls/live-stream`, { groupId, platform, destinationId });
  }
  stopWorkspaceMeetingLiveStream(groupId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/workspace-chat/calls/live-stream?groupId=${Number(groupId)}`);
  }
  getWorkspaceTranslationStatus() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/translation/status`);
  }
  translateWorkspaceCaption(groupId, text, sourceLanguage, targetLanguage) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/translation`, { groupId, text, sourceLanguage, targetLanguage });
  }
  getWorkspaceImageGenerationStatus() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/ai-images/status`);
  }
  generateWorkspaceImage(groupId, prompt, size) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/ai-images/generate`, { groupId, prompt, size }, { responseType: "blob" });
  }
  updateWorkspaceChatPreference(groupId, request) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/workspace-chat/preferences?groupId=${Number(groupId)}`, request);
  }
  getWorkspaceChatBusinessProfile(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/business-profile?groupId=${Number(groupId)}`);
  }
  saveWorkspaceChatBusinessProfile(profile) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/workspace-chat/business-profile`, profile);
  }
  clearWorkspaceChat(groupId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/clear?groupId=${Number(groupId)}`, {});
  }
  exportWorkspaceChat(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/export?groupId=${Number(groupId)}`, { responseType: "blob" });
  }
  saveWorkspaceChatCloudBackup(groupId, encryptedPayload, salt, iv) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/workspace-chat/cloud-backup`, { groupId, encryptedPayload, salt, iv });
  }
  getWorkspaceChatCloudBackup(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/cloud-backup?groupId=${Number(groupId)}`);
  }
  deleteWorkspaceChatCloudBackup(groupId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/workspace-chat/cloud-backup?groupId=${Number(groupId)}`);
  }
  reportWorkspaceChatMessage(messageId, reportedUserId, reason) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/reports`, { messageId, reportedUserId, reason });
  }
  toggleWorkspaceChatBlock(userId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/users/${Number(userId)}/block`, {});
  }
  createWorkspaceChatPoll(groupId, question, options, allowsMultiple = false, encryptedEnvelopes) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/polls`, { groupId, question, options, allowsMultiple, encryptedEnvelopes });
  }
  voteWorkspaceChatPoll(optionId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/poll-options/${Number(optionId)}/vote`, {});
  }
  createWorkspaceChatTask(groupId, title, description, dueAtUtc, encryptedEnvelopes) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/tasks`, { groupId, title, description, dueAtUtc, encryptedEnvelopes });
  }
  toggleWorkspaceChatTask(taskId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/tasks/${Number(taskId)}/toggle`, {});
  }
  uploadWorkspaceChatFile(groupId, file, original = file) {
    const form = new FormData();
    form.append("groupId", String(Number(groupId)));
    form.append("file", file, file.name);
    form.append("originalName", original.name);
    form.append("originalContentType", original.type || "application/octet-stream");
    form.append("originalSize", String(original.size));
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/upload`, form);
  }
  uploadWorkspaceChatFileWithProgress(groupId, file, original = file) {
    const form = new FormData();
    form.append("groupId", String(Number(groupId)));
    form.append("file", file, file.name);
    form.append("originalName", original.name);
    form.append("originalContentType", original.type || "application/octet-stream");
    form.append("originalSize", String(original.size));
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/upload`, form, { observe: "events", reportProgress: true });
  }
  downloadWorkspaceChatFile(attachmentUrl) {
    return this.http.get(attachmentUrl, { responseType: "blob" });
  }
  getEmployeeById(id) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/employees/${id}`).pipe(map((res) => mapEmployees([res])[0]));
  }
  createEmployee(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/employees`, payload).pipe(map((res) => mapEmployees([res])[0]), tap(() => this.clearOrgCaches()));
  }
  updateEmployee(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/organization/employees/${id}`, payload).pipe(map((res) => mapEmployees([res])[0]), tap(() => this.clearOrgCaches()));
  }
  deleteEmployee(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/organization/employees/${id}`).pipe(tap(() => this.clearOrgCaches()));
  }
  getAssignLicenses() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/assignLicenses`).pipe(map((res) => mapAssignLicenses(res)));
  }
  getAssignLicensePageData() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/page-data`).pipe(map((res) => mapAssignLicensePageData(res)));
  }
  getAssignableSubscriptions() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/subscriptions`).pipe(map((res) => mapSubscriptions(res)));
  }
  getAssignLicenseById(id) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/${id}`).pipe(map((res) => mapAssignLicenses([res])[0]));
  }
  createAssignLicense(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/assignLicenses`, payload).pipe(map((res) => mapAssignLicenses([res])[0]), tap(() => {
      this.mySubscriptionsCache$ = void 0;
      this.clearOrgCaches();
    }));
  }
  updateAssignLicense(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/${id}`, payload).pipe(map((res) => mapAssignLicenses([res])[0]), tap(() => {
      this.mySubscriptionsCache$ = void 0;
      this.clearOrgCaches();
    }));
  }
  deleteAssignLicense(id, groupId) {
    const groupQuery = Number.isFinite(Number(groupId)) && Number(groupId) > 0 ? `?groupId=${Number(groupId)}` : "";
    return this.http.delete(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/${id}${groupQuery}`).pipe(tap(() => {
      this.mySubscriptionsCache$ = void 0;
      this.clearOrgCaches();
    }));
  }
  assignLicenseToGroup(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/group`, payload).pipe(map((res) => mapGroupLicenseAssignResult(res)), tap(() => {
      this.mySubscriptionsCache$ = void 0;
      this.clearOrgCaches();
    }));
  }
  submitBusinessAccessRequest(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/organization/business-access-request`, payload).pipe(map((res) => mapMessage(res)));
  }
  getTenantCountries() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/tenantmanagement/countries`).pipe(map((res) => mapTenantCountries(res)));
  }
  getTenantStates(countryId) {
    const suffix = countryId ? `?countryId=${Number(countryId)}` : "";
    return this.http.get(`${appConfigValues.apiBaseUrl}/tenantmanagement/states${suffix}`).pipe(map((res) => mapTenantStates(res)));
  }
  getTenantTimeZones() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/tenantmanagement/time-zones`).pipe(map((res) => mapTenantTimeZones(res)));
  }
  getTenants() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/tenantmanagement/tenants`).pipe(map((res) => mapTenantLookups(res)));
  }
  getTenantById(tenantId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/tenantmanagement/tenants/${Number(tenantId)}`).pipe(map((res) => mapTenantDetail(res)));
  }
  createTenant(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/tenantmanagement/tenants`, payload).pipe(map((res) => mapTenantDetail(res)));
  }
  getMySoftwareApps() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/softwareapps/mine`).pipe(map((res) => mapSoftwareApps(res)));
  }
  getGroupSoftwareApps(groupId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/softwareapps/groups/${Number(groupId)}`, {
      params: { refresh: Date.now().toString() },
      headers: { "Cache-Control": "no-cache", Pragma: "no-cache" }
    }).pipe(map((res) => mapSoftwareApps(res)));
  }
  installSoftwareApp(softwareAppId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/softwareapps/mine/${softwareAppId}`, {}).pipe(map((res) => mapMessage(res)));
  }
  uninstallSoftwareApp(softwareAppId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/softwareapps/mine/${softwareAppId}`).pipe(map((res) => mapMessage(res)));
  }
  getSoftwareAppLaunchUrl(softwareAppId, groupId) {
    const query = Number(groupId || 0) > 0 ? `?groupId=${Number(groupId)}` : "";
    return this.http.post(`${appConfigValues.apiBaseUrl}/softwareapps/${softwareAppId}/launch${query}`, {}).pipe(map((res) => (res?.launchUrl ?? "").trim()));
  }
  createProductSubcategory(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/productsubcategories`, payload).pipe(map((res) => mapProductSubcategory(res)));
  }
  updateProductSubcategory(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/productsubcategories/${id}`, payload).pipe(map((res) => mapProductSubcategory(res)));
  }
  deleteProductSubcategory(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/productsubcategories/${id}`);
  }
  getUsers() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/users`).pipe(map((res) => mapUsers(res)));
  }
  getUserById(id) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/users/${id}`).pipe(map((res) => mapUser(res)));
  }
  createUser(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/users`, toUserCreatePayload(payload));
  }
  updateUser(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/users/${id}`, toUserUpdatePayload(payload)).pipe(map((res) => mapMessage(res)));
  }
  blockUser(id, reason = "") {
    return this.http.put(`${appConfigValues.apiBaseUrl}/users/${id}/block`, {
      reason: reason.trim() || void 0
    }).pipe(map((res) => mapMessage(res)));
  }
  unblockUser(id) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/users/${id}/unblock`, {}).pipe(map((res) => mapMessage(res)));
  }
  deleteUser(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/users/${id}`);
  }
  resetUserPassword(id, newPassword) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/users/${id}/reset-password`, toResetPasswordPayload(newPassword)).pipe(map((res) => mapMessage(res)));
  }
  getMyProfile() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/users/me`).pipe(map((res) => mapUser(res)));
  }
  updateMyProfile(payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/users/me`, toProfilePayload(payload)).pipe(map((res) => mapMessage(res)));
  }
  deleteMyAccount(payload) {
    return this.http.request("delete", `${appConfigValues.apiBaseUrl}/users/me`, { body: payload }).pipe(map((res) => mapMessage(res)));
  }
  getMyAddresses() {
    return this.getCachedUserList("myAddresses", `${appConfigValues.apiBaseUrl}/users/addresses`, (res) => mapUserAddresses(res));
  }
  createCareerSubmission(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/careers`, payload).pipe(map((res) => mapCareerSubmission(res)));
  }
  getCareerSubmissions() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/careers`).pipe(map((res) => mapCareerSubmissions(res)));
  }
  setCareerSubmissionRead(id, isRead) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/careers/${id}/read?isRead=${isRead}`, {}).pipe(map((res) => mapCareerSubmission(res)));
  }
  deleteCareerSubmission(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/careers/${id}`);
  }
  getCareerResume(id) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/careers/${id}/resume`, { responseType: "blob" });
  }
  getUserAddresses(userId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/users/${userId}/addresses`).pipe(map((res) => mapUserAddresses(res)));
  }
  getAddressCountries() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/users/address-countries`).pipe(map((res) => mapAddressCountries(res)));
  }
  getAddressStates(countryId) {
    return this.http.get(`${appConfigValues.apiBaseUrl}/users/address-states?countryId=${countryId}`).pipe(map((res) => mapAddressStates(res)));
  }
  createMyAddress(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/users/addresses`, toUserAddressPayload(payload)).pipe(map((res) => mapUserAddress(res)), tap(() => this.clearUserCaches()));
  }
  createUserAddress(userId, payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/users/${userId}/addresses`, toUserAddressPayload(payload)).pipe(map((res) => mapUserAddress(res)), tap(() => this.clearUserCaches()));
  }
  updateMyAddress(id, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/users/addresses/${id}`, toUserAddressPayload(payload)).pipe(map((res) => mapUserAddress(res)), tap(() => this.clearUserCaches()));
  }
  updateUserAddress(userId, addressId, payload) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/users/${userId}/addresses/${addressId}`, toUserAddressPayload(payload)).pipe(map((res) => mapUserAddress(res)), tap(() => this.clearUserCaches()));
  }
  deleteMyAddress(id) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/users/addresses/${id}`).pipe(tap(() => this.clearUserCaches()));
  }
  deleteUserAddress(userId, addressId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/users/${userId}/addresses/${addressId}`).pipe(tap(() => this.clearUserCaches()));
  }
  getAiTechNews() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/news/ai-tech`).pipe(map((res) => mapNews(res)));
  }
  getLatestNews(region) {
    const params = new HttpParams().set("region", region);
    return this.http.get(`${appConfigValues.apiBaseUrl}/news/latest`, { params }).pipe(map((res) => mapNews(res)));
  }
  createRazorpayOrder(orderId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/payments/razorpay/order`, toRazorpayOrderPayload(orderId)).pipe(map((res) => mapRazorpayOrder(res)));
  }
  verifyRazorpayPayment(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/payments/razorpay/verify`, toRazorpayVerifyPayload(payload)).pipe(map((res) => mapMessage(res)), tap(() => {
      this.mySubscriptionsCache$ = void 0;
      this.clearOrgCaches();
    }));
  }
  sendOrderConfirmationEmail(orderId) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/email/order-confirmation/${orderId}`, {}).pipe(map((res) => mapEmailSendResult(res)));
  }
  requestOrderCancellation(orderId, reason) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/orders/${orderId}/cancel`, toCancellationRequestPayload(reason)).pipe(map((res) => mapCancellation(res)));
  }
  requestOrderReturn(orderId, reason) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/orders/${orderId}/return`, toCancellationRequestPayload(reason)).pipe(map((res) => mapCancellation(res)));
  }
  getMyCancellationRequests() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/ordercancellations/mine`).pipe(map((res) => mapCancellations(res)));
  }
  getCancellationRequests() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/ordercancellations`).pipe(map((res) => mapCancellations(res)));
  }
  reviewCancellationRequest(id, status, reviewComment) {
    return this.http.put(`${appConfigValues.apiBaseUrl}/ordercancellations/${id}/review`, toCancellationReviewPayload(status, reviewComment)).pipe(map((res) => mapCancellation(res)));
  }
  getTwoFactorSecurityStatus() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/users/me/security`).pipe(map((res) => mapTwoFactorSecurityStatus(res)));
  }
  startEmailTwoFactorSetup() {
    return this.http.post(`${appConfigValues.apiBaseUrl}/users/me/security/email/start`, {}).pipe(map((res) => ({ challengeToken: String(res?.challengeToken ?? ""), maskedEmail: String(res?.maskedEmail ?? "") })));
  }
  setupAuthenticator(method) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/users/me/security/authenticator/setup`, { method }).pipe(map((res) => ({
      method: String(res?.method ?? method),
      secret: String(res?.secret ?? ""),
      otpAuthUri: String(res?.otpAuthUri ?? ""),
      qrCodeDataUrl: String(res?.qrCodeDataUrl ?? ""),
      issuer: String(res?.issuer ?? ""),
      account: String(res?.account ?? "")
    })));
  }
  enableTwoFactor(payload) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/users/me/security/enable`, payload).pipe(map((res) => mapMessage(res)));
  }
  disableTwoFactor() {
    return this.http.post(`${appConfigValues.apiBaseUrl}/users/me/security/disable`, {}).pipe(map((res) => mapMessage(res)));
  }
  verifyTwoFactorLogin(twoFactorToken, code) {
    return this.http.post(`${appConfigValues.apiBaseUrl}/auth/twofactor/verify`, {
      twoFactorToken: twoFactorToken.trim(),
      code: code.trim()
    }).pipe(map((res) => mapAuthResponse(res)));
  }
  getAuthSessions() {
    return this.http.get(`${appConfigValues.apiBaseUrl}/auth/sessions`);
  }
  revokeAuthSession(sessionId) {
    return this.http.delete(`${appConfigValues.apiBaseUrl}/auth/sessions/${Number(sessionId)}`);
  }
  static \u0275fac = function ApiService_Factory(__ngFactoryType__) {
    return new (__ngFactoryType__ || _ApiService)(\u0275\u0275inject(HttpClient), \u0275\u0275inject(AuthService));
  };
  static \u0275prov = /* @__PURE__ */ \u0275\u0275defineInjectable({ token: _ApiService, factory: _ApiService.\u0275fac, providedIn: "root" });
};
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(ApiService, [{
    type: Injectable,
    args: [{ providedIn: "root" }]
  }], () => [{ type: HttpClient }, { type: AuthService }], null);
})();

export {
  ApiService
};
//# debugId=0151a08d-0759-59a6-8a4f-fccdeb74e0e6
//# sourceMappingURL=chunk-5YBYGT4Z.js.map
