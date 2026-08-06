using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatEndToEndEncryption : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsEndToEndEncrypted",
                table: "WorkspaceChatMessages",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "WorkspaceChatDeviceEncryptionKeys",
                columns: table => new
                {
                    WorkspaceChatDeviceEncryptionKeyId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    DeviceKeyId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    PublicKeyJwk = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    DeviceName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    LastUsedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RevokedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatDeviceEncryptionKeys", x => x.WorkspaceChatDeviceEncryptionKeyId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatDeviceEncryptionKeys_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatDeviceEncryptionKeys_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatEncryptedEnvelopes",
                columns: table => new
                {
                    WorkspaceChatEncryptedEnvelopeId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    RecipientUserId = table.Column<long>(type: "bigint", nullable: false),
                    RecipientDeviceKeyId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Ciphertext = table.Column<string>(type: "nvarchar(max)", maxLength: 12000, nullable: false),
                    Iv = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    WrappedKey = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    EphemeralPublicKeyJwk = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatEncryptedEnvelopes", x => x.WorkspaceChatEncryptedEnvelopeId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatEncryptedEnvelopes_TenantUsers_RecipientUserId",
                        column: x => x.RecipientUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatEncryptedEnvelopes_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatDeviceEncryptionKeys_TenantId_UserId_DeviceKeyId",
                table: "WorkspaceChatDeviceEncryptionKeys",
                columns: new[] { "TenantId", "UserId", "DeviceKeyId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatDeviceEncryptionKeys_UserId",
                table: "WorkspaceChatDeviceEncryptionKeys",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatEncryptedEnvelopes_RecipientUserId",
                table: "WorkspaceChatEncryptedEnvelopes",
                column: "RecipientUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatEncryptedEnvelopes_WorkspaceChatMessageId_RecipientDeviceKeyId",
                table: "WorkspaceChatEncryptedEnvelopes",
                columns: new[] { "WorkspaceChatMessageId", "RecipientDeviceKeyId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkspaceChatDeviceEncryptionKeys");

            migrationBuilder.DropTable(
                name: "WorkspaceChatEncryptedEnvelopes");

            migrationBuilder.DropColumn(
                name: "IsEndToEndEncrypted",
                table: "WorkspaceChatMessages");
        }
    }
}
