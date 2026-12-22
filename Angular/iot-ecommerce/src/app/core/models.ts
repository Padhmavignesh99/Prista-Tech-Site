export interface AuthResponse {
  token: string;
  refreshToken?: string;
  userId?: number;
  email: string;
  fullName: string;
  roles: string[];
  profileImageDataUrl?: string;
  requiresTwoFactor?: boolean;
  twoFactorToken?: string;
  twoFactorMethod?: string;
  setupQrCodeDataUrl?: string;
  setupManualKey?: string;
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
  razorpayPaymentId?: string;
  createdAtUtc: string;
  updatedAtUtc: string;
  items: OrderItem[];
  shipments: OrderShipment[];
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  planType?: string;
  quantity: number;
  unitPrice: number;
  productTitle?: string;
  sku?: string;
  productKind?: string;
  productLogoUrl?: string;
  discountAmount?: number;
  gstRate?: number;
  taxAmount?: number;
  shippingAmount?: number;
}

export interface OrderShipment {
  id: number;
  carrier: string;
  trackingNumber: string;
  status: string;
  dispatchedAtUtc?: string;
  deliveredAtUtc?: string;
  updatedAtUtc: string;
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

export interface ComboOffer {
  id: number;
  title?: string;
  code?: string;
  hardwareItems?: ComboHardwareItem[];
  softwareItems?: ComboSoftwareItem[];
  hardwareProductId: number;
  hardwareTitle: string;
  hardwareShippingPrice: number;
  hardwareGstTax: number;
  hardwareLogoFileNameBase64?: string;
  softwarePlanId: number;
  softwareProductId: number;
  softwareTitle: string;
  durationInMonths: number;
  planType?: 'Individual' | 'Group';
  noOfLicensesAssigned?: number;
  planPoints: string[];
  hardwarePrice: number;
  softwarePrice: number;
  discountPercent?: number;
  offerStartUtc: string;
  offerEndUtc: string;
  isActive: boolean;
}

export interface ComboHardwareItem {
  productId: number;
  title: string;
  price: number;
  shippingPrice: number;
  gstTax: number;
  logoFileNameBase64?: string;
}

export interface ComboSoftwareItem {
  productPlanId: number;
  productId: number;
  title: string;
  durationInMonths: number;
  planType?: 'Individual' | 'Group';
  noOfLicensesAssigned?: number;
  planPoints: string[];
  price: number;
}

export interface ComboOfferUpsert {
  title: string;
  code?: string;
  hardwareItems: Array<{ productId: number; price: number }>;
  softwareItems: Array<{ productPlanId: number; price: number }>;
  discountPercent?: number;
  offerStartUtc: string;
  offerEndUtc: string;
  isActive: boolean;
}

export interface Product {
  productId: number;
  title: string;
  productCategoryId: number;
  productCategoryName: string;
  subcategoryId?: number;
  logoFileNameBase64?: string;
  logoUrl?: string;
  productPreviewImagesBase64?: string[];
  productPreviewImageUrls?: string[];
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
  isAdvertisement: boolean;
  offerStartUtc?: string;
  offerEndUtc?: string;
  isOfferActive: boolean;
  showUserReviews: boolean;
  showUserReviewForm: boolean;
  isUpcoming: boolean;
  isActive?: boolean;
  productPlans: ProductPlan[];
}

export interface HomeCarouselSlide {
  homeCarouselSlideId: number;
  title: string;
  subtitle?: string;
  buttonLabel: string;
  mediaFileName: string;
  mediaContentType: string;
  mediaUrl: string;
  productId: number;
  productTitle: string;
  isSoftware: boolean;
  sortOrder: number;
  isActive: boolean;
  displayDurationValue: number;
  displayDurationUnit: 'seconds' | 'minutes';
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface HomeCarouselSlideUpsert {
  title: string;
  subtitle?: string;
  buttonLabel?: string;
  productId: number;
  sortOrder: number;
  isActive: boolean;
  displayDurationValue: number;
  displayDurationUnit: 'seconds' | 'minutes';
  mediaFileName?: string;
  mediaContentType?: string;
  mediaBase64?: string;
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
  isAdvertisement: boolean;
  offerStartUtc?: string;
  offerEndUtc?: string;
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
  planType: 'Individual' | 'Group';
  durationInMonths: number;
  noOfLicensesAssigned: number;
  price: number;
  offerPrice?: number;
  effectivePrice: number;
  isOfferActive: boolean;
  groupPlanMonth?: number;
  groupPlanPrice?: number;
  groupNoOfLicenses?: number;
  freePlan: boolean;
  freeMonth?: number;
  planPoints: string[];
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
  cancelAtPeriodEnd?: boolean;
  cancelledOn?: string;
  logoUrl?: string;
}

export interface CheckoutQuoteItem {
  productId: number;
  productVariantId?: number;
  productPlanId?: number;
  productTitle: string;
  sku: string;
  productKind: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  gstRate: number;
  taxAmount: number;
  shippingAmount: number;
  lineTotal: number;
}

export interface CheckoutQuote {
  quoteId: string;
  currency: string;
  expiresAtUtc: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  shippingAmount: number;
  totalAmount: number;
  couponCode?: string;
  items: CheckoutQuoteItem[];
}

export interface V2OrderCreated {
  orderId: number;
  quoteId: string;
  totalAmount: number;
  currency: string;
  status: string;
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
  summary?: string;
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

export interface AssignLicensePageData {
  groups: GroupItem[];
  members: EmployeeItem[];
  licenses: Subscription[];
  assignments: AssignLicenseItem[];
  generatedAtUtc: string;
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

export type GroupPrivacy = 'open' | 'closed' | 'channel' | 'broadcast' | 'community' | 'direct' | 'self';

export interface GroupItem {
  groupId: number;
  name: string;
  about: string;
  privacy: GroupPrivacy;
  color?: string;
  groupPhotoDataUrl?: string;
  requireAdminApproval: boolean;
  muteByDefault: boolean;
  messagePermission: 'all-members' | 'admins-only';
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
  lastMessagePreview?: string;
  parentOrganizationGroupId?: number;
  memberJoinedAtUtc?: string;
  ownerUserId?: number;
  createdOnUtc?: string;
  unreadCount?: number;
}

/** True only for workspaces that can be selected and managed as group accounts. */
export function isOrganizationGroup(group: GroupItem | null | undefined): group is GroupItem {
  return !!group && group.privacy !== 'self' && group.privacy !== 'direct';
}

export interface QrLoginStart {
  challengeId: string;
  secret: string;
  expiresAtUtc: string;
  qrCodeDataUrl: string;
}

export interface QrLoginStatus {
  status: 'pending' | 'approved';
  expiresAtUtc?: string;
  auth?: AuthResponse;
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

export interface WorkspaceChatContactRequest {
  id: number;
  requesterUserId: number;
  requesterName: string;
  requesterEmail: string;
  recipientUserId: number;
  recipientName: string;
  recipientEmail: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  direction: 'incoming' | 'outgoing';
  otherUserId: number;
  otherName: string;
  otherEmail: string;
  relationshipState: 'incoming-pending' | 'outgoing-pending' | 'friends';
  createdAtUtc: string;
  respondedAtUtc?: string;
  directGroupId?: number;
}

export interface WorkspaceChatDirectoryUser {
  userId: number;
  displayName: string;
  maskedEmail: string;
  profileImageDataUrl?: string;
  relationshipState: 'none' | 'incoming-pending' | 'outgoing-pending' | 'friends';
  requestId?: number;
  directGroupId?: number;
}

export interface WorkspaceChatContact {
  userId: number;
  displayName: string;
  email: string;
  acceptedAtUtc: string;
  directGroupId: number;
}

export interface WorkspaceChatMessage {
  id: number;
  groupId: number;
  senderUserId: number;
  senderName: string;
  senderInitials?: string;
  body: string;
  messageType: 'text' | 'system' | 'image' | 'gif' | 'sticker' | 'emoji' | 'file' | 'audio' | 'voice' | 'video' | 'location' | 'contact' | 'cloud' | 'app' | 'product' | 'order' | 'payment' | 'business' | 'poll' | 'task' | 'call';
  attachmentUrl?: string;
  decryptedAttachmentUrl?: string;
  attachmentName?: string;
  attachmentSizeBytes?: number;
  attachmentMimeType?: string;
  attachmentDurationSeconds?: number;
  attachmentWidth?: number;
  attachmentHeight?: number;
  thumbnailUrl?: string;
  albumId?: string;
  fileThreadId?: string;
  fileVersion: number;
  previousVersionMessageId?: number;
  callType?: 'audio' | 'video';
  callStatus?: string;
  replyToMessageId?: number;
  replyPreview?: string;
  replySenderName?: string;
  isPinned: boolean;
  reactions: WorkspaceChatReaction[];
  readCount: number;
  isStarred: boolean;
  poll?: WorkspaceChatPoll;
  task?: WorkspaceChatTask;
  scheduledForUtc?: string;
  deliveredAtUtc?: string;
  isSilent: boolean;
  sentAtUtc: string;
  editedAtUtc?: string;
  isRead: boolean;
  isMine: boolean;
  isEndToEndEncrypted?: boolean;
  encryptedEnvelopes?: WorkspaceChatEncryptedEnvelope[];
  decryptedBody?: string;
  encryptionEpochId?: number;
  encryptedPayload?: string;
  encryptionNonce?: string;
  encryptedPayloadVersion?: number;
  encryptedAttachmentMetadata?: string;
  isTombstoned?: boolean;
  tombstonedAtUtc?: string;
  expiresAtUtc?: string;
  forwardedFromMessageId?: number;
  isSaved?: boolean;
}

export interface WorkspaceChatMessagePage {
  items: WorkspaceChatMessage[];
  nextCursor?: string;
  hasMore: boolean;
}

export interface WorkspaceChatSearchResult { message: WorkspaceChatMessage; groupName: string; }
export interface WorkspaceChatSearchPage {
  items: WorkspaceChatSearchResult[];
  nextCursor?: string;
  hasMore: boolean;
  encryptedContentExcluded: boolean;
}

export interface WorkspaceChatSearchFilters {
  query?: string;
  senderUserId?: number;
  fromUtc?: string;
  toUtc?: string;
  fileType?: string;
  hasLinks?: boolean;
  hasMentions?: boolean;
  hasReactions?: boolean;
  groupId?: number;
  cursor?: string;
  pageSize?: number;
}

export interface WorkspaceChatEncryptedEnvelope {
  recipientDeviceKeyId: string;
  ciphertext: string;
  iv: string;
  wrappedKey: string;
  ephemeralPublicKeyJwk: string;
}

export interface WorkspaceChatEncryptedEnvelopeRequest extends WorkspaceChatEncryptedEnvelope { recipientUserId: number; }

export interface WorkspaceChatDeviceEncryptionKey {
  userId: number;
  userName: string;
  deviceKeyId: string;
  publicKeyJwk: string;
  deviceName: string;
}

export interface WorkspaceChatEncryptionDevice {
  deviceKeyId: string;
  deviceName: string;
  createdAtUtc: string;
  lastUsedAtUtc: string;
  revokedAtUtc?: string;
}

export interface WorkspaceChatEpochEnvelope {
  recipientUserId: number;
  recipientDeviceKeyId: string;
  wrappedKey: string;
  ephemeralPublicKeyJwk: string;
}

export interface WorkspaceChatEncryptionEpoch {
  id: number;
  groupId: number;
  epochNumber: number;
  reason: string;
  createdAtUtc: string;
  retiredAtUtc?: string;
  envelopes: WorkspaceChatEpochEnvelope[];
}

export interface WorkspaceChatCloudBackup {
  groupId: number;
  encryptedPayload: string;
  salt: string;
  iv: string;
  updatedAtUtc: string;
}

export interface AuthSession {
  id: number;
  loginAtUtc: string;
  lastSeenAtUtc?: string;
  loginMethod: string;
  ipAddress?: string;
  userAgent?: string;
  deviceName?: string;
  latitude?: number;
  longitude?: number;
  locationAccuracyMeters?: number;
  timeZone?: string;
  isCurrent: boolean;
}

export interface WorkspaceChatReaction {
  emoji: string;
  count: number;
  mine: boolean;
}

export interface WorkspaceChatPreference {
  groupId?: number;
  isMuted: boolean;
  isArchived: boolean;
  isPinned: boolean;
  clearBeforeUtc?: string;
  disappearingMessagesHours?: number;
  notificationLevel?: 'all' | 'priority' | 'none';
  notificationSound?: 'default' | 'soft' | 'chime' | 'none';
  showNotificationPreview?: boolean;
  businessLabel?: string;
  isHidden?: boolean;
  isDeletedLocally?: boolean;
  markedUnreadAtUtc?: string;
  unreadFromMessageId?: number;
  theme?: 'inherit' | 'light' | 'dark';
  wallpaper?: string;
  mediaAutoDownload?: 'inherit' | 'all' | 'media' | 'none';
  mediaVisible?: boolean;
  isChatLocked?: boolean;
}

export interface WorkspaceChatUserSettings {
  showPresence: boolean;
  sendReadReceipts: boolean;
  profileVisibility: 'everyone' | 'contacts' | 'nobody';
  groupInviteEligibility: 'everyone' | 'contacts' | 'nobody';
  defaultDisappearingMessagesHours?: number;
  directNotificationLevel: 'all' | 'highlights' | 'none';
  groupNotificationLevel: 'all' | 'highlights' | 'none';
  callNotificationLevel: 'all' | 'none';
  notificationSound: 'default' | 'soft' | 'chime' | 'none';
  notificationVibration: boolean;
  showNotificationPreview: boolean;
  theme: 'system' | 'light' | 'dark';
  wallpaper?: string;
  density: 'compact' | 'comfortable';
  fontSize: 'small' | 'medium' | 'large';
  wifiAutoDownload: 'all' | 'media' | 'none';
  cellularAutoDownload: 'all' | 'media' | 'none';
  roamingAutoDownload: 'all' | 'media' | 'none';
  uploadQuality: 'standard' | 'high' | 'original';
  language: string;
  reduceMotion: boolean;
  highContrast: boolean;
  endToEndEncryptionEnabled: boolean;
  updatedAtUtc: string;
}

export interface WorkspaceChatPermissionSet {
  sendMessages: 'all-members' | 'admins-only';
  sendMedia: 'all-members' | 'admins-only';
  editInfo: 'all-members' | 'admins-only';
  addMembers: 'all-members' | 'admins-only';
  pinMessages: 'all-members' | 'admins-only';
  createPolls: 'all-members' | 'admins-only';
  mentionEveryone: 'all-members' | 'admins-only';
  removeMessages: 'all-members' | 'admins-only';
}

export interface WorkspaceChatInvite {
  id: number; groupId: number; inviteUrl: string; createdAtUtc: string; expiresAtUtc: string; revokedAtUtc?: string; useCount: number; qrCodeDataUrl?: string;
}

export interface WorkspaceChatMessageReceipt { userId: number; name: string; deliveredAtUtc?: string; readAtUtc?: string; }

export interface WorkspaceChatBusinessProfile {
  groupId: number;
  businessName: string;
  category?: string;
  description?: string;
  email?: string;
  website?: string;
  address?: string;
  greetingEnabled: boolean;
  greetingMessage?: string;
  awayEnabled: boolean;
  awayMessage?: string;
  updatedAtUtc: string;
}

export interface WorkspaceChatAuditEvent {
  id: number;
  groupId?: number;
  actorUserId: number;
  messageId?: number;
  action: string;
  details?: string;
  createdAtUtc: string;
}

export interface WorkspaceChatWikiPage {
  id: number;
  groupId: number;
  title: string;
  body: string;
  version: number;
  updatedByUserId: number;
  updatedByName: string;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface WorkspaceChatContactCard {
  userId: number;
  displayName: string;
  initials?: string;
  deepLink: string;
  qrCodeDataUrl: string;
}

export interface WorkspaceChatPoll {
  id: number;
  question: string;
  allowsMultiple: boolean;
  options: Array<{ id: number; text: string; voteCount: number; votedByMe: boolean }>;
  isAnonymous?: boolean;
  closesAtUtc?: string;
  closedAtUtc?: string;
}

export interface WorkspaceChatTask {
  id: number;
  title: string;
  description?: string;
  dueAtUtc?: string;
  assignedUserId?: number;
  status: 'open' | 'completed';
  completedAtUtc?: string;
}

export interface WorkspaceChatCallSession {
  id: number;
  groupId: number;
  hostUserId: number;
  callType: 'audio' | 'video';
  status: 'active' | 'ended';
  startedAtUtc: string;
  endedAtUtc?: string;
  participants: Array<{ userId: number; name: string; isCoHost: boolean; joinedAtUtc: string; leftAtUtc?: string; roomName: string }>;
  breakoutRooms: string[];
  meetingMode: 'meeting' | 'webinar';
  dialInPhoneNumber?: string;
  dialInAccessCode?: string;
  liveStreamPlatform?: 'youtube' | 'facebook';
  liveStreamStatus?: 'starting' | 'live' | 'stopped' | 'failed';
  liveStreamPlaybackUrl?: string;
}

export interface WorkspaceMeetingIntegration {
  dialInAvailable: boolean;
  liveStreamingAvailable: boolean;
  sessionId?: number;
  dialInPhoneNumber?: string;
  dialInAccessCode?: string;
  liveStreamPlatform?: 'youtube' | 'facebook';
  liveStreamStatus?: 'starting' | 'live' | 'stopped' | 'failed';
  liveStreamPlaybackUrl?: string;
}

export type SiteContentSectionKey = 'solutions' | 'support' | 'technologies';
export type SiteContentTrack = 'hardware' | 'software';

export interface SiteMenuTopic {
  siteMenuTopicId: number;
  siteMenuGroupId: number;
  slug: string;
  title: string;
  menuSummary?: string;
  isActive: boolean;
  sortOrder: number;
}

export interface SiteMenuGroup {
  siteMenuGroupId: number;
  sectionKey: SiteContentSectionKey;
  title: string;
  showTitle: boolean;
  isActive: boolean;
  sortOrder: number;
  topics: SiteMenuTopic[];
}

export interface SiteMenuSection {
  sectionKey: SiteContentSectionKey;
  displayName: string;
  spotlightEyebrow: string;
  spotlightTitle: string;
  spotlightSummary: string;
  spotlightCtaLabel: string;
  spotlightTopicSlug?: string;
  isActive: boolean;
  sortOrder: number;
  groups: SiteMenuGroup[];
}

export interface SiteContentEntry {
  siteContentEntryId: number;
  sectionKey: SiteContentSectionKey;
  siteMenuTopicId?: number;
  track: SiteContentTrack;
  eyebrow: string;
  heroTitle: string;
  summary: string;
  heroImageBase64?: string;
  heroImageContentType?: string;
  highlights: string[];
  useCases: string[];
  resources: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  isPublished: boolean;
}

export interface SiteContentPage {
  section: SiteMenuSection;
  topic?: SiteMenuTopic;
  entries: SiteContentEntry[];
}

export interface SiteContentAdminData {
  sections: SiteMenuSection[];
  entries: SiteContentEntry[];
}

export type CmsAudience = 'public' | 'authenticated' | 'admin';
export type CmsRenderMode = 'builder' | 'hybrid';
export type CmsBlockRegion = 'main' | 'before-main' | 'after-main';
export type CmsBlockType = 'pageContent' | 'hero' | 'richText' | 'imageText' | 'featureCards' | 'stats' | 'faq' | 'resources' | 'cta';

export interface CmsBlock {
  cmsBlockId: number;
  blockType: CmsBlockType;
  region: CmsBlockRegion;
  sortOrder: number;
  content: Record<string, any>;
}

export interface CmsRevision {
  cmsPageRevisionId: number;
  status: 'draft' | 'published' | 'archived';
  version: number;
  createdAtUtc: string;
  publishedAtUtc?: string;
  blocks: CmsBlock[];
}

export interface CmsNavigationItem {
  cmsNavigationItemId: number;
  cmsPageId: number;
  location: 'header' | 'footer';
  groupKey: string;
  label: string;
  audience: CmsAudience;
  sortOrder: number;
  isVisible: boolean;
  path: string;
}

export interface CmsPageSummary {
  cmsPageId: number;
  routeKey: string;
  path: string;
  title: string;
  slug?: string;
  audience: CmsAudience;
  renderMode: CmsRenderMode;
  isProtected: boolean;
  isPublished: boolean;
  deletedAtUtc?: string;
  draftRevisionId?: number;
  publishedRevisionId?: number;
  navigation: CmsNavigationItem[];
}

export interface CmsPage { page: CmsPageSummary; revision?: CmsRevision; }
export interface CmsAdminData { pages: CmsPageSummary[]; navigation: CmsNavigationItem[]; }
export interface CmsMedia { cmsMediaAssetId: number; fileName: string; contentType: string; altText: string; dataUrl: string; }

export interface WorkspaceChatReactionParticipant { userId: number; name: string; emoji: string; }
