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

public sealed class GroupInviteAcceptanceTests
{
    [Fact]
    public async Task Accepting_invite_creates_one_silent_join_notice_and_only_shares_history_from_join_time()
    {
        await using var db = CreateContext();
        var owner = User(1, 1, "Babuj", "owner@example.com");
        var joiningUser = User(2, 1, "PristaTech", "user@pristatech.com");
        var employee = new Employee
        {
            EmpId = 20,
            EmpCode = "PT-20",
            FirstName = "PristaTech",
            PrimaryEmail = joiningUser.UserName,
            Gender = "Unknown",
            Dob = new DateTime(2000, 1, 1),
            DesignationId = 1,
            DepartmentId = 1,
            LocationId = 1,
            AddressLine1 = "NA",
            IsActive = true,
            CreatedOn = DateTime.UtcNow
        };
        joiningUser.EmployeeId = employee.EmpId;
        var group = new OrganizationGroup
        {
            OrganizationGroupId = 100,
            TenantId = 1,
            Name = "PristaTech Developer Team",
            Privacy = "closed",
            CreatedByUserId = owner.UserId,
            OwnerUserId = owner.UserId,
            IsActive = true,
            RequireEndToEndEncryption = true,
            CreatedOn = DateTime.UtcNow.AddDays(-1)
        };
        var invite = new UserInvite
        {
            UserInviteId = 50,
            UserId = owner.UserId,
            Email = joiningUser.UserName,
            InviteCode = $"GRP-{group.OrganizationGroupId}-test",
            CreatedOn = DateTime.UtcNow.AddMinutes(-5),
            IsAccepted = false
        };
        db.AddRange(owner, joiningUser, employee, group, invite);
        db.OrganizationGroupMembers.Add(new OrganizationGroupMember
        {
            OrganizationGroupId = group.OrganizationGroupId,
            TenantUserId = owner.UserId,
            IsAdmin = true,
            Role = "owner",
            IsActive = true,
            AddedByUserId = owner.UserId,
            AddedOn = group.CreatedOn,
            ChatHistoryVisibleFromUtc = group.CreatedOn
        });
        db.WorkspaceChatMessages.Add(new WorkspaceChatMessage
        {
            WorkspaceChatMessageId = 10,
            TenantId = group.TenantId,
            OrganizationGroupId = group.OrganizationGroupId,
            SenderUserId = owner.UserId,
            Body = "Message before invitation acceptance",
            MessageType = "text",
            SentAtUtc = DateTime.UtcNow.AddMinutes(-10),
            DeliveredAtUtc = DateTime.UtcNow.AddMinutes(-10)
        });
        db.WorkspaceChatEncryptionEpochs.Add(new WorkspaceChatEncryptionEpoch
        {
            WorkspaceChatEncryptionEpochId = 30,
            OrganizationGroupId = group.OrganizationGroupId,
            EpochNumber = 1,
            CreatedByUserId = owner.UserId,
            CreatedAtUtc = DateTime.UtcNow.AddHours(-1)
        });
        await db.SaveChangesAsync();

        var events = new List<(string Method, object? Payload)>();
        var hub = Hub(events);
        var controller = OrganizationController(db, hub, joiningUser.UserId);

        var accepted = Assert.IsType<GroupInviteDto>(Assert.IsType<OkObjectResult>((await controller.AcceptGroupInvite(invite.UserInviteId)).Result).Value);
        Assert.True(accepted.IsAccepted);

        var member = Assert.Single(db.OrganizationGroupMembers.Where(x => x.OrganizationGroupId == group.OrganizationGroupId && x.TenantUserId == joiningUser.UserId));
        var systemMessage = Assert.Single(db.WorkspaceChatMessages.Where(x => x.OrganizationGroupId == group.OrganizationGroupId && x.MessageType == "system"));
        Assert.Equal("PristaTech joined via group invitation.", systemMessage.Body);
        Assert.True(systemMessage.IsSilent);
        Assert.Equal(joiningUser.UserId, systemMessage.SenderUserId);
        Assert.Equal(member.ChatHistoryVisibleFromUtc, systemMessage.SentAtUtc);
        Assert.Equal(systemMessage.SentAtUtc, systemMessage.DeliveredAtUtc);
        Assert.Equal(systemMessage.SentAtUtc, db.WorkspaceChatEncryptionEpochs.Single().RetiredAtUtc);
        var audit = Assert.Single(db.WorkspaceChatAuditEvents.Where(x => x.Action == "member.joined"));
        Assert.Equal(joiningUser.UserId, audit.ActorUserId);
        Assert.Contains($"invite:{invite.UserInviteId}", audit.Details);
        Assert.Contains(events, item => item.Method == "GroupMembershipChanged" &&
            Property<long>(item.Payload, "userId") == joiningUser.UserId &&
            Property<string>(item.Payload, "action") == "joined" &&
            Property<bool>(item.Payload, "requiresKeyRotation"));

        var ownerGroupsResult = await OrganizationController(db, hub, owner.UserId).GetGroups();
        var ownerGroups = Assert.IsType<List<GroupDto>>(Assert.IsType<OkObjectResult>(ownerGroupsResult.Result).Value);
        Assert.Equal(0, Assert.Single(ownerGroups).UnreadCount);

        var historyController = WorkspaceController(db, hub, joiningUser.UserId);
        var history = Assert.IsType<WorkspaceChatMessagePageDto>(Assert.IsType<OkObjectResult>((await historyController.Get(group.OrganizationGroupId, null, null, cancellationToken: default)).Result).Value);
        var visible = Assert.Single(history.Items);
        Assert.Equal(systemMessage.WorkspaceChatMessageId, visible.Id);
        Assert.Equal("system", visible.MessageType);

        Assert.IsType<BadRequestObjectResult>((await controller.AcceptGroupInvite(invite.UserInviteId)).Result);
        Assert.Single(db.WorkspaceChatMessages.Where(x => x.MessageType == "system"));
        Assert.Single(db.WorkspaceChatAuditEvents.Where(x => x.Action == "member.joined"));
    }

    private static T? Property<T>(object? value, string name)
    {
        var property = value?.GetType().GetProperty(name);
        return property is null ? default : (T?)property.GetValue(value);
    }

    private static AppDbContext CreateContext() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase($"group-invite-acceptance-{Guid.NewGuid():N}").Options);

    private static TenantUser User(long id, int tenantId, string name, string email) => new()
    {
        UserId = id,
        TenantId = tenantId,
        FirstName = name,
        DisplayName = name,
        UserName = email,
        IsActive = true,
        CreatedOn = DateTime.UtcNow
    };

    private static Mock<IHubContext<WorkspaceChatHub>> Hub(List<(string Method, object? Payload)> events)
    {
        var proxy = new Mock<IClientProxy>();
        proxy.Setup(x => x.SendCoreAsync(It.IsAny<string>(), It.IsAny<object?[]>(), It.IsAny<CancellationToken>()))
            .Callback<string, object?[], CancellationToken>((method, args, _) => events.Add((method, args.FirstOrDefault())))
            .Returns(Task.CompletedTask);
        var clients = new Mock<IHubClients>();
        clients.Setup(x => x.Group(It.IsAny<string>())).Returns(proxy.Object);
        clients.Setup(x => x.User(It.IsAny<string>())).Returns(proxy.Object);
        var hub = new Mock<IHubContext<WorkspaceChatHub>>();
        hub.SetupGet(x => x.Clients).Returns(clients.Object);
        return hub;
    }

    private static OrganizationController OrganizationController(AppDbContext db, Mock<IHubContext<WorkspaceChatHub>> hub, long userId)
    {
        var controller = new OrganizationController(db, Mock.Of<IUserEmailService>(), hub.Object);
        controller.ControllerContext = Context(userId);
        return controller;
    }

    private static WorkspaceChatController WorkspaceController(AppDbContext db, Mock<IHubContext<WorkspaceChatHub>> hub, long userId)
    {
        var provider = new Mock<IDataProtectionProvider>();
        provider.Setup(x => x.CreateProtector(It.IsAny<string>())).Returns(Mock.Of<IDataProtector>());
        var controller = new WorkspaceChatController(db, hub.Object, Mock.Of<IWebHostEnvironment>(), Mock.Of<IWorkspaceMeetingGateway>(), Mock.Of<IWorkspaceTranslationGateway>(), Mock.Of<IWorkspaceImageGenerationGateway>(), Mock.Of<IWorkspacePushGateway>(), provider.Object, new ConfigurationBuilder().Build(), NullLogger<WorkspaceChatController>.Instance);
        controller.ControllerContext = Context(userId);
        return controller;
    }

    private static ControllerContext Context(long userId)
    {
        var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, userId.ToString())], "test");
        return new ControllerContext { HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(identity) } };
    }
}
