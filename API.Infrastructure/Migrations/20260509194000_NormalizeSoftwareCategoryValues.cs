using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    public partial class NormalizeSoftwareCategoryValues : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
UPDATE [ProductCategories]
SET [Type] = N'Software'
WHERE [Type] IS NULL OR LTRIM(RTRIM([Type])) <> N'Software';

UPDATE [ProductCategories]
SET [Title] = N'Healthcare'
WHERE UPPER(LTRIM(RTRIM([Title]))) IN (N'HEALTHCARE', N'HEALTH CARE');

UPDATE [ProductCategories]
SET [Title] = N'Manufacturing'
WHERE UPPER(LTRIM(RTRIM([Title]))) = N'MANUFACTURE';

IF NOT EXISTS (SELECT 1 FROM [ProductCategories] WHERE UPPER(LTRIM(RTRIM([Title]))) = N'HEALTHCARE')
BEGIN
    INSERT INTO [ProductCategories] ([Title], [Type], [IsActive])
    VALUES (N'Healthcare', N'Software', 1);
END

IF NOT EXISTS (SELECT 1 FROM [ProductCategories] WHERE UPPER(LTRIM(RTRIM([Title]))) = N'MANUFACTURING')
BEGIN
    INSERT INTO [ProductCategories] ([Title], [Type], [IsActive])
    VALUES (N'Manufacturing', N'Software', 1);
END
");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
        }
    }
}
