using API.Presentation.Composition;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public sealed class PresentationCookieConfigurationTests
{
    [Fact]
    public void Private_antiforgery_cookie_is_scoped_to_api_routes()
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection().Build();
        var environment = new Mock<IHostEnvironment>();
        environment.SetupGet(value => value.EnvironmentName).Returns(Environments.Development);
        var services = new ServiceCollection();

        services.AddLogging();
        services.AddPresentation(configuration, environment.Object);

        using var provider = services.BuildServiceProvider();
        var options = provider.GetRequiredService<IOptions<AntiforgeryOptions>>().Value;

        Assert.Equal("/api", options.Cookie.Path);
        Assert.True(options.Cookie.HttpOnly);
        Assert.Equal("X-XSRF-TOKEN", options.HeaderName);
    }
}
