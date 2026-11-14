using API.Presentation.Mcp;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers;

public sealed record ConsumeAppTicketRequest(string Ticket, string Purpose);

[ApiController, Route("api/software-app-connections")]
public sealed class SoftwareAppConnectionsController(PurchasedAppService apps) : ControllerBase
{
    [Authorize, HttpGet("{id:guid}")]
    public async Task<IActionResult> Read(Guid id, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        try { return Ok(await apps.GetConnection(id, ct)); }
        catch (UnauthorizedAccessException) { return Forbid(); }
    }

    [Authorize, HttpPost("{id:guid}/open")]
    public async Task<IActionResult> Open(Guid id, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        try { return Ok(await apps.Open(id, ct)); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (InvalidOperationException e) { return StatusCode(503, new { reasonCode = "app_unavailable_or_configuration_error", message = e.Message }); }
    }

    [AllowAnonymous, HttpPost("{softwareAppId:int}/tickets/consume")]
    public async Task<IActionResult> Consume(int softwareAppId, ConsumeAppTicketRequest request, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        if (!apps.AuthenticateConnector(softwareAppId, Request.Headers["X-Prista-Connector-Key"].ToString())) return Unauthorized();
        if (string.IsNullOrEmpty(request.Ticket) || string.IsNullOrEmpty(request.Purpose)) return BadRequest();
        var identity = await apps.ConsumeTicket(softwareAppId, request.Ticket, request.Purpose, ct);
        return identity is null ? Unauthorized() : Ok(identity);
    }

    [AllowAnonymous, HttpPost("{softwareAppId:int}/tickets/inspect")]
    public async Task<IActionResult> Inspect(int softwareAppId, ConsumeAppTicketRequest request, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        if (!apps.AuthenticateConnector(softwareAppId, Request.Headers["X-Prista-Connector-Key"].ToString())) return Unauthorized();
        if (request.Purpose != "link" || string.IsNullOrEmpty(request.Ticket)) return BadRequest();
        var identity = await apps.ConsumeTicket(softwareAppId, request.Ticket, "link", ct, consume: false);
        return identity is null ? Unauthorized() : Ok(identity);
    }
}
