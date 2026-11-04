using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261103120000_AddApplicationActionExecutions")]
public sealed class AddApplicationActionExecutions : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable("ApplicationActionExecutions", table => new
        {
            TenantId = table.Column<int>(nullable: false),
            UserId = table.Column<long>(nullable: false),
            ExecutionId = table.Column<Guid>(nullable: false),
            ActionName = table.Column<string>(maxLength: 200, nullable: false),
            InputHash = table.Column<string>(maxLength: 64, nullable: false),
            Status = table.Column<string>(maxLength: 24, nullable: false),
            HttpStatus = table.Column<int>(nullable: true),
            ResultJson = table.Column<string>(nullable: false),
            StartedAtUtc = table.Column<DateTime>(nullable: false),
            CompletedAtUtc = table.Column<DateTime>(nullable: true)
        }, constraints: table => table.PrimaryKey("PK_ApplicationActionExecutions", x => new { x.TenantId, x.UserId, x.ExecutionId }));
        migrationBuilder.CreateIndex("IX_ApplicationActionExecutions_StartedAtUtc", "ApplicationActionExecutions", "StartedAtUtc");
    }
    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropTable("ApplicationActionExecutions");
}
