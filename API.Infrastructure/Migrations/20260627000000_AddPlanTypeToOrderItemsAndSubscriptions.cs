using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    [DbContext(typeof(AppDbContext))]
    [Migration("20260627000000_AddPlanTypeToOrderItemsAndSubscriptions")]
    public partial class AddPlanTypeToOrderItemsAndSubscriptions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF COL_LENGTH('OrderItems', 'PlanType') IS NULL
                    ALTER TABLE [OrderItems] ADD [PlanType] nvarchar(30) NULL;
                """);

            migrationBuilder.Sql("""
                IF COL_LENGTH('Subscriptions', 'PlanType') IS NULL
                    ALTER TABLE [Subscriptions] ADD [PlanType] nvarchar(30) NULL;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PlanType",
                table: "OrderItems");

            migrationBuilder.DropColumn(
                name: "PlanType",
                table: "Subscriptions");
        }
    }
}
