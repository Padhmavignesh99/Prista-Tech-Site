using System.ComponentModel;
using System.Text.Json;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace API.Presentation.Mcp;

[McpServerToolType]
public sealed class PurchasedAppTools(PurchasedAppService apps)
{
    [McpServerTool(Name = "list_purchased_apps", ReadOnly = true), Description("List this user's licensed software contexts, availability, connection state and supported actions. Use these tools for tasks inside purchased apps; storefront launch is not task execution.")]
    public Task<object> ListPurchasedApps(CancellationToken cancellationToken) => apps.List(cancellationToken);

    [McpServerTool(Name = "inspect_app_action", ReadOnly = true), Description("Inspect an advertised purchased-app action and its exact input schema before execution. Actions come from registered app adapters. Identity and credentials come from the signed-in user's connection.")]
    public async Task<CallToolResult> InspectAppAction(int softwareAppId, string actionName, int? groupId = null, CancellationToken cancellationToken = default)
    {
        var result = await apps.Inspect(softwareAppId, groupId, actionName, cancellationToken);
        return ToolResult(result, result is PurchasedAppService.UnsupportedAction);
    }

    [McpServerTool(Name = "execute_app_action"), Description("Call inspect_app_action first and use its exact inputSchema; never invent field names. Execute an inspected action in licensed software with a new execution UUID. Preserve that UUID to recover the same action. Report completion only for completed status. For requires_user_action, present the connection link. Never repeat an indeterminate write, generate app passwords, or use shell/database access to bypass the connector.")]
    public async Task<CallToolResult> ExecuteAppAction(int softwareAppId, string actionName, Guid executionId, JsonElement input,
        int? groupId = null, CancellationToken cancellationToken = default)
    {
        var result = await apps.Execute(softwareAppId, groupId, actionName, executionId, input, cancellationToken);
        return ToolResult(result, result.ReasonCode is "action_not_advertised" or "invalid_input");
    }

    private static CallToolResult ToolResult(object result, bool isError) => new()
    {
        IsError = isError,
        Content = [new TextContentBlock { Text = JsonSerializer.Serialize(result, PurchasedAppService.Json) }]
    };

    [McpServerTool(Name = "get_app_execution", ReadOnly = true), Description("Recover a purchased-app execution by its original UUID without repeating any write. Reads app receipts; for Sheets, retries read-back of a saved confirmed append range. An append whose receipt was lost remains indeterminate and must not be repeated automatically.")]
    public async Task<CallToolResult> GetAppExecution(Guid executionId, CancellationToken cancellationToken)
    {
        var result = await apps.GetExecution(executionId, cancellationToken);
        return ToolResult(result, result is PurchasedAppService.MissingExecution);
    }
}
