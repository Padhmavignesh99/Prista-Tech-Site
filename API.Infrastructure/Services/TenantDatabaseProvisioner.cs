using API.Data;
using API.Security;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace API.Services;

public class TenantDatabaseProvisioner(AppDbContext dbContext, ILogger<TenantDatabaseProvisioner> logger) : ITenantDatabaseProvisioner
{
    public async Task ProvisionTenantDatabaseAsync(int tenantId, long tenantUserId, CancellationToken cancellationToken = default)
    {
        var tenant = await dbContext.Tenants
            .FirstOrDefaultAsync(t => t.TenantId == tenantId, cancellationToken);

        var tenantUser = await dbContext.TenantUsers
            .AsNoTracking()
            .Where(tu => tu.TenantId == tenantId && tu.UserId == tenantUserId)
            .Select(tu => new
            {
                tu.UserId,
                tu.FirstName,
                tu.UserName
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (tenant is null)
        {
            throw new InvalidOperationException($"Tenant '{tenantId}' was not found.");
        }

        if (tenantUser is null)
        {
            throw new InvalidOperationException($"Tenant user '{tenantUserId}' was not found for tenant '{tenantId}'.");
        }

        var baseConnectionString = dbContext.Database.GetConnectionString()
            ?? throw new InvalidOperationException("Primary database connection string is not configured.");

        var appBuilder = new SqlConnectionStringBuilder(baseConnectionString);
        var appServer = appBuilder.DataSource;
        var appDbUser = appBuilder.UserID;
        var appDbPassword = appBuilder.Password;
        var appDatabaseName = appBuilder.InitialCatalog;

        if (string.IsNullOrWhiteSpace(appServer))
        {
            throw new InvalidOperationException("Primary database connection string must include a Server/Data Source.");
        }

        if (string.IsNullOrWhiteSpace(appDatabaseName))
        {
            appDatabaseName = dbContext.Database.GetDbConnection().Database;
        }

        var masterConnectionString = BuildConnectionString(baseConnectionString, appServer, "master", appDbUser, appDbPassword);
        var appConnectionString = BuildConnectionString(baseConnectionString, appServer, appDatabaseName, appDbUser, appDbPassword);

        var tenantUserDatabaseName = await EnsureAndResolveTenantUserDatabaseNameAsync(
            appConnectionString,
            tenantId,
            tenantUser.UserId,
            tenantUser.FirstName,
            tenantUser.UserName,
            cancellationToken);

        var tenantConnectionString = BuildConnectionString(baseConnectionString, appServer, tenantUserDatabaseName, appDbUser, appDbPassword);

        await EnsureDatabaseExistsAsync(masterConnectionString, tenantUserDatabaseName, cancellationToken);
        await EnsureTenantSchemaAsync(tenantConnectionString, cancellationToken);

        tenant.Dbserver = appServer;
        tenant.Dbusername = appDbUser;
        tenant.Dbpassword = PasswordSecurity.Hash(appDbPassword);
        tenant.Dbname = tenantUserDatabaseName;

        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private static async Task<string> EnsureAndResolveTenantUserDatabaseNameAsync(
        string appConnectionString,
        int tenantId,
        long tenantUserId,
        string? firstName,
        string? userName,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(appConnectionString);
        await connection.OpenAsync(cancellationToken);

        await using (var ensureCommand = connection.CreateCommand())
        {
            ensureCommand.CommandText = """
                IF OBJECT_ID(N'dbo.TenantUserDatabases', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.TenantUserDatabases
                    (
                        TenantUserDatabaseId bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_TenantUserDatabases PRIMARY KEY,
                        TenantId int NOT NULL,
                        TenantUserId bigint NOT NULL,
                        DatabaseName nvarchar(128) NOT NULL,
                        CreatedAtUtc datetime2 NOT NULL CONSTRAINT DF_TenantUserDatabases_CreatedAtUtc DEFAULT(SYSUTCDATETIME())
                    );

                    CREATE UNIQUE INDEX IX_TenantUserDatabases_Tenant_TenantUser
                        ON dbo.TenantUserDatabases(TenantId, TenantUserId);

                    CREATE UNIQUE INDEX IX_TenantUserDatabases_DatabaseName
                        ON dbo.TenantUserDatabases(DatabaseName);
                END
                """;

            await ensureCommand.ExecuteNonQueryAsync(cancellationToken);
        }

        await using (var existingCommand = connection.CreateCommand())
        {
            existingCommand.CommandText = """
                SELECT TOP 1 DatabaseName
                FROM dbo.TenantUserDatabases
                WHERE TenantId = @tenantId AND TenantUserId = @tenantUserId
                """;
            existingCommand.Parameters.AddWithValue("@tenantId", tenantId);
            existingCommand.Parameters.AddWithValue("@tenantUserId", tenantUserId);

            var existing = await existingCommand.ExecuteScalarAsync(cancellationToken);
            if (existing is string existingName && !string.IsNullOrWhiteSpace(existingName))
            {
                return existingName;
            }
        }

        var prefix = BuildDatabasePrefix(firstName, userName);

        await using var tx = await connection.BeginTransactionAsync(cancellationToken);
        try
        {
            var next = 1;
            await using (var nextCommand = connection.CreateCommand())
            {
                nextCommand.Transaction = (SqlTransaction)tx;
                nextCommand.CommandText = """
                    SELECT ISNULL(MAX(TRY_CAST(RIGHT(DatabaseName, 2) AS int)), 0)
                    FROM dbo.TenantUserDatabases
                    WHERE DatabaseName LIKE @prefixPattern
                    """;
                nextCommand.Parameters.AddWithValue("@prefixPattern", $"{prefix}_db%");

                var maxObj = await nextCommand.ExecuteScalarAsync(cancellationToken);
                if (maxObj is int maxInt)
                {
                    next = maxInt + 1;
                }
                else if (maxObj is long maxLong)
                {
                    next = (int)maxLong + 1;
                }
            }

            if (next < 1)
            {
                next = 1;
            }

            var candidate = $"{prefix}_db{next:00}";
            if (candidate.Length > 128)
            {
                candidate = candidate[..128];
            }

            await using (var insertCommand = connection.CreateCommand())
            {
                insertCommand.Transaction = (SqlTransaction)tx;
                insertCommand.CommandText = """
                    INSERT INTO dbo.TenantUserDatabases (TenantId, TenantUserId, DatabaseName)
                    VALUES (@tenantId, @tenantUserId, @databaseName)
                    """;
                insertCommand.Parameters.AddWithValue("@tenantId", tenantId);
                insertCommand.Parameters.AddWithValue("@tenantUserId", tenantUserId);
                insertCommand.Parameters.AddWithValue("@databaseName", candidate);
                await insertCommand.ExecuteNonQueryAsync(cancellationToken);
            }

            await tx.CommitAsync(cancellationToken);
            return candidate;
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }
    }

    private static string BuildDatabasePrefix(string? firstName, string? userName)
    {
        var source = !string.IsNullOrWhiteSpace(firstName) ? firstName : userName;
        if (string.IsNullOrWhiteSpace(source))
        {
            source = "user";
        }

        var chars = source
            .Trim()
            .ToLowerInvariant()
            .Where(ch => char.IsLetterOrDigit(ch) || ch == '_')
            .ToArray();

        var normalized = new string(chars);
        if (string.IsNullOrWhiteSpace(normalized))
        {
            normalized = "user";
        }

        if (normalized.Length > 110)
        {
            normalized = normalized[..110];
        }

        return normalized;
    }

    private static string BuildConnectionString(
        string baseConnectionString,
        string server,
        string database,
        string? userName,
        string? password)
    {
        var builder = new SqlConnectionStringBuilder(baseConnectionString)
        {
            DataSource = server.Trim(),
            InitialCatalog = database.Trim()
        };

        if (!string.IsNullOrWhiteSpace(userName))
        {
            builder.UserID = userName.Trim();
            builder.Password = password ?? string.Empty;
            builder.IntegratedSecurity = false;
        }

        if (!builder.ContainsKey("Encrypt"))
        {
            builder.Encrypt = false;
        }

        if (!builder.ContainsKey("TrustServerCertificate"))
        {
            builder.TrustServerCertificate = true;
        }

        return builder.ConnectionString;
    }

    private static async Task EnsureDatabaseExistsAsync(string masterConnectionString, string databaseName, CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(masterConnectionString);
        await connection.OpenAsync(cancellationToken);

        await using var command = connection.CreateCommand();
        command.CommandText = """
            DECLARE @sql nvarchar(max) = N'CREATE DATABASE ' + QUOTENAME(@dbName);
            EXEC (@sql);
            """;
        command.Parameters.AddWithValue("@dbName", databaseName);

        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private async Task EnsureTenantSchemaAsync(string tenantConnectionString, CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(tenantConnectionString);
        await connection.OpenAsync(cancellationToken);

        await using var command = connection.CreateCommand();
        command.CommandTimeout = 120;
        command.CommandText = """
            CREATE TABLE dbo.Locations
            (
                LocationId int IDENTITY(1,1) NOT NULL CONSTRAINT PK_Locations PRIMARY KEY,
                Code nvarchar(40) NULL,
                Name nvarchar(200) NOT NULL,
                IsActive bit NOT NULL CONSTRAINT DF_Locations_IsActive DEFAULT(1),
                CreatedAtUtc datetime2 NOT NULL CONSTRAINT DF_Locations_CreatedAtUtc DEFAULT(SYSUTCDATETIME())
            );

            CREATE TABLE dbo.Departments
            (
                DepartmentId int IDENTITY(1,1) NOT NULL CONSTRAINT PK_Departments PRIMARY KEY,
                Code nvarchar(40) NULL,
                Name nvarchar(200) NOT NULL,
                LocationId int NULL,
                IsActive bit NOT NULL CONSTRAINT DF_Departments_IsActive DEFAULT(1),
                CreatedAtUtc datetime2 NOT NULL CONSTRAINT DF_Departments_CreatedAtUtc DEFAULT(SYSUTCDATETIME())
            );

            CREATE TABLE dbo.Designations
            (
                DesignationId int IDENTITY(1,1) NOT NULL CONSTRAINT PK_Designations PRIMARY KEY,
                Code nvarchar(40) NULL,
                Name nvarchar(200) NOT NULL,
                IsActive bit NOT NULL CONSTRAINT DF_Designations_IsActive DEFAULT(1),
                CreatedAtUtc datetime2 NOT NULL CONSTRAINT DF_Designations_CreatedAtUtc DEFAULT(SYSUTCDATETIME())
            );

            CREATE TABLE dbo.[Users]
            (
                UserId int IDENTITY(1,1) NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
                UserName nvarchar(120) NOT NULL,
                Email nvarchar(200) NULL,
                PasswordHash nvarchar(500) NULL,
                FullName nvarchar(180) NULL,
                IsActive bit NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT(1),
                CreatedAtUtc datetime2 NOT NULL CONSTRAINT DF_Users_CreatedAtUtc DEFAULT(SYSUTCDATETIME())
            );

            CREATE TABLE dbo.Employees
            (
                EmployeeId int IDENTITY(1,1) NOT NULL CONSTRAINT PK_Employees PRIMARY KEY,
                EmployeeCode nvarchar(50) NULL,
                FirstName nvarchar(120) NOT NULL,
                LastName nvarchar(120) NULL,
                Email nvarchar(200) NULL,
                Phone nvarchar(30) NULL,
                DepartmentId int NULL,
                DesignationId int NULL,
                LocationId int NULL,
                UserId int NULL,
                DateOfJoining date NULL,
                IsActive bit NOT NULL CONSTRAINT DF_Employees_IsActive DEFAULT(1),
                CreatedAtUtc datetime2 NOT NULL CONSTRAINT DF_Employees_CreatedAtUtc DEFAULT(SYSUTCDATETIME())
            );

            ALTER TABLE dbo.Departments
                ADD CONSTRAINT FK_Departments_Locations_LocationId
                FOREIGN KEY (LocationId) REFERENCES dbo.Locations(LocationId);

            ALTER TABLE dbo.Employees
                ADD CONSTRAINT FK_Employees_Departments_DepartmentId
                FOREIGN KEY (DepartmentId) REFERENCES dbo.Departments(DepartmentId);

            ALTER TABLE dbo.Employees
                ADD CONSTRAINT FK_Employees_Designations_DesignationId
                FOREIGN KEY (DesignationId) REFERENCES dbo.Designations(DesignationId);

            ALTER TABLE dbo.Employees
                ADD CONSTRAINT FK_Employees_Locations_LocationId
                FOREIGN KEY (LocationId) REFERENCES dbo.Locations(LocationId);

            ALTER TABLE dbo.Employees
                ADD CONSTRAINT FK_Employees_Users_UserId
                FOREIGN KEY (UserId) REFERENCES dbo.[Users](UserId);

            CREATE UNIQUE INDEX IX_Departments_Name ON dbo.Departments(Name);

            CREATE UNIQUE INDEX IX_Designations_Name ON dbo.Designations(Name);

            CREATE UNIQUE INDEX IX_Locations_Name ON dbo.Locations(Name);

            CREATE UNIQUE INDEX IX_Users_UserName ON dbo.[Users](UserName);

            CREATE UNIQUE INDEX IX_Users_Email ON dbo.[Users](Email) WHERE Email IS NOT NULL;

            CREATE UNIQUE INDEX IX_Employees_EmployeeCode ON dbo.Employees(EmployeeCode) WHERE EmployeeCode IS NOT NULL;
            """;

        await command.ExecuteNonQueryAsync(cancellationToken);
        logger.LogInformation("Tenant user database and schema ensured.");
    }
}
