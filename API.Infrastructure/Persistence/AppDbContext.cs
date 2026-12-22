using API.Models;
using API.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using System.Text.Json;

namespace API.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<StoredObject> StoredObjects => Set<StoredObject>();
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();
    public DbSet<ApplicationActionExecution> ApplicationActionExecutions => Set<ApplicationActionExecution>();
    public DbSet<SoftwareAppConnection> SoftwareAppConnections => Set<SoftwareAppConnection>();
    public DbSet<SoftwareAppConnectionTicket> SoftwareAppConnectionTickets => Set<SoftwareAppConnectionTicket>();
    private static readonly ValueConverter<string[], string> StringArrayConverter = new(
        v => SerializeStringArray(v),
        v => DeserializeStringArray(v));

    private static readonly ValueConverter<string[]?, string> NullableStringArrayConverter = new(
        v => SerializeStringArray(v),
        v => DeserializeStringArray(v));

    private static readonly ValueComparer<string[]> StringArrayComparer = new(
        (left, right) => AreStringArraysEqual(left, right),
        value => GetStringArrayHashCode(value),
        value => CloneStringArray(value));

    private static readonly ValueComparer<string[]?> NullableStringArrayComparer = new(
        (left, right) => AreStringArraysEqual(left, right),
        value => GetStringArrayHashCode(value),
        value => CloneStringArray(value));

    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<OrderCancellationRequest> OrderCancellationRequests => Set<OrderCancellationRequest>();
    public DbSet<PaymentTransaction> PaymentTransactions => Set<PaymentTransaction>();
    public DbSet<ProductVariant> ProductVariants => Set<ProductVariant>();
    public DbSet<InventoryItem> InventoryItems => Set<InventoryItem>();
    public DbSet<StockMovement> StockMovements => Set<StockMovement>();
    public DbSet<InventoryReservation> InventoryReservations => Set<InventoryReservation>();
    public DbSet<CheckoutQuote> CheckoutQuotes => Set<CheckoutQuote>();
    public DbSet<CheckoutQuoteItem> CheckoutQuoteItems => Set<CheckoutQuoteItem>();
    public DbSet<ComboOffer> ComboOffers => Set<ComboOffer>();
    public DbSet<ComboOfferHardwareItem> ComboOfferHardwareItems => Set<ComboOfferHardwareItem>();
    public DbSet<ComboOfferSoftwareItem> ComboOfferSoftwareItems => Set<ComboOfferSoftwareItem>();
    public DbSet<Promotion> Promotions => Set<Promotion>();
    public DbSet<PromotionRedemption> PromotionRedemptions => Set<PromotionRedemption>();
    public DbSet<PaymentAttempt> PaymentAttempts => Set<PaymentAttempt>();
    public DbSet<WebhookReceipt> WebhookReceipts => Set<WebhookReceipt>();
    public DbSet<CommerceRefund> CommerceRefunds => Set<CommerceRefund>();
    public DbSet<OutboxMessage> OutboxMessages => Set<OutboxMessage>();
    public DbSet<Shipment> Shipments => Set<Shipment>();
    public DbSet<ShipmentEvent> ShipmentEvents => Set<ShipmentEvent>();
    public DbSet<CommerceAnalyticsEvent> CommerceAnalyticsEvents => Set<CommerceAnalyticsEvent>();
    public DbSet<UserAddress> UserAddresses => Set<UserAddress>();
    public DbSet<AddressCountry> AddressCountries => Set<AddressCountry>();
    public DbSet<AddressState> AddressStates => Set<AddressState>();
    public DbSet<API.Models.TimeZone> TimeZones => Set<API.Models.TimeZone>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductCategory> ProductCategories => Set<ProductCategory>();
    public DbSet<SiteMenuSection> SiteMenuSections => Set<SiteMenuSection>();
    public DbSet<SiteMenuGroup> SiteMenuGroups => Set<SiteMenuGroup>();
    public DbSet<SiteMenuTopic> SiteMenuTopics => Set<SiteMenuTopic>();
    public DbSet<SiteContentEntry> SiteContentEntries => Set<SiteContentEntry>();
    public DbSet<CmsPage> CmsPages => Set<CmsPage>();
    public DbSet<CmsPageRevision> CmsPageRevisions => Set<CmsPageRevision>();
    public DbSet<CmsBlock> CmsBlocks => Set<CmsBlock>();
    public DbSet<CmsNavigationItem> CmsNavigationItems => Set<CmsNavigationItem>();
    public DbSet<CmsMediaAsset> CmsMediaAssets => Set<CmsMediaAsset>();
    public DbSet<HomeCarouselSlide> HomeCarouselSlides => Set<HomeCarouselSlide>();
    public DbSet<ProductSubcategory> ProductSubcategories => Set<ProductSubcategory>();
    public DbSet<ProductImage> ProductImages => Set<ProductImage>();
    public DbSet<CatalogDefaultMedia> CatalogDefaultMedia => Set<CatalogDefaultMedia>();
    public DbSet<Cart> Carts => Set<Cart>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<CareerSubmission> CareerSubmissions => Set<CareerSubmission>();
    public DbSet<ProductReview> ProductReviews => Set<ProductReview>();
    public DbSet<ProductPlan> ProductPlans => Set<ProductPlan>();
    public DbSet<ProductIndividualPlan> ProductIndividualPlans => Set<ProductIndividualPlan>();
    public DbSet<ProductGroupPlan> ProductGroupPlans => Set<ProductGroupPlan>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<TenantType> TenantTypes => Set<TenantType>();
    public DbSet<TenantAddress> TenantAddresses => Set<TenantAddress>();
    public DbSet<TenantUser> TenantUsers => Set<TenantUser>();
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Designation> Designations => Set<Designation>();
    public DbSet<AssignLicense> AssignLicenses => Set<AssignLicense>();
    public DbSet<Device> Devices => Set<Device>();
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<Location> Locations => Set<Location>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Variable> Variables => Set<Variable>();
    public DbSet<LoginActivity> LoginActivities => Set<LoginActivity>();
    public DbSet<UserLoginHistory> UserLoginHistory => Set<UserLoginHistory>();
    public DbSet<SecurityAuditLog> SecurityAuditLogs => Set<SecurityAuditLog>();
    public DbSet<UserRefreshToken> UserRefreshTokens => Set<UserRefreshToken>();
    public DbSet<AuthQrLoginChallenge> AuthQrLoginChallenges => Set<AuthQrLoginChallenge>();
    public DbSet<PasswordReset> PasswordResets => Set<PasswordReset>();
    public DbSet<UserInvite> UserInvites => Set<UserInvite>();
    public DbSet<UserApplication> UserApplications => Set<UserApplication>();
    public DbSet<UserTwoFactorCode> UserTwoFactorCodes => Set<UserTwoFactorCode>();
    public DbSet<UserNotification> UserNotifications => Set<UserNotification>();
    public DbSet<WorkspacePushDevice> WorkspacePushDevices => Set<WorkspacePushDevice>();
    public DbSet<OrganizationGroup> OrganizationGroups => Set<OrganizationGroup>();
    public DbSet<OrganizationGroupMember> OrganizationGroupMembers => Set<OrganizationGroupMember>();
    public DbSet<OrganizationGroupCall> OrganizationGroupCalls => Set<OrganizationGroupCall>();
    public DbSet<WorkspaceChatMessage> WorkspaceChatMessages => Set<WorkspaceChatMessage>();
    public DbSet<WorkspaceChatReaction> WorkspaceChatReactions => Set<WorkspaceChatReaction>();
    public DbSet<WorkspaceChatReadReceipt> WorkspaceChatReadReceipts => Set<WorkspaceChatReadReceipt>();
    public DbSet<WorkspaceChatStar> WorkspaceChatStars => Set<WorkspaceChatStar>();
    public DbSet<WorkspaceChatPreference> WorkspaceChatPreferences => Set<WorkspaceChatPreference>();
    public DbSet<WorkspaceChatBlock> WorkspaceChatBlocks => Set<WorkspaceChatBlock>();
    public DbSet<WorkspaceChatReport> WorkspaceChatReports => Set<WorkspaceChatReport>();
    public DbSet<WorkspaceChatPoll> WorkspaceChatPolls => Set<WorkspaceChatPoll>();
    public DbSet<WorkspaceChatPollOption> WorkspaceChatPollOptions => Set<WorkspaceChatPollOption>();
    public DbSet<WorkspaceChatPollVote> WorkspaceChatPollVotes => Set<WorkspaceChatPollVote>();
    public DbSet<WorkspaceChatTask> WorkspaceChatTasks => Set<WorkspaceChatTask>();
    public DbSet<WorkspaceChatCallSession> WorkspaceChatCallSessions => Set<WorkspaceChatCallSession>();
    public DbSet<WorkspaceChatCallParticipant> WorkspaceChatCallParticipants => Set<WorkspaceChatCallParticipant>();
    public DbSet<WorkspaceChatAutomation> WorkspaceChatAutomations => Set<WorkspaceChatAutomation>();
    public DbSet<WorkspaceChatAuditEvent> WorkspaceChatAuditEvents => Set<WorkspaceChatAuditEvent>();
    public DbSet<WorkspaceChatWikiPage> WorkspaceChatWikiPages => Set<WorkspaceChatWikiPage>();
    public DbSet<WorkspaceChatDeviceEncryptionKey> WorkspaceChatDeviceEncryptionKeys => Set<WorkspaceChatDeviceEncryptionKey>();
    public DbSet<WorkspaceChatEncryptedEnvelope> WorkspaceChatEncryptedEnvelopes => Set<WorkspaceChatEncryptedEnvelope>();
    public DbSet<WorkspaceChatCloudBackup> WorkspaceChatCloudBackups => Set<WorkspaceChatCloudBackup>();
    public DbSet<WorkspaceChatBusinessProfile> WorkspaceChatBusinessProfiles => Set<WorkspaceChatBusinessProfile>();
    public DbSet<WorkspaceChatContactRequest> WorkspaceChatContactRequests => Set<WorkspaceChatContactRequest>();
    public DbSet<WorkspaceChatUserSettings> WorkspaceChatUserSettings => Set<WorkspaceChatUserSettings>();
    public DbSet<WorkspaceChatMessageDeletion> WorkspaceChatMessageDeletions => Set<WorkspaceChatMessageDeletion>();
    public DbSet<WorkspaceChatSavedMessage> WorkspaceChatSavedMessages => Set<WorkspaceChatSavedMessage>();
    public DbSet<WorkspaceChatMessageEditVersion> WorkspaceChatMessageEditVersions => Set<WorkspaceChatMessageEditVersion>();
    public DbSet<WorkspaceChatEncryptionEpoch> WorkspaceChatEncryptionEpochs => Set<WorkspaceChatEncryptionEpoch>();
    public DbSet<WorkspaceChatEncryptionEpochEnvelope> WorkspaceChatEncryptionEpochEnvelopes => Set<WorkspaceChatEncryptionEpochEnvelope>();
    public DbSet<WorkspaceChatConversationInvite> WorkspaceChatConversationInvites => Set<WorkspaceChatConversationInvite>();
    public DbSet<ChatBrainThread> ChatBrainThreads => Set<ChatBrainThread>();
    public DbSet<ChatBrainMessage> ChatBrainMessages => Set<ChatBrainMessage>();
    public DbSet<ChatBrainAttachment> ChatBrainAttachments => Set<ChatBrainAttachment>();
    public DbSet<ChatBrainFeedback> ChatBrainFeedback => Set<ChatBrainFeedback>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        builder.Entity<DataProtectionKey>(entity =>
        {
            entity.HasKey(x => x.DataProtectionKeyId);
            entity.Property(x => x.FriendlyName).HasMaxLength(256).IsRequired();
            entity.Property(x => x.Xml).IsRequired();
        });
        builder.Entity<StoredObject>(entity =>
        {
            entity.HasKey(x => x.StoredObjectId);
            entity.Property(x => x.Area).HasMaxLength(40).IsRequired();
            entity.Property(x => x.ObjectKey).HasMaxLength(2048).IsRequired();
            entity.Property(x => x.KeyHash).HasMaxLength(64).IsRequired();
            entity.Property(x => x.ContentHash).HasMaxLength(64).IsRequired();
            entity.Property(x => x.Content).IsRequired();
            entity.HasIndex(x => new { x.TenantId, x.OwnerId, x.Area, x.KeyHash }).IsUnique();
        });
        builder.Entity<ApplicationActionExecution>(entity =>
        {
            entity.HasKey(x => new { x.TenantId, x.UserId, x.ExecutionId });
            entity.Property(x => x.ActionName).HasMaxLength(200);
            entity.Property(x => x.InputHash).HasMaxLength(64);
            entity.Property(x => x.Status).HasMaxLength(24);
            entity.Property(x => x.ResultJson).IsConcurrencyToken();
            entity.HasIndex(x => x.StartedAtUtc);
        });
        builder.Entity<SoftwareAppConnection>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.ContextKey).HasMaxLength(120);
            entity.Property(x => x.State).HasMaxLength(32);
            entity.Property(x => x.ExternalUserId).HasMaxLength(100);
            entity.Property(x => x.ExternalTenantId).HasMaxLength(100);
            entity.HasIndex(x => new { x.TenantId, x.UserId, x.SoftwareAppId, x.ContextKey }).IsUnique();
        });
        builder.Entity<SoftwareAppConnectionTicket>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.TokenHash).HasMaxLength(64);
            entity.Property(x => x.Purpose).HasMaxLength(32);
            entity.Property(x => x.CodeChallenge).HasMaxLength(43);
            entity.HasIndex(x => x.TokenHash).IsUnique();
            entity.HasIndex(x => x.ExpiresAtUtc);
            entity.HasOne<SoftwareAppConnection>().WithMany().HasForeignKey(x => x.ConnectionId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<CmsPage>(entity =>
        {
            entity.HasKey(x => x.CmsPageId);
            entity.Property(x => x.RouteKey).HasMaxLength(160).IsRequired();
            entity.Property(x => x.Path).HasMaxLength(240).IsRequired();
            entity.Property(x => x.Title).HasMaxLength(180).IsRequired();
            entity.Property(x => x.Slug).HasMaxLength(140);
            entity.Property(x => x.Audience).HasMaxLength(20).IsRequired();
            entity.Property(x => x.RenderMode).HasMaxLength(20).IsRequired();
            entity.HasIndex(x => x.RouteKey).IsUnique();
            entity.HasIndex(x => x.Path).IsUnique();
        });

        builder.Entity<CmsPageRevision>(entity =>
        {
            entity.HasKey(x => x.CmsPageRevisionId);
            entity.Property(x => x.Status).HasMaxLength(20).IsRequired();
            entity.HasIndex(x => new { x.CmsPageId, x.Status });
            entity.HasOne(x => x.Page).WithMany(x => x.Revisions).HasForeignKey(x => x.CmsPageId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CmsBlock>(entity =>
        {
            entity.HasKey(x => x.CmsBlockId);
            entity.Property(x => x.BlockType).HasMaxLength(30).IsRequired();
            entity.Property(x => x.Region).HasMaxLength(20).IsRequired();
            entity.Property(x => x.ContentJson).HasColumnType("nvarchar(max)").IsRequired();
            entity.HasIndex(x => new { x.CmsPageRevisionId, x.Region, x.SortOrder });
            entity.HasOne(x => x.Revision).WithMany(x => x.Blocks).HasForeignKey(x => x.CmsPageRevisionId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CmsNavigationItem>(entity =>
        {
            entity.HasKey(x => x.CmsNavigationItemId);
            entity.Property(x => x.Location).HasMaxLength(20).IsRequired();
            entity.Property(x => x.GroupKey).HasMaxLength(80).IsRequired();
            entity.Property(x => x.Label).HasMaxLength(120).IsRequired();
            entity.Property(x => x.Audience).HasMaxLength(20).IsRequired();
            entity.HasIndex(x => new { x.Location, x.GroupKey, x.SortOrder });
            entity.HasOne(x => x.Page).WithMany(x => x.NavigationItems).HasForeignKey(x => x.CmsPageId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CmsMediaAsset>(entity =>
        {
            entity.HasKey(x => x.CmsMediaAssetId);
            entity.Property(x => x.FileName).HasMaxLength(260).IsRequired();
            entity.Property(x => x.ContentType).HasMaxLength(80).IsRequired();
            entity.Property(x => x.AltText).HasMaxLength(300).IsRequired();
            entity.Property(x => x.Data).IsRequired();
        });

        builder.Entity<HomeCarouselSlide>(entity =>
        {
            entity.HasKey(x => x.HomeCarouselSlideId);
            entity.Property(x => x.Title).HasMaxLength(180).IsRequired();
            entity.Property(x => x.Subtitle).HasMaxLength(500);
            entity.Property(x => x.ButtonLabel).HasMaxLength(60).IsRequired();
            entity.Property(x => x.MediaFileName).HasMaxLength(260).IsRequired();
            entity.Property(x => x.MediaContentType).HasMaxLength(100).IsRequired();
            entity.Property(x => x.MediaData).IsRequired();
            entity.Property(x => x.DisplayDurationUnit).HasMaxLength(12).IsRequired();
            entity.HasIndex(x => new { x.IsActive, x.SortOrder });
            entity.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<SiteMenuSection>(entity =>
        {
            entity.HasKey(x => x.SectionKey);
            entity.Property(x => x.SectionKey).HasMaxLength(32);
            entity.Property(x => x.DisplayName).HasMaxLength(80).IsRequired();
            entity.Property(x => x.SpotlightEyebrow).HasMaxLength(100).IsRequired();
            entity.Property(x => x.SpotlightTitle).HasMaxLength(180).IsRequired();
            entity.Property(x => x.SpotlightSummary).HasMaxLength(600).IsRequired();
            entity.Property(x => x.SpotlightCtaLabel).HasMaxLength(80).IsRequired();
            entity.Property(x => x.SpotlightTopicSlug).HasMaxLength(120);
            entity.HasIndex(x => x.SortOrder);
        });

        builder.Entity<SiteMenuGroup>(entity =>
        {
            entity.HasKey(x => x.SiteMenuGroupId);
            entity.Property(x => x.SectionKey).HasMaxLength(32).IsRequired();
            entity.Property(x => x.Title).HasMaxLength(120).IsRequired();
            entity.HasIndex(x => new { x.SectionKey, x.SortOrder });
            entity.HasOne(x => x.Section).WithMany(x => x.Groups)
                .HasForeignKey(x => x.SectionKey).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<SiteMenuTopic>(entity =>
        {
            entity.HasKey(x => x.SiteMenuTopicId);
            entity.Property(x => x.Slug).HasMaxLength(120).IsRequired();
            entity.Property(x => x.Title).HasMaxLength(160).IsRequired();
            entity.Property(x => x.MenuSummary).HasMaxLength(400);
            entity.HasIndex(x => new { x.SiteMenuGroupId, x.SortOrder });
            entity.HasIndex(x => x.Slug);
            entity.HasOne(x => x.Group).WithMany(x => x.Topics)
                .HasForeignKey(x => x.SiteMenuGroupId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<SiteContentEntry>(entity =>
        {
            entity.HasKey(x => x.SiteContentEntryId);
            entity.Property(x => x.SectionKey).HasMaxLength(32).IsRequired();
            entity.Property(x => x.Track).HasMaxLength(16).IsRequired();
            entity.Property(x => x.Eyebrow).HasMaxLength(140).IsRequired();
            entity.Property(x => x.HeroTitle).HasMaxLength(240).IsRequired();
            entity.Property(x => x.Summary).HasMaxLength(2000).IsRequired();
            entity.Property(x => x.HeroImageContentType).HasMaxLength(100);
            entity.Property(x => x.CtaLabel).HasMaxLength(100);
            entity.Property(x => x.CtaUrl).HasMaxLength(1000);
            entity.Property(x => x.Highlights).HasConversion(StringArrayConverter).Metadata.SetValueComparer(StringArrayComparer);
            entity.Property(x => x.UseCases).HasConversion(StringArrayConverter).Metadata.SetValueComparer(StringArrayComparer);
            entity.Property(x => x.Resources).HasConversion(StringArrayConverter).Metadata.SetValueComparer(StringArrayComparer);
            entity.HasIndex(x => new { x.SectionKey, x.SiteMenuTopicId, x.Track }).IsUnique();
            entity.HasIndex(x => new { x.SectionKey, x.Track }).IsUnique().HasFilter("[SiteMenuTopicId] IS NULL");
            entity.HasOne(x => x.Section).WithMany(x => x.ContentEntries)
                .HasForeignKey(x => x.SectionKey).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Topic).WithMany(x => x.ContentEntries)
                .HasForeignKey(x => x.SiteMenuTopicId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CatalogDefaultMedia>(entity =>
        {
            entity.HasKey(x => x.MediaKey);
            entity.Property(x => x.MediaKey).HasMaxLength(100);
            entity.Property(x => x.ImageData).IsRequired();
        });

        builder.Entity<OrganizationGroup>().HasOne(x => x.ParentOrganizationGroup).WithMany(x => x.ChildGroups)
            .HasForeignKey(x => x.ParentOrganizationGroupId).OnDelete(DeleteBehavior.NoAction);
        builder.Entity<ChatBrainThread>(entity =>
        {
            entity.HasKey(x => x.ChatBrainThreadId);
            entity.Property(x => x.Title).HasMaxLength(160).IsRequired();
            entity.Property(x => x.ModelId).HasMaxLength(120).IsRequired();
            entity.HasIndex(x => new { x.TenantId, x.UserId, x.UpdatedAtUtc });
            entity.HasOne(x => x.Tenant).WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });
        builder.Entity<ChatBrainMessage>(entity =>
        {
            entity.HasKey(x => x.ChatBrainMessageId);
            entity.Property(x => x.Role).HasMaxLength(20).IsRequired();
            entity.Property(x => x.Content).HasMaxLength(100000).IsRequired();
            entity.Property(x => x.Status).HasMaxLength(24).IsRequired();
            entity.Property(x => x.ModelId).HasMaxLength(120);
            entity.Property(x => x.ProviderRequestId).HasMaxLength(160);
            entity.HasIndex(x => new { x.ChatBrainThreadId, x.ChatBrainMessageId });
            entity.HasOne(x => x.Thread).WithMany(x => x.Messages).HasForeignKey(x => x.ChatBrainThreadId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<ChatBrainAttachment>(entity =>
        {
            entity.HasKey(x => x.ChatBrainAttachmentId);
            entity.Property(x => x.OriginalName).HasMaxLength(260).IsRequired();
            entity.Property(x => x.StoredName).HasMaxLength(100).IsRequired();
            entity.Property(x => x.ContentType).HasMaxLength(160).IsRequired();
            entity.HasIndex(x => new { x.ChatBrainThreadId, x.CreatedAtUtc });
            entity.HasOne(x => x.Thread).WithMany(x => x.Attachments).HasForeignKey(x => x.ChatBrainThreadId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Message).WithMany(x => x.Attachments).HasForeignKey(x => x.ChatBrainMessageId).OnDelete(DeleteBehavior.NoAction);
        });
        builder.Entity<ChatBrainFeedback>(entity =>
        {
            entity.HasKey(x => x.ChatBrainFeedbackId);
            entity.Property(x => x.Comment).HasMaxLength(1000);
            entity.HasIndex(x => new { x.ChatBrainMessageId, x.UserId }).IsUnique();
            entity.HasOne(x => x.Message).WithMany(x => x.Feedback).HasForeignKey(x => x.ChatBrainMessageId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });
        builder.Entity<WorkspaceChatMessage>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatMessageId);
            entity.Property(x => x.Body).HasMaxLength(65536).IsRequired();
            entity.Property(x => x.MessageType).HasMaxLength(24).IsRequired();
            entity.Property(x => x.AttachmentUrl).HasMaxLength(1000);
            entity.Property(x => x.AttachmentName).HasMaxLength(260);
            entity.Property(x => x.AttachmentMimeType).HasMaxLength(160);
            entity.Property(x => x.ThumbnailUrl).HasMaxLength(1000);
            entity.Property(x => x.FileVersion).HasDefaultValue(1);
            entity.Property(x => x.CallType).HasMaxLength(20);
            entity.Property(x => x.CallStatus).HasMaxLength(24);
            entity.Property(x => x.ReplyPreview).HasMaxLength(5000);
            entity.Property(x => x.ReplySenderName).HasMaxLength(160);
            entity.Property(x => x.IsPinned).HasDefaultValue(false);
            entity.Property(x => x.IsSilent).HasDefaultValue(false);
            entity.Property(x => x.IsEndToEndEncrypted).HasDefaultValue(false);
            entity.Property(x => x.SentAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.Property(x => x.IsRead).HasDefaultValue(false);
            entity.HasIndex(x => new { x.TenantId, x.OrganizationGroupId, x.SentAtUtc });
            entity.HasIndex(x => new { x.TenantId, x.SenderUserId, x.ClientMessageId }).IsUnique().HasFilter("[ClientMessageId] IS NOT NULL");
            entity.HasIndex(x => new { x.OrganizationGroupId, x.FileThreadId, x.FileVersion });
            entity.HasIndex(x => new { x.OrganizationGroupId, x.ExpiresAtUtc });
            entity.Property(x => x.EncryptedPayload).HasMaxLength(1500000);
            entity.Property(x => x.EncryptionNonce).HasMaxLength(64);
            entity.Property(x => x.EncryptedAttachmentMetadata).HasMaxLength(8000);
            entity.Property(x => x.TombstoneReason).HasMaxLength(80);
            entity.HasIndex(x => new { x.DeliveredAtUtc, x.ScheduledForUtc });
            entity.HasOne(x => x.Tenant).WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Sender).WithMany().HasForeignKey(x => x.SenderUserId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Group).WithMany().HasForeignKey(x => x.OrganizationGroupId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<WorkspaceChatContactRequest>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatContactRequestId);
            entity.Property(x => x.Status).HasMaxLength(16).IsRequired();
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.PairUserIdLow, x.PairUserIdHigh }).IsUnique();
            entity.HasIndex(x => new { x.RecipientUserId, x.Status, x.CreatedAtUtc });
            entity.HasIndex(x => new { x.RequesterUserId, x.Status, x.CreatedAtUtc });
            entity.HasOne(x => x.Tenant).WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.RequesterUser).WithMany().HasForeignKey(x => x.RequesterUserId).OnDelete(DeleteBehavior.NoAction);
            entity.HasOne(x => x.RecipientUser).WithMany().HasForeignKey(x => x.RecipientUserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<WorkspaceChatDeviceEncryptionKey>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatDeviceEncryptionKeyId);
            entity.Property(x => x.PublicKeyJwk).HasMaxLength(2000).IsRequired();
            entity.Property(x => x.DeviceName).HasMaxLength(120).IsRequired();
            entity.HasIndex(x => new { x.TenantId, x.UserId, x.DeviceKeyId }).IsUnique();
            entity.HasOne(x => x.Tenant).WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<WorkspaceChatCloudBackup>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatCloudBackupId);
            entity.Property(x => x.EncryptedPayload).IsRequired();
            entity.Property(x => x.Salt).HasMaxLength(64).IsRequired();
            entity.Property(x => x.Iv).HasMaxLength(64).IsRequired();
            entity.Property(x => x.UpdatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.OrganizationGroupId, x.UserId }).IsUnique();
            entity.HasOne(x => x.Group).WithMany().HasForeignKey(x => x.OrganizationGroupId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<WorkspaceChatEncryptedEnvelope>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatEncryptedEnvelopeId);
            entity.Property(x => x.Ciphertext).HasMaxLength(12000).IsRequired();
            entity.Property(x => x.Iv).HasMaxLength(64).IsRequired();
            entity.Property(x => x.WrappedKey).HasMaxLength(1000).IsRequired();
            entity.Property(x => x.EphemeralPublicKeyJwk).HasMaxLength(2000).IsRequired();
            entity.HasIndex(x => new { x.WorkspaceChatMessageId, x.RecipientDeviceKeyId }).IsUnique();
            entity.HasOne(x => x.Message).WithMany(x => x.EncryptedEnvelopes).HasForeignKey(x => x.WorkspaceChatMessageId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.RecipientUser).WithMany().HasForeignKey(x => x.RecipientUserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<WorkspaceChatReaction>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatReactionId);
            entity.Property(x => x.Emoji).HasMaxLength(16).IsRequired();
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.WorkspaceChatMessageId, x.UserId, x.Emoji }).IsUnique();
            entity.HasOne(x => x.Message).WithMany(x => x.Reactions).HasForeignKey(x => x.WorkspaceChatMessageId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<WorkspaceChatReadReceipt>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatReadReceiptId);
            entity.Property(x => x.ReadAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.WorkspaceChatMessageId, x.UserId }).IsUnique();
            entity.HasOne(x => x.Message).WithMany(x => x.ReadReceipts).HasForeignKey(x => x.WorkspaceChatMessageId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<WorkspaceChatStar>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatStarId);
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.WorkspaceChatMessageId, x.UserId }).IsUnique();
            entity.HasOne(x => x.Message).WithMany(x => x.Stars).HasForeignKey(x => x.WorkspaceChatMessageId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<WorkspaceChatPreference>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatPreferenceId);
            entity.Property(x => x.NotificationLevel).HasMaxLength(20).IsRequired().HasDefaultValue("all");
            entity.Property(x => x.NotificationSound).HasMaxLength(32).IsRequired().HasDefaultValue("default");
            entity.Property(x => x.ShowNotificationPreview).HasDefaultValue(true);
            entity.Property(x => x.BusinessLabel).HasMaxLength(40);
            entity.Property(x => x.Theme).HasMaxLength(24);
            entity.Property(x => x.Wallpaper).HasMaxLength(500);
            entity.Property(x => x.MediaAutoDownload).HasMaxLength(20).HasDefaultValue("inherit");
            entity.Property(x => x.MediaVisible).HasDefaultValue(true);
            entity.HasIndex(x => new { x.OrganizationGroupId, x.UserId }).IsUnique();
            entity.HasOne(x => x.Tenant).WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Group).WithMany().HasForeignKey(x => x.OrganizationGroupId).OnDelete(DeleteBehavior.NoAction);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<WorkspaceChatBusinessProfile>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatBusinessProfileId);
            entity.Property(x => x.BusinessName).HasMaxLength(160).IsRequired();
            entity.Property(x => x.Category).HasMaxLength(80);
            entity.Property(x => x.Description).HasMaxLength(1000);
            entity.Property(x => x.Email).HasMaxLength(254);
            entity.Property(x => x.Website).HasMaxLength(1000);
            entity.Property(x => x.Address).HasMaxLength(500);
            entity.Property(x => x.GreetingMessage).HasMaxLength(1000);
            entity.Property(x => x.AwayMessage).HasMaxLength(1000);
            entity.Property(x => x.UpdatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => x.OrganizationGroupId).IsUnique();
            entity.HasOne(x => x.Group).WithMany().HasForeignKey(x => x.OrganizationGroupId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.UpdatedByUser).WithMany().HasForeignKey(x => x.UpdatedByUserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<WorkspaceChatBlock>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatBlockId);
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.UserId, x.BlockedUserId }).IsUnique();
        });

        builder.Entity<WorkspaceChatReport>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatReportId);
            entity.Property(x => x.Reason).HasMaxLength(500).IsRequired();
            entity.Property(x => x.Status).HasMaxLength(24).IsRequired();
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.TenantId, x.Status, x.CreatedAtUtc });
        });

        builder.Entity<WorkspaceChatPoll>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatPollId);
            entity.Property(x => x.Question).HasMaxLength(500).IsRequired();
            entity.HasIndex(x => x.WorkspaceChatMessageId).IsUnique();
            entity.HasOne(x => x.Message).WithOne(x => x.Poll).HasForeignKey<WorkspaceChatPoll>(x => x.WorkspaceChatMessageId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<WorkspaceChatUserSettings>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatUserSettingsId);
            entity.HasIndex(x => x.UserId).IsUnique();
            entity.Property(x => x.ProfileVisibility).HasMaxLength(20);
            entity.Property(x => x.GroupInviteEligibility).HasMaxLength(20);
            entity.Property(x => x.DirectNotificationLevel).HasMaxLength(20);
            entity.Property(x => x.GroupNotificationLevel).HasMaxLength(20);
            entity.Property(x => x.CallNotificationLevel).HasMaxLength(20);
            entity.Property(x => x.NotificationSound).HasMaxLength(32);
            entity.Property(x => x.Theme).HasMaxLength(20);
            entity.Property(x => x.Wallpaper).HasMaxLength(500);
            entity.Property(x => x.Density).HasMaxLength(20);
            entity.Property(x => x.FontSize).HasMaxLength(20);
            entity.Property(x => x.WifiAutoDownload).HasMaxLength(20);
            entity.Property(x => x.CellularAutoDownload).HasMaxLength(20);
            entity.Property(x => x.RoamingAutoDownload).HasMaxLength(20);
            entity.Property(x => x.UploadQuality).HasMaxLength(20);
            entity.Property(x => x.Language).HasMaxLength(20);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<WorkspaceChatMessageDeletion>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatMessageDeletionId);
            entity.HasIndex(x => new { x.WorkspaceChatMessageId, x.UserId }).IsUnique();
            entity.HasOne(x => x.Message).WithMany(x => x.Deletions).HasForeignKey(x => x.WorkspaceChatMessageId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });
        builder.Entity<WorkspaceChatSavedMessage>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatSavedMessageId);
            entity.HasIndex(x => new { x.WorkspaceChatMessageId, x.UserId }).IsUnique();
            entity.HasOne(x => x.Message).WithMany(x => x.Saves).HasForeignKey(x => x.WorkspaceChatMessageId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });
        builder.Entity<WorkspaceChatMessageEditVersion>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatMessageEditVersionId);
            entity.Property(x => x.EncryptedPayload).HasMaxLength(1500000);
            entity.Property(x => x.EncryptionNonce).HasMaxLength(64);
            entity.Property(x => x.LegacyBody).HasMaxLength(8000);
            entity.HasIndex(x => new { x.WorkspaceChatMessageId, x.EditedAtUtc });
            entity.HasOne(x => x.Message).WithMany(x => x.EditVersions).HasForeignKey(x => x.WorkspaceChatMessageId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<WorkspaceChatEncryptionEpoch>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatEncryptionEpochId);
            entity.Property(x => x.Reason).HasMaxLength(40);
            entity.HasIndex(x => new { x.OrganizationGroupId, x.EpochNumber }).IsUnique();
            entity.HasOne(x => x.Group).WithMany().HasForeignKey(x => x.OrganizationGroupId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<WorkspaceChatEncryptionEpochEnvelope>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatEncryptionEpochEnvelopeId);
            entity.Property(x => x.WrappedKey).HasMaxLength(1000);
            entity.Property(x => x.EphemeralPublicKeyJwk).HasMaxLength(2000);
            entity.HasIndex(x => new { x.WorkspaceChatEncryptionEpochId, x.RecipientDeviceKeyId }).IsUnique();
            entity.HasOne(x => x.Epoch).WithMany(x => x.Envelopes).HasForeignKey(x => x.WorkspaceChatEncryptionEpochId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<WorkspaceChatConversationInvite>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatConversationInviteId);
            entity.Property(x => x.TokenHash).HasMaxLength(64);
            entity.HasIndex(x => x.TokenHash).IsUnique();
            entity.HasIndex(x => new { x.OrganizationGroupId, x.ExpiresAtUtc });
            entity.HasOne(x => x.Group).WithMany().HasForeignKey(x => x.OrganizationGroupId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<WorkspaceChatPollOption>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatPollOptionId);
            entity.Property(x => x.Text).HasMaxLength(240).IsRequired();
            entity.HasIndex(x => new { x.WorkspaceChatPollId, x.SortOrder }).IsUnique();
            entity.HasOne(x => x.Poll).WithMany(x => x.Options).HasForeignKey(x => x.WorkspaceChatPollId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<WorkspaceChatPollVote>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatPollVoteId);
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.WorkspaceChatPollOptionId, x.UserId }).IsUnique();
            entity.HasOne(x => x.Option).WithMany(x => x.Votes).HasForeignKey(x => x.WorkspaceChatPollOptionId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<WorkspaceChatTask>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatTaskId);
            entity.Property(x => x.Title).HasMaxLength(240).IsRequired();
            entity.Property(x => x.Description).HasMaxLength(2000);
            entity.Property(x => x.Status).HasMaxLength(24).IsRequired();
            entity.HasIndex(x => x.WorkspaceChatMessageId).IsUnique();
            entity.HasOne(x => x.Message).WithOne(x => x.Task).HasForeignKey<WorkspaceChatTask>(x => x.WorkspaceChatMessageId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<WorkspaceChatCallSession>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatCallSessionId);
            entity.Property(x => x.CallType).HasMaxLength(20).IsRequired();
            entity.Property(x => x.MeetingMode).HasMaxLength(20).IsRequired().HasDefaultValue("meeting");
            entity.Property(x => x.Status).HasMaxLength(24).IsRequired();
            entity.Property(x => x.PasswordHash).HasMaxLength(128);
            entity.Property(x => x.BreakoutRoomsJson).HasMaxLength(2000);
            entity.Property(x => x.DialInPhoneNumber).HasMaxLength(40);
            entity.Property(x => x.DialInAccessCode).HasMaxLength(40);
            entity.Property(x => x.TelephonyConferenceId).HasMaxLength(160);
            entity.Property(x => x.LiveStreamPlatform).HasMaxLength(24);
            entity.Property(x => x.LiveStreamStatus).HasMaxLength(24);
            entity.Property(x => x.LiveStreamPlaybackUrl).HasMaxLength(1000);
            entity.Property(x => x.LiveStreamProviderId).HasMaxLength(160);
            entity.HasIndex(x => new { x.Status, x.ScheduledEndAtUtc });
            entity.HasIndex(x => new { x.OrganizationGroupId, x.StartedAtUtc });
        });
        builder.Entity<WorkspaceChatCallParticipant>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatCallParticipantId);
            entity.Property(x => x.ConnectionId).HasMaxLength(160).IsRequired();
            entity.Property(x => x.AdmissionStatus).HasMaxLength(24).IsRequired();
            entity.Property(x => x.RoomName).HasMaxLength(80).IsRequired().HasDefaultValue("main");
            entity.HasIndex(x => new { x.WorkspaceChatCallSessionId, x.ConnectionId }).IsUnique();
            entity.HasOne(x => x.Session).WithMany(x => x.Participants).HasForeignKey(x => x.WorkspaceChatCallSessionId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });
        builder.Entity<WorkspaceChatAutomation>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatAutomationId);
            entity.Property(x => x.Name).HasMaxLength(120).IsRequired();
            entity.Property(x => x.SecretHash).HasMaxLength(64).IsRequired();
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.OrganizationGroupId, x.Name }).IsUnique();
            entity.HasOne(x => x.Group).WithMany().HasForeignKey(x => x.OrganizationGroupId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.CreatedByUser).WithMany().HasForeignKey(x => x.CreatedByUserId).OnDelete(DeleteBehavior.NoAction);
        });
        builder.Entity<WorkspaceChatAuditEvent>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatAuditEventId);
            entity.Property(x => x.Action).HasMaxLength(80).IsRequired();
            entity.Property(x => x.Details).HasMaxLength(1000);
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.TenantId, x.OrganizationGroupId, x.CreatedAtUtc });
        });
        builder.Entity<WorkspaceChatWikiPage>(entity =>
        {
            entity.HasKey(x => x.WorkspaceChatWikiPageId);
            entity.Property(x => x.Title).HasMaxLength(160).IsRequired();
            entity.Property(x => x.Body).HasMaxLength(50000).IsRequired();
            entity.Property(x => x.Version).HasDefaultValue(1);
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.Property(x => x.UpdatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.OrganizationGroupId, x.Title }).IsUnique();
            entity.HasOne(x => x.Group).WithMany().HasForeignKey(x => x.OrganizationGroupId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.UpdatedByUser).WithMany().HasForeignKey(x => x.UpdatedByUserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<OrganizationGroupCall>(entity =>
        {
            entity.HasKey(x => x.OrganizationGroupCallId);
            entity.Property(x => x.CallType).HasMaxLength(20).IsRequired();
            entity.Property(x => x.Status).HasMaxLength(24).IsRequired();
            entity.Property(x => x.EndReason).HasMaxLength(80);
            entity.HasIndex(x => new { x.OrganizationGroupId, x.StartedAtUtc });
            entity.HasIndex(x => new { x.CallerUserId, x.ReceiverUserId, x.Status });
        });

        builder.Entity<TenantType>(entity =>
        {
            entity.HasKey(x => x.TenantTypeId);
            entity.Property(x => x.Code).HasMaxLength(40).IsRequired();
            entity.Property(x => x.Name).HasMaxLength(120).IsRequired();
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.HasIndex(x => x.Code).IsUnique();
            entity.HasData(
                new TenantType { TenantTypeId = 1, Code = "ADMIN", Name = "Admin", IsActive = true },
                new TenantType { TenantTypeId = 2, Code = "USER", Name = "User", IsActive = true },
                new TenantType { TenantTypeId = 3, Code = "BUSINESS", Name = "Business", IsActive = true }
            );
        });

        builder.Entity<API.Models.TimeZone>(entity =>
        {
            entity.HasKey(x => x.TimeZoneId);
            entity.Property(x => x.Name).HasMaxLength(120).IsRequired();
            entity.Property(x => x.UtcOffset).HasMaxLength(10);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.HasData(
                new API.Models.TimeZone { TimeZoneId = 1, Name = "IST", UtcOffset = "+05:30", IsActive = true },
                new API.Models.TimeZone { TimeZoneId = 2, Name = "UTC", UtcOffset = "+00:00", IsActive = true },
                new API.Models.TimeZone { TimeZoneId = 3, Name = "PST", UtcOffset = "-08:00", IsActive = true }
            );
        });

        builder.Entity<Tenant>(entity =>
        {
            entity.HasKey(t => t.TenantId);
            entity.Property(t => t.TenantTypeId).HasDefaultValue(1);
            entity.Property(t => t.TenantGuid).HasDefaultValueSql("NEWID()");
            entity.Property(t => t.Organization).HasMaxLength(200);
            entity.Property(t => t.ContactName).HasMaxLength(160).IsRequired();
            entity.Property(t => t.Phone).HasMaxLength(30);
            entity.Property(t => t.Email).HasMaxLength(200).IsRequired();
            entity.Property(t => t.CountryId).HasDefaultValue(1);
            entity.Property(t => t.Dbserver).HasMaxLength(200).HasDefaultValue("localhost").IsRequired();
            entity.Property(t => t.Dbname).HasMaxLength(200).HasDefaultValue("ECOM").IsRequired();
            entity.Property(t => t.Dbusername).HasMaxLength(100).HasDefaultValue("sa").IsRequired();
            entity.Property(t => t.Dbpassword).HasMaxLength(200).HasDefaultValue("change-me").IsRequired();
            entity.Property(t => t.IsActive).HasDefaultValue(true);

            // Legacy columns retained for backward compatibility.
            entity.Property(t => t.Name).HasMaxLength(160).IsRequired();
            entity.Property(t => t.Slug).HasMaxLength(80).IsRequired();
            entity.Property(t => t.CreatedAtUtc).IsRequired();
            entity.HasIndex(t => t.Slug).IsUnique();

            entity.HasOne(t => t.Country)
                .WithMany()
                .HasForeignKey(t => t.CountryId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(t => t.TenantType)
                .WithMany(tt => tt.Tenants)
                .HasForeignKey(t => t.TenantTypeId)
                .OnDelete(DeleteBehavior.Restrict);

            // Keep model seeds deterministic; runtime-generated password hashes create a new migration on every build.
            entity.HasData(new Tenant
            {
                TenantId = 1,
                TenantTypeId = 1,
                TenantGuid = new Guid("11111111-1111-1111-1111-111111111111"),
                Organization = "PristaTech",
                ContactName = "Prista Tech Admin",
                Phone = null,
                Email = "admin@pristatech.com",
                CountryId = 1,
                Dbserver = "localhost",
                Dbname = "ECOM",
                Dbusername = "sa",
                Dbpassword = "AQAAAAIAAYagAAAAEP/z+qsMG+fGcsoFDW6ewC0GpGTsnP/9nSp7YASWXXGvvz3IBwT61ToePge5fT89Lw==",
                IsActive = true,
                Name = "PristaTech",
                Slug = "pristatech",
                CreatedAtUtc = DateTime.UnixEpoch
            });
        });

        builder.Entity<UserApplication>(entity =>
        {
            entity.HasKey(x => x.UserApplicationId);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.Property(x => x.InstalledAtUtc).IsRequired();
            entity.HasIndex(x => new { x.TenantId, x.UserId, x.ProductId }).IsUnique();
            entity.HasOne(x => x.Tenant)
                .WithMany()
                .HasForeignKey(x => x.TenantId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Product)
                .WithMany(p => p.UserApplications)
                .HasForeignKey(x => x.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.Subscription)
                .WithMany(s => s.UserApplications)
                .HasForeignKey(x => x.SubscriptionId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<ProductPlan>(entity =>
        {
            entity.HasKey(x => x.ProductPlanId);
            entity.ToView("ProductPlans");
            entity.Property(x => x.PlanType).HasMaxLength(20).IsRequired();
            entity.Property(x => x.NoOfLicensesAssigned).HasDefaultValue(1);
            entity.Property(x => x.Price).HasColumnType("decimal(18,2)");
            entity.Property(x => x.OfferPrice).HasColumnType("decimal(18,2)");
            entity.Property(x => x.GroupPlanPrice).HasColumnType("decimal(18,2)");
            entity.Property(x => x.PlanPoints).HasConversion(StringArrayConverter, StringArrayComparer);
            entity.Property(x => x.PlanPoints).HasColumnType("nvarchar(max)");
            entity.HasOne(x => x.Product)
                .WithMany(p => p.ProductPlans)
                .HasForeignKey(x => x.ProductId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ProductIndividualPlan>(entity =>
        {
            entity.HasKey(x => x.ProductIndividualPlanId);
            entity.Property(x => x.Price).HasColumnType("decimal(18,2)");
            entity.Property(x => x.OfferPrice).HasColumnType("decimal(18,2)");
            entity.Property(x => x.NoOfLicensesAssigned).HasDefaultValue(1);
            entity.Property(x => x.PlanPoints).HasConversion(StringArrayConverter, StringArrayComparer).HasColumnType("nvarchar(max)");
            entity.HasIndex(x => new { x.ProductId, x.DurationInMonths }).IsUnique();
            entity.HasOne(x => x.Product).WithMany(p => p.ProductIndividualPlans).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ProductGroupPlan>(entity =>
        {
            entity.HasKey(x => x.ProductGroupPlanId);
            entity.Property(x => x.Price).HasColumnType("decimal(18,2)");
            entity.Property(x => x.OfferPrice).HasColumnType("decimal(18,2)");
            entity.Property(x => x.PlanPoints).HasConversion(StringArrayConverter, StringArrayComparer).HasColumnType("nvarchar(max)");
            entity.HasIndex(x => new { x.ProductId, x.DurationInMonths }).IsUnique();
            entity.HasOne(x => x.Product).WithMany(p => p.ProductGroupPlans).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Subscription>(entity =>
        {
            entity.HasKey(x => x.SubscriptionId);
            entity.Property(x => x.PlanType).HasMaxLength(30);
            entity.Property(x => x.LicenseBundleName).HasMaxLength(160);
            entity.Property(x => x.RazorPayPaymentId).HasMaxLength(200).IsRequired();
            entity.Property(x => x.CancelAtPeriodEnd).HasDefaultValue(false);
            entity.HasIndex(x => x.TenantId);
            entity.HasIndex(x => x.ProductId);
            entity.HasIndex(x => x.CreatedBy);
            entity.HasIndex(x => x.PaymentId);

            entity.HasOne(x => x.Tenant)
                .WithMany(t => t.Subscriptions)
                .HasForeignKey(x => x.TenantId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Product)
                .WithMany(p => p.Subscriptions)
                .HasForeignKey(x => x.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.ProductPlan)
                .WithMany(p => p.Subscriptions)
                .HasForeignKey(x => x.ProductPlanId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.CreatedByNavigation)
                .WithMany(u => u.Subscriptions)
                .HasForeignKey(x => x.CreatedBy)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<TenantAddress>(entity =>
        {
            entity.HasKey(x => x.AddressId);
            entity.Property(x => x.FullName).HasMaxLength(160).IsRequired();
            entity.Property(x => x.Line1).HasMaxLength(300).IsRequired();
            entity.Property(x => x.Line2).HasMaxLength(300);
            entity.Property(x => x.Landmark).HasMaxLength(160);
            entity.Property(x => x.Email).HasMaxLength(200).IsRequired();
            entity.Property(x => x.Phone).HasMaxLength(30).IsRequired();
            entity.Property(x => x.Town).HasMaxLength(120).IsRequired();
            entity.Property(x => x.Pincode).HasMaxLength(20).IsRequired();
            entity.HasIndex(x => x.TenantId);
            entity.HasOne(x => x.Tenant)
                .WithMany(t => t.TenantAddresses)
                .HasForeignKey(x => x.TenantId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Country)
                .WithMany()
                .HasForeignKey(x => x.CountryId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.State)
                .WithMany()
                .HasForeignKey(x => x.StateId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<TenantUser>(entity =>
        {
            entity.HasKey(x => x.UserId);
            entity.Property(x => x.FirstName).HasMaxLength(120).IsRequired();
            entity.Property(x => x.LastName).HasMaxLength(120);
            entity.Property(x => x.DisplayName).HasMaxLength(180).IsRequired();
            entity.Property(x => x.UserName).HasMaxLength(120).IsRequired();
            entity.Property(x => x.AlternateEmailId).HasMaxLength(256);
            entity.Property(x => x.Password).HasMaxLength(500);
            entity.Property(x => x.Phone).HasMaxLength(30);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.Property(x => x.IsBlocked).HasDefaultValue(false);
            entity.Property(x => x.BlockReason).HasMaxLength(300);
            entity.Property(x => x.DeleteReason).HasMaxLength(120);
            entity.Property(x => x.DeleteConfirm).HasDefaultValue(false);
            entity.Property(x => x.DeactivationReason).HasMaxLength(120);
            entity.Property(x => x.IsEmailVerified).HasDefaultValue(false);
            entity.Property(x => x.TwoFactorEnabled).HasDefaultValue(false).IsConcurrencyToken();
            entity.Property(x => x.TwoFactorMethod).HasMaxLength(32);
            entity.Property(x => x.TwoFactorSecret).HasMaxLength(512).IsConcurrencyToken();
            entity.Property(x => x.DeletedAtUtc).IsConcurrencyToken();
            entity.Property(x => x.CreatedOn).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.TenantId, x.UserName }).IsUnique();
            entity.HasIndex(x => x.EmployeeId);
            entity.ToTable(t => t.HasCheckConstraint(
                "CK_TenantUsers_UserName_AlternateEmailId_Different",
                Database.IsNpgsql()
                    ? "\"AlternateEmailId\" IS NULL OR LOWER(\"UserName\") <> LOWER(\"AlternateEmailId\")"
                    : "[AlternateEmailId] IS NULL OR LOWER([UserName]) <> LOWER([AlternateEmailId])"));

            entity.HasOne(x => x.Tenant)
                .WithMany(t => t.TenantUsers)
                .HasForeignKey(x => x.TenantId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Country)
                .WithMany()
                .HasForeignKey(x => x.CountryId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.TimeZone)
                .WithMany(tz => tz.TenantUsers)
                .HasForeignKey(x => x.TimeZoneId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Employee)
                .WithMany(e => e.TenantUsers)
                .HasForeignKey(x => x.EmployeeId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasData(
                new TenantUser
                {
                    UserId = 1,
                    TenantId = 1,
                    FirstName = "Prista",
                    LastName = "Admin",
                    DisplayName = "Prista Admin",
                    UserName = "reserved-1@example.invalid",
                    Password = null,
                    Phone = null,
                    CountryId = null,
                    TimeZoneId = null,
                    IsAdmin = false,
                    IsActive = false,
                    IsBlocked = false,
                    IsEmailVerified = true,
                    CreatedOn = DateTime.UnixEpoch
                },
                new TenantUser
                {
                    UserId = 2,
                    TenantId = 1,
                    FirstName = "Prista",
                    LastName = "Admin Two",
                    DisplayName = "Prista Admin Two",
                    UserName = "reserved-2@example.invalid",
                    Password = null,
                    Phone = null,
                    CountryId = null,
                    TimeZoneId = null,
                    IsAdmin = false,
                    IsActive = false,
                    IsBlocked = false,
                    IsEmailVerified = true,
                    CreatedOn = DateTime.UnixEpoch
                },
                new TenantUser
                {
                    UserId = 3,
                    TenantId = 1,
                    FirstName = "Prista",
                    LastName = "Admin Three",
                    DisplayName = "Prista Admin Three",
                    UserName = "reserved-3@example.invalid",
                    Password = null,
                    Phone = null,
                    CountryId = null,
                    TimeZoneId = null,
                    IsAdmin = false,
                    IsActive = false,
                    IsBlocked = false,
                    IsEmailVerified = true,
                    CreatedOn = DateTime.UnixEpoch
                });
        });

        builder.Entity<Department>(entity =>
        {
            entity.HasKey(x => x.DepartmentId);
            entity.Property(x => x.Name).HasMaxLength(200).IsRequired();
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.HasIndex(x => x.Name).IsUnique();
        });

        builder.Entity<OrganizationGroup>(entity =>
        {
            entity.HasKey(x => x.OrganizationGroupId);
            entity.Property(x => x.Name).HasMaxLength(200).IsRequired();
            entity.Property(x => x.About).HasMaxLength(1000);
            entity.Property(x => x.Privacy).HasMaxLength(20).HasDefaultValue("closed").IsRequired();
            entity.Property(x => x.Color).HasMaxLength(20);
            entity.Property(x => x.Photo).HasColumnType("varbinary(max)");
            entity.Property(x => x.RequireAdminApproval).HasDefaultValue(true);
            entity.Property(x => x.MuteByDefault).HasDefaultValue(false);
            entity.Property(x => x.MessagePermission).HasMaxLength(20).HasDefaultValue("all-members").IsRequired();
            entity.Property(x => x.SendMessagesPermission).HasMaxLength(24).HasDefaultValue("all-members");
            entity.Property(x => x.SendMediaPermission).HasMaxLength(24).HasDefaultValue("all-members");
            entity.Property(x => x.EditInfoPermission).HasMaxLength(24).HasDefaultValue("admins-only");
            entity.Property(x => x.AddMembersPermission).HasMaxLength(24).HasDefaultValue("admins-only");
            entity.Property(x => x.PinMessagesPermission).HasMaxLength(24).HasDefaultValue("admins-only");
            entity.Property(x => x.CreatePollsPermission).HasMaxLength(24).HasDefaultValue("all-members");
            entity.Property(x => x.MentionEveryonePermission).HasMaxLength(24).HasDefaultValue("admins-only");
            entity.Property(x => x.RemoveMessagesPermission).HasMaxLength(24).HasDefaultValue("admins-only");
            entity.Property(x => x.RequireEndToEndEncryption).HasDefaultValue(false);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.Property(x => x.CreatedOn).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.TenantId, x.Name }).IsUnique();
            entity.HasOne(x => x.Tenant)
                .WithMany(t => t.OrganizationGroups)
                .HasForeignKey(x => x.TenantId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.CreatedByUser)
                .WithMany(u => u.CreatedOrganizationGroups)
                .HasForeignKey(x => x.CreatedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<OrganizationGroupMember>(entity =>
        {
            entity.HasKey(x => x.OrganizationGroupMemberId);
            // Group membership is keyed only by TenantUserId. Prevent EF conventions
            // from recreating the removed legacy Employee/EmployeeEmpId relationship.
            entity.Ignore("Employee");
            entity.Ignore("EmployeeEmpId");
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.Property(x => x.AddedOn).HasDefaultValueSql("GETUTCDATE()");
            entity.Property(x => x.ChatHistoryVisibleFromUtc);
            entity.Property(x => x.Role).HasMaxLength(20).HasDefaultValue("member");
            entity.HasIndex(x => new { x.OrganizationGroupId, x.TenantUserId }).IsUnique();
            entity.HasOne(x => x.OrganizationGroup)
                .WithMany(g => g.Members)
                .HasForeignKey(x => x.OrganizationGroupId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.TenantUser)
                .WithMany(u => u.OrganizationGroupMembers)
                .HasForeignKey(x => x.TenantUserId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.AddedByUser)
                .WithMany(u => u.AddedOrganizationGroupMembers)
                .HasForeignKey(x => x.AddedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        builder.Entity<Designation>(entity =>
        {
            entity.HasKey(x => x.DesignationId);
            entity.Property(x => x.Name).HasMaxLength(200).IsRequired();
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.HasIndex(x => x.Name).IsUnique();
        });

        builder.Entity<Location>(entity =>
        {
            entity.HasKey(x => x.LocationId);
            entity.Property(x => x.Name).HasMaxLength(200).IsRequired();
            entity.Property(x => x.Phone).HasMaxLength(30);
            entity.Property(x => x.Email).HasMaxLength(200);
            entity.Property(x => x.AddressLine1).HasMaxLength(300).IsRequired();
            entity.Property(x => x.AddressLine2).HasMaxLength(300);
            entity.Property(x => x.City).HasMaxLength(120);
            entity.Property(x => x.ZipCode).HasMaxLength(20);
            entity.Property(x => x.Fax).HasMaxLength(30);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.HasIndex(x => x.Name).IsUnique();

            entity.HasOne(x => x.Country)
                .WithMany()
                .HasForeignKey(x => x.CountryId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.State)
                .WithMany()
                .HasForeignKey(x => x.StateId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<User>(entity =>
        {
            entity.HasKey(x => x.UserId);
            entity.Property(x => x.FirstName).HasMaxLength(120).IsRequired();
            entity.Property(x => x.LastName).HasMaxLength(120);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.Property(x => x.CreatedOn).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => x.TenantUserId).IsUnique();
            entity.HasData(
                new User
                {
                    UserId = 1,
                    TenantUserId = 1,
                    FirstName = "Prista",
                    LastName = "Admin",
                    IsActive = true,
                    CreatedBy = 1,
                    CreatedOn = DateTime.UnixEpoch
                },
                new User
                {
                    UserId = 2,
                    TenantUserId = 2,
                    FirstName = "Prista",
                    LastName = "Admin Two",
                    IsActive = true,
                    CreatedBy = 1,
                    CreatedOn = DateTime.UnixEpoch
                },
                new User
                {
                    UserId = 3,
                    TenantUserId = 3,
                    FirstName = "Prista",
                    LastName = "Admin Three",
                    IsActive = true,
                    CreatedBy = 1,
                    CreatedOn = DateTime.UnixEpoch
                });
        });

        builder.Entity<Device>(entity =>
        {
            entity.HasKey(x => x.DeviceId);
            entity.Property(x => x.Name).HasMaxLength(200).IsRequired();
            entity.Property(x => x.Uid).HasDefaultValueSql("NEWID()");
            entity.Property(x => x.Description).HasMaxLength(1000);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.Property(x => x.CreatedOn).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => x.Uid).IsUnique();

            entity.HasOne(x => x.CreatedByNavigation)
                .WithMany(u => u.Devices)
                .HasForeignKey(x => x.CreatedBy)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Variable>(entity =>
        {
            entity.HasKey(x => x.VariableId);
            entity.Property(x => x.Name).HasMaxLength(200).IsRequired();
            entity.Property(x => x.Description).HasMaxLength(1000);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.Property(x => x.CreatedOn).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.DeviceId, x.Name }).IsUnique();

            entity.HasOne(x => x.Device)
                .WithMany(d => d.Variables)
                .HasForeignKey(x => x.DeviceId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.CreatedByNavigation)
                .WithMany(u => u.Variables)
                .HasForeignKey(x => x.CreatedBy)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Employee>(entity =>
        {
            entity.HasKey(x => x.EmpId);
            entity.Property(x => x.EmpCode).HasMaxLength(50).IsRequired();
            entity.Property(x => x.FirstName).HasMaxLength(120).IsRequired();
            entity.Property(x => x.LastName).HasMaxLength(120);
            entity.Property(x => x.Gender).HasMaxLength(20).IsRequired();
            entity.Property(x => x.PrimaryEmail).HasMaxLength(200).IsRequired();
            entity.Property(x => x.Password).HasMaxLength(200).IsRequired();
            entity.Property(x => x.ConfirmPassword).HasMaxLength(200).IsRequired();
            entity.Property(x => x.AlterEmail).HasMaxLength(200);
            entity.Property(x => x.PrimaryPhone).HasMaxLength(30);
            entity.Property(x => x.AlterPhone).HasMaxLength(30);
            entity.Property(x => x.AddressLine1).HasMaxLength(300).IsRequired();
            entity.Property(x => x.AddressLine2).HasMaxLength(300);
            entity.Property(x => x.District).HasMaxLength(120);
            entity.Property(x => x.ZipCode).HasMaxLength(20);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.Property(x => x.IsAppUser).HasDefaultValue(false);
            entity.Property(x => x.CreatedOn).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => x.EmpCode).IsUnique();
            entity.HasIndex(x => x.PrimaryEmail).IsUnique();

            entity.HasOne(x => x.Department)
                .WithMany(d => d.Employees)
                .HasForeignKey(x => x.DepartmentId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Designation)
                .WithMany(d => d.Employees)
                .HasForeignKey(x => x.DesignationId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Location)
                .WithMany(l => l.Employees)
                .HasForeignKey(x => x.LocationId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Country)
                .WithMany()
                .HasForeignKey(x => x.CountryId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.State)
                .WithMany()
                .HasForeignKey(x => x.StateId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.TimeZone)
                .WithMany(tz => tz.Employees)
                .HasForeignKey(x => x.TimeZoneId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.CreatedByNavigation)
                .WithMany(u => u.EmployeeCreatedByNavigations)
                .HasForeignKey(x => x.CreatedBy)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.ModifiedByNavigation)
                .WithMany(u => u.EmployeeModifiedByNavigations)
                .HasForeignKey(x => x.ModifiedBy)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<AssignLicense>(entity =>
        {
            entity.HasKey(x => x.AssignLicenseId);
            entity.Property(x => x.IsActive).HasDefaultValue(true);
            entity.Property(x => x.AssignedOn).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.TenantUserId, x.SubscriptionId }).IsUnique();
            entity.HasIndex(x => x.GroupId);

            entity.HasOne(x => x.TenantUser)
                .WithMany(e => e.AssignLicenses)
                .HasForeignKey(x => x.TenantUserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Subscription)
                .WithMany(s => s.AssignLicenses)
                .HasForeignKey(x => x.SubscriptionId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<LoginActivity>(entity =>
        {
            entity.HasKey(x => x.LoginActivityId);
            entity.Property(x => x.LoginAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.Property(x => x.LoginMethod).HasMaxLength(40).HasDefaultValue("Password").IsRequired();
            entity.Property(x => x.IpAddress).HasMaxLength(64);
            entity.Property(x => x.UserAgent).HasMaxLength(500);
            entity.Property(x => x.DeviceName).HasMaxLength(160);
            entity.Property(x => x.Latitude).HasPrecision(9, 6);
            entity.Property(x => x.Longitude).HasPrecision(9, 6);
            entity.Property(x => x.LocationAccuracyMeters).HasPrecision(9, 2);
            entity.Property(x => x.TimeZone).HasMaxLength(100);
            entity.Property(x => x.IsRevoked).HasDefaultValue(false);
            entity.HasIndex(x => new { x.UserId, x.IsRevoked, x.LoginAtUtc });
            entity.HasIndex(x => x.UserId);
            entity.HasOne(x => x.User)
                .WithMany(u => u.LoginActivities)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<UserLoginHistory>(entity =>
        {
            entity.HasKey(x => x.UserLoginHistoryId);
            entity.Property(x => x.LoginIdentifier).HasMaxLength(256);
            entity.Property(x => x.LoginStatus).HasMaxLength(20).IsRequired();
            entity.Property(x => x.FailureReasonCode).HasMaxLength(50);
            entity.Property(x => x.LoginMethod).HasMaxLength(40).IsRequired();
            entity.Property(x => x.IpAddress).HasMaxLength(45);
            entity.Property(x => x.UserAgent).HasMaxLength(1000);
            entity.Property(x => x.DeviceType).HasMaxLength(30);
            entity.Property(x => x.BrowserName).HasMaxLength(100);
            entity.Property(x => x.OperatingSystem).HasMaxLength(100);
            entity.Property(x => x.RequestId).HasMaxLength(100);
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.HasIndex(x => new { x.UserId, x.CreatedAtUtc });
            entity.HasIndex(x => new { x.TenantId, x.CreatedAtUtc });
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<SecurityAuditLog>(entity =>
        {
            entity.HasKey(x => x.SecurityAuditLogId);
            entity.Property(x => x.EventType).HasMaxLength(80).IsRequired();
            entity.Property(x => x.Severity).HasMaxLength(20).IsRequired();
            entity.Property(x => x.ActionResult).HasMaxLength(20).IsRequired();
            entity.Property(x => x.FailureReasonCode).HasMaxLength(50);
            entity.Property(x => x.ResourceType).HasMaxLength(80);
            entity.Property(x => x.ResourceId).HasMaxLength(160);
            entity.Property(x => x.IpAddress).HasMaxLength(45);
            entity.Property(x => x.UserAgent).HasMaxLength(1000);
            entity.Property(x => x.RequestId).HasMaxLength(100);
            entity.Property(x => x.OccurredAtUtc).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.HasIndex(x => new { x.UserId, x.OccurredAtUtc });
            entity.HasIndex(x => new { x.TenantId, x.OccurredAtUtc });
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<UserRefreshToken>(entity =>
        {
            entity.HasKey(x => x.UserRefreshTokenId);
            entity.Property(x => x.UsedAtUtc).IsConcurrencyToken();
            entity.Property(x => x.RevokedAtUtc).IsConcurrencyToken();
            entity.Property(x => x.TokenHash).HasMaxLength(32).IsRequired();
            entity.Property(x => x.RevokedReason).HasMaxLength(80);
            entity.HasIndex(x => x.TokenHash).IsUnique();
            entity.HasIndex(x => new { x.UserId, x.ExpiresAtUtc });
            entity.HasIndex(x => new { x.FamilyId, x.RevokedAtUtc });
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.NoAction);
            entity.HasOne(x => x.Session).WithMany().HasForeignKey(x => x.SessionId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<WorkspacePushDevice>(entity =>
        {
            entity.HasKey(x => x.WorkspacePushDeviceId);
            entity.Property(x => x.Platform).HasMaxLength(12).IsRequired();
            entity.Property(x => x.TokenHash).HasMaxLength(64).IsRequired();
            entity.Property(x => x.ProtectedToken).HasMaxLength(6000).IsRequired();
            entity.Property(x => x.DeviceName).HasMaxLength(160);
            entity.HasIndex(x => new { x.UserId, x.TokenHash }).IsUnique();
            entity.HasIndex(x => new { x.UserId, x.IsActive });
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Session).WithMany().HasForeignKey(x => x.SessionId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<AuthQrLoginChallenge>(entity =>
        {
            entity.HasKey(x => x.AuthQrLoginChallengeId);
            entity.Property(x => x.SecretHash).HasMaxLength(32).IsRequired();
            entity.Property(x => x.RequesterIpAddress).HasMaxLength(64);
            entity.Property(x => x.RequesterUserAgent).HasMaxLength(500);
            entity.Property(x => x.RowVersion).IsRowVersion();
            entity.HasIndex(x => x.ExpiresAtUtc);
            entity.HasOne(x => x.ApprovedByUser).WithMany().HasForeignKey(x => x.ApprovedByUserId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<PasswordReset>(entity =>
        {
            entity.HasKey(x => x.PasswordResetId);
            entity.Property(x => x.IsUsed).IsConcurrencyToken();
            entity.Property(x => x.Token).HasMaxLength(500).IsRequired();
            entity.Property(x => x.ExpiresAtUtc).IsRequired();
            entity.Property(x => x.IsUsed).HasDefaultValue(false);
            entity.HasIndex(x => x.UserId);
            entity.HasOne(x => x.User)
                .WithMany(u => u.PasswordResets)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<UserInvite>(entity =>
        {
            entity.HasKey(x => x.UserInviteId);
            entity.Property(x => x.Email).HasMaxLength(200).IsRequired();
            entity.Property(x => x.InviteCode).HasMaxLength(120);
            entity.Property(x => x.CreatedOn).HasDefaultValueSql("GETUTCDATE()");
            entity.Property(x => x.IsAccepted).HasDefaultValue(false);
            entity.HasIndex(x => x.UserId);
            entity.HasOne(x => x.User)
                .WithMany(u => u.UserInvites)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<UserTwoFactorCode>(entity =>
        {
            entity.HasKey(x => x.UserTwoFactorCodeId);
            entity.Property(x => x.IsUsed).IsConcurrencyToken();
            entity.Property(x => x.Code).IsConcurrencyToken();
            entity.Property(x => x.ChallengeToken).HasMaxLength(120).IsRequired();
            entity.Property(x => x.Method).HasMaxLength(32).IsRequired();
            entity.Property(x => x.Code).HasMaxLength(12);
            entity.Property(x => x.ExpiresAtUtc).IsRequired();
            entity.Property(x => x.IsUsed).HasDefaultValue(false);
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => x.ChallengeToken).IsUnique();
            entity.HasIndex(x => new { x.UserId, x.Method, x.IsUsed });
            entity.HasOne(x => x.User)
                .WithMany(u => u.TwoFactorCodes)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<UserNotification>(entity =>
        {
            entity.HasKey(x => x.UserNotificationId);
            entity.Property(x => x.Title).HasMaxLength(160).IsRequired();
            entity.Property(x => x.Message).HasMaxLength(500).IsRequired();
            entity.Property(x => x.Category).HasMaxLength(40).HasDefaultValue("License").IsRequired();
            entity.Property(x => x.ActionLabel).HasMaxLength(80);
            entity.Property(x => x.ActionUrl).HasMaxLength(300);
            entity.Property(x => x.IsRead).HasDefaultValue(false);
            entity.Property(x => x.CreatedAtUtc).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.UserId, x.IsRead, x.CreatedAtUtc });
            entity.HasOne(x => x.User)
                .WithMany(u => u.Notifications)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<UserAddress>(entity =>
        {
            entity.Property(a => a.AddressLine).HasMaxLength(300).IsRequired();
            entity.Property(a => a.Area).HasMaxLength(120).IsRequired();
            entity.Property(a => a.Landmark).HasMaxLength(160).IsRequired();
            entity.Property(a => a.CountryName).HasMaxLength(120).IsRequired();
            entity.Property(a => a.StateName).HasMaxLength(120).IsRequired();
            entity.Property(a => a.Pincode).HasMaxLength(20).IsRequired();
            entity.HasIndex(a => a.UserId);
            entity.HasIndex(a => new { a.UserId, a.IsDefault });

            entity.HasOne(a => a.User)
                .WithMany()
                .HasForeignKey(a => a.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(a => a.Country)
                .WithMany()
                .HasForeignKey(a => a.CountryId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(a => a.State)
                .WithMany()
                .HasForeignKey(a => a.StateId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<AddressCountry>(entity =>
        {
            entity.Property(c => c.Name).HasMaxLength(120).IsRequired();
            entity.HasIndex(c => c.Name).IsUnique();
            entity.HasData(
                new AddressCountry { Id = 1, Name = "India", IsActive = true }
            );
        });

        builder.Entity<AddressState>(entity =>
        {
            entity.Property(s => s.Name).HasMaxLength(120).IsRequired();
            entity.HasIndex(s => new { s.CountryId, s.Name }).IsUnique();
            entity.HasOne(s => s.Country)
                .WithMany()
                .HasForeignKey(s => s.CountryId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ProductCategory>(entity =>
        {
            entity.HasKey(c => c.ProductCategoryId);
            entity.Property(c => c.Title).HasMaxLength(120).IsRequired();
            entity.Property(c => c.Type).HasMaxLength(20).HasDefaultValue("Product").IsRequired();
            entity.Property(c => c.SubcategoryId);
            entity.Property(c => c.Image).HasColumnType("varbinary(max)");
            entity.Property(c => c.WhatWeOffer).HasMaxLength(4000);
            entity.Property(c => c.WatchVideoLinks).HasConversion(NullableStringArrayConverter, NullableStringArrayComparer);
            entity.Property(c => c.DownloadFiles).HasConversion(NullableStringArrayConverter, NullableStringArrayComparer);
            entity.Property(c => c.SoftwareFiles).HasConversion(NullableStringArrayConverter, NullableStringArrayComparer);
            entity.Property(c => c.Tools).HasConversion(NullableStringArrayConverter, NullableStringArrayComparer);
            entity.Property(c => c.IsActive).HasDefaultValue(true);
            entity.HasIndex(c => c.Title).IsUnique();
            entity.HasData(
                new ProductCategory { ProductCategoryId = 1, Title = "Video Intercom", IsActive = true },
                new ProductCategory { ProductCategoryId = 2, Title = "LED Displays", IsActive = true },
                new ProductCategory { ProductCategoryId = 3, Title = "Networking", IsActive = true },
                new ProductCategory { ProductCategoryId = 4, Title = "Intelligent Traffic", IsActive = true },
                new ProductCategory { ProductCategoryId = 5, Title = "Security Inspection", IsActive = true },
                new ProductCategory { ProductCategoryId = 6, Title = "Radar", IsActive = true },
                new ProductCategory { ProductCategoryId = 7, Title = "HiLook", IsActive = true },
                new ProductCategory { ProductCategoryId = 8, Title = "Turbo HD Products", IsActive = true },
                new ProductCategory { ProductCategoryId = 9, Title = "Speed Gates and Turnstiles", IsActive = true },
                new ProductCategory { ProductCategoryId = 10, Title = "Interactive Flat Panel Displays", IsActive = true },
                new ProductCategory { ProductCategoryId = 11, Title = "Thermal", IsActive = true },
                new ProductCategory { ProductCategoryId = 12, Title = "Portable Products", IsActive = true },
                new ProductCategory { ProductCategoryId = 13, Title = "Audio Products", IsActive = true },
                new ProductCategory { ProductCategoryId = 14, Title = "Premises Distribution System", IsActive = true },
                new ProductCategory { ProductCategoryId = 15, Title = "Accessories", IsActive = true },
                new ProductCategory { ProductCategoryId = 16, Title = "Access Control", IsActive = true },
                new ProductCategory { ProductCategoryId = 17, Title = "Alarm", IsActive = true },
                new ProductCategory { ProductCategoryId = 18, Title = "Display and Control", IsActive = true },
                new ProductCategory { ProductCategoryId = 19, Title = "Parking Management", IsActive = true },
                new ProductCategory { ProductCategoryId = 20, Title = "Onboard Security", IsActive = true },
                new ProductCategory { ProductCategoryId = 21, Title = "Sensing Products", IsActive = true },
                new ProductCategory { ProductCategoryId = 22, Title = "Software", Type = "Product", IsActive = true },
                new ProductCategory { ProductCategoryId = 23, Title = "Fire Products", IsActive = true },
                new ProductCategory { ProductCategoryId = 24, Title = "Education", IsActive = true },
                new ProductCategory { ProductCategoryId = 25, Title = "Energy", IsActive = true },
                new ProductCategory { ProductCategoryId = 26, Title = "Logistics", IsActive = true },
                new ProductCategory { ProductCategoryId = 27, Title = "Manufacturing", Type = "Software", IsActive = true },
                new ProductCategory { ProductCategoryId = 28, Title = "Public Transport", IsActive = true },
                new ProductCategory { ProductCategoryId = 29, Title = "Safe City", IsActive = true },
                new ProductCategory { ProductCategoryId = 30, Title = "Retail", IsActive = true },
                new ProductCategory { ProductCategoryId = 31, Title = "Traffic", IsActive = true },
                new ProductCategory { ProductCategoryId = 32, Title = "Healthcare", Type = "Software", IsActive = true }
            );
        });

        builder.Entity<Product>(entity =>
        {
            entity.HasKey(p => p.ProductId);
            entity.Property(p => p.Title).HasMaxLength(160).IsRequired();
            entity.Property(p => p.ProductCategoryId).IsRequired();
            entity.Property(p => p.SubcategoryId);
            entity.Property(p => p.Whatisit).HasMaxLength(2000).IsRequired();
            entity.Property(p => p.KeyFeatures).HasMaxLength(4000).IsRequired();
            entity.Property(p => p.Whereisused).HasMaxLength(2000).IsRequired();
            entity.Property(p => p.SiteUrl).HasMaxLength(500);
            entity.Property(p => p.SoftwareDriveUrl).HasMaxLength(1000);
            entity.Property(p => p.ShortDescription).HasMaxLength(600);
            entity.Property(p => p.ProductDescription).HasMaxLength(4000);
            entity.Property(p => p.Features).HasMaxLength(4000);
            entity.Property(p => p.Uniformity).HasMaxLength(2000);
            entity.Property(p => p.EnhancedPerformance).HasMaxLength(2000);
            entity.Property(p => p.QualityImprovement).HasMaxLength(2000);
            entity.Property(p => p.Efficiency).HasMaxLength(2000);
            entity.Property(p => p.Scope).HasMaxLength(2000);
            entity.Property(p => p.YoutubeVideoLink).HasMaxLength(1000);
            entity.Property(p => p.ShippingPrice).HasPrecision(18, 2).HasDefaultValue(0);
            entity.Property(p => p.GstTax).HasPrecision(5, 2).HasDefaultValue(0);
            entity.Property(p => p.LogoFileName).HasColumnType("varbinary(max)");
            entity.Property(p => p.ProductPdf).HasColumnType("varbinary(max)");
            entity.Property(p => p.IsHomeBanner).HasDefaultValue(false);
            entity.Property(p => p.IsSmallBanner).HasDefaultValue(false);
            entity.Property(p => p.IsActive).HasDefaultValue(true);
            entity.Property(p => p.IsApp).HasDefaultValue(false);
            entity.Property(p => p.ShowUserReviews).HasDefaultValue(false);
            entity.Property(p => p.ShowUserReviewForm).HasDefaultValue(false);
            entity.Property(p => p.SensorTypes).HasConversion(StringArrayConverter, StringArrayComparer);
            entity.Property(p => p.InterfaceTypes).HasConversion(StringArrayConverter, StringArrayComparer);
            entity.HasIndex(p => p.Title);
            entity.HasIndex(p => p.ProductCategoryId);
            entity.HasOne(p => p.ProductCategory)
                .WithMany(c => c.Products)
                .HasForeignKey(p => p.ProductCategoryId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(p => p.Subcategory)
                .WithMany(s => s.Products)
                .HasForeignKey(p => p.SubcategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<ProductImage>(entity =>
        {
            entity.HasKey(i => i.ProductImageId);
            entity.Property(i => i.ImageData).HasColumnType("varbinary(max)").IsRequired();
            entity.Property(i => i.SortOrder).HasDefaultValue(0);
            entity.Property(i => i.IsActive).HasDefaultValue(true);
            entity.HasIndex(i => new { i.ProductId, i.SortOrder });
            entity.HasOne(i => i.Product)
                .WithMany(p => p.ProductImages)
                .HasForeignKey(i => i.ProductId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ProductVariant>(entity =>
        {
            entity.Property(x => x.Sku).HasMaxLength(80).IsRequired();
            entity.Property(x => x.Slug).HasMaxLength(180).IsRequired();
            entity.Property(x => x.Kind).HasConversion<string>().HasMaxLength(20);
            entity.Property(x => x.Price).HasPrecision(18, 2);
            entity.Property(x => x.GstRate).HasPrecision(5, 2);
            entity.Property(x => x.WeightKg).HasPrecision(10, 3);
            entity.Property(x => x.LengthCm).HasPrecision(10, 2);
            entity.Property(x => x.WidthCm).HasPrecision(10, 2);
            entity.Property(x => x.HeightCm).HasPrecision(10, 2);
            entity.Property(x => x.TaxCategory).HasMaxLength(80);
            entity.Property(x => x.SpecificationsJson).HasColumnType("nvarchar(max)");
            entity.HasIndex(x => x.Sku).IsUnique();
            entity.HasIndex(x => x.Slug).IsUnique();
            entity.HasIndex(x => new { x.ProductId, x.IsActive });
            entity.HasOne(x => x.Product).WithMany(x => x.Variants).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<InventoryItem>(entity =>
        {
            entity.Property(x => x.RowVersion).IsRowVersion();
            entity.HasIndex(x => x.ProductVariantId).IsUnique();
            entity.HasOne(x => x.ProductVariant).WithOne(x => x.Inventory).HasForeignKey<InventoryItem>(x => x.ProductVariantId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<StockMovement>(entity =>
        {
            entity.Property(x => x.Reason).HasMaxLength(40).IsRequired();
            entity.Property(x => x.Reference).HasMaxLength(100);
            entity.HasIndex(x => new { x.InventoryItemId, x.CreatedAtUtc });
            entity.HasOne(x => x.InventoryItem).WithMany().HasForeignKey(x => x.InventoryItemId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<CheckoutQuote>(entity =>
        {
            entity.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            entity.Property(x => x.Currency).HasMaxLength(8);
            entity.Property(x => x.CouponCode).HasMaxLength(80);
            entity.Property(x => x.ShippingAddressSnapshot).HasMaxLength(600);
            entity.Property(x => x.SubtotalAmount).HasPrecision(18, 2);
            entity.Property(x => x.DiscountAmount).HasPrecision(18, 2);
            entity.Property(x => x.TaxAmount).HasPrecision(18, 2);
            entity.Property(x => x.ShippingAmount).HasPrecision(18, 2);
            entity.Property(x => x.TotalAmount).HasPrecision(18, 2);
            entity.HasIndex(x => new { x.UserId, x.Status, x.ExpiresAtUtc });
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<CheckoutQuoteItem>(entity =>
        {
            entity.Property(x => x.ProductTitle).HasMaxLength(180);
            entity.Property(x => x.Sku).HasMaxLength(80);
            entity.Property(x => x.ProductKind).HasConversion<string>().HasMaxLength(20);
            entity.Property(x => x.PlanType).HasMaxLength(40);
            entity.Property(x => x.UnitPrice).HasPrecision(18, 2);
            entity.Property(x => x.DiscountAmount).HasPrecision(18, 2);
            entity.Property(x => x.GstRate).HasPrecision(5, 2);
            entity.Property(x => x.TaxAmount).HasPrecision(18, 2);
            entity.Property(x => x.ShippingAmount).HasPrecision(18, 2);
            entity.Property(x => x.LineTotal).HasPrecision(18, 2);
            entity.HasIndex(x => x.CheckoutQuoteId);
            entity.HasIndex(x => x.ComboLinkId);
            entity.HasOne(x => x.CheckoutQuote).WithMany(x => x.Items).HasForeignKey(x => x.CheckoutQuoteId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ComboOffer>(entity =>
        {
            entity.Property(x => x.Title).HasMaxLength(160);
            entity.Property(x => x.Code).HasMaxLength(50);
            entity.Property(x => x.HardwarePrice).HasPrecision(18, 2);
            entity.Property(x => x.SoftwarePrice).HasPrecision(18, 2);
            entity.Property(x => x.DiscountPercent).HasPrecision(5, 2);
            entity.HasIndex(x => new { x.IsActive, x.OfferStartUtc, x.OfferEndUtc });
            entity.HasIndex(x => x.Code).IsUnique();
            entity.HasOne<Product>().WithMany().HasForeignKey(x => x.HardwareProductId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<ComboOfferHardwareItem>(entity =>
        {
            entity.Property(x => x.Price).HasPrecision(18, 2);
            entity.HasIndex(x => new { x.ComboOfferId, x.ProductId }).IsUnique();
            entity.HasOne(x => x.ComboOffer).WithMany(x => x.HardwareItems).HasForeignKey(x => x.ComboOfferId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<ComboOfferSoftwareItem>(entity =>
        {
            entity.Property(x => x.Price).HasPrecision(18, 2);
            entity.HasIndex(x => new { x.ComboOfferId, x.ProductPlanId }).IsUnique();
            entity.HasOne(x => x.ComboOffer).WithMany(x => x.SoftwareItems).HasForeignKey(x => x.ComboOfferId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.ProductPlan).WithMany().HasForeignKey(x => x.ProductPlanId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<InventoryReservation>(entity =>
        {
            entity.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            entity.HasIndex(x => new { x.InventoryItemId, x.Status, x.ExpiresAtUtc });
            entity.HasIndex(x => x.CheckoutQuoteId);
            entity.HasOne(x => x.InventoryItem).WithMany(x => x.Reservations).HasForeignKey(x => x.InventoryItemId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.CheckoutQuote).WithMany(x => x.Reservations).HasForeignKey(x => x.CheckoutQuoteId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Promotion>(entity =>
        {
            entity.Property(x => x.Code).HasMaxLength(80);
            entity.Property(x => x.Name).HasMaxLength(160);
            entity.Property(x => x.DiscountType).HasMaxLength(20);
            entity.Property(x => x.DiscountValue).HasPrecision(18, 2);
            entity.Property(x => x.MinimumOrderAmount).HasPrecision(18, 2);
            entity.Property(x => x.MaximumDiscountAmount).HasPrecision(18, 2);
            entity.HasIndex(x => x.Code).IsUnique();
            entity.HasIndex(x => new { x.IsActive, x.StartsAtUtc, x.EndsAtUtc });
        });

        builder.Entity<PromotionRedemption>(entity =>
        {
            entity.Property(x => x.DiscountAmount).HasPrecision(18, 2);
            entity.HasIndex(x => new { x.PromotionId, x.UserId });
            entity.HasIndex(x => x.OrderId).IsUnique();
            entity.HasOne(x => x.Promotion).WithMany(x => x.Redemptions).HasForeignKey(x => x.PromotionId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Order).WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<PaymentAttempt>(entity =>
        {
            entity.Property(x => x.Amount).HasPrecision(18, 2);
            entity.HasIndex(x => x.OrderId);
            entity.HasIndex(x => x.ProviderOrderId).IsUnique().HasFilter("[ProviderOrderId] IS NOT NULL");
            entity.HasIndex(x => x.ProviderPaymentId).IsUnique().HasFilter("[ProviderPaymentId] IS NOT NULL");
            entity.HasOne(x => x.Order).WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<WebhookReceipt>(entity =>
        {
            entity.HasIndex(x => new { x.Provider, x.EventKey }).IsUnique();
        });

        builder.Entity<CommerceRefund>(entity =>
        {
            entity.Property(x => x.Amount).HasPrecision(18, 2);
            entity.HasIndex(x => x.OrderId);
            entity.HasIndex(x => x.ProviderRefundId).IsUnique().HasFilter("[ProviderRefundId] IS NOT NULL");
            entity.HasOne(x => x.Order).WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<OutboxMessage>(entity =>
        {
            entity.HasIndex(x => new { x.ProcessedAtUtc, x.OccurredAtUtc });
        });

        builder.Entity<Shipment>(entity =>
        {
            entity.Property(x => x.Status).HasConversion<string>().HasMaxLength(30);
            entity.HasIndex(x => x.OrderId);
            entity.HasIndex(x => x.TrackingNumber);
            entity.HasOne(x => x.Order).WithMany(x => x.Shipments).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ShipmentEvent>(entity =>
        {
            entity.Property(x => x.Status).HasConversion<string>().HasMaxLength(30);
            entity.HasIndex(x => new { x.ShipmentId, x.OccurredAtUtc });
            entity.HasOne(x => x.Shipment).WithMany(x => x.Events).HasForeignKey(x => x.ShipmentId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CommerceAnalyticsEvent>(entity =>
        {
            entity.HasIndex(x => x.EventId).IsUnique();
            entity.HasIndex(x => new { x.EventType, x.OccurredAtUtc });
            entity.HasIndex(x => new { x.ProductId, x.OccurredAtUtc });
        });

        builder.Entity<ProductSubcategory>(entity =>
        {
            entity.HasKey(s => s.ProductSubcategoryId);
            entity.Property(s => s.Title).HasMaxLength(120).IsRequired();
            entity.Property(s => s.IsActive).HasDefaultValue(true);
            entity.HasIndex(s => new { s.ProductCategoryId, s.Title }).IsUnique();
            entity.HasOne(s => s.ProductCategory)
                .WithMany(c => c.Subcategories)
                .HasForeignKey(s => s.ProductCategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<ProductReview>(entity =>
        {
            entity.HasKey(r => r.ProductReviewId);
            entity.Property(r => r.Reviewer).HasMaxLength(160).IsRequired();
            entity.Property(r => r.Rating).IsRequired();
            entity.Property(r => r.Reason).HasMaxLength(800).IsRequired();
            entity.Property(r => r.CreatedAtUtc).IsRequired();
            entity.HasIndex(r => new { r.ProductId, r.CreatedAtUtc });
            entity.HasOne(r => r.Product)
                .WithMany(p => p.ProductReviews)
                .HasForeignKey(r => r.ProductId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Order>(entity =>
        {
            entity.Property(o => o.SubtotalAmount).HasPrecision(18, 2);
            entity.Property(o => o.ShippingPrice).HasPrecision(18, 2);
            entity.Property(o => o.DiscountPrice).HasPrecision(18, 2);
            entity.Property(o => o.TotalAmount).HasPrecision(18, 2);
            entity.Property(o => o.ShippingAddress).HasMaxLength(600).IsRequired();
            entity.Property(o => o.RazorpayOrderId).HasMaxLength(100);
            entity.Property(o => o.RazorpayPaymentId).HasMaxLength(100);
            entity.Property(o => o.IdempotencyKey).HasMaxLength(100);
            entity.HasIndex(o => o.UserId);
            entity.HasIndex(o => o.CreatedAtUtc);
            entity.HasIndex(o => o.Status);
            entity.HasIndex(o => o.CheckoutQuoteId).IsUnique().HasFilter("[CheckoutQuoteId] IS NOT NULL");
            entity.HasIndex(o => new { o.UserId, o.IdempotencyKey }).IsUnique().HasFilter("[IdempotencyKey] IS NOT NULL");
            entity.HasMany(o => o.Items)
                .WithOne(i => i.Order)
                .HasForeignKey(i => i.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(o => o.User)
                .WithMany()
                .HasForeignKey(o => o.UserId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(o => o.CheckoutQuote).WithMany().HasForeignKey(o => o.CheckoutQuoteId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<OrderItem>(entity =>
        {
            entity.Property(i => i.PlanType).HasMaxLength(30);
            entity.Property(i => i.UnitPrice).HasPrecision(18, 2);
            entity.Property(i => i.ProductTitle).HasMaxLength(180);
            entity.Property(i => i.Sku).HasMaxLength(80);
            entity.Property(i => i.ProductKind).HasConversion<string>().HasMaxLength(20);
            entity.Property(i => i.DiscountAmount).HasPrecision(18, 2);
            entity.Property(i => i.GstRate).HasPrecision(5, 2);
            entity.Property(i => i.TaxAmount).HasPrecision(18, 2);
            entity.Property(i => i.ShippingAmount).HasPrecision(18, 2);
            entity.HasIndex(i => new { i.OrderId, i.ProductId });
            entity.HasOne<Product>()
                .WithMany()
                .HasForeignKey(i => i.ProductId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Cart>(entity =>
        {
            entity.Property(c => c.ShippingPrice).HasPrecision(18, 2);
            entity.Property(c => c.DiscountPrice).HasPrecision(18, 2);
            entity.HasIndex(c => c.UserId).IsUnique();
            entity.HasOne(c => c.User)
                .WithMany()
                .HasForeignKey(c => c.UserId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasMany(c => c.Items)
                .WithOne(i => i.Cart)
                .HasForeignKey(i => i.CartId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CartItem>(entity =>
        {
            entity.Property(i => i.UnitPrice).HasPrecision(18, 2);
            entity.HasIndex(i => new { i.CartId, i.ProductId }).IsUnique();
            entity.HasOne(i => i.Product)
                .WithMany()
                .HasForeignKey(i => i.ProductId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<OrderCancellationRequest>(entity =>
        {
            entity.Property(c => c.Reason).HasMaxLength(500).IsRequired();
            entity.Property(c => c.ReviewComment).HasMaxLength(500);
            entity.HasIndex(c => c.OrderId);
            entity.HasIndex(c => c.UserId);

            entity.HasOne(c => c.User)
                .WithMany()
                .HasForeignKey(c => c.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(c => c.ReviewedByUser)
                .WithMany()
                .HasForeignKey(c => c.ReviewedByUserId)
                .OnDelete(DeleteBehavior.Restrict)
                .IsRequired(false);
        });

        builder.Entity<CareerSubmission>(entity =>
        {
            entity.HasKey(c => c.CareerSubmissionId);
            entity.Property(c => c.FullName).HasMaxLength(160).IsRequired();
            entity.Property(c => c.Email).HasMaxLength(200).IsRequired();
            entity.Property(c => c.Phone).HasMaxLength(30);
            entity.Property(c => c.Position).HasMaxLength(160).IsRequired();
            entity.Property(c => c.ExperienceYears).HasPrecision(6, 2);
            entity.Property(c => c.Message).HasMaxLength(2000);
            entity.Property(c => c.ResumeFileName).HasMaxLength(260);
            entity.Property(c => c.ResumePdf).HasColumnType("varbinary(max)");
            entity.Property(c => c.IsRead).HasDefaultValue(false);
            entity.HasIndex(c => c.CreatedAtUtc);
            entity.HasIndex(c => c.IsRead);
        });

        builder.Entity<PaymentTransaction>(entity =>
        {
            entity.Property(t => t.Amount).HasPrecision(18, 2);
            entity.Property(t => t.Currency).HasMaxLength(10);
            entity.Property(t => t.Provider).HasMaxLength(30).IsRequired();
            entity.Property(t => t.ProviderOrderId).HasMaxLength(100);
            entity.Property(t => t.ProviderPaymentId).HasMaxLength(100);
            entity.Property(t => t.Signature).HasMaxLength(200);
            entity.HasIndex(t => t.OrderId);
            entity.HasIndex(t => t.ProviderOrderId);
        });

        ApplyProviderSpecificMappings(builder);
    }

    private void ApplyProviderSpecificMappings(ModelBuilder builder)
    {
        if (!Database.IsNpgsql())
        {
            return;
        }

        foreach (var property in builder.Model.GetEntityTypes().SelectMany(entity => entity.GetProperties()))
        {
            property.SetColumnType(property.GetColumnType() switch
            {
                "nvarchar(max)" => "text",
                "varbinary(max)" => "bytea",
                var columnType => columnType
            });

            property.SetDefaultValueSql(property.GetDefaultValueSql() switch
            {
                "GETUTCDATE()" => "CURRENT_TIMESTAMP",
                "NEWID()" => "gen_random_uuid()",
                var defaultValueSql => defaultValueSql
            });
        }

        foreach (var index in builder.Model.GetEntityTypes().SelectMany(entity => entity.GetIndexes()))
        {
            var filter = index.GetFilter();
            if (!string.IsNullOrWhiteSpace(filter))
            {
                index.SetFilter(filter.Replace("[", "\"").Replace("]", "\""));
            }
        }
    }

    private static string SerializeStringArray(string[]? values) =>
        JsonSerializer.Serialize(values ?? Array.Empty<string>(), (JsonSerializerOptions?)null);

    private static string[] DeserializeStringArray(string? value) =>
        string.IsNullOrWhiteSpace(value)
            ? Array.Empty<string>()
            : JsonSerializer.Deserialize<string[]>(value, (JsonSerializerOptions?)null) ?? Array.Empty<string>();

    private static bool AreStringArraysEqual(string[]? left, string[]? right) =>
        (left ?? Array.Empty<string>()).SequenceEqual(right ?? Array.Empty<string>());

    private static int GetStringArrayHashCode(string[]? values)
    {
        if (values is null || values.Length == 0)
        {
            return 0;
        }

        var hash = new HashCode();
        foreach (var value in values)
        {
            hash.Add(value);
        }

        return hash.ToHashCode();
    }

    private static string[] CloneStringArray(string[]? values) =>
        values is null ? Array.Empty<string>() : values.ToArray();
}
