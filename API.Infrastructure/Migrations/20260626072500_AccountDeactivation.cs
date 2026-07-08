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
    [Migration("20260626072500_AccountDeactivation")]
    public partial class AccountDeactivation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF COL_LENGTH('TenantUsers', 'DeactivatedAtUtc') IS NULL
                    ALTER TABLE [TenantUsers] ADD [DeactivatedAtUtc] datetime2 NULL;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH('TenantUsers', 'DeactivationReason') IS NULL
                    ALTER TABLE [TenantUsers] ADD [DeactivationReason] nvarchar(120) NULL;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DeactivatedAtUtc",
                table: "TenantUsers");

            migrationBuilder.DropColumn(
                name: "DeactivationReason",
                table: "TenantUsers");
        }
    }
}
