using System.Diagnostics;
using System.Text.Json;
using API.Presentation.Mcp;
using API.Services;
using API.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [HarnessInstalledFact]
    public async Task Harness_prompt_reads_real_application_data_through_authenticated_MCP_tools()
        => await RunAssignedTask(sheets: false);

    [HarnessInstalledFact]
    public async Task Harness_assigned_sheet_task_returns_verified_output_through_MCP()
        => await RunAssignedTask(sheets: true);

    [HarnessInstalledFact]
    public async Task Harness_assigned_sheet_task_reports_indeterminate_without_repeating_write()
        => await RunAssignedTask(sheets: true, verificationMismatch: true);

    [HarnessInstalledFact]
    public async Task Harness_assigned_application_change_executes_and_returns_readback()
        => await RunAssignedTask(sheets: false, cart: true);

    [HarnessInstalledFact]
    public async Task Harness_assigned_maintenance_client_task_executes_and_returns_verified_result()
        => await RunAssignedTask(sheets: false, maintenance: true);

    private static async Task RunAssignedTask(bool sheets, bool verificationMismatch = false, bool cart = false,
        bool maintenance = false, Func<Task<Host>>? createHost = null, Host? existingHost = null,
        object[]? assignedSteps = null, string? assignedPrompt = null, Func<JsonElement, Task>? verifyAssigned = null,
        string? liveProviderPatch = null, Action<string>? verifyAssignedAnswer = null)
    {
        var assignedAtUtc = DateTime.UtcNow;
        var google = new FakeGoogleHandler { VerificationMismatch = verificationMismatch };
        var clientApp = new ClientAppHandler();
        await using var ownedHost = existingHost is not null ? null : createHost is not null ? await createHost() : maintenance ? await ClientHost(clientApp) : await Host.Start(googleHandler: sheets ? google : null);
        var host = existingHost ?? ownedHost!;
        if (maintenance && createHost is not null) await LicenseMaintenance(host);
        if (sheets)
        {
            await LicenseSheets(host);
            using var connected = await CompleteGoogle(host, await BeginGoogle(host));
            Assert.True(connected.IsSuccessStatusCode);
        }
        var executionId = Guid.NewGuid();
        object[] steps = assignedSteps ?? (maintenance ? [
            new object[] { "mcp__prista__discover_actions", new { module = "Maintenance" } },
            new object[] { "mcp__prista__list_purchased_apps", new { } },
            new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = 5, actionName = "create_client" } },
            new object[] { "mcp__prista__execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = Guid.NewGuid(), input = new { name = "Harness Client", contactPerson = "Test Contact", email = "client@example.test", phone = "1234567890", address = "Test Address" } } },
            new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = 5, actionName = "list_clients" } },
            new object[] { "mcp__prista__execute_app_action", new { softwareAppId = 5, actionName = "list_clients", executionId = Guid.NewGuid(), input = new { search = "Harness Client", page = 1, pageSize = 100 } } },
            new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = 5, actionName = "get_client" } },
            new object[] { "mcp__prista__execute_app_action", new { softwareAppId = 5, actionName = "get_client", executionId = Guid.NewGuid(), input = new { id = "from-create-receipt" } } },
            new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = 5, actionName = "update_client" } },
            new object[] { "mcp__prista__execute_app_action", new { softwareAppId = 5, actionName = "update_client", executionId = Guid.NewGuid(), input = new { id = "from-create-receipt", name = "Harness Updated Client", contactPerson = "Test Contact", email = "client@example.test", phone = "1234567890", address = "Test Address", isActive = false } } },
            new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = 5, actionName = "delete_client" } },
            new object[] { "mcp__prista__execute_app_action", new { softwareAppId = 5, actionName = "delete_client", executionId, input = new { id = "from-create-receipt" } } },
            new object[] { "mcp__prista__get_app_execution", new { executionId } }
        ] : sheets
            ? [
                new object[] { "mcp__prista__list_purchased_apps", new { } },
                new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = 6, actionName = "find_spreadsheets" } },
                new object[] { "mcp__prista__execute_app_action", new { softwareAppId = 6, actionName = "find_spreadsheets", executionId = Guid.NewGuid(), input = new { name = "Your" } } },
                new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = 6, actionName = "read_sheet" } },
                new object[] { "mcp__prista__execute_app_action", new { softwareAppId = 6, actionName = "read_sheet", executionId = Guid.NewGuid(), input = new { spreadsheetId = "your-doc", sheetName = "OTT" } } },
                new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = 6, actionName = "append_rows" } },
                new object[] { "mcp__prista__execute_app_action", new { softwareAppId = 6, actionName = "append_rows", executionId, input = new { spreadsheetId = "your-doc", sheetName = "OTT", rows = new object[][] { ["Prime", 299, 1], ["Disney+", 199, 1] } } } },
                new object[] { "mcp__prista__get_app_execution", new { executionId } }
            ]
            : cart ? [
                new object[] { "mcp__prista__discover_actions", new { module = "cart" } },
                new object[] { "mcp__prista__inspect_action", new { actionName = "Cart.Upsert.put" } },
                new object[] { "mcp__prista__execute_action", new { actionName = "Cart.Upsert.put", executionId, input = new { body = new { items = new[] { new { productId = 1, quantity = 2 } }, shippingPrice = 0, discountPrice = 0 } } } },
                new object[] { "mcp__prista__inspect_action", new { actionName = "Cart.GetMine.get" } },
                new object[] { "mcp__prista__execute_action", new { actionName = "Cart.GetMine.get", executionId = Guid.NewGuid(), input = new { } } }
            ] : [
                new object[] { "mcp__prista__discover_actions", new { search = "Products.GetAll" } },
                new object[] { "mcp__prista__inspect_action", new { actionName = "Products.GetAll.get" } },
                new object[] { "mcp__prista__execute_action", new { actionName = "Products.GetAll.get", executionId, input = new { } } }
            ]);
        var root = Path.Combine(host.DataRoot, "prompt-runtime");
        Directory.CreateDirectory(root);
        var credentials = host.App.Services.GetRequiredService<McpRuntimeCredentials>();
        var credential = credentials.Issue(new(new(2, 2), 22, DateTime.UtcNow.AddMinutes(5), "prompt-test"), host.UserToken);
        var packages = Path.Combine(HarnessTests.RepoRoot, "tools", "deepseek-harness", "node_modules", "@deepseek-ai");
        var adapterPath = Path.Combine(root, "test-model.mjs");
        // Replace only the external model. The official agent loop, MCP client, authentication,
        // action discovery, schema inspection and application endpoint all run normally.
        await File.WriteAllTextAsync(adapterPath, $$"""
            import { LlmAdapter } from {{JsonSerializer.Serialize(new Uri(Path.Combine(packages, "dsh-llm", "lib", "index.js")).AbsoluteUri)}};
            export const name = 'mcp-prompt-test-model';
            export const inject = ['llm'];
            class TestModel extends LlmAdapter {
              step = 0;
              steps = {{JsonSerializer.Serialize(steps)}};
              // MCP tool output is wrapped in Harness text blocks. Decode the receipt itself.
              decode(value) {
                if (typeof value === 'string') {
                  try { return this.decode(JSON.parse(value)); } catch { return value; }
                }
                if (Array.isArray(value)) return this.decode(value.find(block => block.type === 'text')?.text);
                if (value && typeof value === 'object') {
                  if (value.structuredContent) return this.decode(value.structuredContent);
                  if (value.content) return this.decode(value.content);
                }
                return value;
              }
              async *stream(options) {
                const steps = this.steps;
                const system = options.messages.filter(message => message.role === 'system');
                if (this.step === 0 && !JSON.stringify(system).includes('Treat an assigned task as a workflow'))
                  throw new Error('MCP workflow instructions did not reach the model');
                if (this.step === 0 && !JSON.stringify(system).includes('Never construct or send execute_app_action before the inspection result arrives'))
                  throw new Error('Sequential inspection instructions did not reach the model');
                // Assert the real preceding result reached the agent before dispatching the next step.
                if (this.step > 0) {
                  const previous = [...options.messages].reverse().find(message => message.role === 'tool');
                  if (!previous) throw new Error('Missing preceding MCP result');
                  const receipt = this.decode(previous.content);
                  if (steps[this.step - 1][0] === 'mcp__prista__discover_actions' && steps[this.step - 1][1].module === 'Maintenance') {
                    if (!receipt?.purchasedApps?.apps?.some(app => app.actions?.includes('list_clients')))
                      throw new Error('Storefront search did not route to licensed Maintenance capabilities');
                  }
                  if (steps[this.step - 1][0] === 'mcp__prista__execute_app_action' && steps[this.step - 1][1].actionName === 'list_clients') {
                    if (!receipt?.result?.data?.some(client => client.name === 'Harness Client' && client.contactPerson === 'Test Contact'))
                      throw new Error('The created client was not returned by the app client list');
                  }
                  const next = steps[this.step];
                  if (steps[this.step - 1][0] === 'mcp__prista__inspect_app_action' && next?.[0] === 'mcp__prista__execute_app_action') {
                    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(receipt?.executionId)
                        || receipt.executionId === '00000000-0000-0000-0000-000000000000')
                      throw new Error('Inspection did not return a non-empty execution UUID');
                    const originalId = next[1].executionId;
                    next[1].executionId = receipt.executionId;
                    for (const [name, args] of steps.slice(this.step + 1)) {
                      if (name === 'mcp__prista__get_app_execution' && args.executionId === originalId)
                        args.executionId = receipt.executionId;
                    }
                  }
                  if (receipt?.status && receipt.status !== 'completed' && next && next[0] !== 'mcp__prista__get_app_execution')
                    throw new Error('Workflow prerequisite did not complete: ' + JSON.stringify(receipt));
                  if (steps[this.step - 1][0] === 'mcp__prista__execute_app_action' && steps[this.step - 1][1].actionName === 'create_client') {
                    if (!receipt?.result?.verified || !receipt.result.clientId) throw new Error('Missing verified client receipt');
                    for (const [, args] of steps) {
                      if (args.input?.id === 'from-create-receipt') args.input.id = receipt.result.clientId;
                    }
                  }
                  if (steps[this.step - 1][0] === 'mcp__prista__execute_app_action' && steps[this.step - 1][1].actionName === 'find_spreadsheets') {
                    const files = receipt?.result?.files;
                    if (files?.length !== 1) throw new Error('Expected one unambiguous file');
                    for (const [, args] of steps) {
                      if (args.input?.spreadsheetId) args.input.spreadsheetId = files[0].id;
                    }
                  }
                  if (steps[this.step - 1][0] === 'mcp__prista__execute_app_action' && steps[this.step - 1][1].actionName === 'read_sheet') {
                    const headers = receipt?.result?.values?.[0];
                    const append = steps.find(([name, args]) => name === 'mcp__prista__execute_app_action' && args.actionName === 'append_rows');
                    if (!headers || append[1].input.rows.some(row => row.length !== headers.length))
                      throw new Error('Assigned rows do not match returned headers');
                  }
                }
                const next = steps[this.step++];
                if (next) {
                  const block = { type: 'tool-call', id: 'test-call-' + this.step, name: next[0], arguments: JSON.stringify(next[1]) };
                  yield { type: 'block-start', index: 0, blockType: 'tool-call' };
                  yield { type: 'tool-call-delta', index: 0, id: block.id, name: block.name, argumentsDelta: block.arguments };
                  yield { type: 'block-end', index: 0, block };
                  yield { type: 'finish', reason: { kind: 'tool-calls' } };
                } else {
                  const result = [...options.messages].reverse().find(message => message.role === 'tool');
                  if (!result) throw new Error('No application tool result reached the model');
                  const receipt = this.decode(result.content);
                  if (!receipt || typeof receipt !== 'object') throw new Error('Missing final receipt');
                  const text = 'Application result: ' + JSON.stringify(receipt);
                  yield { type: 'block-start', index: 0, blockType: 'text' };
                  yield { type: 'text-delta', index: 0, text };
                  yield { type: 'block-end', index: 0, block: { type: 'text', text } };
                  yield { type: 'finish', reason: { kind: 'stop' } };
                }
              }
            }
            export function apply(ctx) {
              ctx.effect(() => ctx.llm.registerAdapter(['mcp-prompt-test'], new TestModel()));
            }
            """);
        var patchPath = Path.Combine(root, "test.patch.yml");
        var configuredModel = liveProviderPatch is null ? null : await ReadConfiguredModel(liveProviderPatch);
        if (liveProviderPatch is not null)
        {
            // Use the existing credential service in an isolated test home; never read or log secret values.
            var profileDirectory = new DirectoryInfo(Path.GetDirectoryName(Path.GetFullPath(liveProviderPatch))!);
            var credentialSource = Path.Combine(profileDirectory.Parent!.Parent!.FullName, ".credentials.yaml");
            Assert.True(File.Exists(credentialSource), "The configured Harness profile has no local credential store.");
            Directory.CreateDirectory(Path.Combine(root, "home"));
            File.Copy(credentialSource, Path.Combine(root, "home", ".credentials.yaml"));
        }
        var modelPatch = configuredModel is null ? "" : "- id: llm-pi-ai\n  config: " + configuredModel.Config.GetRawText() + "\n";
        await File.WriteAllTextAsync(patchPath, $$"""
            {{modelPatch}}
            - id: system-prompt
              config:
                personaPrefix: {{JsonSerializer.Serialize(ApplicationMcpTools.Persona)}}
            - insert:
                - id: mcp-prompt-test-model
                  name: {{JsonSerializer.Serialize(adapterPath)}}
                - id: prista-application-mcp
                  name: '@deepseek-ai/dsh-mcp-client'
                  config:
                    serverName: prista
                    transport: streamable-http
                    url: {{JsonSerializer.Serialize(new Uri(host.Client.BaseAddress!, "mcp").AbsoluteUri)}}
                    headers:
                      Authorization: {{JsonSerializer.Serialize("Bearer " + credential)}}
                    failOnStartupError: true
            """);
        var start = new ProcessStartInfo("node")
        {
            UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = root,
            RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true
        };
        foreach (var argument in new[] { Path.Combine(packages, "dsh", "lib", "bin.js"), "--profile", "sdk", "--patch", patchPath })
            start.ArgumentList.Add(argument);
        var inherited = start.Environment.ToDictionary(x => x.Key, x => x.Value, StringComparer.OrdinalIgnoreCase);
        start.Environment.Clear();
        foreach (var key in new[] { "PATH", "PATHEXT", "SystemRoot", "WINDIR", "COMSPEC", "TEMP", "TMP", "USERPROFILE", "APPDATA", "LOCALAPPDATA", "ProgramFiles" })
            if (inherited.TryGetValue(key, out var value)) start.Environment[key] = value;
        start.Environment["DSH_HOME"] = Path.Combine(root, "home");
        start.Environment["NO_COLOR"] = "1";
        using var process = Process.Start(start)!;
        var stderr = process.StandardError.ReadToEndAsync();
        var events = new List<string>();
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(configuredModel is null ? 120 : 300));
        async Task Send(int id, string method, object parameters)
        {
            await process.StandardInput.WriteLineAsync(JsonSerializer.Serialize(new { jsonrpc = "2.0", id, method, @params = parameters }));
            await process.StandardInput.FlushAsync();
            while (true)
            {
                var line = await process.StandardOutput.ReadLineAsync(timeout.Token);
                Assert.NotNull(line);
                using var json = JsonDocument.Parse(line);
                if (!json.RootElement.TryGetProperty("id", out var responseId) || responseId.GetInt32() != id)
                {
                    events.Add(line);
                    continue;
                }
                Assert.False(json.RootElement.TryGetProperty("error", out _), "Harness RPC failed for " + method);
                return;
            }
        }
        try
        {
            await Send(1, "initialize", new { cwd = root, provider = configuredModel?.Provider ?? "mcp-prompt-test", model = configuredModel?.Model ?? "test-model" });
            await Send(2, "session/prompt", new { sessionId = "mcp-read-test", contentBlocks = new[] { new { type = "text", text = assignedPrompt ?? (maintenance
                ? "In my purchased Maintenance app create a test client, read it, update its name and active status, then delete it. Verify every operation and report the final result."
                : sheets
                ? "Find my Google Sheet named Your, read OTT, append two plans matching the existing columns, verify the outcome and report the updated range."
                : cart ? "Set my cart to two units of product 1, then read it back and report the saved cart."
                : "Use application tools to discover, inspect and read the product catalog, then report the returned products.") } } });
            await Send(3, "session/wait", new { sessionId = "mcp-read-test" });
            var transcript = string.Join('\n', events);
            var replies = events.Select(line => JsonDocument.Parse(line)).ToArray();
            JsonElement finalMessage;
            try
            {
                var finalMessages = replies.Select(doc => doc.RootElement)
                    .Where(root => root.TryGetProperty("method", out var method) && method.GetString() == "session.event")
                    .Select(root => root.GetProperty("params").GetProperty("event"))
                    .Where(item => item.GetProperty("type").GetString() == "assistant/message")
                    .ToArray();
                Assert.True(finalMessages.Length > 0, "No final model response.");
                finalMessage = finalMessages.Last().GetProperty("data").GetProperty("message").Clone();
            }
            finally { foreach (var reply in replies) reply.Dispose(); }
            var answer = string.Concat(finalMessage.GetProperty("content").EnumerateArray()
                .Where(block => block.GetProperty("type").GetString() == "text").Select(block => block.GetProperty("text").GetString()));
            Assert.True(configuredModel is not null ? !string.IsNullOrWhiteSpace(answer) : answer.StartsWith("Application result: ", StringComparison.Ordinal),
                "No final model answer.");
            string Diagnostics() => $"Recorded {host.McpToolCalls.Count} MCP calls and {events.Count} Harness events.";
            try { verifyAssignedAnswer?.Invoke(answer); }
            catch (Xunit.Sdk.XunitException)
            {
                Assert.Fail("Final answer verification failed. " + Diagnostics());
            }
            string finalReceiptJson;
            if (configuredModel is null) finalReceiptJson = answer["Application result: ".Length..];
            else if (verifyAssigned is not null && assignedSteps is not null)
            {
                // Verify the assigned app/action contexts from durable receipts rather than
                // restricting live-model acceptance to a single destination adapter.
                var expected = assignedSteps.Select(step => JsonSerializer.SerializeToElement(step))
                    .Where(step => step[0].GetString() == "mcp__prista__execute_app_action")
                    .Select(step => (AppId: step[1].GetProperty("softwareAppId").GetInt32(),
                        Action: step[1].GetProperty("actionName").GetString()!,
                        Group: step[1].TryGetProperty("groupId", out var group) && group.ValueKind != JsonValueKind.Null ? (int?)group.GetInt32() : null))
                    .ToArray();
                Assert.NotEmpty(expected);
                await using var receiptScope = host.App.Services.CreateAsyncScope();
                var rows = await receiptScope.ServiceProvider.GetRequiredService<AppDbContext>().ApplicationActionExecutions.AsNoTracking()
                    .Where(row => row.UserId == 2 && row.StartedAtUtc >= assignedAtUtc && row.Status == "completed")
                    .OrderByDescending(row => row.CompletedAtUtc).ToListAsync();
                var protector = receiptScope.ServiceProvider.GetRequiredService<ExecutionReceiptProtection>();
                var results = rows.Select(protector.Read).Select(json =>
                    (ResultJson: json, Result: JsonSerializer.Deserialize<PurchasedAppResult>(json, PurchasedAppService.Json)!)).ToArray();
                foreach (var operation in expected)
                    Assert.True(results.Any(row => row.Result.SoftwareAppId == operation.AppId && row.Result.Action == operation.Action && row.Result.GroupId == operation.Group),
                        $"The assigned app {operation.AppId} action {operation.Action} context {operation.Group} has no new completed receipt. " + Diagnostics());
                var last = expected.Last();
                finalReceiptJson = results.First(row => row.Result.SoftwareAppId == last.AppId && row.Result.Action == last.Action && row.Result.GroupId == last.Group).ResultJson;
            }
            else
            {
                await using var receiptScope = host.App.Services.CreateAsyncScope();
                var receipts = await receiptScope.ServiceProvider.GetRequiredService<AppDbContext>().ApplicationActionExecutions.AsNoTracking()
                    .Where(x => x.ActionName.StartsWith("maintenance:") && x.Status == "completed").ToListAsync();
                foreach (var operation in new[] { "create_client", "list_clients", "get_client", "update_client", "delete_client" })
                    Assert.True(receipts.Any(receipt => receipt.ActionName.EndsWith(":" + operation, StringComparison.Ordinal)),
                        "No verified " + operation + " execution. " + Diagnostics());
                var deleted = Assert.Single(receipts, x => x.ActionName.EndsWith(":delete_client", StringComparison.Ordinal));
                finalReceiptJson = receiptScope.ServiceProvider.GetRequiredService<ExecutionReceiptProtection>().Read(deleted);
            }
            using var finalReceipt = JsonDocument.Parse(finalReceiptJson);
            Assert.Equal(verificationMismatch ? "indeterminate" : "completed", finalReceipt.RootElement.GetProperty("status").GetString());
            if (verifyAssigned is not null) await verifyAssigned(finalReceipt.RootElement);
            else if (maintenance)
            {
                var output = finalReceipt.RootElement.GetProperty("result");
                Assert.True(output.GetProperty("verified").GetBoolean());
                Assert.True(output.GetProperty("deleted").GetBoolean());
                if (createHost is null) { Assert.Equal(3, clientApp.Writes); Assert.Null(clientApp.Record); }
                await using var scope = host.App.Services.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var completedCount = await db.ApplicationActionExecutions.CountAsync(x => x.ActionName.StartsWith("maintenance:") && x.Status == "completed");
                Assert.True(configuredModel is null ? completedCount == 5 : completedCount >= 5);
                var status = await ReadExecutionStatus(host, host.UserToken);
                Assert.Equal(completedCount, status["receipts"]!.AsArray().Count);
                Assert.All(status["receipts"]!.AsArray(), receipt => Assert.Equal("completed", receipt!["status"]!.GetValue<string>()));
            }
            else if (sheets)
            {
                Assert.Equal(1, google.AppendCalls);
                if (!verificationMismatch)
                {
                    var output = finalReceipt.RootElement.GetProperty("result");
                    Assert.True(output.GetProperty("verified").GetBoolean());
                    Assert.Equal(2, output.GetProperty("updatedRows").GetInt32());
                    Assert.Equal("'OTT'!A4:C5", output.GetProperty("updatedRange").GetString());
                }
                var saved = await host.Tool("get_app_execution", new { executionId = finalReceipt.RootElement.GetProperty("executionId").GetString() });
                Assert.Equal(verificationMismatch ? "indeterminate" : "completed", saved["status"]!.GetValue<string>());
            }
            else if (cart)
            {
                await using var scope = host.App.Services.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var savedCart = await db.Carts.Include(item => item.Items).SingleAsync(item => item.UserId == 2);
                Assert.Equal(2, Assert.Single(savedCart.Items).Quantity);
                var returnedItem = Assert.Single(finalReceipt.RootElement.GetProperty("result").GetProperty("items").EnumerateArray());
                Assert.Equal(1, returnedItem.GetProperty("productId").GetInt32());
                Assert.Equal(2, returnedItem.GetProperty("quantity").GetInt32());
                Assert.Single(await db.ApplicationActionExecutions.Where(item => item.ExecutionId == executionId).ToArrayAsync());
            }
            else Assert.Contains("MCP Sensor", answer);
            if (configuredModel is null) Assert.Contains("Application result:", transcript);
            // The installed Harness client may negotiate the modern server/discover handshake;
            // the Inspector/script tests separately require the legacy initialize handshake.
            Assert.Contains(host.McpMethods, method => method is "initialize" or "server/discover");
            Assert.Contains("tools/list", host.McpMethods);
            Assert.True(host.McpMethods.Count(x => x == "tools/call") >= 3);
            Assert.All(host.McpResponses, response => Assert.Equal(200, response.Status));
            Assert.True(credentials.HasSynchronizedTools(new(2, 2), 22));
            Assert.False(transcript.Contains(credential, StringComparison.Ordinal) || transcript.Contains(host.UserToken, StringComparison.Ordinal),
                "A credential appeared in the model transcript.");
            await Send(4, "shutdown", new { });
            await process.WaitForExitAsync(timeout.Token);
            Assert.Equal(0, process.ExitCode);
        }
        finally
        {
            if (!process.HasExited) process.Kill(entireProcessTree: true);
            await process.WaitForExitAsync();
            var errors = await stderr;
            credentials.RevokeRuntime("prompt-test");
            if (configuredModel is not null)
            {
                File.Delete(Path.Combine(root, "home", ".credentials.yaml"));
                File.Delete(patchPath);
            }
            Assert.False(errors.Contains(credential, StringComparison.Ordinal) || errors.Contains(host.UserToken, StringComparison.Ordinal),
                "A credential appeared in Harness diagnostics.");
        }
    }
}
