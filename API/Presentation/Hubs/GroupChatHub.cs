using API.Data;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace API.Presentation.Hubs;

[Authorize]
public class GroupChatHub(AppDbContext db) : Hub
{
    public async Task JoinGroup(int groupId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null || !await CanAccessGroupAsync(groupId, currentTenantUser))
        {
            throw new HubException("You do not have access to this group.");
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, GroupName(groupId));
    }

    public Task LeaveGroup(int groupId)
    {
        return Groups.RemoveFromGroupAsync(Context.ConnectionId, GroupName(groupId));
    }

    public static string GroupName(int groupId) => $"group-chat-{groupId}";

    private long? CurrentUserId()
    {
        var id = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(id, out var parsed) ? parsed : null;
    }

    private int CurrentTenantId()
    {
        var raw = Context.User?.FindFirstValue("tenantId");
        return int.TryParse(raw, out var tenantId) && tenantId > 0 ? tenantId : 0;
    }

    private async Task<TenantUser?> GetCurrentTenantUserAsync()
    {
        var userId = CurrentUserId();
        if (userId.HasValue)
        {
            var byUserId = await db.TenantUsers.FirstOrDefaultAsync(x => x.UserId == userId.Value);
            if (byUserId is not null)
            {
                return byUserId;
            }
        }

        var tenantId = CurrentTenantId();
        if (tenantId <= 0)
        {
            return null;
        }

        var currentEmail = (Context.User?.FindFirstValue(ClaimTypes.Name) ?? Context.User?.FindFirstValue(ClaimTypes.Email) ?? string.Empty)
            .Trim()
            .ToLowerInvariant();
        if (!string.IsNullOrWhiteSpace(currentEmail))
        {
            return await db.TenantUsers.FirstOrDefaultAsync(x =>
                x.TenantId == tenantId &&
                x.UserName == currentEmail);
        }

        return null;
    }

    private async Task<long> ResolveCurrentEmployeeIdAsync(TenantUser currentTenantUser)
    {
        var linkedEmployeeId = currentTenantUser.EmployeeId.GetValueOrDefault();
        if (linkedEmployeeId > 0)
        {
            return await db.Employees.AsNoTracking()
                .Where(x => x.EmpId == linkedEmployeeId && x.IsActive != false)
                .Select(x => x.EmpId)
                .FirstOrDefaultAsync();
        }

        var currentEmail = currentTenantUser.UserName.Trim().ToLowerInvariant();
        return await db.Employees.AsNoTracking()
            .Where(x => x.PrimaryEmail.ToLower() == currentEmail && x.IsActive != false)
            .Select(x => x.EmpId)
            .FirstOrDefaultAsync();
    }

    private async Task<bool> CanAccessGroupAsync(int groupId, TenantUser currentTenantUser)
    {
        var group = await db.OrganizationGroups.AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.OrganizationGroupId == groupId &&
                x.TenantId == currentTenantUser.TenantId &&
                x.IsActive != false);
        if (group is null)
        {
            return false;
        }
        if (group.CreatedByUserId == currentTenantUser.UserId)
        {
            return true;
        }

        var currentEmployeeId = await ResolveCurrentEmployeeIdAsync(currentTenantUser);
        return currentEmployeeId > 0 && await db.OrganizationGroupMembers.AsNoTracking()
            .AnyAsync(x =>
                x.OrganizationGroupId == group.OrganizationGroupId &&
                x.EmpId == currentEmployeeId &&
                x.IsActive != false);
    }
}
