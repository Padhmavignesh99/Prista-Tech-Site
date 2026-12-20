using System.Text.Json.Nodes;
using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Theory]
    [InlineData("create_client")]
    [InlineData("create_department")]
    public async Task Maintenance_invalid_payload_returns_field_errors_schema_and_no_execution(string action)
    {
        var app = new ClientAppHandler();
        await using var host = await ClientHost(app);
        var executionId = Guid.NewGuid();
        var input = action == "create_client"
            ? new JsonObject { ["name"] = "Client 1", ["address"] = "123 Main St", ["email"] = "client1@example.com", ["phone"] = "123-456-7890", ["agentId"] = 1 }
            : new JsonObject { ["departmentName"] = "Department 1", ["managerId"] = 1 };
        var error = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = action, executionId, input }, expectError: true);
        Assert.Equal("invalid_input", error["reasonCode"]!.GetValue<string>());
        var details = error["result"]!;
        Assert.False(details["executionRecorded"]!.GetValue<bool>());
        Assert.False(details["writeDispatched"]!.GetValue<bool>());
        var errors = string.Join(" ", details["errors"]!.AsArray().Select(x => x!.GetValue<string>()));
        if (action == "create_client")
        {
            Assert.Contains("Missing required field 'contactPerson'", errors);
            Assert.Contains("Unsupported field 'agentId'", errors);
        }
        else
        {
            foreach (var required in new[] { "clientId", "name", "description" })
                Assert.Contains($"Missing required field '{required}'", errors);
            Assert.Contains("Unsupported field 'departmentName'", errors);
            Assert.Contains("Unsupported field 'managerId'", errors);
        }
        Assert.False(details["inputSchema"]!["additionalProperties"]!.GetValue<bool>());
        Assert.Equal(0, app.SignIns);
        Assert.Equal(0, app.Writes);
        await using (var scope = host.App.Services.CreateAsyncScope())
            Assert.False(await scope.ServiceProvider.GetRequiredService<AppDbContext>().ApplicationActionExecutions.AnyAsync(x => x.ExecutionId == executionId));
        var recovery = await host.Tool("get_app_execution", new { executionId }, expectError: true);
        Assert.Equal("execution_not_found", recovery["reasonCode"]!.GetValue<string>());
        // Validation reserved nothing: a corrected client input can use this UUID once.
        if (action == "create_client")
        {
            var corrected = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = action, executionId, input = ClientInput() });
            Assert.Equal("completed", corrected["status"]!.GetValue<string>());
            Assert.Equal(1, app.Writes);
        }
    }

    [Fact]
    public async Task Maintenance_invalid_object_types_and_empty_UUID_return_actionable_errors_without_dispatch()
    {
        var app = new ClientAppHandler();
        await using var host = await ClientHost(app);
        foreach (var input in new object?[] { null, "invalid", new[] { 1, 2 }, new { name = 5 } })
        {
            var error = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = Guid.NewGuid(), input }, expectError: true);
            Assert.Equal("invalid_input", error["reasonCode"]!.GetValue<string>());
            Assert.NotEmpty(error["result"]!["errors"]!.AsArray());
        }
        var emptyId = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = Guid.Empty, input = ClientInput() }, expectError: true);
        Assert.Equal("invalid_input", emptyId["reasonCode"]!.GetValue<string>());
        Assert.Contains("non-empty UUID", emptyId["message"]!.GetValue<string>());
        Assert.Equal(0, app.SignIns);
        Assert.Equal(0, app.Writes);
    }
}
