using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using API.Data;
using API.Models;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Fact]
    public async Task Purchased_sheets_is_discovered_connected_and_appends_verified_rows_once()
    {
        var google = new FakeGoogleHandler();
        await using var host = await Host.Start(googleHandler: google);
        await LicenseSheets(host);
        var apps = await host.Tool("list_purchased_apps", new { });
        Assert.Contains("Google Sheet", apps.ToJsonString());
        Assert.Contains("append_rows", apps.ToJsonString());
        Assert.Contains("connector_not_configured", apps.ToJsonString());
        Assert.Contains("Other Purchased App", apps.ToJsonString());
        Assert.False(await host.ToolFailed("inspect_app_action", new { softwareAppId = 6, actionName = "append_rows" }));
        var rows = new object[][] { ["Prime Video", 299, 1], ["Disney+", 199, 1] };
        var input = new { spreadsheetId = "your-doc", sheetName = "OTT", rows };
        var pending = await host.Tool("execute_app_action", new { softwareAppId = 6, actionName = "append_rows", executionId = Guid.NewGuid(), input });
        Assert.Equal("requires_user_action", pending["status"]!.GetValue<string>());
        Assert.Contains("connectApp=6", pending["connectUrl"]!.GetValue<string>());
        Assert.Equal(0, google.AppendCalls);

        var state = await BeginGoogle(host);
        using (var foreign = await CompleteGoogle(host, state, host.AdminToken)) Assert.Equal(HttpStatusCode.Forbidden, foreign.StatusCode);
        using (var connected = await CompleteGoogle(host, state)) Assert.True(connected.IsSuccessStatusCode, await connected.Content.ReadAsStringAsync());
        using (var reused = await CompleteGoogle(host, state)) Assert.Equal(HttpStatusCode.BadRequest, reused.StatusCode);
        using (var tampered = await CompleteGoogle(host, state + "invalid")) Assert.Equal(HttpStatusCode.BadRequest, tampered.StatusCode);
        var found = await host.Tool("execute_app_action", new { softwareAppId = 6, actionName = "find_spreadsheets", executionId = Guid.NewGuid(), input = new { name = "Your" } });
        Assert.Contains("your-doc", found["result"]!.ToJsonString());
        var read = await host.Tool("execute_app_action", new { softwareAppId = 6, actionName = "read_sheet", executionId = Guid.NewGuid(), input = new { spreadsheetId = "your-doc", sheetName = "OTT" } });
        Assert.Contains("OTT Name", read["result"]!.ToJsonString());
        var executionId = Guid.NewGuid();
        var args = new { softwareAppId = 6, actionName = "append_rows", executionId, input };
        var first = await host.Tool("execute_app_action", args);
        Assert.Equal("completed", first["status"]!.GetValue<string>());
        Assert.Equal(2, first["result"]!["updatedRows"]!.GetValue<int>());
        Assert.True(first["result"]!["verified"]!.GetValue<bool>());
        Assert.Equal("'OTT'!A4:C5", first["result"]!["updatedRange"]!.GetValue<string>());
        Assert.Equal(first.ToJsonString(), (await host.Tool("execute_app_action", args)).ToJsonString());
        Assert.Equal(first.ToJsonString(), (await host.Tool("get_app_execution", new { executionId })).ToJsonString());
        Assert.Equal(1, google.AppendCalls);
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 6, actionName = "append_rows", executionId, input = new { spreadsheetId = "your-doc", sheetName = "Other", rows } }));
        Assert.True(await host.ToolFailed("execute_app_action", new { softwareAppId = 6, actionName = "append_rows", executionId = Guid.NewGuid(), input = new { spreadsheetId = "your-doc", sheetName = "OTT", rows, endpoint = "https://evil.test" } }));
        var wrongShape = await host.Tool("execute_app_action", new { softwareAppId = 6, actionName = "append_rows", executionId = Guid.NewGuid(), input = new { spreadsheetId = "your-doc", sheetName = "OTT", rows = new[] { new[] { "one column" } } } }, expectError: true);
        Assert.Equal("failed", wrongShape["status"]!.GetValue<string>());
        Assert.Equal("invalid_input", wrongShape["reasonCode"]!.GetValue<string>());
        Assert.Equal(1, google.AppendCalls);
        Assert.DoesNotContain("google-access-token", first.ToJsonString());
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var credential = (await db.SoftwareAppConnections.SingleAsync()).ProtectedCredentials!;
        Assert.DoesNotContain("google-access-token", credential);
        Assert.DoesNotContain("google-refresh-token", credential);
        Assert.DoesNotContain("google-refresh-token", apps.ToJsonString());
        Assert.DoesNotContain("google-access-token", string.Join('\n', await db.ApplicationActionExecutions.Select(x => x.ResultJson).ToArrayAsync()));
        (await db.Subscriptions.SingleAsync(x => x.ProductId == 6)).ExpiredOn = DateTime.UtcNow.AddDays(-1);
        await db.SaveChangesAsync();
        Assert.True(await host.ToolFailed("get_app_execution", new { executionId }));
    }

    [Theory]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public async Task Lost_append_response_or_failed_verification_never_repeats_the_write(bool lose, bool mismatch)
    {
        var google = new FakeGoogleHandler { LoseAppendResponse = lose, VerificationMismatch = mismatch };
        await using var host = await Host.Start(googleHandler: google);
        await LicenseSheets(host);
        using var connected = await CompleteGoogle(host, await BeginGoogle(host));
        Assert.True(connected.IsSuccessStatusCode);
        var executionId = Guid.NewGuid();
        var args = new { softwareAppId = 6, actionName = "append_rows", executionId, input = new { spreadsheetId = "your-doc", sheetName = "OTT", rows = new object[][] { ["Prime", 299, 1] } } };
        var first = await host.Tool("execute_app_action", args);
        Assert.Equal("indeterminate", first["status"]!.GetValue<string>());
        Assert.Equal("indeterminate", (await host.Tool("execute_app_action", args))["status"]!.GetValue<string>());
        Assert.Equal("indeterminate", (await host.Tool("get_app_execution", new { executionId }))["status"]!.GetValue<string>());
        Assert.Equal(1, google.AppendCalls);
    }

    [Fact]
    public async Task Google_oauth_state_expires_and_is_bound_to_the_original_login()
    {
        await using var host = await Host.Start(googleHandler: new FakeGoogleHandler());
        await LicenseSheets(host);
        var state = await BeginGoogle(host);
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        (await db.SoftwareAppConnectionTickets.SingleAsync()).ExpiresAtUtc = DateTime.UtcNow.AddMinutes(-1);
        await db.SaveChangesAsync();
        using (var expired = await CompleteGoogle(host, state)) Assert.Equal(HttpStatusCode.BadRequest, expired.StatusCode);
        var fresh = await BeginGoogle(host);
        (await db.LoginActivities.SingleAsync(x => x.LoginActivityId == 22)).IsRevoked = true;
        await db.SaveChangesAsync();
        using var revoked = await CompleteGoogle(host, fresh);
        Assert.Contains(revoked.StatusCode, new[] { HttpStatusCode.Unauthorized, HttpStatusCode.Forbidden });
    }

    [Theory]
    [InlineData(HttpStatusCode.Unauthorized)]
    [InlineData(HttpStatusCode.Forbidden)]
    [InlineData(HttpStatusCode.TooManyRequests)]
    [InlineData(HttpStatusCode.InternalServerError)]
    public async Task An_accepted_append_recovers_after_readback_failure_without_another_write(HttpStatusCode verificationStatus)
    {
        var google = new FakeGoogleHandler { VerificationStatus = verificationStatus };
        await using var host = await Host.Start(googleHandler: google);
        await LicenseSheets(host);
        using var connected = await CompleteGoogle(host, await BeginGoogle(host));
        Assert.True(connected.IsSuccessStatusCode);
        var executionId = Guid.NewGuid();
        var args = new { softwareAppId = 6, actionName = "append_rows", executionId, input = new { spreadsheetId = "your-doc", sheetName = "OTT", rows = new object[][] { ["Prime", 299, 1] } } };
        var first = await host.Tool("execute_app_action", args);
        Assert.Equal("indeterminate", first["status"]!.GetValue<string>());
        Assert.False(first["result"]!["verified"]!.GetValue<bool>());
        Assert.Null(first["result"]!["expectedRows"]);
        Assert.Equal("indeterminate", (await host.Tool("get_app_execution", new { executionId }))["status"]!.GetValue<string>());
        Assert.Equal("indeterminate", (await host.Tool("execute_app_action", args))["status"]!.GetValue<string>());
        Assert.Equal(1, google.AppendCalls);
        google.VerificationStatus = null;
        if (verificationStatus == HttpStatusCode.Unauthorized)
        {
            using var reconnected = await CompleteGoogle(host, await BeginGoogle(host));
            Assert.True(reconnected.IsSuccessStatusCode);
        }
        var recovered = await host.Tool("get_app_execution", new { executionId });
        Assert.Equal("completed", recovered["status"]!.GetValue<string>());
        Assert.True(recovered["result"]!["verified"]!.GetValue<bool>());
        Assert.Null(recovered["result"]!["expectedRows"]);
        Assert.Equal(recovered.ToJsonString(), (await host.Tool("execute_app_action", args)).ToJsonString());
        Assert.Equal(1, google.AppendCalls);
    }

    [Fact]
    public async Task Expired_tokens_refresh_on_server_and_revoked_google_access_requests_reconnection()
    {
        var google = new FakeGoogleHandler { ExpiresIn = 0 };
        await using var host = await Host.Start(googleHandler: google);
        await LicenseSheets(host);
        using var connected = await CompleteGoogle(host, await BeginGoogle(host));
        Assert.True(connected.IsSuccessStatusCode);
        var args = new { softwareAppId = 6, actionName = "read_sheet", executionId = Guid.NewGuid(), input = new { spreadsheetId = "your-doc", sheetName = "OTT" } };
        Assert.Equal("completed", (await host.Tool("execute_app_action", args))["status"]!.GetValue<string>());
        Assert.Equal(1, google.RefreshCalls);
        google.AccessRevoked = true;
        var denied = await host.Tool("execute_app_action", new { softwareAppId = 6, actionName = "read_sheet", executionId = Guid.NewGuid(), args.input });
        Assert.Equal("requires_user_action", denied["status"]!.GetValue<string>());
        Assert.Contains("connectApp=6", denied["connectUrl"]!.GetValue<string>());
        Assert.Equal(0, google.AppendCalls);
        Assert.Contains("reauth_required", (await host.Tool("list_purchased_apps", new { })).ToJsonString());
        Assert.True(await host.ToolFailed("get_app_execution", new { args.executionId }));
        Assert.True(await host.ToolFailed("execute_app_action", args));
        var history = await ReadExecutionStatus(host, host.UserToken);
        Assert.DoesNotContain(history["receipts"]!.AsArray(), item => item!["executionId"]!.GetValue<Guid>() == args.executionId);
        Assert.DoesNotContain(history["activities"]!.AsArray(), item => item!["executionId"]?.GetValue<Guid>() == args.executionId && item["status"]!.GetValue<string>() == "completed");
    }

    private static async Task LicenseSheets(Host host)
    {
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        foreach (var (id, title) in new[] { (6, "Google Sheet"), (7, "Other Purchased App") })
        {
            db.Products.Add(new Product { ProductId = id, Title = title, ProductCategoryId = 1, IsApp = true, IsActive = true, Whatisit = title, KeyFeatures = "Test", Whereisused = "Test" });
            db.Subscriptions.Add(new Subscription { SubscriptionId = id * 10, TenantId = 2, ProductId = id, ProductPlanId = 1, PlanType = "Individual Plan", CreatedBy = 2,
                IsActive = true, StartOn = DateTime.UtcNow.AddDays(-1), ExpiredOn = DateTime.UtcNow.AddDays(1), RazorPayPaymentId = "test" });
        }
        await db.SaveChangesAsync();
    }
    private static async Task<string> BeginGoogle(Host host)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/software-app-connections/google/authorize") { Content = JsonContent.Create(new { softwareAppId = 6 }) };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", host.UserToken);
        using var response = await host.Client.SendAsync(request);
        Assert.True(response.IsSuccessStatusCode, await response.Content.ReadAsStringAsync());
        var json = await response.Content.ReadFromJsonAsync<JsonObject>();
        var url = new Uri(json!["destination"]!.GetValue<string>());
        Assert.Equal("accounts.google.com", url.Host);
        var query = QueryHelpers.ParseQuery(url.Query);
        Assert.Equal("S256", query["code_challenge_method"]);
        return query["state"].ToString();
    }
    private static Task<HttpResponseMessage> CompleteGoogle(Host host, string state, string? token = null)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/software-app-connections/google/complete") { Content = JsonContent.Create(new { state, code = "test-code" }) };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token ?? host.UserToken);
        return host.Client.SendAsync(request);
    }
    private sealed class FakeGoogleHandler : HttpMessageHandler
    {
        public int AppendCalls;
        public bool LoseAppendResponse;
        public bool VerificationMismatch;
        public HttpStatusCode? VerificationStatus;
        public int ExpiresIn = 3600;
        public int RefreshCalls;
        public bool AccessRevoked;
        private JsonNode? appended;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            var uri = request.RequestUri!;
            if (uri.Host == "oauth2.googleapis.com")
            {
                var form = await request.Content!.ReadAsStringAsync(ct);
                if (form.Contains("grant_type=refresh_token"))
                {
                    RefreshCalls++;
                    return Reply(new { access_token = "google-access-token", expires_in = ExpiresIn });
                }
                Assert.Contains("code_verifier=", form);
                return Reply(new { access_token = "google-access-token", refresh_token = "google-refresh-token", expires_in = ExpiresIn });
            }
            Assert.Equal("google-access-token", request.Headers.Authorization?.Parameter);
            if (AccessRevoked) return new HttpResponseMessage(HttpStatusCode.Unauthorized);
            if (uri.Host == "www.googleapis.com") return Reply(new { files = new[] { new { id = "your-doc", name = "Your" } } });
            Assert.Equal("sheets.googleapis.com", uri.Host);
            var path = Uri.UnescapeDataString(uri.AbsolutePath);
            if (request.Method == HttpMethod.Post)
            {
                Assert.Contains("valueInputOption=RAW", uri.Query);
                Assert.Contains("'OTT'!A:CV:append", path);
                AppendCalls++;
                var body = JsonNode.Parse(await request.Content!.ReadAsStringAsync(ct))!;
                appended = body["values"]!.DeepClone();
                if (LoseAppendResponse) throw new HttpRequestException("Lost receipt after append");
                return Reply(new { spreadsheetId = "your-doc", updates = new { updatedRange = "'OTT'!A4:C5", updatedRows = appended.AsArray().Count } });
            }
            if (path.Contains("A4:C5")) return VerificationStatus.HasValue ? new HttpResponseMessage(VerificationStatus.Value) : VerificationMismatch ? Reply(new { values = new[] { new[] { "wrong" } } }) : Reply(new { values = appended });
            return Reply(new { range = "'OTT'!A1:C3", values = new object[][] { ["OTT Name", "Plan Price", "Month"], ["JioHotstar", 200, 3], ["Netflix", 200, 3] } });
        }
        private static HttpResponseMessage Reply(object data) => new(HttpStatusCode.OK) { Content = JsonContent.Create(data) };
    }
}
