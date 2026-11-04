using System.Security.Claims;
using API.Data;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Controllers;

[ApiController, Authorize, Route("api/chat-brain/runtime")]
public sealed class HarnessController(
    IHarnessRuntimeProvider provider, HarnessAccessStore accessStore, HarnessGateway gateway,
    AppDbContext db, IOptions<HarnessOptions> options) : ControllerBase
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

    private async Task<IActionResult> Open(bool restart, CancellationToken cancellationToken)
    {
        var identity = await Identity(cancellationToken);
        if (identity is null) return Unauthorized();
        Response.Headers.CacheControl = "no-store";
        if (!gateway.IsReady) return StatusCode(503, new { message = "The local Harness gateway is unavailable. Check API startup logs and port 5300." });
        try
        {
            if (restart) await provider.StopAsync(identity.Value.Owner, cancellationToken);
            var authorization = Request.Headers.Authorization.ToString();
            var accessToken = authorization.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)
                ? authorization[7..].Trim() : Request.Cookies["prista_access"] ?? "";
            await provider.ConfigureApplicationMcpAsync(identity.Value.Owner, identity.Value.SessionId, identity.Value.Expires, accessToken, cancellationToken);
            var runtime = await provider.StartAsync(identity.Value.Owner, cancellationToken);
            var ticket = accessStore.Issue(new(identity.Value.Owner, identity.Value.SessionId, identity.Value.Expires, runtime.Id));
            var gatewayUri = new UriBuilder(options.Value.GatewayUrl);
            // localhost and 127.0.0.1 are different browser sites. Match the parent
            // loopback hostname so Strict cookies also work inside its iframe.
            var parent = Request.Headers.Origin.FirstOrDefault() ?? Request.Headers.Referer.FirstOrDefault();
            if (Uri.TryCreate(parent, UriKind.Absolute, out var parentUri) && parentUri.IsLoopback && gatewayUri.Uri.IsLoopback)
                gatewayUri.Host = parentUri.Host;
            var entryUrl = $"{gatewayUri.Uri.GetLeftPart(UriPartial.Authority)}/s/{runtime.Id}/?ticket={ticket}";
            return Ok(new { state = "ready", entryUrl });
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
