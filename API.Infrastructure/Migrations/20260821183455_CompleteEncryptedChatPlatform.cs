using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CompleteEncryptedChatPlatform : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "DeliveredAtUtc",
                table: "WorkspaceChatReadReceipts",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsChatLocked",
                table: "WorkspaceChatPreferences",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeletedLocally",
                table: "WorkspaceChatPreferences",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsHidden",
                table: "WorkspaceChatPreferences",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "MarkedUnreadAtUtc",
                table: "WorkspaceChatPreferences",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MediaAutoDownload",
                table: "WorkspaceChatPreferences",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "inherit");

            migrationBuilder.AddColumn<bool>(
                name: "MediaVisible",
                table: "WorkspaceChatPreferences",
                type: "bit",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<string>(
                name: "Theme",
                table: "WorkspaceChatPreferences",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: true);

            migrationBuilder.AddColumn<long>(
                name: "UnreadFromMessageId",
                table: "WorkspaceChatPreferences",
                type: "bigint",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Wallpaper",
                table: "WorkspaceChatPreferences",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ClosedAtUtc",
                table: "WorkspaceChatPolls",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ClosesAtUtc",
                table: "WorkspaceChatPolls",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<long>(
                name: "CreatedByUserId",
                table: "WorkspaceChatPolls",
                type: "bigint",
                nullable: false,
                defaultValue: 0L);

            migrationBuilder.AddColumn<bool>(
                name: "IsAnonymous",
                table: "WorkspaceChatPolls",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "EncryptedAttachmentMetadata",
                table: "WorkspaceChatMessages",
                type: "nvarchar(max)",
                maxLength: 8000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EncryptedPayload",
                table: "WorkspaceChatMessages",
                type: "nvarchar(max)",
                maxLength: 16000,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "EncryptedPayloadVersion",
                table: "WorkspaceChatMessages",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<long>(
                name: "EncryptionEpochId",
                table: "WorkspaceChatMessages",
                type: "bigint",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EncryptionNonce",
                table: "WorkspaceChatMessages",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ExpiresAtUtc",
                table: "WorkspaceChatMessages",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<long>(
                name: "ForwardedFromMessageId",
                table: "WorkspaceChatMessages",
                type: "bigint",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsTombstoned",
                table: "WorkspaceChatMessages",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "TombstoneReason",
                table: "WorkspaceChatMessages",
                type: "nvarchar(80)",
                maxLength: 80,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "TombstonedAtUtc",
                table: "WorkspaceChatMessages",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<long>(
                name: "TombstonedByUserId",
                table: "WorkspaceChatMessages",
                type: "bigint",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "AddMembersPermission",
                table: "OrganizationGroups",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: false,
                defaultValue: "admins-only");

            migrationBuilder.AddColumn<string>(
                name: "CreatePollsPermission",
                table: "OrganizationGroups",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: false,
                defaultValue: "all-members");

            migrationBuilder.AddColumn<int>(
                name: "DisappearingMessagesHours",
                table: "OrganizationGroups",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EditInfoPermission",
                table: "OrganizationGroups",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: false,
                defaultValue: "admins-only");

            migrationBuilder.AddColumn<string>(
                name: "MentionEveryonePermission",
                table: "OrganizationGroups",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: false,
                defaultValue: "admins-only");

            migrationBuilder.AddColumn<long>(
                name: "OwnerUserId",
                table: "OrganizationGroups",
                type: "bigint",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PinMessagesPermission",
                table: "OrganizationGroups",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: false,
                defaultValue: "admins-only");

            migrationBuilder.AddColumn<string>(
                name: "RemoveMessagesPermission",
                table: "OrganizationGroups",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: false,
                defaultValue: "admins-only");

            migrationBuilder.AddColumn<bool>(
                name: "RequireEndToEndEncryption",
                table: "OrganizationGroups",
                type: "bit",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<string>(
                name: "SendMediaPermission",
                table: "OrganizationGroups",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: false,
                defaultValue: "all-members");

            migrationBuilder.AddColumn<string>(
                name: "SendMessagesPermission",
                table: "OrganizationGroups",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: false,
                defaultValue: "all-members");

            migrationBuilder.AddColumn<bool>(
                name: "IsExternal",
                table: "OrganizationGroupMembers",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "Role",
                table: "OrganizationGroupMembers",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "member");

            migrationBuilder.Sql("""
                UPDATE OrganizationGroups
                SET OwnerUserId = CreatedByUserId,
                    SendMessagesPermission = CASE WHEN MessagePermission = 'admins-only' THEN 'admins-only' ELSE 'all-members' END;
                UPDATE OrganizationGroupMembers
                SET Role = CASE WHEN IsAdmin = 1 THEN 'admin' ELSE 'member' END;
                UPDATE p
                SET CreatedByUserId = m.SenderUserId
                FROM WorkspaceChatPolls p
                INNER JOIN WorkspaceChatMessages m ON m.WorkspaceChatMessageId = p.WorkspaceChatMessageId;
                """);

            migrationBuilder.CreateTable(
                name: "WorkspaceChatConversationInvites",
                columns: table => new
                {
                    WorkspaceChatConversationInviteId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    CreatedByUserId = table.Column<long>(type: "bigint", nullable: false),
                    TokenHash = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ExpiresAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RevokedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    UseCount = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatConversationInvites", x => x.WorkspaceChatConversationInviteId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatConversationInvites_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatEncryptionEpochs",
                columns: table => new
                {
                    WorkspaceChatEncryptionEpochId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    EpochNumber = table.Column<int>(type: "int", nullable: false),
                    CreatedByUserId = table.Column<long>(type: "bigint", nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RetiredAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatEncryptionEpochs", x => x.WorkspaceChatEncryptionEpochId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatEncryptionEpochs_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatMessageDeletions",
                columns: table => new
                {
                    WorkspaceChatMessageDeletionId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    DeletedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatMessageDeletions", x => x.WorkspaceChatMessageDeletionId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatMessageDeletions_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatMessageDeletions_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatMessageEditVersions",
                columns: table => new
                {
                    WorkspaceChatMessageEditVersionId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    EditedByUserId = table.Column<long>(type: "bigint", nullable: false),
                    EncryptionEpochId = table.Column<long>(type: "bigint", nullable: true),
                    EncryptedPayload = table.Column<string>(type: "nvarchar(max)", maxLength: 16000, nullable: true),
                    EncryptionNonce = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    LegacyBody = table.Column<string>(type: "nvarchar(max)", maxLength: 8000, nullable: true),
                    EditedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatMessageEditVersions", x => x.WorkspaceChatMessageEditVersionId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatMessageEditVersions_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatSavedMessages",
                columns: table => new
                {
                    WorkspaceChatSavedMessageId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatSavedMessages", x => x.WorkspaceChatSavedMessageId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatSavedMessages_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatSavedMessages_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatUserSettings",
                columns: table => new
                {
                    WorkspaceChatUserSettingsId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    ShowPresence = table.Column<bool>(type: "bit", nullable: false),
                    SendReadReceipts = table.Column<bool>(type: "bit", nullable: false),
                    ProfileVisibility = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    GroupInviteEligibility = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    DefaultDisappearingMessagesHours = table.Column<int>(type: "int", nullable: true),
                    DirectNotificationLevel = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    GroupNotificationLevel = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    CallNotificationLevel = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    NotificationSound = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    NotificationVibration = table.Column<bool>(type: "bit", nullable: false),
                    ShowNotificationPreview = table.Column<bool>(type: "bit", nullable: false),
                    Theme = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Wallpaper = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Density = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    FontSize = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    WifiAutoDownload = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    CellularAutoDownload = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    RoamingAutoDownload = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    UploadQuality = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Language = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    ReduceMotion = table.Column<bool>(type: "bit", nullable: false),
                    HighContrast = table.Column<bool>(type: "bit", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatUserSettings", x => x.WorkspaceChatUserSettingsId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatUserSettings_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatEncryptionEpochEnvelopes",
                columns: table => new
                {
                    WorkspaceChatEncryptionEpochEnvelopeId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatEncryptionEpochId = table.Column<long>(type: "bigint", nullable: false),
                    RecipientUserId = table.Column<long>(type: "bigint", nullable: false),
                    RecipientDeviceKeyId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    WrappedKey = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    EphemeralPublicKeyJwk = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatEncryptionEpochEnvelopes", x => x.WorkspaceChatEncryptionEpochEnvelopeId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatEncryptionEpochEnvelopes_WorkspaceChatEncryptionEpochs_WorkspaceChatEncryptionEpochId",
                        column: x => x.WorkspaceChatEncryptionEpochId,
                        principalTable: "WorkspaceChatEncryptionEpochs",
                        principalColumn: "WorkspaceChatEncryptionEpochId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessages_OrganizationGroupId_ExpiresAtUtc",
                table: "WorkspaceChatMessages",
                columns: new[] { "OrganizationGroupId", "ExpiresAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatConversationInvites_OrganizationGroupId_ExpiresAtUtc",
                table: "WorkspaceChatConversationInvites",
                columns: new[] { "OrganizationGroupId", "ExpiresAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatConversationInvites_TokenHash",
                table: "WorkspaceChatConversationInvites",
                column: "TokenHash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatEncryptionEpochEnvelopes_WorkspaceChatEncryptionEpochId_RecipientDeviceKeyId",
                table: "WorkspaceChatEncryptionEpochEnvelopes",
                columns: new[] { "WorkspaceChatEncryptionEpochId", "RecipientDeviceKeyId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatEncryptionEpochs_OrganizationGroupId_EpochNumber",
                table: "WorkspaceChatEncryptionEpochs",
                columns: new[] { "OrganizationGroupId", "EpochNumber" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessageDeletions_UserId",
                table: "WorkspaceChatMessageDeletions",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessageDeletions_WorkspaceChatMessageId_UserId",
                table: "WorkspaceChatMessageDeletions",
                columns: new[] { "WorkspaceChatMessageId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessageEditVersions_WorkspaceChatMessageId_EditedAtUtc",
                table: "WorkspaceChatMessageEditVersions",
                columns: new[] { "WorkspaceChatMessageId", "EditedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatSavedMessages_UserId",
                table: "WorkspaceChatSavedMessages",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatSavedMessages_WorkspaceChatMessageId_UserId",
                table: "WorkspaceChatSavedMessages",
                columns: new[] { "WorkspaceChatMessageId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatUserSettings_UserId",
                table: "WorkspaceChatUserSettings",
                column: "UserId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkspaceChatConversationInvites");

            migrationBuilder.DropTable(
                name: "WorkspaceChatEncryptionEpochEnvelopes");

            migrationBuilder.DropTable(
                name: "WorkspaceChatMessageDeletions");

            migrationBuilder.DropTable(
                name: "WorkspaceChatMessageEditVersions");

            migrationBuilder.DropTable(
                name: "WorkspaceChatSavedMessages");

            migrationBuilder.DropTable(
                name: "WorkspaceChatUserSettings");

            migrationBuilder.DropTable(
                name: "WorkspaceChatEncryptionEpochs");

            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatMessages_OrganizationGroupId_ExpiresAtUtc",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "DeliveredAtUtc",
                table: "WorkspaceChatReadReceipts");

            migrationBuilder.DropColumn(
                name: "IsChatLocked",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "IsDeletedLocally",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "IsHidden",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "MarkedUnreadAtUtc",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "MediaAutoDownload",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "MediaVisible",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "Theme",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "UnreadFromMessageId",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "Wallpaper",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "ClosedAtUtc",
                table: "WorkspaceChatPolls");

            migrationBuilder.DropColumn(
                name: "ClosesAtUtc",
                table: "WorkspaceChatPolls");

            migrationBuilder.DropColumn(
                name: "CreatedByUserId",
                table: "WorkspaceChatPolls");

            migrationBuilder.DropColumn(
                name: "IsAnonymous",
                table: "WorkspaceChatPolls");

            migrationBuilder.DropColumn(
                name: "EncryptedAttachmentMetadata",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "EncryptedPayload",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "EncryptedPayloadVersion",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "EncryptionEpochId",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "EncryptionNonce",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "ExpiresAtUtc",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "ForwardedFromMessageId",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "IsTombstoned",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "TombstoneReason",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "TombstonedAtUtc",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "TombstonedByUserId",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "AddMembersPermission",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "CreatePollsPermission",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "DisappearingMessagesHours",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "EditInfoPermission",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "MentionEveryonePermission",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "OwnerUserId",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "PinMessagesPermission",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "RemoveMessagesPermission",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "RequireEndToEndEncryption",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "SendMediaPermission",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "SendMessagesPermission",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "IsExternal",
                table: "OrganizationGroupMembers");

            migrationBuilder.DropColumn(
                name: "Role",
                table: "OrganizationGroupMembers");
        }
    }
}
