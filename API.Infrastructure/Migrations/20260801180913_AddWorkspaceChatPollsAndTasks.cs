using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatPollsAndTasks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "WorkspaceChatPolls",
                columns: table => new
                {
                    WorkspaceChatPollId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    Question = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    AllowsMultiple = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatPolls", x => x.WorkspaceChatPollId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPolls_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatTasks",
                columns: table => new
                {
                    WorkspaceChatTaskId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(240)", maxLength: 240, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    DueAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    AssignedUserId = table.Column<long>(type: "bigint", nullable: true),
                    Status = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    CompletedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatTasks", x => x.WorkspaceChatTaskId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatTasks_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatPollOptions",
                columns: table => new
                {
                    WorkspaceChatPollOptionId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatPollId = table.Column<long>(type: "bigint", nullable: false),
                    Text = table.Column<string>(type: "nvarchar(240)", maxLength: 240, nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatPollOptions", x => x.WorkspaceChatPollOptionId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPollOptions_WorkspaceChatPolls_WorkspaceChatPollId",
                        column: x => x.WorkspaceChatPollId,
                        principalTable: "WorkspaceChatPolls",
                        principalColumn: "WorkspaceChatPollId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatPollVotes",
                columns: table => new
                {
                    WorkspaceChatPollVoteId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatPollOptionId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatPollVotes", x => x.WorkspaceChatPollVoteId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPollVotes_WorkspaceChatPollOptions_WorkspaceChatPollOptionId",
                        column: x => x.WorkspaceChatPollOptionId,
                        principalTable: "WorkspaceChatPollOptions",
                        principalColumn: "WorkspaceChatPollOptionId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPollOptions_WorkspaceChatPollId_SortOrder",
                table: "WorkspaceChatPollOptions",
                columns: new[] { "WorkspaceChatPollId", "SortOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPolls_WorkspaceChatMessageId",
                table: "WorkspaceChatPolls",
                column: "WorkspaceChatMessageId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPollVotes_WorkspaceChatPollOptionId_UserId",
                table: "WorkspaceChatPollVotes",
                columns: new[] { "WorkspaceChatPollOptionId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatTasks_WorkspaceChatMessageId",
                table: "WorkspaceChatTasks",
                column: "WorkspaceChatMessageId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkspaceChatPollVotes");

            migrationBuilder.DropTable(
                name: "WorkspaceChatTasks");

            migrationBuilder.DropTable(
                name: "WorkspaceChatPollOptions");

            migrationBuilder.DropTable(
                name: "WorkspaceChatPolls");
        }
    }
}
