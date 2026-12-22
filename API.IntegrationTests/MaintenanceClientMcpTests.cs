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
    public async Task Maintenance_client_CRUD_uses_SSO_app_permissions_and_verified_readback()
    {
        var app = new ClientAppHandler();
        await using var host = await ClientHost(app);
        var apps = await host.Tool("list_purchased_apps", new { });
        Assert.Contains("create_client", apps.ToJsonString());
        var schema = await host.Tool("inspect_app_action", new { softwareAppId = 5, actionName = "create_client" });
        Assert.False(schema["inputSchema"]!["additionalProperties"]!.GetValue<bool>());
        var execution = Guid.NewGuid();
        var args = new { softwareAppId = 5, actionName = "create_client", executionId = execution, input = ClientInput() };
        var created = await host.Tool("execute_app_action", args);
        Assert.Equal("completed", created["status"]!.GetValue<string>());
        Assert.True(created["result"]!["verified"]!.GetValue<bool>());
        Assert.Equal("Test Client", created["result"]!["client"]!["name"]!.GetValue<string>());
        Assert.Equal(created.ToJsonString(), (await host.Tool("execute_app_action", args)).ToJsonString());
        Assert.Equal(1, app.Writes);
        var listed = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "list_clients", executionId = Guid.NewGuid(),
            input = new { search = "Test Client", page = 1, pageSize = 20, isActive = true } });
        Assert.Equal("completed", listed["status"]!.GetValue<string>());
        Assert.Single(listed["result"]!["data"]!.AsArray());
        Assert.Equal(1, listed["result"]!["meta"]!["totalCount"]!.GetValue<int>());
        var id = created["result"]!["clientId"]!.GetValue<string>();
        var update = ClientInput(); update["id"] = id; update["name"] = "Updated Client"; update["isActive"] = false;
        var updated = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "update_client", executionId = Guid.NewGuid(), input = update });
        Assert.Equal("completed", updated["status"]!.GetValue<string>());
        Assert.Equal("Updated Client", updated["result"]!["client"]!["name"]!.GetValue<string>());
        var read = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "get_client", executionId = Guid.NewGuid(), input = new { id } });
        Assert.Equal("Updated Client", read["result"]!["name"]!.GetValue<string>());
        var deleted = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "delete_client", executionId = Guid.NewGuid(), input = new { id } });
        Assert.Equal("completed", deleted["status"]!.GetValue<string>());
        Assert.True(deleted["result"]!["deleted"]!.GetValue<bool>());
        Assert.Equal(3, app.Writes);
        Assert.Null(app.Record);
        Assert.DoesNotContain(ClientAppHandler.Token, created.ToJsonString());
        Assert.True(app.SignIns >= 4);
    }

    [Theory]
    [InlineData(false, false)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public async Task Maintenance_uncertain_client_write_never_repeats_and_recovers_only_known_targets(bool loseWriteResponse, bool deniedReadback)
    {
        var app = new ClientAppHandler { LoseWriteResponse = loseWriteResponse, FailReadback = true, DeniedReadback = deniedReadback };
        await using var host = await ClientHost(app);
        var executionId = Guid.NewGuid();
        var args = new { softwareAppId = 5, actionName = "create_client", executionId, input = ClientInput() };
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
    public async Task Maintenance_client_actions_reject_spoofed_identity_reused_UUID_and_unlicensed_callers()
    {
        var app = new ClientAppHandler();
        await using var host = await ClientHost(app);
        var input = ClientInput(); input["tenantId"] = "other-tenant";
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = Guid.NewGuid(), input }));
        var executionId = Guid.NewGuid();
        await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId, input = ClientInput() });
        var changed = ClientInput(); changed["name"] = "Different";
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId, input = changed }));
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "delete_client", executionId = Guid.NewGuid(), input = new { id = "../../other" } }));
        Assert.Equal(1, app.Writes);
        // An authenticated different account has no right to inspect the user's receipt.
        var foreign = await host.Rpc(new { jsonrpc = "2.0", id = 10, method = "tools/call",
            @params = new { name = "get_app_execution", arguments = new { executionId } } }, host.AdminToken);
        Assert.True(foreign.GetProperty("result").GetProperty("isError").GetBoolean());
    }

    [Fact]
    public async Task Maintenance_without_deployed_SSO_never_advertises_client_operations()
    {
        await using var host = await Host.Start(purchasedHandler: new FakeMaintenanceHandler());
        await LicenseMaintenance(host);
        Assert.DoesNotContain("create_client", (await host.Tool("list_purchased_apps", new { })).ToJsonString());
        Assert.True(await host.ToolFailed("inspect_app_action", new { softwareAppId = 5, actionName = "create_client" }));
    }

    [Fact]
    public async Task Maintenance_permission_denial_dispatches_no_client_change_and_revoked_license_blocks_recovery()
    {
        var app = new ClientAppHandler { DenyWrites = true };
        await using var host = await ClientHost(app);
        var executionId = Guid.NewGuid();
        var rejected = await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId, input = ClientInput() }, expectError: true);
        Assert.Equal("failed", rejected["status"]!.GetValue<string>());
        Assert.Equal("app_rejected", rejected["reasonCode"]!.GetValue<string>());
        Assert.Contains("The destination denied client changes.", rejected["message"]!.GetValue<string>());
        var displayed = await ReadExecutionStatus(host, host.UserToken);
        Assert.Contains("The destination denied client changes.", Assert.Single(displayed["receipts"]!.AsArray())!["message"]!.GetValue<string>());
        Assert.Equal(0, app.Writes); Assert.Null(app.Record);
        await using (var scope = host.App.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.Subscriptions.SingleAsync()).ExpiredOn = DateTime.UtcNow.AddDays(-1);
            await db.SaveChangesAsync();
        }
        var signIns = app.SignIns;
        var revoked = await ReadExecutionStatus(host, host.UserToken);
        Assert.Empty(revoked["receipts"]!.AsArray());
        Assert.Empty(revoked["activities"]!.AsArray());
        Assert.True(await host.ToolFailed("get_app_execution", new { executionId }));
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 5, actionName = "list_clients", executionId = Guid.NewGuid(), input = new { } }));
        Assert.Equal(signIns, app.SignIns);
    }

    private static JsonObject ClientInput() => new() { ["name"] = " Test Client ", ["contactPerson"] = "Test Contact",
        ["email"] = "client@example.test", ["phone"] = "1234567890", ["address"] = "Test Address" };

    private static async Task<Host> ClientHost(ClientAppHandler app)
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

    private sealed class ClientAppHandler : HttpMessageHandler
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
                if (path == "/api/v1/clients")
                {
                    Assert.True(request.RequestUri.Query.Contains("search=Test%20Client", StringComparison.Ordinal)
                        || request.RequestUri.Query.Contains("search=Harness%20Client", StringComparison.Ordinal));
                    return new(HttpStatusCode.OK) { Content = JsonContent.Create(new { success = true, data = new JsonArray(Record?.DeepClone()),
                        meta = new { page = 1, pageSize = 20, totalCount = Record is null ? 0 : 1, totalPages = 1 } }) };
                }
                if (FailReadback) return new(DeniedReadback ? HttpStatusCode.Forbidden : HttpStatusCode.ServiceUnavailable);
                return Record is null ? new(HttpStatusCode.NotFound) : Envelope(Record.DeepClone());
            }
            if (DenyWrites) return new(HttpStatusCode.Forbidden)
                { Content = JsonContent.Create(new { success = false, message = "The destination denied client changes." }) };
            Writes++;
            if (request.Method == HttpMethod.Delete) { Record = null; return Envelope(null); }
            Record = JsonNode.Parse(await request.Content!.ReadAsStringAsync(ct))!.AsObject();
            Record["id"] ??= Guid.NewGuid().ToString();
            if (LoseWriteResponse) throw new HttpRequestException("Response lost after client commit.");
            return Envelope(Record.DeepClone());
        }
        private static HttpResponseMessage Envelope(JsonNode? data) => new(HttpStatusCode.OK)
            { Content = JsonContent.Create(new { success = true, data }) };
    }
}
