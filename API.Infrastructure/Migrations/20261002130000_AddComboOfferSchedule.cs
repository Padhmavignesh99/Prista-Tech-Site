using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261002130000_AddComboOfferSchedule")]
public sealed class AddComboOfferSchedule : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTime>("OfferStartUtc", "ComboOffers", nullable: false,
            defaultValue: new DateTime(2020, 1, 1, 0, 0, 0, DateTimeKind.Utc));
        migrationBuilder.AddColumn<DateTime>("OfferEndUtc", "ComboOffers", nullable: false,
            defaultValue: new DateTime(2099, 12, 31, 23, 59, 59, DateTimeKind.Utc));
        migrationBuilder.CreateIndex("IX_ComboOffers_IsActive_OfferStartUtc_OfferEndUtc", "ComboOffers",
            new[] { "IsActive", "OfferStartUtc", "OfferEndUtc" });
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex("IX_ComboOffers_IsActive_OfferStartUtc_OfferEndUtc", "ComboOffers");
        migrationBuilder.DropColumn("OfferStartUtc", "ComboOffers");
        migrationBuilder.DropColumn("OfferEndUtc", "ComboOffers");
    }
}
