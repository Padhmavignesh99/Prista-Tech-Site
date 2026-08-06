using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RemoveGroupChat : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "OrganizationGroupChatMessages");

            migrationBuilder.DropColumn(
                name: "OnlyAdminsCanPost",
                table: "OrganizationGroups");

        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "OnlyAdminsCanPost",
                table: "OrganizationGroups",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "OrganizationGroupChatMessages",
                columns: table => new
                {
                    OrganizationGroupChatMessageId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    SenderUserId = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    EditedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    Message = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrganizationGroupChatMessages", x => x.OrganizationGroupChatMessageId);
                    table.ForeignKey(
                        name: "FK_OrganizationGroupChatMessages_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_OrganizationGroupChatMessages_TenantUsers_SenderUserId",
                        column: x => x.SenderUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroupChatMessages_OrganizationGroupId_CreatedAtUtc",
                table: "OrganizationGroupChatMessages",
                columns: new[] { "OrganizationGroupId", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroupChatMessages_SenderUserId",
                table: "OrganizationGroupChatMessages",
                column: "SenderUserId");
        }
    }
}
