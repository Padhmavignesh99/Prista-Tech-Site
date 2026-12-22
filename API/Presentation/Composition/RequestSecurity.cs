using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Routing;
using System.Diagnostics.Metrics;

namespace API.Presentation.Composition;

public sealed class RequestSecurity(HashSet<string> allowedOrigins)
{
    public async Task Validate(HttpContext context, RequestDelegate next)
    {
        var request = context.Request;
        var mcp = request.Path.StartsWithSegments("/mcp");
        var unsafeMethod = !HttpMethods.IsGet(request.Method) && !HttpMethods.IsHead(request.Method) && !HttpMethods.IsOptions(request.Method);
        var origin = request.Headers.Origin;
        if (request.Headers.ContainsKey("Origin") && (mcp || unsafeMethod || request.Path.StartsWithSegments("/api/hubs")) &&
            (origin.Count != 1 || !allowedOrigins.Contains(origin.ToString())))
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return;
        }
        if (mcp)
        {
            const int limit = 1024 * 1024;
            if (request.ContentLength > limit) { context.Response.StatusCode = 413; return; }
            if (context.Features.Get<IHttpMaxRequestBodySizeFeature>() is { IsReadOnly: false } size)
                size.MaxRequestBodySize = Math.Min(size.MaxRequestBodySize ?? limit, limit);
        }
        if (mcp || request.Path.StartsWithSegments("/api/auth") || request.Headers.ContainsKey("Authorization") ||
            request.Cookies.ContainsKey("prista_access") || request.Headers.ContainsKey("X-Prista-Connector-Key"))
        {
            context.Response.OnStarting(() =>
            {
                context.Response.Headers.CacheControl = "private, no-store";
                return Task.CompletedTask;
            });
        }
        await next(context);
    }
}

public sealed class SecurityEvents(RequestDelegate next, ILogger<SecurityEvents> logger)
{
    public const string MeterName = "Prista.Security";
    private static readonly Counter<long> Rejections = new Meter(MeterName).CreateCounter<long>("security.requests.rejected");

    public async Task InvokeAsync(HttpContext context)
    {
        await next(context);
        var status = context.Response.StatusCode;
        if (status is not (400 or 401 or 403 or 409 or 413 or 429) && status < 500) return;
        // Route templates only. A real path, query, exception or header may contain credentials.
        var endpoint = (context.GetEndpoint() as RouteEndpoint)?.RoutePattern.RawText ?? "unmatched";
        Rejections.Add(1, new("status", status), new("endpoint", endpoint));
        logger.LogWarning("Security request status {Status} for {Endpoint}, trace {TraceId}", status, endpoint, context.TraceIdentifier);
    }
}

internal sealed class SafeHttpTraceProcessor : OpenTelemetry.BaseProcessor<System.Diagnostics.Activity>
{
    public override void OnEnd(System.Diagnostics.Activity span)
    {
        // Drop the entire URL, user-controlled headers, exception details and custom tags.
        foreach (var tag in span.TagObjects.ToArray())
            if (tag.Key is not ("http.route" or "http.request.method" or "http.response.status_code" or "network.protocol.version"))
                span.SetTag(tag.Key, null);
        span.DisplayName = span.GetTagItem("http.route") as string ?? "HTTP";
        span.SetStatus(span.Status);
    }
}
