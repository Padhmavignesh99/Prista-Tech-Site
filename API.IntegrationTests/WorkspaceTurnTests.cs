using System.Security.Cryptography;
using System.Text;
using API.Services;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace API.IntegrationTests;

public class WorkspaceTurnTests
{
    [Fact]
    public void Relay_is_optional_and_issues_expiring_random_credentials_without_the_shared_secret()
    {
        var config = new ConfigurationManager();
        var turn = new WorkspaceTurn(config, TimeProvider.System);
        Assert.Null(turn.Issue());
        config["WorkspaceTurn:Urls:0"] = "turns:relay.example.test:5349?transport=tcp";
        Assert.Throws<InvalidOperationException>(() => turn.Issue());
        var secret = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
        config["WorkspaceTurn:SharedSecret"] = secret;
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var access = turn.Issue()!;
        Assert.InRange(long.Parse(access.Username.Split(':')[0]), now + 3600, now + 3605);
        Assert.NotEqual(access.Credential, turn.Issue()!.Credential);
        Assert.DoesNotContain(secret, System.Text.Json.JsonSerializer.Serialize(access));
        Assert.Equal(Convert.ToBase64String(HMACSHA1.HashData(Encoding.UTF8.GetBytes(secret),
            Encoding.UTF8.GetBytes(access.Username))), access.Credential);
        config["WorkspaceTurn:Urls:0"] = "turns:user:password@relay.example.test";
        Assert.Throws<InvalidOperationException>(() => turn.Issue());
    }
}
