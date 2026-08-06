using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatCallAttendance : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "WorkspaceChatCallSessions",
                columns: table => new
                {
                    WorkspaceChatCallSessionId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    HostUserId = table.Column<long>(type: "bigint", nullable: false),
                    CallType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    StartedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EndedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatCallSessions", x => x.WorkspaceChatCallSessionId);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatCallParticipants",
                columns: table => new
                {
                    WorkspaceChatCallParticipantId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatCallSessionId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    ConnectionId = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    IsCoHost = table.Column<bool>(type: "bit", nullable: false),
                    JoinedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    LeftAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatCallParticipants", x => x.WorkspaceChatCallParticipantId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatCallParticipants_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatCallParticipants_WorkspaceChatCallSessions_WorkspaceChatCallSessionId",
                        column: x => x.WorkspaceChatCallSessionId,
                        principalTable: "WorkspaceChatCallSessions",
                        principalColumn: "WorkspaceChatCallSessionId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatCallParticipants_UserId",
                table: "WorkspaceChatCallParticipants",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatCallParticipants_WorkspaceChatCallSessionId_ConnectionId",
                table: "WorkspaceChatCallParticipants",
                columns: new[] { "WorkspaceChatCallSessionId", "ConnectionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatCallSessions_OrganizationGroupId_StartedAtUtc",
                table: "WorkspaceChatCallSessions",
                columns: new[] { "OrganizationGroupId", "StartedAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkspaceChatCallParticipants");

            migrationBuilder.DropTable(
                name: "WorkspaceChatCallSessions");
        }
    }
}
