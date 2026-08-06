using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddRevocableAuthSessions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsRevoked",
                table: "LoginActivities",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "LastSeenAtUtc",
                table: "LoginActivities",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "RevokedAtUtc",
                table: "LoginActivities",
                type: "datetime2",
                nullable: true);

            migrationBuilder.Sql("UPDATE [LoginActivities] SET [IsRevoked] = 1, [RevokedAtUtc] = GETUTCDATE()");

            migrationBuilder.CreateIndex(
                name: "IX_LoginActivities_UserId_IsRevoked_LoginAtUtc",
                table: "LoginActivities",
                columns: new[] { "UserId", "IsRevoked", "LoginAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_LoginActivities_UserId_IsRevoked_LoginAtUtc",
                table: "LoginActivities");

            migrationBuilder.DropColumn(
                name: "IsRevoked",
                table: "LoginActivities");

            migrationBuilder.DropColumn(
                name: "LastSeenAtUtc",
                table: "LoginActivities");

            migrationBuilder.DropColumn(
                name: "RevokedAtUtc",
                table: "LoginActivities");
        }
    }
}
