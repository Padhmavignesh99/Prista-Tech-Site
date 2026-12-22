using System.Security.Claims;
using API.Data;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace API.Hubs;

// A WebSocket can outlive logout, tenant changes or a permissions update.
public sealed class ActiveSessionFilter : IHubFilter
{
    public async ValueTask<object?> InvokeMethodAsync(HubInvocationContext invocation,
        Func<HubInvocationContext, ValueTask<object?>> next)
    {
        var context = invocation.Context;
        var user = context.User;
        var db = invocation.ServiceProvider.GetRequiredService<AppDbContext>();
        var admin = user?.IsInRole("Admin") == true;
        if (!long.TryParse(user?.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) ||
            !int.TryParse(user?.FindFirstValue("tenantId"), out var tenantId) ||
            !long.TryParse(user?.FindFirstValue("sessionId"), out var sessionId) ||
            !await db.LoginActivities.AsNoTracking().AnyAsync(s => s.LoginActivityId == sessionId &&
                s.UserId == userId && !s.IsRevoked && s.User.TenantId == tenantId && s.User.IsAdmin == admin &&
                s.User.IsActive == true && !s.User.IsBlocked && s.User.DeletedAtUtc == null, context.ConnectionAborted))
        {
            context.Abort();
            throw new HubException("Sign in again to continue.");
        }
        return await next(invocation);
    }
}
