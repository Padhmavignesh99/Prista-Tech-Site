using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace API.IntegrationTests;

public sealed partial class ApplicationMcpTests
{
    [Theory]
    [InlineData(null)]
    [InlineData(1L)]
    public async Task App_group_directory_returns_current_group_names_and_roles(long? ownerId)
    {
        await using var host = await Host.Start();
        await LicenseMaintenance(host);
        await using var scope = host.App.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.OrganizationGroups.AddRange(
            new OrganizationGroup { OrganizationGroupId = 700, TenantId = 1, Name = "Factory team", CreatedByUserId = 1, OwnerUserId = ownerId, IsActive = true },
            new OrganizationGroup { OrganizationGroupId = 800, TenantId = 1, Name = "Other team", CreatedByUserId = 1, IsActive = true });
        var member = new OrganizationGroupMember { OrganizationGroupMemberId = 701, OrganizationGroupId = 700, TenantUserId = 2, AddedByUserId = 1, IsActive = true };
        db.OrganizationGroupMembers.Add(member);
        db.Subscriptions.Add(new Subscription { SubscriptionId = 52, TenantId = 1, ProductId = 5, ProductPlanId = 1, CreatedBy = 1,
            PlanType = "Group Plan", IsActive = true, StartOn = DateTime.UtcNow.AddDays(-1), ExpiredOn = DateTime.UtcNow.AddDays(1), RazorPayPaymentId = "test" });
        db.AssignLicenses.Add(new AssignLicense { AssignLicenseId = 53, SubscriptionId = 52, TenantUserId = 2, GroupId = 700, IsActive = true });
        var connection = new SoftwareAppConnection { TenantId = 2, UserId = 2, SoftwareAppId = 5, GroupId = 700, ContextKey = "group:1:700" };
        db.SoftwareAppConnections.Add(connection);
        var raw = new string('a', 64);
        db.SoftwareAppConnectionTickets.Add(new() { ConnectionId = connection.Id, LoginSessionId = 22, Purpose = "sso",
            ExecutionId = Guid.NewGuid(), ExpiresAtUtc = DateTime.UtcNow.AddMinutes(5), TokenHash = Convert.ToHexString(
                System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(raw))) });
        await db.SaveChangesAsync();
        var identity = await scope.ServiceProvider.GetRequiredService<SoftwareSsoService>().ConsumeTicket(5, raw, "sso", default);
        Assert.NotNull(identity);
        Assert.Equal(700, identity.GroupId);
        Assert.Equal(1L, identity.OwnerId);
        var sso = scope.ServiceProvider.GetRequiredService<SoftwareSsoService>();
        var session = await sso.ValidateSession(5, identity.SessionGrant!, default);
        Assert.NotNull(session);
        Assert.Equal(1L, session.OwnerId);
        Assert.Null(await sso.GroupDirectory(6, identity.SessionGrant!, default));

        async Task<HttpResponseMessage> Read(bool authenticated = true)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, "/api/software-app-connections/5/sessions/group") {
                Content = JsonContent.Create(new { grant = identity.SessionGrant, groupId = 800 }) };
            if (authenticated) request.Headers.Add("X-Prista-Connector-Key", "Test-Connector-Credential-Only-1234567890");
            return await host.Client.SendAsync(request);
        }
        using var anonymous = await Read(false);
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        using var response = await Read();
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("no-store", response.Headers.CacheControl!.ToString());
        var group = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Factory team", group.GetProperty("name").GetString());
        Assert.Equal(700, group.GetProperty("groupId").GetInt32());
        Assert.Equal(1L, group.GetProperty("ownerId").GetInt64());
        var members = group.GetProperty("members").EnumerateArray().ToArray();
        Assert.Equal(2, members.Length);
        Assert.True(Assert.Single(members, x => x.GetProperty("id").GetString() == "1").GetProperty("isAdmin").GetBoolean());
        Assert.False(Assert.Single(members, x => x.GetProperty("id").GetString() == "2").GetProperty("isAdmin").GetBoolean());
        var team = await db.OrganizationGroups.SingleAsync(x => x.OrganizationGroupId == 700);
        team.OwnerUserId = 2;
        await db.SaveChangesAsync();
        var transferred = await sso.GroupDirectory(5, identity.SessionGrant!, default);
        Assert.NotNull(transferred);
        Assert.Equal(2L, transferred.OwnerId);
        Assert.True(Assert.Single(transferred.Members).IsAdmin);
        Assert.Equal(2L, (await sso.ValidateSession(5, identity.SessionGrant!, default))!.OwnerId);
        team.OwnerUserId = ownerId;
        member.IsActive = false;
        await db.SaveChangesAsync();
        using var removed = await Read();
        Assert.Equal(HttpStatusCode.Unauthorized, removed.StatusCode);
    }
}
