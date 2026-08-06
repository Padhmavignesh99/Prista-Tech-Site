using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatWaitingRoomSecurity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PasswordHash",
                table: "WorkspaceChatCallSessions",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "WaitingRoomEnabled",
                table: "WorkspaceChatCallSessions",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "AdmissionStatus",
                table: "WorkspaceChatCallParticipants",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: false,
                defaultValue: "");

            migrationBuilder.Sql("UPDATE WorkspaceChatCallParticipants SET AdmissionStatus = 'admitted' WHERE AdmissionStatus = '';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PasswordHash",
                table: "WorkspaceChatCallSessions");

            migrationBuilder.DropColumn(
                name: "WaitingRoomEnabled",
                table: "WorkspaceChatCallSessions");

            migrationBuilder.DropColumn(
                name: "AdmissionStatus",
                table: "WorkspaceChatCallParticipants");
        }
    }
}
