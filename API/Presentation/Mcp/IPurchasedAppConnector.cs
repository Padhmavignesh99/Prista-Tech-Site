using System.Net.Http.Json;

namespace API.Presentation.Mcp;

/// <summary>Trusted adapters declare capabilities and construct their own bounded-origin protocol requests.
/// Model inputs never provide endpoints, credentials or identity headers.</summary>
public interface IPurchasedAppConnector
{
    string Adapter { get; }
    IReadOnlyList<string> Actions { get; }
    HttpRequestMessage Health(PurchasedAppConnectorOptions options);
    HttpRequestMessage EnsureAccount(PurchasedAppConnectorOptions options, string ticket);
    HttpRequestMessage ReadExecution(PurchasedAppConnectorOptions options, Guid executionId);
    HttpRequestMessage AccountStatus(PurchasedAppConnectorOptions options, string ticket);
    string BrowserHandoff(PurchasedAppConnectorOptions options, string purpose, string ticket);
}

public sealed class MaintenanceAppConnector(IConfiguration configuration) : IPurchasedAppConnector
{
    public string Adapter => "maintenance";
    public IReadOnlyList<string> Actions { get; } = Array.AsReadOnly(new[] { "ensure_account" });
    public HttpRequestMessage Health(PurchasedAppConnectorOptions options) => Request(options, HttpMethod.Get, "api/v1/integrations/prista/health");
    public HttpRequestMessage EnsureAccount(PurchasedAppConnectorOptions options, string ticket) => WithTicket(options, "ensure-account", ticket);
    public HttpRequestMessage AccountStatus(PurchasedAppConnectorOptions options, string ticket) => WithTicket(options, "account-status", ticket);
    public HttpRequestMessage ReadExecution(PurchasedAppConnectorOptions options, Guid id) => Request(options, HttpMethod.Get, $"api/v1/integrations/prista/executions/{id}");
    public string BrowserHandoff(PurchasedAppConnectorOptions options, string purpose, string ticket)
    {
        if (purpose is not ("sso" or "link")) throw new ArgumentException("Unsupported browser handoff purpose.");
        return new Uri(PurchasedAppOptions.Origin(options.FrontendOrigin), "prista/connect").ToString() +
            "#purpose=" + purpose + "&ticket=" + Uri.EscapeDataString(ticket);
    }
    private HttpRequestMessage WithTicket(PurchasedAppConnectorOptions options, string action, string ticket)
    {
        var request = Request(options, HttpMethod.Post, "api/v1/integrations/prista/" + action);
        request.Content = JsonContent.Create(new { ticket });
        return request;
    }
    private HttpRequestMessage Request(PurchasedAppConnectorOptions options, HttpMethod method, string path)
    {
        var request = new HttpRequestMessage(method, new Uri(PurchasedAppOptions.Origin(options.ApiOrigin), path));
        request.Headers.Add("X-Prista-Connector-Key", configuration[options.SecretReference]);
        return request;
    }
}
