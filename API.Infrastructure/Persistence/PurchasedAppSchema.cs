using API.Data;
using Microsoft.EntityFrameworkCore;

namespace API.Infrastructure.Persistence;

public static class PurchasedAppSchema
{
    // This application maintains its existing PostgreSQL development schema
    // with additive DDL; SQL Server uses the matching versioned migration.
    public static Task EnsurePostgreSqlAsync(AppDbContext db) => db.Database.ExecuteSqlRawAsync("""
        CREATE TABLE IF NOT EXISTS "SoftwareAppConnections" (
            "Id" uuid PRIMARY KEY, "TenantId" integer NOT NULL, "UserId" bigint NOT NULL,
            "SoftwareAppId" integer NOT NULL, "GroupId" integer NULL,
            "ContextKey" character varying(120) NOT NULL, "State" character varying(32) NOT NULL,
            "ExternalUserId" character varying(100) NULL, "ExternalTenantId" character varying(100) NULL,
            "UpdatedAtUtc" timestamp with time zone NOT NULL
        );
        CREATE UNIQUE INDEX IF NOT EXISTS "IX_SoftwareAppConnections_TenantId_UserId_SoftwareAppId_ContextKey"
            ON "SoftwareAppConnections" ("TenantId", "UserId", "SoftwareAppId", "ContextKey");
        ALTER TABLE "SoftwareAppConnections" ADD COLUMN IF NOT EXISTS "ProtectedCredentials" text NULL;
        CREATE TABLE IF NOT EXISTS "SoftwareAppConnectionTickets" (
            "Id" uuid PRIMARY KEY, "TokenHash" character varying(64) NOT NULL,
            "ConnectionId" uuid NOT NULL REFERENCES "SoftwareAppConnections" ("Id") ON DELETE CASCADE,
            "LoginSessionId" bigint NOT NULL, "ExecutionId" uuid NOT NULL, "Purpose" character varying(32) NOT NULL,
            "ExpiresAtUtc" timestamp with time zone NOT NULL, "ConsumedAtUtc" timestamp with time zone NULL
        );
        CREATE UNIQUE INDEX IF NOT EXISTS "IX_SoftwareAppConnectionTickets_TokenHash" ON "SoftwareAppConnectionTickets" ("TokenHash");
        ALTER TABLE "SoftwareAppConnectionTickets" ADD COLUMN IF NOT EXISTS "CodeChallenge" character varying(43) NULL;
        CREATE INDEX IF NOT EXISTS "IX_SoftwareAppConnectionTickets_ExpiresAtUtc" ON "SoftwareAppConnectionTickets" ("ExpiresAtUtc");
        CREATE INDEX IF NOT EXISTS "IX_SoftwareAppConnectionTickets_ConnectionId" ON "SoftwareAppConnectionTickets" ("ConnectionId");
        """);
}
