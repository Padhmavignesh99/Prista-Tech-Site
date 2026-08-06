using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatNotificationsAndAudit : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "NotificationLevel",
                table: "WorkspaceChatPreferences",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "all");

            migrationBuilder.AddColumn<string>(
                name: "NotificationSound",
                table: "WorkspaceChatPreferences",
                type: "nvarchar(32)",
                maxLength: 32,
                nullable: false,
                defaultValue: "default");

            migrationBuilder.AddColumn<bool>(
                name: "ShowNotificationPreview",
                table: "WorkspaceChatPreferences",
                type: "bit",
                nullable: false,
                defaultValue: true);

            migrationBuilder.CreateTable(
                name: "WorkspaceChatAuditEvents",
                columns: table => new
                {
                    WorkspaceChatAuditEventId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: true),
                    ActorUserId = table.Column<long>(type: "bigint", nullable: false),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: true),
                    Action = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    Details = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatAuditEvents", x => x.WorkspaceChatAuditEventId);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatAuditEvents_TenantId_OrganizationGroupId_CreatedAtUtc",
                table: "WorkspaceChatAuditEvents",
                columns: new[] { "TenantId", "OrganizationGroupId", "CreatedAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkspaceChatAuditEvents");

            migrationBuilder.DropColumn(
                name: "NotificationLevel",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "NotificationSound",
                table: "WorkspaceChatPreferences");

            migrationBuilder.DropColumn(
                name: "ShowNotificationPreview",
                table: "WorkspaceChatPreferences");
        }
    }
}
