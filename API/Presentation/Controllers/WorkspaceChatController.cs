using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using System.Security.Claims;
using API.Hubs;
using Microsoft.AspNetCore.StaticFiles;
using System.Text;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Text.Json;
using System.Globalization;
using API.Security;
using API.Services;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Data.SqlClient;

namespace API.Controllers;

public sealed record CreateWorkspaceDirectChatRequest(long UserId);
public sealed record TranslateWorkspaceCaptionRequest(int GroupId, string Text, string? SourceLanguage, string TargetLanguage);
public sealed record GenerateWorkspaceImageRequest(int GroupId, string Prompt, string? Size);

[ApiController, Authorize, Route("api/workspace-chat")]
public sealed class WorkspaceChatController(AppDbContext db, IHubContext<WorkspaceChatHub> hub, IWebHostEnvironment environment, IWorkspaceMeetingGateway meetingGateway, IWorkspaceTranslationGateway translationGateway, IWorkspaceImageGenerationGateway imageGenerationGateway, IWorkspacePushGateway pushGateway, IDataProtectionProvider dataProtectionProvider, IConfiguration configuration, ILogger<WorkspaceChatController> logger) : ControllerBase
{
    private const long MaxUploadBytes = 501L * 1024 * 1024;
    private const long MaxImageBytes = 25L * 1024 * 1024;
    private const long MaxAudioOrDocumentBytes = 100L * 1024 * 1024;
    private const long MaxVideoBytes = 500L * 1024 * 1024;
    private const int MaxStandardMessageLength = 65_536;
    private const int MaxEncryptedMessageBytes = 1_048_576;
    private readonly IDataProtector _pushTokenProtector = dataProtectionProvider.CreateProtector("PristaTech.WorkspacePushToken.v1");

    [HttpGet("translation/status")]
    public ActionResult<object> GetTranslationStatus() => Ok(new { enabled = translationGateway.IsEnabled });

    [HttpGet("ai-images/status")]
    public ActionResult<object> GetImageGenerationStatus() => Ok(new { enabled = imageGenerationGateway.IsEnabled });

    [HttpPost("ai-images/generate")]
    public async Task<IActionResult> GenerateImage(GenerateWorkspaceImageRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        if (!await CanPostToGroup(user, request.GroupId, cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "You do not have permission to send messages in this group.");
        var prompt = request.Prompt?.Trim() ?? string.Empty;
        if (prompt.Length is < 3 or > 1000) return BadRequest("Describe the image using 3 to 1,000 characters.");
        var size = request.Size is "1024x1024" or "1024x1536" or "1536x1024" ? request.Size : "1024x1024";
        if (!imageGenerationGateway.IsEnabled) return StatusCode(StatusCodes.Status503ServiceUnavailable, "AI image generation has not been configured by an administrator.");
        try
        {
            var generated = await imageGenerationGateway.GenerateAsync(new(prompt, size), cancellationToken);
            await RecordAudit(user, request.GroupId, "ai.image_generated", null, prompt[..Math.Min(prompt.Length, 240)], cancellationToken);
            return File(generated.Content, generated.ContentType, generated.FileName);
        }
        catch (FormatException) { return StatusCode(StatusCodes.Status502BadGateway, "The image provider returned invalid image data."); }
        catch (HttpRequestException) { return StatusCode(StatusCodes.Status502BadGateway, "The image provider could not generate this image."); }
        catch (InvalidOperationException ex) { return StatusCode(StatusCodes.Status503ServiceUnavailable, ex.Message); }
    }

    [HttpPost("translation")]
    public async Task<ActionResult<WorkspaceTranslationResult>> TranslateCaption(TranslateWorkspaceCaptionRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        var text = request.Text?.Trim() ?? string.Empty; var source = NormalizeLanguage(request.SourceLanguage, "auto"); var target = NormalizeLanguage(request.TargetLanguage, string.Empty);
        if (text.Length is < 1 or > 500 || target.Length == 0) return BadRequest("Provide caption text up to 500 characters and a target language.");
        if (!translationGateway.IsEnabled) return StatusCode(StatusCodes.Status503ServiceUnavailable, "Live translation has not been configured by an administrator.");
        try { return Ok(await translationGateway.TranslateAsync(new(text, source, target), cancellationToken)); }
        catch (HttpRequestException) { return StatusCode(StatusCodes.Status502BadGateway, "The translation provider is unavailable."); }
    }

    [HttpPut("encryption/device-key")]
    public async Task<ActionResult<WorkspaceChatDeviceEncryptionKeyDto>> RegisterDeviceEncryptionKey(RegisterWorkspaceChatDeviceKeyRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var deviceName = request.DeviceName?.Trim() ?? string.Empty;
        if (request.DeviceKeyId == Guid.Empty || deviceName.Length is < 1 or > 120 || !IsValidEcPublicJwk(request.PublicKeyJwk)) return BadRequest("Provide a valid P-256 device encryption key and device name.");
        var key = await db.WorkspaceChatDeviceEncryptionKeys.FirstOrDefaultAsync(x => x.TenantId == user.TenantId && x.UserId == user.UserId && x.DeviceKeyId == request.DeviceKeyId, cancellationToken);
        var requiresKeyRotation = key is null || key.RevokedAtUtc is not null || !string.Equals(key.PublicKeyJwk, request.PublicKeyJwk, StringComparison.Ordinal);
        if (key is null)
        {
            key = new WorkspaceChatDeviceEncryptionKey { TenantId = user.TenantId, UserId = user.UserId, DeviceKeyId = request.DeviceKeyId, CreatedAtUtc = DateTime.UtcNow };
            db.WorkspaceChatDeviceEncryptionKeys.Add(key);
        }
        key.PublicKeyJwk = request.PublicKeyJwk; key.DeviceName = deviceName; key.LastUsedAtUtc = DateTime.UtcNow; key.RevokedAtUtc = null;
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (IsUniqueConstraintViolation(exception))
        {
            // Multiple chat initialization paths can register the same browser
            // identity concurrently. Treat the unique-key race as an upsert.
            db.Entry(key).State = EntityState.Detached;
            key = await db.WorkspaceChatDeviceEncryptionKeys.FirstAsync(x =>
                x.TenantId == user.TenantId && x.UserId == user.UserId && x.DeviceKeyId == request.DeviceKeyId,
                cancellationToken);
            key.PublicKeyJwk = request.PublicKeyJwk;
            key.DeviceName = deviceName;
            key.LastUsedAtUtc = DateTime.UtcNow;
            key.RevokedAtUtc = null;
            await db.SaveChangesAsync(cancellationToken);
        }
        var affectedEpochs = new List<WorkspaceChatEncryptionEpoch>();
        if (requiresKeyRotation)
        {
            var now = DateTime.UtcNow;
            affectedEpochs = await db.WorkspaceChatEncryptionEpochs.Where(epoch => epoch.RetiredAtUtc == null &&
                db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == epoch.OrganizationGroupId && member.TenantUserId == user.UserId && member.IsActive != false))
                .ToListAsync(cancellationToken);
            foreach (var epoch in affectedEpochs) epoch.RetiredAtUtc = now;
            if (affectedEpochs.Count > 0) await db.SaveChangesAsync(cancellationToken);
        }
        await RecordAudit(user, null, "encryption.device_registered", null, deviceName, cancellationToken);
        foreach (var groupId in affectedEpochs.Select(x => x.OrganizationGroupId).Distinct())
            await hub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("EncryptionEpochChanged", new { groupId, requiresKeyRotation = true, reason = "device-registered" }, cancellationToken);
        return Ok(new WorkspaceChatDeviceEncryptionKeyDto(user.UserId, user.DisplayName, key.DeviceKeyId, key.PublicKeyJwk, key.DeviceName));
    }

    [HttpDelete("encryption/device-key/{deviceKeyId:guid}")]
    public async Task<IActionResult> RevokeDeviceEncryptionKey(Guid deviceKeyId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var key = await db.WorkspaceChatDeviceEncryptionKeys.FirstOrDefaultAsync(x => x.TenantId == user.TenantId && x.UserId == user.UserId && x.DeviceKeyId == deviceKeyId && x.RevokedAtUtc == null, cancellationToken);
        if (key is null) return NotFound();
        var now = DateTime.UtcNow;
        key.RevokedAtUtc = now;
        var affectedEpochs = await db.WorkspaceChatEncryptionEpochs.Include(x => x.Envelopes)
            .Where(x => x.RetiredAtUtc == null && x.Envelopes.Any(envelope => envelope.RecipientUserId == user.UserId && envelope.RecipientDeviceKeyId == deviceKeyId))
            .ToListAsync(cancellationToken);
        foreach (var epoch in affectedEpochs) epoch.RetiredAtUtc = now;
        await db.SaveChangesAsync(cancellationToken);
        await RecordAudit(user, null, "encryption.device_revoked", null, key.DeviceName, cancellationToken);
        foreach (var groupId in affectedEpochs.Select(x => x.OrganizationGroupId).Distinct())
            await hub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("EncryptionEpochChanged", new { groupId, requiresKeyRotation = true, reason = "device-revoked" }, cancellationToken);
        return NoContent();
    }

    [HttpGet("encryption/devices")]
    public async Task<ActionResult<IEnumerable<object>>> GetEncryptionDevices(CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var devices = await db.WorkspaceChatDeviceEncryptionKeys.AsNoTracking()
            .Where(x => x.UserId == user.UserId)
            .OrderByDescending(x => x.LastUsedAtUtc)
            .Select(x => new { x.DeviceKeyId, x.DeviceName, x.CreatedAtUtc, x.LastUsedAtUtc, x.RevokedAtUtc })
            .ToListAsync(cancellationToken);
        return Ok(devices);
    }

    [HttpGet("encryption/recipients")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatDeviceEncryptionKeyDto>>> GetEncryptionRecipients([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var memberIds = db.OrganizationGroupMembers.AsNoTracking().Where(x => x.OrganizationGroupId == groupId && x.IsActive != false).Select(x => x.TenantUserId);
        var keys = await db.WorkspaceChatDeviceEncryptionKeys.AsNoTracking().Include(x => x.User)
            .Where(x => memberIds.Contains(x.UserId) && x.RevokedAtUtc == null)
            .OrderBy(x => x.UserId).ThenBy(x => x.CreatedAtUtc).ToListAsync(cancellationToken);
        return Ok(DistinctDeviceKeys(keys).Values.Select(x => new WorkspaceChatDeviceEncryptionKeyDto(x.UserId, x.User.DisplayName, x.DeviceKeyId, x.PublicKeyJwk, x.DeviceName)));
    }

    [HttpGet("contact-card")]
    public async Task<ActionResult<WorkspaceChatContactCardDto>> GetContactCard(CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var deepLink = $"{Request.Scheme}://{Request.Host}/chat?contactUserId={user.UserId}";
        var initials = string.Concat((user.FirstName ?? string.Empty).Take(1), (user.LastName ?? string.Empty).Take(1));
        return Ok(new WorkspaceChatContactCardDto(user.UserId, user.DisplayName, string.IsNullOrWhiteSpace(initials) ? null : initials, deepLink, TotpUtility.BuildQrCodeDataUrl(deepLink, 7)));
    }

    [HttpPost("direct")]
    public async Task<ActionResult<object>> CreateDirectChat(CreateWorkspaceDirectChatRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (request.UserId <= 0 || request.UserId == user.UserId) return BadRequest("Choose another user.");
        var target = await db.TenantUsers.FirstOrDefaultAsync(x => x.UserId == request.UserId && x.IsActive != false && !x.IsBlocked && x.DeactivatedAtUtc == null && x.DeletedAtUtc == null, cancellationToken);
        if (target is null) return NotFound("The selected user is unavailable.");
        if (!await AreAcceptedContacts(user.UserId, target.UserId, cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "Accept a connection request before starting a private chat.");
        return Ok(await EnsureDirectChat(user, target, cancellationToken));
    }

    [HttpPost("self")]
    public async Task<ActionResult<object>> CreateSelfChat(CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var existing = await db.OrganizationGroups.AsNoTracking()
            .Where(x => x.Privacy == "self" && x.IsActive != false && x.CreatedByUserId == user.UserId &&
                db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == x.OrganizationGroupId && member.TenantUserId == user.UserId && member.IsActive != false))
            .OrderBy(x => x.OrganizationGroupId)
            .Select(x => new { groupId = x.OrganizationGroupId, name = x.Name })
            .FirstOrDefaultAsync(cancellationToken);
        if (existing is not null) return Ok(existing);

        var now = DateTime.UtcNow;
        var group = new OrganizationGroup
        {
            TenantId = user.TenantId,
            Name = "Message yourself",
            About = "Your private space for messages, notes and files",
            Privacy = "self",
            RequireAdminApproval = true,
            IsActive = true,
            CreatedByUserId = user.UserId,
            OwnerUserId = user.UserId,
            CreatedOn = now
        };
        group.Members.Add(new OrganizationGroupMember
        {
            TenantUserId = user.UserId,
            IsAdmin = true,
            Role = "owner",
            IsActive = true,
            IsExternal = false,
            AddedByUserId = user.UserId,
            AddedOn = now,
            ChatHistoryVisibleFromUtc = now
        });
        db.OrganizationGroups.Add(group);
        await db.SaveChangesAsync(cancellationToken);
        return Ok(new { groupId = group.OrganizationGroupId, name = group.Name });
    }

    [HttpGet("directory")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatDirectoryUserDto>>> SearchDirectory([FromQuery] string? query, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var term = query?.Trim() ?? string.Empty;
        if (term.Length is < 1 or > 256) return Ok(Array.Empty<WorkspaceChatDirectoryUserDto>());
        var normalized = term.ToLower();
        var matches = await db.TenantUsers.AsNoTracking().Where(x => x.UserId != user.UserId && !x.IsAdmin && x.IsActive != false && !x.IsBlocked && x.DeactivatedAtUtc == null && x.DeletedAtUtc == null &&
                (x.DisplayName.ToLower() == normalized || x.UserName.ToLower() == normalized || (x.AlternateEmailId != null && x.AlternateEmailId.ToLower() == normalized)))
            .OrderBy(x => x.DisplayName).ThenBy(x => x.UserId).Take(20).ToListAsync(cancellationToken);
        var matchIds = matches.Select(x => x.UserId).ToArray();
        var relationships = await db.WorkspaceChatContactRequests.AsNoTracking()
            .Where(x => matchIds.Contains(x.PairUserIdLow == user.UserId ? x.PairUserIdHigh : x.PairUserIdLow) && (x.PairUserIdLow == user.UserId || x.PairUserIdHigh == user.UserId))
            .ToListAsync(cancellationToken);
        var result = new List<WorkspaceChatDirectoryUserDto>();
        foreach (var target in matches)
        {
            var relationship = relationships.FirstOrDefault(x => x.PairUserIdLow == Math.Min(user.UserId, target.UserId) && x.PairUserIdHigh == Math.Max(user.UserId, target.UserId));
            var state = relationship?.Status == "accepted" ? "friends" : relationship?.Status == "pending" ? relationship.RequesterUserId == user.UserId ? "outgoing-pending" : "incoming-pending" : "none";
            int? directGroupId = state == "friends" ? await FindDirectGroupId(user.UserId, target.UserId, cancellationToken) : null;
            result.Add(new WorkspaceChatDirectoryUserDto(target.UserId, target.DisplayName, state == "friends" ? target.UserName : MaskEmail(target.UserName), ToProfileImageDataUrl(target.Photo), state, relationship?.WorkspaceChatContactRequestId, directGroupId));
        }
        return Ok(result);
    }

    [HttpGet("contacts/requests")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatContactRequestDto>>> GetContactRequests(CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var requests = await db.WorkspaceChatContactRequests.AsNoTracking().Include(x => x.RequesterUser).Include(x => x.RecipientUser)
            .Where(x => (x.RequesterUserId == user.UserId || x.RecipientUserId == user.UserId) && x.Status == "pending")
            .OrderByDescending(x => x.CreatedAtUtc).ToListAsync(cancellationToken);
        return Ok(requests.Select(item => ToContactRequestDto(item, user.UserId)));
    }

    [HttpGet("contacts")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatContactDto>>> GetContacts(CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var accepted = await db.WorkspaceChatContactRequests.AsNoTracking()
            .Include(x => x.RequesterUser).Include(x => x.RecipientUser)
            .Where(x => x.Status == "accepted" &&
                (x.RequesterUserId == user.UserId || x.RecipientUserId == user.UserId))
            .OrderByDescending(x => x.RespondedAtUtc).ToListAsync(cancellationToken);
        var friends = new List<WorkspaceChatContactDto>();
        foreach (var request in accepted)
        {
            var friend = request.RequesterUserId == user.UserId ? request.RecipientUser : request.RequesterUser;
            var directGroupId = await FindDirectGroupId(user.UserId, friend.UserId, cancellationToken);
            if (directGroupId.HasValue) friends.Add(new WorkspaceChatContactDto(friend.UserId, friend.DisplayName, friend.UserName, request.RespondedAtUtc ?? request.CreatedAtUtc, directGroupId.Value));
        }
        return Ok(friends.OrderBy(x => x.DisplayName));
    }

    [HttpPost("contacts/requests")]
    public async Task<ActionResult<WorkspaceChatContactRequestDto>> CreateContactRequest(CreateWorkspaceChatContactRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var recipient = await db.TenantUsers.FirstOrDefaultAsync(x => x.UserId == request.RecipientUserId && x.IsActive != false && !x.IsBlocked && x.DeactivatedAtUtc == null && x.DeletedAtUtc == null, cancellationToken);
        if (recipient is null) return NotFound("The selected PristaTech account is unavailable.");
        if (recipient.UserId == user.UserId) return BadRequest("You cannot connect with your own account.");
        var low = Math.Min(user.UserId, recipient.UserId); var high = Math.Max(user.UserId, recipient.UserId);
        var item = await db.WorkspaceChatContactRequests.Include(x => x.RequesterUser).Include(x => x.RecipientUser).FirstOrDefaultAsync(x => x.PairUserIdLow == low && x.PairUserIdHigh == high, cancellationToken);
        if (item?.Status == "accepted") return Conflict("You are already connected.");
        if (item?.Status == "pending") return Ok(ToContactRequestDto(item, user.UserId));
        if (item is null)
        {
            item = new WorkspaceChatContactRequest { TenantId = user.TenantId, PairUserIdLow = low, PairUserIdHigh = high, RequesterUserId = user.UserId, RecipientUserId = recipient.UserId, Status = "pending", CreatedAtUtc = DateTime.UtcNow };
            db.WorkspaceChatContactRequests.Add(item);
        }
        else { item.TenantId = user.TenantId; item.RequesterUserId = user.UserId; item.RecipientUserId = recipient.UserId; item.Status = "pending"; item.CreatedAtUtc = DateTime.UtcNow; item.RespondedAtUtc = null; }
        try { await db.SaveChangesAsync(cancellationToken); }
        catch (DbUpdateException exception) when (IsUniqueConstraintViolation(exception))
        {
            db.Entry(item).State = EntityState.Detached;
            item = await db.WorkspaceChatContactRequests.Include(x => x.RequesterUser).Include(x => x.RecipientUser).FirstAsync(x => x.PairUserIdLow == low && x.PairUserIdHigh == high, cancellationToken);
        }
        if (db.Entry(item).Reference(x => x.RequesterUser).CurrentValue is null) await db.Entry(item).Reference(x => x.RequesterUser).LoadAsync(cancellationToken);
        if (db.Entry(item).Reference(x => x.RecipientUser).CurrentValue is null) await db.Entry(item).Reference(x => x.RecipientUser).LoadAsync(cancellationToken);
        await NotifyContactChanged(item, "created", cancellationToken);
        return Ok(ToContactRequestDto(item, user.UserId));
    }

    [HttpPost("contacts/requests/{requestId:long}/accept")]
    public async Task<ActionResult<WorkspaceChatContactRequestDto>> AcceptContactRequest(long requestId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        await using var transaction = db.Database.IsRelational() ? await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, cancellationToken) : null;
        var item = await db.WorkspaceChatContactRequests.Include(x => x.RequesterUser).Include(x => x.RecipientUser).FirstOrDefaultAsync(x => x.WorkspaceChatContactRequestId == requestId && x.RecipientUserId == user.UserId && x.Status == "pending", cancellationToken);
        if (item is null) return NotFound("The connection request is unavailable.");
        item.Status = "accepted"; item.RespondedAtUtc = DateTime.UtcNow;
        var direct = await EnsureDirectChat(item.RequesterUser, item.RecipientUser, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        if (transaction is not null) await transaction.CommitAsync(cancellationToken);
        await NotifyContactChanged(item, "accepted", cancellationToken, direct.groupId);
        return Ok(ToContactRequestDto(item, user.UserId, direct.groupId));
    }

    [HttpDelete("contacts/requests/{requestId:long}")]
    public async Task<IActionResult> DeclineContactRequest(long requestId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var item = await db.WorkspaceChatContactRequests.FirstOrDefaultAsync(x => x.WorkspaceChatContactRequestId == requestId && (x.RecipientUserId == user.UserId || x.RequesterUserId == user.UserId) && x.Status == "pending", cancellationToken);
        if (item is null) return NotFound(); item.Status = item.RequesterUserId == user.UserId ? "cancelled" : "declined"; item.RespondedAtUtc = DateTime.UtcNow; await db.SaveChangesAsync(cancellationToken); await NotifyContactChanged(item, item.Status, cancellationToken); return NoContent();
    }

    [HttpPost("assistant")]
    public async Task<ActionResult<WorkspaceChatAssistantDto>> Assistant(WorkspaceChatAssistantRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        var suppliedText = request.Text?.Trim();
        var entries = string.IsNullOrWhiteSpace(suppliedText)
            ? await db.WorkspaceChatMessages.AsNoTracking().Include(x => x.Sender)
                .Where(x => x.OrganizationGroupId == request.GroupId && x.DeliveredAtUtc != null && x.MessageType == "text" && !x.IsEndToEndEncrypted)
                .OrderByDescending(x => x.SentAtUtc).Take(60).OrderBy(x => x.SentAtUtc)
                .Select(x => $"{x.Sender.DisplayName}: {x.Body}").ToListAsync(cancellationToken)
            : suppliedText.Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).TakeLast(100).ToList();
        if (entries.Count == 0) return Ok(new WorkspaceChatAssistantDto("There is not enough conversation content to summarize yet.", [], [], ["Sounds good.", "I’ll follow up.", "Thanks for the update."]));
        var meaningful = entries.Where(x => x.Length > 3).ToList();
        var summaryLines = meaningful.TakeLast(8).Select(x => x.Length > 220 ? $"{x[..217]}..." : x).ToArray();
        var actionPattern = new Regex(@"\b(todo|action|need to|must|please|follow up|deadline|due|assign|will)\b", RegexOptions.IgnoreCase);
        var decisionPattern = new Regex(@"\b(decided|agreed|approved|confirmed|selected|we will|final)\b", RegexOptions.IgnoreCase);
        var actions = meaningful.Where(x => actionPattern.IsMatch(x)).TakeLast(8).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        var decisions = meaningful.Where(x => decisionPattern.IsMatch(x)).TakeLast(6).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        var last = meaningful.Last();
        var replies = last.Contains('?') ? new[] { "Yes, that works for me.", "I’ll check and get back to you.", "Could you share a little more detail?" } : new[] { "Thanks for the update.", "Understood — I’ll take care of it.", "Sounds good." };
        return Ok(new WorkspaceChatAssistantDto(string.Join("\n", summaryLines), actions, decisions, replies));
    }

    [HttpGet("automations")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatAutomationDto>>> GetAutomations([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanManageGroup(user, groupId, cancellationToken)) return Forbid();
        var items = await db.WorkspaceChatAutomations.AsNoTracking().Where(x => x.OrganizationGroupId == groupId && x.TenantId == user.TenantId)
            .OrderBy(x => x.Name).Select(x => new WorkspaceChatAutomationDto(x.WorkspaceChatAutomationId, x.OrganizationGroupId, x.Name, x.IsActive, x.CreatedAtUtc, null)).ToListAsync(cancellationToken);
        return Ok(items);
    }

    [HttpGet("audit")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatAuditEventDto>>> GetAudit([FromQuery] int groupId, [FromQuery] int take = 200, CancellationToken cancellationToken = default)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanManageGroup(user, groupId, cancellationToken)) return Forbid();
        var events = await db.WorkspaceChatAuditEvents.AsNoTracking().Where(x => x.OrganizationGroupId == groupId)
            .OrderByDescending(x => x.CreatedAtUtc).Take(Math.Clamp(take, 1, 1000))
            .Select(x => new WorkspaceChatAuditEventDto(x.WorkspaceChatAuditEventId, x.OrganizationGroupId, x.ActorUserId, x.WorkspaceChatMessageId, x.Action, x.Details, x.CreatedAtUtc)).ToListAsync(cancellationToken);
        return Ok(events);
    }

    [HttpGet("wiki")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatWikiPageDto>>> GetWiki([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var pages = await db.WorkspaceChatWikiPages.AsNoTracking().Include(x => x.UpdatedByUser)
            .Where(x => x.TenantId == user.TenantId && x.OrganizationGroupId == groupId).OrderBy(x => x.Title).ToListAsync(cancellationToken);
        return Ok(pages.Select(ToWikiDto));
    }

    [HttpPost("wiki")]
    public async Task<ActionResult<WorkspaceChatWikiPageDto>> SaveWiki(SaveWorkspaceChatWikiPageRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        if (!await CanPostToGroup(user, request.GroupId, cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "Only channel administrators can edit shared pages here.");
        var title = request.Title?.Trim() ?? string.Empty; var body = request.Body?.Trim() ?? string.Empty;
        if (title.Length is < 2 or > 160) return BadRequest("Wiki titles must be between 2 and 160 characters.");
        if (body.Length is < 1 or > 50000) return BadRequest("Wiki content must be between 1 and 50,000 characters.");
        WorkspaceChatWikiPage page;
        if (request.Id.HasValue)
        {
            var existingPage = await db.WorkspaceChatWikiPages.FirstOrDefaultAsync(x => x.WorkspaceChatWikiPageId == request.Id && x.TenantId == user.TenantId && x.OrganizationGroupId == request.GroupId, cancellationToken);
            if (existingPage is null) return NotFound("The shared page is unavailable.");
            page = existingPage;
            if (request.ExpectedVersion.HasValue && request.ExpectedVersion != page.Version) return Conflict("This page was updated by another member. Reload it before saving.");
            if (await db.WorkspaceChatWikiPages.AnyAsync(x => x.OrganizationGroupId == request.GroupId && x.Title == title && x.WorkspaceChatWikiPageId != page.WorkspaceChatWikiPageId, cancellationToken)) return Conflict("A shared page with this title already exists.");
            page.Title = title; page.Body = body; page.Version += 1; page.UpdatedByUserId = user.UserId; page.UpdatedAtUtc = DateTime.UtcNow;
        }
        else
        {
            if (await db.WorkspaceChatWikiPages.AnyAsync(x => x.OrganizationGroupId == request.GroupId && x.Title == title, cancellationToken)) return Conflict("A shared page with this title already exists.");
            page = new WorkspaceChatWikiPage { TenantId = user.TenantId, OrganizationGroupId = request.GroupId, Title = title, Body = body, Version = 1, UpdatedByUserId = user.UserId, CreatedAtUtc = DateTime.UtcNow, UpdatedAtUtc = DateTime.UtcNow };
            db.WorkspaceChatWikiPages.Add(page);
        }
        await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, request.GroupId, request.Id.HasValue ? "wiki.updated" : "wiki.created", null, title, cancellationToken);
        return Ok(new WorkspaceChatWikiPageDto(page.WorkspaceChatWikiPageId, page.OrganizationGroupId, page.Title, page.Body, page.Version, user.UserId, user.DisplayName, page.CreatedAtUtc, page.UpdatedAtUtc));
    }

    [HttpDelete("wiki/{pageId:long}")]
    public async Task<IActionResult> DeleteWiki(long pageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var page = await db.WorkspaceChatWikiPages.FirstOrDefaultAsync(x => x.WorkspaceChatWikiPageId == pageId && x.TenantId == user.TenantId, cancellationToken); if (page is null) return NotFound();
        if (!await CanManageGroup(user, page.OrganizationGroupId, cancellationToken)) return Forbid();
        db.WorkspaceChatWikiPages.Remove(page); await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, page.OrganizationGroupId, "wiki.deleted", null, page.Title, cancellationToken); return NoContent();
    }

    [HttpPost("automations")]
    public async Task<ActionResult<WorkspaceChatAutomationDto>> CreateAutomation(CreateWorkspaceChatAutomationRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanManageGroup(user, request.GroupId, cancellationToken)) return Forbid();
        if (await db.OrganizationGroups.AsNoTracking().AnyAsync(x => x.OrganizationGroupId == request.GroupId && x.RequireEndToEndEncryption, cancellationToken)) return Conflict("Content-reading webhooks are unavailable in end-to-end encrypted conversations.");
        var name = request.Name?.Trim() ?? string.Empty;
        if (name.Length is < 2 or > 120) return BadRequest("Automation name must be between 2 and 120 characters.");
        if (await db.WorkspaceChatAutomations.AnyAsync(x => x.OrganizationGroupId == request.GroupId && x.Name == name, cancellationToken)) return Conflict("An automation with this name already exists.");
        var secret = Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
        var automation = new WorkspaceChatAutomation { TenantId = user.TenantId, OrganizationGroupId = request.GroupId, CreatedByUserId = user.UserId, Name = name, SecretHash = HashSecret(secret), IsActive = true, CreatedAtUtc = DateTime.UtcNow };
        db.WorkspaceChatAutomations.Add(automation); await db.SaveChangesAsync(cancellationToken);
        await RecordAudit(user, request.GroupId, "automation.created", null, name, cancellationToken);
        var webhookUrl = $"{Request.Scheme}://{Request.Host}/api/workspace-chat/webhooks/{automation.WorkspaceChatAutomationId}/{secret}";
        return Ok(new WorkspaceChatAutomationDto(automation.WorkspaceChatAutomationId, request.GroupId, name, true, automation.CreatedAtUtc, webhookUrl));
    }

    [HttpDelete("automations/{automationId:long}")]
    public async Task<IActionResult> DeleteAutomation(long automationId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var automation = await db.WorkspaceChatAutomations.FirstOrDefaultAsync(x => x.WorkspaceChatAutomationId == automationId && x.TenantId == user.TenantId, cancellationToken);
        if (automation is null) return NotFound();
        if (!await CanManageGroup(user, automation.OrganizationGroupId, cancellationToken)) return Forbid();
        db.WorkspaceChatAutomations.Remove(automation); await db.SaveChangesAsync(cancellationToken);
        await RecordAudit(user, automation.OrganizationGroupId, "automation.deleted", null, automation.Name, cancellationToken);
        return NoContent();
    }

    [AllowAnonymous, HttpPost("webhooks/{automationId:long}/{secret}")]
    public async Task<IActionResult> ReceiveWebhook(long automationId, string secret, WorkspaceChatWebhookRequest request, CancellationToken cancellationToken)
    {
        var automation = await db.WorkspaceChatAutomations.Include(x => x.CreatedByUser).Include(x => x.Group).FirstOrDefaultAsync(x => x.WorkspaceChatAutomationId == automationId && x.IsActive, cancellationToken);
        if (automation is null || !CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(automation.SecretHash), Encoding.UTF8.GetBytes(HashSecret(secret)))) return Unauthorized();
        if (automation.Group.RequireEndToEndEncryption) return Conflict("This webhook cannot read or create content in an end-to-end encrypted conversation.");
        var text = request.Text?.Trim() ?? string.Empty;
        if (text.Length is < 1 or > 3800) return BadRequest("Webhook text must be between 1 and 3800 characters.");
        var message = NewMessage(automation.CreatedByUser, automation.OrganizationGroupId, $"🤖 {automation.Name}: {text}", "text");
        db.WorkspaceChatMessages.Add(message); await db.SaveChangesAsync(cancellationToken);
        var dto = ToDto(message, 0, automation.CreatedByUser.DisplayName, automation.CreatedByUser.FirstName, automation.CreatedByUser.LastName);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(automation.OrganizationGroupId)).SendAsync("MessageCreated", dto, cancellationToken);
        return Accepted();
    }

    [HttpGet]
    public async Task<ActionResult<WorkspaceChatMessagePageDto>> Get([FromQuery] int groupId, [FromQuery] string? search, [FromQuery] string? cursor, [FromQuery] int pageSize = 50, CancellationToken cancellationToken = default)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();

        var preference = await db.WorkspaceChatPreferences.AsNoTracking()
            .FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.UserId == user.UserId, cancellationToken);
        var blockedUserIds = await db.WorkspaceChatBlocks.AsNoTracking().Where(x => x.UserId == user.UserId)
            .Select(x => x.BlockedUserId).ToListAsync(cancellationToken);
        var joinedAtUtc = await MessageVisibilityStart(user, groupId, cancellationToken);

        var query = db.WorkspaceChatMessages.AsNoTracking()
            .Include(x => x.Sender)
            .Include(x => x.Reactions)
            .Include(x => x.ReadReceipts)
            .Include(x => x.Stars)
            .Include(x => x.Poll).ThenInclude(x => x!.Options).ThenInclude(x => x.Votes)
            .Include(x => x.Task)
            .Include(x => x.EncryptedEnvelopes)
            .Include(x => x.Deletions)
            .Include(x => x.Saves)
            .Where(x => x.OrganizationGroupId == groupId && !blockedUserIds.Contains(x.SenderUserId) &&
                !x.Deletions.Any(deletion => deletion.UserId == user.UserId) &&
                (x.DeliveredAtUtc != null || x.SenderUserId == user.UserId ||
                 (x.MessageType == "call" && x.CallStatus != null && x.CallStatus.Contains("|scheduled"))));
        if (joinedAtUtc.HasValue) query = query.Where(x => x.SentAtUtc >= joinedAtUtc.Value);
        if (preference?.ClearBeforeUtc is not null) query = query.Where(x => x.SentAtUtc > preference.ClearBeforeUtc);
        if (preference?.DisappearingMessagesHours is > 0)
        {
            var visibleAfterUtc = DateTime.UtcNow.AddHours(-preference.DisappearingMessagesHours.Value);
            query = query.Where(x => x.SentAtUtc > visibleAfterUtc);
        }
        var term = search?.Trim();
        if (!string.IsNullOrWhiteSpace(term))
        {
            query = query.Where(x => x.Body.Contains(term) || (x.AttachmentName != null && x.AttachmentName.Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(cursor))
        {
            if (!TryDecodeMessageCursor(cursor, out var cursorSentAtUtc, out var cursorId)) return BadRequest("The message cursor is invalid.");
            query = query.Where(x => x.SentAtUtc < cursorSentAtUtc || (x.SentAtUtc == cursorSentAtUtc && x.WorkspaceChatMessageId < cursorId));
        }

        pageSize = Math.Clamp(pageSize, 20, 100);
        var messages = await query
            .OrderByDescending(x => x.SentAtUtc).ThenByDescending(x => x.WorkspaceChatMessageId)
            .Take(pageSize + 1)
            .ToListAsync(cancellationToken);
        var hasMore = messages.Count > pageSize;
        if (hasMore) messages.RemoveAt(messages.Count - 1);
        messages.Reverse();
        var nextCursor = hasMore && messages.Count > 0 ? EncodeMessageCursor(messages[0]) : null;
        return Ok(new WorkspaceChatMessagePageDto(messages.Select(x => ToDto(x, user.UserId)).ToArray(), nextCursor, hasMore));
    }

    [HttpGet("{messageId:long}/context")]
    public async Task<ActionResult<WorkspaceChatMessagePageDto>> GetMessageContext(long messageId, [FromQuery] int radius = 40, CancellationToken cancellationToken = default)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var target = await db.WorkspaceChatMessages.AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (target is null) return NotFound();
        if (!await CanAccessGroup(user, target.OrganizationGroupId, cancellationToken)) return Forbid();
        var preference = await db.WorkspaceChatPreferences.AsNoTracking().FirstOrDefaultAsync(x => x.OrganizationGroupId == target.OrganizationGroupId && x.UserId == user.UserId, cancellationToken);
        var blockedUserIds = await db.WorkspaceChatBlocks.AsNoTracking().Where(x => x.UserId == user.UserId).Select(x => x.BlockedUserId).ToListAsync(cancellationToken);
        var joinedAtUtc = await MessageVisibilityStart(user, target.OrganizationGroupId, cancellationToken);
        var visible = MessageWithDetails().AsNoTracking().Where(x => x.OrganizationGroupId == target.OrganizationGroupId && !blockedUserIds.Contains(x.SenderUserId) && !x.Deletions.Any(d => d.UserId == user.UserId) && (x.DeliveredAtUtc != null || x.SenderUserId == user.UserId || (x.MessageType == "call" && x.CallStatus != null && x.CallStatus.Contains("|scheduled"))));
        if (joinedAtUtc.HasValue) visible = visible.Where(x => x.SentAtUtc >= joinedAtUtc.Value);
        if (preference?.ClearBeforeUtc is not null) visible = visible.Where(x => x.SentAtUtc > preference.ClearBeforeUtc);
        if (preference?.DisappearingMessagesHours is > 0) { var afterUtc = DateTime.UtcNow.AddHours(-preference.DisappearingMessagesHours.Value); visible = visible.Where(x => x.SentAtUtc > afterUtc); }
        if (!await visible.AnyAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken)) return NotFound();
        radius = Math.Clamp(radius, 10, 75);
        var before = await visible.Where(x => x.SentAtUtc < target.SentAtUtc || (x.SentAtUtc == target.SentAtUtc && x.WorkspaceChatMessageId < messageId)).OrderByDescending(x => x.SentAtUtc).ThenByDescending(x => x.WorkspaceChatMessageId).Take(radius).ToListAsync(cancellationToken);
        before.Reverse();
        var after = await visible.Where(x => x.SentAtUtc > target.SentAtUtc || (x.SentAtUtc == target.SentAtUtc && x.WorkspaceChatMessageId >= messageId)).OrderBy(x => x.SentAtUtc).ThenBy(x => x.WorkspaceChatMessageId).Take(radius + 1).ToListAsync(cancellationToken);
        var items = before.Concat(after).DistinctBy(x => x.WorkspaceChatMessageId).ToList();
        var hasMore = await visible.AnyAsync(x => x.SentAtUtc < items[0].SentAtUtc || (x.SentAtUtc == items[0].SentAtUtc && x.WorkspaceChatMessageId < items[0].WorkspaceChatMessageId), cancellationToken);
        return Ok(new WorkspaceChatMessagePageDto(items.Select(x => ToDto(x, user.UserId)).ToArray(), hasMore ? EncodeMessageCursor(items[0]) : null, hasMore));
    }

    [HttpGet("search")]
    public async Task<ActionResult<WorkspaceChatSearchPageDto>> Search([FromQuery] string? query, [FromQuery] long? senderUserId, [FromQuery] DateTime? fromUtc, [FromQuery] DateTime? toUtc, [FromQuery] string? fileType, [FromQuery] bool? hasLinks, [FromQuery] bool? hasMentions, [FromQuery] bool? hasReactions, [FromQuery] int? groupId, [FromQuery] string? cursor, [FromQuery] int pageSize = 50, CancellationToken cancellationToken = default)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var accessibleGroupIds = await db.OrganizationGroups.AsNoTracking().Where(group => group.IsActive != false &&
            (group.CreatedByUserId == user.UserId || group.OwnerUserId == user.UserId || db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == group.OrganizationGroupId && member.TenantUserId == user.UserId && member.IsActive != false)))
            .Select(x => x.OrganizationGroupId).ToListAsync(cancellationToken);
        if (groupId.HasValue)
        {
            if (!accessibleGroupIds.Contains(groupId.Value) && !await CanAccessGroup(user, groupId.Value, cancellationToken)) return Forbid();
            accessibleGroupIds = [groupId.Value];
        }
        var blockedUserIds = await db.WorkspaceChatBlocks.AsNoTracking().Where(x => x.UserId == user.UserId).Select(x => x.BlockedUserId).ToListAsync(cancellationToken);
        var messages = MessageWithDetails().AsNoTracking().Where(x => accessibleGroupIds.Contains(x.OrganizationGroupId) && !x.IsEndToEndEncrypted && !blockedUserIds.Contains(x.SenderUserId) && !x.Deletions.Any(d => d.UserId == user.UserId) && (x.DeliveredAtUtc != null || x.SenderUserId == user.UserId) &&
            db.OrganizationGroups.Any(group => group.OrganizationGroupId == x.OrganizationGroupId && (group.CreatedByUserId == user.UserId || group.OwnerUserId == user.UserId ||
                db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == x.OrganizationGroupId && member.TenantUserId == user.UserId && member.IsActive != false && (member.ChatHistoryVisibleFromUtc == null || x.SentAtUtc >= member.ChatHistoryVisibleFromUtc)))) &&
            !db.WorkspaceChatPreferences.Any(preference => preference.OrganizationGroupId == x.OrganizationGroupId && preference.UserId == user.UserId && preference.ClearBeforeUtc != null && x.SentAtUtc <= preference.ClearBeforeUtc));
        var term = query?.Trim();
        if (!string.IsNullOrWhiteSpace(term)) messages = messages.Where(x => !x.IsEndToEndEncrypted && (x.Body.Contains(term) || (x.AttachmentName != null && x.AttachmentName.Contains(term))));
        if (senderUserId.HasValue) messages = messages.Where(x => x.SenderUserId == senderUserId.Value);
        if (fromUtc.HasValue) messages = messages.Where(x => x.SentAtUtc >= fromUtc.Value);
        if (toUtc.HasValue) messages = messages.Where(x => x.SentAtUtc <= toUtc.Value);
        if (!string.IsNullOrWhiteSpace(fileType))
        {
            var normalizedType = fileType.Trim().ToLowerInvariant();
            messages = normalizedType == "links" ? messages.Where(x => !x.IsEndToEndEncrypted && (x.Body.Contains("http://") || x.Body.Contains("https://"))) : messages.Where(x => x.MessageType == normalizedType);
        }
        if (hasLinks == true) messages = messages.Where(x => !x.IsEndToEndEncrypted && (x.Body.Contains("http://") || x.Body.Contains("https://")));
        if (hasMentions == true) messages = messages.Where(x => !x.IsEndToEndEncrypted && x.Body.Contains("@"));
        if (hasReactions == true) messages = messages.Where(x => x.Reactions.Any());
        if (!string.IsNullOrWhiteSpace(cursor))
        {
            if (!TryDecodeMessageCursor(cursor, out var cursorSentAtUtc, out var cursorId)) return BadRequest("The search cursor is invalid.");
            messages = messages.Where(x => x.SentAtUtc < cursorSentAtUtc || (x.SentAtUtc == cursorSentAtUtc && x.WorkspaceChatMessageId < cursorId));
        }
        pageSize = Math.Clamp(pageSize, 20, 100);
        var found = await messages.OrderByDescending(x => x.SentAtUtc).ThenByDescending(x => x.WorkspaceChatMessageId).Take(pageSize + 1).ToListAsync(cancellationToken);
        var hasMore = found.Count > pageSize; if (hasMore) found.RemoveAt(found.Count - 1);
        var groupNames = await db.OrganizationGroups.AsNoTracking().Where(x => accessibleGroupIds.Contains(x.OrganizationGroupId)).ToDictionaryAsync(x => x.OrganizationGroupId, x => x.Name, cancellationToken);
        var results = found.Select(x => new WorkspaceChatSearchResultDto(ToDto(x, user.UserId), groupNames.GetValueOrDefault(x.OrganizationGroupId, "Conversation"))).ToArray();
        return Ok(new WorkspaceChatSearchPageDto(results, hasMore && found.Count > 0 ? EncodeMessageCursor(found[^1]) : null, hasMore));
    }

    [HttpGet("{messageId:long}")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> GetMessage(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var message = await MessageWithDetails().AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound();
        if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        var joinedAtUtc = await MessageVisibilityStart(user, message.OrganizationGroupId, cancellationToken);
        if (joinedAtUtc.HasValue && message.SentAtUtc < joinedAtUtc.Value) return NotFound();
        if (message.DeliveredAtUtc is null && message.SenderUserId != user.UserId) return NotFound();
        if (await db.WorkspaceChatBlocks.AnyAsync(x => x.UserId == user.UserId && x.BlockedUserId == message.SenderUserId, cancellationToken)) return NotFound();
        return Ok(ToDto(message, user.UserId));
    }

    [HttpGet("{messageId:long}/thread")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatMessageDto>>> GetThread(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var root = await db.WorkspaceChatMessages.AsNoTracking().Where(x => x.WorkspaceChatMessageId == messageId)
            .Select(x => new { x.WorkspaceChatMessageId, x.OrganizationGroupId }).FirstOrDefaultAsync(cancellationToken);
        if (root is null) return NotFound();
        if (!await CanAccessGroup(user, root.OrganizationGroupId, cancellationToken)) return Forbid();
        var preference = await db.WorkspaceChatPreferences.AsNoTracking().FirstOrDefaultAsync(x => x.OrganizationGroupId == root.OrganizationGroupId && x.UserId == user.UserId, cancellationToken);
        var blockedUserIds = await db.WorkspaceChatBlocks.AsNoTracking().Where(x => x.UserId == user.UserId).Select(x => x.BlockedUserId).ToListAsync(cancellationToken);
        var joinedAtUtc = await MessageVisibilityStart(user, root.OrganizationGroupId, cancellationToken);
        var visible = db.WorkspaceChatMessages.AsNoTracking().Where(x => x.OrganizationGroupId == root.OrganizationGroupId && !blockedUserIds.Contains(x.SenderUserId) && (x.DeliveredAtUtc != null || x.SenderUserId == user.UserId));
        if (joinedAtUtc.HasValue) visible = visible.Where(x => x.SentAtUtc >= joinedAtUtc.Value);
        if (preference?.ClearBeforeUtc is not null) visible = visible.Where(x => x.SentAtUtc > preference.ClearBeforeUtc);
        if (preference?.DisappearingMessagesHours is > 0) { var after = DateTime.UtcNow.AddHours(-preference.DisappearingMessagesHours.Value); visible = visible.Where(x => x.SentAtUtc > after); }
        var links = await visible.Select(x => new { x.WorkspaceChatMessageId, x.ReplyToMessageId }).ToListAsync(cancellationToken);
        if (links.All(x => x.WorkspaceChatMessageId != messageId)) return NotFound();
        var included = new HashSet<long> { messageId }; var changed = true;
        while (changed) { changed = false; foreach (var link in links) if (link.ReplyToMessageId.HasValue && included.Contains(link.ReplyToMessageId.Value) && included.Add(link.WorkspaceChatMessageId)) changed = true; }
        var messages = await MessageWithDetails().AsNoTracking().Where(x => included.Contains(x.WorkspaceChatMessageId)).OrderBy(x => x.SentAtUtc).ToListAsync(cancellationToken);
        return Ok(messages.Select(x => ToDto(x, user.UserId)));
    }

    [HttpPost("{messageId:long}/read")]
    public async Task<IActionResult> MarkRead(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        var message = await db.WorkspaceChatMessages.FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound();
        if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        var readReceiptsEnabled = await db.WorkspaceChatUserSettings.AsNoTracking().Where(x => x.UserId == user.UserId).Select(x => (bool?)x.SendReadReceipts).FirstOrDefaultAsync(cancellationToken) ?? true;
        if (readReceiptsEnabled && message.SenderUserId != user.UserId && !await db.WorkspaceChatReadReceipts.AnyAsync(x => x.WorkspaceChatMessageId == messageId && x.UserId == user.UserId, cancellationToken))
        {
            db.WorkspaceChatReadReceipts.Add(new WorkspaceChatReadReceipt { WorkspaceChatMessageId = messageId, UserId = user.UserId, ReadAtUtc = DateTime.UtcNow });
            message.IsRead = true;
            await db.SaveChangesAsync(cancellationToken);
            var readCount = await db.WorkspaceChatReadReceipts.CountAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
            await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId))
                .SendAsync("MessageRead", new { messageId, userId = user.UserId, readCount }, cancellationToken);
        }
        return NoContent();
    }

    [HttpPut("{messageId:long}")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> Update(long messageId, UpdateWorkspaceChatMessageRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        var message = await MessageWithDetails().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound();
        if (message.SenderUserId != user.UserId) return Forbid();
        if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        if (message.MessageType is not ("text" or "location")) return BadRequest("Only text and live-location messages can be edited.");
        var body = request.Body ?? string.Empty;
        var replacementEnvelopes = request.EncryptedEnvelopes?.ToArray() ?? [];
        var encryptedEdit = request.EncryptionEpochId.HasValue || !string.IsNullOrWhiteSpace(request.EncryptedPayload) || !string.IsNullOrWhiteSpace(request.EncryptionNonce) || replacementEnvelopes.Length > 0;
        if (encryptedEdit && replacementEnvelopes.Length == 0 && (!IsValidBase64(request.EncryptedPayload, 1, MaxEncryptedMessageBytes) || !IsValidBase64(request.EncryptionNonce, 12, 32) || request.EncryptedPayloadVersion < 1)) return BadRequest("Encrypted messages require a replacement encrypted payload or device envelopes.");
        if (encryptedEdit && replacementEnvelopes.Length == 0 && (!request.EncryptionEpochId.HasValue || !await db.WorkspaceChatEncryptionEpochs.AsNoTracking().AnyAsync(x => x.WorkspaceChatEncryptionEpochId == request.EncryptionEpochId && x.OrganizationGroupId == message.OrganizationGroupId && x.RetiredAtUtc == null, cancellationToken))) return Conflict("The conversation encryption key changed. Refresh keys and try again.");
        if (replacementEnvelopes.Length > 0)
        {
            var memberIds = await db.OrganizationGroupMembers.AsNoTracking().Where(x => x.OrganizationGroupId == message.OrganizationGroupId && x.IsActive != false).Select(x => x.TenantUserId).ToListAsync(cancellationToken);
            var keyRows = await db.WorkspaceChatDeviceEncryptionKeys.AsNoTracking().Where(x => memberIds.Contains(x.UserId) && x.RevokedAtUtc == null).ToListAsync(cancellationToken);
            var keys = DistinctDeviceKeys(keyRows);
            if (replacementEnvelopes.Length != keys.Count || replacementEnvelopes.Any(x => !keys.TryGetValue(x.RecipientDeviceKeyId, out var key) || key.UserId != x.RecipientUserId || !IsValidEncryptedEnvelope(x))) return BadRequest("Provide one valid encrypted envelope for every participant device.");
        }
        if (string.IsNullOrWhiteSpace(body)) return BadRequest("Message cannot be empty.");
        if (!encryptedEdit && new StringInfo(body).LengthInTextElements > MaxStandardMessageLength) return BadRequest($"Standard messages cannot exceed {MaxStandardMessageLength:N0} characters.");
        db.WorkspaceChatMessageEditVersions.Add(new WorkspaceChatMessageEditVersion { WorkspaceChatMessageId = messageId, EditedByUserId = user.UserId, EncryptionEpochId = message.EncryptionEpochId, EncryptedPayload = message.EncryptedPayload, EncryptionNonce = message.EncryptionNonce, LegacyBody = message.IsEndToEndEncrypted ? null : message.Body, EditedAtUtc = DateTime.UtcNow });
        message.Body = encryptedEdit ? "End-to-end encrypted message" : body;
        if (encryptedEdit)
        {
            message.IsEndToEndEncrypted = true;
            message.EncryptionEpochId = request.EncryptionEpochId; message.EncryptedPayload = request.EncryptedPayload; message.EncryptionNonce = request.EncryptionNonce; message.EncryptedPayloadVersion = request.EncryptedPayloadVersion;
            if (replacementEnvelopes.Length > 0) { message.EncryptionEpochId = null; db.WorkspaceChatEncryptedEnvelopes.RemoveRange(message.EncryptedEnvelopes); message.EncryptedEnvelopes = replacementEnvelopes.Select(x => new WorkspaceChatEncryptedEnvelope { RecipientUserId = x.RecipientUserId, RecipientDeviceKeyId = x.RecipientDeviceKeyId, Ciphertext = x.Ciphertext, Iv = x.Iv, WrappedKey = x.WrappedKey, EphemeralPublicKeyJwk = x.EphemeralPublicKeyJwk }).ToList(); }
            else if (message.EncryptedEnvelopes.Count > 0) { db.WorkspaceChatEncryptedEnvelopes.RemoveRange(message.EncryptedEnvelopes); message.EncryptedEnvelopes.Clear(); }
        }
        else
        {
            message.IsEndToEndEncrypted = false;
            message.EncryptionEpochId = null; message.EncryptedPayload = null; message.EncryptionNonce = null; message.EncryptedPayloadVersion = 0; message.EncryptedAttachmentMetadata = null;
            if (message.EncryptedEnvelopes.Count > 0) { db.WorkspaceChatEncryptedEnvelopes.RemoveRange(message.EncryptedEnvelopes); message.EncryptedEnvelopes.Clear(); }
        }
        if (message.MessageType == "location" && encryptedEdit)
        {
            message.AttachmentUrl = null;
        }
        else if (message.MessageType == "location" && !string.IsNullOrWhiteSpace(request.AttachmentUrl))
        {
            if (!Uri.TryCreate(request.AttachmentUrl.Trim(), UriKind.Absolute, out var locationUri) || locationUri.Scheme != Uri.UriSchemeHttps || locationUri.Host is not ("www.openstreetmap.org" or "openstreetmap.org"))
                return BadRequest("The live-location URL is invalid.");
            message.AttachmentUrl = locationUri.ToString();
        }
        message.EditedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        await RecordAudit(user, message.OrganizationGroupId, "message.edited", message.WorkspaceChatMessageId, null, cancellationToken);
        var dto = ToDto(message, user.UserId);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId))
            .SendAsync("MessageUpdated", dto, cancellationToken);
        return Ok(dto);
    }

    [HttpDelete("{messageId:long}")]
    public async Task<IActionResult> Delete(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        var message = await MessageWithDetails().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound();
        if (message.SenderUserId != user.UserId) return Forbid();
        if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        message.IsTombstoned = true; message.TombstonedAtUtc = DateTime.UtcNow; message.TombstonedByUserId = user.UserId; message.TombstoneReason = "deleted-by-author";
        message.Body = "This message was deleted"; message.EncryptedPayload = null; message.EncryptionNonce = null; message.EncryptedAttachmentMetadata = null; message.AttachmentName = null;
        db.WorkspaceChatEncryptedEnvelopes.RemoveRange(message.EncryptedEnvelopes);
        await db.SaveChangesAsync(cancellationToken);
        await RecordAudit(user, message.OrganizationGroupId, "message.tombstoned", messageId, message.MessageType, cancellationToken);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId))
            .SendAsync("MessageUpdated", ToDto(message, user.UserId), cancellationToken);
        return NoContent();
    }

    [HttpPost("{messageId:long}/pin")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> TogglePin(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        var message = await MessageWithDetails().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound();
        if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        if (!await HasGroupPermission(user, message.OrganizationGroupId, "pin", cancellationToken)) return Forbid();
        message.IsPinned = !message.IsPinned;
        await db.SaveChangesAsync(cancellationToken);
        var dto = ToDto(message, user.UserId);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId)).SendAsync("MessageUpdated", dto, cancellationToken);
        return Ok(dto);
    }

    [HttpGet("{messageId:long}/reactions")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatReactionParticipantDto>>> GetReactionParticipants(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        var message = await db.WorkspaceChatMessages.AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound();
        if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        var visibleFrom = await MessageVisibilityStart(user, message.OrganizationGroupId, cancellationToken);
        if (visibleFrom.HasValue && message.SentAtUtc < visibleFrom.Value) return NotFound();
        if (message.IsTombstoned || (message.ExpiresAtUtc.HasValue && message.ExpiresAtUtc <= DateTime.UtcNow)) return NotFound();
        if (message.DeliveredAtUtc is null && message.SenderUserId != user.UserId) return NotFound();
        if (await db.WorkspaceChatBlocks.AnyAsync(x => x.UserId == user.UserId && x.BlockedUserId == message.SenderUserId, cancellationToken)) return NotFound();
        if (await db.WorkspaceChatMessageDeletions.AnyAsync(x => x.WorkspaceChatMessageId == messageId && x.UserId == user.UserId, cancellationToken)) return NotFound();
        var preference = await db.WorkspaceChatPreferences.AsNoTracking().FirstOrDefaultAsync(x => x.OrganizationGroupId == message.OrganizationGroupId && x.UserId == user.UserId, cancellationToken);
        if (preference?.ClearBeforeUtc is not null && message.SentAtUtc <= preference.ClearBeforeUtc) return NotFound();
        if (preference?.DisappearingMessagesHours is > 0 && message.SentAtUtc <= DateTime.UtcNow.AddHours(-preference.DisappearingMessagesHours.Value)) return NotFound();
        return Ok(await db.WorkspaceChatReactions.AsNoTracking().Where(x => x.WorkspaceChatMessageId == messageId)
            .OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.WorkspaceChatReactionId)
            .Select(x => new WorkspaceChatReactionParticipantDto(x.UserId, x.User.DisplayName, x.Emoji)).ToArrayAsync(cancellationToken));
    }

    [HttpPost("{messageId:long}/reactions")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> ToggleReaction(long messageId, WorkspaceChatReactionRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        var emoji = request.Emoji?.Trim() ?? string.Empty;
        if (emoji.Length == 0 || emoji.Length > 16) return BadRequest("Choose a valid reaction.");
        var message = await MessageWithDetails().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound();
        if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        var existing = message.Reactions.FirstOrDefault(x => x.UserId == user.UserId && x.Emoji == emoji);
        if (existing is null && !request.RemoveOnly)
        {
            message.Reactions.Add(new WorkspaceChatReaction { UserId = user.UserId, Emoji = emoji, CreatedAtUtc = DateTime.UtcNow });
        }
        else if (existing is not null)
        {
            db.WorkspaceChatReactions.Remove(existing);
        }
        await db.SaveChangesAsync(cancellationToken);
        var dto = ToDto(message, user.UserId);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId)).SendAsync("MessageUpdated", dto, cancellationToken);
        return Ok(dto);
    }

    [HttpPost("{messageId:long}/star")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> ToggleStar(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        var message = await MessageWithDetails().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound();
        if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        var existing = message.Stars.FirstOrDefault(x => x.UserId == user.UserId);
        if (existing is null) message.Stars.Add(new WorkspaceChatStar { UserId = user.UserId, CreatedAtUtc = DateTime.UtcNow });
        else db.WorkspaceChatStars.Remove(existing);
        await db.SaveChangesAsync(cancellationToken);
        return Ok(ToDto(message, user.UserId));
    }

    [HttpPost("{messageId:long}/forward")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> Forward(long messageId, ForwardWorkspaceChatMessageRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var source = await MessageWithDetails().AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (source is null) return NotFound();
        if (!await CanAccessGroup(user, source.OrganizationGroupId, cancellationToken) || !await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        if (source.IsEndToEndEncrypted) return BadRequest("Secret messages cannot be forwarded.");
        if (!await CanPostToGroup(user, request.GroupId, cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "You do not have permission to send messages in this group.");
        if (source.MessageType is ("image" or "gif" or "sticker" or "emoji" or "file" or "audio" or "voice" or "video") && !await HasGroupPermission(user, request.GroupId, "media", cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "You do not have permission to send media here.");
        if (source.MessageType is "poll" or "task") return BadRequest("Polls and tasks cannot be forwarded; create a new one in the destination group.");
        var forwarded = NewMessage(user, request.GroupId, source.Body, source.MessageType);
        forwarded.TenantId = await GroupTenantId(request.GroupId, cancellationToken) ?? user.TenantId;
        forwarded.CallType = source.CallType; forwarded.CallStatus = source.CallStatus; forwarded.AttachmentName = source.AttachmentName;
        forwarded.AttachmentSizeBytes = source.AttachmentSizeBytes; forwarded.AttachmentMimeType = source.AttachmentMimeType;
        forwarded.AttachmentDurationSeconds = source.AttachmentDurationSeconds; forwarded.AttachmentWidth = source.AttachmentWidth;
        forwarded.AttachmentHeight = source.AttachmentHeight; forwarded.ThumbnailUrl = source.ThumbnailUrl;
        if (!string.IsNullOrWhiteSpace(source.AttachmentUrl))
        {
            var sourceFileName = Path.GetFileName(new Uri(source.AttachmentUrl, UriKind.RelativeOrAbsolute).IsAbsoluteUri
                ? new Uri(source.AttachmentUrl).AbsolutePath : source.AttachmentUrl.Split('?', 2)[0]);
            var sourcePath = Path.Combine(environment.ContentRootPath, "App_Data", "workspace-chat", source.TenantId.ToString(), source.OrganizationGroupId.ToString(), sourceFileName);
            if (System.IO.File.Exists(sourcePath))
            {
                var destinationDirectory = Path.Combine(environment.ContentRootPath, "App_Data", "workspace-chat", forwarded.TenantId.ToString(), request.GroupId.ToString());
                Directory.CreateDirectory(destinationDirectory);
                var destinationName = $"{Guid.NewGuid():N}{Path.GetExtension(sourceFileName)}";
                System.IO.File.Copy(sourcePath, Path.Combine(destinationDirectory, destinationName));
                forwarded.AttachmentUrl = $"/api/workspace-chat/files/{destinationName}?groupId={request.GroupId}";
            }
        }
        if (source.MessageType == "location") forwarded.AttachmentUrl = source.AttachmentUrl;
        if (!string.IsNullOrWhiteSpace(forwarded.AttachmentUrl) && source.MessageType is "image" or "file" or "audio" or "video")
        {
            forwarded.FileThreadId = Guid.NewGuid(); forwarded.FileVersion = 1;
        }
        db.WorkspaceChatMessages.Add(forwarded); await db.SaveChangesAsync(cancellationToken);
        var dto = ToDto(forwarded, user.UserId, user.DisplayName, user.FirstName, user.LastName);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(request.GroupId)).SendAsync("MessageCreated", dto, cancellationToken);
        return Ok(dto);
    }

    [HttpGet("preferences")]
    public async Task<ActionResult<WorkspaceChatPreferenceDto>> GetPreferences([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var preference = await db.WorkspaceChatPreferences.AsNoTracking().FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.UserId == user.UserId, cancellationToken);
        return Ok(ToPreferenceDto(preference));
    }

    [HttpGet("preferences/all")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatConversationPreferenceDto>>> GetAllPreferences(CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        var preferences = await db.WorkspaceChatPreferences.AsNoTracking()
            .Where(x => x.TenantId == user.TenantId && x.UserId == user.UserId)
            .Select(x => new WorkspaceChatConversationPreferenceDto(x.OrganizationGroupId, x.IsMuted, x.IsArchived, x.IsPinned, x.ClearBeforeUtc, x.DisappearingMessagesHours, x.NotificationLevel, x.NotificationSound, x.ShowNotificationPreview, x.BusinessLabel, x.IsHidden, x.IsDeletedLocally, x.MarkedUnreadAtUtc, x.UnreadFromMessageId, x.Theme, x.Wallpaper, x.MediaAutoDownload, x.MediaVisible, x.IsChatLocked))
            .ToListAsync(cancellationToken);
        return Ok(preferences);
    }

    [HttpPut("preferences")]
    public async Task<ActionResult<WorkspaceChatPreferenceDto>> UpdatePreferences([FromQuery] int groupId, UpdateWorkspaceChatPreferenceRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        if (request.DisappearingMessagesHours is < 0 or > 8760) return BadRequest("Disappearing messages must be between 1 hour and 1 year, or 0 to disable.");
        var notificationLevel = request.NotificationLevel?.Trim().ToLowerInvariant();
        if (notificationLevel is not null && notificationLevel is not ("all" or "priority" or "none")) return BadRequest("Notification level must be all, priority, or none.");
        var notificationSound = request.NotificationSound?.Trim().ToLowerInvariant();
        if (notificationSound is not null && notificationSound is not ("default" or "soft" or "chime" or "none")) return BadRequest("Choose a supported notification sound.");
        var preference = await GetOrCreatePreference(user, groupId, cancellationToken);
        if (request.IsMuted.HasValue) preference.IsMuted = request.IsMuted.Value;
        if (request.IsArchived.HasValue) preference.IsArchived = request.IsArchived.Value;
        if (request.IsPinned.HasValue) preference.IsPinned = request.IsPinned.Value;
        if (request.IsHidden.HasValue) preference.IsHidden = request.IsHidden.Value;
        if (request.IsDeletedLocally.HasValue) preference.IsDeletedLocally = request.IsDeletedLocally.Value;
        if (request.MarkAsUnread.HasValue)
        {
            preference.MarkedUnreadAtUtc = request.MarkAsUnread.Value ? DateTime.UtcNow : null;
            preference.UnreadFromMessageId = request.MarkAsUnread.Value ? request.UnreadFromMessageId : null;
        }
        if (request.DisappearingMessagesHours.HasValue) preference.DisappearingMessagesHours = request.DisappearingMessagesHours == 0 ? null : request.DisappearingMessagesHours;
        if (notificationLevel is not null) preference.NotificationLevel = notificationLevel;
        if (notificationSound is not null) preference.NotificationSound = notificationSound;
        if (request.ShowNotificationPreview.HasValue) preference.ShowNotificationPreview = request.ShowNotificationPreview.Value;
        if (request.Theme is not null)
        {
            var theme = request.Theme.Trim().ToLowerInvariant(); if (theme is not ("inherit" or "light" or "dark")) return BadRequest("Theme must be inherit, light, or dark."); preference.Theme = theme;
        }
        if (request.Wallpaper is not null) preference.Wallpaper = CleanLimited(request.Wallpaper, 500);
        if (request.MediaAutoDownload is not null)
        {
            var media = request.MediaAutoDownload.Trim().ToLowerInvariant(); if (media is not ("inherit" or "all" or "media" or "none")) return BadRequest("Choose a supported media auto-download setting."); preference.MediaAutoDownload = media;
        }
        if (request.MediaVisible.HasValue) preference.MediaVisible = request.MediaVisible.Value;
        if (request.IsChatLocked.HasValue) preference.IsChatLocked = request.IsChatLocked.Value;
        if (request.BusinessLabel is not null)
        {
            var label = request.BusinessLabel.Trim();
            if (label.Length > 40) return BadRequest("Business labels cannot exceed 40 characters.");
            preference.BusinessLabel = label.Length == 0 ? null : label;
        }
        await db.SaveChangesAsync(cancellationToken);
        return Ok(ToPreferenceDto(preference));
    }

    [HttpGet("business-profile")]
    public async Task<ActionResult<WorkspaceChatBusinessProfileDto>> GetBusinessProfile([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var profile = await db.WorkspaceChatBusinessProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.TenantId == user.TenantId && x.OrganizationGroupId == groupId, cancellationToken);
        return profile is null ? NotFound() : Ok(ToBusinessProfileDto(profile));
    }

    [HttpPut("business-profile")]
    public async Task<ActionResult<WorkspaceChatBusinessProfileDto>> SaveBusinessProfile(SaveWorkspaceChatBusinessProfileRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanManageGroup(user, request.GroupId, cancellationToken)) return Forbid();
        var name = request.BusinessName?.Trim() ?? string.Empty; var category = Clean(request.Category); var description = Clean(request.Description); var email = Clean(request.Email); var website = Clean(request.Website); var address = Clean(request.Address); var greeting = Clean(request.GreetingMessage); var away = Clean(request.AwayMessage);
        if (name.Length is < 2 or > 160 || category?.Length > 80 || description?.Length > 1000 || address?.Length > 500 || greeting?.Length > 1000 || away?.Length > 1000) return BadRequest("Review the business profile field lengths.");
        if (email is not null && !Regex.IsMatch(email, @"^[^\s@]+@[^\s@]+\.[^\s@]+$") || website is not null && (!Uri.TryCreate(website, UriKind.Absolute, out var websiteUri) || websiteUri.Scheme != Uri.UriSchemeHttps)) return BadRequest("Use a valid email and HTTPS website.");
        if (request.GreetingEnabled && greeting is null || request.AwayEnabled && away is null) return BadRequest("Enabled automated messages require message text.");
        var profile = await db.WorkspaceChatBusinessProfiles.FirstOrDefaultAsync(x => x.OrganizationGroupId == request.GroupId, cancellationToken);
        if (profile is null) { profile = new WorkspaceChatBusinessProfile { TenantId = user.TenantId, OrganizationGroupId = request.GroupId }; db.WorkspaceChatBusinessProfiles.Add(profile); }
        profile.UpdatedByUserId = user.UserId; profile.BusinessName = name; profile.Category = category; profile.Description = description; profile.Email = email; profile.Website = website; profile.Address = address; profile.GreetingEnabled = request.GreetingEnabled; profile.GreetingMessage = greeting; profile.AwayEnabled = request.AwayEnabled; profile.AwayMessage = away; profile.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, request.GroupId, "business.profile_updated", null, name, cancellationToken);
        return Ok(ToBusinessProfileDto(profile));
    }

    [HttpPost("clear")]
    public async Task<IActionResult> ClearForMe([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var preference = await GetOrCreatePreference(user, groupId, cancellationToken);
        preference.ClearBeforeUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPost("users/{blockedUserId:long}/block")]
    public async Task<ActionResult<object>> ToggleBlock(long blockedUserId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        if (blockedUserId == user.UserId) return BadRequest("You cannot block yourself.");
        var targetExists = await db.TenantUsers.AnyAsync(x => x.UserId == blockedUserId && x.TenantId == user.TenantId && x.IsActive != false, cancellationToken);
        if (!targetExists) return NotFound();
        var existing = await db.WorkspaceChatBlocks.FirstOrDefaultAsync(x => x.UserId == user.UserId && x.BlockedUserId == blockedUserId, cancellationToken);
        var blocked = existing is null;
        if (existing is null) db.WorkspaceChatBlocks.Add(new WorkspaceChatBlock { TenantId = user.TenantId, UserId = user.UserId, BlockedUserId = blockedUserId, CreatedAtUtc = DateTime.UtcNow });
        else db.WorkspaceChatBlocks.Remove(existing);
        await db.SaveChangesAsync(cancellationToken);
        return Ok(new { blocked });
    }

    [HttpPost("reports")]
    public async Task<IActionResult> Report(WorkspaceChatReportRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        var reason = request.Reason?.Trim() ?? string.Empty;
        if (reason.Length is < 3 or > 500) return BadRequest("Provide a report reason between 3 and 500 characters.");
        WorkspaceChatMessage? message = null;
        if (request.MessageId.HasValue) message = await db.WorkspaceChatMessages.AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == request.MessageId, cancellationToken);
        var groupId = message?.OrganizationGroupId ?? 0;
        if (groupId == 0 || !await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        if (message?.SenderUserId != request.ReportedUserId) return BadRequest("The reported user does not match the message sender.");
        db.WorkspaceChatReports.Add(new WorkspaceChatReport { TenantId = message!.TenantId, OrganizationGroupId = groupId, ReporterUserId = user.UserId, ReportedUserId = request.ReportedUserId, WorkspaceChatMessageId = request.MessageId, Reason = reason, Status = "open", CreatedAtUtc = DateTime.UtcNow });
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpGet("export")]
    public async Task<IActionResult> Export([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var preference = await db.WorkspaceChatPreferences.AsNoTracking().FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.UserId == user.UserId, cancellationToken);
        var blockedUserIds = await db.WorkspaceChatBlocks.AsNoTracking().Where(x => x.UserId == user.UserId).Select(x => x.BlockedUserId).ToListAsync(cancellationToken);
        var joinedAtUtc = await MessageVisibilityStart(user, groupId, cancellationToken);
        var query = db.WorkspaceChatMessages.AsNoTracking().Include(x => x.Sender)
            .Where(x => x.OrganizationGroupId == groupId && !x.IsEndToEndEncrypted && !blockedUserIds.Contains(x.SenderUserId) &&
                (x.DeliveredAtUtc != null || x.SenderUserId == user.UserId));
        if (joinedAtUtc.HasValue) query = query.Where(x => x.SentAtUtc >= joinedAtUtc.Value);
        if (preference?.ClearBeforeUtc is not null) query = query.Where(x => x.SentAtUtc > preference.ClearBeforeUtc);
        if (preference?.DisappearingMessagesHours is > 0)
        {
            var visibleAfterUtc = DateTime.UtcNow.AddHours(-preference.DisappearingMessagesHours.Value);
            query = query.Where(x => x.SentAtUtc > visibleAfterUtc);
        }
        var messages = await query.OrderBy(x => x.SentAtUtc).ToListAsync(cancellationToken);
        var text = string.Join(Environment.NewLine, messages.Select(x => $"[{x.SentAtUtc:u}] {x.Sender.DisplayName}: {x.Body}"));
        return File(Encoding.UTF8.GetBytes(text), "text/plain; charset=utf-8", $"group-chat-{groupId}-{DateTime.UtcNow:yyyyMMdd}.txt");
    }

    [HttpPut("cloud-backup")]
    [RequestSizeLimit(12 * 1024 * 1024)]
    public async Task<ActionResult<WorkspaceChatCloudBackupDto>> SaveCloudBackup(SaveWorkspaceChatCloudBackupRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        if (!IsValidBase64(request.EncryptedPayload, 1, 11_000_000) || !IsValidBase64(request.Salt, 16, 64) || !IsValidBase64(request.Iv, 12, 32)) return BadRequest("Provide a valid encrypted backup payload.");
        var backup = await db.WorkspaceChatCloudBackups.FirstOrDefaultAsync(x => x.OrganizationGroupId == request.GroupId && x.UserId == user.UserId, cancellationToken);
        if (backup is null)
        {
            backup = new WorkspaceChatCloudBackup { TenantId = user.TenantId, OrganizationGroupId = request.GroupId, UserId = user.UserId };
            db.WorkspaceChatCloudBackups.Add(backup);
        }
        backup.EncryptedPayload = request.EncryptedPayload; backup.Salt = request.Salt; backup.Iv = request.Iv; backup.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, request.GroupId, "backup.saved", null, "Client-side encrypted cloud backup", cancellationToken);
        return Ok(new WorkspaceChatCloudBackupDto(request.GroupId, backup.EncryptedPayload, backup.Salt, backup.Iv, backup.UpdatedAtUtc));
    }

    [HttpGet("cloud-backup")]
    public async Task<ActionResult<WorkspaceChatCloudBackupDto>> GetCloudBackup([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var backup = await db.WorkspaceChatCloudBackups.AsNoTracking().FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.UserId == user.UserId, cancellationToken);
        return backup is null ? NotFound() : Ok(new WorkspaceChatCloudBackupDto(groupId, backup.EncryptedPayload, backup.Salt, backup.Iv, backup.UpdatedAtUtc));
    }

    [HttpDelete("cloud-backup")]
    public async Task<IActionResult> DeleteCloudBackup([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var backup = await db.WorkspaceChatCloudBackups.FirstOrDefaultAsync(x => x.TenantId == user.TenantId && x.OrganizationGroupId == groupId && x.UserId == user.UserId, cancellationToken);
        if (backup is null) return NoContent();
        db.WorkspaceChatCloudBackups.Remove(backup); await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, groupId, "backup.deleted", null, null, cancellationToken);
        return NoContent();
    }

    [HttpGet("calls")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatCallSessionDto>>> GetCallSessions([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var sessions = await db.WorkspaceChatCallSessions.AsNoTracking().Include(x => x.Participants).ThenInclude(x => x.User)
            .Where(x => x.TenantId == user.TenantId && x.OrganizationGroupId == groupId).OrderByDescending(x => x.StartedAtUtc).Take(30).ToListAsync(cancellationToken);
        return Ok(sessions.Select(session => new WorkspaceChatCallSessionDto(session.WorkspaceChatCallSessionId, session.OrganizationGroupId, session.HostUserId, session.CallType, session.Status, session.StartedAtUtc, session.EndedAtUtc,
            session.Participants.OrderBy(x => x.JoinedAtUtc).Select(participant => new WorkspaceChatCallParticipantDto(participant.UserId, participant.User.DisplayName, participant.IsCoHost, participant.JoinedAtUtc, participant.LeftAtUtc, participant.RoomName)).ToArray(),
            string.IsNullOrWhiteSpace(session.BreakoutRoomsJson) ? [] : JsonSerializer.Deserialize<string[]>(session.BreakoutRoomsJson) ?? [], session.MeetingMode,
            session.DialInPhoneNumber, session.DialInAccessCode, session.LiveStreamPlatform, session.LiveStreamStatus, session.LiveStreamPlaybackUrl)));
    }

    [HttpGet("calls/integrations")]
    public async Task<ActionResult<WorkspaceMeetingIntegrationDto>> GetMeetingIntegrations([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var session = await ActiveCallSession(user.TenantId, groupId, cancellationToken);
        return Ok(ToMeetingIntegration(session));
    }

    [HttpPost("calls/dial-in")]
    public async Task<ActionResult<WorkspaceMeetingIntegrationDto>> EnableMeetingDialIn(WorkspaceMeetingGroupRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        var session = await ActiveCallSession(user.TenantId, request.GroupId, cancellationToken); if (session is null) return Conflict("There is no active meeting.");
        if (!CanManageMeeting(session, user.UserId)) return Forbid();
        if (!meetingGateway.DialInEnabled) return StatusCode(StatusCodes.Status503ServiceUnavailable, "Meeting dial-in has not been configured by an administrator.");
        if (!string.IsNullOrWhiteSpace(session.DialInPhoneNumber)) return Ok(ToMeetingIntegration(session));
        var groupName = await db.OrganizationGroups.AsNoTracking().Where(x => x.OrganizationGroupId == request.GroupId).Select(x => x.Name).FirstAsync(cancellationToken);
        var accessCode = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
        try
        {
            var result = await meetingGateway.CreateDialInAsync(new(session.WorkspaceChatCallSessionId, request.GroupId, groupName, accessCode, MeetingJoinUrl(request.GroupId)), cancellationToken);
            if (string.IsNullOrWhiteSpace(result.PhoneNumber) || result.PhoneNumber.Length > 40 || string.IsNullOrWhiteSpace(result.AccessCode) || result.AccessCode.Length > 40 || string.IsNullOrWhiteSpace(result.ProviderConferenceId) || result.ProviderConferenceId.Length > 160)
                return StatusCode(StatusCodes.Status502BadGateway, "The meeting gateway returned invalid dial-in details.");
            session.DialInPhoneNumber = result.PhoneNumber.Trim(); session.DialInAccessCode = result.AccessCode.Trim(); session.TelephonyConferenceId = result.ProviderConferenceId.Trim();
            await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, request.GroupId, "meeting.dial_in_enabled", null, session.DialInPhoneNumber, cancellationToken);
            return Ok(ToMeetingIntegration(session));
        }
        catch (HttpRequestException) { return StatusCode(StatusCodes.Status502BadGateway, "The telephony provider could not create the dial-in conference."); }
        catch (InvalidOperationException ex) { return StatusCode(StatusCodes.Status503ServiceUnavailable, ex.Message); }
    }

    [HttpPost("calls/live-stream")]
    public async Task<ActionResult<WorkspaceMeetingIntegrationDto>> StartMeetingLiveStream(StartWorkspaceMeetingLiveStreamRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        var session = await ActiveCallSession(user.TenantId, request.GroupId, cancellationToken); if (session is null) return Conflict("There is no active meeting.");
        if (!CanManageMeeting(session, user.UserId)) return Forbid();
        var platform = request.Platform?.Trim().ToLowerInvariant(); if (platform is not ("youtube" or "facebook")) return BadRequest("Choose YouTube or Facebook.");
        if (request.DestinationId?.Trim().Length > 200) return BadRequest("The destination identifier is too long.");
        if (!meetingGateway.LiveStreamingEnabled) return StatusCode(StatusCodes.Status503ServiceUnavailable, "Meeting live streaming has not been configured by an administrator.");
        if (session.LiveStreamStatus is "starting" or "live") return Conflict("This meeting is already being streamed.");
        var groupName = await db.OrganizationGroups.AsNoTracking().Where(x => x.OrganizationGroupId == request.GroupId).Select(x => x.Name).FirstAsync(cancellationToken);
        try
        {
            session.LiveStreamPlatform = platform; session.LiveStreamStatus = "starting"; await db.SaveChangesAsync(cancellationToken);
            var result = await meetingGateway.StartLiveStreamAsync(new(session.WorkspaceChatCallSessionId, request.GroupId, groupName, platform, request.DestinationId?.Trim(), MeetingJoinUrl(request.GroupId)), cancellationToken);
            if (string.IsNullOrWhiteSpace(result.ProviderBroadcastId) || result.ProviderBroadcastId.Length > 160 || !Uri.TryCreate(result.PlaybackUrl, UriKind.Absolute, out var playbackUri) || playbackUri.Scheme != Uri.UriSchemeHttps)
            { session.LiveStreamStatus = "failed"; await db.SaveChangesAsync(cancellationToken); return StatusCode(StatusCodes.Status502BadGateway, "The meeting gateway returned invalid broadcast details."); }
            session.LiveStreamProviderId = result.ProviderBroadcastId.Trim(); session.LiveStreamPlaybackUrl = playbackUri.ToString(); session.LiveStreamStatus = result.Status is "starting" or "live" ? result.Status : "live";
            await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, request.GroupId, "meeting.live_stream_started", null, platform, cancellationToken);
            return Ok(ToMeetingIntegration(session));
        }
        catch (HttpRequestException) { session.LiveStreamStatus = "failed"; await db.SaveChangesAsync(cancellationToken); return StatusCode(StatusCodes.Status502BadGateway, "The streaming provider could not start the broadcast."); }
        catch (InvalidOperationException ex) { session.LiveStreamStatus = "failed"; await db.SaveChangesAsync(cancellationToken); return StatusCode(StatusCodes.Status503ServiceUnavailable, ex.Message); }
    }

    [HttpDelete("calls/live-stream")]
    public async Task<ActionResult<WorkspaceMeetingIntegrationDto>> StopMeetingLiveStream([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var session = await ActiveCallSession(user.TenantId, groupId, cancellationToken); if (session is null) return Conflict("There is no active meeting.");
        if (!CanManageMeeting(session, user.UserId)) return Forbid();
        if (session.LiveStreamStatus is not ("starting" or "live") || string.IsNullOrWhiteSpace(session.LiveStreamProviderId)) return Ok(ToMeetingIntegration(session));
        try { await meetingGateway.StopLiveStreamAsync(session.LiveStreamProviderId, cancellationToken); }
        catch (HttpRequestException) { return StatusCode(StatusCodes.Status502BadGateway, "The streaming provider could not stop the broadcast."); }
        catch (InvalidOperationException ex) { return StatusCode(StatusCodes.Status503ServiceUnavailable, ex.Message); }
        session.LiveStreamStatus = "stopped"; await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, groupId, "meeting.live_stream_stopped", null, session.LiveStreamPlatform, cancellationToken);
        return Ok(ToMeetingIntegration(session));
    }

    [HttpPost("polls")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> CreatePoll(CreateWorkspaceChatPollRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        if (!await CanPostToGroup(user, request.GroupId, cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "Only channel administrators can publish here.");
        if (!await HasGroupPermission(user, request.GroupId, "polls", cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "You do not have permission to create polls here.");
        var question = request.Question?.Trim() ?? string.Empty;
        var options = request.Options.Select(x => x?.Trim() ?? string.Empty).Where(x => x.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        if (question.Length is < 3 or > 500) return BadRequest("Poll question must be between 3 and 500 characters.");
        if (options.Length is < 2 or > 10 || options.Any(x => x.Length > 240)) return BadRequest("Provide 2 to 10 unique poll options of up to 240 characters.");
        var encryptedEnvelopes = request.EncryptedEnvelopes?.ToArray() ?? [];
        if (encryptedEnvelopes.Length > 0)
        {
            var memberIds = await db.OrganizationGroupMembers.AsNoTracking().Where(x => x.OrganizationGroupId == request.GroupId && x.IsActive != false).Select(x => x.TenantUserId).ToListAsync(cancellationToken);
            var keyRows = await db.WorkspaceChatDeviceEncryptionKeys.AsNoTracking().Where(x => memberIds.Contains(x.UserId) && x.RevokedAtUtc == null).ToListAsync(cancellationToken);
            var keys = DistinctDeviceKeys(keyRows);
            if (memberIds.Any(id => keys.Values.All(key => key.UserId != id)) || encryptedEnvelopes.Length != keys.Count || encryptedEnvelopes.Select(x => x.RecipientDeviceKeyId).Distinct().Count() != keys.Count || encryptedEnvelopes.Any(x => !keys.TryGetValue(x.RecipientDeviceKeyId, out var key) || key.UserId != x.RecipientUserId || !IsValidEncryptedEnvelope(x))) return BadRequest("Encrypt the poll for every active participant device.");
            question = "Encrypted poll";
            options = options.Select((_, index) => $"Option {index + 1}").ToArray();
        }
        var message = NewMessage(user, request.GroupId, question, "poll");
        message.IsEndToEndEncrypted = encryptedEnvelopes.Length > 0;
        message.EncryptedEnvelopes = encryptedEnvelopes.Select(envelope => new WorkspaceChatEncryptedEnvelope { RecipientUserId = envelope.RecipientUserId, RecipientDeviceKeyId = envelope.RecipientDeviceKeyId, Ciphertext = envelope.Ciphertext, Iv = envelope.Iv, WrappedKey = envelope.WrappedKey, EphemeralPublicKeyJwk = envelope.EphemeralPublicKeyJwk }).ToList();
        message.TenantId = await GroupTenantId(request.GroupId, cancellationToken) ?? user.TenantId;
        if (request.ClosesAtUtc.HasValue && request.ClosesAtUtc <= DateTime.UtcNow.AddMinutes(1)) return BadRequest("Poll closing time must be in the future.");
        message.Poll = new WorkspaceChatPoll { Question = question, AllowsMultiple = request.AllowsMultiple, IsAnonymous = request.IsAnonymous, ClosesAtUtc = request.ClosesAtUtc?.ToUniversalTime(), CreatedByUserId = user.UserId,
            Options = options.Select((text, index) => new WorkspaceChatPollOption { Text = text, SortOrder = index }).ToList() };
        db.WorkspaceChatMessages.Add(message); await db.SaveChangesAsync(cancellationToken);
        message = await MessageWithDetails().FirstAsync(x => x.WorkspaceChatMessageId == message.WorkspaceChatMessageId, cancellationToken);
        var dto = ToDto(message, user.UserId);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(request.GroupId)).SendAsync("MessageCreated", dto, cancellationToken);
        return Ok(dto);
    }

    [HttpPost("poll-options/{optionId:long}/vote")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> Vote(long optionId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var option = await db.WorkspaceChatPollOptions.Include(x => x.Poll).ThenInclude(x => x.Message).Include(x => x.Poll.Options).ThenInclude(x => x.Votes)
            .FirstOrDefaultAsync(x => x.WorkspaceChatPollOptionId == optionId, cancellationToken);
        if (option is null) return NotFound();
        if (!await CanAccessGroup(user, option.Poll.Message.OrganizationGroupId, cancellationToken)) return Forbid();
        if (option.Poll.ClosedAtUtc.HasValue || option.Poll.ClosesAtUtc <= DateTime.UtcNow) return Conflict("This poll is closed.");
        var existing = option.Votes.FirstOrDefault(x => x.UserId == user.UserId);
        if (existing is not null) db.WorkspaceChatPollVotes.Remove(existing);
        else
        {
            if (!option.Poll.AllowsMultiple)
            {
                var previousVotes = option.Poll.Options.SelectMany(x => x.Votes).Where(x => x.UserId == user.UserId).ToArray();
                db.WorkspaceChatPollVotes.RemoveRange(previousVotes);
            }
            option.Votes.Add(new WorkspaceChatPollVote { UserId = user.UserId, CreatedAtUtc = DateTime.UtcNow });
        }
        await db.SaveChangesAsync(cancellationToken);
        var message = await MessageWithDetails().FirstAsync(x => x.WorkspaceChatMessageId == option.Poll.WorkspaceChatMessageId, cancellationToken);
        var dto = ToDto(message, user.UserId);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId)).SendAsync("MessageUpdated", dto, cancellationToken);
        return Ok(dto);
    }

    [HttpPut("polls/{pollId:long}")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> UpdatePoll(long pollId, UpdateWorkspaceChatPollRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var poll = await db.WorkspaceChatPolls.Include(x => x.Message).Include(x => x.Options).ThenInclude(x => x.Votes).FirstOrDefaultAsync(x => x.WorkspaceChatPollId == pollId, cancellationToken); if (poll is null) return NotFound();
        if (!await CanAccessGroup(user, poll.Message.OrganizationGroupId, cancellationToken)) return Forbid(); if (poll.CreatedByUserId != user.UserId) return Forbid();
        if (poll.Message.SentAtUtc < DateTime.UtcNow.AddMinutes(-15)) return Conflict("Polls can be edited for 15 minutes after creation."); if (poll.ClosedAtUtc.HasValue) return Conflict("Closed polls cannot be edited.");
        var question = request.Question?.Trim() ?? string.Empty; var options = request.Options.Select(x => x?.Trim() ?? string.Empty).Where(x => x.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        if (question.Length is < 3 or > 500 || options.Length is < 2 or > 10 || options.Any(x => x.Length > 240)) return BadRequest("Review the poll question and options.");
        if (poll.Options.SelectMany(x => x.Votes).Any() && !poll.Options.OrderBy(x => x.SortOrder).Select(x => x.Text).SequenceEqual(options)) return Conflict("Poll options cannot change after voting begins.");
        poll.Question = question; poll.Message.Body = question; poll.ClosesAtUtc = request.ClosesAtUtc?.ToUniversalTime();
        if (!poll.Options.Select(x => x.Text).SequenceEqual(options)) { db.WorkspaceChatPollOptions.RemoveRange(poll.Options); poll.Options = options.Select((text, index) => new WorkspaceChatPollOption { Text = text, SortOrder = index }).ToList(); }
        await db.SaveChangesAsync(cancellationToken); var message = await MessageWithDetails().FirstAsync(x => x.WorkspaceChatMessageId == poll.WorkspaceChatMessageId, cancellationToken); var dto = ToDto(message, user.UserId); await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId)).SendAsync("MessageUpdated", dto, cancellationToken); return Ok(dto);
    }

    [HttpPost("polls/{pollId:long}/close")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> ClosePoll(long pollId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized(); var poll = await db.WorkspaceChatPolls.Include(x => x.Message).FirstOrDefaultAsync(x => x.WorkspaceChatPollId == pollId, cancellationToken); if (poll is null) return NotFound();
        if (!await CanAccessGroup(user, poll.Message.OrganizationGroupId, cancellationToken)) return Forbid(); if (poll.CreatedByUserId != user.UserId && !await CanManageGroup(user, poll.Message.OrganizationGroupId, cancellationToken)) return Forbid();
        poll.ClosedAtUtc ??= DateTime.UtcNow; await db.SaveChangesAsync(cancellationToken); var message = await MessageWithDetails().FirstAsync(x => x.WorkspaceChatMessageId == poll.WorkspaceChatMessageId, cancellationToken); var dto = ToDto(message, user.UserId); await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId)).SendAsync("MessageUpdated", dto, cancellationToken); return Ok(dto);
    }

    [HttpPost("tasks")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> CreateTask(CreateWorkspaceChatTaskRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        if (!await CanPostToGroup(user, request.GroupId, cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "Only channel administrators can publish here.");
        var title = request.Title?.Trim() ?? string.Empty; var description = request.Description?.Trim();
        if (title.Length is < 2 or > 240 || description?.Length > 2000) return BadRequest("Provide a task title of up to 240 characters and description of up to 2000 characters.");
        if (request.AssignedUserId.HasValue && !await IsGroupMember(request.GroupId, request.AssignedUserId.Value, cancellationToken)) return BadRequest("The assignee is not an active group member.");
        var encryptedEnvelopes = request.EncryptedEnvelopes?.ToArray() ?? [];
        if (encryptedEnvelopes.Length > 0)
        {
            var memberIds = await db.OrganizationGroupMembers.AsNoTracking().Where(x => x.OrganizationGroupId == request.GroupId && x.IsActive != false).Select(x => x.TenantUserId).ToListAsync(cancellationToken);
            var keyRows = await db.WorkspaceChatDeviceEncryptionKeys.AsNoTracking().Where(x => memberIds.Contains(x.UserId) && x.RevokedAtUtc == null).ToListAsync(cancellationToken);
            var keys = DistinctDeviceKeys(keyRows);
            if (memberIds.Any(id => keys.Values.All(key => key.UserId != id)) || encryptedEnvelopes.Length != keys.Count || encryptedEnvelopes.Any(x => !keys.TryGetValue(x.RecipientDeviceKeyId, out var key) || key.UserId != x.RecipientUserId || !IsValidEncryptedEnvelope(x))) return BadRequest("Encrypt the task for every active participant device.");
            title = "Encrypted task"; description = null;
        }
        var message = NewMessage(user, request.GroupId, title, "task");
        message.TenantId = await GroupTenantId(request.GroupId, cancellationToken) ?? user.TenantId;
        message.IsEndToEndEncrypted = encryptedEnvelopes.Length > 0;
        message.EncryptedEnvelopes = encryptedEnvelopes.Select(envelope => new WorkspaceChatEncryptedEnvelope { RecipientUserId = envelope.RecipientUserId, RecipientDeviceKeyId = envelope.RecipientDeviceKeyId, Ciphertext = envelope.Ciphertext, Iv = envelope.Iv, WrappedKey = envelope.WrappedKey, EphemeralPublicKeyJwk = envelope.EphemeralPublicKeyJwk }).ToList();
        message.Task = new WorkspaceChatTask { Title = title, Description = description, DueAtUtc = request.DueAtUtc, AssignedUserId = request.AssignedUserId, Status = "open" };
        db.WorkspaceChatMessages.Add(message); await db.SaveChangesAsync(cancellationToken);
        message = await MessageWithDetails().FirstAsync(x => x.WorkspaceChatMessageId == message.WorkspaceChatMessageId, cancellationToken);
        var dto = ToDto(message, user.UserId);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(request.GroupId)).SendAsync("MessageCreated", dto, cancellationToken);
        return Ok(dto);
    }

    [HttpPost("tasks/{taskId:long}/toggle")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> ToggleTask(long taskId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var task = await db.WorkspaceChatTasks.Include(x => x.Message).FirstOrDefaultAsync(x => x.WorkspaceChatTaskId == taskId, cancellationToken);
        if (task is null) return NotFound();
        if (!await CanAccessGroup(user, task.Message.OrganizationGroupId, cancellationToken)) return Forbid();
        task.Status = task.Status == "completed" ? "open" : "completed"; task.CompletedAtUtc = task.Status == "completed" ? DateTime.UtcNow : null;
        await db.SaveChangesAsync(cancellationToken);
        var message = await MessageWithDetails().FirstAsync(x => x.WorkspaceChatMessageId == task.WorkspaceChatMessageId, cancellationToken);
        var dto = ToDto(message, user.UserId);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId)).SendAsync("MessageUpdated", dto, cancellationToken);
        return Ok(dto);
    }

    [HttpGet("settings")]
    public async Task<ActionResult<WorkspaceChatUserSettingsDto>> GetUserChatSettings(CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var settings = await GetOrCreateUserSettings(user.UserId, cancellationToken);
        return Ok(ToUserSettingsDto(settings));
    }

    [HttpPut("settings")]
    public async Task<ActionResult<WorkspaceChatUserSettingsDto>> UpdateUserChatSettings(UpdateWorkspaceChatUserSettingsRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var settings = await GetOrCreateUserSettings(user.UserId, cancellationToken);
        if (request.ShowPresence.HasValue) settings.ShowPresence = request.ShowPresence.Value;
        if (request.SendReadReceipts.HasValue) settings.SendReadReceipts = request.SendReadReceipts.Value;
        if (request.NotificationVibration.HasValue) settings.NotificationVibration = request.NotificationVibration.Value;
        if (request.ShowNotificationPreview.HasValue) settings.ShowNotificationPreview = request.ShowNotificationPreview.Value;
        if (request.ReduceMotion.HasValue) settings.ReduceMotion = request.ReduceMotion.Value;
        if (request.HighContrast.HasValue) settings.HighContrast = request.HighContrast.Value;
        if (request.EndToEndEncryptionEnabled.HasValue) settings.EndToEndEncryptionEnabled = request.EndToEndEncryptionEnabled.Value;
        if (request.DefaultDisappearingMessagesHours.HasValue)
        {
            if (request.DefaultDisappearingMessagesHours is < 0 or > 8760) return BadRequest("Default disappearing messages must be between 1 hour and 1 year, or 0 to disable.");
            settings.DefaultDisappearingMessagesHours = request.DefaultDisappearingMessagesHours == 0 ? null : request.DefaultDisappearingMessagesHours;
        }
        if (!AssignChoice(request.ProfileVisibility, ["everyone", "contacts", "nobody"], value => settings.ProfileVisibility = value) ||
            !AssignChoice(request.GroupInviteEligibility, ["everyone", "contacts", "nobody"], value => settings.GroupInviteEligibility = value) ||
            !AssignChoice(request.DirectNotificationLevel, ["all", "highlights", "none"], value => settings.DirectNotificationLevel = value) ||
            !AssignChoice(request.GroupNotificationLevel, ["all", "highlights", "none"], value => settings.GroupNotificationLevel = value) ||
            !AssignChoice(request.CallNotificationLevel, ["all", "none"], value => settings.CallNotificationLevel = value) ||
            !AssignChoice(request.NotificationSound, ["default", "soft", "chime", "none"], value => settings.NotificationSound = value) ||
            !AssignChoice(request.Theme, ["system", "light", "dark"], value => settings.Theme = value) ||
            !AssignChoice(request.Density, ["compact", "comfortable"], value => settings.Density = value) ||
            !AssignChoice(request.FontSize, ["small", "medium", "large"], value => settings.FontSize = value) ||
            !AssignChoice(request.WifiAutoDownload, ["all", "media", "none"], value => settings.WifiAutoDownload = value) ||
            !AssignChoice(request.CellularAutoDownload, ["all", "media", "none"], value => settings.CellularAutoDownload = value) ||
            !AssignChoice(request.RoamingAutoDownload, ["all", "media", "none"], value => settings.RoamingAutoDownload = value) ||
            !AssignChoice(request.UploadQuality, ["standard", "high", "original"], value => settings.UploadQuality = value)) return BadRequest("One or more chat setting values are unsupported.");
        if (request.Wallpaper is not null) settings.Wallpaper = CleanLimited(request.Wallpaper, 500);
        if (request.Language is not null) settings.Language = NormalizeLanguage(request.Language, settings.Language);
        settings.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return Ok(ToUserSettingsDto(settings));
    }

    [HttpPost("{messageId:long}/delete-for-me")]
    public async Task<IActionResult> DeleteForMe(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var message = await db.WorkspaceChatMessages.AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound(); if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        if (!await db.WorkspaceChatMessageDeletions.AnyAsync(x => x.WorkspaceChatMessageId == messageId && x.UserId == user.UserId, cancellationToken))
            db.WorkspaceChatMessageDeletions.Add(new WorkspaceChatMessageDeletion { WorkspaceChatMessageId = messageId, UserId = user.UserId, DeletedAtUtc = DateTime.UtcNow });
        await db.SaveChangesAsync(cancellationToken); return NoContent();
    }

    [HttpPost("{messageId:long}/delete-for-everyone")]
    public async Task<ActionResult<WorkspaceChatMessageDto>> DeleteForEveryone(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var message = await MessageWithDetails().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound(); if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        var mayModerate = await HasGroupPermission(user, message.OrganizationGroupId, "remove", cancellationToken);
        if (message.SenderUserId != user.UserId && !mayModerate) return Forbid();
        if (message.IsTombstoned) return Ok(ToDto(message, user.UserId));
        message.IsTombstoned = true; message.TombstonedAtUtc = DateTime.UtcNow; message.TombstonedByUserId = user.UserId; message.TombstoneReason = message.SenderUserId == user.UserId ? "deleted-by-author" : "removed-by-admin";
        message.Body = "This message was deleted"; message.EncryptedPayload = null; message.EncryptionNonce = null; message.EncryptedAttachmentMetadata = null;
        db.WorkspaceChatEncryptedEnvelopes.RemoveRange(message.EncryptedEnvelopes); message.AttachmentName = null;
        await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, message.OrganizationGroupId, "message.tombstoned", messageId, message.TombstoneReason, cancellationToken);
        var dto = ToDto(message, user.UserId); await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId)).SendAsync("MessageUpdated", dto, cancellationToken); return Ok(dto);
    }

    [HttpPost("{messageId:long}/save")]
    public async Task<ActionResult<object>> ToggleSave(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var message = await db.WorkspaceChatMessages.AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound(); if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        var existing = await db.WorkspaceChatSavedMessages.FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId && x.UserId == user.UserId, cancellationToken);
        if (existing is null) db.WorkspaceChatSavedMessages.Add(new WorkspaceChatSavedMessage { WorkspaceChatMessageId = messageId, UserId = user.UserId, CreatedAtUtc = DateTime.UtcNow }); else db.WorkspaceChatSavedMessages.Remove(existing);
        await db.SaveChangesAsync(cancellationToken); return Ok(new { saved = existing is null });
    }

    [HttpGet("{messageId:long}/receipts")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatMessageReceiptDto>>> GetReceiptDetails(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var message = await db.WorkspaceChatMessages.AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound(); if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        if (message.SenderUserId != user.UserId && !await CanManageGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        var receipts = await db.WorkspaceChatReadReceipts.AsNoTracking().Where(x => x.WorkspaceChatMessageId == messageId).ToDictionaryAsync(x => x.UserId, cancellationToken);
        var recipients = await db.OrganizationGroupMembers.AsNoTracking().Where(x => x.OrganizationGroupId == message.OrganizationGroupId && x.TenantUserId != message.SenderUserId && x.AddedOn <= message.SentAtUtc)
            .Join(db.TenantUsers.AsNoTracking(), member => member.TenantUserId, participant => participant.UserId, (member, participant) => new { participant.UserId, participant.DisplayName }).Distinct().ToListAsync(cancellationToken);
        return Ok(recipients.Select(participant => { receipts.TryGetValue(participant.UserId, out var receipt); return new WorkspaceChatMessageReceiptDto(participant.UserId, participant.DisplayName, receipt?.DeliveredAtUtc, receipt?.ReadAtUtc); }));
    }

    [HttpGet("{messageId:long}/edit-history")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatMessageEditVersionDto>>> GetEditHistory(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var message = await db.WorkspaceChatMessages.AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken);
        if (message is null) return NotFound(); if (!await CanAccessGroup(user, message.OrganizationGroupId, cancellationToken)) return Forbid();
        return Ok(await db.WorkspaceChatMessageEditVersions.AsNoTracking().Where(x => x.WorkspaceChatMessageId == messageId).OrderByDescending(x => x.EditedAtUtc)
            .Select(x => new WorkspaceChatMessageEditVersionDto(x.WorkspaceChatMessageEditVersionId, x.EditedByUserId, x.EncryptionEpochId, x.EncryptedPayload, x.EncryptionNonce, x.LegacyBody, x.EditedAtUtc)).ToListAsync(cancellationToken));
    }

    [HttpGet("groups/{groupId:int}/permissions")]
    public async Task<ActionResult<WorkspaceChatPermissionSetDto>> GetPermissions(int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized(); if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var group = await db.OrganizationGroups.AsNoTracking().FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId, cancellationToken); return group is null ? NotFound() : Ok(ToPermissionsDto(group));
    }

    [HttpPut("groups/{groupId:int}/permissions")]
    public async Task<ActionResult<WorkspaceChatPermissionSetDto>> UpdatePermissions(int groupId, UpdateWorkspaceChatPermissionSetRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized(); if (!await CanManageGroup(user, groupId, cancellationToken)) return Forbid();
        var group = await db.OrganizationGroups.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId, cancellationToken); if (group is null) return NotFound();
        if (group.Privacy == "self") return BadRequest("Permissions cannot be changed for the Message yourself conversation.");
        var values = new[] { request.SendMessages, request.SendMedia, request.EditInfo, request.AddMembers, request.PinMessages, request.CreatePolls, request.MentionEveryone, request.RemoveMessages };
        if (values.Any(x => x is not ("all-members" or "admins-only"))) return BadRequest("Permissions must be all-members or admins-only.");
        group.SendMessagesPermission = request.SendMessages; group.MessagePermission = request.SendMessages; group.SendMediaPermission = request.SendMedia; group.EditInfoPermission = request.EditInfo; group.AddMembersPermission = request.AddMembers; group.PinMessagesPermission = request.PinMessages; group.CreatePollsPermission = request.CreatePolls; group.MentionEveryonePermission = request.MentionEveryone; group.RemoveMessagesPermission = request.RemoveMessages;
        await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, groupId, "group.permissions_updated", null, null, cancellationToken);
        var dto = ToPermissionsDto(group); await hub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("GroupPermissionsChanged", dto, cancellationToken); return Ok(dto);
    }

    [HttpPost("groups/{groupId:int}/invites")]
    public async Task<ActionResult<WorkspaceChatInviteDto>> CreateInvite(int groupId, CreateWorkspaceChatInviteRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized(); if (!await HasGroupPermission(user, groupId, "members", cancellationToken)) return Forbid();
        if (await db.OrganizationGroups.AsNoTracking().AnyAsync(x => x.OrganizationGroupId == groupId && x.Privacy == "self", cancellationToken)) return BadRequest("Invites cannot be created for the Message yourself conversation.");
        if (request.ExpiresInHours is < 1 or > 8760) return BadRequest("Invite expiry must be between 1 hour and 1 year.");
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant(); var now = DateTime.UtcNow;
        var invite = new WorkspaceChatConversationInvite { OrganizationGroupId = groupId, CreatedByUserId = user.UserId, TokenHash = HashSecret(token), CreatedAtUtc = now, ExpiresAtUtc = now.AddHours(request.ExpiresInHours) };
        db.WorkspaceChatConversationInvites.Add(invite); await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, groupId, "invite.created", null, $"Expires {invite.ExpiresAtUtc:O}", cancellationToken);
        return Ok(ToInviteDto(invite, token));
    }

    [HttpGet("groups/{groupId:int}/members")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatConversationMemberDto>>> GetConversationMembers(int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized(); if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var ownerId = await db.OrganizationGroups.AsNoTracking().Where(x => x.OrganizationGroupId == groupId).Select(x => x.OwnerUserId ?? x.CreatedByUserId).FirstOrDefaultAsync(cancellationToken);
        var members = await db.OrganizationGroupMembers.AsNoTracking().Include(x => x.TenantUser).Where(x => x.OrganizationGroupId == groupId && x.IsActive != false).OrderBy(x => x.TenantUser.DisplayName).ToListAsync(cancellationToken);
        return Ok(members.Select(x => new WorkspaceChatConversationMemberDto(x.TenantUserId, x.TenantUser.DisplayName, x.TenantUser.UserName, x.TenantUserId == ownerId ? "owner" : x.IsAdmin ? "admin" : "member", x.IsExternal, Utc(x.AddedOn), Utc(x.ChatHistoryVisibleFromUtc), x.IsActive != false)));
    }

    [HttpPut("groups/{groupId:int}/members/{memberUserId:long}/role")]
    public async Task<IActionResult> UpdateMemberRole(int groupId, long memberUserId, UpdateWorkspaceChatMemberRoleRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized(); if (!await CanManageGroup(user, groupId, cancellationToken)) return Forbid();
        var group = await db.OrganizationGroups.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId, cancellationToken); if (group is null) return NotFound();
        if (group.Privacy == "self") return BadRequest("Roles cannot be changed in the Message yourself conversation.");
        var member = await db.OrganizationGroupMembers.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.TenantUserId == memberUserId && x.IsActive != false, cancellationToken); if (member is null) return NotFound();
        var role = request.Role?.Trim().ToLowerInvariant(); if (role is not ("admin" or "member")) return BadRequest("Role must be admin or member.");
        if ((group.OwnerUserId ?? group.CreatedByUserId) == memberUserId) return Conflict("Transfer ownership before changing the owner's role.");
        member.Role = role; member.IsAdmin = role == "admin"; await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, groupId, role == "admin" ? "member.promoted" : "member.demoted", null, memberUserId.ToString(), cancellationToken);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("GroupMembershipChanged", new { groupId, userId = memberUserId, action = role }, cancellationToken); return NoContent();
    }

    [HttpPut("groups/{groupId:int}/owner/{memberUserId:long}")]
    public async Task<IActionResult> TransferOwnership(int groupId, long memberUserId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var group = await db.OrganizationGroups.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.IsActive != false, cancellationToken); if (group is null) return NotFound();
        if (group.Privacy == "self") return BadRequest("Ownership cannot be transferred from the Message yourself conversation.");
        if ((group.OwnerUserId ?? group.CreatedByUserId) != user.UserId) return Forbid();
        var member = await db.OrganizationGroupMembers.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.TenantUserId == memberUserId && x.IsActive != false, cancellationToken); if (member is null) return NotFound();
        var previous = await db.OrganizationGroupMembers.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.TenantUserId == user.UserId, cancellationToken); if (previous is not null) { previous.Role = "admin"; previous.IsAdmin = true; }
        group.OwnerUserId = memberUserId; member.Role = "owner"; member.IsAdmin = true; await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, groupId, "ownership.transferred", null, memberUserId.ToString(), cancellationToken);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("GroupMembershipChanged", new { groupId, userId = memberUserId, action = "owner" }, cancellationToken); return NoContent();
    }

    [HttpDelete("groups/{groupId:int}/members/{memberUserId:long}")]
    public async Task<IActionResult> RemoveConversationMember(int groupId, long memberUserId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized(); if (!await HasGroupPermission(user, groupId, "members", cancellationToken)) return Forbid();
        var group = await db.OrganizationGroups.AsNoTracking().FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId, cancellationToken); if (group is null) return NotFound(); if (group.Privacy == "self") return BadRequest("Members cannot be removed from the Message yourself conversation."); if ((group.OwnerUserId ?? group.CreatedByUserId) == memberUserId) return Conflict("Transfer ownership before removing the owner.");
        var member = await db.OrganizationGroupMembers.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.TenantUserId == memberUserId && x.IsActive != false, cancellationToken); if (member is null) return NotFound(); member.IsActive = false;
        var epoch = await db.WorkspaceChatEncryptionEpochs.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.RetiredAtUtc == null, cancellationToken); if (epoch is not null) epoch.RetiredAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, groupId, "member.removed", null, memberUserId.ToString(), cancellationToken);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("GroupMembershipChanged", new { groupId, userId = memberUserId, action = "removed", requiresKeyRotation = true }, cancellationToken); return NoContent();
    }

    [HttpGet("groups/{groupId:int}/invites")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatInviteDto>>> GetInvites(int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized(); if (!await CanManageGroup(user, groupId, cancellationToken)) return Forbid();
        var invites = await db.WorkspaceChatConversationInvites.AsNoTracking().Where(x => x.OrganizationGroupId == groupId).OrderByDescending(x => x.CreatedAtUtc).ToListAsync(cancellationToken);
        return Ok(invites.Select(x => ToInviteDto(x, null)));
    }

    [HttpDelete("invites/{inviteId:long}")]
    public async Task<IActionResult> RevokeInvite(long inviteId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var invite = await db.WorkspaceChatConversationInvites.FirstOrDefaultAsync(x => x.WorkspaceChatConversationInviteId == inviteId, cancellationToken); if (invite is null) return NotFound(); if (!await CanManageGroup(user, invite.OrganizationGroupId, cancellationToken)) return Forbid();
        invite.RevokedAtUtc = DateTime.UtcNow; await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, invite.OrganizationGroupId, "invite.revoked", null, null, cancellationToken); return NoContent();
    }

    [HttpPost("invites/{token}/join")]
    public async Task<IActionResult> JoinByInvite(string token, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var hash = HashSecret(token); var now = DateTime.UtcNow;
        var invite = await db.WorkspaceChatConversationInvites.Include(x => x.Group).FirstOrDefaultAsync(x => x.TokenHash == hash && x.RevokedAtUtc == null && x.ExpiresAtUtc > now && x.Group.IsActive != false, cancellationToken); if (invite is null) return NotFound("Invite is invalid or expired.");
        if (invite.Group.Privacy == "self") return BadRequest("The Message yourself conversation cannot accept invitations.");
        var existing = await db.OrganizationGroupMembers.FirstOrDefaultAsync(x => x.OrganizationGroupId == invite.OrganizationGroupId && x.TenantUserId == user.UserId, cancellationToken);
        if (existing is null) db.OrganizationGroupMembers.Add(new OrganizationGroupMember { OrganizationGroupId = invite.OrganizationGroupId, TenantUserId = user.UserId, AddedByUserId = invite.CreatedByUserId, AddedOn = now, ChatHistoryVisibleFromUtc = now, IsActive = true, IsAdmin = false, Role = "member", IsExternal = user.TenantId != invite.Group.TenantId });
        else { existing.IsActive = true; existing.ChatHistoryVisibleFromUtc = now; existing.IsExternal = user.TenantId != invite.Group.TenantId; }
        var activeEpoch = await db.WorkspaceChatEncryptionEpochs.FirstOrDefaultAsync(x => x.OrganizationGroupId == invite.OrganizationGroupId && x.RetiredAtUtc == null, cancellationToken);
        if (activeEpoch is not null) activeEpoch.RetiredAtUtc = now;
        invite.UseCount++; await db.SaveChangesAsync(cancellationToken); await RecordAudit(user, invite.OrganizationGroupId, "member.joined_by_link", null, null, cancellationToken);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(invite.OrganizationGroupId)).SendAsync("GroupMembershipChanged", new { groupId = invite.OrganizationGroupId, userId = user.UserId, action = "joined", requiresKeyRotation = true }, cancellationToken); return NoContent();
    }

    [HttpPost("encryption/epochs")]
    public async Task<ActionResult<WorkspaceChatEncryptionEpochDto>> CreateEncryptionEpoch(CreateWorkspaceChatEpochRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized(); if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        var memberIds = await db.OrganizationGroupMembers.AsNoTracking().Where(x => x.OrganizationGroupId == request.GroupId && x.IsActive != false).Select(x => x.TenantUserId).ToListAsync(cancellationToken);
        var keyRows = await db.WorkspaceChatDeviceEncryptionKeys.AsNoTracking().Where(x => memberIds.Contains(x.UserId) && x.RevokedAtUtc == null).ToListAsync(cancellationToken);
        var keys = DistinctDeviceKeys(keyRows);
        if (memberIds.Any(id => keys.Values.All(key => key.UserId != id))) return Conflict("Every active member must register an encryption device before key rotation.");
        if (request.Envelopes.Count != keys.Count || request.Envelopes.Select(x => x.RecipientDeviceKeyId).Distinct().Count() != keys.Count || request.Envelopes.Any(x => !keys.TryGetValue(x.RecipientDeviceKeyId, out var key) || key.UserId != x.RecipientUserId || !IsValidBase64(x.WrappedKey, 40, 512) || !IsValidEcPublicJwk(x.EphemeralPublicKeyJwk))) return BadRequest("Provide one valid epoch envelope for every active member device.");
        var current = await db.WorkspaceChatEncryptionEpochs.Where(x => x.OrganizationGroupId == request.GroupId && x.RetiredAtUtc == null).OrderByDescending(x => x.EpochNumber).FirstOrDefaultAsync(cancellationToken); if (current is not null) current.RetiredAtUtc = DateTime.UtcNow;
        var latestNumber = await db.WorkspaceChatEncryptionEpochs.Where(x => x.OrganizationGroupId == request.GroupId).Select(x => (int?)x.EpochNumber).MaxAsync(cancellationToken) ?? 0;
        var epoch = new WorkspaceChatEncryptionEpoch { OrganizationGroupId = request.GroupId, EpochNumber = latestNumber + 1, CreatedByUserId = user.UserId, Reason = CleanLimited(request.Reason, 40) ?? "rotated", CreatedAtUtc = DateTime.UtcNow, Envelopes = request.Envelopes.Select(x => new WorkspaceChatEncryptionEpochEnvelope { RecipientUserId = x.RecipientUserId, RecipientDeviceKeyId = x.RecipientDeviceKeyId, WrappedKey = x.WrappedKey, EphemeralPublicKeyJwk = x.EphemeralPublicKeyJwk, CreatedAtUtc = DateTime.UtcNow }).ToList() };
        db.WorkspaceChatEncryptionEpochs.Add(epoch);
        try { await db.SaveChangesAsync(cancellationToken); }
        catch (DbUpdateException) { return Conflict("Another participant rotated the conversation key. Retrieve the current epoch and retry."); }
        await RecordAudit(user, request.GroupId, "encryption.epoch_rotated", null, epoch.Reason, cancellationToken);
        var dto = ToEpochDto(epoch, user.UserId); await hub.Clients.Group(WorkspaceChatHub.GroupName(request.GroupId)).SendAsync("EncryptionEpochChanged", new { groupId = request.GroupId, epochId = epoch.WorkspaceChatEncryptionEpochId, epochNumber = epoch.EpochNumber }, cancellationToken); return Ok(dto);
    }

    [HttpGet("encryption/epochs/current")]
    public async Task<ActionResult<WorkspaceChatEncryptionEpochDto>> GetCurrentEncryptionEpoch([FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized(); if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var epoch = await db.WorkspaceChatEncryptionEpochs.AsNoTracking().Include(x => x.Envelopes).Where(x => x.OrganizationGroupId == groupId && x.RetiredAtUtc == null).OrderByDescending(x => x.EpochNumber).FirstOrDefaultAsync(cancellationToken);
        return epoch is null ? NotFound() : Ok(ToEpochDto(epoch, user.UserId));
    }

    [HttpGet("encryption/epochs/{epochId:long}")]
    public async Task<ActionResult<WorkspaceChatEncryptionEpochDto>> GetEncryptionEpoch(long epochId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var epoch = await db.WorkspaceChatEncryptionEpochs.AsNoTracking().Include(x => x.Envelopes).FirstOrDefaultAsync(x => x.WorkspaceChatEncryptionEpochId == epochId, cancellationToken);
        if (epoch is null) return NotFound(); if (!await CanAccessGroup(user, epoch.OrganizationGroupId, cancellationToken)) return Forbid();
        var visibilityStart = await MessageVisibilityStart(user, epoch.OrganizationGroupId, cancellationToken);
        if (visibilityStart.HasValue && epoch.CreatedAtUtc < visibilityStart.Value) return Forbid();
        return Ok(ToEpochDto(epoch, user.UserId));
    }

    [HttpPost]
    public async Task<ActionResult<WorkspaceChatMessageDto>> Send(SendWorkspaceChatMessageRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, request.GroupId, cancellationToken)) return Forbid();
        if (!await CanPostToGroup(user, request.GroupId, cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "You do not have permission to send messages in this group.");
        var groupPolicy = await db.OrganizationGroups.AsNoTracking().Where(x => x.OrganizationGroupId == request.GroupId && x.IsActive != false)
            .Select(x => new { x.TenantId, x.Privacy, x.RequireEndToEndEncryption, x.DisappearingMessagesHours }).FirstOrDefaultAsync(cancellationToken);
        if (groupPolicy is null) return NotFound("The group is unavailable.");
        int? groupTenantId = groupPolicy.TenantId;
        if (request.ClientMessageId.HasValue)
        {
            var existing = await MessageWithDetails().AsNoTracking().FirstOrDefaultAsync(x => x.OrganizationGroupId == request.GroupId && x.SenderUserId == user.UserId && x.ClientMessageId == request.ClientMessageId, cancellationToken);
            if (existing is not null) return Ok(ToDto(existing, user.UserId));
        }
        var body = request.Body ?? string.Empty;
        var encryptedEnvelopes = request.EncryptedEnvelopes?.ToArray() ?? [];
        var epochEncrypted = request.EncryptionEpochId.HasValue || !string.IsNullOrWhiteSpace(request.EncryptedPayload) || !string.IsNullOrWhiteSpace(request.EncryptionNonce);
        if (epochEncrypted)
        {
            if (!request.EncryptionEpochId.HasValue || !IsValidBase64(request.EncryptedPayload, 1, MaxEncryptedMessageBytes) || !IsValidBase64(request.EncryptionNonce, 12, 32) || request.EncryptedPayloadVersion < 1)
                return BadRequest("Provide a valid encrypted payload, nonce, epoch, and payload version.");
            if (!await db.WorkspaceChatEncryptionEpochs.AsNoTracking().AnyAsync(x => x.WorkspaceChatEncryptionEpochId == request.EncryptionEpochId && x.OrganizationGroupId == request.GroupId && x.RetiredAtUtc == null, cancellationToken))
                return Conflict("The conversation encryption key changed. Refresh keys and try again.");
            body = "End-to-end encrypted message";
        }
        if (encryptedEnvelopes.Length > 0)
        {
            var memberIds = await db.OrganizationGroupMembers.AsNoTracking().Where(x => x.OrganizationGroupId == request.GroupId && x.IsActive != false).Select(x => x.TenantUserId).ToListAsync(cancellationToken);
            var activeKeys = await db.WorkspaceChatDeviceEncryptionKeys.AsNoTracking().Where(x => memberIds.Contains(x.UserId) && x.RevokedAtUtc == null).ToListAsync(cancellationToken);
            if (memberIds.Any(memberId => activeKeys.All(key => key.UserId != memberId))) return Conflict("Every participant must open this chat once before encrypted messages can be sent.");
            var encryptionKeys = DistinctDeviceKeys(activeKeys);
            activeKeys = encryptionKeys.Values.ToList();
            if (encryptedEnvelopes.Length != activeKeys.Count || encryptedEnvelopes.Select(x => x.RecipientDeviceKeyId).Distinct().Count() != activeKeys.Count || encryptedEnvelopes.Any(envelope => !encryptionKeys.TryGetValue(envelope.RecipientDeviceKeyId, out var key) || key.UserId != envelope.RecipientUserId || !IsValidEncryptedEnvelope(envelope)))
                return BadRequest("Create one valid encrypted envelope for every active participant device.");
            body = "🔒 End-to-end encrypted message";
        }
        var hasEncryptedContent = epochEncrypted || encryptedEnvelopes.Length > 0;
        if (groupPolicy.RequireEndToEndEncryption && configuration.GetValue<bool>("WorkspaceChat:EnforceEndToEndEncryption") && !hasEncryptedContent) return StatusCode(StatusCodes.Status426UpgradeRequired, "This conversation requires end-to-end encryption. Update or unlock this device and try again.");
        if (string.IsNullOrWhiteSpace(body)) return BadRequest("Message cannot be empty.");
        var readableLength = hasEncryptedContent ? (int?)null : new StringInfo(body).LengthInTextElements;
        if (readableLength > MaxStandardMessageLength) return BadRequest($"Standard messages cannot exceed {MaxStandardMessageLength:N0} characters.");
        var messageType = string.IsNullOrWhiteSpace(request.MessageType) ? "text" : request.MessageType.Trim().ToLowerInvariant();
        if (messageType is not ("text" or "image" or "gif" or "sticker" or "emoji" or "file" or "audio" or "voice" or "video" or "location" or "contact" or "cloud" or "app" or "product" or "order" or "payment" or "business" or "call")) return BadRequest("Unsupported message type.");
        if (messageType is ("image" or "gif" or "sticker" or "emoji" or "file" or "audio" or "voice" or "video" or "cloud") && !await HasGroupPermission(user, request.GroupId, "media", cancellationToken)) return Forbid();
        if (groupPolicy.Privacy != "direct" && request.MentionsEveryone && !await HasGroupPermission(user, request.GroupId, "everyone", cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "You do not have permission to mention everyone in this group.");
        if (messageType == "text")
        {
            var plaintextLength = hasEncryptedContent ? request.PlaintextLength : readableLength;
            var emojiOnly = hasEncryptedContent ? request.EmojiOnly == true : IsEmojiOnlyText(body);
            if (!plaintextLength.HasValue || plaintextLength <= 0 || plaintextLength > MaxStandardMessageLength) return BadRequest($"Messages cannot exceed {MaxStandardMessageLength:N0} characters.");
            if (emojiOnly && plaintextLength > 1_000) return BadRequest("Emoji-only messages cannot exceed 1,000 characters.");
        }
        var spamReason = hasEncryptedContent ? null : await DetectSpam(user, request.GroupId, body, messageType, cancellationToken);
        if (spamReason is not null)
        {
            db.WorkspaceChatReports.Add(new WorkspaceChatReport { TenantId = groupTenantId.Value, OrganizationGroupId = request.GroupId, ReporterUserId = user.UserId, ReportedUserId = user.UserId, Reason = $"Automatic spam filter: {spamReason}", Status = "auto_filtered", CreatedAtUtc = DateTime.UtcNow });
            await db.SaveChangesAsync(cancellationToken);
            return StatusCode(StatusCodes.Status429TooManyRequests, $"Message blocked by spam protection: {spamReason}");
        }
        var scheduledForUtc = request.ScheduledForUtc?.ToUniversalTime();
        if (scheduledForUtc.HasValue && scheduledForUtc <= DateTime.UtcNow.AddSeconds(5)) scheduledForUtc = null;
        if (scheduledForUtc > DateTime.UtcNow.AddYears(1)) return BadRequest("Messages cannot be scheduled more than one year ahead.");
        var requestedExpiry = request.ExpiresAtUtc?.ToUniversalTime();
        if (requestedExpiry.HasValue && (messageType != "location" || requestedExpiry <= DateTime.UtcNow.AddMinutes(1) || requestedExpiry > DateTime.UtcNow.AddHours(24))) return BadRequest("Live-location expiry must be between 1 minute and 24 hours.");
        var isScheduledCallInvitation = messageType == "call" && !string.IsNullOrWhiteSpace(request.CallStatus) && request.CallStatus.Contains("|scheduled", StringComparison.OrdinalIgnoreCase);
        if (isScheduledCallInvitation && !scheduledForUtc.HasValue) return BadRequest("Scheduled calls must start at a future date and time.");

        WorkspaceChatMessage? replyTo = null;
        if (request.ReplyToMessageId is not null)
        {
            replyTo = await db.WorkspaceChatMessages.AsNoTracking().Include(x => x.Sender)
                .FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == request.ReplyToMessageId && x.OrganizationGroupId == request.GroupId, cancellationToken);
            if (replyTo is null) return BadRequest("The message being replied to is unavailable.");
        }

        WorkspaceChatMessage? previousVersion = null;
        if (request.PreviousVersionMessageId is not null)
        {
            previousVersion = await db.WorkspaceChatMessages.AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == request.PreviousVersionMessageId && x.OrganizationGroupId == request.GroupId && x.AttachmentUrl != null, cancellationToken);
            if (previousVersion is null) return BadRequest("The previous file version is unavailable.");
            if (string.IsNullOrWhiteSpace(request.AttachmentUrl)) return BadRequest("Upload the replacement file before creating a new version.");
        }
        var hasAttachment = messageType is "image" or "gif" or "sticker" or "emoji" or "file" or "audio" or "voice" or "video";
        if (hasAttachment && !IsValidStoredAttachment(groupTenantId.Value, request.GroupId, request.AttachmentUrl)) return BadRequest("Upload the attachment securely before sending it.");
        if (hasAttachment)
        {
            if (!request.AttachmentSizeBytes.HasValue || request.AttachmentSizeBytes is <= 0 or > MaxVideoBytes) return BadRequest("Provide a valid attachment size up to 500 MB.");
            var attachmentLimit = messageType is "image" or "gif" or "sticker" or "emoji" ? MaxImageBytes : messageType == "video" ? MaxVideoBytes : MaxAudioOrDocumentBytes;
            if (request.AttachmentSizeBytes > attachmentLimit) return BadRequest($"This {messageType} attachment exceeds its {attachmentLimit / 1024 / 1024} MB limit.");
            if (string.IsNullOrWhiteSpace(request.AttachmentMimeType) || request.AttachmentMimeType.Length > 160) return BadRequest("Provide a valid attachment MIME type.");
            if (request.AttachmentDurationSeconds is < 0 or > 86_400) return BadRequest("Attachment duration is invalid.");
            if (messageType is "voice" or "video" && !request.AttachmentDurationSeconds.HasValue) return BadRequest("Provide the media duration for voice and video messages.");
            if (messageType == "voice" && request.AttachmentDurationSeconds > 900) return BadRequest("Voice notes cannot be longer than 15 minutes.");
            if (messageType == "video" && request.AttachmentDurationSeconds > 300) return BadRequest("Video messages cannot be longer than 5 minutes.");
            if (request.AttachmentWidth is < 0 or > 50_000 || request.AttachmentHeight is < 0 or > 50_000) return BadRequest("Attachment dimensions are invalid.");
        }
        if (hasAttachment && request.AlbumId.HasValue)
        {
            var maximumAlbumItems = messageType == "image" ? 30 : messageType == "video" ? 10 : 10;
            var albumItems = await db.WorkspaceChatMessages.CountAsync(x => x.OrganizationGroupId == request.GroupId && x.SenderUserId == user.UserId && x.AlbumId == request.AlbumId, cancellationToken);
            if (albumItems >= maximumAlbumItems) return BadRequest($"This album cannot contain more than {maximumAlbumItems} {messageType switch { "image" => "images", "video" => "videos", _ => "files" }}.");
        }
        if (previousVersion is not null && previousVersion.MessageType != messageType) return BadRequest("A file version must keep the original media type.");
        if (!hasEncryptedContent && messageType == "location" && !IsValidLocationUrl(request.AttachmentUrl)) return BadRequest("A valid OpenStreetMap location is required.");
        if (!hasEncryptedContent && messageType == "cloud" && !IsValidCloudDocumentUrl(request.AttachmentUrl)) return BadRequest("Use a valid OneDrive, SharePoint, or Google Drive HTTPS sharing link.");
        if (!hasEncryptedContent && messageType == "app" && !IsValidExternalAppUrl(request.AttachmentUrl)) return BadRequest("Use a valid public HTTPS application link.");
        if (!hasEncryptedContent && messageType is ("product" or "order" or "payment") && !IsValidBusinessRoute(messageType, request.AttachmentUrl)) return BadRequest("Use a valid in-app business link.");
        var fileThreadId = previousVersion?.FileThreadId ?? (hasAttachment ? Guid.NewGuid() : (Guid?)null);
        var fileVersion = previousVersion is null ? 1 : Math.Max(1, previousVersion.FileVersion) + 1;

        var message = new WorkspaceChatMessage
        {
            TenantId = groupTenantId.Value, OrganizationGroupId = request.GroupId, SenderUserId = user.UserId, ClientMessageId = request.ClientMessageId,
            Body = body, MessageType = messageType, AttachmentUrl = request.AttachmentUrl?.Trim(),
            AttachmentName = request.AttachmentName?.Trim(), AttachmentSizeBytes = hasAttachment ? request.AttachmentSizeBytes : null,
            AttachmentMimeType = hasAttachment ? request.AttachmentMimeType?.Trim().ToLowerInvariant() : null,
            AttachmentDurationSeconds = hasAttachment ? request.AttachmentDurationSeconds : null,
            AttachmentWidth = hasAttachment ? request.AttachmentWidth : null, AttachmentHeight = hasAttachment ? request.AttachmentHeight : null,
            ThumbnailUrl = hasAttachment && IsValidStoredAttachment(groupTenantId.Value, request.GroupId, request.ThumbnailUrl) ? request.ThumbnailUrl : null,
            AlbumId = request.AlbumId, FileThreadId = fileThreadId,
            FileVersion = fileVersion, PreviousVersionMessageId = previousVersion?.WorkspaceChatMessageId, CallType = request.CallType?.Trim(),
            CallStatus = request.CallStatus?.Trim(), ReplyToMessageId = replyTo?.WorkspaceChatMessageId,
            ReplyPreview = replyTo is null || replyTo.IsEndToEndEncrypted ? null : replyTo.Body[..Math.Min(replyTo.Body.Length, 5000)],
            ReplySenderName = replyTo?.Sender.DisplayName, ScheduledForUtc = scheduledForUtc,
            DeliveredAtUtc = scheduledForUtc.HasValue && !isScheduledCallInvitation ? null : DateTime.UtcNow, IsSilent = request.IsSilent,
            SentAtUtc = DateTime.UtcNow, IsRead = false, IsEndToEndEncrypted = hasEncryptedContent,
            EncryptionEpochId = request.EncryptionEpochId, EncryptedPayload = request.EncryptedPayload, EncryptionNonce = request.EncryptionNonce,
            EncryptedPayloadVersion = request.EncryptedPayloadVersion, EncryptedAttachmentMetadata = request.EncryptedAttachmentMetadata,
            ExpiresAtUtc = requestedExpiry ?? (groupPolicy.DisappearingMessagesHours is > 0 ? DateTime.UtcNow.AddHours(groupPolicy.DisappearingMessagesHours.Value) : null),
            EncryptedEnvelopes = encryptedEnvelopes.Select(envelope => new WorkspaceChatEncryptedEnvelope { RecipientUserId = envelope.RecipientUserId, RecipientDeviceKeyId = envelope.RecipientDeviceKeyId, Ciphertext = envelope.Ciphertext, Iv = envelope.Iv, WrappedKey = envelope.WrappedKey, EphemeralPublicKeyJwk = envelope.EphemeralPublicKeyJwk }).ToList()
        };
        db.WorkspaceChatMessages.Add(message);
        try { await db.SaveChangesAsync(cancellationToken); }
        catch (DbUpdateException) when (request.ClientMessageId.HasValue)
        {
            db.Entry(message).State = EntityState.Detached;
            var existing = await MessageWithDetails().AsNoTracking().FirstOrDefaultAsync(x => x.OrganizationGroupId == request.GroupId && x.SenderUserId == user.UserId && x.ClientMessageId == request.ClientMessageId, cancellationToken);
            if (existing is not null) return Ok(ToDto(existing, user.UserId));
            throw;
        }
        // A self-chat has no other participant whose locally hidden conversation needs restoring.
        if (groupPolicy.Privacy != "self")
        {
            await db.WorkspaceChatPreferences.Where(x => x.OrganizationGroupId == request.GroupId && x.UserId != user.UserId && (x.IsHidden || x.IsDeletedLocally))
                .ExecuteUpdateAsync(updates => updates.SetProperty(x => x.IsHidden, false).SetProperty(x => x.IsDeletedLocally, false), cancellationToken);
        }
        // The message is durable at this point. Delivery extras must not turn a successfully
        // saved message into an HTTP failure (which makes the client incorrectly show Send failed).
        try
        {
            await RecordAudit(user, request.GroupId, isScheduledCallInvitation ? "call.scheduled" : scheduledForUtc.HasValue ? "message.scheduled" : "message.sent", message.WorkspaceChatMessageId, messageType, cancellationToken);
            if ((!scheduledForUtc.HasValue || isScheduledCallInvitation) && !message.IsSilent) await CreateChatNotifications(message, user, cancellationToken);
        }
        catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
        {
            logger.LogError(exception, "Workspace chat message {MessageId} was saved but its delivery extras failed.", message.WorkspaceChatMessageId);
        }
        var dto = ToDto(message, user.UserId, user.DisplayName, user.FirstName, user.LastName);
        if (!scheduledForUtc.HasValue || isScheduledCallInvitation)
        {
            try
            {
                await hub.Clients.Group(WorkspaceChatHub.GroupName(message.OrganizationGroupId)).SendAsync("MessageCreated", dto, cancellationToken);
                if (messageType != "business" && !isScheduledCallInvitation) await CreateBusinessAutoReply(message, user, cancellationToken);
            }
            catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
            {
                logger.LogError(exception, "Workspace chat message {MessageId} was saved but real-time delivery failed.", message.WorkspaceChatMessageId);
            }
        }
        return Ok(dto);
    }

    [HttpPost("upload")]
    [RequestSizeLimit(MaxUploadBytes)]
    public async Task<ActionResult<object>> Upload([FromForm] int groupId, IFormFile file, [FromForm] string? originalName, [FromForm] string? originalContentType, [FromForm] long? originalSize, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        if (!await CanPostToGroup(user, groupId, cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "Only channel administrators can publish here.");
        if (!await HasGroupPermission(user, groupId, "media", cancellationToken)) return StatusCode(StatusCodes.Status403Forbidden, "You do not have permission to send media here.");
        if (file is null || file.Length == 0) return BadRequest("Choose a file to upload.");
        if (file.Length > MaxUploadBytes) return BadRequest("Uploads cannot be larger than 501 MB.");

        var safeOriginalName = Path.GetFileName(string.IsNullOrWhiteSpace(originalName) ? file.FileName : originalName);
        var safeContentType = string.IsNullOrWhiteSpace(originalContentType) ? file.ContentType : originalContentType.Trim().ToLowerInvariant();
        var reportedSize = originalSize.GetValueOrDefault(file.Length);
        if (reportedSize <= 0 || reportedSize > MaxVideoBytes) return BadRequest("The original file size is invalid or exceeds 500 MB.");
        var extension = Path.GetExtension(safeOriginalName).ToLowerInvariant();
        var allowedExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            ".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".csv", ".zip", ".rar", ".7z", ".mp3", ".wav", ".m4a", ".aac", ".ogg", ".mp4", ".webm", ".mov", ".mkv", ".bin"
        };
        if (!allowedExtensions.Contains(extension)) return BadRequest("This file type is not supported.");
        var typeLimit = safeContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase) ? MaxImageBytes : safeContentType.StartsWith("video/", StringComparison.OrdinalIgnoreCase) ? MaxVideoBytes : MaxAudioOrDocumentBytes;
        if (reportedSize > typeLimit) return BadRequest($"{(safeContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase) ? "Images" : safeContentType.StartsWith("video/", StringComparison.OrdinalIgnoreCase) ? "Videos" : safeContentType.StartsWith("audio/", StringComparison.OrdinalIgnoreCase) ? "Audio files" : "Documents")} cannot exceed {typeLimit / 1024 / 1024} MB.");

        var groupTenantId = await GroupTenantId(groupId, cancellationToken);
        if (!groupTenantId.HasValue) return NotFound("The group is unavailable.");
        var storedExtension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (storedExtension != ".bin" && storedExtension != extension) return BadRequest("The upload metadata does not match the stored file.");
        var storedName = $"{Guid.NewGuid():N}{storedExtension}";
        var directory = Path.Combine(environment.ContentRootPath, "App_Data", "workspace-chat", groupTenantId.Value.ToString(), groupId.ToString());
        Directory.CreateDirectory(directory);
        await using (var stream = System.IO.File.Create(Path.Combine(directory, storedName)))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        return Ok(new
        {
            attachmentUrl = $"/api/workspace-chat/files/{storedName}?groupId={groupId}",
            attachmentName = safeOriginalName,
            messageType = safeContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase) ? "image" :
                safeContentType.StartsWith("audio/", StringComparison.OrdinalIgnoreCase) ? "audio" :
                safeContentType.StartsWith("video/", StringComparison.OrdinalIgnoreCase) ? "video" : "file"
        });
    }

    [HttpGet("files/{storedName}")]
    public async Task<IActionResult> Download(string storedName, [FromQuery] int groupId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken);
        if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var safeName = Path.GetFileName(storedName);
        if (!string.Equals(safeName, storedName, StringComparison.Ordinal)) return BadRequest();
        var groupTenantId = await GroupTenantId(groupId, cancellationToken);
        if (!groupTenantId.HasValue) return NotFound("The group is unavailable.");
        var path = Path.Combine(environment.ContentRootPath, "App_Data", "workspace-chat", groupTenantId.Value.ToString(), groupId.ToString(), safeName);
        if (!System.IO.File.Exists(path)) return NotFound();
        var provider = new FileExtensionContentTypeProvider();
        if (!provider.TryGetContentType(path, out var contentType)) contentType = "application/octet-stream";
        return PhysicalFile(path, contentType, enableRangeProcessing: true);
    }

    [HttpGet("{messageId:long}/versions")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatMessageDto>>> GetFileVersions(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var source = await db.WorkspaceChatMessages.AsNoTracking().FirstOrDefaultAsync(x => x.WorkspaceChatMessageId == messageId && x.AttachmentUrl != null, cancellationToken);
        if (source is null) return NotFound();
        if (!await CanAccessGroup(user, source.OrganizationGroupId, cancellationToken)) return Forbid();
        var visibleFromUtc = await MessageVisibilityStart(user, source.OrganizationGroupId, cancellationToken);
        if (visibleFromUtc.HasValue && source.SentAtUtc < visibleFromUtc.Value) return NotFound();
        if (source.FileThreadId is null) return Ok(new[] { ToDto(await MessageWithDetails().AsNoTracking().FirstAsync(x => x.WorkspaceChatMessageId == messageId, cancellationToken), user.UserId) });
        var versionsQuery = MessageWithDetails().AsNoTracking().Where(x => x.OrganizationGroupId == source.OrganizationGroupId && x.FileThreadId == source.FileThreadId);
        if (visibleFromUtc.HasValue) versionsQuery = versionsQuery.Where(x => x.SentAtUtc >= visibleFromUtc.Value);
        var versions = await versionsQuery
            .OrderByDescending(x => x.FileVersion).ToListAsync(cancellationToken);
        return Ok(versions.Select(x => ToDto(x, user.UserId)));
    }

    [HttpGet("media-library")]
    public async Task<ActionResult<IEnumerable<WorkspaceChatMessageDto>>> GetMediaLibrary([FromQuery] int groupId, [FromQuery] string type = "gif", [FromQuery] string? search = null, CancellationToken cancellationToken = default)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (!await CanAccessGroup(user, groupId, cancellationToken)) return Forbid();
        var mediaType = type.Trim().ToLowerInvariant(); if (mediaType is not ("gif" or "sticker" or "emoji")) return BadRequest("Choose GIF, sticker, or emoji media.");
        var visibleFromUtc = await MessageVisibilityStart(user, groupId, cancellationToken);
        var term = search?.Trim();
        var query = MessageWithDetails().AsNoTracking().Where(x => x.OrganizationGroupId == groupId && !x.IsEndToEndEncrypted && x.MessageType == mediaType && x.AttachmentUrl != null);
        if (visibleFromUtc.HasValue) query = query.Where(x => x.SentAtUtc >= visibleFromUtc.Value);
        if (!string.IsNullOrWhiteSpace(term)) query = query.Where(x => x.Body.Contains(term) || (x.AttachmentName != null && x.AttachmentName.Contains(term)));
        var items = await query.OrderByDescending(x => x.SentAtUtc).Take(50).ToListAsync(cancellationToken);
        return Ok(items.Select(x => ToDto(x, user.UserId)));
    }

    private static WorkspaceChatMessageDto ToDto(WorkspaceChatMessage x, long currentUserId, string? name = null, string? firstName = null, string? lastName = null)
    {
        var senderName = name ?? x.Sender.DisplayName;
        var first = firstName ?? x.Sender.FirstName;
        var last = lastName ?? x.Sender.LastName;
        return new WorkspaceChatMessageDto(x.WorkspaceChatMessageId, x.OrganizationGroupId, x.SenderUserId, senderName,
            string.IsNullOrWhiteSpace(first) ? null : first[..1] + (string.IsNullOrWhiteSpace(last) ? "" : last[..1]),
            x.Body, x.MessageType, x.AttachmentUrl, x.AttachmentName, x.CallType, x.CallStatus,
            x.ReplyToMessageId, x.ReplyPreview, x.ReplySenderName, x.IsPinned,
            x.Reactions.GroupBy(reaction => reaction.Emoji)
                .Select(group => new WorkspaceChatReactionDto(group.Key, group.Count(), group.Any(reaction => reaction.UserId == currentUserId))).ToArray(),
            x.ReadReceipts.Count, x.Stars.Any(star => star.UserId == currentUserId),
            x.Poll is null ? null : new WorkspaceChatPollDto(x.Poll.WorkspaceChatPollId, x.Poll.Question, x.Poll.AllowsMultiple,
                x.Poll.Options.OrderBy(option => option.SortOrder).Select(option => new WorkspaceChatPollOptionDto(option.WorkspaceChatPollOptionId, option.Text, option.Votes.Count, option.Votes.Any(vote => vote.UserId == currentUserId))).ToArray(), x.Poll.IsAnonymous, Utc(x.Poll.ClosesAtUtc), Utc(x.Poll.ClosedAtUtc)),
            x.Task is null ? null : new WorkspaceChatTaskDto(x.Task.WorkspaceChatTaskId, x.Task.Title, x.Task.Description, Utc(x.Task.DueAtUtc), x.Task.AssignedUserId, x.Task.Status, Utc(x.Task.CompletedAtUtc)),
            Utc(x.ScheduledForUtc), Utc(x.DeliveredAtUtc), x.IsSilent,
            Utc(x.SentAtUtc), Utc(x.EditedAtUtc), x.IsRead, x.SenderUserId == currentUserId,
            x.AlbumId, x.FileThreadId, Math.Max(1, x.FileVersion), x.PreviousVersionMessageId,
            x.IsEndToEndEncrypted, x.EncryptedEnvelopes.Where(envelope => envelope.RecipientUserId == currentUserId)
                .Select(envelope => new WorkspaceChatEncryptedEnvelopeDto(envelope.RecipientDeviceKeyId, envelope.Ciphertext, envelope.Iv, envelope.WrappedKey, envelope.EphemeralPublicKeyJwk)).ToArray(),
            x.EncryptionEpochId, x.EncryptedPayload, x.EncryptionNonce, x.EncryptedPayloadVersion, x.EncryptedAttachmentMetadata,
            x.IsTombstoned, Utc(x.TombstonedAtUtc), Utc(x.ExpiresAtUtc), x.ForwardedFromMessageId, x.Saves.Any(save => save.UserId == currentUserId),
            x.AttachmentSizeBytes, x.AttachmentMimeType, x.AttachmentDurationSeconds, x.AttachmentWidth, x.AttachmentHeight, x.ThumbnailUrl);
    }

    // SQL Server does not retain DateTime.Kind. Chat timestamps are stored as UTC, so restore
    // that kind before JSON serialization; the browser can then convert them to its system time.
    private static DateTime Utc(DateTime value) => value.Kind == DateTimeKind.Unspecified ? DateTime.SpecifyKind(value, DateTimeKind.Utc) : value.ToUniversalTime();
    private static DateTime? Utc(DateTime? value) => value.HasValue ? Utc(value.Value) : null;

    private static WorkspaceChatWikiPageDto ToWikiDto(WorkspaceChatWikiPage page) => new(page.WorkspaceChatWikiPageId, page.OrganizationGroupId, page.Title, page.Body, page.Version, page.UpdatedByUserId, page.UpdatedByUser.DisplayName, page.CreatedAtUtc, page.UpdatedAtUtc);

    private static WorkspaceChatContactRequestDto ToContactRequestDto(WorkspaceChatContactRequest request, long currentUserId, int? directGroupId = null)
    {
        var incoming = request.RecipientUserId == currentUserId;
        var other = incoming ? request.RequesterUser : request.RecipientUser;
        var accepted = request.Status == "accepted";
        return new(request.WorkspaceChatContactRequestId, request.RequesterUserId, request.RequesterUser.DisplayName, accepted ? request.RequesterUser.UserName : MaskEmail(request.RequesterUser.UserName),
            request.RecipientUserId, request.RecipientUser.DisplayName, accepted ? request.RecipientUser.UserName : MaskEmail(request.RecipientUser.UserName), request.Status, incoming ? "incoming" : "outgoing",
            other.UserId, other.DisplayName, accepted ? other.UserName : MaskEmail(other.UserName), accepted ? "friends" : incoming ? "incoming-pending" : "outgoing-pending",
            request.CreatedAtUtc, request.RespondedAtUtc, directGroupId);
    }

    private Task<bool> AreAcceptedContacts(long firstUserId, long secondUserId, CancellationToken cancellationToken) =>
        db.WorkspaceChatContactRequests.AsNoTracking().AnyAsync(x => x.Status == "accepted" &&
            ((x.RequesterUserId == firstUserId && x.RecipientUserId == secondUserId) || (x.RequesterUserId == secondUserId && x.RecipientUserId == firstUserId)), cancellationToken);

    private Task<int?> FindDirectGroupId(long firstUserId, long secondUserId, CancellationToken cancellationToken) =>
        db.OrganizationGroups.AsNoTracking().Where(x => x.Privacy == "direct" && x.IsActive != false &&
                db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == x.OrganizationGroupId && member.TenantUserId == firstUserId && member.IsActive != false) &&
                db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == x.OrganizationGroupId && member.TenantUserId == secondUserId && member.IsActive != false) &&
                db.OrganizationGroupMembers.Count(member => member.OrganizationGroupId == x.OrganizationGroupId && member.IsActive != false) == 2)
            .Select(x => (int?)x.OrganizationGroupId).FirstOrDefaultAsync(cancellationToken);

    private async Task NotifyContactChanged(WorkspaceChatContactRequest request, string action, CancellationToken cancellationToken, int? directGroupId = null)
    {
        var payload = new { requestId = request.WorkspaceChatContactRequestId, action, requesterUserId = request.RequesterUserId, recipientUserId = request.RecipientUserId, directGroupId };
        await Task.WhenAll(
            hub.Clients.User(request.RequesterUserId.ToString(CultureInfo.InvariantCulture)).SendAsync("ContactStatusChanged", payload, cancellationToken),
            hub.Clients.User(request.RecipientUserId.ToString(CultureInfo.InvariantCulture)).SendAsync("ContactStatusChanged", payload, cancellationToken));
    }

    private static string MaskEmail(string email)
    {
        var parts = email.Split('@', 2); if (parts.Length != 2) return "Private account";
        var local = parts[0]; var visible = local.Length == 0 ? "*" : local[..1];
        return $"{visible}{new string('*', Math.Clamp(local.Length - 1, 2, 8))}@{parts[1]}";
    }

    private static string? ToProfileImageDataUrl(byte[]? photo) => photo is { Length: > 0 } ? $"data:image/jpeg;base64,{Convert.ToBase64String(photo)}" : null;

    private async Task<(int groupId, string name)> EnsureDirectChat(TenantUser first, TenantUser second, CancellationToken cancellationToken)
    {
        var existing = await db.OrganizationGroups.AsNoTracking().Where(x => x.Privacy == "direct" && x.IsActive != false &&
            db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == x.OrganizationGroupId && member.TenantUserId == first.UserId && member.IsActive != false) &&
            db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == x.OrganizationGroupId && member.TenantUserId == second.UserId && member.IsActive != false) &&
            db.OrganizationGroupMembers.Count(member => member.OrganizationGroupId == x.OrganizationGroupId && member.IsActive != false) == 2)
            .Select(x => new { groupId = x.OrganizationGroupId, x.Name }).FirstOrDefaultAsync(cancellationToken);
        if (existing is not null) return (existing.groupId, existing.Name);
        var now = DateTime.UtcNow;
        var group = new OrganizationGroup { TenantId = first.TenantId, Name = $"{first.DisplayName} & {second.DisplayName}", About = "Private conversation", Privacy = "direct", RequireAdminApproval = true, IsActive = true, CreatedByUserId = first.UserId, CreatedOn = now };
        group.Members.Add(new OrganizationGroupMember { TenantUserId = first.UserId, IsAdmin = true, IsActive = true, IsExternal = false, AddedByUserId = first.UserId, AddedOn = now, ChatHistoryVisibleFromUtc = now });
        group.Members.Add(new OrganizationGroupMember { TenantUserId = second.UserId, IsAdmin = false, IsActive = true, IsExternal = second.TenantId != first.TenantId, AddedByUserId = first.UserId, AddedOn = now, ChatHistoryVisibleFromUtc = now });
        db.OrganizationGroups.Add(group); await db.SaveChangesAsync(cancellationToken);
        return (group.OrganizationGroupId, group.Name);
    }

    private IQueryable<WorkspaceChatMessage> MessageWithDetails() => db.WorkspaceChatMessages
        .Include(x => x.Sender).Include(x => x.Reactions).Include(x => x.ReadReceipts).Include(x => x.Stars)
        .Include(x => x.Poll).ThenInclude(x => x!.Options).ThenInclude(x => x.Votes).Include(x => x.Task).Include(x => x.EncryptedEnvelopes).Include(x => x.Deletions).Include(x => x.Saves).Include(x => x.EditVersions);

    private static WorkspaceChatMessage NewMessage(TenantUser user, int groupId, string body, string messageType) => new()
    {
        TenantId = user.TenantId, OrganizationGroupId = groupId, SenderUserId = user.UserId,
        Body = body, MessageType = messageType, SentAtUtc = DateTime.UtcNow, DeliveredAtUtc = DateTime.UtcNow, IsRead = false
    };

    private static WorkspaceChatPreferenceDto ToPreferenceDto(WorkspaceChatPreference? preference) => new(
        preference?.IsMuted ?? false, preference?.IsArchived ?? false, preference?.IsPinned ?? false,
        preference?.ClearBeforeUtc, preference?.DisappearingMessagesHours, preference?.NotificationLevel ?? "all", preference?.NotificationSound ?? "default", preference?.ShowNotificationPreview ?? true, preference?.BusinessLabel,
        preference?.IsHidden ?? false, preference?.IsDeletedLocally ?? false, preference?.MarkedUnreadAtUtc, preference?.UnreadFromMessageId, preference?.Theme, preference?.Wallpaper, preference?.MediaAutoDownload ?? "inherit", preference?.MediaVisible ?? true, preference?.IsChatLocked ?? false);

    private static WorkspaceChatBusinessProfileDto ToBusinessProfileDto(WorkspaceChatBusinessProfile profile) => new(profile.OrganizationGroupId, profile.BusinessName, profile.Category, profile.Description, profile.Email, profile.Website, profile.Address, profile.GreetingEnabled, profile.GreetingMessage, profile.AwayEnabled, profile.AwayMessage, profile.UpdatedAtUtc);
    private static string? Clean(string? value) { var cleaned = value?.Trim(); return string.IsNullOrWhiteSpace(cleaned) ? null : cleaned; }

    private async Task<WorkspaceChatPreference> GetOrCreatePreference(TenantUser user, int groupId, CancellationToken cancellationToken)
    {
        var preference = await db.WorkspaceChatPreferences.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.UserId == user.UserId, cancellationToken);
        if (preference is not null) return preference;
        preference = new WorkspaceChatPreference { TenantId = user.TenantId, OrganizationGroupId = groupId, UserId = user.UserId };
        db.WorkspaceChatPreferences.Add(preference);
        return preference;
    }

    private Task<bool> CanAccessGroup(TenantUser user, int groupId, CancellationToken cancellationToken) =>
        OrganizationGroupAccess.CanAccessAsync(db, user.UserId, groupId, cancellationToken);

    private Task<int?> GroupTenantId(int groupId, CancellationToken cancellationToken) =>
        db.OrganizationGroups.AsNoTracking()
            .Where(group => group.OrganizationGroupId == groupId && group.IsActive != false)
            .Select(group => (int?)group.TenantId)
            .FirstOrDefaultAsync(cancellationToken);

    // A group has one shared conversation.  Membership controls access to it, but it
    // must not make the conversation look different for members who joined later.
    // Personal clear/retention preferences are still applied by each caller.
    private async Task<DateTime?> MessageVisibilityStart(TenantUser user, int groupId, CancellationToken cancellationToken) =>
        await db.OrganizationGroupMembers.AsNoTracking().Where(x => x.OrganizationGroupId == groupId && x.TenantUserId == user.UserId && x.IsActive != false)
            .Select(x => x.ChatHistoryVisibleFromUtc).FirstOrDefaultAsync(cancellationToken);

    private static string NormalizeLanguage(string? value, string fallback)
    {
        var normalized = (value ?? fallback).Trim();
        return Regex.IsMatch(normalized, "^[A-Za-z]{2,3}(-[A-Za-z]{2,4})?$") || normalized == "auto" ? normalized : fallback;
    }

    private Task<bool> CanManageGroup(TenantUser user, int groupId, CancellationToken cancellationToken) =>
        OrganizationGroupAccess.CanManageAsync(db, user.UserId, groupId, cancellationToken);

    private async Task<bool> CanPostToGroup(TenantUser user, int groupId, CancellationToken cancellationToken)
    {
        var group = await db.OrganizationGroups.AsNoTracking()
            .Where(x => x.OrganizationGroupId == groupId && x.IsActive != false)
            .Select(x => new { x.Privacy, x.MessagePermission, x.SendMessagesPermission })
            .FirstOrDefaultAsync(cancellationToken);
        if (group is null) return false;
        if (group.SendMessagesPermission == "admins-only" || group.Privacy is "channel" or "broadcast") return await CanManageGroup(user, groupId, cancellationToken);
        // Closed, open, and community groups are collaborative conversations: every
        // active member can send.  Read-only publishing is reserved for channels and
        // broadcasts above.
        if (group.Privacy != "direct") return await CanAccessGroup(user, groupId, cancellationToken);
        var otherUserId = await db.OrganizationGroupMembers.AsNoTracking().Where(x => x.OrganizationGroupId == groupId && x.TenantUserId != user.UserId && x.IsActive != false).Select(x => (long?)x.TenantUserId).FirstOrDefaultAsync(cancellationToken);
        return otherUserId.HasValue && await AreAcceptedContacts(user.UserId, otherUserId.Value, cancellationToken);
    }

    private Task<bool> IsGroupMember(int groupId, long userId, CancellationToken cancellationToken) =>
        db.OrganizationGroups.AnyAsync(group => group.OrganizationGroupId == groupId &&
            (group.CreatedByUserId == userId || db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == groupId && member.TenantUserId == userId && member.IsActive != false)), cancellationToken);

    private async Task CreateChatNotifications(WorkspaceChatMessage message, TenantUser sender, CancellationToken cancellationToken)
    {
        // The server cannot know whether a particular browser can decrypt a legacy
        // row, so legacy ciphertext is excluded from notification surfaces.
        if (message.IsEndToEndEncrypted) return;
        var group = await db.OrganizationGroups.AsNoTracking()
            .Where(x => x.OrganizationGroupId == message.OrganizationGroupId)
            .Select(x => new { x.Name, x.CreatedByUserId })
            .FirstAsync(cancellationToken);
        var recipients = await db.OrganizationGroupMembers.AsNoTracking()
            .Where(x => x.OrganizationGroupId == message.OrganizationGroupId && x.IsActive != false && !x.IsMuted && x.TenantUserId != sender.UserId && x.TenantUser.IsActive != false)
            .Select(x => new { UserId = x.TenantUserId, x.TenantUser.DisplayName, x.TenantUser.FirstName })
            .ToListAsync(cancellationToken);
        if (group.CreatedByUserId != sender.UserId && recipients.All(x => x.UserId != group.CreatedByUserId))
        {
            var owner = await db.TenantUsers.AsNoTracking().Where(x => x.UserId == group.CreatedByUserId && x.IsActive != false)
                .Select(x => new { UserId = x.UserId, x.DisplayName, x.FirstName }).FirstOrDefaultAsync(cancellationToken);
            if (owner is not null) recipients.Add(owner);
        }

        var recipientIds = recipients.Select(x => x.UserId).ToArray();
        var preferences = await db.WorkspaceChatPreferences.AsNoTracking()
            .Where(x => x.OrganizationGroupId == message.OrganizationGroupId && recipientIds.Contains(x.UserId))
            .ToDictionaryAsync(x => x.UserId, cancellationToken);
        var usersBlockingSender = await db.WorkspaceChatBlocks.AsNoTracking()
            .Where(x => x.BlockedUserId == sender.UserId && recipientIds.Contains(x.UserId))
            .Select(x => x.UserId).ToListAsync(cancellationToken);

        static string MentionKey(string? value) => new string((value ?? string.Empty).Where(char.IsLetterOrDigit).ToArray()).ToLowerInvariant();
        var bodyKey = message.Body.ToLowerInvariant();
        var replyRecipientId = message.ReplyToMessageId.HasValue ? await db.WorkspaceChatMessages.AsNoTracking().Where(x => x.WorkspaceChatMessageId == message.ReplyToMessageId).Select(x => (long?)x.SenderUserId).FirstOrDefaultAsync(cancellationToken) : null;
        var pushTargets = new List<(long UserId, string Title, string Body)>();
        foreach (var recipient in recipients.Where(x => !usersBlockingSender.Contains(x.UserId)))
        {
            preferences.TryGetValue(recipient.UserId, out var preference);
            if (preference?.IsMuted == true || preference?.NotificationLevel == "none") continue;
            var mentioned = (!string.IsNullOrEmpty(MentionKey(recipient.DisplayName)) && bodyKey.Contains($"@{MentionKey(recipient.DisplayName)}")) ||
                (!string.IsNullOrEmpty(MentionKey(recipient.FirstName)) && bodyKey.Contains($"@{MentionKey(recipient.FirstName)}"));
            var isReply = replyRecipientId == recipient.UserId;
            var priority = message.MessageType == "call" || mentioned || isReply || message.Body.StartsWith("Meeting scheduled", StringComparison.OrdinalIgnoreCase);
            if (preference?.NotificationLevel == "priority" && !priority) continue;
            var title = message.MessageType == "call" ? $"Call started in {group.Name}" : mentioned ? $"New mention in {group.Name}" : isReply ? $"New reply in {group.Name}" : $"New message in {group.Name}";
            var notificationBody = preference?.ShowNotificationPreview == false ? $"{sender.DisplayName} sent a message" : $"{sender.DisplayName}: {message.Body[..Math.Min(message.Body.Length, 450)]}";
            db.UserNotifications.Add(new UserNotification
            {
                UserId = recipient.UserId,
                Title = title,
                Message = notificationBody,
                Category = "Chat", ActionLabel = "Open chat", ActionUrl = $"/chat?groupId={message.OrganizationGroupId}", IsRead = false, CreatedAtUtc = DateTime.UtcNow
            });
            pushTargets.Add((recipient.UserId, title, notificationBody));
        }
        await db.SaveChangesAsync(cancellationToken);
        if (pushGateway.IsEnabled && pushTargets.Count > 0)
        {
            var pushRecipientIds = pushTargets.Select(x => x.UserId).Distinct().ToArray();
            var devices = await db.WorkspacePushDevices.AsNoTracking()
                .Where(x => pushRecipientIds.Contains(x.UserId) && x.IsActive)
                .ToListAsync(cancellationToken);
            var targetByUser = pushTargets.ToDictionary(x => x.UserId);
            var deliveries = new List<WorkspacePushMessage>();
            foreach (var device in devices)
            {
                if (!targetByUser.TryGetValue(device.UserId, out var target)) continue;
                try
                {
                    deliveries.Add(new WorkspacePushMessage(_pushTokenProtector.Unprotect(device.ProtectedToken), device.Platform, target.Title, target.Body,
                        $"/chat?groupId={message.OrganizationGroupId}", message.OrganizationGroupId, message.WorkspaceChatMessageId));
                }
                catch (CryptographicException) { /* Ignore tokens encrypted with a retired data-protection key. */ }
            }
            try { await pushGateway.SendAsync(deliveries, cancellationToken); }
            catch (HttpRequestException) { /* Push delivery must never fail message delivery. */ }
            catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested) { /* Provider timeout. */ }
        }
    }

    private Task<WorkspaceChatCallSession?> ActiveCallSession(int tenantId, int groupId, CancellationToken cancellationToken) =>
        db.WorkspaceChatCallSessions.Include(x => x.Participants)
            .Where(x => x.TenantId == tenantId && x.OrganizationGroupId == groupId && x.Status == "active")
            .OrderByDescending(x => x.StartedAtUtc).FirstOrDefaultAsync(cancellationToken);

    private static bool CanManageMeeting(WorkspaceChatCallSession session, long userId) => session.HostUserId == userId ||
        session.Participants.Any(x => x.UserId == userId && x.IsCoHost && x.AdmissionStatus == "admitted" && x.LeftAtUtc == null);

    private WorkspaceMeetingIntegrationDto ToMeetingIntegration(WorkspaceChatCallSession? session) => new(
        meetingGateway.DialInEnabled, meetingGateway.LiveStreamingEnabled, session?.WorkspaceChatCallSessionId,
        session?.DialInPhoneNumber, session?.DialInAccessCode, session?.LiveStreamPlatform, session?.LiveStreamStatus, session?.LiveStreamPlaybackUrl);

    private string MeetingJoinUrl(int groupId)
    {
        var configured = meetingGateway.PublicAppBaseUrl?.Trim();
        var root = Uri.TryCreate(configured, UriKind.Absolute, out var configuredUri) && configuredUri.Scheme is "https" or "http"
            ? configuredUri.GetLeftPart(UriPartial.Authority) + configuredUri.AbsolutePath.TrimEnd('/')
            : $"{Request.Scheme}://{Request.Host}";
        return $"{root}/chat?meeting={groupId}";
    }

    private async Task<TenantUser?> CurrentUser(CancellationToken cancellationToken)
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return long.TryParse(id, out var userId) ? await db.TenantUsers.FirstOrDefaultAsync(x => x.UserId == userId && x.IsActive != false, cancellationToken) : null;
    }

    private async Task<string?> DetectSpam(TenantUser user, int groupId, string body, string messageType, CancellationToken cancellationToken)
    {
        if (messageType == "call") return null;
        var since = DateTime.UtcNow.AddMinutes(-1);
        var recent = await db.WorkspaceChatMessages.AsNoTracking().Where(x => x.OrganizationGroupId == groupId && x.SenderUserId == user.UserId && x.SentAtUtc >= since).OrderByDescending(x => x.SentAtUtc).Select(x => x.Body).Take(25).ToListAsync(cancellationToken);
        if (recent.Count >= 20) return "too many messages in a short period";
        if (recent.Count(x => string.Equals(x, body, StringComparison.OrdinalIgnoreCase)) >= 3) return "repeated duplicate content";
        if (Regex.Matches(body, @"https?://", RegexOptions.IgnoreCase).Count > 8) return "too many links";
        if (Regex.IsMatch(body, @"(.)\1{39,}")) return "excessive repeated characters";
        return null;
    }

    private async Task CreateBusinessAutoReply(WorkspaceChatMessage incoming, TenantUser sender, CancellationToken cancellationToken)
    {
        var profile = await db.WorkspaceChatBusinessProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.TenantId == sender.TenantId && x.OrganizationGroupId == incoming.OrganizationGroupId, cancellationToken);
        if (profile is null || profile.UpdatedByUserId == sender.UserId || (!profile.AwayEnabled && !profile.GreetingEnabled)) return;
        string? response = null; string? marker = null;
        if (profile.AwayEnabled && !string.IsNullOrWhiteSpace(profile.AwayMessage))
        {
            var since = DateTime.UtcNow.AddHours(-12);
            var recentlySent = await db.WorkspaceChatMessages.AsNoTracking().AnyAsync(x => x.OrganizationGroupId == incoming.OrganizationGroupId && x.SenderUserId == profile.UpdatedByUserId && x.MessageType == "business" && x.CallStatus == "away" && x.SentAtUtc >= since, cancellationToken);
            if (!recentlySent) { response = profile.AwayMessage; marker = "away"; }
        }
        if (response is null && profile.GreetingEnabled && !string.IsNullOrWhiteSpace(profile.GreetingMessage))
        {
            var senderHasHistory = await db.WorkspaceChatMessages.AsNoTracking().AnyAsync(x => x.OrganizationGroupId == incoming.OrganizationGroupId && x.SenderUserId == sender.UserId && x.WorkspaceChatMessageId != incoming.WorkspaceChatMessageId, cancellationToken);
            if (!senderHasHistory) { response = profile.GreetingMessage; marker = "greeting"; }
        }
        if (response is null) return;
        var businessOwner = await db.TenantUsers.FirstOrDefaultAsync(x => x.UserId == profile.UpdatedByUserId && x.IsActive != false, cancellationToken); if (businessOwner is null) return;
        var automated = NewMessage(businessOwner, incoming.OrganizationGroupId, response, "business"); automated.TenantId = incoming.TenantId; automated.CallStatus = marker; automated.IsSilent = false;
        db.WorkspaceChatMessages.Add(automated); await db.SaveChangesAsync(cancellationToken);
        var dto = ToDto(automated, sender.UserId, businessOwner.DisplayName, businessOwner.FirstName, businessOwner.LastName);
        await hub.Clients.Group(WorkspaceChatHub.GroupName(incoming.OrganizationGroupId)).SendAsync("MessageCreated", dto, cancellationToken);
    }

    private static bool IsValidEcPublicJwk(string? value)
    {
        if (string.IsNullOrWhiteSpace(value) || value.Length > 2000) return false;
        try
        {
            using var document = JsonDocument.Parse(value); var root = document.RootElement;
            return root.ValueKind == JsonValueKind.Object && !root.TryGetProperty("d", out _) &&
                root.TryGetProperty("kty", out var kty) && kty.GetString() == "EC" && root.TryGetProperty("crv", out var curve) && curve.GetString() == "P-256" &&
                root.TryGetProperty("x", out var x) && IsValidBase64Url(x.GetString(), 32) && root.TryGetProperty("y", out var y) && IsValidBase64Url(y.GetString(), 32);
        }
        catch (JsonException) { return false; }
    }

    private static bool IsValidEncryptedEnvelope(WorkspaceChatEncryptedEnvelopeRequest envelope) =>
        envelope.RecipientUserId > 0 && envelope.RecipientDeviceKeyId != Guid.Empty && IsValidBase64(envelope.Ciphertext, 1, 9000) &&
        IsValidBase64(envelope.Iv, 12, 12) && IsValidBase64(envelope.WrappedKey, 40, 40) && IsValidEcPublicJwk(envelope.EphemeralPublicKeyJwk);

    private static Dictionary<Guid, WorkspaceChatDeviceEncryptionKey> DistinctDeviceKeys(IEnumerable<WorkspaceChatDeviceEncryptionKey> keys) =>
        keys.GroupBy(key => key.DeviceKeyId).ToDictionary(
            group => group.Key,
            group => group.OrderByDescending(key => key.LastUsedAtUtc).ThenByDescending(key => key.CreatedAtUtc).First());

    private static bool IsUniqueConstraintViolation(DbUpdateException exception) =>
        exception.InnerException is SqlException { Number: 2601 or 2627 };

    private static bool IsValidBase64(string? value, int minimumBytes, int maximumBytes)
    {
        if (string.IsNullOrWhiteSpace(value) || value.Length > maximumBytes * 2) return false;
        try { var bytes = Convert.FromBase64String(value); return bytes.Length >= minimumBytes && bytes.Length <= maximumBytes; }
        catch (FormatException) { return false; }
    }

    private static bool IsEmojiOnlyText(string value)
    {
        var compact = Regex.Replace(value, @"\s", string.Empty);
        return compact.Length > 0 && Regex.IsMatch(compact, @"^(?:[\u200D\uFE0F\u2600-\u27BF]|\p{Cs})+$");
    }

    private static bool IsValidBase64Url(string? value, int expectedBytes)
    {
        if (string.IsNullOrWhiteSpace(value)) return false;
        try { var normalized = value.Replace('-', '+').Replace('_', '/').PadRight((value.Length + 3) / 4 * 4, '='); return Convert.FromBase64String(normalized).Length == expectedBytes; }
        catch (FormatException) { return false; }
    }

    private async Task RecordAudit(TenantUser actor, int? groupId, string action, long? messageId, string? details, CancellationToken cancellationToken)
    {
        var auditTenantId = groupId.HasValue
            ? await db.OrganizationGroups.AsNoTracking().Where(x => x.OrganizationGroupId == groupId.Value).Select(x => (int?)x.TenantId).FirstOrDefaultAsync(cancellationToken) ?? actor.TenantId
            : actor.TenantId;
        db.WorkspaceChatAuditEvents.Add(new WorkspaceChatAuditEvent
        {
            TenantId = auditTenantId,
            OrganizationGroupId = groupId,
            ActorUserId = actor.UserId,
            WorkspaceChatMessageId = messageId,
            Action = action[..Math.Min(action.Length, 80)],
            Details = string.IsNullOrWhiteSpace(details) ? null : details.Trim()[..Math.Min(details.Trim().Length, 1000)],
            CreatedAtUtc = DateTime.UtcNow
        });
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task<WorkspaceChatUserSettings> GetOrCreateUserSettings(long userId, CancellationToken cancellationToken)
    {
        var settings = await db.WorkspaceChatUserSettings.FirstOrDefaultAsync(x => x.UserId == userId, cancellationToken);
        if (settings is not null) return settings;
        settings = new WorkspaceChatUserSettings { UserId = userId, UpdatedAtUtc = DateTime.UtcNow };
        db.WorkspaceChatUserSettings.Add(settings); return settings;
    }

    private static WorkspaceChatUserSettingsDto ToUserSettingsDto(WorkspaceChatUserSettings x) => new(x.ShowPresence, x.SendReadReceipts, x.ProfileVisibility, x.GroupInviteEligibility, x.DefaultDisappearingMessagesHours, x.DirectNotificationLevel, x.GroupNotificationLevel, x.CallNotificationLevel, x.NotificationSound, x.NotificationVibration, x.ShowNotificationPreview, x.Theme, x.Wallpaper, x.Density, x.FontSize, x.WifiAutoDownload, x.CellularAutoDownload, x.RoamingAutoDownload, x.UploadQuality, x.Language, x.ReduceMotion, x.HighContrast, x.EndToEndEncryptionEnabled, x.UpdatedAtUtc);

    private static bool AssignChoice(string? input, IReadOnlyCollection<string> choices, Action<string> assign)
    {
        if (input is null) return true; var value = input.Trim().ToLowerInvariant(); if (!choices.Contains(value)) return false; assign(value); return true;
    }

    private static string? CleanLimited(string? value, int maximum)
    {
        var clean = value?.Trim(); if (string.IsNullOrWhiteSpace(clean)) return null; return clean[..Math.Min(clean.Length, maximum)];
    }

    private static WorkspaceChatPermissionSetDto ToPermissionsDto(OrganizationGroup group) => new(group.SendMessagesPermission, group.SendMediaPermission, group.EditInfoPermission, group.AddMembersPermission, group.PinMessagesPermission, group.CreatePollsPermission, group.MentionEveryonePermission, group.RemoveMessagesPermission);

    private async Task<bool> HasGroupPermission(TenantUser user, int groupId, string capability, CancellationToken cancellationToken)
    {
        var row = await db.OrganizationGroups.AsNoTracking().Where(group => group.OrganizationGroupId == groupId && group.IsActive != false &&
            (group.CreatedByUserId == user.UserId || db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == groupId && member.TenantUserId == user.UserId && member.IsActive != false)))
            .Select(group => new { IsOwner = group.CreatedByUserId == user.UserId || group.OwnerUserId == user.UserId, IsAdmin = db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == groupId && member.TenantUserId == user.UserId && member.IsAdmin && member.IsActive != false), group.SendMessagesPermission, group.SendMediaPermission, group.EditInfoPermission, group.AddMembersPermission, group.PinMessagesPermission, group.CreatePollsPermission, group.MentionEveryonePermission, group.RemoveMessagesPermission }).FirstOrDefaultAsync(cancellationToken);
        if (row is null) return false; var required = capability switch { "send" => row.SendMessagesPermission, "media" => row.SendMediaPermission, "info" => row.EditInfoPermission, "members" => row.AddMembersPermission, "pin" => row.PinMessagesPermission, "polls" => row.CreatePollsPermission, "everyone" => row.MentionEveryonePermission, "remove" => row.RemoveMessagesPermission, _ => "admins-only" };
        return required == "all-members" || row.IsOwner || row.IsAdmin;
    }

    private WorkspaceChatInviteDto ToInviteDto(WorkspaceChatConversationInvite invite, string? token)
    {
        var configured = meetingGateway.PublicAppBaseUrl?.Trim();
        var root = Uri.TryCreate(configured, UriKind.Absolute, out var configuredUri) && configuredUri.Scheme is "https" or "http"
            ? configuredUri.GetLeftPart(UriPartial.Authority) + configuredUri.AbsolutePath.TrimEnd('/')
            : $"{Request.Scheme}://{Request.Host}";
        var url = token is null ? string.Empty : $"{root}/chat?invite={Uri.EscapeDataString(token)}";
        return new WorkspaceChatInviteDto(invite.WorkspaceChatConversationInviteId, invite.OrganizationGroupId, url, Utc(invite.CreatedAtUtc), Utc(invite.ExpiresAtUtc), Utc(invite.RevokedAtUtc), invite.UseCount, token is null ? null : TotpUtility.BuildQrCodeDataUrl(url, 8));
    }

    private static WorkspaceChatEncryptionEpochDto ToEpochDto(WorkspaceChatEncryptionEpoch epoch, long userId) => new(epoch.WorkspaceChatEncryptionEpochId, epoch.OrganizationGroupId, epoch.EpochNumber, epoch.Reason, Utc(epoch.CreatedAtUtc), Utc(epoch.RetiredAtUtc), epoch.Envelopes.Where(x => x.RecipientUserId == userId).Select(x => new WorkspaceChatEpochEnvelopeDto(x.RecipientUserId, x.RecipientDeviceKeyId, x.WrappedKey, x.EphemeralPublicKeyJwk)).ToArray());

    private bool IsValidStoredAttachment(int tenantId, int groupId, string? attachmentUrl)
    {
        if (string.IsNullOrWhiteSpace(attachmentUrl)) return false;
        var prefix = "/api/workspace-chat/files/"; var expectedQuery = $"?groupId={groupId}"; var value = attachmentUrl.Trim();
        if (!value.StartsWith(prefix, StringComparison.Ordinal) || !value.EndsWith(expectedQuery, StringComparison.Ordinal)) return false;
        var storedName = value[prefix.Length..^expectedQuery.Length];
        if (string.IsNullOrWhiteSpace(storedName) || storedName != Path.GetFileName(storedName)) return false;
        var path = Path.Combine(environment.ContentRootPath, "App_Data", "workspace-chat", tenantId.ToString(), groupId.ToString(), storedName);
        return System.IO.File.Exists(path);
    }

    private static bool IsValidLocationUrl(string? attachmentUrl) => Uri.TryCreate(attachmentUrl?.Trim(), UriKind.Absolute, out var uri) &&
        uri.Scheme == Uri.UriSchemeHttps && uri.Host is "www.openstreetmap.org" or "openstreetmap.org";

    private static bool IsValidCloudDocumentUrl(string? attachmentUrl)
    {
        if (!Uri.TryCreate(attachmentUrl?.Trim(), UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps) return false;
        var host = uri.Host.ToLowerInvariant();
        return host is "drive.google.com" or "docs.google.com" or "1drv.ms" or "onedrive.live.com" or "www.onedrive.com" || host.EndsWith(".sharepoint.com", StringComparison.Ordinal);
    }

    private static bool IsValidExternalAppUrl(string? attachmentUrl)
    {
        if (!Uri.TryCreate(attachmentUrl?.Trim(), UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps || attachmentUrl!.Length > 2048) return false;
        return uri.Host is not ("localhost" or "127.0.0.1" or "::1") && !uri.Host.EndsWith(".local", StringComparison.OrdinalIgnoreCase);
    }

    private static string EncodeMessageCursor(WorkspaceChatMessage message)
    {
        var value = $"{message.SentAtUtc.Ticks}:{message.WorkspaceChatMessageId}";
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(value)).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }

    private static bool TryDecodeMessageCursor(string value, out DateTime sentAtUtc, out long messageId)
    {
        sentAtUtc = default; messageId = 0;
        try
        {
            var normalized = value.Trim().Replace('-', '+').Replace('_', '/');
            normalized = normalized.PadRight((normalized.Length + 3) / 4 * 4, '=');
            var parts = Encoding.UTF8.GetString(Convert.FromBase64String(normalized)).Split(':', 2);
            if (parts.Length != 2 || !long.TryParse(parts[0], out var ticks) || !long.TryParse(parts[1], out messageId) || ticks <= 0 || messageId <= 0) return false;
            sentAtUtc = new DateTime(ticks, DateTimeKind.Utc);
            return true;
        }
        catch (FormatException) { return false; }
        catch (ArgumentOutOfRangeException) { return false; }
    }

    private static bool IsValidBusinessRoute(string messageType, string? attachmentUrl)
    {
        var value = attachmentUrl?.Trim() ?? string.Empty;
        if (value.Length is < 1 or > 500 || !value.StartsWith('/') || value.StartsWith("//", StringComparison.Ordinal) || value.Contains("..", StringComparison.Ordinal)) return false;
        return messageType switch { "product" => Regex.IsMatch(value, @"^/products/\d+$"), "order" => Regex.IsMatch(value, @"^/my-orders(?:\?orderId=\d+)?$"), "payment" => Regex.IsMatch(value, @"^/(?:checkout|my-orders)(?:\?orderId=\d+)?$"), _ => false };
    }

    private static string HashSecret(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value ?? string.Empty)));
}
