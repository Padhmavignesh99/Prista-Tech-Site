using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatBreakoutRooms : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "BreakoutRoomsJson",
                table: "WorkspaceChatCallSessions",
                type: "nvarchar(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RoomName",
                table: "WorkspaceChatCallParticipants",
                type: "nvarchar(80)",
                maxLength: 80,
                nullable: false,
                defaultValue: "main");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BreakoutRoomsJson",
                table: "WorkspaceChatCallSessions");

            migrationBuilder.DropColumn(
                name: "RoomName",
                table: "WorkspaceChatCallParticipants");
        }
    }
}
