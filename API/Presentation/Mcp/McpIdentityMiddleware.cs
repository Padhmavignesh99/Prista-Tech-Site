using System.Security.Claims;
using API.Data;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Mcp;

public static class McpIdentityMiddleware
{
    public const string TokenItem = "PristaMcpAccessToken";
    public static async Task ResolveCredential(HttpContext context, RequestDelegate next)
    {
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
            }
            context.Items[TokenItem] = token;
            context.Request.Headers.Authorization = "Bearer " + token;
            context.Request.Headers.Remove("Cookie");
        }
        await next(context);
    }

    public static async Task ValidateSession(HttpContext context, RequestDelegate next)
    {
        if (context.Request.Path.StartsWithSegments("/mcp"))
        {
            var user = context.User;
            if (!long.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub"), out var userId) ||
                !long.TryParse(user.FindFirstValue("sessionId"), out var sessionId))
            { context.Response.StatusCode = 401; return; }
            var db = context.RequestServices.GetRequiredService<AppDbContext>();
            var tenant = await db.LoginActivities.AsNoTracking().Where(x => x.LoginActivityId == sessionId &&
                x.UserId == userId && !x.IsRevoked && x.User.IsActive == true && !x.User.IsBlocked && x.User.DeletedAtUtc == null)
                .Select(x => (int?)x.User.TenantId).SingleOrDefaultAsync(context.RequestAborted);
            if (tenant is null || (context.Items["PristaMcpGrant"] is API.Services.HarnessAccess grant &&
                (grant.Owner.UserId != userId || grant.Owner.TenantId != tenant || grant.LoginSessionId != sessionId)))
            { context.Response.StatusCode = 401; return; }
            context.Items["PristaMcpTenant"] = tenant.Value;
        }
        await next(context);
    }
}
