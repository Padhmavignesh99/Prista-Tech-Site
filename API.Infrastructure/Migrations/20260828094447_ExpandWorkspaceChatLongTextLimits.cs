using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ExpandWorkspaceChatLongTextLimits : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "Body",
                table: "WorkspaceChatMessages",
                type: "nvarchar(max)",
                maxLength: 65536,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldMaxLength: 10000);

            migrationBuilder.AlterColumn<string>(
                name: "EncryptedPayload",
                table: "WorkspaceChatMessages",
                type: "nvarchar(max)",
                maxLength: 1500000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldMaxLength: 70000,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "EncryptedPayload",
                table: "WorkspaceChatMessageEditVersions",
                type: "nvarchar(max)",
                maxLength: 1500000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldMaxLength: 70000,
                oldNullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "Body",
                table: "WorkspaceChatMessages",
                type: "nvarchar(max)",
                maxLength: 10000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldMaxLength: 65536);

            migrationBuilder.AlterColumn<string>(
                name: "EncryptedPayload",
                table: "WorkspaceChatMessages",
                type: "nvarchar(max)",
                maxLength: 70000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldMaxLength: 1500000,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "EncryptedPayload",
                table: "WorkspaceChatMessageEditVersions",
                type: "nvarchar(max)",
                maxLength: 70000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldMaxLength: 1500000,
                oldNullable: true);
        }
    }
}
