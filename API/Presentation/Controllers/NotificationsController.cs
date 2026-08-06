using API.Data;
using API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.DataProtection;
using API.Models;
using API.Services;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController(AppDbContext db, IDataProtectionProvider dataProtectionProvider, IWorkspacePushGateway pushGateway) : ControllerBase
{
    private readonly IDataProtector _pushTokenProtector = dataProtectionProvider.CreateProtector("PristaTech.WorkspacePushToken.v1");
    private static int ParseGroupIdFromInviteCode(string? inviteCode)
    {
        var value = inviteCode?.Trim() ?? string.Empty;
        if (!value.StartsWith("GRP-", StringComparison.OrdinalIgnoreCase))
        {
            return 0;
        }

        var secondDash = value.IndexOf('-', 4);
        var rawId = secondDash > 4 ? value[4..secondDash] : value[4..];
        return int.TryParse(rawId, out var groupId) ? groupId : 0;
    }

    private long? CurrentUserId()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(id, out var parsed) ? parsed : null;
    }

    [HttpGet]
    public async Task<ActionResult<List<NotificationDto>>> GetMine()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();

        var currentUser = await db.TenantUsers.AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId.Value);
        if (currentUser is null) return Unauthorized();

        var items = await db.UserNotifications
            .AsNoTracking()
            .Where(x => x.UserId == userId.Value)
            .OrderByDescending(x => x.CreatedAtUtc)
            .Take(100)
            .Select(x => new NotificationDto(
                x.UserNotificationId,
                x.Title,
                x.Message,
                x.Category,
                !x.IsRead,
                x.CreatedAtUtc,
                x.ActionLabel,
                x.ActionUrl,
                null,
                null,
                null,
                null,
                false))
            .ToListAsync();

        var email = currentUser.UserName.Trim().ToLowerInvariant();
        var inviteRows = await db.UserInvites.AsNoTracking()
            .Include(x => x.User)
            .Where(x =>
                x.Email == email &&
                x.IsAccepted != true &&
                x.InviteCode != null &&
                x.InviteCode.StartsWith("GRP-"))
            .OrderByDescending(x => x.CreatedOn)
            .Take(50)
            .ToListAsync();
        var inviteGroupIds = inviteRows
            .Select(x => ParseGroupIdFromInviteCode(x.InviteCode))
            .Where(x => x > 0)
            .Distinct()
            .ToList();
        var groups = await db.OrganizationGroups.AsNoTracking()
            .Where(x => inviteGroupIds.Contains(x.OrganizationGroupId))
            .ToDictionaryAsync(x => x.OrganizationGroupId, x => x.Name);

        var inviteNotifications = inviteRows.Select(x =>
        {
            var groupId = ParseGroupIdFromInviteCode(x.InviteCode);
            var groupName = groups.TryGetValue(groupId, out var resolvedGroupName) ? resolvedGroupName : "Group";
            var inviterName = x.User.DisplayName;
            return new NotificationDto(
                -x.UserInviteId,
                "Group request",
                $"{inviterName} sent you a request to join {groupName}.",
                "Group",
                true,
                x.CreatedOn,
                "View request",
                "/account/groups",
                x.UserInviteId,
                groupId,
                groupName,
                inviterName,
                true);
        });

        return Ok(items
            .Concat(inviteNotifications)
            .OrderByDescending(x => x.CreatedAtUtc)
            .Take(100)
            .ToList());
    }

    [HttpPut("{notificationId:long}/read")]
    public async Task<IActionResult> MarkRead(long notificationId)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();

        var item = await db.UserNotifications.FirstOrDefaultAsync(x =>
            x.UserNotificationId == notificationId &&
            x.UserId == userId.Value);
        if (item is null) return NotFound();

        item.IsRead = true;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("read-all")]
    public async Task<IActionResult> MarkAllRead()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();

        var items = await db.UserNotifications
            .Where(x => x.UserId == userId.Value && !x.IsRead)
            .ToListAsync();
        foreach (var item in items)
        {
            item.IsRead = true;
        }

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("push/status")]
    public IActionResult PushStatus() => Ok(new { enabled = pushGateway.IsEnabled });

    [HttpGet("push/devices")]
    public async Task<ActionResult<IEnumerable<PushDeviceDto>>> PushDevices()
    {
        var userId = CurrentUserId(); if (!userId.HasValue) return Unauthorized();
        _ = long.TryParse(User.FindFirstValue("sessionId"), out var currentSessionId);
        var devices = await db.WorkspacePushDevices.AsNoTracking()
            .Where(x => x.UserId == userId.Value && x.IsActive)
            .OrderByDescending(x => x.LastSeenAtUtc)
            .Select(x => new PushDeviceDto(x.WorkspacePushDeviceId, x.Platform, x.DeviceName, x.RegisteredAtUtc, x.LastSeenAtUtc, x.SessionId == currentSessionId))
            .ToListAsync();
        return Ok(devices);
    }

    [HttpPost("push/devices")]
    public async Task<ActionResult<PushDeviceDto>> RegisterPushDevice(RegisterPushDeviceRequest request)
    {
        var userId = CurrentUserId(); if (!userId.HasValue) return Unauthorized();
        var token = request.Token?.Trim() ?? string.Empty;
        var platform = request.Platform?.Trim().ToLowerInvariant() ?? string.Empty;
        var deviceName = request.DeviceName?.Trim();
        if (token.Length is < 20 or > 4000) return BadRequest(new { message = "The push token is invalid." });
        if (platform is not ("android" or "ios")) return BadRequest(new { message = "Push platform must be Android or iOS." });
        if (deviceName?.Length > 160) return BadRequest(new { message = "Device name is too long." });
        _ = long.TryParse(User.FindFirstValue("sessionId"), out var sessionId);
        var tokenHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
        var now = DateTime.UtcNow;
        var device = await db.WorkspacePushDevices.FirstOrDefaultAsync(x => x.UserId == userId.Value && x.TokenHash == tokenHash);
        if (device is null)
        {
            device = new WorkspacePushDevice { UserId = userId.Value, TokenHash = tokenHash, RegisteredAtUtc = now };
            db.WorkspacePushDevices.Add(device);
        }
        device.SessionId = sessionId > 0 ? sessionId : null;
        device.Platform = platform;
        device.ProtectedToken = _pushTokenProtector.Protect(token);
        device.DeviceName = string.IsNullOrWhiteSpace(deviceName) ? null : deviceName;
        device.IsActive = true;
        device.LastSeenAtUtc = now;
        await db.SaveChangesAsync();
        return Ok(new PushDeviceDto(device.WorkspacePushDeviceId, device.Platform, device.DeviceName, device.RegisteredAtUtc, device.LastSeenAtUtc, true));
    }

    [HttpDelete("push/devices/{deviceId:long}")]
    public async Task<IActionResult> RemovePushDevice(long deviceId)
    {
        var userId = CurrentUserId(); if (!userId.HasValue) return Unauthorized();
        var device = await db.WorkspacePushDevices.FirstOrDefaultAsync(x => x.WorkspacePushDeviceId == deviceId && x.UserId == userId.Value);
        if (device is null) return NotFound();
        device.IsActive = false;
        await db.SaveChangesAsync();
        return NoContent();
    }
}
