using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    public partial class AddHomeCarouselSlides : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "HomeCarouselSlides",
                columns: table => new
                {
                    HomeCarouselSlideId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Title = table.Column<string>(type: "nvarchar(180)", maxLength: 180, nullable: false),
                    Subtitle = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    ButtonLabel = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    MediaFileName = table.Column<string>(type: "nvarchar(260)", maxLength: 260, nullable: false),
                    MediaContentType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    MediaData = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeCarouselSlides", x => x.HomeCarouselSlideId);
                    table.ForeignKey(
                        name: "FK_HomeCarouselSlides_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_HomeCarouselSlides_IsActive_SortOrder",
                table: "HomeCarouselSlides",
                columns: new[] { "IsActive", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_HomeCarouselSlides_ProductId",
                table: "HomeCarouselSlides",
                column: "ProductId");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "HomeCarouselSlides");
        }
    }
}
