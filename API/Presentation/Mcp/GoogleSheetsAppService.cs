using System.Net;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Presentation.Mcp;

/// <summary>User-authorized Sheets actions. Endpoints and identity never come from model input.</summary>
public sealed class GoogleSheetsAppService(AppDbContext db, SoftwareEntitlementService entitlements,
    IHttpContextAccessor accessor, IOptions<GoogleSheetsOptions> options, IOptions<PurchasedAppOptions> purchasedOptions,
    IDataProtectionProvider protection, IHttpClientFactory clients, ExecutionReceiptProtection receipts)
{
    public static readonly string[] Actions = ["find_spreadsheets", "read_sheet", "append_rows"];
    private const string Scopes = "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.metadata.readonly";
    private readonly GoogleSheetsOptions config = options.Value;
    private sealed record Credentials(string AccessToken, string RefreshToken, DateTime ExpiresAtUtc);
    private sealed record OAuthState(int AppId, int? GroupId, string Ticket, string Verifier);
    private IDataProtector Protector(string purpose) => protection.CreateProtector("Prista.GoogleSheets.v1", purpose);
    public bool Matches(int id, string name) => config.SoftwareAppId > 0 ? config.SoftwareAppId == id :
        new[] { "googlesheet", "googlesheets" }.Contains(new string(name.Where(char.IsLetterOrDigit).ToArray()).ToLowerInvariant());
    public async Task<bool> Handles(int id, CancellationToken ct) =>
        Matches(id, await db.Products.Where(x => x.ProductId == id).Select(x => x.Title).SingleOrDefaultAsync(ct) ?? "");
    public string Availability => config.Configured ? "available" : "configuration_error";
    public string ConnectUrl(int appId, int? groupId) => new Uri(PurchasedAppOptions.Origin(purchasedOptions.Value.FrontendOrigin),
        $"my-apps?connectApp={appId}" + (groupId.HasValue ? $"&groupId={groupId}" : "")).ToString();

    private (long User, long Session) Caller()
    {
        var user = accessor.HttpContext?.User;
        if (user?.Identity?.IsAuthenticated != true || !long.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub"), out var id) ||
            !long.TryParse(user.FindFirstValue("sessionId"), out var session)) throw new UnauthorizedAccessException();
        return (id, session);
    }
    private async Task<SoftwareEntitlement> Access(int appId, int? groupId, CancellationToken ct)
    {
        var caller = Caller();
        if (!await db.LoginActivities.AnyAsync(x => x.LoginActivityId == caller.Session && x.UserId == caller.User && !x.IsRevoked, ct))
            throw new UnauthorizedAccessException("Sign in again to connect your app.");
        if (!await Handles(appId, ct)) throw new ArgumentException("This is not a Google Sheets app.");
        return await entitlements.Resolve(caller.User, appId, groupId, ct, allowGroupFallback: false) ?? throw new UnauthorizedAccessException("An active license is required in this account context.");
    }
    private async Task<SoftwareAppConnection?> Connection(SoftwareEntitlement access, CancellationToken ct) =>
        await db.SoftwareAppConnections.SingleOrDefaultAsync(x => x.UserId == access.UserId && x.TenantId == access.TenantId &&
            x.SoftwareAppId == access.SoftwareAppId && x.ContextKey == access.ContextKey, ct);
    public async Task<object> Authorize(int appId, int? groupId, CancellationToken ct)
    {
        var access = await Access(appId, groupId, ct);
        if (!config.Configured) throw new InvalidOperationException("Google Sheets OAuth is not configured. Configure GoogleSheets:ClientId, ClientSecret and RedirectUri on the API.");
        var row = await Connection(access, ct);
        if (row is null)
        {
            row = new() { TenantId = access.TenantId, UserId = access.UserId, SoftwareAppId = appId, GroupId = groupId, ContextKey = access.ContextKey };
            db.SoftwareAppConnections.Add(row);
            try { await db.SaveChangesAsync(ct); }
            catch (DbUpdateException) { db.Entry(row).State = EntityState.Detached; row = await Connection(access, ct) ?? throw new InvalidOperationException("Retry connecting Google Sheets."); }
        }
        var ticket = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var verifier = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        db.SoftwareAppConnectionTickets.Add(new() { TokenHash = Hash(ticket), ConnectionId = row.Id, LoginSessionId = Caller().Session,
            Purpose = "google_oauth", ExpiresAtUtc = DateTime.UtcNow.AddMinutes(10) });
        await db.SaveChangesAsync(ct);
        var state = Protector("oauth").Protect(JsonSerializer.Serialize(new OAuthState(appId, groupId, ticket, verifier)));
        var challenge = Convert.ToBase64String(SHA256.HashData(Encoding.ASCII.GetBytes(verifier))).TrimEnd('=').Replace('+', '-').Replace('/', '_');
        return new { destination = "https://accounts.google.com/o/oauth2/v2/auth?" + Query(new() {
            ["client_id"] = config.ClientId, ["redirect_uri"] = config.RedirectUri, ["response_type"] = "code", ["scope"] = Scopes,
            ["access_type"] = "offline", ["prompt"] = "consent", ["state"] = state, ["code_challenge"] = challenge, ["code_challenge_method"] = "S256" }) };
    }
    public async Task CompleteAuthorization(string state, string code, CancellationToken ct)
    {
        OAuthState data;
        try { data = JsonSerializer.Deserialize<OAuthState>(Protector("oauth").Unprotect(state)) ?? throw new CryptographicException(); }
        catch (Exception e) when (e is CryptographicException or JsonException) { throw new ArgumentException("Invalid Google connection state."); }
        var access = await Access(data.AppId, data.GroupId, ct);
        var row = await Connection(access, ct) ?? throw new UnauthorizedAccessException();
        var hash = Hash(data.Ticket);
        var ticket = await db.SoftwareAppConnectionTickets.SingleOrDefaultAsync(x => x.TokenHash == hash && x.ConnectionId == row.Id &&
            x.Purpose == "google_oauth" && x.LoginSessionId == Caller().Session, ct);
        if (ticket is null || ticket.ConsumedAtUtc.HasValue || ticket.ExpiresAtUtc <= DateTime.UtcNow) throw new ArgumentException("Google connection expired. Connect again from My Apps.");
        ticket.ConsumedAtUtc = DateTime.UtcNow;
        try { await db.SaveChangesAsync(ct); } catch (DbUpdateConcurrencyException) { throw new ArgumentException("Google connection already used."); }
        var token = await Token(new() { ["code"] = code, ["code_verifier"] = data.Verifier, ["redirect_uri"] = config.RedirectUri, ["grant_type"] = "authorization_code" }, ct);
        if (token.RefreshToken.Length == 0) throw new InvalidOperationException("Google did not grant offline access. Connect again and approve access.");
        row.ProtectedCredentials = Protector(row.Id.ToString()).Protect(JsonSerializer.Serialize(token));
        row.State = "connected"; row.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }
    private async Task<Credentials> Token(Dictionary<string, string> fields, CancellationToken ct)
    {
        fields["client_id"] = config.ClientId; fields["client_secret"] = config.ClientSecret;
        using var response = await clients.CreateClient("GoogleSheets").PostAsync("https://oauth2.googleapis.com/token", new FormUrlEncodedContent(fields), ct);
        if (!response.IsSuccessStatusCode) throw new InvalidOperationException("Google authorization expired or was denied. Reconnect Google Sheets in My Apps.");
        var json = await ReadJson(response, ct);
        var accessToken = json["access_token"]?.GetValue<string>();
        if (string.IsNullOrWhiteSpace(accessToken)) throw new InvalidOperationException("Google did not return an access token. Connect again in My Apps.");
        return new(accessToken, json["refresh_token"]?.GetValue<string>() ?? "", DateTime.UtcNow.AddSeconds(json["expires_in"]?.GetValue<int>() ?? 3600));
    }
    private async Task<string> AccessToken(SoftwareAppConnection row, CancellationToken ct)
    {
        Credentials token;
        try { token = JsonSerializer.Deserialize<Credentials>(Protector(row.Id.ToString()).Unprotect(row.ProtectedCredentials!))!; }
        catch (Exception e) when (e is CryptographicException or JsonException or ArgumentNullException) { throw new InvalidOperationException("Reconnect Google Sheets in My Apps."); }
        if (token.ExpiresAtUtc <= DateTime.UtcNow.AddMinutes(1))
        {
            var refreshed = await Token(new() { ["refresh_token"] = token.RefreshToken, ["grant_type"] = "refresh_token" }, ct);
            token = refreshed with { RefreshToken = refreshed.RefreshToken.Length == 0 ? token.RefreshToken : refreshed.RefreshToken };
            row.ProtectedCredentials = Protector(row.Id.ToString()).Protect(JsonSerializer.Serialize(token));
            await db.SaveChangesAsync(ct);
        }
        return token.AccessToken;
    }
    public async Task<object> Inspect(int appId, int? groupId, string action, CancellationToken ct)
    {
        await Access(appId, groupId, ct);
        if (!Actions.Contains(action)) throw new ArgumentException("Unsupported Google Sheets action.");
        var schema = JsonNode.Parse(action switch {
            "find_spreadsheets" => """{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":200}},"required":["name"],"additionalProperties":false}""",
            "read_sheet" => """{"type":"object","properties":{"spreadsheetId":{"type":"string"},"sheetName":{"type":"string"}},"required":["spreadsheetId","sheetName"],"additionalProperties":false}""",
            _ => """{"type":"object","properties":{"spreadsheetId":{"type":"string"},"sheetName":{"type":"string"},"rows":{"type":"array","minItems":1,"maxItems":100,"items":{"type":"array","minItems":1,"maxItems":100,"items":{"type":["string","number","boolean"]}}}},"required":["spreadsheetId","sheetName","rows"],"additionalProperties":false}"""
        });
        return new { softwareAppId = appId, groupId, actionName = action, inputSchema = schema,
            description = action == "append_rows" ? "Append literal rows to an existing tab. Read the sheet first and match its columns. Completion requires Google's append receipt and a matching read-back. Never retry an indeterminate append with a new UUID." :
                action == "find_spreadsheets" ? "Find exact file names in the connected Google account. If multiple files match, ask the user to choose the spreadsheet ID." : "Read the first 100 rows and columns of an existing tab, including column headers. Use these to prepare correctly shaped rows." };
    }
    public async Task<PurchasedAppResult> Execute(int appId, int? groupId, string action, Guid executionId, JsonElement input, CancellationToken ct)
    {
        var access = await Access(appId, groupId, ct);
        await Inspect(appId, groupId, action, ct);
        Validate(action, input);
        if (executionId == Guid.Empty) throw new ArgumentException("A new execution UUID is required.");
        var name = $"sheets:{appId}:{access.ContextKey}:{action}";
        var hash = Hash(name + "\n" + Canonical(input));
        var old = await db.ApplicationActionExecutions.AsNoTracking().SingleOrDefaultAsync(x => x.TenantId == access.TenantId && x.UserId == access.UserId && x.ExecutionId == executionId, ct);
        var connection = await Connection(access, ct);
        if (old is not null) return Visible(Replay(old, hash, appId, groupId, action), connection);
        if (!config.Configured) return new(executionId, appId, groupId, action, "failed", "configuration_error", "Google Sheets OAuth is not configured on the API.");
        if (connection?.State != "connected" || connection.ProtectedCredentials is null)
            return new(executionId, appId, groupId, action, "requires_user_action", "google_authorization_required", "Connect Google Sheets in My Apps, then run this task again.", ConnectUrl(appId, groupId));
        string token;
        try { token = await AccessToken(connection, ct); }
        catch (InvalidOperationException) { connection.State = "reauth_required"; await db.SaveChangesAsync(ct); return new(executionId, appId, groupId, action, "requires_user_action", "google_authorization_required", "Reconnect Google Sheets in My Apps.", ConnectUrl(appId, groupId)); }
        var row = new ApplicationActionExecution { TenantId = access.TenantId, UserId = access.UserId, ExecutionId = executionId, ActionName = name, InputHash = hash, StartedAtUtc = DateTime.UtcNow };
        db.ApplicationActionExecutions.Add(row);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException) { db.Entry(row).State = EntityState.Detached; return Visible(Replay(await db.ApplicationActionExecutions.AsNoTracking().SingleAsync(x => x.TenantId == access.TenantId && x.UserId == access.UserId && x.ExecutionId == executionId, ct), hash, appId, groupId, action), connection); }
        var dispatched = false;
        var appendAcknowledged = false;
        JsonObject? verificationReceipt = null;
        PurchasedAppResult result;
        try
        {
            JsonNode data;
            if (action == "find_spreadsheets")
            {
                var fileName = input.GetProperty("name").GetString()!.Replace("\\", "\\\\").Replace("'", "\\'");
                var query = $"trashed = false and mimeType = 'application/vnd.google-apps.spreadsheet' and name = '{fileName}'";
                data = await Send(HttpMethod.Get, "https://www.googleapis.com/drive/v3/files?" + Query(new() { ["q"] = query, ["fields"] = "nextPageToken,files(id,name,webViewLink)", ["pageSize"] = "100" }), token, null, ct);
            }
            else
            {
                var id = input.GetProperty("spreadsheetId").GetString()!;
                var sheet = input.GetProperty("sheetName").GetString()!;
                var range = "'" + sheet.Replace("'", "''") + "'!A1:CV100";
                var prefix = "https://sheets.googleapis.com/v4/spreadsheets/" + Uri.EscapeDataString(id) + "/values/";
                if (action == "read_sheet") data = await Send(HttpMethod.Get, prefix + Uri.EscapeDataString(range) + "?valueRenderOption=UNFORMATTED_VALUE", token, null, ct);
                else
                {
                    var rows = JsonNode.Parse(input.GetProperty("rows").GetRawText())!;
                    // Check the target tab and header shape before any write.
                    var before = await Send(HttpMethod.Get, prefix + Uri.EscapeDataString(range) + "?valueRenderOption=UNFORMATTED_VALUE", token, null, ct);
                    var headers = before["values"]?[0]?.AsArray();
                    if (headers is null || headers.Count == 0 || rows.AsArray().Any(r => r!.AsArray().Count != headers.Count))
                        throw new ArgumentException("Read the target sheet first. Each row must match its existing header column count.");
                    ct.ThrowIfCancellationRequested();
                    dispatched = true;
                    data = await Send(HttpMethod.Post, prefix + Uri.EscapeDataString("'" + sheet.Replace("'", "''") + "'!A:CV") +
                        ":append?valueInputOption=RAW&insertDataOption=INSERT_ROWS&includeValuesInResponse=true&responseValueRenderOption=UNFORMATTED_VALUE", token,
                        new { majorDimension = "ROWS", values = rows }, ct);
                    appendAcknowledged = true;
                    var updatedRange = data["updates"]?["updatedRange"]?.GetValue<string>();
                    if (data["spreadsheetId"]?.GetValue<string>() != id || data["updates"]?["updatedRows"]?.GetValue<int>() != rows.AsArray().Count || string.IsNullOrWhiteSpace(updatedRange))
                        throw new IOException("Google did not confirm the expected appended rows.");
                    verificationReceipt = new JsonObject { ["spreadsheetId"] = id, ["sheetName"] = sheet, ["updatedRange"] = updatedRange,
                        ["updatedRows"] = rows.AsArray().Count, ["expectedRows"] = rows.DeepClone(), ["verified"] = false };
                    var verified = await Send(HttpMethod.Get, prefix + Uri.EscapeDataString(updatedRange) + "?valueRenderOption=UNFORMATTED_VALUE", token, null, ct);
                    if (!RowsEqual(rows, verified["values"])) throw new IOException("Appended rows could not be verified.");
                    data = new JsonObject { ["spreadsheetId"] = id, ["sheetName"] = sheet, ["updatedRange"] = updatedRange, ["updatedRows"] = rows.AsArray().Count,
                        ["verified"] = true, ["url"] = "https://docs.google.com/spreadsheets/d/" + Uri.EscapeDataString(id) + "/edit" };
                }
            }
            result = new(executionId, appId, groupId, action, "completed", "confirmed", action == "append_rows" ? "Google Sheets confirmed and verified the appended rows." : "Google Sheets returned the requested data.", Result: data);
        }
        catch (GoogleRequestException e)
        {
            if (e.Status is HttpStatusCode.Unauthorized) connection.State = "reauth_required";
            var uncertain = appendAcknowledged || dispatched && (int)e.Status >= 500;
            result = uncertain
                ? new(executionId, appId, groupId, action, "indeterminate", "no_confirmed_result",
                    "The append has no verified outcome. Recover this execution to verify its saved range; never repeat the append automatically.", Result: verificationReceipt)
                : e.Status == HttpStatusCode.Unauthorized
                ? new(executionId, appId, groupId, action, "requires_user_action", "google_authorization_required", "Google authorization expired or was revoked. Reconnect Google Sheets in My Apps.", ConnectUrl(appId, groupId))
                : new(executionId, appId, groupId, action, "failed", "google_rejected",
                $"Google rejected the request (HTTP {(int)e.Status}). Check the connected account, file access and API configuration.");
        }
        catch (ArgumentException e) { result = new(executionId, appId, groupId, action, dispatched ? "indeterminate" : "failed", dispatched ? "no_confirmed_result" : "invalid_input",
            dispatched ? "The append has no verified outcome. Recover this execution; never repeat the append automatically." : e.Message, Result: verificationReceipt); }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or IOException or JsonException or InvalidOperationException)
        {
            result = new(executionId, appId, groupId, action, dispatched ? "indeterminate" : "failed", "no_confirmed_result", dispatched ?
                "The append has no verified outcome. Inspect the sheet before another write. This execution will never dispatch again." : "Google Sheets could not return the requested data. No append was dispatched.", Result: verificationReceipt);
        }
        row.Status = result.Status; row.ResultJson = receipts.Seal(row, JsonSerializer.Serialize(result, PurchasedAppService.Json)); row.CompletedAtUtc = DateTime.UtcNow;
        using var persist = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        await db.SaveChangesAsync(persist.Token);
        return Visible(result, connection);
    }

    private PurchasedAppResult Visible(PurchasedAppResult result, SoftwareAppConnection? connection)
    {
        // Expected rows are an internal verification aid. Never return them in chat or saved activity.
        if (result.Status == "indeterminate")
            return result with { Result = result.Result is null ? null : new { verified = false } };
        if (result.Status == "completed" && (!config.Configured || connection?.State != "connected" || connection.ProtectedCredentials is null))
            throw new UnauthorizedAccessException();
        return result;
    }

    public async Task<PurchasedAppResult> GetExecution(Guid executionId, CancellationToken ct)
    {
        var caller = Caller();
        var row = await db.ApplicationActionExecutions.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == caller.User && x.ExecutionId == executionId, ct) ?? throw new ArgumentException("Execution not found.");
        var parts = row.ActionName.Split(':');
        if (parts.Length != 6 || parts[0] != "sheets") throw new ArgumentException("This is not a Google Sheets execution.");
        var appId = int.Parse(parts[1]); var groupId = parts[2] == "group" ? (int?)int.Parse(parts[4]) : null;
        var access = await Access(appId, groupId, ct);
        if (access.TenantId != row.TenantId || row.ActionName != $"sheets:{appId}:{access.ContextKey}:{parts[^1]}") throw new UnauthorizedAccessException();
        var result = Replay(row, row.InputHash, appId, groupId, parts[^1]);
        var connection = await Connection(access, ct);
        if (result.Status != "indeterminate" || parts[^1] != "append_rows" || result.Result is null) return Visible(result, connection);
        // A confirmed append range can be verified again without ever sending another append.
        var receipt = JsonSerializer.SerializeToNode(result.Result) as JsonObject;
        if (receipt?["spreadsheetId"] is not JsonValue idValue || receipt["updatedRange"] is not JsonValue rangeValue || receipt["expectedRows"] is not JsonArray expectedRows) return Visible(result, connection);
        if (!config.Configured || connection?.State != "connected" || connection.ProtectedCredentials is null) return Visible(result, connection);
        try
        {
            var token = await AccessToken(connection, ct);
            var id = idValue.GetValue<string>();
            var range = rangeValue.GetValue<string>();
            var verified = await Send(HttpMethod.Get, "https://sheets.googleapis.com/v4/spreadsheets/" + Uri.EscapeDataString(id) + "/values/" + Uri.EscapeDataString(range) + "?valueRenderOption=UNFORMATTED_VALUE", token, null, ct);
            if (!RowsEqual(expectedRows, verified["values"])) return Visible(result, connection);
            receipt.Remove("expectedRows"); receipt["verified"] = true;
            receipt["url"] = "https://docs.google.com/spreadsheets/d/" + Uri.EscapeDataString(id) + "/edit";
            result = new(executionId, appId, groupId, "append_rows", "completed", "confirmed", "Google Sheets verified the original appended rows without repeating the append.", Result: receipt);
            var tracked = await db.ApplicationActionExecutions.SingleAsync(x => x.UserId == caller.User && x.TenantId == access.TenantId && x.ExecutionId == executionId, ct);
            tracked.Status = result.Status; tracked.ResultJson = receipts.Seal(tracked, JsonSerializer.Serialize(result, PurchasedAppService.Json)); tracked.CompletedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
        }
        catch (GoogleRequestException e) when (e.Status == HttpStatusCode.Unauthorized) { connection.State = "reauth_required"; await db.SaveChangesAsync(ct); }
        catch (Exception e) when (e is GoogleRequestException or HttpRequestException or OperationCanceledException or IOException or JsonException or InvalidOperationException or ArgumentException) { }
        return Visible(result, connection);
    }
    private PurchasedAppResult Replay(ApplicationActionExecution row, string hash, int appId, int? groupId, string action)
    {
        if (row.InputHash != hash) throw new ArgumentException("This UUID belongs to different input, app or context.");
        return row.Status == "running" ? new(row.ExecutionId, appId, groupId, action, "indeterminate", "execution_reserved", "This execution is reserved and will not be dispatched again. Inspect the sheet before another write.") : JsonSerializer.Deserialize<PurchasedAppResult>(receipts.Read(row), PurchasedAppService.Json)!;
    }
    private sealed class GoogleRequestException(HttpStatusCode status) : Exception { public HttpStatusCode Status => status; }
    private async Task<JsonNode> Send(HttpMethod method, string url, string token, object? body, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(method, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body is not null) request.Content = JsonContent.Create(body);
        using var response = await clients.CreateClient("GoogleSheets").SendAsync(request, ct);
        if (!response.IsSuccessStatusCode) throw new GoogleRequestException(response.StatusCode);
        return await ReadJson(response, ct);
    }
    private static async Task<JsonNode> ReadJson(HttpResponseMessage response, CancellationToken ct)
    {
        await response.Content.LoadIntoBufferAsync(2 * 1024 * 1024, ct);
        return JsonNode.Parse(await response.Content.ReadAsStringAsync(ct)) ?? throw new IOException("Missing Google response.");
    }
    private static void Validate(string action, JsonElement input)
    {
        if (input.ValueKind != JsonValueKind.Object) throw new ArgumentException("Input must be an object.");
        var required = action == "find_spreadsheets" ? new[] { "name" } : action == "read_sheet" ? ["spreadsheetId", "sheetName"] : ["spreadsheetId", "sheetName", "rows"];
        if (input.EnumerateObject().Count() != required.Length || input.EnumerateObject().Any(x => !required.Contains(x.Name))) throw new ArgumentException("Use only the inspected input properties.");
        foreach (var key in required.Where(x => x != "rows"))
            if (!input.TryGetProperty(key, out var value) || value.ValueKind != JsonValueKind.String || string.IsNullOrWhiteSpace(value.GetString()) || value.GetString()!.Length > 200) throw new ArgumentException($"Provide {key} (1-200 characters).");
        if (action != "find_spreadsheets" && input.GetProperty("spreadsheetId").GetString()!.Any(c => !char.IsAsciiLetterOrDigit(c) && c is not ('_' or '-'))) throw new ArgumentException("Provide the spreadsheet ID, not a URL.");
        if (action == "append_rows")
        {
            var rows = input.GetProperty("rows");
            if (rows.ValueKind != JsonValueKind.Array || rows.GetArrayLength() is < 1 or > 100 || rows.EnumerateArray().Any(r => r.ValueKind != JsonValueKind.Array || r.GetArrayLength() is < 1 or > 100 ||
                r.EnumerateArray().Any(c => c.ValueKind is not (JsonValueKind.String or JsonValueKind.Number or JsonValueKind.True or JsonValueKind.False) || c.ValueKind == JsonValueKind.String && c.GetString()!.Length > 10000)) || input.GetRawText().Length > 500000)
                throw new ArgumentException("Provide 1-100 rows of 1-100 literal cells, up to 500 KB total.");
        }
    }
    private static bool RowsEqual(JsonNode expected, JsonNode? actual)
    {
        // Sheets omits trailing empty cells and rows in values responses.
        var left = expected.DeepClone().AsArray(); var right = actual?.DeepClone().AsArray() ?? new JsonArray();
        foreach (var rows in new[] { left, right })
        {
            foreach (var row in rows) { var cells = row!.AsArray(); while (cells.Count > 0 && cells[^1]?.ToJsonString() == "\"\"") cells.RemoveAt(cells.Count - 1); }
            while (rows.Count > 0 && rows[^1]!.AsArray().Count == 0) rows.RemoveAt(rows.Count - 1);
        }
        return JsonNode.DeepEquals(left, right);
    }
    private static string Canonical(JsonElement value) => value.ValueKind == JsonValueKind.Object ? "{" + string.Join(',', value.EnumerateObject().OrderBy(p => p.Name, StringComparer.Ordinal).Select(p => JsonSerializer.Serialize(p.Name) + ":" + Canonical(p.Value))) + "}" :
        value.ValueKind == JsonValueKind.Array ? "[" + string.Join(',', value.EnumerateArray().Select(Canonical)) + "]" : value.GetRawText();
    private static string Query(Dictionary<string, string> values) => string.Join('&', values.Select(x => Uri.EscapeDataString(x.Key) + "=" + Uri.EscapeDataString(x.Value)));
    private static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}
