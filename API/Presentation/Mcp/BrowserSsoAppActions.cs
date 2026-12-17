using System.Text.Json;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.EntityFrameworkCore;

namespace API.Presentation.Mcp;

/// <summary>Browser SSO is independent of app-specific task adapters. No business actions or credentials are advertised to MCP.</summary>
public sealed class BrowserSsoAppActions(SoftwareSsoService sso, AppDbContext db) : IPurchasedAppActions
{
    public string Adapter => "prista-sso";
    public IReadOnlyList<string> Actions => Array.Empty<string>();
    public bool OwnsExecution(string actionName) => false;
    public Task<AppIntegrationDiagnostic> Check(int appId, CancellationToken ct)
    {
        try
        {
            _ = sso.Connector(appId, requireSso: true);
            return Task.FromResult(new AppIntegrationDiagnostic("available", "Prista sign-in is configured. This app has no registered Chat Brain task actions."));
        }
        catch (InvalidOperationException)
        { return Task.FromResult(new AppIntegrationDiagnostic("configuration_error", "Configure this app's SSO origins and unique connector credential before enabling it.")); }
    }
    public string? ConnectUrl(int appId, int? groupId, Guid? connectionId) => null;
    public async Task<object> ReadConnection(SoftwareAppConnection connection, CancellationToken ct) => new
    {
        connection.Id, connection.SoftwareAppId, connection.GroupId, connection.State,
        availability = (await Check(connection.SoftwareAppId, ct)).State
    };
    public async Task<object> OpenConnection(Guid connectionId, CancellationToken ct)
    {
        var caller = sso.Caller();
        var row = await db.SoftwareAppConnections.AsNoTracking().SingleOrDefaultAsync(x => x.Id == connectionId && x.UserId == caller.UserId, ct)
            ?? throw new UnauthorizedAccessException();
        return new { destination = await sso.Launch(row.SoftwareAppId, row.GroupId, ct) };
    }
    public Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct) => throw new ArgumentException("This app has no registered task actions.");
    public Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct) => throw new ArgumentException("This app has no registered task actions.");
    public Task<PurchasedAppResult> GetExecution(Guid executionId, CancellationToken ct) => throw new ArgumentException("This app has no registered task actions.");
}
