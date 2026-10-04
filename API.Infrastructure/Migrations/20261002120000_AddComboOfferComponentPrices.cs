using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261002120000_AddComboOfferComponentPrices")]
public sealed class AddComboOfferComponentPrices : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<decimal>("HardwarePrice", "ComboOffers", type: "decimal(18,2)", nullable: false, defaultValue: 0m);
        migrationBuilder.AddColumn<decimal>("SoftwarePrice", "ComboOffers", type: "decimal(18,2)", nullable: false, defaultValue: 0m);
        migrationBuilder.AlterColumn<decimal>("DiscountPercent", "ComboOffers", type: "decimal(5,2)", nullable: true, oldClrType: typeof(decimal), oldType: "decimal(5,2)");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<decimal>("DiscountPercent", "ComboOffers", type: "decimal(5,2)", nullable: false, defaultValue: 0m, oldClrType: typeof(decimal), oldType: "decimal(5,2)", oldNullable: true);
        migrationBuilder.DropColumn("HardwarePrice", "ComboOffers");
        migrationBuilder.DropColumn("SoftwarePrice", "ComboOffers");
    }
}
