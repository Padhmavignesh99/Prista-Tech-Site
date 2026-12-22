using System.Text.Json;
using API.Data;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Prista.Tasks;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Theory]
    [InlineData(403, "authorization_required")]
    [InlineData(404, "app_unavailable")]
    [InlineData(503, "app_unavailable")]
    public async Task Shared_task_health_errors_report_HTTP_status_without_hiding_other_apps(int status, string availability)
    {
        await using var environment = await MultiAppEnvironment.Start(tasks: true, configureDestinationApp: app =>
        {
            if (app.Configuration["PristaSso:SoftwareAppId"] != "101") return;
            app.Use(async (context, next) =>
            {
                if (context.Request.Path == PristaTaskProtocol.Prefix + "/health")
                    context.Response.StatusCode = status;
                else await next(context);
            });
        });
        var apps = (await environment.Central.Tool("list_purchased_apps", new { }))["apps"]!.AsArray();
        var failed = apps.Single(x => x!["softwareAppId"]!.GetValue<int>() == 101)!;
        Assert.Equal(availability, failed["availability"]!.GetValue<string>());
        Assert.Contains($"HTTP {status}", failed["integrationMessage"]!.GetValue<string>());
        Assert.Empty(failed["actions"]!.AsArray());
        Assert.Equal(2, apps.Count(x => x!["availability"]!.GetValue<string>() == "available"));
    }

    [Fact]
    public async Task Shared_task_execution_and_recovery_errors_preserve_HTTP_stage_and_original_UUID()
    {
        var failRecovery = false;
        await using var environment = await MultiAppEnvironment.Start(tasks: true, configureDestinationApp: app =>
        {
            app.Use(async (context, next) =>
            {
                var executions = PristaTaskProtocol.Prefix + "/executions";
                if (context.Request.Method == "POST" && context.Request.Path == executions)
                    context.Response.StatusCode = 503;
                else if (failRecovery && context.Request.Path.StartsWithSegments(executions))
                    context.Response.StatusCode = 502;
                else await next(context);
            });
        });
        foreach (var destination in environment.Destinations)
        {
            var id = Guid.NewGuid();
            var result = await environment.Central.Tool("execute_app_action", new { softwareAppId = destination.AppId,
                actionName = "create_note", executionId = id, input = new { text = "must not be duplicated" } });
            Assert.Equal("indeterminate", result["status"]!.GetValue<string>());
            Assert.Contains("HTTP 503", result["message"]!.GetValue<string>());
            Assert.Equal(503, result["result"]!["diagnostic"]!["httpStatus"]!.GetValue<int>());
            Assert.Equal("execute", result["result"]!["diagnostic"]!["stage"]!.GetValue<string>());
            Assert.Equal(id, result["result"]!["diagnostic"]!["diagnosticId"]!.GetValue<Guid>());
            failRecovery = true;
            var recovered = await environment.Central.Tool("get_app_execution", new { executionId = id });
            Assert.Equal("indeterminate", recovered["status"]!.GetValue<string>());
            Assert.Contains("HTTP 502", recovered["message"]!.GetValue<string>());
            Assert.Equal("recover", recovered["result"]!["diagnostic"]!["stage"]!.GetValue<string>());
            Assert.Equal(id, recovered["executionId"]!.GetValue<Guid>());
            await using var scope = destination.App.Services.CreateAsyncScope();
            Assert.Empty(await scope.ServiceProvider.GetRequiredService<Prista.Sso.SampleApp.DestinationDatabase>().Notes.ToListAsync());
            failRecovery = false;
        }
    }

    private sealed class SensitiveReadTask : IPristaTaskHandler
    {
        public PristaTaskAction Action { get; } = new("diagnostic_read", "Read a diagnostic result.",
            JsonSerializer.SerializeToElement(new Dictionary<string, object> { ["type"] = "object", ["additionalProperties"] = false,
                ["x-prista-contract-test"] = "Input annotations must preserve validation" }),
            JsonSerializer.SerializeToElement(new Dictionary<string, object> { ["type"] = "object",
                ["x-prista-contract-test"] = "Output annotations must preserve validation" }), ["notes.read"], false);
        public Task<PristaTaskOutcome> Execute(System.Security.Claims.ClaimsPrincipal principal, Guid executionId, JsonElement input, CancellationToken ct) =>
            Task.FromResult(new PristaTaskOutcome("completed", new string('m', 3000), JsonSerializer.SerializeToElement(new {
                name = "Report", nested = new { accessToken = "private-test-access-token", items = new[] { new { password = "private-test-password" } } },
                downloadUrl = "https://files.example.test/report?token=private-test-query-token", fileContent = "private-test-file-content"
            })));
    }

    [Fact]
    public async Task Shared_task_results_are_redacted_before_MCP_activity_and_central_receipt_storage()
    {
        await using var environment = await MultiAppEnvironment.Start(tasks: true, configureDestination: builder =>
            builder.Services.AddScoped<IPristaTaskHandler, SensitiveReadTask>());
        foreach (var destination in environment.Destinations)
        {
            var id = Guid.NewGuid();
            var result = await environment.Central.Tool("execute_app_action", new { softwareAppId = destination.AppId,
                actionName = "diagnostic_read", executionId = id, input = new { } });
            Assert.Equal("completed", result["status"]!.GetValue<string>());
            Assert.DoesNotContain("private-test-", result.ToJsonString());
            Assert.Equal("Report", result["result"]!["data"]!["name"]!.GetValue<string>());
            Assert.Equal("https://files.example.test/report", result["result"]!["data"]!["downloadUrl"]!.GetValue<string>());
            Assert.True(result["message"]!.GetValue<string>().Length < 2100);
            await using var scope = environment.Central.App.Services.CreateAsyncScope();
            var saved = await scope.ServiceProvider.GetRequiredService<AppDbContext>().ApplicationActionExecutions.SingleAsync(x => x.ExecutionId == id);
            var protector = scope.ServiceProvider.GetRequiredService<API.Presentation.Mcp.ExecutionReceiptProtection>();
            Assert.StartsWith("dp1:", saved.ResultJson);
            Assert.DoesNotContain("files.example.test", saved.ResultJson);
            Assert.DoesNotContain("private-test-", protector.Read(saved));
            Assert.Contains("files.example.test", protector.Read(saved));
            saved.UserId++;
            Assert.ThrowsAny<System.Security.Cryptography.CryptographicException>(() => protector.Read(saved));
            Assert.DoesNotContain("private-test-", JsonSerializer.Serialize(environment.Central.App.Services.GetRequiredService<API.Presentation.Mcp.McpTaskActivityStore>().Read(2, 22)));
        }
    }
}
