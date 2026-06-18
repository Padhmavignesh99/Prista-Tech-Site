using API.Data;
using API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController(AppDbContext db) : ControllerBase
{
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
}
