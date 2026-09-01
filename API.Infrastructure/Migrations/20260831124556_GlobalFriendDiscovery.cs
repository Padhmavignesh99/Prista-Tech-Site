using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class GlobalFriendDiscovery : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatContactRequests_RecipientUserId",
                table: "WorkspaceChatContactRequests");

            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatContactRequests_RequesterUserId",
                table: "WorkspaceChatContactRequests");

            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatContactRequests_TenantId_RecipientUserId_Status_CreatedAtUtc",
                table: "WorkspaceChatContactRequests");

            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatContactRequests_TenantId_RequesterUserId_RecipientUserId",
                table: "WorkspaceChatContactRequests");

            migrationBuilder.AddColumn<long>(
                name: "PairUserIdHigh",
                table: "WorkspaceChatContactRequests",
                type: "bigint",
                nullable: false,
                defaultValue: 0L);

            migrationBuilder.AddColumn<long>(
                name: "PairUserIdLow",
                table: "WorkspaceChatContactRequests",
                type: "bigint",
                nullable: false,
                defaultValue: 0L);

            migrationBuilder.Sql("""
                ;WITH Ranked AS (
                    SELECT WorkspaceChatContactRequestId,
                           ROW_NUMBER() OVER (
                               PARTITION BY CASE WHEN RequesterUserId < RecipientUserId THEN RequesterUserId ELSE RecipientUserId END,
                                            CASE WHEN RequesterUserId < RecipientUserId THEN RecipientUserId ELSE RequesterUserId END
                               ORDER BY CASE Status WHEN 'accepted' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END,
                                        CreatedAtUtc DESC,
                                        WorkspaceChatContactRequestId DESC) AS RowNumber
                    FROM WorkspaceChatContactRequests
                )
                DELETE FROM Ranked WHERE RowNumber > 1;

                UPDATE WorkspaceChatContactRequests
                SET PairUserIdLow = CASE WHEN RequesterUserId < RecipientUserId THEN RequesterUserId ELSE RecipientUserId END,
                    PairUserIdHigh = CASE WHEN RequesterUserId < RecipientUserId THEN RecipientUserId ELSE RequesterUserId END;
                """);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_PairUserIdLow_PairUserIdHigh",
                table: "WorkspaceChatContactRequests",
                columns: new[] { "PairUserIdLow", "PairUserIdHigh" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_RecipientUserId_Status_CreatedAtUtc",
                table: "WorkspaceChatContactRequests",
                columns: new[] { "RecipientUserId", "Status", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_RequesterUserId_Status_CreatedAtUtc",
                table: "WorkspaceChatContactRequests",
                columns: new[] { "RequesterUserId", "Status", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_TenantId",
                table: "WorkspaceChatContactRequests",
                column: "TenantId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatContactRequests_PairUserIdLow_PairUserIdHigh",
                table: "WorkspaceChatContactRequests");

            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatContactRequests_RecipientUserId_Status_CreatedAtUtc",
                table: "WorkspaceChatContactRequests");

            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatContactRequests_RequesterUserId_Status_CreatedAtUtc",
                table: "WorkspaceChatContactRequests");

            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatContactRequests_TenantId",
                table: "WorkspaceChatContactRequests");

            migrationBuilder.DropColumn(
                name: "PairUserIdHigh",
                table: "WorkspaceChatContactRequests");

            migrationBuilder.DropColumn(
                name: "PairUserIdLow",
                table: "WorkspaceChatContactRequests");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_RecipientUserId",
                table: "WorkspaceChatContactRequests",
                column: "RecipientUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_RequesterUserId",
                table: "WorkspaceChatContactRequests",
                column: "RequesterUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_TenantId_RecipientUserId_Status_CreatedAtUtc",
                table: "WorkspaceChatContactRequests",
                columns: new[] { "TenantId", "RecipientUserId", "Status", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatContactRequests_TenantId_RequesterUserId_RecipientUserId",
                table: "WorkspaceChatContactRequests",
                columns: new[] { "TenantId", "RequesterUserId", "RecipientUserId" },
                unique: true);
        }
    }
}
