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
    await DataSeeder.SeedOrganizationMastersAsync(app.Services);
}
catch (Exception ex)
{
    app.Logger.LogCritical(ex, "Data seeding failed.");
    throw;
}

app.Run();
