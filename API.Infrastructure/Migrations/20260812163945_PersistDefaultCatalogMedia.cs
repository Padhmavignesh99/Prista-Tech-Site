using Microsoft.EntityFrameworkCore.Migrations;
using System.IO;

#nullable disable

namespace API.Infrastructure.Migrations
{
    public partial class PersistDefaultCatalogMedia : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CatalogDefaultMedia",
                columns: table => new
                {
                    MediaKey = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ImageData = table.Column<byte[]>(type: "varbinary(max)", nullable: false)
                },
                constraints: table => table.PrimaryKey("PK_CatalogDefaultMedia", x => x.MediaKey));

            InsertDefaultMedia(migrationBuilder, "catalog-logo", "prista-nexus-logo.png");
            InsertDefaultMedia(migrationBuilder, "hardware-preview", "industrial-iot-sensor-preview.png");
            InsertDefaultMedia(migrationBuilder, "software-preview", "prista-nexus-dashboard-preview.png");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "CatalogDefaultMedia");
        }

        private static void InsertDefaultMedia(MigrationBuilder migrationBuilder, string key, string fileName)
        {
            var filePath = new[]
            {
                Path.Combine(AppContext.BaseDirectory, "SeedData", "catalog", fileName),
                Path.Combine(Directory.GetCurrentDirectory(), "SeedData", "catalog", fileName),
                Path.Combine(Directory.GetCurrentDirectory(), "API", "SeedData", "catalog", fileName),
                Path.Combine(Directory.GetParent(Directory.GetCurrentDirectory())?.FullName ?? string.Empty, "API", "SeedData", "catalog", fileName)
            }.FirstOrDefault(File.Exists)
                ?? throw new FileNotFoundException($"The default catalog asset '{fileName}' was not found while applying the migration.");

            var imageHex = Convert.ToHexString(File.ReadAllBytes(filePath));
            migrationBuilder.Sql(
                $"""
                INSERT INTO dbo.CatalogDefaultMedia (MediaKey, ImageData)
                SELECT N'{key}', CONVERT(varbinary(max), 0x{imageHex})
                WHERE NOT EXISTS (SELECT 1 FROM dbo.CatalogDefaultMedia WHERE MediaKey = N'{key}');
                """);
        }
    }
}
