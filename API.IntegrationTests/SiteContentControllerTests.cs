using API.Controllers;
using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed class SiteContentControllerTests
{
    private static AppDbContext CreateContext() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase($"site-content-{Guid.NewGuid():N}").Options);

    [Fact]
    public async Task Public_navigation_excludes_inactive_groups_and_topics()
    {
        await using var db = CreateContext();
        var section = Section();
        var activeGroup = new SiteMenuGroup { Section = section, SectionKey = section.SectionKey, Title = "Industry", IsActive = true, ShowTitle = true };
        activeGroup.Topics.Add(new SiteMenuTopic { Group = activeGroup, Slug = "education", Title = "Education", IsActive = true });
        activeGroup.Topics.Add(new SiteMenuTopic { Group = activeGroup, Slug = "hidden", Title = "Hidden", IsActive = false });
        section.Groups.Add(activeGroup);
        section.Groups.Add(new SiteMenuGroup { Section = section, SectionKey = section.SectionKey, Title = "Hidden group", IsActive = false });
        db.SiteMenuSections.Add(section);
        await db.SaveChangesAsync();

        var response = await new SiteContentController(db).GetNavigation();
        var value = Assert.IsType<OkObjectResult>(response.Result).Value;
        var sections = Assert.IsAssignableFrom<IReadOnlyList<SiteMenuSectionDto>>(value);
        var returned = Assert.Single(sections);
        Assert.Single(returned.Groups);
        Assert.Equal("Education", Assert.Single(returned.Groups[0].Topics).Title);
    }

    [Fact]
    public async Task Public_page_returns_only_published_tracks_and_rejects_unknown_topics()
    {
        await using var db = CreateContext();
        var section = Section();
        var group = new SiteMenuGroup { Section = section, SectionKey = section.SectionKey, Title = "Industry", IsActive = true, ShowTitle = true };
        var topic = new SiteMenuTopic { Group = group, Slug = "education", Title = "Education", IsActive = true };
        group.Topics.Add(topic); section.Groups.Add(group); db.SiteMenuSections.Add(section);
        db.SiteContentEntries.AddRange(Entry(section, topic, "hardware", true), Entry(section, topic, "software", false));
        await db.SaveChangesAsync();

        var controller = new SiteContentController(db);
        var response = await controller.GetPage("solutions", "education");
        var page = Assert.IsType<SiteContentPageDto>(Assert.IsType<OkObjectResult>(response.Result).Value);
        Assert.Equal("hardware", Assert.Single(page.Entries).Track);
        Assert.IsType<NotFoundObjectResult>((await controller.GetPage("solutions", "missing")).Result);
    }

    [Fact]
    public async Task Admin_cannot_delete_a_group_that_still_contains_topics()
    {
        await using var db = CreateContext();
        var section = Section();
        var group = new SiteMenuGroup { Section = section, SectionKey = section.SectionKey, Title = "Industry", IsActive = true, ShowTitle = true };
        group.Topics.Add(new SiteMenuTopic { Group = group, Slug = "education", Title = "Education", IsActive = true });
        section.Groups.Add(group); db.SiteMenuSections.Add(section); await db.SaveChangesAsync();
        Assert.IsType<ConflictObjectResult>(await new SiteContentController(db).DeleteGroup(group.SiteMenuGroupId));
    }

    [Fact]
    public void Public_reads_are_anonymous_and_mutations_require_admin_role()
    {
        Assert.NotNull(typeof(SiteContentController).GetMethod(nameof(SiteContentController.GetNavigation))!.GetCustomAttributes(typeof(AllowAnonymousAttribute), true).SingleOrDefault());
        var authorize = Assert.Single(typeof(SiteContentController).GetMethod(nameof(SiteContentController.UpdateSection))!.GetCustomAttributes(typeof(AuthorizeAttribute), true).Cast<AuthorizeAttribute>());
        Assert.Equal("Admin", authorize.Roles);
    }

    [Fact]
    public async Task Starter_navigation_and_both_tracks_seed_idempotently()
    {
        var databaseRoot = new InMemoryDatabaseRoot();
        var databaseName = $"site-content-seed-{Guid.NewGuid():N}";
        var services = new ServiceCollection()
            .AddDbContext<AppDbContext>(options => options.UseInMemoryDatabase(databaseName, databaseRoot))
            .BuildServiceProvider();
        await DataSeeder.SeedSiteContentAsync(services);
        await DataSeeder.SeedSiteContentAsync(services);
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal(3, await db.SiteMenuSections.CountAsync());
        Assert.Equal(12, await db.SiteMenuGroups.CountAsync());
        Assert.Equal(41, await db.SiteMenuTopics.CountAsync());
        Assert.Equal(88, await db.SiteContentEntries.CountAsync());
        Assert.All(await db.SiteMenuTopics.ToListAsync(), topic => Assert.Equal(2, db.SiteContentEntries.Count(entry => entry.SiteMenuTopicId == topic.SiteMenuTopicId)));
    }

    private static SiteMenuSection Section() => new() { SectionKey = "solutions", DisplayName = "Solutions", SpotlightEyebrow = "Featured", SpotlightTitle = "Campus", SpotlightSummary = "Summary", SpotlightCtaLabel = "View All", IsActive = true };
    private static SiteContentEntry Entry(SiteMenuSection section, SiteMenuTopic topic, string track, bool published) => new() { Section = section, SectionKey = section.SectionKey, Topic = topic, SiteMenuTopicId = topic.SiteMenuTopicId, Track = track, Eyebrow = track, HeroTitle = track, Summary = track, IsPublished = published };
}
