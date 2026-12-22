import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, shareReplay, tap } from 'rxjs/operators';
import { appConfigValues } from './config';
import { AuthService } from './auth.service';
import {
  AddressCountry,
  AddressState,
  ApiMessage,
  AuthResponse,
  ApiUser,
  CancellationRequest,
  CareerSubmission,
  ComboOffer,
  ComboOfferUpsert,
  CheckoutQuote,
  AssignLicensePageData,
  AssignLicenseItem,
  DepartmentItem,
  DesignationItem,
  DeviceItem,
  EmployeeItem,
  GroupCallHistoryItem,
  GroupInviteItem,
  GroupItem,
  isOrganizationGroup,
  GroupLicenseAssignResult,
  HomeCarouselSlide,
  HomeCarouselSlideUpsert,
  LocationItem,
  NewsItem,
  OrgUserItem,
  Order,
  Product,
  ProductCategory,
  ProductSubcategory,
  ProductUpsertPayload,
  ProductReview,
  ProductPlan,
  RazorpayOrderResponse,
  SoftwareApp,
  Subscription,
  TenantCountryItem,
  TenantDetail,
  TenantLookup,
  TenantStateItem,
  TenantTimeZoneItem,
  TenantTypeItem,
  VariableItem,
  SiteItem,
  UserAddress,
  TwoFactorSecurityStatus,
  V2OrderCreated,
  WorkspaceChatMessage,
  WorkspaceChatPreference,
  WorkspaceChatAuditEvent,
  WorkspaceChatWikiPage,
  WorkspaceChatContactCard,
  WorkspaceChatCallSession,
  WorkspaceChatDeviceEncryptionKey,
  WorkspaceChatEncryptedEnvelopeRequest,
  WorkspaceChatCloudBackup,
  AuthSession,
  WorkspaceChatBusinessProfile,
  CmsAdminData,
  CmsBlock,
  CmsBlockRegion,
  CmsBlockType,
  CmsNavigationItem,
  CmsMedia,
  CmsPage,
  CmsPageSummary,
  SiteContentAdminData,
  SiteContentEntry,
  SiteContentPage,
  SiteContentSectionKey,
  SiteMenuGroup,
  SiteMenuSection,
  SiteMenuTopic
} from './models';
import {
  mapCancellation,
  mapCancellations,
  mapCareerSubmission,
  mapCareerSubmissions,
  mapMessage,
  mapDepartments,
  mapDesignations,
  mapDevices,
  mapEmployees,
  mapLocations,
  mapNews,
  mapOrgUsers,
  mapOrder,
  mapOrders,
  mapProduct,
  mapProductReview,
  mapProductReviews,
  mapProducts,
  mapProductCategories,
  mapProductCategory,
  mapProductSubcategories,
  mapProductSubcategory,
  mapAddressCountries,
  mapAddressStates,
  mapAuthResponse,
  mapRazorpayOrder,
  mapUser,
  mapUserAddress,
  mapUserAddresses,
  mapTwoFactorSecurityStatus,
  mapUsers,
  toCancellationRequestPayload,
  toCancellationReviewPayload,
  toCheckoutPayload,
  mapEmailSendResult,
  mapGroupInvite,
  mapGroupInvites,
  mapGroups,
  mapGroupLicenseAssignResult,
  mapSoftwareApps,
  mapSites,
  mapProductPlans,
  mapSubscriptions,
  mapSubscription,
  mapTenantCountries,
  mapTenantDetail,
  mapTenantLookups,
  mapTenantStates,
  mapTenantTimeZones,
  mapTenantTypes,
  mapVariables,
  mapAssignLicenses,
  mapAssignLicensePageData,
  toProductPayload,
  toProductCategoryPayload,
  toProfilePayload,
  toRazorpayOrderPayload,
  toRazorpayVerifyPayload,
  toResetPasswordPayload,
  toUserAddressPayload,
  toUserCreatePayload,
  toUserUpdatePayload
} from './api.mappers';

export interface PurchasedAppConnection {
  adapter?: string;
  taskState?: string;
  integrationMessage?: string;
  authorizationRequired?: boolean;
  softwareAppId: number;
  groupId?: number | null;
  name: string;
  availability: string;
  connectionState: string;
  connectionId?: string;
  connectUrl?: string;
  actions: string[];
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  getPurchasedAppConnections(): Observable<{ apps: PurchasedAppConnection[] }> {
    return this.http.get<{ apps: PurchasedAppConnection[] }>(`${appConfigValues.apiBaseUrl}/software-app-connections`);
  }

  authorizeGoogleApp(softwareAppId: number, groupId?: number): Observable<{ destination: string }> {
    return this.http.post<{ destination: string }>(`${appConfigValues.apiBaseUrl}/software-app-connections/google/authorize`, { softwareAppId, groupId });
  }

  completeGoogleApp(state: string, code: string): Observable<{ state: string }> {
    return this.http.post<{ state: string }>(`${appConfigValues.apiBaseUrl}/software-app-connections/google/complete`, { state, code });
  }
  private comboOfferRevision = 0;
  private static readonly commonDepartmentNames = new Set(['operations', 'engineering', 'hr']);
  private static readonly commonDesignationNames = new Set(['manager', 'executive', 'engineer']);
  private static readonly commonSiteNames = new Set(['head office']);

  private readonly productListCache = new Map<string, Observable<Product[]>>();
  private readonly orgListCache = new Map<string, Observable<unknown>>();
  private readonly userListCache = new Map<string, Observable<unknown>>();
  private mySubscriptionsCache$?: Observable<Subscription[]>;

  constructor(
    private readonly http: HttpClient,
    private readonly auth: AuthService
  ) {}

  private clearProductCaches(): void {
    this.productListCache.clear();
  }

  private clearOrgCaches(): void {
    this.orgListCache.clear();
  }

  private clearUserCaches(): void {
    this.userListCache.clear();
  }

  private getCachedOrgList<T>(cacheKey: string, url: string, mapper: (res: unknown) => T): Observable<T> {
    const scopedCacheKey = this.currentUserScopedCacheKey(cacheKey);
    const existing = this.orgListCache.get(scopedCacheKey) as Observable<T> | undefined;
    if (existing) {
      return existing;
    }

    const request$ = this.http.get<unknown>(url).pipe(
      map((res) => mapper(res)),
      catchError((error) => {
        this.orgListCache.delete(scopedCacheKey);
        return throwError(() => error);
      }),
      shareReplay(1)
    );
    this.orgListCache.set(scopedCacheKey, request$);
    return request$;
  }

  private currentUserScopedCacheKey(cacheKey: string): string {
    const userId = this.auth.currentUserId();
    const email = (this.auth.currentUserEmail() || '').trim().toLowerCase();
    return `${userId || email || 'anonymous'}:${cacheKey}`;
  }

  private getCachedUserList<T>(cacheKey: string, url: string, mapper: (res: unknown) => T): Observable<T> {
    const existing = this.userListCache.get(cacheKey) as Observable<T> | undefined;
    if (existing) {
      return existing;
    }

    const request$ = this.http.get<unknown>(url).pipe(
      map((res) => mapper(res)),
      catchError((error) => {
        this.userListCache.delete(cacheKey);
        return throwError(() => error);
      }),
      shareReplay(1)
    );
    this.userListCache.set(cacheKey, request$);
    return request$;
  }

  checkout(
    shippingAddress: string,
    shippingAddressId: number | null,
    shippingPrice: number,
    discountPrice: number,
    items: Array<{ productId: number; productPlanId?: number; quantity: number; isGroupPlan?: boolean }>
  ): Observable<Order> {
    return this.http
      .post<unknown>(
        `${appConfigValues.apiBaseUrl}/orders/checkout`,
        toCheckoutPayload(shippingAddress, shippingAddressId, shippingPrice, discountPrice, items)
      )
      .pipe(map((res) => mapOrder(res)));
  }

  createCheckoutQuote(
    shippingAddressId: number | null,
    items: Array<{
      productId: number;
      productVariantId?: number;
      productPlanId?: number;
      quantity: number;
      isGroupPlan?: boolean;
      comboOfferId?: number;
      comboLinkId?: string;
    }>,
    couponCode?: string
  ): Observable<CheckoutQuote> {
    return this.http.post<CheckoutQuote>(`${appConfigValues.apiBaseUrl}/v2/checkout/quotes`, {
      shippingAddressId: shippingAddressId ?? undefined,
      couponCode: couponCode?.trim() || undefined,
      items
    });
  }

  createOrderFromQuote(quoteId: string, idempotencyKey: string): Observable<V2OrderCreated> {
    return this.http.post<V2OrderCreated>(
      `${appConfigValues.apiBaseUrl}/v2/orders`,
      { quoteId },
      { headers: { 'Idempotency-Key': idempotencyKey } }
    );
  }

  getComboOffers(hardwareProductId?: number, softwareProductId?: number, includeInactive = false): Observable<ComboOffer[]> {
    const params = new URLSearchParams();
    // A mutation increments this value so browsers and intermediary caches do
    // not serve the storefront list captured before an admin publication.
    params.set('_revision', String(this.comboOfferRevision));
    if (hardwareProductId) params.set('hardwareProductId', String(hardwareProductId));
    if (softwareProductId) params.set('softwareProductId', String(softwareProductId));
    if (includeInactive) params.set('includeInactive', 'true');
    const query = params.size ? `?${params.toString()}` : '';
    return this.http.get<ComboOffer[]>(`${appConfigValues.apiBaseUrl}/combo-offers${query}`);
  }

  saveComboOffer(offer: ComboOfferUpsert, id?: number): Observable<ComboOffer> {
    const request = id
      ? this.http.put<ComboOffer>(`${appConfigValues.apiBaseUrl}/combo-offers/${id}`, offer)
      : this.http.post<ComboOffer>(`${appConfigValues.apiBaseUrl}/combo-offers`, offer);
    return request.pipe(tap(() => this.comboOfferRevision++));
  }

  deleteComboOffer(id: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/combo-offers/${id}`)
      .pipe(tap(() => this.comboOfferRevision++));
  }

  getMyOrders(): Observable<Order[]> {
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/orders/mine`).pipe(map((res) => mapOrders(res)));
  }

  getOrders(): Observable<Order[]> {
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/orders`).pipe(map((res) => mapOrders(res)));
  }

  getOrderById(id: number): Observable<Order> {
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/orders/${id}`).pipe(map((res) => mapOrder(res)));
  }

  updateOrderShippingAddress(id: number, shippingAddressId: number | null, shippingAddress = ''): Observable<Order> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/orders/${id}/shipping-address`, {
        shippingAddressId: shippingAddressId ?? undefined,
        shippingAddress: shippingAddress.trim() || undefined
      })
      .pipe(map((res) => mapOrder(res)));
  }

  updateOrderStatus(id: number, status: number): Observable<Order> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/orders/${id}/status?status=${status}`, {})
      .pipe(map((res) => mapOrder(res)));
  }

  deleteOrder(id: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/orders/${id}`);
  }

  getProducts(
    includeInactive = false,
    upcoming?: boolean,
    homeBannerOnly?: boolean,
    smallBannerOnly?: boolean,
    isApp?: boolean
  ): Observable<Product[]> {
    const params = new URLSearchParams();
    if (includeInactive) {
      params.set('includeInactive', 'true');
    }
    if (typeof upcoming === 'boolean') {
      params.set('upcoming', String(upcoming));
    }
    if (typeof homeBannerOnly === 'boolean') {
      params.set('homeBannerOnly', String(homeBannerOnly));
    }
    if (typeof smallBannerOnly === 'boolean') {
      params.set('smallBannerOnly', String(smallBannerOnly));
    }
    if (typeof isApp === 'boolean') {
      params.set('isApp', String(isApp));
    }

    const query = params.toString();
    const url = query ? `${appConfigValues.apiBaseUrl}/products?${query}` : `${appConfigValues.apiBaseUrl}/products`;
    const cacheKey = query || '__default__';
    const existing = this.productListCache.get(cacheKey);
    if (existing) {
      return existing;
    }

    const request$ = this.http
      .get<unknown>(url)
      .pipe(
        map((res) => mapProducts(res)),
        catchError((error) => {
          this.productListCache.delete(cacheKey);
          return throwError(() => error);
        }),
        shareReplay(1)
      );
    this.productListCache.set(cacheKey, request$);
    return request$;
  }

  getProductById(id: number, includeInactive = false): Observable<Product> {
    const suffix = includeInactive ? '?includeInactive=true' : '';
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/products/${id}${suffix}`).pipe(map((res) => mapProduct(res)));
  }

  getProductPdfUrl(id: number, includeInactive = false): string {
    const suffix = includeInactive ? '?includeInactive=true' : '';
    return `${appConfigValues.apiBaseUrl}/products/${id}/pdf${suffix}`;
  }

  createProduct(payload: ProductUpsertPayload): Observable<Product> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/products`, toProductPayload(payload))
      .pipe(
        map((res) => mapProduct(res)),
        tap(() => this.clearProductCaches())
      );
  }

  updateProduct(id: number, payload: ProductUpsertPayload): Observable<Product> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/products/${id}`, toProductPayload(payload))
      .pipe(
        map((res) => mapProduct(res)),
        tap(() => this.clearProductCaches())
      );
  }

  deleteProduct(id: number): Observable<void> {
    return this.http
      .delete<void>(`${appConfigValues.apiBaseUrl}/products/${id}`)
      .pipe(tap(() => this.clearProductCaches()));
  }

  getHomeCarouselSlides(admin = false): Observable<HomeCarouselSlide[]> {
    const suffix = admin ? '/admin' : '';
    return this.http.get<HomeCarouselSlide[]>(`${appConfigValues.apiBaseUrl}/home-carousel${suffix}`)
      .pipe(map((slides) => slides.map((slide) => this.withHomeCarouselMediaUrl(slide))));
  }

  createHomeCarouselSlide(payload: HomeCarouselSlideUpsert): Observable<HomeCarouselSlide> {
    return this.http.post<HomeCarouselSlide>(`${appConfigValues.apiBaseUrl}/home-carousel`, payload)
      .pipe(map((slide) => this.withHomeCarouselMediaUrl(slide)));
  }

  updateHomeCarouselSlide(id: number, payload: HomeCarouselSlideUpsert): Observable<HomeCarouselSlide> {
    return this.http.put<HomeCarouselSlide>(`${appConfigValues.apiBaseUrl}/home-carousel/${id}`, payload)
      .pipe(map((slide) => this.withHomeCarouselMediaUrl(slide)));
  }

  reorderHomeCarouselSlides(slideIds: number[]): Observable<void> {
    return this.http.put<void>(`${appConfigValues.apiBaseUrl}/home-carousel/reorder`, { slideIds });
  }

  deleteHomeCarouselSlide(id: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/home-carousel/${id}`);
  }

  private withHomeCarouselMediaUrl(slide: HomeCarouselSlide): HomeCarouselSlide {
    const mediaUrl = slide.mediaUrl.startsWith('/api/')
      ? `${appConfigValues.apiBaseUrl}${slide.mediaUrl.slice(4)}`
      : slide.mediaUrl;
    const displayDurationValue = Number(slide.displayDurationValue) > 0
      ? Number(slide.displayDurationValue)
      : 5;
    const displayDurationUnit = slide.displayDurationUnit === 'minutes' ? 'minutes' : 'seconds';
    return { ...slide, mediaUrl, displayDurationValue, displayDurationUnit };
  }

  getProductReviews(productId: number): Observable<ProductReview[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/products/${productId}/reviews`)
      .pipe(map((res) => mapProductReviews(res)));
  }

  createProductReview(
    productId: number,
    payload: { reviewer: string; rating: number; reason: string }
  ): Observable<ProductReview> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/products/${productId}/reviews`, {
        reviewer: payload.reviewer,
        rating: payload.rating,
        reason: payload.reason
      })
      .pipe(map((res) => mapProductReview(res)));
  }

  setProductHomeBanner(id: number, enabled: boolean): Observable<Product> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/products/${id}/home-banner?enabled=${enabled}`, {})
      .pipe(
        map((res) => mapProduct(res)),
        tap(() => this.clearProductCaches())
      );
  }

  setProductSmallBanner(id: number, enabled: boolean): Observable<Product> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/products/${id}/small-banner?enabled=${enabled}`, {})
      .pipe(
        map((res) => mapProduct(res)),
        tap(() => this.clearProductCaches())
      );
  }

  setProductReviewVisibility(id: number, enabled: boolean): Observable<Product> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/products/${id}/user-reviews?enabled=${enabled}`, {})
      .pipe(
        map((res) => mapProduct(res)),
        tap(() => this.clearProductCaches())
      );
  }

  setProductReviewFormVisibility(id: number, enabled: boolean): Observable<Product> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/products/${id}/user-review-form?enabled=${enabled}`, {})
      .pipe(
        map((res) => mapProduct(res)),
        tap(() => this.clearProductCaches())
      );
  }

  getProductCategories(includeInactive = false): Observable<ProductCategory[]> {
    const suffix = includeInactive ? '?includeInactive=true' : '';
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/productcategories${suffix}`)
      .pipe(map((res) => mapProductCategories(res)));
  }

  createProductCategory(payload: {
    title: string;
    type?: string;
    subcategoryId?: number;
    whatWeOffer?: string;
    isActive: boolean;
    imageBase64?: string;
    watchVideoLinks?: string[];
    downloadFiles?: string[];
    softwareFiles?: string[];
    tools?: string[];
  }): Observable<ProductCategory> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/productcategories`, toProductCategoryPayload(payload))
      .pipe(map((res) => mapProductCategory(res)));
  }

  updateProductCategory(id: number, payload: {
    title: string;
    type?: string;
    subcategoryId?: number;
    whatWeOffer?: string;
    isActive: boolean;
    imageBase64?: string;
    watchVideoLinks?: string[];
    downloadFiles?: string[];
    softwareFiles?: string[];
    tools?: string[];
  }): Observable<ProductCategory> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/productcategories/${id}`, toProductCategoryPayload(payload))
      .pipe(map((res) => mapProductCategory(res)));
  }

  deleteProductCategory(id: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/productcategories/${id}`);
  }

  getProductSubcategories(categoryId?: number, includeInactive = false): Observable<ProductSubcategory[]> {
    const params: string[] = [];
    if (categoryId && Number.isFinite(categoryId)) {
      params.push(`categoryId=${categoryId}`);
    }
    if (includeInactive) {
      params.push('includeInactive=true');
    }
    const suffix = params.length > 0 ? `?${params.join('&')}` : '';
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/productsubcategories${suffix}`).pipe(map((res) => mapProductSubcategories(res)));
  }

  getSoftwareApps(): Observable<SoftwareApp[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/softwareapps`)
      .pipe(map((res) => mapSoftwareApps(res)));
  }

  getProductPlans(productId: number): Observable<ProductPlan[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/productplans?productId=${Number(productId)}`)
      .pipe(map((res) => mapProductPlans(res)));
  }

  replaceProductPlans(productId: number, plans: Array<{ productPlanId?: number; planType: 'Individual' | 'Group'; durationInMonths: number; noOfLicensesAssigned: number; price: number; offerPrice?: number; freePlan?: boolean; freeMonth?: number; planPoints?: string[]; isActive?: boolean }>): Observable<ProductPlan[]> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/productplans/${Number(productId)}`, plans)
      .pipe(map((res) => mapProductPlans(res)));
  }

  getMySubscriptions(forceRefresh = false): Observable<Subscription[]> {
    if (forceRefresh) {
      this.mySubscriptionsCache$ = undefined;
    }
    if (this.mySubscriptionsCache$) {
      return this.mySubscriptionsCache$;
    }

    this.mySubscriptionsCache$ = this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/subscriptions/mine`)
      .pipe(
        map((res) => mapSubscriptions(res)),
        catchError((error) => {
          this.mySubscriptionsCache$ = undefined;
          return throwError(() => error);
        }),
        shareReplay(1)
      );
    return this.mySubscriptionsCache$;
  }

  createSubscription(payload: { productPlanId: number; noOfLicenses: number }): Observable<Subscription> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/subscriptions`, {
        productPlanId: Number(payload.productPlanId),
        noOfLicenses: Number(payload.noOfLicenses)
      })
      .pipe(
        map((res) => mapSubscription(res)),
        tap(() => {
          this.mySubscriptionsCache$ = undefined;
          this.clearOrgCaches();
        })
      );
  }

  cancelSubscription(subscriptionId: number): Observable<ApiMessage> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/subscriptions/${Number(subscriptionId)}/cancel`, {})
      .pipe(
        map((res) => mapMessage(res)),
        tap(() => {
          this.mySubscriptionsCache$ = undefined;
          this.clearOrgCaches();
        })
      );
  }

  getTenantTypes(): Observable<TenantTypeItem[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/tenantmanagement/tenant-types`)
      .pipe(map((res) => mapTenantTypes(res)));
  }

  getDepartments(): Observable<DepartmentItem[]> {
    return this.getCachedOrgList(
      'departments',
      `${appConfigValues.apiBaseUrl}/organization/departments`,
      (res) => mapDepartments(res).filter((item) => !ApiService.commonDepartmentNames.has(item.name.trim().toLowerCase()))
    );
  }
  getDepartmentById(id: number): Observable<DepartmentItem> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/departments/${id}`)
      .pipe(map((res) => mapDepartments([res])[0]));
  }

  createDepartment(payload: { name: string; isActive?: boolean }): Observable<DepartmentItem> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/departments`, payload)
      .pipe(
        map((res) => mapDepartments([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  updateDepartment(id: number, payload: { name: string; isActive?: boolean }): Observable<DepartmentItem> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/organization/departments/${id}`, payload)
      .pipe(
        map((res) => mapDepartments([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  deleteDepartment(id: number): Observable<void> {
    return this.http
      .delete<void>(`${appConfigValues.apiBaseUrl}/organization/departments/${id}`)
      .pipe(tap(() => this.clearOrgCaches()));
  }

  getDesignations(): Observable<DesignationItem[]> {
    return this.getCachedOrgList(
      'designations',
      `${appConfigValues.apiBaseUrl}/organization/designations`,
      (res) => mapDesignations(res).filter((item) => !ApiService.commonDesignationNames.has(item.name.trim().toLowerCase()))
    );
  }
  getDesignationById(id: number): Observable<DesignationItem> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/designations/${id}`)
      .pipe(map((res) => mapDesignations([res])[0]));
  }

  createDesignation(payload: { name: string; isActive?: boolean }): Observable<DesignationItem> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/designations`, payload)
      .pipe(
        map((res) => mapDesignations([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  updateDesignation(id: number, payload: { name: string; isActive?: boolean }): Observable<DesignationItem> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/organization/designations/${id}`, payload)
      .pipe(
        map((res) => mapDesignations([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  deleteDesignation(id: number): Observable<void> {
    return this.http
      .delete<void>(`${appConfigValues.apiBaseUrl}/organization/designations/${id}`)
      .pipe(tap(() => this.clearOrgCaches()));
  }

  getSites(): Observable<SiteItem[]> {
    return this.getCachedOrgList(
      'sites',
      `${appConfigValues.apiBaseUrl}/organization/sites`,
      (res) => mapSites(res).filter((item) => !ApiService.commonSiteNames.has(item.name.trim().toLowerCase()))
    );
  }
  getSiteById(id: number): Observable<SiteItem> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/sites/${id}`)
      .pipe(map((res) => mapSites([res])[0]));
  }

  createSite(payload: { name: string; addressLine1: string; city?: string; isActive?: boolean }): Observable<SiteItem> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/sites`, payload)
      .pipe(
        map((res) => mapSites([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  updateSite(id: number, payload: { name: string; addressLine1: string; city?: string; isActive?: boolean }): Observable<SiteItem> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/organization/sites/${id}`, payload)
      .pipe(
        map((res) => mapSites([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  deleteSite(id: number): Observable<void> {
    return this.http
      .delete<void>(`${appConfigValues.apiBaseUrl}/organization/sites/${id}`)
      .pipe(tap(() => this.clearOrgCaches()));
  }

  getLocations(): Observable<LocationItem[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/locations`)
      .pipe(map((res) => mapLocations(res)));
  }

  getOrgUsers(): Observable<OrgUserItem[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/users`)
      .pipe(map((res) => mapOrgUsers(res)));
  }

  getDevices(): Observable<DeviceItem[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/devices`)
      .pipe(map((res) => mapDevices(res)));
  }

  getVariables(): Observable<VariableItem[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/variables`)
      .pipe(map((res) => mapVariables(res)));
  }

  getEmployees(): Observable<EmployeeItem[]> {
    return this.getCachedOrgList(
      'employees',
      `${appConfigValues.apiBaseUrl}/organization/employees`,
      (res) => mapEmployees(res)
    );
  }

  getGroups(forceRefresh = false): Observable<GroupItem[]> {
    if (forceRefresh) {
      this.clearOrgCaches();
    }
    return this.getCachedOrgList(
      'groups',
      `${appConfigValues.apiBaseUrl}/organization/groups`,
      (res) => mapGroups(res)
    );
  }

  getOrganizationGroups(forceRefresh = false): Observable<GroupItem[]> {
    return this.getGroups(forceRefresh).pipe(
      map((groups) => groups.filter(isOrganizationGroup))
    );
  }

  getGroupInviteCandidates(): Observable<ApiUser[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/group-invite-candidates`)
      .pipe(map((res) => mapUsers(res)));
  }

  getSiteNavigation(): Observable<SiteMenuSection[]> {
    return this.http.get<SiteMenuSection[]>(`${appConfigValues.apiBaseUrl}/sitecontent/navigation`);
  }

  getSiteContentPage(section: SiteContentSectionKey, topic?: string): Observable<SiteContentPage> {
    const suffix = topic ? `?topic=${encodeURIComponent(topic)}` : '';
    return this.http.get<SiteContentPage>(`${appConfigValues.apiBaseUrl}/sitecontent/${section}${suffix}`);
  }

  getAdminSiteContent(): Observable<SiteContentAdminData> {
    return this.http.get<SiteContentAdminData>(`${appConfigValues.apiBaseUrl}/sitecontent/admin/all`);
  }

  updateSiteMenuSection(section: SiteContentSectionKey, payload: Omit<SiteMenuSection, 'sectionKey' | 'groups'>): Observable<SiteMenuSection> {
    return this.http.put<SiteMenuSection>(`${appConfigValues.apiBaseUrl}/sitecontent/admin/sections/${section}`, payload);
  }

  createSiteMenuGroup(payload: Omit<SiteMenuGroup, 'siteMenuGroupId' | 'topics'>): Observable<SiteMenuGroup> {
    return this.http.post<SiteMenuGroup>(`${appConfigValues.apiBaseUrl}/sitecontent/admin/groups`, payload);
  }

  updateSiteMenuGroup(id: number, payload: Omit<SiteMenuGroup, 'siteMenuGroupId' | 'topics'>): Observable<SiteMenuGroup> {
    return this.http.put<SiteMenuGroup>(`${appConfigValues.apiBaseUrl}/sitecontent/admin/groups/${id}`, payload);
  }

  deleteSiteMenuGroup(id: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/sitecontent/admin/groups/${id}`);
  }

  createSiteMenuTopic(payload: Omit<SiteMenuTopic, 'siteMenuTopicId'>): Observable<SiteMenuTopic> {
    return this.http.post<SiteMenuTopic>(`${appConfigValues.apiBaseUrl}/sitecontent/admin/topics`, payload);
  }

  updateSiteMenuTopic(id: number, payload: Omit<SiteMenuTopic, 'siteMenuTopicId'>): Observable<SiteMenuTopic> {
    return this.http.put<SiteMenuTopic>(`${appConfigValues.apiBaseUrl}/sitecontent/admin/topics/${id}`, payload);
  }

  deleteSiteMenuTopic(id: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/sitecontent/admin/topics/${id}`);
  }

  upsertSiteContentEntry(payload: Omit<SiteContentEntry, 'siteContentEntryId'>): Observable<SiteContentEntry> {
    return this.http.put<SiteContentEntry>(`${appConfigValues.apiBaseUrl}/sitecontent/admin/entries`, payload);
  }

  getCmsPageByKey(routeKey: string): Observable<CmsPage> {
    return this.http.get<CmsPage>(`${appConfigValues.apiBaseUrl}/cms/pages/by-key/${encodeURIComponent(routeKey)}`);
  }

  getCmsPageByPath(path: string): Observable<CmsPage> {
    return this.http.get<CmsPage>(`${appConfigValues.apiBaseUrl}/cms/pages/by-path?path=${encodeURIComponent(path)}`);
  }

  getCmsNavigation(): Observable<CmsNavigationItem[]> {
    return this.http.get<CmsNavigationItem[]>(`${appConfigValues.apiBaseUrl}/cms/navigation`);
  }

  getCmsAdminData(): Observable<CmsAdminData> {
    return this.http.get<CmsAdminData>(`${appConfigValues.apiBaseUrl}/cms/admin/all`);
  }

  getCmsAdminPage(id: number, preview = true): Observable<CmsPage> {
    return this.http.get<CmsPage>(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${id}?preview=${preview}`);
  }

  createCmsPage(payload: { title: string; slug?: string; path?: string; audience: string; renderMode: string }): Observable<CmsPage> {
    return this.http.post<CmsPage>(`${appConfigValues.apiBaseUrl}/cms/admin/pages`, payload);
  }

  updateCmsPage(id: number, payload: { title: string; path: string; audience: string; renderMode: string; isPublished: boolean }): Observable<CmsPageSummary> {
    return this.http.put<CmsPageSummary>(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${id}`, payload);
  }

  deleteCmsPage(id: number): Observable<void> { return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${id}`); }
  restoreCmsPage(id: number): Observable<void> { return this.http.post<void>(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${id}/restore`, {}); }
  publishCmsPage(id: number): Observable<CmsPage> { return this.http.post<CmsPage>(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${id}/publish`, {}); }

  upsertCmsBlock(pageId: number, payload: { cmsBlockId?: number; blockType: CmsBlockType; region: CmsBlockRegion; sortOrder: number; content: Record<string, any> }): Observable<CmsBlock> {
    return this.http.put<CmsBlock>(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${pageId}/blocks`, payload);
  }

  deleteCmsBlock(pageId: number, blockId: number): Observable<void> { return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${pageId}/blocks/${blockId}`); }
  reorderCmsBlocks(pageId: number, blockIds: number[], region: CmsBlockRegion): Observable<void> { return this.http.put<void>(`${appConfigValues.apiBaseUrl}/cms/admin/pages/${pageId}/blocks/reorder`, { blockIds, region }); }
  seedCmsContent(): Observable<void> { return this.http.post<void>(`${appConfigValues.apiBaseUrl}/cms/admin/seed`, {}); }

  upsertCmsNavigation(payload: Omit<CmsNavigationItem, 'cmsNavigationItemId' | 'path'> & { cmsNavigationItemId?: number }): Observable<CmsNavigationItem> {
    return this.http.post<CmsNavigationItem>(`${appConfigValues.apiBaseUrl}/cms/admin/navigation`, payload);
  }

  deleteCmsNavigation(id: number): Observable<void> { return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/cms/admin/navigation/${id}`); }

  uploadCmsMedia(payload: { fileName: string; contentType: string; base64Data: string; altText: string }): Observable<CmsMedia> {
    return this.http.post<CmsMedia>(`${appConfigValues.apiBaseUrl}/cms/admin/media`, payload);
  }
  deleteCmsMedia(id: number): Observable<void> { return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/cms/admin/media/${id}`); }

  getGroupInviteCandidatesForGroup(groupId: number): Observable<ApiUser[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/group-invite-candidates`, { params: { groupId: String(Number(groupId)) } })
      .pipe(map((res) => mapUsers(res)));
  }

  createGroup(payload: {
    name: string;
    about?: string;
    isActive?: boolean;
    memberEmployeeIds?: number[];
    adminEmployeeIds?: number[];
    requireAdminApproval?: boolean;
    muteByDefault?: boolean;
    messagePermission?: 'all-members' | 'admins-only';
    privacy?: string;
    color?: string;
    groupPhotoDataUrl?: string | null;
    parentOrganizationGroupId?: number;
  }): Observable<GroupItem> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/groups`, payload)
      .pipe(
        map((res) => mapGroups([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  updateGroup(groupId: number, payload: {
    name: string;
    about?: string;
    isActive?: boolean;
    adminEmployeeIds?: number[];
    requireAdminApproval?: boolean;
    muteByDefault?: boolean;
    messagePermission?: 'all-members' | 'admins-only';
    privacy?: string;
    color?: string;
    groupPhotoDataUrl?: string | null;
    parentOrganizationGroupId?: number;
  }): Observable<GroupItem> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}`, payload)
      .pipe(
        map((res) => mapGroups([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  addGroupMembers(groupId: number, payload: {
    employeeIds: number[];
    adminEmployeeIds?: number[];
    isMuted?: boolean;
  }): Observable<GroupItem> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}/members`, payload)
      .pipe(
        map((res) => mapGroups([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  deleteGroupMember(groupId: number, empId: number): Observable<GroupItem> {
    return this.http
      .delete<unknown>(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}/members/${Number(empId)}`)
      .pipe(
        map((res) => mapGroups([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  deleteGroup(groupId: number): Observable<void> {
    return this.http
      .delete<void>(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}`)
      .pipe(tap(() => this.clearOrgCaches()));
  }

  sendGroupInvite(groupId: number, email: string, employeeId?: number, tenantUserId?: number): Observable<GroupInviteItem> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}/invites`, { email, employeeId, tenantUserId })
      .pipe(
        map((res) => mapGroupInvite(res)),
        tap(() => this.clearOrgCaches())
      );
  }

  getMyGroupInvites(): Observable<GroupInviteItem[]> {
    return this.getCachedOrgList(
      'groupInvites',
      `${appConfigValues.apiBaseUrl}/organization/group-invites/mine`,
      (res) => mapGroupInvites(res)
    );
  }

  acceptGroupInvite(userInviteId: number): Observable<GroupInviteItem> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/group-invites/${Number(userInviteId)}/accept`, {})
      .pipe(
        map((res) => mapGroupInvite(res)),
        tap(() => this.clearOrgCaches())
      );
  }

  deleteGroupInvite(userInviteId: number): Observable<void> {
    return this.http
      .delete<void>(`${appConfigValues.apiBaseUrl}/organization/group-invites/${Number(userInviteId)}`)
      .pipe(tap(() => this.clearOrgCaches()));
  }

  getGroupCallHistory(groupId: number): Observable<GroupCallHistoryItem[]> {
    return this.http.get<GroupCallHistoryItem[]>(
      `${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}/calls`
    );
  }

  createWorkspaceDirectChat(userId: number): Observable<{ groupId: number; name: string }> {
    return this.http.post<{ groupId: number; name: string }>(`${appConfigValues.apiBaseUrl}/workspace-chat/direct`, { userId })
      .pipe(tap(() => this.clearOrgCaches()));
  }

  createWorkspaceSelfChat(): Observable<{ groupId: number; name: string }> {
    return this.http.post<{ groupId: number; name: string }>(`${appConfigValues.apiBaseUrl}/workspace-chat/self`, {})
      .pipe(tap(() => this.clearOrgCaches()));
  }

  getWorkspaceChatContactRequests(): Observable<import('./models').WorkspaceChatContactRequest[]> {
    return this.http.get<import('./models').WorkspaceChatContactRequest[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/contacts/requests`);
  }

  searchWorkspaceChatDirectory(query: string): Observable<import('./models').WorkspaceChatDirectoryUser[]> {
    return this.http.get<import('./models').WorkspaceChatDirectoryUser[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/directory?query=${encodeURIComponent(query.trim())}`);
  }

  getWorkspaceChatContacts(): Observable<import('./models').WorkspaceChatContact[]> {
    return this.http.get<import('./models').WorkspaceChatContact[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/contacts`);
  }

  sendWorkspaceChatContactRequest(recipientUserId: number): Observable<import('./models').WorkspaceChatContactRequest> {
    return this.http.post<import('./models').WorkspaceChatContactRequest>(`${appConfigValues.apiBaseUrl}/workspace-chat/contacts/requests`, { recipientUserId });
  }

  acceptWorkspaceChatContactRequest(id: number): Observable<import('./models').WorkspaceChatContactRequest> {
    return this.http.post<import('./models').WorkspaceChatContactRequest>(`${appConfigValues.apiBaseUrl}/workspace-chat/contacts/requests/${Number(id)}/accept`, {});
  }

  declineWorkspaceChatContactRequest(id: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/contacts/requests/${Number(id)}`);
  }

  createWorkspaceChatAutomation(groupId: number, name: string): Observable<{ id: number; groupId: number; name: string; isActive: boolean; createdAtUtc: string; webhookUrl: string }> {
    return this.http.post<{ id: number; groupId: number; name: string; isActive: boolean; createdAtUtc: string; webhookUrl: string }>(`${appConfigValues.apiBaseUrl}/workspace-chat/automations`, { groupId, name });
  }

  getWorkspaceChatAssistant(groupId: number, mode: 'recap' | 'reply' | 'meeting', text?: string): Observable<{ summary: string; actionItems: string[]; decisions: string[]; smartReplies: string[] }> {
    return this.http.post<{ summary: string; actionItems: string[]; decisions: string[]; smartReplies: string[] }>(`${appConfigValues.apiBaseUrl}/workspace-chat/assistant`, { groupId, mode, text });
  }

  leaveGroup(groupId: number): Observable<void> {
    return this.http.post<void>(`${appConfigValues.apiBaseUrl}/organization/groups/${Number(groupId)}/leave`, {})
      .pipe(tap(() => this.clearOrgCaches()));
  }

  getWorkspaceChatMessages(groupId: number, search?: string, cursor?: string, pageSize = 50): Observable<import('./models').WorkspaceChatMessagePage> {
    const query = new URLSearchParams({ groupId: String(Number(groupId)) });
    if (search?.trim()) query.set('search', search.trim());
    if (cursor) query.set('cursor', cursor);
    query.set('pageSize', String(pageSize));
    return this.http.get<import('./models').WorkspaceChatMessagePage>(`${appConfigValues.apiBaseUrl}/workspace-chat?${query.toString()}`);
  }

  getWorkspaceChatMessageContext(messageId: number, radius = 40): Observable<import('./models').WorkspaceChatMessagePage> {
    return this.http.get<import('./models').WorkspaceChatMessagePage>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/context?radius=${Number(radius)}`);
  }

  searchWorkspaceChat(filters: import('./models').WorkspaceChatSearchFilters): Observable<import('./models').WorkspaceChatSearchPage> {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value !== undefined && value !== null && value !== '') query.set(key, String(value)); });
    return this.http.get<import('./models').WorkspaceChatSearchPage>(`${appConfigValues.apiBaseUrl}/workspace-chat/search?${query.toString()}`);
  }

  getWorkspaceChatUserSettings(): Observable<import('./models').WorkspaceChatUserSettings> {
    return this.http.get<import('./models').WorkspaceChatUserSettings>(`${appConfigValues.apiBaseUrl}/workspace-chat/settings`);
  }

  updateWorkspaceChatUserSettings(request: Partial<import('./models').WorkspaceChatUserSettings>): Observable<import('./models').WorkspaceChatUserSettings> {
    return this.http.put<import('./models').WorkspaceChatUserSettings>(`${appConfigValues.apiBaseUrl}/workspace-chat/settings`, request);
  }

  deleteWorkspaceChatMessageForMe(messageId: number): Observable<void> {
    return this.http.post<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/delete-for-me`, {});
  }

  deleteWorkspaceChatMessageForEveryone(messageId: number): Observable<WorkspaceChatMessage> {
    return this.http.post<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/delete-for-everyone`, {});
  }

  toggleWorkspaceChatSave(messageId: number): Observable<{ saved: boolean }> {
    return this.http.post<{ saved: boolean }>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/save`, {});
  }

  getWorkspaceChatMessageReceipts(messageId: number): Observable<import('./models').WorkspaceChatMessageReceipt[]> {
    return this.http.get<import('./models').WorkspaceChatMessageReceipt[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/receipts`);
  }

  getWorkspaceChatPermissions(groupId: number): Observable<import('./models').WorkspaceChatPermissionSet> {
    return this.http.get<import('./models').WorkspaceChatPermissionSet>(`${appConfigValues.apiBaseUrl}/workspace-chat/groups/${Number(groupId)}/permissions`);
  }

  updateWorkspaceChatPermissions(groupId: number, request: import('./models').WorkspaceChatPermissionSet): Observable<import('./models').WorkspaceChatPermissionSet> {
    return this.http.put<import('./models').WorkspaceChatPermissionSet>(`${appConfigValues.apiBaseUrl}/workspace-chat/groups/${Number(groupId)}/permissions`, request);
  }

  createWorkspaceChatInvite(groupId: number, expiresInHours = 168): Observable<import('./models').WorkspaceChatInvite> {
    return this.http.post<import('./models').WorkspaceChatInvite>(`${appConfigValues.apiBaseUrl}/workspace-chat/groups/${Number(groupId)}/invites`, { expiresInHours });
  }

  getWorkspaceChatInvites(groupId: number): Observable<import('./models').WorkspaceChatInvite[]> {
    return this.http.get<import('./models').WorkspaceChatInvite[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/groups/${Number(groupId)}/invites`);
  }

  revokeWorkspaceChatInvite(inviteId: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/invites/${Number(inviteId)}`);
  }

  joinWorkspaceChatInvite(token: string): Observable<void> {
    return this.http.post<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/invites/${encodeURIComponent(token)}/join`, {});
  }

  getWorkspaceChatMessage(messageId: number): Observable<WorkspaceChatMessage> {
    return this.http.get<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}`);
  }

  getWorkspaceChatThread(messageId: number): Observable<WorkspaceChatMessage[]> {
    return this.http.get<WorkspaceChatMessage[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/thread`);
  }

  sendWorkspaceChatMessage(request: { groupId: number; body: string; messageType?: string; attachmentUrl?: string; attachmentName?: string; attachmentSizeBytes?: number; attachmentMimeType?: string; attachmentDurationSeconds?: number; attachmentWidth?: number; attachmentHeight?: number; thumbnailUrl?: string; plaintextLength?: number; emojiOnly?: boolean; mentionsEveryone?: boolean; callType?: string; callStatus?: string; replyToMessageId?: number; scheduledForUtc?: string; isSilent?: boolean; albumId?: string; previousVersionMessageId?: number; clientMessageId?: string; encryptedEnvelopes?: WorkspaceChatEncryptedEnvelopeRequest[]; encryptionEpochId?: number; encryptedPayload?: string; encryptionNonce?: string; encryptedPayloadVersion?: number; encryptedAttachmentMetadata?: string; expiresAtUtc?: string }): Observable<WorkspaceChatMessage> {
    return this.http.post<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat`, request);
  }

  registerWorkspaceChatDeviceKey(request: { deviceKeyId: string; publicKeyJwk: string; deviceName: string }): Observable<WorkspaceChatDeviceEncryptionKey> {
    return this.http.put<WorkspaceChatDeviceEncryptionKey>(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/device-key`, request);
  }

  getWorkspaceChatEncryptionDevices(): Observable<import('./models').WorkspaceChatEncryptionDevice[]> {
    return this.http.get<import('./models').WorkspaceChatEncryptionDevice[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/devices`);
  }

  revokeWorkspaceChatEncryptionDevice(deviceKeyId: string): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/device-key/${encodeURIComponent(deviceKeyId)}`);
  }

  getCurrentWorkspaceChatEncryptionEpoch(groupId: number): Observable<import('./models').WorkspaceChatEncryptionEpoch> {
    return this.http.get<import('./models').WorkspaceChatEncryptionEpoch>(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/epochs/current?groupId=${Number(groupId)}`);
  }

  getWorkspaceChatEncryptionEpoch(epochId: number): Observable<import('./models').WorkspaceChatEncryptionEpoch> {
    return this.http.get<import('./models').WorkspaceChatEncryptionEpoch>(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/epochs/${Number(epochId)}`);
  }

  createWorkspaceChatEncryptionEpoch(groupId: number, reason: string, envelopes: import('./models').WorkspaceChatEpochEnvelope[]): Observable<import('./models').WorkspaceChatEncryptionEpoch> {
    return this.http.post<import('./models').WorkspaceChatEncryptionEpoch>(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/epochs`, { groupId, reason, envelopes });
  }

  getWorkspaceChatEncryptionRecipients(groupId: number): Observable<WorkspaceChatDeviceEncryptionKey[]> {
    return this.http.get<WorkspaceChatDeviceEncryptionKey[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/encryption/recipients?groupId=${Number(groupId)}`);
  }

  getWorkspaceChatFileVersions(messageId: number): Observable<WorkspaceChatMessage[]> {
    return this.http.get<WorkspaceChatMessage[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/versions`);
  }

  getWorkspaceChatMediaLibrary(groupId: number, type: 'gif' | 'sticker' | 'emoji', search?: string): Observable<WorkspaceChatMessage[]> {
    const query = new URLSearchParams({ groupId: String(Number(groupId)), type }); if (search?.trim()) query.set('search', search.trim());
    return this.http.get<WorkspaceChatMessage[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/media-library?${query.toString()}`);
  }

  updateWorkspaceChatMessage(messageId: number, body: string, attachmentUrl?: string, encryptedEnvelopes?: WorkspaceChatEncryptedEnvelopeRequest[], epoch?: { encryptionEpochId: number; encryptedPayload: string; encryptionNonce: string; encryptedPayloadVersion: number }): Observable<WorkspaceChatMessage> {
    return this.http.put<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}`, { body, attachmentUrl, encryptedEnvelopes, ...epoch });
  }

  deleteWorkspaceChatMessage(messageId: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}`);
  }

  markWorkspaceChatMessageRead(messageId: number): Observable<void> {
    return this.http.post<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/read`, {});
  }

  toggleWorkspaceChatPin(messageId: number): Observable<WorkspaceChatMessage> {
    return this.http.post<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/pin`, {});
  }

  getWorkspaceChatReactionParticipants(messageId: number): Observable<import('./models').WorkspaceChatReactionParticipant[]> {
    return this.http.get<import('./models').WorkspaceChatReactionParticipant[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/reactions`);
  }

  toggleWorkspaceChatReaction(messageId: number, emoji: string, removeOnly = false): Observable<WorkspaceChatMessage> {
    return this.http.post<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/reactions`, { emoji, removeOnly });
  }

  toggleWorkspaceChatStar(messageId: number): Observable<WorkspaceChatMessage> {
    return this.http.post<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/star`, {});
  }

  forwardWorkspaceChatMessage(messageId: number, groupId: number): Observable<WorkspaceChatMessage> {
    return this.http.post<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/${Number(messageId)}/forward`, { groupId });
  }

  getWorkspaceChatPreference(groupId: number): Observable<WorkspaceChatPreference> {
    return this.http.get<WorkspaceChatPreference>(`${appConfigValues.apiBaseUrl}/workspace-chat/preferences?groupId=${Number(groupId)}`);
  }

  getWorkspaceChatPreferences(): Observable<WorkspaceChatPreference[]> {
    return this.http.get<WorkspaceChatPreference[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/preferences/all`);
  }

  getWorkspaceChatAudit(groupId: number, take = 200): Observable<WorkspaceChatAuditEvent[]> {
    return this.http.get<WorkspaceChatAuditEvent[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/audit?groupId=${Number(groupId)}&take=${Number(take)}`);
  }

  getWorkspaceChatWiki(groupId: number): Observable<WorkspaceChatWikiPage[]> {
    return this.http.get<WorkspaceChatWikiPage[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/wiki?groupId=${Number(groupId)}`);
  }

  getWorkspaceChatContactCard(): Observable<WorkspaceChatContactCard> {
    return this.http.get<WorkspaceChatContactCard>(`${appConfigValues.apiBaseUrl}/workspace-chat/contact-card`);
  }

  saveWorkspaceChatWiki(request: { groupId: number; id?: number; title: string; body: string; expectedVersion?: number }): Observable<WorkspaceChatWikiPage> {
    return this.http.post<WorkspaceChatWikiPage>(`${appConfigValues.apiBaseUrl}/workspace-chat/wiki`, request);
  }

  deleteWorkspaceChatWiki(pageId: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/wiki/${Number(pageId)}`);
  }

  getWorkspaceChatCallSessions(groupId: number): Observable<WorkspaceChatCallSession[]> {
    return this.http.get<WorkspaceChatCallSession[]>(`${appConfigValues.apiBaseUrl}/workspace-chat/calls?groupId=${Number(groupId)}`);
  }

  getWorkspaceMeetingIntegrations(groupId: number): Observable<import('./models').WorkspaceMeetingIntegration> {
    return this.http.get<import('./models').WorkspaceMeetingIntegration>(`${appConfigValues.apiBaseUrl}/workspace-chat/calls/integrations?groupId=${Number(groupId)}`);
  }

  enableWorkspaceMeetingDialIn(groupId: number): Observable<import('./models').WorkspaceMeetingIntegration> {
    return this.http.post<import('./models').WorkspaceMeetingIntegration>(`${appConfigValues.apiBaseUrl}/workspace-chat/calls/dial-in`, { groupId });
  }

  startWorkspaceMeetingLiveStream(groupId: number, platform: 'youtube' | 'facebook', destinationId?: string): Observable<import('./models').WorkspaceMeetingIntegration> {
    return this.http.post<import('./models').WorkspaceMeetingIntegration>(`${appConfigValues.apiBaseUrl}/workspace-chat/calls/live-stream`, { groupId, platform, destinationId });
  }

  stopWorkspaceMeetingLiveStream(groupId: number): Observable<import('./models').WorkspaceMeetingIntegration> {
    return this.http.delete<import('./models').WorkspaceMeetingIntegration>(`${appConfigValues.apiBaseUrl}/workspace-chat/calls/live-stream?groupId=${Number(groupId)}`);
  }

  getWorkspaceTranslationStatus(): Observable<{ enabled: boolean }> {
    return this.http.get<{ enabled: boolean }>(`${appConfigValues.apiBaseUrl}/workspace-chat/translation/status`);
  }

  translateWorkspaceCaption(groupId: number, text: string, sourceLanguage: string, targetLanguage: string): Observable<{ translatedText: string; detectedLanguage: string }> {
    return this.http.post<{ translatedText: string; detectedLanguage: string }>(`${appConfigValues.apiBaseUrl}/workspace-chat/translation`, { groupId, text, sourceLanguage, targetLanguage });
  }

  getWorkspaceImageGenerationStatus(): Observable<{ enabled: boolean }> {
    return this.http.get<{ enabled: boolean }>(`${appConfigValues.apiBaseUrl}/workspace-chat/ai-images/status`);
  }

  generateWorkspaceImage(groupId: number, prompt: string, size: '1024x1024' | '1024x1536' | '1536x1024'): Observable<Blob> {
    return this.http.post(`${appConfigValues.apiBaseUrl}/workspace-chat/ai-images/generate`, { groupId, prompt, size }, { responseType: 'blob' });
  }

  updateWorkspaceChatPreference(groupId: number, request: Partial<WorkspaceChatPreference> & { markAsUnread?: boolean }): Observable<WorkspaceChatPreference> {
    return this.http.put<WorkspaceChatPreference>(`${appConfigValues.apiBaseUrl}/workspace-chat/preferences?groupId=${Number(groupId)}`, request);
  }

  getWorkspaceChatBusinessProfile(groupId: number): Observable<WorkspaceChatBusinessProfile> {
    return this.http.get<WorkspaceChatBusinessProfile>(`${appConfigValues.apiBaseUrl}/workspace-chat/business-profile?groupId=${Number(groupId)}`);
  }

  saveWorkspaceChatBusinessProfile(profile: Omit<WorkspaceChatBusinessProfile, 'updatedAtUtc'>): Observable<WorkspaceChatBusinessProfile> {
    return this.http.put<WorkspaceChatBusinessProfile>(`${appConfigValues.apiBaseUrl}/workspace-chat/business-profile`, profile);
  }

  clearWorkspaceChat(groupId: number): Observable<void> {
    return this.http.post<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/clear?groupId=${Number(groupId)}`, {});
  }

  exportWorkspaceChat(groupId: number): Observable<Blob> {
    return this.http.get(`${appConfigValues.apiBaseUrl}/workspace-chat/export?groupId=${Number(groupId)}`, { responseType: 'blob' });
  }

  saveWorkspaceChatCloudBackup(groupId: number, encryptedPayload: string, salt: string, iv: string): Observable<WorkspaceChatCloudBackup> {
    return this.http.put<WorkspaceChatCloudBackup>(`${appConfigValues.apiBaseUrl}/workspace-chat/cloud-backup`, { groupId, encryptedPayload, salt, iv });
  }

  getWorkspaceChatCloudBackup(groupId: number): Observable<WorkspaceChatCloudBackup> {
    return this.http.get<WorkspaceChatCloudBackup>(`${appConfigValues.apiBaseUrl}/workspace-chat/cloud-backup?groupId=${Number(groupId)}`);
  }

  deleteWorkspaceChatCloudBackup(groupId: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/cloud-backup?groupId=${Number(groupId)}`);
  }

  reportWorkspaceChatMessage(messageId: number, reportedUserId: number, reason: string): Observable<void> {
    return this.http.post<void>(`${appConfigValues.apiBaseUrl}/workspace-chat/reports`, { messageId, reportedUserId, reason });
  }

  toggleWorkspaceChatBlock(userId: number): Observable<{ blocked: boolean }> {
    return this.http.post<{ blocked: boolean }>(`${appConfigValues.apiBaseUrl}/workspace-chat/users/${Number(userId)}/block`, {});
  }

  createWorkspaceChatPoll(groupId: number, question: string, options: string[], allowsMultiple = false, encryptedEnvelopes?: WorkspaceChatEncryptedEnvelopeRequest[]): Observable<WorkspaceChatMessage> {
    return this.http.post<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/polls`, { groupId, question, options, allowsMultiple, encryptedEnvelopes });
  }

  voteWorkspaceChatPoll(optionId: number): Observable<WorkspaceChatMessage> {
    return this.http.post<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/poll-options/${Number(optionId)}/vote`, {});
  }

  createWorkspaceChatTask(groupId: number, title: string, description?: string, dueAtUtc?: string, encryptedEnvelopes?: WorkspaceChatEncryptedEnvelopeRequest[]): Observable<WorkspaceChatMessage> {
    return this.http.post<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/tasks`, { groupId, title, description, dueAtUtc, encryptedEnvelopes });
  }

  toggleWorkspaceChatTask(taskId: number): Observable<WorkspaceChatMessage> {
    return this.http.post<WorkspaceChatMessage>(`${appConfigValues.apiBaseUrl}/workspace-chat/tasks/${Number(taskId)}/toggle`, {});
  }

  uploadWorkspaceChatFile(groupId: number, file: File, original: Pick<File, 'name' | 'type' | 'size'> = file): Observable<{ attachmentUrl: string; attachmentName: string; messageType: 'image' | 'file' | 'audio' | 'video' }> {
    const form = new FormData();
    form.append('groupId', String(Number(groupId)));
    form.append('file', file, file.name);
    form.append('originalName', original.name);
    form.append('originalContentType', original.type || 'application/octet-stream');
    form.append('originalSize', String(original.size));
    return this.http.post<{ attachmentUrl: string; attachmentName: string; messageType: 'image' | 'file' | 'audio' | 'video' }>(`${appConfigValues.apiBaseUrl}/workspace-chat/upload`, form);
  }

  uploadWorkspaceChatFileWithProgress(groupId: number, file: File, original: Pick<File, 'name' | 'type' | 'size'> = file): Observable<HttpEvent<{ attachmentUrl: string; attachmentName: string; messageType: 'image' | 'file' | 'audio' | 'video' }>> {
    const form = new FormData(); form.append('groupId', String(Number(groupId))); form.append('file', file, file.name); form.append('originalName', original.name); form.append('originalContentType', original.type || 'application/octet-stream'); form.append('originalSize', String(original.size));
    return this.http.post<{ attachmentUrl: string; attachmentName: string; messageType: 'image' | 'file' | 'audio' | 'video' }>(`${appConfigValues.apiBaseUrl}/workspace-chat/upload`, form, { observe: 'events', reportProgress: true });
  }

  downloadWorkspaceChatFile(attachmentUrl: string): Observable<Blob> {
    return this.http.get(attachmentUrl, { responseType: 'blob' });
  }

  getEmployeeById(id: number): Observable<EmployeeItem> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/employees/${id}`)
      .pipe(map((res) => mapEmployees([res])[0]));
  }

  createEmployee(payload: {
    empCode: string;
    firstName: string;
    lastName?: string;
    primaryEmail: string;
    password: string;
    confirmPassword: string;
    gender?: string;
    dob?: string;
    designationId: number;
    departmentId: number;
    siteId: number;
    addressLine1?: string;
    isActive?: boolean;
  }): Observable<EmployeeItem> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/employees`, payload)
      .pipe(
        map((res) => mapEmployees([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  updateEmployee(id: number, payload: {
    empCode: string;
    firstName: string;
    lastName?: string;
    primaryEmail: string;
    password: string;
    confirmPassword: string;
    gender?: string;
    dob?: string;
    designationId: number;
    departmentId: number;
    siteId: number;
    addressLine1?: string;
    isActive?: boolean;
  }): Observable<EmployeeItem> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/organization/employees/${id}`, payload)
      .pipe(
        map((res) => mapEmployees([res])[0]),
        tap(() => this.clearOrgCaches())
      );
  }

  deleteEmployee(id: number): Observable<void> {
    return this.http
      .delete<void>(`${appConfigValues.apiBaseUrl}/organization/employees/${id}`)
      .pipe(tap(() => this.clearOrgCaches()));
  }

  getAssignLicenses(): Observable<AssignLicenseItem[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/assignLicenses`)
      .pipe(map((res) => mapAssignLicenses(res)));
  }

  getAssignLicensePageData(): Observable<AssignLicensePageData> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/page-data`)
      .pipe(map((res) => mapAssignLicensePageData(res)));
  }

  getAssignableSubscriptions(): Observable<Subscription[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/subscriptions`)
      .pipe(map((res) => mapSubscriptions(res)));
  }
  getAssignLicenseById(id: number): Observable<AssignLicenseItem> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/${id}`)
      .pipe(map((res) => mapAssignLicenses([res])[0]));
  }

  createAssignLicense(payload: { tenantUserId?: number; empId?: number; subscriptionId: number; groupId?: number; isActive?: boolean }): Observable<AssignLicenseItem> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/assignLicenses`, payload)
      .pipe(
        map((res) => mapAssignLicenses([res])[0]),
        tap(() => {
          this.mySubscriptionsCache$ = undefined;
          this.clearOrgCaches();
        })
      );
  }

  updateAssignLicense(id: number, payload: { tenantUserId?: number; empId?: number; subscriptionId: number; groupId?: number; isActive?: boolean }): Observable<AssignLicenseItem> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/${id}`, payload)
      .pipe(
        map((res) => mapAssignLicenses([res])[0]),
        tap(() => {
          this.mySubscriptionsCache$ = undefined;
          this.clearOrgCaches();
        })
      );
  }

  deleteAssignLicense(id: number, groupId?: number): Observable<void> {
    const groupQuery = Number.isFinite(Number(groupId)) && Number(groupId) > 0 ? `?groupId=${Number(groupId)}` : '';
    return this.http
      .delete<void>(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/${id}${groupQuery}`)
      .pipe(tap(() => {
        this.mySubscriptionsCache$ = undefined;
        this.clearOrgCaches();
      }));
  }

  assignLicenseToGroup(payload: {
    groupId: number;
    subscriptionId: number;
    isActive?: boolean;
    includeInactiveEmployees?: boolean;
  }): Observable<GroupLicenseAssignResult> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/assignLicenses/group`, payload)
      .pipe(
        map((res) => mapGroupLicenseAssignResult(res)),
        tap(() => {
          this.mySubscriptionsCache$ = undefined;
          this.clearOrgCaches();
        })
      );
  }

  submitBusinessAccessRequest(payload: {
    companyName: string;
    contactName: string;
    workEmail: string;
    phone?: string;
    teamSize?: string;
    message?: string;
  }): Observable<ApiMessage> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/organization/business-access-request`, payload)
      .pipe(map((res) => mapMessage(res)));
  }

  getTenantCountries(): Observable<TenantCountryItem[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/tenantmanagement/countries`)
      .pipe(map((res) => mapTenantCountries(res)));
  }

  getTenantStates(countryId?: number): Observable<TenantStateItem[]> {
    const suffix = countryId ? `?countryId=${Number(countryId)}` : '';
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/tenantmanagement/states${suffix}`)
      .pipe(map((res) => mapTenantStates(res)));
  }

  getTenantTimeZones(): Observable<TenantTimeZoneItem[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/tenantmanagement/time-zones`)
      .pipe(map((res) => mapTenantTimeZones(res)));
  }

  getTenants(): Observable<TenantLookup[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/tenantmanagement/tenants`)
      .pipe(map((res) => mapTenantLookups(res)));
  }

  getTenantById(tenantId: number): Observable<TenantDetail> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/tenantmanagement/tenants/${Number(tenantId)}`)
      .pipe(map((res) => mapTenantDetail(res)));
  }

  createTenant(payload: {
    tenantTypeId: number;
    organization: string;
    contactName: string;
    phone?: string;
    email: string;
    countryId: number;
    dbserver: string;
    dbname: string;
    dbusername: string;
    dbpassword: string;
    isActive?: boolean;
  }): Observable<TenantDetail> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/tenantmanagement/tenants`, payload)
      .pipe(map((res) => mapTenantDetail(res)));
  }

  getMySoftwareApps(): Observable<SoftwareApp[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/softwareapps/mine`)
      .pipe(map((res) => mapSoftwareApps(res)));
  }

  getGroupSoftwareApps(groupId: number): Observable<SoftwareApp[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/softwareapps/groups/${Number(groupId)}`, {
        params: { refresh: Date.now().toString() },
        headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' }
      })
      .pipe(map((res) => mapSoftwareApps(res)));
  }

  installSoftwareApp(softwareAppId: number): Observable<ApiMessage> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/softwareapps/mine/${softwareAppId}`, {})
      .pipe(map((res) => mapMessage(res)));
  }

  uninstallSoftwareApp(softwareAppId: number): Observable<ApiMessage> {
    return this.http
      .delete<unknown>(`${appConfigValues.apiBaseUrl}/softwareapps/mine/${softwareAppId}`)
      .pipe(map((res) => mapMessage(res)));
  }

  getSoftwareAppLaunchUrl(softwareAppId: number, groupId?: number): Observable<string> {
    const query = Number(groupId || 0) > 0 ? `?groupId=${Number(groupId)}` : '';
    return this.http
      .post<{ launchUrl?: string }>(`${appConfigValues.apiBaseUrl}/softwareapps/${softwareAppId}/launch${query}`, {})
      .pipe(map((res) => (res?.launchUrl ?? '').trim()));
  }

  createProductSubcategory(payload: { title: string; productCategoryId: number; isActive: boolean }): Observable<ProductSubcategory> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/productsubcategories`, payload)
      .pipe(map((res) => mapProductSubcategory(res)));
  }

  updateProductSubcategory(id: number, payload: { title: string; productCategoryId: number; isActive: boolean }): Observable<ProductSubcategory> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/productsubcategories/${id}`, payload)
      .pipe(map((res) => mapProductSubcategory(res)));
  }

  deleteProductSubcategory(id: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/productsubcategories/${id}`);
  }

  getUsers(): Observable<ApiUser[]> {
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/users`).pipe(map((res) => mapUsers(res)));
  }

  getUserById(id: string): Observable<ApiUser> {
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/users/${id}`).pipe(map((res) => mapUser(res)));
  }

  createUser(payload: { fullName: string; email: string; alternateEmailId?: string; password: string; role: string; isBlocked?: boolean; blockReason?: string }): Observable<unknown> {
    return this.http.post<unknown>(`${appConfigValues.apiBaseUrl}/users`, toUserCreatePayload(payload));
  }

  updateUser(
    id: string,
    payload: { fullName: string; alternateEmailId?: string; isActive: boolean; role: string; isBlocked?: boolean; blockReason?: string }
  ): Observable<ApiMessage> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/users/${id}`, toUserUpdatePayload(payload))
      .pipe(map((res) => mapMessage(res)));
  }

  blockUser(id: string, reason = ''): Observable<ApiMessage> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/users/${id}/block`, {
        reason: reason.trim() || undefined
      })
      .pipe(map((res) => mapMessage(res)));
  }

  unblockUser(id: string): Observable<ApiMessage> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/users/${id}/unblock`, {})
      .pipe(map((res) => mapMessage(res)));
  }

  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/users/${id}`);
  }

  resetUserPassword(id: string, newPassword: string): Observable<ApiMessage> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/users/${id}/reset-password`, toResetPasswordPayload(newPassword))
      .pipe(map((res) => mapMessage(res)));
  }

  getMyProfile(): Observable<ApiUser> {
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/users/me`).pipe(map((res) => mapUser(res)));
  }

  updateMyProfile(payload: { fullName: string; profileImageDataUrl?: string }): Observable<ApiMessage> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/users/me`, toProfilePayload(payload))
      .pipe(map((res) => mapMessage(res)));
  }

  deleteMyAccount(payload: { action: 'delete' | 'deactivate'; reason: string; currentPassword: string; confirmation: string; acknowledgeActiveSubscriptions?: boolean; acknowledgeCreatedGroups?: boolean }): Observable<ApiMessage> {
    return this.http
      .request<unknown>('delete', `${appConfigValues.apiBaseUrl}/users/me`, { body: payload })
      .pipe(map((res) => mapMessage(res)));
  }

  getMyAddresses(): Observable<UserAddress[]> {
    return this.getCachedUserList(
      'myAddresses',
      `${appConfigValues.apiBaseUrl}/users/addresses`,
      (res) => mapUserAddresses(res)
    );
  }

  createCareerSubmission(payload: FormData): Observable<CareerSubmission> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/careers`, payload)
      .pipe(map((res) => mapCareerSubmission(res)));
  }

  getCareerSubmissions(): Observable<CareerSubmission[]> {
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/careers`).pipe(map((res) => mapCareerSubmissions(res)));
  }

  setCareerSubmissionRead(id: number, isRead: boolean): Observable<CareerSubmission> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/careers/${id}/read?isRead=${isRead}`, {})
      .pipe(map((res) => mapCareerSubmission(res)));
  }

  deleteCareerSubmission(id: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/careers/${id}`);
  }

  getCareerResume(id: number): Observable<Blob> {
    return this.http.get(`${appConfigValues.apiBaseUrl}/careers/${id}/resume`, { responseType: 'blob' });
  }

  getUserAddresses(userId: string): Observable<UserAddress[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/users/${userId}/addresses`)
      .pipe(map((res) => mapUserAddresses(res)));
  }

  getAddressCountries(): Observable<AddressCountry[]> {
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/users/address-countries`).pipe(map((res) => mapAddressCountries(res)));
  }

  getAddressStates(countryId: number): Observable<AddressState[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/users/address-states?countryId=${countryId}`)
      .pipe(map((res) => mapAddressStates(res)));
  }

  createMyAddress(payload: {
    addressLine: string;
    area: string;
    landmark: string;
    countryId: number;
    stateId: number;
    pincode: string;
    isDefault: boolean;
  }): Observable<UserAddress> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/users/addresses`, toUserAddressPayload(payload))
      .pipe(
        map((res) => mapUserAddress(res)),
        tap(() => this.clearUserCaches())
      );
  }

  createUserAddress(
    userId: string,
    payload: {
      addressLine: string;
      area: string;
      landmark: string;
      countryId: number;
      stateId: number;
      pincode: string;
      isDefault: boolean;
    }
  ): Observable<UserAddress> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/users/${userId}/addresses`, toUserAddressPayload(payload))
      .pipe(
        map((res) => mapUserAddress(res)),
        tap(() => this.clearUserCaches())
      );
  }

  updateMyAddress(
    id: number,
    payload: {
      addressLine: string;
      area: string;
      landmark: string;
      countryId: number;
      stateId: number;
      pincode: string;
      isDefault: boolean;
    }
  ): Observable<UserAddress> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/users/addresses/${id}`, toUserAddressPayload(payload))
      .pipe(
        map((res) => mapUserAddress(res)),
        tap(() => this.clearUserCaches())
      );
  }

  updateUserAddress(
    userId: string,
    addressId: number,
    payload: {
      addressLine: string;
      area: string;
      landmark: string;
      countryId: number;
      stateId: number;
      pincode: string;
      isDefault: boolean;
    }
  ): Observable<UserAddress> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/users/${userId}/addresses/${addressId}`, toUserAddressPayload(payload))
      .pipe(
        map((res) => mapUserAddress(res)),
        tap(() => this.clearUserCaches())
      );
  }

  deleteMyAddress(id: number): Observable<void> {
    return this.http
      .delete<void>(`${appConfigValues.apiBaseUrl}/users/addresses/${id}`)
      .pipe(tap(() => this.clearUserCaches()));
  }

  deleteUserAddress(userId: string, addressId: number): Observable<void> {
    return this.http
      .delete<void>(`${appConfigValues.apiBaseUrl}/users/${userId}/addresses/${addressId}`)
      .pipe(tap(() => this.clearUserCaches()));
  }

  getAiTechNews(): Observable<NewsItem[]> {
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/news/ai-tech`).pipe(map((res) => mapNews(res)));
  }

  getLatestNews(region: 'world' | 'india'): Observable<NewsItem[]> {
    const params = new HttpParams().set('region', region);
    return this.http.get<unknown>(`${appConfigValues.apiBaseUrl}/news/latest`, { params }).pipe(map((res) => mapNews(res)));
  }

  createRazorpayOrder(orderId: number): Observable<RazorpayOrderResponse> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/payments/razorpay/order`, toRazorpayOrderPayload(orderId))
      .pipe(map((res) => mapRazorpayOrder(res)));
  }

  verifyRazorpayPayment(payload: {
    orderId: number;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): Observable<ApiMessage> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/payments/razorpay/verify`, toRazorpayVerifyPayload(payload))
      .pipe(
        map((res) => mapMessage(res)),
        tap(() => {
          this.mySubscriptionsCache$ = undefined;
          this.clearOrgCaches();
        })
      );
  }

  sendOrderConfirmationEmail(orderId: number): Observable<{ sent: boolean; reason: string; error?: string }> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/email/order-confirmation/${orderId}`, {})
      .pipe(map((res) => mapEmailSendResult(res)));
  }

  requestOrderCancellation(orderId: number, reason: string): Observable<CancellationRequest> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/orders/${orderId}/cancel`, toCancellationRequestPayload(reason))
      .pipe(map((res) => mapCancellation(res)));
  }

  requestOrderReturn(orderId: number, reason: string): Observable<CancellationRequest> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/orders/${orderId}/return`, toCancellationRequestPayload(reason))
      .pipe(map((res) => mapCancellation(res)));
  }

  getMyCancellationRequests(): Observable<CancellationRequest[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/ordercancellations/mine`)
      .pipe(map((res) => mapCancellations(res)));
  }

  getCancellationRequests(): Observable<CancellationRequest[]> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/ordercancellations`)
      .pipe(map((res) => mapCancellations(res)));
  }

  reviewCancellationRequest(id: number, status: number, reviewComment?: string): Observable<CancellationRequest> {
    return this.http
      .put<unknown>(`${appConfigValues.apiBaseUrl}/ordercancellations/${id}/review`, toCancellationReviewPayload(status, reviewComment))
      .pipe(map((res) => mapCancellation(res)));
  }

  getTwoFactorSecurityStatus(): Observable<TwoFactorSecurityStatus> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/users/me/security`)
      .pipe(map((res) => mapTwoFactorSecurityStatus(res)));
  }

  startEmailTwoFactorSetup(): Observable<{ challengeToken: string; maskedEmail: string }> {
    return this.http
      .post<{ challengeToken?: string; maskedEmail?: string }>(`${appConfigValues.apiBaseUrl}/users/me/security/email/start`, {})
      .pipe(map((res) => ({ challengeToken: String(res?.challengeToken ?? ''), maskedEmail: String(res?.maskedEmail ?? '') })));
  }

  setupAuthenticator(method: 'google_authenticator' | 'third_party_app'): Observable<{ method: string; secret: string; otpAuthUri: string; qrCodeDataUrl: string; issuer: string; account: string }> {
    return this.http
      .post<{ method?: string; secret?: string; otpAuthUri?: string; qrCodeDataUrl?: string; issuer?: string; account?: string }>(`${appConfigValues.apiBaseUrl}/users/me/security/authenticator/setup`, { method })
      .pipe(map((res) => ({
        method: String(res?.method ?? method),
        secret: String(res?.secret ?? ''),
        otpAuthUri: String(res?.otpAuthUri ?? ''),
        qrCodeDataUrl: String(res?.qrCodeDataUrl ?? ''),
        issuer: String(res?.issuer ?? ''),
        account: String(res?.account ?? '')
      })));
  }

  enableTwoFactor(payload: { method: 'email' | 'google_authenticator' | 'third_party_app'; code: string; challengeToken?: string }): Observable<ApiMessage> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/users/me/security/enable`, payload)
      .pipe(map((res) => mapMessage(res)));
  }

  disableTwoFactor(code: string, challengeToken?: string): Observable<ApiMessage> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/users/me/security/disable`, { code, challengeToken })
      .pipe(map((res) => mapMessage(res)));
  }

  verifyTwoFactorLogin(twoFactorToken: string, code: string): Observable<AuthResponse> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/auth/twofactor/verify`, {
        twoFactorToken: twoFactorToken.trim(),
        code: code.trim()
      })
      .pipe(map((res) => mapAuthResponse(res)));
  }

  getAuthSessions(): Observable<AuthSession[]> {
    return this.http.get<AuthSession[]>(`${appConfigValues.apiBaseUrl}/auth/sessions`);
  }

  revokeAuthSession(sessionId: number): Observable<void> {
    return this.http.delete<void>(`${appConfigValues.apiBaseUrl}/auth/sessions/${Number(sessionId)}`);
  }

}
