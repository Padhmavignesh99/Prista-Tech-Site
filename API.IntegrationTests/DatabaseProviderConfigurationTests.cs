using API.Data;
using API.Infrastructure.Persistence;
using API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace API.IntegrationTests;

public sealed class DatabaseProviderConfigurationTests
{
    [Fact]
    public void PostgreSql_is_the_default_provider()
    {
        var configuration = CreateConfiguration(new Dictionary<string, string?>
        {
            ["ConnectionStrings:PostgreSql"] = "Host=localhost;Database=test;Username=postgres;Password=test"
        });
        var options = new DbContextOptionsBuilder<AppDbContext>();

        var provider = DatabaseProviderConfiguration.Configure(options, configuration);
        using var db = new AppDbContext(options.Options);

        Assert.Equal(DatabaseProviderConfiguration.PostgreSql, provider);
        Assert.Equal("Npgsql.EntityFrameworkCore.PostgreSQL", db.Database.ProviderName);
    }

    [Fact]
    public void DBProvider_can_select_SqlServer()
    {
        var configuration = CreateConfiguration(new Dictionary<string, string?>
        {
            ["DatabaseSettings:DBProvider"] = "SqlServer",
            ["ConnectionStrings:SqlServer"] = "Server=(localdb)\\MSSQLLocalDB;Database=ProviderSelectionTest;Trusted_Connection=True"
        });
        var options = new DbContextOptionsBuilder<AppDbContext>();

        var provider = DatabaseProviderConfiguration.Configure(options, configuration);
        using var db = new AppDbContext(options.Options);

        Assert.Equal(DatabaseProviderConfiguration.SqlServer, provider);
        Assert.Equal("Microsoft.EntityFrameworkCore.SqlServer", db.Database.ProviderName);
    }

    [Fact]
    public void PostgreSql_does_not_fall_back_to_a_SqlServer_connection_string()
    {
        var configuration = CreateConfiguration(new Dictionary<string, string?>
        {
            ["DatabaseSettings:DBProvider"] = "PostgreSql",
            ["ConnectionStrings:DefaultConnection"] = "Server=(localdb)\\MSSQLLocalDB;Database=WrongProvider;Trusted_Connection=True"
        });
        var options = new DbContextOptionsBuilder<AppDbContext>();

        var exception = Assert.Throws<InvalidOperationException>(() =>
            DatabaseProviderConfiguration.Configure(options, configuration));

        Assert.Contains("Connection string 'PostgreSql'", exception.Message);
    }

    [Fact]
    public void PostgreSql_model_contains_no_SqlServer_sql_fragments()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql("Host=localhost;Database=test;Username=postgres;Password=test")
            .Options;
        using var db = new AppDbContext(options);
        var model = db.GetService<IDesignTimeModel>().Model;

        var checkConstraint = model.FindEntityType(typeof(TenantUser))!
            .GetCheckConstraints()
            .Single(x => x.Name == "CK_TenantUsers_UserName_AlternateEmailId_Different");
        Assert.DoesNotContain("[", checkConstraint.Sql);

        var properties = model.GetEntityTypes().SelectMany(entity => entity.GetProperties()).ToArray();
        Assert.DoesNotContain(properties, property => property.GetColumnType() is "nvarchar(max)" or "varbinary(max)");
        Assert.DoesNotContain(properties, property => property.GetDefaultValueSql() is "GETUTCDATE()" or "NEWID()");

        var filters = model.GetEntityTypes()
            .SelectMany(entity => entity.GetIndexes())
            .Select(index => index.GetFilter())
            .Where(filter => filter is not null);
        Assert.DoesNotContain(filters, filter => filter!.Contains('['));
    }

    private static IConfiguration CreateConfiguration(Dictionary<string, string?> values) =>
        new ConfigurationBuilder().AddInMemoryCollection(values).Build();
}
