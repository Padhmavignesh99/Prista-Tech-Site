using System.Security.Claims;
using API.Controllers;
using API.Data;
using API.DTOs;
using API.Hubs;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Migrations.Operations;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public class WorkspaceChatReactionDetailsTests
{
    private static async Task Seed(AppDbContext db)
    {
        db.TenantUsers.AddRange(User(1, 1, "Alice", "alice@example.com"), User(2, 1, "Bob", "bob@example.com"), User(3, 1, "Outsider", "outside@example.com"));
        var group = new OrganizationGroup { OrganizationGroupId = 7, TenantId = 1, Name = "Chat", CreatedByUserId = 1, IsActive = true, CreatedOn = DateTime.UtcNow.AddDays(-1) };
        group.Members.Add(new OrganizationGroupMember { TenantUserId = 2, AddedByUserId = 1, IsActive = true, AddedOn = DateTime.UtcNow.AddDays(-1) });
        db.OrganizationGroups.Add(group);
        var message = new WorkspaceChatMessage { WorkspaceChatMessageId = 42, TenantId = 1, OrganizationGroupId = 7, SenderUserId = 1, Body = "Hello", SentAtUtc = DateTime.UtcNow.AddMinutes(-1), DeliveredAtUtc = DateTime.UtcNow };
        message.Reactions.Add(new WorkspaceChatReaction { UserId = 1, Emoji = "👍", CreatedAtUtc = DateTime.UtcNow });
        message.Reactions.Add(new WorkspaceChatReaction { UserId = 2, Emoji = "👍", CreatedAtUtc = DateTime.UtcNow });
        message.Reactions.Add(new WorkspaceChatReaction { UserId = 1, Emoji = "❤️", CreatedAtUtc = DateTime.UtcNow });
        db.WorkspaceChatMessages.Add(message);
        await db.SaveChangesAsync();
    }

    [Fact]
    public async Task Participants_include_each_person_and_each_emoji_and_require_access()
    {
        await using var db = CreateContext(); await Seed(db);
        var result = Assert.IsType<OkObjectResult>((await Controller(db, 2).GetReactionParticipants(42, default)).Result);
        var participants = Assert.IsAssignableFrom<IEnumerable<WorkspaceChatReactionParticipantDto>>(result.Value).ToArray();
        Assert.Equal(3, participants.Length);
        Assert.Equal(2, participants.Count(x => x.Emoji == "👍"));
        Assert.Contains(participants, x => x.UserId == 1 && x.Name == "Alice" && x.Emoji == "❤️");
        Assert.IsType<ForbidResult>((await Controller(db, 3).GetReactionParticipants(42, default)).Result);
        Assert.IsType<UnauthorizedResult>((await Controller(db, 999).GetReactionParticipants(42, default)).Result);
    }

    [Theory]
    [InlineData("history")]
    [InlineData("cleared")]
    [InlineData("deleted")]
    [InlineData("blocked")]
    [InlineData("expired")]
    [InlineData("tombstoned")]
    [InlineData("undelivered")]
    [InlineData("retention")]
    public async Task Participants_are_not_exposed_for_invisible_messages(string reason)
    {
        await using var db = CreateContext(); await Seed(db);
        var message = await db.WorkspaceChatMessages.SingleAsync();
        if (reason == "history") (await db.OrganizationGroupMembers.SingleAsync()).ChatHistoryVisibleFromUtc = DateTime.UtcNow;
        if (reason == "cleared") db.WorkspaceChatPreferences.Add(new WorkspaceChatPreference { TenantId = 1, OrganizationGroupId = 7, UserId = 2, ClearBeforeUtc = DateTime.UtcNow });
        if (reason == "deleted") db.WorkspaceChatMessageDeletions.Add(new WorkspaceChatMessageDeletion { WorkspaceChatMessageId = 42, UserId = 2 });
        if (reason == "blocked") db.WorkspaceChatBlocks.Add(new WorkspaceChatBlock { UserId = 2, BlockedUserId = 1 });
        if (reason == "expired") message.ExpiresAtUtc = DateTime.UtcNow.AddMinutes(-1);
        if (reason == "tombstoned") message.IsTombstoned = true;
        if (reason == "undelivered") message.DeliveredAtUtc = null;
        if (reason == "retention") { message.SentAtUtc = DateTime.UtcNow.AddHours(-2); db.WorkspaceChatPreferences.Add(new WorkspaceChatPreference { TenantId = 1, OrganizationGroupId = 7, UserId = 2, DisappearingMessagesHours = 1 }); }
        await db.SaveChangesAsync();
        Assert.IsType<NotFoundResult>((await Controller(db, 2).GetReactionParticipants(42, default)).Result);
    }

    [Fact]
    public async Task Removal_preserves_other_people_and_emojis_and_is_safe_to_retry()
    {
        await using var db = CreateContext(); await Seed(db);
        var controller = Controller(db, 1);
        var removal = Assert.IsType<WorkspaceChatMessageDto>(Assert.IsType<OkObjectResult>((await controller.ToggleReaction(42, new("👍", RemoveOnly: true), default)).Result).Value);
        var remainingThumbs = Assert.Single(removal.Reactions, reaction => reaction.Emoji == "👍");
        Assert.Equal(1, remainingThumbs.Count);
        Assert.False(remainingThumbs.Mine);
        await controller.ToggleReaction(42, new("👍", RemoveOnly: true), default);
        Assert.Equal(2, await db.WorkspaceChatReactions.CountAsync());
        Assert.True(await db.WorkspaceChatReactions.AnyAsync(x => x.UserId == 2 && x.Emoji == "👍"));
        Assert.True(await db.WorkspaceChatReactions.AnyAsync(x => x.UserId == 1 && x.Emoji == "❤️"));
        await controller.ToggleReaction(42, new("👍"), default);
        Assert.Equal(3, await db.WorkspaceChatReactions.CountAsync());
    }

    private static AppDbContext CreateContext() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase($"global-friends-{Guid.NewGuid()}").Options);

    private static TenantUser User(long id, int tenantId, string name, string email) => new()
    {
        UserId = id, TenantId = tenantId, FirstName = name.Split(' ')[0], LastName = name.Contains(' ') ? name[(name.IndexOf(' ') + 1)..] : null,
        DisplayName = name, UserName = email, IsActive = true, CreatedOn = DateTime.UtcNow
    };

    private static WorkspaceChatController Controller(AppDbContext db, long userId)
    {
        var proxy = new Mock<IClientProxy>();
        proxy.Setup(value => value.SendCoreAsync(It.IsAny<string>(), It.IsAny<object?[]>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        var clients = new Mock<IHubClients>();
        clients.Setup(value => value.User(It.IsAny<string>())).Returns(proxy.Object);
        clients.Setup(value => value.Group(It.IsAny<string>())).Returns(proxy.Object);
        var hub = new Mock<IHubContext<WorkspaceChatHub>>(); hub.SetupGet(value => value.Clients).Returns(clients.Object);
        var provider = new Mock<IDataProtectionProvider>(); provider.Setup(value => value.CreateProtector(It.IsAny<string>())).Returns(Mock.Of<IDataProtector>());
        var controller = new WorkspaceChatController(db, hub.Object, Mock.Of<IWebHostEnvironment>(), Mock.Of<IWorkspaceMeetingGateway>(), Mock.Of<IWorkspaceTranslationGateway>(), Mock.Of<IWorkspaceImageGenerationGateway>(), Mock.Of<IWorkspacePushGateway>(), provider.Object, new ConfigurationBuilder().Build(), NullLogger<WorkspaceChatController>.Instance);
        var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, userId.ToString())], "test");
        controller.ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(identity) } };
        return controller;
    }

}
