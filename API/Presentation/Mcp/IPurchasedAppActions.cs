using System.Text.Json;
using API.Models;
using Microsoft.Extensions.Options;

namespace API.Presentation.Mcp;

public sealed record AppIntegrationDiagnostic(string State, string Message);
public sealed record AppAdapterResolution(IPurchasedAppActions? Adapter, string State, string Message);

/// <summary>Trusted, app-specific capabilities. Implementations validate inputs, enforce app permissions,
/// bind execution IDs to context and input, and recover receipts without replaying writes.</summary>
public interface IPurchasedAppActions
{
    string Adapter { get; }
    bool ConnectsDuringExecution => false;
    IReadOnlyList<string> Actions { get; }
    IReadOnlyList<string> ActionsFor(int appId) => Actions;
    Task<IReadOnlyList<string>> Discover(int appId, int? groupId, CancellationToken ct) => Task.FromResult(ActionsFor(appId));
    // Legacy provider matching is used only when there is no explicit connector mapping.
    bool MatchesProduct(int appId, string name) => false;
    bool OwnsExecution(string actionName);
    Task<AppIntegrationDiagnostic> Check(int appId, CancellationToken ct);
    string? ConnectUrl(int appId, int? groupId, Guid? connectionId);
    Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct);
    Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct);
    Task<PurchasedAppResult> GetExecution(Guid executionId, CancellationToken ct);
    Task<object> ReadConnection(SoftwareAppConnection connection, CancellationToken ct);
    Task<object> OpenConnection(Guid connectionId, CancellationToken ct) =>
        throw new InvalidOperationException("Connect this app through its authorization flow in My Apps.");
}

/// <summary>Configuration failures are isolated per product so one missing app cannot hide the catalog.</summary>
public sealed class PurchasedAppAdapterRegistry(IOptions<PurchasedAppOptions> options, IEnumerable<IPurchasedAppActions> adapters)
{
    public IReadOnlyList<IPurchasedAppActions> Adapters { get; } = adapters.ToArray();

    public AppAdapterResolution Resolve(int appId, string name)
    {
        try { _ = PurchasedAppOptions.Origin(options.Value.FrontendOrigin); }
        catch (InvalidOperationException) { return new(null, "configuration_error", "PurchasedApps:FrontendOrigin must be an HTTPS origin or HTTP loopback origin without paths or credentials."); }
        var mappings = options.Value.Connectors.Where(x => x.SoftwareAppId == appId).ToArray();
        if (appId <= 0 || mappings.Length > 1)
            return new(null, "configuration_error", "Each purchased product must have one positive SoftwareAppId mapping.");
        if (mappings.Length == 1 && !mappings[0].Enabled)
            return new(null, "connector_disabled", "This product's connector is disabled in PurchasedApps:Connectors.");
        if (mappings.Length == 1 && string.IsNullOrWhiteSpace(mappings[0].Adapter))
            return new(null, "configuration_error", "Set PurchasedApps:Connectors:Adapter to a registered adapter name.");
        var matches = mappings.Length == 1
            ? Adapters.Where(x => x.Adapter == mappings[0].Adapter).ToArray()
            : Adapters.Where(x => x.MatchesProduct(appId, name)).ToArray();
        if (matches.Length == 0)
            return mappings.Length == 1
                ? new(null, "adapter_not_registered", "The configured adapter is not installed. Add an adapter implementing this app's supported task API.")
                : new(null, "connector_not_configured", "No connector is configured for this purchased product. Add an app adapter and its PurchasedApps mapping.");
        if (matches.Length > 1)
            return new(null, "configuration_error", "Multiple adapters match this product. Configure one unambiguous adapter.");
        return new(matches[0], "available", "Adapter registered; check connection availability and user authorization.");
    }
}
