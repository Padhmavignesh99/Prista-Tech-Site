using System.ComponentModel;
using System.Text.Json;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace API.Presentation.Mcp;

[McpServerToolType]
public sealed class PurchasedAppTools(PurchasedAppService apps, McpTaskActivityStore activity, IHttpContextAccessor accessor,
    ILogger<PurchasedAppTools> logger)
{
    [McpServerTool(Name = "list_purchased_apps", ReadOnly = true), Description("List this user's licensed software contexts, availability, connection state and supported actions. Use these tools for tasks inside purchased apps; storefront launch is not task execution.")]
    public async Task<CallToolResult> ListPurchasedApps(CancellationToken cancellationToken)
    {
        var result = await Track("list_purchased_apps", null, null, null, () => apps.List(cancellationToken), cancellationToken);
        return ToolResult(result, result is InvocationFailure);
    }

    [McpServerTool(Name = "inspect_app_action", ReadOnly = true), Description("Required before execute_app_action. Returns the exact inputSchema and a fresh executionId UUID to copy into that call. Wait for this result before constructing execute_app_action; do not call both in parallel. Actions come from registered app adapters. Identity and credentials come from the signed-in user's connection.")]
    public async Task<CallToolResult> InspectAppAction(int softwareAppId, string actionName, int? groupId = null, CancellationToken cancellationToken = default)
    {
        var result = await Track("inspect_app_action", softwareAppId, actionName, null,
            () => apps.Inspect(softwareAppId, groupId, actionName, cancellationToken), cancellationToken, groupId);
        return ToolResult(result, result is PurchasedAppService.UnsupportedAction or InvocationFailure);
    }

    [McpServerTool(Name = "execute_app_action"), Description("Call inspect_app_action first. Copy its executionId UUID exactly and use its exact inputSchema; never invent field names or placeholder IDs. Each new operation needs a new inspection UUID. Preserve that UUID to recover the same action. Report completion only for completed status. For requires_user_action, present the connection link. Never repeat an indeterminate write or bypass the connector.")]
    public async Task<CallToolResult> ExecuteAppAction(int softwareAppId, string actionName,
        [Description("The exact executionId UUID returned by inspect_app_action. Do not use uuid-1, execution-1 or other placeholders.")] string executionId, JsonElement input,
        int? groupId = null, CancellationToken cancellationToken = default)
    {
        var valid = Guid.TryParse(executionId, out var id) && id != Guid.Empty;
        var result = await Track("execute_app_action", softwareAppId, actionName, valid ? id : null,
            async () => valid ? await apps.Execute(softwareAppId, groupId, actionName, id, input, cancellationToken) : new InvalidExecutionId(executionId), cancellationToken, groupId);
        return ToolResult(result, result is InvalidExecutionId or InvocationFailure || result is PurchasedAppResult appResult &&
            appResult.Status == "failed");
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
        var result = await Track("get_app_execution", null, null, valid ? id : null,
            async () => valid ? await apps.GetExecution(id, cancellationToken) : new InvalidExecutionId(executionId), cancellationToken);
        return ToolResult(result, result is PurchasedAppService.MissingExecution or InvalidExecutionId or InvocationFailure ||
            result is PurchasedAppResult appResult && appResult.Status == "failed");
    }

    private sealed record InvocationFailure(string Status, string ReasonCode, string Message, string DiagnosticId,
        string Tool, int? SoftwareAppId, string? ActionName, Guid? ExecutionId, int? HttpStatus);

    private Task<object> Track(string tool, int? appId, string? action, Guid? executionId, Func<Task<object>> invoke, CancellationToken ct, int? groupId = null) =>
        activity.Track(accessor.HttpContext, tool, appId, action, executionId, async () =>
        {
            try { return await invoke(); }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
            catch (Exception error)
            {
                var diagnosticId = Guid.NewGuid().ToString("N");
                var (code, message) = error switch
                {
                    UnauthorizedAccessException => ("access_denied", "Check your active sign-in, purchased license, workspace and destination app permissions."),
                    ArgumentException => ("invalid_input", "Inspect the advertised action and supply input matching its exact schema."),
                    InvalidOperationException => ("configuration_error", "Reload list_purchased_apps and check the app integration diagnostic, connector settings and registered adapter."),
                    HttpRequestException http => ("destination_api_error", http.StatusCode.HasValue
                        ? $"The app API returned HTTP {(int)http.StatusCode.Value}. Check the destination service logs."
                        : "The app API could not be reached. Check its configured origin and service availability."),
                    OperationCanceledException => ("destination_timeout", "The app API timed out."),
                    IOException or JsonException => ("invalid_destination_response", "The app returned an invalid or incomplete response. Check the destination API contract and logs."),
                    _ => ("unexpected_app_error", "An unexpected integration error occurred. Use the diagnostic ID to locate the server log.")
                };
                // Unhandled execution failures may occur after dispatch: do not claim the write failed.
                var status = tool == "execute_app_action" && error is not (ArgumentException or UnauthorizedAccessException)
                    ? "indeterminate" : "failed";
                if (status == "indeterminate") message += " Recover the original execution UUID before requesting another write.";
                var httpStatus = error is HttpRequestException { StatusCode: { } upstreamStatus } ? (int?)upstreamStatus : null;
                logger.LogWarning("MCP {Tool} app {AppId} execution {ExecutionId} diagnostic {DiagnosticId}: {ReasonCode}, HTTP {HttpStatus}, {FailureType}",
                    tool, appId, executionId, diagnosticId, code, httpStatus, error.GetType().Name);
                return new InvocationFailure(status, code, message, diagnosticId, tool, appId, action, executionId, httpStatus);
            }
        }, groupId);
}
