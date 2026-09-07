using API.Controllers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public sealed class NewsControllerTests
{
    [Fact]
    public async Task Latest_news_returns_daily_technology_feed_without_response_cache_dependency()
    {
        var published = DateTime.UtcNow.AddHours(-1).ToString("R");
        var oldPublished = DateTime.UtcNow.AddDays(-2).ToString("R");
        var rss = $"<rss><channel><item><title>Technology report</title><link>https://example.com/report</link><source>Example News</source><pubDate>{published}</pubDate><description>Cloud &amp;amp; AI systems improve.</description></item><item><title>Old report</title><link>https://example.com/old</link><source>Example News</source><pubDate>{oldPublished}</pubDate></item></channel></rss>";
        var handler = new StubHandler(rss);
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(x => x.CreateClient(It.IsAny<string>())).Returns(new HttpClient(handler));
        var controller = new NewsController(factory.Object, NullLogger<NewsController>.Instance);

        var response = Assert.IsType<OkObjectResult>(await controller.GetLatestNews("india"));
        var items = Assert.IsAssignableFrom<IReadOnlyList<LatestNewsItemDto>>(response.Value);
        var item = Assert.Single(items);
        Assert.Equal("Technology report", item.Title);
        Assert.Equal("Cloud & AI systems improve.", item.Summary);
        var query = Uri.UnescapeDataString(handler.RequestUri!.Query);
        Assert.Contains("information technology", query, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("artificial intelligence", query, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("cybersecurity", query, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("cloud computing", query, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("software", query, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("semiconductors", query, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("IoT", query, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("India when:1d", query, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("gl=IN", handler.RequestUri.Query, StringComparison.OrdinalIgnoreCase);
        Assert.Empty(typeof(NewsController).GetMethod(nameof(NewsController.GetLatestNews))!
            .GetCustomAttributes(typeof(ResponseCacheAttribute), inherit: true));
    }

    [Fact]
    public async Task Latest_news_rejects_an_unknown_region()
    {
        var factory = new Mock<IHttpClientFactory>();
        var controller = new NewsController(factory.Object, NullLogger<NewsController>.Instance);

        var response = Assert.IsType<BadRequestObjectResult>(await controller.GetLatestNews("unknown"));

        Assert.Equal(400, response.StatusCode);
        factory.Verify(x => x.CreateClient(It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task Latest_news_returns_an_empty_feed_when_the_provider_is_unavailable()
    {
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(x => x.CreateClient(It.IsAny<string>()))
            .Returns(new HttpClient(new StubHandler(new HttpRequestException("Feed unavailable"))));
        var controller = new NewsController(factory.Object, NullLogger<NewsController>.Instance);

        var response = Assert.IsType<OkObjectResult>(await controller.GetLatestNews("world"));
        var items = Assert.IsAssignableFrom<IReadOnlyList<LatestNewsItemDto>>(response.Value);

        Assert.Empty(items);
    }

    private sealed class StubHandler : HttpMessageHandler
    {
        private readonly string? response;
        private readonly Exception? exception;

        public StubHandler(string response) => this.response = response;

        public StubHandler(Exception exception) => this.exception = exception;

        public Uri? RequestUri { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            RequestUri = request.RequestUri;
            if (exception is not null) return Task.FromException<HttpResponseMessage>(exception);
            return Task.FromResult(new HttpResponseMessage(System.Net.HttpStatusCode.OK)
            {
                Content = new StringContent(response!)
            });
        }
    }
}
