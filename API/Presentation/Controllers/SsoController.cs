using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers;

public sealed record SsoAuthorizeRequest(int AppId, string State, string CodeChallenge, int? GroupId);

[ApiController, Authorize, Route("api/sso")]
public sealed class SsoController(SoftwareSsoService sso) : ControllerBase
{
    [HttpGet("{appId:int}/workspaces")]
    public Task<IActionResult> Workspaces(int appId, CancellationToken ct) => Run(async () => Ok(await sso.Workspaces(appId, ct)));

    [HttpPost("authorize")]
    public Task<IActionResult> AuthorizeApp(SsoAuthorizeRequest request, CancellationToken ct) => Run(async () =>
        Ok(new { destination = await sso.Authorize(request.AppId, request.State, request.CodeChallenge, request.GroupId, ct) }));

    private async Task<IActionResult> Run(Func<Task<IActionResult>> action)
    {
        Response.Headers.CacheControl = "no-store";
        Response.Headers["Referrer-Policy"] = "no-referrer";
        try { return await action(); }
        catch (ArgumentException e) { return BadRequest(new { message = e.Message }); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (InvalidOperationException e) { return StatusCode(503, new { message = e.Message }); }
    }
}
