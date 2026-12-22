using System.Net;
using System.Net.Sockets;
using System.Net.WebSockets;
using System.Security.Claims;
using System.Text.Json;
using API.Controllers;
using API.Data;
using API.Models;
using API.Presentation.Mcp;
using API.Services;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit;

namespace API.IntegrationTests;

public class HarnessTests
{
    [Fact]
    public async Task Warmup_requires_an_active_owner_and_never_issues_a_browser_ticket()
    {
        await using var services = StorageServices();
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.TenantUsers.Add(new TenantUser { UserId = 4, TenantId = 2, FirstName = "Test", DisplayName = "Test", UserName = "warm@example.test", IsActive = true });
        db.LoginActivities.Add(new LoginActivity { LoginActivityId = 12, UserId = 4 });
        await db.SaveChangesAsync();
        var provider = new FakeRuntime(new Uri("http://127.0.0.1:1"));
        var options = Options.Create(new HarnessOptions { GatewayUrl = $"http://localhost:{FreePort()}" });
        var access = new HarnessAccessStore(TimeProvider.System);
        var gateway = new HarnessGateway(provider, access, services.GetRequiredService<IServiceScopeFactory>(), options, NullLogger<HarnessGateway>.Instance);
        await gateway.StartAsync(default);
        try
        {
            var controller = new HarnessController(provider, access, gateway, db, options, new McpTaskActivityStore())
            {
                ControllerContext = new() { HttpContext = new DefaultHttpContext() }
            };
            Assert.IsType<UnauthorizedResult>(await controller.Warmup(default));
            controller.HttpContext.User = new ClaimsPrincipal(new ClaimsIdentity([
                new Claim(ClaimTypes.NameIdentifier, "4"), new Claim("sessionId", "12"),
                new Claim("exp", DateTimeOffset.UtcNow.AddHours(1).ToUnixTimeSeconds().ToString())], "test"));
            var response = Assert.IsType<OkObjectResult>(await controller.Warmup(default));
            var json = JsonSerializer.SerializeToElement(response.Value);
            Assert.Equal("ready", json.GetProperty("state").GetString());
            Assert.False(json.TryGetProperty("entryUrl", out _));
            Assert.Equal("no-store", controller.Response.Headers.CacheControl.ToString());
            db.LoginActivities.Single().IsRevoked = true;
            await db.SaveChangesAsync();
            Assert.IsType<UnauthorizedResult>(await controller.Warmup(default));
        }
        finally { await gateway.StopAsync(default); }
    }

    [Fact]
    public void Bootstrap_tickets_are_single_use_scoped_expiring_and_revocable()
    {
        var clock = new Clock();
        var store = new HarnessAccessStore(clock);
        var grant = new HarnessAccess(new(1, 10), 100, clock.GetUtcNow().UtcDateTime.AddHours(1), "runtime-a");
        var ticket = store.Issue(grant);
        Assert.Null(store.Exchange(ticket, "runtime-b"));
        ticket = store.Issue(grant);
        var session = store.Exchange(ticket, "runtime-a");
        Assert.NotNull(session);
        Assert.Null(store.Exchange(ticket, "runtime-a"));
        Assert.Null(store.Resolve(session, "runtime-b"));
        Assert.Equal(grant, store.Resolve(session, "runtime-a"));
        store.Revoke(100);
        Assert.Null(store.Resolve(session, "runtime-a"));
        ticket = store.Issue(grant);
        clock.Advance(TimeSpan.FromSeconds(61));
        Assert.Null(store.Exchange(ticket, "runtime-a"));
    }

    [Fact]
    public async Task Gateway_isolates_users_strips_app_cookies_and_authorizes_sockets_and_logout()
    {
        var upstreamBuilder = WebApplication.CreateSlimBuilder();
        upstreamBuilder.WebHost.UseUrls($"http://127.0.0.1:{FreePort()}");
        await using var upstream = upstreamBuilder.Build();
        upstream.UseWebSockets();
        upstream.Run(async context =>
        {
            if (context.Request.Path == "/upload")
            {
                context.Response.ContentType = "application/octet-stream";
                await context.Request.Body.CopyToAsync(context.Response.Body);
                return;
            }
            if (context.WebSockets.IsWebSocketRequest)
            {
                using var socket = await context.WebSockets.AcceptWebSocketAsync();
                var buffer = new byte[100];
                try
                {
                    while (socket.State == WebSocketState.Open)
                    {
                        var result = await socket.ReceiveAsync(buffer.AsMemory(), context.RequestAborted);
                        if (result.MessageType == WebSocketMessageType.Close) break;
                        await socket.SendAsync(buffer.AsMemory(0, result.Count), result.MessageType, true, context.RequestAborted);
                    }
                }
                catch (WebSocketException) { }
                return;
            }
            context.Response.Headers.Append("Set-Cookie", "upstream-secret=hidden");
            await context.Response.WriteAsync(context.Request.Headers.Cookie + "|" + context.Request.Headers.Authorization + "|" + context.Request.Path);
        });
        await upstream.StartAsync();
        var provider = new FakeRuntime(new Uri(upstream.Urls.Single()));
        var clock = TimeProvider.System;
        var store = new HarnessAccessStore(clock);
        var services = new ServiceCollection();
        // Shared database options across validation scopes.
        var dbOptions = new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase("gateway-" + Guid.NewGuid()).Options;
        services.AddScoped(_ => new AppDbContext(dbOptions));
        await using var serviceProvider = services.BuildServiceProvider();
        using (var scope = serviceProvider.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            for (var id = 1; id <= 2; id++)
            {
                db.TenantUsers.Add(new TenantUser { UserId = id, TenantId = id, FirstName = "Test", DisplayName = "Test", UserName = $"{id}@example.test", IsActive = true });
                db.LoginActivities.Add(new LoginActivity { LoginActivityId = id, UserId = id });
            }
            await db.SaveChangesAsync();
        }
        var url = $"http://localhost:{FreePort()}";
        var options = Options.Create(new HarnessOptions { GatewayUrl = url, ParentOrigins = ["http://localhost:4200"] });
        var gateway = new HarnessGateway(provider, store, serviceProvider.GetRequiredService<IServiceScopeFactory>(), options, NullLogger<HarnessGateway>.Instance);
        await gateway.StartAsync(default);
        try
        {
            var runtimeA = await provider.StartAsync(new(1, 1), default);
            var runtimeB = await provider.StartAsync(new(2, 2), default);
            var cookies = new CookieContainer();
            using var client = new HttpClient(new HttpClientHandler { CookieContainer = cookies, AllowAutoRedirect = false });
            var access = new HarnessAccess(new(1, 1), 1, DateTime.UtcNow.AddMinutes(10), runtimeA.Id);
            var ticket = store.Issue(access);
            var bootstrap = $"{url}/s/{runtimeA.Id}/?ticket={ticket}";
            using var badHost = new HttpRequestMessage(HttpMethod.Get, bootstrap);
            badHost.Headers.Host = $"untrusted.example:{new Uri(url).Port}";
            Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(badHost)).StatusCode);
            using var badOrigin = new HttpRequestMessage(HttpMethod.Get, bootstrap);
            badOrigin.Headers.Add("Origin", "https://untrusted.example");
            Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(badOrigin)).StatusCode);
            Assert.Equal(HttpStatusCode.Found, (await client.GetAsync(bootstrap)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(bootstrap)).StatusCode);
            cookies.Add(new Uri(url), new Cookie("prista_access", "do-not-forward", "/"));
            using var response = await client.GetAsync($"{url}/s/{runtimeA.Id}/assets/test.js");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal("||/assets/test.js", await response.Content.ReadAsStringAsync());
            Assert.False(response.Headers.Contains("Set-Cookie"));
            using var upload = new HttpRequestMessage(HttpMethod.Post, $"{url}/s/{runtimeA.Id}/upload")
            { Content = new ByteArrayContent([0, 1, 2, 255]) };
            upload.Headers.Add("Origin", url);
            using var downloaded = await client.SendAsync(upload);
            Assert.Equal(new byte[] { 0, 1, 2, 255 }, await downloaded.Content.ReadAsByteArrayAsync());
            Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync($"{url}/s/{runtimeB.Id}/")).StatusCode);
            using var crossOrigin = new HttpRequestMessage(HttpMethod.Post, $"{url}/s/{runtimeA.Id}/api/test");
            crossOrigin.Headers.Add("Origin", "http://untrusted.example");
            Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(crossOrigin)).StatusCode);
            using var socket = new ClientWebSocket();
            socket.Options.Cookies = cookies;
            socket.Options.SetRequestHeader("Origin", url);
            await socket.ConnectAsync(new Uri($"ws://localhost:{new Uri(url).Port}/s/{runtimeA.Id}/api/remote.mux"), default);
            await socket.SendAsync("ping"u8.ToArray().AsMemory(), WebSocketMessageType.Text, true, default);
            var buffer = new byte[100];
            var echo = await socket.ReceiveAsync(buffer.AsMemory(), default);
            Assert.Equal("ping", System.Text.Encoding.UTF8.GetString(buffer, 0, echo.Count));
            using (var scope = serviceProvider.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                (await db.LoginActivities.SingleAsync(x => x.LoginActivityId == 1)).IsRevoked = true;
                await db.SaveChangesAsync();
            }
            Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync($"{url}/s/{runtimeA.Id}/")).StatusCode);
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(15));
            try
            {
                var closed = await socket.ReceiveAsync(buffer.AsMemory(), timeout.Token);
                Assert.Equal(WebSocketMessageType.Close, closed.MessageType);
            }
            catch (WebSocketException) { /* The gateway aborts the revoked transport. */ }
        }
        finally { await gateway.StopAsync(default); await upstream.StopAsync(); }
    }

    [Fact]
    public async Task Missing_runtime_dependency_returns_actionable_status()
    {
        await using var services = StorageServices();
        using var provider = new LocalHarnessRuntimeProvider(Options.Create(new HarnessOptions { RuntimeScript = "missing.js" }), Environment(), NullLogger<LocalHarnessRuntimeProvider>.Instance, StateStore(services));
        Assert.Equal("unavailable", provider.Status(new(1, 1)).State);
        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() => provider.StartAsync(new(1, 1), default));
        Assert.Contains("setup-harness", exception.Message);
    }

    [Fact]
    public async Task Occupied_gateway_port_reports_unavailable_without_crashing_the_api()
    {
        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        try
        {
            await using var services = new ServiceCollection().BuildServiceProvider();
            var options = Options.Create(new HarnessOptions { GatewayUrl = $"http://127.0.0.1:{((IPEndPoint)listener.LocalEndpoint).Port}" });
            var gateway = new HarnessGateway(new FakeRuntime(new Uri("http://127.0.0.1:1")), new HarnessAccessStore(TimeProvider.System),
                services.GetRequiredService<IServiceScopeFactory>(), options, NullLogger<HarnessGateway>.Instance);
            await gateway.StartAsync(default);
            Assert.False(gateway.IsReady);
            await gateway.StopAsync(default);
        }
        finally { listener.Stop(); }
    }

    [HarnessInstalledFact]
    public async Task Official_runtime_launches_once_per_user_serves_ui_and_survives_restart()
    {
        var dataRoot = Path.Combine(RepoRoot, ".codex-build", "harness-" + Guid.NewGuid().ToString("N"));
        var options = Options.Create(new HarnessOptions
        {
            RuntimeScript = Path.Combine(RepoRoot, "tools/deepseek-harness/node_modules/@deepseek-ai/dsh/lib/bin.js"),
            DataDirectory = dataRoot, StartupSeconds = 90, GatewayUrl = $"http://localhost:{FreePort()}"
        });
        var clock = new Clock();
        await using var services = StorageServices();
        var stateStore = StateStore(services);
        using var provider = new LocalHarnessRuntimeProvider(options, Environment(), NullLogger<LocalHarnessRuntimeProvider>.Instance, stateStore, clock);
        await provider.StartAsync(default);
        try
        {
            var launches = await Task.WhenAll(Enumerable.Range(0, 3).Select(_ => provider.StartAsync(new(1, 1), default)));
            Assert.All(launches, runtime => Assert.Same(launches[0], runtime));
            var runtime = launches[0];
            using var response = await runtime.Client.GetAsync(runtime.Address);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var html = await response.Content.ReadAsStringAsync();
            Assert.Contains("<html", html);
            Assert.Contains("__DSH_BOOT__", html);
            var script = System.Text.RegularExpressions.Regex.Match(html, "src=\"(\\./assets/[^\"]+)\"").Groups[1].Value;
            Assert.NotEmpty(script);
            Assert.Equal(HttpStatusCode.OK, (await runtime.Client.GetAsync(new Uri(runtime.Address, script))).StatusCode);
            Assert.Equal("ready", provider.Status(new(1, 1)).State);
            var other = await provider.StartAsync(new(2, 2), default);
            Assert.NotEqual(runtime.Id, other.Id);
            Assert.NotEqual(runtime.Address, other.Address);
            var missingNodeOptions = Options.Create(new HarnessOptions
            {
                RuntimeScript = options.Value.RuntimeScript, DataDirectory = dataRoot,
                NodeExecutable = Path.Combine(dataRoot, "missing-node.exe")
            });
            using var missingNode = new LocalHarnessRuntimeProvider(missingNodeOptions, Environment(), NullLogger<LocalHarnessRuntimeProvider>.Instance, stateStore);
            var failure = await Assert.ThrowsAsync<InvalidOperationException>(() => missingNode.StartAsync(new(3, 3), default));
            Assert.Contains("Node.js could not start", failure.Message);
            Assert.Equal("failed", missingNode.Status(new(3, 3)).State);

            var failedProcessOptions = Options.Create(new HarnessOptions
            {
                // Node loads JSON then exits, simulating a runtime that dies before readiness.
                RuntimeScript = Path.Combine(RepoRoot, "tools/deepseek-harness/package.json"), DataDirectory = dataRoot
            });
            using var failedProcess = new LocalHarnessRuntimeProvider(failedProcessOptions, Environment(), NullLogger<LocalHarnessRuntimeProvider>.Instance, stateStore);
            await Assert.ThrowsAsync<InvalidOperationException>(() => failedProcess.StartAsync(new(4, 4), default));
            Assert.Equal("failed", failedProcess.Status(new(4, 4)).State);
            await VerifyOfficialGateway(provider, runtime, options);
            var marker = Path.Combine(dataRoot, "1", "1", "workspace", "persistence.txt");
            await File.WriteAllTextAsync(marker, "preserved");
            var attachment = Path.Combine(dataRoot, "1", "1", "home", "attachments", "v1", "objects", "ab", "readonly-object");
            Directory.CreateDirectory(Path.GetDirectoryName(attachment)!);
            await File.WriteAllBytesAsync(attachment, [0, 255, 42]);
            File.SetAttributes(attachment, File.GetAttributes(attachment) | FileAttributes.ReadOnly);
            await provider.StopAsync(new(1, 1), default);
            File.Delete(marker);
            var restarted = await provider.StartAsync(new(1, 1), default);
            Assert.Equal("preserved", await File.ReadAllTextAsync(marker));
            Assert.Equal(new byte[] { 0, 255, 42 }, await File.ReadAllBytesAsync(attachment));
            Assert.True((File.GetAttributes(attachment) & FileAttributes.ReadOnly) != 0);
            Assert.Equal(runtime.Id, restarted.Id);
            Assert.Equal(HttpStatusCode.OK, (await restarted.Client.GetAsync(restarted.Address)).StatusCode);
            clock.Advance(TimeSpan.FromMinutes(31));
            using (provider.Touch(new(2, 2)))
            {
                clock.Advance(TimeSpan.FromMinutes(31));
                await provider.StopIdleAsync(default);
                Assert.Equal("stopped", provider.Status(new(1, 1)).State);
                Assert.Equal("ready", provider.Status(new(2, 2)).State);
            }
        }
        finally { await provider.StopAsync(default); }
    }

    private static async Task VerifyOfficialGateway(IHarnessRuntimeProvider provider, HarnessRuntimeConnection runtime, IOptions<HarnessOptions> options)
    {
        var dbOptions = new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase("official-gateway-" + Guid.NewGuid()).Options;
        await using var services = new ServiceCollection().AddScoped(_ => new AppDbContext(dbOptions)).BuildServiceProvider();
        using (var scope = services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.TenantUsers.Add(new TenantUser { UserId = 1, TenantId = 1, FirstName = "Test", DisplayName = "Test", UserName = "test@example.test", IsActive = true });
            db.LoginActivities.Add(new LoginActivity { LoginActivityId = 1, UserId = 1 });
            await db.SaveChangesAsync();
        }
        var store = new HarnessAccessStore(TimeProvider.System);
        var gateway = new HarnessGateway(provider, store, services.GetRequiredService<IServiceScopeFactory>(), options, NullLogger<HarnessGateway>.Instance);
        await gateway.StartAsync(default);
        try
        {
            var ticket = store.Issue(new(new(1, 1), 1, DateTime.UtcNow.AddMinutes(10), runtime.Id));
            var browserCookies = new CookieContainer();
            using var client = new HttpClient(new HttpClientHandler { CookieContainer = browserCookies, AllowAutoRedirect = true });
            var root = new Uri($"{options.Value.GatewayUrl}/s/{runtime.Id}/");
            var html = await client.GetStringAsync(new Uri(root, "?ticket=" + ticket));
            Assert.Contains("__DSH_BOOT__", html);
            Assert.DoesNotContain("?token=", html);
            Assert.Contains("<title>PristaTech Harness</title>", html);
            Assert.Contains("<link rel=\"manifest\" crossorigin=\"use-credentials\"", html);
            Assert.DoesNotContain("<title>DeepSeek Harness</title>", html);
            foreach (var icon in new[] { "favicon.svg", "favicon-dark.svg" })
            {
                var logo = await client.GetStringAsync(new Uri(root, icon));
                Assert.Contains("aria-label=\"Prista logo\"", logo);
                Assert.Contains("#ff1a1a", logo);
            }
            var manifest = await client.GetStringAsync(new Uri(root, "manifest.webmanifest"));
            Assert.Contains("PristaTech Harness", manifest);
            Assert.DoesNotContain("DeepSeek Harness", manifest);
            var pluginUrls = System.Text.RegularExpressions.Regex.Matches(html, "(?:src|href)=\"([^\"]*plugins/[^\"]+)\"")
                .Select(match => WebUtility.HtmlDecode(match.Groups[1].Value)).Distinct().ToArray();
            Assert.NotEmpty(pluginUrls);
            var brandSeen = false;
            var titleSeen = false;
            foreach (var pluginUrl in pluginUrls)
            {
                using var pluginResponse = await client.GetAsync(new Uri(root, pluginUrl));
                pluginResponse.EnsureSuccessStatusCode();
                var plugin = await pluginResponse.Content.ReadAsStringAsync();
                if (pluginUrl.Contains("dsh-client-ui-brand-official/client.js"))
                {
                    Assert.Contains("function PristaMark", plugin);
                    Assert.Contains("conversation.hero.brand.mark", plugin);
                    Assert.DoesNotContain("function OfficialBrandMark", plugin);
                    Assert.Contains("PristaTech Harness", plugin);
                    Assert.Null(pluginResponse.Headers.ETag);
                    brandSeen = true;
                }
                if (pluginUrl.Contains("dsh-client-ui-layout/client.js"))
                {
                    Assert.Contains("const productTitle = \"PristaTech Harness\";", plugin);
                    Assert.DoesNotContain("const productTitle = \"DeepSeek Harness\";", plugin);
                    titleSeen = true;
                }
                if (pluginUrl.Contains("dsh-client-ui-chat/client.js"))
                {
                    Assert.Contains("\"message.turnProcess.took\": \"Response finished in \"", plugin);
                    Assert.DoesNotContain("\"message.turnProcess.took\": \"Completed in \"", plugin);
                }
            }
            Assert.True(brandSeen, "The real client boot graph must load the Prista brand module.");
            Assert.True(titleSeen, "The real client boot graph must load the branded workspace title.");
            var script = System.Text.RegularExpressions.Regex.Match(html, "src=\"(\\./assets/[^\"]+)\"").Groups[1].Value;
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(new Uri(root, script))).StatusCode);
            using var invalidRpc = new HttpRequestMessage(HttpMethod.Post, new Uri(root, "api/session/modelCatalog"))
            { Content = new StringContent("{}", System.Text.Encoding.UTF8, "application/json") };
            invalidRpc.Headers.Add("Origin", options.Value.GatewayUrl);
            using var rpc = await client.SendAsync(invalidRpc);
            // A real Harness RPC validation error proves the forwarded request was
            // authenticated by Harness instead of rejected by its token fence.
            Assert.Equal(HttpStatusCode.OK, rpc.StatusCode);
            Assert.Contains("gateway/bad-request", await rpc.Content.ReadAsStringAsync());
            using var modelRequest = new HttpRequestMessage(HttpMethod.Post, new Uri(root, "api/session/modelCatalog"))
            {
                Content = System.Net.Http.Json.JsonContent.Create(new { type = "client-request", rpcId = "model-catalog-test", method = "session/modelCatalog", payload = new { args = new { } } })
            };
            modelRequest.Headers.Add("Origin", options.Value.GatewayUrl);
            using var modelDeadline = new CancellationTokenSource(TimeSpan.FromSeconds(3));
            using var models = await client.SendAsync(modelRequest, modelDeadline.Token);
            models.EnsureSuccessStatusCode();
            using var modelCatalog = JsonDocument.Parse(await models.Content.ReadAsStringAsync(modelDeadline.Token));
            Assert.True(modelCatalog.RootElement.GetProperty("result").GetProperty("ok").GetBoolean());
            // Exercise the official multiplexed connection as well as HTTP RPC.
            // Reconnecting must reuse the application grant, not expose a dsh token.
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(15));
            var socketUrl = new UriBuilder(new Uri(root, "api/remote.mux")) { Scheme = "ws" }.Uri;
            for (var attempt = 0; attempt < 2; attempt++)
            {
                using var socket = new ClientWebSocket();
                socket.Options.Cookies = browserCookies;
                socket.Options.SetRequestHeader("Origin", options.Value.GatewayUrl);
                await socket.ConnectAsync(socketUrl, timeout.Token);
                Assert.Equal(WebSocketState.Open, socket.State);
                // Opening a socket is insufficient: the browser cannot load models
                // until the forwarded-event generation receives its ready frame.
                var streamId = Guid.NewGuid().ToString();
                var open = JsonSerializer.SerializeToUtf8Bytes(new { type = "open", streamId, endpoint = "$events", payload = new { args = new { } } });
                using var readyDeadline = new CancellationTokenSource(TimeSpan.FromSeconds(3));
                await socket.SendAsync(open.AsMemory(), WebSocketMessageType.Text, true, readyDeadline.Token);
                using var frame = new MemoryStream();
                var buffer = new byte[8192];
                ValueWebSocketReceiveResult received;
                do
                {
                    received = await socket.ReceiveAsync(buffer.AsMemory(), readyDeadline.Token);
                    Assert.Equal(WebSocketMessageType.Text, received.MessageType);
                    frame.Write(buffer, 0, received.Count);
                } while (!received.EndOfMessage);
                using var ready = JsonDocument.Parse(frame.ToArray());
                Assert.Equal("item", ready.RootElement.GetProperty("type").GetString());
                Assert.Equal(streamId, ready.RootElement.GetProperty("streamId").GetString());
                Assert.Equal("ready", ready.RootElement.GetProperty("value").GetProperty("type").GetString());
                socket.Abort();
            }
        }
        finally { await gateway.StopAsync(default); }
    }

    internal static string RepoRoot
    {
        get
        {
            for (var directory = new DirectoryInfo(AppContext.BaseDirectory); directory is not null; directory = directory.Parent)
                if (File.Exists(Path.Combine(directory.FullName, "tools", "deepseek-harness", "package.json")))
                    return directory.FullName;
            throw new DirectoryNotFoundException("Could not locate the repository's Harness runtime package.");
        }
    }
    private static ServiceProvider StorageServices()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase("harness-storage-" + Guid.NewGuid()).Options;
        return new ServiceCollection()
            .AddSingleton<Microsoft.AspNetCore.DataProtection.IDataProtectionProvider>(new Microsoft.AspNetCore.DataProtection.EphemeralDataProtectionProvider())
            .AddScoped(_ => new AppDbContext(options)).AddScoped<DatabaseObjectStore>().BuildServiceProvider();
    }
    private static HarnessStateStore StateStore(IServiceProvider services) => new(services.GetRequiredService<IServiceScopeFactory>());
    private static IWebHostEnvironment Environment() => new TestEnvironment { ContentRootPath = RepoRoot };
    private static int FreePort() { var listener = new TcpListener(IPAddress.Loopback, 0); listener.Start(); var port = ((IPEndPoint)listener.LocalEndpoint).Port; listener.Stop(); return port; }
    private sealed class Clock : TimeProvider
    {
        private DateTimeOffset _now = DateTimeOffset.UtcNow;
        public override DateTimeOffset GetUtcNow() => _now;
        public void Advance(TimeSpan duration) => _now += duration;
    }
    private sealed class TestEnvironment : IWebHostEnvironment
    {
        public string ApplicationName { get; set; } = "HarnessTests";
        public string EnvironmentName { get; set; } = "Development";
        public string ContentRootPath { get; set; } = "";
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
        public string WebRootPath { get; set; } = "";
        public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
    }
    private sealed class FakeRuntime(Uri address) : IHarnessRuntimeProvider
    {
        private readonly Dictionary<HarnessOwner, HarnessRuntimeConnection> _connections = new();
        public HarnessRuntimeStatus Status(HarnessOwner owner) => new("ready");
        public Task<HarnessRuntimeConnection> StartAsync(HarnessOwner owner, CancellationToken cancellationToken)
        {
            if (!_connections.TryGetValue(owner, out var connection)) _connections[owner] = connection = new(Guid.NewGuid().ToString("N"), address, new HttpClient(), new CookieContainer());
            return Task.FromResult(connection);
        }
        public Task StopAsync(HarnessOwner owner, CancellationToken cancellationToken) => Task.CompletedTask;
        public IDisposable Touch(HarnessOwner owner) => new MemoryStream();
    }
}

public sealed class HarnessInstalledFactAttribute : FactAttribute
{
    public HarnessInstalledFactAttribute()
    {
        if (!File.Exists(Path.Combine(HarnessTests.RepoRoot, "tools/deepseek-harness/node_modules/@deepseek-ai/dsh/lib/bin.js")))
            Skip = "Run tools/setup-harness.ps1 to install the official runtime before this smoke test.";
    }
}
