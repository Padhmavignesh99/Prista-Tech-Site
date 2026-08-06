using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceMeetingGateway : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DialInAccessCode",
                table: "WorkspaceChatCallSessions",
                type: "nvarchar(40)",
                maxLength: 40,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DialInPhoneNumber",
                table: "WorkspaceChatCallSessions",
                type: "nvarchar(40)",
                maxLength: 40,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LiveStreamPlatform",
                table: "WorkspaceChatCallSessions",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LiveStreamPlaybackUrl",
                table: "WorkspaceChatCallSessions",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LiveStreamProviderId",
                table: "WorkspaceChatCallSessions",
                type: "nvarchar(160)",
                maxLength: 160,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LiveStreamStatus",
                table: "WorkspaceChatCallSessions",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TelephonyConferenceId",
                table: "WorkspaceChatCallSessions",
                type: "nvarchar(160)",
                maxLength: 160,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DialInAccessCode",
                table: "WorkspaceChatCallSessions");

            migrationBuilder.DropColumn(
                name: "DialInPhoneNumber",
                table: "WorkspaceChatCallSessions");

            migrationBuilder.DropColumn(
                name: "LiveStreamPlatform",
                table: "WorkspaceChatCallSessions");

            migrationBuilder.DropColumn(
                name: "LiveStreamPlaybackUrl",
                table: "WorkspaceChatCallSessions");

            migrationBuilder.DropColumn(
                name: "LiveStreamProviderId",
                table: "WorkspaceChatCallSessions");

            migrationBuilder.DropColumn(
                name: "LiveStreamStatus",
                table: "WorkspaceChatCallSessions");

            migrationBuilder.DropColumn(
                name: "TelephonyConferenceId",
                table: "WorkspaceChatCallSessions");
        }
    }
}
