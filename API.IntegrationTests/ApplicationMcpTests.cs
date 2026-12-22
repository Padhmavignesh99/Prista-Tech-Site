using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Reflection;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Security.Cryptography;
using System.Collections.Concurrent;
using API.Application.Composition;
using API.Controllers;
using API.Data;
using API.Infrastructure.Composition;
using API.Models;
using API.Presentation.Composition;
using API.Presentation.Mcp;
using API.Services;
using Json.Schema;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Fact]
    public void Every_controller_endpoint_requires_an_explicit_review()
    {
        var keys = typeof(ProductsController).Assembly.GetTypes().Where(x => typeof(ControllerBase).IsAssignableFrom(x))
            .SelectMany(type => type.GetMethods().Where(x => x.GetCustomAttributes<HttpMethodAttribute>().Any())
                .Select(method => type.Name.Replace("Controller", "") + "." + method.Name)).Distinct().ToArray();
        Assert.Empty(keys.Except(ApplicationActionRegistry.Reviews.Keys));
        Assert.Empty(ApplicationActionRegistry.Reviews.Keys.Except(keys));
        Assert.All(ApplicationActionRegistry.Reviews.Values.Where(x => x.ExcludedReason is not null), x => Assert.False(string.IsNullOrWhiteSpace(x.ExcludedReason)));
    }

    [Fact]
    public async Task Protocol_requires_bearer_and_active_session_and_lists_the_application_tools()
    {
        await using var host = await Host.Start();
        using var anonymous = await host.Client.PostAsJsonAsync("/mcp", Initialize());
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        using var cookieRequest = new HttpRequestMessage(HttpMethod.Post, "/mcp") { Content = JsonContent.Create(Initialize()) };
        cookieRequest.Headers.Add("Cookie", "prista_access=" + host.UserToken);
        using var cookie = await host.Client.SendAsync(cookieRequest);
        Assert.Equal(HttpStatusCode.Unauthorized, cookie.StatusCode);
        var initialized = await host.Rpc(Initialize(), host.UserToken);
        Assert.True(initialized.GetProperty("result").TryGetProperty("protocolVersion", out _));
        var tools = await host.Rpc(new { jsonrpc = "2.0", id = 2, method = "tools/list" }, host.UserToken);
        Assert.Contains(tools.GetProperty("result").GetProperty("tools").EnumerateArray(), x => x.GetProperty("name").GetString() == "execute_action");
        await using (var probeScope = host.App.Services.CreateAsyncScope())
        {
            var probe = probeScope.ServiceProvider.GetRequiredService<McpConnectionProbe>();
            Assert.Equal("connected", (await probe.Check(host.UserToken, default)).State);
            Assert.Equal("reauth_required", (await probe.Check("invalid-access-token", default)).State);
        }
        var discovered = await host.Tool("discover_actions", new { module = "cms" });
        Assert.DoesNotContain("Cms.CreatePage", discovered.ToJsonString());
        Assert.False(await host.ToolFailed("inspect_action", new { actionName = "Cart.Upsert.put" }));
        var grant = host.App.Services.GetRequiredService<McpRuntimeCredentials>();
        var credential = grant.Issue(new(new(2, 2), 22, DateTime.UtcNow.AddMinutes(5), "test-runtime"), host.UserToken);
        await host.Rpc(Initialize(), credential);
        await host.Rpc(new { jsonrpc = "2.0", id = 7, method = "tools/list" }, credential);
        Assert.True(grant.HasSynchronizedTools(new(2, 2), 22));
        using var outsideMcp = new HttpRequestMessage(HttpMethod.Get, "/api/cart");
        outsideMcp.Headers.Authorization = new("Bearer", credential);
        using var rejected = await host.Client.SendAsync(outsideMcp);
        Assert.Equal(HttpStatusCode.Unauthorized, rejected.StatusCode);
        grant.RevokeRuntime("test-runtime");
        using var revokedRequest = host.Request(Initialize(), credential);
        using var revoked = await host.Client.SendAsync(revokedRequest);
        Assert.Equal(HttpStatusCode.Unauthorized, revoked.StatusCode);
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        (await db.LoginActivities.SingleAsync(x => x.LoginActivityId == 22)).IsRevoked = true;
        await db.SaveChangesAsync();
        using var sessionRequest = host.Request(Initialize(), host.UserToken);
        using var session = await host.Client.SendAsync(sessionRequest);
        Assert.Equal(HttpStatusCode.Unauthorized, session.StatusCode);
    }

    [Fact]
    public async Task Action_schemas_cover_contracts_and_catalog_to_cart_executes_once()
    {
        await using var host = await Host.Start();
        var registry = host.App.Services.GetRequiredService<ApplicationActionRegistry>();
        var actions = registry.All().ToArray();
        Assert.True(actions.Length > 200);
        foreach (var action in actions) _ = JsonSchema.FromText(action.InputSchema.ToJsonString());
        var products = await host.Execute("Products.GetAll.get", new { });
        Assert.Equal("completed", products["status"]!.GetValue<string>());
        var id = Guid.NewGuid();
        var input = new { body = new { items = new[] { new { productId = 1, quantity = 2 } }, shippingPrice = 0, discountPrice = 0 } };
        var first = await host.Execute("Cart.Upsert.put", input, id);
        Assert.Equal("completed", first["status"]!.GetValue<string>());
        var replay = await host.Execute("Cart.Upsert.put", input, id);
        Assert.Equal(first.ToJsonString(), replay.ToJsonString());
        Assert.True(await host.ToolFailed("execute_action", new { actionName = "Cart.Upsert.put", executionId = id, input = new { body = new { items = new object[0] } } }));
        Assert.True(await host.ToolFailed("execute_action", new { actionName = "Cart.Upsert.put", executionId = Guid.NewGuid(), input = new { arbitraryUrl = "http://example.com" } }));
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Single(await db.Carts.Where(x => x.UserId == 2).ToListAsync());
        Assert.Equal(2, (await db.Carts.Include(x => x.Items).SingleAsync(x => x.UserId == 2)).Items.Single().Quantity);
        Assert.Single(await db.ApplicationActionExecutions.Where(x => x.ExecutionId == id).ToListAsync());
        Assert.DoesNotContain(host.UserToken, (await db.ApplicationActionExecutions.FirstAsync()).ResultJson);
    }

    [Fact]
    public async Task Cms_admin_changes_and_cross_tenant_workspace_denials_use_real_endpoints()
    {
        await using var host = await Host.Start();
        var input = new { body = new { title = "MCP created page", slug = "mcp-page", path = "/pages/mcp-page", audience = "public", renderMode = "builder" } };
        Assert.True(await host.ToolFailed("execute_action", new { actionName = "Cms.CreatePage.post", executionId = Guid.NewGuid(), input }));
        var created = await host.Execute("Cms.CreatePage.post", input, token: host.AdminToken);
        Assert.Equal("completed", created["status"]!.GetValue<string>());
        var self = await host.Execute("WorkspaceChat.CreateSelfChat.post", new { }, token: host.AdminToken);
        Assert.Equal("completed", self["status"]!.GetValue<string>());
        var groupId = self["result"]!["groupId"]!.GetValue<int>();
        var denied = await host.Execute("WorkspaceChat.Send.post", new { body = new { groupId, body = "Not a member", messageType = "text" } });
        Assert.NotEqual("completed", denied["status"]!.GetValue<string>());
        var sent = await host.Execute("WorkspaceChat.Send.post", new { body = new { groupId, body = "Requested test message", messageType = "text" } }, token: host.AdminToken);
        Assert.Equal("completed", sent["status"]!.GetValue<string>());
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.True(await db.CmsPages.AnyAsync(x => x.Title == "MCP created page"));
        Assert.True(await db.WorkspaceChatMessages.AnyAsync(x => x.Body == "Requested test message"));
    }

    [Fact]
    public void Redaction_and_route_binding_do_not_expose_credentials_or_allow_path_escape()
    {
        var sanitized = ApplicationActionExecutor.Sanitize(JsonNode.Parse("{\"password\":\"secret\",\"nested\":{\"accessToken\":\"jwt\"},\"url\":\"https://example.com/file?token=private\",\"name\":\"visible\"}"))!.ToJsonString();
        Assert.DoesNotContain("secret", sanitized); Assert.DoesNotContain("jwt", sanitized); Assert.DoesNotContain("private", sanitized); Assert.Contains("visible", sanitized);
        Assert.Throws<ArgumentException>(() => ApplicationActionRegistry.BindPath("api/orders/{id:int}", JsonSerializer.SerializeToElement(new { path = new { id = ".." } })));
        Assert.Throws<InvalidOperationException>(() => new PristaMcpOptions { InternalApiBaseUrl = "http://external.example" }.InternalOrigin());
    }

    [Fact]
    public async Task Organization_actions_and_owned_harness_files_execute_with_account_permissions()
    {
        await using var host = await Host.Start();
        var department = await host.Execute("Organization.CreateDepartment.post", new { body = new { name = "MCP Department" } });
        Assert.Equal("completed", department["status"]!.GetValue<string>());
        var self = await host.Execute("WorkspaceChat.CreateSelfChat.post", new { });
        var groupId = self["result"]!["groupId"]!.GetValue<int>();
        var grantStore = host.App.Services.GetRequiredService<McpRuntimeCredentials>();
        var token = grantStore.Issue(new(new(2, 2), 22, DateTime.UtcNow.AddMinutes(5), "file-runtime"), host.UserToken);
        var bytes = "Owned MCP test file"u8.ToArray();
        var digest = Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();
        var path = Path.Combine(host.DataRoot, "harness", "2", "2", "home", "attachments", "v1", "file-objects", digest[..2], digest);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        await File.WriteAllBytesAsync(path, bytes);
        var listed = await host.Tool("list_attachments", new { }, token);
        Assert.Contains(digest, listed.ToJsonString());
        var upload = await host.Execute("WorkspaceChat.Upload.post", new { form = new { groupId, file = new { harnessSha256 = digest, name = "test.txt", kind = "file" } } }, token: token);
        Assert.Equal("completed", upload["status"]!.GetValue<string>());
        Assert.Contains("attachmentUrl", upload["result"]!.ToJsonString());
        var imageBytes = Convert.FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
        var imageDigest = Convert.ToHexString(SHA256.HashData(imageBytes)).ToLowerInvariant();
        var imagePath = Path.Combine(host.DataRoot, "harness", "2", "2", "home", "attachments", "v1", "objects", imageDigest[..2], imageDigest);
        Directory.CreateDirectory(Path.GetDirectoryName(imagePath)!);
        await File.WriteAllBytesAsync(imagePath, imageBytes);
        var image = await host.Execute("WorkspaceChat.Upload.post", new { form = new { groupId, file = new { harnessSha256 = imageDigest, name = "original.webp", kind = "image" } } }, token: token);
        Assert.Equal("completed", image["status"]!.GetValue<string>());
        Assert.Equal("original.png", image["result"]!["attachmentName"]!.GetValue<string>());
        Assert.True(await host.ToolFailed("execute_action", new { actionName = "WorkspaceChat.Upload.post", executionId = Guid.NewGuid(), input = new { form = new { groupId, file = new { harnessSha256 = digest, name = "test.txt" } } } }));
        var corrupted = await File.ReadAllBytesAsync(path); corrupted[0] ^= 1; await File.WriteAllBytesAsync(path, corrupted);
        var failed = await host.Rpc(new { jsonrpc = "2.0", id = 8, method = "tools/call", @params = new { name = "execute_action", arguments = new { actionName = "WorkspaceChat.Upload.post", executionId = Guid.NewGuid(), input = new { form = new { groupId, file = new { harnessSha256 = digest, name = "test.txt" } } } } } }, token);
        Assert.True(failed.GetProperty("result").GetProperty("isError").GetBoolean());
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Uncertain_writes_are_persisted_and_never_dispatched_again(bool cancel)
    {
        var handler = new UncertainHandler(cancel);
        await using var host = await Host.Start(handler);
        var id = Guid.NewGuid();
        var result = await host.Execute("Cart.Clear.delete", new { }, id);
        Assert.Equal("indeterminate", result["status"]!.GetValue<string>());
        var replay = await host.Execute("Cart.Clear.delete", new { }, id);
        Assert.Equal(result.ToJsonString(), replay.ToJsonString());
        Assert.Equal(1, handler.Calls);
    }

    [HarnessInstalledFact]
    public async Task Official_harness_connects_mcp_and_revokes_credentials_while_preserving_saved_files()
    {
        await using var host = await Host.Start();
        var options = Options.Create(new HarnessOptions
        {
            RuntimeScript = Path.Combine(HarnessTests.RepoRoot, "tools/deepseek-harness/node_modules/@deepseek-ai/dsh/lib/bin.js"),
            DataDirectory = Path.Combine(host.DataRoot, "harness"), GatewayUrl = "http://localhost:5300", StartupSeconds = 120
        });
        var credentials = host.App.Services.GetRequiredService<McpRuntimeCredentials>();
        using var provider = new LocalHarnessRuntimeProvider(options, host.App.Environment, NullLogger<LocalHarnessRuntimeProvider>.Instance,
            new HarnessStateStore(host.App.Services.GetRequiredService<IServiceScopeFactory>()), TimeProvider.System, credentials, host.App.Services.GetRequiredService<IOptions<PristaMcpOptions>>());
        var owner = new HarnessOwner(2, 2);
        var expires = DateTime.UtcNow.AddMinutes(30);
        await provider.ConfigureApplicationMcpAsync(owner, 22, expires, host.UserToken, default);
        try
        {
            var runtime = await provider.StartAsync(owner, default);
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
            while (!host.McpMethods.Contains("tools/list")) await Task.Delay(100, timeout.Token);
            var overlay = Path.Combine(host.DataRoot, "harness", "2", "2", "prista-mcp.patch.yml");
            var text = await File.ReadAllTextAsync(overlay);
            Assert.DoesNotContain(host.UserToken, text);
            var token = System.Text.RegularExpressions.Regex.Match(text, "Bearer (pmcp_[A-F0-9]+)").Groups[1].Value;
            Assert.NotEmpty(token); Assert.NotNull(credentials.Resolve(token));
            Assert.True(credentials.HasSynchronizedTools(owner, 22));
            await provider.ConfigureApplicationMcpAsync(owner, 22, expires, host.UserToken, default);
            Assert.Equal(text, await File.ReadAllTextAsync(overlay));
            Assert.NotNull(credentials.Resolve(token));
            await provider.ConfigureApplicationMcpAsync(owner, 22, expires.AddMinutes(1), host.UserToken, default);
            Assert.Equal(text, await File.ReadAllTextAsync(overlay));
            Assert.Equal(expires.AddMinutes(1), credentials.Resolve(token)!.Access.ExpiresAtUtc);
            await host.Rpc(Initialize(), token);
            var saved = Path.Combine(host.DataRoot, "harness", "2", "2", "workspace", "saved.txt");
            await File.WriteAllTextAsync(saved, "keep saved sessions and files");
            await provider.StopAsync(owner, default);
            Assert.Null(credentials.Resolve(token));
            Assert.False(credentials.HasSynchronizedTools(owner, 22));
            await provider.ConfigureApplicationMcpAsync(owner, 22, DateTime.UtcNow.AddMinutes(30), host.UserToken, default);
            await provider.StartAsync(owner, default);
            Assert.Equal("keep saved sessions and files", await File.ReadAllTextAsync(saved));
        }
        finally { await provider.StopAsync(owner, default); }
    }

    private sealed class UncertainHandler(bool cancel) : HttpMessageHandler
    {
        public int Calls;
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Interlocked.Increment(ref Calls);
            return cancel ? Task.FromException<HttpResponseMessage>(new TaskCanceledException()) :
                Task.FromResult(new HttpResponseMessage(HttpStatusCode.InternalServerError));
        }
    }

    private static object Initialize() => new { jsonrpc = "2.0", id = 1, method = "initialize", @params = new { protocolVersion = "2025-11-25", capabilities = new { }, clientInfo = new { name = "test", version = "1" } } };

    private sealed class Host(WebApplication app, HttpClient client, string adminToken, string userToken) : IAsyncDisposable
    {
        public WebApplication App => app;
        public HttpClient Client => client;
        public string AdminToken => adminToken;
        public string UserToken => userToken;
        public string DataRoot => app.Environment.ContentRootPath;
        public ConcurrentQueue<string> McpMethods { get; private set; } = new();
        public ConcurrentQueue<string> McpToolCalls { get; private set; } = new();
        public ConcurrentQueue<(string Method, int Status)> McpResponses { get; private set; } = new();
        public static async Task<Host> Start(HttpMessageHandler? dispatchHandler = null, FakeMaintenanceHandler? purchasedHandler = null, HttpMessageHandler? googleHandler = null,
            Action<WebApplicationBuilder>? configure = null, string? postgresConnectionString = null)
        {
            var port = FreePort();
            var contentRoot = Path.Combine(Path.GetTempPath(), "prista-mcp-test-" + Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(contentRoot);
            var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Development", ContentRootPath = contentRoot });
            builder.WebHost.UseUrls($"http://127.0.0.1:{port}");
            builder.Logging.ClearProviders();
            builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Cors:AllowedOrigins:0"] = "http://localhost:4200",
                ["Jwt:Issuer"] = "mcp-tests", ["Jwt:Audience"] = "mcp-tests", ["Jwt:Secret"] = "McpTestsOnly-LongEnoughSigningKey-1234567890", ["Jwt:AccessTokenMinutes"] = "60",
                ["ConnectionStrings:PostgreSql"] = "Host=localhost;Database=unused;Username=test;Password=test",
                ["ApplicationMcp:InternalApiBaseUrl"] = $"http://127.0.0.1:{port}", ["DeepSeekHarness:Enabled"] = "false", ["DeepSeekHarness:DataDirectory"] = "harness"
                , ["PurchasedApps:Connectors:0:SoftwareAppId"] = "5", ["PurchasedApps:Connectors:0:Enabled"] = "true",
                ["PurchasedApps:Connectors:0:Adapter"] = "maintenance", ["PurchasedApps:Connectors:0:ApiOrigin"] = "http://localhost:5000",
                ["PurchasedApps:Connectors:0:FrontendOrigin"] = "http://localhost:4600", ["PurchasedApps:Connectors:0:SecretReference"] = "PurchasedAppSecrets:Maintenance",
                ["PurchasedAppSecrets:Maintenance"] = "Test-Connector-Credential-Only-1234567890"
                , ["GoogleSheets:ClientId"] = "google-test-client", ["GoogleSheets:ClientSecret"] = "google-test-secret"
            });
            builder.Services.AddApplication().AddInfrastructure(builder.Configuration).AddPresentation(builder.Configuration, builder.Environment);
            builder.Services.AddControllers().AddApplicationPart(typeof(ProductsController).Assembly);
            if (dispatchHandler is not null) builder.Services.AddHttpClient("ApplicationMcp").ConfigurePrimaryHttpMessageHandler(() => dispatchHandler);
            if (purchasedHandler is not null) builder.Services.AddHttpClient("PurchasedApps").ConfigurePrimaryHttpMessageHandler(() => purchasedHandler);
            if (googleHandler is not null) builder.Services.AddHttpClient("GoogleSheets").ConfigurePrimaryHttpMessageHandler(() => googleHandler);
            configure?.Invoke(builder);
            builder.Services.RemoveAll<IHostedService>();
            var options = new DbContextOptionsBuilder<AppDbContext>().EnableSensitiveDataLogging(false);
            if (postgresConnectionString is null) options.UseInMemoryDatabase(Guid.NewGuid().ToString());
            else
            {
                var settings = new Npgsql.NpgsqlConnectionStringBuilder(postgresConnectionString);
                if (!System.Text.RegularExpressions.Regex.IsMatch(settings.Database ?? "", "^prista_sso_test_[a-f0-9]{32}$"))
                    throw new InvalidOperationException("Relational contract tests require their own disposable database.");
                options.UseNpgsql(postgresConnectionString);
            }
            var dbOptions = options.Options;
            builder.Services.AddScoped(_ => new AppDbContext(dbOptions));
            var app = builder.Build();
            if (purchasedHandler is not null) purchasedHandler.Consume = async raw =>
            {
                await using var callbackScope = app.Services.CreateAsyncScope();
                var service = callbackScope.ServiceProvider.GetRequiredService<PurchasedAppService>();
                return await service.ConsumeTicket(5, raw, "ensure_account", default) ?? await service.ConsumeTicket(5, raw, "status", default);
            };
            var methods = new ConcurrentQueue<string>();
            var toolCalls = new ConcurrentQueue<string>();
            var responses = new ConcurrentQueue<(string Method, int Status)>();
            app.Use(async (context, next) =>
            {
                string? methodName = null;
                if (context.Request.Path == "/mcp" && context.Request.Method == "POST")
                {
                    context.Request.EnableBuffering();
                    using var reader = new StreamReader(context.Request.Body, leaveOpen: true);
                    var body = await reader.ReadToEndAsync(); context.Request.Body.Position = 0;
                    try { using var doc = JsonDocument.Parse(body); if (doc.RootElement.TryGetProperty("method", out var method)) { methodName = method.GetString(); methods.Enqueue(methodName!);
                        if (methodName == "tools/call" && doc.RootElement.TryGetProperty("params", out var parameters)) toolCalls.Enqueue(parameters.GetRawText());
                    } } catch (JsonException) { }
                }
                await next();
                if (methodName is not null) responses.Enqueue((methodName, context.Response.StatusCode));
            });
            app.UsePresentation();
            var admin = new TenantUser { UserId = 1, TenantId = 1, UserName = "admin@example.com", FirstName = "Admin", DisplayName = "Admin", IsActive = true, IsAdmin = true };
            var user = new TenantUser { UserId = 2, TenantId = 2, UserName = "user@example.com", FirstName = "User", DisplayName = "User", IsActive = true };
            await using (var scope = app.Services.CreateAsyncScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                if (postgresConnectionString is null) db.TenantUsers.AddRange(admin, user);
                else
                {
                    await db.Database.EnsureCreatedAsync();
                    db.Tenants.Add(new Tenant { TenantId = 2, TenantTypeId = 1, CountryId = 1, TenantGuid = Guid.NewGuid(),
                        ContactName = "Test", Email = "test@example.test", Name = "Test", Slug = "contract-test", IsActive = true,
                        Dbserver = "test-only", Dbname = "test-only", Dbusername = "test-only", Dbpassword = "test-only" });
                    admin.CreatedOn = DateTime.UtcNow; user.CreatedOn = DateTime.UtcNow;
                    var storedAdmin = await db.TenantUsers.SingleAsync(x => x.UserId == admin.UserId);
                    var storedUser = await db.TenantUsers.SingleAsync(x => x.UserId == user.UserId);
                    db.Entry(storedAdmin).CurrentValues.SetValues(admin); db.Entry(storedUser).CurrentValues.SetValues(user);
                    admin = storedAdmin; user = storedUser;
                }
                db.LoginActivities.AddRange(new LoginActivity { LoginActivityId = 11, User = admin }, new LoginActivity { LoginActivityId = 22, User = user });
                var category = postgresConnectionString is null ? new ProductCategory { ProductCategoryId = 1, Title = "Sensors", IsActive = true }
                    : await db.ProductCategories.SingleAsync(x => x.ProductCategoryId == 1);
                if (postgresConnectionString is null) db.ProductCategories.Add(category);
                db.Products.Add(new Product { ProductId = 1, Title = "MCP Sensor", ProductCategory = category, Whatisit = "Sensor", Whereisused = "Testing", KeyFeatures = "Test", IsActive = true });
                await db.SaveChangesAsync();
            }
            await using var tokenScope = app.Services.CreateAsyncScope();
            var tokens = tokenScope.ServiceProvider.GetRequiredService<ITokenService>();
            await app.StartAsync();
            var host = new Host(app, new HttpClient { BaseAddress = new Uri($"http://127.0.0.1:{port}"), Timeout = TimeSpan.FromSeconds(60) }, tokens.CreateToken(admin, ["Admin"], 11), tokens.CreateToken(user, ["User"], 22));
            host.McpMethods = methods;
            host.McpToolCalls = toolCalls;
            host.McpResponses = responses;
            return host;
        }
        public HttpRequestMessage Request(object payload, string token)
        {
            var request = new HttpRequestMessage(HttpMethod.Post, "/mcp") { Content = JsonContent.Create(payload) };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            request.Headers.Accept.ParseAdd("application/json, text/event-stream");
            request.Headers.Add("MCP-Protocol-Version", "2025-11-25");
            return request;
        }
        public async Task<JsonElement> Rpc(object payload, string token)
        {
            using var request = Request(payload, token); using var response = await client.SendAsync(request);
            var body = await response.Content.ReadAsStringAsync();
            Assert.True(response.IsSuccessStatusCode, $"{response.StatusCode}: {body}");
            var json = body.StartsWith("event:") || body.StartsWith("data:") ? string.Join('\n', body.Split('\n').Where(x => x.StartsWith("data:")).Select(x => x[5..].Trim())) : body;
            return JsonDocument.Parse(json).RootElement.Clone();
        }
        public async Task<JsonObject> Tool(string name, object arguments, string? token = null, bool expectError = false)
        {
            var response = await Rpc(new { jsonrpc = "2.0", id = 3, method = "tools/call", @params = new { name, arguments } }, token ?? userToken);
            Assert.False(response.TryGetProperty("error", out _), response.ToString());
            var result = response.GetProperty("result");
            Assert.True(expectError == (result.TryGetProperty("isError", out var error) && error.GetBoolean()),
                "Unexpected MCP tool status for " + name + ": " + result.GetRawText().Replace(token ?? userToken, "[redacted]"));
            return JsonNode.Parse(result.GetProperty("content")[0].GetProperty("text").GetString()!)!.AsObject();
        }
        public async Task<bool> ToolFailed(string name, object arguments)
        {
            var response = await Rpc(new { jsonrpc = "2.0", id = 4, method = "tools/call", @params = new { name, arguments } }, userToken);
            return response.TryGetProperty("error", out _) || (response.GetProperty("result").TryGetProperty("isError", out var error) && error.GetBoolean());
        }
        public async Task<JsonObject> Execute(string actionName, object input, Guid? executionId = null, string? token = null)
        {
            var response = await Rpc(new { jsonrpc = "2.0", id = 5, method = "tools/call", @params = new { name = "execute_action", arguments = new { actionName, executionId = executionId ?? Guid.NewGuid(), input } } }, token ?? userToken);
            Assert.False(response.TryGetProperty("error", out _), response.ToString());
            var result = response.GetProperty("result");
            var text = result.GetProperty("content")[0].GetProperty("text").GetString()!;
            Assert.True(text.StartsWith('{'), text);
            return JsonNode.Parse(text)!.AsObject();
        }
        public async ValueTask DisposeAsync()
        {
            var root = DataRoot;
            client.Dispose(); await app.StopAsync(); await app.DisposeAsync();
            try { Directory.Delete(root, recursive: true); } catch (IOException) { /* Runtime shutdown can briefly retain file handles on Windows. */ }
        }
        private static int FreePort() { var listener = new TcpListener(IPAddress.Loopback, 0); listener.Start(); var port = ((IPEndPoint)listener.LocalEndpoint).Port; listener.Stop(); return port; }
    }
}
