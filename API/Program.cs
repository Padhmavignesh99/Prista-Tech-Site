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

app.UsePresentation();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    try
    {
        db.Database.Migrate();
        // Safety net: if app points to an older DB (or a DB where a migration was skipped),
        // make sure newly required TenantUsers columns exist before seeding/querying.
        db.Database.ExecuteSqlRaw(
            """
            IF COL_LENGTH('dbo.TenantUsers', 'AlternateEmailId') IS NULL
                ALTER TABLE dbo.TenantUsers ADD AlternateEmailId nvarchar(256) NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'TwoFactorEnabled') IS NULL
                ALTER TABLE dbo.TenantUsers ADD TwoFactorEnabled bit NOT NULL CONSTRAINT DF_TenantUsers_TwoFactorEnabled DEFAULT(0);
            IF COL_LENGTH('dbo.TenantUsers', 'TwoFactorMethod') IS NULL
                ALTER TABLE dbo.TenantUsers ADD TwoFactorMethod nvarchar(32) NULL;
            IF COL_LENGTH('dbo.TenantUsers', 'TwoFactorSecret') IS NULL
                ALTER TABLE dbo.TenantUsers ADD TwoFactorSecret nvarchar(128) NULL;
            """
        );
    }
    catch (Exception ex)
    {
        app.Logger.LogCritical(
            ex,
            "Database startup failed. Check `ConnectionStrings:DefaultConnection` (for example in `appsettings.Local.json`) and ensure SQL Server is reachable.");
        throw;
    }
}

try
{
    await DataSeeder.SeedRolesAndAdminAsync(app.Services);
    await DataSeeder.SeedAddressCountriesAndStatesAsync(app.Services);
    await DataSeeder.SeedSoftwareProductCategoriesAsync(app.Services);
    await DataSeeder.SeedProductsAsync(app.Services);
    await DataSeeder.SeedSoftwareAppsAsync(app.Services);
    await DataSeeder.SeedProductPlansAsync(app.Services);
}
catch (Exception ex)
{
    app.Logger.LogCritical(ex, "Data seeding failed.");
    throw;
}

app.Run();
