using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations;

/// <summary>
/// Gives existing SQL Server databases one physical-product and one software
/// sample immediately after migration. The full idempotent catalog remains
/// available through the API's --seed command.
/// </summary>
[DbContext(typeof(AppDbContext))]
[Migration("20260910090000_SeedSampleProductAndSoftwareCatalog")]
public sealed class SeedSampleProductAndSoftwareCatalog : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql(
            """
            INSERT INTO dbo.Products
                (Title, ProductCategoryId, LogoFileName, ShortDescription, ProductDescription,
                 Whatisit, KeyFeatures, Whereisused, ShippingPrice, GstTax, SensorTypes,
                 InterfaceTypes, IsHomeBanner, IsSmallBanner, IsUpcoming, IsActive, IsApp,
                 ShowUserReviews, ShowUserReviewForm)
            SELECT
                N'Smart Wireless Vibration Temperature Sensor (RS485/BLE/WiFi)', 1, media.ImageData,
                N'Industrial vibration and temperature monitoring sensor.',
                N'Wireless condition-monitoring sensor for predictive maintenance.',
                N'A compact long-range wireless sensor designed to monitor vibration and temperature.',
                N'3-axis vibration sensing, temperature monitoring, RS485, Bluetooth and WiFi.',
                N'Motors, pumps, compressors, conveyors and other industrial equipment.',
                0, 0, N'["Temperature","Vibration"]', N'["RS485","Bluetooth","WiFi"]',
                0, 0, 0, 1, 0, 0, 0
            FROM dbo.CatalogDefaultMedia AS media
            WHERE media.MediaKey = N'catalog-logo'
              AND NOT EXISTS
                  (SELECT 1 FROM dbo.Products WHERE Title = N'Smart Wireless Vibration Temperature Sensor (RS485/BLE/WiFi)');

            INSERT INTO dbo.Products
                (Title, ProductCategoryId, LogoFileName, SiteUrl, ShortDescription, ProductDescription,
                 Whatisit, KeyFeatures, Whereisused, ShippingPrice, GstTax, SensorTypes,
                 InterfaceTypes, IsHomeBanner, IsSmallBanner, IsUpcoming, IsActive, IsApp,
                 ShowUserReviews, ShowUserReviewForm)
            SELECT
                N'SPC', 27, media.ImageData, N'https://spc.com',
                N'Welcome to the World of Statistical Process Control.',
                N'Track, analyze, and improve quality with real-time control charts and alerts.',
                N'Statistical Process Control software to monitor quality and reduce variation.',
                N'Control charts, rule-based alerts, trend detection, reports and role-based access.',
                N'Manufacturing quality control, process monitoring and compliance reporting.',
                0, 0, N'[]', N'[]', 0, 0, 1, 1, 1, 0, 0
            FROM dbo.CatalogDefaultMedia AS media
            WHERE media.MediaKey = N'catalog-logo'
              AND NOT EXISTS (SELECT 1 FROM dbo.Products WHERE Title = N'SPC');

            INSERT INTO dbo.ProductImages (ProductId, ImageData, SortOrder, IsActive)
            SELECT product.ProductId, media.ImageData, 0, 1
            FROM dbo.Products AS product
            CROSS JOIN dbo.CatalogDefaultMedia AS media
            WHERE product.Title = N'Smart Wireless Vibration Temperature Sensor (RS485/BLE/WiFi)'
              AND media.MediaKey = N'hardware-preview'
              AND NOT EXISTS
                  (SELECT 1 FROM dbo.ProductImages WHERE ProductId = product.ProductId AND IsActive = 1);

            INSERT INTO dbo.ProductImages (ProductId, ImageData, SortOrder, IsActive)
            SELECT product.ProductId, media.ImageData, 0, 1
            FROM dbo.Products AS product
            CROSS JOIN dbo.CatalogDefaultMedia AS media
            WHERE product.Title = N'SPC'
              AND media.MediaKey = N'software-preview'
              AND NOT EXISTS
                  (SELECT 1 FROM dbo.ProductImages WHERE ProductId = product.ProductId AND IsActive = 1);

            INSERT INTO dbo.ProductIndividualPlans
                (ProductId, DurationInMonths, NoOfLicensesAssigned, Price, Discount,
                 FreePlan, FreeMonth, PlanPoints, IsActive)
            SELECT product.ProductId, 0, 1, 650, 0, 0, NULL, N'[]', 1
            FROM dbo.Products AS product
            WHERE product.Title = N'Smart Wireless Vibration Temperature Sensor (RS485/BLE/WiFi)'
              AND NOT EXISTS
                  (SELECT 1 FROM dbo.ProductIndividualPlans WHERE ProductId = product.ProductId AND DurationInMonths = 0);

            INSERT INTO dbo.ProductIndividualPlans
                (ProductId, DurationInMonths, NoOfLicensesAssigned, Price, Discount,
                 FreePlan, FreeMonth, PlanPoints, IsActive)
            SELECT product.ProductId, 3, 1, 1200, 0, 0, NULL, N'[]', 1
            FROM dbo.Products AS product
            WHERE product.Title = N'SPC'
              AND NOT EXISTS
                  (SELECT 1 FROM dbo.ProductIndividualPlans WHERE ProductId = product.ProductId AND DurationInMonths = 3);
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Keep catalog records because administrators may have edited or linked
        // them after deployment; deleting them on rollback would lose user data.
    }
}
