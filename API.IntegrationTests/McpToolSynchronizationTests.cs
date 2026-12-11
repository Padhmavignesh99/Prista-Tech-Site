using System.Text;
using System.Text.Json;
using API.Presentation.Mcp;
using API.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed class McpToolSynchronizationTests
{
    [Theory]
    [InlineData("tools/list", false, false)]
    [InlineData("tools/call", true, false)]
    [InlineData("tools/list", true, true)]
    public async Task Only_a_successful_tool_list_marks_the_runtime_synchronized(string method, bool success, bool synchronized)
    {
        var credentials = new McpRuntimeCredentials(TimeProvider.System);
        var access = new HarnessAccess(new(2, 2), 22, DateTime.UtcNow.AddMinutes(5), "sync-test");
        var token = credentials.Issue(access, "private-jwt");
        using var services = new ServiceCollection().AddSingleton(credentials).BuildServiceProvider();
        foreach (var sse in new[] { false, true })
        {
            credentials.MarkDisconnected(access.Owner, access.LoginSessionId);
            if (method == "tools/list" && !success) credentials.MarkToolsSynchronized(token);
            var context = new DefaultHttpContext { RequestServices = services };
            context.Request.Path = "/mcp"; context.Request.Method = "POST";
            context.Request.Headers.Authorization = "Bearer " + token;
            context.Request.Body = new MemoryStream(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new { jsonrpc = "2.0", id = 1, method })));
            using var output = new MemoryStream(); context.Response.Body = output;
            var body = success
                ? JsonSerializer.Serialize(new { jsonrpc = "2.0", id = 1, result = new { tools = new[] { "list_purchased_apps", "inspect_app_action", "execute_app_action", "get_app_execution" }.Select(name => new { name }) } })
                : """{"jsonrpc":"2.0","id":1,"error":{"code":-32603,"message":"Tool listing failed"}}""";
            if (sse) body = "event: message\ndata: " + body + "\n\n";
            await McpIdentityMiddleware.ResolveCredential(context, async next =>
            {
                Assert.Equal("Bearer private-jwt", next.Request.Headers.Authorization.ToString());
                next.Response.StatusCode = 200;
                await next.Response.WriteAsync(body);
            });
            Assert.Equal(synchronized, credentials.HasSynchronizedTools(access.Owner, access.LoginSessionId));
            Assert.Equal(body, Encoding.UTF8.GetString(output.ToArray()));
        }
    }
}
