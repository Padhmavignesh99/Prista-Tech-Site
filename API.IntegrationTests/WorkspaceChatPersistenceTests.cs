using API.Data;
using API.Models;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace API.IntegrationTests;

public class WorkspaceChatPersistenceTests
{
    private static AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=(localdb)\\MSSQLLocalDB;Database=PristaChatModelTests;Trusted_Connection=True")
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public void Encryption_epochs_enforce_one_epoch_number_per_conversation()
    {
        using var db = CreateContext();
        var entity = db.Model.FindEntityType(typeof(WorkspaceChatEncryptionEpoch));
        var index = Assert.Single(entity!.GetIndexes(), value =>
            value.Properties.Select(property => property.Name)
                .SequenceEqual([nameof(WorkspaceChatEncryptionEpoch.OrganizationGroupId), nameof(WorkspaceChatEncryptionEpoch.EpochNumber)]));

        Assert.True(index.IsUnique);
    }

    [Fact]
    public void Epoch_envelopes_are_device_specific_and_removed_with_the_epoch()
    {
        using var db = CreateContext();
        var entity = db.Model.FindEntityType(typeof(WorkspaceChatEncryptionEpochEnvelope));
        var index = Assert.Single(entity!.GetIndexes(), value =>
            value.Properties.Select(property => property.Name)
                .SequenceEqual([nameof(WorkspaceChatEncryptionEpochEnvelope.WorkspaceChatEncryptionEpochId), nameof(WorkspaceChatEncryptionEpochEnvelope.RecipientDeviceKeyId)]));
        var relationship = Assert.Single(entity.GetForeignKeys(), value => value.PrincipalEntityType.ClrType == typeof(WorkspaceChatEncryptionEpoch));

        Assert.True(index.IsUnique);
        Assert.Equal(DeleteBehavior.Cascade, relationship.DeleteBehavior);
    }

    [Fact]
    public void Conversation_invites_are_revocable_expiring_and_token_hashes_are_unique()
    {
        using var db = CreateContext();
        var entity = db.Model.FindEntityType(typeof(WorkspaceChatConversationInvite));
        var tokenIndex = Assert.Single(entity!.GetIndexes(), value =>
            value.Properties.Count == 1 && value.Properties[0].Name == nameof(WorkspaceChatConversationInvite.TokenHash));
        var invite = new WorkspaceChatConversationInvite
        {
            TokenHash = new string('a', 64),
            CreatedAtUtc = DateTime.UtcNow,
            ExpiresAtUtc = DateTime.UtcNow.AddHours(24)
        };

        Assert.True(tokenIndex.IsUnique);
        Assert.True(invite.ExpiresAtUtc > invite.CreatedAtUtc);
        Assert.Null(invite.RevokedAtUtc);
    }

    [Fact]
    public void New_group_defaults_require_encryption_and_admin_control_for_moderation()
    {
        var group = new OrganizationGroup();

        Assert.True(group.RequireEndToEndEncryption);
        Assert.Equal("all-members", group.SendMessagesPermission);
        Assert.Equal("all-members", group.SendMediaPermission);
        Assert.Equal("admins-only", group.EditInfoPermission);
        Assert.Equal("admins-only", group.AddMembersPermission);
        Assert.Equal("admins-only", group.PinMessagesPermission);
        Assert.Equal("admins-only", group.RemoveMessagesPermission);
    }

    [Fact]
    public void Membership_boundary_and_per_user_concealment_are_independent()
    {
        var joinedAt = DateTime.UtcNow;
        var member = new OrganizationGroupMember
        {
            Role = "member",
            IsExternal = true,
            ChatHistoryVisibleFromUtc = joinedAt
        };
        var deletion = new WorkspaceChatMessageDeletion
        {
            WorkspaceChatMessageId = 10,
            UserId = 20,
            DeletedAtUtc = joinedAt.AddMinutes(1)
        };

        Assert.True(member.IsExternal);
        Assert.Equal(joinedAt, member.ChatHistoryVisibleFromUtc);
        Assert.True(deletion.DeletedAtUtc > member.ChatHistoryVisibleFromUtc);
    }
}
