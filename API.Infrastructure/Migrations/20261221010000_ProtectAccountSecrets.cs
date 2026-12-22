using API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace API.Infrastructure.Migrations;

[DbContext(typeof(AppDbContext)), Migration("20261221010000_ProtectAccountSecrets")]
public sealed class ProtectAccountSecrets : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<string>("TwoFactorSecret", "TenantUsers", maxLength: 512,
            nullable: true, oldClrType: typeof(string), oldMaxLength: 128, oldNullable: true);
        // Invalidate only unchanged legacy seed credentials. Preserve accounts
        // that operators have already provisioned with independent passwords.
        migrationBuilder.Sql("""
            UPDATE [TenantUsers] SET [Password] = NULL, [IsActive] = 0, [IsAdmin] = 0
            WHERE [TenantId] = 1 AND [UserId] IN (1,2,3)
              AND HASHBYTES('SHA2_256', [Password]) IN (0x88818ec3e96a81ff30813ba129448b2d5f960e4925de7deee210ba75ef793eac, 0x7ecf5a9845ce52baa8421459449d7f75e3cf3c1f6b2abe5a2d3bd3e8a037f21d, 0xb2f70499bcdc5718675f73af7c0c851eda50d877bbe156b1114ee34b349b63b5);
            UPDATE [UserTwoFactorCodes] SET [IsUsed] = 1, [Code] = NULL;
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder) =>
        throw new NotSupportedException("Restore the pre-upgrade backup. Protected secrets cannot be safely truncated.");
}
