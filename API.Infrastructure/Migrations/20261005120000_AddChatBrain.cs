using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261005120000_AddChatBrain")]
public sealed class AddChatBrain : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "ChatBrainThreads",
            columns: table => new
            {
                ChatBrainThreadId = table.Column<long>(nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1")
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                TenantId = table.Column<int>(nullable: false),
                UserId = table.Column<long>(nullable: false),
                Title = table.Column<string>(maxLength: 160, nullable: false),
                ModelId = table.Column<string>(maxLength: 120, nullable: false),
                CreatedAtUtc = table.Column<DateTime>(nullable: false),
                UpdatedAtUtc = table.Column<DateTime>(nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ChatBrainThreads", x => x.ChatBrainThreadId);
                table.ForeignKey("FK_ChatBrainThreads_Tenants_TenantId", x => x.TenantId, "Tenants", "TenantId", onDelete: ReferentialAction.Cascade);
                table.ForeignKey("FK_ChatBrainThreads_TenantUsers_UserId", x => x.UserId, "TenantUsers", "UserId", onDelete: ReferentialAction.NoAction);
            });

        migrationBuilder.CreateTable(
            name: "ChatBrainMessages",
            columns: table => new
            {
                ChatBrainMessageId = table.Column<long>(nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1")
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                ChatBrainThreadId = table.Column<long>(nullable: false),
                ParentUserMessageId = table.Column<long>(nullable: true),
                Role = table.Column<string>(maxLength: 20, nullable: false),
                Content = table.Column<string>(maxLength: 100000, nullable: false),
                Status = table.Column<string>(maxLength: 24, nullable: false),
                ModelId = table.Column<string>(maxLength: 120, nullable: true),
                UsedWebSearch = table.Column<bool>(nullable: false),
                CitationsJson = table.Column<string>(nullable: true),
                ProviderRequestId = table.Column<string>(maxLength: 160, nullable: true),
                InputTokens = table.Column<int>(nullable: false),
                OutputTokens = table.Column<int>(nullable: false),
                VariantIndex = table.Column<int>(nullable: false),
                CreatedAtUtc = table.Column<DateTime>(nullable: false),
                CompletedAtUtc = table.Column<DateTime>(nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ChatBrainMessages", x => x.ChatBrainMessageId);
                table.ForeignKey("FK_ChatBrainMessages_ChatBrainThreads_ChatBrainThreadId", x => x.ChatBrainThreadId, "ChatBrainThreads", "ChatBrainThreadId", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ChatBrainAttachments",
            columns: table => new
            {
                ChatBrainAttachmentId = table.Column<long>(nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1")
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                ChatBrainThreadId = table.Column<long>(nullable: false),
                ChatBrainMessageId = table.Column<long>(nullable: true),
                OriginalName = table.Column<string>(maxLength: 260, nullable: false),
                StoredName = table.Column<string>(maxLength: 100, nullable: false),
                ContentType = table.Column<string>(maxLength: 160, nullable: false),
                SizeBytes = table.Column<long>(nullable: false),
                IsGenerated = table.Column<bool>(nullable: false),
                CreatedAtUtc = table.Column<DateTime>(nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ChatBrainAttachments", x => x.ChatBrainAttachmentId);
                table.ForeignKey("FK_ChatBrainAttachments_ChatBrainThreads_ChatBrainThreadId", x => x.ChatBrainThreadId, "ChatBrainThreads", "ChatBrainThreadId", onDelete: ReferentialAction.Cascade);
                table.ForeignKey("FK_ChatBrainAttachments_ChatBrainMessages_ChatBrainMessageId", x => x.ChatBrainMessageId, "ChatBrainMessages", "ChatBrainMessageId", onDelete: ReferentialAction.NoAction);
            });

        migrationBuilder.CreateTable(
            name: "ChatBrainFeedback",
            columns: table => new
            {
                ChatBrainFeedbackId = table.Column<long>(nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1")
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                ChatBrainMessageId = table.Column<long>(nullable: false),
                UserId = table.Column<long>(nullable: false),
                Rating = table.Column<int>(nullable: false),
                Comment = table.Column<string>(maxLength: 1000, nullable: true),
                CreatedAtUtc = table.Column<DateTime>(nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ChatBrainFeedback", x => x.ChatBrainFeedbackId);
                table.ForeignKey("FK_ChatBrainFeedback_ChatBrainMessages_ChatBrainMessageId", x => x.ChatBrainMessageId, "ChatBrainMessages", "ChatBrainMessageId", onDelete: ReferentialAction.Cascade);
                table.ForeignKey("FK_ChatBrainFeedback_TenantUsers_UserId", x => x.UserId, "TenantUsers", "UserId", onDelete: ReferentialAction.NoAction);
            });

        migrationBuilder.CreateIndex("IX_ChatBrainThreads_TenantId_UserId_UpdatedAtUtc", "ChatBrainThreads", new[] { "TenantId", "UserId", "UpdatedAtUtc" });
        migrationBuilder.CreateIndex("IX_ChatBrainThreads_UserId", "ChatBrainThreads", "UserId");
        migrationBuilder.CreateIndex("IX_ChatBrainMessages_ChatBrainThreadId_ChatBrainMessageId", "ChatBrainMessages", new[] { "ChatBrainThreadId", "ChatBrainMessageId" });
        migrationBuilder.CreateIndex("IX_ChatBrainAttachments_ChatBrainThreadId_CreatedAtUtc", "ChatBrainAttachments", new[] { "ChatBrainThreadId", "CreatedAtUtc" });
        migrationBuilder.CreateIndex("IX_ChatBrainAttachments_ChatBrainMessageId", "ChatBrainAttachments", "ChatBrainMessageId");
        migrationBuilder.CreateIndex("IX_ChatBrainFeedback_ChatBrainMessageId_UserId", "ChatBrainFeedback", new[] { "ChatBrainMessageId", "UserId" }, unique: true);
        migrationBuilder.CreateIndex("IX_ChatBrainFeedback_UserId", "ChatBrainFeedback", "UserId");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable("ChatBrainAttachments");
        migrationBuilder.DropTable("ChatBrainFeedback");
        migrationBuilder.DropTable("ChatBrainMessages");
        migrationBuilder.DropTable("ChatBrainThreads");
    }
}
