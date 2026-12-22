using System.Security.Claims;
using API.Data;
using API.Services;
using API.Presentation.Mcp;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace API.Controllers;

[ApiController, Authorize, Route("api/chat-brain/runtime")]
public sealed class HarnessController(
    IHarnessRuntimeProvider provider, HarnessAccessStore accessStore, HarnessGateway gateway,
    AppDbContext db, IOptions<HarnessOptions> options, McpTaskActivityStore activity,
    McpConnectionProbe? probe = null, McpRuntimeCredentials? credentials = null) : ControllerBase
{
    [HttpGet("status")]
    public async Task<IActionResult> Status(CancellationToken cancellationToken)
    {
        var identity = await Identity(cancellationToken);
        if (identity is null) return Unauthorized();
        if (!gateway.IsReady) return Ok(new HarnessRuntimeStatus("unavailable", "The local Harness gateway is unavailable. Check API startup logs and port 5300."));
        return Ok(provider.Status(identity.Value.Owner));
    }

    [HttpPost("launch")]
    public Task<IActionResult> Launch(CancellationToken cancellationToken) => Open(false, cancellationToken);

    [HttpPost("restart")]
    public Task<IActionResult> Restart(CancellationToken cancellationToken) => Open(true, cancellationToken);

    [HttpPost("warmup")]
    public Task<IActionResult> Warmup(CancellationToken cancellationToken) => Open(false, cancellationToken, issueTicket: false);

    [HttpGet("application-connection")]
    public async Task<IActionResult> ApplicationConnection(CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        var identity = await Identity(ct);
        if (identity is null) return Unauthorized();
        var token = AccessToken();
        await provider.ConfigureApplicationMcpAsync(identity.Value.Owner, identity.Value.SessionId, identity.Value.Expires, token, ct);
        return Ok(await ConnectionStatus(identity.Value.Owner, identity.Value.SessionId, token, ct));
    }

    [HttpGet("executions")]
    public async Task<IActionResult> Executions([FromServices] PurchasedAppService apps,
        [FromServices] ExecutionReceiptProtection protection, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        var identity = await Identity(ct);
        if (identity is null) return Unauthorized();
        var rows = await db.ApplicationActionExecutions.AsNoTracking()
            .Where(x => x.UserId == identity.Value.Owner.UserId && x.TenantId == identity.Value.Owner.TenantId).OrderByDescending(x => x.StartedAtUtc).Take(30).ToListAsync(ct);
        static JsonObject? ReadReceipt(string json)
        {
            try { return JsonNode.Parse(json, new JsonNodeOptions { PropertyNameCaseInsensitive = true }) as JsonObject; }
            catch (JsonException) { return null; }
        }
        static int? Number(JsonNode? node, string field) => node is JsonObject obj && obj[field] is JsonValue value && value.TryGetValue<int>(out var id) ? id : null;
        var parsed = new List<(API.Models.ApplicationActionExecution Row, JsonObject? Receipt)>();
        foreach (var row in rows)
        {
            JsonObject? receipt;
            try { receipt = ReadReceipt(protection.Read(row)); }
            catch (System.Security.Cryptography.CryptographicException) { continue; }
            if (Number(receipt, "softwareAppId") is int appId)
            {
                if (!await apps.CanReadHistory(appId, Number(receipt, "groupId"),
                    row.ActionName.Split(':')[^1], row.ActionName, ct)) continue;
            }
            else if (row.ActionName.Contains(':')) continue;
            if (row.ActionName.StartsWith("sheets:", StringComparison.Ordinal) && row.Status == "indeterminate" &&
                receipt?["result"] is JsonObject pending) pending.Remove("expectedRows");
            parsed.Add((row, receipt));
        }
        var activities = new List<JsonObject>();
        foreach (var entry in activity.Read(identity.Value.Owner.UserId, identity.Value.SessionId))
        {
            var item = JsonSerializer.SerializeToNode(entry, PurchasedAppService.Json)!.AsObject();
            if (Number(item, "softwareAppId") is null) item["softwareAppId"] = Number(item["outcome"], "softwareAppId");
            if (item["outcome"] is JsonObject outcome && outcome.ContainsKey("groupId")) item["groupId"] = outcome["groupId"]?.DeepClone();
            if (Number(item, "softwareAppId") is int appId)
            {
                var action = entry.ActionName ?? item["outcome"]?["action"]?.GetValue<string>();
                if (!await apps.CanReadHistory(appId, Number(item, "groupId"), action, null, ct,
                    requiresConnection: item["outcome"]?["result"] is not null)) continue;
            }
            activities.Add(item);
        }
        var appIds = parsed.Select(item => Number(item.Receipt, "softwareAppId")).Concat(activities.Select(item => Number(item, "softwareAppId")))
            .Where(id => id.HasValue).Select(id => id!.Value).Distinct().ToArray();
        var groupIds = parsed.Select(item => Number(item.Receipt, "groupId")).Concat(activities.Select(item => Number(item, "groupId")))
            .Where(id => id.HasValue).Select(id => id!.Value).Distinct().ToArray();
        var appNames = await db.Products.Where(app => appIds.Contains(app.ProductId)).ToDictionaryAsync(app => app.ProductId, app => app.Title, ct);
        var callerId = identity.Value.Owner.UserId;
        var groupNames = await db.OrganizationGroups.Where(group => groupIds.Contains(group.OrganizationGroupId) && group.IsActive != false &&
            (group.OwnerUserId == callerId || group.CreatedByUserId == callerId || db.OrganizationGroupMembers.Any(member =>
                member.OrganizationGroupId == group.OrganizationGroupId && member.TenantUserId == callerId && member.IsActive != false)))
            .ToDictionaryAsync(group => group.OrganizationGroupId, group => group.Name, ct);
        foreach (var item in activities)
        {
            item["appName"] = appNames.GetValueOrDefault(Number(item, "softwareAppId") ?? 0);
            item["groupName"] = groupNames.GetValueOrDefault(Number(item, "groupId") ?? 0);
        }
        var receipts = parsed.Select(item =>
        {
            var (row, receipt) = item;
            var appId = Number(receipt, "softwareAppId");
            var groupId = Number(receipt, "groupId");
            return new { row.ExecutionId, actionName = row.ActionName.Split(':')[^1],
                softwareAppId = appId, groupId, appName = appNames.GetValueOrDefault(appId ?? 0), groupName = groupNames.GetValueOrDefault(groupId ?? 0),
                status = receipt?["status"]?.GetValue<string>() ?? (row.Status == "completed" ? "indeterminate" : row.Status),
                message = receipt?["message"]?.GetValue<string>() ?? "No confirmed app result is recorded. Recover this execution before requesting another write.",
                reasonCode = receipt?["reasonCode"]?.GetValue<string>(), result = receipt?["result"],
                row.StartedAtUtc, row.CompletedAtUtc };
        }).ToArray();
        return Ok(new { activities, receipts });
    }

    private string AccessToken()
    {
        var authorization = Request.Headers.Authorization.ToString();
        return authorization.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase) ? authorization[7..].Trim() : Request.Cookies["prista_access"] ?? "";
    }
    private async Task<McpConnectionStatus> ConnectionStatus(HarnessOwner owner, long sessionId, string token, CancellationToken ct)
    {
        if (probe is null) return new("disabled", "Application connection diagnostics are unavailable.");
        var status = await probe.Check(token, ct);
        if (status.State != "connected") credentials?.MarkDisconnected(owner, sessionId);
        if (status.State == "connected" && credentials is not null && !credentials.HasSynchronizedTools(owner, sessionId))
            return new("reconnecting", "Application tools have not connected in this workspace. Use Reconnect apps to complete the connection.");
        return status;
    }

    private async Task<IActionResult> Open(bool restart, CancellationToken cancellationToken, bool issueTicket = true)
    {
        var identity = await Identity(cancellationToken);
        if (identity is null) return Unauthorized();
        Response.Headers.CacheControl = "no-store";
        if (!gateway.IsReady) return StatusCode(503, new { message = "The local Harness gateway is unavailable. Check API startup logs and port 5300." });
        try
        {
            if (restart) await provider.StopAsync(identity.Value.Owner, cancellationToken);
            var accessToken = AccessToken();
            await provider.ConfigureApplicationMcpAsync(identity.Value.Owner, identity.Value.SessionId, identity.Value.Expires, accessToken, cancellationToken);
            if (probe is not null)
            {
                var preflight = await probe.Check(accessToken, cancellationToken);
                if (preflight.State is not ("connected" or "disabled"))
                    return StatusCode(503, new { message = preflight.Message, reasonCode = preflight.State, applicationConnection = preflight });
            }
            var runtime = await provider.StartAsync(identity.Value.Owner, cancellationToken);
            if (!issueTicket) return Ok(new { state = "ready" });
            var ticket = accessStore.Issue(new(identity.Value.Owner, identity.Value.SessionId, identity.Value.Expires, runtime.Id));
            var gatewayUri = new UriBuilder(options.Value.GatewayUrl);
            // localhost and 127.0.0.1 are different browser sites. Match the parent
            // loopback hostname so Strict cookies also work inside its iframe.
            var parent = Request.Headers.Origin.FirstOrDefault() ?? Request.Headers.Referer.FirstOrDefault();
            if (Uri.TryCreate(parent, UriKind.Absolute, out var parentUri) && parentUri.IsLoopback && gatewayUri.Uri.IsLoopback)
                gatewayUri.Host = parentUri.Host;
            var entryUrl = $"{gatewayUri.Uri.GetLeftPart(UriPartial.Authority)}/s/{runtime.Id}/?ticket={ticket}";
            var applicationConnection = await ConnectionStatus(identity.Value.Owner, identity.Value.SessionId, accessToken, cancellationToken);
            return Ok(new { state = "ready", entryUrl, applicationConnection });
        }
        catch (InvalidOperationException)
        {
            return StatusCode(503, new { message = "Harness could not start. Check the runtime configuration and retry." });
        }
    }

    private async Task<(HarnessOwner Owner, long SessionId, DateTime Expires)?> Identity(CancellationToken cancellationToken)
    {
        if (!long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub"), out var userId) ||
            !long.TryParse(User.FindFirstValue("sessionId"), out var sessionId) ||
            !long.TryParse(User.FindFirstValue("exp"), out var expires)) return null;
        var tenant = await db.TenantUsers.AsNoTracking()
            .Where(x => x.UserId == userId && x.IsActive == true && !x.IsBlocked && x.DeletedAtUtc == null)
            .Select(x => (int?)x.TenantId).SingleOrDefaultAsync(cancellationToken);
        if (tenant is null || !await db.LoginActivities.AnyAsync(x => x.LoginActivityId == sessionId && x.UserId == userId && !x.IsRevoked, cancellationToken)) return null;
        return (new(tenant.Value, userId), sessionId, DateTimeOffset.FromUnixTimeSeconds(expires).UtcDateTime);
    }
}
