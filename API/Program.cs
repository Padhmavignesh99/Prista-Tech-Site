using API.Application.Composition;
using API.Data;
using API.Infrastructure.Composition;
using API.Infrastructure.Persistence;
using API.Presentation.Composition;
using API.Presentation.Mcp;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.HttpOverrides;

var builder = WebApplication.CreateBuilder(args);
// Local secrets override checked-in defaults; deployment overrides keep priority.
if (builder.Environment.IsDevelopment())
{
    builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);
    builder.Configuration.AddUserSecrets<Program>(optional: true);
}
builder.Configuration.AddEnvironmentVariables();
builder.Configuration.AddCommandLine(args);
builder.ConfigureSecurity(args.Contains("--migrate", StringComparer.OrdinalIgnoreCase));

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration)
    .AddPresentation(builder.Configuration, builder.Environment);

var app = builder.Build();
if (args.Contains("--revoke-sessions", StringComparer.OrdinalIgnoreCase))
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await using var transaction = await db.Database.BeginTransactionAsync();
    var now = DateTime.UtcNow;
    await db.LoginActivities.Where(s => !s.IsRevoked).ExecuteUpdateAsync(update => update
        .SetProperty(s => s.IsRevoked, true).SetProperty(s => s.RevokedAtUtc, now));
    await db.UserRefreshTokens.Where(t => t.RevokedAtUtc == null).ExecuteUpdateAsync(update => update
        .SetProperty(t => t.RevokedAtUtc, now).SetProperty(t => t.RevokedReason, "SecurityRotation"));
    await db.UserTwoFactorCodes.Where(c => !c.IsUsed).ExecuteUpdateAsync(update => update.SetProperty(c => c.IsUsed, true));
    await db.AuthQrLoginChallenges.Where(x => x.ClaimedAtUtc == null)
        .ExecuteUpdateAsync(update => update.SetProperty(x => x.ClaimedAtUtc, now));
    await db.PasswordResets.Where(c => !c.IsUsed).ExecuteUpdateAsync(update => update.SetProperty(c => c.IsUsed, true));
    await transaction.CommitAsync();
    return;
}
if (args.Contains("--protect-account-secrets", StringComparer.OrdinalIgnoreCase))
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var factors = scope.ServiceProvider.GetRequiredService<API.Security.SecondFactor>();
    while (true)
    {
        var batch = await db.TenantUsers.Where(u => u.TwoFactorSecret != null && u.TwoFactorSecret != "" &&
            !u.TwoFactorSecret.StartsWith("dp1:")).OrderBy(u => u.UserId).Take(100).ToListAsync();
        if (batch.Count == 0) break;
        foreach (var user in batch) user.TwoFactorSecret = factors.Protect(user.UserId, user.TwoFactorSecret!);
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
    }
    var receipts = scope.ServiceProvider.GetRequiredService<ExecutionReceiptProtection>();
    while (true)
    {
        var batch = await db.ApplicationActionExecutions.Where(x => !x.ResultJson.StartsWith(ExecutionReceiptProtection.Prefix))
            .OrderBy(x => x.TenantId).ThenBy(x => x.UserId).ThenBy(x => x.ExecutionId).Take(25).ToListAsync();
        if (batch.Count == 0) break;
        foreach (var row in batch) row.ResultJson = receipts.Seal(row, row.ResultJson);
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
    }
    await scope.ServiceProvider.GetRequiredService<API.Services.DatabaseObjectStore>().ProtectLegacyHarnessAsync();
    return;
}
if (args.Contains("--repair-group-license-windows", StringComparer.OrdinalIgnoreCase))
{
    await using var repairScope = app.Services.CreateAsyncScope();
    var count = await new API.Services.SubscriptionLicenseWindowRepair(
        repairScope.ServiceProvider.GetRequiredService<AppDbContext>()).Repair();
    app.Logger.LogInformation("Repaired {Count} legacy group subscription license windows.", count);
    return;
}
app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto,
    ForwardLimit = 1
});
var seedSiteContentOnly = args.Contains("--seed-site-content", StringComparer.OrdinalIgnoreCase);
var seedAddressesOnly = args.Contains("--seed-addresses", StringComparer.OrdinalIgnoreCase);
var seedAll = args.Contains("--seed", StringComparer.OrdinalIgnoreCase);
var importObjectsOnly = args.Contains("--import-local-objects", StringComparer.OrdinalIgnoreCase);
var verifyObjectsOnly = args.Contains("--verify-object-storage", StringComparer.OrdinalIgnoreCase);
if (verifyObjectsOnly)
{
    await using var verificationScope = app.Services.CreateAsyncScope();
    var count = await verificationScope.ServiceProvider.GetRequiredService<API.Services.LegacyObjectImporter>().VerifyAsync();
    app.Logger.LogInformation("Verified {ObjectCount} local application objects against database bytes and hashes.", count);
    return;
}

// Keep local/Visual Studio databases aligned with the current EF model before
// any request can query newly added columns. Production migrations remain an
// explicit deployment operation via --migrate.
var migrateOnly = args.Contains("--migrate", StringComparer.OrdinalIgnoreCase);
if (app.Environment.IsDevelopment() || migrateOnly)
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.IsRelational())
    {
        if (db.Database.IsNpgsql())
        {
            // The checked-in migrations were generated for SQL Server. For a new
            // PostgreSQL database, create the current provider-specific model;
            // an existing restored database is left intact.
            await db.Database.EnsureCreatedAsync();
            await PurchasedAppSchema.EnsurePostgreSqlAsync(db);
            await db.Database.ExecuteSqlRawAsync("""
                DO $security$
                BEGIN
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema()
                        AND table_name = 'TenantUsers' AND column_name = 'TwoFactorSecret' AND character_maximum_length = 128) THEN
                        ALTER TABLE "TenantUsers" ALTER COLUMN "TwoFactorSecret" TYPE character varying(512);
                        UPDATE "UserTwoFactorCodes" SET "IsUsed" = TRUE, "Code" = NULL;
                        UPDATE "TenantUsers" SET "Password" = NULL, "IsActive" = FALSE, "IsAdmin" = FALSE
                        WHERE "TenantId" = 1 AND "UserId" IN (1,2,3)
                          AND encode(sha256(convert_to("Password", 'UTF8')), 'hex') IN ('660c7f9c22f78e9861bf1e222d8ee3c5963672e6ea7c4c0249a171882828dfe9', 'f649b71da9d05933802234004f38f6b2ecf72025946c86d88e24b46497b5506d', '90285b8c31c85048dab998c2abf037bafe797301e6070a29a6f06719db1a430b');
                    END IF;
                END $security$;
                """);
            await db.Database.ExecuteSqlRawAsync("""
                ALTER TABLE "UserAddresses" ADD COLUMN IF NOT EXISTS "CountryName" character varying(120) NOT NULL DEFAULT '';
                ALTER TABLE "UserAddresses" ADD COLUMN IF NOT EXISTS "StateName" character varying(120) NOT NULL DEFAULT '';
                ALTER TABLE "Products" ADD COLUMN IF NOT EXISTS "IsAdvertisement" boolean NOT NULL DEFAULT false;
                ALTER TABLE "Products" ADD COLUMN IF NOT EXISTS "OfferStartUtc" timestamp with time zone NULL;
                ALTER TABLE "Products" ADD COLUMN IF NOT EXISTS "OfferEndUtc" timestamp with time zone NULL;
                CREATE TABLE IF NOT EXISTS "HomeCarouselSlides" (
                    "HomeCarouselSlideId" integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "Title" character varying(180) NOT NULL,
                    "Subtitle" character varying(500) NULL,
                    "ButtonLabel" character varying(60) NOT NULL,
                    "MediaFileName" character varying(260) NOT NULL,
                    "MediaContentType" character varying(100) NOT NULL,
                    "MediaData" bytea NOT NULL,
                    "ProductId" integer NOT NULL REFERENCES "Products" ("ProductId") ON DELETE RESTRICT,
                    "SortOrder" integer NOT NULL,
                    "IsActive" boolean NOT NULL,
                    "DisplayDurationValue" integer NOT NULL DEFAULT 5,
                    "DisplayDurationUnit" character varying(12) NOT NULL DEFAULT 'seconds',
                    "CreatedAtUtc" timestamp with time zone NOT NULL,
                    "UpdatedAtUtc" timestamp with time zone NOT NULL
                );
                CREATE INDEX IF NOT EXISTS "IX_HomeCarouselSlides_IsActive_SortOrder"
                    ON "HomeCarouselSlides" ("IsActive", "SortOrder");
                ALTER TABLE "HomeCarouselSlides" ADD COLUMN IF NOT EXISTS "DisplayDurationValue" integer NOT NULL DEFAULT 5;
                ALTER TABLE "HomeCarouselSlides" ADD COLUMN IF NOT EXISTS "DisplayDurationUnit" character varying(12) NOT NULL DEFAULT 'seconds';
                ALTER TABLE "LoginActivities" ADD COLUMN IF NOT EXISTS "DeviceName" character varying(160) NULL;
                ALTER TABLE "LoginActivities" ADD COLUMN IF NOT EXISTS "Latitude" numeric(9,6) NULL;
                ALTER TABLE "LoginActivities" ADD COLUMN IF NOT EXISTS "Longitude" numeric(9,6) NULL;
                ALTER TABLE "LoginActivities" ADD COLUMN IF NOT EXISTS "LocationAccuracyMeters" numeric(9,2) NULL;
                ALTER TABLE "LoginActivities" ADD COLUMN IF NOT EXISTS "TimeZone" character varying(100) NULL;
                CREATE TABLE IF NOT EXISTS "UserLoginHistory" (
                    "UserLoginHistoryId" bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "UserId" bigint NULL REFERENCES "TenantUsers" ("UserId") ON DELETE NO ACTION,
                    "TenantId" integer NULL,
                    "LoginIdentifier" character varying(256) NULL,
                    "LoginStatus" character varying(20) NOT NULL,
                    "FailureReasonCode" character varying(50) NULL,
                    "LoginMethod" character varying(40) NOT NULL,
                    "IpAddress" character varying(45) NULL,
                    "UserAgent" character varying(1000) NULL,
                    "DeviceType" character varying(30) NULL,
                    "BrowserName" character varying(100) NULL,
                    "OperatingSystem" character varying(100) NULL,
                    "RequestId" character varying(100) NULL,
                    "CreatedAtUtc" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE INDEX IF NOT EXISTS "IX_UserLoginHistory_TenantId_CreatedAtUtc"
                    ON "UserLoginHistory" ("TenantId", "CreatedAtUtc");
                CREATE INDEX IF NOT EXISTS "IX_UserLoginHistory_UserId_CreatedAtUtc"
                    ON "UserLoginHistory" ("UserId", "CreatedAtUtc");
                CREATE TABLE IF NOT EXISTS "SecurityAuditLogs" (
                    "SecurityAuditLogId" bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "UserId" bigint NULL REFERENCES "TenantUsers" ("UserId") ON DELETE NO ACTION,
                    "TenantId" integer NULL,
                    "EventType" character varying(80) NOT NULL,
                    "Severity" character varying(20) NOT NULL,
                    "ActionResult" character varying(20) NOT NULL,
                    "FailureReasonCode" character varying(50) NULL,
                    "ResourceType" character varying(80) NULL,
                    "ResourceId" character varying(160) NULL,
                    "IpAddress" character varying(45) NULL,
                    "UserAgent" character varying(1000) NULL,
                    "RequestId" character varying(100) NULL,
                    "OccurredAtUtc" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    "RetentionUntilUtc" timestamp with time zone NULL
                );
                CREATE INDEX IF NOT EXISTS "IX_SecurityAuditLogs_TenantId_OccurredAtUtc"
                    ON "SecurityAuditLogs" ("TenantId", "OccurredAtUtc");
                CREATE INDEX IF NOT EXISTS "IX_SecurityAuditLogs_UserId_OccurredAtUtc"
                    ON "SecurityAuditLogs" ("UserId", "OccurredAtUtc");
                CREATE TABLE IF NOT EXISTS "UserRefreshTokens" (
                    "UserRefreshTokenId" bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "UserId" bigint NOT NULL REFERENCES "TenantUsers" ("UserId") ON DELETE CASCADE,
                    "SessionId" bigint NOT NULL REFERENCES "LoginActivities" ("LoginActivityId") ON DELETE CASCADE,
                    "TokenHash" bytea NOT NULL,
                    "FamilyId" uuid NOT NULL,
                    "CreatedAtUtc" timestamp with time zone NOT NULL,
                    "ExpiresAtUtc" timestamp with time zone NOT NULL,
                    "UsedAtUtc" timestamp with time zone NULL,
                    "RevokedAtUtc" timestamp with time zone NULL,
                    "RevokedReason" character varying(80) NULL,
                    "ReplacedByTokenId" bigint NULL
                );
                CREATE INDEX IF NOT EXISTS "IX_UserRefreshTokens_FamilyId_RevokedAtUtc"
                    ON "UserRefreshTokens" ("FamilyId", "RevokedAtUtc");
                CREATE INDEX IF NOT EXISTS "IX_UserRefreshTokens_SessionId"
                    ON "UserRefreshTokens" ("SessionId");
                CREATE UNIQUE INDEX IF NOT EXISTS "IX_UserRefreshTokens_TokenHash"
                    ON "UserRefreshTokens" ("TokenHash");
                CREATE INDEX IF NOT EXISTS "IX_UserRefreshTokens_UserId_ExpiresAtUtc"
                    ON "UserRefreshTokens" ("UserId", "ExpiresAtUtc");
                DO $migration$
                BEGIN
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ProductIndividualPlans' AND column_name = 'Discount')
                       AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ProductIndividualPlans' AND column_name = 'OfferPrice') THEN
                        ALTER TABLE "ProductIndividualPlans" RENAME COLUMN "Discount" TO "OfferPrice";
                        UPDATE "ProductIndividualPlans" SET "OfferPrice" = NULL;
                    END IF;
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ProductGroupPlans' AND column_name = 'Discount')
                       AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ProductGroupPlans' AND column_name = 'OfferPrice') THEN
                        ALTER TABLE "ProductGroupPlans" RENAME COLUMN "Discount" TO "OfferPrice";
                        UPDATE "ProductGroupPlans" SET "OfferPrice" = NULL;
                    END IF;
                END $migration$;
                UPDATE "UserAddresses" AS address
                SET "CountryName" = country."Name", "StateName" = state."Name"
                FROM "AddressCountries" AS country, "AddressStates" AS state
                WHERE country."Id" = address."CountryId" AND state."Id" = address."StateId";
                """);
            await db.Database.ExecuteSqlRawAsync("""
                CREATE TABLE IF NOT EXISTS "ComboOffers" (
                    "Id" integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "HardwareProductId" integer NOT NULL REFERENCES "Products" ("ProductId") ON DELETE RESTRICT,
                    "SoftwarePlanId" integer NOT NULL,
                    "HardwarePrice" numeric(18,2) NOT NULL DEFAULT 0,
                    "SoftwarePrice" numeric(18,2) NOT NULL DEFAULT 0,
                    "DiscountPercent" numeric(5,2) NULL,
                    "OfferStartUtc" timestamp with time zone NOT NULL DEFAULT '-infinity',
                    "OfferEndUtc" timestamp with time zone NOT NULL DEFAULT 'infinity',
                    "IsActive" boolean NOT NULL
                );
                ALTER TABLE "ComboOffers" ADD COLUMN IF NOT EXISTS "HardwarePrice" numeric(18,2) NOT NULL DEFAULT 0;
                ALTER TABLE "ComboOffers" ADD COLUMN IF NOT EXISTS "SoftwarePrice" numeric(18,2) NOT NULL DEFAULT 0;
                ALTER TABLE "ComboOffers" ALTER COLUMN "DiscountPercent" DROP NOT NULL;
                ALTER TABLE "ComboOffers" ADD COLUMN IF NOT EXISTS "OfferStartUtc" timestamp with time zone NOT NULL DEFAULT '-infinity';
                ALTER TABLE "ComboOffers" ADD COLUMN IF NOT EXISTS "OfferEndUtc" timestamp with time zone NOT NULL DEFAULT 'infinity';
                ALTER TABLE "ComboOffers" ADD COLUMN IF NOT EXISTS "Title" character varying(160) NOT NULL DEFAULT '';
                ALTER TABLE "ComboOffers" ADD COLUMN IF NOT EXISTS "Code" character varying(50) NOT NULL DEFAULT '';
                UPDATE "ComboOffers" SET "Title" = CONCAT('Combo Offer ', "Id"), "Code" = CONCAT('COMBO-', "Id") WHERE "Code" = '';
                CREATE INDEX IF NOT EXISTS "IX_ComboOffers_IsActive_OfferStartUtc_OfferEndUtc"
                    ON "ComboOffers" ("IsActive", "OfferStartUtc", "OfferEndUtc");
                DROP INDEX IF EXISTS "IX_ComboOffers_HardwareProductId_SoftwarePlanId";
                CREATE UNIQUE INDEX IF NOT EXISTS "IX_ComboOffers_Code" ON "ComboOffers" ("Code");
                CREATE INDEX IF NOT EXISTS "IX_ComboOffers_SoftwarePlanId"
                    ON "ComboOffers" ("SoftwarePlanId");
                CREATE TABLE IF NOT EXISTS "ComboOfferHardwareItems" (
                    "Id" integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "ComboOfferId" integer NOT NULL REFERENCES "ComboOffers" ("Id") ON DELETE CASCADE,
                    "ProductId" integer NOT NULL REFERENCES "Products" ("ProductId") ON DELETE RESTRICT,
                    "Price" numeric(18,2) NOT NULL,
                    UNIQUE ("ComboOfferId", "ProductId")
                );
                CREATE INDEX IF NOT EXISTS "IX_ComboOfferHardwareItems_ProductId" ON "ComboOfferHardwareItems" ("ProductId");
                CREATE TABLE IF NOT EXISTS "ComboOfferSoftwareItems" (
                    "Id" integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "ComboOfferId" integer NOT NULL REFERENCES "ComboOffers" ("Id") ON DELETE CASCADE,
                    -- ProductPlans is a UNION ALL view over the two physical plan
                    -- tables, so PostgreSQL cannot use it as a foreign-key target.
                    -- Plan IDs are validated by the application before inserts.
                    "ProductPlanId" integer NOT NULL,
                    "Price" numeric(18,2) NOT NULL,
                    UNIQUE ("ComboOfferId", "ProductPlanId")
                );
                CREATE INDEX IF NOT EXISTS "IX_ComboOfferSoftwareItems_ProductPlanId" ON "ComboOfferSoftwareItems" ("ProductPlanId");
                INSERT INTO "ComboOfferHardwareItems" ("ComboOfferId", "ProductId", "Price")
                    SELECT "Id", "HardwareProductId", "HardwarePrice" FROM "ComboOffers"
                    ON CONFLICT ("ComboOfferId", "ProductId") DO NOTHING;
                INSERT INTO "ComboOfferSoftwareItems" ("ComboOfferId", "ProductPlanId", "Price")
                    SELECT "Id", "SoftwarePlanId", "SoftwarePrice" FROM "ComboOffers"
                    ON CONFLICT ("ComboOfferId", "ProductPlanId") DO NOTHING;
                ALTER TABLE "CheckoutQuoteItems" ADD COLUMN IF NOT EXISTS "ComboOfferId" integer NULL;
                ALTER TABLE "CheckoutQuoteItems" ADD COLUMN IF NOT EXISTS "ComboLinkId" uuid NULL;
                CREATE INDEX IF NOT EXISTS "IX_CheckoutQuoteItems_ComboLinkId"
                    ON "CheckoutQuoteItems" ("ComboLinkId");
                ALTER TABLE "OrderItems" ADD COLUMN IF NOT EXISTS "ComboOfferId" integer NULL;
                ALTER TABLE "OrderItems" ADD COLUMN IF NOT EXISTS "ComboLinkId" uuid NULL;
                ALTER TABLE "OrderItems" ADD COLUMN IF NOT EXISTS "ProductPlanId" integer NULL;
                CREATE TABLE IF NOT EXISTS "ChatBrainThreads" (
                    "ChatBrainThreadId" bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "TenantId" integer NOT NULL REFERENCES "Tenants" ("TenantId") ON DELETE CASCADE,
                    "UserId" bigint NOT NULL REFERENCES "TenantUsers" ("UserId") ON DELETE RESTRICT,
                    "Title" character varying(160) NOT NULL,
                    "ModelId" character varying(120) NOT NULL,
                    "CreatedAtUtc" timestamp with time zone NOT NULL,
                    "UpdatedAtUtc" timestamp with time zone NOT NULL
                );
                CREATE INDEX IF NOT EXISTS "IX_ChatBrainThreads_TenantId_UserId_UpdatedAtUtc"
                    ON "ChatBrainThreads" ("TenantId", "UserId", "UpdatedAtUtc");
                CREATE INDEX IF NOT EXISTS "IX_ChatBrainThreads_UserId" ON "ChatBrainThreads" ("UserId");
                CREATE TABLE IF NOT EXISTS "ChatBrainMessages" (
                    "ChatBrainMessageId" bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "ChatBrainThreadId" bigint NOT NULL REFERENCES "ChatBrainThreads" ("ChatBrainThreadId") ON DELETE CASCADE,
                    "ParentUserMessageId" bigint NULL,
                    "Role" character varying(20) NOT NULL,
                    "Content" character varying(100000) NOT NULL,
                    "Status" character varying(24) NOT NULL,
                    "ModelId" character varying(120) NULL,
                    "UsedWebSearch" boolean NOT NULL,
                    "CitationsJson" text NULL,
                    "ProviderRequestId" character varying(160) NULL,
                    "InputTokens" integer NOT NULL,
                    "OutputTokens" integer NOT NULL,
                    "VariantIndex" integer NOT NULL,
                    "CreatedAtUtc" timestamp with time zone NOT NULL,
                    "CompletedAtUtc" timestamp with time zone NULL
                );
                CREATE INDEX IF NOT EXISTS "IX_ChatBrainMessages_ChatBrainThreadId_ChatBrainMessageId"
                    ON "ChatBrainMessages" ("ChatBrainThreadId", "ChatBrainMessageId");
                CREATE TABLE IF NOT EXISTS "ChatBrainAttachments" (
                    "ChatBrainAttachmentId" bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "ChatBrainThreadId" bigint NOT NULL REFERENCES "ChatBrainThreads" ("ChatBrainThreadId") ON DELETE CASCADE,
                    "ChatBrainMessageId" bigint NULL REFERENCES "ChatBrainMessages" ("ChatBrainMessageId") ON DELETE RESTRICT,
                    "OriginalName" character varying(260) NOT NULL,
                    "StoredName" character varying(100) NOT NULL,
                    "ContentType" character varying(160) NOT NULL,
                    "SizeBytes" bigint NOT NULL,
                    "IsGenerated" boolean NOT NULL,
                    "CreatedAtUtc" timestamp with time zone NOT NULL
                );
                CREATE INDEX IF NOT EXISTS "IX_ChatBrainAttachments_ChatBrainThreadId_CreatedAtUtc"
                    ON "ChatBrainAttachments" ("ChatBrainThreadId", "CreatedAtUtc");
                CREATE INDEX IF NOT EXISTS "IX_ChatBrainAttachments_ChatBrainMessageId" ON "ChatBrainAttachments" ("ChatBrainMessageId");
                CREATE TABLE IF NOT EXISTS "ChatBrainFeedback" (
                    "ChatBrainFeedbackId" bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                    "ChatBrainMessageId" bigint NOT NULL REFERENCES "ChatBrainMessages" ("ChatBrainMessageId") ON DELETE CASCADE,
                    "UserId" bigint NOT NULL REFERENCES "TenantUsers" ("UserId") ON DELETE RESTRICT,
                    "Rating" integer NOT NULL,
                    "Comment" character varying(1000) NULL,
                    "CreatedAtUtc" timestamp with time zone NOT NULL
                );
                CREATE UNIQUE INDEX IF NOT EXISTS "IX_ChatBrainFeedback_ChatBrainMessageId_UserId"
                    ON "ChatBrainFeedback" ("ChatBrainMessageId", "UserId");
                CREATE INDEX IF NOT EXISTS "IX_ChatBrainFeedback_UserId" ON "ChatBrainFeedback" ("UserId");
                CREATE TABLE IF NOT EXISTS "ApplicationActionExecutions" (
                    "TenantId" integer NOT NULL,
                    "UserId" bigint NOT NULL,
                    "ExecutionId" uuid NOT NULL,
                    "ActionName" character varying(200) NOT NULL,
                    "InputHash" character varying(64) NOT NULL,
                    "Status" character varying(24) NOT NULL,
                    "HttpStatus" integer NULL,
                    "ResultJson" text NOT NULL,
                    "StartedAtUtc" timestamp with time zone NOT NULL,
                    "CompletedAtUtc" timestamp with time zone NULL,
                    PRIMARY KEY ("TenantId", "UserId", "ExecutionId")
                );
                CREATE INDEX IF NOT EXISTS "IX_ApplicationActionExecutions_StartedAtUtc" ON "ApplicationActionExecutions" ("StartedAtUtc");
                CREATE TABLE IF NOT EXISTS "StoredObjects" (
                    "StoredObjectId" uuid PRIMARY KEY,
                    "TenantId" integer NOT NULL,
                    "OwnerId" bigint NOT NULL,
                    "Area" character varying(40) NOT NULL,
                    "ObjectKey" character varying(2048) NOT NULL,
                    "KeyHash" character varying(64) NOT NULL,
                    "ContentHash" character varying(64) NOT NULL,
                    "Content" bytea NOT NULL,
                    "SizeBytes" bigint NOT NULL,
                    "IsDirectory" boolean NOT NULL,
                    "UpdatedAtUtc" timestamp with time zone NOT NULL
                );
                ALTER TABLE "StoredObjects" ADD COLUMN IF NOT EXISTS "IsDirectory" boolean NOT NULL DEFAULT false;
                CREATE UNIQUE INDEX IF NOT EXISTS "IX_StoredObjects_TenantId_OwnerId_Area_KeyHash"
                    ON "StoredObjects" ("TenantId", "OwnerId", "Area", "KeyHash");
                CREATE TABLE IF NOT EXISTS "DataProtectionKeys" (
                    "DataProtectionKeyId" uuid PRIMARY KEY,
                    "FriendlyName" character varying(256) NOT NULL,
                    "Xml" text NOT NULL
                );
                """);
            await DatabaseViewInitializer.EnsureRequiredViewsAsync(db);
        }
        else
        {
            var pendingMigrations = (await db.Database.GetPendingMigrationsAsync()).ToArray();
            if (pendingMigrations.Length > 0)
            {
                app.Logger.LogInformation("Applying {MigrationCount} pending database migration(s): {Migrations}", pendingMigrations.Length, string.Join(", ", pendingMigrations));
                await db.Database.MigrateAsync();
            }
        }
        app.Logger.LogInformation("Database schema is current.");
    }

    if (migrateOnly) return;

    // Local development must always have the protected route registry and the
    // starter marketing pages. The seed only inserts missing records.
    if (!seedSiteContentOnly && !seedAddressesOnly && !seedAll && !importObjectsOnly) await DataSeeder.SeedCmsContentAsync(app.Services);
}

// Seed data is also explicit. Run it after migrations in development or from a
// controlled deployment job, never on every API revision restart.
if (seedSiteContentOnly)
{
    await DataSeeder.SeedCmsContentAsync(app.Services);
    app.Logger.LogInformation("Site navigation and content seed data completed successfully.");
    return;
}

if (seedAddressesOnly)
{
    await DataSeeder.SeedAddressCountriesAndStatesAsync(app.Services);
    app.Logger.LogInformation("Worldwide address country and state seed data completed successfully.");
    return;
}

if (seedAll)
{
    await DataSeeder.SeedRolesAndAdminAsync(app.Services);
    await DataSeeder.SeedAddressCountriesAndStatesAsync(app.Services);
    await DataSeeder.SeedSoftwareProductCategoriesAsync(app.Services);
    await DataSeeder.SeedProductsAsync(app.Services);
    await DataSeeder.SeedSoftwareAppsAsync(app.Services);
    await DataSeeder.SeedCatalogMediaAsync(app.Services);
    await DataSeeder.SeedProductPlansAsync(app.Services);
    await DataSeeder.SeedCommerceVariantsAsync(app.Services);
    await DataSeeder.SeedCmsContentAsync(app.Services);
    app.Logger.LogInformation("Database seed data completed successfully.");
    return;
}

await using (var storageScope = app.Services.CreateAsyncScope())
    await storageScope.ServiceProvider.GetRequiredService<API.Services.LegacyObjectImporter>().ImportAsync();
if (importObjectsOnly) return;

app.UsePresentation();
await app.RunAsync();

// Required by WebApplicationFactory-based integration tests.
public partial class Program;
