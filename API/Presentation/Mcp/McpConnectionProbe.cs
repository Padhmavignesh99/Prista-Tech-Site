using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Options;

namespace API.Presentation.Mcp;

public sealed record McpConnectionStatus(string State, string Message);

public sealed class McpConnectionProbe(IHttpClientFactory clients, IOptions<PristaMcpOptions> options,
    ILogger<McpConnectionProbe> logger)
{
    private static readonly string[] RequiredTools = ["list_purchased_apps", "inspect_app_action", "execute_app_action", "get_app_execution"];

    private sealed class ProbeFailure(string state, string detail) : Exception(detail)
    {
        public string State { get; } = state;
    }

    public async Task<McpConnectionStatus> Check(string accessToken, CancellationToken ct)
    {
        if (!options.Value.Enabled) return new("disabled", "Application connections are disabled.");
        if (string.IsNullOrWhiteSpace(accessToken)) return new("reauth_required", "Sign in again to connect your applications.");
        var stage = "initialize";
        var diagnosticId = Guid.NewGuid().ToString("N");
        try
        {
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
            deadline.CancelAfter(TimeSpan.FromSeconds(5));
            using var client = clients.CreateClient("ApplicationMcp");
            string? session = null;
            string? protocol = null;
            var id = 0;

            async Task<JsonElement?> Rpc(string method, object? parameters = null, bool notification = false)
            {
                stage = method;
                using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(options.Value.InternalOrigin(), "/mcp"));
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
                request.Headers.Accept.ParseAdd("application/json, text/event-stream");
                request.Headers.Add("X-Correlation-ID", diagnosticId);
                if (protocol is not null) request.Headers.Add("MCP-Protocol-Version", protocol);
                if (session is not null) request.Headers.Add("Mcp-Session-Id", session);
                var requestId = ++id;
                request.Content = JsonContent.Create(notification
                    ? (object)new { jsonrpc = "2.0", method, @params = parameters }
                    : new { jsonrpc = "2.0", id = requestId, method, @params = parameters });
                using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, deadline.Token);
                if (!response.IsSuccessStatusCode)
                    throw new ProbeFailure(response.StatusCode == System.Net.HttpStatusCode.Unauthorized ? "reauth_required" :
                        response.StatusCode == System.Net.HttpStatusCode.Forbidden ? "access_denied" : "prista_unavailable",
                        $"HTTP {(int)response.StatusCode}. " + (response.StatusCode == System.Net.HttpStatusCode.Unauthorized
                            ? "Sign in again." : response.StatusCode == System.Net.HttpStatusCode.Forbidden
                                ? "Check account permissions and the MCP origin policy." : "Check the API endpoint and server logs."));
                if (method == "initialize" && response.Headers.TryGetValues("Mcp-Session-Id", out var sessions))
                    session = sessions.Single();
                if (notification) return null;
                return await ReadResult(response, requestId, deadline.Token);
            }

            var initialized = (await Rpc("initialize", new { protocolVersion = "2025-11-25", capabilities = new { },
                clientInfo = new { name = "prista-connection-check", version = "2" } }))!.Value;
            if (!initialized.TryGetProperty("protocolVersion", out var version) || version.ValueKind != JsonValueKind.String ||
                version.GetString() is not ("2025-03-26" or "2025-06-18" or "2025-11-25"))
                throw new ProbeFailure("configuration_error", "The server negotiated an unsupported MCP protocol version.");
            protocol = version.GetString();
            await Rpc("notifications/initialized", notification: true);
            var names = new HashSet<string>(StringComparer.Ordinal);
            var cursors = new HashSet<string>(StringComparer.Ordinal);
            string? cursor = null;
            do
            {
                var result = (await Rpc("tools/list", cursor is null ? new { } : (object)new { cursor }))!.Value;
                if (!result.TryGetProperty("tools", out var tools) || tools.ValueKind != JsonValueKind.Array)
                    throw new ProbeFailure("configuration_error", "tools/list returned no tools array.");
                foreach (var tool in tools.EnumerateArray())
                {
                    if (tool.ValueKind != JsonValueKind.Object || !tool.TryGetProperty("name", out var name) || name.ValueKind != JsonValueKind.String)
                        throw new ProbeFailure("configuration_error", "tools/list returned an invalid tool definition.");
                    names.Add(name.GetString()!);
                }
                cursor = result.TryGetProperty("nextCursor", out var next) && next.ValueKind != JsonValueKind.Null
                    ? next.ValueKind == JsonValueKind.String ? next.GetString() : throw new ProbeFailure("configuration_error", "Invalid tool pagination cursor.")
                    : null;
                if (cursor is not null && (!cursors.Add(cursor) || cursors.Count >= 100))
                    throw new ProbeFailure("configuration_error", "Tool pagination repeated a cursor or exceeded 100 pages.");
            } while (cursor is not null);
            var missing = RequiredTools.Except(names).ToArray();
            if (missing.Length != 0) throw new ProbeFailure("configuration_error", "Missing MCP tools: " + string.Join(", ", missing) + ". Update and reconnect the API.");
            return new("connected", "PristaTech MCP tools connected. Check My Apps for each app's integration and authorization status.");
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
        catch (Exception e) when (e is ProbeFailure or HttpRequestException or OperationCanceledException or JsonException or IOException or InvalidOperationException)
        {
            var state = e is ProbeFailure failure ? failure.State : e is InvalidOperationException ? "configuration_error" : "prista_unavailable";
            var detail = e switch
            {
                ProbeFailure probeError => probeError.Message,
                OperationCanceledException => "The MCP connection check timed out after 5 seconds.",
                HttpRequestException => "Could not reach the MCP endpoint. Verify the API is running at ApplicationMcp:InternalApiBaseUrl.",
                InvalidOperationException => "Check ApplicationMcp configuration and the server response format.",
                _ => "Invalid or incomplete MCP response. Check server logs."
            };
            // Do not log tokens, session IDs, raw responses or remote error messages.
            logger.LogWarning("MCP probe {DiagnosticId} failed at {Stage}: {State}; {FailureType}; {Detail}", diagnosticId, stage, state, e.GetType().Name, detail);
            return new(state, $"MCP {stage}: {detail} Diagnostic ID: {diagnosticId}.");
        }
    }

    private static JsonElement? Match(string text, int id)
    {
        using var document = JsonDocument.Parse(text);
        var root = document.RootElement;
        if (root.ValueKind != JsonValueKind.Object || !root.TryGetProperty("jsonrpc", out var version) || version.GetString() != "2.0")
            throw new ProbeFailure("configuration_error", "Invalid JSON-RPC envelope.");
        if (!root.TryGetProperty("id", out var responseId)) return null; // SSE notification
        if (responseId.ValueKind != JsonValueKind.Number || !responseId.TryGetInt32(out var value) || value != id)
            throw new ProbeFailure("configuration_error", "JSON-RPC response ID does not match the request.");
        if (root.TryGetProperty("error", out var error))
        {
            var code = error.ValueKind == JsonValueKind.Object && error.TryGetProperty("code", out var number) && number.TryGetInt32(out var parsed) ? parsed.ToString() : "unknown";
            throw new ProbeFailure("configuration_error", $"JSON-RPC error {code}. Check server logs for this diagnostic ID.");
        }
        if (!root.TryGetProperty("result", out var result) || result.ValueKind != JsonValueKind.Object)
            throw new ProbeFailure("configuration_error", "Missing JSON-RPC result object.");
        return result.Clone();
    }

    private static async Task<JsonElement> ReadResult(HttpResponseMessage response, int id, CancellationToken ct)
    {
        const int limit = 262144;
        var type = response.Content.Headers.ContentType?.MediaType;
        if (type == "application/json")
        {
            await response.Content.LoadIntoBufferAsync(limit, ct);
            return Match(await response.Content.ReadAsStringAsync(ct), id) ?? throw new IOException("Missing response ID.");
        }
        if (type != "text/event-stream") throw new ProbeFailure("configuration_error", "Expected application/json or text/event-stream.");
        using var stream = await response.Content.ReadAsStreamAsync(ct);
        using var reader = new StreamReader(stream);
        var data = new StringBuilder();
        var size = 0;
        // Bound reads even when a peer sends an unterminated line; stop at the matching reply,
        // without waiting for a keep-alive SSE connection to close.
        var buffer = new char[1];
        var line = new StringBuilder();
        while (await reader.ReadAsync(buffer.AsMemory(), ct) != 0)
        {
            if (++size > limit) throw new IOException("MCP response exceeded the size limit.");
            if (buffer[0] != '\n') { line.Append(buffer[0]); continue; }
            var text = line.ToString().TrimEnd('\r');
            line.Clear();
            if (text.Length == 0)
            {
                if (data.Length == 0) continue;
                var result = Match(data.ToString(), id);
                data.Clear();
                if (result.HasValue) return result.Value;
            }
            else if (text.StartsWith("data:", StringComparison.Ordinal))
            {
                if (data.Length > 0) data.Append('\n');
                data.Append(text.AsSpan(5).TrimStart(' '));
            }
        }
        throw new IOException("MCP stream ended before its response.");
    }
}
