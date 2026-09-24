using API.Application.Composition;
using API.Data;
using API.Infrastructure.Composition;
using API.Infrastructure.Persistence;
using API.Presentation.Composition;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration)
    .AddPresentation(builder.Configuration, builder.Environment);

var app = builder.Build();
var seedSiteContentOnly = args.Contains("--seed-site-content", StringComparer.OrdinalIgnoreCase);
var seedAddressesOnly = args.Contains("--seed-addresses", StringComparer.OrdinalIgnoreCase);
var seedAll = args.Contains("--seed", StringComparer.OrdinalIgnoreCase);

// Keep local/Visual Studio databases aligned with the current EF model before
// any request can query newly added columns. Production migrations remain an
// explicit deployment operation via --migrate.
var migrateOnly = args.Contains("--migrate", StringComparer.OrdinalIgnoreCase);
if (app.Environment.IsDevelopment() || migrateOnly)
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.IsRelational())
    {
        if (db.Database.IsNpgsql())
        {
            // The checked-in migrations were generated for SQL Server. For a new
            // PostgreSQL database, create the current provider-specific model;
            // an existing restored database is left intact.
            await db.Database.EnsureCreatedAsync();
            await db.Database.ExecuteSqlRawAsync("""
                ALTER TABLE "UserAddresses" ADD COLUMN IF NOT EXISTS "CountryName" character varying(120) NOT NULL DEFAULT '';
                ALTER TABLE "UserAddresses" ADD COLUMN IF NOT EXISTS "StateName" character varying(120) NOT NULL DEFAULT '';
                ALTER TABLE "Products" ADD COLUMN IF NOT EXISTS "IsAdvertisement" boolean NOT NULL DEFAULT false;
                ALTER TABLE "Products" ADD COLUMN IF NOT EXISTS "OfferStartUtc" timestamp with time zone NULL;
                ALTER TABLE "Products" ADD COLUMN IF NOT EXISTS "OfferEndUtc" timestamp with time zone NULL;
                DO $migration$
                BEGIN
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ProductIndividualPlans' AND column_name = 'Discount')
                       AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ProductIndividualPlans' AND column_name = 'OfferPrice') THEN
                        ALTER TABLE "ProductIndividualPlans" RENAME COLUMN "Discount" TO "OfferPrice";
                        UPDATE "ProductIndividualPlans" SET "OfferPrice" = NULL;
                    END IF;
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ProductGroupPlans' AND column_name = 'Discount')
                       AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ProductGroupPlans' AND column_name = 'OfferPrice') THEN
                        ALTER TABLE "ProductGroupPlans" RENAME COLUMN "Discount" TO "OfferPrice";
                        UPDATE "ProductGroupPlans" SET "OfferPrice" = NULL;
                    END IF;
                END $migration$;
                UPDATE "UserAddresses" AS address
                SET "CountryName" = country."Name", "StateName" = state."Name"
                FROM "AddressCountries" AS country, "AddressStates" AS state
                WHERE country."Id" = address."CountryId" AND state."Id" = address."StateId";
                """);
            await DatabaseViewInitializer.EnsureRequiredViewsAsync(db);
        }
        else
        {
            var pendingMigrations = (await db.Database.GetPendingMigrationsAsync()).ToArray();
            if (pendingMigrations.Length > 0)
            {
                app.Logger.LogInformation("Applying {MigrationCount} pending database migration(s): {Migrations}", pendingMigrations.Length, string.Join(", ", pendingMigrations));
                await db.Database.MigrateAsync();
            }
        }
        app.Logger.LogInformation("Database schema is current.");
    }

    if (migrateOnly) return;

    // Local development must always have the protected route registry and the
    // starter marketing pages. The seed only inserts missing records.
    if (!seedSiteContentOnly && !seedAddressesOnly && !seedAll) await DataSeeder.SeedCmsContentAsync(app.Services);
}

// Seed data is also explicit. Run it after migrations in development or from a
// controlled deployment job, never on every API revision restart.
if (seedSiteContentOnly)
{
    await DataSeeder.SeedCmsContentAsync(app.Services);
    app.Logger.LogInformation("Site navigation and content seed data completed successfully.");
    return;
}

if (seedAddressesOnly)
{
    await DataSeeder.SeedAddressCountriesAndStatesAsync(app.Services);
    app.Logger.LogInformation("Worldwide address country and state seed data completed successfully.");
    return;
}

if (seedAll)
{
    await DataSeeder.SeedRolesAndAdminAsync(app.Services);
    await DataSeeder.SeedAddressCountriesAndStatesAsync(app.Services);
    await DataSeeder.SeedSoftwareProductCategoriesAsync(app.Services);
    await DataSeeder.SeedProductsAsync(app.Services);
    await DataSeeder.SeedSoftwareAppsAsync(app.Services);
    await DataSeeder.SeedCatalogMediaAsync(app.Services);
    await DataSeeder.SeedProductPlansAsync(app.Services);
    await DataSeeder.SeedCommerceVariantsAsync(app.Services);
    await DataSeeder.SeedCmsContentAsync(app.Services);
    app.Logger.LogInformation("Database seed data completed successfully.");
    return;
}

app.UsePresentation();
await app.RunAsync();

// Required by WebApplicationFactory-based integration tests.
public partial class Program;
