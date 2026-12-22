using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Net.WebSockets;
using System.Text.Json;
using System.Text.Json.Nodes;
using API.Services;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    private static int FreeWorkflowPort()
    {
        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        var port = ((IPEndPoint)listener.LocalEndpoint).Port;
        listener.Stop();
        return port;
    }

    private static async Task RunWebAssignedTask(Host host, string profilePatch, string? assignedPrompt = null,
        Func<string, JsonObject, Task>? verifyAssigned = null)
    {
        var configured = await ReadConfiguredModel(profilePatch);
        var provider = host.App.Services.GetRequiredService<LocalHarnessRuntimeProvider>();
        var gateway = host.App.Services.GetRequiredService<HarnessGateway>();
        var home = Path.Combine(host.DataRoot, "harness", "2", "2", "home");
        var webProfile = Path.Combine(home, "profiles", "web");
        Directory.CreateDirectory(webProfile);
        await File.WriteAllTextAsync(Path.Combine(webProfile, "cordis.patch.yml"),
            "- id: llm-pi-ai\n  config: " + configured.Config.GetRawText() + "\n" +
            "- id: agent-default-model\n  config: " + JsonSerializer.Serialize(new { provider = configured.Provider, model = configured.Model }) + "\n");
        var sourceHome = new DirectoryInfo(Path.GetDirectoryName(Path.GetFullPath(profilePatch))!).Parent!.Parent!.FullName;
        File.Copy(Path.Combine(sourceHome, ".credentials.yaml"), Path.Combine(home, ".credentials.yaml"));

        var created = assignedPrompt is not null ? null : await host.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = Guid.NewGuid(),
            input = new { name = "Web Workflow Client", contactPerson = "Maya Rao", email = "web-workflow@example.test", phone = "08055500100", address = "18 MG Road, Bengaluru", isActive = true } });
        if (created is not null) Assert.Equal("completed", created["status"]!.GetValue<string>());
        var clientId = created?["result"]!["clientId"]!.GetValue<string>() ?? string.Empty;
        var previous = (await ReadExecutionStatus(host, host.UserToken))["receipts"]!.AsArray()
            .Select(row => row!["executionId"]!.GetValue<Guid>()).ToHashSet();
        await gateway.StartAsync(default);
        try
        {
            using var launchRequest = new HttpRequestMessage(HttpMethod.Post, "/api/chat-brain/runtime/launch") { Content = JsonContent.Create(new { }) };
            launchRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", host.UserToken);
            launchRequest.Headers.Add("Origin", "http://localhost:4200");
            using var launch = await host.Client.SendAsync(launchRequest);
            Assert.True(launch.IsSuccessStatusCode, $"Harness launch status {(int)launch.StatusCode}.");
            using var launched = JsonDocument.Parse(await launch.Content.ReadAsStringAsync());
            var entry = new Uri(launched.RootElement.GetProperty("entryUrl").GetString()!);
            var root = new Uri(entry.GetLeftPart(UriPartial.Path));
            var cookies = new CookieContainer();
            using var browser = new HttpClient(new HttpClientHandler { CookieContainer = cookies, AllowAutoRedirect = true, UseProxy = false });
            var document = await browser.GetStringAsync(entry);
            Assert.Contains("<title>PristaTech Harness</title>", document);
            Assert.Contains("__DSH_BOOT__", document);
            var chatModulePath = System.Text.RegularExpressions.Regex.Matches(document, "(?:src|href)=\"([^\"]*plugins/[^\"]+)\"")
                .Select(match => WebUtility.HtmlDecode(match.Groups[1].Value))
                .Single(path => path.Contains("dsh-client-ui-chat/client.js", StringComparison.Ordinal));
            var chatModule = await browser.GetStringAsync(new Uri(root, chatModulePath));
            Assert.Contains("\"message.turnProcess.took\": \"Response finished in \"", chatModule);

            async Task<JsonElement> Rpc(string method, object request)
            {
                using var message = new HttpRequestMessage(HttpMethod.Post, new Uri(root, "api/" + method))
                {
                    Content = JsonContent.Create(new { type = "client-request", rpcId = Guid.NewGuid().ToString(), method, payload = new { args = new { request } } })
                };
                message.Headers.Add("Origin", root.GetLeftPart(UriPartial.Authority));
                using var response = await browser.SendAsync(message);
                response.EnsureSuccessStatusCode();
                using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
                var result = json.RootElement.GetProperty("result");
                Assert.True(result.GetProperty("ok").GetBoolean(), "Harness RPC failed for " + method);
                return result.GetProperty("value").Clone();
            }

            // Match the Creator-mode web preset in the reported screenshot, rather than the SDK profile.
            var session = await Rpc("session/create", new { agentPreset = "cordis" });
            var sessionId = session.GetProperty("sessionId").GetString()!;
            Assert.Equal("cordis", session.GetProperty("agentPreset").GetString());
            await Rpc("session/selectModel", new { sessionId, provider = configured.Provider, model = configured.Model });
            using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(240));
            using var socket = new ClientWebSocket();
            socket.Options.Cookies = cookies;
            socket.Options.SetRequestHeader("Origin", root.GetLeftPart(UriPartial.Authority));
            await socket.ConnectAsync(new UriBuilder(new Uri(root, "api/remote.mux")) { Scheme = "ws" }.Uri, deadline.Token);
            var streamId = Guid.NewGuid().ToString();
            await socket.SendAsync(JsonSerializer.SerializeToUtf8Bytes(new { type = "open", streamId, endpoint = "session/follow",
                payload = new { args = new { request = new { address = new { kind = "session", sessionId }, maxMessages = 100, assistantStream = true } } } }),
                WebSocketMessageType.Text, true, deadline.Token);

            async Task<JsonElement> Frame()
            {
                using var data = new MemoryStream();
                var buffer = new byte[16384];
                WebSocketReceiveResult received;
                do
                {
                    received = await socket.ReceiveAsync(new ArraySegment<byte>(buffer), deadline.Token);
                    Assert.Equal(WebSocketMessageType.Text, received.MessageType);
                    data.Write(buffer, 0, received.Count);
                } while (!received.EndOfMessage);
                using var json = JsonDocument.Parse(data.ToArray());
                Assert.Equal("item", json.RootElement.GetProperty("type").GetString());
                return json.RootElement.GetProperty("value").Clone();
            }

            var snapshot = await Frame();
            Assert.Equal("snapshot", snapshot.GetProperty("type").GetString());
            await Rpc("session/prompt", new { sessionId, requestId = Guid.NewGuid().ToString(), mode = "queue", clientTimeZone = "Asia/Kolkata",
                content = new[] { new { type = "text", text = assignedPrompt ?? "I have purchased a Maintenance App in My apps page. In the Client page, retrieve and display the complete list of clients along with all their associated details and field values." } } });
            var events = new List<JsonElement>();
            while (true)
            {
                var frame = await Frame();
                if (frame.GetProperty("type").GetString() != "event") continue;
                var item = frame.GetProperty("event");
                events.Add(item.Clone());
                if (item.GetProperty("type").GetString() == "turn/end") break;
            }
            var answer = string.Concat(events.Where(x => x.GetProperty("type").GetString() == "assistant/message")
                .SelectMany(x => x.GetProperty("data").GetProperty("message").GetProperty("content").EnumerateArray())
                .Where(x => x.GetProperty("type").GetString() == "text").Select(x => x.GetProperty("text").GetString()));
            if (verifyAssigned is not null)
            {
                var current = await ReadExecutionStatus(host, host.UserToken);
                current["receipts"] = new JsonArray(current["receipts"]!.AsArray()
                    .Where(row => !previous.Contains(row!["executionId"]!.GetValue<Guid>())).Select(row => row!.DeepClone()).ToArray());
                try { await verifyAssigned(answer, current); }
                catch (Xunit.Sdk.XunitException) { Assert.Fail("The live multi-app response did not match the synthetic records."); }
                socket.Abort();
                return;
            }
            foreach (var expected in new[] { "Web Workflow Client", "Maya Rao", "web-workflow@example.test", "08055500100", "18 MG Road", clientId })
                Assert.True(answer.Contains(expected, StringComparison.OrdinalIgnoreCase), "The model omitted a required synthetic client field.");
            var status = await ReadExecutionStatus(host, host.UserToken);
            var receipt = status["receipts"]!.AsArray().FirstOrDefault(x => x!["actionName"]!.GetValue<string>() == "list_clients"
                && x["status"]!.GetValue<string>() == "completed" && x["result"]!.ToJsonString().Contains(clientId, StringComparison.Ordinal));
            Assert.NotNull(receipt);
            Assert.Equal("completed", receipt["status"]!.GetValue<string>());
            Assert.Contains(clientId, receipt["result"]!.ToJsonString());
            Assert.Contains("web-workflow@example.test", receipt["result"]!.ToJsonString());
            var listedClient = Assert.Single(receipt["result"]!["data"]!.AsArray(), x => x!["id"]!.GetValue<string>() == clientId)!;
            Assert.True(listedClient["isActive"]!.GetValue<bool>());
            Assert.True(answer.Contains("active", StringComparison.OrdinalIgnoreCase), "The model omitted client status.");
            Assert.Contains(host.McpToolCalls, call => call.Contains("\"name\":\"execute_app_action\"", StringComparison.Ordinal) && call.Contains("list_clients", StringComparison.Ordinal));
            socket.Abort();
        }
        finally
        {
            try
            {
                await gateway.StopAsync(default);
                await provider.StopAsync(default);
            }
            finally
            {
                File.Delete(Path.Combine(home, ".credentials.yaml"));
                File.Delete(Path.Combine(webProfile, "cordis.patch.yml"));
            }
        }
    }
}
