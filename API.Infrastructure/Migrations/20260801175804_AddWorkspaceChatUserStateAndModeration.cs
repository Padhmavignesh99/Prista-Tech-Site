using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatUserStateAndModeration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "WorkspaceChatBlocks",
                columns: table => new
                {
                    WorkspaceChatBlockId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    BlockedUserId = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatBlocks", x => x.WorkspaceChatBlockId);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatPreferences",
                columns: table => new
                {
                    WorkspaceChatPreferenceId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    IsMuted = table.Column<bool>(type: "bit", nullable: false),
                    IsArchived = table.Column<bool>(type: "bit", nullable: false),
                    IsPinned = table.Column<bool>(type: "bit", nullable: false),
                    ClearBeforeUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DisappearingMessagesHours = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatPreferences", x => x.WorkspaceChatPreferenceId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPreferences_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPreferences_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPreferences_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatReadReceipts",
                columns: table => new
                {
                    WorkspaceChatReadReceiptId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    ReadAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatReadReceipts", x => x.WorkspaceChatReadReceiptId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatReadReceipts_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatReadReceipts_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatReports",
                columns: table => new
                {
                    WorkspaceChatReportId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    ReporterUserId = table.Column<long>(type: "bigint", nullable: false),
                    ReportedUserId = table.Column<long>(type: "bigint", nullable: false),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: true),
                    Reason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatReports", x => x.WorkspaceChatReportId);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatStars",
                columns: table => new
                {
                    WorkspaceChatStarId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatStars", x => x.WorkspaceChatStarId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatStars_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatStars_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatBlocks_UserId_BlockedUserId",
                table: "WorkspaceChatBlocks",
                columns: new[] { "UserId", "BlockedUserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPreferences_OrganizationGroupId_UserId",
                table: "WorkspaceChatPreferences",
                columns: new[] { "OrganizationGroupId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPreferences_TenantId",
                table: "WorkspaceChatPreferences",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPreferences_UserId",
                table: "WorkspaceChatPreferences",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatReadReceipts_UserId",
                table: "WorkspaceChatReadReceipts",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatReadReceipts_WorkspaceChatMessageId_UserId",
                table: "WorkspaceChatReadReceipts",
                columns: new[] { "WorkspaceChatMessageId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatReports_TenantId_Status_CreatedAtUtc",
                table: "WorkspaceChatReports",
                columns: new[] { "TenantId", "Status", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatStars_UserId",
                table: "WorkspaceChatStars",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatStars_WorkspaceChatMessageId_UserId",
                table: "WorkspaceChatStars",
                columns: new[] { "WorkspaceChatMessageId", "UserId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkspaceChatBlocks");

            migrationBuilder.DropTable(
                name: "WorkspaceChatPreferences");

            migrationBuilder.DropTable(
                name: "WorkspaceChatReadReceipts");

            migrationBuilder.DropTable(
                name: "WorkspaceChatReports");

            migrationBuilder.DropTable(
                name: "WorkspaceChatStars");
        }
    }
}
