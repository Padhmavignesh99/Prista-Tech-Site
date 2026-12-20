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
    public async Task<IActionResult> Executions(CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        var identity = await Identity(ct);
        if (identity is null) return Unauthorized();
        var rows = await db.ApplicationActionExecutions.AsNoTracking()
            .Where(x => x.UserId == identity.Value.Owner.UserId).OrderByDescending(x => x.StartedAtUtc).Take(30).ToListAsync(ct);
        var receipts = rows.Select(row =>
        {
            JsonNode? receipt;
            try { receipt = JsonNode.Parse(row.ResultJson, new JsonNodeOptions { PropertyNameCaseInsensitive = true }); }
            catch (JsonException) { receipt = null; }
            return new { row.ExecutionId, actionName = row.ActionName.Split(':')[^1],
                status = receipt?["status"]?.GetValue<string>() ?? (row.Status == "completed" ? "indeterminate" : row.Status),
                message = receipt?["message"]?.GetValue<string>() ?? "No confirmed app result is recorded. Recover this execution before requesting another write.",
                reasonCode = receipt?["reasonCode"]?.GetValue<string>(), result = receipt?["result"],
                row.StartedAtUtc, row.CompletedAtUtc };
        }).ToArray();
        return Ok(new { activities = activity.Read(identity.Value.Owner.UserId, identity.Value.SessionId), receipts });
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
        catch (InvalidOperationException exception)
        {
            return StatusCode(503, new { message = exception.Message });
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
