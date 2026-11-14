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
            if (!header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            { context.Response.StatusCode = 401; return; }
            var token = header[7..].Trim();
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
        await next(context);
        if (synchronizedToken is not null && context.Response.StatusCode == 200)
            context.RequestServices.GetRequiredService<McpRuntimeCredentials>().MarkToolsSynchronized(synchronizedToken);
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
                if (method is not null) return method is "tools/list" or "tools/call";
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
