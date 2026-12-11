using System.Diagnostics;
using System.Net;
using Microsoft.Extensions.Configuration;
using Npgsql;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [LiveMaintenanceFact]
    public async Task Harness_executes_real_Maintenance_client_CRUD_and_verifies_persisted_changes()
    {
        // Opt-in: run the destination's real API and migrations in a disposable PostgreSQL database.
        // The official Harness agent/MCP client run normally; only the external model is deterministic.
        var project = Path.GetFullPath(Environment.GetEnvironmentVariable("PRISTA_MAINTENANCE_PROJECT")!);
        var connection = new NpgsqlConnectionStringBuilder(Environment.GetEnvironmentVariable("PRISTA_MAINTENANCE_TEST_CONNECTION"));
        var database = "prista_mcp_test_" + Guid.NewGuid().ToString("N");
        connection.Database = "postgres";
        await using var admin = new NpgsqlConnection(connection.ConnectionString);
        await admin.OpenAsync();
        await using (var create = new NpgsqlCommand($"CREATE DATABASE \"{database}\"", admin)) await create.ExecuteNonQueryAsync();
        Process? destination = null;
        Task<string>? output = null, errors = null;
        try
        {
            connection.Database = database;
            var listener = new System.Net.Sockets.TcpListener(IPAddress.Loopback, 0);
            listener.Start();
            var origin = new Uri($"http://127.0.0.1:{((IPEndPoint)listener.LocalEndpoint).Port}/");
            listener.Stop();
            await RunAssignedTask(sheets: false, maintenance: true, createHost: async () =>
            {
                var host = await Host.Start(configure: builder => builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["PurchasedApps:Connectors:0:SsoEnabled"] = "true",
                    ["PurchasedApps:Connectors:0:ApiOrigin"] = origin.ToString()
                }));
                try
                {
                    var start = new ProcessStartInfo("dotnet") { WorkingDirectory = Path.GetDirectoryName(project)!, UseShellExecute = false,
                        CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
                    foreach (var arg in new[] { "run", "--no-launch-profile", "--no-restore", "--project", project, "--urls", origin.ToString() }) start.ArgumentList.Add(arg);
                    start.Environment["ASPNETCORE_ENVIRONMENT"] = "Development";
                    start.Environment["ConnectionStrings__PostgreSql"] = connection.ConnectionString;
                    start.Environment["PristaIntegration__Enabled"] = "true";
                    start.Environment["PristaIntegration__ApiOrigin"] = host.Client.BaseAddress!.ToString();
                    start.Environment["PristaIntegration__SoftwareAppId"] = "5";
                    start.Environment["PristaIntegration__Issuer"] = "PristaTech";
                    start.Environment["PristaIntegration__ConnectorSecret"] = "Test-Connector-Credential-Only-1234567890";
                    // Keep potentially sensitive destination diagnostics out of test output.
                    destination = Process.Start(start)!;
                    output = destination.StandardOutput.ReadToEndAsync(); errors = destination.StandardError.ReadToEndAsync();
                    using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(180));
                    using var client = new HttpClient(new HttpClientHandler { UseProxy = false }) { Timeout = TimeSpan.FromSeconds(2) };
                    while (true)
                    {
                        Assert.False(destination.HasExited, "The real Maintenance API exited before becoming ready. Check its local build/configuration.");
                        try
                        {
                            using var health = await client.GetAsync(new Uri(origin, "health"), deadline.Token);
                            if (health.StatusCode == HttpStatusCode.OK) break;
                        }
                        catch (Exception e) when (e is HttpRequestException or TaskCanceledException && !deadline.IsCancellationRequested) { }
                        await Task.Delay(250, deadline.Token);
                    }
                    return host;
                }
                catch { await host.DisposeAsync(); throw; }
            });
            // Independent database assertion against the actual destination, after the Harness conversation.
            await using var verify = new NpgsqlConnection(connection.ConnectionString);
            await verify.OpenAsync();
            await using var persisted = new NpgsqlCommand("SELECT COUNT(*) FROM \"Clients\" WHERE \"Name\" = 'Harness Updated Client' AND \"IsDeleted\" = TRUE AND \"IsActive\" = FALSE", verify);
            Assert.Equal(1L, (long)(await persisted.ExecuteScalarAsync())!);
        }
        finally
        {
            if (destination is not null)
            {
                if (!destination.HasExited) destination.Kill(entireProcessTree: true);
                await destination.WaitForExitAsync(); destination.Dispose();
            }
            if (output is not null) _ = await output;
            if (errors is not null) _ = await errors;
            NpgsqlConnection.ClearAllPools();
            await using var drop = new NpgsqlCommand($"DROP DATABASE \"{database}\" WITH (FORCE)", admin);
            await drop.ExecuteNonQueryAsync();
        }
    }
}

public sealed class LiveMaintenanceFactAttribute : FactAttribute
{
    public LiveMaintenanceFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("PRISTA_MAINTENANCE_TEST_CONNECTION")) ||
            !File.Exists(Environment.GetEnvironmentVariable("PRISTA_MAINTENANCE_PROJECT")) ||
            !File.Exists(Path.Combine(HarnessTests.RepoRoot, "tools/deepseek-harness/node_modules/@deepseek-ai/dsh/lib/bin.js")))
            Skip = "Set PRISTA_MAINTENANCE_PROJECT and PRISTA_MAINTENANCE_TEST_CONNECTION and install Harness to test the real destination in a disposable database.";
    }
}
