using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20260923150000_AddProductAdvertisementsAndTimedOffers")]
public sealed class AddProductAdvertisementsAndTimedOffers : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        if (migrationBuilder.ActiveProvider.Contains("Npgsql", StringComparison.OrdinalIgnoreCase))
        {
            migrationBuilder.Sql("DROP VIEW IF EXISTS \"ProductPlans\";");
            migrationBuilder.RenameColumn(name: "Discount", table: "ProductIndividualPlans", newName: "OfferPrice");
            migrationBuilder.RenameColumn(name: "Discount", table: "ProductGroupPlans", newName: "OfferPrice");
            migrationBuilder.Sql("UPDATE \"ProductIndividualPlans\" SET \"OfferPrice\" = NULL; UPDATE \"ProductGroupPlans\" SET \"OfferPrice\" = NULL;");
            migrationBuilder.AddColumn<bool>(name: "IsAdvertisement", table: "Products", type: "boolean", nullable: false, defaultValue: false);
            migrationBuilder.AddColumn<DateTime>(name: "OfferStartUtc", table: "Products", type: "timestamp with time zone", nullable: true);
            migrationBuilder.AddColumn<DateTime>(name: "OfferEndUtc", table: "Products", type: "timestamp with time zone", nullable: true);
            CreatePostgresView(migrationBuilder, "OfferPrice");
            return;
        }
        migrationBuilder.Sql("DROP VIEW IF EXISTS dbo.ProductPlans;");
        migrationBuilder.RenameColumn(name: "Discount", table: "ProductIndividualPlans", newName: "OfferPrice");
        migrationBuilder.RenameColumn(name: "Discount", table: "ProductGroupPlans", newName: "OfferPrice");
        migrationBuilder.Sql("UPDATE dbo.ProductIndividualPlans SET OfferPrice = NULL; UPDATE dbo.ProductGroupPlans SET OfferPrice = NULL;");
        migrationBuilder.AddColumn<bool>(name: "IsAdvertisement", table: "Products", type: "bit", nullable: false, defaultValue: false);
        migrationBuilder.AddColumn<DateTime>(name: "OfferStartUtc", table: "Products", type: "datetime2", nullable: true);
        migrationBuilder.AddColumn<DateTime>(name: "OfferEndUtc", table: "Products", type: "datetime2", nullable: true);
        CreateView(migrationBuilder, "OfferPrice");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        if (migrationBuilder.ActiveProvider.Contains("Npgsql", StringComparison.OrdinalIgnoreCase))
        {
            migrationBuilder.Sql("DROP VIEW IF EXISTS \"ProductPlans\";");
            migrationBuilder.DropColumn(name: "IsAdvertisement", table: "Products");
            migrationBuilder.DropColumn(name: "OfferStartUtc", table: "Products");
            migrationBuilder.DropColumn(name: "OfferEndUtc", table: "Products");
            migrationBuilder.RenameColumn(name: "OfferPrice", table: "ProductIndividualPlans", newName: "Discount");
            migrationBuilder.RenameColumn(name: "OfferPrice", table: "ProductGroupPlans", newName: "Discount");
            CreatePostgresView(migrationBuilder, "Discount");
            return;
        }
        migrationBuilder.Sql("DROP VIEW IF EXISTS dbo.ProductPlans;");
        migrationBuilder.DropColumn(name: "IsAdvertisement", table: "Products");
        migrationBuilder.DropColumn(name: "OfferStartUtc", table: "Products");
        migrationBuilder.DropColumn(name: "OfferEndUtc", table: "Products");
        migrationBuilder.RenameColumn(name: "OfferPrice", table: "ProductIndividualPlans", newName: "Discount");
        migrationBuilder.RenameColumn(name: "OfferPrice", table: "ProductGroupPlans", newName: "Discount");
        CreateView(migrationBuilder, "Discount");
    }

    private static void CreateView(MigrationBuilder migrationBuilder, string priceColumn) => migrationBuilder.Sql($$"""
        CREATE OR ALTER VIEW dbo.ProductPlans AS
        SELECT ProductIndividualPlanId AS ProductPlanId, ProductId, CAST(N'Individual' AS nvarchar(20)) AS PlanType,
               DurationInMonths, NoOfLicensesAssigned, Price, {{priceColumn}} AS {{priceColumn}},
               CAST(NULL AS int) AS GroupPlanMonth, CAST(NULL AS decimal(18,2)) AS GroupPlanPrice,
               CAST(NULL AS int) AS GroupNoOfLicenses, FreePlan, FreeMonth, PlanPoints, IsActive
        FROM dbo.ProductIndividualPlans
        UNION ALL
        SELECT 1000000000 + ProductGroupPlanId, ProductId, CAST(N'Group' AS nvarchar(20)),
               DurationInMonths, NoOfLicenses, Price, {{priceColumn}} AS {{priceColumn}},
               DurationInMonths, Price, NoOfLicenses, FreePlan, FreeMonth, PlanPoints, IsActive
        FROM dbo.ProductGroupPlans;
        """);

    private static void CreatePostgresView(MigrationBuilder migrationBuilder, string priceColumn) => migrationBuilder.Sql($$"""
        CREATE VIEW "ProductPlans" AS
        SELECT "ProductIndividualPlanId" AS "ProductPlanId", "ProductId", CAST('Individual' AS character varying(20)) AS "PlanType",
               "DurationInMonths", "NoOfLicensesAssigned", "Price", "{{priceColumn}}" AS "{{priceColumn}}",
               CAST(NULL AS integer) AS "GroupPlanMonth", CAST(NULL AS numeric(18,2)) AS "GroupPlanPrice",
               CAST(NULL AS integer) AS "GroupNoOfLicenses", "FreePlan", "FreeMonth", "PlanPoints", "IsActive"
        FROM "ProductIndividualPlans"
        UNION ALL
        SELECT 1000000000 + "ProductGroupPlanId", "ProductId", CAST('Group' AS character varying(20)),
               "DurationInMonths", "NoOfLicenses", "Price", "{{priceColumn}}" AS "{{priceColumn}}",
               "DurationInMonths", "Price", "NoOfLicenses", "FreePlan", "FreeMonth", "PlanPoints", "IsActive"
        FROM "ProductGroupPlans";
        """);
}
