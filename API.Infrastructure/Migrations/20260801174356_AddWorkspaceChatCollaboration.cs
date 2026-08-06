using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatCollaboration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(name: "IsPinned", table: "WorkspaceChatMessages", type: "bit", nullable: false, defaultValue: false);
            migrationBuilder.AddColumn<long>(name: "ReplyToMessageId", table: "WorkspaceChatMessages", type: "bigint", nullable: true);
            migrationBuilder.AddColumn<string>(name: "ReplyPreview", table: "WorkspaceChatMessages", type: "nvarchar(240)", maxLength: 240, nullable: true);
            migrationBuilder.AddColumn<string>(name: "ReplySenderName", table: "WorkspaceChatMessages", type: "nvarchar(160)", maxLength: 160, nullable: true);

            migrationBuilder.CreateTable(
                name: "WorkspaceChatReactions",
                columns: table => new
                {
                    WorkspaceChatReactionId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    Emoji = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatReactions", x => x.WorkspaceChatReactionId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatReactions_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatReactions_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatReactions_UserId",
                table: "WorkspaceChatReactions",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatReactions_WorkspaceChatMessageId_UserId_Emoji",
                table: "WorkspaceChatReactions",
                columns: new[] { "WorkspaceChatMessageId", "UserId", "Emoji" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkspaceChatReactions");

            migrationBuilder.DropColumn(name: "IsPinned", table: "WorkspaceChatMessages");
            migrationBuilder.DropColumn(name: "ReplyToMessageId", table: "WorkspaceChatMessages");
            migrationBuilder.DropColumn(name: "ReplyPreview", table: "WorkspaceChatMessages");
            migrationBuilder.DropColumn(name: "ReplySenderName", table: "WorkspaceChatMessages");
        }
    }
}
