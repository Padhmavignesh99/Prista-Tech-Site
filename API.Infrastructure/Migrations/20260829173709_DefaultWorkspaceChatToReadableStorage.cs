using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class DefaultWorkspaceChatToReadableStorage : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<bool>(
                name: "RequireEndToEndEncryption",
                table: "OrganizationGroups",
                type: "bit",
                nullable: false,
                defaultValue: false,
                oldClrType: typeof(bool),
                oldType: "bit",
                oldDefaultValue: true);

            migrationBuilder.Sql("UPDATE [OrganizationGroups] SET [RequireEndToEndEncryption] = 0 WHERE [RequireEndToEndEncryption] <> 0;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE [OrganizationGroups] SET [RequireEndToEndEncryption] = 1 WHERE [RequireEndToEndEncryption] = 0;");

            migrationBuilder.AlterColumn<bool>(
                name: "RequireEndToEndEncryption",
                table: "OrganizationGroups",
                type: "bit",
                nullable: false,
                defaultValue: true,
                oldClrType: typeof(bool),
                oldType: "bit",
                oldDefaultValue: false);
        }
    }
}
