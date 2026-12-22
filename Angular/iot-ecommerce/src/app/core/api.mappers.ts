import {
  AddressCountry,
  AddressState,
  ApiMessage,
  ApiUser,
  AuthResponse,
  CancellationRequest,
  CareerSubmission,
  DepartmentItem,
  DesignationItem,
  DeviceItem,
  EmployeeItem,
  NewsItem,
  LocationItem,
  OrgUserItem,
  Order,
  OrderItem,
  Product,
  ProductCategory,
  ProductReview,
  ProductSubcategory,
  ProductUpsertPayload,
  ProductPlan,
  RazorpayOrderResponse,
  SiteItem,
  SoftwareApp,
  Subscription,
  TenantAddressItem,
  TenantCountryItem,
  TenantDetail,
  TenantLookup,
  TenantStateItem,
  TenantTimeZoneItem,
  TENANT_TYPE_ADMIN_CODE,
  TENANT_TYPE_USER_CODE,
  TENANT_TYPE_BUSINESS_CODE,
  TenantTypeItem,
  TenantUserItem,
  AssignLicensePageData,
  AssignLicenseItem,
  GroupInviteItem,
  GroupItem,
  GroupLicenseAssignResult,
  VariableItem,
  UserAddress,
  TwoFactorSecurityStatus
} from './models';

const allowedTenantTypeCodes = new Set([
  TENANT_TYPE_ADMIN_CODE,
  TENANT_TYPE_USER_CODE,
  TENANT_TYPE_BUSINESS_CODE
]);

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function pick(obj: Record<string, unknown>, ...keys: string[]): unknown {
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) {
      return obj[key];
    }
  }
  return undefined;
}

function toStringValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function toNumberValue(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function toOptionalNumberValue(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

function toBooleanValue(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') {
      return true;
    }
    if (normalized === 'false') {
      return false;
    }
  }
  if (typeof value === 'number') {
    return value !== 0;
  }
  return fallback;
}

function toOrderStatusValue(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
    const map: Record<string, number> = {
      pending: 1,
      confirmed: 2,
      shipped: 3,
      delivered: 4,
      cancelled: 5,
      canceled: 5,
      returned: 6
    };
    return map[normalized] ?? 0;
  }
  return 0;
}

function toPaymentStatusValue(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
    const map: Record<string, number> = {
      unpaid: 1,
      paid: 2,
      failed: 3,
      refunded: 4
    };
    return map[normalized] ?? 0;
  }
  return 0;
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (typeof value === 'string') {
    // Some API responses store link lists as a single string (comma/newline separated).
    return value
      .split(/[\r\n,;]+/g)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function toNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => toNumberValue(item))
    .filter((item) => item > 0);
}

function normalizeOrderItem(raw: unknown): OrderItem {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, 'id', 'Id')),
    orderId: toNumberValue(pick(obj, 'orderId', 'OrderId')),
    productId: toNumberValue(pick(obj, 'productId', 'ProductId')),
    planType: toStringValue(pick(obj, 'planType', 'PlanType')) || undefined,
    quantity: toNumberValue(pick(obj, 'quantity', 'Quantity')),
    unitPrice: toNumberValue(pick(obj, 'unitPrice', 'UnitPrice')),
    productTitle: toStringValue(pick(obj, 'productTitle', 'ProductTitle')) || undefined,
    sku: toStringValue(pick(obj, 'sku', 'Sku')) || undefined,
    productKind: toStringValue(pick(obj, 'productKind', 'ProductKind')) || undefined,
    productLogoUrl: toStringValue(pick(obj, 'productLogoUrl', 'ProductLogoUrl')) || undefined,
    discountAmount: toNumberValue(pick(obj, 'discountAmount', 'DiscountAmount')),
    gstRate: toNumberValue(pick(obj, 'gstRate', 'GstRate')),
    taxAmount: toNumberValue(pick(obj, 'taxAmount', 'TaxAmount')),
    shippingAmount: toNumberValue(pick(obj, 'shippingAmount', 'ShippingAmount'))
  };
}

function normalizeOrderShipment(raw: unknown) {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, 'id', 'Id')),
    carrier: toStringValue(pick(obj, 'carrier', 'Carrier')),
    trackingNumber: toStringValue(pick(obj, 'trackingNumber', 'TrackingNumber')),
    status: toStringValue(pick(obj, 'status', 'Status')),
    dispatchedAtUtc: toStringValue(pick(obj, 'dispatchedAtUtc', 'DispatchedAtUtc')) || undefined,
    deliveredAtUtc: toStringValue(pick(obj, 'deliveredAtUtc', 'DeliveredAtUtc')) || undefined,
    updatedAtUtc: toStringValue(pick(obj, 'updatedAtUtc', 'UpdatedAtUtc'))
  };
}

function normalizeOrder(raw: unknown): Order {
  const obj = asObject(raw);
  const itemsRaw = pick(obj, 'items', 'Items');
  const items = Array.isArray(itemsRaw) ? itemsRaw.map((item) => normalizeOrderItem(item)) : [];
  const shipmentsRaw = pick(obj, 'shipments', 'Shipments');
  const shipments = Array.isArray(shipmentsRaw) ? shipmentsRaw.map((item) => normalizeOrderShipment(item)) : [];
  return {
    id: toNumberValue(pick(obj, 'id', 'Id')),
    userId: toStringValue(pick(obj, 'userId', 'UserId')),
    shippingAddress: toStringValue(pick(obj, 'shippingAddress', 'ShippingAddress')),
    subtotalAmount: toNumberValue(pick(obj, 'subtotalAmount', 'SubtotalAmount')),
    shippingPrice: toNumberValue(pick(obj, 'shippingPrice', 'ShippingPrice')),
    discountPrice: toNumberValue(pick(obj, 'discountPrice', 'DiscountPrice')),
    totalAmount: toNumberValue(pick(obj, 'totalAmount', 'TotalAmount')),
    status: toOrderStatusValue(pick(obj, 'status', 'Status')),
    paymentStatus: toPaymentStatusValue(pick(obj, 'paymentStatus', 'PaymentStatus')),
    razorpayOrderId: toStringValue(pick(obj, 'razorpayOrderId', 'RazorpayOrderId')) || undefined,
    razorpayPaymentId: toStringValue(pick(obj, 'razorpayPaymentId', 'RazorpayPaymentId')) || undefined,
    createdAtUtc: toStringValue(pick(obj, 'createdAtUtc', 'CreatedAtUtc')),
    updatedAtUtc: toStringValue(pick(obj, 'updatedAtUtc', 'UpdatedAtUtc')),
    items,
    shipments
  };
}

function normalizeProduct(raw: unknown): Product {
  const obj = asObject(raw);
  const shippingPrice = toNumberValue(pick(obj, 'shippingPrice', 'ShippingPrice'));
  const discountPrice = toNumberValue(pick(obj, 'discountPrice', 'DiscountPrice'));
  const gstTax = toNumberValue(pick(obj, 'gstTax', 'GstTax'));

  return {
    productId: toNumberValue(pick(obj, 'productId', 'ProductId')),
    title: toStringValue(pick(obj, 'title', 'Title')),
    productCategoryId: toNumberValue(pick(obj, 'productCategoryId', 'ProductCategoryId')),
    productCategoryName: toStringValue(pick(obj, 'productCategoryName', 'ProductCategoryName')),
    subcategoryId: toNumberValue(pick(obj, 'subcategoryId', 'SubcategoryId')) || undefined,
    logoFileNameBase64: toStringValue(pick(obj, 'logoFileNameBase64', 'LogoFileNameBase64')) || undefined,
    logoUrl: toStringValue(pick(obj, 'logoUrl', 'LogoUrl')) || undefined,
    productPreviewImagesBase64: toStringArray(pick(obj, 'productPreviewImagesBase64', 'ProductPreviewImagesBase64')),
    productPreviewImageUrls: toStringArray(pick(obj, 'productPreviewImageUrls', 'ProductPreviewImageUrls')),
    productPdfBase64: toStringValue(pick(obj, 'productPdfBase64', 'ProductPdfBase64')) || undefined,
    isApp: toBooleanValue(pick(obj, 'isApp', 'IsApp'), false),
    siteUrl: toStringValue(pick(obj, 'siteUrl', 'SiteUrl')) || undefined,
    softwareDriveUrl: toStringValue(pick(obj, 'softwareDriveUrl', 'SoftwareDriveUrl')) || undefined,
    shortDescription: toStringValue(pick(obj, 'shortDescription', 'ShortDescription')) || undefined,
    productDescription: toStringValue(pick(obj, 'productDescription', 'ProductDescription')) || undefined,
    features: toStringValue(pick(obj, 'features', 'Features')) || undefined,
    uniformity: toStringValue(pick(obj, 'uniformity', 'Uniformity')) || undefined,
    enhancedPerformance: toStringValue(pick(obj, 'enhancedPerformance', 'EnhancedPerformance')) || undefined,
    qualityImprovement: toStringValue(pick(obj, 'qualityImprovement', 'QualityImprovement')) || undefined,
    efficiency: toStringValue(pick(obj, 'efficiency', 'Efficiency')) || undefined,
    scope: toStringValue(pick(obj, 'scope', 'Scope')) || undefined,
    whatisit: toStringValue(pick(obj, 'whatisit', 'Whatisit')),
    keyFeatures: toStringValue(pick(obj, 'keyFeatures', 'KeyFeatures')),
    whereisused: toStringValue(pick(obj, 'whereisused', 'Whereisused')),
    youtubeVideoLink: toStringValue(pick(obj, 'youtubeVideoLink', 'YoutubeVideoLink')) || undefined,
    shippingPrice,
    discountPrice,
    gstTax,
    price: toNumberValue(pick(obj, 'price', 'Price')),
    sensorTypes: toStringArray(pick(obj, 'sensorTypes', 'SensorTypes')),
    interfaceTypes: toStringArray(pick(obj, 'interfaceTypes', 'InterfaceTypes')),
    isHomeBanner: toBooleanValue(pick(obj, 'isHomeBanner', 'IsHomeBanner'), false),
    isSmallBanner: toBooleanValue(pick(obj, 'isSmallBanner', 'IsSmallBanner'), false),
    isAdvertisement: toBooleanValue(pick(obj, 'isAdvertisement', 'IsAdvertisement'), false),
    offerStartUtc: toStringValue(pick(obj, 'offerStartUtc', 'OfferStartUtc')) || undefined,
    offerEndUtc: toStringValue(pick(obj, 'offerEndUtc', 'OfferEndUtc')) || undefined,
    isOfferActive: toBooleanValue(pick(obj, 'isOfferActive', 'IsOfferActive'), false),
    showUserReviews: toBooleanValue(pick(obj, 'showUserReviews', 'ShowUserReviews'), false),
    showUserReviewForm: toBooleanValue(pick(obj, 'showUserReviewForm', 'ShowUserReviewForm'), false),
    isUpcoming: toBooleanValue(pick(obj, 'isUpcoming', 'IsUpcoming'), false),
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true),
    productPlans: mapProductPlans(pick(obj, 'productPlans', 'ProductPlans'))
  };
}

function normalizeProductReview(raw: unknown): ProductReview {
  const obj = asObject(raw);
  return {
    productReviewId: toNumberValue(pick(obj, 'productReviewId', 'ProductReviewId')),
    productId: toNumberValue(pick(obj, 'productId', 'ProductId')),
    reviewer: toStringValue(pick(obj, 'reviewer', 'Reviewer')),
    rating: toNumberValue(pick(obj, 'rating', 'Rating')),
    reason: toStringValue(pick(obj, 'reason', 'Reason')),
    createdAtUtc: toStringValue(pick(obj, 'createdAtUtc', 'CreatedAtUtc'))
  };
}

function normalizeProductCategory(raw: unknown): ProductCategory {
  const obj = asObject(raw);
  return {
    productCategoryId: toNumberValue(pick(obj, 'productCategoryId', 'ProductCategoryId')),
    title: toStringValue(pick(obj, 'title', 'Title')),
    type: toStringValue(pick(obj, 'type', 'Type', 'categoryType', 'CategoryType'), 'Product'),
    subcategoryId: toNumberValue(pick(obj, 'subcategoryId', 'SubcategoryId')) || undefined,
    whatWeOffer: toStringValue(pick(obj, 'whatWeOffer', 'WhatWeOffer')) || undefined,
    watchVideoLinks: toStringArray(pick(obj, 'watchVideoLinks', 'WatchVideoLinks')),
    downloadFiles: toStringArray(pick(obj, 'downloadFiles', 'DownloadFiles')),
    softwareFiles: toStringArray(pick(obj, 'softwareFiles', 'SoftwareFiles')),
    tools: toStringArray(pick(obj, 'tools', 'Tools')),
    imageBase64: toStringValue(pick(obj, 'imageBase64', 'ImageBase64')) || undefined,
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true)
  };
}

function normalizeProductSubcategory(raw: unknown): ProductSubcategory {
  const obj = asObject(raw);
  return {
    productSubcategoryId: toNumberValue(pick(obj, 'productSubcategoryId', 'ProductSubcategoryId')),
    title: toStringValue(pick(obj, 'title', 'Title')),
    productCategoryId: toNumberValue(pick(obj, 'productCategoryId', 'ProductCategoryId')),
    productCategoryName: toStringValue(pick(obj, 'productCategoryName', 'ProductCategoryName')),
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true)
  };
}

function normalizeUser(raw: unknown): ApiUser {
  const obj = asObject(raw);
  return {
    id: toStringValue(pick(obj, 'id', 'Id')),
    employeeId: toNumberValue(pick(obj, 'employeeId', 'EmployeeId')) || undefined,
    email: toStringValue(pick(obj, 'email', 'Email')),
    alternateEmailId: toStringValue(pick(obj, 'alternateEmailId', 'AlternateEmailId')) || undefined,
    fullName: toStringValue(pick(obj, 'fullName', 'FullName')),
    profileImageDataUrl: toStringValue(pick(obj, 'profileImageDataUrl', 'ProfileImageDataUrl')) || undefined,
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true),
    isBlocked: toBooleanValue(pick(obj, 'isBlocked', 'IsBlocked'), false),
    lastLoginAtUtc: toStringValue(pick(obj, 'lastLoginAtUtc', 'LastLoginAtUtc')) || undefined,
    blockedAtUtc: toStringValue(pick(obj, 'blockedAtUtc', 'BlockedAtUtc')) || undefined,
    blockReason: toStringValue(pick(obj, 'blockReason', 'BlockReason')) || undefined,
    deleteRequestedAtUtc: toStringValue(pick(obj, 'deleteRequestedAtUtc', 'DeleteRequestedAtUtc')) || undefined,
    deleteScheduledAtUtc: toStringValue(pick(obj, 'deleteScheduledAtUtc', 'DeleteScheduledAtUtc')) || undefined,
    deletedAtUtc: toStringValue(pick(obj, 'deletedAtUtc', 'DeletedAtUtc')) || undefined,
    deleteConfirm: toBooleanValue(pick(obj, 'deleteConfirm', 'DeleteConfirm'), false),
    deactivatedAtUtc: toStringValue(pick(obj, 'deactivatedAtUtc', 'DeactivatedAtUtc')) || undefined,
    createdAtUtc: toStringValue(pick(obj, 'createdAtUtc', 'CreatedAtUtc')),
    roles: toStringArray(pick(obj, 'roles', 'Roles'))
  };
}

function normalizeNewsItem(raw: unknown): NewsItem {
  const obj = asObject(raw);
  return {
    title: toStringValue(pick(obj, 'title', 'Title')),
    url: toStringValue(pick(obj, 'url', 'Url')),
    publishedAtUtc: toStringValue(pick(obj, 'publishedAtUtc', 'PublishedAtUtc')),
    source: toStringValue(pick(obj, 'source', 'Source')),
    summary: toStringValue(pick(obj, 'summary', 'Summary')) || undefined
  };
}

function normalizeUserAddress(raw: unknown): UserAddress {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, 'id', 'Id')),
    userId: toStringValue(pick(obj, 'userId', 'UserId')),
    addressLine: toStringValue(pick(obj, 'addressLine', 'AddressLine')),
    area: toStringValue(pick(obj, 'area', 'Area')),
    landmark: toStringValue(pick(obj, 'landmark', 'Landmark')),
    countryId: toNumberValue(pick(obj, 'countryId', 'CountryId')),
    countryName: toStringValue(pick(obj, 'countryName', 'CountryName')),
    stateId: toNumberValue(pick(obj, 'stateId', 'StateId')),
    stateName: toStringValue(pick(obj, 'stateName', 'StateName')),
    pincode: toStringValue(pick(obj, 'pincode', 'Pincode')),
    isDefault: toBooleanValue(pick(obj, 'isDefault', 'IsDefault'), false),
    createdAtUtc: toStringValue(pick(obj, 'createdAtUtc', 'CreatedAtUtc')),
    updatedAtUtc: toStringValue(pick(obj, 'updatedAtUtc', 'UpdatedAtUtc'))
  };
}

function normalizeCareerSubmission(raw: unknown): CareerSubmission {
  const obj = asObject(raw);
  return {
    careerSubmissionId: toNumberValue(pick(obj, 'careerSubmissionId', 'CareerSubmissionId')),
    fullName: toStringValue(pick(obj, 'fullName', 'FullName')),
    email: toStringValue(pick(obj, 'email', 'Email')),
    phone: toStringValue(pick(obj, 'phone', 'Phone')) || undefined,
    position: toStringValue(pick(obj, 'position', 'Position')),
    experienceYears: toNumberValue(pick(obj, 'experienceYears', 'ExperienceYears')),
    message: toStringValue(pick(obj, 'message', 'Message')) || undefined,
    isRead: toBooleanValue(pick(obj, 'isRead', 'IsRead'), false),
    readAtUtc: toStringValue(pick(obj, 'readAtUtc', 'ReadAtUtc')) || undefined,
    createdAtUtc: toStringValue(pick(obj, 'createdAtUtc', 'CreatedAtUtc')),
    resumeFileName: toStringValue(pick(obj, 'resumeFileName', 'ResumeFileName')) || undefined
  };
}

function normalizeAddressCountry(raw: unknown): AddressCountry {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, 'id', 'Id')),
    name: toStringValue(pick(obj, 'name', 'Name'))
  };
}

function normalizeAddressState(raw: unknown): AddressState {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, 'id', 'Id')),
    countryId: toNumberValue(pick(obj, 'countryId', 'CountryId')),
    name: toStringValue(pick(obj, 'name', 'Name'))
  };
}

function normalizeCancellation(raw: unknown): CancellationRequest {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, 'id', 'Id')),
    orderId: toNumberValue(pick(obj, 'orderId', 'OrderId')),
    userId: toStringValue(pick(obj, 'userId', 'UserId')),
    reason: toStringValue(pick(obj, 'reason', 'Reason')),
    status: toNumberValue(pick(obj, 'status', 'Status')),
    reviewedByUserId: toStringValue(pick(obj, 'reviewedByUserId', 'ReviewedByUserId')) || undefined,
    reviewComment: toStringValue(pick(obj, 'reviewComment', 'ReviewComment')) || undefined,
    createdAtUtc: toStringValue(pick(obj, 'createdAtUtc', 'CreatedAtUtc')),
    reviewedAtUtc: toStringValue(pick(obj, 'reviewedAtUtc', 'ReviewedAtUtc')) || undefined
  };
}

function normalizeSoftwareApp(raw: unknown): SoftwareApp {
  const obj = asObject(raw);
  return {
    softwareAppId: toNumberValue(pick(obj, 'softwareAppId', 'SoftwareAppId')),
    code: toStringValue(pick(obj, 'code', 'Code')),
    name: toStringValue(pick(obj, 'name', 'Name')),
    subtitle: toStringValue(pick(obj, 'subtitle', 'Subtitle')),
    description: toStringValue(pick(obj, 'description', 'Description')),
    category: toStringValue(pick(obj, 'category', 'Category')),
    price: toNumberValue(pick(obj, 'price', 'Price')),
    isNewRelease: toBooleanValue(pick(obj, 'isNewRelease', 'IsNewRelease'), false),
    isInstalled: toBooleanValue(pick(obj, 'isInstalled', 'IsInstalled'), false),
    iconBackground: toStringValue(pick(obj, 'iconBackground', 'IconBackground')) || undefined,
    iconGlyph: toStringValue(pick(obj, 'iconGlyph', 'IconGlyph')) || undefined,
    heroBackground: toStringValue(pick(obj, 'heroBackground', 'HeroBackground')) || undefined,
    heroKicker: toStringValue(pick(obj, 'heroKicker', 'HeroKicker')) || undefined,
    licenseStartOn: toStringValue(pick(obj, 'licenseStartOn', 'LicenseStartOn')) || undefined,
    licenseEndOn: toStringValue(pick(obj, 'licenseEndOn', 'LicenseEndOn')) || undefined,
    isLicenseExpired: toBooleanValue(pick(obj, 'isLicenseExpired', 'IsLicenseExpired'), false),
    siteUrl: toStringValue(pick(obj, 'siteUrl', 'SiteUrl', 'launchUrl', 'LaunchUrl')) || undefined,
    launchUrl: toStringValue(pick(obj, 'launchUrl', 'LaunchUrl')) || undefined,
    planType: toStringValue(pick(obj, 'planType', 'PlanType')) || undefined,
    licenseCount: toNumberValue(pick(obj, 'licenseCount', 'LicenseCount')) || undefined,
    appPlanKey: toStringValue(pick(obj, 'appPlanKey', 'AppPlanKey')) || undefined,
    logoFileNameBase64: toStringValue(pick(obj, 'logoFileNameBase64', 'LogoFileNameBase64')) || undefined,
  };
}

function normalizeTenantType(raw: unknown): TenantTypeItem {
  const obj = asObject(raw);
  const rawCode = toStringValue(pick(obj, 'code', 'Code')).toUpperCase();
  const normalizedCode = rawCode === 'ENTERPRISE' ? TENANT_TYPE_USER_CODE : rawCode;
  const normalizedName = normalizedCode === TENANT_TYPE_ADMIN_CODE
    ? 'Admin'
    : normalizedCode === TENANT_TYPE_USER_CODE
      ? 'User'
      : normalizedCode === TENANT_TYPE_BUSINESS_CODE
        ? 'Business'
        : toStringValue(pick(obj, 'name', 'Name'));
  return {
    tenantTypeId: toNumberValue(pick(obj, 'tenantTypeId', 'TenantTypeId')),
    code: normalizedCode,
    name: normalizedName,
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true)
  };
}

function normalizeTenantCountry(raw: unknown): TenantCountryItem {
  const obj = asObject(raw);
  return {
    countryId: toNumberValue(pick(obj, 'countryId', 'CountryId')),
    code: toStringValue(pick(obj, 'code', 'Code')),
    name: toStringValue(pick(obj, 'name', 'Name')),
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true)
  };
}

function normalizeTenantState(raw: unknown): TenantStateItem {
  const obj = asObject(raw);
  return {
    stateId: toNumberValue(pick(obj, 'stateId', 'StateId')),
    countryId: toNumberValue(pick(obj, 'countryId', 'CountryId')),
    name: toStringValue(pick(obj, 'name', 'Name')),
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true)
  };
}

function normalizeTenantTimeZone(raw: unknown): TenantTimeZoneItem {
  const obj = asObject(raw);
  return {
    timeZoneId: toNumberValue(pick(obj, 'timeZoneId', 'TimeZoneId')),
    name: toStringValue(pick(obj, 'name', 'Name')),
    utcOffset: toStringValue(pick(obj, 'utcOffset', 'UtcOffset')) || undefined,
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true)
  };
}

function normalizeTenantLookup(raw: unknown): TenantLookup {
  const obj = asObject(raw);
  return {
    id: toNumberValue(pick(obj, 'id', 'Id')),
    name: toStringValue(pick(obj, 'name', 'Name'))
  };
}

function normalizeTenantAddress(raw: unknown): TenantAddressItem {
  const obj = asObject(raw);
  return {
    addressId: toNumberValue(pick(obj, 'addressId', 'AddressId')),
    tenantId: toNumberValue(pick(obj, 'tenantId', 'TenantId')),
    fullName: toStringValue(pick(obj, 'fullName', 'FullName')),
    line1: toStringValue(pick(obj, 'line1', 'Line1')),
    line2: toStringValue(pick(obj, 'line2', 'Line2')) || undefined,
    landmark: toStringValue(pick(obj, 'landmark', 'Landmark')) || undefined,
    email: toStringValue(pick(obj, 'email', 'Email')),
    phone: toStringValue(pick(obj, 'phone', 'Phone')),
    countryId: toNumberValue(pick(obj, 'countryId', 'CountryId')),
    stateId: toNumberValue(pick(obj, 'stateId', 'StateId')),
    town: toStringValue(pick(obj, 'town', 'Town')),
    pincode: toStringValue(pick(obj, 'pincode', 'Pincode'))
  };
}

function normalizeTenantUser(raw: unknown): TenantUserItem {
  const obj = asObject(raw);
  return {
    userId: toNumberValue(pick(obj, 'userId', 'UserId')),
    tenantId: toNumberValue(pick(obj, 'tenantId', 'TenantId')),
    employeeId: toNumberValue(pick(obj, 'employeeId', 'EmployeeId')) || undefined,
    firstName: toStringValue(pick(obj, 'firstName', 'FirstName')),
    lastName: toStringValue(pick(obj, 'lastName', 'LastName')) || undefined,
    displayName: toStringValue(pick(obj, 'displayName', 'DisplayName')),
    userName: toStringValue(pick(obj, 'userName', 'UserName')),
    phone: toStringValue(pick(obj, 'phone', 'Phone')) || undefined,
    countryId: toNumberValue(pick(obj, 'countryId', 'CountryId')) || undefined,
    timeZoneId: toNumberValue(pick(obj, 'timeZoneId', 'TimeZoneId')) || undefined,
    isAdmin: toBooleanValue(pick(obj, 'isAdmin', 'IsAdmin'), false),
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true),
    isEmailVerified: toBooleanValue(pick(obj, 'isEmailVerified', 'IsEmailVerified'), false),
    createdOn: toStringValue(pick(obj, 'createdOn', 'CreatedOn'))
  };
}

function normalizeTenantDetail(raw: unknown): TenantDetail {
  const obj = asObject(raw);
  const addressesRaw = pick(obj, 'addresses', 'Addresses');
  const usersRaw = pick(obj, 'users', 'Users');
  return {
    tenantId: toNumberValue(pick(obj, 'tenantId', 'TenantId')),
    tenantTypeId: toNumberValue(pick(obj, 'tenantTypeId', 'TenantTypeId')),
    tenantGuid: toStringValue(pick(obj, 'tenantGuid', 'TenantGuid')),
    organization: toStringValue(pick(obj, 'organization', 'Organization')) || undefined,
    contactName: toStringValue(pick(obj, 'contactName', 'ContactName')),
    phone: toStringValue(pick(obj, 'phone', 'Phone')) || undefined,
    email: toStringValue(pick(obj, 'email', 'Email')),
    countryId: toNumberValue(pick(obj, 'countryId', 'CountryId')),
    dbserver: toStringValue(pick(obj, 'dbserver', 'Dbserver')),
    dbname: toStringValue(pick(obj, 'dbname', 'Dbname')),
    dbusername: toStringValue(pick(obj, 'dbusername', 'Dbusername')),
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true),
    addresses: Array.isArray(addressesRaw) ? addressesRaw.map((item) => normalizeTenantAddress(item)) : [],
    users: Array.isArray(usersRaw) ? usersRaw.map((item) => normalizeTenantUser(item)) : []
  };
}


export function mapAuthResponse(raw: unknown): AuthResponse {
  const obj = asObject(raw);
  return {
    token: toStringValue(pick(obj, 'token', 'Token')),
    refreshToken: toStringValue(pick(obj, 'refreshToken', 'RefreshToken')) || undefined,
    userId: toNumberValue(pick(obj, 'userId', 'UserId')),
    email: toStringValue(pick(obj, 'email', 'Email')),
    fullName: toStringValue(pick(obj, 'fullName', 'FullName')),
    roles: toStringArray(pick(obj, 'roles', 'Roles')),
    profileImageDataUrl: toStringValue(pick(obj, 'profileImageDataUrl', 'ProfileImageDataUrl')) || undefined,
    requiresTwoFactor: toBooleanValue(pick(obj, 'requiresTwoFactor', 'RequiresTwoFactor'), false),
    twoFactorToken: toStringValue(pick(obj, 'twoFactorToken', 'TwoFactorToken')) || undefined,
    setupQrCodeDataUrl: toStringValue(pick(obj, 'setupQrCodeDataUrl', 'SetupQrCodeDataUrl')) || undefined,
    setupManualKey: toStringValue(pick(obj, 'setupManualKey', 'SetupManualKey')) || undefined,
    twoFactorMethod: toStringValue(pick(obj, 'twoFactorMethod', 'TwoFactorMethod')) || undefined
  };
}

export function mapTwoFactorSecurityStatus(raw: unknown): TwoFactorSecurityStatus {
  const obj = asObject(raw);
  return {
    twoFactorEnabled: toBooleanValue(pick(obj, 'twoFactorEnabled', 'TwoFactorEnabled'), false),
    twoFactorMethod: toStringValue(pick(obj, 'twoFactorMethod', 'TwoFactorMethod')) || undefined,
    email: toStringValue(pick(obj, 'email', 'Email')),
    maskedEmail: toStringValue(pick(obj, 'maskedEmail', 'MaskedEmail'))
  };
}

export function mapOrders(raw: unknown): Order[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeOrder(item)) : [];
}

export function mapOrder(raw: unknown): Order {
  return normalizeOrder(raw);
}

export function mapProducts(raw: unknown): Product[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeProduct(item)) : [];
}

export function mapProduct(raw: unknown): Product {
  return normalizeProduct(raw);
}

export function mapProductReviews(raw: unknown): ProductReview[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeProductReview(item)) : [];
}

export function mapProductReview(raw: unknown): ProductReview {
  return normalizeProductReview(raw);
}

export function mapProductCategories(raw: unknown): ProductCategory[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeProductCategory(item)) : [];
}

export function mapProductCategory(raw: unknown): ProductCategory {
  return normalizeProductCategory(raw);
}

export function mapProductSubcategories(raw: unknown): ProductSubcategory[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeProductSubcategory(item)) : [];
}

export function mapProductSubcategory(raw: unknown): ProductSubcategory {
  return normalizeProductSubcategory(raw);
}

export function mapUsers(raw: unknown): ApiUser[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeUser(item)) : [];
}

export function mapUser(raw: unknown): ApiUser {
  return normalizeUser(raw);
}

export function mapUserAddresses(raw: unknown): UserAddress[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeUserAddress(item)) : [];
}

export function mapCareerSubmission(raw: unknown): CareerSubmission {
  return normalizeCareerSubmission(raw);
}

export function mapCareerSubmissions(raw: unknown): CareerSubmission[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeCareerSubmission(item)) : [];
}

export function mapUserAddress(raw: unknown): UserAddress {
  return normalizeUserAddress(raw);
}

export function mapAddressCountries(raw: unknown): AddressCountry[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeAddressCountry(item)) : [];
}

export function mapAddressStates(raw: unknown): AddressState[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeAddressState(item)) : [];
}

export function mapNews(raw: unknown): NewsItem[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeNewsItem(item)) : [];
}

export function mapCancellation(raw: unknown): CancellationRequest {
  return normalizeCancellation(raw);
}

export function mapCancellations(raw: unknown): CancellationRequest[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeCancellation(item)) : [];
}

function normalizeProductPlan(raw: unknown): ProductPlan {
  const obj = asObject(raw);
  const offerPrice = toOptionalNumberValue(pick(obj, 'offerPrice', 'OfferPrice'));
  const groupPlanMonth = toOptionalNumberValue(pick(obj, 'groupPlanMonth', 'GroupPlanMonth'));
  const groupPlanPrice = toOptionalNumberValue(pick(obj, 'groupPlanPrice', 'GroupPlanPrice'));
  const groupNoOfLicenses = toOptionalNumberValue(pick(obj, 'groupNoOfLicenses', 'GroupNoOfLicenses'));
  const planPointsRaw = pick(obj, 'planPoints', 'PlanPoints');
  const planPoints = Array.isArray(planPointsRaw)
    ? planPointsRaw.map((point) => toStringValue(point).trim()).filter(Boolean)
    : [];
  return {
    productPlanId: toNumberValue(pick(obj, 'productPlanId', 'ProductPlanId')),
    productId: toNumberValue(pick(obj, 'productId', 'ProductId')),
    planType: String(pick(obj, 'planType', 'PlanType') ?? 'Individual').toLowerCase() === 'group' ? 'Group' : 'Individual',
    durationInMonths: toNumberValue(pick(obj, 'durationInMonths', 'DurationInMonths')),
    noOfLicensesAssigned: Math.max(1, toNumberValue(pick(obj, 'noOfLicensesAssigned', 'NoOfLicensesAssigned'), 1)),
    price: toNumberValue(pick(obj, 'price', 'Price')),
    offerPrice,
    effectivePrice: toNumberValue(pick(obj, 'effectivePrice', 'EffectivePrice'), toNumberValue(pick(obj, 'price', 'Price'))),
    isOfferActive: toBooleanValue(pick(obj, 'isOfferActive', 'IsOfferActive'), false),
    groupPlanMonth,
    groupPlanPrice,
    groupNoOfLicenses,
    freePlan: toBooleanValue(pick(obj, 'freePlan', 'FreePlan'), false),
    freeMonth: toOptionalNumberValue(pick(obj, 'freeMonth', 'FreeMonth')),
    planPoints,
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true)
  };
}

function normalizeSubscription(raw: unknown): Subscription {
  const obj = asObject(raw);
  const noOfLicensesAssigned = Math.max(
    1,
    toNumberValue(
      pick(obj, 'noOfLicensesAssigned', 'NoOfLicensesAssigned', 'noOfLicenses', 'NoOfLicenses'),
      1
    )
  );
  return {
    subscriptionId: toNumberValue(pick(obj, 'subscriptionId', 'SubscriptionId')),
    tenantId: toNumberValue(pick(obj, 'tenantId', 'TenantId')),
    productId: toNumberValue(pick(obj, 'productId', 'ProductId')),
    productTitle: toStringValue(pick(obj, 'productTitle', 'ProductTitle')),
    productPlanId: toNumberValue(pick(obj, 'productPlanId', 'ProductPlanId')),
    durationInMonths: toNumberValue(pick(obj, 'durationInMonths', 'DurationInMonths')),
    noOfLicenses: toNumberValue(pick(obj, 'noOfLicenses', 'NoOfLicenses')),
    noOfLicensesAssigned,
    planType: toStringValue(pick(obj, 'planType', 'PlanType')) || undefined,
    licenseBundleName: toStringValue(pick(obj, 'licenseBundleName', 'LicenseBundleName')) || undefined,
    startOn: toStringValue(pick(obj, 'startOn', 'StartOn')),
    expiredOn: toStringValue(pick(obj, 'expiredOn', 'ExpiredOn')),
    isExpired: toBooleanValue(pick(obj, 'isExpired', 'IsExpired'), false),
    isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true),
    paymentId: toNumberValue(pick(obj, 'paymentId', 'PaymentId')) || undefined,
    razorPayPaymentId: toStringValue(pick(obj, 'razorPayPaymentId', 'RazorPayPaymentId')) || undefined,
    createdBy: toNumberValue(pick(obj, 'createdBy', 'CreatedBy')) || undefined,
    cancelAtPeriodEnd: toBooleanValue(pick(obj, 'cancelAtPeriodEnd', 'CancelAtPeriodEnd'), false),
    cancelledOn: toStringValue(pick(obj, 'cancelledOn', 'CancelledOn')) || undefined,
    logoUrl: toStringValue(pick(obj, 'logoUrl', 'LogoUrl')) || undefined
  };
}

export function mapSoftwareApps(raw: unknown): SoftwareApp[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeSoftwareApp(item)) : [];
}

export function mapProductPlans(raw: unknown): ProductPlan[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeProductPlan(item)) : [];
}

export function mapSubscriptions(raw: unknown): Subscription[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeSubscription(item)) : [];
}

export function mapSubscription(raw: unknown): Subscription {
  return normalizeSubscription(raw);
}

export function mapSoftwareApp(raw: unknown): SoftwareApp {
  return normalizeSoftwareApp(raw);
}

export function mapTenantTypes(raw: unknown): TenantTypeItem[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map((item) => normalizeTenantType(item))
    .filter((item) => allowedTenantTypeCodes.has(item.code.toUpperCase()))
    .sort((a, b) => {
      const aRank = a.code.toUpperCase() === TENANT_TYPE_ADMIN_CODE ? 0 : 1;
      const bRank = b.code.toUpperCase() === TENANT_TYPE_ADMIN_CODE ? 0 : 1;
      if (aRank !== bRank) {
        return aRank - bRank;
      }
      return a.name.localeCompare(b.name);
    });
}

export function mapTenantCountries(raw: unknown): TenantCountryItem[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeTenantCountry(item)) : [];
}

export function mapTenantStates(raw: unknown): TenantStateItem[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeTenantState(item)) : [];
}

export function mapTenantTimeZones(raw: unknown): TenantTimeZoneItem[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeTenantTimeZone(item)) : [];
}

export function mapTenantLookups(raw: unknown): TenantLookup[] {
  return Array.isArray(raw) ? raw.map((item) => normalizeTenantLookup(item)) : [];
}

export function mapTenantDetail(raw: unknown): TenantDetail {
  return normalizeTenantDetail(raw);
}

export function mapDepartments(raw: unknown): DepartmentItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      departmentId: toNumberValue(pick(obj, 'departmentId', 'DepartmentId')),
      name: toStringValue(pick(obj, 'name', 'Name')),
      isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'))
    };
  });
}

export function mapDesignations(raw: unknown): DesignationItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      designationId: toNumberValue(pick(obj, 'designationId', 'DesignationId')),
      name: toStringValue(pick(obj, 'name', 'Name')),
      isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'))
    };
  });
}

export function mapLocations(raw: unknown): LocationItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      locationId: toNumberValue(pick(obj, 'locationId', 'LocationId')),
      name: toStringValue(pick(obj, 'name', 'Name')),
      addressLine1: toStringValue(pick(obj, 'addressLine1', 'AddressLine1')),
      city: toStringValue(pick(obj, 'city', 'City')) || undefined,
      isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'))
    };
  });
}

export function mapOrgUsers(raw: unknown): OrgUserItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      userId: toNumberValue(pick(obj, 'userId', 'UserId')),
      tenantUserId: toNumberValue(pick(obj, 'tenantUserId', 'TenantUserId')),
      firstName: toStringValue(pick(obj, 'firstName', 'FirstName')),
      lastName: toStringValue(pick(obj, 'lastName', 'LastName')) || undefined,
      isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'))
    };
  });
}

export function mapDevices(raw: unknown): DeviceItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      deviceId: toNumberValue(pick(obj, 'deviceId', 'DeviceId')),
      name: toStringValue(pick(obj, 'name', 'Name')),
      uid: toStringValue(pick(obj, 'uid', 'Uid')),
      createdBy: toNumberValue(pick(obj, 'createdBy', 'CreatedBy')),
      isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'))
    };
  });
}

export function mapVariables(raw: unknown): VariableItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      variableId: toNumberValue(pick(obj, 'variableId', 'VariableId')),
      deviceId: toNumberValue(pick(obj, 'deviceId', 'DeviceId')),
      name: toStringValue(pick(obj, 'name', 'Name')),
      createdBy: toNumberValue(pick(obj, 'createdBy', 'CreatedBy')),
      isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'))
    };
  });
}

export function mapEmployees(raw: unknown): EmployeeItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      empId: toNumberValue(pick(obj, 'empId', 'EmpId')),
      tenantUserId: toNumberValue(pick(obj, 'tenantUserId', 'TenantUserId')) || undefined,
      empCode: toStringValue(pick(obj, 'empCode', 'EmpCode')),
      firstName: toStringValue(pick(obj, 'firstName', 'FirstName')),
      lastName: toStringValue(pick(obj, 'lastName', 'LastName')) || undefined,
      primaryEmail: toStringValue(pick(obj, 'primaryEmail', 'PrimaryEmail')),
      departmentId: toNumberValue(pick(obj, 'departmentId', 'DepartmentId')),
      designationId: toNumberValue(pick(obj, 'designationId', 'DesignationId')),
      siteId: toNumberValue(pick(obj, 'siteId', 'SiteId', 'locationId', 'LocationId')),
      password: toStringValue(pick(obj, 'password', 'Password')) || undefined,
      confirmPassword: toStringValue(pick(obj, 'confirmPassword', 'ConfirmPassword')) || undefined,
      profileImageDataUrl: toStringValue(pick(obj, 'profileImageDataUrl', 'ProfileImageDataUrl')) || undefined,
      isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'))
    };
  });
}

export function mapSites(raw: unknown): SiteItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      siteId: toNumberValue(pick(obj, 'siteId', 'SiteId', 'locationId', 'LocationId')),
      name: toStringValue(pick(obj, 'name', 'Name')),
      addressLine1: toStringValue(pick(obj, 'addressLine1', 'AddressLine1')),
      city: toStringValue(pick(obj, 'city', 'City')) || undefined,
      isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'))
    };
  });
}

export function mapAssignLicenses(raw: unknown): AssignLicenseItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    const allowedLicenses = Math.max(0, toNumberValue(pick(obj, 'allowedLicenses', 'AllowedLicenses')));
    const assignedLicenses = Math.max(0, toNumberValue(pick(obj, 'assignedLicenses', 'AssignedLicenses')));
    const remainingLicensesRaw = toNumberValue(pick(obj, 'remainingLicenses', 'RemainingLicenses'));
    const remainingLicenses = Math.max(0, Number.isFinite(remainingLicensesRaw) ? remainingLicensesRaw : allowedLicenses - assignedLicenses);
    return {
      assignLicenseId: toNumberValue(pick(obj, 'assignLicenseId', 'AssignLicenseId')),
      tenantUserId: toNumberValue(pick(obj, 'tenantUserId', 'TenantUserId')),
      empId: toNumberValue(pick(obj, 'empId', 'EmpId')) || undefined,
      subscriptionId: toNumberValue(pick(obj, 'subscriptionId', 'SubscriptionId')),
      groupId: toNumberValue(pick(obj, 'groupId', 'GroupId')) || undefined,
      isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive')),
      assignedOn: toStringValue(pick(obj, 'assignedOn', 'AssignedOn')),
      allowedLicenses,
      assignedLicenses,
      remainingLicenses,
      empCode: toStringValue(pick(obj, 'empCode', 'EmpCode')) || undefined,
      employeeName: toStringValue(pick(obj, 'employeeName', 'EmployeeName')) || undefined,
      employeeEmail: toStringValue(pick(obj, 'employeeEmail', 'EmployeeEmail')) || undefined,
      productTitle: toStringValue(pick(obj, 'productTitle', 'ProductTitle')) || undefined,
      planType: toStringValue(pick(obj, 'planType', 'PlanType')) || undefined,
      licenseBundleName: toStringValue(pick(obj, 'licenseBundleName', 'LicenseBundleName')) || undefined
    };
  });
}

export function mapAssignLicensePageData(raw: unknown): AssignLicensePageData {
  const obj = asObject(raw);
  return {
    groups: mapGroups(pick(obj, 'groups', 'Groups')),
    members: mapEmployees(pick(obj, 'members', 'Members')),
    licenses: mapSubscriptions(pick(obj, 'licenses', 'Licenses')),
    assignments: mapAssignLicenses(pick(obj, 'assignments', 'Assignments')),
    generatedAtUtc: toStringValue(pick(obj, 'generatedAtUtc', 'GeneratedAtUtc'))
  };
}


export function mapRazorpayOrder(raw: unknown): RazorpayOrderResponse {
  const obj = asObject(raw);
  return {
    key: toStringValue(pick(obj, 'key', 'Key')),
    orderId: toNumberValue(pick(obj, 'orderId', 'OrderId')),
    razorpayOrderId: toStringValue(pick(obj, 'razorpayOrderId', 'RazorpayOrderId')),
    amount: toNumberValue(pick(obj, 'amount', 'Amount')),
    currency: toStringValue(pick(obj, 'currency', 'Currency'))
  };
}

export function mapMessage(raw: unknown): ApiMessage {
  const obj = asObject(raw);
  const message = toStringValue(pick(obj, 'message', 'Message'));
  return { message: message || 'Success' };
}

export function mapGroupLicenseAssignResult(raw: unknown): GroupLicenseAssignResult {
  const obj = asObject(raw);
  return {
    groupId: toNumberValue(pick(obj, 'groupId', 'GroupId')),
    groupName: toStringValue(pick(obj, 'groupName', 'GroupName')),
    subscriptionId: toNumberValue(pick(obj, 'subscriptionId', 'SubscriptionId')),
    requestedUsers: toNumberValue(pick(obj, 'requestedUsers', 'RequestedUsers')),
    assignedUsers: toNumberValue(pick(obj, 'assignedUsers', 'AssignedUsers')),
    skippedUsers: toNumberValue(pick(obj, 'skippedUsers', 'SkippedUsers')),
    remainingLicenses: toNumberValue(pick(obj, 'remainingLicenses', 'RemainingLicenses'))
  };
}

export function mapGroups(raw: unknown): GroupItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    const privacyValue = toStringValue(pick(obj, 'privacy', 'Privacy'), 'closed');
    const privacy: GroupItem['privacy'] = ['open', 'closed', 'channel', 'broadcast', 'community', 'direct', 'self'].includes(privacyValue)
      ? privacyValue as GroupItem['privacy']
      : 'closed';
    return {
      groupId: toNumberValue(pick(obj, 'groupId', 'GroupId')),
      name: toStringValue(pick(obj, 'name', 'Name')),
      about: toStringValue(pick(obj, 'about', 'About')),
      privacy,
      color: toStringValue(pick(obj, 'color', 'Color')) || undefined,
      groupPhotoDataUrl: toStringValue(pick(obj, 'groupPhotoDataUrl', 'GroupPhotoDataUrl')) || undefined,
      requireAdminApproval: toBooleanValue(pick(obj, 'requireAdminApproval', 'RequireAdminApproval'), true),
      muteByDefault: toBooleanValue(pick(obj, 'muteByDefault', 'MuteByDefault'), false),
      messagePermission: toStringValue(pick(obj, 'messagePermission', 'MessagePermission'), 'all-members') === 'admins-only' ? 'admins-only' : 'all-members',
      isActive: toBooleanValue(pick(obj, 'isActive', 'IsActive'), true),
      createdByUserId: toNumberValue(pick(obj, 'createdByUserId', 'CreatedByUserId')) || undefined,
      ownerUserId: toNumberValue(pick(obj, 'ownerUserId', 'OwnerUserId')) || undefined,
      createdOnUtc: toStringValue(pick(obj, 'createdOnUtc', 'CreatedOnUtc')) || undefined,
      unreadCount: toNumberValue(pick(obj, 'unreadCount', 'UnreadCount')),
      adminEmployeeIds: toNumberArray(pick(obj, 'adminEmployeeIds', 'AdminEmployeeIds')),
      memberEmployeeIds: toNumberArray(pick(obj, 'memberEmployeeIds', 'MemberEmployeeIds')),
      memberTenantUserIds: toNumberArray(pick(obj, 'memberTenantUserIds', 'MemberTenantUserIds')),
      pendingInviteEmployeeIds: toNumberArray(pick(obj, 'pendingInviteEmployeeIds', 'PendingInviteEmployeeIds')),
      employeeCount: toNumberValue(pick(obj, 'employeeCount', 'EmployeeCount')),
      pendingInvites: toNumberValue(pick(obj, 'pendingInvites', 'PendingInvites')),
      canManageMembers: toBooleanValue(pick(obj, 'canManageMembers', 'CanManageMembers'), false),
      lastActivityAtUtc: toStringValue(pick(obj, 'lastActivityAtUtc', 'LastActivityAtUtc')) || undefined,
      lastMessagePreview: toStringValue(pick(obj, 'lastMessagePreview', 'LastMessagePreview')) || undefined,
      parentOrganizationGroupId: toNumberValue(pick(obj, 'parentOrganizationGroupId', 'ParentOrganizationGroupId')) || undefined,
      memberJoinedAtUtc: toStringValue(pick(obj, 'memberJoinedAtUtc', 'MemberJoinedAtUtc')) || undefined,
      memberUsers: (Array.isArray(pick(obj, 'memberUsers', 'MemberUsers'))
        ? pick(obj, 'memberUsers', 'MemberUsers') as unknown[]
        : []).map((item) => {
          const member = asObject(item);
          return {
            employeeId: toNumberValue(pick(member, 'employeeId', 'EmployeeId')),
            tenantUserId: toNumberValue(pick(member, 'tenantUserId', 'TenantUserId'))
          };
        }).filter((item) => item.employeeId > 0 && item.tenantUserId > 0)
    };
  });
}

export function mapGroupInvites(raw: unknown): GroupInviteItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = asObject(item);
    return {
      userInviteId: toNumberValue(pick(obj, 'userInviteId', 'UserInviteId')),
      groupId: toNumberValue(pick(obj, 'groupId', 'GroupId')),
      groupName: toStringValue(pick(obj, 'groupName', 'GroupName')),
      email: toStringValue(pick(obj, 'email', 'Email')),
      createdOn: toStringValue(pick(obj, 'createdOn', 'CreatedOn')),
      isAccepted: toBooleanValue(pick(obj, 'isAccepted', 'IsAccepted'), false),
      invitedBy: toStringValue(pick(obj, 'invitedBy', 'InvitedBy'))
    };
  });
}

export function mapGroupInvite(raw: unknown): GroupInviteItem {
  return mapGroupInvites([raw])[0];
}

export function mapEmailSendResult(raw: unknown): { sent: boolean; reason: string; error?: string } {
  const obj = asObject(raw);
  const sent = toBooleanValue(pick(obj, 'sent', 'Sent'), false);
  const reason = toStringValue(pick(obj, 'reason', 'Reason'));
  const error = toStringValue(pick(obj, 'error', 'Error'));
  return { sent, reason: reason || '', ...(error ? { error } : {}) };
}

export function toRegisterPayload(fullName: string, email: string, alternateEmailId: string | undefined, password: string, profileImageDataUrl?: string): {
  fullName: string;
  email: string;
  alternateEmailId?: string;
  password: string;
  profileImageDataUrl?: string;
  tenantTypeCode: string;
} {
  return {
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    alternateEmailId: alternateEmailId?.trim().toLowerCase() || undefined,
    password,
    profileImageDataUrl: profileImageDataUrl || undefined,
    tenantTypeCode: TENANT_TYPE_USER_CODE
  };
}

export function toLoginPayload(
  email: string,
  password: string,
  context: { deviceName?: string; latitude?: number; longitude?: number; locationAccuracyMeters?: number; timeZone?: string } = {}
): { email: string; password: string; deviceName?: string; latitude?: number; longitude?: number; locationAccuracyMeters?: number; timeZone?: string } {
  return {
    email: email.trim().toLowerCase(),
    password,
    ...context
  };
}

export function toGoogleAuthPayload(
  idToken: string,
  context: { deviceName?: string; latitude?: number; longitude?: number; locationAccuracyMeters?: number; timeZone?: string } = {}
): { idToken: string; deviceName?: string; latitude?: number; longitude?: number; locationAccuracyMeters?: number; timeZone?: string } {
  return { idToken: idToken.trim(), ...context };
}

export function toCheckoutPayload(
  shippingAddress: string,
  shippingAddressId: number | null,
  shippingPrice: number,
  discountPrice: number,
  items: Array<{ productId: number; productPlanId?: number; quantity: number; isGroupPlan?: boolean }>
): {
  shippingAddress?: string;
  shippingAddressId?: number;
  shippingPrice: number;
  discountPrice: number;
  items: Array<{ productId: number; productPlanId?: number; quantity: number; isGroupPlan?: boolean }>;
} {
  return {
    shippingAddress: shippingAddress.trim() || undefined,
    shippingAddressId: shippingAddressId ?? undefined,
    shippingPrice: Number(shippingPrice),
    discountPrice: Number(discountPrice),
    items: items.map((item) => ({
      productId: Number(item.productId),
      productPlanId: Number.isFinite(Number(item.productPlanId)) && Number(item.productPlanId) > 0 ? Number(item.productPlanId) : undefined,
      quantity: Number(item.quantity),
      isGroupPlan: item.isGroupPlan === true
    }))
  };
}

export function toProductPayload(payload: ProductUpsertPayload): {
  title: string;
  productCategoryId: number;
  subcategoryId?: number;
  logoFileNameBase64?: string;
  productPreviewImagesBase64?: string[];
  productPdfBase64?: string;
  isApp?: boolean;
  siteUrl?: string;
  softwareDriveUrl?: string;
  shortDescription?: string;
  productDescription?: string;
  features?: string;
  uniformity?: string;
  enhancedPerformance?: string;
  qualityImprovement?: string;
  efficiency?: string;
  scope?: string;
  whatisit: string;
  keyFeatures: string;
  whereisused: string;
  youtubeVideoLink?: string;
  shippingPrice: number;
  gstTax: number;
  sensorTypes: string[];
  interfaceTypes: string[];
  isUpcoming: boolean;
  isAdvertisement: boolean;
  offerStartUtc?: string;
  offerEndUtc?: string;
  isActive?: boolean;
} {
  return {
    title: payload.title.trim(),
    productCategoryId: Number(payload.productCategoryId),
    subcategoryId: payload.subcategoryId ? Number(payload.subcategoryId) : undefined,
    logoFileNameBase64: payload.logoFileNameBase64?.trim() || undefined,
    productPreviewImagesBase64: (payload.productPreviewImagesBase64 ?? []).map((item) => item.trim()).filter(Boolean),
    productPdfBase64: payload.productPdfBase64?.trim() || undefined,
    isApp: typeof payload.isApp === 'boolean' ? !!payload.isApp : undefined,
    siteUrl: payload.siteUrl?.trim() || undefined,
    softwareDriveUrl: payload.softwareDriveUrl?.trim() || undefined,
    shortDescription: payload.shortDescription?.trim() || undefined,
    productDescription: payload.productDescription?.trim() || undefined,
    features: payload.features?.trim() || undefined,
    uniformity: payload.uniformity?.trim() || undefined,
    enhancedPerformance: payload.enhancedPerformance?.trim() || undefined,
    qualityImprovement: payload.qualityImprovement?.trim() || undefined,
    efficiency: payload.efficiency?.trim() || undefined,
    scope: payload.scope?.trim() || undefined,
    whatisit: payload.whatisit.trim(),
    keyFeatures: payload.keyFeatures.trim(),
    whereisused: payload.whereisused.trim(),
    youtubeVideoLink: payload.youtubeVideoLink?.trim() || undefined,
    shippingPrice: Number(payload.shippingPrice),
    gstTax: Number(payload.gstTax),
    sensorTypes: payload.sensorTypes.map((item) => item.trim()).filter(Boolean),
    interfaceTypes: payload.interfaceTypes.map((item) => item.trim()).filter(Boolean),
    isUpcoming: !!payload.isUpcoming,
    isAdvertisement: !!payload.isAdvertisement,
    offerStartUtc: payload.offerStartUtc,
    offerEndUtc: payload.offerEndUtc,
    isActive: payload.isActive
  };
}

export function toProductCategoryPayload(payload: {
  title: string;
  type?: string;
  categoryType?: string;
  subcategoryId?: number;
  whatWeOffer?: string;
  isActive: boolean;
  imageBase64?: string;
  watchVideoLinks?: string[];
  downloadFiles?: string[];
  softwareFiles?: string[];
  tools?: string[];
}): {
  title: string;
  type?: string;
  categoryType?: string;
  subcategoryId?: number;
  whatWeOffer?: string;
  isActive: boolean;
  imageBase64?: string;
  watchVideoLinks: string[];
  downloadFiles: string[];
  softwareFiles: string[];
  tools: string[];
} {
  return {
    title: payload.title.trim(),
    type: payload.type?.trim() || payload.categoryType?.trim() || undefined,
    categoryType: payload.type?.trim() || payload.categoryType?.trim() || undefined,
    subcategoryId: payload.subcategoryId ? Number(payload.subcategoryId) : undefined,
    whatWeOffer: payload.whatWeOffer?.trim() || undefined,
    isActive: !!payload.isActive,
    imageBase64: payload.imageBase64?.trim() || undefined,
    watchVideoLinks: (payload.watchVideoLinks ?? []).map((item) => item.trim()).filter(Boolean),
    downloadFiles: (payload.downloadFiles ?? []).map((item) => item.trim()).filter(Boolean),
    softwareFiles: (payload.softwareFiles ?? []).map((item) => item.trim()).filter(Boolean),
    tools: (payload.tools ?? []).map((item) => item.trim()).filter(Boolean)
  };
}

export function toUserUpdatePayload(payload: { fullName: string; alternateEmailId?: string; isActive: boolean; role: string; isBlocked?: boolean; blockReason?: string }): {
  fullName: string;
  alternateEmailId?: string;
  isActive: boolean;
  role: string;
  isBlocked?: boolean;
  blockReason?: string;
} {
  return {
    fullName: payload.fullName.trim(),
    alternateEmailId: payload.alternateEmailId?.trim().toLowerCase() || undefined,
    isActive: !!payload.isActive,
    role: payload.role === 'Admin' ? 'Admin' : 'User',
    isBlocked: payload.isBlocked,
    blockReason: payload.blockReason?.trim() || undefined
  };
}

export function toUserCreatePayload(payload: {
  fullName: string;
  email: string;
  alternateEmailId?: string;
  password: string;
  role: string;
  isBlocked?: boolean;
  blockReason?: string;
}): {
  fullName: string;
  email: string;
  alternateEmailId?: string;
  password: string;
  role: string;
  isBlocked?: boolean;
  blockReason?: string;
} {
  return {
    fullName: payload.fullName.trim(),
    email: payload.email.trim().toLowerCase(),
    alternateEmailId: payload.alternateEmailId?.trim().toLowerCase() || undefined,
    password: payload.password,
    role: payload.role === 'Admin' ? 'Admin' : 'User',
    isBlocked: payload.isBlocked,
    blockReason: payload.blockReason?.trim() || undefined
  };
}

export function toResetPasswordPayload(newPassword: string): { newPassword: string } {
  return { newPassword: newPassword.trim() };
}

export function toProfilePayload(payload: { fullName: string; profileImageDataUrl?: string }): {
  fullName: string;
  profileImageDataUrl?: string;
} {
  return {
    fullName: payload.fullName.trim(),
    profileImageDataUrl: payload.profileImageDataUrl || undefined
  };
}

export function toUserAddressPayload(payload: {
  addressLine: string;
  area: string;
  landmark: string;
  countryId: number;
  stateId: number;
  pincode: string;
  isDefault: boolean;
}): {
  addressLine: string;
  area: string;
  landmark: string;
  countryId: number;
  stateId: number;
  pincode: string;
  isDefault: boolean;
} {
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

export function toRazorpayOrderPayload(orderId: number): { orderId: number } {
  return { orderId: Number(orderId) };
}

export function toRazorpayVerifyPayload(payload: {
  orderId: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): {
  orderId: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
} {
  return {
    orderId: Number(payload.orderId),
    razorpayOrderId: payload.razorpayOrderId,
    razorpayPaymentId: payload.razorpayPaymentId,
    razorpaySignature: payload.razorpaySignature
  };
}

export function toCancellationRequestPayload(reason: string): { reason: string } {
  return { reason: reason.trim() };
}

export function toCancellationReviewPayload(status: number, reviewComment?: string): { status: number; reviewComment?: string } {
  return {
    status: Number(status),
    reviewComment: reviewComment?.trim() || undefined
  };
}
