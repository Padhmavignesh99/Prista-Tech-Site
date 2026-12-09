using System.Net;
using System.Net.WebSockets;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit;

namespace API.IntegrationTests;

public sealed class HarnessGatewayLatencyTests
{
    [Theory]
    [InlineData(false, false)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public async Task Chat_traffic_does_not_wait_for_database_persistence(bool webSocket, bool streaming)
    {
        var finishResponse = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var builder = WebApplication.CreateSlimBuilder();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        await using var upstream = builder.Build();
        upstream.UseWebSockets();
        upstream.Run(async context =>
        {
            if (context.WebSockets.IsWebSocketRequest)
            {
                using var socket = await context.WebSockets.AcceptWebSocketAsync();
                await socket.SendAsync("ready"u8.ToArray().AsMemory(), WebSocketMessageType.Text, true, context.RequestAborted);
                var buffer = new byte[64];
                try { await socket.ReceiveAsync(buffer.AsMemory(), context.RequestAborted); }
                catch (WebSocketException) { }
            }
            else
            {
                context.Response.ContentType = streaming ? "text/event-stream" : "text/plain";
                await context.Response.WriteAsync("models-ready\n");
                await context.Response.Body.FlushAsync();
                if (streaming) await finishResponse.Task.WaitAsync(context.RequestAborted);
            }
        });
        await upstream.StartAsync();
        var provider = new SlowStorageRuntime(new Uri(upstream.Urls.Single()));
        var options = new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options;
        await using var services = new ServiceCollection().AddScoped(_ => new AppDbContext(options)).BuildServiceProvider();
        await using (var scope = services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.TenantUsers.Add(new TenantUser { UserId = 1, TenantId = 1, FirstName = "Test", DisplayName = "Test", UserName = "test@example.test", IsActive = true });
            db.LoginActivities.Add(new LoginActivity { LoginActivityId = 1, UserId = 1 });
            await db.SaveChangesAsync();
        }
        // Reserve a loopback port without assuming the development gateway is stopped.
        var listener = new System.Net.Sockets.TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        var port = ((IPEndPoint)listener.LocalEndpoint).Port;
        listener.Stop();
        var origin = $"http://localhost:{port}";
        var store = new HarnessAccessStore(TimeProvider.System);
        var gateway = new HarnessGateway(provider, store, services.GetRequiredService<IServiceScopeFactory>(),
            Options.Create(new HarnessOptions { GatewayUrl = origin }), NullLogger<HarnessGateway>.Instance);
        await gateway.StartAsync(default);
        var cookies = new CookieContainer();
        using var client = new HttpClient(new HttpClientHandler { CookieContainer = cookies, AllowAutoRedirect = false });
        var root = new Uri($"{origin}/s/{provider.Connection.Id}/");
        try
        {
            var ticket = store.Issue(new(new(1, 1), 1, DateTime.UtcNow.AddMinutes(5), provider.Connection.Id));
            using var bootstrap = await client.GetAsync(new Uri(root, "?ticket=" + ticket));
            Assert.Equal(HttpStatusCode.Found, bootstrap.StatusCode);
            using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(3));
            if (webSocket)
            {
                using var socket = new ClientWebSocket();
                socket.Options.Cookies = cookies;
                socket.Options.SetRequestHeader("Origin", origin);
                await socket.ConnectAsync(new UriBuilder(new Uri(root, "api/remote.mux")) { Scheme = "ws" }.Uri, deadline.Token);
                var buffer = new byte[64];
                var received = await socket.ReceiveAsync(buffer.AsMemory(), deadline.Token);
                Assert.Equal("ready", System.Text.Encoding.UTF8.GetString(buffer, 0, received.Count));
                socket.Abort();
            }
            else
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(root, "api/session/modelCatalog")) { Content = new StringContent("{}") };
                request.Headers.Add("Origin", origin);
                using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, deadline.Token);
                using var reader = new StreamReader(await response.Content.ReadAsStreamAsync(deadline.Token));
                Assert.Equal("models-ready", await reader.ReadLineAsync(deadline.Token));
            }
            Assert.Equal(0, provider.PersistenceCalls);
        }
        finally
        {
            provider.ReleaseStorage.TrySetResult();
            finishResponse.TrySetResult();
            await gateway.StopAsync(default);
            await upstream.StopAsync();
            provider.Connection.Client.Dispose();
        }
    }

    private sealed class SlowStorageRuntime(Uri address) : IHarnessRuntimeProvider
    {
        public HarnessRuntimeConnection Connection { get; } = new(Guid.NewGuid().ToString("N"), address, new HttpClient(), new CookieContainer());
        public TaskCompletionSource ReleaseStorage { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
        public int PersistenceCalls;
        public HarnessRuntimeStatus Status(HarnessOwner owner) => new("ready");
        public Task<HarnessRuntimeConnection> StartAsync(HarnessOwner owner, CancellationToken cancellationToken) => Task.FromResult(Connection);
        public Task StopAsync(HarnessOwner owner, CancellationToken cancellationToken) => Task.CompletedTask;
        public IDisposable Touch(HarnessOwner owner) => new MemoryStream();
        public Task PersistAsync(HarnessOwner owner, CancellationToken cancellationToken)
        {
            Interlocked.Increment(ref PersistenceCalls);
            return ReleaseStorage.Task.WaitAsync(cancellationToken);
        }
    }
}
