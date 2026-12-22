using System.Net;
using System.IO.Pipelines;
using System.Text;
using System.Text.Json;
using API.Presentation.Mcp;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public sealed class McpConnectionProbeTests
{
    private const string Token = "private-probe-test-token";
    private static McpConnectionProbe Probe(HttpMessageHandler handler)
    {
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(x => x.CreateClient("ApplicationMcp")).Returns(() => new HttpClient(handler, false));
        return new(factory.Object, Options.Create(new PristaMcpOptions()), NullLogger<McpConnectionProbe>.Instance);
    }

    private sealed class Handler(Func<HttpRequestMessage, JsonElement, HttpResponseMessage> respond) : HttpMessageHandler
    {
        public List<string> Methods { get; } = [];
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Assert.Equal("Bearer " + Token, request.Headers.Authorization!.ToString());
            Assert.True(request.Headers.Contains("X-Correlation-ID"));
            using var json = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(ct));
            Methods.Add(json.RootElement.GetProperty("method").GetString()!);
            return respond(request, json.RootElement);
        }
    }

    private static HttpResponseMessage Reply(JsonElement request, object result, bool sse = false)
    {
        var text = JsonSerializer.Serialize(new { jsonrpc = "2.0", id = request.GetProperty("id").GetInt32(), result });
        return new(HttpStatusCode.OK) { Content = new StringContent(sse
            ? "id: prime\ndata:\n\n: heartbeat\n\nevent: message\ndata: {\"jsonrpc\":\"2.0\",\"method\":\"notifications/tools/list_changed\"}\n\nevent: message\ndata: " + text + "\n\n"
            : text, Encoding.UTF8, sse ? "text/event-stream" : "application/json") };
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Probe_initializes_session_and_collects_paginated_tools_in_JSON_and_SSE(bool sse)
    {
        using var handler = new Handler((http, rpc) =>
        {
            var method = rpc.GetProperty("method").GetString();
            if (method == "initialize")
            {
                Assert.False(http.Headers.Contains("Mcp-Session-Id"));
                var response = Reply(rpc, new { protocolVersion = "2025-11-25" }, sse);
                response.Headers.Add("Mcp-Session-Id", "private-test-session");
                return response;
            }
            Assert.Equal("private-test-session", http.Headers.GetValues("Mcp-Session-Id").Single());
            Assert.Equal("2025-11-25", http.Headers.GetValues("MCP-Protocol-Version").Single());
            if (method == "notifications/initialized")
            {
                Assert.False(rpc.TryGetProperty("id", out _));
                return new(HttpStatusCode.Accepted);
            }
            var page2 = rpc.GetProperty("params").TryGetProperty("cursor", out var cursor);
            if (page2) Assert.Equal("page2", cursor.GetString());
            return Reply(rpc, new { tools = (page2 ? new[] { "execute_app_action", "get_app_execution" }
                : new[] { "list_purchased_apps", "inspect_app_action" }).Select(name => new { name }), nextCursor = page2 ? null : "page2" }, sse);
        });
        var status = await Probe(handler).Check(Token, default);
        Assert.Equal("connected", status.State);
        Assert.Equal(new[] { "initialize", "notifications/initialized", "tools/list", "tools/list" }, handler.Methods);
    }

    [Theory]
    [InlineData(401, "reauth_required")]
    [InlineData(403, "access_denied")]
    [InlineData(500, "prista_unavailable")]
    public async Task HTTP_failures_report_stage_status_and_safe_diagnostic_ID(int code, string expected)
    {
        using var handler = new Handler((_, _) => new((HttpStatusCode)code) { Content = new StringContent(Token) });
        var status = await Probe(handler).Check(Token, default);
        Assert.Equal(expected, status.State);
        Assert.Contains("initialize", status.Message);
        Assert.Contains($"HTTP {code}", status.Message);
        Assert.Contains("Diagnostic ID:", status.Message);
        Assert.DoesNotContain(Token, status.Message);
    }

    [Theory]
    [InlineData("{\"jsonrpc\":\"2.0\",\"id\":1,\"error\":{\"code\":-32603,\"message\":\"private-probe-test-token\"}}", "JSON-RPC error -32603")]
    [InlineData("{\"jsonrpc\":\"2.0\",\"id\":99,\"result\":{}}", "response ID")]
    [InlineData("{\"jsonrpc\":\"2.0\",\"id\":1,\"result\":{\"protocolVersion\":\"unknown\"}}", "unsupported MCP protocol")]
    [InlineData("{\"jsonrpc\":\"2.0\",\"id\":1,\"result\":[]}", "result object")]
    [InlineData("invalid", "Invalid or incomplete")]
    public async Task Protocol_failures_are_diagnostic_without_exposing_remote_content(string body, string detail)
    {
        using var handler = new Handler((_, _) => new(HttpStatusCode.OK) { Content = new StringContent(body, Encoding.UTF8, "application/json") });
        var status = await Probe(handler).Check(Token, default);
        Assert.NotEqual("connected", status.State);
        Assert.Contains(detail, status.Message);
        Assert.DoesNotContain(Token, status.Message);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Missing_tools_and_repeated_cursors_never_report_connected(bool repeatedCursor)
    {
        using var handler = new Handler((_, rpc) => rpc.GetProperty("method").GetString() switch
        {
            "initialize" => Reply(rpc, new { protocolVersion = "2025-11-25" }),
            "notifications/initialized" => new(HttpStatusCode.Accepted),
            _ => Reply(rpc, new { tools = Array.Empty<object>(), nextCursor = repeatedCursor ? "same" : null })
        });
        var status = await Probe(handler).Check(Token, default);
        Assert.Equal("configuration_error", status.State);
        Assert.Contains(repeatedCursor ? "repeated a cursor" : "Missing MCP tools", status.Message);
    }

    [Fact]
    public async Task SSE_result_is_consumed_before_the_server_closes_its_connection()
    {
        var pipe = new Pipe();
        using var handler = new Handler((_, rpc) =>
        {
            if (rpc.GetProperty("method").GetString() == "initialize") return Reply(rpc, new { protocolVersion = "2025-11-25" });
            if (rpc.GetProperty("method").GetString() == "notifications/initialized") return new(HttpStatusCode.Accepted);
            var body = JsonSerializer.Serialize(new { jsonrpc = "2.0", id = rpc.GetProperty("id").GetInt32(), result = new {
                tools = new[] { "list_purchased_apps", "inspect_app_action", "execute_app_action", "get_app_execution" }.Select(name => new { name }) } });
            pipe.Writer.WriteAsync(Encoding.UTF8.GetBytes("data: " + body + "\n\n")).GetAwaiter().GetResult();
            var response = new HttpResponseMessage(HttpStatusCode.OK) { Content = new StreamContent(pipe.Reader.AsStream()) };
            response.Content.Headers.ContentType = new("text/event-stream");
            return response;
        });
        try
        {
            var status = await Probe(handler).Check(Token, default).WaitAsync(TimeSpan.FromSeconds(2));
            Assert.Equal("connected", status.State);
        }
        finally { await pipe.Writer.CompleteAsync(); }
    }

    [Fact]
    public async Task Caller_cancellation_is_propagated()
    {
        using var handler = new Handler((_, _) => throw new OperationCanceledException());
        using var cancellation = new CancellationTokenSource();
        cancellation.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => Probe(handler).Check(Token, cancellation.Token));
    }
}
