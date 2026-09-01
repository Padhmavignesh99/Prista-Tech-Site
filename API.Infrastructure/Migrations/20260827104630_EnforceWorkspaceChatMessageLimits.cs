using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class EnforceWorkspaceChatMessageLimits : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "ReplyPreview",
                table: "WorkspaceChatMessages",
                type: "nvarchar(max)",
                maxLength: 5000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(240)",
                oldMaxLength: 240,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Body",
                table: "WorkspaceChatMessages",
                type: "nvarchar(max)",
                maxLength: 10000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(4000)",
                oldMaxLength: 4000);

            migrationBuilder.AddColumn<double>(name: "AttachmentDurationSeconds", table: "WorkspaceChatMessages", type: "float", nullable: true);
            migrationBuilder.AddColumn<int>(name: "AttachmentHeight", table: "WorkspaceChatMessages", type: "int", nullable: true);
            migrationBuilder.AddColumn<string>(name: "AttachmentMimeType", table: "WorkspaceChatMessages", type: "nvarchar(160)", maxLength: 160, nullable: true);
            migrationBuilder.AddColumn<long>(name: "AttachmentSizeBytes", table: "WorkspaceChatMessages", type: "bigint", nullable: true);
            migrationBuilder.AddColumn<int>(name: "AttachmentWidth", table: "WorkspaceChatMessages", type: "int", nullable: true);
            migrationBuilder.AddColumn<string>(name: "ThumbnailUrl", table: "WorkspaceChatMessages", type: "nvarchar(1000)", maxLength: 1000, nullable: true);

        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "AttachmentDurationSeconds", table: "WorkspaceChatMessages");
            migrationBuilder.DropColumn(name: "AttachmentHeight", table: "WorkspaceChatMessages");
            migrationBuilder.DropColumn(name: "AttachmentMimeType", table: "WorkspaceChatMessages");
            migrationBuilder.DropColumn(name: "AttachmentSizeBytes", table: "WorkspaceChatMessages");
            migrationBuilder.DropColumn(name: "AttachmentWidth", table: "WorkspaceChatMessages");
            migrationBuilder.DropColumn(name: "ThumbnailUrl", table: "WorkspaceChatMessages");

            migrationBuilder.AlterColumn<string>(
                name: "ReplyPreview",
                table: "WorkspaceChatMessages",
                type: "nvarchar(240)",
                maxLength: 240,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldMaxLength: 5000,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Body",
                table: "WorkspaceChatMessages",
                type: "nvarchar(4000)",
                maxLength: 4000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldMaxLength: 10000);

        }
    }
}
