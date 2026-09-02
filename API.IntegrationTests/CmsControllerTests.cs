using API.Controllers;
using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using System.Text.Json;
using Xunit;

namespace API.IntegrationTests;

public sealed class CmsControllerTests
{
    private static ServiceProvider Services()
    {
        var root = new InMemoryDatabaseRoot();
        var name = $"cms-{Guid.NewGuid():N}";
        return new ServiceCollection().AddDbContext<AppDbContext>(x => x.UseInMemoryDatabase(name, root)).BuildServiceProvider();
    }

    [Fact]
    public async Task Cms_seed_creates_44_builder_pages_and_is_idempotent()
    {
        await using var services = Services();
        await DataSeeder.SeedCmsContentAsync(services); await DataSeeder.SeedCmsContentAsync(services);
        await using var scope = services.CreateAsyncScope(); var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var builderPages = await db.CmsPages.Include(x => x.Revisions).ThenInclude(x => x.Blocks).Where(x => x.RenderMode == "builder").ToListAsync();
        Assert.True(builderPages.Count == 44, $"Expected 44 builder pages, found {builderPages.Count}; total CMS pages: {await db.CmsPages.CountAsync()}; sections: {await db.SiteMenuSections.CountAsync()}; topics: {await db.SiteMenuTopics.CountAsync()}.");
        Assert.All(builderPages, page => { Assert.Single(page.Revisions, x => x.Status == "published"); Assert.Single(page.Revisions, x => x.Status == "draft"); Assert.NotEmpty(page.Revisions.Single(x => x.Status == "published").Blocks); });
        Assert.DoesNotContain(await db.CmsPages.ToListAsync(), x => x.Path == "/admin/site-content");
    }

    [Fact]
    public async Task Protected_pages_cannot_be_deleted_but_custom_pages_are_soft_deleted_and_restored()
    {
        await using var services = Services(); await using var scope = services.CreateAsyncScope(); var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var system = new CmsPage { RouteKey = "home", Path = "/", Title = "Home", IsProtected = true };
        var custom = new CmsPage { RouteKey = "custom:test", Path = "/pages/test", Title = "Test" };
        db.CmsPages.AddRange(system, custom); await db.SaveChangesAsync(); var controller = new CmsController(db, services);
        Assert.IsType<ConflictObjectResult>(await controller.DeletePage(system.CmsPageId));
        Assert.IsType<NoContentResult>(await controller.DeletePage(custom.CmsPageId)); Assert.NotNull(custom.DeletedAtUtc);
        Assert.IsType<NoContentResult>(await controller.RestorePage(custom.CmsPageId)); Assert.Null(custom.DeletedAtUtc);
    }

    [Fact]
    public async Task Publishing_promotes_draft_and_clones_a_new_editable_draft()
    {
        await using var services = Services(); await using var scope = services.CreateAsyncScope(); var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var page = new CmsPage { RouteKey = "custom:test", Path = "/pages/test", Title = "Test", RenderMode = "builder" };
        var published = new CmsPageRevision { Status = "published", Version = 1 };
        var draft = new CmsPageRevision { Status = "draft", Version = 2 };
        draft.Blocks.Add(new CmsBlock { BlockType = "hero", Region = "main", SortOrder = 1, ContentJson = JsonSerializer.Serialize(new { title = "New title" }) });
        page.Revisions.Add(published); page.Revisions.Add(draft); db.CmsPages.Add(page); await db.SaveChangesAsync();
        var result = await new CmsController(db, services).Publish(page.CmsPageId);
        Assert.IsType<OkObjectResult>(result.Result); Assert.True(page.IsPublished);
        Assert.Equal("archived", published.Status); Assert.Equal("published", draft.Status);
        var next = Assert.Single(page.Revisions, x => x.Status == "draft"); Assert.Single(next.Blocks); Assert.Equal(3, next.Version);
    }

    [Fact]
    public async Task Unsafe_block_content_is_rejected()
    {
        await using var services = Services(); await using var scope = services.CreateAsyncScope(); var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var page = new CmsPage { RouteKey = "custom:test", Path = "/pages/test", Title = "Test" }; page.Revisions.Add(new CmsPageRevision { Status = "draft" }); db.CmsPages.Add(page); await db.SaveChangesAsync();
        using var json = JsonDocument.Parse("{\"body\":\"<script>alert(1)</script>\"}");
        var result = await new CmsController(db, services).UpsertBlock(page.CmsPageId, new UpsertCmsBlockRequest(null, "richText", "main", 1, json.RootElement.Clone()));
        Assert.IsType<BadRequestObjectResult>(result.Result);
    }
}
