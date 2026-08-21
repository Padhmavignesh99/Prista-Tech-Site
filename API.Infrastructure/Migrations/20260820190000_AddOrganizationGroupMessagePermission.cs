using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20260820190000_AddOrganizationGroupMessagePermission")]
public partial class AddOrganizationGroupMessagePermission : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "MessagePermission",
            table: "OrganizationGroups",
            type: "nvarchar(20)",
            maxLength: 20,
            nullable: false,
            defaultValue: "all-members");
    }

    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropColumn(name: "MessagePermission", table: "OrganizationGroups");
}
