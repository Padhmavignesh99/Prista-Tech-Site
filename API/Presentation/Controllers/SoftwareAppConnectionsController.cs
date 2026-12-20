using API.Presentation.Mcp;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace API.Controllers;

public sealed record ConsumeAppTicketRequest(string Ticket, string Purpose, string? CodeVerifier = null);
public sealed record ValidateAppSessionRequest(string Grant);
public sealed record GoogleAppConnectRequest(int SoftwareAppId, int? GroupId);
public sealed record CompleteGoogleAppRequest(string State, string Code);

[ApiController, Route("api/software-app-connections")]
public sealed class SoftwareAppConnectionsController(PurchasedAppService apps, GoogleSheetsAppService sheets, IOptions<PurchasedAppOptions> options, SoftwareSsoService sso) : ControllerBase
{
    [Authorize, HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        try { return Ok(await apps.List(ct)); }
        catch (UnauthorizedAccessException) { return Forbid(); }
    }

    [Authorize, HttpPost("google/authorize")]
    public async Task<IActionResult> AuthorizeGoogle(GoogleAppConnectRequest request, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        try { return Ok(await sheets.Authorize(request.SoftwareAppId, request.GroupId, ct)); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (ArgumentException e) { return BadRequest(new { message = e.Message }); }
        catch (InvalidOperationException e) { return StatusCode(503, new { message = e.Message }); }
    }

    // The Strict sign-in cookie is unavailable on Google's cross-site navigation.
    // Transfer code/state in a fragment, then finish with an authenticated same-site POST.
    [AllowAnonymous, HttpGet("google/callback")]
    public IActionResult GoogleCallback(string? state, string? code, string? error)
    {
        Response.Headers.CacheControl = "no-store";
        Response.Headers["Referrer-Policy"] = "no-referrer";
        var destination = new Uri(PurchasedAppOptions.Origin(options.Value.FrontendOrigin), "my-apps").ToString();
        return Redirect(destination + (!string.IsNullOrEmpty(error) || string.IsNullOrWhiteSpace(state) || string.IsNullOrWhiteSpace(code)
            ? "#googleError=Google%20access%20was%20not%20approved.%20Connect%20again%20to%20continue."
            : "#googleState=" + Uri.EscapeDataString(state) + "&googleCode=" + Uri.EscapeDataString(code)));
    }

    [Authorize, HttpPost("google/complete")]
    public async Task<IActionResult> CompleteGoogle(CompleteGoogleAppRequest request, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        if (string.IsNullOrWhiteSpace(request.State) || string.IsNullOrWhiteSpace(request.Code)) return BadRequest();
        try { await sheets.CompleteAuthorization(request.State, request.Code, ct); return Ok(new { state = "connected" }); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (ArgumentException e) { return BadRequest(new { message = e.Message }); }
        catch (Exception e) when (e is InvalidOperationException or HttpRequestException or OperationCanceledException or System.Text.Json.JsonException)
        { return StatusCode(503, new { message = "Google Sheets could not connect. Try connecting again from My Apps." }); }
    }

    [Authorize, HttpGet("{id:guid}")]
    public async Task<IActionResult> Read(Guid id, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        try { return Ok(await apps.GetConnection(id, ct)); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (InvalidOperationException e) { return StatusCode(503, new { reasonCode = "configuration_error", message = e.Message }); }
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
        if (!sso.AuthenticateConnector(softwareAppId, Request.Headers["X-Prista-Connector-Key"].ToString())) return Unauthorized();
        if (string.IsNullOrEmpty(request.Ticket) || string.IsNullOrEmpty(request.Purpose)) return BadRequest();
        var identity = await sso.ConsumeTicket(softwareAppId, request.Ticket, request.Purpose, ct, codeVerifier: request.CodeVerifier);
        return identity is null ? Unauthorized() : Ok(identity);
    }

    [AllowAnonymous, HttpPost("{softwareAppId:int}/sessions/validate")]
    public async Task<IActionResult> ValidateSession(int softwareAppId, ValidateAppSessionRequest request, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        if (!sso.AuthenticateConnector(softwareAppId, Request.Headers["X-Prista-Connector-Key"].ToString())) return Unauthorized();
        var identity = await sso.ValidateSession(softwareAppId, request.Grant, ct);
        return identity is null ? Unauthorized() : Ok(identity);
    }

    [AllowAnonymous, HttpPost("{softwareAppId:int}/tickets/inspect")]
    public async Task<IActionResult> Inspect(int softwareAppId, ConsumeAppTicketRequest request, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        if (!sso.AuthenticateConnector(softwareAppId, Request.Headers["X-Prista-Connector-Key"].ToString())) return Unauthorized();
        if (request.Purpose != "link" || string.IsNullOrEmpty(request.Ticket)) return BadRequest();
        var identity = await sso.ConsumeTicket(softwareAppId, request.Ticket, "link", ct, consume: false);
        return identity is null ? Unauthorized() : Ok(identity);
    }

    [AllowAnonymous, HttpPost("{softwareAppId:int}/sessions/group")]
    public async Task<IActionResult> Group(int softwareAppId, ValidateAppSessionRequest request, CancellationToken ct)
    {
        Response.Headers.CacheControl = "no-store";
        if (!sso.AuthenticateConnector(softwareAppId, Request.Headers["X-Prista-Connector-Key"].ToString())) return Unauthorized();
        var identity = await sso.GroupDirectory(softwareAppId, request.Grant, ct);
        return identity is null ? Unauthorized() : Ok(identity);
    }
}
