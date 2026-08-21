using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20260819170000_AddGroupChatHistoryVisibility")]
public partial class AddGroupChatHistoryVisibility : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTime>(
            name: "ChatHistoryVisibleFromUtc",
            table: "OrganizationGroupMembers",
            type: "datetime2",
            nullable: true);
        migrationBuilder.Sql("UPDATE dbo.OrganizationGroupMembers SET ChatHistoryVisibleFromUtc = AddedOn WHERE ChatHistoryVisibleFromUtc IS NULL;");
    }

    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropColumn(name: "ChatHistoryVisibleFromUtc", table: "OrganizationGroupMembers");
}
