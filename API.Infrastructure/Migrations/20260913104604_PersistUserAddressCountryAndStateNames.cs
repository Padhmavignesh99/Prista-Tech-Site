using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class PersistUserAddressCountryAndStateNames : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CountryName",
                table: "UserAddresses",
                type: "nvarchar(120)",
                maxLength: 120,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "StateName",
                table: "UserAddresses",
                type: "nvarchar(120)",
                maxLength: 120,
                nullable: false,
                defaultValue: "");

            migrationBuilder.Sql(
                """
                UPDATE address
                SET CountryName = country.Name,
                    StateName = state.Name
                FROM UserAddresses AS address
                INNER JOIN AddressCountries AS country ON country.Id = address.CountryId
                INNER JOIN AddressStates AS state ON state.Id = address.StateId;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CountryName",
                table: "UserAddresses");

            migrationBuilder.DropColumn(
                name: "StateName",
                table: "UserAddresses");
        }
    }
}
