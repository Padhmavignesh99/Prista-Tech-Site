using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    public partial class AddHomeCarouselDisplayDuration : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DisplayDurationUnit",
                table: "HomeCarouselSlides",
                type: "nvarchar(12)",
                maxLength: 12,
                nullable: false,
                defaultValue: "seconds");

            migrationBuilder.AddColumn<int>(
                name: "DisplayDurationValue",
                table: "HomeCarouselSlides",
                type: "int",
                nullable: false,
                defaultValue: 5);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "DisplayDurationUnit", table: "HomeCarouselSlides");
            migrationBuilder.DropColumn(name: "DisplayDurationValue", table: "HomeCarouselSlides");
        }
    }
}
