using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace API.Infrastructure.Persistence;

public static class DatabaseProviderConfiguration
{
    public const string SettingsSection = "DatabaseSettings";
    public const string ProviderSetting = "DBProvider";
    public const string SqlServer = "SqlServer";
    public const string PostgreSql = "PostgreSql";

    public static string GetProvider(IConfiguration configuration)
    {
        var provider = configuration[$"{SettingsSection}:{ProviderSetting}"]?.Trim();
        return string.IsNullOrWhiteSpace(provider) ? PostgreSql : provider;
    }

    public static string Configure(DbContextOptionsBuilder optionsBuilder, IConfiguration configuration)
    {
        var configuredProvider = GetProvider(configuration);

        if (configuredProvider.Equals(PostgreSql, StringComparison.OrdinalIgnoreCase)
            || configuredProvider.Equals("PostgresSql", StringComparison.OrdinalIgnoreCase)
            || configuredProvider.Equals("Postgres", StringComparison.OrdinalIgnoreCase))
        {
            optionsBuilder.UseNpgsql(GetRequiredConnectionString(configuration, PostgreSql));
            return PostgreSql;
        }

        if (configuredProvider.Equals(SqlServer, StringComparison.OrdinalIgnoreCase))
        {
            optionsBuilder.UseSqlServer(GetRequiredConnectionString(configuration, SqlServer));
            return SqlServer;
        }

        throw new InvalidOperationException(
            $"Unsupported database provider '{configuredProvider}'. " +
            $"Set {SettingsSection}:{ProviderSetting} to '{SqlServer}' or '{PostgreSql}'.");
    }

    private static string GetRequiredConnectionString(IConfiguration configuration, string provider)
    {
        var connectionString = configuration.GetConnectionString(provider);

        // Keep legacy SQL Server installations that only define
        // DefaultConnection working. Never pass a SQL Server connection string
        // to another provider when its named connection string is missing.
        if (string.IsNullOrWhiteSpace(connectionString)
            && provider.Equals(SqlServer, StringComparison.OrdinalIgnoreCase))
        {
            connectionString = configuration.GetConnectionString("DefaultConnection");
        }

        return !string.IsNullOrWhiteSpace(connectionString)
            ? connectionString
            : throw new InvalidOperationException(
                $"Connection string '{provider}' was not found or is empty.");
    }
}
