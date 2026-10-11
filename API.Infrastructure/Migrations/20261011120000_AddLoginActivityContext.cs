using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261011120000_AddLoginActivityContext")]
public sealed class AddLoginActivityContext : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(name: "DeviceName", table: "LoginActivities", maxLength: 160, nullable: true);
        migrationBuilder.AddColumn<decimal>(name: "Latitude", table: "LoginActivities", type: "decimal(9,6)", precision: 9, scale: 6, nullable: true);
        migrationBuilder.AddColumn<decimal>(name: "Longitude", table: "LoginActivities", type: "decimal(9,6)", precision: 9, scale: 6, nullable: true);
        migrationBuilder.AddColumn<decimal>(name: "LocationAccuracyMeters", table: "LoginActivities", type: "decimal(9,2)", precision: 9, scale: 2, nullable: true);
        migrationBuilder.AddColumn<string>(name: "TimeZone", table: "LoginActivities", maxLength: 100, nullable: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "DeviceName", table: "LoginActivities");
        migrationBuilder.DropColumn(name: "Latitude", table: "LoginActivities");
        migrationBuilder.DropColumn(name: "Longitude", table: "LoginActivities");
        migrationBuilder.DropColumn(name: "LocationAccuracyMeters", table: "LoginActivities");
        migrationBuilder.DropColumn(name: "TimeZone", table: "LoginActivities");
    }
}
