using System.Diagnostics;
using System.Net;
using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using API.Presentation.Mcp;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Npgsql;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [LiveMaintenanceFact]
    public async Task Real_Maintenance_departments_recheck_entitlements_and_persist_only_verified_operations()
    {
        await using var central = await Host.Start(configure: builder => builder.Configuration.AddInMemoryCollection(
            new Dictionary<string, string?> {
                ["PurchasedApps:Connectors:0:SsoEnabled"] = "true",
                ["PurchasedAppSecrets:Maintenance"] = Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(48))
            }));
        await using var destination = await RealMaintenanceDestination.Start(central);
        var client = await central.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client",
            executionId = Guid.NewGuid(), input = ClientInput() });
        Assert.Equal("completed", client["status"]!.GetValue<string>());
        var clientId = client["result"]!["clientId"]!.GetValue<string>();
        var input = DepartmentInput();
        input["clientId"] = clientId;
        var executionId = Guid.NewGuid();
        var create = new { softwareAppId = 5, actionName = "create_department", executionId, input };
        var created = await central.Tool("execute_app_action", create);
        Assert.Equal("completed", created["status"]!.GetValue<string>());
        Assert.True(created["result"]!["verified"]!.GetValue<bool>());
        var id = created["result"]!["departmentId"]!.GetValue<string>();
        Assert.Equal(created.ToJsonString(), (await central.Tool("execute_app_action", create)).ToJsonString());

        var list = await central.Tool("execute_app_action", new { softwareAppId = 5, actionName = "list_departments",
            executionId = Guid.NewGuid(), input = new { clientId, search = "Test Department", page = 1, pageSize = 20 } });
        Assert.Single(list["result"]!["data"]!.AsArray());
        var change = input.DeepClone().AsObject();
        change["id"] = id;
        change["name"] = "Revised Department";
        change["isActive"] = false;
        var update = await central.Tool("execute_app_action", new { softwareAppId = 5, actionName = "update_department",
            executionId = Guid.NewGuid(), input = change });
        Assert.True(update["result"]!["verified"]!.GetValue<bool>());
        var read = await central.Tool("execute_app_action", new { softwareAppId = 5, actionName = "get_department",
            executionId = Guid.NewGuid(), input = new { id } });
        Assert.Equal("Revised Department", read["result"]!["name"]!.GetValue<string>());
        var deletion = new { softwareAppId = 5, actionName = "delete_department", executionId = Guid.NewGuid(), input = new { id } };

        await using var scope = central.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var license = await db.Subscriptions.SingleAsync(s => s.SubscriptionId == 51);
        license.IsActive = false;
        await db.SaveChangesAsync();
        Assert.True(await central.ToolFailed("get_app_execution", new { executionId }));
        Assert.True(await central.ToolFailed("execute_app_action", deletion));
        await using var verify = new NpgsqlConnection(destination.ConnectionString);
        await verify.OpenAsync();
        await using var state = new NpgsqlCommand("""
            SELECT "Id", "Name", "IsActive", "IsDeleted" FROM "Departments" WHERE "ClientId" = @client
            """, verify);
        state.Parameters.AddWithValue("client", Guid.Parse(clientId));
        async Task VerifyDepartment(bool deleted)
        {
            await using var reader = await state.ExecuteReaderAsync();
            Assert.True(await reader.ReadAsync());
            Assert.Equal(Guid.Parse(id), reader.GetGuid(0));
            Assert.Equal("Revised Department", reader.GetString(1));
            Assert.False(reader.GetBoolean(2));
            Assert.Equal(deleted, reader.GetBoolean(3));
            Assert.False(await reader.ReadAsync());
        }
        await VerifyDepartment(false);
        license.IsActive = true;
        await db.SaveChangesAsync();
        var removed = await central.Tool("execute_app_action", new { softwareAppId = 5, actionName = "delete_department",
            executionId = Guid.NewGuid(), input = new { id } });
        Assert.True(removed["result"]!["deleted"]!.GetValue<bool>());
        await VerifyDepartment(true);
    }

    private static NpgsqlConnectionStringBuilder LocalMaintenanceSettings()
    {
        var settings = new NpgsqlConnectionStringBuilder(Environment.GetEnvironmentVariable("PRISTA_MAINTENANCE_TEST_CONNECTION"));
        if (!string.Equals(settings.Host, "localhost", StringComparison.OrdinalIgnoreCase) &&
            !(IPAddress.TryParse(settings.Host, out var address) && IPAddress.IsLoopback(address)))
            throw new InvalidOperationException("Maintenance acceptance requires a local, disposable PostgreSQL server.");
        settings.Pooling = false;
        settings.IncludeErrorDetail = false;
        settings.LogParameters = false;
        return settings;
    }

    private static void IsolateDestinationProcess(ProcessStartInfo start)
    {
        // The purchased app never needs the central API's secrets or a provider profile.
        string[] allowed = ["PATH", "SystemRoot", "ComSpec", "PATHEXT", "ProgramFiles", "ProgramFiles(x86)",
            "TEMP", "TMP", "TMPDIR", "HOME", "USERPROFILE", "LOCALAPPDATA", "APPDATA", "LANG", "DOTNET_ROOT",
            "DOTNET_CLI_HOME", "DOTNET_PROCESSOR_COUNT", "DOTNET_CLI_TELEMETRY_OPTOUT", "NUGET_PACKAGES"];
        foreach (var key in start.Environment.Keys.ToArray())
            if (!allowed.Contains(key, StringComparer.OrdinalIgnoreCase)) start.Environment.Remove(key);
    }

    private static async Task<ProcessStartInfo> MaintenanceLaunch(string project, Uri origin)
    {
        var artifacts = Path.Combine(HarnessTests.RepoRoot, ".codex-build", "maintenance-live-destination");
        var start = new ProcessStartInfo("dotnet") { WorkingDirectory = Path.GetDirectoryName(project)!,
            UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
        IsolateDestinationProcess(start);
        // Build the multi-target SDK integrations with the central SDK. Select the app runtime only after building.
        foreach (var arg in new[] { "build", project, "-c", "Debug", "--artifacts-path", artifacts }) start.ArgumentList.Add(arg);
        using (var build = Process.Start(start)!)
        {
            var stdout = build.StandardOutput.ReadToEndAsync();
            var stderr = build.StandardError.ReadToEndAsync();
            using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(3));
            try { await build.WaitForExitAsync(timeout.Token); }
            catch (OperationCanceledException) { if (!build.HasExited) build.Kill(entireProcessTree: true); throw; }
            await Task.WhenAll(stdout, stderr);
            Assert.True(build.ExitCode == 0, "The Maintenance project failed to build with the central SDK.");
        }
        start.ArgumentList.Clear();
        var name = Path.GetFileNameWithoutExtension(project);
        var assembly = Path.Combine(artifacts, "bin", name, "debug", name + ".dll");
        Assert.True(File.Exists(assembly), "Missing Maintenance assembly.");
        foreach (var arg in new[] { assembly, "--urls", origin.ToString() }) start.ArgumentList.Add(arg);
        // The destination can target an older supported runtime outside the central SDK installation.
        var runtime = Environment.GetEnvironmentVariable("PRISTA_MAINTENANCE_DOTNET_ROOT");
        if (!string.IsNullOrWhiteSpace(runtime))
        {
            if (!Path.IsPathFullyQualified(runtime)) throw new InvalidOperationException("An absolute .NET root is required.");
            start.FileName = Path.Combine(runtime, OperatingSystem.IsWindows() ? "dotnet.exe" : "dotnet");
            start.Environment["DOTNET_ROOT"] = runtime;
        }
        return start;
    }

    // Runs the actual purchased app on a newly created database; no provider responses are substituted.
    private sealed class RealMaintenanceDestination : IAsyncDisposable
    {
        private readonly string database = "prista_mcp_test_" + Guid.NewGuid().ToString("N");
        private NpgsqlConnection? admin;
        private Process? process;
        private Task<string>? output, errors;
        public string ConnectionString { get; private set; } = "";

        public static async Task<RealMaintenanceDestination> Start(Host central)
        {
            var destination = new RealMaintenanceDestination();
            try { await destination.StartCore(central); return destination; }
            catch { await destination.DisposeAsync(); throw; }
        }

        private async Task StartCore(Host central)
        {
            var project = Path.GetFullPath(Environment.GetEnvironmentVariable("PRISTA_MAINTENANCE_PROJECT")
                ?? throw new InvalidOperationException("Set PRISTA_MAINTENANCE_PROJECT for the real multi-app test."));
            var settings = LocalMaintenanceSettings();
            settings.Database = "postgres";
            admin = new NpgsqlConnection(settings.ConnectionString);
            await admin.OpenAsync();
            await using (var create = new NpgsqlCommand($"CREATE DATABASE \"{database}\"", admin)) await create.ExecuteNonQueryAsync();
            settings.Database = database;
            ConnectionString = settings.ConnectionString;
            var origin = new Uri("http://127.0.0.1:" + FreeWorkflowPort());
            var connectors = central.App.Services.GetRequiredService<IOptions<PurchasedAppOptions>>().Value.Connectors;
            var connector = Assert.Single(connectors, c => c.SoftwareAppId == 5);
            connector.ApiOrigin = connector.FrontendOrigin = origin.ToString();
            await LicenseMaintenance(central);
            var start = await MaintenanceLaunch(project, origin);
            start.Environment["ASPNETCORE_ENVIRONMENT"] = "Development";
            start.Environment["ConnectionStrings__PostgreSql"] = ConnectionString;
            start.Environment["PristaIntegration__Enabled"] = "true";
            start.Environment["PristaIntegration__ApiOrigin"] = central.Client.BaseAddress!.ToString();
            start.Environment["PristaIntegration__SoftwareAppId"] = "5";
            start.Environment["PristaIntegration__Issuer"] = "PristaTech";
            start.Environment["PristaIntegration__ConnectorSecret"] = central.App.Configuration[connector.SecretReference];
            process = Process.Start(start)!;
            output = process.StandardOutput.ReadToEndAsync(); errors = process.StandardError.ReadToEndAsync();
            using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(180));
            using var client = new HttpClient(new HttpClientHandler { UseProxy = false }) { Timeout = TimeSpan.FromSeconds(2) };
            while (true)
            {
                Assert.False(process.HasExited, "The actual Maintenance API exited before becoming ready.");
                try { using var response = await client.GetAsync(new Uri(origin, "health"), deadline.Token); if (response.StatusCode == HttpStatusCode.OK) break; }
                catch (Exception e) when (e is HttpRequestException or TaskCanceledException && !deadline.IsCancellationRequested) { }
                await Task.Delay(250, deadline.Token);
            }
        }

        public async ValueTask DisposeAsync()
        {
            if (process is not null)
            {
                if (!process.HasExited) process.Kill(entireProcessTree: true);
                await process.WaitForExitAsync(); process.Dispose();
            }
            if (output is not null) _ = await output;
            if (errors is not null) _ = await errors;
            if (admin is { State: System.Data.ConnectionState.Open })
            {
                NpgsqlConnection.ClearAllPools();
                await using var drop = new NpgsqlCommand($"DROP DATABASE IF EXISTS \"{database}\" WITH (FORCE)", admin);
                await drop.ExecuteNonQueryAsync();
            }
            if (admin is not null) await admin.DisposeAsync();
        }
    }
}
