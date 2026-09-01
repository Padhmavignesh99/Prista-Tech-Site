using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddAdminManagedSiteContent : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SiteMenuSections",
                columns: table => new
                {
                    SectionKey = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    DisplayName = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    SpotlightEyebrow = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SpotlightTitle = table.Column<string>(type: "nvarchar(180)", maxLength: 180, nullable: false),
                    SpotlightSummary = table.Column<string>(type: "nvarchar(600)", maxLength: 600, nullable: false),
                    SpotlightCtaLabel = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    SpotlightTopicSlug = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteMenuSections", x => x.SectionKey);
                });

            migrationBuilder.CreateTable(
                name: "SiteMenuGroups",
                columns: table => new
                {
                    SiteMenuGroupId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SectionKey = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    ShowTitle = table.Column<bool>(type: "bit", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteMenuGroups", x => x.SiteMenuGroupId);
                    table.ForeignKey(
                        name: "FK_SiteMenuGroups_SiteMenuSections_SectionKey",
                        column: x => x.SectionKey,
                        principalTable: "SiteMenuSections",
                        principalColumn: "SectionKey",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SiteMenuTopics",
                columns: table => new
                {
                    SiteMenuTopicId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SiteMenuGroupId = table.Column<int>(type: "int", nullable: false),
                    Slug = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    MenuSummary = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteMenuTopics", x => x.SiteMenuTopicId);
                    table.ForeignKey(
                        name: "FK_SiteMenuTopics_SiteMenuGroups_SiteMenuGroupId",
                        column: x => x.SiteMenuGroupId,
                        principalTable: "SiteMenuGroups",
                        principalColumn: "SiteMenuGroupId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SiteContentEntries",
                columns: table => new
                {
                    SiteContentEntryId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SectionKey = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    SiteMenuTopicId = table.Column<int>(type: "int", nullable: true),
                    Track = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    Eyebrow = table.Column<string>(type: "nvarchar(140)", maxLength: 140, nullable: false),
                    HeroTitle = table.Column<string>(type: "nvarchar(240)", maxLength: 240, nullable: false),
                    Summary = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    HeroImage = table.Column<byte[]>(type: "varbinary(max)", nullable: true),
                    HeroImageContentType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Highlights = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    UseCases = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Resources = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CtaLabel = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    CtaUrl = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    IsPublished = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteContentEntries", x => x.SiteContentEntryId);
                    table.ForeignKey(
                        name: "FK_SiteContentEntries_SiteMenuSections_SectionKey",
                        column: x => x.SectionKey,
                        principalTable: "SiteMenuSections",
                        principalColumn: "SectionKey",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SiteContentEntries_SiteMenuTopics_SiteMenuTopicId",
                        column: x => x.SiteMenuTopicId,
                        principalTable: "SiteMenuTopics",
                        principalColumn: "SiteMenuTopicId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SiteContentEntries_SectionKey_SiteMenuTopicId_Track",
                table: "SiteContentEntries",
                columns: new[] { "SectionKey", "SiteMenuTopicId", "Track" },
                unique: true,
                filter: "[SiteMenuTopicId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_SiteContentEntries_SiteMenuTopicId",
                table: "SiteContentEntries",
                column: "SiteMenuTopicId");

            migrationBuilder.CreateIndex(
                name: "IX_SiteContentEntries_SectionKey_Track",
                table: "SiteContentEntries",
                columns: new[] { "SectionKey", "Track" },
                unique: true,
                filter: "[SiteMenuTopicId] IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_SiteMenuGroups_SectionKey_SortOrder",
                table: "SiteMenuGroups",
                columns: new[] { "SectionKey", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_SiteMenuSections_SortOrder",
                table: "SiteMenuSections",
                column: "SortOrder");

            migrationBuilder.CreateIndex(
                name: "IX_SiteMenuTopics_SiteMenuGroupId_SortOrder",
                table: "SiteMenuTopics",
                columns: new[] { "SiteMenuGroupId", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_SiteMenuTopics_Slug",
                table: "SiteMenuTopics",
                column: "Slug");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SiteContentEntries");

            migrationBuilder.DropTable(
                name: "SiteMenuTopics");

            migrationBuilder.DropTable(
                name: "SiteMenuGroups");

            migrationBuilder.DropTable(
                name: "SiteMenuSections");
        }
    }
}
