using System.Net;
using System.Net.Http.Headers;
using System.Text.Json.Nodes;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Fact]
    public async Task Purchased_app_search_routes_to_the_licensed_Maintenance_capabilities()
    {
        var app = new ClientAppHandler();
        await using var host = await ClientHost(app);
        var discovered = await host.Tool("discover_actions", new { module = "Maintenance" });
        Assert.Empty(discovered["actions"]!.AsArray());
        Assert.Contains("inspect_app_action", discovered["nextStep"]!.GetValue<string>());
        var maintenance = Assert.Single(discovered["purchasedApps"]!["apps"]!.AsArray());
        Assert.Equal(5, maintenance!["softwareAppId"]!.GetValue<int>());
        Assert.Contains("list_clients", maintenance["actions"]!.ToJsonString());
        Assert.False(maintenance["authorizationRequired"]!.GetValue<bool>());
        Assert.Equal("automatic_sso", maintenance["connectionMode"]!.GetValue<string>());
        Assert.Equal(0, app.Writes);
    }

    [Fact]
    public async Task Inspected_execution_UUID_is_callable_and_placeholder_errors_reach_Chat_Brain()
    {
        var app = new ClientAppHandler();
        await using var host = await ClientHost(app);
        var inspection = await host.Tool("inspect_app_action", new { softwareAppId = 5, actionName = "create_client" });
        var id = inspection["executionId"]!.GetValue<string>();
        Assert.True(Guid.TryParse(id, out var executionId) && executionId != Guid.Empty);
        var rejected = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = "uuid-1", input = ClientInput() }, expectError: true);
        Assert.Equal("invalid_input", rejected["reasonCode"]!.GetValue<string>());
        Assert.Contains("inspect_app_action", rejected["message"]!.GetValue<string>());
        var missing = await host.Tool("get_app_execution", new { executionId = "uuid-1" }, expectError: true);
        Assert.Equal("invalid_input", missing["reasonCode"]!.GetValue<string>());
        Assert.Equal(0, app.Writes);
        var status = await ReadExecutionStatus(host, host.UserToken);
        Assert.Equal(2, status["activities"]!.AsArray().Count(x => x!["status"]!.GetValue<string>() == "failed"));
        var created = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = id, input = ClientInput() });
        Assert.Equal("completed", created["status"]!.GetValue<string>());
        Assert.Equal(1, app.Writes);
    }

    [Fact]
    public async Task Chat_Brain_reports_real_MCP_validation_and_app_receipts_without_cross_account_leaks()
    {
        var app = new ClientAppHandler();
        await using var host = await ClientHost(app);
        var rejectedId = Guid.NewGuid();
        await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = rejectedId, input = new { name = "Missing required fields" } }, expectError: true);
        var createdId = Guid.NewGuid();
        var created = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = createdId, input = ClientInput() });
        var current = await ReadExecutionStatus(host, host.UserToken);
        var failed = current["activities"]!.AsArray().Single(x => x!["executionId"]!.GetValue<Guid>() == rejectedId)!;
        Assert.Equal("failed", failed["status"]!.GetValue<string>());
        Assert.Equal("invalid_input", failed["outcome"]!["reasonCode"]!.GetValue<string>());
        var saved = Assert.Single(current["receipts"]!.AsArray())!;
        Assert.Equal(createdId, saved["executionId"]!.GetValue<Guid>());
        Assert.Equal("completed", saved["status"]!.GetValue<string>());
        Assert.Equal(created["result"]!.ToJsonString(), saved["result"]!.ToJsonString());
        var foreign = await ReadExecutionStatus(host, host.AdminToken);
        Assert.Empty(foreign["activities"]!.AsArray());
        Assert.Empty(foreign["receipts"]!.AsArray());
        using var anonymous = await host.Client.GetAsync("/api/chat-brain/runtime/executions");
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        Assert.Equal(1, app.Writes);
    }

    private static async Task<JsonObject> ReadExecutionStatus(Host host, string token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/chat-brain/runtime/executions");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await host.Client.SendAsync(request);
        response.EnsureSuccessStatusCode();
        Assert.Contains("no-store", response.Headers.CacheControl!.ToString());
        return JsonNode.Parse(await response.Content.ReadAsStringAsync())!.AsObject();
    }
}
