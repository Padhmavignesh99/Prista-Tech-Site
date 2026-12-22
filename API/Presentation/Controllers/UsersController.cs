using API.DTOs;
using API.Data;
using API.Mappers;
using API.Models;
using API.Security;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Security.Claims;
using System.Security.Cryptography;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController(AppDbContext dbContext, IUserEmailService userEmailService) : ControllerBase
{
    private const string ManualBlockReason = "Account blocked by PristaTech admin.";

    private long? CurrentUserId()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(id, out var parsed) ? parsed : null;
    }

    private async Task<bool> IsCurrentUserAdminAsync()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return false;
        var currentUser = await dbContext.TenantUsers.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId.Value);
        return User.IsInRole("Admin") && currentUser?.IsAdmin == true;
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();

        var user = await dbContext.TenantUsers.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();
        return Ok(user.ToDto(ResolveRoles(user)));
    }

    [Authorize]
    [HttpPut("me")]
    public async Task<IActionResult> UpdateMe(UserProfileUpdateRequest request)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();

        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();
        if (!TryDecodeBase64(request.ProfileImageDataUrl, out var profilePhotoBytes))
        {
            return BadRequest("Invalid profile image format.");
        }

        user.DisplayName = request.FullName.Trim();
        user.FirstName = request.FullName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault() ?? user.FirstName;
        user.Photo = profilePhotoBytes;
        await dbContext.SaveChangesAsync();
        return Ok(new { message = "Profile updated." });
    }

    [Authorize]
    [HttpDelete("me")]
    public async Task<IActionResult> DeleteMe(DeleteAccountRequest request)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();

        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();
        var action = request.Action.Trim().ToLowerInvariant();
        var requiredConfirmation = action == "deactivate" ? "DEACTIVATE" : "DELETE";
        if (!string.Equals(request.Confirmation?.Trim(), requiredConfirmation, StringComparison.Ordinal))
        {
            return BadRequest($"Type {requiredConfirmation} to confirm.");
        }

        if (string.IsNullOrWhiteSpace(request.Reason))
        {
            return BadRequest("Please choose a reason before deleting your account.");
        }

        if (!string.IsNullOrWhiteSpace(user.Password))
        {
            if (string.IsNullOrWhiteSpace(request.CurrentPassword) ||
                !PasswordSecurity.Verify(user.Password, request.CurrentPassword))
            {
                return Unauthorized("Current password is incorrect.");
            }
        }

        var now = DateTime.UtcNow;
        user.IsActive = false;
        if (action == "deactivate")
        {
            var reason = request.Reason.Trim();
            user.DeactivationReason = reason;
            user.DeactivatedAtUtc = now;
            user.DeleteReason = null;
            user.DeleteConfirm = false;
            user.DeleteRequestedAtUtc = null;
            user.DeleteScheduledAtUtc = null;
            user.DeletedAtUtc = null;

            await RevokeUserSessionsAsync(user.UserId, "AccountDeactivated");
            AddSecurityAudit("AccountDeactivated", user, "Success");
            await dbContext.SaveChangesAsync();
            userEmailService.QueueAccountDeactivatedEmail(user.UserName, user.DisplayName, reason);
            return Ok(new { message = "Account deactivated. Log in again to reactivate your account." });
        }

        var deleteReason = request.Reason.Trim();
        await CleanupDeletedAccountDataAsync(user, now, deleteReason);
        user.DeleteReason = deleteReason;
        user.DeleteConfirm = true;
        user.DeleteRequestedAtUtc = now;
        user.DeleteScheduledAtUtc = null;
        user.DeletedAtUtc = now;
        user.DeactivatedAtUtc = null;
        user.DeactivationReason = null;

        await RevokeUserSessionsAsync(user.UserId, "AccountDeleted");
        AddSecurityAudit("AccountDeleted", user, "Success");
        await dbContext.SaveChangesAsync();
        userEmailService.QueueAccountDeletionScheduledEmail(user.UserName, user.DisplayName, deleteReason, null);
        return Ok(new
        {
            message = "Account deleted. Your account record is retained so you can restore the same user ID by registering again with this email.",
            deleteRequestedAtUtc = user.DeleteRequestedAtUtc,
            deletedAtUtc = user.DeletedAtUtc
        });
    }

    private async Task CleanupDeletedAccountDataAsync(TenantUser user, DateTime now, string reason)
    {
        var ownedGroups = await dbContext.OrganizationGroups
            .Where(x => x.CreatedByUserId == user.UserId)
            .ToListAsync();
        var ownedGroupIds = ownedGroups.Select(x => x.OrganizationGroupId).ToList();

        if (ownedGroupIds.Count > 0)
        {
            var ownedGroupMembers = await dbContext.OrganizationGroupMembers
                .Where(x => ownedGroupIds.Contains(x.OrganizationGroupId))
                .ToListAsync();
            dbContext.OrganizationGroupMembers.RemoveRange(ownedGroupMembers);
            dbContext.OrganizationGroups.RemoveRange(ownedGroups);
        }

        var addedGroupMembers = await dbContext.OrganizationGroupMembers
            .Where(x => x.AddedByUserId == user.UserId)
            .ToListAsync();
        dbContext.OrganizationGroupMembers.RemoveRange(addedGroupMembers);

        if (user.EmployeeId.HasValue)
        {
            var memberships = await dbContext.OrganizationGroupMembers
                .Where(x => x.TenantUserId == user.UserId)
                .ToListAsync();
            dbContext.OrganizationGroupMembers.RemoveRange(memberships);
        }

        var ownedSubscriptions = await dbContext.Subscriptions
            .Where(x => x.CreatedBy == user.UserId)
            .ToListAsync();
        var ownedSubscriptionIds = ownedSubscriptions.Select(x => x.SubscriptionId).ToList();
        var licenseAssignments = await dbContext.AssignLicenses
            .Where(x => x.TenantUserId == user.UserId || ownedSubscriptionIds.Contains(x.SubscriptionId))
            .ToListAsync();
        dbContext.AssignLicenses.RemoveRange(licenseAssignments);
        foreach (var subscription in ownedSubscriptions)
        {
            subscription.IsActive = false;
            subscription.IsExpired = true;
        }

        var apps = await dbContext.UserApplications
            .Where(x => x.UserId == user.UserId)
            .ToListAsync();
        dbContext.UserApplications.RemoveRange(apps);

        var addresses = await dbContext.UserAddresses.Where(x => x.UserId == user.UserId).ToListAsync();
        dbContext.UserAddresses.RemoveRange(addresses);
        var notifications = await dbContext.UserNotifications.Where(x => x.UserId == user.UserId).ToListAsync();
        dbContext.UserNotifications.RemoveRange(notifications);

        user.IsBlocked = true;
        user.BlockedAtUtc = now;
        user.BlockReason = reason;
        user.Password = null;
        user.TwoFactorEnabled = false;
        user.TwoFactorMethod = null;
        user.TwoFactorSecret = null;
    }

    [Authorize]
    [HttpGet("me/security")]
    public async Task<IActionResult> GetSecurityStatus()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var user = await dbContext.TenantUsers.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();

        return Ok(new
        {
            twoFactorEnabled = user.TwoFactorEnabled,
            twoFactorMethod = user.TwoFactorMethod,
            email = user.UserName,
            maskedEmail = MaskEmail(user.UserName)
        });
    }

    [Authorize]
    [Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("authentication")]
    [HttpPost("me/security/email/start")]
    public async Task<IActionResult> StartEmailTwoFactor()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();

        if (!long.TryParse(User.FindFirstValue("sessionId"), out var session)) return Unauthorized();
        if (user.TwoFactorEnabled && user.TwoFactorMethod != "email")
            return BadRequest("Verify your current authenticator before changing methods.");
        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");
        var challengeToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(24))
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');

        dbContext.UserTwoFactorCodes.Add(new UserTwoFactorCode
        {
            UserId = user.UserId,
            ChallengeToken = FactorChanges.EmailDigest(session, user.TwoFactorEnabled, challengeToken),
            Method = "email",
            Code = SecondFactor.Verifier(challengeToken, code),
            ExpiresAtUtc = DateTime.UtcNow.AddMinutes(10),
            IsUsed = false,
            CreatedAtUtc = DateTime.UtcNow
        });
        await dbContext.SaveChangesAsync();

        // Send to primary account email (gmail for most users).
        var emailService = HttpContext.RequestServices.GetRequiredService<IUserEmailService>();
        emailService.QueueTwoFactorCodeEmail(user.UserName, code, user.DisplayName);

        return Ok(new { challengeToken, maskedEmail = MaskEmail(user.UserName) });
    }

    [Authorize]
    [Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("authentication")]
    [HttpPost("me/security/authenticator/setup")]
    public async Task<IActionResult> SetupAuthenticator(TwoFactorSetupRequest request)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();

        var method = request.Method.Trim().ToLowerInvariant();
        if (method is not ("google_authenticator" or "third_party_app"))
        {
            return BadRequest("Invalid method.");
        }

        if (!long.TryParse(User.FindFirstValue("sessionId"), out var session)) return Unauthorized();
        if (user.TwoFactorEnabled) return BadRequest("Verify and remove the active factor first.");
        var secret = TotpUtility.GenerateBase32Secret();
        await SecondFactor.IssueEnrollment(dbContext, user.UserId, session, secret);
        var issuer = "PristaTech";
        var otpAuthUri = TotpUtility.BuildOtpAuthUri(issuer, user.UserName, secret);
        var qrCodeDataUrl = TotpUtility.BuildQrCodeDataUrl(otpAuthUri);
        return Ok(new { method, secret, otpAuthUri, qrCodeDataUrl, issuer, account = user.UserName });
    }

    [Authorize]
    [Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("authentication")]
    [HttpPost("me/security/enable")]
    public async Task<IActionResult> EnableTwoFactor(TwoFactorVerifySetupRequest request)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();

        var method = request.Method.Trim().ToLowerInvariant();
        if (user.TwoFactorEnabled) return BadRequest("Verify and remove the active factor first.");
        if (!long.TryParse(User.FindFirstValue("sessionId"), out var session)) return Unauthorized();
        if (method == "email")
        {
            var challengeToken = request.ChallengeToken?.Trim() ?? string.Empty;
            var digest = FactorChanges.EmailDigest(session, false, challengeToken);
            var challenge = await dbContext.UserTwoFactorCodes
                .FirstOrDefaultAsync(x => x.ChallengeToken == digest && x.UserId == user.UserId && x.Method == "email" && !x.IsUsed);
            if (challenge is null || challenge.ExpiresAtUtc <= DateTime.UtcNow)
            {
                return Unauthorized("Email verification session expired.");
            }
            if (!SecondFactor.Matches(challenge, challengeToken, request.Code.Trim()))
            {
                SecondFactor.Fail(challenge);
                await dbContext.SaveChangesAsync();
                return Unauthorized("Invalid verification code.");
            }
            challenge.IsUsed = true;
            user.TwoFactorEnabled = true;
            user.TwoFactorMethod = "email";
            user.TwoFactorSecret = null;
            user.IsEmailVerified = true;
            user.EmployeeId ??= await dbContext.Employees.AsNoTracking().Where(e => e.PrimaryEmail.ToLower() == user.UserName)
                .Select(e => (long?)e.EmpId).FirstOrDefaultAsync();
            await FactorChanges.SaveAsync(dbContext, HttpContext, user, session);
            return Ok(new { message = "Two-step authentication enabled via email." });
        }

        if (method is "google_authenticator" or "third_party_app")
        {
            var secret = (request.ChallengeToken ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(secret))
            {
                return BadRequest("Authenticator secret is required.");
            }
            if (!await SecondFactor.ConfirmEnrollment(dbContext, user.UserId, session, secret, request.Code))
            {
                return Unauthorized("Invalid authenticator code.");
            }

            user.TwoFactorEnabled = true;
            user.TwoFactorMethod = method;
            user.TwoFactorSecret = HttpContext.RequestServices.GetRequiredService<SecondFactor>().Protect(user.UserId, secret);
            await FactorChanges.SaveAsync(dbContext, HttpContext, user, session);
            return Ok(new { message = "Two-step authentication enabled." });
        }

        return BadRequest("Unsupported method.");
    }

    [Authorize]
    [Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("authentication")]
    [HttpPost("me/security/disable")]
    public async Task<IActionResult> DisableTwoFactor(DisableTwoFactorRequest request)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue || !long.TryParse(User.FindFirstValue("sessionId"), out var session)) return Unauthorized();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();
        if (!user.TwoFactorEnabled) return BadRequest("Two-step authentication is already disabled.");

        var verified = false;
        if (user.TwoFactorMethod == "email" && !string.IsNullOrWhiteSpace(request.ChallengeToken))
        {
            var digest = FactorChanges.EmailDigest(session, true, request.ChallengeToken);
            var proof = await dbContext.UserTwoFactorCodes.SingleOrDefaultAsync(x => x.UserId == user.UserId &&
                x.Method == "email" && x.ChallengeToken == digest && !x.IsUsed);
            if (proof is not null && proof.ExpiresAtUtc > DateTime.UtcNow)
            {
                verified = SecondFactor.Matches(proof, request.ChallengeToken, request.Code);
                if (!verified) SecondFactor.Fail(proof);
            }
        }
        else if (user.TwoFactorMethod is "google_authenticator" or "third_party_app")
        {
            verified = await HttpContext.RequestServices.GetRequiredService<SecondFactor>().VerifyAuthenticatorAsync(dbContext, user, request.Code);
        }
        if (!verified)
        {
            var now = DateTime.UtcNow;
            dbContext.SecurityAuditLogs.Add(new SecurityAuditLog
            {
                UserId = user.UserId, TenantId = user.TenantId, EventType = "SecondFactorRemovalRejected",
                Severity = "Warning", ActionResult = "Failed", FailureReasonCode = "InvalidCode",
                OccurredAtUtc = now, RetentionUntilUtc = now.AddDays(180)
            });
            await dbContext.SaveChangesAsync();
            return BadRequest("Invalid or expired verification code.");
        }

        user.TwoFactorEnabled = false;
        user.TwoFactorMethod = null;
        user.TwoFactorSecret = null;
        await FactorChanges.SaveAsync(dbContext, HttpContext, user, user.IsAdmin ? 0 : session);
        return Ok(new { message = "Two-step authentication disabled." });
    }

    [Authorize(Roles = "Admin")]
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var users = await dbContext.TenantUsers.AsNoTracking().OrderByDescending(u => u.CreatedOn).ToListAsync();
        return Ok(users.Select(u => u.ToDto(ResolveRoles(u))).ToList());
    }

    [Authorize(Roles = "Admin")]
    [HttpGet("{id:long}")]
    public async Task<IActionResult> GetById(long id)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var user = await dbContext.TenantUsers.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound();
        return Ok(user.ToDto(ResolveRoles(user)));
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> Create(UserCreateRequest request)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var normalizedAlternateEmail = string.IsNullOrWhiteSpace(request.AlternateEmailId)
            ? null
            : request.AlternateEmailId.Trim().ToLowerInvariant();
        if (await dbContext.TenantUsers.AnyAsync(u => u.UserName == normalizedEmail)) return BadRequest("Email already exists.");
        var employeeId = await dbContext.Employees.AsNoTracking()
            .Where(x => x.PrimaryEmail.ToLower() == normalizedEmail)
            .Select(x => (long?)x.EmpId)
            .FirstOrDefaultAsync();

        var isAdmin = request.Role.Equals("Admin", StringComparison.OrdinalIgnoreCase);
        if (isAdmin && request.IsBlocked)
        {
            return BadRequest("Admin accounts cannot be blocked from this screen.");
        }

        var user = new TenantUser
        {
            TenantId = 1,
            FirstName = request.FullName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault() ?? request.FullName.Trim(),
            LastName = null,
            DisplayName = request.FullName.Trim(),
            UserName = normalizedEmail,
            AlternateEmailId = normalizedAlternateEmail,
            EmployeeId = employeeId,
            Password = PasswordSecurity.Hash(request.Password),
            IsActive = true,
            IsBlocked = request.IsBlocked,
            BlockedAtUtc = request.IsBlocked ? DateTime.UtcNow : null,
            BlockReason = request.IsBlocked ? ResolveBlockReason(request.BlockReason) : null,
            IsEmailVerified = true,
            IsAdmin = isAdmin,
            CreatedOn = DateTime.UtcNow
        };

        dbContext.TenantUsers.Add(user);
        await dbContext.SaveChangesAsync();
        if (user.IsBlocked)
        {
            userEmailService.QueueAccountBlockedEmail(user.UserName, user.DisplayName, user.BlockReason);
        }
        return CreatedAtAction(nameof(GetById), new { id = user.UserId }, new { id = user.UserId, email = user.UserName, role = ResolveRoles(user)[0] });
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:long}")]
    public async Task<IActionResult> Update(long id, UserUpdateRequest request)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();

        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound();

        user.DisplayName = request.FullName.Trim();
        user.AlternateEmailId = string.IsNullOrWhiteSpace(request.AlternateEmailId)
            ? null
            : request.AlternateEmailId.Trim().ToLowerInvariant();
        var newAdmin = request.Role.Equals("Admin", StringComparison.OrdinalIgnoreCase);
        var roleChanged = user.IsAdmin != newAdmin;
        user.IsActive = request.IsActive;
        user.IsAdmin = newAdmin;
        if (user.IsAdmin && request.IsBlocked)
        {
            return BadRequest("Admin accounts cannot be blocked from this screen.");
        }

        if (roleChanged || !request.IsActive)
        {
            var reason = roleChanged ? "RoleChanged" : "AccountDisabled";
            await RevokeUserSessionsAsync(user.UserId, reason);
            AddSecurityAudit(reason, user, "Success");
        }
        var wasBlocked = user.IsBlocked;
        user.IsBlocked = request.IsBlocked;
        user.BlockedAtUtc = request.IsBlocked ? (user.BlockedAtUtc ?? DateTime.UtcNow) : null;
        user.BlockReason = request.IsBlocked ? ResolveBlockReason(request.BlockReason, user.BlockReason) : null;
        if (!request.IsBlocked && wasBlocked)
        {
            user.LastLoginAtUtc ??= DateTime.UtcNow;
        }
        await dbContext.SaveChangesAsync();
        if (request.IsBlocked && !wasBlocked)
        {
            await RevokeUserSessionsAsync(user.UserId, "AccountBlocked");
            AddSecurityAudit("AccountBlocked", user, "Success");
            await dbContext.SaveChangesAsync();
            userEmailService.QueueAccountBlockedEmail(user.UserName, user.DisplayName, user.BlockReason);
        }
        else if (!request.IsBlocked && wasBlocked)
        {
            userEmailService.QueueAccountUnblockedEmail(user.UserName, user.DisplayName);
        }
        return Ok(new { message = "User updated." });
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound();
        user.IsActive = false;
        await RevokeUserSessionsAsync(user.UserId, "AccountDeactivated");
        AddSecurityAudit("AccountDeactivated", user, "Success");
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:long}/block")]
    public async Task<IActionResult> Block(long id, UserBlockRequest request)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();

        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound();
        if (user.IsAdmin)
        {
            return BadRequest("Admin accounts cannot be blocked from this screen.");
        }

        var reason = string.IsNullOrWhiteSpace(request.Reason)
            ? ManualBlockReason
            : request.Reason.Trim();

        user.IsBlocked = true;
        user.BlockedAtUtc = DateTime.UtcNow;
        user.BlockReason = reason;
        await RevokeUserSessionsAsync(user.UserId, "AccountBlocked");
        AddSecurityAudit("AccountBlocked", user, "Success");
        await dbContext.SaveChangesAsync();

        userEmailService.QueueAccountBlockedEmail(user.UserName, user.DisplayName, reason);
        return Ok(new { message = "User blocked." });
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:long}/unblock")]
    public async Task<IActionResult> Unblock(long id)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();

        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound();

        user.IsBlocked = false;
        user.IsActive = true;
        user.BlockReason = null;
        user.BlockedAtUtc = null;
        user.LastLoginAtUtc ??= DateTime.UtcNow;
        await dbContext.SaveChangesAsync();

        userEmailService.QueueAccountUnblockedEmail(user.UserName, user.DisplayName);
        return Ok(new { message = "User unblocked." });
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:long}/reset-password")]
    public async Task<IActionResult> ResetPassword(long id, UserPasswordResetRequest request)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound("User not found.");
        user.Password = PasswordSecurity.Hash(request.NewPassword);
        user.IsActive = true;
        await RevokeUserSessionsAsync(user.UserId, "PasswordChanged");
        AddSecurityAudit("PasswordResetByAdmin", user, "Success");
        await dbContext.SaveChangesAsync();
        return Ok(new { message = "Password reset successful." });
    }

    private async Task RevokeUserSessionsAsync(long userId, string reason)
    {
        var now = DateTime.UtcNow;
        await dbContext.UserTwoFactorCodes.Where(x => x.UserId == userId && !x.IsUsed)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.IsUsed, true));
        await dbContext.PasswordResets.Where(x => x.UserId == userId && !x.IsUsed)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.IsUsed, true));
        await dbContext.LoginActivities.Where(x => x.UserId == userId && !x.IsRevoked)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.IsRevoked, true).SetProperty(x => x.RevokedAtUtc, now));
        await dbContext.UserRefreshTokens.Where(x => x.UserId == userId && x.RevokedAtUtc == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.RevokedAtUtc, now).SetProperty(x => x.RevokedReason, reason));
    }

    private void AddSecurityAudit(string eventType, TenantUser user, string result)
    {
        dbContext.SecurityAuditLogs.Add(new SecurityAuditLog
        {
            UserId = user.UserId,
            TenantId = user.TenantId,
            EventType = eventType,
            Severity = "Warning",
            ActionResult = result,
            ResourceType = "User",
            ResourceId = user.UserId.ToString(),
            RequestId = HttpContext.TraceIdentifier,
            OccurredAtUtc = DateTime.UtcNow,
            RetentionUntilUtc = DateTime.UtcNow.AddDays(180)
        });
    }

    [Authorize]
    [HttpGet("addresses")]
    public async Task<IActionResult> GetMyAddresses()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var addresses = await dbContext.UserAddresses.AsNoTracking().Include(a => a.Country).Include(a => a.State)
            .Where(a => a.UserId == userId.Value).OrderByDescending(a => a.IsDefault).ThenByDescending(a => a.UpdatedAtUtc).ToListAsync();
        return Ok(addresses.Select(a => a.ToDto()));
    }

    [Authorize(Roles = "Admin")]
    [HttpGet("{id:long}/addresses")]
    public async Task<IActionResult> GetUserAddresses(long id)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        if (!await dbContext.TenantUsers.AsNoTracking().AnyAsync(u => u.UserId == id)) return NotFound("User not found.");
        var addresses = await dbContext.UserAddresses.AsNoTracking().Include(a => a.Country).Include(a => a.State)
            .Where(a => a.UserId == id).OrderByDescending(a => a.IsDefault).ThenByDescending(a => a.UpdatedAtUtc).ToListAsync();
        return Ok(addresses.Select(a => a.ToDto()));
    }

    [Authorize]
    [HttpPost("addresses")]
    public Task<IActionResult> CreateAddress(UserAddressRequest request) => CreateAddressInternal(CurrentUserId(), request, false);

    [Authorize]
    [HttpPost("{id:long}/addresses")]
    public Task<IActionResult> CreateUserAddress(long id, UserAddressRequest request) => CreateAddressInternal(id, request, true);

    private async Task<IActionResult> CreateAddressInternal(long? userId, UserAddressRequest request, bool adminRoute)
    {
        if (!userId.HasValue) return Unauthorized();
        if (adminRoute && !await IsCurrentUserAdminAsync()) return Forbid();
        if (!await dbContext.TenantUsers.AsNoTracking().AnyAsync(u => u.UserId == userId.Value)) return NotFound("User not found.");

        const int maxAddressesPerUser = 3;
        if (await dbContext.UserAddresses.CountAsync(a => a.UserId == userId.Value) >= maxAddressesPerUser) return BadRequest("3 address want to add delete the one address");

        var state = await dbContext.AddressStates.AsNoTracking().Include(s => s.Country)
            .FirstOrDefaultAsync(s => s.Id == request.StateId && s.CountryId == request.CountryId && s.IsActive && s.Country != null && s.Country.IsActive);
        if (state is null) return BadRequest("Selected state is invalid for selected country.");

        if (request.IsDefault)
        {
            var existingDefaults = await dbContext.UserAddresses.Where(a => a.UserId == userId.Value && a.IsDefault).ToListAsync();
            foreach (var item in existingDefaults) { item.IsDefault = false; item.UpdatedAtUtc = DateTime.UtcNow; }
        }

        var address = new UserAddress
        {
            UserId = userId.Value,
            AddressLine = request.AddressLine.Trim(),
            Area = request.Area.Trim(),
            Landmark = request.Landmark.Trim(),
            CountryId = request.CountryId,
            CountryName = state.Country!.Name,
            StateId = request.StateId,
            StateName = state.Name,
            Pincode = request.Pincode.Trim(),
            IsDefault = request.IsDefault
        };

        dbContext.UserAddresses.Add(address);
        await dbContext.SaveChangesAsync();
        var saved = await dbContext.UserAddresses.AsNoTracking().Include(a => a.Country).Include(a => a.State).FirstAsync(a => a.Id == address.Id);
        return Ok(saved.ToDto());
    }

    [Authorize]
    [HttpPut("addresses/{id:int}")]
    public async Task<IActionResult> UpdateAddress(int id, UserAddressRequest request)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        return await UpdateAddressInternal(userId.Value, id, request, false);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:long}/addresses/{addressId:int}")]
    public async Task<IActionResult> UpdateUserAddress(long id, int addressId, UserAddressRequest request)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        return await UpdateAddressInternal(id, addressId, request, true);
    }

    private async Task<IActionResult> UpdateAddressInternal(long userId, int addressId, UserAddressRequest request, bool _)
    {
        if (!await dbContext.TenantUsers.AsNoTracking().AnyAsync(u => u.UserId == userId)) return NotFound("User not found.");
        var address = await dbContext.UserAddresses.FirstOrDefaultAsync(a => a.Id == addressId && a.UserId == userId);
        if (address is null) return NotFound();

        var state = await dbContext.AddressStates.AsNoTracking().Include(s => s.Country)
            .FirstOrDefaultAsync(s => s.Id == request.StateId && s.CountryId == request.CountryId && s.IsActive && s.Country != null && s.Country.IsActive);
        if (state is null) return BadRequest("Selected state is invalid for selected country.");

        if (request.IsDefault)
        {
            var existingDefaults = await dbContext.UserAddresses.Where(a => a.UserId == userId && a.IsDefault && a.Id != addressId).ToListAsync();
            foreach (var item in existingDefaults) { item.IsDefault = false; item.UpdatedAtUtc = DateTime.UtcNow; }
        }

        address.AddressLine = request.AddressLine.Trim();
        address.Area = request.Area.Trim();
        address.Landmark = request.Landmark.Trim();
        address.CountryId = request.CountryId;
        address.CountryName = state.Country!.Name;
        address.StateId = request.StateId;
        address.StateName = state.Name;
        address.Pincode = request.Pincode.Trim();
        address.IsDefault = request.IsDefault;
        address.UpdatedAtUtc = DateTime.UtcNow;

        await dbContext.SaveChangesAsync();
        var saved = await dbContext.UserAddresses.AsNoTracking().Include(a => a.Country).Include(a => a.State).FirstAsync(a => a.Id == address.Id);
        return Ok(saved.ToDto());
    }

    [Authorize]
    [HttpDelete("addresses/{id:int}")]
    public async Task<IActionResult> DeleteAddress(int id)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var address = await dbContext.UserAddresses.FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId.Value);
        if (address is null) return NotFound();
        dbContext.UserAddresses.Remove(address);
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:long}/addresses/{addressId:int}")]
    public async Task<IActionResult> DeleteUserAddress(long id, int addressId)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var address = await dbContext.UserAddresses.FirstOrDefaultAsync(a => a.Id == addressId && a.UserId == id);
        if (address is null) return NotFound();
        dbContext.UserAddresses.Remove(address);
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpGet("address-countries")]
    public async Task<IActionResult> GetAddressCountries()
    {
        var countries = await dbContext.AddressCountries.AsNoTracking().Where(c => c.IsActive).OrderBy(c => c.Name).ToListAsync();
        return Ok(countries.Select(c => c.ToDto()));
    }

    [Authorize]
    [HttpGet("address-states")]
    public async Task<IActionResult> GetAddressStates([FromQuery] int countryId)
    {
        var states = await dbContext.AddressStates.AsNoTracking().Where(s => s.IsActive && s.CountryId == countryId).OrderBy(s => s.Name).ToListAsync();
        return Ok(states.Select(s => s.ToDto()));
    }

    private static bool TryDecodeBase64(string? base64, out byte[]? bytes)
    {
        bytes = null;
        if (string.IsNullOrWhiteSpace(base64))
        {
            return true;
        }

        var value = base64.Trim();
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


    private static string ResolveBlockReason(string? requestedReason, string? existingReason = null)
    {
        if (!string.IsNullOrWhiteSpace(requestedReason))
        {
            return requestedReason.Trim();
        }

        return string.IsNullOrWhiteSpace(existingReason)
            ? ManualBlockReason
            : existingReason.Trim();
    }

    private static string MaskEmail(string email)
    {
        var value = (email ?? string.Empty).Trim();
        var at = value.IndexOf('@');
        if (at <= 1) return "***";
        var user = value[..at];
        var domain = value[(at + 1)..];
        var visible = user.Length <= 2 ? user[..1] : user[..2];
        return $"{visible}***@{domain}";
    }

    private static string[] ResolveRoles(TenantUser user)
    {
        return [user.IsAdmin ? "Admin" : "User"];
    }
}
