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

public class GlobalFriendDiscoveryTests
{
    [Fact]
    public async Task Directory_requires_an_exact_match_across_tenants_and_masks_email()
    {
        await using var db = CreateContext();
        var blocked = User(3, 3, "Blocked User", "blocked@example.com"); blocked.IsBlocked = true;
        var inactive = User(4, 4, "Inactive User", "inactive@example.com"); inactive.IsActive = false;
        var admin = User(5, 1, "PristaTech", "admin@pristatech.com"); admin.IsAdmin = true;
        var pristaTechUser = User(6, 2, "PristaTech", "user@pristatech.com");
        db.TenantUsers.AddRange(User(1, 1, "Current User", "current@example.com"), User(2, 2, "Anita Rao", "anita@example.com"), blocked, inactive, admin, pristaTechUser);
        await db.SaveChangesAsync();
        var controller = Controller(db, 1);

        var partial = Assert.IsType<OkObjectResult>((await controller.SearchDirectory("Anita", default)).Result);
        Assert.Empty(Assert.IsAssignableFrom<IEnumerable<WorkspaceChatDirectoryUserDto>>(partial.Value));
        var exact = Assert.IsType<OkObjectResult>((await controller.SearchDirectory("  ANITA RAO ", default)).Result);
        var match = Assert.Single(Assert.IsAssignableFrom<IEnumerable<WorkspaceChatDirectoryUserDto>>(exact.Value));

        Assert.Equal(2, match.UserId);
        Assert.Equal("none", match.RelationshipState);
        Assert.NotEqual("anita@example.com", match.MaskedEmail);
        Assert.Contains("@example.com", match.MaskedEmail);
        Assert.Empty(Assert.IsAssignableFrom<IEnumerable<WorkspaceChatDirectoryUserDto>>(Assert.IsType<OkObjectResult>((await controller.SearchDirectory("blocked@example.com", default)).Result).Value));
        Assert.Empty(Assert.IsAssignableFrom<IEnumerable<WorkspaceChatDirectoryUserDto>>(Assert.IsType<OkObjectResult>((await controller.SearchDirectory("Inactive User", default)).Result).Value));
        var pristaTechMatches = Assert.IsAssignableFrom<IEnumerable<WorkspaceChatDirectoryUserDto>>(Assert.IsType<OkObjectResult>((await controller.SearchDirectory("PristaTech", default)).Result).Value);
        Assert.Equal(6, Assert.Single(pristaTechMatches).UserId);
        Assert.Empty(Assert.IsAssignableFrom<IEnumerable<WorkspaceChatDirectoryUserDto>>(Assert.IsType<OkObjectResult>((await controller.SearchDirectory("admin@pristatech.com", default)).Result).Value));
    }

    [Fact]
    public async Task Pending_requests_are_returned_in_both_directions_and_can_be_cancelled_then_reversed_without_duplicates()
    {
        await using var db = CreateContext();
        db.TenantUsers.AddRange(User(1, 1, "First User", "first@example.com"), User(2, 2, "Second User", "second@example.com"));
        await db.SaveChangesAsync();
        var first = Controller(db, 1); var second = Controller(db, 2);
        var initial = Assert.IsType<WorkspaceChatContactRequestDto>(Assert.IsType<OkObjectResult>((await first.CreateContactRequest(new(2), default)).Result).Value);
        Assert.NotEqual("second@example.com", initial.OtherEmail);
        var duplicate = Assert.IsType<WorkspaceChatContactRequestDto>(Assert.IsType<OkObjectResult>((await first.CreateContactRequest(new(2), default)).Result).Value);
        Assert.Equal(initial.Id, duplicate.Id);
        Assert.Equal("outgoing", Assert.Single(Assert.IsAssignableFrom<IEnumerable<WorkspaceChatContactRequestDto>>(Assert.IsType<OkObjectResult>((await first.GetContactRequests(default)).Result).Value)).Direction);
        Assert.Equal("incoming", Assert.Single(Assert.IsAssignableFrom<IEnumerable<WorkspaceChatContactRequestDto>>(Assert.IsType<OkObjectResult>((await second.GetContactRequests(default)).Result).Value)).Direction);

        Assert.IsType<NoContentResult>(await first.DeclineContactRequest(initial.Id, default));
        var reversed = Assert.IsType<WorkspaceChatContactRequestDto>(Assert.IsType<OkObjectResult>((await second.CreateContactRequest(new(1), default)).Result).Value);
        Assert.Equal(initial.Id, reversed.Id);
        Assert.Equal("outgoing", reversed.Direction);
        Assert.Single(db.WorkspaceChatContactRequests);
    }

    [Fact]
    public async Task One_acceptance_creates_mutual_cross_tenant_friendship_and_one_membership_secured_direct_chat()
    {
        await using var db = CreateContext();
        db.TenantUsers.AddRange(User(1, 1, "Requester", "requester@example.com"), User(2, 2, "Recipient", "recipient@example.com"), User(3, 3, "Unrelated", "unrelated@example.com"));
        await db.SaveChangesAsync();

        var requester = Controller(db, 1);
        var createdResult = Assert.IsType<OkObjectResult>((await requester.CreateContactRequest(new CreateWorkspaceChatContactRequest(2), default)).Result);
        var created = Assert.IsType<WorkspaceChatContactRequestDto>(createdResult.Value);
        Assert.Equal("outgoing", created.Direction);

        var recipient = Controller(db, 2);
        var acceptedResult = Assert.IsType<OkObjectResult>((await recipient.AcceptContactRequest(created.Id, default)).Result);
        var accepted = Assert.IsType<WorkspaceChatContactRequestDto>(acceptedResult.Value);
        Assert.NotNull(accepted.DirectGroupId);
        Assert.Equal("friends", accepted.RelationshipState);

        var request = Assert.Single(db.WorkspaceChatContactRequests);
        Assert.Equal("accepted", request.Status);
        Assert.Equal(1, request.PairUserIdLow);
        Assert.Equal(2, request.PairUserIdHigh);
        var direct = Assert.Single(db.OrganizationGroups.Where(group => group.Privacy == "direct"));
        Assert.Equal(1, direct.TenantId);
        var members = db.OrganizationGroupMembers.Where(member => member.OrganizationGroupId == direct.OrganizationGroupId).OrderBy(member => member.TenantUserId).ToArray();
        Assert.Equal(2, members.Length);
        Assert.False(members[0].IsExternal);
        Assert.True(members[1].IsExternal);

        Assert.IsType<OkObjectResult>((await requester.GetContacts(default)).Result);
        Assert.IsType<OkObjectResult>((await recipient.GetContacts(default)).Result);
        Assert.IsType<OkObjectResult>((await requester.Get(direct.OrganizationGroupId, null, null, cancellationToken: default)).Result);
        Assert.IsType<OkObjectResult>((await recipient.Get(direct.OrganizationGroupId, null, null, cancellationToken: default)).Result);
        Assert.IsType<ForbidResult>((await Controller(db, 3).Get(direct.OrganizationGroupId, null, null, cancellationToken: default)).Result);

        var ordinary = new OrganizationGroup { TenantId = 1, Name = "External members welcome", Privacy = "closed", CreatedByUserId = 1, IsActive = true, CreatedOn = DateTime.UtcNow };
        ordinary.Members.Add(new OrganizationGroupMember { TenantUserId = 2, AddedByUserId = 1, IsExternal = true, IsActive = true, AddedOn = DateTime.UtcNow });
        db.OrganizationGroups.Add(ordinary); await db.SaveChangesAsync();
        Assert.IsType<OkObjectResult>((await recipient.Get(ordinary.OrganizationGroupId, null, null, cancellationToken: default)).Result);
        Assert.IsType<ForbidResult>((await Controller(db, 3).Get(ordinary.OrganizationGroupId, null, null, cancellationToken: default)).Result);
    }

    [Fact]
    public void Migration_backfills_and_deduplicates_legacy_same_tenant_requests_before_the_global_unique_index()
    {
        var operations = new InspectableGlobalFriendMigration().ReadUpOperations();
        var backfillPosition = operations.Select((operation, index) => (operation, index)).Single(value => value.operation is SqlOperation).index;
        var uniquePosition = operations.Select((operation, index) => (operation, index)).Single(value => value.operation is CreateIndexOperation create && create.Name.Contains("PairUserIdLow_PairUserIdHigh")).index;
        var sql = Assert.IsType<SqlOperation>(operations[backfillPosition]).Sql;

        Assert.Contains("ROW_NUMBER()", sql);
        Assert.Contains("PairUserIdLow", sql);
        Assert.True(backfillPosition < uniquePosition);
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

    private sealed class InspectableGlobalFriendMigration : API.Infrastructure.Migrations.GlobalFriendDiscovery
    {
        public IReadOnlyList<MigrationOperation> ReadUpOperations() { var builder = new MigrationBuilder("Microsoft.EntityFrameworkCore.SqlServer"); Up(builder); return builder.Operations; }
    }
}
