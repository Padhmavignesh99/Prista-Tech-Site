IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [AddressCountries] (
        [Id] int NOT NULL IDENTITY,
        [Name] nvarchar(120) NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_AddressCountries] PRIMARY KEY ([Id])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [CareerSubmissions] (
        [CareerSubmissionId] int NOT NULL IDENTITY,
        [FullName] nvarchar(160) NOT NULL,
        [Email] nvarchar(200) NOT NULL,
        [Phone] nvarchar(30) NULL,
        [Position] nvarchar(160) NOT NULL,
        [ExperienceYears] decimal(6,2) NOT NULL,
        [Message] nvarchar(2000) NULL,
        [ResumeFileName] nvarchar(260) NULL,
        [ResumePdf] varbinary(max) NOT NULL,
        [IsRead] bit NOT NULL DEFAULT CAST(0 AS bit),
        [ReadAtUtc] datetime2 NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [UpdatedAtUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_CareerSubmissions] PRIMARY KEY ([CareerSubmissionId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Departments] (
        [DepartmentId] int NOT NULL IDENTITY,
        [Name] nvarchar(200) NOT NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        CONSTRAINT [PK_Departments] PRIMARY KEY ([DepartmentId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Designations] (
        [DesignationId] int NOT NULL IDENTITY,
        [Name] nvarchar(200) NOT NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        CONSTRAINT [PK_Designations] PRIMARY KEY ([DesignationId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [ProductCategories] (
        [ProductCategoryId] int NOT NULL IDENTITY,
        [Title] nvarchar(120) NOT NULL,
        [Type] nvarchar(20) NOT NULL DEFAULT N'Product',
        [SubcategoryId] int NULL,
        [Image] varbinary(max) NULL,
        [WhatWeOffer] nvarchar(4000) NULL,
        [WatchVideoLinks] nvarchar(max) NULL,
        [DownloadFiles] nvarchar(max) NULL,
        [SoftwareFiles] nvarchar(max) NULL,
        [Tools] nvarchar(max) NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        CONSTRAINT [PK_ProductCategories] PRIMARY KEY ([ProductCategoryId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [TenantTypes] (
        [TenantTypeId] int NOT NULL IDENTITY,
        [Code] nvarchar(40) NOT NULL,
        [Name] nvarchar(120) NOT NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        CONSTRAINT [PK_TenantTypes] PRIMARY KEY ([TenantTypeId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [TimeZones] (
        [TimeZoneId] int NOT NULL IDENTITY,
        [Name] nvarchar(120) NOT NULL,
        [UtcOffset] nvarchar(10) NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        CONSTRAINT [PK_TimeZones] PRIMARY KEY ([TimeZoneId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Users] (
        [UserId] bigint NOT NULL IDENTITY,
        [TenantUserId] bigint NOT NULL,
        [FirstName] nvarchar(120) NOT NULL,
        [LastName] nvarchar(120) NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        [CreatedBy] bigint NULL,
        [CreatedOn] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_Users] PRIMARY KEY ([UserId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [AddressStates] (
        [Id] int NOT NULL IDENTITY,
        [CountryId] int NOT NULL,
        [Name] nvarchar(120) NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_AddressStates] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AddressStates_AddressCountries_CountryId] FOREIGN KEY ([CountryId]) REFERENCES [AddressCountries] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [ProductSubcategories] (
        [ProductSubcategoryId] int NOT NULL IDENTITY,
        [Title] nvarchar(120) NOT NULL,
        [ProductCategoryId] int NOT NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        CONSTRAINT [PK_ProductSubcategories] PRIMARY KEY ([ProductSubcategoryId]),
        CONSTRAINT [FK_ProductSubcategories_ProductCategories_ProductCategoryId] FOREIGN KEY ([ProductCategoryId]) REFERENCES [ProductCategories] ([ProductCategoryId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Tenants] (
        [TenantId] int NOT NULL IDENTITY,
        [TenantTypeId] int NOT NULL DEFAULT 1,
        [TenantGuid] uniqueidentifier NOT NULL DEFAULT (NEWID()),
        [Organization] nvarchar(200) NULL,
        [ContactName] nvarchar(160) NOT NULL,
        [Phone] nvarchar(30) NULL,
        [Email] nvarchar(200) NOT NULL,
        [CountryId] int NOT NULL DEFAULT 1,
        [Dbserver] nvarchar(200) NOT NULL DEFAULT N'localhost',
        [Dbname] nvarchar(200) NOT NULL DEFAULT N'ECOM',
        [Dbusername] nvarchar(100) NOT NULL DEFAULT N'sa',
        [Dbpassword] nvarchar(200) NOT NULL DEFAULT N'change-me',
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        [Name] nvarchar(160) NOT NULL,
        [Slug] nvarchar(80) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_Tenants] PRIMARY KEY ([TenantId]),
        CONSTRAINT [FK_Tenants_AddressCountries_CountryId] FOREIGN KEY ([CountryId]) REFERENCES [AddressCountries] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Tenants_TenantTypes_TenantTypeId] FOREIGN KEY ([TenantTypeId]) REFERENCES [TenantTypes] ([TenantTypeId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Devices] (
        [DeviceId] int NOT NULL IDENTITY,
        [Name] nvarchar(200) NOT NULL,
        [Uid] uniqueidentifier NOT NULL DEFAULT (NEWID()),
        [Description] nvarchar(1000) NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        [CreatedOn] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        [CreatedBy] bigint NOT NULL,
        CONSTRAINT [PK_Devices] PRIMARY KEY ([DeviceId]),
        CONSTRAINT [FK_Devices_Users_CreatedBy] FOREIGN KEY ([CreatedBy]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Locations] (
        [LocationId] int NOT NULL IDENTITY,
        [Name] nvarchar(200) NOT NULL,
        [Phone] nvarchar(30) NULL,
        [Email] nvarchar(200) NULL,
        [AddressLine1] nvarchar(300) NOT NULL,
        [AddressLine2] nvarchar(300) NULL,
        [City] nvarchar(120) NULL,
        [StateId] int NULL,
        [CountryId] int NULL,
        [ZipCode] nvarchar(20) NULL,
        [Fax] nvarchar(30) NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        CONSTRAINT [PK_Locations] PRIMARY KEY ([LocationId]),
        CONSTRAINT [FK_Locations_AddressCountries_CountryId] FOREIGN KEY ([CountryId]) REFERENCES [AddressCountries] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Locations_AddressStates_StateId] FOREIGN KEY ([StateId]) REFERENCES [AddressStates] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Products] (
        [ProductId] int NOT NULL IDENTITY,
        [Title] nvarchar(160) NOT NULL,
        [ProductCategoryId] int NOT NULL,
        [SubcategoryId] int NULL,
        [LogoFileName] varbinary(max) NULL,
        [SiteUrl] nvarchar(500) NULL,
        [SoftwareDriveUrl] nvarchar(1000) NULL,
        [ShortDescription] nvarchar(600) NULL,
        [ProductDescription] nvarchar(4000) NULL,
        [Features] nvarchar(4000) NULL,
        [Uniformity] nvarchar(2000) NULL,
        [EnhancedPerformance] nvarchar(2000) NULL,
        [QualityImprovement] nvarchar(2000) NULL,
        [Efficiency] nvarchar(2000) NULL,
        [Scope] nvarchar(2000) NULL,
        [ProductPdf] varbinary(max) NULL,
        [Whatisit] nvarchar(2000) NOT NULL,
        [KeyFeatures] nvarchar(4000) NOT NULL,
        [Whereisused] nvarchar(2000) NOT NULL,
        [YoutubeVideoLink] nvarchar(1000) NULL,
        [ShippingPrice] decimal(18,2) NOT NULL DEFAULT 0.0,
        [GstTax] decimal(5,2) NOT NULL DEFAULT 0.0,
        [SensorTypes] nvarchar(max) NOT NULL,
        [InterfaceTypes] nvarchar(max) NOT NULL,
        [IsHomeBanner] bit NOT NULL DEFAULT CAST(0 AS bit),
        [IsSmallBanner] bit NOT NULL DEFAULT CAST(0 AS bit),
        [IsUpcoming] bit NOT NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        [IsApp] bit NULL DEFAULT CAST(0 AS bit),
        [ShowUserReviews] bit NOT NULL DEFAULT CAST(0 AS bit),
        [ShowUserReviewForm] bit NOT NULL DEFAULT CAST(0 AS bit),
        CONSTRAINT [PK_Products] PRIMARY KEY ([ProductId]),
        CONSTRAINT [FK_Products_ProductCategories_ProductCategoryId] FOREIGN KEY ([ProductCategoryId]) REFERENCES [ProductCategories] ([ProductCategoryId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Products_ProductSubcategories_SubcategoryId] FOREIGN KEY ([SubcategoryId]) REFERENCES [ProductSubcategories] ([ProductSubcategoryId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [TenantAddresses] (
        [AddressId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [FullName] nvarchar(160) NOT NULL,
        [Line1] nvarchar(300) NOT NULL,
        [Line2] nvarchar(300) NULL,
        [Landmark] nvarchar(160) NULL,
        [Email] nvarchar(200) NOT NULL,
        [Phone] nvarchar(30) NOT NULL,
        [CountryId] int NOT NULL,
        [StateId] int NOT NULL,
        [Town] nvarchar(120) NOT NULL,
        [Pincode] nvarchar(20) NOT NULL,
        CONSTRAINT [PK_TenantAddresses] PRIMARY KEY ([AddressId]),
        CONSTRAINT [FK_TenantAddresses_AddressCountries_CountryId] FOREIGN KEY ([CountryId]) REFERENCES [AddressCountries] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_TenantAddresses_AddressStates_StateId] FOREIGN KEY ([StateId]) REFERENCES [AddressStates] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_TenantAddresses_Tenants_TenantId] FOREIGN KEY ([TenantId]) REFERENCES [Tenants] ([TenantId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Variables] (
        [VariableId] int NOT NULL IDENTITY,
        [DeviceId] int NOT NULL,
        [Name] nvarchar(200) NOT NULL,
        [Description] nvarchar(1000) NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        [CreatedOn] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        [CreatedBy] bigint NOT NULL,
        CONSTRAINT [PK_Variables] PRIMARY KEY ([VariableId]),
        CONSTRAINT [FK_Variables_Devices_DeviceId] FOREIGN KEY ([DeviceId]) REFERENCES [Devices] ([DeviceId]) ON DELETE CASCADE,
        CONSTRAINT [FK_Variables_Users_CreatedBy] FOREIGN KEY ([CreatedBy]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Employees] (
        [EmpId] bigint NOT NULL IDENTITY,
        [EmpCode] nvarchar(50) NOT NULL,
        [FirstName] nvarchar(120) NOT NULL,
        [LastName] nvarchar(120) NULL,
        [Photo] varbinary(max) NULL,
        [Gender] nvarchar(20) NOT NULL,
        [Dob] datetime2 NOT NULL,
        [PrimaryEmail] nvarchar(200) NOT NULL,
        [AlterEmail] nvarchar(200) NULL,
        [PrimaryPhone] nvarchar(30) NULL,
        [AlterPhone] nvarchar(30) NULL,
        [DesignationId] int NOT NULL,
        [DepartmentId] int NOT NULL,
        [LocationId] int NOT NULL,
        [Password] nvarchar(200) NOT NULL,
        [ConfirmPassword] nvarchar(200) NOT NULL,
        [AddressLine1] nvarchar(300) NOT NULL,
        [AddressLine2] nvarchar(300) NULL,
        [CountryId] int NULL,
        [StateId] int NULL,
        [District] nvarchar(120) NULL,
        [ZipCode] nvarchar(20) NULL,
        [TimeZoneId] int NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        [IsAppUser] bit NOT NULL DEFAULT CAST(0 AS bit),
        [CreatedBy] bigint NULL,
        [CreatedOn] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        [ModifiedBy] bigint NULL,
        [ModifiedOn] datetime2 NULL,
        CONSTRAINT [PK_Employees] PRIMARY KEY ([EmpId]),
        CONSTRAINT [FK_Employees_AddressCountries_CountryId] FOREIGN KEY ([CountryId]) REFERENCES [AddressCountries] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Employees_AddressStates_StateId] FOREIGN KEY ([StateId]) REFERENCES [AddressStates] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Employees_Departments_DepartmentId] FOREIGN KEY ([DepartmentId]) REFERENCES [Departments] ([DepartmentId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Employees_Designations_DesignationId] FOREIGN KEY ([DesignationId]) REFERENCES [Designations] ([DesignationId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Employees_Locations_LocationId] FOREIGN KEY ([LocationId]) REFERENCES [Locations] ([LocationId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Employees_TimeZones_TimeZoneId] FOREIGN KEY ([TimeZoneId]) REFERENCES [TimeZones] ([TimeZoneId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Employees_Users_CreatedBy] FOREIGN KEY ([CreatedBy]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Employees_Users_ModifiedBy] FOREIGN KEY ([ModifiedBy]) REFERENCES [Users] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [ProductImages] (
        [ProductImageId] int NOT NULL IDENTITY,
        [ProductId] int NOT NULL,
        [ImageData] varbinary(max) NOT NULL,
        [SortOrder] int NOT NULL DEFAULT 0,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        CONSTRAINT [PK_ProductImages] PRIMARY KEY ([ProductImageId]),
        CONSTRAINT [FK_ProductImages_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([ProductId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [ProductPlans] (
        [ProductPlanId] int NOT NULL IDENTITY,
        [ProductId] int NOT NULL,
        [DurationInMonths] int NOT NULL,
        [NoOfLicensesAssigned] int NOT NULL DEFAULT 1,
        [Price] decimal(18,2) NOT NULL,
        [Discount] decimal(18,2) NULL,
        [GroupPlanMonth] int NULL,
        [GroupPlanPrice] decimal(18,2) NULL,
        [GroupNoOfLicenses] int NULL,
        [IsActive] bit NULL,
        CONSTRAINT [PK_ProductPlans] PRIMARY KEY ([ProductPlanId]),
        CONSTRAINT [FK_ProductPlans_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([ProductId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [ProductReviews] (
        [ProductReviewId] int NOT NULL IDENTITY,
        [ProductId] int NOT NULL,
        [Reviewer] nvarchar(160) NOT NULL,
        [Rating] int NOT NULL,
        [Reason] nvarchar(800) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_ProductReviews] PRIMARY KEY ([ProductReviewId]),
        CONSTRAINT [FK_ProductReviews_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([ProductId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [TenantUsers] (
        [UserId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [FirstName] nvarchar(120) NOT NULL,
        [LastName] nvarchar(120) NULL,
        [DisplayName] nvarchar(180) NOT NULL,
        [UserName] nvarchar(120) NOT NULL,
        [AlternateEmailId] nvarchar(256) NULL,
        [Password] nvarchar(500) NULL,
        [Photo] varbinary(max) NULL,
        [Phone] nvarchar(30) NULL,
        [CountryId] int NULL,
        [TimeZoneId] int NULL,
        [EmployeeId] bigint NULL,
        [IsAdmin] bit NOT NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        [IsBlocked] bit NOT NULL DEFAULT CAST(0 AS bit),
        [LastLoginAtUtc] datetime2 NULL,
        [BlockedAtUtc] datetime2 NULL,
        [BlockReason] nvarchar(300) NULL,
        [DeleteRequestedAtUtc] datetime2 NULL,
        [DeleteScheduledAtUtc] datetime2 NULL,
        [DeletedAtUtc] datetime2 NULL,
        [DeleteReason] nvarchar(120) NULL,
        [DeactivatedAtUtc] datetime2 NULL,
        [DeactivationReason] nvarchar(120) NULL,
        [IsEmailVerified] bit NOT NULL DEFAULT CAST(0 AS bit),
        [TwoFactorEnabled] bit NOT NULL DEFAULT CAST(0 AS bit),
        [TwoFactorMethod] nvarchar(32) NULL,
        [TwoFactorSecret] nvarchar(128) NULL,
        [CreatedOn] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_TenantUsers] PRIMARY KEY ([UserId]),
        CONSTRAINT [CK_TenantUsers_UserName_AlternateEmailId_Different] CHECK ([AlternateEmailId] IS NULL OR LOWER([UserName]) <> LOWER([AlternateEmailId])),
        CONSTRAINT [FK_TenantUsers_AddressCountries_CountryId] FOREIGN KEY ([CountryId]) REFERENCES [AddressCountries] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_TenantUsers_Employees_EmployeeId] FOREIGN KEY ([EmployeeId]) REFERENCES [Employees] ([EmpId]) ON DELETE SET NULL,
        CONSTRAINT [FK_TenantUsers_Tenants_TenantId] FOREIGN KEY ([TenantId]) REFERENCES [Tenants] ([TenantId]) ON DELETE CASCADE,
        CONSTRAINT [FK_TenantUsers_TimeZones_TimeZoneId] FOREIGN KEY ([TimeZoneId]) REFERENCES [TimeZones] ([TimeZoneId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Carts] (
        [Id] int NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [ShippingPrice] decimal(18,2) NOT NULL,
        [DiscountPrice] decimal(18,2) NOT NULL,
        [UpdatedAtUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_Carts] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Carts_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [LoginActivities] (
        [LoginActivityId] bigint NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [LoginAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        [LoginMethod] nvarchar(40) NOT NULL DEFAULT N'Password',
        [IpAddress] nvarchar(64) NULL,
        [UserAgent] nvarchar(500) NULL,
        CONSTRAINT [PK_LoginActivities] PRIMARY KEY ([LoginActivityId]),
        CONSTRAINT [FK_LoginActivities_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Orders] (
        [Id] int NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [ShippingAddress] nvarchar(600) NOT NULL,
        [SubtotalAmount] decimal(18,2) NOT NULL,
        [ShippingPrice] decimal(18,2) NOT NULL,
        [DiscountPrice] decimal(18,2) NOT NULL,
        [TotalAmount] decimal(18,2) NOT NULL,
        [Status] int NOT NULL,
        [PaymentStatus] int NOT NULL,
        [RazorpayOrderId] nvarchar(100) NULL,
        [RazorpayPaymentId] nvarchar(100) NULL,
        [OrderConfirmationEmailSentAtUtc] datetime2 NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [UpdatedAtUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_Orders] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Orders_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [OrganizationGroups] (
        [OrganizationGroupId] int NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [Name] nvarchar(200) NOT NULL,
        [About] nvarchar(1000) NULL,
        [Privacy] nvarchar(20) NOT NULL DEFAULT N'closed',
        [Color] nvarchar(20) NULL,
        [Photo] varbinary(max) NULL,
        [RequireAdminApproval] bit NOT NULL DEFAULT CAST(1 AS bit),
        [OnlyAdminsCanPost] bit NOT NULL DEFAULT CAST(0 AS bit),
        [MuteByDefault] bit NOT NULL DEFAULT CAST(0 AS bit),
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        [CreatedByUserId] bigint NOT NULL,
        [CreatedOn] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        [ModifiedByUserId] bigint NULL,
        [ModifiedOn] datetime2 NULL,
        CONSTRAINT [PK_OrganizationGroups] PRIMARY KEY ([OrganizationGroupId]),
        CONSTRAINT [FK_OrganizationGroups_TenantUsers_CreatedByUserId] FOREIGN KEY ([CreatedByUserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_OrganizationGroups_Tenants_TenantId] FOREIGN KEY ([TenantId]) REFERENCES [Tenants] ([TenantId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [PasswordResets] (
        [PasswordResetId] bigint NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [Token] nvarchar(500) NOT NULL,
        [ExpiresAtUtc] datetime2 NOT NULL,
        [IsUsed] bit NOT NULL DEFAULT CAST(0 AS bit),
        CONSTRAINT [PK_PasswordResets] PRIMARY KEY ([PasswordResetId]),
        CONSTRAINT [FK_PasswordResets_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [Subscriptions] (
        [SubscriptionId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [ProductId] int NOT NULL,
        [ProductPlanId] int NOT NULL,
        [PlanType] nvarchar(30) NULL,
        [LicenseBundleName] nvarchar(160) NULL,
        [PaymentId] bigint NOT NULL,
        [RazorPayPaymentId] nvarchar(200) NOT NULL,
        [NoOfLicenses] int NOT NULL,
        [DurationInMonths] int NOT NULL,
        [StartOn] datetime2 NOT NULL,
        [ExpiredOn] datetime2 NOT NULL,
        [IsExpired] bit NOT NULL,
        [CreatedBy] bigint NOT NULL,
        [IsActive] bit NULL,
        CONSTRAINT [PK_Subscriptions] PRIMARY KEY ([SubscriptionId]),
        CONSTRAINT [FK_Subscriptions_ProductPlans_ProductPlanId] FOREIGN KEY ([ProductPlanId]) REFERENCES [ProductPlans] ([ProductPlanId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Subscriptions_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([ProductId]) ON DELETE CASCADE,
        CONSTRAINT [FK_Subscriptions_TenantUsers_CreatedBy] FOREIGN KEY ([CreatedBy]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Subscriptions_Tenants_TenantId] FOREIGN KEY ([TenantId]) REFERENCES [Tenants] ([TenantId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [UserAddresses] (
        [Id] int NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [AddressLine] nvarchar(300) NOT NULL,
        [Area] nvarchar(120) NOT NULL,
        [Landmark] nvarchar(160) NOT NULL,
        [CountryId] int NOT NULL,
        [StateId] int NOT NULL,
        [Pincode] nvarchar(20) NOT NULL,
        [IsDefault] bit NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [UpdatedAtUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_UserAddresses] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_UserAddresses_AddressCountries_CountryId] FOREIGN KEY ([CountryId]) REFERENCES [AddressCountries] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_UserAddresses_AddressStates_StateId] FOREIGN KEY ([StateId]) REFERENCES [AddressStates] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_UserAddresses_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [UserInvites] (
        [UserInviteId] bigint NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [Email] nvarchar(200) NOT NULL,
        [InviteCode] nvarchar(120) NULL,
        [CreatedOn] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        [IsAccepted] bit NULL DEFAULT CAST(0 AS bit),
        CONSTRAINT [PK_UserInvites] PRIMARY KEY ([UserInviteId]),
        CONSTRAINT [FK_UserInvites_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [UserNotifications] (
        [UserNotificationId] bigint NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [Title] nvarchar(160) NOT NULL,
        [Message] nvarchar(500) NOT NULL,
        [Category] nvarchar(40) NOT NULL DEFAULT N'License',
        [ActionLabel] nvarchar(80) NULL,
        [ActionUrl] nvarchar(300) NULL,
        [IsRead] bit NOT NULL DEFAULT CAST(0 AS bit),
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_UserNotifications] PRIMARY KEY ([UserNotificationId]),
        CONSTRAINT [FK_UserNotifications_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [UserTwoFactorCodes] (
        [UserTwoFactorCodeId] bigint NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [ChallengeToken] nvarchar(120) NOT NULL,
        [Method] nvarchar(32) NOT NULL,
        [Code] nvarchar(12) NULL,
        [ExpiresAtUtc] datetime2 NOT NULL,
        [IsUsed] bit NOT NULL DEFAULT CAST(0 AS bit),
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_UserTwoFactorCodes] PRIMARY KEY ([UserTwoFactorCodeId]),
        CONSTRAINT [FK_UserTwoFactorCodes_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [CartItems] (
        [Id] int NOT NULL IDENTITY,
        [CartId] int NOT NULL,
        [ProductId] int NOT NULL,
        [Quantity] int NOT NULL,
        [UnitPrice] decimal(18,2) NOT NULL,
        CONSTRAINT [PK_CartItems] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_CartItems_Carts_CartId] FOREIGN KEY ([CartId]) REFERENCES [Carts] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_CartItems_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([ProductId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [OrderCancellationRequests] (
        [Id] int NOT NULL IDENTITY,
        [OrderId] int NOT NULL,
        [UserId] bigint NOT NULL,
        [Reason] nvarchar(500) NOT NULL,
        [Status] int NOT NULL,
        [ReviewedByUserId] bigint NULL,
        [ReviewComment] nvarchar(500) NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [ReviewedAtUtc] datetime2 NULL,
        CONSTRAINT [PK_OrderCancellationRequests] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_OrderCancellationRequests_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_OrderCancellationRequests_TenantUsers_ReviewedByUserId] FOREIGN KEY ([ReviewedByUserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_OrderCancellationRequests_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [OrderItems] (
        [Id] int NOT NULL IDENTITY,
        [OrderId] int NOT NULL,
        [ProductId] int NOT NULL,
        [PlanType] nvarchar(30) NULL,
        [Quantity] int NOT NULL,
        [UnitPrice] decimal(18,2) NOT NULL,
        CONSTRAINT [PK_OrderItems] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_OrderItems_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_OrderItems_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([ProductId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [PaymentTransactions] (
        [Id] int NOT NULL IDENTITY,
        [OrderId] int NOT NULL,
        [Provider] nvarchar(30) NOT NULL,
        [ProviderOrderId] nvarchar(100) NULL,
        [ProviderPaymentId] nvarchar(100) NULL,
        [Amount] decimal(18,2) NOT NULL,
        [Currency] nvarchar(10) NOT NULL,
        [Status] int NOT NULL,
        [Signature] nvarchar(200) NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_PaymentTransactions] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_PaymentTransactions_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [Orders] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [OrganizationGroupChatMessages] (
        [OrganizationGroupChatMessageId] bigint NOT NULL IDENTITY,
        [OrganizationGroupId] int NOT NULL,
        [SenderUserId] bigint NOT NULL,
        [Message] nvarchar(max) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        [EditedAtUtc] datetime2 NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        CONSTRAINT [PK_OrganizationGroupChatMessages] PRIMARY KEY ([OrganizationGroupChatMessageId]),
        CONSTRAINT [FK_OrganizationGroupChatMessages_OrganizationGroups_OrganizationGroupId] FOREIGN KEY ([OrganizationGroupId]) REFERENCES [OrganizationGroups] ([OrganizationGroupId]) ON DELETE CASCADE,
        CONSTRAINT [FK_OrganizationGroupChatMessages_TenantUsers_SenderUserId] FOREIGN KEY ([SenderUserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [OrganizationGroupMembers] (
        [OrganizationGroupMemberId] bigint NOT NULL IDENTITY,
        [OrganizationGroupId] int NOT NULL,
        [TenantUserId] bigint NOT NULL,
        [IsAdmin] bit NOT NULL,
        [IsMuted] bit NOT NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        [AddedByUserId] bigint NOT NULL,
        [AddedOn] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_OrganizationGroupMembers] PRIMARY KEY ([OrganizationGroupMemberId]),
        CONSTRAINT [FK_OrganizationGroupMembers_OrganizationGroups_OrganizationGroupId] FOREIGN KEY ([OrganizationGroupId]) REFERENCES [OrganizationGroups] ([OrganizationGroupId]) ON DELETE CASCADE,
        CONSTRAINT [FK_OrganizationGroupMembers_TenantUsers_AddedByUserId] FOREIGN KEY ([AddedByUserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_OrganizationGroupMembers_TenantUsers_TenantUserId] FOREIGN KEY ([TenantUserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [AssignLicenses] (
        [AssignLicenseId] bigint NOT NULL IDENTITY,
        [TenantUserId] bigint NOT NULL,
        [SubscriptionId] bigint NOT NULL,
        [GroupId] int NULL,
        [IsActive] bit NULL DEFAULT CAST(1 AS bit),
        [AssignedOn] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_AssignLicenses] PRIMARY KEY ([AssignLicenseId]),
        CONSTRAINT [FK_AssignLicenses_Subscriptions_SubscriptionId] FOREIGN KEY ([SubscriptionId]) REFERENCES [Subscriptions] ([SubscriptionId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_AssignLicenses_TenantUsers_TenantUserId] FOREIGN KEY ([TenantUserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE TABLE [UserApplications] (
        [UserApplicationId] int NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [TenantId] int NOT NULL,
        [ProductId] int NOT NULL,
        [SubscriptionId] bigint NULL,
        [IsActive] bit NOT NULL DEFAULT CAST(1 AS bit),
        [InstalledAtUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_UserApplications] PRIMARY KEY ([UserApplicationId]),
        CONSTRAINT [FK_UserApplications_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [Products] ([ProductId]) ON DELETE CASCADE,
        CONSTRAINT [FK_UserApplications_Subscriptions_SubscriptionId] FOREIGN KEY ([SubscriptionId]) REFERENCES [Subscriptions] ([SubscriptionId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_UserApplications_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE CASCADE,
        CONSTRAINT [FK_UserApplications_Tenants_TenantId] FOREIGN KEY ([TenantId]) REFERENCES [Tenants] ([TenantId]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'IsActive', N'Name') AND [object_id] = OBJECT_ID(N'[AddressCountries]'))
        SET IDENTITY_INSERT [AddressCountries] ON;
    EXEC(N'INSERT INTO [AddressCountries] ([Id], [IsActive], [Name])
    VALUES (1, CAST(1 AS bit), N''India'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'IsActive', N'Name') AND [object_id] = OBJECT_ID(N'[AddressCountries]'))
        SET IDENTITY_INSERT [AddressCountries] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'ProductCategoryId', N'DownloadFiles', N'Image', N'IsActive', N'SoftwareFiles', N'SubcategoryId', N'Title', N'Tools', N'Type', N'WatchVideoLinks', N'WhatWeOffer') AND [object_id] = OBJECT_ID(N'[ProductCategories]'))
        SET IDENTITY_INSERT [ProductCategories] ON;
    EXEC(N'INSERT INTO [ProductCategories] ([ProductCategoryId], [DownloadFiles], [Image], [IsActive], [SoftwareFiles], [SubcategoryId], [Title], [Tools], [Type], [WatchVideoLinks], [WhatWeOffer])
    VALUES (1, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Video Intercom'', NULL, N''Product'', NULL, NULL),
    (2, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''LED Displays'', NULL, N''Product'', NULL, NULL),
    (3, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Networking'', NULL, N''Product'', NULL, NULL),
    (4, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Intelligent Traffic'', NULL, N''Product'', NULL, NULL),
    (5, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Security Inspection'', NULL, N''Product'', NULL, NULL),
    (6, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Radar'', NULL, N''Product'', NULL, NULL),
    (7, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''HiLook'', NULL, N''Product'', NULL, NULL),
    (8, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Turbo HD Products'', NULL, N''Product'', NULL, NULL),
    (9, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Speed Gates and Turnstiles'', NULL, N''Product'', NULL, NULL),
    (10, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Interactive Flat Panel Displays'', NULL, N''Product'', NULL, NULL),
    (11, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Thermal'', NULL, N''Product'', NULL, NULL),
    (12, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Portable Products'', NULL, N''Product'', NULL, NULL),
    (13, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Audio Products'', NULL, N''Product'', NULL, NULL),
    (14, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Premises Distribution System'', NULL, N''Product'', NULL, NULL),
    (15, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Accessories'', NULL, N''Product'', NULL, NULL),
    (16, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Access Control'', NULL, N''Product'', NULL, NULL),
    (17, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Alarm'', NULL, N''Product'', NULL, NULL),
    (18, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Display and Control'', NULL, N''Product'', NULL, NULL),
    (19, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Parking Management'', NULL, N''Product'', NULL, NULL),
    (20, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Onboard Security'', NULL, N''Product'', NULL, NULL),
    (21, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Sensing Products'', NULL, N''Product'', NULL, NULL),
    (22, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Software'', NULL, N''Product'', NULL, NULL),
    (23, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Fire Products'', NULL, N''Product'', NULL, NULL),
    (24, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Education'', NULL, N''Product'', NULL, NULL),
    (25, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Energy'', NULL, N''Product'', NULL, NULL),
    (26, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Logistics'', NULL, N''Product'', NULL, NULL),
    (27, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Manufacturing'', NULL, N''Software'', NULL, NULL),
    (28, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Public Transport'', NULL, N''Product'', NULL, NULL),
    (29, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Safe City'', NULL, N''Product'', NULL, NULL),
    (30, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Retail'', NULL, N''Product'', NULL, NULL),
    (31, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Traffic'', NULL, N''Product'', NULL, NULL),
    (32, NULL, NULL, CAST(1 AS bit), NULL, NULL, N''Healthcare'', NULL, N''Software'', NULL, NULL)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'ProductCategoryId', N'DownloadFiles', N'Image', N'IsActive', N'SoftwareFiles', N'SubcategoryId', N'Title', N'Tools', N'Type', N'WatchVideoLinks', N'WhatWeOffer') AND [object_id] = OBJECT_ID(N'[ProductCategories]'))
        SET IDENTITY_INSERT [ProductCategories] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'TenantTypeId', N'Code', N'IsActive', N'Name') AND [object_id] = OBJECT_ID(N'[TenantTypes]'))
        SET IDENTITY_INSERT [TenantTypes] ON;
    EXEC(N'INSERT INTO [TenantTypes] ([TenantTypeId], [Code], [IsActive], [Name])
    VALUES (1, N''ADMIN'', CAST(1 AS bit), N''Admin''),
    (2, N''USER'', CAST(1 AS bit), N''User''),
    (3, N''BUSINESS'', CAST(1 AS bit), N''Business'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'TenantTypeId', N'Code', N'IsActive', N'Name') AND [object_id] = OBJECT_ID(N'[TenantTypes]'))
        SET IDENTITY_INSERT [TenantTypes] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'TimeZoneId', N'IsActive', N'Name', N'UtcOffset') AND [object_id] = OBJECT_ID(N'[TimeZones]'))
        SET IDENTITY_INSERT [TimeZones] ON;
    EXEC(N'INSERT INTO [TimeZones] ([TimeZoneId], [IsActive], [Name], [UtcOffset])
    VALUES (1, CAST(1 AS bit), N''IST'', N''+05:30''),
    (2, CAST(1 AS bit), N''UTC'', N''+00:00''),
    (3, CAST(1 AS bit), N''PST'', N''-08:00'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'TimeZoneId', N'IsActive', N'Name', N'UtcOffset') AND [object_id] = OBJECT_ID(N'[TimeZones]'))
        SET IDENTITY_INSERT [TimeZones] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'UserId', N'CreatedBy', N'CreatedOn', N'FirstName', N'IsActive', N'LastName', N'TenantUserId') AND [object_id] = OBJECT_ID(N'[Users]'))
        SET IDENTITY_INSERT [Users] ON;
    EXEC(N'INSERT INTO [Users] ([UserId], [CreatedBy], [CreatedOn], [FirstName], [IsActive], [LastName], [TenantUserId])
    VALUES (CAST(1 AS bigint), CAST(1 AS bigint), ''1970-01-01T00:00:00.0000000Z'', N''Prista'', CAST(1 AS bit), N''Admin'', CAST(1 AS bigint)),
    (CAST(2 AS bigint), CAST(1 AS bigint), ''1970-01-01T00:00:00.0000000Z'', N''Prista'', CAST(1 AS bit), N''Admin Two'', CAST(2 AS bigint)),
    (CAST(3 AS bigint), CAST(1 AS bigint), ''1970-01-01T00:00:00.0000000Z'', N''Prista'', CAST(1 AS bit), N''Admin Three'', CAST(3 AS bigint))');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'UserId', N'CreatedBy', N'CreatedOn', N'FirstName', N'IsActive', N'LastName', N'TenantUserId') AND [object_id] = OBJECT_ID(N'[Users]'))
        SET IDENTITY_INSERT [Users] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'TenantId', N'ContactName', N'CountryId', N'CreatedAtUtc', N'Dbname', N'Dbpassword', N'Dbserver', N'Dbusername', N'Email', N'IsActive', N'Name', N'Organization', N'Phone', N'Slug', N'TenantGuid', N'TenantTypeId') AND [object_id] = OBJECT_ID(N'[Tenants]'))
        SET IDENTITY_INSERT [Tenants] ON;
    EXEC(N'INSERT INTO [Tenants] ([TenantId], [ContactName], [CountryId], [CreatedAtUtc], [Dbname], [Dbpassword], [Dbserver], [Dbusername], [Email], [IsActive], [Name], [Organization], [Phone], [Slug], [TenantGuid], [TenantTypeId])
    VALUES (1, N''Prista Tech Admin'', 1, ''1970-01-01T00:00:00.0000000Z'', N''ECOM'', N''sha256:e2186dbdb1bb4193608605e84f33208765b5693b55edd4f730a719a100eeea6f'', N''localhost'', N''sa'', N''admin@pristatech.com'', CAST(1 AS bit), N''PristaTech'', N''PristaTech'', NULL, N''pristatech'', ''11111111-1111-1111-1111-111111111111'', 1)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'TenantId', N'ContactName', N'CountryId', N'CreatedAtUtc', N'Dbname', N'Dbpassword', N'Dbserver', N'Dbusername', N'Email', N'IsActive', N'Name', N'Organization', N'Phone', N'Slug', N'TenantGuid', N'TenantTypeId') AND [object_id] = OBJECT_ID(N'[Tenants]'))
        SET IDENTITY_INSERT [Tenants] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'UserId', N'AlternateEmailId', N'BlockReason', N'BlockedAtUtc', N'CountryId', N'CreatedOn', N'DeactivatedAtUtc', N'DeactivationReason', N'DeleteReason', N'DeleteRequestedAtUtc', N'DeleteScheduledAtUtc', N'DeletedAtUtc', N'DisplayName', N'EmployeeId', N'FirstName', N'IsActive', N'IsAdmin', N'IsEmailVerified', N'LastLoginAtUtc', N'LastName', N'Password', N'Phone', N'Photo', N'TenantId', N'TimeZoneId', N'TwoFactorMethod', N'TwoFactorSecret', N'UserName') AND [object_id] = OBJECT_ID(N'[TenantUsers]'))
        SET IDENTITY_INSERT [TenantUsers] ON;
    EXEC(N'INSERT INTO [TenantUsers] ([UserId], [AlternateEmailId], [BlockReason], [BlockedAtUtc], [CountryId], [CreatedOn], [DeactivatedAtUtc], [DeactivationReason], [DeleteReason], [DeleteRequestedAtUtc], [DeleteScheduledAtUtc], [DeletedAtUtc], [DisplayName], [EmployeeId], [FirstName], [IsActive], [IsAdmin], [IsEmailVerified], [LastLoginAtUtc], [LastName], [Password], [Phone], [Photo], [TenantId], [TimeZoneId], [TwoFactorMethod], [TwoFactorSecret], [UserName])
    VALUES (CAST(1 AS bigint), NULL, NULL, NULL, NULL, ''1970-01-01T00:00:00.0000000Z'', NULL, NULL, NULL, NULL, NULL, NULL, N''Prista Admin'', NULL, N''Prista'', CAST(1 AS bit), CAST(1 AS bit), CAST(1 AS bit), NULL, N''Admin'', N''sha256:6f2cb9dd8f4b65e24e1c3f3fa5bc57982349237f11abceacd45bbcb74d621c25'', NULL, NULL, 1, NULL, NULL, NULL, N''admin@pristatech.com''),
    (CAST(2 AS bigint), NULL, NULL, NULL, NULL, ''1970-01-01T00:00:00.0000000Z'', NULL, NULL, NULL, NULL, NULL, NULL, N''Prista Admin Two'', NULL, N''Prista'', CAST(1 AS bit), CAST(1 AS bit), CAST(1 AS bit), NULL, N''Admin Two'', N''sha256:6f2cb9dd8f4b65e24e1c3f3fa5bc57982349237f11abceacd45bbcb74d621c25'', NULL, NULL, 1, NULL, NULL, NULL, N''admin2@pristatech.com''),
    (CAST(3 AS bigint), NULL, NULL, NULL, NULL, ''1970-01-01T00:00:00.0000000Z'', NULL, NULL, NULL, NULL, NULL, NULL, N''Prista Admin Three'', NULL, N''Prista'', CAST(1 AS bit), CAST(1 AS bit), CAST(1 AS bit), NULL, N''Admin Three'', N''sha256:6f2cb9dd8f4b65e24e1c3f3fa5bc57982349237f11abceacd45bbcb74d621c25'', NULL, NULL, 1, NULL, NULL, NULL, N''admin3@pristatech.com'')');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'UserId', N'AlternateEmailId', N'BlockReason', N'BlockedAtUtc', N'CountryId', N'CreatedOn', N'DeactivatedAtUtc', N'DeactivationReason', N'DeleteReason', N'DeleteRequestedAtUtc', N'DeleteScheduledAtUtc', N'DeletedAtUtc', N'DisplayName', N'EmployeeId', N'FirstName', N'IsActive', N'IsAdmin', N'IsEmailVerified', N'LastLoginAtUtc', N'LastName', N'Password', N'Phone', N'Photo', N'TenantId', N'TimeZoneId', N'TwoFactorMethod', N'TwoFactorSecret', N'UserName') AND [object_id] = OBJECT_ID(N'[TenantUsers]'))
        SET IDENTITY_INSERT [TenantUsers] OFF;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_AddressCountries_Name] ON [AddressCountries] ([Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_AddressStates_CountryId_Name] ON [AddressStates] ([CountryId], [Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AssignLicenses_GroupId] ON [AssignLicenses] ([GroupId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AssignLicenses_SubscriptionId] ON [AssignLicenses] ([SubscriptionId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_AssignLicenses_TenantUserId_SubscriptionId] ON [AssignLicenses] ([TenantUserId], [SubscriptionId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_CareerSubmissions_CreatedAtUtc] ON [CareerSubmissions] ([CreatedAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_CareerSubmissions_IsRead] ON [CareerSubmissions] ([IsRead]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_CartItems_CartId_ProductId] ON [CartItems] ([CartId], [ProductId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_CartItems_ProductId] ON [CartItems] ([ProductId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Carts_UserId] ON [Carts] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Departments_Name] ON [Departments] ([Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Designations_Name] ON [Designations] ([Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Devices_CreatedBy] ON [Devices] ([CreatedBy]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Devices_Uid] ON [Devices] ([Uid]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Employees_CountryId] ON [Employees] ([CountryId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Employees_CreatedBy] ON [Employees] ([CreatedBy]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Employees_DepartmentId] ON [Employees] ([DepartmentId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Employees_DesignationId] ON [Employees] ([DesignationId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Employees_EmpCode] ON [Employees] ([EmpCode]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Employees_LocationId] ON [Employees] ([LocationId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Employees_ModifiedBy] ON [Employees] ([ModifiedBy]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Employees_PrimaryEmail] ON [Employees] ([PrimaryEmail]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Employees_StateId] ON [Employees] ([StateId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Employees_TimeZoneId] ON [Employees] ([TimeZoneId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Locations_CountryId] ON [Locations] ([CountryId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Locations_Name] ON [Locations] ([Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Locations_StateId] ON [Locations] ([StateId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_LoginActivities_UserId] ON [LoginActivities] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrderCancellationRequests_OrderId] ON [OrderCancellationRequests] ([OrderId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrderCancellationRequests_ReviewedByUserId] ON [OrderCancellationRequests] ([ReviewedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrderCancellationRequests_UserId] ON [OrderCancellationRequests] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_OrderItems_OrderId_ProductId] ON [OrderItems] ([OrderId], [ProductId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrderItems_ProductId] ON [OrderItems] ([ProductId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Orders_CreatedAtUtc] ON [Orders] ([CreatedAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Orders_Status] ON [Orders] ([Status]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Orders_UserId] ON [Orders] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrganizationGroupChatMessages_OrganizationGroupId_CreatedAtUtc] ON [OrganizationGroupChatMessages] ([OrganizationGroupId], [CreatedAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrganizationGroupChatMessages_SenderUserId] ON [OrganizationGroupChatMessages] ([SenderUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrganizationGroupMembers_AddedByUserId] ON [OrganizationGroupMembers] ([AddedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_OrganizationGroupMembers_OrganizationGroupId_TenantUserId] ON [OrganizationGroupMembers] ([OrganizationGroupId], [TenantUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrganizationGroupMembers_TenantUserId] ON [OrganizationGroupMembers] ([TenantUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OrganizationGroups_CreatedByUserId] ON [OrganizationGroups] ([CreatedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_OrganizationGroups_TenantId_Name] ON [OrganizationGroups] ([TenantId], [Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_PasswordResets_UserId] ON [PasswordResets] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_PaymentTransactions_OrderId] ON [PaymentTransactions] ([OrderId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_PaymentTransactions_ProviderOrderId] ON [PaymentTransactions] ([ProviderOrderId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ProductCategories_Title] ON [ProductCategories] ([Title]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ProductImages_ProductId_SortOrder] ON [ProductImages] ([ProductId], [SortOrder]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ProductPlans_ProductId_DurationInMonths] ON [ProductPlans] ([ProductId], [DurationInMonths]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ProductReviews_ProductId_CreatedAtUtc] ON [ProductReviews] ([ProductId], [CreatedAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Products_ProductCategoryId] ON [Products] ([ProductCategoryId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Products_SubcategoryId] ON [Products] ([SubcategoryId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Products_Title] ON [Products] ([Title]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ProductSubcategories_ProductCategoryId_Title] ON [ProductSubcategories] ([ProductCategoryId], [Title]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Subscriptions_CreatedBy] ON [Subscriptions] ([CreatedBy]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Subscriptions_PaymentId] ON [Subscriptions] ([PaymentId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Subscriptions_ProductId] ON [Subscriptions] ([ProductId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Subscriptions_ProductPlanId] ON [Subscriptions] ([ProductPlanId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Subscriptions_TenantId] ON [Subscriptions] ([TenantId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_TenantAddresses_CountryId] ON [TenantAddresses] ([CountryId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_TenantAddresses_StateId] ON [TenantAddresses] ([StateId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_TenantAddresses_TenantId] ON [TenantAddresses] ([TenantId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Tenants_CountryId] ON [Tenants] ([CountryId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Tenants_Slug] ON [Tenants] ([Slug]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Tenants_TenantTypeId] ON [Tenants] ([TenantTypeId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_TenantTypes_Code] ON [TenantTypes] ([Code]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_TenantUsers_CountryId] ON [TenantUsers] ([CountryId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_TenantUsers_EmployeeId] ON [TenantUsers] ([EmployeeId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_TenantUsers_TenantId_UserName] ON [TenantUsers] ([TenantId], [UserName]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_TenantUsers_TimeZoneId] ON [TenantUsers] ([TimeZoneId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_UserAddresses_CountryId] ON [UserAddresses] ([CountryId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_UserAddresses_StateId] ON [UserAddresses] ([StateId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_UserAddresses_UserId] ON [UserAddresses] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_UserAddresses_UserId_IsDefault] ON [UserAddresses] ([UserId], [IsDefault]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_UserApplications_ProductId] ON [UserApplications] ([ProductId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_UserApplications_SubscriptionId] ON [UserApplications] ([SubscriptionId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_UserApplications_TenantId_UserId_ProductId] ON [UserApplications] ([TenantId], [UserId], [ProductId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_UserApplications_UserId] ON [UserApplications] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_UserInvites_UserId] ON [UserInvites] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_UserNotifications_UserId_IsRead_CreatedAtUtc] ON [UserNotifications] ([UserId], [IsRead], [CreatedAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Users_TenantUserId] ON [Users] ([TenantUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_UserTwoFactorCodes_ChallengeToken] ON [UserTwoFactorCodes] ([ChallengeToken]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_UserTwoFactorCodes_UserId_Method_IsUsed] ON [UserTwoFactorCodes] ([UserId], [Method], [IsUsed]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Variables_CreatedBy] ON [Variables] ([CreatedBy]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Variables_DeviceId_Name] ON [Variables] ([DeviceId], [Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260713085248_InitialCreate'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260713085248_InitialCreate', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260716130108_AddTenantUserDeleteConfirm'
)
BEGIN
    ALTER TABLE [TenantUsers] ADD [DeleteConfirm] bit NOT NULL DEFAULT CAST(0 AS bit);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260716130108_AddTenantUserDeleteConfirm'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260716130108_AddTenantUserDeleteConfirm', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260730180829_RemoveGroupChat'
)
BEGIN
    DROP TABLE [OrganizationGroupChatMessages];
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260730180829_RemoveGroupChat'
)
BEGIN
    DECLARE @var0 sysname;
    SELECT @var0 = [d].[name]
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[OrganizationGroups]') AND [c].[name] = N'OnlyAdminsCanPost');
    IF @var0 IS NOT NULL EXEC(N'ALTER TABLE [OrganizationGroups] DROP CONSTRAINT [' + @var0 + '];');
    ALTER TABLE [OrganizationGroups] DROP COLUMN [OnlyAdminsCanPost];
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260730180829_RemoveGroupChat'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260730180829_RemoveGroupChat', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260731120000_DropWorkspaceChatStorage'
)
BEGIN
    IF OBJECT_ID(N'dbo.WorkspaceChatMessages', N'U') IS NOT NULL DROP TABLE dbo.WorkspaceChatMessages;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260731120000_DropWorkspaceChatStorage'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260731120000_DropWorkspaceChatStorage', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260731123000_CreateWorkspaceChatStorage'
)
BEGIN
    CREATE TABLE [WorkspaceChatMessages] (
        [WorkspaceChatMessageId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [OrganizationGroupId] int NOT NULL,
        [SenderUserId] bigint NOT NULL,
        [Body] nvarchar(4000) NOT NULL,
        [MessageType] nvarchar(24) NOT NULL,
        [AttachmentUrl] nvarchar(1000) NULL,
        [AttachmentName] nvarchar(260) NULL,
        [CallType] nvarchar(20) NULL,
        [CallStatus] nvarchar(24) NULL,
        [SentAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        [EditedAtUtc] datetime2 NULL,
        [IsRead] bit NOT NULL DEFAULT CAST(0 AS bit),
        CONSTRAINT [PK_WorkspaceChatMessages] PRIMARY KEY ([WorkspaceChatMessageId]),
        CONSTRAINT [FK_WorkspaceChatMessages_Tenants_TenantId] FOREIGN KEY ([TenantId]) REFERENCES [Tenants] ([TenantId]) ON DELETE CASCADE,
        CONSTRAINT [FK_WorkspaceChatMessages_TenantUsers_SenderUserId] FOREIGN KEY ([SenderUserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_WorkspaceChatMessages_OrganizationGroups_OrganizationGroupId] FOREIGN KEY ([OrganizationGroupId]) REFERENCES [OrganizationGroups] ([OrganizationGroupId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260731123000_CreateWorkspaceChatStorage'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatMessages_TenantId_OrganizationGroupId_SentAtUtc] ON [WorkspaceChatMessages] ([TenantId], [OrganizationGroupId], [SentAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260731123000_CreateWorkspaceChatStorage'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatMessages_SenderUserId] ON [WorkspaceChatMessages] ([SenderUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260731123000_CreateWorkspaceChatStorage'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatMessages_OrganizationGroupId] ON [WorkspaceChatMessages] ([OrganizationGroupId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260731123000_CreateWorkspaceChatStorage'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260731123000_CreateWorkspaceChatStorage', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801174356_AddWorkspaceChatCollaboration'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [IsPinned] bit NOT NULL DEFAULT CAST(0 AS bit);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801174356_AddWorkspaceChatCollaboration'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [ReplyToMessageId] bigint NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801174356_AddWorkspaceChatCollaboration'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [ReplyPreview] nvarchar(240) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801174356_AddWorkspaceChatCollaboration'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [ReplySenderName] nvarchar(160) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801174356_AddWorkspaceChatCollaboration'
)
BEGIN
    CREATE TABLE [WorkspaceChatReactions] (
        [WorkspaceChatReactionId] bigint NOT NULL IDENTITY,
        [WorkspaceChatMessageId] bigint NOT NULL,
        [UserId] bigint NOT NULL,
        [Emoji] nvarchar(16) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatReactions] PRIMARY KEY ([WorkspaceChatReactionId]),
        CONSTRAINT [FK_WorkspaceChatReactions_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]),
        CONSTRAINT [FK_WorkspaceChatReactions_WorkspaceChatMessages_WorkspaceChatMessageId] FOREIGN KEY ([WorkspaceChatMessageId]) REFERENCES [WorkspaceChatMessages] ([WorkspaceChatMessageId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801174356_AddWorkspaceChatCollaboration'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatReactions_UserId] ON [WorkspaceChatReactions] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801174356_AddWorkspaceChatCollaboration'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatReactions_WorkspaceChatMessageId_UserId_Emoji] ON [WorkspaceChatReactions] ([WorkspaceChatMessageId], [UserId], [Emoji]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801174356_AddWorkspaceChatCollaboration'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801174356_AddWorkspaceChatCollaboration', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE TABLE [WorkspaceChatBlocks] (
        [WorkspaceChatBlockId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [UserId] bigint NOT NULL,
        [BlockedUserId] bigint NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatBlocks] PRIMARY KEY ([WorkspaceChatBlockId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE TABLE [WorkspaceChatPreferences] (
        [WorkspaceChatPreferenceId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [OrganizationGroupId] int NOT NULL,
        [UserId] bigint NOT NULL,
        [IsMuted] bit NOT NULL,
        [IsArchived] bit NOT NULL,
        [IsPinned] bit NOT NULL,
        [ClearBeforeUtc] datetime2 NULL,
        [DisappearingMessagesHours] int NULL,
        CONSTRAINT [PK_WorkspaceChatPreferences] PRIMARY KEY ([WorkspaceChatPreferenceId]),
        CONSTRAINT [FK_WorkspaceChatPreferences_OrganizationGroups_OrganizationGroupId] FOREIGN KEY ([OrganizationGroupId]) REFERENCES [OrganizationGroups] ([OrganizationGroupId]),
        CONSTRAINT [FK_WorkspaceChatPreferences_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]),
        CONSTRAINT [FK_WorkspaceChatPreferences_Tenants_TenantId] FOREIGN KEY ([TenantId]) REFERENCES [Tenants] ([TenantId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE TABLE [WorkspaceChatReadReceipts] (
        [WorkspaceChatReadReceiptId] bigint NOT NULL IDENTITY,
        [WorkspaceChatMessageId] bigint NOT NULL,
        [UserId] bigint NOT NULL,
        [ReadAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatReadReceipts] PRIMARY KEY ([WorkspaceChatReadReceiptId]),
        CONSTRAINT [FK_WorkspaceChatReadReceipts_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]),
        CONSTRAINT [FK_WorkspaceChatReadReceipts_WorkspaceChatMessages_WorkspaceChatMessageId] FOREIGN KEY ([WorkspaceChatMessageId]) REFERENCES [WorkspaceChatMessages] ([WorkspaceChatMessageId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE TABLE [WorkspaceChatReports] (
        [WorkspaceChatReportId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [OrganizationGroupId] int NOT NULL,
        [ReporterUserId] bigint NOT NULL,
        [ReportedUserId] bigint NOT NULL,
        [WorkspaceChatMessageId] bigint NULL,
        [Reason] nvarchar(500) NOT NULL,
        [Status] nvarchar(24) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatReports] PRIMARY KEY ([WorkspaceChatReportId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE TABLE [WorkspaceChatStars] (
        [WorkspaceChatStarId] bigint NOT NULL IDENTITY,
        [WorkspaceChatMessageId] bigint NOT NULL,
        [UserId] bigint NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatStars] PRIMARY KEY ([WorkspaceChatStarId]),
        CONSTRAINT [FK_WorkspaceChatStars_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]),
        CONSTRAINT [FK_WorkspaceChatStars_WorkspaceChatMessages_WorkspaceChatMessageId] FOREIGN KEY ([WorkspaceChatMessageId]) REFERENCES [WorkspaceChatMessages] ([WorkspaceChatMessageId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatBlocks_UserId_BlockedUserId] ON [WorkspaceChatBlocks] ([UserId], [BlockedUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatPreferences_OrganizationGroupId_UserId] ON [WorkspaceChatPreferences] ([OrganizationGroupId], [UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatPreferences_TenantId] ON [WorkspaceChatPreferences] ([TenantId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatPreferences_UserId] ON [WorkspaceChatPreferences] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatReadReceipts_UserId] ON [WorkspaceChatReadReceipts] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatReadReceipts_WorkspaceChatMessageId_UserId] ON [WorkspaceChatReadReceipts] ([WorkspaceChatMessageId], [UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatReports_TenantId_Status_CreatedAtUtc] ON [WorkspaceChatReports] ([TenantId], [Status], [CreatedAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatStars_UserId] ON [WorkspaceChatStars] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatStars_WorkspaceChatMessageId_UserId] ON [WorkspaceChatStars] ([WorkspaceChatMessageId], [UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801175804_AddWorkspaceChatUserStateAndModeration'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801175804_AddWorkspaceChatUserStateAndModeration', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801180913_AddWorkspaceChatPollsAndTasks'
)
BEGIN
    CREATE TABLE [WorkspaceChatPolls] (
        [WorkspaceChatPollId] bigint NOT NULL IDENTITY,
        [WorkspaceChatMessageId] bigint NOT NULL,
        [Question] nvarchar(500) NOT NULL,
        [AllowsMultiple] bit NOT NULL,
        CONSTRAINT [PK_WorkspaceChatPolls] PRIMARY KEY ([WorkspaceChatPollId]),
        CONSTRAINT [FK_WorkspaceChatPolls_WorkspaceChatMessages_WorkspaceChatMessageId] FOREIGN KEY ([WorkspaceChatMessageId]) REFERENCES [WorkspaceChatMessages] ([WorkspaceChatMessageId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801180913_AddWorkspaceChatPollsAndTasks'
)
BEGIN
    CREATE TABLE [WorkspaceChatTasks] (
        [WorkspaceChatTaskId] bigint NOT NULL IDENTITY,
        [WorkspaceChatMessageId] bigint NOT NULL,
        [Title] nvarchar(240) NOT NULL,
        [Description] nvarchar(2000) NULL,
        [DueAtUtc] datetime2 NULL,
        [AssignedUserId] bigint NULL,
        [Status] nvarchar(24) NOT NULL,
        [CompletedAtUtc] datetime2 NULL,
        CONSTRAINT [PK_WorkspaceChatTasks] PRIMARY KEY ([WorkspaceChatTaskId]),
        CONSTRAINT [FK_WorkspaceChatTasks_WorkspaceChatMessages_WorkspaceChatMessageId] FOREIGN KEY ([WorkspaceChatMessageId]) REFERENCES [WorkspaceChatMessages] ([WorkspaceChatMessageId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801180913_AddWorkspaceChatPollsAndTasks'
)
BEGIN
    CREATE TABLE [WorkspaceChatPollOptions] (
        [WorkspaceChatPollOptionId] bigint NOT NULL IDENTITY,
        [WorkspaceChatPollId] bigint NOT NULL,
        [Text] nvarchar(240) NOT NULL,
        [SortOrder] int NOT NULL,
        CONSTRAINT [PK_WorkspaceChatPollOptions] PRIMARY KEY ([WorkspaceChatPollOptionId]),
        CONSTRAINT [FK_WorkspaceChatPollOptions_WorkspaceChatPolls_WorkspaceChatPollId] FOREIGN KEY ([WorkspaceChatPollId]) REFERENCES [WorkspaceChatPolls] ([WorkspaceChatPollId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801180913_AddWorkspaceChatPollsAndTasks'
)
BEGIN
    CREATE TABLE [WorkspaceChatPollVotes] (
        [WorkspaceChatPollVoteId] bigint NOT NULL IDENTITY,
        [WorkspaceChatPollOptionId] bigint NOT NULL,
        [UserId] bigint NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatPollVotes] PRIMARY KEY ([WorkspaceChatPollVoteId]),
        CONSTRAINT [FK_WorkspaceChatPollVotes_WorkspaceChatPollOptions_WorkspaceChatPollOptionId] FOREIGN KEY ([WorkspaceChatPollOptionId]) REFERENCES [WorkspaceChatPollOptions] ([WorkspaceChatPollOptionId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801180913_AddWorkspaceChatPollsAndTasks'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatPollOptions_WorkspaceChatPollId_SortOrder] ON [WorkspaceChatPollOptions] ([WorkspaceChatPollId], [SortOrder]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801180913_AddWorkspaceChatPollsAndTasks'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatPolls_WorkspaceChatMessageId] ON [WorkspaceChatPolls] ([WorkspaceChatMessageId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801180913_AddWorkspaceChatPollsAndTasks'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatPollVotes_WorkspaceChatPollOptionId_UserId] ON [WorkspaceChatPollVotes] ([WorkspaceChatPollOptionId], [UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801180913_AddWorkspaceChatPollsAndTasks'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatTasks_WorkspaceChatMessageId] ON [WorkspaceChatTasks] ([WorkspaceChatMessageId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801180913_AddWorkspaceChatPollsAndTasks'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801180913_AddWorkspaceChatPollsAndTasks', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801181344_AddWorkspaceChatScheduledDelivery'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [DeliveredAtUtc] datetime2 NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801181344_AddWorkspaceChatScheduledDelivery'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [IsSilent] bit NOT NULL DEFAULT CAST(0 AS bit);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801181344_AddWorkspaceChatScheduledDelivery'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [ScheduledForUtc] datetime2 NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801181344_AddWorkspaceChatScheduledDelivery'
)
BEGIN
    UPDATE [WorkspaceChatMessages] SET [DeliveredAtUtc] = [SentAtUtc] WHERE [DeliveredAtUtc] IS NULL AND [ScheduledForUtc] IS NULL
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801181344_AddWorkspaceChatScheduledDelivery'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatMessages_DeliveredAtUtc_ScheduledForUtc] ON [WorkspaceChatMessages] ([DeliveredAtUtc], [ScheduledForUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801181344_AddWorkspaceChatScheduledDelivery'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801181344_AddWorkspaceChatScheduledDelivery', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801182415_AddWorkspaceChatCallAttendance'
)
BEGIN
    CREATE TABLE [WorkspaceChatCallSessions] (
        [WorkspaceChatCallSessionId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [OrganizationGroupId] int NOT NULL,
        [HostUserId] bigint NOT NULL,
        [CallType] nvarchar(20) NOT NULL,
        [Status] nvarchar(24) NOT NULL,
        [StartedAtUtc] datetime2 NOT NULL,
        [EndedAtUtc] datetime2 NULL,
        CONSTRAINT [PK_WorkspaceChatCallSessions] PRIMARY KEY ([WorkspaceChatCallSessionId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801182415_AddWorkspaceChatCallAttendance'
)
BEGIN
    CREATE TABLE [WorkspaceChatCallParticipants] (
        [WorkspaceChatCallParticipantId] bigint NOT NULL IDENTITY,
        [WorkspaceChatCallSessionId] bigint NOT NULL,
        [UserId] bigint NOT NULL,
        [ConnectionId] nvarchar(160) NOT NULL,
        [IsCoHost] bit NOT NULL,
        [JoinedAtUtc] datetime2 NOT NULL,
        [LeftAtUtc] datetime2 NULL,
        CONSTRAINT [PK_WorkspaceChatCallParticipants] PRIMARY KEY ([WorkspaceChatCallParticipantId]),
        CONSTRAINT [FK_WorkspaceChatCallParticipants_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]),
        CONSTRAINT [FK_WorkspaceChatCallParticipants_WorkspaceChatCallSessions_WorkspaceChatCallSessionId] FOREIGN KEY ([WorkspaceChatCallSessionId]) REFERENCES [WorkspaceChatCallSessions] ([WorkspaceChatCallSessionId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801182415_AddWorkspaceChatCallAttendance'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatCallParticipants_UserId] ON [WorkspaceChatCallParticipants] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801182415_AddWorkspaceChatCallAttendance'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatCallParticipants_WorkspaceChatCallSessionId_ConnectionId] ON [WorkspaceChatCallParticipants] ([WorkspaceChatCallSessionId], [ConnectionId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801182415_AddWorkspaceChatCallAttendance'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatCallSessions_OrganizationGroupId_StartedAtUtc] ON [WorkspaceChatCallSessions] ([OrganizationGroupId], [StartedAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801182415_AddWorkspaceChatCallAttendance'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801182415_AddWorkspaceChatCallAttendance', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801183318_AddWorkspaceChatWaitingRoomSecurity'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [PasswordHash] nvarchar(128) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801183318_AddWorkspaceChatWaitingRoomSecurity'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [WaitingRoomEnabled] bit NOT NULL DEFAULT CAST(0 AS bit);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801183318_AddWorkspaceChatWaitingRoomSecurity'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallParticipants] ADD [AdmissionStatus] nvarchar(24) NOT NULL DEFAULT N'';
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801183318_AddWorkspaceChatWaitingRoomSecurity'
)
BEGIN
    UPDATE WorkspaceChatCallParticipants SET AdmissionStatus = 'admitted' WHERE AdmissionStatus = '';
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801183318_AddWorkspaceChatWaitingRoomSecurity'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801183318_AddWorkspaceChatWaitingRoomSecurity', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801183853_AddWorkspaceChatAutomations'
)
BEGIN
    CREATE TABLE [WorkspaceChatAutomations] (
        [WorkspaceChatAutomationId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [OrganizationGroupId] int NOT NULL,
        [CreatedByUserId] bigint NOT NULL,
        [Name] nvarchar(120) NOT NULL,
        [SecretHash] nvarchar(64) NOT NULL,
        [IsActive] bit NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatAutomations] PRIMARY KEY ([WorkspaceChatAutomationId]),
        CONSTRAINT [FK_WorkspaceChatAutomations_OrganizationGroups_OrganizationGroupId] FOREIGN KEY ([OrganizationGroupId]) REFERENCES [OrganizationGroups] ([OrganizationGroupId]) ON DELETE CASCADE,
        CONSTRAINT [FK_WorkspaceChatAutomations_TenantUsers_CreatedByUserId] FOREIGN KEY ([CreatedByUserId]) REFERENCES [TenantUsers] ([UserId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801183853_AddWorkspaceChatAutomations'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatAutomations_CreatedByUserId] ON [WorkspaceChatAutomations] ([CreatedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801183853_AddWorkspaceChatAutomations'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatAutomations_OrganizationGroupId_Name] ON [WorkspaceChatAutomations] ([OrganizationGroupId], [Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801183853_AddWorkspaceChatAutomations'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801183853_AddWorkspaceChatAutomations', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185115_AddWorkspaceChatMediaAlbumsAndVersions'
)
BEGIN
    DROP INDEX [IX_WorkspaceChatMessages_OrganizationGroupId] ON [WorkspaceChatMessages];
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185115_AddWorkspaceChatMediaAlbumsAndVersions'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [AlbumId] uniqueidentifier NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185115_AddWorkspaceChatMediaAlbumsAndVersions'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [FileThreadId] uniqueidentifier NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185115_AddWorkspaceChatMediaAlbumsAndVersions'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [FileVersion] int NOT NULL DEFAULT 1;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185115_AddWorkspaceChatMediaAlbumsAndVersions'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [PreviousVersionMessageId] bigint NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185115_AddWorkspaceChatMediaAlbumsAndVersions'
)
BEGIN
    UPDATE WorkspaceChatMessages SET FileThreadId = NEWID(), FileVersion = 1 WHERE AttachmentUrl IS NOT NULL AND FileThreadId IS NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185115_AddWorkspaceChatMediaAlbumsAndVersions'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatMessages_OrganizationGroupId_FileThreadId_FileVersion] ON [WorkspaceChatMessages] ([OrganizationGroupId], [FileThreadId], [FileVersion]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185115_AddWorkspaceChatMediaAlbumsAndVersions'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801185115_AddWorkspaceChatMediaAlbumsAndVersions', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185928_AddWorkspaceChatBreakoutRooms'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [BreakoutRoomsJson] nvarchar(2000) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185928_AddWorkspaceChatBreakoutRooms'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallParticipants] ADD [RoomName] nvarchar(80) NOT NULL DEFAULT N'main';
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801185928_AddWorkspaceChatBreakoutRooms'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801185928_AddWorkspaceChatBreakoutRooms', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801190346_AddOrganizationGroupCommunities'
)
BEGIN
    ALTER TABLE [OrganizationGroups] ADD [ParentOrganizationGroupId] int NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801190346_AddOrganizationGroupCommunities'
)
BEGIN
    CREATE INDEX [IX_OrganizationGroups_ParentOrganizationGroupId] ON [OrganizationGroups] ([ParentOrganizationGroupId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801190346_AddOrganizationGroupCommunities'
)
BEGIN
    ALTER TABLE [OrganizationGroups] ADD CONSTRAINT [FK_OrganizationGroups_OrganizationGroups_ParentOrganizationGroupId] FOREIGN KEY ([ParentOrganizationGroupId]) REFERENCES [OrganizationGroups] ([OrganizationGroupId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801190346_AddOrganizationGroupCommunities'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801190346_AddOrganizationGroupCommunities', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801190940_AddWorkspaceChatNotificationsAndAudit'
)
BEGIN
    ALTER TABLE [WorkspaceChatPreferences] ADD [NotificationLevel] nvarchar(20) NOT NULL DEFAULT N'all';
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801190940_AddWorkspaceChatNotificationsAndAudit'
)
BEGIN
    ALTER TABLE [WorkspaceChatPreferences] ADD [NotificationSound] nvarchar(32) NOT NULL DEFAULT N'default';
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801190940_AddWorkspaceChatNotificationsAndAudit'
)
BEGIN
    ALTER TABLE [WorkspaceChatPreferences] ADD [ShowNotificationPreview] bit NOT NULL DEFAULT CAST(1 AS bit);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801190940_AddWorkspaceChatNotificationsAndAudit'
)
BEGIN
    CREATE TABLE [WorkspaceChatAuditEvents] (
        [WorkspaceChatAuditEventId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [OrganizationGroupId] int NULL,
        [ActorUserId] bigint NOT NULL,
        [WorkspaceChatMessageId] bigint NULL,
        [Action] nvarchar(80) NOT NULL,
        [Details] nvarchar(1000) NULL,
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatAuditEvents] PRIMARY KEY ([WorkspaceChatAuditEventId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801190940_AddWorkspaceChatNotificationsAndAudit'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatAuditEvents_TenantId_OrganizationGroupId_CreatedAtUtc] ON [WorkspaceChatAuditEvents] ([TenantId], [OrganizationGroupId], [CreatedAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801190940_AddWorkspaceChatNotificationsAndAudit'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801190940_AddWorkspaceChatNotificationsAndAudit', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801192605_AddWorkspaceChatWiki'
)
BEGIN
    CREATE TABLE [WorkspaceChatWikiPages] (
        [WorkspaceChatWikiPageId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [OrganizationGroupId] int NOT NULL,
        [Title] nvarchar(160) NOT NULL,
        [Body] nvarchar(max) NOT NULL,
        [Version] int NOT NULL DEFAULT 1,
        [UpdatedByUserId] bigint NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        [UpdatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatWikiPages] PRIMARY KEY ([WorkspaceChatWikiPageId]),
        CONSTRAINT [FK_WorkspaceChatWikiPages_OrganizationGroups_OrganizationGroupId] FOREIGN KEY ([OrganizationGroupId]) REFERENCES [OrganizationGroups] ([OrganizationGroupId]) ON DELETE CASCADE,
        CONSTRAINT [FK_WorkspaceChatWikiPages_TenantUsers_UpdatedByUserId] FOREIGN KEY ([UpdatedByUserId]) REFERENCES [TenantUsers] ([UserId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801192605_AddWorkspaceChatWiki'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatWikiPages_OrganizationGroupId_Title] ON [WorkspaceChatWikiPages] ([OrganizationGroupId], [Title]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801192605_AddWorkspaceChatWiki'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatWikiPages_UpdatedByUserId] ON [WorkspaceChatWikiPages] ([UpdatedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801192605_AddWorkspaceChatWiki'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801192605_AddWorkspaceChatWiki', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801193830_AddWorkspaceChatWebinarMode'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [MeetingMode] nvarchar(20) NOT NULL DEFAULT N'meeting';
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801193830_AddWorkspaceChatWebinarMode'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801193830_AddWorkspaceChatWebinarMode', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801194951_AddWorkspaceChatOfflineIdempotency'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [ClientMessageId] uniqueidentifier NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801194951_AddWorkspaceChatOfflineIdempotency'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_WorkspaceChatMessages_TenantId_SenderUserId_ClientMessageId] ON [WorkspaceChatMessages] ([TenantId], [SenderUserId], [ClientMessageId]) WHERE [ClientMessageId] IS NOT NULL');
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801194951_AddWorkspaceChatOfflineIdempotency'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801194951_AddWorkspaceChatOfflineIdempotency', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801200833_AddWorkspaceChatEndToEndEncryption'
)
BEGIN
    ALTER TABLE [WorkspaceChatMessages] ADD [IsEndToEndEncrypted] bit NOT NULL DEFAULT CAST(0 AS bit);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801200833_AddWorkspaceChatEndToEndEncryption'
)
BEGIN
    CREATE TABLE [WorkspaceChatDeviceEncryptionKeys] (
        [WorkspaceChatDeviceEncryptionKeyId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [UserId] bigint NOT NULL,
        [DeviceKeyId] uniqueidentifier NOT NULL,
        [PublicKeyJwk] nvarchar(2000) NOT NULL,
        [DeviceName] nvarchar(120) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [LastUsedAtUtc] datetime2 NOT NULL,
        [RevokedAtUtc] datetime2 NULL,
        CONSTRAINT [PK_WorkspaceChatDeviceEncryptionKeys] PRIMARY KEY ([WorkspaceChatDeviceEncryptionKeyId]),
        CONSTRAINT [FK_WorkspaceChatDeviceEncryptionKeys_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]),
        CONSTRAINT [FK_WorkspaceChatDeviceEncryptionKeys_Tenants_TenantId] FOREIGN KEY ([TenantId]) REFERENCES [Tenants] ([TenantId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801200833_AddWorkspaceChatEndToEndEncryption'
)
BEGIN
    CREATE TABLE [WorkspaceChatEncryptedEnvelopes] (
        [WorkspaceChatEncryptedEnvelopeId] bigint NOT NULL IDENTITY,
        [WorkspaceChatMessageId] bigint NOT NULL,
        [RecipientUserId] bigint NOT NULL,
        [RecipientDeviceKeyId] uniqueidentifier NOT NULL,
        [Ciphertext] nvarchar(max) NOT NULL,
        [Iv] nvarchar(64) NOT NULL,
        [WrappedKey] nvarchar(1000) NOT NULL,
        [EphemeralPublicKeyJwk] nvarchar(2000) NOT NULL,
        CONSTRAINT [PK_WorkspaceChatEncryptedEnvelopes] PRIMARY KEY ([WorkspaceChatEncryptedEnvelopeId]),
        CONSTRAINT [FK_WorkspaceChatEncryptedEnvelopes_TenantUsers_RecipientUserId] FOREIGN KEY ([RecipientUserId]) REFERENCES [TenantUsers] ([UserId]),
        CONSTRAINT [FK_WorkspaceChatEncryptedEnvelopes_WorkspaceChatMessages_WorkspaceChatMessageId] FOREIGN KEY ([WorkspaceChatMessageId]) REFERENCES [WorkspaceChatMessages] ([WorkspaceChatMessageId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801200833_AddWorkspaceChatEndToEndEncryption'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatDeviceEncryptionKeys_TenantId_UserId_DeviceKeyId] ON [WorkspaceChatDeviceEncryptionKeys] ([TenantId], [UserId], [DeviceKeyId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801200833_AddWorkspaceChatEndToEndEncryption'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatDeviceEncryptionKeys_UserId] ON [WorkspaceChatDeviceEncryptionKeys] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801200833_AddWorkspaceChatEndToEndEncryption'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatEncryptedEnvelopes_RecipientUserId] ON [WorkspaceChatEncryptedEnvelopes] ([RecipientUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801200833_AddWorkspaceChatEndToEndEncryption'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatEncryptedEnvelopes_WorkspaceChatMessageId_RecipientDeviceKeyId] ON [WorkspaceChatEncryptedEnvelopes] ([WorkspaceChatMessageId], [RecipientDeviceKeyId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801200833_AddWorkspaceChatEndToEndEncryption'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801200833_AddWorkspaceChatEndToEndEncryption', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801202622_AddWorkspaceMeetingGateway'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [DialInAccessCode] nvarchar(40) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801202622_AddWorkspaceMeetingGateway'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [DialInPhoneNumber] nvarchar(40) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801202622_AddWorkspaceMeetingGateway'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [LiveStreamPlatform] nvarchar(24) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801202622_AddWorkspaceMeetingGateway'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [LiveStreamPlaybackUrl] nvarchar(1000) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801202622_AddWorkspaceMeetingGateway'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [LiveStreamProviderId] nvarchar(160) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801202622_AddWorkspaceMeetingGateway'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [LiveStreamStatus] nvarchar(24) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801202622_AddWorkspaceMeetingGateway'
)
BEGIN
    ALTER TABLE [WorkspaceChatCallSessions] ADD [TelephonyConferenceId] nvarchar(160) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801202622_AddWorkspaceMeetingGateway'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801202622_AddWorkspaceMeetingGateway', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801212129_AddWorkspaceChatCloudBackups'
)
BEGIN
    CREATE TABLE [WorkspaceChatCloudBackups] (
        [WorkspaceChatCloudBackupId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [OrganizationGroupId] int NOT NULL,
        [UserId] bigint NOT NULL,
        [EncryptedPayload] nvarchar(max) NOT NULL,
        [Salt] nvarchar(64) NOT NULL,
        [Iv] nvarchar(64) NOT NULL,
        [UpdatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatCloudBackups] PRIMARY KEY ([WorkspaceChatCloudBackupId]),
        CONSTRAINT [FK_WorkspaceChatCloudBackups_OrganizationGroups_OrganizationGroupId] FOREIGN KEY ([OrganizationGroupId]) REFERENCES [OrganizationGroups] ([OrganizationGroupId]) ON DELETE CASCADE,
        CONSTRAINT [FK_WorkspaceChatCloudBackups_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801212129_AddWorkspaceChatCloudBackups'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatCloudBackups_OrganizationGroupId_UserId] ON [WorkspaceChatCloudBackups] ([OrganizationGroupId], [UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801212129_AddWorkspaceChatCloudBackups'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatCloudBackups_UserId] ON [WorkspaceChatCloudBackups] ([UserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801212129_AddWorkspaceChatCloudBackups'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801212129_AddWorkspaceChatCloudBackups', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801212658_AddRevocableAuthSessions'
)
BEGIN
    ALTER TABLE [LoginActivities] ADD [IsRevoked] bit NOT NULL DEFAULT CAST(0 AS bit);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801212658_AddRevocableAuthSessions'
)
BEGIN
    ALTER TABLE [LoginActivities] ADD [LastSeenAtUtc] datetime2 NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801212658_AddRevocableAuthSessions'
)
BEGIN
    ALTER TABLE [LoginActivities] ADD [RevokedAtUtc] datetime2 NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801212658_AddRevocableAuthSessions'
)
BEGIN
    UPDATE [LoginActivities] SET [IsRevoked] = 1, [RevokedAtUtc] = GETUTCDATE()
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801212658_AddRevocableAuthSessions'
)
BEGIN
    CREATE INDEX [IX_LoginActivities_UserId_IsRevoked_LoginAtUtc] ON [LoginActivities] ([UserId], [IsRevoked], [LoginAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801212658_AddRevocableAuthSessions'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801212658_AddRevocableAuthSessions', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801213740_AddWorkspaceChatBusinessTools'
)
BEGIN
    ALTER TABLE [WorkspaceChatPreferences] ADD [BusinessLabel] nvarchar(40) NULL;
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801213740_AddWorkspaceChatBusinessTools'
)
BEGIN
    CREATE TABLE [WorkspaceChatBusinessProfiles] (
        [WorkspaceChatBusinessProfileId] bigint NOT NULL IDENTITY,
        [TenantId] int NOT NULL,
        [OrganizationGroupId] int NOT NULL,
        [UpdatedByUserId] bigint NOT NULL,
        [BusinessName] nvarchar(160) NOT NULL,
        [Category] nvarchar(80) NULL,
        [Description] nvarchar(1000) NULL,
        [Email] nvarchar(254) NULL,
        [Website] nvarchar(1000) NULL,
        [Address] nvarchar(500) NULL,
        [GreetingEnabled] bit NOT NULL,
        [GreetingMessage] nvarchar(1000) NULL,
        [AwayEnabled] bit NOT NULL,
        [AwayMessage] nvarchar(1000) NULL,
        [UpdatedAtUtc] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_WorkspaceChatBusinessProfiles] PRIMARY KEY ([WorkspaceChatBusinessProfileId]),
        CONSTRAINT [FK_WorkspaceChatBusinessProfiles_OrganizationGroups_OrganizationGroupId] FOREIGN KEY ([OrganizationGroupId]) REFERENCES [OrganizationGroups] ([OrganizationGroupId]) ON DELETE CASCADE,
        CONSTRAINT [FK_WorkspaceChatBusinessProfiles_TenantUsers_UpdatedByUserId] FOREIGN KEY ([UpdatedByUserId]) REFERENCES [TenantUsers] ([UserId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801213740_AddWorkspaceChatBusinessTools'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspaceChatBusinessProfiles_OrganizationGroupId] ON [WorkspaceChatBusinessProfiles] ([OrganizationGroupId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801213740_AddWorkspaceChatBusinessTools'
)
BEGIN
    CREATE INDEX [IX_WorkspaceChatBusinessProfiles_UpdatedByUserId] ON [WorkspaceChatBusinessProfiles] ([UpdatedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801213740_AddWorkspaceChatBusinessTools'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801213740_AddWorkspaceChatBusinessTools', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801214454_AddSecureQrLoginChallenges'
)
BEGIN
    CREATE TABLE [AuthQrLoginChallenges] (
        [AuthQrLoginChallengeId] uniqueidentifier NOT NULL,
        [SecretHash] varbinary(32) NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL,
        [ExpiresAtUtc] datetime2 NOT NULL,
        [RequesterIpAddress] nvarchar(64) NULL,
        [RequesterUserAgent] nvarchar(500) NULL,
        [ApprovedByUserId] bigint NULL,
        [ApprovedAtUtc] datetime2 NULL,
        [ClaimedAtUtc] datetime2 NULL,
        [RowVersion] rowversion NOT NULL,
        CONSTRAINT [PK_AuthQrLoginChallenges] PRIMARY KEY ([AuthQrLoginChallengeId]),
        CONSTRAINT [FK_AuthQrLoginChallenges_TenantUsers_ApprovedByUserId] FOREIGN KEY ([ApprovedByUserId]) REFERENCES [TenantUsers] ([UserId])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801214454_AddSecureQrLoginChallenges'
)
BEGIN
    CREATE INDEX [IX_AuthQrLoginChallenges_ApprovedByUserId] ON [AuthQrLoginChallenges] ([ApprovedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801214454_AddSecureQrLoginChallenges'
)
BEGIN
    CREATE INDEX [IX_AuthQrLoginChallenges_ExpiresAtUtc] ON [AuthQrLoginChallenges] ([ExpiresAtUtc]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801214454_AddSecureQrLoginChallenges'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801214454_AddSecureQrLoginChallenges', N'8.0.20');
END;
GO

COMMIT;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801220341_AddWorkspacePushDevices'
)
BEGIN
    CREATE TABLE [WorkspacePushDevices] (
        [WorkspacePushDeviceId] bigint NOT NULL IDENTITY,
        [UserId] bigint NOT NULL,
        [SessionId] bigint NULL,
        [Platform] nvarchar(12) NOT NULL,
        [TokenHash] nvarchar(64) NOT NULL,
        [ProtectedToken] nvarchar(max) NOT NULL,
        [DeviceName] nvarchar(160) NULL,
        [IsActive] bit NOT NULL,
        [RegisteredAtUtc] datetime2 NOT NULL,
        [LastSeenAtUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_WorkspacePushDevices] PRIMARY KEY ([WorkspacePushDeviceId]),
        CONSTRAINT [FK_WorkspacePushDevices_LoginActivities_SessionId] FOREIGN KEY ([SessionId]) REFERENCES [LoginActivities] ([LoginActivityId]),
        CONSTRAINT [FK_WorkspacePushDevices_TenantUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [TenantUsers] ([UserId]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801220341_AddWorkspacePushDevices'
)
BEGIN
    CREATE INDEX [IX_WorkspacePushDevices_SessionId] ON [WorkspacePushDevices] ([SessionId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801220341_AddWorkspacePushDevices'
)
BEGIN
    CREATE INDEX [IX_WorkspacePushDevices_UserId_IsActive] ON [WorkspacePushDevices] ([UserId], [IsActive]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801220341_AddWorkspacePushDevices'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WorkspacePushDevices_UserId_TokenHash] ON [WorkspacePushDevices] ([UserId], [TokenHash]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260801220341_AddWorkspacePushDevices'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260801220341_AddWorkspacePushDevices', N'8.0.20');
END;
GO

COMMIT;
GO

