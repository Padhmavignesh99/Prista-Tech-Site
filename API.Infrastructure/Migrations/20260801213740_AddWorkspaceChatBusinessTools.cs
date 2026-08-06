using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatBusinessTools : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "BusinessLabel",
                table: "WorkspaceChatPreferences",
                type: "nvarchar(40)",
                maxLength: 40,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "WorkspaceChatBusinessProfiles",
                columns: table => new
                {
                    WorkspaceChatBusinessProfileId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    UpdatedByUserId = table.Column<long>(type: "bigint", nullable: false),
                    BusinessName = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Category = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    Description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    Email = table.Column<string>(type: "nvarchar(254)", maxLength: 254, nullable: true),
                    Website = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    Address = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    GreetingEnabled = table.Column<bool>(type: "bit", nullable: false),
                    GreetingMessage = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    AwayEnabled = table.Column<bool>(type: "bit", nullable: false),
                    AwayMessage = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatBusinessProfiles", x => x.WorkspaceChatBusinessProfileId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatBusinessProfiles_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatBusinessProfiles_TenantUsers_UpdatedByUserId",
                        column: x => x.UpdatedByUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatBusinessProfiles_OrganizationGroupId",
                table: "WorkspaceChatBusinessProfiles",
                column: "OrganizationGroupId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatBusinessProfiles_UpdatedByUserId",
                table: "WorkspaceChatBusinessProfiles",
                column: "UpdatedByUserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkspaceChatBusinessProfiles");

            migrationBuilder.DropColumn(
                name: "BusinessLabel",
                table: "WorkspaceChatPreferences");
        }
    }
}
