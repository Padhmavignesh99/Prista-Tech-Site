using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSecureQrLoginChallenges : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AuthQrLoginChallenges",
                columns: table => new
                {
                    AuthQrLoginChallengeId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SecretHash = table.Column<byte[]>(type: "varbinary(32)", maxLength: 32, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ExpiresAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RequesterIpAddress = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    RequesterUserAgent = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    ApprovedByUserId = table.Column<long>(type: "bigint", nullable: true),
                    ApprovedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ClaimedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AuthQrLoginChallenges", x => x.AuthQrLoginChallengeId);
                    table.ForeignKey(
                        name: "FK_AuthQrLoginChallenges_TenantUsers_ApprovedByUserId",
                        column: x => x.ApprovedByUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                });

            migrationBuilder.CreateIndex(
                name: "IX_AuthQrLoginChallenges_ApprovedByUserId",
                table: "AuthQrLoginChallenges",
                column: "ApprovedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_AuthQrLoginChallenges_ExpiresAtUtc",
                table: "AuthQrLoginChallenges",
                column: "ExpiresAtUtc");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AuthQrLoginChallenges");
        }
    }
}
