using System.Diagnostics;
using System.Net;
using System.Text.Json;
using API.Data;
using API.Security;
using API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Fact]
    public async Task Expired_and_malformed_bearer_credentials_cannot_initialize()
    {
        await using var host = await Host.Start();
        await using var scope = host.App.Services.CreateAsyncScope();
        var settings = scope.ServiceProvider.GetRequiredService<IOptions<JwtOptions>>().Value;
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = await db.TenantUsers.SingleAsync(x => x.UserId == 2);
        var expired = new TokenService(Options.Create(new JwtOptions
        {
            Issuer = settings.Issuer, Audience = settings.Audience, Secret = settings.Secret,
            AccessTokenMinutes = -1
        })).CreateToken(user, ["User"], 22);
        foreach (var token in new[] { expired, "invalid-token" })
        {
            using var request = host.Request(Initialize(), token);
            using var response = await host.Client.SendAsync(request);
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }
    }

    [WindowsPowerShellFact]
    public async Task Diagnostic_script_verifies_real_protocol_and_never_prints_credentials()
    {
        await using var host = await Host.Start();
        var accepted = await RunDiagnostic(host.Client.BaseAddress!, host.UserToken);
        Assert.DoesNotContain(host.UserToken, accepted.Output);
        Assert.True(accepted.ExitCode == 0, accepted.Output);
        Assert.Contains("PASS initialize", accepted.Output);
        Assert.Contains("PASS tools/list", accepted.Output);
        Assert.Contains("PASS tools/call discover_actions", accepted.Output);
        Assert.Contains("No application write actions were called", accepted.Output);
        Assert.Contains("initialize", host.McpMethods);
        Assert.Contains("notifications/initialized", host.McpMethods);
        Assert.Contains("tools/list", host.McpMethods);
        Assert.Contains("tools/call", host.McpMethods);

        var rejected = await RunDiagnostic(host.Client.BaseAddress!, "private-invalid-test-token");
        Assert.NotEqual(0, rejected.ExitCode);
        Assert.Contains("401", rejected.Output);
        Assert.DoesNotContain("private-invalid-test-token", rejected.Output);
        Assert.DoesNotContain("PASS initialize", rejected.Output);
    }

    [WindowsPowerShellFact]
    public Task Login_helper_obtains_a_session_token_and_verifies_MCP_without_printing_secrets() => VerifyLoginHelper(launch: false);

    [InspectorCliFact]
    public Task Login_launcher_configures_Inspector_and_cleans_its_private_session_file() => VerifyLoginHelper(launch: true);

    private static async Task VerifyLoginHelper(bool launch)
    {
        await using var host = await Host.Start();
        const string password = "Isolated-Mcp-Test-Password-9281";
        await using (var scope = host.App.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = await db.TenantUsers.SingleAsync(x => x.UserId == 2);
            user.Password = PasswordSecurity.Hash(password);
            user.LastLoginAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync();
        }
        var result = await RunDiagnostic(host.Client.BaseAddress!, password, login: true, launch: launch);
        Assert.DoesNotContain(password, result.Output);
        Assert.True(result.ExitCode == 0, result.Output);
        Assert.Contains("PASS initialize", result.Output);
        Assert.Contains("PASS tools/call discover_actions", result.Output);
        await using var verification = host.App.Services.CreateAsyncScope();
        var database = verification.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.True(await database.LoginActivities.AnyAsync(x => x.UserId == 2 && x.LoginActivityId != 22));
    }

    private static async Task<(int ExitCode, string Output)> RunDiagnostic(Uri origin, string token, bool login = false, bool launch = false)
    {
        var script = Path.Combine(HarnessTests.RepoRoot, "tools", login ? "connect-mcp-inspector.ps1" : "test-mcp-connection.ps1");
        var start = new ProcessStartInfo("powershell.exe")
        {
            UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true
        };
        start.ArgumentList.Add("-NoProfile");
        start.ArgumentList.Add("-NonInteractive");
        start.ArgumentList.Add("-Command");
        // Only fixed paths and the isolated test origin are in process arguments; token goes over stdin.
        var inspectorCheck = launch ?
            "$actualNpx=(Get-Command npx.cmd).Source; function npx.cmd { param($package,$flag,$configPath) " +
            "$global:inspectorTestPath=$configPath; if (-not (Get-Acl (Split-Path $configPath)).AreAccessRulesProtected) { throw 'Session file directory is not private' }; " +
            "& $actualNpx --offline $package --cli --config $configPath --server prista --method tools/list; if ($LASTEXITCODE -ne 0) { throw 'Inspector CLI failed' } }; " : "";
        start.ArgumentList.Add("$ErrorActionPreference='Stop'; " + inspectorCheck + "$secret=ConvertTo-SecureString ([Console]::ReadLine()) -AsPlainText -Force; " +
            "try { & '" + script.Replace("'", "''") + "' -BaseUrl '" + origin + "' " +
            (login ? "-Credential (New-Object Management.Automation.PSCredential('user@example.com', $secret))" + (launch ? "" : " -VerifyOnly") : "-AccessToken $secret") +
            (launch ? "; if (-not $global:inspectorTestPath -or (Test-Path $global:inspectorTestPath)) { throw 'Session file was not cleaned up' }" : "") + " } " +
            "catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 } finally { $secret.Dispose() }");
        using var process = Process.Start(start)!;
        var output = process.StandardOutput.ReadToEndAsync();
        var error = process.StandardError.ReadToEndAsync();
        await process.StandardInput.WriteLineAsync(token);
        process.StandardInput.Close();
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(90));
        try { await process.WaitForExitAsync(timeout.Token); }
        catch { if (!process.HasExited) process.Kill(entireProcessTree: true); throw; }
        return (process.ExitCode, await output + await error);
    }

    [InspectorCliFact]
    public async Task Inspector_cli_connects_with_bearer_header_lists_tools_and_reads_application_actions()
    {
        await using var host = await Host.Start();
        // Disposable isolated test credential, never a real user's token or a committed configuration.
        var path = Path.Combine(host.DataRoot, "inspector.json");
        await File.WriteAllTextAsync(path, JsonSerializer.Serialize(new
        {
            mcpServers = new { prista = new { type = "http", url = new Uri(host.Client.BaseAddress!, "mcp"),
                headers = new Dictionary<string, string> { ["Authorization"] = "Bearer " + host.UserToken } } }
        }));
        try
        {
            foreach (var method in new[] { "tools/list", "tools/call --tool-name discover_actions" })
            {
                var start = new ProcessStartInfo("cmd.exe")
                {
                    UseShellExecute = false, CreateNoWindow = true,
                    RedirectStandardOutput = true, RedirectStandardError = true
                };
                // cmd.exe uses its own quoting rules, rather than the CRT escaping used by ArgumentList.
                start.Arguments = "/d /s /c \"npm exec --offline --yes --package=@modelcontextprotocol/inspector -- mcp-inspector --cli --config \"" +
                    path + "\" --server prista --method " + method + "\"";
                using var process = Process.Start(start)!;
                var output = process.StandardOutput.ReadToEndAsync();
                var error = process.StandardError.ReadToEndAsync();
                using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(90));
                try { await process.WaitForExitAsync(timeout.Token); }
                catch { if (!process.HasExited) process.Kill(entireProcessTree: true); throw; }
                var text = await output + await error;
                Assert.DoesNotContain(host.UserToken, text);
                Assert.True(process.ExitCode == 0, text);
                Assert.Contains(method == "tools/list" ? "discover_actions" : "actions", text);
            }
            Assert.Contains("initialize", host.McpMethods);
            Assert.Contains("tools/list", host.McpMethods);
            Assert.Contains("tools/call", host.McpMethods);
        }
        finally { File.Delete(path); }
    }
}

public sealed class WindowsPowerShellFactAttribute : FactAttribute
{
    public WindowsPowerShellFactAttribute()
    {
        if (!OperatingSystem.IsWindows()) Skip = "The Windows PowerShell diagnostic smoke test requires Windows.";
    }
}

public sealed class InspectorCliFactAttribute : FactAttribute
{
    public InspectorCliFactAttribute()
    {
        if (!OperatingSystem.IsWindows() || Environment.GetEnvironmentVariable("PRISTA_TEST_INSPECTOR") != "1")
            Skip = "Set PRISTA_TEST_INSPECTOR=1 on Windows with MCP Inspector cached in npm to run the external-client smoke test.";
    }
}
