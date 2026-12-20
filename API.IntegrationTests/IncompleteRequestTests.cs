using System.Net.Sockets;
using System.Text;
using API.Presentation.Composition;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Fact]
    public async Task Truncated_HTTP_request_closes_or_returns_400_and_the_API_continues_serving_requests()
    {
        await using var host = await Host.Start();
        var address = host.Client.BaseAddress!;
        using var socket = new TcpClient();
        await socket.ConnectAsync(address.Host, address.Port);
        await using var stream = socket.GetStream();
        var bytes = Encoding.ASCII.GetBytes($"POST /api/auth/login HTTP/1.1\r\nHost: {address.Authority}\r\nContent-Type: application/json\r\nContent-Length: 200\r\nConnection: close\r\n\r\n{{\"email\":");
        await stream.WriteAsync(bytes);
        socket.Client.Shutdown(SocketShutdown.Send);
        using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        using var reader = new StreamReader(stream);
        var response = await reader.ReadToEndAsync(deadline.Token);
        // Kestrel can abort the connection before a response can be sent after peer EOF.
        Assert.True(response.Length == 0 || response.StartsWith("HTTP/1.1 400", StringComparison.Ordinal), response);
        Assert.DoesNotContain("500 Internal Server Error", response);
        using var healthy = await host.Client.GetAsync("/health/live");
        healthy.EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task Malformed_request_preserves_400_and_returns_a_traceable_problem_when_client_is_connected()
    {
        using var services = new ServiceCollection().AddLogging().BuildServiceProvider();
        var context = new DefaultHttpContext { RequestServices = services, TraceIdentifier = "incomplete-request-test" };
        await using var body = new MemoryStream();
        context.Response.Body = body;
        var handler = new CommerceExceptionHandler(NullLogger<CommerceExceptionHandler>.Instance);
        Assert.True(await handler.TryHandleAsync(context, new BadHttpRequestException("Unexpected end of request content."), default));
        Assert.Equal(400, context.Response.StatusCode);
        using var problem = System.Text.Json.JsonDocument.Parse(body.ToArray());
        Assert.Equal(400, problem.RootElement.GetProperty("status").GetInt32());
        Assert.Equal("incomplete-request-test", problem.RootElement.GetProperty("traceId").GetString());
        Assert.EndsWith("/invalid-http-request", problem.RootElement.GetProperty("type").GetString());
    }

    [Fact]
    public async Task Disconnected_malformed_request_preserves_400_without_attempting_to_write_a_problem_body()
    {
        using var services = new ServiceCollection().AddLogging().BuildServiceProvider();
        using var aborted = new CancellationTokenSource();
        aborted.Cancel();
        var context = new DefaultHttpContext { RequestServices = services, RequestAborted = aborted.Token };
        await using var body = new MemoryStream();
        context.Response.Body = body;
        var handler = new CommerceExceptionHandler(NullLogger<CommerceExceptionHandler>.Instance);
        Assert.True(await handler.TryHandleAsync(context, new BadHttpRequestException("Unexpected end of request content."), default));
        Assert.Equal(400, context.Response.StatusCode);
        Assert.Equal(0, body.Length);
    }
}
