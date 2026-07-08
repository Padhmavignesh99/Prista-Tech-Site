using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    [DbContext(typeof(AppDbContext))]
    [Migration("20260626083500_LoginActivityMethod")]
    public partial class LoginActivityMethod : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF COL_LENGTH('LoginActivities', 'LoginMethod') IS NULL
                    ALTER TABLE [LoginActivities] ADD [LoginMethod] nvarchar(40) NOT NULL CONSTRAINT [DF_LoginActivities_LoginMethod] DEFAULT N'Password';
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LoginMethod",
                table: "LoginActivities");
        }
    }
}
