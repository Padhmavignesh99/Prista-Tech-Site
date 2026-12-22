using System.Diagnostics;
using System.Text.Json;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    private sealed record ConfiguredModel(JsonElement Config, string Provider, string Model);

    private static async Task<ConfiguredModel> ReadConfiguredModel(string profilePatch)
    {
        // Consume the configured provider in memory; never emit keys in test output or command arguments.
        var start = new ProcessStartInfo("node") { UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardOutput = true, RedirectStandardError = true };
        start.ArgumentList.Add("-e");
        start.ArgumentList.Add("""
            const fs = require('node:fs');
            const yaml = require(process.argv[2]);
            const patches = yaml.parse(fs.readFileSync(process.argv[1], 'utf8'));
            const route = patches.find(p => p.id === 'llm-pi-ai');
            const model = patches.find(p => p.id === 'agent-default-model');
            if (!route?.config?.providers || !model?.config?.provider || !model?.config?.model) process.exit(2);
            process.stdout.write(JSON.stringify({ config: route.config, provider: model.config.provider, model: model.config.model }));
            """);
        start.ArgumentList.Add(Path.GetFullPath(profilePatch));
        start.ArgumentList.Add(Path.Combine(HarnessTests.RepoRoot, "tools/deepseek-harness/node_modules/yaml"));
        using var process = Process.Start(start)!;
        var output = process.StandardOutput.ReadToEndAsync();
        var errors = process.StandardError.ReadToEndAsync();
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(20));
        await process.WaitForExitAsync(timeout.Token);
        _ = await errors;
        Assert.True(process.ExitCode == 0, "The configured Harness model could not be loaded. Check the supplied provider profile.");
        using var json = JsonDocument.Parse(await output);
        return new(json.RootElement.GetProperty("config").Clone(), json.RootElement.GetProperty("provider").GetString()!,
            json.RootElement.GetProperty("model").GetString()!);
    }
}
