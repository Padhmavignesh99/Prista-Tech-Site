using System.Security.Claims;
using System.Text.Json;
using Json.Schema;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Prista.Sso;

namespace Prista.Tasks;

public static class PristaTaskHosting
{
    public static IServiceCollection AddPristaTasks(this IServiceCollection services)
    {
        services.AddScoped<PristaTaskRuntime>();
        return services;
    }

    public static IEndpointRouteBuilder MapPristaTasks(this IEndpointRouteBuilder endpoints)
    {
        // Tickets authenticate each request independently of browser sessions. They never appear in URLs.
        var group = endpoints.MapGroup(PristaTaskProtocol.Prefix).AllowAnonymous();
        group.MapGet("/health", () => Results.Ok(new { protocolVersion = 1 }));
        group.MapGet("/actions", (HttpContext context, PristaTaskRuntime runtime, CancellationToken ct) =>
            Run(context, async () => Results.Ok(new { protocolVersion = 1, actions = await runtime.Actions(context, ct) })));
        group.MapPost("/executions", (HttpContext context, PristaTaskRuntime runtime, CancellationToken ct) =>
            Run(context, async () =>
            {
                if (!context.Request.HasJsonContentType()) return Results.StatusCode(415);
                var ticket = context.Request.Headers[PristaTaskProtocol.TicketHeader].ToString();
                if (ticket.Length != 64 || !ticket.All(Uri.IsHexDigit)) throw new UnauthorizedAccessException();
                // Bound the actual stream, including chunked bodies, before JSON model binding.
                using var buffer = new MemoryStream();
                var bytes = new byte[4096];
                int read;
                while ((read = await context.Request.Body.ReadAsync(bytes, ct)) != 0)
                {
                    if (buffer.Length + read > 70000) return Results.StatusCode(413);
                    buffer.Write(bytes, 0, read);
                }
                PristaTaskRequest request;
                try { request = JsonSerializer.Deserialize<PristaTaskRequest>(buffer.ToArray(), PristaTaskProtocol.Json) ?? throw new ArgumentException(); }
                catch (JsonException) { return Results.BadRequest(new { message = "Invalid task JSON." }); }
                return Results.Ok(await runtime.Execute(context, request, ct));
            }));
        group.MapGet("/executions/{id:guid}", (HttpContext context, Guid id, PristaTaskRuntime runtime, CancellationToken ct) =>
            Run(context, async () => Results.Ok(await runtime.Recover(context, id, ct))));
        return endpoints;
    }

    private static async Task<IResult> Run(HttpContext context, Func<Task<IResult>> action)
    {
        context.Response.Headers.CacheControl = "no-store";
        try { return await action(); }
        catch (UnauthorizedAccessException) { return Results.Json(new { message = "App identity or permission was rejected." }, statusCode: 403); }
        catch (KeyNotFoundException) { return Results.NotFound(new { message = "Execution not found in this workspace." }); }
        catch (ArgumentException) { return Results.BadRequest(new { message = "Use the advertised action schema and original execution identity." }); }
        catch (Exception e) when (e is HttpRequestException or IOException or InvalidOperationException or JsonException or OperationCanceledException)
        { return Results.Json(new { message = "The app task service is unavailable. Recover the original execution before requesting another write." }, statusCode: 503); }
    }
}

public sealed class PristaTaskRuntime(PristaSsoClient sso, IPristaTaskAuthorization authorization,
    IPristaTaskStore store, IEnumerable<IPristaTaskHandler> handlers)
{
    private async Task<(PristaTicketIdentity Identity, ClaimsPrincipal Principal)> Authenticate(HttpContext context, CancellationToken ct)
    {
        var ticket = context.Request.Headers[PristaTaskProtocol.TicketHeader].ToString();
        var identity = await sso.Consume(ticket, "task", ct);
        var principal = await authorization.Resolve(identity, ct);
        if (principal.Identity?.IsAuthenticated != true) throw new UnauthorizedAccessException();
        context.User = principal;
        return (identity, principal);
    }

    private IReadOnlyList<IPristaTaskHandler> Registered()
    {
        var list = handlers.ToArray();
        if (list.GroupBy(x => x.Action.Name).Any(g => g.Count() != 1) || list.Any(x =>
            !System.Text.RegularExpressions.Regex.IsMatch(x.Action.Name, "^[a-z][a-z0-9_.-]{0,99}$") ||
            string.IsNullOrWhiteSpace(x.Action.Description) || x.Action.RequiredPermissions is null))
            throw new InvalidOperationException("Task handlers require unique names, descriptions and permissions.");
        return list;
    }

    public async Task<IReadOnlyList<PristaTaskAction>> Actions(HttpContext context, CancellationToken ct)
    {
        var (_, principal) = await Authenticate(context, ct);
        var actions = new List<PristaTaskAction>();
        foreach (var handler in Registered())
            if (await authorization.Permitted(principal, handler.Action, ct)) actions.Add(handler.Action);
        return actions;
    }

    public async Task<PristaTaskReceipt> Execute(HttpContext context, PristaTaskRequest request, CancellationToken ct)
    {
        var (identity, principal) = await Authenticate(context, ct);
        if (request.ExecutionId == Guid.Empty || identity.ExecutionId != request.ExecutionId || request.Input.ValueKind != JsonValueKind.Object ||
            request.Input.GetRawText().Length > 65536) throw new ArgumentException();
        var handler = Registered().SingleOrDefault(x => x.Action.Name == request.ActionName) ?? throw new ArgumentException();
        if (!await authorization.Permitted(principal, handler.Action, ct)) throw new UnauthorizedAccessException();
        if (!JsonSchema.FromText(handler.Action.InputSchema.GetRawText(), new BuildOptions { Dialect = Dialect.Draft202012 }).Evaluate(request.Input).IsValid) throw new ArgumentException();
        var scope = PristaTaskProtocol.Scope(identity);
        var hash = PristaTaskProtocol.Hash(request.ActionName, request.Input);
        var receipt = new PristaTaskReceipt(request.ExecutionId, identity.SoftwareAppId, identity.UserId, identity.TenantId,
            identity.ContextKey, request.ActionName, "running", "Execution reserved; retrieve its original receipt to recover.");
        var row = new PristaStoredTask(scope, request.ExecutionId, hash, receipt, Guid.NewGuid().ToString("N"));
        if (!await store.Reserve(row, ct))
        {
            var existing = await store.Read(scope, request.ExecutionId, ct) ?? throw new InvalidOperationException();
            if (existing.InputHash != hash) throw new ArgumentException();
            return existing.Receipt;
        }
        PristaTaskOutcome outcome;
        try { outcome = await handler.Execute(principal, request.ExecutionId, request.Input, ct); }
        catch (Exception)
        {
            // A handler may have committed before throwing, even on cancellation. Never dispatch again.
            outcome = new("indeterminate", "The operation did not return a confirmed outcome. Recover this execution before another write.");
        }
        return await Save(row, handler, outcome);
    }

    public async Task<PristaTaskReceipt> Recover(HttpContext context, Guid id, CancellationToken ct)
    {
        var (identity, principal) = await Authenticate(context, ct);
        if (identity.ExecutionId != id) throw new UnauthorizedAccessException();
        var row = await store.Read(PristaTaskProtocol.Scope(identity), id, ct) ?? throw new KeyNotFoundException();
        var handler = Registered().SingleOrDefault(x => x.Action.Name == row.Receipt.ActionName) ?? throw new InvalidOperationException();
        if (!await authorization.Permitted(principal, handler.Action, ct)) throw new UnauthorizedAccessException();
        if (row.Receipt.Status is not ("running" or "indeterminate")) return row.Receipt;
        var outcome = await handler.Recover(principal, row.Receipt, ct);
        return await Save(row, handler, outcome);
    }

    private async Task<PristaTaskReceipt> Save(PristaStoredTask row, IPristaTaskHandler handler, PristaTaskOutcome outcome)
    {
        var valid = outcome.Status is "completed" or "running" or "failed" or "cancelled" or "indeterminate";
        var schemaValid = outcome.Status != "completed" || outcome.Result.HasValue &&
            JsonSchema.FromText(handler.Action.OutputSchema.GetRawText(), new BuildOptions { Dialect = Dialect.Draft202012 }).Evaluate(outcome.Result.Value).IsValid;
        if (!valid || !schemaValid || outcome.Status == "completed" && handler.Action.ChangesData && !outcome.Verified)
            outcome = new("indeterminate", "The app did not provide schema-valid, verified completion evidence.", outcome.Result);
        var receipt = row.Receipt with { Status = outcome.Status, Message = outcome.Message, Result = outcome.Result, Verified = outcome.Verified };
        // Persist independently of a disconnected caller. CAS prevents concurrent recovery from regressing a receipt.
        using var persist = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        if (await store.Save(row with { Receipt = receipt }, persist.Token)) return receipt;
        var latest = await store.Read(row.Scope, row.ExecutionId, persist.Token) ?? throw new InvalidOperationException();
        // Polling can update a pending receipt while the original handler is still finishing.
        // Preserve an existing terminal outcome, but do not discard newly verified completion.
        if ((latest.Receipt.Status is "running" or "indeterminate") && (receipt.Status is "completed" or "failed" or "cancelled") &&
            await store.Save(latest with { Receipt = receipt }, persist.Token)) return receipt;
        return (await store.Read(row.Scope, row.ExecutionId, persist.Token) ?? throw new InvalidOperationException()).Receipt;
    }
}
