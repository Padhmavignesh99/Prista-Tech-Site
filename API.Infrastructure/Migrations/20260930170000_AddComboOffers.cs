using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20260930170000_AddComboOffers")]
public sealed class AddComboOffers : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "ComboOffers",
            columns: table => new
            {
                Id = table.Column<int>(nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1")
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                HardwareProductId = table.Column<int>(nullable: false),
                SoftwarePlanId = table.Column<int>(nullable: false),
                DiscountPercent = table.Column<decimal>(type: "decimal(5,2)", nullable: false),
                IsActive = table.Column<bool>(nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ComboOffers", x => x.Id);
                table.ForeignKey("FK_ComboOffers_Products_HardwareProductId", x => x.HardwareProductId, "Products", "ProductId", onDelete: ReferentialAction.Restrict);
            });
        migrationBuilder.CreateIndex("IX_ComboOffers_HardwareProductId_SoftwarePlanId", "ComboOffers", new[] { "HardwareProductId", "SoftwarePlanId" }, unique: true);
        migrationBuilder.CreateIndex("IX_ComboOffers_SoftwarePlanId", "ComboOffers", "SoftwarePlanId");
        migrationBuilder.AddColumn<int>("ComboOfferId", "CheckoutQuoteItems", nullable: true);
        migrationBuilder.AddColumn<Guid>("ComboLinkId", "CheckoutQuoteItems", nullable: true);
        migrationBuilder.CreateIndex("IX_CheckoutQuoteItems_ComboLinkId", "CheckoutQuoteItems", "ComboLinkId");
        migrationBuilder.AddColumn<int>("ComboOfferId", "OrderItems", nullable: true);
        migrationBuilder.AddColumn<Guid>("ComboLinkId", "OrderItems", nullable: true);
        migrationBuilder.AddColumn<int>("ProductPlanId", "OrderItems", nullable: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable("ComboOffers");
        migrationBuilder.DropIndex("IX_CheckoutQuoteItems_ComboLinkId", "CheckoutQuoteItems");
        migrationBuilder.DropColumn("ComboOfferId", "CheckoutQuoteItems");
        migrationBuilder.DropColumn("ComboLinkId", "CheckoutQuoteItems");
        migrationBuilder.DropColumn("ComboOfferId", "OrderItems");
        migrationBuilder.DropColumn("ComboLinkId", "OrderItems");
        migrationBuilder.DropColumn("ProductPlanId", "OrderItems");
    }
}
