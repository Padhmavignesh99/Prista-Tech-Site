using System.Diagnostics;
using System.IO.Compression;
using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json.Nodes;
using API.Data;
using API.Models;
using API.Presentation.Mcp;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Logging;
using Npgsql;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [LiveWordFact]
    public async Task Real_Word_API_executes_MCP_CRUD_and_shares_verified_documents_with_its_authenticated_browser_API()
    {
        var root = Path.Combine(Path.GetTempPath(), "prista-word-live-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(root);
        var database = Path.Combine(root, "word.sqlite3");
        var secret = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
        var multiApp = Environment.GetEnvironmentVariable("PRISTA_WORD_MULTI_APP") == "1";
        await using var central = await Host.Start(configure: builder => {
            builder.Logging.AddConsole().AddFilter("API.Presentation.Mcp.PurchasedAppTools", LogLevel.Warning).SetMinimumLevel(LogLevel.Error);
            builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> {
            ["PurchasedApps:Connectors:0:SoftwareAppId"] = "2", ["PurchasedApps:Connectors:0:Adapter"] = "prista-tasks-v1",
            ["PurchasedApps:Connectors:0:ApiOrigin"] = "http://127.0.0.1:1", ["PurchasedApps:Connectors:0:FrontendOrigin"] = "http://127.0.0.1:1",
            ["PurchasedApps:Connectors:0:Enabled"] = "true", ["PurchasedApps:Connectors:0:SsoEnabled"] = "true",
            ["PurchasedApps:Connectors:0:SecretReference"] = "TestWord:Secret", ["TestWord:Secret"] = secret
        });
            if (multiApp) builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> {
                ["PurchasedApps:Connectors:1:SoftwareAppId"] = "5", ["PurchasedApps:Connectors:1:Adapter"] = "maintenance",
                ["PurchasedApps:Connectors:1:ApiOrigin"] = "http://127.0.0.1:1", ["PurchasedApps:Connectors:1:FrontendOrigin"] = "http://127.0.0.1:1",
                ["PurchasedApps:Connectors:1:Enabled"] = "true", ["PurchasedApps:Connectors:1:SsoEnabled"] = "true",
                ["PurchasedApps:Connectors:1:SecretReference"] = "PurchasedAppSecrets:Maintenance",
                ["PurchasedAppSecrets:Maintenance"] = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48)),
                ["DeepSeekHarness:Enabled"] = "true",
                ["DeepSeekHarness:RuntimeScript"] = Path.Combine(HarnessTests.RepoRoot, "tools/deepseek-harness/node_modules/@deepseek-ai/dsh/lib/bin.js"),
                ["DeepSeekHarness:GatewayUrl"] = "http://127.0.0.1:" + FreeWorkflowPort()
            });
        });
        await using (var scope = central.App.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.Products.Add(new Product { ProductId = 2, Title = "Word", ProductCategoryId = 1, IsApp = true, IsActive = true,
                Whatisit = "Word document editor", Whereisused = "Documents", KeyFeatures = "Document CRUD" });
            foreach (var userId in new[] { 1, 2 })
                db.Subscriptions.Add(new Subscription { SubscriptionId = 200 + userId, TenantId = userId, CreatedBy = userId,
                    ProductId = 2, ProductPlanId = 1, PlanType = "Individual Plan", IsActive = true,
                    StartOn = DateTime.UtcNow.AddDays(-1), ExpiredOn = DateTime.UtcNow.AddDays(1), RazorPayPaymentId = "word-test" });
            await db.SaveChangesAsync();
        }
        var start = new ProcessStartInfo(Environment.GetEnvironmentVariable("PRISTA_WORD_PYTHON")!) {
            WorkingDirectory = Path.Combine(Environment.GetEnvironmentVariable("PRISTA_WORD_ROOT")!, "backend"),
            UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true
        };
        start.ArgumentList.Add("-c");
        start.ArgumentList.Add("import os,socket,uvicorn; s=socket.socket(); s.bind(('127.0.0.1',0)); s.listen(128); s.setblocking(False); " +
            "os.environ['PRISTA_PUBLIC_API_ORIGIN']='http://127.0.0.1:'+str(s.getsockname()[1]); " +
            "print('PRISTA_WORD_PORT='+str(s.getsockname()[1]),flush=True); uvicorn.Server(uvicorn.Config('app:app',log_level='warning')).run(sockets=[s])");
        IsolateDestinationProcess(start);
        start.Environment["PRISTA_DB_PATH"] = database;
        start.Environment["PRISTA_SSO_ENABLED"] = "true";
        start.Environment["PRISTA_SOFTWARE_APP_ID"] = "2";
        start.Environment["PRISTA_ISSUER"] = "PristaTech";
        start.Environment["PRISTA_API_ORIGIN"] = central.Client.BaseAddress!.GetLeftPart(UriPartial.Authority);
        start.Environment["PRISTA_CENTRAL_FRONTEND_ORIGIN"] = "http://localhost:4200";
        start.Environment["PRISTA_CONNECTOR_SECRET"] = secret;
        start.Environment["PRISTA_COOKIE_SECURE"] = "false";
        start.Environment["PRISTA_SESSION_KEY"] = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)).Replace('+', '-').Replace('/', '_');
        using var process = Process.Start(start)!;
        var errors = process.StandardError.ReadToEndAsync();
        Task<string>? output = null;
        try
        {
            var first = await process.StandardOutput.ReadLineAsync().WaitAsync(TimeSpan.FromSeconds(20));
            Assert.StartsWith("PRISTA_WORD_PORT=", first);
            Assert.True(int.TryParse(first!["PRISTA_WORD_PORT=".Length..], out var port));
            output = process.StandardOutput.ReadToEndAsync();
            var origin = new Uri($"http://127.0.0.1:{port}/");
            using var browser = new HttpClient(new HttpClientHandler { UseProxy = false, AllowAutoRedirect = false }) { BaseAddress = origin };
            using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(45));
            while (true)
            {
                Assert.False(process.HasExited, "The real Word API exited before becoming ready. Check its dependencies/configuration.");
                try { using var health = await browser.GetAsync("/api/health", deadline.Token); if (health.IsSuccessStatusCode) break; }
                catch (HttpRequestException) { }
                await Task.Delay(100, deadline.Token);
            }
            var connector = central.App.Services.GetRequiredService<IOptions<PurchasedAppOptions>>().Value.Connectors.Single(c => c.SoftwareAppId == 2);
            connector.ApiOrigin = connector.FrontendOrigin = origin.GetLeftPart(UriPartial.Authority);
            using var anonymous = await browser.GetAsync("/api/documents");
            Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
            var inventory = (await central.Tool("list_purchased_apps", new { }))["apps"]!.AsArray();
            var word = Assert.Single(inventory, app => app!["softwareAppId"]!.GetValue<int>() == 2)!;
            Assert.Equal(2, word["softwareAppId"]!.GetValue<int>());
            Assert.Equal("ready", word["taskState"]!.GetValue<string>());
            Assert.Contains("create_document", word["actions"]!.ToJsonString());

            async Task<JsonObject> Execute(string actionName, object input, int? groupId = null)
            {
                var inspected = await central.Tool("inspect_app_action", new { softwareAppId = 2, actionName, groupId });
                var result = await central.Tool("execute_app_action", new { softwareAppId = 2, actionName, groupId,
                    executionId = inspected["executionId"]!.GetValue<string>(), input });
                Assert.Equal("completed", result["status"]!.GetValue<string>());
                return result;
            }
            var created = await Execute("create_document", new { title = "MCP Word Draft", content_html = "<p>Actual Word API content</p>" });
            Assert.True(created["result"]!["verified"]!.GetValue<bool>());
            var id = created["result"]!["data"]!["id"]!.GetValue<int>();
            await using (var groupScope = central.App.Services.CreateAsyncScope())
            {
                var db = groupScope.ServiceProvider.GetRequiredService<AppDbContext>();
                db.OrganizationGroups.Add(new() { OrganizationGroupId = 700, TenantId = 1, Name = "Word Group", CreatedByUserId = 1, OwnerUserId = 1, IsActive = true });
                db.OrganizationGroupMembers.Add(new() { OrganizationGroupMemberId = 701, OrganizationGroupId = 700, TenantUserId = 2, AddedByUserId = 1, IsActive = true });
                db.Subscriptions.Add(new() { SubscriptionId = 900, TenantId = 1, ProductId = 2, ProductPlanId = 1, CreatedBy = 1,
                    PlanType = "Group Plan", IsActive = true, StartOn = DateTime.UtcNow.AddDays(-1), ExpiredOn = DateTime.UtcNow.AddDays(1), RazorPayPaymentId = "word-group-test" });
                db.AssignLicenses.AddRange(new AssignLicense { AssignLicenseId = 901, SubscriptionId = 900, TenantUserId = 2, GroupId = 700, IsActive = true },
                    new AssignLicense { AssignLicenseId = 902, SubscriptionId = 900, TenantUserId = 1, GroupId = 700, IsActive = true });
                await db.SaveChangesAsync();
            }
            var groupDocument = await Execute("create_document", new { title = "Group Word Document", content_html = "<p>Group only</p>" }, 700);
            var groupDocumentId = groupDocument["result"]!["data"]!["id"]!.GetValue<int>();
            var shared = await central.Tool("execute_app_action", new { softwareAppId = 2, groupId = 700, actionName = "get_document",
                executionId = Guid.NewGuid(), input = new { id = groupDocumentId } }, central.AdminToken);
            Assert.Equal("completed", shared["status"]!.GetValue<string>());
            Assert.Equal("<p>Group only</p>", shared["result"]!["data"]!["content_html"]!.GetValue<string>());
            var isolated = await central.Tool("execute_app_action", new { softwareAppId = 2, actionName = "get_document",
                executionId = Guid.NewGuid(), input = new { id = groupDocumentId } }, expectError: true);
            Assert.Equal("failed", isolated["status"]!.GetValue<string>());
            Assert.Equal(404, isolated["result"]!["data"]!["httpStatus"]!.GetValue<int>());

            async Task SignIn(HttpClient client, string token)
            {
                var launchPath = token == central.UserToken ? $"/api/software-app-connections/{word["connectionId"]!.GetValue<Guid>()}/open" : "/api/softwareapps/2/launch";
                using var launch = new HttpRequestMessage(HttpMethod.Post, launchPath);
                launch.Headers.Authorization = new("Bearer", token);
                using var launched = await central.Client.SendAsync(launch);
                launched.EnsureSuccessStatusCode();
                var destination = new Uri(JsonNode.Parse(await launched.Content.ReadAsStringAsync())!["destination"]!.GetValue<string>());
                var ticket = QueryHelpers.ParseQuery(destination.Fragment[1..])["ticket"].ToString();
                using var complete = new HttpRequestMessage(HttpMethod.Post, "/api/integrations/prista/sso/complete") { Content = JsonContent.Create(new { ticket }) };
                complete.Headers.Add("Origin", origin.GetLeftPart(UriPartial.Authority));
                using var signedIn = await client.SendAsync(complete);
                Assert.True(signedIn.IsSuccessStatusCode, "Word could not exchange the real Prista browser ticket.");
            }
            await SignIn(browser, central.UserToken);
            // Exercise the same browser-bound start/complete flow used by Word's sign-in button.
            using (var directBrowser = new HttpClient(new HttpClientHandler { UseProxy = false }) { BaseAddress = origin })
            {
                using var begin = new HttpRequestMessage(HttpMethod.Post, "/api/integrations/prista/sso/start");
                begin.Headers.Add("Origin", origin.GetLeftPart(UriPartial.Authority));
                using var begun = await directBrowser.SendAsync(begin);
                begun.EnsureSuccessStatusCode();
                var target = new Uri(JsonNode.Parse(await begun.Content.ReadAsStringAsync())!["destination"]!.GetValue<string>());
                var proof = QueryHelpers.ParseQuery(target.Query);
                using var authorize = new HttpRequestMessage(HttpMethod.Post, "/api/sso/authorize") { Content = JsonContent.Create(new {
                    appId = 2, state = proof["state"].ToString(), codeChallenge = proof["codeChallenge"].ToString() }) };
                authorize.Headers.Authorization = new("Bearer", central.UserToken);
                using var authorized = await central.Client.SendAsync(authorize);
                authorized.EnsureSuccessStatusCode();
                var callback = new Uri(JsonNode.Parse(await authorized.Content.ReadAsStringAsync())!["destination"]!.GetValue<string>());
                var fragment = QueryHelpers.ParseQuery(callback.Fragment[1..]);
                using var finish = new HttpRequestMessage(HttpMethod.Post, "/api/integrations/prista/sso/complete") { Content = JsonContent.Create(new {
                    state = fragment["state"].ToString(), ticket = fragment["ticket"].ToString() }) };
                finish.Headers.Add("Origin", origin.GetLeftPart(UriPartial.Authority));
                using var finished = await directBrowser.SendAsync(finish);
                Assert.True(finished.IsSuccessStatusCode, "Word's browser-bound sign-in proof was rejected.");
                Assert.Equal(HttpStatusCode.OK, (await directBrowser.GetAsync($"/api/documents/{id}")).StatusCode);
            }
            var browserDocument = await browser.GetFromJsonAsync<JsonObject>($"/api/documents/{id}");
            Assert.Equal("Actual Word API content", browserDocument!["content_html"]!.GetValue<string>().Replace("<p>", "").Replace("</p>", ""));
            await Execute("list_documents", new { search = "MCP Word Draft" });
            await Execute("get_document", new { id });
            var updated = await Execute("update_document", new { id, title = "MCP Word Updated" });
            Assert.True(updated["result"]!["verified"]!.GetValue<bool>());
            Assert.Equal("MCP Word Updated", (await browser.GetFromJsonAsync<JsonObject>($"/api/documents/{id}"))!["title"]!.GetValue<string>());
            if (multiApp)
            {
                await using var maintenance = await RealMaintenanceDestination.Start(central);
                var client = await central.Tool("execute_app_action", new { softwareAppId = 5, actionName = "create_client", executionId = Guid.NewGuid(),
                    input = new { name = "Multi App Client", contactPerson = "Joint Workflow", email = "multi-app@example.test",
                        phone = "08055500110", address = "Bengaluru", isActive = true } });
                Assert.Equal("completed", client["status"]!.GetValue<string>());
                var clientId = client["result"]!["clientId"]!.GetValue<string>();
                await RunWebAssignedTask(central, Environment.GetEnvironmentVariable("PRISTA_HARNESS_MODEL_PATCH")!,
                    "Using my purchased apps and MCP tools, complete both reads: in Word's personal workspace find the document titled MCP Word Updated and show its ID and title; " +
                    "in Maintenance's personal workspace find Multi App Client and show its real ID, name, contact and email. Discover the correct apps and actions. Do not modify any data. Report each actual result and status.",
                    async (answer, status) => {
                        Assert.Contains("MCP Word Updated", answer);
                        Assert.Contains("Multi App Client", answer);
                        Assert.Contains("multi-app@example.test", answer);
                        Assert.Contains(clientId, answer);
                        var receipts = status["receipts"]!.AsArray();
                        Assert.Contains(receipts, row => row!["softwareAppId"]!.GetValue<int>() == 2 && row["status"]!.GetValue<string>() == "completed" &&
                            row["actionName"]!.GetValue<string>() == "list_documents" && row["result"]!.ToJsonString().Contains("MCP Word Updated"));
                        Assert.Contains(receipts, row => row!["softwareAppId"]!.GetValue<int>() == 5 && row["status"]!.GetValue<string>() == "completed" &&
                            row["actionName"]!.GetValue<string>() == "list_clients" && row["result"]!.ToJsonString().Contains(clientId));
                        await using var independent = new NpgsqlConnection(maintenance.ConnectionString);
                        await independent.OpenAsync();
                        await using var query = new NpgsqlCommand("SELECT COUNT(*) FROM \"Clients\" WHERE \"Name\"='Multi App Client' AND \"Email\"='multi-app@example.test' AND \"IsDeleted\"=FALSE", independent);
                        Assert.Equal(1L, (long)(await query.ExecuteScalarAsync())!);
                    });
            }
            if (Environment.GetEnvironmentVariable("PRISTA_WORD_HARNESS") == "1")
            {
                await RunAssignedTask(sheets: false, existingHost: central, assignedSteps: [
                    new object[] { "mcp__prista__list_purchased_apps", new { } },
                    new object[] { "mcp__prista__inspect_app_action", new { softwareAppId = 2, actionName = "list_documents" } },
                    new object[] { "mcp__prista__execute_app_action", new { softwareAppId = 2, actionName = "list_documents", executionId = Guid.NewGuid(), input = new { search = "MCP Word Updated" } } }
                ], assignedPrompt: "In my purchased Word app's personal workspace, list documents whose title contains MCP Word Updated. Show the actual matching document titles and IDs. Do not modify documents.",
                liveProviderPatch: Environment.GetEnvironmentVariable("PRISTA_HARNESS_MODEL_PATCH"),
                verifyAssigned: result => {
                    var document = Assert.Single(result.GetProperty("result").GetProperty("data").GetProperty("documents").EnumerateArray());
                    Assert.Equal(id, document.GetProperty("id").GetInt32());
                    Assert.Equal("MCP Word Updated", document.GetProperty("title").GetString());
                    return Task.CompletedTask;
                }, verifyAssignedAnswer: answer => Assert.Contains("MCP Word Updated", answer));
            }
            var chatStatus = await ReadExecutionStatus(central, central.UserToken);
            Assert.Contains(chatStatus["receipts"]!.AsArray(), row => row!["executionId"]!.GetValue<Guid>() == updated["executionId"]!.GetValue<Guid>() &&
                row["status"]!.GetValue<string>() == "completed" && row["softwareAppId"]!.GetValue<int>() == 2 &&
                row["appName"]!.GetValue<string>() == "Word" && row["groupId"] is null);
            Assert.Contains(chatStatus["receipts"]!.AsArray(), row => row!["executionId"]!.GetValue<Guid>() == groupDocument["executionId"]!.GetValue<Guid>() &&
                row["groupId"]!.GetValue<int>() == 700 && row["groupName"]!.GetValue<string>() == "Word Group");
            using var exported = await browser.GetAsync($"/api/documents/{id}/export");
            exported.EnsureSuccessStatusCode();
            using (var zip = new ZipArchive(new MemoryStream(await exported.Content.ReadAsByteArrayAsync())))
            using (var reader = new StreamReader(zip.GetEntry("word/document.xml")!.Open()))
                Assert.Contains("Actual Word API content", await reader.ReadToEndAsync());

            using var otherBrowser = new HttpClient(new HttpClientHandler { UseProxy = false }) { BaseAddress = origin };
            await SignIn(otherBrowser, central.AdminToken);
            using var denied = await otherBrowser.GetAsync($"/api/documents/{id}");
            Assert.Equal(HttpStatusCode.NotFound, denied.StatusCode);
            var exportTask = await Execute("export_document", new { id });
            var exportData = exportTask["result"]!["data"]!;
            var downloadUrl = new Uri(exportData["downloadUrl"]!.GetValue<string>());
            Assert.Equal(origin.Authority, downloadUrl.Authority);
            using var downloaded = await browser.GetAsync(downloadUrl);
            downloaded.EnsureSuccessStatusCode();
            var docxBytes = await downloaded.Content.ReadAsByteArrayAsync();
            Assert.Equal(exportData["sha256"]!.GetValue<string>(), Convert.ToHexString(SHA256.HashData(docxBytes)).ToLowerInvariant());
            Assert.Equal(docxBytes.Length, exportData["sizeBytes"]!.GetValue<int>());
            using (var zip = new ZipArchive(new MemoryStream(docxBytes)))
            using (var reader = new StreamReader(zip.GetEntry("word/document.xml")!.Open()))
                Assert.Contains("Actual Word API content", await reader.ReadToEndAsync());
            using var foreignDownload = await otherBrowser.GetAsync(downloadUrl);
            Assert.Equal(HttpStatusCode.NotFound, foreignDownload.StatusCode);

            await using (var uploadScope = central.App.Services.CreateAsyncScope())
            {
                var db = uploadScope.ServiceProvider.GetRequiredService<AppDbContext>();
                db.ChatBrainThreads.AddRange(new ChatBrainThread { ChatBrainThreadId = 200, TenantId = 2, UserId = 2 },
                    new ChatBrainThread { ChatBrainThreadId = 100, TenantId = 1, UserId = 1 });
                await db.SaveChangesAsync();
            }
            async Task<long> Upload(byte[] content, string name, long threadId, string token)
            {
                using var form = new MultipartFormDataContent();
                var file = new ByteArrayContent(content);
                file.Headers.ContentType = new("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
                form.Add(file, "files", name);
                using var upload = new HttpRequestMessage(HttpMethod.Post, $"/api/chat-brain/threads/{threadId}/attachments") { Content = form };
                upload.Headers.Authorization = new("Bearer", token);
                using var uploaded = await central.Client.SendAsync(upload);
                uploaded.EnsureSuccessStatusCode();
                return JsonNode.Parse(await uploaded.Content.ReadAsStringAsync())!.AsArray()[0]!["id"]!.GetValue<long>();
            }
            var attachmentId = await Upload(docxBytes, "MCP Transfer.docx", 200, central.UserToken);
            var attachmentList = await central.Tool("list_attachments", new { });
            var reference = attachmentList["attachments"]!.AsArray().Single(item => item!["reference"]!["attachmentId"]!.GetValue<long>() == attachmentId)!["reference"]!;
            var imported = await Execute("import_document", new { file = reference });
            var importedId = imported["result"]!["data"]!["id"]!.GetValue<int>();
            var importedDocument = await browser.GetFromJsonAsync<JsonObject>($"/api/documents/{importedId}");
            Assert.Equal("MCP Transfer", importedDocument!["title"]!.GetValue<string>());
            Assert.Contains("Actual Word API content", importedDocument["content_html"]!.GetValue<string>());
            var importReplay = await central.Tool("execute_app_action", new { softwareAppId = 2, actionName = "import_document",
                executionId = imported["executionId"]!.GetValue<Guid>(), input = new { file = reference } });
            Assert.Equal(imported.ToJsonString(), importReplay.ToJsonString());
            var recoveredExport = await central.Tool("get_app_execution", new { executionId = exportTask["executionId"]!.GetValue<Guid>() });
            Assert.Equal(exportTask.ToJsonString(), recoveredExport.ToJsonString());
            // A lost response after artifact commit must recover the original bytes, without regenerating.
            await using (var recoveryScope = central.App.Services.CreateAsyncScope())
            {
                var db = recoveryScope.ServiceProvider.GetRequiredService<AppDbContext>();
                var row = await db.ApplicationActionExecutions.SingleAsync(x => x.ExecutionId == exportTask["executionId"]!.GetValue<Guid>());
                var protector = recoveryScope.ServiceProvider.GetRequiredService<API.Presentation.Mcp.ExecutionReceiptProtection>();
                var pending = JsonNode.Parse(protector.Read(row))!;
                pending["status"] = "indeterminate";
                row.ResultJson = protector.Seal(row, pending.ToJsonString());
                await db.SaveChangesAsync();
            }
            await using (var independent = new SqliteConnection("Data Source=" + database))
            {
                await independent.OpenAsync();
                await using var loseReceipt = independent.CreateCommand();
                loseReceipt.CommandText = "UPDATE prista_word_executions SET receipt=json_set(receipt,'$.status','running'), recovery=NULL, revision=revision+1 WHERE execution_id=$id";
                loseReceipt.Parameters.AddWithValue("$id", exportTask["executionId"]!.GetValue<Guid>().ToString());
                Assert.Equal(1, await loseReceipt.ExecuteNonQueryAsync());
            }
            var recoveredArtifact = await central.Tool("get_app_execution", new { executionId = exportTask["executionId"]!.GetValue<Guid>() });
            Assert.Equal("completed", recoveredArtifact["status"]!.GetValue<string>());
            Assert.Equal(exportData.ToJsonString(), recoveredArtifact["result"]!["data"]!.ToJsonString());
            var foreignAttachment = await Upload(docxBytes, "Foreign.docx", 100, central.AdminToken);
            var rejectedId = Guid.NewGuid();
            var rejectedFile = await central.Tool("execute_app_action", new { softwareAppId = 2, actionName = "import_document", executionId = rejectedId,
                input = new { file = new { attachmentId = foreignAttachment } } }, expectError: true);
            Assert.Equal("invalid_input", rejectedFile["reasonCode"]!.GetValue<string>());
            Assert.False(rejectedFile["result"]!["writeDispatched"]!.GetValue<bool>());
            using var invalidZip = new MemoryStream();
            using (var zip = new ZipArchive(invalidZip, ZipArchiveMode.Create, leaveOpen: true))
            using (var writer = new StreamWriter(zip.CreateEntry("not-a-document.txt").Open())) await writer.WriteAsync("Not a Word document");
            var badAttachment = await Upload(invalidZip.ToArray(), "Invalid.docx", 200, central.UserToken);
            var invalidDocument = await central.Tool("execute_app_action", new { softwareAppId = 2, actionName = "import_document", executionId = Guid.NewGuid(),
                input = new { file = new { attachmentId = badAttachment } } }, expectError: true);
            Assert.Equal("failed", invalidDocument["status"]!.GetValue<string>());
            Assert.Contains("Invalid DOCX", invalidDocument["message"]!.GetValue<string>());
            var replay = await central.Tool("execute_app_action", new { softwareAppId = 2, actionName = "create_document",
                executionId = created["executionId"]!.GetValue<Guid>(), input = new { title = "MCP Word Draft", content_html = "<p>Actual Word API content</p>" } });
            Assert.Equal(created.ToJsonString(), replay.ToJsonString());
            await using (var independent = new SqliteConnection("Data Source=" + database))
            {
                await independent.OpenAsync();
                await using var query = independent.CreateCommand();
                query.CommandText = "SELECT COUNT(*) FROM prista_word_documents WHERE title='MCP Word Updated' AND content_html='<p>Actual Word API content</p>'";
                Assert.Equal(1L, (long)(await query.ExecuteScalarAsync())!);
                query.CommandText = "SELECT COUNT(*) FROM prista_word_documents WHERE title='MCP Transfer'";
                Assert.Equal(1L, (long)(await query.ExecuteScalarAsync())!);
                query.CommandText = "SELECT COUNT(*) FROM prista_word_exports";
                Assert.Equal(1L, (long)(await query.ExecuteScalarAsync())!);
            }
            await Execute("delete_document", new { id = importedId });
            var deleted = await Execute("delete_document", new { id });
            Assert.True(deleted["result"]!["verified"]!.GetValue<bool>());
            using var missing = await browser.GetAsync($"/api/documents/{id}");
            Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
            Assert.Equal(docxBytes, await browser.GetByteArrayAsync(downloadUrl));
            await Execute("delete_document", new { id = groupDocumentId }, 700);
            await using (var membershipScope = central.App.Services.CreateAsyncScope())
            {
                var db = membershipScope.ServiceProvider.GetRequiredService<AppDbContext>();
                (await db.OrganizationGroupMembers.SingleAsync(x => x.OrganizationGroupMemberId == 701)).IsActive = false;
                await db.SaveChangesAsync();
            }
            var formerMemberStatus = await ReadExecutionStatus(central, central.UserToken);
            Assert.DoesNotContain(formerMemberStatus["receipts"]!.AsArray(), row => row!["groupId"]?.GetValue<int>() == 700);
            Assert.DoesNotContain(formerMemberStatus["activities"]!.AsArray(), row => row!["groupId"]?.GetValue<int>() == 700);
            await using (var scope = central.App.Services.CreateAsyncScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                (await db.LoginActivities.SingleAsync(x => x.LoginActivityId == 22)).IsRevoked = true;
                await db.SaveChangesAsync();
            }
            using var revoked = await browser.GetAsync("/api/documents");
            Assert.Equal(HttpStatusCode.Forbidden, revoked.StatusCode);
            using var revokedDownload = await browser.GetAsync(downloadUrl);
            Assert.Equal(HttpStatusCode.Forbidden, revokedDownload.StatusCode);
        }
        finally
        {
            if (!process.HasExited) process.Kill(entireProcessTree: true);
            await process.WaitForExitAsync();
            if (output is not null) _ = await output;
            _ = await errors;
            SqliteConnection.ClearAllPools();
            Directory.Delete(root, recursive: true);
        }
    }
}

public sealed class LiveWordFactAttribute : FactAttribute
{
    public LiveWordFactAttribute()
    {
        if (!File.Exists(Environment.GetEnvironmentVariable("PRISTA_WORD_PYTHON")) ||
            !File.Exists(Path.Combine(Environment.GetEnvironmentVariable("PRISTA_WORD_ROOT") ?? "", "backend", "app.py")))
            Skip = "Set PRISTA_WORD_ROOT and PRISTA_WORD_PYTHON to test the actual Word API in a disposable SQLite database.";
    }
}
