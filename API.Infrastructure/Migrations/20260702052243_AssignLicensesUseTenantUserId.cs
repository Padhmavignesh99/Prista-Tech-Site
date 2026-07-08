using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AssignLicensesUseTenantUserId : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AssignLicenses_Employees_EmpId",
                table: "AssignLicenses");

            migrationBuilder.DropIndex(
                name: "IX_AssignLicenses_EmpId_SubscriptionId",
                table: "AssignLicenses");

            migrationBuilder.AddColumn<long>(
                name: "TenantUserId",
                table: "AssignLicenses",
                type: "bigint",
                nullable: true);

            migrationBuilder.Sql(
                """
                IF COL_LENGTH('dbo.AssignLicenses', 'GroupId') IS NULL
                    ALTER TABLE dbo.AssignLicenses ADD GroupId int NULL;
                """);

            migrationBuilder.Sql(
                """
                UPDATE al
                SET TenantUserId = COALESCE(matched.UserId, s.CreatedBy)
                FROM dbo.AssignLicenses al
                INNER JOIN dbo.Subscriptions s ON s.SubscriptionId = al.SubscriptionId
                LEFT JOIN dbo.Employees e ON e.EmpId = al.EmpId
                OUTER APPLY (
                    SELECT TOP (1) tu.UserId
                    FROM dbo.TenantUsers tu
                    WHERE tu.TenantId = s.TenantId
                      AND (
                          tu.EmployeeId = al.EmpId
                          OR (
                              e.PrimaryEmail IS NOT NULL
                              AND LOWER(tu.UserName) = LOWER(e.PrimaryEmail)
                          )
                      )
                    ORDER BY CASE WHEN tu.EmployeeId = al.EmpId THEN 0 ELSE 1 END, tu.UserId
                ) matched;

                DELETE al
                FROM dbo.AssignLicenses al
                WHERE al.TenantUserId IS NULL
                   OR NOT EXISTS (
                       SELECT 1
                       FROM dbo.TenantUsers tu
                       WHERE tu.UserId = al.TenantUserId
                   );
                """);

            migrationBuilder.AlterColumn<long>(
                name: "TenantUserId",
                table: "AssignLicenses",
                type: "bigint",
                nullable: false,
                oldClrType: typeof(long),
                oldType: "bigint",
                oldNullable: true);

            migrationBuilder.DropColumn(
                name: "EmpId",
                table: "AssignLicenses");

            migrationBuilder.Sql(
                """
                IF NOT EXISTS (
                    SELECT 1
                    FROM sys.indexes
                    WHERE name = N'IX_AssignLicenses_GroupId'
                      AND object_id = OBJECT_ID(N'dbo.AssignLicenses')
                )
                    CREATE INDEX IX_AssignLicenses_GroupId ON dbo.AssignLicenses(GroupId);
                """);

            migrationBuilder.CreateIndex(
                name: "IX_AssignLicenses_TenantUserId_SubscriptionId",
                table: "AssignLicenses",
                columns: new[] { "TenantUserId", "SubscriptionId" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_AssignLicenses_TenantUsers_TenantUserId",
                table: "AssignLicenses",
                column: "TenantUserId",
                principalTable: "TenantUsers",
                principalColumn: "UserId",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AssignLicenses_TenantUsers_TenantUserId",
                table: "AssignLicenses");

            migrationBuilder.Sql(
                """
                IF EXISTS (
                    SELECT 1
                    FROM sys.indexes
                    WHERE name = N'IX_AssignLicenses_GroupId'
                      AND object_id = OBJECT_ID(N'dbo.AssignLicenses')
                )
                    DROP INDEX IX_AssignLicenses_GroupId ON dbo.AssignLicenses;
                """);

            migrationBuilder.DropIndex(
                name: "IX_AssignLicenses_TenantUserId_SubscriptionId",
                table: "AssignLicenses");

            migrationBuilder.AddColumn<long>(
                name: "EmpId",
                table: "AssignLicenses",
                type: "bigint",
                nullable: true);

            migrationBuilder.Sql(
                """
                UPDATE al
                SET EmpId = tu.EmployeeId
                FROM dbo.AssignLicenses al
                INNER JOIN dbo.TenantUsers tu ON tu.UserId = al.TenantUserId
                WHERE tu.EmployeeId IS NOT NULL;

                DELETE FROM dbo.AssignLicenses
                WHERE EmpId IS NULL;
                """);

            migrationBuilder.AlterColumn<long>(
                name: "EmpId",
                table: "AssignLicenses",
                type: "bigint",
                nullable: false,
                oldClrType: typeof(long),
                oldType: "bigint",
                oldNullable: true);

            migrationBuilder.DropColumn(
                name: "TenantUserId",
                table: "AssignLicenses");

            migrationBuilder.Sql(
                """
                IF COL_LENGTH('dbo.AssignLicenses', 'GroupId') IS NOT NULL
                    ALTER TABLE dbo.AssignLicenses DROP COLUMN GroupId;
                """);

            migrationBuilder.CreateIndex(
                name: "IX_AssignLicenses_EmpId_SubscriptionId",
                table: "AssignLicenses",
                columns: new[] { "EmpId", "SubscriptionId" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_AssignLicenses_Employees_EmpId",
                table: "AssignLicenses",
                column: "EmpId",
                principalTable: "Employees",
                principalColumn: "EmpId",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
