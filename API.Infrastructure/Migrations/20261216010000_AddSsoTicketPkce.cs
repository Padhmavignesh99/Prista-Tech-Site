using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext)), Migration("20261216010000_AddSsoTicketPkce")]
public sealed class AddSsoTicketPkce : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) =>
        migrationBuilder.AddColumn<string>(name: "CodeChallenge", table: "SoftwareAppConnectionTickets", maxLength: 43, nullable: true);

    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropColumn(name: "CodeChallenge", table: "SoftwareAppConnectionTickets");
}
