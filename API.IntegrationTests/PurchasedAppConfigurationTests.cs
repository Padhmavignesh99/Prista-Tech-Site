using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using API.Data;
using API.Models;
using API.Presentation.Mcp;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Theory]
    [InlineData("disabled", "connector_disabled")]
    [InlineData("adapter", "adapter_not_registered")]
    [InlineData("duplicate", "configuration_error")]
    [InlineData("origin", "configuration_error")]
    [InlineData("secret", "configuration_error")]
    [InlineData("offline", "app_unavailable")]
    public async Task App_configuration_gaps_are_isolated_and_never_advertise_executable_actions(string failure, string expected)
    {
        var handler = new FakeMaintenanceHandler { HealthStatus = failure == "offline" ? HttpStatusCode.ServiceUnavailable : HttpStatusCode.OK };
        await using var host = await Host.Start(purchasedHandler: handler, configure: builder =>
        {
            var settings = new Dictionary<string, string?>();
            switch (failure)
            {
                case "disabled": settings["PurchasedApps:Connectors:0:Enabled"] = "false"; break;
                case "adapter": settings["PurchasedApps:Connectors:0:Adapter"] = "missing-app-adapter"; break;
                case "duplicate": settings["PurchasedApps:Connectors:1:SoftwareAppId"] = "5"; break;
                case "origin": settings["PurchasedApps:Connectors:0:ApiOrigin"] = "http://remote.example"; break;
                case "secret": settings["PurchasedAppSecrets:Maintenance"] = ""; break;
            }
            builder.Configuration.AddInMemoryCollection(settings);
        });
        await LicenseMaintenance(host);
        await LicenseSheets(host);
        var result = await host.Tool("list_purchased_apps", new { });
        var apps = result["apps"]!.AsArray();
        var maintenance = apps.Single(x => x!["softwareAppId"]!.GetValue<int>() == 5)!;
        Assert.Equal(expected, maintenance["availability"]!.GetValue<string>());
        Assert.NotEmpty(maintenance["integrationMessage"]!.GetValue<string>());
        Assert.Empty(maintenance["actions"]!.AsArray());
        Assert.Null(maintenance["connectUrl"]);
        Assert.Equal("available", apps.Single(x => x!["softwareAppId"]!.GetValue<int>() == 6)!["availability"]!.GetValue<string>());
        Assert.Equal("connector_not_configured", apps.Single(x => x!["softwareAppId"]!.GetValue<int>() == 7)!["availability"]!.GetValue<string>());
        Assert.Equal(0, handler.EnsureCalls);
        Assert.DoesNotContain("Test-Connector-Credential", result.ToJsonString());
    }

    [Fact]
    public async Task Registered_adapter_supplies_a_new_business_action_without_changes_to_the_router()
    {
        var adapter = new TestBusinessAdapter();
        await using var host = await Host.Start(configure: builder =>
        {
            builder.Services.AddScoped<IPurchasedAppActions>(_ => adapter);
            builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> { ["PurchasedApps:Connectors:0:Adapter"] = adapter.Adapter });
        });
        // An installed adapter never grants a license by itself.
        Assert.True(await host.ToolFailed("inspect_app_action", new { softwareAppId = 5, actionName = "read_records" }));
        await LicenseMaintenance(host);
        var apps = await host.Tool("list_purchased_apps", new { });
        Assert.Contains("read_records", apps.ToJsonString());
        var inspected = await host.Tool("inspect_app_action", new { softwareAppId = 5, actionName = "read_records" });
        Assert.Equal("object", inspected["inputSchema"]!["type"]!.GetValue<string>());
        var result = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "read_records", executionId = Guid.NewGuid(), input = new { } });
        Assert.Equal("completed", result["status"]!.GetValue<string>());
        Assert.Equal(1, adapter.Calls);
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "unadvertised", executionId = Guid.NewGuid(), input = new { } }));
        Assert.Equal(1, adapter.Calls);
    }

    [Fact]
    public async Task Legacy_account_execution_hash_is_replayed_without_dispatching_again()
    {
        var handler = new FakeMaintenanceHandler();
        await using var host = await Host.Start(purchasedHandler: handler);
        await LicenseMaintenance(host);
        var id = Guid.NewGuid();
        var args = new { softwareAppId = 5, actionName = "ensure_account", executionId = id, input = new { } };
        var first = await host.Tool("execute_app_action", args);
        await using (var scope = host.App.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var row = await db.ApplicationActionExecutions.SingleAsync();
            Assert.Equal(Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(row.ActionName + "\n{}"))), row.InputHash);
            row.InputHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(row.ActionName)));
            await db.SaveChangesAsync();
        }
        Assert.Equal(first.ToJsonString(), (await host.Tool("execute_app_action", args)).ToJsonString());
        Assert.Equal(1, handler.EnsureCalls);
    }

    [Fact]
    public async Task Invalid_connection_origin_is_rejected_before_a_direct_task_can_write()
    {
        var handler = new FakeMaintenanceHandler();
        await using var host = await Host.Start(purchasedHandler: handler, configure: builder =>
            builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> { ["PurchasedApps:FrontendOrigin"] = "http://remote.example" }));
        await LicenseMaintenance(host);
        var result = await host.Tool("list_purchased_apps", new { });
        Assert.Equal("configuration_error", result["apps"]![0]!["availability"]!.GetValue<string>());
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "ensure_account", executionId = Guid.NewGuid(), input = new { } }));
        Assert.Equal(0, handler.EnsureCalls);
    }

    [Theory]
    [InlineData("http://remote.example", 55, 262144)]
    [InlineData("https://api.example/path", 55, 262144)]
    [InlineData("https://api.example", 0, 262144)]
    [InlineData("https://api.example", 55, 0)]
    public void Enabled_MCP_rejects_invalid_origin_timeout_and_result_limits(string origin, int timeout, int maxBytes)
    {
        var options = new PristaMcpOptions { InternalApiBaseUrl = origin, TimeoutSeconds = timeout, MaxResultBytes = maxBytes };
        var validator = new PristaMcpOptionsValidator();
        Assert.True(validator.Validate(null, options).Failed);
        options.Enabled = false;
        Assert.True(validator.Validate(null, options).Succeeded);
        Assert.True(validator.Validate(null, new PristaMcpOptions()).Succeeded);
    }

    private sealed class TestBusinessAdapter : IPurchasedAppActions
    {
        public string Adapter => "test-business";
        public IReadOnlyList<string> Actions => new[] { "read_records" };
        public int Calls;
        public bool OwnsExecution(string actionName) => actionName.StartsWith("test-business:", StringComparison.Ordinal);
        public Task<AppIntegrationDiagnostic> Check(int appId, CancellationToken ct) => Task.FromResult(new AppIntegrationDiagnostic("available", "Test API is available."));
        public string? ConnectUrl(int appId, int? groupId, Guid? connectionId) => null;
        public Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct) => Task.FromResult<object>(new { inputSchema = new { type = "object" } });
        public Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct)
        {
            Calls++;
            return Task.FromResult(new PurchasedAppResult(executionId, appId, groupId, action, "completed", "confirmed", "Records read."));
        }
        public Task<PurchasedAppResult> GetExecution(Guid executionId, CancellationToken ct) => throw new NotSupportedException();
        public Task<object> ReadConnection(SoftwareAppConnection connection, CancellationToken ct) => throw new NotSupportedException();
    }
}
