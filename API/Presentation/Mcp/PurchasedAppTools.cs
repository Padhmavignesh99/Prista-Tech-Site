using System.ComponentModel;
using System.Text.Json;
using ModelContextProtocol.Server;

namespace API.Presentation.Mcp;

[McpServerToolType]
public sealed class PurchasedAppTools(PurchasedAppService apps)
{
    [McpServerTool(Name = "list_purchased_apps", ReadOnly = true), Description("List this user's licensed software contexts, availability, connection state and supported actions. Use these tools for tasks inside purchased apps; storefront launch is not task execution.")]
    public Task<object> ListPurchasedApps(CancellationToken cancellationToken) => apps.List(cancellationToken);

    [McpServerTool(Name = "inspect_app_action", ReadOnly = true), Description("Inspect a purchased-app action before execution. V1 supports Maintenance ensure_account with an empty input object. Identity is the signed-in user, never a supplied password or another person's email.")]
    public Task<object> InspectAppAction(int softwareAppId, string actionName, int? groupId = null, CancellationToken cancellationToken = default)
        => apps.Inspect(softwareAppId, groupId, actionName, cancellationToken);

    [McpServerTool(Name = "execute_app_action"), Description("Execute an inspected action in licensed software with a new execution UUID. Preserve that UUID to recover the same action. Report completion only for completed status. For requires_user_action, present the connection link. Never repeat an indeterminate write, generate app passwords, or use shell/database access to bypass the connector.")]
    public Task<PurchasedAppResult> ExecuteAppAction(int softwareAppId, string actionName, Guid executionId, JsonElement input,
        int? groupId = null, CancellationToken cancellationToken = default)
        => apps.Execute(softwareAppId, groupId, actionName, executionId, input, cancellationToken);

    [McpServerTool(Name = "get_app_execution", ReadOnly = true), Description("Recover a purchased-app execution by its original UUID. Reads the confirmed app receipt without dispatching the account creation again.")]
    public Task<PurchasedAppResult> GetAppExecution(Guid executionId, CancellationToken cancellationToken)
        => apps.GetExecution(executionId, cancellationToken);
}
