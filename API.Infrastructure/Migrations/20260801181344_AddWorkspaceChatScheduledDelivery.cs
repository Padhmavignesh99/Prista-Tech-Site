using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkspaceChatScheduledDelivery : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "DeliveredAtUtc",
                table: "WorkspaceChatMessages",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsSilent",
                table: "WorkspaceChatMessages",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "ScheduledForUtc",
                table: "WorkspaceChatMessages",
                type: "datetime2",
                nullable: true);

            migrationBuilder.Sql("UPDATE [WorkspaceChatMessages] SET [DeliveredAtUtc] = [SentAtUtc] WHERE [DeliveredAtUtc] IS NULL AND [ScheduledForUtc] IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessages_DeliveredAtUtc_ScheduledForUtc",
                table: "WorkspaceChatMessages",
                columns: new[] { "DeliveredAtUtc", "ScheduledForUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_WorkspaceChatMessages_DeliveredAtUtc_ScheduledForUtc",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "DeliveredAtUtc",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "IsSilent",
                table: "WorkspaceChatMessages");

            migrationBuilder.DropColumn(
                name: "ScheduledForUtc",
                table: "WorkspaceChatMessages");
        }
    }
}
