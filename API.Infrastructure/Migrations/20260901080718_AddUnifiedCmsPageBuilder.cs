using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddUnifiedCmsPageBuilder : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CmsMediaAssets",
                columns: table => new
                {
                    CmsMediaAssetId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FileName = table.Column<string>(type: "nvarchar(260)", maxLength: 260, nullable: false),
                    ContentType = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    Data = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                    AltText = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CmsMediaAssets", x => x.CmsMediaAssetId);
                });

            migrationBuilder.CreateTable(
                name: "CmsPages",
                columns: table => new
                {
                    CmsPageId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    RouteKey = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Path = table.Column<string>(type: "nvarchar(240)", maxLength: 240, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(180)", maxLength: 180, nullable: false),
                    Slug = table.Column<string>(type: "nvarchar(140)", maxLength: 140, nullable: true),
                    Audience = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    RenderMode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    IsProtected = table.Column<bool>(type: "bit", nullable: false),
                    IsPublished = table.Column<bool>(type: "bit", nullable: false),
                    DeletedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CmsPages", x => x.CmsPageId);
                });

            migrationBuilder.CreateTable(
                name: "CmsNavigationItems",
                columns: table => new
                {
                    CmsNavigationItemId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CmsPageId = table.Column<int>(type: "int", nullable: false),
                    Location = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    GroupKey = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    Label = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Audience = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    IsVisible = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CmsNavigationItems", x => x.CmsNavigationItemId);
                    table.ForeignKey(
                        name: "FK_CmsNavigationItems_CmsPages_CmsPageId",
                        column: x => x.CmsPageId,
                        principalTable: "CmsPages",
                        principalColumn: "CmsPageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CmsPageRevisions",
                columns: table => new
                {
                    CmsPageRevisionId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CmsPageId = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Version = table.Column<int>(type: "int", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    PublishedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CmsPageRevisions", x => x.CmsPageRevisionId);
                    table.ForeignKey(
                        name: "FK_CmsPageRevisions_CmsPages_CmsPageId",
                        column: x => x.CmsPageId,
                        principalTable: "CmsPages",
                        principalColumn: "CmsPageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CmsBlocks",
                columns: table => new
                {
                    CmsBlockId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CmsPageRevisionId = table.Column<int>(type: "int", nullable: false),
                    BlockType = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    Region = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    ContentJson = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CmsBlocks", x => x.CmsBlockId);
                    table.ForeignKey(
                        name: "FK_CmsBlocks_CmsPageRevisions_CmsPageRevisionId",
                        column: x => x.CmsPageRevisionId,
                        principalTable: "CmsPageRevisions",
                        principalColumn: "CmsPageRevisionId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CmsBlocks_CmsPageRevisionId_Region_SortOrder",
                table: "CmsBlocks",
                columns: new[] { "CmsPageRevisionId", "Region", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_CmsNavigationItems_CmsPageId",
                table: "CmsNavigationItems",
                column: "CmsPageId");

            migrationBuilder.CreateIndex(
                name: "IX_CmsNavigationItems_Location_GroupKey_SortOrder",
                table: "CmsNavigationItems",
                columns: new[] { "Location", "GroupKey", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_CmsPageRevisions_CmsPageId_Status",
                table: "CmsPageRevisions",
                columns: new[] { "CmsPageId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_CmsPages_Path",
                table: "CmsPages",
                column: "Path",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CmsPages_RouteKey",
                table: "CmsPages",
                column: "RouteKey",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CmsBlocks");

            migrationBuilder.DropTable(
                name: "CmsMediaAssets");

            migrationBuilder.DropTable(
                name: "CmsNavigationItems");

            migrationBuilder.DropTable(
                name: "CmsPageRevisions");

            migrationBuilder.DropTable(
                name: "CmsPages");
        }
    }
}
