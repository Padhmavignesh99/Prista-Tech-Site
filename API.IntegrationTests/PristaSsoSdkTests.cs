using System.Net;
using System.Net.Http.Json;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Moq;
using Prista.Sso;
using Xunit;

namespace API.IntegrationTests;

public sealed class PristaSsoSdkTests
{
    private static PristaSsoOptions OptionsFor(int id = 101) => new() {
        Enabled = true, SoftwareAppId = id, Issuer = "PristaTech", ApiOrigin = "https://accounts.example.test",
        FrontendOrigin = "https://portal.example.test", ConnectorSecret = "Test-Only-Unique-Connector-Credential-101" };

    [Theory]
    [InlineData("valid")]
    [InlineData("group")]
    [InlineData("context")]
    [InlineData("owner")]
    public async Task Group_directory_uses_verified_binding_and_supports_large_member_lists(string scenario)
    {
        var binding = new PristaSessionBinding("PristaTech", 2, 2, 101, 700, "group:1:700", "opaque-test-grant");
        var directory = new PristaGroupDirectory(binding.ContextKey, "Factory",
            Enumerable.Range(1, 500).Select(id => new PristaGroupMember(id.ToString(), "Member " + id, id == 1)).ToArray(), 700, 1);
        directory = scenario switch {
            "group" => directory with { GroupId = 800 },
            "context" => directory with { ContextKey = "group:1:800" },
            "owner" => directory with { OwnerId = 0 }, _ => directory };
        using var factory = new TestClientFactory(request => {
            Assert.Equal(OptionsFor().ConnectorSecret, request.Headers.GetValues("X-Prista-Connector-Key").Single());
            return new(HttpStatusCode.OK) { Content = request.RequestUri!.AbsolutePath.EndsWith("/sessions/validate")
                ? JsonContent.Create(new PristaSessionIdentity(binding.Issuer, binding.UserId, binding.TenantId,
                    binding.SoftwareAppId, binding.GroupId, binding.ContextKey, DateTimeOffset.UtcNow.AddHours(1), 1))
                : JsonContent.Create(directory) };
        });
        var result = await new PristaSsoClient(factory, Options.Create(OptionsFor()), TimeProvider.System).GroupDirectory(binding, default);
        if (scenario == "valid")
        {
            Assert.NotNull(result);
            Assert.Equal(500, result.Members.Count);
            Assert.Equal(1L, result.OwnerId);
            Assert.Equal(700, result.GroupId);
        }
        else Assert.Null(result);
    }

    [Theory]
    [InlineData("issuer")]
    [InlineData("user")]
    [InlineData("tenant")]
    [InlineData("app")]
    [InlineData("group")]
    [InlineData("context")]
    [InlineData("expired")]
    [InlineData("http")]
    [InlineData("malformed")]
    [InlineData("oversized")]
    [InlineData("offline")]
    [InlineData("io")]
    public async Task Every_session_identity_field_and_unavailable_validation_deny_access(string fault)
    {
        var expected = new PristaSessionBinding("PristaTech", 2, 2, 101, 700, "group:1:700", "opaque-test-grant");
        var identity = new PristaSessionIdentity(expected.Issuer, expected.UserId, expected.TenantId, expected.SoftwareAppId,
            expected.GroupId, expected.ContextKey, DateTimeOffset.UtcNow.AddHours(1));
        identity = fault switch {
            "issuer" => identity with { Issuer = "Other" }, "user" => identity with { UserId = 3 },
            "tenant" => identity with { TenantId = 3 }, "app" => identity with { SoftwareAppId = 202 },
            "group" => identity with { GroupId = 701 }, "context" => identity with { ContextKey = "group:1:701" },
            "expired" => identity with { ExpiresAt = DateTimeOffset.UtcNow.AddSeconds(-1) }, _ => identity };
        using var factory = new TestClientFactory(_ => fault switch {
            "offline" => throw new HttpRequestException("test outage"),
            "http" => new(HttpStatusCode.Unauthorized),
            "malformed" => new(HttpStatusCode.OK) { Content = new StringContent("invalid-json") },
            "oversized" => new(HttpStatusCode.OK) { Content = new StringContent(new string('x', 17000)) },
            "io" => new(HttpStatusCode.OK) { Content = new BrokenContent() },
            _ => new(HttpStatusCode.OK) { Content = JsonContent.Create(identity) }
        });
        Assert.False(await new PristaSsoClient(factory, Options.Create(OptionsFor()), TimeProvider.System).Validate(expected, default));
    }

    [Theory]
    [InlineData("issuer")]
    [InlineData("user")]
    [InlineData("tenant")]
    [InlineData("app")]
    [InlineData("context")]
    [InlineData("purpose")]
    [InlineData("grant")]
    public async Task Untrusted_or_incomplete_ticket_identity_never_reaches_local_provisioning(string fault)
    {
        var identity = new PristaTicketIdentity("PristaTech", 2, 2, 101, null, "personal:2:2", "user@example.test", "User", Guid.NewGuid(), "sso", "grant");
        identity = fault switch {
            "issuer" => identity with { Issuer = "Other" }, "user" => identity with { UserId = 0 },
            "tenant" => identity with { TenantId = 3 }, "app" => identity with { SoftwareAppId = 202 },
            "context" => identity with { ContextKey = "personal:2:3" }, "purpose" => identity with { Purpose = "link" },
            "grant" => identity with { SessionGrant = null }, _ => identity };
        using var factory = new TestClientFactory(request => {
            Assert.Equal("/api/software-app-connections/101/tickets/consume", request.RequestUri!.AbsolutePath);
            Assert.Equal(OptionsFor().ConnectorSecret, request.Headers.GetValues("X-Prista-Connector-Key").Single());
            return new(HttpStatusCode.OK) { Content = JsonContent.Create(identity) };
        });
        var client = new PristaSsoClient(factory, Options.Create(OptionsFor()), TimeProvider.System);
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => client.Consume(new string('A', 64), "sso", default));
    }

    [Fact]
    public async Task Database_transactions_bind_app_browser_state_expiration_and_are_consumed_once_across_contexts()
    {
        var path = Path.Combine(Path.GetTempPath(), "prista-transactions-" + Guid.NewGuid().ToString("N") + ".db");
        var options = new DbContextOptionsBuilder<TransactionDb>().UseSqlite("Data Source=" + path).Options;
        try
        {
            await using var db = new TransactionDb(options);
            await db.Database.EnsureCreatedAsync();
            var store = new EfPristaLoginTransactionStore<TransactionDb>(db, TimeProvider.System);
            var now = DateTime.UtcNow;
            await store.Save(new(101, new string('A', 64), new string('B', 64), "server-encrypted-payload", now.AddMinutes(5)), default);
            Assert.Null(await store.Consume(202, new string('A', 64), new string('B', 64), now, default));
            Assert.Null(await store.Consume(101, new string('A', 64), new string('C', 64), now, default));
            Assert.Null(await store.Consume(101, new string('D', 64), new string('B', 64), now, default));
            async Task<string?> Consume()
            {
                await using var separate = new TransactionDb(options);
                return await new EfPristaLoginTransactionStore<TransactionDb>(separate, TimeProvider.System)
                    .Consume(101, new string('A', 64), new string('B', 64), now, default);
            }
            var results = await Task.WhenAll(Consume(), Consume());
            Assert.Single(results, value => value == "server-encrypted-payload");
            Assert.Single(results, value => value is null);
            await store.Save(new(101, new string('E', 64), new string('B', 64), "expired", now.AddSeconds(-1)), default);
            Assert.Null(await store.Consume(101, new string('E', 64), new string('B', 64), now, default));
        }
        finally { Microsoft.Data.Sqlite.SqliteConnection.ClearAllPools(); File.Delete(path); File.Delete(path + "-wal"); File.Delete(path + "-shm"); }
    }

    [Theory]
    [InlineData("//outside.example")]
    [InlineData("/a/../auth/login")]
    [InlineData("/%2fauth/login")]
    [InlineData("/%61uth/login")]
    [InlineData("/%252foutside.example")]
    public void Unsafe_return_paths_cannot_escape_or_loop(string path) => Assert.False(OptionsFor().SafeReturnUrl(path));

    [Fact]
    public async Task Production_transactions_store_only_hashes_and_encrypted_payload_and_reject_browser_replay()
    {
        var dbOptions = new DbContextOptionsBuilder<TransactionDb>().UseSqlite("Data Source=:memory:").Options;
        await using var db = new TransactionDb(dbOptions);
        await db.Database.OpenConnectionAsync(); await db.Database.EnsureCreatedAsync();
        var environment = new Mock<IHostEnvironment>(); environment.SetupGet(x => x.EnvironmentName).Returns(Environments.Production);
        var store = new EfPristaLoginTransactionStore<TransactionDb>(db, TimeProvider.System);
        var signIn = new PristaSignIn(Options.Create(OptionsFor()), new EphemeralDataProtectionProvider(), store, TimeProvider.System, environment.Object);
        var context = new DefaultHttpContext();
        var started = await signIn.Start(context, "/reports?q=Factory%20A", default);
        var query = QueryHelpers.ParseQuery(new Uri(started.Destination).Query);
        var state = query["state"].ToString();
        var cookie = context.Response.Headers.SetCookie.ToString();
        var attributes = cookie.Split(';').Skip(1).Select(value => value.Trim().ToLowerInvariant()).ToArray();
        Assert.Contains("secure", attributes);
        Assert.Contains("httponly", attributes);
        Assert.Contains("samesite=strict", attributes);
        var row = await db.Set<PristaLoginTransactionRow>().SingleAsync();
        Assert.NotEqual(state, row.StateHash);
        Assert.DoesNotContain("/reports", row.ProtectedPayload);
        Assert.DoesNotContain("Verifier", row.ProtectedPayload);
        var wrongBrowser = new DefaultHttpContext(); wrongBrowser.Request.Headers.Cookie = "prista_signin_101=" + new string('x', 43);
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => signIn.Complete(wrongBrowser, state, default));
        var complete = new DefaultHttpContext(); complete.Request.Headers.Cookie = cookie.Split(';')[0];
        var proof = await signIn.Complete(complete, state, default);
        Assert.Equal("/reports?q=Factory%20A", proof.ReturnUrl);
        var challenge = Convert.ToBase64String(System.Security.Cryptography.SHA256.HashData(Encoding.ASCII.GetBytes(proof.CodeVerifier)))
            .TrimEnd('=').Replace('+', '-').Replace('/', '_');
        Assert.Equal(query["codeChallenge"].ToString(), challenge);
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => signIn.Complete(complete, state, default));
    }

    private sealed class TransactionDb(DbContextOptions<TransactionDb> options) : DbContext(options)
    {
        protected override void OnModelCreating(ModelBuilder model) => model.AddPristaLoginTransactions();
    }
    private sealed class BrokenContent : HttpContent
    {
        protected override Task SerializeToStreamAsync(Stream stream, TransportContext? context) => throw new IOException("test interrupted response");
        protected override bool TryComputeLength(out long length) { length = 0; return false; }
    }
    private sealed class TestClientFactory : IHttpClientFactory, IDisposable
    {
        private readonly HttpClient client;
        public TestClientFactory(Func<HttpRequestMessage, HttpResponseMessage> response) => client = new(new Handler(response));
        public HttpClient CreateClient(string name) => client;
        public void Dispose() => client.Dispose();
        private sealed class Handler(Func<HttpRequestMessage, HttpResponseMessage> response) : HttpMessageHandler
        {
            protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) => Task.FromResult(response(request));
        }
    }
}
