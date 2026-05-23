using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTenantUserEmployeeId : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<long>(
                name: "EmployeeId",
                table: "TenantUsers",
                type: "bigint",
                nullable: true);

            migrationBuilder.UpdateData(
                table: "TenantUsers",
                keyColumn: "UserId",
                keyValue: 1L,
                column: "EmployeeId",
                value: null);

            migrationBuilder.UpdateData(
                table: "TenantUsers",
                keyColumn: "UserId",
                keyValue: 2L,
                column: "EmployeeId",
                value: null);

            migrationBuilder.UpdateData(
                table: "TenantUsers",
                keyColumn: "UserId",
                keyValue: 3L,
                column: "EmployeeId",
                value: null);

            migrationBuilder.CreateIndex(
                name: "IX_TenantUsers_EmployeeId",
                table: "TenantUsers",
                column: "EmployeeId");

            migrationBuilder.AddForeignKey(
                name: "FK_TenantUsers_Employees_EmployeeId",
                table: "TenantUsers",
                column: "EmployeeId",
                principalTable: "Employees",
                principalColumn: "EmpId",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_TenantUsers_Employees_EmployeeId",
                table: "TenantUsers");

            migrationBuilder.DropIndex(
                name: "IX_TenantUsers_EmployeeId",
                table: "TenantUsers");

            migrationBuilder.DropColumn(
                name: "EmployeeId",
                table: "TenantUsers");
        }
    }
}
