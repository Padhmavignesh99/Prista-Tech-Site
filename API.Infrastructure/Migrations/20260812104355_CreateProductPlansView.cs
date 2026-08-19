using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CreateProductPlansView : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                CREATE OR ALTER VIEW dbo.ProductPlans AS
                SELECT
                    ProductIndividualPlanId AS ProductPlanId,
                    ProductId,
                    CAST(N'Individual' AS nvarchar(20)) AS PlanType,
                    DurationInMonths,
                    NoOfLicensesAssigned,
                    Price,
                    Discount,
                    CAST(NULL AS int) AS GroupPlanMonth,
                    CAST(NULL AS decimal(18,2)) AS GroupPlanPrice,
                    CAST(NULL AS int) AS GroupNoOfLicenses,
                    FreePlan,
                    FreeMonth,
                    PlanPoints,
                    IsActive
                FROM dbo.ProductIndividualPlans
                UNION ALL
                SELECT
                    1000000000 + ProductGroupPlanId AS ProductPlanId,
                    ProductId,
                    CAST(N'Group' AS nvarchar(20)) AS PlanType,
                    DurationInMonths,
                    NoOfLicenses AS NoOfLicensesAssigned,
                    Price,
                    Discount,
                    DurationInMonths AS GroupPlanMonth,
                    Price AS GroupPlanPrice,
                    NoOfLicenses AS GroupNoOfLicenses,
                    FreePlan,
                    FreeMonth,
                    PlanPoints,
                    IsActive
                FROM dbo.ProductGroupPlans;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP VIEW IF EXISTS dbo.ProductPlans;");
        }
    }
}
