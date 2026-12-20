using System.Diagnostics;
using System.Net;
using Microsoft.Extensions.Configuration;
using Npgsql;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [LiveMaintenanceFact]
    public Task Harness_executes_real_Maintenance_client_CRUD_and_verifies_persisted_changes() => VerifyRealMaintenanceWorkflow(false);

    [LiveMaintenanceWebFact]
    public Task Chat_Brain_web_gateway_executes_real_Maintenance_read_and_displays_receipts() => VerifyRealMaintenanceWorkflow(true);

    private async Task VerifyRealMaintenanceWorkflow(bool webWorkflow)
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
            var liveProvider = Environment.GetEnvironmentVariable("PRISTA_HARNESS_MODEL_PATCH");
            async Task<Host> CreateDestinationHost()
            {
                var host = await Host.Start(configure: builder => builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["PurchasedApps:Connectors:0:SsoEnabled"] = "true",
                    ["PurchasedApps:Connectors:0:ApiOrigin"] = origin.ToString(),
                    ["DeepSeekHarness:Enabled"] = webWorkflow ? "true" : "false",
                    ["DeepSeekHarness:RuntimeScript"] = Path.Combine(HarnessTests.RepoRoot, "tools/deepseek-harness/node_modules/@deepseek-ai/dsh/lib/bin.js"),
                    ["DeepSeekHarness:GatewayUrl"] = "http://127.0.0.1:" + FreeWorkflowPort()
                }));
                try
                {
                    var start = new ProcessStartInfo("dotnet") { WorkingDirectory = Path.GetDirectoryName(project)!, UseShellExecute = false,
                        CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
                    foreach (var arg in new[] { "run", "--no-launch-profile", "--project", project,
                        "--artifacts-path", Path.Combine(HarnessTests.RepoRoot, ".codex-build", "maintenance-live-destination"), "--urls", origin.ToString() }) start.ArgumentList.Add(arg);
                    start.Environment["ASPNETCORE_ENVIRONMENT"] = "Development";
                    start.Environment["ConnectionStrings__PostgreSql"] = connection.ConnectionString;
                    start.Environment["PristaIntegration__Enabled"] = "true";
                    start.Environment["PristaIntegration__ApiOrigin"] = host.Client.BaseAddress!.ToString();
                    start.Environment["PristaIntegration__SoftwareAppId"] = "5";
                    start.Environment["PristaIntegration__Issuer"] = "PristaTech";
                    start.Environment["PristaIntegration__ConnectorSecret"] = "Test-Connector-Credential-Only-1234567890";
                    destination = Process.Start(start)!;
                    output = destination.StandardOutput.ReadToEndAsync(); errors = destination.StandardError.ReadToEndAsync();
                    using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(180));
                    using var client = new HttpClient(new HttpClientHandler { UseProxy = false }) { Timeout = TimeSpan.FromSeconds(2) };
                    while (true)
                    {
                        Assert.False(destination.HasExited, "The real Maintenance API exited before becoming ready. Check its local build/configuration.");
                        try { using var health = await client.GetAsync(new Uri(origin, "health"), deadline.Token); if (health.StatusCode == HttpStatusCode.OK) break; }
                        catch (Exception e) when (e is HttpRequestException or TaskCanceledException && !deadline.IsCancellationRequested) { }
                        await Task.Delay(250, deadline.Token);
                    }
                    return host;
                }
                catch { await host.DisposeAsync(); throw; }
            }
            if (webWorkflow)
            {
                Assert.True(File.Exists(liveProvider), "A configured live model is required for the real web workflow test.");
                await using var webHost = await CreateDestinationHost();
                await LicenseMaintenance(webHost);
                await RunWebAssignedTask(webHost, liveProvider!);
            }
            else
            await RunAssignedTask(sheets: false, maintenance: true, liveProviderPatch: liveProvider,
                assignedPrompt: liveProvider is null ? null :
                    "Use MCP to complete these five numbered operations in order in my purchased Maintenance app. " +
                    "1. Create exactly one sample client named Harness Client with contactPerson Test Contact, email client@example.test, phone 1234567890 and address Test Address. " +
                    "2. List clients matching Harness Client and display all client fields. " +
                    "3. Separately retrieve that client by its real ID using the single-client read action; the list in step 2 does not replace this requested operation. " +
                    "4. Update its name to Harness Updated Client and isActive to false, retaining all other fields from the single-client read. " +
                    "5. Delete that same test client and verify the result. " +
                    "Report each numbered operation's actual status and record ID. Complete every step using purchased-app MCP actions. If an app operation fails, stop and report its exact returned error; do not retry a dispatched write. This is a disposable test account; no additional approval is needed.",
                createHost: CreateDestinationHost);
            // Independent database assertion against the actual destination, after the Harness conversation.
            await using var verify = new NpgsqlConnection(connection.ConnectionString);
            await verify.OpenAsync();
            var expectedSql = webWorkflow
                ? "SELECT COUNT(*) FROM \"Clients\" WHERE \"Name\" = 'Web Workflow Client' AND \"Email\" = 'web-workflow@example.test' AND \"IsDeleted\" = FALSE"
                : "SELECT COUNT(*) FROM \"Clients\" WHERE \"Name\" = 'Harness Updated Client' AND \"IsDeleted\" = TRUE AND \"IsActive\" = FALSE";
            await using var persisted = new NpgsqlCommand(expectedSql, verify);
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

public class LiveMaintenanceFactAttribute : FactAttribute
{
    public LiveMaintenanceFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("PRISTA_MAINTENANCE_TEST_CONNECTION")) ||
            !File.Exists(Environment.GetEnvironmentVariable("PRISTA_MAINTENANCE_PROJECT")) ||
            !File.Exists(Path.Combine(HarnessTests.RepoRoot, "tools/deepseek-harness/node_modules/@deepseek-ai/dsh/lib/bin.js")))
            Skip = "Set PRISTA_MAINTENANCE_PROJECT and PRISTA_MAINTENANCE_TEST_CONNECTION and install Harness to test the real destination in a disposable database.";
    }
}

public sealed class LiveMaintenanceWebFactAttribute : LiveMaintenanceFactAttribute
{
    public LiveMaintenanceWebFactAttribute()
    {
        if (!File.Exists(Environment.GetEnvironmentVariable("PRISTA_HARNESS_MODEL_PATCH")))
            Skip = "Set PRISTA_HARNESS_MODEL_PATCH to a configured Harness web profile for real model execution through the Chat Brain web gateway.";
    }
}
