using System.Security.Claims;
using API.Data;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace API.Presentation.Mcp;

public static class McpIdentityMiddleware
{
    public const string TokenItem = "PristaMcpAccessToken";
    public static async Task ResolveCredential(HttpContext context, RequestDelegate next)
    {
        string? synchronizedToken = null;
        if (context.Request.Path.StartsWithSegments("/mcp"))
        {
            // MCP uses bearer credentials only; do not accept browser ambient cookies.
            var header = context.Request.Headers.Authorization.ToString();
            if (context.Request.Headers.Authorization.Count != 1 || header.Length > 8192 ||
                !header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            { context.Response.StatusCode = 401; return; }
            var token = header[7..].Trim();
            if (token.Length == 0 || token.Any(char.IsWhiteSpace) || token.Contains(','))
            { context.Response.StatusCode = 401; return; }
            if (token.StartsWith("pmcp_", StringComparison.Ordinal))
            {
                var grant = context.RequestServices.GetRequiredService<McpRuntimeCredentials>().Resolve(token);
                if (grant is null) { context.Response.StatusCode = 401; return; }
                token = grant.AccessToken;
                context.Items["PristaMcpGrant"] = grant.Access;
                if (HttpMethods.IsPost(context.Request.Method) && await IsToolsList(context.Request)) synchronizedToken = header[7..].Trim();
            }
            context.Items[TokenItem] = token;
            context.Request.Headers.Authorization = "Bearer " + token;
            context.Request.Headers.Remove("Cookie");
        }
        if (synchronizedToken is null) { await next(context); return; }
        // HTTP 200 may carry a JSON-RPC error. Only a successful tool list proves synchronization.
        context.RequestServices.GetRequiredService<McpRuntimeCredentials>().ClearToolsSynchronization(synchronizedToken);
        var destination = context.Response.Body;
        await using var response = new MemoryStream();
        context.Response.Body = response;
        try
        {
            await next(context);
            var synchronized = context.Response.StatusCode == 200 && HasPurchasedAppTools(response);
            response.Position = 0;
            await response.CopyToAsync(destination, context.RequestAborted);
            if (synchronized)
                context.RequestServices.GetRequiredService<McpRuntimeCredentials>().MarkToolsSynchronized(synchronizedToken);
        }
        finally { context.Response.Body = destination; }
    }

    private static bool HasPurchasedAppTools(MemoryStream response)
    {
        var text = System.Text.Encoding.UTF8.GetString(response.ToArray());
        var messages = text.TrimStart().StartsWith('{') ? new[] { text } : text.Split('\n')
            .Where(line => line.StartsWith("data:", StringComparison.Ordinal)).Select(line => line[5..].Trim());
        foreach (var message in messages)
        {
            try
            {
                using var json = JsonDocument.Parse(message);
                if (!json.RootElement.TryGetProperty("result", out var result) || !result.TryGetProperty("tools", out var tools) || tools.ValueKind != JsonValueKind.Array) continue;
                var names = tools.EnumerateArray().Where(tool => tool.ValueKind == JsonValueKind.Object && tool.TryGetProperty("name", out _))
                    .Select(tool => tool.GetProperty("name").GetString()).ToHashSet();
                if (new[] { "list_purchased_apps", "inspect_app_action", "execute_app_action", "get_app_execution" }.All(names.Contains)) return true;
            }
            catch (Exception e) when (e is JsonException or InvalidOperationException) { }
        }
        return false;
    }

    private static async Task<bool> IsToolsList(HttpRequest request)
    {
        request.EnableBuffering();
        var originalPosition = request.Body.Position;
        var buffer = new byte[4096];
        var count = 0;
        try
        {
            while (count < buffer.Length)
            {
                var read = await request.Body.ReadAsync(buffer.AsMemory(count), request.HttpContext.RequestAborted);
                if (read == 0) break;
                count += read;
                var method = Method(buffer, count);
                if (method is not null) return method == "tools/list";
            }
            return false;
        }
        finally { request.Body.Position = originalPosition; }
    }
    private static string? Method(byte[] buffer, int count)
    {
        var reader = new Utf8JsonReader(buffer.AsSpan(0, count), isFinalBlock: false, state: default);
        try
        {
            while (reader.Read())
                if (reader.TokenType == JsonTokenType.PropertyName && reader.CurrentDepth == 1 && reader.ValueTextEquals("method") && reader.Read())
                    return reader.TokenType == JsonTokenType.String ? reader.GetString() : "";
        }
        catch (JsonException) { }
        return null;
    }

    public static async Task ValidateSession(HttpContext context, RequestDelegate next)
    {
        if (context.Request.Path.StartsWithSegments("/mcp"))
        {
            var user = context.User;
            if (!long.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub"), out var userId) ||
                !long.TryParse(user.FindFirstValue("sessionId"), out var sessionId))
            {
                if (context.Items["PristaMcpGrant"] is API.Services.HarnessAccess rejected)
                    context.RequestServices.GetRequiredService<McpRuntimeCredentials>().RevokeRuntime(rejected.RuntimeId);
                context.Response.StatusCode = 401; return;
            }
            var db = context.RequestServices.GetRequiredService<AppDbContext>();
            var tenant = await db.LoginActivities.AsNoTracking().Where(x => x.LoginActivityId == sessionId &&
                x.UserId == userId && !x.IsRevoked && x.User.IsActive == true && !x.User.IsBlocked && x.User.DeletedAtUtc == null)
                .Select(x => (int?)x.User.TenantId).SingleOrDefaultAsync(context.RequestAborted);
            if (tenant is null || (context.Items["PristaMcpGrant"] is API.Services.HarnessAccess grant &&
                (grant.Owner.UserId != userId || grant.Owner.TenantId != tenant || grant.LoginSessionId != sessionId)))
            {
                if (context.Items["PristaMcpGrant"] is API.Services.HarnessAccess rejected)
                    context.RequestServices.GetRequiredService<McpRuntimeCredentials>().RevokeRuntime(rejected.RuntimeId);
                context.Response.StatusCode = 401; return;
            }
            context.Items["PristaMcpTenant"] = tenant.Value;
        }
        await next(context);
    }
}
