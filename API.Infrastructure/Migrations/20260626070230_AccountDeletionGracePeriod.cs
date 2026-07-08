using System;
using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    [DbContext(typeof(AppDbContext))]
    [Migration("20260626070230_AccountDeletionGracePeriod")]
    public partial class AccountDeletionGracePeriod : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF COL_LENGTH('TenantUsers', 'DeletedAtUtc') IS NULL
                    ALTER TABLE [TenantUsers] ADD [DeletedAtUtc] datetime2 NULL;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH('TenantUsers', 'DeleteReason') IS NULL
                    ALTER TABLE [TenantUsers] ADD [DeleteReason] nvarchar(120) NULL;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH('TenantUsers', 'DeleteRequestedAtUtc') IS NULL
                    ALTER TABLE [TenantUsers] ADD [DeleteRequestedAtUtc] datetime2 NULL;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH('TenantUsers', 'DeleteScheduledAtUtc') IS NULL
                    ALTER TABLE [TenantUsers] ADD [DeleteScheduledAtUtc] datetime2 NULL;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DeletedAtUtc",
                table: "TenantUsers");

            migrationBuilder.DropColumn(
                name: "DeleteReason",
                table: "TenantUsers");

            migrationBuilder.DropColumn(
                name: "DeleteRequestedAtUtc",
                table: "TenantUsers");

            migrationBuilder.DropColumn(
                name: "DeleteScheduledAtUtc",
                table: "TenantUsers");
        }
    }
}
