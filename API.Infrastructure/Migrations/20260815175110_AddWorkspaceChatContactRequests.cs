using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatContactRequests : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "WorkspaceChatContactRequests",
                columns: table => new
                {
                    WorkspaceChatContactRequestId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    RequesterUserId = table.Column<long>(type: "bigint", nullable: false),
                    RecipientUserId = table.Column<long>(type: "bigint", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    RespondedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatContactRequests", x => x.WorkspaceChatContactRequestId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatContactRequests_TenantUsers_RecipientUserId",
                        column: x => x.RecipientUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatContactRequests_TenantUsers_RequesterUserId",
                        column: x => x.RequesterUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatContactRequests_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_RecipientUserId",
                table: "WorkspaceChatContactRequests",
                column: "RecipientUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_RequesterUserId",
                table: "WorkspaceChatContactRequests",
                column: "RequesterUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_TenantId_RecipientUserId_Status_CreatedAtUtc",
                table: "WorkspaceChatContactRequests",
                columns: new[] { "TenantId", "RecipientUserId", "Status", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_TenantId_RequesterUserId_RecipientUserId",
                table: "WorkspaceChatContactRequests",
                columns: new[] { "TenantId", "RequesterUserId", "RecipientUserId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkspaceChatContactRequests");
        }
    }
}
