using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext)), Migration("20261121010000_AddAppConnectionCredentials")]
public sealed class AddAppConnectionCredentials : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) =>
        migrationBuilder.AddColumn<string>("ProtectedCredentials", "SoftwareAppConnections", nullable: true);
    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropColumn("ProtectedCredentials", "SoftwareAppConnections");
}
