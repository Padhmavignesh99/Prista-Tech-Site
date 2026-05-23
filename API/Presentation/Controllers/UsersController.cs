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
public class UsersController(AppDbContext dbContext) : ControllerBase
{
    private const string ForcedStandardUserEmail = "padhmavignesh99@gmail.com";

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
        return currentUser?.IsAdmin == true;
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
    [HttpPost("me/security/email/start")]
    public async Task<IActionResult> StartEmailTwoFactor()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();

        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");
        var challengeToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(24))
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');

        dbContext.UserTwoFactorCodes.Add(new UserTwoFactorCode
        {
            UserId = user.UserId,
            ChallengeToken = challengeToken,
            Method = "email",
            Code = code,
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

        var secret = TotpUtility.GenerateBase32Secret();
        var issuer = "PristaTech";
        var otpAuthUri = TotpUtility.BuildOtpAuthUri(issuer, user.UserName, secret);
        var qrCodeDataUrl = TotpUtility.BuildQrCodeDataUrl(otpAuthUri);
        return Ok(new { method, secret, otpAuthUri, qrCodeDataUrl, issuer, account = user.UserName });
    }

    [Authorize]
    [HttpPost("me/security/enable")]
    public async Task<IActionResult> EnableTwoFactor(TwoFactorVerifySetupRequest request)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();

        var method = request.Method.Trim().ToLowerInvariant();
        if (method == "email")
        {
            var challengeToken = request.ChallengeToken?.Trim() ?? string.Empty;
            var challenge = await dbContext.UserTwoFactorCodes
                .FirstOrDefaultAsync(x => x.ChallengeToken == challengeToken && x.UserId == user.UserId && x.Method == "email" && !x.IsUsed);
            if (challenge is null || challenge.ExpiresAtUtc <= DateTime.UtcNow)
            {
                return Unauthorized("Email verification session expired.");
            }
            if (!string.Equals((challenge.Code ?? string.Empty).Trim(), request.Code.Trim(), StringComparison.Ordinal))
            {
                return Unauthorized("Invalid verification code.");
            }
            challenge.IsUsed = true;
            user.TwoFactorEnabled = true;
            user.TwoFactorMethod = "email";
            await dbContext.SaveChangesAsync();
            return Ok(new { message = "Two-step authentication enabled via Gmail code." });
        }

        if (method is "google_authenticator" or "third_party_app")
        {
            // For setup verification, code must be valid against a provided secret in challenge token flow.
            // Re-use challengeToken as a temporary plain secret container for simplicity in this app.
            var secret = (request.ChallengeToken ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(secret))
            {
                return BadRequest("Authenticator secret is required.");
            }
            if (!TotpUtility.ValidateCode(secret, request.Code))
            {
                return Unauthorized("Invalid authenticator code.");
            }

            user.TwoFactorEnabled = true;
            user.TwoFactorMethod = method;
            user.TwoFactorSecret = secret;
            await dbContext.SaveChangesAsync();
            return Ok(new { message = "Two-step authentication enabled." });
        }

        return BadRequest("Unsupported method.");
    }

    [Authorize]
    [HttpPost("me/security/disable")]
    public async Task<IActionResult> DisableTwoFactor()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();

        user.TwoFactorEnabled = false;
        user.TwoFactorMethod = null;
        user.TwoFactorSecret = null;
        await dbContext.SaveChangesAsync();
        return Ok(new { message = "Two-step authentication disabled." });
    }

    [Authorize(Roles = "Admin")]
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var users = await dbContext.TenantUsers.AsNoTracking().OrderByDescending(u => u.CreatedOn).ToListAsync();
        return Ok(users.Select(u => u.ToDto(ResolveRoles(u))).ToList());
    }

    [Authorize]
    [HttpGet("{id:long}")]
    public async Task<IActionResult> GetById(long id)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var user = await dbContext.TenantUsers.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound();
        return Ok(user.ToDto(ResolveRoles(user)));
    }

    [Authorize]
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
            IsEmailVerified = true,
            IsAdmin = request.Role.Equals("Admin", StringComparison.OrdinalIgnoreCase) && !ShouldForceStandardUser(normalizedEmail),
            CreatedOn = DateTime.UtcNow
        };

        dbContext.TenantUsers.Add(user);
        await dbContext.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = user.UserId }, new { id = user.UserId, email = user.UserName, role = ResolveRoles(user)[0] });
    }

    [Authorize]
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
        user.IsActive = request.IsActive;
        user.IsAdmin = request.Role.Equals("Admin", StringComparison.OrdinalIgnoreCase) && !ShouldForceStandardUser(user.UserName);
        await dbContext.SaveChangesAsync();
        return Ok(new { message = "User updated." });
    }

    [Authorize]
    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound();
        user.IsActive = false;
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpPut("{id:long}/reset-password")]
    public async Task<IActionResult> ResetPassword(long id, UserPasswordResetRequest request)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound("User not found.");
        user.Password = PasswordSecurity.Hash(request.NewPassword);
        user.IsActive = true;
        await dbContext.SaveChangesAsync();
        return Ok(new { message = "Password reset successful." });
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

    [Authorize]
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

        var state = await dbContext.AddressStates.AsNoTracking().FirstOrDefaultAsync(s => s.Id == request.StateId && s.CountryId == request.CountryId && s.IsActive);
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
            StateId = request.StateId,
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

    [Authorize]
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

        var state = await dbContext.AddressStates.AsNoTracking().FirstOrDefaultAsync(s => s.Id == request.StateId && s.CountryId == request.CountryId && s.IsActive);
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
        address.StateId = request.StateId;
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

    [Authorize]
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

    private static bool ShouldForceStandardUser(string? email) =>
        string.Equals((email ?? string.Empty).Trim(), ForcedStandardUserEmail, StringComparison.OrdinalIgnoreCase);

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
        if (ShouldForceStandardUser(user.UserName))
        {
            return ["User"];
        }

        return [user.IsAdmin ? "Admin" : "User"];
    }
}
