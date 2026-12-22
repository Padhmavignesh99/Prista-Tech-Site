using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using API.Data;
using API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Prista.Sso.SampleApp;
using Prista.Tasks;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Fact]
    public void Shared_task_metadata_requires_explicit_write_classification()
    {
        Assert.Throws<JsonException>(() => JsonSerializer.Deserialize<PristaTaskAction>("""
            {"name":"write","description":"Missing write classification","inputSchema":{},"outputSchema":{},"requiredPermissions":[]}
            """, PristaTaskProtocol.Json));
    }

    private sealed class DeferredTaskState { public int Writes; public bool Verified; }
    private sealed class CompletingTaskState
    {
        public TaskCompletionSource Started { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
        public TaskCompletionSource Release { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
        public int Writes;
    }
    private sealed class CompletingTask(CompletingTaskState state) : IPristaTaskHandler
    {
        public PristaTaskAction Action { get; } = new("completing_write", "Complete a write while its receipt is being polled.",
            JsonSerializer.SerializeToElement(new { type = "object", additionalProperties = false }),
            JsonSerializer.SerializeToElement(new { type = "object" }), ["notes.create"], true);
        public async Task<PristaTaskOutcome> Execute(System.Security.Claims.ClaimsPrincipal principal, Guid executionId, JsonElement input, CancellationToken ct)
        {
            state.Writes++;
            state.Started.TrySetResult();
            await state.Release.Task.WaitAsync(ct);
            return new("completed", "Verified completion.", JsonSerializer.SerializeToElement(new { saved = true }), true);
        }
        public Task<PristaTaskOutcome> Recover(System.Security.Claims.ClaimsPrincipal principal, PristaTaskReceipt receipt, CancellationToken ct) =>
            Task.FromResult(new PristaTaskOutcome("running", "Original operation is still active."));
    }

    [Fact]
    public async Task Shared_tasks_preserve_verified_completion_when_recovery_polls_the_active_write()
    {
        await using var environment = await MultiAppEnvironment.Start(tasks: true, configureDestination: builder => {
            builder.Services.AddSingleton<CompletingTaskState>();
            builder.Services.AddScoped<IPristaTaskHandler, CompletingTask>();
        });
        var destination = environment.Destinations[0];
        var state = destination.App.Services.GetRequiredService<CompletingTaskState>();
        var id = Guid.NewGuid();
        var execution = environment.Central.Tool("execute_app_action", new { softwareAppId = destination.AppId,
            actionName = "completing_write", executionId = id, input = new { } });
        try
        {
            await state.Started.Task.WaitAsync(TimeSpan.FromSeconds(15));
            var pending = await environment.Central.Tool("get_app_execution", new { executionId = id });
            Assert.Equal("running", pending["status"]!.GetValue<string>());
        }
        finally { state.Release.TrySetResult(); }
        Assert.Equal("completed", (await execution)["status"]!.GetValue<string>());
        Assert.Equal("completed", (await environment.Central.Tool("get_app_execution", new { executionId = id }))["status"]!.GetValue<string>());
        Assert.Equal(1, state.Writes);
    }

    private sealed class DeferredTask(DeferredTaskState state) : IPristaTaskHandler
    {
        public PristaTaskAction Action { get; } = new("deferred_note", "An asynchronous operation with read-only recovery.",
            JsonSerializer.SerializeToElement(new { type = "object", additionalProperties = false }),
            JsonSerializer.SerializeToElement(new { type = "object" }), ["notes.create"], true);
        public Task<PristaTaskOutcome> Execute(System.Security.Claims.ClaimsPrincipal principal, Guid executionId, JsonElement input, CancellationToken ct)
        {
            state.Writes++;
            return Task.FromResult(new PristaTaskOutcome("running", "Operation accepted.", JsonSerializer.SerializeToElement(new { jobId = executionId })));
        }
        public Task<PristaTaskOutcome> Recover(System.Security.Claims.ClaimsPrincipal principal, PristaTaskReceipt receipt, CancellationToken ct) =>
            Task.FromResult(new PristaTaskOutcome(state.Verified ? "completed" : "running", "Read the existing operation state.", receipt.Result, state.Verified));
    }
    private sealed class UnverifiedTask : IPristaTaskHandler
    {
        public PristaTaskAction Action { get; } = new("unverified_write", "A write that fails read-back verification.",
            JsonSerializer.SerializeToElement(new { type = "object", additionalProperties = false }),
            JsonSerializer.SerializeToElement(new { type = "object" }), ["notes.create"], true);
        public Task<PristaTaskOutcome> Execute(System.Security.Claims.ClaimsPrincipal principal, Guid executionId, JsonElement input, CancellationToken ct) =>
            Task.FromResult(new PristaTaskOutcome("completed", "Unverified acknowledgement.", JsonSerializer.SerializeToElement(new { id = 1 })));
    }

    [Fact]
    public async Task Shared_tasks_poll_running_receipts_without_redispatch_and_refuse_unverified_completion()
    {
        await using var environment = await MultiAppEnvironment.Start(tasks: true, configureDestination: builder => {
            builder.Services.AddSingleton<DeferredTaskState>();
            builder.Services.AddScoped<IPristaTaskHandler, DeferredTask>();
            builder.Services.AddScoped<IPristaTaskHandler, UnverifiedTask>();
        });
        var app = environment.Destinations[0];
        var id = Guid.NewGuid();
        var args = new { softwareAppId = app.AppId, actionName = "deferred_note", executionId = id, input = new { } };
        Assert.Equal("running", (await environment.Central.Tool("execute_app_action", args))["status"]!.GetValue<string>());
        Assert.Equal("running", (await environment.Central.Tool("get_app_execution", new { executionId = id }))["status"]!.GetValue<string>());
        var state = app.App.Services.GetRequiredService<DeferredTaskState>();
        state.Verified = true;
        var completed = await environment.Central.Tool("get_app_execution", new { executionId = id });
        Assert.Equal("completed", completed["status"]!.GetValue<string>());
        Assert.True(completed["result"]!["verified"]!.GetValue<bool>());
        Assert.Equal("completed", (await environment.Central.Tool("execute_app_action", args))["status"]!.GetValue<string>());
        Assert.Equal(1, state.Writes);
        var unverified = await environment.Central.Tool("execute_app_action", new { softwareAppId = app.AppId,
            actionName = "unverified_write", executionId = Guid.NewGuid(), input = new { } });
        Assert.Equal("indeterminate", unverified["status"]!.GetValue<string>());
    }

    [Fact]
    public async Task Shared_tasks_isolate_personal_and_group_data_and_denied_destination_memberships()
    {
        await using var environment = await MultiAppEnvironment.Start(tasks: true);
        var app = environment.Destinations[0];
        await using (var scope = environment.Central.App.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.OrganizationGroups.Add(new() { OrganizationGroupId = 700, TenantId = 1, Name = "Factory", CreatedByUserId = 1, OwnerUserId = 1, IsActive = true });
            db.OrganizationGroupMembers.Add(new() { OrganizationGroupMemberId = 701, OrganizationGroupId = 700, TenantUserId = 2, AddedByUserId = 1, IsActive = true });
            db.Subscriptions.Add(new() { SubscriptionId = 900, TenantId = 1, ProductId = app.AppId, ProductPlanId = 1,
                CreatedBy = 1, PlanType = "Group Plan", IsActive = true, StartOn = DateTime.UtcNow.AddDays(-1), ExpiredOn = DateTime.UtcNow.AddDays(1), RazorPayPaymentId = "test" });
            db.AssignLicenses.Add(new() { AssignLicenseId = 901, SubscriptionId = 900, TenantUserId = 2, GroupId = 700, IsActive = true });
            await db.SaveChangesAsync();
        }
        await environment.Central.Tool("execute_app_action", new { softwareAppId = app.AppId, actionName = "create_note", executionId = Guid.NewGuid(), input = new { text = "personal" } });
        await environment.Central.Tool("execute_app_action", new { softwareAppId = app.AppId, groupId = 700, actionName = "create_note", executionId = Guid.NewGuid(), input = new { text = "group" } });
        foreach (var groupId in new int?[] { null, 700 })
        {
            var data = await environment.Central.Tool("execute_app_action", new { softwareAppId = app.AppId, groupId, actionName = "list_notes", executionId = Guid.NewGuid(), input = new { } });
            Assert.Equal(groupId.HasValue ? "group" : "personal", Assert.Single(data["result"]!["data"]!.AsArray())!.GetValue<string>());
        }
        await using (var scope = app.App.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<DestinationDatabase>();
            (await db.Memberships.SingleAsync(x => x.GroupId == 700)).IsActive = false;
            await db.SaveChangesAsync();
        }
        var inventory = await environment.Central.Tool("list_purchased_apps", new { });
        var history = await ReadExecutionStatus(environment.Central, environment.Central.UserToken);
        Assert.Equal(2, history["receipts"]!.AsArray().Count);
        Assert.DoesNotContain(history["receipts"]!.AsArray(), row => row!["groupId"] is not null);
        Assert.DoesNotContain(history["activities"]!.AsArray(), row => row!["groupId"] is not null);
        var contexts = inventory["apps"]!.AsArray().Where(x => x!["softwareAppId"]!.GetValue<int>() == app.AppId).ToArray();
        Assert.Contains(contexts, x => x!["groupId"]?.GetValue<int>() == 700 && x["availability"]!.GetValue<string>() == "authorization_required");
        Assert.Contains(contexts, x => x!["groupId"] is null && x["taskState"]!.GetValue<string>() == "ready");
    }

    [HarnessInstalledFact]
    public async Task Harness_assigned_task_executes_through_shared_contract_in_multiple_independent_apps()
    {
        await using var environment = await MultiAppEnvironment.Start(tasks: true);
        var steps = new List<object> { new object[] { "mcp__prista__list_purchased_apps", new { } } };
        foreach (var destination in environment.Destinations.Take(2))
        {
            steps.Add(new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = destination.AppId, actionName = "create_note" } });
            steps.Add(new object[] { "mcp__prista__execute_app_action", new { softwareAppId = destination.AppId, actionName = "create_note",
                executionId = Guid.NewGuid(), input = new { text = "Harness note for " + destination.AppId } } });
            steps.Add(new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = destination.AppId, actionName = "list_notes" } });
            steps.Add(new object[] { "mcp__prista__execute_app_action", new { softwareAppId = destination.AppId, actionName = "list_notes", executionId = Guid.NewGuid(), input = new { } } });
        }
        await RunAssignedTask(sheets: false, existingHost: environment.Central, assignedSteps: steps.ToArray(),
            assignedPrompt: "Create a note in each of my first two purchased apps, then read both back and report the verified results.",
            verifyAssigned: async receipt => {
                Assert.Equal("Harness note for 202", receipt.GetProperty("result").GetProperty("data")[0].GetString());
                foreach (var destination in environment.Destinations)
                {
                    await using var scope = destination.App.Services.CreateAsyncScope();
                    var notes = await scope.ServiceProvider.GetRequiredService<DestinationDatabase>().Notes.ToListAsync();
                    if (destination.AppId == 303) Assert.Empty(notes);
                    else Assert.Equal("Harness note for " + destination.AppId, Assert.Single(notes).Text);
                }
            });
    }

    [Fact]
    public async Task Shared_tasks_discover_execute_and_verify_across_three_independent_apps_without_router_changes()
    {
        await using var environment = await MultiAppEnvironment.Start(tasks: true);
        var inventory = await environment.Central.Tool("list_purchased_apps", new { });
        var apps = inventory["apps"]!.AsArray();
        Assert.Equal(3, apps.Count);
        Assert.All(apps, app => {
            Assert.Equal("ready", app!["taskState"]!.GetValue<string>());
            Assert.False(app["authorizationRequired"]!.GetValue<bool>());
            Assert.Equal(2, app["actions"]!.AsArray().Count);
        });
        foreach (var destination in environment.Destinations)
        {
            var schema = await environment.Central.Tool("inspect_app_action", new { softwareAppId = destination.AppId, actionName = "create_note" });
            Assert.True(schema["changesData"]!.GetValue<bool>());
            var id = Guid.NewGuid();
            var args = new { softwareAppId = destination.AppId, actionName = "create_note", executionId = id, input = new { text = "private-to-" + destination.AppId } };
            var result = await environment.Central.Tool("execute_app_action", args);
            Assert.True(result["status"]!.GetValue<string>() == "completed", result.ToJsonString());
            Assert.True(result["result"]!["verified"]!.GetValue<bool>());
            Assert.Equal(result.ToJsonString(), (await environment.Central.Tool("execute_app_action", args)).ToJsonString());
            var recovered = await environment.Central.Tool("get_app_execution", new { executionId = id });
            Assert.Equal("completed", recovered["status"]!.GetValue<string>());
            Assert.True(await environment.Central.ToolFailed("execute_app_action", new { softwareAppId = destination.AppId, actionName = "create_note", executionId = id, input = new { text = "different" } }));
            await using var scope = destination.App.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<DestinationDatabase>();
            Assert.Equal("private-to-" + destination.AppId, (await db.Notes.SingleAsync()).Text);
            Assert.Equal(1, await db.Set<PristaTaskExecution>().CountAsync());
        }
        Assert.DoesNotContain("Task-Ticket", inventory.ToJsonString());
        Assert.DoesNotContain("Connector-Credential", inventory.ToJsonString());
    }

    [Fact]
    public async Task Shared_tasks_deny_invalid_schema_revoked_license_and_wrong_ticket_purpose_without_writes()
    {
        await using var environment = await MultiAppEnvironment.Start(tasks: true);
        var destination = environment.Destinations[0];
        Assert.True(await environment.Central.ToolFailed("execute_app_action", new { softwareAppId = destination.AppId,
            actionName = "create_note", executionId = Guid.NewGuid(), input = new { text = "", tenantId = 99 } }));
        using var browser = destination.Browser();
        using var anonymous = await browser.GetAsync(PristaTaskProtocol.Prefix + "/actions");
        Assert.Equal(HttpStatusCode.Forbidden, anonymous.StatusCode);
        var ticket = await environment.PortalTicket(destination.AppId);
        using var request = new HttpRequestMessage(HttpMethod.Get, PristaTaskProtocol.Prefix + "/actions");
        request.Headers.Add(PristaTaskProtocol.TicketHeader, ticket);
        using var rejected = await browser.SendAsync(request);
        Assert.Equal(HttpStatusCode.Forbidden, rejected.StatusCode);
        await using (var scope = environment.Central.App.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.Subscriptions.SingleAsync(x => x.ProductId == destination.AppId)).IsActive = false;
            await db.SaveChangesAsync();
        }
        Assert.True(await environment.Central.ToolFailed("execute_app_action", new { softwareAppId = destination.AppId,
            actionName = "create_note", executionId = Guid.NewGuid(), input = new { text = "forbidden" } }));
        // An independent licensed app still executes.
        var other = await environment.Central.Tool("execute_app_action", new { softwareAppId = environment.Destinations[1].AppId,
            actionName = "list_notes", executionId = Guid.NewGuid(), input = new { } });
        Assert.Equal("completed", other["status"]!.GetValue<string>());
        await using var appScope = destination.App.Services.CreateAsyncScope();
        Assert.Empty(await appScope.ServiceProvider.GetRequiredService<DestinationDatabase>().Notes.ToListAsync());
    }

    [Fact]
    public async Task Shared_destination_reservation_is_durable_replay_safe_and_bound_to_input_and_workspace()
    {
        await using var environment = await MultiAppEnvironment.Start(tasks: true);
        var destination = environment.Destinations[0];
        var id = Guid.NewGuid();
        async Task<HttpResponseMessage> Call(string text)
        {
            await using var scope = environment.Central.App.Services.CreateAsyncScope();
            var sso = scope.ServiceProvider.GetRequiredService<SoftwareSsoService>();
            // Task tickets must be issued under the same authenticated central request context.
            var accessor = scope.ServiceProvider.GetRequiredService<Microsoft.AspNetCore.Http.IHttpContextAccessor>();
            accessor.HttpContext = new Microsoft.AspNetCore.Http.DefaultHttpContext { User = new System.Security.Claims.ClaimsPrincipal(
                new System.Security.Claims.ClaimsIdentity(new[] { new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.NameIdentifier, "2"),
                    new System.Security.Claims.Claim("sessionId", "22") }, "test")) };
            var access = await scope.ServiceProvider.GetRequiredService<SoftwareEntitlementService>().Resolve(2, destination.AppId, null, default);
            var ticket = await sso.Ticket(await sso.Connection(access!, default), id, "task", default);
            using var client = destination.Browser();
            using var request = new HttpRequestMessage(HttpMethod.Post, PristaTaskProtocol.Prefix + "/executions") {
                Content = JsonContent.Create(new PristaTaskRequest(id, "create_note", JsonSerializer.SerializeToElement(new { text }))) };
            request.Headers.Add(PristaTaskProtocol.TicketHeader, ticket);
            return await client.SendAsync(request);
        }
        using var first = await Call("only once");
        Assert.True(first.StatusCode == HttpStatusCode.OK, await first.Content.ReadAsStringAsync());
        using var duplicate = await Call("only once");
        Assert.Equal(HttpStatusCode.OK, duplicate.StatusCode);
        using var conflict = await Call("different input");
        Assert.Equal(HttpStatusCode.BadRequest, conflict.StatusCode);
        await using var appScope = destination.App.Services.CreateAsyncScope();
        var db = appScope.ServiceProvider.GetRequiredService<DestinationDatabase>();
        Assert.Single(await db.Notes.ToListAsync());
        Assert.Single(await db.Set<PristaTaskExecution>().ToListAsync());
    }
}
