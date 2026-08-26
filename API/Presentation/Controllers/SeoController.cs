using System.Text;
using System.Xml;
using API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

[ApiController]
[AllowAnonymous]
public sealed class SeoController(AppDbContext db, IConfiguration configuration) : ControllerBase
{
    [HttpGet("api/sitemap.xml")]
    [ResponseCache(Duration = 900, Location = ResponseCacheLocation.Any)]
    public async Task<IActionResult> Sitemap(CancellationToken cancellationToken)
    {
        var configuredBase = configuration["Frontend:PublicBaseUrl"]?.TrimEnd('/');
        var baseUrl = !string.IsNullOrWhiteSpace(configuredBase)
            ? configuredBase
            : $"{Request.Scheme}://{Request.Host}";
        var products = await db.Products.AsNoTracking().Where(x => x.IsActive == true)
            .Select(x => x.ProductId).ToListAsync(cancellationToken);

        var builder = new StringBuilder();
        using (var writer = XmlWriter.Create(builder, new XmlWriterSettings { OmitXmlDeclaration = false, Encoding = Encoding.UTF8, Indent = true }))
        {
            writer.WriteStartDocument();
            writer.WriteStartElement("urlset", "http://www.sitemaps.org/schemas/sitemap/0.9");
            foreach (var path in new[] { "", "categories", "products", "solutions", "support", "technologies", "software", "contact", "career", "terms" })
                WriteUrl(writer, $"{baseUrl}/{path}", null);
            foreach (var productId in products)
                WriteUrl(writer, $"{baseUrl}/products/{productId}", null);
            writer.WriteEndElement();
            writer.WriteEndDocument();
        }
        return Content(builder.ToString(), "application/xml", Encoding.UTF8);
    }

    private static void WriteUrl(XmlWriter writer, string location, DateTime? modified)
    {
        writer.WriteStartElement("url");
        writer.WriteElementString("loc", location);
        if (modified.HasValue) writer.WriteElementString("lastmod", modified.Value.ToUniversalTime().ToString("yyyy-MM-dd"));
        writer.WriteEndElement();
    }
}
