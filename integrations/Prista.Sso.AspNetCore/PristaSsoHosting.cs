using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Options;

namespace Prista.Sso;

public static class PristaSsoHosting
{
    public static IEndpointRouteBuilder MapPristaSso(this IEndpointRouteBuilder endpoints, string prefix = "/api/integrations/prista")
    {
        var group = endpoints.MapGroup(prefix).AllowAnonymous();
        group.MapPost("/sign-in/start", (StartPristaSignIn request, HttpContext context, PristaSignIn signIn, CancellationToken ct) =>
            Run(context, async () => Results.Ok(await signIn.Start(context, request.ReturnUrl, ct))));
        group.MapPost("/sign-in/complete", (CompletePristaSignIn request, HttpContext context, PristaSignIn signIn, PristaSsoClient client, IPristaSsoSessionIssuer issuer, CancellationToken ct) =>
            Run(context, async () =>
            {
                var proof = await signIn.Complete(context, request.State, ct);
                var identity = await client.Consume(request.Ticket, "sso", ct, proof.CodeVerifier);
                return Results.Ok(new { auth = await issuer.Issue(identity, ct), returnUrl = proof.ReturnUrl });
            }));
        group.MapPost("/exchange", (PristaPortalTicket request, HttpContext context, PristaSsoClient client, IPristaSsoSessionIssuer issuer, CancellationToken ct) =>
            Run(context, async () => Results.Ok(await issuer.Issue(await client.Consume(request.Ticket, "sso", ct), ct))));
        return endpoints;
    }

    private static async Task<IResult> Run(HttpContext context, Func<Task<IResult>> action)
    {
        context.Response.Headers.CacheControl = "no-store";
        context.Response.Headers["Referrer-Policy"] = "no-referrer";
        try { return await action(); }
        catch (UnauthorizedAccessException) { return Results.Json(new { message = "Sign-in was rejected or expired. Start again from the app." }, statusCode: 401); }
        catch (Exception e) when (e is HttpRequestException or IOException or OperationCanceledException or InvalidOperationException or System.Text.Json.JsonException)
        { return Results.Json(new { message = "Prista sign-in is currently unavailable. Try again or use the app's existing login." }, statusCode: 503); }
    }

    public static IServiceCollection AddPristaSso(this IServiceCollection services, Action<PristaSsoOptions> configure)
    {
        services.Configure(configure);
        services.AddDataProtection();
        services.TryAddSingleton(TimeProvider.System);
        services.AddScoped<PristaSignIn>();
        services.AddScoped<PristaSsoClient>();
        services.AddHttpClient(PristaSsoClient.HttpClientName, client => client.Timeout = TimeSpan.FromSeconds(15))
            .RedactLoggedHeaders(_ => true)
            .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false, UseProxy = false });
        return services;
    }

    /// <summary>Place after authentication and before authorization and business-data middleware.</summary>
    public static IApplicationBuilder UsePristaSsoSessionValidation(this IApplicationBuilder app) => app.Use(async (context, next) =>
    {
        if (context.GetEndpoint()?.Metadata.GetMetadata<IAllowAnonymous>() is null && context.User.Identity?.IsAuthenticated == true)
        {
            var resolver = context.RequestServices.GetRequiredService<IPristaSsoSessionResolver>();
            if (resolver.IsSsoSession(context.User))
            {
                var valid = false;
                try
                {
                    var binding = await resolver.Resolve(context.User, context.RequestAborted);
                    valid = binding is not null && await context.RequestServices.GetRequiredService<PristaSsoClient>().Validate(binding, context.RequestAborted);
                }
                catch (Exception e) when (e is HttpRequestException or IOException or OperationCanceledException or InvalidOperationException or System.Text.Json.JsonException) { }
                if (!valid)
                {
                    context.Response.StatusCode = 401;
                    context.Response.Headers.CacheControl = "no-store";
                    await context.Response.WriteAsJsonAsync(new { message = "Your Prista session or app access has ended. Sign in again." });
                    return;
                }
            }
        }
        await next();
    });
}

public sealed record StartPristaSignIn([StringLength(2048)] string? ReturnUrl);
public sealed record PristaPortalTicket([Required, StringLength(64, MinimumLength = 64)] string Ticket);
public sealed record CompletePristaSignIn([Required, StringLength(64, MinimumLength = 64)] string Ticket,
    [Required, StringLength(43, MinimumLength = 43)] string State);

/// <summary>Derive a controller with the app's route; provide persistent transactions and a local session issuer.</summary>
[ApiController, AllowAnonymous]
public abstract class PristaSignInControllerBase(PristaSignIn signIn, PristaSsoClient client, IPristaSsoSessionIssuer issuer) : ControllerBase
{
    [HttpPost("start")]
    public Task<IActionResult> Start(StartPristaSignIn request, CancellationToken ct) => Run(async () => Ok(await signIn.Start(HttpContext, request.ReturnUrl, ct)));

    [HttpPost("complete")]
    public Task<IActionResult> Complete(CompletePristaSignIn request, CancellationToken ct) => Run(async () =>
    {
        var proof = await signIn.Complete(HttpContext, request.State, ct);
        var identity = await client.Consume(request.Ticket, "sso", ct, proof.CodeVerifier);
        return Ok(new { auth = await issuer.Issue(identity, ct), returnUrl = proof.ReturnUrl });
    });

    private async Task<IActionResult> Run(Func<Task<IActionResult>> action)
    {
        Response.Headers.CacheControl = "no-store";
        Response.Headers["Referrer-Policy"] = "no-referrer";
        try { return await action(); }
        catch (UnauthorizedAccessException) { return Unauthorized(new { message = "Sign-in was rejected or expired. Start again from the app." }); }
        catch (Exception e) when (e is HttpRequestException or IOException or OperationCanceledException or InvalidOperationException or System.Text.Json.JsonException)
        { return StatusCode(503, new { message = "Prista sign-in is currently unavailable. Try again or use the app's existing login." }); }
    }
}
