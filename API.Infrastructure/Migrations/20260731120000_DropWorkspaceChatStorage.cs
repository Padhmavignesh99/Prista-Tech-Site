using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Infrastructure;
using API.Data;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20260731120000_DropWorkspaceChatStorage")]
public partial class DropWorkspaceChatStorage : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("IF OBJECT_ID(N'dbo.WorkspaceChatMessages', N'U') IS NOT NULL DROP TABLE dbo.WorkspaceChatMessages;");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
    }
}
