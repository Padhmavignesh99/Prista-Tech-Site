using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    public partial class SetSoftwareCategoriesHealthcareManufacturing : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
UPDATE [ProductCategories]
SET [Type] = CASE
    WHEN UPPER(LTRIM(RTRIM([Title]))) IN (N'HEALTHCARE', N'MANUFACTURING') THEN N'Software'
    ELSE N'Product'
END;
");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
        }
    }
}
