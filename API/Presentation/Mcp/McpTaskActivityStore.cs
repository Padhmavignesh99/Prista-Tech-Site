using System.Collections.Concurrent;
using System.Security.Claims;
using System.Text.Json;

namespace API.Presentation.Mcp;

/// <summary>Live MCP call outcomes for the authenticated login. Durable execution receipts remain in the database.</summary>
public sealed class McpTaskActivityStore
{
    public sealed record Activity(Guid Id, Guid? ExecutionId, string Tool, int? SoftwareAppId, string? ActionName,
        string Status, string Message, DateTime StartedAtUtc, DateTime? FinishedAtUtc = null, JsonElement? Outcome = null);
    private sealed record Entry(long UserId, long SessionId, Activity Activity);
    private readonly ConcurrentDictionary<Guid, Entry> entries = new();

    public IReadOnlyList<Activity> Read(long userId, long sessionId) => entries.Values
        .Where(x => x.UserId == userId && x.SessionId == sessionId).Select(x => x.Activity)
        .OrderByDescending(x => x.StartedAtUtc).Take(30).ToArray();

    public async Task<T> Track<T>(HttpContext? context, string tool, int? appId, string? action, Guid? executionId, Func<Task<T>> invoke)
    {
        if (context?.User.Identity?.IsAuthenticated != true ||
            !long.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? context.User.FindFirstValue("sub"), out var userId) ||
            !long.TryParse(context.User.FindFirstValue("sessionId"), out var sessionId)) return await invoke();
        var activity = new Activity(Guid.NewGuid(), executionId, tool, appId, action, "running", "MCP is processing this operation.", DateTime.UtcNow);
        entries[activity.Id] = new(userId, sessionId, activity);
        foreach (var expired in entries.Values.OrderByDescending(x => x.Activity.StartedAtUtc).Skip(500))
            entries.TryRemove(expired.Activity.Id, out _);
        try
        {
            var result = await invoke();
            var outcome = JsonSerializer.SerializeToElement(result, PurchasedAppService.Json);
            var status = outcome.TryGetProperty("status", out var state) ? state.GetString()! : tool == "list_purchased_apps" ? "discovered" : "inspected";
            var message = outcome.TryGetProperty("message", out var text) ? text.GetString()! : tool == "list_purchased_apps"
                ? "Licensed app capabilities loaded. No app operation has been executed by this call."
                : "Schema inspected. No app operation has been executed by this call.";
            entries[activity.Id] = new(userId, sessionId, activity with { Status = status, Message = message, FinishedAtUtc = DateTime.UtcNow, Outcome = outcome });
            return result;
        }
        catch (Exception error)
        {
            var status = tool == "execute_app_action" && error is not (ArgumentException or UnauthorizedAccessException) ? "indeterminate" : "failed";
            var message = error is ArgumentException or UnauthorizedAccessException or InvalidOperationException
                ? error.Message : "The MCP call failed. Check the app connection and recover the original execution before another write.";
            entries[activity.Id] = new(userId, sessionId, activity with { Status = status, Message = message, FinishedAtUtc = DateTime.UtcNow });
            throw;
        }
    }
}
