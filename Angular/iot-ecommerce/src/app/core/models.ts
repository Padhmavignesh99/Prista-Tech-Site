export interface AuthResponse {
  token: string;
  email: string;
  fullName: string;
  roles: string[];
  profileImageDataUrl?: string;
  requiresTwoFactor?: boolean;
  twoFactorToken?: string;
  twoFactorMethod?: string;
}

export interface TwoFactorSecurityStatus {
  twoFactorEnabled: boolean;
  twoFactorMethod?: string;
  email: string;
  maskedEmail: string;
}

export interface CheckoutItem {
  productId: number;
  productPlanId?: number;
  quantity: number;
  isGroupPlan?: boolean;
}

export interface Order {
  id: number;
  userId: string;
  shippingAddress: string;
  subtotalAmount: number;
  shippingPrice: number;
  discountPrice: number;
  totalAmount: number;
  status: number;
  paymentStatus: number;
  razorpayOrderId?: string;
  createdAtUtc: string;
  updatedAtUtc: string;
  items: OrderItem[];
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  planType?: string;
  quantity: number;
  unitPrice: number;
}

export interface ProductCategory {
  productCategoryId: number;
  title: string;
  type: string;
  subcategoryId?: number;
  whatWeOffer?: string;
  watchVideoLinks: string[];
  downloadFiles: string[];
  softwareFiles: string[];
  tools: string[];
  imageBase64?: string;
  isActive?: boolean;
}

export interface ProductSubcategory {
  productSubcategoryId: number;
  title: string;
  productCategoryId: number;
  productCategoryName: string;
  isActive?: boolean;
}

export interface Product {
  productId: number;
  title: string;
  productCategoryId: number;
  productCategoryName: string;
  subcategoryId?: number;
  logoFileNameBase64?: string;
  productPreviewImagesBase64?: string[];
  smallBannerImageBase64?: string;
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
  discountPrice: number;
  gstTax: number;
  price: number;
  sensorTypes: string[];
  interfaceTypes: string[];
  isHomeBanner: boolean;
  isSmallBanner: boolean;
  showUserReviews: boolean;
  showUserReviewForm: boolean;
  isUpcoming: boolean;
  isActive?: boolean;
  productPlans: ProductPlan[];
}

export interface ProductUpsertPayload {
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
  isActive?: boolean;
}

export interface ProductReview {
  productReviewId: number;
  productId: number;
  reviewer: string;
  rating: number;
  reason: string;
  createdAtUtc: string;
}

export interface ProductPlan {
  productPlanId: number;
  productId: number;
  durationInMonths: number;
  noOfLicensesAssigned: number;
  price: number;
  discount?: number;
  groupPlanMonth?: number;
  groupPlanPrice?: number;
  groupNoOfLicenses?: number;
  isActive?: boolean;
}

export interface Subscription {
  subscriptionId: number;
  tenantId: number;
  productId: number;
  productTitle: string;
  productPlanId: number;
  durationInMonths: number;
  noOfLicenses: number;
  noOfLicensesAssigned: number;
  planType?: string;
  licenseBundleName?: string;
  startOn: string;
  expiredOn: string;
  isExpired: boolean;
  isActive?: boolean;
  paymentId?: number;
  razorPayPaymentId?: string;
  createdBy?: number;
}

export interface SoftwareApp {
  softwareAppId: number;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  category: string;
  price: number;
  isNewRelease: boolean;
  isInstalled: boolean;
  iconBackground?: string;
  iconGlyph?: string;
  heroBackground?: string;
  heroKicker?: string;
  licenseStartOn?: string;
  licenseEndOn?: string;
  isLicenseExpired?: boolean;
  siteUrl?: string;
  launchUrl?: string;
  planType?: string;
  licenseCount?: number;
  appPlanKey?: string;
  logoFileNameBase64?: string;
}

export interface ApiUser {
  id: string;
  employeeId?: number;
  email: string;
  alternateEmailId?: string;
  fullName: string;
  profileImageDataUrl?: string;
  isActive: boolean;
  isBlocked?: boolean;
  lastLoginAtUtc?: string;
  blockedAtUtc?: string;
  blockReason?: string;
  deleteRequestedAtUtc?: string;
  deleteScheduledAtUtc?: string;
  deletedAtUtc?: string;
  deleteConfirm: boolean;
  deactivatedAtUtc?: string;
  createdAtUtc: string;
  roles: string[];
}

export interface NewsItem {
  title: string;
  url: string;
  publishedAtUtc: string;
  source: string;
}

export interface RazorpayOrderResponse {
  key: string;
  orderId: number;
  razorpayOrderId: string;
  amount: number;
  currency: string;
}

export interface ApiMessage {
  message: string;
}

export interface UserAddress {
  id: number;
  userId: string;
  addressLine: string;
  area: string;
  landmark: string;
  countryId: number;
  countryName: string;
  stateId: number;
  stateName: string;
  pincode: string;
  isDefault: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface AddressCountry {
  id: number;
  name: string;
}

export interface AddressState {
  id: number;
  countryId: number;
  name: string;
}

export interface CancellationRequest {
  id: number;
  orderId: number;
  userId: string;
  reason: string;
  status: number;
  reviewedByUserId?: string;
  reviewComment?: string;
  createdAtUtc: string;
  reviewedAtUtc?: string;
}

export interface CareerSubmission {
  careerSubmissionId: number;
  fullName: string;
  email: string;
  phone?: string;
  position: string;
  experienceYears: number;
  message?: string;
  isRead: boolean;
  readAtUtc?: string;
  createdAtUtc: string;
  resumeFileName?: string;
}

export interface TenantTypeItem {
  tenantTypeId: number;
  code: string;
  name: string;
  isActive?: boolean;
}

export const TENANT_TYPE_ADMIN_CODE = 'ADMIN';
export const TENANT_TYPE_USER_CODE = 'USER';
export const TENANT_TYPE_BUSINESS_CODE = 'BUSINESS';

export interface TenantCountryItem {
  countryId: number;
  code: string;
  name: string;
  isActive?: boolean;
}

export interface TenantStateItem {
  stateId: number;
  countryId: number;
  name: string;
  isActive?: boolean;
}

export interface TenantTimeZoneItem {
  timeZoneId: number;
  name: string;
  utcOffset?: string;
  isActive?: boolean;
}

export interface TenantLookup {
  id: number;
  name: string;
}

export interface TenantAddressItem {
  addressId: number;
  tenantId: number;
  fullName: string;
  line1: string;
  line2?: string;
  landmark?: string;
  email: string;
  phone: string;
  countryId: number;
  stateId: number;
  town: string;
  pincode: string;
}

export interface TenantUserItem {
  userId: number;
  tenantId: number;
  employeeId?: number;
  firstName: string;
  lastName?: string;
  displayName: string;
  userName: string;
  phone?: string;
  countryId?: number;
  timeZoneId?: number;
  isAdmin: boolean;
  isActive?: boolean;
  isEmailVerified: boolean;
  createdOn: string;
}

export interface TenantDetail {
  tenantId: number;
  tenantTypeId: number;
  tenantGuid: string;
  organization?: string;
  contactName: string;
  phone?: string;
  email: string;
  countryId: number;
  dbserver: string;
  dbname: string;
  dbusername: string;
  isActive?: boolean;
  addresses: TenantAddressItem[];
  users: TenantUserItem[];
}

export interface DepartmentItem {
  departmentId: number;
  name: string;
  isActive?: boolean;
}

export interface DesignationItem {
  designationId: number;
  name: string;
  isActive?: boolean;
}

export interface LocationItem {
  locationId: number;
  name: string;
  addressLine1: string;
  city?: string;
  isActive?: boolean;
}

export interface OrgUserItem {
  userId: number;
  tenantUserId: number;
  firstName: string;
  lastName?: string;
  isActive?: boolean;
}

export interface DeviceItem {
  deviceId: number;
  name: string;
  uid: string;
  createdBy: number;
  isActive?: boolean;
}

export interface VariableItem {
  variableId: number;
  deviceId: number;
  name: string;
  createdBy: number;
  isActive?: boolean;
}

export interface EmployeeItem {
  empId: number;
  tenantUserId?: number;
  empCode: string;
  firstName: string;
  lastName?: string;
  primaryEmail: string;
  departmentId: number;
  designationId: number;
  siteId: number;
  password?: string;
  confirmPassword?: string;
  profileImageDataUrl?: string;
  isActive?: boolean;
}

export interface SiteItem {
  siteId: number;
  name: string;
  addressLine1: string;
  city?: string;
  isActive?: boolean;
}

export interface AssignLicenseItem {
  assignLicenseId: number;
  tenantUserId: number;
  empId?: number;
  subscriptionId: number;
  groupId?: number;
  isActive?: boolean;
  assignedOn: string;
  allowedLicenses: number;
  assignedLicenses: number;
  remainingLicenses: number;
  empCode?: string;
  employeeName?: string;
  employeeEmail?: string;
  productTitle?: string;
  planType?: string;
  licenseBundleName?: string;
}

export interface GroupLicenseAssignResult {
  groupId: number;
  groupName: string;
  subscriptionId: number;
  requestedUsers: number;
  assignedUsers: number;
  skippedUsers: number;
  remainingLicenses: number;
}

export interface GroupItem {
  groupId: number;
  name: string;
  about: string;
  privacy: string;
  color?: string;
  groupPhotoDataUrl?: string;
  requireAdminApproval: boolean;
  onlyAdminsCanPost: boolean;
  muteByDefault: boolean;
  isActive?: boolean;
  createdByUserId?: number;
  adminEmployeeIds: number[];
  memberEmployeeIds: number[];
  memberTenantUserIds: number[];
  pendingInviteEmployeeIds: number[];
  employeeCount: number;
  pendingInvites: number;
  canManageMembers: boolean;
  memberUsers?: Array<{ employeeId: number; tenantUserId: number }>;
  lastActivityAtUtc?: string;
}

export interface GroupInviteItem {
  userInviteId: number;
  groupId: number;
  groupName: string;
  email: string;
  createdOn: string;
  isAccepted: boolean;
  invitedBy: string;
}

export interface GroupChatMessageItem {
  messageId: number;
  groupId: number;
  senderUserId: number;
  senderName: string;
  message: string;
  createdAtUtc: string;
  mine: boolean;
  edited: boolean;
}

export interface GroupCallHistoryItem {
  callId: number;
  organizationGroupId: number;
  callerUserId: number;
  callerName: string;
  receiverUserId: number;
  receiverName: string;
  callType: 'audio' | 'video';
  status: 'ringing' | 'connected' | 'rejected' | 'busy' | 'missed' | 'ended';
  startedAtUtc: string;
  answeredAtUtc?: string;
  endedAtUtc?: string;
  durationSeconds: number;
  endReason?: string;
  mine: boolean;
}
