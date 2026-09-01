using API.Data;
using API.Models;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace API.IntegrationTests;

public sealed class SiteContentModelTests
{
    private static AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=(localdb)\\MSSQLLocalDB;Database=PristaSiteContentModelTests;Trusted_Connection=True")
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public void A_topic_track_has_one_unique_content_entry()
    {
        using var db = CreateContext();
        var entity = db.Model.FindEntityType(typeof(SiteContentEntry))!;
        var index = Assert.Single(entity.GetIndexes(), x => x.Properties.Select(p => p.Name).SequenceEqual([
            nameof(SiteContentEntry.SectionKey), nameof(SiteContentEntry.SiteMenuTopicId), nameof(SiteContentEntry.Track)]));
        Assert.True(index.IsUnique);
        var landingIndex = Assert.Single(entity.GetIndexes(), x => x.Properties.Select(p => p.Name).SequenceEqual([
            nameof(SiteContentEntry.SectionKey), nameof(SiteContentEntry.Track)]));
        Assert.True(landingIndex.IsUnique);
        Assert.Equal("[SiteMenuTopicId] IS NULL", landingIndex.GetFilter());
    }

    [Fact]
    public void Topic_content_cascades_but_groups_with_topics_are_restricted()
    {
        using var db = CreateContext();
        var topicForeignKey = db.Model.FindEntityType(typeof(SiteContentEntry))!.GetForeignKeys()
            .Single(x => x.PrincipalEntityType.ClrType == typeof(SiteMenuTopic));
        var groupForeignKey = db.Model.FindEntityType(typeof(SiteMenuTopic))!.GetForeignKeys()
            .Single(x => x.PrincipalEntityType.ClrType == typeof(SiteMenuGroup));
        Assert.Equal(DeleteBehavior.Cascade, topicForeignKey.DeleteBehavior);
        Assert.Equal(DeleteBehavior.Restrict, groupForeignKey.DeleteBehavior);
    }

    [Fact]
    public void Structured_content_lists_are_persisted_as_converted_values()
    {
        using var db = CreateContext();
        var entity = db.Model.FindEntityType(typeof(SiteContentEntry))!;
        Assert.NotNull(entity.FindProperty(nameof(SiteContentEntry.Highlights))!.GetValueConverter());
        Assert.NotNull(entity.FindProperty(nameof(SiteContentEntry.UseCases))!.GetValueConverter());
        Assert.NotNull(entity.FindProperty(nameof(SiteContentEntry.Resources))!.GetValueConverter());
    }
}
