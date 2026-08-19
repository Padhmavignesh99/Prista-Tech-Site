BEGIN TRANSACTION;
GO


            UPDATE s
            SET
                [DurationInMonths] = s.[DurationInMonths] + p.[FreeMonth],
                [ExpiredOn] = DATEADD(MONTH, p.[FreeMonth], s.[ExpiredOn]),
                [IsExpired] = CASE WHEN DATEADD(MONTH, p.[FreeMonth], s.[ExpiredOn]) <= GETUTCDATE() THEN 1 ELSE 0 END,
                [IsActive] = CASE WHEN DATEADD(MONTH, p.[FreeMonth], s.[ExpiredOn]) > GETUTCDATE() THEN 1 ELSE 0 END
            FROM [Subscriptions] s
            INNER JOIN [ProductPlans] p ON p.[ProductPlanId] = s.[ProductPlanId]
            WHERE p.[FreePlan] = 1
              AND ISNULL(p.[FreeMonth], 0) > 0
              -- New subscriptions already store paid + free months and must not be extended twice.
              AND s.[DurationInMonths] = p.[DurationInMonths];
GO

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20260812000000_BackfillSubscriptionFreeMonths', N'8.0.20');
GO

COMMIT;
GO

