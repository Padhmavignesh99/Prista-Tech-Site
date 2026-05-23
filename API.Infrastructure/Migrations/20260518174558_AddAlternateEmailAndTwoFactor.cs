using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddAlternateEmailAndTwoFactor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "TwoFactorEnabled",
                table: "TenantUsers",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "TwoFactorMethod",
                table: "TenantUsers",
                type: "nvarchar(32)",
                maxLength: 32,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TwoFactorSecret",
                table: "TenantUsers",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "UserTwoFactorCodes",
                columns: table => new
                {
                    UserTwoFactorCodeId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    ChallengeToken = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Method = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    Code = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: true),
                    ExpiresAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsUsed = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserTwoFactorCodes", x => x.UserTwoFactorCodeId);
                    table.ForeignKey(
                        name: "FK_UserTwoFactorCodes_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.UpdateData(
                table: "TenantUsers",
                keyColumn: "UserId",
                keyValue: 1L,
                columns: new[] { "TwoFactorMethod", "TwoFactorSecret" },
                values: new object[] { null, null });

            migrationBuilder.UpdateData(
                table: "TenantUsers",
                keyColumn: "UserId",
                keyValue: 2L,
                columns: new[] { "TwoFactorMethod", "TwoFactorSecret" },
                values: new object[] { null, null });

            migrationBuilder.UpdateData(
                table: "TenantUsers",
                keyColumn: "UserId",
                keyValue: 3L,
                columns: new[] { "TwoFactorMethod", "TwoFactorSecret" },
                values: new object[] { null, null });

            migrationBuilder.CreateIndex(
                name: "IX_UserTwoFactorCodes_ChallengeToken",
                table: "UserTwoFactorCodes",
                column: "ChallengeToken",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserTwoFactorCodes_UserId_Method_IsUsed",
                table: "UserTwoFactorCodes",
                columns: new[] { "UserId", "Method", "IsUsed" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "UserTwoFactorCodes");

            migrationBuilder.DropColumn(
                name: "TwoFactorEnabled",
                table: "TenantUsers");

            migrationBuilder.DropColumn(
                name: "TwoFactorMethod",
                table: "TenantUsers");

            migrationBuilder.DropColumn(
                name: "TwoFactorSecret",
                table: "TenantUsers");
        }
    }
}
