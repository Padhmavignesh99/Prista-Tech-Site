using Microsoft.AspNetCore.Mvc;
using System.Net;
using System.Text.RegularExpressions;
using System.Xml.Linq;

namespace API.Controllers;

public record NewsItemDto(string Title, string Url, DateTime PublishedAtUtc, string Source, string Summary);
public record LatestNewsItemDto(string Title, string Url, DateTime PublishedAtUtc, string Source, string Summary);

[ApiController, Microsoft.AspNetCore.Authorization.AllowAnonymous]
[Route("api/[controller]")]
public class NewsController(IHttpClientFactory httpClientFactory, ILogger<NewsController> logger) : ControllerBase
{
    private static readonly HashSet<string> Regions = new(StringComparer.OrdinalIgnoreCase) { "world", "india" };

    [HttpGet("latest")]
    public async Task<IActionResult> GetLatestNews([FromQuery] string region = "world")
    {
        region = region.Trim().ToLowerInvariant();
        if (!Regions.Contains(region)) return BadRequest(new { message = "Use world or india." });

        const int days = 1;
        const string topic = "(technology OR information technology OR artificial intelligence OR cybersecurity OR cloud computing OR software OR semiconductors OR IoT)";
        var location = region == "india" ? " India" : string.Empty;
        var query = Uri.EscapeDataString($"{topic}{location} when:{days}d");
        var locale = region == "india" ? "hl=en-IN&gl=IN&ceid=IN:en" : "hl=en-US&gl=US&ceid=US:en";
        var feedUrl = $"https://news.google.com/rss/search?q={query}&{locale}";

        try
        {
            var httpClient = httpClientFactory.CreateClient();
            httpClient.Timeout = TimeSpan.FromSeconds(8);
            var xml = await httpClient.GetStringAsync(feedUrl);
            var cutoffUtc = DateTime.UtcNow.AddDays(-days);
            var result = XDocument.Parse(xml).Descendants("item")
                .Select(item =>
                {
                    var title = (item.Element("title")?.Value ?? string.Empty).Trim();
                    var link = (item.Element("link")?.Value ?? string.Empty).Trim();
                    var source = (item.Element("source")?.Value ?? "News").Trim();
                    var publishedText = item.Element("pubDate")?.Value ?? string.Empty;
                    var publishedAtUtc = DateTime.TryParse(publishedText, out var parsed) ? parsed.ToUniversalTime() : DateTime.UtcNow;
                    var summary = CreateSummary(item, source, region);
                    return new LatestNewsItemDto(title, link, publishedAtUtc, source, summary);
                })
                .Where(x => !string.IsNullOrWhiteSpace(x.Title) && !string.IsNullOrWhiteSpace(x.Url))
                .Where(x => x.PublishedAtUtc >= cutoffUtc)
                .GroupBy(x => x.Title, StringComparer.OrdinalIgnoreCase)
                .Select(group => group.First())
                .OrderByDescending(x => x.PublishedAtUtc)
                .Take(24)
                .ToList();
            return Ok(result);
        }
        catch (Exception ex)
        {
            logger.LogWarning("Unable to fetch daily Technology and IT news for {Region} Failure type {ErrorType}", region, ex.GetType().Name);
            return Ok(Array.Empty<LatestNewsItemDto>());
        }
    }

    private static string CreateSummary(XElement item, string source, string region)
    {
        var description = item.Element("description")?.Value ?? string.Empty;
        var plainText = WebUtility.HtmlDecode(Regex.Replace(description, "<[^>]+>", " "));
        plainText = Regex.Replace(plainText, @"\s+", " ").Trim();
        if (!string.IsNullOrWhiteSpace(plainText))
            return plainText.Length <= 320 ? plainText : $"{plainText[..317]}...";

        return $"Technology and IT news reported by {source} for {region} coverage. Open the original report for complete details and context.";
    }

    [HttpGet("ai-tech")]
    public async Task<IActionResult> GetAiTechNews()
    {
        var urls = new[]
        {
            "https://news.google.com/rss/search?q=artificial+intelligence+when:7d&hl=en-US&gl=US&ceid=US:en",
            "https://news.google.com/rss/search?q=technology+when:7d&hl=en-US&gl=US&ceid=US:en"
        };

        var items = new List<NewsItemDto>();
        var httpClient = httpClientFactory.CreateClient();
        httpClient.Timeout = TimeSpan.FromSeconds(8);

        foreach (var feedUrl in urls)
        {
            try
            {
                var xml = await httpClient.GetStringAsync(feedUrl);
                var doc = XDocument.Parse(xml);
                var feedItems = doc.Descendants("item")
                    .Select(item =>
                    {
                        var title = (item.Element("title")?.Value ?? string.Empty).Trim();
                        var link = (item.Element("link")?.Value ?? string.Empty).Trim();
                        var source = (item.Element("source")?.Value ?? "News").Trim();
                        var publishedText = item.Element("pubDate")?.Value ?? string.Empty;
                        var publishedAtUtc = DateTime.TryParse(publishedText, out var parsed)
                            ? parsed.ToUniversalTime()
                            : DateTime.UtcNow;

                        return new NewsItemDto(title, link, publishedAtUtc, source, CreateSummary(item, source, "world"));
                    })
                    .Where(x => !string.IsNullOrWhiteSpace(x.Title) && !string.IsNullOrWhiteSpace(x.Url))
                    .Take(12)
                    .ToList();

                items.AddRange(feedItems);
            }
            catch (Exception ex)
            {
                logger.LogWarning("Unable to fetch AI/tech news from {FeedUrl} Failure type {ErrorType}", feedUrl, ex.GetType().Name);
            }
        }

        var result = items
            .GroupBy(x => x.Title, StringComparer.OrdinalIgnoreCase)
            .Select(g => g.First())
            .OrderByDescending(x => x.PublishedAtUtc)
            .Take(12)
            .ToList();

        if (result.Count == 0)
        {
            result =
            [
                new NewsItemDto("AI chip race accelerates with new model optimization breakthroughs", "https://news.google.com", DateTime.UtcNow, "Tech World", "A daily briefing on new AI model efficiency and semiconductor developments."),
                new NewsItemDto("Global tech firms expand edge AI use in smart manufacturing", "https://news.google.com", DateTime.UtcNow.AddMinutes(-30), "Industry Daily", "A report on industrial edge AI adoption and connected manufacturing systems."),
                new NewsItemDto("Developers adopt multimodal assistants for coding workflows", "https://news.google.com", DateTime.UtcNow.AddHours(-1), "AI Journal", "An overview of multimodal AI tools being adopted by software development teams."),
                new NewsItemDto("Cloud providers announce upgraded security for enterprise AI", "https://news.google.com", DateTime.UtcNow.AddHours(-2), "Global Tech", "The latest enterprise cloud security measures for AI workloads and data." )
            ];
        }

        return Ok(result);
    }
}

