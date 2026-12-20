using System.Text.Json.Nodes;
using API.Data;
using API.Presentation.Mcp;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Fact]
    public async Task Reported_Maintenance_payloads_return_field_errors_and_missing_receipts_without_dispatch()
    {
        var destination = new ClientAppHandler();
        await using var host = await ClientHost(destination);
        foreach (var index in new[] { 1, 2, 3 })
        {
            var executionId = Guid.NewGuid();
            var rejected = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId,
                input = new { name = $"Client {index}", address = "123 Main St, City, Country", email = $"client{index}@example.com", phone = "123-456-7890", agentId = index } }, expectError: true);
            Assert.Equal("failed", rejected["status"]!.GetValue<string>());
            Assert.Equal("invalid_input", rejected["reasonCode"]!.GetValue<string>());
            Assert.Contains("contactPerson", rejected["result"]!["errors"]!.ToJsonString());
            Assert.Contains("agentId", rejected["result"]!["errors"]!.ToJsonString());
            Assert.False(rejected["result"]!["executionRecorded"]!.GetValue<bool>());
            Assert.False(rejected["result"]!["writeDispatched"]!.GetValue<bool>());
            var recovery = await host.Tool("get_app_execution", new { executionId }, expectError: true);
            Assert.Equal("execution_not_found", recovery["reasonCode"]!.GetValue<string>());
            Assert.Contains("do not assume", recovery["message"]!.GetValue<string>());
        }
        foreach (var index in new[] { 1, 2 })
        {
            var rejected = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_department", executionId = Guid.NewGuid(),
                input = new { departmentName = $"Department {index}", managerId = index } }, expectError: true);
            Assert.Equal("invalid_input", rejected["reasonCode"]!.GetValue<string>());
            foreach (var field in new[] { "clientId", "name", "description", "departmentName", "managerId" })
                Assert.Contains(field, rejected["result"]!["errors"]!.ToJsonString());
        }
        Assert.Equal(0, destination.SignIns);
        Assert.Equal(0, destination.Writes);
        await using var scope = host.App.Services.CreateAsyncScope();
        Assert.Empty(await scope.ServiceProvider.GetRequiredService<AppDbContext>().ApplicationActionExecutions.ToListAsync());
        // The same MCP endpoint continues serving requests after all validation rejections.
        var schema = await host.Tool("inspect_app_action", new { softwareAppId = 5, actionName = "create_client" });
        Assert.Contains("contactPerson", schema["inputSchema"]!["required"]!.ToJsonString());
    }

    [Fact]
    public async Task Maintenance_malformed_inputs_and_empty_UUID_return_errors_before_SSO_or_reservation()
    {
        var destination = new ClientAppHandler();
        await using var host = await ClientHost(destination);
        foreach (var input in new JsonNode?[] { null, JsonValue.Create("text"), JsonValue.Create(1), new JsonArray(), new JsonObject(),
            new JsonObject { ["name"] = new string('x', 8200) } })
        {
            var result = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = Guid.NewGuid(), input }, expectError: true);
            Assert.Equal("invalid_input", result["reasonCode"]!.GetValue<string>());
        }
        var emptyId = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = Guid.Empty, input = ClientInput() }, expectError: true);
        Assert.Equal("invalid_input", emptyId["reasonCode"]!.GetValue<string>());
        var blank = ClientInput(); blank["contactPerson"] = "   ";
        var whitespace = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = Guid.NewGuid(), input = blank }, expectError: true);
        Assert.Contains("contactPerson", whitespace["result"]!["errors"]!.ToJsonString());
        await using var scope = host.App.Services.CreateAsyncScope();
        Assert.Equal(0, destination.SignIns);
        Assert.Equal(0, destination.Writes);
        Assert.Empty(await scope.ServiceProvider.GetRequiredService<AppDbContext>().ApplicationActionExecutions.ToListAsync());
    }

    [Fact]
    public async Task Corrected_Maintenance_input_executes_and_recovers_after_validation_rejection()
    {
        var destination = new ClientAppHandler();
        await using var host = await ClientHost(destination);
        var executionId = Guid.NewGuid();
        var input = ClientInput(); input.Remove("contactPerson");
        var rejected = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId, input }, expectError: true);
        Assert.Equal("invalid_input", rejected["reasonCode"]!.GetValue<string>());
        var valid = new { softwareAppId = 5, actionName = "create_client", executionId, input = ClientInput() };
        var created = await host.Tool("execute_app_action", valid);
        Assert.Equal("completed", created["status"]!.GetValue<string>());
        Assert.True(created["result"]!["verified"]!.GetValue<bool>());
        Assert.Equal(created.ToJsonString(), (await host.Tool("get_app_execution", new { executionId })).ToJsonString());
        Assert.Equal(created.ToJsonString(), (await host.Tool("execute_app_action", valid)).ToJsonString());
        var foreign = await host.Tool("get_app_execution", new { executionId }, token: host.AdminToken, expectError: true);
        Assert.Equal("execution_not_found", foreign["reasonCode"]!.GetValue<string>());
        Assert.DoesNotContain("clientId", foreign.ToJsonString());
        Assert.Equal(1, destination.Writes);
    }
}
