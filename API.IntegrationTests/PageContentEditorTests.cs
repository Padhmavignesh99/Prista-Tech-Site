using API.Controllers;
using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Reflection;
using System.Text.Json;
using Xunit;

namespace API.IntegrationTests;

public class PageContentEditorTests
{
    private static ServiceProvider Services() => new ServiceCollection()
        .AddDbContext<AppDbContext>(options => options.UseInMemoryDatabase($"page-content-{Guid.NewGuid()}"))
        .BuildServiceProvider();
    private static PageContentDocumentDto Document(string title = "Education") => new(title, [new("Overview", "First paragraph.\n\nSecond paragraph.", [], new DateOnly(2026, 9, 20))]);
    private static async Task SeedTopics(AppDbContext db)
    {
        var section = new SiteMenuSection { SectionKey = "solutions", DisplayName = "Solutions", SpotlightEyebrow = "Featured", SpotlightTitle = "Solutions", SpotlightSummary = "Summary" };
        var group = new SiteMenuGroup { SectionKey = "solutions", Title = "Industry" };
        group.Topics.Add(new SiteMenuTopic { Slug = "education", Title = "Education" });
        group.Topics.Add(new SiteMenuTopic { Slug = "healthcare", Title = "Healthcare" });
        group.Topics.Add(new SiteMenuTopic { Slug = "hidden", Title = "Hidden", IsActive = false });
        section.Groups.Add(group); db.SiteMenuSections.Add(section); await db.SaveChangesAsync();
    }
    private static async Task<PageContentEditorDto> Editor(CmsController controller, string path) =>
        Assert.IsType<PageContentEditorDto>(Assert.IsType<OkObjectResult>((await controller.GetPageContentEditor(path)).Result).Value);
    private static async Task<PageContentEditorDto> Save(CmsController controller, string path, string token, PageContentDocumentDto content) =>
        Assert.IsType<PageContentEditorDto>(Assert.IsType<OkObjectResult>((await controller.SavePageContent(new(path, token, content))).Result).Value);

    [Fact]
    public async Task Catalog_contains_existing_active_submenus_and_blog_only()
    {
        await using var services = Services(); var db = services.GetRequiredService<AppDbContext>(); await SeedTopics(db);
        var result = await new CmsController(db, services).GetPageContentOptions();
        var options = Assert.IsAssignableFrom<IReadOnlyList<PageContentOptionDto>>(Assert.IsType<OkObjectResult>(result.Result).Value);
        Assert.Equal(3, options.Count); Assert.Contains(options, x => x.Path == "/blog");
        Assert.Contains(options, x => x.Path == "/solutions/education" && x.GroupTitle == "Industry");
        Assert.DoesNotContain(options, x => x.Path == "/solutions/hidden");
    }

    [Fact]
    public async Task Text_only_save_publishes_and_round_trips_without_affecting_other_pages()
    {
        await using var services = Services(); var db = services.GetRequiredService<AppDbContext>(); await SeedTopics(db);
        var controller = new CmsController(db, services);
        Assert.Null((await Editor(controller, "/solutions/education")).Content);
        var first = await Save(controller, "/solutions/education", "new", Document());
        Assert.NotEqual("new", first.RevisionToken);
        var read = Assert.IsType<PageContentDocumentDto>(Assert.IsType<OkObjectResult>((await controller.GetPublishedPageContent("/solutions/education")).Result).Value);
        Assert.Equal(Document().Sections[0].Text, read.Sections[0].Text); Assert.Empty(read.Sections[0].Images);
        Assert.Null((await Editor(controller, "/solutions/healthcare")).Content);
        Assert.Null(Assert.IsType<OkObjectResult>((await controller.GetPublishedPageContent("/blog")).Result).Value);
        var second = await Save(controller, "/solutions/education", first.RevisionToken, Document("Updated education"));
        Assert.NotEqual(first.RevisionToken, second.RevisionToken);
        Assert.Equal("Updated education", (await Editor(controller, "/solutions/education")).Content!.Title);
        var page = await db.CmsPages.Include(x => x.Revisions).SingleAsync();
        Assert.Single(page.Revisions, x => x.Status == "published"); Assert.Single(page.Revisions, x => x.Status == "draft");
        Assert.Equal("Education", (await db.SiteMenuTopics.SingleAsync(x => x.Slug == "education")).Title);
    }

    [Fact]
    public async Task Save_preserves_public_surrounding_regions_without_publishing_unrelated_draft_edits()
    {
        await using var services = Services(); var db = services.GetRequiredService<AppDbContext>();
        var page = new CmsPage { RouteKey = "blog", Path = "/blog", Title = "Blog", IsProtected = true };
        var published = new CmsPageRevision { Version = 1, Status = "published" };
        published.Blocks.Add(new CmsBlock { Region = "after-main", BlockType = "richText", ContentJson = "{\"body\":\"Live footer\"}" });
        published.Blocks.Add(new CmsBlock { Region = "main", BlockType = "hero", ContentJson = "{}" });
        var draft = new CmsPageRevision { Version = 2, Status = "draft" };
        draft.Blocks.Add(new CmsBlock { Region = "after-main", BlockType = "richText", ContentJson = "{\"body\":\"Unpublished footer\"}" });
        page.Revisions.Add(published); page.Revisions.Add(draft);
        page.NavigationItems.Add(new CmsNavigationItem { Label = "Blog link", GroupKey = "more", Location = "footer" });
        db.CmsPages.Add(page); await db.SaveChangesAsync();
        var controller = new CmsController(db, services); var before = await Editor(controller, "/blog");
        await Save(controller, "/blog", before.RevisionToken, Document("New blog"));
        db.ChangeTracker.Clear(); page = await db.CmsPages.Include(x => x.Revisions).ThenInclude(x => x.Blocks).Include(x => x.NavigationItems).SingleAsync();
        Assert.Equal("Blog link", page.NavigationItems.Single().Label);
        var live = page.Revisions.Single(x => x.Status == "published"); var editable = page.Revisions.Single(x => x.Status == "draft");
        Assert.Contains("Live footer", live.Blocks.Single(x => x.Region == "after-main").ContentJson);
        Assert.Contains("Unpublished footer", editable.Blocks.Single(x => x.Region == "after-main").ContentJson);
        Assert.Equal("pageContent", live.Blocks.Single(x => x.Region == "main").BlockType);
        Assert.Equal(live.Blocks.Single(x => x.Region == "main").ContentJson, editable.Blocks.Single(x => x.Region == "main").ContentJson);
    }

    [Fact]
    public async Task Stale_save_is_rejected_and_the_published_page_stays_intact()
    {
        await using var services = Services(); var db = services.GetRequiredService<AppDbContext>(); var controller = new CmsController(db, services);
        var editorA = await Editor(controller, "/blog"); var editorB = await Editor(controller, "/blog");
        await Save(controller, "/blog", editorA.RevisionToken, Document("First editor"));
        Assert.IsType<ConflictObjectResult>((await controller.SavePageContent(new("/blog", editorB.RevisionToken, Document("Stale editor")))).Result);
        Assert.Equal("First editor", (await Editor(controller, "/blog")).Content!.Title);
    }

    [Fact]
    public async Task Multiple_images_and_sections_keep_their_order_and_removal_does_not_delete_media()
    {
        await using var services = Services(); var db = services.GetRequiredService<AppDbContext>(); var controller = new CmsController(db, services);
        db.CmsMediaAssets.AddRange(new CmsMediaAsset { FileName = "one.png", ContentType = "image/png", AltText = "One", Data = [1] }, new CmsMediaAsset { FileName = "two.png", ContentType = "image/png", AltText = "Two", Data = [2] });
        await db.SaveChangesAsync(); var ids = await db.CmsMediaAssets.Select(x => x.CmsMediaAssetId).ToArrayAsync();
        var document = new PageContentDocumentDto("Blog", [new("Second", "Text two", [new(ids[1], "Two"), new(ids[0], "One")], new DateOnly(2026, 9, 20)), new("First", "Text one", [], new DateOnly(2026, 9, 19))]);
        var saved = await Save(controller, "/blog", "new", document);
        Assert.Equal(ids.Reverse(), saved.Content!.Sections[0].Images.Select(x => x.MediaId));
        Assert.Equal("Second", saved.Content.Sections[0].Heading);
        await Save(controller, "/blog", saved.RevisionToken, Document());
        Assert.Equal(2, await db.CmsMediaAssets.CountAsync());
    }

    [Fact]
    public async Task Invalid_content_and_image_references_do_not_publish_partial_changes()
    {
        await using var services = Services(); var db = services.GetRequiredService<AppDbContext>(); var controller = new CmsController(db, services);
        var saved = await Save(controller, "/blog", "new", Document("Original"));
        var invalid = new PageContentDocumentDto("Blog", [new(null, "Text", [new(999, "Missing")], new DateOnly(2026, 9, 20))]);
        Assert.IsType<BadRequestObjectResult>((await controller.SavePageContent(new("/blog", saved.RevisionToken, invalid))).Result);
        Assert.IsType<BadRequestObjectResult>((await controller.SavePageContent(new("/blog", saved.RevisionToken, new("", [])))).Result);
        Assert.Equal("Original", (await Editor(controller, "/blog")).Content!.Title);
        Assert.Equal(saved.RevisionToken, (await Editor(controller, "/blog")).RevisionToken);
    }

    [Theory]
    [InlineData("/admin")]
    [InlineData("/solutions")]
    [InlineData("/solutions/unknown")]
    [InlineData("/pages/custom")]
    public async Task Save_cannot_target_unrelated_routes(string path)
    {
        await using var services = Services(); var db = services.GetRequiredService<AppDbContext>();
        Assert.IsType<BadRequestObjectResult>((await new CmsController(db, services).SavePageContent(new(path, "new", Document()))).Result);
        Assert.Empty(await db.CmsPages.ToListAsync());
    }

    [Fact]
    public async Task Image_upload_validates_format_and_size_while_alt_text_is_optional()
    {
        await using var services = Services(); var controller = new CmsController(services.GetRequiredService<AppDbContext>(), services);
        Assert.IsType<BadRequestObjectResult>((await controller.UploadMedia(new("bad.png", "image/png", "bm90IGFuIGltYWdl", "Bad"))).Result);
        Assert.IsType<BadRequestObjectResult>((await controller.UploadMedia(new("bad.svg", "image/svg+xml", "AA==", "Bad"))).Result);
        Assert.IsType<BadRequestObjectResult>((await controller.UploadMedia(new("large.png", "image/png", Convert.ToBase64String(new byte[5 * 1024 * 1024 + 1]), "Too large"))).Result);
        var png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";
        Assert.IsType<OkObjectResult>((await controller.UploadMedia(new("one.png", "image/png", png, ""))).Result);
        Assert.IsType<OkObjectResult>((await controller.UploadMedia(new("two.png", "image/png", png, null))).Result);
        Assert.IsType<OkObjectResult>((await controller.UploadMedia(new("one.png", "image/png", png, "One pixel"))).Result);
    }

    [Fact]
    public async Task Page_content_accepts_images_without_alternative_text()
    {
        await using var services = Services(); var db = services.GetRequiredService<AppDbContext>(); await SeedTopics(db);
        db.CmsMediaAssets.Add(new CmsMediaAsset { FileName = "one.png", ContentType = "image/png", AltText = "", Data = [1] });
        await db.SaveChangesAsync(); var mediaId = await db.CmsMediaAssets.Select(x => x.CmsMediaAssetId).SingleAsync();
        var document = new PageContentDocumentDto("Education", [new("Overview", "Text", [new(mediaId, "")])]);
        var saved = await Save(new CmsController(db, services), "/solutions/education", "new", document);
        Assert.Equal(string.Empty, saved.Content!.Sections[0].Images[0].AltText);
    }

    [Fact]
    public async Task Blog_requires_and_round_trips_publish_dates_while_other_pages_do_not_store_them()
    {
        await using var services = Services(); var db = services.GetRequiredService<AppDbContext>(); await SeedTopics(db);
        var controller = new CmsController(db, services);
        var missingDate = new PageContentDocumentDto("Blog", [new("News", "Blog text", [])]);
        Assert.IsType<BadRequestObjectResult>((await controller.SavePageContent(new("/blog", "new", missingDate))).Result);
        var blog = await Save(controller, "/blog", "new", Document("Blog"));
        Assert.Equal(new DateOnly(2026, 9, 20), blog.Content!.Sections[0].PublishedOn);
        var solution = await Save(controller, "/solutions/education", "new", Document());
        Assert.Null(solution.Content!.Sections[0].PublishedOn);
    }

    [Fact]
    public async Task Deleting_final_content_restores_prior_main_blocks_and_rejects_stale_requests()
    {
        await using var services = Services(); var db = services.GetRequiredService<AppDbContext>();
        var page = new CmsPage { RouteKey = "blog", Path = "/blog", Title = "Blog", IsProtected = true, IsPublished = true, Audience = "public" };
        var published = new CmsPageRevision { Version = 1, Status = "published", PublishedAtUtc = DateTime.UtcNow.AddDays(-2) };
        published.Blocks.Add(new CmsBlock { Region = "main", BlockType = "hero", ContentJson = "{\"title\":\"Original live page\"}" });
        var draft = new CmsPageRevision { Version = 2, Status = "draft" };
        draft.Blocks.Add(new CmsBlock { Region = "main", BlockType = "hero", ContentJson = "{\"title\":\"Original draft page\"}" });
        page.Revisions.Add(published); page.Revisions.Add(draft); db.CmsPages.Add(page); await db.SaveChangesAsync();
        var controller = new CmsController(db, services); var before = await Editor(controller, "/blog");
        var saved = await Save(controller, "/blog", before.RevisionToken, Document("Replacement"));
        Assert.IsType<ConflictObjectResult>((await controller.DeletePageContent("/blog", before.RevisionToken)).Result);
        var deleted = Assert.IsType<PageContentEditorDto>(Assert.IsType<OkObjectResult>((await controller.DeletePageContent("/blog", saved.RevisionToken)).Result).Value);
        Assert.Null(deleted.Content);
        Assert.Null(Assert.IsType<OkObjectResult>((await controller.GetPublishedPageContent("/blog")).Result).Value);
        db.ChangeTracker.Clear(); page = await db.CmsPages.Include(x => x.Revisions).ThenInclude(x => x.Blocks).SingleAsync();
        Assert.Contains("Original live page", page.Revisions.Single(x => x.Status == "published").Blocks.Single(x => x.Region == "main").ContentJson);
        Assert.Contains("Original draft page", page.Revisions.Single(x => x.Status == "draft").Blocks.Single(x => x.Region == "main").ContentJson);
    }

    [Fact]
    public void Editor_endpoints_require_the_admin_role_while_public_read_is_anonymous()
    {
        foreach (var method in new[] { nameof(CmsController.GetPageContentOptions), nameof(CmsController.GetPageContentEditor), nameof(CmsController.SavePageContent), nameof(CmsController.DeletePageContent), nameof(CmsController.UploadMedia) })
            Assert.Contains(typeof(CmsController).GetMethod(method)!.GetCustomAttributes<AuthorizeAttribute>(), attribute => attribute.Roles == "Admin");
        Assert.NotNull(typeof(CmsController).GetMethod(nameof(CmsController.GetPublishedPageContent))!.GetCustomAttribute<AllowAnonymousAttribute>());
    }
}
