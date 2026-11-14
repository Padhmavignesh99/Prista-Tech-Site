using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext)), Migration("20261113010000_AddPurchasedAppConnections")]
public sealed class AddPurchasedAppConnections : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable("SoftwareAppConnections", table => new
        {
            Id = table.Column<Guid>(nullable: false), TenantId = table.Column<int>(nullable: false), UserId = table.Column<long>(nullable: false),
            SoftwareAppId = table.Column<int>(nullable: false), GroupId = table.Column<int>(nullable: true),
            ContextKey = table.Column<string>(maxLength: 120, nullable: false), State = table.Column<string>(maxLength: 32, nullable: false),
            ExternalUserId = table.Column<string>(maxLength: 100, nullable: true), ExternalTenantId = table.Column<string>(maxLength: 100, nullable: true),
            UpdatedAtUtc = table.Column<DateTime>(nullable: false)
        }, constraints: table => table.PrimaryKey("PK_SoftwareAppConnections", x => x.Id));
        migrationBuilder.CreateIndex("IX_SoftwareAppConnections_TenantId_UserId_SoftwareAppId_ContextKey", "SoftwareAppConnections",
            new[] { "TenantId", "UserId", "SoftwareAppId", "ContextKey" }, unique: true);
        migrationBuilder.CreateTable("SoftwareAppConnectionTickets", table => new
        {
            Id = table.Column<Guid>(nullable: false), TokenHash = table.Column<string>(maxLength: 64, nullable: false),
            ConnectionId = table.Column<Guid>(nullable: false), LoginSessionId = table.Column<long>(nullable: false), ExecutionId = table.Column<Guid>(nullable: false),
            Purpose = table.Column<string>(maxLength: 32, nullable: false), ExpiresAtUtc = table.Column<DateTime>(nullable: false),
            ConsumedAtUtc = table.Column<DateTime>(nullable: true)
        }, constraints: table =>
        {
            table.PrimaryKey("PK_SoftwareAppConnectionTickets", x => x.Id);
            table.ForeignKey("FK_SoftwareAppConnectionTickets_SoftwareAppConnections_ConnectionId", x => x.ConnectionId, "SoftwareAppConnections", "Id", onDelete: ReferentialAction.Cascade);
        });
        migrationBuilder.CreateIndex("IX_SoftwareAppConnectionTickets_TokenHash", "SoftwareAppConnectionTickets", "TokenHash", unique: true);
        migrationBuilder.CreateIndex("IX_SoftwareAppConnectionTickets_ExpiresAtUtc", "SoftwareAppConnectionTickets", "ExpiresAtUtc");
        migrationBuilder.CreateIndex("IX_SoftwareAppConnectionTickets_ConnectionId", "SoftwareAppConnectionTickets", "ConnectionId");
    }
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable("SoftwareAppConnectionTickets");
        migrationBuilder.DropTable("SoftwareAppConnections");
    }
}
