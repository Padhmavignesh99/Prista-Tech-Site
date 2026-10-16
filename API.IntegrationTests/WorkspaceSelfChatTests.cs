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
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public class WorkspaceSelfChatTests
{
    [Fact]
    public async Task Self_chat_is_created_once_with_only_the_current_user()
    {
        await using var db = CreateContext();
        db.TenantUsers.AddRange(User(1, "Current User", "current@example.com"), User(2, "Other User", "other@example.com"));
        await db.SaveChangesAsync();
        var controller = Controller(db, 1);

        Assert.IsType<OkObjectResult>((await controller.CreateSelfChat(default)).Result);
        Assert.IsType<OkObjectResult>((await controller.CreateSelfChat(default)).Result);

        var group = Assert.Single(db.OrganizationGroups.Where(item => item.Privacy == "self"));
        Assert.Equal("Message yourself", group.Name);
        Assert.Equal(1, group.CreatedByUserId);
        Assert.Equal(1, group.OwnerUserId);
        var member = Assert.Single(db.OrganizationGroupMembers.Where(item => item.OrganizationGroupId == group.OrganizationGroupId));
        Assert.Equal(1, member.TenantUserId);
        Assert.True(member.IsAdmin);
        Assert.Equal("owner", member.Role);
        Assert.IsType<BadRequestObjectResult>((await controller.CreateInvite(group.OrganizationGroupId, new CreateWorkspaceChatInviteRequest(), default)).Result);
    }

    [Fact]
    public async Task Self_chat_accepts_messages_from_its_owner_and_rejects_other_users()
    {
        await using var db = CreateContext();
        db.TenantUsers.AddRange(User(1, "Current User", "current@example.com"), User(2, "Other User", "other@example.com"));
        await db.SaveChangesAsync();
        var owner = Controller(db, 1);
        Assert.IsType<OkObjectResult>((await owner.CreateSelfChat(default)).Result);
        var groupId = await db.OrganizationGroups.Where(item => item.Privacy == "self").Select(item => item.OrganizationGroupId).SingleAsync();

        db.WorkspaceChatMessages.Add(new WorkspaceChatMessage
        {
            TenantId = 1,
            OrganizationGroupId = groupId,
            SenderUserId = 1,
            Body = "Remember this",
            MessageType = "text",
            SentAtUtc = DateTime.UtcNow,
            DeliveredAtUtc = DateTime.UtcNow
        });
        await db.SaveChangesAsync();
        Assert.IsType<OkObjectResult>((await owner.Get(groupId, null, null, cancellationToken: default)).Result);

        var outsider = Controller(db, 2);
        Assert.IsType<ForbidResult>((await outsider.Get(groupId, null, null, cancellationToken: default)).Result);
        Assert.IsType<ForbidResult>((await outsider.Send(new SendWorkspaceChatMessageRequest(groupId, "Not allowed"), default)).Result);
    }

    [Fact]
    public async Task Existing_direct_chat_endpoint_still_rejects_the_current_user()
    {
        await using var db = CreateContext();
        db.TenantUsers.Add(User(1, "Current User", "current@example.com"));
        await db.SaveChangesAsync();

        Assert.IsType<BadRequestObjectResult>((await Controller(db, 1).CreateDirectChat(new CreateWorkspaceDirectChatRequest(1), default)).Result);
    }

    private static AppDbContext CreateContext() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase($"self-chat-{Guid.NewGuid()}").Options);

    private static TenantUser User(long id, string name, string email) => new()
    {
        UserId = id,
        TenantId = (int)id,
        FirstName = name.Split(' ')[0],
        LastName = name.Contains(' ') ? name[(name.IndexOf(' ') + 1)..] : null,
        DisplayName = name,
        UserName = email,
        IsActive = true,
        CreatedOn = DateTime.UtcNow
    };

    private static WorkspaceChatController Controller(AppDbContext db, long userId)
    {
        var proxy = new Mock<IClientProxy>();
        proxy.Setup(value => value.SendCoreAsync(It.IsAny<string>(), It.IsAny<object?[]>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        var clients = new Mock<IHubClients>();
        clients.Setup(value => value.User(It.IsAny<string>())).Returns(proxy.Object);
        clients.Setup(value => value.Group(It.IsAny<string>())).Returns(proxy.Object);
        var hub = new Mock<IHubContext<WorkspaceChatHub>>();
        hub.SetupGet(value => value.Clients).Returns(clients.Object);
        var provider = new Mock<IDataProtectionProvider>();
        provider.Setup(value => value.CreateProtector(It.IsAny<string>())).Returns(Mock.Of<IDataProtector>());
        var controller = new WorkspaceChatController(db, hub.Object, Mock.Of<IWebHostEnvironment>(), Mock.Of<IWorkspaceMeetingGateway>(), Mock.Of<IWorkspaceTranslationGateway>(), Mock.Of<IWorkspaceImageGenerationGateway>(), Mock.Of<IWorkspacePushGateway>(), provider.Object, new ConfigurationBuilder().Build(), NullLogger<WorkspaceChatController>.Instance);
        var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, userId.ToString())], "test");
        controller.ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(identity) } };
        return controller;
    }
}
