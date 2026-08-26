using API.Application.Composition;
using API.Data;
using API.Infrastructure.Composition;
using API.Presentation.Composition;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration)
    .AddPresentation(builder.Configuration, builder.Environment);

var app = builder.Build();

// Schema changes are an explicit deployment operation. Container startup never
// mutates production databases, which keeps revisions safe to roll back.
if (args.Contains("--migrate", StringComparer.OrdinalIgnoreCase))
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
    app.Logger.LogInformation("Database migrations completed successfully.");
    return;
}

// Seed data is also explicit. Run it after migrations in development or from a
// controlled deployment job, never on every API revision restart.
if (args.Contains("--seed", StringComparer.OrdinalIgnoreCase))
{
    await DataSeeder.SeedRolesAndAdminAsync(app.Services);
    await DataSeeder.SeedAddressCountriesAndStatesAsync(app.Services);
    await DataSeeder.SeedSoftwareProductCategoriesAsync(app.Services);
    await DataSeeder.SeedProductsAsync(app.Services);
    await DataSeeder.SeedSoftwareAppsAsync(app.Services);
    await DataSeeder.SeedCatalogMediaAsync(app.Services);
    await DataSeeder.SeedProductPlansAsync(app.Services);
    await DataSeeder.SeedCommerceVariantsAsync(app.Services);
    app.Logger.LogInformation("Database seed data completed successfully.");
    return;
}

app.UsePresentation();
await app.RunAsync();

// Required by WebApplicationFactory-based integration tests.
public partial class Program;
