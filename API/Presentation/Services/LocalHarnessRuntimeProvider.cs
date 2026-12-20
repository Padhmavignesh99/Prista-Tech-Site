using System.Collections.Concurrent;
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Options;
using API.Presentation.Mcp;
using System.Text.Json;

namespace API.Services;

/// <summary>Trusted local development only: processes share the host OS account.</summary>
public sealed partial class LocalHarnessRuntimeProvider(
    IOptions<HarnessOptions> options, IWebHostEnvironment environment,
    ILogger<LocalHarnessRuntimeProvider> logger, HarnessStateStore stateStore, TimeProvider? timeProvider = null,
    McpRuntimeCredentials? mcpCredentials = null, IOptions<PristaMcpOptions>? mcpOptions = null) : BackgroundService, IHarnessRuntimeProvider
{
    private sealed class Runtime : IDisposable
    {
        public readonly SemaphoreSlim Gate = new(1);
        public readonly string Id = Guid.NewGuid().ToString("N");
        public Process? Process;
        public HarnessRuntimeConnection? Connection;
        public DateTime LastUsed = DateTime.UtcNow;
        public int ActiveRequests;
        public string State = "stopped";
        public string? Error;
        public HarnessAccess? McpAccess;
        public string? AccessToken;
        public Action? RevokeMcp;
        public bool Restored;
        public void Dispose()
        {
            RevokeMcp?.Invoke();
            Connection?.Client.Dispose();
            Connection = null;
            try { if (Process is { HasExited: false }) { Process.Kill(entireProcessTree: true); Process.WaitForExit(10_000); } }
            catch (InvalidOperationException) { }
            Process?.Dispose();
            Process = null;
        }
    }

    private readonly HarnessOptions _options = options.Value;
    private readonly ConcurrentDictionary<HarnessOwner, Runtime> _runtimes = new();
    private readonly SemaphoreSlim _launchGate = new(1);
    private DateTime Now => (timeProvider ?? TimeProvider.System).GetUtcNow().UtcDateTime;

    public HarnessRuntimeStatus Status(HarnessOwner owner)
    {
        if (!_options.Enabled) return new("unavailable", "PristaTech Harness is disabled.");
        if (!File.Exists(ScriptPath)) return new("unavailable", "Install the local Harness runtime: run tools/setup-harness.ps1.");
        if (!_runtimes.TryGetValue(owner, out var runtime)) return new("stopped");
        if (runtime.State == "ready" && runtime.Process is not { HasExited: false })
            return new("failed", "The Harness process exited. Relaunch it to continue your saved sessions.");
        return new(runtime.State, runtime.Error);
    }

    private string ScriptPath => Path.GetFullPath(_options.RuntimeScript, environment.ContentRootPath);
    private string UserRoot(HarnessOwner owner) => Path.Combine(Path.GetFullPath(_options.DataDirectory, environment.ContentRootPath),
        owner.TenantId.ToString(), owner.UserId.ToString());

    public async Task PersistAsync(HarnessOwner owner, CancellationToken cancellationToken)
    {
        if (!_runtimes.TryGetValue(owner, out var runtime)) return;
        await runtime.Gate.WaitAsync(cancellationToken);
        try
        {
            if (runtime.Restored) await stateStore.SaveAsync(owner, UserRoot(owner), cancellationToken);
        }
        finally { runtime.Gate.Release(); }
    }

    public async Task ConfigureApplicationMcpAsync(HarnessOwner owner, long loginSessionId, DateTime expiresAtUtc, string accessToken, CancellationToken cancellationToken)
    {
        if (mcpCredentials is null || mcpOptions?.Value.Enabled != true) return;
        if (string.IsNullOrWhiteSpace(accessToken)) throw new InvalidOperationException("Sign in again to connect application actions.");
        var runtime = _runtimes.GetOrAdd(owner, _ => new Runtime());
        await runtime.Gate.WaitAsync(cancellationToken);
        try
        {
            var access = new HarnessAccess(owner, loginSessionId, expiresAtUtc, runtime.Id);
            // Reopening or warming the same session must not invalidate the
            // credential already in use by the running MCP client.
            if (runtime.McpAccess == access && runtime.AccessToken == accessToken) return;
            runtime.McpAccess = access;
            runtime.AccessToken = accessToken;
            runtime.RevokeMcp = () => mcpCredentials.RevokeRuntime(runtime.Id);
            if (runtime.Process is { HasExited: false }) await WriteMcpOverlay(owner, runtime, cancellationToken);
        }
        finally { runtime.Gate.Release(); }
    }

    private string McpOverlayPath(HarnessOwner owner) => Path.Combine(Path.GetFullPath(_options.DataDirectory, environment.ContentRootPath),
        owner.TenantId.ToString(), owner.UserId.ToString(), "prista-mcp.patch.yml");

    private async Task WriteMcpOverlay(HarnessOwner owner, Runtime runtime, CancellationToken cancellationToken)
    {
        if (mcpCredentials is null || mcpOptions?.Value.Enabled != true || runtime.McpAccess is null || runtime.AccessToken is null) return;
        var token = mcpCredentials.Issue(runtime.McpAccess, runtime.AccessToken);
        var endpoint = new Uri(mcpOptions.Value.InternalOrigin(), "/mcp");
        var path = McpOverlayPath(owner);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        // This application-owned overlay never overwrites user profiles or settings. The original JWT stays in API memory.
        var persona = "You are PristaTech Chat Brain, an assistant for executing the signed-in user's application workflows. " +
            "For tasks in purchased apps, use the Prista MCP tools to discover the licensed app, inspect its action schema, execute and verify the operation. " +
            "Call inspect_app_action and wait for its result before constructing execute_app_action. Copy the executionId UUID from that result exactly; never invent an ID or use a placeholder. Inspect again for each new operation. " +
            "In this Harness their callable names start with mcp__prista__. Empty MCP resources do not imply an app has no records. " +
            "Do not replace an assigned app task with coding advice, a plan or a simulated result. Report only outcomes confirmed by app execution receipts.";
        var patch = "- id: system-prompt\n  config:\n    personaPrefix: " + JsonSerializer.Serialize(persona) +
            "\n- insert:\n    - id: prista-application-mcp\n      name: '@deepseek-ai/dsh-mcp-client'\n      config:\n" +
            "        serverName: prista\n        transport: streamable-http\n        url: " + JsonSerializer.Serialize(endpoint.ToString()) + "\n" +
            "        headers:\n          Authorization: " + JsonSerializer.Serialize("Bearer " + token) + "\n" +
            "        failOnStartupError: true\n        toolCallTimeoutMs: 65000\n" +
            "        reconnect:\n          enabled: true\n          initialDelayMs: 500\n          maxDelayMs: 30000\n          maxAttempts: 10\n";
        var temporary = path + ".tmp";
        if (File.Exists(path) && await File.ReadAllTextAsync(path, cancellationToken) == patch) return;
        await File.WriteAllTextAsync(temporary, patch, cancellationToken);
        File.Move(temporary, path, overwrite: true);
    }

    public async Task<HarnessRuntimeConnection> StartAsync(HarnessOwner owner, CancellationToken cancellationToken)
    {
        if (owner.TenantId <= 0 || owner.UserId <= 0) throw new InvalidOperationException("Invalid Harness owner.");
        if (!_options.Enabled) throw new InvalidOperationException("PristaTech Harness is disabled.");
        if (!File.Exists(ScriptPath)) throw new InvalidOperationException("Install the local Harness runtime: run tools/setup-harness.ps1.");
        var runtime = _runtimes.GetOrAdd(owner, _ => new Runtime());
        await runtime.Gate.WaitAsync(cancellationToken);
        try
        {
            runtime.LastUsed = Now;
            if (runtime.Connection is not null && runtime.Process is { HasExited: false }) return runtime.Connection;
            if (runtime.Restored) await stateStore.SaveAsync(owner, UserRoot(owner), cancellationToken);
            runtime.Dispose();
            await stateStore.RestoreAsync(owner, UserRoot(owner), cancellationToken);
            runtime.Restored = true;
            runtime.State = "starting";
            runtime.Error = null;
            await _launchGate.WaitAsync(cancellationToken);
            try
            {
                if (_runtimes.Values.Count(x => x.Process is { HasExited: false }) >= _options.MaxProcesses)
                    throw new InvalidOperationException("The local Harness process limit has been reached. Try again after an idle workspace stops.");
                await LaunchAsync(owner, runtime, cancellationToken);
            }
            finally { _launchGate.Release(); }
            runtime.State = "ready";
            return runtime.Connection!;
        }
        catch (Exception exception)
        {
            runtime.Dispose();
            runtime.State = "failed";
            runtime.Error = exception is OperationCanceledException
                ? "Harness startup was cancelled or timed out. Retry the launch."
                : exception is System.ComponentModel.Win32Exception
                    ? "Node.js could not start. Install Node.js 24.9 or newer and run tools/setup-harness.ps1."
                    : exception.Message;
            throw new InvalidOperationException(runtime.Error);
        }
        finally { runtime.Gate.Release(); }
    }

    private async Task LaunchAsync(HarnessOwner owner, Runtime runtime, CancellationToken cancellationToken)
    {
        var root = Path.GetFullPath(_options.DataDirectory, environment.ContentRootPath);
        var userRoot = Path.Combine(root, owner.TenantId.ToString(), owner.UserId.ToString());
        var home = Path.Combine(userRoot, "home");
        var workspace = Path.Combine(userRoot, "workspace");
        Directory.CreateDirectory(home);
        Directory.CreateDirectory(workspace);
        await WriteMcpOverlay(owner, runtime, cancellationToken);
        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        var port = ((IPEndPoint)listener.LocalEndpoint).Port;
        listener.Stop();
        var address = new Uri($"http://127.0.0.1:{port}/");
        var publicUrl = $"{_options.GatewayUrl.TrimEnd('/')}/s/{runtime.Id}/";
        var start = new ProcessStartInfo(_options.NodeExecutable)
        {
            UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = workspace,
            RedirectStandardOutput = true, RedirectStandardError = true
        };
        start.ArgumentList.Add(ScriptPath);
        start.ArgumentList.Add("--profile");
        start.ArgumentList.Add("web");
        if (mcpOptions?.Value.Enabled == true && runtime.McpAccess is not null)
        { start.ArgumentList.Add("--patch"); start.ArgumentList.Add(McpOverlayPath(owner)); }
        foreach (var argument in new[] { "--no-open", "--host", "127.0.0.1", "--port", port.ToString(),
                     "--public-url", publicUrl, "--trusted-host", new Uri(_options.GatewayUrl).Authority })
            start.ArgumentList.Add(argument);

        // Do not inherit application/database/provider secrets into user command tools.
        var inherited = start.Environment.ToDictionary(x => x.Key, x => x.Value, StringComparer.OrdinalIgnoreCase);
        start.Environment.Clear();
        foreach (var name in new[] { "PATH", "PATHEXT", "SystemRoot", "WINDIR", "COMSPEC", "TEMP", "TMP", "USERPROFILE", "HOME", "APPDATA", "LOCALAPPDATA", "ProgramFiles", "ProgramFiles(x86)", "PSModulePath" })
            if (inherited.TryGetValue(name, out var value)) start.Environment[name] = value;
        start.Environment["DSH_HOME"] = home;
        start.Environment["NO_COLOR"] = "1";
        var ready = new TaskCompletionSource<Uri>(TaskCreationOptions.RunContinuationsAsynchronously);
        var process = new Process { StartInfo = start, EnableRaisingEvents = true };
        runtime.Process = process;
        void Observe(string? line)
        {
            if (line is null) return;
            // Startup output contains a credential. Never log or return it.
            var match = StartupUrl().Match(line);
            if (match.Success && Uri.TryCreate(match.Value, UriKind.Absolute, out var uri) &&
                uri.Authority == new Uri(_options.GatewayUrl).Authority && uri.AbsolutePath == $"/s/{runtime.Id}/")
                ready.TrySetResult(uri);
        }
        process.OutputDataReceived += (_, args) => Observe(args.Data);
        process.ErrorDataReceived += (_, args) => Observe(args.Data);
        process.Exited += (_, _) =>
        {
            if (ReferenceEquals(runtime.Process, process)) runtime.RevokeMcp?.Invoke();
            ready.TrySetException(new InvalidOperationException("Harness exited during startup. Run tools/setup-harness.ps1 to verify its dependencies."));
        };
        process.Start();
        process.BeginOutputReadLine();
        process.BeginErrorReadLine();
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, StoppingToken);
        deadline.CancelAfter(TimeSpan.FromSeconds(Math.Clamp(_options.StartupSeconds, 10, 300)));
        var startup = await ready.Task.WaitAsync(deadline.Token);
        var cookies = new CookieContainer();
        var handler = new HttpClientHandler { CookieContainer = cookies, AllowAutoRedirect = false, UseProxy = false };
        var client = new HttpClient(handler) { Timeout = Timeout.InfiniteTimeSpan };
        runtime.Connection = new(runtime.Id, address, client, cookies);
        // Exchange the upstream process token server-side under the same authority used by the proxy.
        using var request = new HttpRequestMessage(HttpMethod.Get, new Uri(address, startup.Query));
        request.Headers.Host = address.Authority;
        using var response = await client.SendAsync(request, deadline.Token);
        if (response.StatusCode != HttpStatusCode.Found && response.StatusCode != HttpStatusCode.SeeOther)
            throw new InvalidOperationException("Harness authentication could not be initialized.");
        logger.LogInformation("Harness runtime started for tenant {TenantId}, user {UserId}.", owner.TenantId, owner.UserId);
    }

    // These leases prevent an active stream or socket from being stopped as idle.
    public IDisposable Touch(HarnessOwner owner)
    {
        var runtime = _runtimes[owner];
        runtime.LastUsed = Now;
        Interlocked.Increment(ref runtime.ActiveRequests);
        return new Lease(() => { runtime.LastUsed = Now; Interlocked.Decrement(ref runtime.ActiveRequests); });
    }

    private sealed class Lease(Action release) : IDisposable { public void Dispose() => release(); }
    private CancellationToken StoppingToken;
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        StoppingToken = stoppingToken;
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(2));
        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                foreach (var (owner, runtime) in _runtimes)
                {
                    stoppingToken.ThrowIfCancellationRequested();
                    if (runtime.Process is not { HasExited: false }) continue;
                    try { await PersistAsync(owner, stoppingToken); }
                    catch (Exception exception) when (exception is not OperationCanceledException)
                    { logger.LogError(exception, "Harness database persistence failed for tenant {TenantId}, user {UserId}.", owner.TenantId, owner.UserId); }
                }
                await StopIdleAsync(stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { }
    }

    public async Task StopIdleAsync(CancellationToken cancellationToken)
    {
        foreach (var (owner, runtime) in _runtimes)
        {
            await runtime.Gate.WaitAsync(cancellationToken);
            try
            {
                if (runtime.ActiveRequests != 0 || runtime.LastUsed >= Now.AddMinutes(-Math.Max(1, _options.IdleMinutes))) continue;
                runtime.Dispose();
                if (runtime.Restored) await stateStore.SaveAsync(owner, UserRoot(owner), cancellationToken);
                runtime.Restored = false;
                runtime.AccessToken = null; runtime.McpAccess = null; runtime.State = "stopped"; runtime.Error = null;
            }
            finally { runtime.Gate.Release(); }
        }
    }

    public async Task StopAsync(HarnessOwner owner, CancellationToken cancellationToken)
    {
        if (!_runtimes.TryGetValue(owner, out var runtime)) return;
        await runtime.Gate.WaitAsync(cancellationToken);
        try
        {
            runtime.Dispose();
            if (runtime.Restored) await stateStore.SaveAsync(owner, UserRoot(owner), cancellationToken);
            runtime.Restored = false;
            runtime.AccessToken = null; runtime.McpAccess = null; runtime.State = "stopped"; runtime.Error = null;
        }
        finally { runtime.Gate.Release(); }
    }

    public override async Task StopAsync(CancellationToken cancellationToken)
    {
        await base.StopAsync(cancellationToken);
        foreach (var owner in _runtimes.Keys) await StopAsync(owner, cancellationToken);
    }

    [GeneratedRegex("https?://[^\\s\\u001b]+\\?token=[A-Za-z0-9_%.-]+")]
    private static partial Regex StartupUrl();
}
