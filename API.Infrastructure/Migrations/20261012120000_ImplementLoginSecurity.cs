using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261012120000_ImplementLoginSecurity")]
public sealed class ImplementLoginSecurity : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        if (ActiveProvider.Contains("Npgsql", StringComparison.OrdinalIgnoreCase))
        {
            migrationBuilder.Sql("""
                UPDATE "PasswordResets"
                SET "Token" = 'invalidated-during-security-upgrade', "IsUsed" = TRUE
                WHERE "IsUsed" = FALSE;
                """);
            migrationBuilder.Sql("""
                UPDATE "Employees"
                SET "Password" = 'Migrated-UsePasswordReset', "ConfirmPassword" = 'Migrated-UsePasswordReset';
                """);
        }
        else
        {
            migrationBuilder.Sql("""
                UPDATE [PasswordResets]
                SET [Token] = 'invalidated-during-security-upgrade', [IsUsed] = 1
                WHERE [IsUsed] = 0;
                """);
            migrationBuilder.Sql("""
                UPDATE [Employees]
                SET [Password] = 'Migrated-UsePasswordReset', [ConfirmPassword] = 'Migrated-UsePasswordReset';
                """);
        }

        migrationBuilder.CreateTable(
            name: "SecurityAuditLogs",
            columns: table => new
            {
                SecurityAuditLogId = table.Column<long>(nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1")
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                UserId = table.Column<long>(nullable: true),
                TenantId = table.Column<int>(nullable: true),
                EventType = table.Column<string>(maxLength: 80, nullable: false),
                Severity = table.Column<string>(maxLength: 20, nullable: false),
                ActionResult = table.Column<string>(maxLength: 20, nullable: false),
                FailureReasonCode = table.Column<string>(maxLength: 50, nullable: true),
                ResourceType = table.Column<string>(maxLength: 80, nullable: true),
                ResourceId = table.Column<string>(maxLength: 160, nullable: true),
                IpAddress = table.Column<string>(maxLength: 45, nullable: true),
                UserAgent = table.Column<string>(maxLength: 1000, nullable: true),
                RequestId = table.Column<string>(maxLength: 100, nullable: true),
                OccurredAtUtc = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                RetentionUntilUtc = table.Column<DateTime>(nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_SecurityAuditLogs", x => x.SecurityAuditLogId);
                table.ForeignKey("FK_SecurityAuditLogs_TenantUsers_UserId", x => x.UserId, "TenantUsers", "UserId", onDelete: ReferentialAction.NoAction);
            });

        migrationBuilder.CreateTable(
            name: "UserLoginHistory",
            columns: table => new
            {
                UserLoginHistoryId = table.Column<long>(nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1")
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                UserId = table.Column<long>(nullable: true),
                TenantId = table.Column<int>(nullable: true),
                LoginIdentifier = table.Column<string>(maxLength: 256, nullable: true),
                LoginStatus = table.Column<string>(maxLength: 20, nullable: false),
                FailureReasonCode = table.Column<string>(maxLength: 50, nullable: true),
                LoginMethod = table.Column<string>(maxLength: 40, nullable: false),
                IpAddress = table.Column<string>(maxLength: 45, nullable: true),
                UserAgent = table.Column<string>(maxLength: 1000, nullable: true),
                DeviceType = table.Column<string>(maxLength: 30, nullable: true),
                BrowserName = table.Column<string>(maxLength: 100, nullable: true),
                OperatingSystem = table.Column<string>(maxLength: 100, nullable: true),
                RequestId = table.Column<string>(maxLength: 100, nullable: true),
                CreatedAtUtc = table.Column<DateTime>(nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_UserLoginHistory", x => x.UserLoginHistoryId);
                table.ForeignKey("FK_UserLoginHistory_TenantUsers_UserId", x => x.UserId, "TenantUsers", "UserId", onDelete: ReferentialAction.NoAction);
            });

        migrationBuilder.CreateTable(
            name: "UserRefreshTokens",
            columns: table => new
            {
                UserRefreshTokenId = table.Column<long>(nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1")
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                UserId = table.Column<long>(nullable: false),
                SessionId = table.Column<long>(nullable: false),
                TokenHash = table.Column<byte[]>(maxLength: 32, nullable: false),
                FamilyId = table.Column<Guid>(nullable: false),
                CreatedAtUtc = table.Column<DateTime>(nullable: false),
                ExpiresAtUtc = table.Column<DateTime>(nullable: false),
                UsedAtUtc = table.Column<DateTime>(nullable: true),
                RevokedAtUtc = table.Column<DateTime>(nullable: true),
                RevokedReason = table.Column<string>(maxLength: 80, nullable: true),
                ReplacedByTokenId = table.Column<long>(nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_UserRefreshTokens", x => x.UserRefreshTokenId);
                table.ForeignKey("FK_UserRefreshTokens_LoginActivities_SessionId", x => x.SessionId, "LoginActivities", "LoginActivityId", onDelete: ReferentialAction.Cascade);
                // The session already cascades from TenantUsers. SQL Server disallows a second cascade path.
                table.ForeignKey("FK_UserRefreshTokens_TenantUsers_UserId", x => x.UserId, "TenantUsers", "UserId", onDelete: ReferentialAction.NoAction);
            });

        migrationBuilder.CreateIndex("IX_SecurityAuditLogs_TenantId_OccurredAtUtc", "SecurityAuditLogs", new[] { "TenantId", "OccurredAtUtc" });
        migrationBuilder.CreateIndex("IX_SecurityAuditLogs_UserId_OccurredAtUtc", "SecurityAuditLogs", new[] { "UserId", "OccurredAtUtc" });
        migrationBuilder.CreateIndex("IX_UserLoginHistory_TenantId_CreatedAtUtc", "UserLoginHistory", new[] { "TenantId", "CreatedAtUtc" });
        migrationBuilder.CreateIndex("IX_UserLoginHistory_UserId_CreatedAtUtc", "UserLoginHistory", new[] { "UserId", "CreatedAtUtc" });
        migrationBuilder.CreateIndex("IX_UserRefreshTokens_FamilyId_RevokedAtUtc", "UserRefreshTokens", new[] { "FamilyId", "RevokedAtUtc" });
        migrationBuilder.CreateIndex("IX_UserRefreshTokens_SessionId", "UserRefreshTokens", "SessionId");
        migrationBuilder.CreateIndex("IX_UserRefreshTokens_TokenHash", "UserRefreshTokens", "TokenHash", unique: true);
        migrationBuilder.CreateIndex("IX_UserRefreshTokens_UserId_ExpiresAtUtc", "UserRefreshTokens", new[] { "UserId", "ExpiresAtUtc" });
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable("SecurityAuditLogs");
        migrationBuilder.DropTable("UserLoginHistory");
        migrationBuilder.DropTable("UserRefreshTokens");
    }
}
