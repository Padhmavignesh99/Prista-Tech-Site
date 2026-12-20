using System.Text.Json;
using API.Models;
using Microsoft.Extensions.Options;

namespace API.Presentation.Mcp;

public sealed class MaintenanceAppActions(MaintenanceAppService service, MaintenanceClientActions clientActions, IOptions<PurchasedAppOptions> options) : IPurchasedAppActions
{
    public string Adapter => "maintenance";
    public bool ConnectsDuringExecution => true;
    public IReadOnlyList<string> Actions { get; } = Array.AsReadOnly(new[] { "ensure_account" }.Concat(MaintenanceClientActions.Actions).ToArray());
    public IReadOnlyList<string> ActionsFor(int appId) => options.Value.Connectors.Any(x => x.SoftwareAppId == appId && x.Enabled && x.SsoEnabled)
        ? Actions : Array.AsReadOnly(new[] { "ensure_account" });
    public bool OwnsExecution(string actionName) => (actionName.StartsWith("purchased:", StringComparison.Ordinal) &&
        actionName.EndsWith(":ensure_account", StringComparison.Ordinal)) || actionName.StartsWith("maintenance:", StringComparison.Ordinal);
    public async Task<AppIntegrationDiagnostic> Check(int appId, CancellationToken ct)
    {
        try
        {
            _ = PurchasedAppOptions.Origin(options.Value.FrontendOrigin);
            return await service.Available(service.Connector(appId), ct)
                ? new("available", ActionsFor(appId).Count > 1
                    ? "Maintenance account setup, client and department record operations are available. Writes use app permissions and independent read-back verification."
                    : "Maintenance account setup is available. Enable the deployed app's SSO integration to use client and department record operations.")
                : new("app_unavailable", "Maintenance's API is unavailable. Start or reconnect the app before assigning tasks.");
        }
        catch (InvalidOperationException e) { return new("configuration_error", e.Message); }
    }
    public string? ConnectUrl(int appId, int? groupId, Guid? connectionId) => connectionId.HasValue
        ? new Uri(PurchasedAppOptions.Origin(options.Value.FrontendOrigin), $"software-connections/{connectionId}").ToString() : null;
    public Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct) => action == "ensure_account"
        ? service.Inspect(appId, groupId, action, ct) : clientActions.Inspect(appId, groupId, action, ct);
    public Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct) =>
        action == "ensure_account" ? service.Execute(appId, groupId, action, executionId, input, ct) : clientActions.Execute(appId, groupId, action, executionId, input, ct);
    public async Task<PurchasedAppResult> GetExecution(Guid executionId, CancellationToken ct)
    {
        // The caller's saved execution determines which Maintenance protocol owns recovery.
        return await clientActions.OwnsExecution(executionId, ct)
            ? await clientActions.GetExecution(executionId, ct) : await service.GetExecution(executionId, ct);
    }
    public Task<object> ReadConnection(SoftwareAppConnection connection, CancellationToken ct) => service.GetConnection(connection.Id, ct);
    public Task<object> OpenConnection(Guid connectionId, CancellationToken ct) => service.Open(connectionId, ct);
}

public sealed class GoogleSheetsAppActions(GoogleSheetsAppService service, IOptions<PurchasedAppOptions> options) : IPurchasedAppActions
{
    public string Adapter => "google-sheets";
    public IReadOnlyList<string> Actions => GoogleSheetsAppService.Actions;
    public bool MatchesProduct(int appId, string name) => service.Matches(appId, name);
    public bool OwnsExecution(string actionName) => actionName.StartsWith("sheets:", StringComparison.Ordinal);
    public Task<AppIntegrationDiagnostic> Check(int appId, CancellationToken ct)
    {
        try
        {
            _ = PurchasedAppOptions.Origin(options.Value.FrontendOrigin);
            // GoogleSheets:SoftwareAppId controls provider identity even for explicit mappings.
            return CheckIdentity(appId, ct);
        }
        catch (InvalidOperationException e) { return Task.FromResult(new AppIntegrationDiagnostic("configuration_error", e.Message)); }
    }
    private async Task<AppIntegrationDiagnostic> CheckIdentity(int appId, CancellationToken ct) =>
        !await service.Handles(appId, ct)
            ? new("configuration_error", "Set GoogleSheets:SoftwareAppId to this purchased product's ID.")
            : service.Availability == "available"
                ? new("available", "Google Sheets actions are configured. Connect your Google account in My Apps before running tasks.")
                : new("configuration_error", "Configure GoogleSheets:ClientId, ClientSecret and RedirectUri on the API.");
    public string? ConnectUrl(int appId, int? groupId, Guid? connectionId) => service.ConnectUrl(appId, groupId);
    public Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct) => service.Inspect(appId, groupId, action, ct);
    public Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct) =>
        service.Execute(appId, groupId, action, executionId, input, ct);
    public Task<PurchasedAppResult> GetExecution(Guid executionId, CancellationToken ct) => service.GetExecution(executionId, ct);
    public async Task<object> ReadConnection(SoftwareAppConnection connection, CancellationToken ct) =>
        new { connection.Id, connection.SoftwareAppId, connection.GroupId, connection.State, availability = (await Check(connection.SoftwareAppId, ct)).State };
}
