using API.Application.Composition;
using API.Data;
using API.Infrastructure.Composition;
using API.Presentation.Composition;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration)
    .AddPresentation(builder.Configuration, builder.Environment);

var app = builder.Build();

app.UsePresentation();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    try
    {
        db.Database.Migrate();
        // Safety net: if app points to an older DB (or a DB where a migration was skipped),
        // make sure newly required TenantUsers columns exist before seeding/querying.
        db.Database.ExecuteSqlRaw(
            """
            IF COL_LENGTH('dbo.TenantUsers', 'AlternateEmailId') IS NULL
                ALTER TABLE dbo.TenantUsers ADD AlternateEmailId nvarchar(256) NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'TwoFactorEnabled') IS NULL
                ALTER TABLE dbo.TenantUsers ADD TwoFactorEnabled bit NOT NULL CONSTRAINT DF_TenantUsers_TwoFactorEnabled DEFAULT(0);
            IF COL_LENGTH('dbo.TenantUsers', 'TwoFactorMethod') IS NULL
                ALTER TABLE dbo.TenantUsers ADD TwoFactorMethod nvarchar(32) NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'TwoFactorSecret') IS NULL
                ALTER TABLE dbo.TenantUsers ADD TwoFactorSecret nvarchar(128) NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'IsBlocked') IS NULL
                ALTER TABLE dbo.TenantUsers ADD IsBlocked bit NOT NULL CONSTRAINT DF_TenantUsers_IsBlocked DEFAULT(0);
            IF COL_LENGTH('dbo.TenantUsers', 'LastLoginAtUtc') IS NULL
                ALTER TABLE dbo.TenantUsers ADD LastLoginAtUtc datetime2 NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'BlockedAtUtc') IS NULL
                ALTER TABLE dbo.TenantUsers ADD BlockedAtUtc datetime2 NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'BlockReason') IS NULL
                ALTER TABLE dbo.TenantUsers ADD BlockReason nvarchar(300) NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'DeleteReason') IS NULL
                ALTER TABLE dbo.TenantUsers ADD DeleteReason nvarchar(120) NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'DeleteConfirm') IS NULL
                ALTER TABLE dbo.TenantUsers ADD DeleteConfirm bit NOT NULL CONSTRAINT DF_TenantUsers_DeleteConfirm DEFAULT(0);
            IF COL_LENGTH('dbo.TenantUsers', 'DeleteRequestedAtUtc') IS NULL
                ALTER TABLE dbo.TenantUsers ADD DeleteRequestedAtUtc datetime2 NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'DeleteScheduledAtUtc') IS NULL
                ALTER TABLE dbo.TenantUsers ADD DeleteScheduledAtUtc datetime2 NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'DeletedAtUtc') IS NULL
                ALTER TABLE dbo.TenantUsers ADD DeletedAtUtc datetime2 NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'DeactivatedAtUtc') IS NULL
                ALTER TABLE dbo.TenantUsers ADD DeactivatedAtUtc datetime2 NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'DeactivationReason') IS NULL
                ALTER TABLE dbo.TenantUsers ADD DeactivationReason nvarchar(120) NULL;
            IF OBJECT_ID(N'dbo.LoginActivities', N'U') IS NOT NULL AND COL_LENGTH('dbo.LoginActivities', 'LoginMethod') IS NULL
                ALTER TABLE dbo.LoginActivities ADD LoginMethod nvarchar(40) NOT NULL CONSTRAINT DF_LoginActivities_LoginMethod DEFAULT(N'Password');
            IF OBJECT_ID(N'dbo.AssignLicenses', N'U') IS NOT NULL AND COL_LENGTH('dbo.AssignLicenses', 'GroupId') IS NULL
                ALTER TABLE dbo.AssignLicenses ADD GroupId int NULL;
            IF OBJECT_ID(N'dbo.AssignLicenses', N'U') IS NOT NULL AND COL_LENGTH('dbo.AssignLicenses', 'GroupId') IS NOT NULL
                AND NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AssignLicenses_GroupId' AND object_id = OBJECT_ID(N'dbo.AssignLicenses'))
                CREATE INDEX IX_AssignLicenses_GroupId ON dbo.AssignLicenses(GroupId);

            IF OBJECT_ID(N'dbo.OrganizationGroups', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.OrganizationGroups
                (
                    OrganizationGroupId int IDENTITY(1,1) NOT NULL CONSTRAINT PK_OrganizationGroups PRIMARY KEY,
                    TenantId int NOT NULL,
                    Name nvarchar(200) NOT NULL,
                    About nvarchar(1000) NULL,
                    Privacy nvarchar(20) NOT NULL CONSTRAINT DF_OrganizationGroups_Privacy DEFAULT(N'closed'),
                    Color nvarchar(20) NULL,
                    Photo varbinary(max) NULL,
                    RequireAdminApproval bit NOT NULL CONSTRAINT DF_OrganizationGroups_RequireAdminApproval DEFAULT(1),
                    OnlyAdminsCanPost bit NOT NULL CONSTRAINT DF_OrganizationGroups_OnlyAdminsCanPost DEFAULT(0),
                    MuteByDefault bit NOT NULL CONSTRAINT DF_OrganizationGroups_MuteByDefault DEFAULT(0),
                    IsActive bit NULL CONSTRAINT DF_OrganizationGroups_IsActive DEFAULT(1),
                    CreatedByUserId bigint NOT NULL,
                    CreatedOn datetime2 NOT NULL CONSTRAINT DF_OrganizationGroups_CreatedOn DEFAULT(GETUTCDATE()),
                    ModifiedByUserId bigint NULL,
                    ModifiedOn datetime2 NULL,
                    CONSTRAINT FK_OrganizationGroups_Tenants_TenantId FOREIGN KEY (TenantId) REFERENCES dbo.Tenants(TenantId) ON DELETE CASCADE,
                    CONSTRAINT FK_OrganizationGroups_TenantUsers_CreatedByUserId FOREIGN KEY (CreatedByUserId) REFERENCES dbo.TenantUsers(UserId)
                );
            END;

            IF COL_LENGTH('dbo.OrganizationGroups', 'Photo') IS NULL
                ALTER TABLE dbo.OrganizationGroups ADD Photo varbinary(max) NULL;

            IF OBJECT_ID(N'dbo.OrganizationGroupMembers', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.OrganizationGroupMembers
                (
                    OrganizationGroupMemberId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_OrganizationGroupMembers PRIMARY KEY,
                    OrganizationGroupId int NOT NULL,
                    TenantUserId bigint NOT NULL,
                    IsAdmin bit NOT NULL,
                    IsMuted bit NOT NULL,
                    IsActive bit NULL CONSTRAINT DF_OrganizationGroupMembers_IsActive DEFAULT(1),
                    AddedByUserId bigint NOT NULL,
                    AddedOn datetime2 NOT NULL CONSTRAINT DF_OrganizationGroupMembers_AddedOn DEFAULT(GETUTCDATE()),
                    CONSTRAINT FK_OrganizationGroupMembers_OrganizationGroups_OrganizationGroupId FOREIGN KEY (OrganizationGroupId) REFERENCES dbo.OrganizationGroups(OrganizationGroupId) ON DELETE CASCADE,
                    CONSTRAINT FK_OrganizationGroupMembers_TenantUsers_TenantUserId FOREIGN KEY (TenantUserId) REFERENCES dbo.TenantUsers(UserId),
                    CONSTRAINT FK_OrganizationGroupMembers_TenantUsers_AddedByUserId FOREIGN KEY (AddedByUserId) REFERENCES dbo.TenantUsers(UserId)
                );
            END;

            IF OBJECT_ID(N'dbo.OrganizationGroupChatMessages', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.OrganizationGroupChatMessages
                (
                    OrganizationGroupChatMessageId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_OrganizationGroupChatMessages PRIMARY KEY,
                    OrganizationGroupId int NOT NULL,
                    SenderUserId bigint NOT NULL,
                    Message nvarchar(max) NOT NULL,
                    CreatedAtUtc datetime2 NOT NULL CONSTRAINT DF_OrganizationGroupChatMessages_CreatedAtUtc DEFAULT(GETUTCDATE()),
                    IsActive bit NULL CONSTRAINT DF_OrganizationGroupChatMessages_IsActive DEFAULT(1),
                    CONSTRAINT FK_OrganizationGroupChatMessages_OrganizationGroups_OrganizationGroupId FOREIGN KEY (OrganizationGroupId) REFERENCES dbo.OrganizationGroups(OrganizationGroupId) ON DELETE CASCADE,
                    CONSTRAINT FK_OrganizationGroupChatMessages_TenantUsers_SenderUserId FOREIGN KEY (SenderUserId) REFERENCES dbo.TenantUsers(UserId)
                );
            END;

            IF OBJECT_ID(N'dbo.OrganizationGroupChatMessages', N'U') IS NOT NULL
                AND COL_LENGTH(N'dbo.OrganizationGroupChatMessages', N'EditedAtUtc') IS NULL
                ALTER TABLE dbo.OrganizationGroupChatMessages ADD EditedAtUtc datetime2 NULL;

            IF OBJECT_ID(N'dbo.OrganizationGroupChatMessages', N'U') IS NOT NULL
                AND EXISTS (
                    SELECT 1
                    FROM sys.columns
                    WHERE object_id = OBJECT_ID(N'dbo.OrganizationGroupChatMessages')
                        AND name = N'Message'
                        AND max_length <> -1)
                ALTER TABLE dbo.OrganizationGroupChatMessages ALTER COLUMN Message nvarchar(max) NOT NULL;

            IF OBJECT_ID(N'dbo.OrganizationGroupCalls', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.OrganizationGroupCalls
                (
                    OrganizationGroupCallId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_OrganizationGroupCalls PRIMARY KEY,
                    OrganizationGroupId int NOT NULL,
                    CallerUserId bigint NOT NULL,
                    ReceiverUserId bigint NOT NULL,
                    CallType nvarchar(20) NOT NULL,
                    Status nvarchar(24) NOT NULL CONSTRAINT DF_OrganizationGroupCalls_Status DEFAULT(N'ringing'),
                    StartedAtUtc datetime2 NOT NULL CONSTRAINT DF_OrganizationGroupCalls_StartedAtUtc DEFAULT(GETUTCDATE()),
                    AnsweredAtUtc datetime2 NULL,
                    EndedAtUtc datetime2 NULL,
                    DurationSeconds int NOT NULL CONSTRAINT DF_OrganizationGroupCalls_DurationSeconds DEFAULT(0),
                    EndReason nvarchar(80) NULL,
                    CONSTRAINT FK_OrganizationGroupCalls_OrganizationGroups_OrganizationGroupId FOREIGN KEY (OrganizationGroupId) REFERENCES dbo.OrganizationGroups(OrganizationGroupId) ON DELETE CASCADE
                );
            END;

            IF OBJECT_ID(N'dbo.UserNotifications', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.UserNotifications
                (
                    UserNotificationId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_UserNotifications PRIMARY KEY,
                    UserId bigint NOT NULL,
                    Title nvarchar(160) NOT NULL,
                    Message nvarchar(500) NOT NULL,
                    Category nvarchar(40) NOT NULL CONSTRAINT DF_UserNotifications_Category DEFAULT(N'License'),
                    ActionLabel nvarchar(80) NULL,
                    ActionUrl nvarchar(300) NULL,
                    IsRead bit NOT NULL CONSTRAINT DF_UserNotifications_IsRead DEFAULT(0),
                    CreatedAtUtc datetime2 NOT NULL CONSTRAINT DF_UserNotifications_CreatedAtUtc DEFAULT(GETUTCDATE()),
                    CONSTRAINT FK_UserNotifications_TenantUsers_UserId FOREIGN KEY (UserId) REFERENCES dbo.TenantUsers(UserId) ON DELETE CASCADE
                );
            END;

            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrganizationGroups_CreatedByUserId' AND object_id = OBJECT_ID(N'dbo.OrganizationGroups'))
                CREATE INDEX IX_OrganizationGroups_CreatedByUserId ON dbo.OrganizationGroups(CreatedByUserId);
            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrganizationGroups_TenantId_Name' AND object_id = OBJECT_ID(N'dbo.OrganizationGroups'))
                CREATE UNIQUE INDEX IX_OrganizationGroups_TenantId_Name ON dbo.OrganizationGroups(TenantId, Name);
            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrganizationGroupMembers_AddedByUserId' AND object_id = OBJECT_ID(N'dbo.OrganizationGroupMembers'))
                CREATE INDEX IX_OrganizationGroupMembers_AddedByUserId ON dbo.OrganizationGroupMembers(AddedByUserId);
            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrganizationGroupMembers_TenantUserId' AND object_id = OBJECT_ID(N'dbo.OrganizationGroupMembers'))
                CREATE INDEX IX_OrganizationGroupMembers_TenantUserId ON dbo.OrganizationGroupMembers(TenantUserId);
            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrganizationGroupMembers_OrganizationGroupId_TenantUserId' AND object_id = OBJECT_ID(N'dbo.OrganizationGroupMembers'))
                CREATE UNIQUE INDEX IX_OrganizationGroupMembers_OrganizationGroupId_TenantUserId ON dbo.OrganizationGroupMembers(OrganizationGroupId, TenantUserId);
            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrganizationGroupChatMessages_OrganizationGroupId_CreatedAtUtc' AND object_id = OBJECT_ID(N'dbo.OrganizationGroupChatMessages'))
                CREATE INDEX IX_OrganizationGroupChatMessages_OrganizationGroupId_CreatedAtUtc ON dbo.OrganizationGroupChatMessages(OrganizationGroupId, CreatedAtUtc);
            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrganizationGroupChatMessages_SenderUserId' AND object_id = OBJECT_ID(N'dbo.OrganizationGroupChatMessages'))
                CREATE INDEX IX_OrganizationGroupChatMessages_SenderUserId ON dbo.OrganizationGroupChatMessages(SenderUserId);
            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrganizationGroupCalls_OrganizationGroupId_StartedAtUtc' AND object_id = OBJECT_ID(N'dbo.OrganizationGroupCalls'))
                CREATE INDEX IX_OrganizationGroupCalls_OrganizationGroupId_StartedAtUtc ON dbo.OrganizationGroupCalls(OrganizationGroupId, StartedAtUtc DESC);
            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrganizationGroupCalls_CallerUserId_ReceiverUserId_Status' AND object_id = OBJECT_ID(N'dbo.OrganizationGroupCalls'))
                CREATE INDEX IX_OrganizationGroupCalls_CallerUserId_ReceiverUserId_Status ON dbo.OrganizationGroupCalls(CallerUserId, ReceiverUserId, Status);
            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UserNotifications_UserId_IsRead_CreatedAtUtc' AND object_id = OBJECT_ID(N'dbo.UserNotifications'))
                CREATE INDEX IX_UserNotifications_UserId_IsRead_CreatedAtUtc ON dbo.UserNotifications(UserId, IsRead, CreatedAtUtc);
            """
        );
    }
    catch (Exception ex)
    {
        app.Logger.LogCritical(
            ex,
            "Database startup failed. Check `ConnectionStrings:DefaultConnection` (for example in `appsettings.Local.json`) and ensure SQL Server is reachable.");
        throw;
    }
}

try
{
    await DataSeeder.SeedRolesAndAdminAsync(app.Services);
    await DataSeeder.SeedAddressCountriesAndStatesAsync(app.Services);
    await DataSeeder.SeedSoftwareProductCategoriesAsync(app.Services);
    await DataSeeder.SeedProductsAsync(app.Services);
    await DataSeeder.SeedSoftwareAppsAsync(app.Services);
    await DataSeeder.SeedProductPlansAsync(app.Services);
}
catch (Exception ex)
{
    app.Logger.LogCritical(ex, "Data seeding failed.");
    throw;
}

app.Run();
