using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using API.Presentation.Mcp;
using API.Services;
using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Fact]
    public async Task Maintenance_department_CRUD_uses_SSO_app_permissions_and_verified_readback()
    {
        var app = new DepartmentAppHandler();
        await using var host = await DepartmentHost(app);
        var apps = await host.Tool("list_purchased_apps", new { });
        Assert.Contains("create_department", apps.ToJsonString());
        var schema = await host.Tool("inspect_app_action", new { softwareAppId = 5, actionName = "create_department" });
        Assert.False(schema["inputSchema"]!["additionalProperties"]!.GetValue<bool>());
        var execution = Guid.NewGuid();
        var args = new { softwareAppId = 5, actionName = "create_department", executionId = execution, input = DepartmentInput() };
        var created = await host.Tool("execute_app_action", args);
        Assert.Equal("completed", created["status"]!.GetValue<string>());
        Assert.True(created["result"]!["verified"]!.GetValue<bool>());
        Assert.Equal("Test Department", created["result"]!["department"]!["name"]!.GetValue<string>());
        Assert.Equal(created.ToJsonString(), (await host.Tool("execute_app_action", args)).ToJsonString());
        Assert.Equal(1, app.Writes);
        var listed = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "list_departments", executionId = Guid.NewGuid(),
            input = new { search = "Test Department", clientId = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", page = 1, pageSize = 20, isActive = true } });
        Assert.Equal("completed", listed["status"]!.GetValue<string>());
        Assert.Single(listed["result"]!["data"]!.AsArray());
        Assert.Equal(1, listed["result"]!["meta"]!["totalCount"]!.GetValue<int>());
        var id = created["result"]!["departmentId"]!.GetValue<string>();
        var update = DepartmentInput(); update["id"] = id; update["name"] = "Updated Department"; update["isActive"] = false;
        var updated = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "update_department", executionId = Guid.NewGuid(), input = update });
        Assert.Equal("completed", updated["status"]!.GetValue<string>());
        Assert.Equal("Updated Department", updated["result"]!["department"]!["name"]!.GetValue<string>());
        var read = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "get_department", executionId = Guid.NewGuid(), input = new { id } });
        Assert.Equal("Updated Department", read["result"]!["name"]!.GetValue<string>());
        var deleted = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "delete_department", executionId = Guid.NewGuid(), input = new { id } });
        Assert.Equal("completed", deleted["status"]!.GetValue<string>());
        Assert.True(deleted["result"]!["deleted"]!.GetValue<bool>());
        Assert.Equal(3, app.Writes);
        Assert.Null(app.Record);
        Assert.DoesNotContain(DepartmentAppHandler.Token, created.ToJsonString());
        Assert.True(app.SignIns >= 4);
    }

    [Theory]
    [InlineData(false, false)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public async Task Maintenance_uncertain_department_write_never_repeats_and_recovers_only_known_targets(bool loseWriteResponse, bool deniedReadback)
    {
        var app = new DepartmentAppHandler { LoseWriteResponse = loseWriteResponse, FailReadback = true, DeniedReadback = deniedReadback };
        await using var host = await DepartmentHost(app);
        var executionId = Guid.NewGuid();
        var args = new { softwareAppId = 5, actionName = "create_department", executionId, input = DepartmentInput() };
        var pending = await host.Tool("execute_app_action", args);
        Assert.Equal("indeterminate", pending["status"]!.GetValue<string>());
        Assert.Equal(pending.ToJsonString(), (await host.Tool("execute_app_action", args)).ToJsonString());
        Assert.Equal(1, app.Writes);
        app.FailReadback = false;
        var recovered = await host.Tool("get_app_execution", new { executionId });
        Assert.Equal(loseWriteResponse ? "indeterminate" : "completed", recovered["status"]!.GetValue<string>());
        Assert.Equal(1, app.Writes);
        Assert.NotNull(app.Record);
    }

    [Fact]
    public async Task Maintenance_department_actions_reject_spoofed_identity_reused_UUID_and_unlicensed_callers()
    {
        var app = new DepartmentAppHandler();
        await using var host = await DepartmentHost(app);
        var input = DepartmentInput(); input["tenantId"] = "other-tenant";
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "create_department", executionId = Guid.NewGuid(), input }));
        var executionId = Guid.NewGuid();
        await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_department", executionId, input = DepartmentInput() });
        var changed = DepartmentInput(); changed["name"] = "Different";
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "create_department", executionId, input = changed }));
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "delete_department", executionId = Guid.NewGuid(), input = new { id = "../../other" } }));
        Assert.Equal(1, app.Writes);
        // An authenticated different account has no right to inspect the user's receipt.
        var foreign = await host.Rpc(new { jsonrpc = "2.0", id = 10, method = "tools/call",
            @params = new { name = "get_app_execution", arguments = new { executionId } } }, host.AdminToken);
        Assert.True(foreign.GetProperty("result").GetProperty("isError").GetBoolean());
    }

    [Fact]
    public async Task Maintenance_without_deployed_SSO_never_advertises_department_operations()
    {
        await using var host = await Host.Start(purchasedHandler: new FakeMaintenanceHandler());
        await LicenseMaintenance(host);
        Assert.DoesNotContain("create_department", (await host.Tool("list_purchased_apps", new { })).ToJsonString());
        Assert.True(await host.ToolFailed("inspect_app_action", new { softwareAppId = 5, actionName = "create_department" }));
    }

    [Fact]
    public async Task Maintenance_permission_denial_dispatches_no_department_change_and_revoked_license_blocks_recovery()
    {
        var app = new DepartmentAppHandler { DenyWrites = true };
        await using var host = await DepartmentHost(app);
        var executionId = Guid.NewGuid();
        var rejected = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_department", executionId, input = DepartmentInput() }, expectError: true);
        Assert.Equal("failed", rejected["status"]!.GetValue<string>());
        Assert.Equal("app_rejected", rejected["reasonCode"]!.GetValue<string>());
        Assert.Equal(0, app.Writes); Assert.Null(app.Record);
        await using (var scope = host.App.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.Subscriptions.SingleAsync()).ExpiredOn = DateTime.UtcNow.AddDays(-1);
            await db.SaveChangesAsync();
        }
        var signIns = app.SignIns;
        Assert.True(await host.ToolFailed("get_app_execution", new { executionId }));
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "list_departments", executionId = Guid.NewGuid(), input = new { } }));
        Assert.Equal(signIns, app.SignIns);
    }

    [Theory]
    [InlineData("missing")]
    [InlineData("empty")]
    [InlineData("invalid")]
    public async Task Maintenance_department_requires_valid_parent_client_before_dispatch(string kind)
    {
        var app = new DepartmentAppHandler();
        await using var host = await DepartmentHost(app);
        var input = DepartmentInput();
        if (kind == "missing") input.Remove("clientId");
        else input["clientId"] = kind == "empty" ? Guid.Empty.ToString() : "not-a-guid";
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "create_department", executionId = Guid.NewGuid(), input }));
        Assert.Equal(0, app.SignIns);
        Assert.Equal(0, app.Writes);
    }

    private static JsonObject DepartmentInput() => new() { ["clientId"] = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
        ["name"] = " Test Department ", ["description"] = " Department description " };

    private static async Task<Host> DepartmentHost(DepartmentAppHandler app)
    {
        var host = await Host.Start(configure: builder =>
        {
            builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> { ["PurchasedApps:Connectors:0:SsoEnabled"] = "true" });
            builder.Services.AddHttpClient("PurchasedApps").ConfigurePrimaryHttpMessageHandler(() => app);
        });
        await LicenseMaintenance(host);
        app.Consume = async ticket =>
        {
            await using var scope = host.App.Services.CreateAsyncScope();
            return await scope.ServiceProvider.GetRequiredService<SoftwareSsoService>().ConsumeTicket(5, ticket, "sso", default);
        };
        return host;
    }

    private sealed class DepartmentAppHandler : HttpMessageHandler
    {
        public const string Token = "maintenance-private-test-token";
        public Func<string, Task<AppTicketIdentity?>> Consume = null!;
        public JsonObject? Record;
        public int Writes, SignIns;
        public bool LoseWriteResponse, FailReadback, DeniedReadback, DenyWrites;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            var path = request.RequestUri!.AbsolutePath;
            if (path.EndsWith("/health")) return new(HttpStatusCode.OK);
            if (path.EndsWith("/exchange"))
            {
                using var json = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(ct));
                var identity = await Consume(json.RootElement.GetProperty("ticket").GetString()!);
                Assert.NotNull(identity?.SessionGrant); Assert.Equal(2, identity!.UserId);
                Assert.Equal("personal:2:2", identity.ContextKey);
                SignIns++;
                return new(HttpStatusCode.OK) { Content = JsonContent.Create(new { accessToken = Token }) };
            }
            Assert.Equal("Bearer " + Token, request.Headers.Authorization!.ToString());
            Assert.True(request.Headers.Contains("X-Correlation-ID"));
            if (request.Method == HttpMethod.Get)
            {
                if (path == "/api/v1/departments")
                {
                    Assert.Contains("search=Test%20Department", request.RequestUri.Query);
                    Assert.Contains("clientId=aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", request.RequestUri.Query);
                    return new(HttpStatusCode.OK) { Content = JsonContent.Create(new { success = true, data = new JsonArray(Record?.DeepClone()),
                        meta = new { page = 1, pageSize = 20, totalCount = Record is null ? 0 : 1, totalPages = 1 } }) };
                }
                if (FailReadback) return new(DeniedReadback ? HttpStatusCode.Forbidden : HttpStatusCode.ServiceUnavailable);
                return Record is null ? new(HttpStatusCode.NotFound) : Envelope(Record.DeepClone());
            }
            if (DenyWrites) return new(HttpStatusCode.Forbidden);
            Writes++;
            if (request.Method == HttpMethod.Delete) { Record = null; return Envelope(null); }
            Record = JsonNode.Parse(await request.Content!.ReadAsStringAsync(ct))!.AsObject();
            Record["id"] ??= Guid.NewGuid().ToString();
            if (LoseWriteResponse) throw new HttpRequestException("Response lost after department commit.");
            return Envelope(Record.DeepClone());
        }
        private static HttpResponseMessage Envelope(JsonNode? data) => new(HttpStatusCode.OK)
            { Content = JsonContent.Create(new { success = true, data }) };
    }
}
