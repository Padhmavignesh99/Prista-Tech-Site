using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatOfflineIdempotency : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "ClientMessageId",
                table: "WorkspaceChatMessages",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessages_TenantId_SenderUserId_ClientMessageId",
                table: "WorkspaceChatMessages",
                columns: new[] { "TenantId", "SenderUserId", "ClientMessageId" },
                unique: true,
                filter: "[ClientMessageId] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatMessages_TenantId_SenderUserId_ClientMessageId",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "ClientMessageId",
                table: "WorkspaceChatMessages");
        }
    }
}
