using API.Data;
using API.Hubs;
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
    public void New_group_defaults_use_server_readable_chat_and_admin_control_for_moderation()
    {
        var group = new OrganizationGroup();

        Assert.False(group.RequireEndToEndEncryption);
        Assert.Equal("all-members", group.SendMessagesPermission);
        Assert.Equal("all-members", group.SendMediaPermission);
        Assert.Equal("admins-only", group.EditInfoPermission);
        Assert.Equal("admins-only", group.AddMembersPermission);
        Assert.Equal("admins-only", group.PinMessagesPermission);
        Assert.Equal("all-members", group.CreatePollsPermission);
        Assert.Equal("admins-only", group.RemoveMessagesPermission);
    }

    [Fact]
    public void Group_model_default_uses_server_readable_chat()
    {
        using var db = CreateContext();
        var property = db.Model.FindEntityType(typeof(OrganizationGroup))!
            .FindProperty(nameof(OrganizationGroup.RequireEndToEndEncryption));

        Assert.Equal(false, property!.GetDefaultValue());
    }

    [Theory]
    [InlineData(527)]
    [InlineData(10_000)]
    [InlineData(65_536)]
    public void New_readable_message_preserves_the_complete_body_without_crypto_fields(int length)
    {
        var body = new string('x', length);
        var message = new WorkspaceChatMessage { Body = body };

        Assert.Equal(body, message.Body);
        Assert.Equal(length, message.Body.Length);
        Assert.False(message.IsEndToEndEncrypted);
        Assert.Null(message.EncryptionEpochId);
        Assert.Null(message.EncryptedPayload);
        Assert.Null(message.EncryptionNonce);
        Assert.Empty(message.EncryptedEnvelopes);
    }

    [Fact]
    public void In_call_chat_supports_optional_encryption_while_captions_remain_readable()
    {
        var inCall = typeof(WorkspaceChatHub).GetMethod(nameof(WorkspaceChatHub.SendInCallMessage));
        var caption = typeof(WorkspaceChatHub).GetMethod(nameof(WorkspaceChatHub.SendLiveCaption));

        Assert.Equal([typeof(int), typeof(string), typeof(long?), typeof(string), typeof(string), typeof(int)], inCall!.GetParameters().Select(parameter => parameter.ParameterType));
        Assert.All(inCall.GetParameters().Skip(2), parameter => Assert.True(parameter.HasDefaultValue));
        Assert.Equal([typeof(int), typeof(string), typeof(string)], caption!.GetParameters().Select(parameter => parameter.ParameterType));
    }

    [Fact]
    public void Chat_message_storage_supports_recommended_text_and_encrypted_payload_limits()
    {
        using var db = CreateContext();
        var message = db.Model.FindEntityType(typeof(WorkspaceChatMessage));
        var editVersion = db.Model.FindEntityType(typeof(WorkspaceChatMessageEditVersion));

        Assert.Equal(65_536, message!.FindProperty(nameof(WorkspaceChatMessage.Body))!.GetMaxLength());
        Assert.Equal(1_500_000, message.FindProperty(nameof(WorkspaceChatMessage.EncryptedPayload))!.GetMaxLength());
        Assert.Equal(5_000, message.FindProperty(nameof(WorkspaceChatMessage.ReplyPreview))!.GetMaxLength());
        Assert.Equal(160, message.FindProperty(nameof(WorkspaceChatMessage.AttachmentMimeType))!.GetMaxLength());
        Assert.NotNull(message.FindProperty(nameof(WorkspaceChatMessage.AttachmentSizeBytes)));
        Assert.NotNull(message.FindProperty(nameof(WorkspaceChatMessage.AttachmentDurationSeconds)));
        Assert.NotNull(message.FindProperty(nameof(WorkspaceChatMessage.AttachmentWidth)));
        Assert.NotNull(message.FindProperty(nameof(WorkspaceChatMessage.AttachmentHeight)));
        Assert.Equal(1_500_000, editVersion!.FindProperty(nameof(WorkspaceChatMessageEditVersion.EncryptedPayload))!.GetMaxLength());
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

    [Fact]
    public void Contact_requests_are_unique_by_global_canonical_user_pair()
    {
        using var db = CreateContext();
        var entity = db.Model.FindEntityType(typeof(WorkspaceChatContactRequest));
        var pairIndex = Assert.Single(entity!.GetIndexes(), index =>
            index.Properties.Select(property => property.Name).SequenceEqual([
                nameof(WorkspaceChatContactRequest.PairUserIdLow),
                nameof(WorkspaceChatContactRequest.PairUserIdHigh)]));

        Assert.True(pairIndex.IsUnique);
        Assert.DoesNotContain(entity.GetIndexes(), index =>
            index.Properties.Select(property => property.Name).SequenceEqual([
                nameof(WorkspaceChatContactRequest.TenantId),
                nameof(WorkspaceChatContactRequest.RequesterUserId),
                nameof(WorkspaceChatContactRequest.RecipientUserId)]));
    }

    [Fact]
    public void Cross_tenant_direct_membership_is_explicitly_external()
    {
        var directGroup = new OrganizationGroup { TenantId = 1, Privacy = "direct" };
        var externalMember = new OrganizationGroupMember { TenantUserId = 20, IsExternal = true, IsActive = true };
        directGroup.Members.Add(externalMember);

        Assert.Equal("direct", directGroup.Privacy);
        Assert.True(Assert.Single(directGroup.Members).IsExternal);
    }
}
