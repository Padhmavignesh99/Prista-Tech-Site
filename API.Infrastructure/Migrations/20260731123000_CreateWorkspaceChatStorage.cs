using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Infrastructure;
using API.Data;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20260731123000_CreateWorkspaceChatStorage")]
public partial class CreateWorkspaceChatStorage : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "WorkspaceChatMessages",
            columns: table => new
            {
                WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                TenantId = table.Column<int>(type: "int", nullable: false),
                OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                SenderUserId = table.Column<long>(type: "bigint", nullable: false),
                Body = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                MessageType = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                AttachmentUrl = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                AttachmentName = table.Column<string>(type: "nvarchar(260)", maxLength: 260, nullable: true),
                CallType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                CallStatus = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: true),
                SentAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                EditedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                IsRead = table.Column<bool>(type: "bit", nullable: false, defaultValue: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_WorkspaceChatMessages", x => x.WorkspaceChatMessageId);
                table.ForeignKey("FK_WorkspaceChatMessages_Tenants_TenantId", x => x.TenantId, "Tenants", "TenantId", onDelete: ReferentialAction.Cascade);
                table.ForeignKey("FK_WorkspaceChatMessages_TenantUsers_SenderUserId", x => x.SenderUserId, "TenantUsers", "UserId", onDelete: ReferentialAction.Restrict);
                table.ForeignKey("FK_WorkspaceChatMessages_OrganizationGroups_OrganizationGroupId", x => x.OrganizationGroupId, "OrganizationGroups", "OrganizationGroupId", onDelete: ReferentialAction.NoAction);
            });

        migrationBuilder.CreateIndex("IX_WorkspaceChatMessages_TenantId_OrganizationGroupId_SentAtUtc", "WorkspaceChatMessages", new[] { "TenantId", "OrganizationGroupId", "SentAtUtc" });
        migrationBuilder.CreateIndex("IX_WorkspaceChatMessages_SenderUserId", "WorkspaceChatMessages", "SenderUserId");
        migrationBuilder.CreateIndex("IX_WorkspaceChatMessages_OrganizationGroupId", "WorkspaceChatMessages", "OrganizationGroupId");
    }

    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropTable("WorkspaceChatMessages");
}
