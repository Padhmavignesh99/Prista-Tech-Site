using System.Net;
using System.Net.WebSockets;
using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Services;

/// <summary>A separate origin, backed by the owning API process; no public management API.</summary>
public sealed class HarnessGateway(
    IHarnessRuntimeProvider runtimes, HarnessAccessStore accessStore,
    IServiceScopeFactory scopes, IOptions<HarnessOptions> options,
    ILogger<HarnessGateway> logger) : IHostedService
{
    private readonly HarnessOptions _options = options.Value;
    private WebApplication? _app;
    public bool IsReady { get; private set; }
    private const string CookieName = "prista_harness";
    private static readonly HashSet<string> HopHeaders = new(StringComparer.OrdinalIgnoreCase)
    {
        "Connection", "Keep-Alive", "Proxy-Authenticate", "Proxy-Authorization", "TE", "Trailer", "Transfer-Encoding", "Upgrade",
        "Host", "Cookie", "Authorization", "Origin", "Referer", "Set-Cookie", "X-Frame-Options", "Content-Security-Policy"
    };

    public async Task StartAsync(CancellationToken cancellationToken)
    {
        if (!_options.Enabled) return;
        var url = new Uri(_options.GatewayUrl);
        if (!url.IsLoopback || url.Scheme != "http" || url.AbsolutePath != "/")
            throw new InvalidOperationException("Local Harness GatewayUrl must be an HTTP loopback origin.");
        var builder = WebApplication.CreateSlimBuilder(new WebApplicationOptions { Args = [], ApplicationName = typeof(HarnessGateway).Assembly.FullName });
        builder.Logging.ClearProviders(); // Access logs must not contain single-use bootstrap tickets.
        builder.WebHost.UseUrls(_options.GatewayUrl);
        _app = builder.Build();
        _app.UseWebSockets(new WebSocketOptions { KeepAliveInterval = TimeSpan.FromSeconds(20) });
        _app.Run(HandleAsync);
        try { await _app.StartAsync(cancellationToken); IsReady = true; }
        catch (IOException) { logger.LogError("Harness gateway could not bind {GatewayUrl}. Choose a free loopback port.", _options.GatewayUrl); await _app.DisposeAsync(); _app = null; }
    }

    public async Task StopAsync(CancellationToken cancellationToken)
    {
        IsReady = false;
        if (_app is not null) { await _app.StopAsync(cancellationToken); await _app.DisposeAsync(); }
    }

    public async Task<bool> IsAuthorizedAsync(HarnessAccess access, CancellationToken cancellationToken)
    {
        if (access.ExpiresAtUtc <= DateTime.UtcNow) return false;
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await db.LoginActivities.AsNoTracking().AnyAsync(x =>
            x.LoginActivityId == access.LoginSessionId && x.UserId == access.Owner.UserId && !x.IsRevoked &&
            x.User.TenantId == access.Owner.TenantId && x.User.IsActive == true && !x.User.IsBlocked && x.User.DeletedAtUtc == null,
            cancellationToken);
    }

    private async Task HandleAsync(HttpContext context)
    {
        context.Response.Headers.CacheControl = "no-store";
        context.Response.Headers["Referrer-Policy"] = "no-referrer";
        context.Response.Headers["X-Content-Type-Options"] = "nosniff";
        var host = context.Request.Host;
        var allowedHost = string.Equals(host.Host, "localhost", StringComparison.OrdinalIgnoreCase) ||
            IPAddress.TryParse(host.Host.Trim('[', ']'), out var ip) && IPAddress.IsLoopback(ip);
        if (!allowedHost || host.Port != new Uri(_options.GatewayUrl).Port)
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return;
        }
        var parts = (context.Request.Path.Value ?? "").Split('/', 4);
        if (parts.Length < 4 || parts[1] != "s" || !Guid.TryParseExact(parts[2], "N", out _)) { context.Response.StatusCode = 404; return; }
        var runtimeId = parts[2];
        var mount = $"/s/{runtimeId}/";
        if (context.Request.Query.TryGetValue("ticket", out var ticket))
        {
            if (!HttpMethods.IsGet(context.Request.Method) || context.Request.Path != mount) { context.Response.StatusCode = 400; return; }
            var parent = context.Request.Headers.Origin;
            if (parent.Count > 0 && (parent.Count != 1 || !_options.ParentOrigins.Contains(parent.ToString(), StringComparer.OrdinalIgnoreCase)))
            { context.Response.StatusCode = 403; return; }
            var session = accessStore.Exchange(ticket.ToString(), runtimeId);
            var grant = accessStore.Resolve(session, runtimeId);
            if (grant is null || !await IsAuthorizedAsync(grant, context.RequestAborted)) { context.Response.StatusCode = 401; return; }
            context.Response.Cookies.Append(CookieName, session!, new CookieOptions
            {
                HttpOnly = true, Secure = context.Request.IsHttps, SameSite = SameSiteMode.Strict, Path = mount,
                Expires = new DateTimeOffset(grant.ExpiresAtUtc), IsEssential = true
            });
            context.Response.Redirect(mount);
            return;
        }
        var access = accessStore.Resolve(context.Request.Cookies[CookieName], runtimeId);
        if (access is null || !await IsAuthorizedAsync(access, context.RequestAborted)) { context.Response.StatusCode = 401; return; }
        var origin = context.Request.Headers.Origin.ToString();
        var gatewayOrigin = $"{context.Request.Scheme}://{context.Request.Host}";
        if ((origin.Length > 0 && origin != gatewayOrigin) ||
            (origin.Length == 0 && (context.WebSockets.IsWebSocketRequest ||
                !HttpMethods.IsGet(context.Request.Method) && !HttpMethods.IsHead(context.Request.Method))))
        { context.Response.StatusCode = 403; return; }
        try
        {
            var runtime = await runtimes.StartAsync(access.Owner, context.RequestAborted);
            if (runtime.Id != runtimeId) { context.Response.StatusCode = 401; return; }
            var relative = parts[3] + context.Request.QueryString;
            var destination = new Uri(runtime.Address, relative.Length == 0 ? "." : "./" + relative);
            if (destination.Authority != runtime.Address.Authority) { context.Response.StatusCode = 400; return; }
            if (context.WebSockets.IsWebSocketRequest) await ProxySocket(context, runtime, destination, access);
            else
            {
                using var lease = runtimes.Touch(access.Owner);
                await ProxyHttp(context, runtime, destination, mount);
            }
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested) { }
        catch (Exception exception) when (exception is HttpRequestException or WebSocketException or InvalidOperationException or IOException)
        {
            if (!context.Response.HasStarted) { context.Response.StatusCode = 502; await context.Response.WriteAsync("Harness connection interrupted. Reload Chat Brain to reconnect."); }
            else context.Abort();
        }
    }

    private async Task ProxyHttp(HttpContext context, HarnessRuntimeConnection runtime, Uri destination, string mount)
    {
        var brandPresentation = HarnessBranding.Applies(destination);
        using var request = new HttpRequestMessage(new HttpMethod(context.Request.Method), destination);
        if (context.Request.ContentLength > 0 || context.Request.Headers.ContainsKey("Transfer-Encoding")) request.Content = new StreamContent(context.Request.Body);
        foreach (var header in context.Request.Headers)
        {
            // Branded assets must arrive as complete, uncompressed documents, including on reload.
            if (brandPresentation && (header.Key.Equals("Accept-Encoding", StringComparison.OrdinalIgnoreCase)
                || header.Key.Equals("Range", StringComparison.OrdinalIgnoreCase)
                || header.Key.StartsWith("If-", StringComparison.OrdinalIgnoreCase))) continue;
            if (HopHeaders.Contains(header.Key) || header.Key.StartsWith("Sec-", StringComparison.OrdinalIgnoreCase) || header.Key.StartsWith("X-", StringComparison.OrdinalIgnoreCase)) continue;
            if (!request.Headers.TryAddWithoutValidation(header.Key, header.Value.ToArray())) request.Content?.Headers.TryAddWithoutValidation(header.Key, header.Value.ToArray());
        }
        if (context.Request.Headers.ContainsKey("Origin")) request.Headers.TryAddWithoutValidation("Origin", runtime.Address.GetLeftPart(UriPartial.Authority));
        using var response = await runtime.Client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, context.RequestAborted);
        context.Response.StatusCode = (int)response.StatusCode;
        foreach (var header in response.Headers.Concat(response.Content.Headers))
            if (!HopHeaders.Contains(header.Key) && header.Key != "Location") context.Response.Headers[header.Key] = header.Value.ToArray();
        context.Response.Headers.CacheControl = "no-store";
        context.Response.Headers["Content-Security-Policy"] = "frame-ancestors " + string.Join(' ', _options.ParentOrigins.Select(x => new Uri(x).GetLeftPart(UriPartial.Authority))) + ";";
        if (response.Headers.Location is { } location)
        {
            var absolute = new Uri(destination, location);
            // Never disclose the internal listener, token, or off-runtime redirects.
            context.Response.Headers.Location = absolute.Authority == runtime.Address.Authority && !absolute.Query.Contains("token=", StringComparison.OrdinalIgnoreCase)
                ? mount + absolute.PathAndQuery.TrimStart('/') : mount;
        }
        if (brandPresentation && response.IsSuccessStatusCode && !HttpMethods.IsHead(context.Request.Method))
        {
            var content = HarnessBranding.Transform(destination, await response.Content.ReadAsStringAsync(context.RequestAborted));
            foreach (var header in new[] { "Content-Length", "Content-Encoding", "ETag", "Last-Modified", "Content-MD5", "Accept-Ranges", "Content-Range" })
                context.Response.Headers.Remove(header);
            await context.Response.WriteAsync(content, context.RequestAborted);
        }
        else
        {
            // Forward RPC and streaming responses immediately. The runtime's periodic
            // checkpoint and shutdown save own persistence, never the transport pump.
            context.Features.Get<Microsoft.AspNetCore.Http.Features.IHttpResponseBodyFeature>()?.DisableBuffering();
            await using var source = await response.Content.ReadAsStreamAsync(context.RequestAborted);
            var buffer = new byte[64 * 1024];
            int count;
            while ((count = await source.ReadAsync(buffer, context.RequestAborted)) > 0)
            {
                await context.Response.Body.WriteAsync(buffer.AsMemory(0, count), context.RequestAborted);
                await context.Response.Body.FlushAsync(context.RequestAborted);
            }
        }
    }

    private async Task ProxySocket(HttpContext context, HarnessRuntimeConnection runtime, Uri destination, HarnessAccess access)
    {
        using var upstream = new ClientWebSocket();
        upstream.Options.Cookies = runtime.Cookies;
        upstream.Options.SetRequestHeader("Origin", runtime.Address.GetLeftPart(UriPartial.Authority));
        foreach (var protocol in context.WebSockets.WebSocketRequestedProtocols) upstream.Options.AddSubProtocol(protocol);
        var wsUri = new UriBuilder(destination) { Scheme = "ws" }.Uri;
        await upstream.ConnectAsync(wsUri, context.RequestAborted);
        using var downstream = await context.WebSockets.AcceptWebSocketAsync(upstream.SubProtocol);
        using var lifetime = CancellationTokenSource.CreateLinkedTokenSource(context.RequestAborted);
        var outgoing = CopySocket(downstream, upstream, access.Owner, lifetime.Token);
        var incoming = CopySocket(upstream, downstream, access.Owner, lifetime.Token);
        var authorization = MonitorAuthorization(access, lifetime.Token);
        await Task.WhenAny(outgoing, incoming, authorization);
        await lifetime.CancelAsync();
        downstream.Abort(); upstream.Abort();
        try { await Task.WhenAll(outgoing, incoming, authorization); }
        catch (Exception exception) when (exception is OperationCanceledException or WebSocketException) { }
    }

    private async Task MonitorAuthorization(HarnessAccess access, CancellationToken cancellationToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(10));
        while (await timer.WaitForNextTickAsync(cancellationToken))
            if (!await IsAuthorizedAsync(access, cancellationToken)) return;
    }

    private async Task CopySocket(WebSocket source, WebSocket target, HarnessOwner owner, CancellationToken cancellationToken)
    {
        var buffer = new byte[64 * 1024];
        while (source.State == WebSocketState.Open && target.State == WebSocketState.Open)
        {
            var result = await source.ReceiveAsync(buffer.AsMemory(), cancellationToken);
            if (result.MessageType == WebSocketMessageType.Close) return;
            using var activity = runtimes.Touch(owner);
            await target.SendAsync(buffer.AsMemory(0, result.Count), result.MessageType, result.EndOfMessage, cancellationToken);
        }
    }
}
