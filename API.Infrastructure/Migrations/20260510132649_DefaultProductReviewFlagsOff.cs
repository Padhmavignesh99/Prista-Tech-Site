using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class DefaultProductReviewFlagsOff : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                UPDATE [Products]
                SET [ShowUserReviews] = 0,
                    [ShowUserReviewForm] = 0;
                """);

            migrationBuilder.Sql(
                """
                DECLARE @dfReviews sysname;
                SELECT @dfReviews = dc.name
                FROM sys.default_constraints dc
                JOIN sys.columns c ON c.default_object_id = dc.object_id
                JOIN sys.tables t ON t.object_id = c.object_id
                WHERE t.name = 'Products' AND c.name = 'ShowUserReviews';
                IF @dfReviews IS NOT NULL EXEC('ALTER TABLE [Products] DROP CONSTRAINT [' + @dfReviews + ']');
                ALTER TABLE [Products] ADD DEFAULT ((0)) FOR [ShowUserReviews];
                """);

            migrationBuilder.Sql(
                """
                DECLARE @dfReviewForm sysname;
                SELECT @dfReviewForm = dc.name
                FROM sys.default_constraints dc
                JOIN sys.columns c ON c.default_object_id = dc.object_id
                JOIN sys.tables t ON t.object_id = c.object_id
                WHERE t.name = 'Products' AND c.name = 'ShowUserReviewForm';
                IF @dfReviewForm IS NOT NULL EXEC('ALTER TABLE [Products] DROP CONSTRAINT [' + @dfReviewForm + ']');
                ALTER TABLE [Products] ADD DEFAULT ((0)) FOR [ShowUserReviewForm];
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                DECLARE @dfReviews sysname;
                SELECT @dfReviews = dc.name
                FROM sys.default_constraints dc
                JOIN sys.columns c ON c.default_object_id = dc.object_id
                JOIN sys.tables t ON t.object_id = c.object_id
                WHERE t.name = 'Products' AND c.name = 'ShowUserReviews';
                IF @dfReviews IS NOT NULL EXEC('ALTER TABLE [Products] DROP CONSTRAINT [' + @dfReviews + ']');
                ALTER TABLE [Products] ADD DEFAULT ((1)) FOR [ShowUserReviews];
                """);

            migrationBuilder.Sql(
                """
                DECLARE @dfReviewForm sysname;
                SELECT @dfReviewForm = dc.name
                FROM sys.default_constraints dc
                JOIN sys.columns c ON c.default_object_id = dc.object_id
                JOIN sys.tables t ON t.object_id = c.object_id
                WHERE t.name = 'Products' AND c.name = 'ShowUserReviewForm';
                IF @dfReviewForm IS NOT NULL EXEC('ALTER TABLE [Products] DROP CONSTRAINT [' + @dfReviewForm + ']');
                ALTER TABLE [Products] ADD DEFAULT ((1)) FOR [ShowUserReviewForm];
                """);
        }
    }
}
