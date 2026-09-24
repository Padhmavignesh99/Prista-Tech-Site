using API.Data;
using Microsoft.EntityFrameworkCore;

namespace API.Infrastructure.Persistence;

public static class DatabaseViewInitializer
{
    public static async Task EnsureRequiredViewsAsync(
        AppDbContext dbContext,
        CancellationToken cancellationToken = default)
    {
        if (!dbContext.Database.IsNpgsql())
        {
            return;
        }

        await dbContext.Database.ExecuteSqlRawAsync(
            """
            DROP VIEW IF EXISTS "ProductPlans";
            CREATE OR REPLACE VIEW "ProductPlans" AS
            SELECT
                "ProductIndividualPlanId" AS "ProductPlanId",
                "ProductId",
                CAST('Individual' AS character varying(20)) AS "PlanType",
                "DurationInMonths",
                "NoOfLicensesAssigned",
                "Price",
                "OfferPrice",
                CAST(NULL AS integer) AS "GroupPlanMonth",
                CAST(NULL AS numeric(18,2)) AS "GroupPlanPrice",
                CAST(NULL AS integer) AS "GroupNoOfLicenses",
                "FreePlan",
                "FreeMonth",
                "PlanPoints",
                "IsActive"
            FROM "ProductIndividualPlans"
            UNION ALL
            SELECT
                1000000000 + "ProductGroupPlanId" AS "ProductPlanId",
                "ProductId",
                CAST('Group' AS character varying(20)) AS "PlanType",
                "DurationInMonths",
                "NoOfLicenses" AS "NoOfLicensesAssigned",
                "Price",
                "OfferPrice",
                "DurationInMonths" AS "GroupPlanMonth",
                "Price" AS "GroupPlanPrice",
                "NoOfLicenses" AS "GroupNoOfLicenses",
                "FreePlan",
                "FreeMonth",
                "PlanPoints",
                "IsActive"
            FROM "ProductGroupPlans";
            """,
            cancellationToken);
    }
}
