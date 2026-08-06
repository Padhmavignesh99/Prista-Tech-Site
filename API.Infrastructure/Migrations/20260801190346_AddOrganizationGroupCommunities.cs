using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddOrganizationGroupCommunities : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ParentOrganizationGroupId",
                table: "OrganizationGroups",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroups_ParentOrganizationGroupId",
                table: "OrganizationGroups",
                column: "ParentOrganizationGroupId");

            migrationBuilder.AddForeignKey(
                name: "FK_OrganizationGroups_OrganizationGroups_ParentOrganizationGroupId",
                table: "OrganizationGroups",
                column: "ParentOrganizationGroupId",
                principalTable: "OrganizationGroups",
                principalColumn: "OrganizationGroupId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_OrganizationGroups_OrganizationGroups_ParentOrganizationGroupId",
                table: "OrganizationGroups");

            migrationBuilder.DropIndex(
                name: "IX_OrganizationGroups_ParentOrganizationGroupId",
                table: "OrganizationGroups");

            migrationBuilder.DropColumn(
                name: "ParentOrganizationGroupId",
                table: "OrganizationGroups");
        }
    }
}
