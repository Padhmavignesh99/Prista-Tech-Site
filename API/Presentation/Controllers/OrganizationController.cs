using API.Data;
using API.DTOs;
using API.Models;
using API.Security;
using API.Services;
using Microsoft.Data.SqlClient;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using API.Hubs;
using System.Security.Claims;
using System.Security.Cryptography;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrganizationController(
    AppDbContext db,
    IUserEmailService userEmailService,
    IHubContext<WorkspaceChatHub> chatHub) : ControllerBase
{
    private const int MaxGroupMembers = 30;

    private static (ProductPlan? Plan, bool IsGroupPlan, int DurationInMonths, int LicenseCount) ResolvePaidPlan(
        IEnumerable<ProductPlan> plans,
        decimal unitPrice)
    {
        return plans
            .SelectMany(plan =>
            {
                return new List<(ProductPlan Plan, bool IsGroupPlan, decimal Price, int DurationInMonths, int LicenseCount)>
                {
                    (plan, plan.PlanType == "Group", plan.Price, GetEffectiveDurationMonths(plan), Math.Max(1, plan.NoOfLicensesAssigned))
                };
            })
            .OrderBy(x => Math.Abs(x.Price - unitPrice))
            .ThenByDescending(x => x.IsGroupPlan)
            .ThenBy(x => x.DurationInMonths)
            .Select(x => ((ProductPlan?)x.Plan, x.IsGroupPlan, x.DurationInMonths, x.LicenseCount))
            .FirstOrDefault();
    }

    private static int GetEffectiveDurationMonths(ProductPlan plan) =>
        Math.Max(1, plan.DurationInMonths) +
        (plan.FreePlan ? Math.Max(0, plan.FreeMonth ?? 0) : 0);

    private static bool IsUniqueConstraintViolation(DbUpdateException ex, string indexName)
    {
        return ex.InnerException is SqlException sqlEx
            && (sqlEx.Number == 2601 || sqlEx.Number == 2627)
            && sqlEx.Message.Contains(indexName, StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsGroupPlanSubscription(Subscription subscription)
    {
        if (string.Equals(subscription.PlanType?.Trim(), "Group Plan", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        return string.Equals(subscription.ProductPlan?.PlanType, "Group", StringComparison.OrdinalIgnoreCase)
            || (subscription.ProductPlan?.NoOfLicensesAssigned ?? 0) > 1;
    }

    private static (int Total, int Assigned, int Remaining) CalculateLicenseState(Subscription subscription, int assigned)
    {
        var planLimit = Math.Max(1, subscription.ProductPlan?.NoOfLicensesAssigned ?? 0);
        var storedRemaining = Math.Max(0, subscription.NoOfLicenses);
        var looksLikeUndecrementedTotal = assigned > 0 && planLimit > 0 && storedRemaining > 0 && storedRemaining % planLimit == 0;
        var total = looksLikeUndecrementedTotal
            ? storedRemaining
            : storedRemaining + assigned;
        total = Math.Max(planLimit, total);
        var remaining = Math.Max(0, total - assigned);
        return (total, assigned, remaining);
    }

    private static string? ToProfileImageDataUrl(byte[]? bytes)
    {
        return bytes is { Length: > 0 }
            ? $"data:image/png;base64,{Convert.ToBase64String(bytes)}"
            : null;
    }

    private static bool TryDecodeImageDataUrl(string? dataUrl, out byte[]? bytes)
    {
        bytes = null;
        if (string.IsNullOrWhiteSpace(dataUrl))
        {
            return true;
        }

        var value = dataUrl.Trim();
        var commaIndex = value.IndexOf(',');
        if (commaIndex >= 0)
        {
            value = value[(commaIndex + 1)..];
        }

        try
        {
            bytes = Convert.FromBase64String(value);
            return true;
        }
        catch (FormatException)
        {
            return false;
        }
    }

    private static EmployeeDto ToEmployeeDto(Employee employee, byte[]? linkedUserPhoto = null, long? tenantUserId = null)
    {
        return new EmployeeDto(
            employee.EmpId,
            tenantUserId,
            employee.EmpCode,
            employee.FirstName,
            employee.LastName,
            employee.PrimaryEmail,
            employee.DepartmentId,
            employee.DesignationId,
            employee.LocationId,
            string.Empty,
            string.Empty,
            ToProfileImageDataUrl(employee.Photo ?? linkedUserPhoto),
            employee.IsActive);
    }

    private static UserNotification CreateNotification(
        long userId,
        string title,
        string message,
        string? actionLabel = null,
        string? actionUrl = null)
    {
        return new UserNotification
        {
            UserId = userId,
            Title = title,
            Message = message,
            Category = "Group",
            ActionLabel = actionLabel,
            ActionUrl = actionUrl,
            IsRead = false,
            CreatedAtUtc = DateTime.UtcNow
        };
    }

    private long? CurrentUserId()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(id, out var parsed) ? parsed : null;
    }

    private int CurrentTenantId()
    {
        var raw = User.FindFirstValue("tenantId");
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

        var currentEmail = (User.FindFirstValue(ClaimTypes.Name) ?? User.FindFirstValue(ClaimTypes.Email) ?? string.Empty)
            .Trim()
            .ToLowerInvariant();
        if (!string.IsNullOrWhiteSpace(currentEmail))
        {
            var byEmail = await db.TenantUsers.FirstOrDefaultAsync(x =>
                x.TenantId == tenantId &&
                x.UserName == currentEmail);
            if (byEmail is not null)
            {
                return byEmail;
            }
        }

        return await db.TenantUsers
            .OrderBy(x => x.UserId)
            .FirstOrDefaultAsync(x => x.TenantId == tenantId);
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

    private async Task<bool> CanManageGroupMembersAsync(OrganizationGroup group, TenantUser currentTenantUser)
    {
        if (group.CreatedByUserId == currentTenantUser.UserId)
        {
            return true;
        }

        return await db.OrganizationGroupMembers.AsNoTracking()
            .AnyAsync(x =>
                x.OrganizationGroupId == group.OrganizationGroupId &&
                x.TenantUserId == currentTenantUser.UserId &&
                x.IsAdmin &&
                x.IsActive != false);
    }

    private async Task<bool> CanAccessGroupAsync(OrganizationGroup group, TenantUser currentTenantUser)
    {
        if (group.Privacy != "direct" && group.TenantId != currentTenantUser.TenantId) return false;
        if (group.CreatedByUserId == currentTenantUser.UserId)
        {
            return true;
        }

        return await db.OrganizationGroupMembers.AsNoTracking()
            .AnyAsync(x =>
                x.OrganizationGroupId == group.OrganizationGroupId &&
                x.TenantUserId == currentTenantUser.UserId &&
                x.IsActive != false);
    }

    private async Task<bool> CurrentTenantIsBusinessAsync(int tenantId)
    {
        return await db.Tenants
            .AsNoTracking()
            .Include(x => x.TenantType)
            .AnyAsync(x =>
                x.TenantId == tenantId &&
                x.TenantType != null &&
                x.TenantType.Code.ToUpper() == "BUSINESS");
    }

    private static string CreateGroupInviteCode(int groupId)
    {
        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(24))
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');
        return $"GRP-{groupId}-{token}";
    }

    private static string? BuildLicenseBundleName(string? displayName, bool isGroupPlan)
    {
        if (!isGroupPlan)
        {
            return null;
        }

        var name = (displayName ?? string.Empty).Trim();
        if (name.Length > 100)
        {
            name = name[..100];
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            return "Group Licenses";
        }

        return $"{name}'s Licenses";
    }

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

    private async Task<Subscription?> ResolveAssignableSubscriptionAsync(long requestedSubscriptionId, int tenantId, long ownerUserId, DateTime nowUtc)
    {
        if (requestedSubscriptionId > 0)
        {
            return await db.Subscriptions
                .Include(x => x.Product)
                .Include(x => x.ProductPlan)
                .FirstOrDefaultAsync(x =>
                    x.SubscriptionId == requestedSubscriptionId &&
                    x.TenantId == tenantId &&
                    x.CreatedBy == ownerUserId &&
                    x.IsActive != false &&
                    x.IsExpired == false &&
                    x.ExpiredOn > nowUtc);
        }

        var productId = (int)Math.Abs(requestedSubscriptionId);
        if (productId <= 0)
        {
            return null;
        }

        return await db.Subscriptions
            .Include(x => x.Product)
            .Include(x => x.ProductPlan)
            .Where(x =>
                x.ProductId == productId &&
                x.TenantId == tenantId &&
                x.CreatedBy == ownerUserId &&
                x.IsActive != false &&
                x.IsExpired == false &&
                x.ExpiredOn > nowUtc)
            .OrderByDescending(x => x.StartOn)
            .FirstOrDefaultAsync();
    }

    private async Task<TenantUser?> ResolveAssignmentTenantUserAsync(UpsertAssignLicenseRequest request, int tenantId, bool? isActiveOverride = null)
    {
        var requestedEmpId = request.EmpId.GetValueOrDefault();
        if (requestedEmpId > 0)
        {
            var employee = await db.Employees.FirstOrDefaultAsync(x => x.EmpId == requestedEmpId);
            if (employee is null)
            {
                return null;
            }

            // Employee/email is the canonical identity for assignment. The page may
            // contain a stale TenantUserId from an older duplicate record. Assignment
            // creation must never provision a login user as a side effect; employee
            // provisioning is handled by the employee/user flow.
            var tenantUser = await db.TenantUsers
                .Include(x => x.Employee)
                .Where(x =>
                    x.TenantId == tenantId &&
                    (x.EmployeeId == employee.EmpId || x.UserName == employee.PrimaryEmail.Trim().ToLower()))
                .OrderBy(x => x.UserId)
                .FirstOrDefaultAsync();
            if (tenantUser is not null)
            {
                tenantUser.EmployeeId = employee.EmpId;
                return tenantUser;
            }

            return null;
        }

        if (request.TenantUserId <= 0)
        {
            return null;
        }

        return await db.TenantUsers
            .Include(x => x.Employee)
            .FirstOrDefaultAsync(x => x.UserId == request.TenantUserId && x.TenantId == tenantId);
    }

    private async Task<TenantUser?> ResolveGroupMemberTenantUserAsync(
        UpsertAssignLicenseRequest request,
        int tenantId)
    {
        if (request.GroupId.GetValueOrDefault() <= 0)
        {
            return null;
        }

        var employeeEmail = request.EmpId.GetValueOrDefault() > 0
            ? await db.Employees.AsNoTracking()
                .Where(x => x.EmpId == request.EmpId.GetValueOrDefault())
                .Select(x => x.PrimaryEmail)
                .FirstOrDefaultAsync()
            : null;
        var normalizedEmail = employeeEmail?.Trim().ToLowerInvariant();

        return await db.OrganizationGroupMembers
            .Where(member =>
                member.OrganizationGroupId == request.GroupId.GetValueOrDefault() &&
                member.IsActive != false &&
                member.OrganizationGroup.TenantId == tenantId &&
                ((request.TenantUserId > 0 && member.TenantUserId == request.TenantUserId) ||
                 (request.EmpId.GetValueOrDefault() > 0 &&
                  (member.TenantUser.EmployeeId == request.EmpId ||
                   (normalizedEmail != null && member.TenantUser.UserName.ToLower() == normalizedEmail))))
            )
            .Select(member => member.TenantUser)
            .FirstOrDefaultAsync();
    }

    private async Task CanonicalizeEmployeeAssignmentsAsync(TenantUser canonicalUser, Employee employee, int tenantId)
    {
        var normalizedEmail = employee.PrimaryEmail.Trim().ToLowerInvariant();
        var duplicateUserIds = await db.TenantUsers
            .Where(x =>
                x.TenantId == tenantId &&
                x.UserId != canonicalUser.UserId &&
                (x.EmployeeId == employee.EmpId || x.UserName == normalizedEmail))
            .Select(x => x.UserId)
            .ToListAsync();
        if (duplicateUserIds.Count == 0)
        {
            return;
        }

        var duplicateAssignments = await db.AssignLicenses
            .Where(x => duplicateUserIds.Contains(x.TenantUserId))
            .ToListAsync();
        foreach (var assignment in duplicateAssignments)
        {
            var canonicalAssignmentExists = await db.AssignLicenses.AnyAsync(x =>
                x.AssignLicenseId != assignment.AssignLicenseId &&
                x.TenantUserId == canonicalUser.UserId &&
                x.SubscriptionId == assignment.SubscriptionId);
            if (canonicalAssignmentExists)
            {
                db.AssignLicenses.Remove(assignment);
            }
            else
            {
                assignment.TenantUserId = canonicalUser.UserId;
            }
        }
    }

    private async Task<TenantUser?> LinkExistingEmployeeTenantUserAsync(Employee employee, int tenantId, bool? isActiveOverride = null)
    {
        var normalizedEmail = employee.PrimaryEmail.Trim().ToLowerInvariant();
        var effectiveIsActive = isActiveOverride ?? employee.IsActive ?? true;

        var tenantUser = await db.TenantUsers
            .FirstOrDefaultAsync(x => x.TenantId == tenantId && x.EmployeeId == employee.EmpId);

        if (tenantUser is null)
        {
            tenantUser = await db.TenantUsers
                .FirstOrDefaultAsync(x => x.TenantId == tenantId && x.UserName == normalizedEmail);
        }

        if (tenantUser is null)
        {
            return null;
        }

        tenantUser.EmployeeId = employee.EmpId;
        tenantUser.IsActive = effectiveIsActive;

        var orgUser = await db.Users.FirstOrDefaultAsync(x => x.TenantUserId == tenantUser.UserId);
        if (orgUser is null)
        {
            db.Users.Add(new User
            {
                TenantUserId = tenantUser.UserId,
                FirstName = tenantUser.FirstName,
                LastName = tenantUser.LastName,
                IsActive = effectiveIsActive,
                CreatedBy = CurrentUserId(),
                CreatedOn = DateTime.UtcNow
            });
        }
        else
        {
            orgUser.FirstName = tenantUser.FirstName;
            orgUser.LastName = tenantUser.LastName;
            orgUser.IsActive = effectiveIsActive;
        }

        return tenantUser;
    }

    private async Task<Employee> EnsureCurrentTenantUserEmployeeAsync(TenantUser currentTenantUser)
    {
        if (currentTenantUser.EmployeeId.HasValue)
        {
            var existingById = await db.Employees.FirstOrDefaultAsync(x => x.EmpId == currentTenantUser.EmployeeId.Value);
            if (existingById is not null) return existingById;
        }

        var normalizedEmail = currentTenantUser.UserName.Trim().ToLowerInvariant();
        var existing = await db.Employees.FirstOrDefaultAsync(x => x.PrimaryEmail.ToLower() == normalizedEmail);
        if (existing is not null) return existing;

        var departmentId = await db.Departments.AsNoTracking()
            .OrderBy(x => x.DepartmentId)
            .Select(x => x.DepartmentId)
            .FirstOrDefaultAsync();
        if (departmentId <= 0)
        {
            var department = new Department { Name = "General", IsActive = true };
            db.Departments.Add(department);
            await db.SaveChangesAsync();
            departmentId = department.DepartmentId;
        }

        var designationId = await db.Designations.AsNoTracking()
            .OrderBy(x => x.DesignationId)
            .Select(x => x.DesignationId)
            .FirstOrDefaultAsync();
        if (designationId <= 0)
        {
            var designation = new Designation { Name = "Administrator", IsActive = true };
            db.Designations.Add(designation);
            await db.SaveChangesAsync();
            designationId = designation.DesignationId;
        }

        var locationId = await db.Locations.AsNoTracking()
            .OrderBy(x => x.LocationId)
            .Select(x => x.LocationId)
            .FirstOrDefaultAsync();
        if (locationId <= 0)
        {
            var location = new Location
            {
                Name = "Head Office",
                AddressLine1 = "Main Office",
                City = "N/A",
                IsActive = true
            };
            db.Locations.Add(location);
            await db.SaveChangesAsync();
            locationId = location.LocationId;
        }

        var firstName = string.IsNullOrWhiteSpace(currentTenantUser.FirstName) ? "Admin" : currentTenantUser.FirstName.Trim();
        var lastName = string.IsNullOrWhiteSpace(currentTenantUser.LastName) ? null : currentTenantUser.LastName.Trim();
        var baseCode = $"ADM-{currentTenantUser.UserId}";
        var empCode = baseCode;
        var suffix = 1;
        while (await db.Employees.AnyAsync(x => x.EmpCode == empCode))
        {
            empCode = $"{baseCode}-{suffix++}";
        }

        var employee = new Employee
        {
            EmpCode = empCode,
            FirstName = firstName,
            LastName = lastName,
            PrimaryEmail = normalizedEmail,
            Gender = "Unknown",
            Dob = DateTime.UtcNow.Date,
            DesignationId = designationId,
            DepartmentId = departmentId,
            LocationId = locationId,
            Password = PasswordSecurity.Hash(Guid.NewGuid().ToString("N")),
            ConfirmPassword = PasswordSecurity.Hash(Guid.NewGuid().ToString("N")),
            AddressLine1 = "Main Office",
            IsActive = currentTenantUser.IsActive ?? true,
            IsAppUser = false,
            CreatedOn = DateTime.UtcNow
        };
        db.Employees.Add(employee);
        await db.SaveChangesAsync();
        currentTenantUser.EmployeeId = employee.EmpId;
        await db.SaveChangesAsync();
        return employee;
    }

    private async Task<int> EnsureDefaultDepartmentIdAsync()
    {
        var departmentId = await db.Departments.AsNoTracking()
            .OrderBy(x => x.DepartmentId)
            .Select(x => x.DepartmentId)
            .FirstOrDefaultAsync();
        if (departmentId > 0)
        {
            return departmentId;
        }

        var department = new Department { Name = "General", IsActive = true };
        db.Departments.Add(department);
        await db.SaveChangesAsync();
        return department.DepartmentId;
    }

    private async Task SyncAssignedLicenseToUserApplicationAsync(long tenantUserId, long subscriptionId, bool isActive)
    {
        var assignment = await db.AssignLicenses
            .AsNoTracking()
            .Include(x => x.TenantUser)
            .Include(x => x.Subscription)
            .FirstOrDefaultAsync(x => x.TenantUserId == tenantUserId && x.SubscriptionId == subscriptionId);
        if (assignment?.TenantUser is null || assignment.Subscription is null)
        {
            return;
        }

        if (assignment.TenantUser.TenantId != assignment.Subscription.TenantId)
        {
            return;
        }

        var userApp = await db.UserApplications.FirstOrDefaultAsync(x =>
            x.TenantId == assignment.Subscription.TenantId &&
            x.UserId == assignment.TenantUserId &&
            x.ProductId == assignment.Subscription.ProductId);

        if (userApp is null)
        {
            db.UserApplications.Add(new UserApplication
            {
                TenantId = assignment.Subscription.TenantId,
                UserId = assignment.TenantUserId,
                ProductId = assignment.Subscription.ProductId,
                SubscriptionId = assignment.SubscriptionId,
                IsActive = isActive,
                InstalledAtUtc = DateTime.UtcNow
            });
            return;
        }

        userApp.SubscriptionId = assignment.SubscriptionId;
        userApp.IsActive = isActive;
        if (isActive)
        {
            userApp.InstalledAtUtc = DateTime.UtcNow;
        }
    }

    [HttpGet("departments")]
    public async Task<ActionResult<List<DepartmentDto>>> GetDepartments()
    {
        var items = await db.Departments.AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new DepartmentDto(x.DepartmentId, x.Name, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("learning-groups")]
    public async Task<ActionResult<List<DepartmentDto>>> GetLearningGroups()
    {
        var items = await db.Departments.AsNoTracking()
            .Where(x => x.IsActive != false)
            .OrderBy(x => x.Name)
            .Select(x => new DepartmentDto(x.DepartmentId, x.Name, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("group-invite-candidates")]
    public async Task<IActionResult> GetGroupInviteCandidates([FromQuery] int? groupId = null)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var requestedGroupId = groupId.GetValueOrDefault();
        if (requestedGroupId > 0)
        {
            var group = await db.OrganizationGroups.AsNoTracking()
                .FirstOrDefaultAsync(x =>
                    x.OrganizationGroupId == requestedGroupId &&
                    x.TenantId == currentTenantUser.TenantId &&
                    x.IsActive != false);
            if (group is null) return NotFound("Group not found.");
            if (!await CanManageGroupMembersAsync(group, currentTenantUser)) return Forbid();
        }

        var usersQuery = db.TenantUsers.AsNoTracking()
            .Where(x => x.IsActive != false);

        if (requestedGroupId > 0)
        {
            // Group invitations can target active PristaTech accounts across tenants.
            // Only identities belonging to the MyAdmin (ADMIN) tenant are excluded.
            // IsAdmin is a permission flag, not an account type: normal tenant
            // administrators are still valid group-chat users.
            usersQuery = usersQuery.Where(x =>
                x.UserId != currentTenantUser.UserId &&
                !x.IsBlocked &&
                x.DeactivatedAtUtc == null &&
                x.DeletedAtUtc == null &&
                db.Tenants.Any(tenant =>
                    tenant.TenantId == x.TenantId &&
                    tenant.IsActive != false &&
                    db.TenantTypes.Any(type =>
                        type.TenantTypeId == tenant.TenantTypeId &&
                        type.Code.ToUpper() != "ADMIN")) &&
                !db.OrganizationGroupMembers.Any(member =>
                    member.OrganizationGroupId == requestedGroupId &&
                    member.TenantUserId == x.UserId &&
                    member.IsActive != false));
        }
        else
        {
            usersQuery = usersQuery.Where(x => x.TenantId == currentTenantUser.TenantId);
        }

        var users = await usersQuery
            .OrderBy(x => x.DisplayName)
            .ToListAsync();

        return Ok(users.Select(x => new
        {
            id = x.UserId.ToString(),
            employeeId = x.EmployeeId,
            email = x.UserName,
            alternateEmailId = x.AlternateEmailId,
            fullName = x.DisplayName,
            profileImageDataUrl = ToProfileImageDataUrl(x.Photo),
            isActive = x.IsActive != false,
            createdAtUtc = x.CreatedOn,
            roles = x.IsAdmin ? new[] { "Admin" } : new[] { "User" }
        }));
    }

    [HttpGet("groups")]
    public async Task<ActionResult<List<GroupDto>>> GetGroups()
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var groups = await OrganizationGroupAccess.ForUser(db, currentTenantUser.UserId)
            .OrderBy(x => x.Name)
            .Select(x => new
            {
                Group = x,
                EmployeeCount = db.OrganizationGroupMembers.Count(m =>
                    m.OrganizationGroupId == x.OrganizationGroupId &&
                    m.IsActive != false &&
                    db.TenantUsers.Any(u => u.UserId == m.TenantUserId && u.EmployeeId.HasValue &&
                        db.Employees.Any(e => e.EmpId == u.EmployeeId.Value && e.IsActive != false))),
                LastActivityAtUtc = x.CreatedOn
            })
            .ToListAsync();

        var invites = await db.UserInvites.AsNoTracking()
            .Where(x => x.IsAccepted != true && x.InviteCode != null && x.InviteCode.StartsWith("GRP-"))
            .Select(x => new { x.InviteCode, x.Email })
            .ToListAsync();
        var pendingByGroup = invites
            .Select(x => ParseGroupIdFromInviteCode(x.InviteCode))
            .Where(x => x > 0)
            .GroupBy(x => x)
            .ToDictionary(x => x.Key, x => x.Count());
        var groupIds = groups.Select(x => x.Group.OrganizationGroupId).ToList();
        var latestMessages = await db.WorkspaceChatMessages.AsNoTracking()
            .Where(x => groupIds.Contains(x.OrganizationGroupId) &&
                !x.IsEndToEndEncrypted &&
                (x.DeliveredAtUtc != null || x.SenderUserId == currentTenantUser.UserId))
            .GroupBy(x => x.OrganizationGroupId)
            .Select(group => group
                .OrderByDescending(message => message.SentAtUtc)
                .ThenByDescending(message => message.WorkspaceChatMessageId)
                .Select(message => new
                {
                    message.OrganizationGroupId,
                    message.Body,
                    message.MessageType,
                    message.AttachmentName,
                    message.IsEndToEndEncrypted,
                    message.SentAtUtc
                })
                .First())
            .ToListAsync();
        var latestMessageByGroup = latestMessages.ToDictionary(x => x.OrganizationGroupId);
        var lastMessagePreviewByGroup = latestMessages.ToDictionary(
            x => x.OrganizationGroupId,
            x => x.MessageType.ToLowerInvariant() switch
            {
                "image" => "Photo",
                "video" => "Video",
                "audio" or "voice" => "Voice message",
                "file" => x.AttachmentName ?? "File",
                "location" => "Location",
                "contact" => "Contact",
                "poll" => "Poll",
                "task" => "Task",
                "call" => "Call",
                "gif" => "GIF",
                "sticker" => "Sticker",
                _ => string.IsNullOrWhiteSpace(x.Body) ? "Message" : x.Body.Trim()
            });
        var groupMemberRows = await db.OrganizationGroupMembers.AsNoTracking()
            .Where(x => groupIds.Contains(x.OrganizationGroupId) && x.IsActive != false)
            .Select(x => new { x.OrganizationGroupId, x.TenantUserId, x.IsAdmin, x.AddedOn, x.ChatHistoryVisibleFromUtc })
            .ToListAsync();
        var memberJoinedAtByGroup = groupMemberRows.Where(x => x.TenantUserId == currentTenantUser.UserId)
            .GroupBy(x => x.OrganizationGroupId).ToDictionary(x => x.Key, x => x.Min(item => item.ChatHistoryVisibleFromUtc ?? item.AddedOn));
        var unreadRows = await db.WorkspaceChatMessages.AsNoTracking().Where(message => groupIds.Contains(message.OrganizationGroupId) && message.SenderUserId != currentTenantUser.UserId && message.MessageType != "system" && !message.IsTombstoned &&
                (!db.WorkspaceChatReadReceipts.Any(receipt => receipt.WorkspaceChatMessageId == message.WorkspaceChatMessageId && receipt.UserId == currentTenantUser.UserId) ||
                 db.WorkspaceChatPreferences.Any(preference => preference.OrganizationGroupId == message.OrganizationGroupId && preference.UserId == currentTenantUser.UserId && preference.UnreadFromMessageId.HasValue && message.WorkspaceChatMessageId >= preference.UnreadFromMessageId.Value)))
            .Select(message => new { message.OrganizationGroupId, message.SentAtUtc }).ToListAsync();
        var unreadCountByGroup = unreadRows.Where(message => !memberJoinedAtByGroup.TryGetValue(message.OrganizationGroupId, out var joinedAt) || message.SentAtUtc >= joinedAt)
            .GroupBy(message => message.OrganizationGroupId).ToDictionary(group => group.Key, group => group.Count());
        var memberTenantUserIds = groupMemberRows.Select(x => x.TenantUserId).Distinct().ToList();
        var memberDisplayNameByTenantUserId = await db.TenantUsers.AsNoTracking()
            .Where(x => memberTenantUserIds.Contains(x.UserId))
            .ToDictionaryAsync(x => x.UserId, x => x.DisplayName);
        var memberEmployeeByTenantUserId = await db.TenantUsers.AsNoTracking()
            .Where(x => memberTenantUserIds.Contains(x.UserId) && x.EmployeeId.HasValue)
            .ToDictionaryAsync(x => x.UserId, x => x.EmployeeId!.Value);
        var adminEmployeeIdsByGroup = groupMemberRows
            .Where(x => x.IsAdmin)
            .GroupBy(x => x.OrganizationGroupId)
            .Select(x => new { GroupId = x.Key, EmployeeIds = x.Select(m => memberEmployeeByTenantUserId.GetValueOrDefault(m.TenantUserId)).Where(id => id > 0).ToList() })
            .ToDictionary(x => x.GroupId, x => x.EmployeeIds);
        var adminTenantUserIdsByGroup = groupMemberRows
            .Where(x => x.IsAdmin)
            .GroupBy(x => x.OrganizationGroupId)
            .ToDictionary(x => x.Key, x => x.Select(member => member.TenantUserId).ToHashSet());
        var memberEmployeeIdsByGroup = groupMemberRows
            .GroupBy(x => x.OrganizationGroupId)
            .Select(x => new { GroupId = x.Key, EmployeeIds = x.Select(m => memberEmployeeByTenantUserId.GetValueOrDefault(m.TenantUserId)).Where(id => id > 0).ToList() })
            .ToDictionary(x => x.GroupId, x => x.EmployeeIds);
        var memberTenantUserIdsByGroup = groupMemberRows
            .GroupBy(x => x.OrganizationGroupId)
            .ToDictionary(x => x.Key, x => x.Select(m => m.TenantUserId).Distinct().ToList());
        var memberUsersByGroup = groupMemberRows
            .Where(x => memberEmployeeByTenantUserId.ContainsKey(x.TenantUserId))
            .GroupBy(x => x.OrganizationGroupId)
            .ToDictionary(
                x => x.Key,
                x => x.Select(m => new GroupMemberUserDto(
                    memberEmployeeByTenantUserId[m.TenantUserId],
                    m.TenantUserId)).ToList());
        var inviteEmails = invites
            .Select(x => x.Email.Trim().ToLowerInvariant())
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Distinct()
            .ToList();
        var employeesByEmail = await db.Employees.AsNoTracking()
            .Where(x => inviteEmails.Contains(x.PrimaryEmail.ToLower()))
            .Select(x => new { Email = x.PrimaryEmail, EmployeeId = x.EmpId })
            .ToListAsync();
        var employeeIdByEmail = employeesByEmail
            .GroupBy(x => x.Email.Trim().ToLowerInvariant())
            .ToDictionary(x => x.Key, x => x.First().EmployeeId);
        var pendingInviteEmployeeIdsByGroup = invites
            .Select(x => new
            {
                GroupId = ParseGroupIdFromInviteCode(x.InviteCode),
                Email = x.Email.Trim().ToLowerInvariant()
            })
            .Where(x => x.GroupId > 0 && employeeIdByEmail.ContainsKey(x.Email))
            .GroupBy(x => x.GroupId)
            .ToDictionary(
                x => x.Key,
                x => x.Select(row => employeeIdByEmail[row.Email]).Distinct().ToList());

        return Ok(groups.Select(x =>
        {
            var adminEmployeeIds = adminEmployeeIdsByGroup.GetValueOrDefault(x.Group.OrganizationGroupId) ?? new List<long>();
            latestMessageByGroup.TryGetValue(x.Group.OrganizationGroupId, out var latestMessage);
            var canManageMembers = x.Group.CreatedByUserId == currentTenantUser.UserId ||
                (adminTenantUserIdsByGroup.GetValueOrDefault(x.Group.OrganizationGroupId)?.Contains(currentTenantUser.UserId) ?? false);
            var displayName = x.Group.Privacy == "direct"
                ? (memberTenantUserIdsByGroup.GetValueOrDefault(x.Group.OrganizationGroupId)?.Where(id => id != currentTenantUser.UserId).Select(id => memberDisplayNameByTenantUserId.GetValueOrDefault(id)).FirstOrDefault(name => !string.IsNullOrWhiteSpace(name)) ?? x.Group.Name)
                : x.Group.Name;
            return new GroupDto(
            x.Group.OrganizationGroupId,
            displayName,
            x.Group.About ?? string.Empty,
            x.Group.Privacy,
            x.Group.Color,
            ToProfileImageDataUrl(x.Group.Photo),
            x.Group.RequireAdminApproval,
            x.Group.MuteByDefault,
            x.Group.IsActive,
            canManageMembers ? x.Group.CreatedByUserId : 0,
            adminEmployeeIds,
            memberEmployeeIdsByGroup.GetValueOrDefault(x.Group.OrganizationGroupId) ?? new List<long>(),
            memberTenantUserIdsByGroup.GetValueOrDefault(x.Group.OrganizationGroupId) ?? new List<long>(),
            pendingInviteEmployeeIdsByGroup.GetValueOrDefault(x.Group.OrganizationGroupId) ?? new List<long>(),
            x.EmployeeCount,
            pendingByGroup.TryGetValue(x.Group.OrganizationGroupId, out var pending) ? pending : 0,
            canManageMembers,
            memberUsersByGroup.GetValueOrDefault(x.Group.OrganizationGroupId) ?? new List<GroupMemberUserDto>(),
            latestMessage?.SentAtUtc ?? x.LastActivityAtUtc,
            x.Group.ParentOrganizationGroupId,
            memberJoinedAtByGroup.GetValueOrDefault(x.Group.OrganizationGroupId, x.Group.CreatedOn),
            x.Group.MessagePermission,
            lastMessagePreviewByGroup.GetValueOrDefault(x.Group.OrganizationGroupId),
            x.Group.OwnerUserId ?? x.Group.CreatedByUserId,
            x.Group.CreatedOn,
            unreadCountByGroup.GetValueOrDefault(x.Group.OrganizationGroupId));
        }).ToList());
    }

    [HttpPost("groups")]
    public async Task<ActionResult<GroupDto>> CreateGroup(CreateGroupRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var name = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("Group name is required.");
        }
        if (await db.OrganizationGroups.AnyAsync(x =>
            x.TenantId == currentTenantUser.TenantId &&
            x.Name.ToLower() == name.ToLower()))
        {
            return BadRequest("Group name already exists.");
        }

        await using var transaction = await db.Database.BeginTransactionAsync();
        var creatorEmployee = await EnsureCurrentTenantUserEmployeeAsync(currentTenantUser);
        var requestedPrivacy = request.Privacy?.Trim().ToLowerInvariant();
        var privacy = requestedPrivacy is "open" or "channel" or "broadcast" or "community" ? requestedPrivacy : "closed";
        int? parentCommunityId = null;
        if (request.ParentOrganizationGroupId is > 0 && (privacy is "channel" or "broadcast"))
        {
            parentCommunityId = await db.OrganizationGroups.Where(x => x.OrganizationGroupId == request.ParentOrganizationGroupId && x.TenantId == currentTenantUser.TenantId && x.Privacy == "community" && x.IsActive != false).Select(x => (int?)x.OrganizationGroupId).FirstOrDefaultAsync();
            if (parentCommunityId is null) return BadRequest("Choose a valid community for this channel.");
        }
        if (!TryDecodeImageDataUrl(request.GroupPhotoDataUrl, out var groupPhotoBytes))
        {
            return BadRequest("Group photo must be a valid image.");
        }
        if (groupPhotoBytes is { Length: > 2 * 1024 * 1024 })
        {
            return BadRequest("Group photo cannot exceed 2 MB.");
        }

        var entity = new OrganizationGroup
        {
            TenantId = currentTenantUser.TenantId,
            ParentOrganizationGroupId = parentCommunityId,
            Name = name,
            About = string.IsNullOrWhiteSpace(request.About) ? null : request.About.Trim(),
            Privacy = privacy,
            Color = string.IsNullOrWhiteSpace(request.Color) ? null : request.Color.Trim(),
            Photo = groupPhotoBytes,
            RequireAdminApproval = request.RequireAdminApproval,
            MuteByDefault = request.MuteByDefault,
            MessagePermission = request.MessagePermission?.Trim().ToLowerInvariant() == "admins-only" ? "admins-only" : "all-members",
            IsActive = request.IsActive ?? true,
            CreatedByUserId = currentTenantUser.UserId,
            CreatedOn = DateTime.UtcNow
        };
        db.OrganizationGroups.Add(entity);
        await db.SaveChangesAsync();

        var requestedMemberIds = (request.MemberEmployeeIds ?? new List<long>())
            .Where(x => x > 0)
            .Append(creatorEmployee.EmpId)
            .Distinct()
            .ToList();
        if (requestedMemberIds.Count > MaxGroupMembers)
        {
            return BadRequest($"Group members cannot exceed {MaxGroupMembers}.");
        }

        var requestedAdminIds = (request.AdminEmployeeIds ?? new List<long>())
            .Where(x => x > 0)
            .Append(creatorEmployee.EmpId)
            .Distinct()
            .ToHashSet();

        var employees = await db.Employees
            .Where(x => requestedMemberIds.Contains(x.EmpId))
            .ToListAsync();
        foreach (var employee in employees)
        {
            if (employee.EmpId == creatorEmployee.EmpId)
            {
                db.OrganizationGroupMembers.Add(new OrganizationGroupMember
                {
                    OrganizationGroupId = entity.OrganizationGroupId,
                    TenantUserId = currentTenantUser.UserId,
                    IsAdmin = true,
                    IsMuted = request.MuteByDefault,
                    IsActive = true,
                    AddedByUserId = currentTenantUser.UserId,
                    AddedOn = DateTime.UtcNow,
                    ChatHistoryVisibleFromUtc = DateTime.UtcNow
                });
                continue;
            }

            var invite = new UserInvite
            {
                UserId = currentTenantUser.UserId,
                Email = employee.PrimaryEmail.Trim().ToLowerInvariant(),
                InviteCode = CreateGroupInviteCode(entity.OrganizationGroupId),
                CreatedOn = DateTime.UtcNow,
                IsAccepted = false
            };
            db.UserInvites.Add(invite);
        }

        currentTenantUser.EmployeeId = creatorEmployee.EmpId;
        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        foreach (var employee in employees.Where(x => x.EmpId != creatorEmployee.EmpId))
        {
            userEmailService.QueueGroupInviteEmail(employee.PrimaryEmail.Trim().ToLowerInvariant(), entity.Name, currentTenantUser.DisplayName);
        }

        var pendingEmployeeIds = employees
            .Where(x => x.EmpId != creatorEmployee.EmpId)
            .Select(x => x.EmpId)
            .ToList();

        return Ok(new GroupDto(
            entity.OrganizationGroupId,
            entity.Name,
            entity.About ?? string.Empty,
            entity.Privacy,
            entity.Color,
            ToProfileImageDataUrl(entity.Photo),
            entity.RequireAdminApproval,
            entity.MuteByDefault,
            entity.IsActive,
            entity.CreatedByUserId,
            new List<long> { creatorEmployee.EmpId },
            new List<long> { creatorEmployee.EmpId },
            new List<long> { currentTenantUser.UserId },
            pendingEmployeeIds,
            1,
            pendingEmployeeIds.Count,
            true,
            ParentOrganizationGroupId: entity.ParentOrganizationGroupId,
            MessagePermission: entity.MessagePermission));
    }

    [HttpPost("groups/{groupId:int}/leave")]
    public async Task<IActionResult> LeaveGroup(int groupId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();
        var group = await db.OrganizationGroups.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.IsActive != false &&
            (x.CreatedByUserId == currentTenantUser.UserId || db.OrganizationGroupMembers.Any(member => member.OrganizationGroupId == groupId && member.TenantUserId == currentTenantUser.UserId && member.IsActive != false)));
        if (group is null) return NotFound("Group not found.");
        if ((group.OwnerUserId ?? group.CreatedByUserId) == currentTenantUser.UserId) return BadRequest("The group owner must transfer ownership or delete the group instead of leaving.");
        var member = await db.OrganizationGroupMembers.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.TenantUserId == currentTenantUser.UserId && x.IsActive != false);
        if (member is null) return NotFound("You are not an active member of this group.");
        if (member.IsAdmin && !await db.OrganizationGroupMembers.AsNoTracking().AnyAsync(x => x.OrganizationGroupId == groupId && x.TenantUserId != currentTenantUser.UserId && x.IsActive != false && x.IsAdmin))
            return BadRequest("Assign another group administrator before leaving.");
        var now = DateTime.UtcNow;
        member.IsActive = false; group.ModifiedByUserId = currentTenantUser.UserId; group.ModifiedOn = now;
        var epoch = await db.WorkspaceChatEncryptionEpochs.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.RetiredAtUtc == null);
        if (epoch is not null) epoch.RetiredAtUtc = now;
        db.WorkspaceChatAuditEvents.Add(new WorkspaceChatAuditEvent { TenantId = group.TenantId, OrganizationGroupId = groupId, ActorUserId = currentTenantUser.UserId, Action = "member.left", CreatedAtUtc = now });
        await db.SaveChangesAsync();
        await chatHub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("GroupMembershipChanged", new { groupId, userId = currentTenantUser.UserId, action = "left", requiresKeyRotation = true });
        return NoContent();
    }

    [HttpDelete("groups/{groupId:int}")]
    public async Task<IActionResult> DeleteGroup(int groupId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var group = await db.OrganizationGroups.FirstOrDefaultAsync(x =>
            x.OrganizationGroupId == groupId &&
            x.TenantId == currentTenantUser.TenantId &&
            x.IsActive != false);
        if (group is null)
        {
            return NotFound("Group not found.");
        }
        if (!await CanManageGroupMembersAsync(group, currentTenantUser))
        {
            return Forbid();
        }
        if (group.Privacy == "self") return BadRequest("The Message yourself conversation cannot be deleted.");

        group.IsActive = false;
        group.ModifiedByUserId = currentTenantUser.UserId;
        group.ModifiedOn = DateTime.UtcNow;

        var members = await db.OrganizationGroupMembers
            .Where(x => x.OrganizationGroupId == groupId && x.IsActive != false)
            .ToListAsync();
        foreach (var member in members)
        {
            member.IsActive = false;
        }

        var activeEpoch = await db.WorkspaceChatEncryptionEpochs.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.RetiredAtUtc == null);
        if (activeEpoch is not null) activeEpoch.RetiredAtUtc = group.ModifiedOn;
        db.WorkspaceChatAuditEvents.Add(new WorkspaceChatAuditEvent { TenantId = group.TenantId, OrganizationGroupId = groupId, ActorUserId = currentTenantUser.UserId, Action = "group.tombstoned", CreatedAtUtc = group.ModifiedOn!.Value });

        await db.SaveChangesAsync();
        await chatHub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("GroupMembershipChanged", new { groupId, action = "deleted" });
        return NoContent();
    }

    [HttpPut("groups/{groupId:int}")]
    public async Task<ActionResult<GroupDto>> UpdateGroup(int groupId, UpdateGroupRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var group = await db.OrganizationGroups.FirstOrDefaultAsync(x =>
            x.OrganizationGroupId == groupId &&
            x.TenantId == currentTenantUser.TenantId &&
            x.IsActive != false);
        if (group is null)
        {
            return NotFound("Group not found.");
        }
        if (!await CanManageGroupMembersAsync(group, currentTenantUser))
        {
            return Forbid();
        }
        if (group.Privacy == "self") return BadRequest("The Message yourself conversation cannot be modified.");

        var name = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("Group name is required.");
        }
        if (await db.OrganizationGroups.AnyAsync(x =>
            x.OrganizationGroupId != group.OrganizationGroupId &&
            x.TenantId == currentTenantUser.TenantId &&
            x.IsActive != false &&
            x.Name.ToLower() == name.ToLower()))
        {
            return BadRequest("Group name already exists.");
        }

        if (!TryDecodeImageDataUrl(request.GroupPhotoDataUrl, out var groupPhotoBytes))
        {
            return BadRequest("Group photo must be a valid image.");
        }
        if (groupPhotoBytes is { Length: > 2 * 1024 * 1024 })
        {
            return BadRequest("Group photo cannot exceed 2 MB.");
        }

        var nowUtc = DateTime.UtcNow;
        group.Name = name;
        group.About = string.IsNullOrWhiteSpace(request.About) ? null : request.About.Trim();
        var requestedPrivacy = request.Privacy?.Trim().ToLowerInvariant();
        group.Privacy = requestedPrivacy is "open" or "channel" or "broadcast" or "community" ? requestedPrivacy : "closed";
        group.ParentOrganizationGroupId = null;
        if (request.ParentOrganizationGroupId is > 0 && (group.Privacy is "channel" or "broadcast"))
        {
            group.ParentOrganizationGroupId = await db.OrganizationGroups.Where(x => x.OrganizationGroupId == request.ParentOrganizationGroupId && x.OrganizationGroupId != group.OrganizationGroupId && x.TenantId == currentTenantUser.TenantId && x.Privacy == "community" && x.IsActive != false).Select(x => (int?)x.OrganizationGroupId).FirstOrDefaultAsync();
            if (group.ParentOrganizationGroupId is null) return BadRequest("Choose a valid community for this channel.");
        }
        group.Color = string.IsNullOrWhiteSpace(request.Color) ? null : request.Color.Trim();
        group.Photo = groupPhotoBytes;
        group.RequireAdminApproval = request.RequireAdminApproval;
        group.MuteByDefault = request.MuteByDefault;
        if (!string.IsNullOrWhiteSpace(request.MessagePermission))
            group.MessagePermission = request.MessagePermission.Trim().ToLowerInvariant() == "admins-only" ? "admins-only" : "all-members";
        group.IsActive = request.IsActive ?? true;
        group.ModifiedByUserId = currentTenantUser.UserId;
        group.ModifiedOn = nowUtc;

        var activeMembers = await db.OrganizationGroupMembers
            .Include(x => x.TenantUser)
            .Where(x => x.OrganizationGroupId == group.OrganizationGroupId && x.IsActive != false)
            .ToListAsync();
        var activeMemberIds = activeMembers.Where(x => x.TenantUser.EmployeeId.HasValue).Select(x => x.TenantUser.EmployeeId!.Value).ToHashSet();
        var adminEmployeeIds = (request.AdminEmployeeIds ?? new List<long>())
            .Where(activeMemberIds.Contains)
            .ToHashSet();
        var ownerUserId = group.OwnerUserId ?? group.CreatedByUserId;
        var ownerEmployeeId = activeMembers
            .Where(member => member.TenantUserId == ownerUserId && member.TenantUser.EmployeeId.HasValue)
            .Select(member => (long?)member.TenantUser.EmployeeId!.Value)
            .FirstOrDefault();
        if (ownerEmployeeId.HasValue && !adminEmployeeIds.Contains(ownerEmployeeId.Value))
        {
            return Conflict("The group owner must remain an admin. Transfer ownership before removing the owner's admin role.");
        }
        if (adminEmployeeIds.Count == 0)
        {
            return BadRequest("A group must have at least one admin. Assign another member as admin before removing the current admin.");
        }
        foreach (var member in activeMembers)
        {
            member.IsAdmin = member.TenantUser.EmployeeId.HasValue && adminEmployeeIds.Contains(member.TenantUser.EmployeeId.Value);
            member.IsMuted = request.MuteByDefault;
        }

        await db.SaveChangesAsync();

        var invites = await db.UserInvites.AsNoTracking()
            .Where(x => x.IsAccepted != true && x.InviteCode != null && x.InviteCode.StartsWith("GRP-"))
            .Select(x => x.InviteCode)
            .ToListAsync();
        var pendingInvites = invites.Count(x => ParseGroupIdFromInviteCode(x) == group.OrganizationGroupId);

        return Ok(new GroupDto(
            group.OrganizationGroupId,
            group.Name,
            group.About ?? string.Empty,
            group.Privacy,
            group.Color,
            ToProfileImageDataUrl(group.Photo),
            group.RequireAdminApproval,
            group.MuteByDefault,
            group.IsActive,
            group.CreatedByUserId,
            activeMembers.Where(x => x.IsAdmin && x.TenantUser.EmployeeId.HasValue).Select(x => x.TenantUser.EmployeeId!.Value).ToList(),
            activeMembers.Where(x => x.TenantUser.EmployeeId.HasValue).Select(x => x.TenantUser.EmployeeId!.Value).ToList(),
            activeMembers.Select(x => x.TenantUserId).ToList(),
            new List<long>(),
            activeMembers.Count,
            pendingInvites,
            true,
            ParentOrganizationGroupId: group.ParentOrganizationGroupId,
            MessagePermission: group.MessagePermission));
    }

    [HttpPost("groups/{groupId:int}/members")]
    public async Task<ActionResult<GroupDto>> AddGroupMembers(int groupId, AddGroupMembersRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var group = await db.OrganizationGroups.FirstOrDefaultAsync(x =>
            x.OrganizationGroupId == groupId &&
            x.TenantId == currentTenantUser.TenantId &&
            x.IsActive != false);
        if (group is null)
        {
            return NotFound("Group not found.");
        }
        if (!await CanManageGroupMembersAsync(group, currentTenantUser))
        {
            return Forbid();
        }
        if (group.Privacy == "self") return BadRequest("Members cannot be added to the Message yourself conversation.");

        var requestedEmployeeIds = (request.EmployeeIds ?? new List<long>())
            .Where(x => x > 0)
            .Distinct()
            .ToList();
        if (requestedEmployeeIds.Count == 0)
        {
            return BadRequest("Select at least one employee.");
        }

        var validEmployeeIds = await db.Employees.AsNoTracking()
            .Where(x => requestedEmployeeIds.Contains(x.EmpId) && x.IsActive != false)
            .Select(x => x.EmpId)
            .ToListAsync();
        if (validEmployeeIds.Count == 0)
        {
            return BadRequest("Selected employees were not found.");
        }

        var activeMemberIds = await db.OrganizationGroupMembers.AsNoTracking()
            .Where(x => x.OrganizationGroupId == group.OrganizationGroupId && x.IsActive != false)
            .Join(db.TenantUsers, m => m.TenantUserId, u => u.UserId, (m, u) => u.EmployeeId)
            .Where(x => x.HasValue)
            .Select(x => x!.Value)
            .Distinct()
            .ToListAsync();
        if (activeMemberIds.Union(validEmployeeIds).Count() > MaxGroupMembers)
        {
            return BadRequest($"Group members cannot exceed {MaxGroupMembers}.");
        }

        var validEmployeeIdSet = validEmployeeIds.ToHashSet();
        var tenantUsersByEmployeeId = await db.TenantUsers
            .Where(x => x.TenantId == currentTenantUser.TenantId && x.EmployeeId.HasValue && validEmployeeIds.Contains(x.EmployeeId.Value))
            .ToDictionaryAsync(x => x.EmployeeId!.Value);
        if (tenantUsersByEmployeeId.Count != validEmployeeIds.Count)
        {
            return BadRequest("Send a group invite first. Members are saved after the user accepts the invite.");
        }
        var adminEmployeeIds = (request.AdminEmployeeIds ?? new List<long>())
            .Where(validEmployeeIdSet.Contains)
            .ToHashSet();

        var existingMembers = await db.OrganizationGroupMembers
            .Where(x => x.OrganizationGroupId == group.OrganizationGroupId && validEmployeeIds.Contains(x.TenantUser.EmployeeId!.Value))
            .Include(x => x.TenantUser)
            .ToListAsync();
        var existingByEmployeeId = existingMembers.Where(x => x.TenantUser.EmployeeId.HasValue).ToDictionary(x => x.TenantUser.EmployeeId!.Value);
        var nowUtc = DateTime.UtcNow;

        foreach (var empId in validEmployeeIds)
        {
            if (existingByEmployeeId.TryGetValue(empId, out var existingMember))
            {
                existingMember.IsActive = true;
                existingMember.IsAdmin = adminEmployeeIds.Contains(empId);
                existingMember.Role = existingMember.IsAdmin ? "admin" : "member";
                existingMember.ChatHistoryVisibleFromUtc = nowUtc;
                if (request.IsMuted.HasValue)
                {
                    existingMember.IsMuted = request.IsMuted.Value;
                }
                continue;
            }

            db.OrganizationGroupMembers.Add(new OrganizationGroupMember
            {
                OrganizationGroupId = group.OrganizationGroupId,
                TenantUserId = tenantUsersByEmployeeId[empId].UserId,
                IsAdmin = adminEmployeeIds.Contains(empId),
                Role = adminEmployeeIds.Contains(empId) ? "admin" : "member",
                IsMuted = request.IsMuted ?? group.MuteByDefault,
                IsActive = true,
                AddedByUserId = currentTenantUser.UserId,
                AddedOn = nowUtc,
                ChatHistoryVisibleFromUtc = nowUtc
            });
        }

        group.ModifiedByUserId = currentTenantUser.UserId;
        group.ModifiedOn = nowUtc;
        var activeEpoch = await db.WorkspaceChatEncryptionEpochs.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.RetiredAtUtc == null);
        if (activeEpoch is not null) activeEpoch.RetiredAtUtc = nowUtc;
        db.WorkspaceChatAuditEvents.Add(new WorkspaceChatAuditEvent { TenantId = group.TenantId, OrganizationGroupId = groupId, ActorUserId = currentTenantUser.UserId, Action = "members.added", Details = string.Join(',', validEmployeeIds), CreatedAtUtc = nowUtc });
        await db.SaveChangesAsync();
        await chatHub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("GroupMembershipChanged", new { groupId, action = "members-added", requiresKeyRotation = true });

        var employeeCount = await db.OrganizationGroupMembers.CountAsync(m =>
            m.OrganizationGroupId == group.OrganizationGroupId &&
            m.IsActive != false &&
            db.TenantUsers.Any(u => u.UserId == m.TenantUserId && u.EmployeeId.HasValue && db.Employees.Any(e => e.EmpId == u.EmployeeId.Value && e.IsActive != false)));
        var groupAdminEmployeeIds = await db.OrganizationGroupMembers.AsNoTracking()
            .Where(x => x.OrganizationGroupId == group.OrganizationGroupId && x.IsAdmin && x.IsActive != false)
            .Join(db.TenantUsers, m => m.TenantUserId, u => u.UserId, (m, u) => u.EmployeeId)
            .Where(x => x.HasValue)
            .Select(x => x!.Value)
            .ToListAsync();
        var memberEmployeeIds = await db.OrganizationGroupMembers.AsNoTracking()
            .Where(x => x.OrganizationGroupId == group.OrganizationGroupId && x.IsActive != false)
            .Join(db.TenantUsers, m => m.TenantUserId, u => u.UserId, (m, u) => u.EmployeeId)
            .Where(x => x.HasValue)
            .Select(x => x!.Value)
            .Distinct()
            .ToListAsync();

        var invites = await db.UserInvites.AsNoTracking()
            .Where(x => x.IsAccepted != true && x.InviteCode != null && x.InviteCode.StartsWith("GRP-"))
            .Select(x => x.InviteCode)
            .ToListAsync();
        var pendingInvites = invites.Count(x => ParseGroupIdFromInviteCode(x) == group.OrganizationGroupId);

        return Ok(new GroupDto(
            group.OrganizationGroupId,
            group.Name,
            group.About ?? string.Empty,
            group.Privacy,
            group.Color,
            ToProfileImageDataUrl(group.Photo),
            group.RequireAdminApproval,
            group.MuteByDefault,
            group.IsActive,
            group.CreatedByUserId,
            groupAdminEmployeeIds,
            memberEmployeeIds,
            (await db.OrganizationGroupMembers.AsNoTracking()
                .Where(x => x.OrganizationGroupId == group.OrganizationGroupId && x.IsActive != false)
                .Select(x => x.TenantUserId)
                .Distinct()
                .ToListAsync()),
            new List<long>(),
            employeeCount,
            pendingInvites,
            true,
            ParentOrganizationGroupId: group.ParentOrganizationGroupId,
            MessagePermission: group.MessagePermission));
    }

    [HttpDelete("groups/{groupId:int}/members/{empId:long}")]
    public async Task<ActionResult<GroupDto>> DeleteGroupMember(int groupId, long empId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var group = await db.OrganizationGroups.FirstOrDefaultAsync(x =>
            x.OrganizationGroupId == groupId &&
            x.TenantId == currentTenantUser.TenantId &&
            x.IsActive != false);
        if (group is null)
        {
            return NotFound("Group not found.");
        }
        if (!await CanManageGroupMembersAsync(group, currentTenantUser))
        {
            return Forbid();
        }
        if (group.Privacy == "self") return BadRequest("Members cannot be removed from the Message yourself conversation.");

        var memberTenantUserId = await db.TenantUsers.AsNoTracking()
            .Where(x => x.TenantId == currentTenantUser.TenantId && x.EmployeeId == empId)
            .Select(x => (long?)x.UserId)
            .FirstOrDefaultAsync();
        var member = await db.OrganizationGroupMembers.FirstOrDefaultAsync(x =>
            x.OrganizationGroupId == group.OrganizationGroupId &&
            memberTenantUserId.HasValue && x.TenantUserId == memberTenantUserId.Value &&
            x.IsActive != false);
        if (member is null)
        {
            return NotFound("Group member not found.");
        }

        if ((group.OwnerUserId ?? group.CreatedByUserId) == member.TenantUserId)
        {
            return Conflict("Transfer ownership before removing the group owner.");
        }

        if (member.IsAdmin)
        {
            var otherActiveAdminExists = await db.OrganizationGroupMembers.AsNoTracking().AnyAsync(x =>
                x.OrganizationGroupId == group.OrganizationGroupId &&
                x.TenantUserId != member.TenantUserId &&
                x.IsActive != false &&
                x.IsAdmin);
            if (!otherActiveAdminExists)
            {
                return BadRequest("This is the last group admin. Assign another member as admin before deleting this member.");
            }
        }

        member.IsActive = false;
        group.ModifiedByUserId = currentTenantUser.UserId;
        group.ModifiedOn = DateTime.UtcNow;
        var encryptionEpoch = await db.WorkspaceChatEncryptionEpochs.FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.RetiredAtUtc == null);
        if (encryptionEpoch is not null) encryptionEpoch.RetiredAtUtc = group.ModifiedOn;
        db.WorkspaceChatAuditEvents.Add(new WorkspaceChatAuditEvent { TenantId = group.TenantId, OrganizationGroupId = groupId, ActorUserId = currentTenantUser.UserId, Action = "member.removed", Details = member.TenantUserId.ToString(), CreatedAtUtc = group.ModifiedOn!.Value });
        await db.SaveChangesAsync();
        await chatHub.Clients.Group(WorkspaceChatHub.GroupName(groupId)).SendAsync("GroupMembershipChanged", new { groupId, userId = member.TenantUserId, action = "removed", requiresKeyRotation = true });

        var activeMembers = await db.OrganizationGroupMembers.AsNoTracking()
            .Include(x => x.TenantUser)
            .Where(x => x.OrganizationGroupId == group.OrganizationGroupId && x.IsActive != false)
            .ToListAsync();
        var invites = await db.UserInvites.AsNoTracking()
            .Where(x => x.IsAccepted != true && x.InviteCode != null && x.InviteCode.StartsWith("GRP-"))
            .Select(x => x.InviteCode)
            .ToListAsync();
        var pendingInvites = invites.Count(x => ParseGroupIdFromInviteCode(x) == group.OrganizationGroupId);

        return Ok(new GroupDto(
            group.OrganizationGroupId,
            group.Name,
            group.About ?? string.Empty,
            group.Privacy,
            group.Color,
            ToProfileImageDataUrl(group.Photo),
            group.RequireAdminApproval,
            group.MuteByDefault,
            group.IsActive,
            group.CreatedByUserId,
            activeMembers.Where(x => x.IsAdmin && x.TenantUser.EmployeeId.HasValue).Select(x => x.TenantUser.EmployeeId!.Value).ToList(),
            activeMembers.Where(x => x.TenantUser.EmployeeId.HasValue).Select(x => x.TenantUser.EmployeeId!.Value).ToList(),
            activeMembers.Select(x => x.TenantUserId).ToList(),
            new List<long>(),
            activeMembers.Count,
            pendingInvites,
            true,
            ParentOrganizationGroupId: group.ParentOrganizationGroupId,
            MessagePermission: group.MessagePermission));
    }

    [HttpGet("groups/{groupId:int}/calls")]
    public async Task<IActionResult> GetGroupCallHistory(int groupId, [FromQuery] int take = 30)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();
        var group = await db.OrganizationGroups.AsNoTracking()
            .FirstOrDefaultAsync(x => x.OrganizationGroupId == groupId && x.IsActive != false);
        if (group is null) return NotFound("Group not found.");
        if (!await CanAccessGroupAsync(group, currentTenantUser)) return Forbid();

        var users = db.TenantUsers.AsNoTracking();
        var history = await db.OrganizationGroupCalls.AsNoTracking()
            .Where(x => x.OrganizationGroupId == groupId &&
                (x.CallerUserId == currentTenantUser.UserId || x.ReceiverUserId == currentTenantUser.UserId))
            .OrderByDescending(x => x.StartedAtUtc)
            .Take(Math.Clamp(take, 5, 100))
            .Select(x => new
            {
                callId = x.OrganizationGroupCallId,
                x.OrganizationGroupId,
                x.CallerUserId,
                callerName = users.Where(u => u.UserId == x.CallerUserId).Select(u => u.DisplayName).FirstOrDefault(),
                x.ReceiverUserId,
                receiverName = users.Where(u => u.UserId == x.ReceiverUserId).Select(u => u.DisplayName).FirstOrDefault(),
                x.CallType,
                x.Status,
                x.StartedAtUtc,
                x.AnsweredAtUtc,
                x.EndedAtUtc,
                x.DurationSeconds,
                x.EndReason,
                mine = x.CallerUserId == currentTenantUser.UserId
            })
            .ToListAsync();

        return Ok(history);
    }

    [HttpPost("groups/{groupId:int}/invites")]
    public async Task<ActionResult<GroupInviteDto>> CreateGroupInvite(int groupId, CreateGroupInviteRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var requestedEmployeeId = request.EmployeeId.GetValueOrDefault();
        var invitedEmployee = requestedEmployeeId > 0
            ? await db.Employees.AsNoTracking().FirstOrDefaultAsync(x => x.EmpId == requestedEmployeeId && x.IsActive != false)
            : null;
        var email = request.Email?.Trim().ToLowerInvariant() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(email) && invitedEmployee is not null)
        {
            email = invitedEmployee.PrimaryEmail.Trim().ToLowerInvariant();
        }
        if (string.IsNullOrWhiteSpace(email))
        {
            return BadRequest("Invite email is required.");
        }
        var requestedTenantUserId = request.TenantUserId.GetValueOrDefault();
        var invitedUser = await db.TenantUsers
            .Include(x => x.Tenant)
            .ThenInclude(x => x.TenantType)
            .FirstOrDefaultAsync(x =>
                (requestedTenantUserId > 0 && x.UserId == requestedTenantUserId) ||
                (requestedEmployeeId > 0 && x.EmployeeId == requestedEmployeeId) ||
                x.UserName == email);
        if (requestedTenantUserId > 0 && invitedUser?.UserId != requestedTenantUserId)
        {
            return BadRequest("The selected PristaTech user account is unavailable.");
        }
        if (invitedUser is not null &&
            string.Equals(invitedUser.Tenant?.TenantType?.Code, "ADMIN", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest("MyAdmin accounts cannot be invited to group chat.");
        }
        if (invitedUser is not null &&
            (invitedUser.IsActive == false ||
             invitedUser.IsBlocked ||
             invitedUser.DeactivatedAtUtc != null ||
             invitedUser.DeletedAtUtc != null ||
             invitedUser.Tenant?.IsActive == false))
        {
            return BadRequest("The selected PristaTech user account is unavailable.");
        }
        var recipientEmail = invitedUser?.UserName.Trim().ToLowerInvariant() ?? email;

        var group = await db.OrganizationGroups.AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.OrganizationGroupId == groupId &&
                x.TenantId == currentTenantUser.TenantId &&
                x.IsActive != false);
        if (group is null)
        {
            return BadRequest("Group not found.");
        }
        if (!await CanManageGroupMembersAsync(group, currentTenantUser))
        {
            return Forbid();
        }
        if (group.Privacy == "self") return BadRequest("Invites cannot be created for the Message yourself conversation.");

        var activeMemberCount = await db.OrganizationGroupMembers.AsNoTracking()
            .Where(x => x.OrganizationGroupId == groupId && x.IsActive != false)
            .Select(x => x.TenantUserId)
            .Distinct()
            .CountAsync();
        var pendingInviteCount = (await db.UserInvites.AsNoTracking()
            .Where(x => x.IsAccepted != true && x.InviteCode != null && x.InviteCode.StartsWith($"GRP-{groupId}-"))
            .Select(x => x.Email)
            .ToListAsync())
            .Select(x => x.Trim().ToLowerInvariant())
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Distinct()
            .Count();
        if (activeMemberCount + pendingInviteCount >= MaxGroupMembers)
        {
            return BadRequest($"Group members cannot exceed {MaxGroupMembers}.");
        }

        var resolvedEmployeeId = requestedEmployeeId > 0
            ? requestedEmployeeId
            : invitedUser?.EmployeeId.GetValueOrDefault() ?? 0;
        var resolvedTenantUserId = invitedUser?.UserId ?? 0;
        if (resolvedTenantUserId <= 0 && resolvedEmployeeId > 0)
        {
            resolvedTenantUserId = await db.TenantUsers
                .Where(x => x.TenantId == currentTenantUser.TenantId && x.EmployeeId == resolvedEmployeeId)
                .Select(x => x.UserId)
                .FirstOrDefaultAsync();
        }
        if (resolvedEmployeeId > 0)
        {
            var alreadyMember = await db.OrganizationGroupMembers.AnyAsync(x =>
                x.OrganizationGroupId == groupId &&
                resolvedTenantUserId > 0 && x.TenantUserId == resolvedTenantUserId &&
                x.IsActive != false);
            if (alreadyMember)
            {
                return BadRequest("This user already joined the selected group.");
            }
        }

        var alreadyPending = await db.UserInvites.AnyAsync(x =>
            x.Email == recipientEmail &&
            x.IsAccepted != true &&
            x.InviteCode != null &&
            x.InviteCode.StartsWith($"GRP-{groupId}-"));
        if (alreadyPending)
        {
            return BadRequest("Invited");
        }

        var invite = new UserInvite
        {
            UserId = currentTenantUser.UserId,
            Email = recipientEmail,
            InviteCode = CreateGroupInviteCode(groupId),
            CreatedOn = DateTime.UtcNow,
            IsAccepted = false
        };
        db.UserInvites.Add(invite);
        await db.SaveChangesAsync();

        userEmailService.QueueGroupInviteEmail(recipientEmail, group.Name, currentTenantUser.DisplayName);
        return Ok(new GroupInviteDto(
            invite.UserInviteId,
            group.OrganizationGroupId,
            group.Name,
            invite.Email,
            invite.CreatedOn,
            false,
            currentTenantUser.DisplayName));
    }

    [HttpGet("group-invites/mine")]
    public async Task<ActionResult<List<GroupInviteDto>>> GetMyGroupInvites()
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var email = currentTenantUser.UserName.Trim().ToLowerInvariant();
        var invites = await db.UserInvites.AsNoTracking()
            .Include(x => x.User)
            .Where(x => x.Email == email && x.InviteCode != null && x.InviteCode.StartsWith("GRP-"))
            .OrderByDescending(x => x.CreatedOn)
            .ToListAsync();

        var groupIds = invites.Select(x => ParseGroupIdFromInviteCode(x.InviteCode)).Where(x => x > 0).Distinct().ToList();
        var groups = await db.OrganizationGroups.AsNoTracking()
            .Where(x => groupIds.Contains(x.OrganizationGroupId))
            .ToDictionaryAsync(x => x.OrganizationGroupId, x => x.Name);

        return Ok(invites.Select(x =>
        {
            var groupId = ParseGroupIdFromInviteCode(x.InviteCode);
            return new GroupInviteDto(
                x.UserInviteId,
                groupId,
                groups.TryGetValue(groupId, out var groupName) ? groupName : "Group",
                x.Email,
                x.CreatedOn,
                x.IsAccepted == true,
                x.User.DisplayName);
        }).ToList());
    }

    [HttpPost("group-invites/{userInviteId:long}/accept")]
    public async Task<ActionResult<GroupInviteDto>> AcceptGroupInvite(long userInviteId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var email = currentTenantUser.UserName.Trim().ToLowerInvariant();
        var invite = await db.UserInvites
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.UserInviteId == userInviteId && x.Email == email);
        if (invite is null)
        {
            return NotFound();
        }
        if (invite.IsAccepted == true)
        {
            return BadRequest("Invite already accepted.");
        }

        var groupId = ParseGroupIdFromInviteCode(invite.InviteCode);
        var group = await db.OrganizationGroups.FirstOrDefaultAsync(x =>
            x.OrganizationGroupId == groupId &&
            x.IsActive != false);
        if (group is null)
        {
            return BadRequest("Group not found.");
        }
        if (group.Privacy == "self") return BadRequest("The Message yourself conversation cannot accept invitations.");

        var employee = await db.Employees.FirstOrDefaultAsync(x => x.PrimaryEmail.ToLower() == email);
        if (employee is null)
        {
            var parts = (currentTenantUser.DisplayName ?? email).Split(' ', StringSplitOptions.RemoveEmptyEntries);
            var firstName = parts.FirstOrDefault() ?? currentTenantUser.FirstName;
            var lastName = parts.Length > 1 ? string.Join(' ', parts.Skip(1)) : currentTenantUser.LastName;
            var designationId = await db.Designations.AsNoTracking().OrderBy(x => x.DesignationId).Select(x => x.DesignationId).FirstOrDefaultAsync();
            var locationId = await db.Locations.AsNoTracking().OrderBy(x => x.LocationId).Select(x => x.LocationId).FirstOrDefaultAsync();
            if (designationId <= 0 || locationId <= 0)
            {
                return BadRequest("Business setup is incomplete. Create a designation and site before accepting invites.");
            }
            var departmentId = await EnsureDefaultDepartmentIdAsync();
            employee = new Employee
            {
                EmpCode = $"INV-{currentTenantUser.UserId}",
                FirstName = firstName,
                LastName = string.IsNullOrWhiteSpace(lastName) ? null : lastName,
                PrimaryEmail = email,
                Gender = "Unknown",
                Dob = DateTime.UtcNow.Date,
                DesignationId = designationId,
                DepartmentId = departmentId,
                LocationId = locationId,
                Password = PasswordSecurity.Hash(Guid.NewGuid().ToString("N")),
                ConfirmPassword = PasswordSecurity.Hash(Guid.NewGuid().ToString("N")),
                AddressLine1 = "NA",
                IsActive = true,
                IsAppUser = false,
                CreatedOn = DateTime.UtcNow
            };
            db.Employees.Add(employee);
        }
        else
        {
            employee.IsActive = true;
        }

        await db.SaveChangesAsync();
        currentTenantUser.EmployeeId = employee.EmpId;
        var existingMember = await db.OrganizationGroupMembers.FirstOrDefaultAsync(x =>
            x.OrganizationGroupId == group.OrganizationGroupId &&
            x.TenantUserId == currentTenantUser.UserId);
        var isAlreadyActiveMember = existingMember is not null && existingMember.IsActive != false;
        if (!isAlreadyActiveMember)
        {
            var activeMemberCount = await db.OrganizationGroupMembers.AsNoTracking()
                .Where(x => x.OrganizationGroupId == group.OrganizationGroupId && x.IsActive != false)
                .Select(x => x.TenantUserId)
                .Distinct()
                .CountAsync();
            if (activeMemberCount >= MaxGroupMembers)
            {
                return BadRequest($"Group members cannot exceed {MaxGroupMembers}.");
            }
        }

        var joinedAtUtc = DateTime.UtcNow;
        if (existingMember is null)
        {
            db.OrganizationGroupMembers.Add(new OrganizationGroupMember
            {
                OrganizationGroupId = group.OrganizationGroupId,
                TenantUserId = currentTenantUser.UserId,
                IsAdmin = false,
                Role = "member",
                IsExternal = currentTenantUser.TenantId != group.TenantId,
                IsMuted = group.MuteByDefault,
                IsActive = true,
                AddedByUserId = invite.UserId,
                AddedOn = joinedAtUtc,
                ChatHistoryVisibleFromUtc = joinedAtUtc
            });
        }
        else
        {
            existingMember.IsActive = true;
            existingMember.IsAdmin = false;
            existingMember.Role = "member";
            existingMember.IsExternal = currentTenantUser.TenantId != group.TenantId;
            existingMember.IsMuted = group.MuteByDefault;
            existingMember.AddedByUserId = invite.UserId;
            existingMember.AddedOn = joinedAtUtc;
            existingMember.ChatHistoryVisibleFromUtc = joinedAtUtc;
        }
        invite.IsAccepted = true;
        var systemMessage = new WorkspaceChatMessage
        {
            TenantId = group.TenantId,
            OrganizationGroupId = group.OrganizationGroupId,
            SenderUserId = currentTenantUser.UserId,
            Body = $"{currentTenantUser.DisplayName} joined via group invitation.",
            MessageType = "system",
            IsSilent = true,
            SentAtUtc = joinedAtUtc,
            DeliveredAtUtc = joinedAtUtc,
            IsRead = false
        };
        db.WorkspaceChatMessages.Add(systemMessage);
        var activeEncryptionEpoch = await db.WorkspaceChatEncryptionEpochs.FirstOrDefaultAsync(x =>
            x.OrganizationGroupId == group.OrganizationGroupId && x.RetiredAtUtc == null);
        if (activeEncryptionEpoch is not null) activeEncryptionEpoch.RetiredAtUtc = joinedAtUtc;
        db.WorkspaceChatAuditEvents.Add(new WorkspaceChatAuditEvent
        {
            TenantId = group.TenantId,
            OrganizationGroupId = group.OrganizationGroupId,
            ActorUserId = currentTenantUser.UserId,
            Action = "member.joined",
            Details = $"invite:{invite.UserInviteId}",
            CreatedAtUtc = joinedAtUtc
        });
        db.UserNotifications.Add(CreateNotification(
            invite.UserId,
            "Invited user join to group",
            $"{currentTenantUser.DisplayName} joined {group.Name}.",
            "View Group",
            "/account/groups"));
        db.UserNotifications.Add(CreateNotification(
            currentTenantUser.UserId,
            "You are joined in group using group link",
            $"You joined {group.Name}.",
            "View Group",
            "/account/groups"));
        await db.SaveChangesAsync();

        await chatHub.Clients.Group(WorkspaceChatHub.GroupName(group.OrganizationGroupId)).SendAsync(
            "GroupMembershipChanged",
            new { groupId = group.OrganizationGroupId, userId = currentTenantUser.UserId, action = "joined", requiresKeyRotation = true });

        return Ok(new GroupInviteDto(
            invite.UserInviteId,
            group.OrganizationGroupId,
            group.Name,
            invite.Email,
            invite.CreatedOn,
            true,
            invite.User.DisplayName));
    }

    [HttpDelete("group-invites/{userInviteId:long}")]
    public async Task<IActionResult> DeleteGroupInvite(long userInviteId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var email = currentTenantUser.UserName.Trim().ToLowerInvariant();
        var invite = await db.UserInvites
            .FirstOrDefaultAsync(x =>
                x.UserInviteId == userInviteId &&
                x.Email == email &&
                x.InviteCode != null &&
                x.InviteCode.StartsWith("GRP-"));
        if (invite is null)
        {
            return NotFound();
        }
        if (invite.IsAccepted == true)
        {
            return BadRequest("Joined invites cannot be deleted.");
        }

        db.UserInvites.Remove(invite);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("departments/{departmentId:int}")]
    public async Task<ActionResult<DepartmentDto>> GetDepartmentById(int departmentId)
    {
        var item = await db.Departments.AsNoTracking()
            .Where(x => x.DepartmentId == departmentId)
            .Select(x => new DepartmentDto(x.DepartmentId, x.Name, x.IsActive))
            .FirstOrDefaultAsync();
        if (item is null) return NotFound();
        return Ok(item);
    }

    [HttpPost("departments")]
    public async Task<ActionResult<DepartmentDto>> CreateDepartment(UpsertDepartmentRequest request)
    {
        var name = request.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("Department name is required.");
        }

        var entity = new Department { Name = name, IsActive = request.IsActive ?? true };
        db.Departments.Add(entity);
        await db.SaveChangesAsync();
        return Ok(new DepartmentDto(entity.DepartmentId, entity.Name, entity.IsActive));
    }

    [HttpPut("departments/{departmentId:int}")]
    public async Task<ActionResult<DepartmentDto>> UpdateDepartment(int departmentId, UpsertDepartmentRequest request)
    {
        var entity = await db.Departments.FirstOrDefaultAsync(x => x.DepartmentId == departmentId);
        if (entity is null) return NotFound();

        var name = request.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("Department name is required.");
        }

        entity.Name = name;
        entity.IsActive = request.IsActive ?? entity.IsActive;
        await db.SaveChangesAsync();
        return Ok(new DepartmentDto(entity.DepartmentId, entity.Name, entity.IsActive));
    }

    [HttpDelete("departments/{departmentId:int}")]
    public async Task<IActionResult> DeleteDepartment(int departmentId)
    {
        var entity = await db.Departments.FirstOrDefaultAsync(x => x.DepartmentId == departmentId);
        if (entity is null) return NotFound();
        db.Departments.Remove(entity);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("designations")]
    public async Task<ActionResult<List<DesignationDto>>> GetDesignations()
    {
        var items = await db.Designations.AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new DesignationDto(x.DesignationId, x.Name, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("designations/{designationId:int}")]
    public async Task<ActionResult<DesignationDto>> GetDesignationById(int designationId)
    {
        var item = await db.Designations.AsNoTracking()
            .Where(x => x.DesignationId == designationId)
            .Select(x => new DesignationDto(x.DesignationId, x.Name, x.IsActive))
            .FirstOrDefaultAsync();
        if (item is null) return NotFound();
        return Ok(item);
    }

    [HttpPost("designations")]
    public async Task<ActionResult<DesignationDto>> CreateDesignation(UpsertDesignationRequest request)
    {
        var name = request.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("Designation name is required.");
        }

        var entity = new Designation { Name = name, IsActive = request.IsActive ?? true };
        db.Designations.Add(entity);
        await db.SaveChangesAsync();
        return Ok(new DesignationDto(entity.DesignationId, entity.Name, entity.IsActive));
    }

    [HttpPut("designations/{designationId:int}")]
    public async Task<ActionResult<DesignationDto>> UpdateDesignation(int designationId, UpsertDesignationRequest request)
    {
        var entity = await db.Designations.FirstOrDefaultAsync(x => x.DesignationId == designationId);
        if (entity is null) return NotFound();

        var name = request.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("Designation name is required.");
        }

        entity.Name = name;
        entity.IsActive = request.IsActive ?? entity.IsActive;
        await db.SaveChangesAsync();
        return Ok(new DesignationDto(entity.DesignationId, entity.Name, entity.IsActive));
    }

    [HttpDelete("designations/{designationId:int}")]
    public async Task<IActionResult> DeleteDesignation(int designationId)
    {
        var entity = await db.Designations.FirstOrDefaultAsync(x => x.DesignationId == designationId);
        if (entity is null) return NotFound();
        db.Designations.Remove(entity);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("sites")]
    public async Task<ActionResult<List<SiteDto>>> GetSites()
    {
        var items = await db.Locations.AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new SiteDto(x.LocationId, x.Name, x.AddressLine1, x.City, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("sites/{siteId:int}")]
    public async Task<ActionResult<SiteDto>> GetSiteById(int siteId)
    {
        var item = await db.Locations.AsNoTracking()
            .Where(x => x.LocationId == siteId)
            .Select(x => new SiteDto(x.LocationId, x.Name, x.AddressLine1, x.City, x.IsActive))
            .FirstOrDefaultAsync();
        if (item is null) return NotFound();
        return Ok(item);
    }

    [HttpPost("sites")]
    public async Task<ActionResult<SiteDto>> CreateSite(UpsertSiteRequest request)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        var addressLine1 = request.AddressLine1?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(addressLine1))
        {
            return BadRequest("Site name and address are required.");
        }
        var duplicateExists = await db.Locations.AnyAsync(x => x.Name == name);
        if (duplicateExists)
        {
            return BadRequest("Site name already exists.");
        }

        var entity = new Location
        {
            Name = name,
            AddressLine1 = addressLine1,
            City = string.IsNullOrWhiteSpace(request.City) ? null : request.City.Trim(),
            IsActive = request.IsActive ?? true
        };
        db.Locations.Add(entity);
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsUniqueConstraintViolation(ex, "IX_Locations_Name"))
        {
            return BadRequest("Site name already exists.");
        }
        return Ok(new SiteDto(entity.LocationId, entity.Name, entity.AddressLine1, entity.City, entity.IsActive));
    }

    [HttpPut("sites/{siteId:int}")]
    public async Task<ActionResult<SiteDto>> UpdateSite(int siteId, UpsertSiteRequest request)
    {
        var entity = await db.Locations.FirstOrDefaultAsync(x => x.LocationId == siteId);
        if (entity is null) return NotFound();

        var name = request.Name?.Trim() ?? string.Empty;
        var addressLine1 = request.AddressLine1?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(addressLine1))
        {
            return BadRequest("Site name and address are required.");
        }
        var duplicateExists = await db.Locations.AnyAsync(x => x.LocationId != siteId && x.Name == name);
        if (duplicateExists)
        {
            return BadRequest("Site name already exists.");
        }

        entity.Name = name;
        entity.AddressLine1 = addressLine1;
        entity.City = string.IsNullOrWhiteSpace(request.City) ? null : request.City.Trim();
        entity.IsActive = request.IsActive ?? entity.IsActive;
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsUniqueConstraintViolation(ex, "IX_Locations_Name"))
        {
            return BadRequest("Site name already exists.");
        }
        return Ok(new SiteDto(entity.LocationId, entity.Name, entity.AddressLine1, entity.City, entity.IsActive));
    }

    [HttpDelete("sites/{siteId:int}")]
    public async Task<IActionResult> DeleteSite(int siteId)
    {
        var entity = await db.Locations.FirstOrDefaultAsync(x => x.LocationId == siteId);
        if (entity is null) return NotFound();
        db.Locations.Remove(entity);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("locations")]
    public async Task<ActionResult<List<LocationDto>>> GetLocations()
    {
        var items = await db.Locations.AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new LocationDto(x.LocationId, x.Name, x.AddressLine1, x.City, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("users")]
    public async Task<ActionResult<List<OrgUserDto>>> GetUsers()
    {
        var items = await db.Users.AsNoTracking()
            .OrderBy(x => x.UserId)
            .Select(x => new OrgUserDto(x.UserId, x.TenantUserId, x.FirstName, x.LastName, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("devices")]
    public async Task<ActionResult<List<DeviceDto>>> GetDevices()
    {
        var items = await db.Devices.AsNoTracking()
            .OrderBy(x => x.DeviceId)
            .Select(x => new DeviceDto(x.DeviceId, x.Name, x.Uid, x.IsActive, x.CreatedBy))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("variables")]
    public async Task<ActionResult<List<VariableDto>>> GetVariables()
    {
        var items = await db.Variables.AsNoTracking()
            .OrderBy(x => x.VariableId)
            .Select(x => new VariableDto(x.VariableId, x.DeviceId, x.Name, x.IsActive, x.CreatedBy))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("employees")]
    public async Task<ActionResult<List<EmployeeDto>>> GetEmployees()
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is not null)
        {
            await EnsureCurrentTenantUserEmployeeAsync(currentTenantUser);
        }

        var employees = await db.Employees.AsNoTracking()
            .OrderBy(x => x.EmpId)
            .ToListAsync();

        var employeeIds = employees.Select(x => x.EmpId).ToList();
        var employeeEmails = employees
            .Select(x => x.PrimaryEmail.Trim().ToLower())
            .Distinct()
            .ToList();
        var linkedUsers = await db.TenantUsers.AsNoTracking()
            .Where(x =>
                currentTenantUser != null &&
                x.TenantId == currentTenantUser.TenantId &&
                ((x.EmployeeId.HasValue && employeeIds.Contains(x.EmployeeId.Value)) || employeeEmails.Contains(x.UserName.ToLower())))
            .Select(x => new { x.EmployeeId, x.UserId, x.Photo, x.UserName })
            .ToListAsync();
        var photosByEmployeeId = linkedUsers
            .Where(x => x.EmployeeId.HasValue && x.Photo != null)
            .GroupBy(x => x.EmployeeId)
            .ToDictionary(x => x.Key!.Value, x => x.OrderBy(item => item.UserId).First().Photo);
        var items = employees
            .Select(x => ToEmployeeDto(
                x,
                photosByEmployeeId.GetValueOrDefault(x.EmpId),
                linkedUsers
                    .Where(item => item.EmployeeId == x.EmpId || string.Equals(item.UserName, x.PrimaryEmail.Trim(), StringComparison.OrdinalIgnoreCase))
                    .OrderBy(item => item.UserId)
                    .Select(item => (long?)item.UserId)
                    .FirstOrDefault()))
            .ToList();
        return Ok(items);
    }

    [HttpGet("employees/{empId:long}")]
    public async Task<ActionResult<EmployeeDto>> GetEmployeeById(long empId)
    {
        var employee = await db.Employees.AsNoTracking()
            .Where(x => x.EmpId == empId)
            .FirstOrDefaultAsync();
        if (employee is null) return NotFound();

        var linkedUserPhoto = await db.TenantUsers.AsNoTracking()
            .Where(x => x.EmployeeId == empId && x.Photo != null)
            .Select(x => x.Photo)
            .FirstOrDefaultAsync();
        var tenantUserId = await db.TenantUsers.AsNoTracking()
            .Where(x => x.EmployeeId == empId)
            .Select(x => (long?)x.UserId)
            .FirstOrDefaultAsync();
        return Ok(ToEmployeeDto(employee, linkedUserPhoto, tenantUserId));
    }

    [HttpPost("employees")]
    public async Task<ActionResult<EmployeeDto>> CreateEmployee(UpsertEmployeeRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var password = request.Password?.Trim() ?? string.Empty;
        var confirmPassword = request.ConfirmPassword?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(confirmPassword))
        {
            return BadRequest("Password and confirm password are required.");
        }
        if (!string.Equals(password, confirmPassword, StringComparison.Ordinal))
        {
            return BadRequest("Password and confirm password must match.");
        }

        var entity = new Employee
        {
            EmpCode = request.EmpCode.Trim(),
            FirstName = request.FirstName.Trim(),
            LastName = string.IsNullOrWhiteSpace(request.LastName) ? null : request.LastName.Trim(),
            PrimaryEmail = request.PrimaryEmail.Trim(),
            Gender = string.IsNullOrWhiteSpace(request.Gender) ? "Unknown" : request.Gender.Trim(),
            Dob = request.Dob == default ? DateTime.UtcNow.Date : request.Dob,
            DesignationId = request.DesignationId,
            DepartmentId = request.DepartmentId,
            LocationId = request.SiteId,
            Password = PasswordSecurity.Hash(password),
            ConfirmPassword = PasswordSecurity.Hash(password),
            AddressLine1 = string.IsNullOrWhiteSpace(request.AddressLine1) ? "NA" : request.AddressLine1.Trim(),
            IsActive = request.IsActive ?? true,
            IsAppUser = false,
            CreatedOn = DateTime.UtcNow
        };

        if (string.IsNullOrWhiteSpace(entity.EmpCode) || string.IsNullOrWhiteSpace(entity.FirstName) || string.IsNullOrWhiteSpace(entity.PrimaryEmail))
        {
            return BadRequest("EmpCode, FirstName and PrimaryEmail are required.");
        }

        db.Employees.Add(entity);
        await db.SaveChangesAsync();
        var employeeName = string.Join(" ", new[] { entity.FirstName?.Trim(), entity.LastName?.Trim() }.Where(x => !string.IsNullOrWhiteSpace(x)));
        userEmailService.QueueEmployeeCreatedEmail(entity.PrimaryEmail, employeeName);
        return Ok(ToEmployeeDto(entity));
    }

    [HttpPut("employees/{empId:long}")]
    public async Task<ActionResult<EmployeeDto>> UpdateEmployee(long empId, UpsertEmployeeRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var password = request.Password?.Trim() ?? string.Empty;
        var confirmPassword = request.ConfirmPassword?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(confirmPassword))
        {
            return BadRequest("Password and confirm password are required.");
        }
        if (!string.Equals(password, confirmPassword, StringComparison.Ordinal))
        {
            return BadRequest("Password and confirm password must match.");
        }

        var entity = await db.Employees.FirstOrDefaultAsync(x => x.EmpId == empId);
        if (entity is null) return NotFound();

        var empCode = request.EmpCode.Trim();
        var firstName = request.FirstName.Trim();
        var primaryEmail = request.PrimaryEmail.Trim();
        if (string.IsNullOrWhiteSpace(empCode) || string.IsNullOrWhiteSpace(firstName) || string.IsNullOrWhiteSpace(primaryEmail))
        {
            return BadRequest("EmpCode, FirstName and PrimaryEmail are required.");
        }

        entity.EmpCode = empCode;
        entity.FirstName = firstName;
        entity.LastName = string.IsNullOrWhiteSpace(request.LastName) ? null : request.LastName.Trim();
        entity.PrimaryEmail = primaryEmail;
        entity.Gender = string.IsNullOrWhiteSpace(request.Gender) ? entity.Gender : request.Gender.Trim();
        entity.Dob = request.Dob == default ? entity.Dob : request.Dob;
        entity.DesignationId = request.DesignationId;
        entity.DepartmentId = request.DepartmentId;
        entity.LocationId = request.SiteId;
        entity.Password = PasswordSecurity.Hash(password);
        entity.ConfirmPassword = PasswordSecurity.Hash(password);
        entity.AddressLine1 = string.IsNullOrWhiteSpace(request.AddressLine1) ? entity.AddressLine1 : request.AddressLine1.Trim();
        entity.IsActive = request.IsActive ?? entity.IsActive;
        entity.ModifiedOn = DateTime.UtcNow;
        await db.SaveChangesAsync();
        var employeeName = string.Join(" ", new[] { entity.FirstName?.Trim(), entity.LastName?.Trim() }.Where(x => !string.IsNullOrWhiteSpace(x)));
        userEmailService.QueueEmployeeUpdatedEmail(entity.PrimaryEmail, employeeName);
        return Ok(ToEmployeeDto(entity));
    }

    [HttpDelete("employees/{empId:long}")]
    public async Task<IActionResult> DeleteEmployee(long empId)
    {
        var entity = await db.Employees.FirstOrDefaultAsync(x => x.EmpId == empId);
        if (entity is null) return NotFound();
        var linkedUsers = await db.TenantUsers.Where(x => x.EmployeeId == empId).ToListAsync();
        foreach (var user in linkedUsers)
        {
            user.EmployeeId = null;
        }
        db.Employees.Remove(entity);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("assignLicenses")]
    public async Task<ActionResult<List<AssignLicenseDto>>> GetAssignLicenses()
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var assignmentStats = await db.AssignLicenses.AsNoTracking()
            .Where(x =>
                x.IsActive != false &&
                x.Subscription.TenantId == currentTenantUser.TenantId &&
                x.Subscription.CreatedBy == currentTenantUser.UserId)
            .GroupBy(x => x.SubscriptionId)
            .Select(g => new { SubscriptionId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.SubscriptionId, x => x.Count);

        var entities = await db.AssignLicenses.AsNoTracking()
            .Include(x => x.TenantUser)
                .ThenInclude(x => x.Employee)
            .Include(x => x.Subscription)
                .ThenInclude(x => x.Product)
            .Include(x => x.Subscription)
                .ThenInclude(x => x.ProductPlan)
            .Where(x =>
                x.Subscription.TenantId == currentTenantUser.TenantId &&
                x.Subscription.CreatedBy == currentTenantUser.UserId)
            .OrderByDescending(x => x.AssignedOn)
            .ToListAsync();

        var items = entities
            .Select(x =>
            {
                var assigned = assignmentStats.TryGetValue(x.SubscriptionId, out var assignedValue) ? assignedValue : 0;
                var licenseState = x.Subscription is null
                    ? (Total: assigned, Assigned: assigned, Remaining: 0)
                    : CalculateLicenseState(x.Subscription, assigned);
                return ToAssignLicenseDto(x, licenseState.Total, licenseState.Assigned, licenseState.Remaining);
            })
            .ToList();
        return Ok(items);
    }

    [HttpGet("assignLicenses/subscriptions")]
    public async Task<ActionResult<List<SubscriptionResponseDto>>> GetAssignableSubscriptions()
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();
        var now = DateTime.UtcNow;

        var subscriptions = await db.Subscriptions
            .AsNoTracking()
            .Include(s => s.Product)
            .ThenInclude(p => p.ProductCategory)
            .Include(s => s.ProductPlan)
            .Include(s => s.AssignLicenses)
            .Where(s =>
                s.TenantId == currentTenantUser.TenantId &&
                // Only the purchaser/license owner can manage and view the
                // group-plan subscription on assignment and purchase screens.
                // Assigned members must receive the app through their group
                // account, not the owner's subscription details.
                s.CreatedBy == currentTenantUser.UserId &&
                s.IsActive != false &&
                s.IsExpired == false &&
                s.ExpiredOn > now &&
                s.Product != null &&
                s.Product.IsActive != false &&
                (s.Product.IsApp == true || (s.Product.ProductCategory.Type ?? "").ToLower() == "software"))
            .OrderByDescending(s => s.StartOn)
            .ToListAsync();
        var subscriptionDtos = subscriptions
            .Where(IsGroupPlanSubscription)
            .Select(ToAssignableSubscriptionDto)
            .Where(s => s.NoOfLicenses > 0)
            .ToList();

        if (subscriptionDtos.Count == 0)
        {
            var currentUserId = CurrentUserId();
            if (currentUserId.HasValue)
            {
                var paidOrderItems = await db.OrderItems
                    .AsNoTracking()
                    .Where(i =>
                        i.Order != null &&
                        i.Order.UserId == currentUserId.Value &&
                        i.Order.PaymentStatus == PaymentStatus.Paid &&
                        i.Order.Status == OrderStatus.Confirmed)
                    .Join(
                        db.Products.AsNoTracking(),
                        i => i.ProductId,
                        p => p.ProductId,
                        (i, p) => new
                        {
                            Item = i,
                            Product = p,
                            OrderedOn = i.Order!.CreatedAtUtc
                        })
                    .Where(x =>
                        x.Product.IsActive != false &&
                        (x.Product.IsApp == true || (x.Product.ProductCategory.Type ?? "").ToLower() == "software"))
                    .ToListAsync();

                var existingProductIds = await db.Subscriptions
                    .AsNoTracking()
                    .Where(s => s.TenantId == currentTenantUser.TenantId)
                    .Select(s => s.ProductId)
                    .Distinct()
                    .ToListAsync();

                var existingProductIdSet = existingProductIds.ToHashSet();
                var groupedByProduct = paidOrderItems
                    .Where(x => !existingProductIdSet.Contains(x.Product.ProductId))
                    .GroupBy(x => x.Product.ProductId)
                    .ToList();

                var createdAny = false;
                foreach (var group in groupedByProduct)
                {
                    var plans = await db.ProductPlans
                        .AsNoTracking()
                        .Where(p => p.ProductId == group.Key && p.IsActive != false && p.DurationInMonths > 0)
                        .ToListAsync();
                    if (plans.Count == 0) continue;

                    var ordered = group.OrderBy(x => x.OrderedOn).ToList();
                    var startOn = ordered.First().OrderedOn;
                    var cursor = startOn;
                    var totalLicenses = 0;
                    var totalMonths = 0;

                    foreach (var row in ordered)
                    {
                        var matchedPlan = ResolvePaidPlan(plans, row.Item.UnitPrice);
                        if (matchedPlan.Plan is null)
                        {
                            continue;
                        }

                        if (!matchedPlan.IsGroupPlan)
                        {
                            continue;
                        }

                        var quantity = Math.Max(1, row.Item.Quantity);
                        var licensesPerPlan = Math.Max(1, matchedPlan.LicenseCount);
                        totalLicenses += licensesPerPlan * quantity;
                        totalMonths += matchedPlan.DurationInMonths;
                        cursor = cursor.AddMonths(matchedPlan.DurationInMonths);
                    }

                    var durationMonths = Math.Max(1, totalMonths);
                    var expiredOn = startOn.AddMonths(durationMonths);
                    var nowUtc = DateTime.UtcNow;

                    var sub = new Subscription
                    {
                        TenantId = currentTenantUser.TenantId,
                        ProductId = group.Key,
                        ProductPlanId = plans.OrderBy(p => p.DurationInMonths).ThenBy(p => p.ProductPlanId).First().ProductPlanId,
                        PaymentId = 0,
                        RazorPayPaymentId = string.Empty,
                        NoOfLicenses = Math.Max(1, totalLicenses),
                        PlanType = totalLicenses > 1 ? "Group Plan" : "Individual Plan",
                        LicenseBundleName = BuildLicenseBundleName(currentTenantUser.DisplayName, totalLicenses > 1),
                        DurationInMonths = durationMonths,
                        StartOn = startOn,
                        ExpiredOn = expiredOn,
                        IsExpired = expiredOn <= nowUtc,
                        IsActive = expiredOn > nowUtc,
                        CreatedBy = currentTenantUser.UserId
                    };
                    db.Subscriptions.Add(sub);
                    createdAny = true;
                }

                if (createdAny)
                {
                    await db.SaveChangesAsync();

                    subscriptions = await db.Subscriptions
                        .AsNoTracking()
                        .Include(s => s.Product)
                        .ThenInclude(p => p.ProductCategory)
                        .Include(s => s.ProductPlan)
                        .Include(s => s.AssignLicenses)
                        .Where(s =>
                            s.TenantId == currentTenantUser.TenantId &&
                            s.IsActive != false &&
                            s.IsExpired == false &&
                            s.ExpiredOn > now &&
                            s.Product != null &&
                            s.Product.IsActive != false &&
                            (s.Product.IsApp == true || (s.Product.ProductCategory.Type ?? "").ToLower() == "software"))
                        .OrderByDescending(s => s.StartOn)
                        .ToListAsync();
                    subscriptionDtos = subscriptions
                        .Where(IsGroupPlanSubscription)
                        .Select(ToAssignableSubscriptionDto)
                        .Where(s => s.NoOfLicenses > 0)
                        .ToList();
                }
            }
        }

        return Ok(subscriptionDtos);
    }

    [HttpGet("assignLicenses/page-data")]
    public async Task<ActionResult<AssignLicensePageDataDto>> GetAssignLicensePageData()
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();
        var now = DateTime.UtcNow;

        var subscriptions = await db.Subscriptions
            .AsNoTracking()
            .Include(x => x.Product)
                .ThenInclude(x => x.ProductCategory)
            .Include(x => x.ProductPlan)
            .Include(x => x.AssignLicenses)
            .Where(x =>
                x.TenantId == currentTenantUser.TenantId &&
                x.CreatedBy == currentTenantUser.UserId &&
                x.IsActive != false &&
                x.IsExpired == false &&
                x.ExpiredOn > now &&
                x.Product != null &&
                x.Product.IsActive != false &&
                (x.Product.IsApp == true || (x.Product.ProductCategory.Type ?? "").ToLower() == "software"))
            .OrderByDescending(x => x.StartOn)
            .ToListAsync();

        subscriptions = subscriptions.Where(IsGroupPlanSubscription).ToList();
        var subscriptionIds = subscriptions.Select(x => x.SubscriptionId).ToList();

        var assignmentEntities = subscriptionIds.Count == 0
            ? new List<AssignLicense>()
            : await db.AssignLicenses
                .AsNoTracking()
                .Include(x => x.TenantUser)
                    .ThenInclude(x => x.Employee)
                .Include(x => x.Subscription)
                    .ThenInclude(x => x.Product)
                .Include(x => x.Subscription)
                    .ThenInclude(x => x.ProductPlan)
                .Where(x => subscriptionIds.Contains(x.SubscriptionId) && x.IsActive != false)
                .OrderByDescending(x => x.AssignedOn)
                .ToListAsync();

        var assignedBySubscription = assignmentEntities
            .GroupBy(x => x.SubscriptionId)
            .ToDictionary(x => x.Key, x => x.Count());
        var licenseDtos = subscriptions
            .Select(ToAssignableSubscriptionDto)
            .ToList();
        var assignmentDtos = assignmentEntities
            .Select(x =>
            {
                var assigned = assignedBySubscription.GetValueOrDefault(x.SubscriptionId);
                var state = CalculateLicenseState(x.Subscription, assigned);
                return ToAssignLicenseDto(x, state.Total, state.Assigned, state.Remaining);
            })
            .ToList();

        var groups = await db.OrganizationGroups
            .AsNoTracking()
            .Where(x =>
                x.TenantId == currentTenantUser.TenantId &&
                x.IsActive != false &&
                (x.CreatedByUserId == currentTenantUser.UserId ||
                 db.OrganizationGroupMembers.Any(member =>
                    member.OrganizationGroupId == x.OrganizationGroupId &&
                    member.TenantUserId == currentTenantUser.UserId &&
                    member.IsActive != false &&
                    member.IsAdmin)))
            .OrderBy(x => x.Name)
            .ToListAsync();
        var groupIds = groups.Select(x => x.OrganizationGroupId).ToList();
        var membershipRows = groupIds.Count == 0
            ? new List<OrganizationGroupMember>()
            : await db.OrganizationGroupMembers
                .AsNoTracking()
                .Include(x => x.TenantUser)
                    .ThenInclude(x => x.Employee)
                .Where(x => groupIds.Contains(x.OrganizationGroupId) && x.IsActive != false)
                .OrderBy(x => x.TenantUser.DisplayName)
                .ToListAsync();

        var members = membershipRows
            .Where(x => x.TenantUser.Employee is not null && x.TenantUser.Employee.IsActive != false)
            .GroupBy(x => x.TenantUser.Employee!.EmpId)
            .Select(group =>
            {
                var row = group.First();
                var employee = row.TenantUser.Employee!;
                return new EmployeeDto(
                    employee.EmpId,
                    row.TenantUserId,
                    employee.EmpCode,
                    employee.FirstName,
                    employee.LastName,
                    employee.PrimaryEmail,
                    employee.DepartmentId,
                    employee.DesignationId,
                    employee.LocationId,
                    string.Empty,
                    string.Empty,
                    null,
                    employee.IsActive);
            })
            .OrderBy(x => x.FirstName)
            .ToList();

        var groupDtos = groups.Select(group =>
        {
            var rows = membershipRows.Where(x => x.OrganizationGroupId == group.OrganizationGroupId).ToList();
            var activeEmployeeRows = rows.Where(x => x.TenantUser.Employee is not null && x.TenantUser.Employee.IsActive != false).ToList();
            var adminEmployeeIds = activeEmployeeRows.Where(x => x.IsAdmin).Select(x => x.TenantUser.Employee!.EmpId).Distinct().ToList();
            var memberEmployeeIds = activeEmployeeRows.Select(x => x.TenantUser.Employee!.EmpId).Distinct().ToList();
            var memberTenantUserIds = rows.Select(x => x.TenantUserId).Distinct().ToList();
            var memberUsers = activeEmployeeRows
                .Select(x => new GroupMemberUserDto(x.TenantUser.Employee!.EmpId, x.TenantUserId))
                .Distinct()
                .ToList();
            return new GroupDto(
                group.OrganizationGroupId,
                group.Name,
                group.About ?? string.Empty,
                group.Privacy,
                group.Color,
                null,
                group.RequireAdminApproval,
                group.MuteByDefault,
                group.IsActive,
                group.CreatedByUserId,
                adminEmployeeIds,
                memberEmployeeIds,
                memberTenantUserIds,
                new List<long>(),
                memberEmployeeIds.Count,
                0,
                true,
                memberUsers,
                group.CreatedOn,
                group.ParentOrganizationGroupId,
                group.CreatedOn,
                group.MessagePermission,
                null,
                group.OwnerUserId ?? group.CreatedByUserId,
                group.CreatedOn,
                0);
        }).ToList();

        return Ok(new AssignLicensePageDataDto(groupDtos, members, licenseDtos, assignmentDtos, now));
    }

    private static SubscriptionResponseDto ToAssignableSubscriptionDto(Subscription subscription)
    {
        var assigned = subscription.AssignLicenses.Count(x => x.IsActive != false);
        var licenseState = CalculateLicenseState(subscription, assigned);

        return new SubscriptionResponseDto(
            subscription.SubscriptionId,
            subscription.TenantId,
            subscription.ProductId,
            subscription.Product.Title,
            subscription.ProductPlanId,
            subscription.DurationInMonths,
            licenseState.Remaining,
            licenseState.Total,
            subscription.PlanType,
            subscription.LicenseBundleName,
            subscription.StartOn,
            subscription.ExpiredOn,
            subscription.IsExpired,
            subscription.IsActive,
            subscription.PaymentId,
            subscription.RazorPayPaymentId,
            subscription.CreatedBy,
            LogoUrl: subscription.Product.LogoFileName is { Length: > 0 }
                ? $"/api/products/{subscription.ProductId}/logo"
                : null);
    }

    private async Task AddLicenseAssignedNotificationsAsync(int tenantId, IReadOnlyDictionary<long, int> licensesByEmployeeId)
    {
        if (licensesByEmployeeId.Count == 0) return;

        var employeeIds = licensesByEmployeeId.Keys.ToList();
        var employees = await db.Employees
            .AsNoTracking()
            .Where(x => employeeIds.Contains(x.EmpId))
            .Select(x => new
            {
                x.EmpId,
                Email = x.PrimaryEmail.ToLower()
            })
            .ToListAsync();
        var employeeIdsByEmail = employees
            .Where(x => !string.IsNullOrWhiteSpace(x.Email))
            .GroupBy(x => x.Email)
            .ToDictionary(x => x.Key, x => x.Select(e => e.EmpId).ToList());
        var employeeEmails = employeeIdsByEmail.Keys.ToList();

        var users = await db.TenantUsers
            .Where(x =>
                x.TenantId == tenantId &&
                ((x.EmployeeId.HasValue && employeeIds.Contains(x.EmployeeId.Value)) ||
                employeeEmails.Contains(x.UserName.ToLower())))
            .ToListAsync();

        foreach (var user in users)
        {
            var employeeId = user.EmployeeId ?? 0;
            if (employeeId <= 0)
            {
                var email = user.UserName.Trim().ToLowerInvariant();
                employeeId = employeeIdsByEmail.TryGetValue(email, out var matchedEmployeeIds)
                    ? matchedEmployeeIds.FirstOrDefault()
                    : 0;
            }

            if (employeeId <= 0 ||
                !licensesByEmployeeId.TryGetValue(employeeId, out var licenseCount) ||
                licenseCount <= 0)
            {
                continue;
            }

            if (user.EmployeeId != employeeId)
            {
                user.EmployeeId = employeeId;
            }

            db.UserNotifications.Add(new UserNotification
            {
                UserId = user.UserId,
                Title = "License assigned",
                Message = $"{licenseCount} Licenses is Assigned to you",
                Category = "License",
                ActionLabel = "Open apps",
                ActionUrl = "/my-apps",
                IsRead = false,
                CreatedAtUtc = DateTime.UtcNow
            });
        }
    }

    private static AssignLicenseDto ToAssignLicenseDto(
        AssignLicense entity,
        int allowedLicenses,
        int assignedLicenses,
        int remainingLicenses)
    {
        var employee = entity.TenantUser?.Employee;
        var employeeName = employee is null
            ? null
            : string.Join(" ", new[] { employee.FirstName?.Trim(), employee.LastName?.Trim() }
                .Where(x => !string.IsNullOrWhiteSpace(x)));
        var planTotal = entity.Subscription?.ProductPlan?.NoOfLicensesAssigned ?? 0;
        var licenseCount = Math.Max(1, Math.Max(allowedLicenses, planTotal));

        return new AssignLicenseDto(
            entity.AssignLicenseId,
            entity.TenantUserId,
            employee?.EmpId,
            entity.SubscriptionId,
            entity.IsActive,
            entity.AssignedOn,
            entity.GroupId,
            allowedLicenses,
            assignedLicenses,
            remainingLicenses,
            employee?.EmpCode,
            string.IsNullOrWhiteSpace(employeeName) ? entity.TenantUser?.UserName : employeeName,
            employee?.PrimaryEmail ?? entity.TenantUser?.UserName,
            entity.Subscription?.Product?.Title,
            licenseCount > 1 ? "Group Plan" : "Individual Plan",
            entity.Subscription?.LicenseBundleName);
    }

    [HttpGet("assignLicenses/{assignLicenseId:long}")]
    public async Task<ActionResult<AssignLicenseDto>> GetAssignLicenseById(long assignLicenseId)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var entity = await db.AssignLicenses.AsNoTracking()
            .Include(x => x.TenantUser)
                .ThenInclude(x => x.Employee)
            .Include(x => x.Subscription)
                .ThenInclude(x => x.Product)
            .Include(x => x.Subscription)
                .ThenInclude(x => x.ProductPlan)
            .FirstOrDefaultAsync(x =>
                x.AssignLicenseId == assignLicenseId &&
                x.Subscription.TenantId == currentTenantUser.TenantId &&
                x.Subscription.CreatedBy == currentTenantUser.UserId);
        if (entity is null) return NotFound();

        var assigned = await db.AssignLicenses.AsNoTracking()
            .CountAsync(x => x.SubscriptionId == entity.SubscriptionId && x.IsActive != false);
        var licenseState = entity.Subscription is null
            ? (Total: assigned, Assigned: assigned, Remaining: 0)
            : CalculateLicenseState(entity.Subscription, assigned);

        return Ok(ToAssignLicenseDto(entity, licenseState.Total, licenseState.Assigned, licenseState.Remaining));
    }

    [HttpPost("assignLicenses")]
    public async Task<ActionResult<AssignLicenseDto>> CreateAssignLicense(UpsertAssignLicenseRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();
        var now = DateTime.UtcNow;

        var subscription = await ResolveAssignableSubscriptionAsync(request.SubscriptionId, currentTenantUser.TenantId, currentTenantUser.UserId, now);
        if (subscription is null) return BadRequest("Subscription not found.");
        request.SubscriptionId = subscription.SubscriptionId;

        TenantUser? tenantUser;
        if (IsGroupPlanSubscription(subscription))
        {
            if (request.GroupId.GetValueOrDefault() <= 0)
                return BadRequest("Group is required for group-plan assignment.");
            // The add-assignment page identifies a member by employee ID. Resolve
            // that canonical identity here without provisioning a tenant user.
            tenantUser = await ResolveGroupMemberTenantUserAsync(request, currentTenantUser.TenantId)
                ?? await ResolveAssignmentTenantUserAsync(request, currentTenantUser.TenantId, request.IsActive ?? true);
            if (tenantUser is null)
                return BadRequest("An existing tenant user is required for group-plan assignment.");
        }
        else
        {
            tenantUser = await ResolveAssignmentTenantUserAsync(request, currentTenantUser.TenantId, request.IsActive ?? true);
            if (tenantUser is null) return BadRequest("Tenant user not found.");
        }
        var employee = tenantUser.Employee;
        if (request.GroupId.GetValueOrDefault() > 0)
        {
            var isActiveGroupMember = await db.OrganizationGroupMembers.AnyAsync(x =>
                x.OrganizationGroupId == request.GroupId.GetValueOrDefault() &&
                x.TenantUserId == tenantUser.UserId &&
                x.IsActive != false);
            if (!isActiveGroupMember)
            {
                return BadRequest("The selected tenant user is not an active member of the selected group.");
            }
        }
        if (employee is not null)
        {
            await CanonicalizeEmployeeAssignmentsAsync(tenantUser, employee, currentTenantUser.TenantId);
        }

        var alreadyAssignedToEmployee = await db.AssignLicenses
            .AnyAsync(x =>
                x.SubscriptionId == request.SubscriptionId &&
                x.TenantUserId == tenantUser.UserId);
        if (alreadyAssignedToEmployee)
        {
            return BadRequest("This tenant user already has a license for the selected subscription.");
        }

        var assignedBeforeAssign = await db.AssignLicenses
            .CountAsync(x => x.SubscriptionId == request.SubscriptionId && x.IsActive != false);
        var licenseStateBeforeAssign = CalculateLicenseState(subscription, assignedBeforeAssign);
        if (licenseStateBeforeAssign.Remaining <= 0)
        {
            return BadRequest("License limit reached for this subscription.");
        }

        var entity = new AssignLicense
        {
            TenantUserId = tenantUser.UserId,
            SubscriptionId = request.SubscriptionId,
            GroupId = request.GroupId,
            IsActive = request.IsActive ?? true,
            AssignedOn = DateTime.UtcNow
        };
        db.AssignLicenses.Add(entity);
        subscription.NoOfLicenses = Math.Max(0, licenseStateBeforeAssign.Remaining - 1);
        if (employee is not null)
        {
            employee.IsAppUser = true;
        }
        await db.SaveChangesAsync();
        if (employee is not null)
        {
            await AddLicenseAssignedNotificationsAsync(
                currentTenantUser.TenantId,
                new Dictionary<long, int> { [employee.EmpId] = 1 });
        }
        await db.SaveChangesAsync();
        await SyncAssignedLicenseToUserApplicationAsync(entity.TenantUserId, entity.SubscriptionId, entity.IsActive ?? true);
        await db.SaveChangesAsync();
        var updatedAssigned = await db.AssignLicenses.CountAsync(x => x.SubscriptionId == request.SubscriptionId && x.IsActive != false);
        var updatedState = CalculateLicenseState(subscription, updatedAssigned);
        entity.TenantUser = tenantUser;
        entity.Subscription = subscription;
        return Ok(ToAssignLicenseDto(entity, updatedState.Total, updatedState.Assigned, updatedState.Remaining));
    }

    [HttpPut("assignLicenses/{assignLicenseId:long}")]
    public async Task<ActionResult<AssignLicenseDto>> UpdateAssignLicense(long assignLicenseId, UpsertAssignLicenseRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();
        var now = DateTime.UtcNow;

        var entity = await db.AssignLicenses.FirstOrDefaultAsync(x =>
            x.AssignLicenseId == assignLicenseId &&
            x.Subscription.TenantId == currentTenantUser.TenantId &&
            x.Subscription.CreatedBy == currentTenantUser.UserId);
        if (entity is null) return NotFound();
        var previousSubscriptionId = entity.SubscriptionId;

        var tenantUser = await ResolveAssignmentTenantUserAsync(request, currentTenantUser.TenantId, request.IsActive ?? entity.IsActive ?? true);
        if (tenantUser is null) return BadRequest("Tenant user not found.");
        var employee = tenantUser.Employee;
        if (employee is null) return BadRequest("Tenant user is not linked to an employee.");
        var subscription = await ResolveAssignableSubscriptionAsync(request.SubscriptionId, currentTenantUser.TenantId, currentTenantUser.UserId, now);
        if (subscription is null) return BadRequest("Subscription not found.");
        request.SubscriptionId = subscription.SubscriptionId;

        var duplicateForEmployee = await db.AssignLicenses
            .AnyAsync(x =>
                x.AssignLicenseId != assignLicenseId &&
                x.TenantUserId == tenantUser.UserId &&
                x.SubscriptionId == request.SubscriptionId);
        if (duplicateForEmployee)
        {
            return BadRequest("This tenant user already has a license for the selected subscription.");
        }

        var movingToDifferentSubscription = entity.SubscriptionId != request.SubscriptionId;
        var movingToDifferentUser = entity.TenantUserId != tenantUser.UserId;
        var reactivating = entity.IsActive == false && request.IsActive != false;
        Subscription? previousSubscription = null;
        var assignedBeforeMove = movingToDifferentSubscription
            ? await db.AssignLicenses.CountAsync(x => x.SubscriptionId == request.SubscriptionId && x.IsActive != false)
            : 0;
        var moveLicenseState = movingToDifferentSubscription
            ? CalculateLicenseState(subscription, assignedBeforeMove)
            : default;
        if (movingToDifferentSubscription && moveLicenseState.Remaining <= 0)
        {
            return BadRequest("License limit reached for this subscription.");
        }

        entity.TenantUserId = tenantUser.UserId;
        entity.SubscriptionId = request.SubscriptionId;
        entity.GroupId = request.GroupId;
        entity.IsActive = request.IsActive ?? entity.IsActive;
        if (movingToDifferentSubscription || movingToDifferentUser || reactivating)
        {
            entity.AssignedOn = now;
        }
        if (movingToDifferentSubscription)
        {
            previousSubscription = await db.Subscriptions
                .Include(x => x.Product)
                .FirstOrDefaultAsync(x => x.SubscriptionId == previousSubscriptionId);
            if (previousSubscription is not null)
            {
                previousSubscription.NoOfLicenses += 1;
            }
            subscription.NoOfLicenses = Math.Max(0, moveLicenseState.Remaining - 1);
        }
        employee.IsAppUser = entity.IsActive ?? true;
        await db.SaveChangesAsync();
        await SyncAssignedLicenseToUserApplicationAsync(entity.TenantUserId, entity.SubscriptionId, entity.IsActive ?? true);
        await db.SaveChangesAsync();
        var updatedAssigned = await db.AssignLicenses.CountAsync(x => x.SubscriptionId == request.SubscriptionId && x.IsActive != false);
        var updatedState = CalculateLicenseState(subscription, updatedAssigned);
        entity.TenantUser = tenantUser;
        entity.Subscription = subscription;
        return Ok(ToAssignLicenseDto(entity, updatedState.Total, updatedState.Assigned, updatedState.Remaining));
    }

    [HttpDelete("assignLicenses/{assignLicenseId:long}")]
    public async Task<IActionResult> DeleteAssignLicense(long assignLicenseId, [FromQuery] int? groupId = null)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var entity = await db.AssignLicenses
            .Include(x => x.TenantUser)
                .ThenInclude(x => x.Employee)
            .Include(x => x.Subscription)
                .ThenInclude(x => x.Product)
            .FirstOrDefaultAsync(x =>
                x.AssignLicenseId == assignLicenseId &&
                x.Subscription.TenantId == currentTenantUser.TenantId &&
                x.Subscription.CreatedBy == currentTenantUser.UserId);
        if (entity is null) return NotFound();
        if (entity.Subscription is not null)
        {
            entity.Subscription.NoOfLicenses += 1;
        }
        if (entity.TenantUser is not null && entity.Subscription is not null)
        {
            var hasOtherAssignments = await db.AssignLicenses.AsNoTracking()
                .AnyAsync(x => x.AssignLicenseId != entity.AssignLicenseId && x.TenantUserId == entity.TenantUserId && x.IsActive != false);
            if (!hasOtherAssignments)
            {
                var userApp = await db.UserApplications.FirstOrDefaultAsync(x =>
                    x.TenantId == entity.Subscription.TenantId &&
                    x.UserId == entity.TenantUserId &&
                    x.ProductId == entity.Subscription.ProductId &&
                    x.SubscriptionId == entity.SubscriptionId);
                if (userApp is not null)
                {
                    userApp.IsActive = false;
                }
            }
        }
        db.AssignLicenses.Remove(entity);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("assignLicenses/group")]
    public async Task<ActionResult<GroupLicenseAssignResultDto>> AssignLicenseToGroup(GroupLicenseAssignRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var group = await db.OrganizationGroups.AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.OrganizationGroupId == request.GroupId &&
                x.TenantId == currentTenantUser.TenantId &&
                x.IsActive != false);
        if (group is null)
        {
            return BadRequest("Learning group not found.");
        }

        var now = DateTime.UtcNow;
        var subscription = await ResolveAssignableSubscriptionAsync(request.SubscriptionId, currentTenantUser.TenantId, currentTenantUser.UserId, now);
        if (subscription is null)
        {
            return BadRequest("Subscription not found.");
        }

        var employeeIdsQuery = db.OrganizationGroupMembers.AsNoTracking()
            .Where(member => member.OrganizationGroupId == request.GroupId && member.IsActive != false)
            .Join(db.TenantUsers, member => member.TenantUserId, user => user.UserId, (member, user) => user.EmployeeId)
            .Where(x => x.HasValue)
            .Select(x => x!.Value);

        var employeesQuery = db.Employees.Where(x => employeeIdsQuery.Contains(x.EmpId));
        if (!request.IncludeInactiveEmployees)
        {
            employeesQuery = employeesQuery.Where(x => x.IsActive != false);
        }

        var employees = await employeesQuery
            .OrderBy(x => x.EmpId)
            .ToListAsync();
        if (employees.Count == 0)
        {
            return Ok(new GroupLicenseAssignResultDto(group.OrganizationGroupId, group.Name, subscription.SubscriptionId, 0, 0, 0, Math.Max(0, subscription.NoOfLicenses)));
        }

        var employeeIds = employees.Select(x => x.EmpId).ToList();
        var tenantUsersByEmployeeId = await db.TenantUsers
            .Where(x =>
                x.TenantId == currentTenantUser.TenantId &&
                x.EmployeeId.HasValue &&
                employeeIds.Contains(x.EmployeeId.Value))
            .GroupBy(x => x.EmployeeId!.Value)
            .ToDictionaryAsync(x => x.Key, x => x.OrderBy(item => item.UserId).First());

        foreach (var employee in employees)
        {
            if (tenantUsersByEmployeeId.TryGetValue(employee.EmpId, out var tenantUser))
            {
                await CanonicalizeEmployeeAssignmentsAsync(tenantUser, employee, currentTenantUser.TenantId);
            }
        }
        await db.SaveChangesAsync();

        var existingAssignments = await db.AssignLicenses
            .AsNoTracking()
            .Where(x => x.SubscriptionId == subscription.SubscriptionId)
            .Select(x => x.TenantUserId)
            .ToListAsync();
        var existingSet = existingAssignments.ToHashSet();

        var assigned = 0;
        var skipped = 0;
        var newlyAssignedEmployeeIds = new List<long>();
        foreach (var employee in employees)
        {
            if (Math.Max(0, subscription.NoOfLicenses) <= 0)
            {
                skipped++;
                continue;
            }

            if (!tenantUsersByEmployeeId.TryGetValue(employee.EmpId, out var tenantUser))
            {
                skipped++;
                continue;
            }

            if (existingSet.Contains(tenantUser.UserId))
            {
                skipped++;
                continue;
            }

            var entity = new AssignLicense
            {
                TenantUserId = tenantUser.UserId,
                SubscriptionId = subscription.SubscriptionId,
                GroupId = group.OrganizationGroupId,
                IsActive = request.IsActive ?? true,
                AssignedOn = DateTime.UtcNow
            };
            db.AssignLicenses.Add(entity);
            subscription.NoOfLicenses = Math.Max(0, subscription.NoOfLicenses - 1);
            employee.IsAppUser = true;
            assigned++;
            newlyAssignedEmployeeIds.Add(employee.EmpId);
        }

        await db.SaveChangesAsync();
        if (newlyAssignedEmployeeIds.Count > 0)
        {
            var notificationCounts = newlyAssignedEmployeeIds
                .GroupBy(x => x)
                .ToDictionary(x => x.Key, x => x.Count());
            await AddLicenseAssignedNotificationsAsync(currentTenantUser.TenantId, notificationCounts);
            await db.SaveChangesAsync();
        }

        var assignedRecords = await db.AssignLicenses.AsNoTracking()
            .Where(x => x.SubscriptionId == subscription.SubscriptionId)
            .ToListAsync();
        var groupTenantUserIds = tenantUsersByEmployeeId.Values.Select(x => x.UserId).ToHashSet();
        foreach (var row in assignedRecords.Where(x => groupTenantUserIds.Contains(x.TenantUserId)))
        {
            await SyncAssignedLicenseToUserApplicationAsync(row.TenantUserId, row.SubscriptionId, row.IsActive ?? true);
        }
        await db.SaveChangesAsync();

        return Ok(new GroupLicenseAssignResultDto(
            group.OrganizationGroupId,
            group.Name,
            subscription.SubscriptionId,
            employees.Count,
            assigned,
            skipped,
            Math.Max(0, subscription.NoOfLicenses)));
    }

    [AllowAnonymous]
    [HttpPost("business-access-request")]
    public async Task<IActionResult> CreateBusinessAccessRequest(BusinessAccessRequest request)
    {
        var company = request.CompanyName?.Trim() ?? string.Empty;
        var contact = request.ContactName?.Trim() ?? string.Empty;
        var email = request.WorkEmail?.Trim().ToLowerInvariant() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(company) || string.IsNullOrWhiteSpace(contact) || string.IsNullOrWhiteSpace(email))
        {
            return BadRequest("Company name, contact name, and work email are required.");
        }

        var message = $"Company: {company}\nContact: {contact}\nWork Email: {email}\nPhone: {request.Phone?.Trim()}\nTeam Size: {request.TeamSize?.Trim()}\nDetails: {request.Message?.Trim()}";
        var submission = new CareerSubmission
        {
            FullName = contact,
            Email = email,
            Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
            Position = "Business Portal Access Request",
            ExperienceYears = 0,
            Message = message,
            CreatedAtUtc = DateTime.UtcNow,
            IsRead = false
        };
        db.CareerSubmissions.Add(submission);
        await db.SaveChangesAsync();

        return Ok(new { message = "Business access request submitted successfully. Admin team will contact you." });
    }
}
