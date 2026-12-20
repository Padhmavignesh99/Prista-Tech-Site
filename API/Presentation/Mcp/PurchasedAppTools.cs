using System.ComponentModel;
using System.Text.Json;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace API.Presentation.Mcp;

[McpServerToolType]
public sealed class PurchasedAppTools(PurchasedAppService apps, McpTaskActivityStore activity, IHttpContextAccessor accessor)
{
    [McpServerTool(Name = "list_purchased_apps", ReadOnly = true), Description("List this user's licensed software contexts, availability, connection state and supported actions. Use these tools for tasks inside purchased apps; storefront launch is not task execution.")]
    public Task<object> ListPurchasedApps(CancellationToken cancellationToken) =>
        activity.Track(accessor.HttpContext, "list_purchased_apps", null, null, null, () => apps.List(cancellationToken));

    [McpServerTool(Name = "inspect_app_action", ReadOnly = true), Description("Required before execute_app_action. Returns the exact inputSchema and a fresh executionId UUID to copy into that call. Wait for this result before constructing execute_app_action; do not call both in parallel. Actions come from registered app adapters. Identity and credentials come from the signed-in user's connection.")]
    public async Task<CallToolResult> InspectAppAction(int softwareAppId, string actionName, int? groupId = null, CancellationToken cancellationToken = default)
    {
        var result = await activity.Track(accessor.HttpContext, "inspect_app_action", softwareAppId, actionName, null,
            () => apps.Inspect(softwareAppId, groupId, actionName, cancellationToken));
        return ToolResult(result, result is PurchasedAppService.UnsupportedAction);
    }

    [McpServerTool(Name = "execute_app_action"), Description("Call inspect_app_action first. Copy its executionId UUID exactly and use its exact inputSchema; never invent field names or placeholder IDs. Each new operation needs a new inspection UUID. Preserve that UUID to recover the same action. Report completion only for completed status. For requires_user_action, present the connection link. Never repeat an indeterminate write or bypass the connector.")]
    public async Task<CallToolResult> ExecuteAppAction(int softwareAppId, string actionName,
        [Description("The exact executionId UUID returned by inspect_app_action. Do not use uuid-1, execution-1 or other placeholders.")] string executionId, JsonElement input,
        int? groupId = null, CancellationToken cancellationToken = default)
    {
        var valid = Guid.TryParse(executionId, out var id) && id != Guid.Empty;
        var result = await activity.Track<object>(accessor.HttpContext, "execute_app_action", softwareAppId, actionName, valid ? id : null,
            async () => valid ? await apps.Execute(softwareAppId, groupId, actionName, id, input, cancellationToken) : new InvalidExecutionId(executionId));
        return ToolResult(result, result is InvalidExecutionId || result is PurchasedAppResult appResult &&
            appResult.ReasonCode is "action_not_advertised" or "invalid_input" or "execution_id_conflict");
    }

    private sealed record InvalidExecutionId(string ExecutionId)
    {
        public string Status => "failed";
        public string ReasonCode => "invalid_input";
        public string Message => "executionId must be a non-empty UUID, not a placeholder. Copy the UUID returned by inspect_app_action. No operation was dispatched. For recovery, use only a UUID from an actual earlier execution; do not invent one.";
    }

    private static CallToolResult ToolResult(object result, bool isError) => new()
    {
        IsError = isError,
        Content = [new TextContentBlock { Text = JsonSerializer.Serialize(result, PurchasedAppService.Json) }]
    };

    [McpServerTool(Name = "get_app_execution", ReadOnly = true), Description("Recover a purchased-app execution by its original UUID without repeating any write. Reads app receipts; for Sheets, retries read-back of a saved confirmed append range. An append whose receipt was lost remains indeterminate and must not be repeated automatically.")]
    public async Task<CallToolResult> GetAppExecution(string executionId, CancellationToken cancellationToken)
    {
        var valid = Guid.TryParse(executionId, out var id) && id != Guid.Empty;
        var result = await activity.Track<object>(accessor.HttpContext, "get_app_execution", null, null, valid ? id : null,
            async () => valid ? await apps.GetExecution(id, cancellationToken) : new InvalidExecutionId(executionId));
        return ToolResult(result, result is PurchasedAppService.MissingExecution or InvalidExecutionId);
    }
}
