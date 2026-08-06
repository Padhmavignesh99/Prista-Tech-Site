using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatMediaAlbumsAndVersions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatMessages_OrganizationGroupId",
                table: "WorkspaceChatMessages");

            migrationBuilder.AddColumn<Guid>(
                name: "AlbumId",
                table: "WorkspaceChatMessages",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "FileThreadId",
                table: "WorkspaceChatMessages",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "FileVersion",
                table: "WorkspaceChatMessages",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<long>(
                name: "PreviousVersionMessageId",
                table: "WorkspaceChatMessages",
                type: "bigint",
                nullable: true);

            migrationBuilder.Sql("UPDATE WorkspaceChatMessages SET FileThreadId = NEWID(), FileVersion = 1 WHERE AttachmentUrl IS NOT NULL AND FileThreadId IS NULL;");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessages_OrganizationGroupId_FileThreadId_FileVersion",
                table: "WorkspaceChatMessages",
                columns: new[] { "OrganizationGroupId", "FileThreadId", "FileVersion" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatMessages_OrganizationGroupId_FileThreadId_FileVersion",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "AlbumId",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "FileThreadId",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "FileVersion",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "PreviousVersionMessageId",
                table: "WorkspaceChatMessages");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessages_OrganizationGroupId",
                table: "WorkspaceChatMessages",
                column: "OrganizationGroupId");
        }
    }
}
