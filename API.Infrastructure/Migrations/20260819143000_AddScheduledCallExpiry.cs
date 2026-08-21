using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20260819143000_AddScheduledCallExpiry")]
public partial class AddScheduledCallExpiry : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<long>(
            name: "ScheduledCallMessageId",
            table: "WorkspaceChatCallSessions",
            type: "bigint",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "ScheduledEndAtUtc",
            table: "WorkspaceChatCallSessions",
            type: "datetime2",
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "IX_WorkspaceChatCallSessions_Status_ScheduledEndAtUtc",
            table: "WorkspaceChatCallSessions",
            columns: new[] { "Status", "ScheduledEndAtUtc" });
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(name: "IX_WorkspaceChatCallSessions_Status_ScheduledEndAtUtc", table: "WorkspaceChatCallSessions");
        migrationBuilder.DropColumn(name: "ScheduledCallMessageId", table: "WorkspaceChatCallSessions");
        migrationBuilder.DropColumn(name: "ScheduledEndAtUtc", table: "WorkspaceChatCallSessions");
    }
}
