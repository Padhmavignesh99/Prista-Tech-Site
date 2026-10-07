using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261007120000_ExpandComboOffers")]
public sealed class ExpandComboOffers : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>("Title", "ComboOffers", maxLength: 160, nullable: false, defaultValue: "");
        migrationBuilder.AddColumn<string>("Code", "ComboOffers", maxLength: 50, nullable: false, defaultValue: "");
        migrationBuilder.Sql("UPDATE \"ComboOffers\" SET \"Title\" = CONCAT('Combo Offer ', \"Id\"), \"Code\" = CONCAT('COMBO-', \"Id\") WHERE \"Code\" = ''");
        migrationBuilder.DropIndex("IX_ComboOffers_HardwareProductId_SoftwarePlanId", "ComboOffers");
        migrationBuilder.CreateIndex("IX_ComboOffers_Code", "ComboOffers", "Code", unique: true);
        migrationBuilder.CreateTable("ComboOfferHardwareItems", table => new
        {
            Id = table.Column<int>(nullable: false).Annotation("SqlServer:Identity", "1, 1").Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
            ComboOfferId = table.Column<int>(nullable: false), ProductId = table.Column<int>(nullable: false),
            Price = table.Column<decimal>("decimal(18,2)", nullable: false)
        }, constraints: table => { table.PrimaryKey("PK_ComboOfferHardwareItems", x => x.Id); table.ForeignKey("FK_ComboOfferHardwareItems_ComboOffers_ComboOfferId", x => x.ComboOfferId, "ComboOffers", "Id", onDelete: ReferentialAction.Cascade); table.ForeignKey("FK_ComboOfferHardwareItems_Products_ProductId", x => x.ProductId, "Products", "ProductId", onDelete: ReferentialAction.Restrict); });
        migrationBuilder.CreateTable("ComboOfferSoftwareItems", table => new
        {
            Id = table.Column<int>(nullable: false).Annotation("SqlServer:Identity", "1, 1").Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
            ComboOfferId = table.Column<int>(nullable: false), ProductPlanId = table.Column<int>(nullable: false),
            Price = table.Column<decimal>("decimal(18,2)", nullable: false)
        }, constraints: table =>
        {
            table.PrimaryKey("PK_ComboOfferSoftwareItems", x => x.Id);
            table.ForeignKey("FK_ComboOfferSoftwareItems_ComboOffers_ComboOfferId", x => x.ComboOfferId, "ComboOffers", "Id", onDelete: ReferentialAction.Cascade);
            // ProductPlans is a UNION ALL view over ProductIndividualPlans and
            // ProductGroupPlans. Neither supported provider permits a foreign
            // key to reference that view; the write path validates plan IDs.
        });
        migrationBuilder.CreateIndex("IX_ComboOfferHardwareItems_ComboOfferId_ProductId", "ComboOfferHardwareItems", new[] { "ComboOfferId", "ProductId" }, unique: true);
        migrationBuilder.CreateIndex("IX_ComboOfferHardwareItems_ProductId", "ComboOfferHardwareItems", "ProductId");
        migrationBuilder.CreateIndex("IX_ComboOfferSoftwareItems_ComboOfferId_ProductPlanId", "ComboOfferSoftwareItems", new[] { "ComboOfferId", "ProductPlanId" }, unique: true);
        migrationBuilder.CreateIndex("IX_ComboOfferSoftwareItems_ProductPlanId", "ComboOfferSoftwareItems", "ProductPlanId");
        migrationBuilder.Sql("INSERT INTO \"ComboOfferHardwareItems\" (\"ComboOfferId\", \"ProductId\", \"Price\") SELECT \"Id\", \"HardwareProductId\", \"HardwarePrice\" FROM \"ComboOffers\"");
        migrationBuilder.Sql("INSERT INTO \"ComboOfferSoftwareItems\" (\"ComboOfferId\", \"ProductPlanId\", \"Price\") SELECT \"Id\", \"SoftwarePlanId\", \"SoftwarePrice\" FROM \"ComboOffers\"");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable("ComboOfferHardwareItems"); migrationBuilder.DropTable("ComboOfferSoftwareItems");
        migrationBuilder.DropIndex("IX_ComboOffers_Code", "ComboOffers");
        migrationBuilder.DropColumn("Title", "ComboOffers"); migrationBuilder.DropColumn("Code", "ComboOffers");
        migrationBuilder.CreateIndex("IX_ComboOffers_HardwareProductId_SoftwarePlanId", "ComboOffers", new[] { "HardwareProductId", "SoftwarePlanId" }, unique: true);
    }
}
