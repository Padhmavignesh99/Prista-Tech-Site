using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Options;

namespace API.Presentation.Mcp;

public sealed record McpConnectionStatus(string State, string Message);

public sealed class McpConnectionProbe(IHttpClientFactory clients, IOptions<PristaMcpOptions> options)
{
    public async Task<McpConnectionStatus> Check(string accessToken, CancellationToken ct)
    {
        if (!options.Value.Enabled) return new("disabled", "Application connections are disabled.");
        if (string.IsNullOrWhiteSpace(accessToken)) return new("reauth_required", "Sign in again to connect your applications.");
        try
        {
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
            deadline.CancelAfter(TimeSpan.FromSeconds(5));
            var init = await Rpc(new { jsonrpc = "2.0", id = 1, method = "initialize", @params = new {
                protocolVersion = "2025-11-25", capabilities = new { }, clientInfo = new { name = "prista-connection-check", version = "1" } } }, accessToken, deadline.Token);
            if (init.Status is 401 or 403) return new("reauth_required", "Your application sign-in expired. Sign in again.");
            if (init.Body is null || !init.Body.Value.TryGetProperty("result", out var initialized) ||
                !initialized.TryGetProperty("protocolVersion", out var version)) return new("prista_unavailable", "PristaTech application connection is unavailable.");
            var tools = await Rpc(new { jsonrpc = "2.0", id = 2, method = "tools/list" }, accessToken, deadline.Token, version.GetString());
            if (tools.Status is 401 or 403) return new("reauth_required", "Your application sign-in expired. Sign in again.");
            if (tools.Body is not { } body || !body.TryGetProperty("result", out var result) || !result.TryGetProperty("tools", out var list))
                return new("prista_unavailable", "PristaTech could not list its application tools.");
            var names = list.EnumerateArray().Select(x => x.GetProperty("name").GetString()).ToHashSet();
            return new[] { "list_purchased_apps", "inspect_app_action", "execute_app_action", "get_app_execution" }.All(names.Contains)
                ? new("connected", "PristaTech MCP tools connected. Check My Apps for each app's integration and authorization status.")
                : new("configuration_error", "Purchased-app tools are missing. Update and reconnect the PristaTech API.");
        }
        catch (InvalidOperationException) { return new("configuration_error", "The PristaTech application endpoint is not configured correctly."); }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or JsonException or IOException)
        { return new("prista_unavailable", "PristaTech is unavailable. The connection will be checked again automatically."); }
    }
    private async Task<(int Status, JsonElement? Body)> Rpc(object payload, string token, CancellationToken ct, string? protocolVersion = null)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(options.Value.InternalOrigin(), "/mcp"));
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Headers.Accept.ParseAdd("application/json, text/event-stream");
        if (protocolVersion is not null) request.Headers.Add("MCP-Protocol-Version", protocolVersion);
        request.Content = JsonContent.Create(payload);
        using var response = await clients.CreateClient("ApplicationMcp").SendAsync(request, ct);
        if (!response.IsSuccessStatusCode) return ((int)response.StatusCode, null);
        await response.Content.LoadIntoBufferAsync(262144);
        var text = await response.Content.ReadAsStringAsync(ct);
        if (response.Content.Headers.ContentType?.MediaType == "text/event-stream")
            text = string.Join('\n', text.Split('\n').Where(x => x.StartsWith("data:", StringComparison.Ordinal)).Select(x => x[5..].Trim()));
        using var json = JsonDocument.Parse(text);
        return ((int)response.StatusCode, json.RootElement.Clone());
    }
}
