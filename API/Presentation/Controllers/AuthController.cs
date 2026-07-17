using API.Data;
using API.DTOs;
using API.Models;
using API.Security;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text.Json;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(
    AppDbContext dbContext,
    ITokenService tokenService,
    IUserEmailService userEmailService,
    IOptions<GoogleAuthOptions> googleAuthOptions,
    IHttpClientFactory httpClientFactory) : ControllerBase
{
    private readonly GoogleAuthOptions _googleAuth = googleAuthOptions.Value;
    private const string ForcedStandardUserEmail = "padhmavignesh99@gmail.com";
    private const string RegisterTenantTypeUserCode = "USER";
    private const string AccountBlockedFallbackReason = "Account blocked by PristaTech admin.";
    private const string AccountBlockedContactMessage = "Please contact the PristaTech admin.";
    private const string InactiveBlockReason = "Account automatically blocked because it was not used for more than 3 months.";
    private const string AccountDeletionExpiredMessage = "Account deletion period expired. Please register again.";

    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);
        // Self-registration is always created as USER tenant type.

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var normalizedAlternateEmail = string.IsNullOrWhiteSpace(request.AlternateEmailId)
            ? null
            : request.AlternateEmailId.Trim().ToLowerInvariant();
        if (!string.IsNullOrWhiteSpace(normalizedAlternateEmail) && normalizedAlternateEmail == normalizedEmail)
        {
            return BadRequest(new { message = "Email and alternate email id cannot be the same." });
        }
        var existingUser = await dbContext.TenantUsers
            .OrderBy(u => u.UserId)
            .FirstOrDefaultAsync(u => u.UserName == normalizedEmail);
        if (existingUser is not null && existingUser.DeletedAtUtc == null)
        {
            return BadRequest(new { message = "Email already exists." });
        }
        if (!TryDecodeBase64(request.ProfileImageDataUrl, out var registerPhotoBytes))
        {
            return BadRequest(new { message = "Invalid profile image format." });
        }

        var employeeId = await dbContext.Employees.AsNoTracking()
            .Where(x => x.PrimaryEmail.ToLower() == normalizedEmail)
            .Select(x => (long?)x.EmpId)
            .FirstOrDefaultAsync();

        if (existingUser is not null)
        {
            existingUser.FirstName = ExtractFirstName(request.FullName);
            existingUser.LastName = ExtractLastName(request.FullName);
            existingUser.DisplayName = request.FullName.Trim();
            existingUser.UserName = normalizedEmail;
            existingUser.AlternateEmailId = normalizedAlternateEmail;
            existingUser.EmployeeId = employeeId;
            existingUser.Password = PasswordSecurity.Hash(request.Password);
            existingUser.Photo = registerPhotoBytes;
            existingUser.IsAdmin = false;
            existingUser.IsActive = true;
            existingUser.IsBlocked = false;
            existingUser.BlockedAtUtc = null;
            existingUser.BlockReason = null;
            existingUser.DeleteReason = null;
            existingUser.DeleteConfirm = false;
            existingUser.DeleteRequestedAtUtc = null;
            existingUser.DeleteScheduledAtUtc = null;
            existingUser.DeletedAtUtc = null;
            existingUser.DeactivatedAtUtc = null;
            existingUser.DeactivationReason = null;
            existingUser.IsEmailVerified = true;
            existingUser.TwoFactorEnabled = false;
            existingUser.TwoFactorMethod = null;
            existingUser.TwoFactorSecret = null;
            existingUser.LastLoginAtUtc = null;
            await dbContext.SaveChangesAsync();

            userEmailService.QueueWelcomeEmail(normalizedEmail, existingUser.DisplayName);
            var restoredRoles = new[] { "User" };
            await StampSuccessfulLoginAsync(existingUser, "Register");
            var restoredToken = tokenService.CreateToken(existingUser, restoredRoles);
            return Ok(new AuthResponse(restoredToken, normalizedEmail, existingUser.DisplayName, restoredRoles, ToImageDataUrl(existingUser.Photo), false, null, null));
        }

        var tenant = await CreateUserTenantAsync(request.FullName, normalizedEmail);
        var tenantUser = new TenantUser
        {
            TenantId = tenant.TenantId,
            FirstName = ExtractFirstName(request.FullName),
            LastName = ExtractLastName(request.FullName),
            DisplayName = request.FullName.Trim(),
            UserName = normalizedEmail,
            AlternateEmailId = normalizedAlternateEmail,
            EmployeeId = employeeId,
            Password = PasswordSecurity.Hash(request.Password),
            Photo = registerPhotoBytes,
            IsAdmin = false,
            IsActive = true,
            IsEmailVerified = true,
            CreatedOn = DateTime.UtcNow
        };

        dbContext.TenantUsers.Add(tenantUser);
        await dbContext.SaveChangesAsync();

        userEmailService.QueueWelcomeEmail(normalizedEmail, tenantUser.DisplayName);
        var roles = new[] { "User" };
        await StampSuccessfulLoginAsync(tenantUser, "Register");
        var token = tokenService.CreateToken(tenantUser, roles);
        return Ok(new AuthResponse(token, normalizedEmail, tenantUser.DisplayName, roles, ToImageDataUrl(tenantUser.Photo), false, null, null));
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var matchingUsers = await dbContext.TenantUsers
            .Where(u => u.UserName == normalizedEmail)
            .OrderBy(u => u.UserId)
            .ToListAsync();
        if (matchingUsers.Count == 0)
        {
            return Unauthorized("Incorrect email.");
        }

        foreach (var matchingUser in matchingUsers)
        {
            if (await FinalizeExpiredAccountDeletionAsync(matchingUser))
            {
                return Unauthorized(AccountDeletionExpiredMessage);
            }
        }

        var blockedLoginIdentity = await FindBlockedLoginIdentityAsync(normalizedEmail);
        if (blockedLoginIdentity is not null)
        {
            return Unauthorized(BuildAccountBlockedMessage(blockedLoginIdentity));
        }

        var loginCandidates = matchingUsers.Where(u => u.IsActive == true || u.IsBlocked || IsPendingAccountDeletion(u) || IsSelfDeactivated(u)).ToList();
        if (loginCandidates.Count == 0)
        {
            return Unauthorized("Your account is inactive. Contact admin.");
        }

        var passwordMatchedUsers = loginCandidates
            .Where(u => !string.IsNullOrWhiteSpace(u.Password) && PasswordSecurity.Verify(u.Password, request.Password))
            .ToList();
        var blockedPasswordMatch = passwordMatchedUsers.FirstOrDefault(u => u.IsBlocked);
        if (blockedPasswordMatch is not null)
        {
            return Unauthorized(BuildAccountBlockedMessage(blockedPasswordMatch));
        }
        if (passwordMatchedUsers.Count > 1)
        {
            return BadRequest("Multiple accounts found for this email. Contact support.");
        }
        var user = passwordMatchedUsers.SingleOrDefault();
        if (user is null)
        {
            return Unauthorized("Incorrect password.");
        }

        if (IsPendingAccountDeletion(user))
        {
            RestorePendingAccountDeletion(user);
            await dbContext.SaveChangesAsync();
        }
        else if (IsSelfDeactivated(user))
        {
            RestoreSelfDeactivation(user);
            await dbContext.SaveChangesAsync();
        }

        if (await EnsureUserCanLoginAsync(user))
        {
            return Unauthorized(BuildAccountBlockedMessage(user));
        }

        if (!string.IsNullOrWhiteSpace(user.Password) && !user.Password.StartsWith("sha256:", StringComparison.OrdinalIgnoreCase))
        {
            user.Password = PasswordSecurity.Hash(request.Password);
            await dbContext.SaveChangesAsync();
        }

        if (ShouldForceStandardUser(normalizedEmail) && user.IsAdmin)
        {
            user.IsAdmin = false;
            await dbContext.SaveChangesAsync();
        }

        var roles = ResolveRoles(user, normalizedEmail);
        if (user.TwoFactorEnabled && !string.IsNullOrWhiteSpace(user.TwoFactorMethod))
        {
            var challengeToken = await CreateTwoFactorChallengeAsync(user, user.TwoFactorMethod!, normalizedEmail);
            return Ok(new AuthResponse(string.Empty, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo), true, challengeToken, user.TwoFactorMethod));
        }

        await StampSuccessfulLoginAsync(user, "Password");
        var token = tokenService.CreateToken(user, roles);
        return Ok(new AuthResponse(token, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo), false, null, null));
    }

    [AllowAnonymous]
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await dbContext.TenantUsers
            .OrderBy(u => u.UserId)
            .FirstOrDefaultAsync(u => u.UserName == normalizedEmail);
        if (user is null)
        {
            return Ok(new { message = "If an account exists, a reset link has been sent." });
        }

        var rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        dbContext.PasswordResets.Add(new PasswordReset
        {
            UserId = user.UserId,
            Token = rawToken,
            ExpiresAtUtc = DateTime.UtcNow.AddMinutes(30),
            IsUsed = false
        });
        await dbContext.SaveChangesAsync();

        var origin = Request.Headers["Origin"].FirstOrDefault();
        var baseUrl = string.IsNullOrWhiteSpace(origin) ? $"{Request.Scheme}://{Request.Host}" : origin;
        var resetLink = $"{baseUrl.TrimEnd('/')}/reset-password?email={Uri.EscapeDataString(normalizedEmail)}&token={Uri.EscapeDataString(rawToken)}";
        userEmailService.QueuePasswordResetEmail(normalizedEmail, resetLink, user.DisplayName);

        return Ok(new { message = "If an account exists, a reset link has been sent." });
    }

    [AllowAnonymous]
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await dbContext.TenantUsers
            .OrderBy(u => u.UserId)
            .FirstOrDefaultAsync(u => u.UserName == normalizedEmail);
        if (user is null) return BadRequest("Invalid token or email.");

        var reset = await dbContext.PasswordResets
            .OrderByDescending(x => x.PasswordResetId)
            .FirstOrDefaultAsync(x => x.UserId == user.UserId && x.Token == request.Token && !x.IsUsed);

        if (reset is null || reset.ExpiresAtUtc < DateTime.UtcNow)
        {
            return BadRequest("Invalid token or email.");
        }

        user.Password = PasswordSecurity.Hash(request.NewPassword);
        reset.IsUsed = true;
        await dbContext.SaveChangesAsync();

        userEmailService.QueuePasswordResetSuccessEmail(normalizedEmail, user.DisplayName);
        return Ok(new { message = "Password reset successfully." });
    }

    [Authorize]
    [HttpGet("session")]
    public async Task<IActionResult> Session()
    {
        var rawUserId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub);
        if (!long.TryParse(rawUserId, out var userId) || userId <= 0)
        {
            return Unauthorized("Invalid user session.");
        }

        var user = await dbContext.TenantUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.UserId == userId && u.DeletedAtUtc == null);
        if (user is null || user.IsActive != true)
        {
            return Unauthorized("Your account is inactive. Contact admin.");
        }

        if (user.IsBlocked)
        {
            return Unauthorized(BuildAccountBlockedMessage(user));
        }

        var normalizedEmail = (user.UserName ?? string.Empty).Trim().ToLowerInvariant();
        var blockedLoginIdentity = await FindBlockedLoginIdentityAsync(normalizedEmail);
        if (blockedLoginIdentity is not null)
        {
            return Unauthorized(BuildAccountBlockedMessage(blockedLoginIdentity));
        }

        return Ok(new
        {
            email = normalizedEmail,
            fullName = user.DisplayName,
            roles = ResolveRoles(user, normalizedEmail),
            isBlocked = false
        });
    }

    [AllowAnonymous]
    [HttpPost("google")]
    public async Task<IActionResult> GoogleLogin(GoogleAuthRequest request)
    {
        if (string.IsNullOrWhiteSpace(_googleAuth.ClientId))
        {
            return StatusCode(StatusCodes.Status500InternalServerError, "Google login is not configured on server.");
        }

        var tokenInfo = await ValidateGoogleIdTokenAsync(request.IdToken);
        if (tokenInfo is null) return Unauthorized("Invalid Google token.");
        if (!string.Equals(tokenInfo.Audience, _googleAuth.ClientId, StringComparison.Ordinal)) return Unauthorized("Google token audience mismatch.");
        if (!tokenInfo.EmailVerified || string.IsNullOrWhiteSpace(tokenInfo.Email)) return Unauthorized("Google email is not verified.");

        var normalizedEmail = tokenInfo.Email.Trim().ToLowerInvariant();
        var blockedLoginIdentity = await FindBlockedLoginIdentityAsync(normalizedEmail);
        if (blockedLoginIdentity is not null)
        {
            return Unauthorized(BuildAccountBlockedMessage(blockedLoginIdentity));
        }

        // Google self-registration path is always USER tenant type behavior.
        var user = await dbContext.TenantUsers
            .OrderBy(u => u.UserId)
            .FirstOrDefaultAsync(u => u.UserName == normalizedEmail && u.DeletedAtUtc == null);
        if (user is null || user.DeletedAtUtc != null)
        {
            var tenant = await CreateUserTenantAsync(tokenInfo.Name, normalizedEmail);
            var employeeId = await dbContext.Employees.AsNoTracking()
                .Where(x => x.PrimaryEmail.ToLower() == normalizedEmail)
                .Select(x => (long?)x.EmpId)
                .FirstOrDefaultAsync();
            user = new TenantUser
            {
                TenantId = tenant.TenantId,
                FirstName = ExtractFirstName(tokenInfo.Name),
                LastName = ExtractLastName(tokenInfo.Name),
                DisplayName = string.IsNullOrWhiteSpace(tokenInfo.Name) ? normalizedEmail : tokenInfo.Name.Trim(),
                UserName = normalizedEmail,
                EmployeeId = employeeId,
                Password = PasswordSecurity.Hash(Guid.NewGuid().ToString("N")),
                IsAdmin = false,
                IsActive = true,
                IsEmailVerified = true,
                CreatedOn = DateTime.UtcNow
            };
            dbContext.TenantUsers.Add(user);
            await dbContext.SaveChangesAsync();
            userEmailService.QueueWelcomeEmail(normalizedEmail, user.DisplayName);
        }

        if (await FinalizeExpiredAccountDeletionAsync(user))
        {
            return Unauthorized(AccountDeletionExpiredMessage);
        }

        if (IsPendingAccountDeletion(user))
        {
            RestorePendingAccountDeletion(user);
            await dbContext.SaveChangesAsync();
        }
        else if (IsSelfDeactivated(user))
        {
            RestoreSelfDeactivation(user);
            await dbContext.SaveChangesAsync();
        }

        if (await EnsureUserCanLoginAsync(user))
        {
            return Unauthorized(BuildAccountBlockedMessage(user));
        }

        if (user.IsActive != true)
        {
            return Unauthorized("Your account is inactive. Contact admin.");
        }

        if (ShouldForceStandardUser(normalizedEmail) && user.IsAdmin)
        {
            user.IsAdmin = false;
            await dbContext.SaveChangesAsync();
        }

        var roles = ResolveRoles(user, normalizedEmail);
        if (user.TwoFactorEnabled && !string.IsNullOrWhiteSpace(user.TwoFactorMethod))
        {
            var challengeToken = await CreateTwoFactorChallengeAsync(user, user.TwoFactorMethod!, normalizedEmail);
            return Ok(new AuthResponse(string.Empty, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo) ?? tokenInfo.Picture, true, challengeToken, user.TwoFactorMethod));
        }

        await StampSuccessfulLoginAsync(user, "Google");
        var token = tokenService.CreateToken(user, roles);
        return Ok(new AuthResponse(token, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo) ?? tokenInfo.Picture, false, null, null));
    }

    [AllowAnonymous]
    [HttpPost("twofactor/verify")]
    public async Task<IActionResult> VerifyTwoFactor(TwoFactorVerifyRequest request)
    {
        var token = request.TwoFactorToken?.Trim() ?? string.Empty;
        var code = request.Code?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(token) || string.IsNullOrWhiteSpace(code))
        {
            return BadRequest("Code is required.");
        }

        var challenge = await dbContext.UserTwoFactorCodes
            .FirstOrDefaultAsync(x => x.ChallengeToken == token && !x.IsUsed);
        if (challenge is null || challenge.ExpiresAtUtc <= DateTime.UtcNow)
        {
            return Unauthorized("Two-factor session expired. Please login again.");
        }

        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == challenge.UserId);
        if (user is null)
        {
            return Unauthorized("User is inactive.");
        }
        var blockedLoginIdentity = await FindBlockedLoginIdentityAsync(user.UserName ?? string.Empty);
        if (blockedLoginIdentity is not null)
        {
            return Unauthorized(BuildAccountBlockedMessage(blockedLoginIdentity));
        }
        if (await EnsureUserCanLoginAsync(user))
        {
            return Unauthorized(BuildAccountBlockedMessage(user));
        }
        if (user.IsActive != true)
        {
            return Unauthorized("User is inactive.");
        }

        var method = (challenge.Method ?? string.Empty).Trim().ToLowerInvariant();
        var isValid = false;
        if (method == "email")
        {
            isValid = string.Equals((challenge.Code ?? string.Empty).Trim(), code, StringComparison.Ordinal);
        }
        else if (method is "google_authenticator" or "third_party_app")
        {
            isValid = TotpUtility.ValidateCode(user.TwoFactorSecret ?? string.Empty, code);
        }

        if (!isValid)
        {
            return Unauthorized("Invalid two-factor code.");
        }

        challenge.IsUsed = true;
        await dbContext.SaveChangesAsync();

        var normalizedEmail = (user.UserName ?? string.Empty).Trim().ToLowerInvariant();
        var roles = ResolveRoles(user, normalizedEmail);
        await StampSuccessfulLoginAsync(user, "TwoFactor");
        var accessToken = tokenService.CreateToken(user, roles);
        return Ok(new AuthResponse(accessToken, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo), false, null, null));
    }

    [Authorize]
    [HttpGet("generate-2fa")]
    public async Task<IActionResult> Generate2FA([FromQuery] string? email)
    {
        var currentEmail = User.FindFirstValue(ClaimTypes.Email);
        var normalizedEmail = (string.IsNullOrWhiteSpace(email) ? currentEmail : email)?.Trim().ToLowerInvariant() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(normalizedEmail))
        {
            return BadRequest("Email is required.");
        }

        var user = await dbContext.TenantUsers
            .OrderBy(u => u.UserId)
            .FirstOrDefaultAsync(u => u.UserName == normalizedEmail);
        if (user is null)
        {
            return NotFound("User not found.");
        }

        var secretKey = TotpUtility.GenerateBase32Secret();
        var issuer = "MySoftware";
        var otpUri = TotpUtility.BuildOtpAuthUri(issuer, normalizedEmail, secretKey);
        var qrCodeDataUrl = TotpUtility.BuildQrCodeDataUrl(otpUri, pixelsPerModule: 20);
        var qrCodeImage = qrCodeDataUrl.StartsWith("data:image/png;base64,", StringComparison.OrdinalIgnoreCase)
            ? qrCodeDataUrl["data:image/png;base64,".Length..]
            : qrCodeDataUrl;

        return Ok(new
        {
            secretKey,
            qrCodeImage,
            qrCodeDataUrl
        });
    }

    [Authorize]
    [HttpPost("verify-2fa")]
    public async Task<IActionResult> Verify2FA([FromBody] VerifyOtpDto dto)
    {
        var normalizedEmail = (dto.Email ?? User.FindFirstValue(ClaimTypes.Email) ?? string.Empty).Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(normalizedEmail))
        {
            return BadRequest("Email is required.");
        }

        var secretKey = (dto.SecretKey ?? string.Empty).Trim();
        var code = (dto.Code ?? string.Empty).Trim();
        if (!TotpUtility.ValidateCode(secretKey, code))
        {
            return BadRequest("Invalid Code");
        }

        var user = await dbContext.TenantUsers
            .OrderBy(u => u.UserId)
            .FirstOrDefaultAsync(u => u.UserName == normalizedEmail);
        if (user is null)
        {
            return NotFound("User not found.");
        }

        user.TwoFactorEnabled = true;
        user.TwoFactorMethod = "google_authenticator";
        user.TwoFactorSecret = secretKey;
        await dbContext.SaveChangesAsync();

        return Ok(new { message = "2FA Verified" });
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("seed")]
    public async Task<IActionResult> SeedData()
    {
        await DataSeeder.SeedRolesAndAdminAsync(HttpContext.RequestServices);
        return Ok(new { message = "Admin ensured." });
    }

    private async Task<GoogleTokenInfo?> ValidateGoogleIdTokenAsync(string idToken)
    {
        if (string.IsNullOrWhiteSpace(idToken)) return null;
        try
        {
            var client = httpClientFactory.CreateClient();
            var url = $"https://oauth2.googleapis.com/tokeninfo?id_token={Uri.EscapeDataString(idToken)}";
            using var response = await client.GetAsync(url);
            if (!response.IsSuccessStatusCode) return null;
            var payload = await response.Content.ReadAsStringAsync();
            using var json = JsonDocument.Parse(payload);
            var root = json.RootElement;
            var emailVerifiedRaw = root.TryGetProperty("email_verified", out var emailVerifiedElement) ? emailVerifiedElement.GetString() : "false";
            return new GoogleTokenInfo(
                root.TryGetProperty("aud", out var audElement) ? audElement.GetString() ?? string.Empty : string.Empty,
                root.TryGetProperty("sub", out var subElement) ? subElement.GetString() ?? string.Empty : string.Empty,
                root.TryGetProperty("email", out var emailElement) ? emailElement.GetString() ?? string.Empty : string.Empty,
                root.TryGetProperty("name", out var nameElement) ? nameElement.GetString() ?? string.Empty : string.Empty,
                root.TryGetProperty("picture", out var pictureElement) ? pictureElement.GetString() : null,
                string.Equals(emailVerifiedRaw, "true", StringComparison.OrdinalIgnoreCase));
        }
        catch { return null; }
    }

    private static string ExtractFirstName(string? fullName)
    {
        var value = (fullName ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(value)) return "User";
        return value.Split(' ', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault() ?? "User";
    }

    private static string? ExtractLastName(string? fullName)
    {
        var value = (fullName ?? string.Empty).Trim();
        var parts = value.Split(' ', StringSplitOptions.RemoveEmptyEntries).Skip(1).ToArray();
        return parts.Length == 0 ? null : string.Join(' ', parts);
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

    private static string? ToImageDataUrl(byte[]? bytes)
    {
        if (bytes is null || bytes.Length == 0)
        {
            return null;
        }

        return $"data:image/png;base64,{Convert.ToBase64String(bytes)}";
    }

    private async Task<Tenant> CreateUserTenantAsync(string? fullName, string email)
    {
        var userTenantType = await dbContext.TenantTypes
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Code.ToUpper() == RegisterTenantTypeUserCode && t.IsActive != false);
        if (userTenantType is null)
        {
            throw new InvalidOperationException("USER tenant type is not configured.");
        }

        var displayName = string.IsNullOrWhiteSpace(fullName) ? email : fullName.Trim();
        var slug = await GenerateUniqueTenantSlugAsync(displayName, email);
        var tenant = new Tenant
        {
            TenantTypeId = userTenantType.TenantTypeId,
            TenantGuid = Guid.NewGuid(),
            Organization = displayName,
            ContactName = displayName,
            Email = email,
            CountryId = 1,
            Dbserver = "localhost",
            Dbname = "ECOM",
            Dbusername = "sa",
            Dbpassword = PasswordSecurity.Hash("change-me"),
            IsActive = true,
            Name = displayName,
            Slug = slug,
            CreatedAtUtc = DateTime.UtcNow
        };

        dbContext.Tenants.Add(tenant);
        await dbContext.SaveChangesAsync();
        return tenant;
    }

    private async Task<string> GenerateUniqueTenantSlugAsync(string displayName, string email)
    {
        var preferred = ToSlug(displayName);
        if (string.IsNullOrWhiteSpace(preferred))
        {
            preferred = ToSlug(email.Split('@')[0]);
        }
        if (string.IsNullOrWhiteSpace(preferred))
        {
            preferred = "user";
        }

        preferred = preferred.Length > 60 ? preferred[..60] : preferred;
        var slug = preferred;
        var counter = 1;
        while (await dbContext.Tenants.AnyAsync(t => t.Slug == slug))
        {
            counter++;
            slug = $"{preferred}-{counter}";
            if (slug.Length > 80)
            {
                slug = slug[..80];
            }
        }

        return slug;
    }

    private static string ToSlug(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return string.Empty;
        }

        var chars = value.Trim().ToLowerInvariant().Select(c =>
        {
            if (char.IsLetterOrDigit(c)) return c;
            if (char.IsWhiteSpace(c) || c == '-' || c == '_' || c == '.') return '-';
            return '\0';
        }).Where(c => c != '\0').ToArray();

        var normalized = new string(chars);
        while (normalized.Contains("--", StringComparison.Ordinal))
        {
            normalized = normalized.Replace("--", "-", StringComparison.Ordinal);
        }

        return normalized.Trim('-');
    }

    private sealed record GoogleTokenInfo(string Audience, string Subject, string Email, string Name, string? Picture, bool EmailVerified);

    private async Task<string> CreateTwoFactorChallengeAsync(TenantUser user, string method, string normalizedEmail)
    {
        var normalizedMethod = method.Trim().ToLowerInvariant();
        var challengeToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(24))
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');
        var code = normalizedMethod == "email"
            ? RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6")
            : null;

        dbContext.UserTwoFactorCodes.Add(new UserTwoFactorCode
        {
            UserId = user.UserId,
            ChallengeToken = challengeToken,
            Method = normalizedMethod,
            Code = code,
            ExpiresAtUtc = DateTime.UtcNow.AddMinutes(10),
            IsUsed = false,
            CreatedAtUtc = DateTime.UtcNow
        });
        await dbContext.SaveChangesAsync();

        if (normalizedMethod == "email" && !string.IsNullOrWhiteSpace(code))
        {
            userEmailService.QueueTwoFactorCodeEmail(normalizedEmail, code, user.DisplayName);
        }

        return challengeToken;
    }

    private async Task<TenantUser?> FindBlockedLoginIdentityAsync(string email)
    {
        var normalizedEmail = (email ?? string.Empty).Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(normalizedEmail))
        {
            return null;
        }

        return await dbContext.TenantUsers
            .OrderBy(u => u.UserId)
            .FirstOrDefaultAsync(u => u.UserName == normalizedEmail && u.DeletedAtUtc == null && u.IsBlocked);
    }

    private async Task<bool> EnsureUserCanLoginAsync(TenantUser user)
    {
        if (user.IsBlocked)
        {
            return true;
        }

        if (user.IsAdmin)
        {
            return false;
        }

        var lastUsed = user.LastLoginAtUtc ?? user.CreatedOn;
        if (lastUsed > DateTime.UtcNow.AddMonths(-3))
        {
            return false;
        }

        user.IsBlocked = true;
        user.BlockedAtUtc = DateTime.UtcNow;
        user.BlockReason = InactiveBlockReason;
        await dbContext.SaveChangesAsync();
        userEmailService.QueueAccountBlockedEmail(user.UserName, user.DisplayName, user.BlockReason);
        return true;
    }

    private static bool IsPendingAccountDeletion(TenantUser user) =>
        user.DeletedAtUtc == null &&
        user.DeleteRequestedAtUtc.HasValue &&
        user.DeleteScheduledAtUtc.HasValue &&
        user.DeleteScheduledAtUtc > DateTime.UtcNow;

    private static string BuildAccountBlockedMessage(TenantUser user)
    {
        var reason = string.IsNullOrWhiteSpace(user.BlockReason)
            ? AccountBlockedFallbackReason
            : user.BlockReason.Trim();

        return $"Your account has been blocked. Reason: {reason} {AccountBlockedContactMessage}";
    }

    private static bool IsSelfDeactivated(TenantUser user) =>
        user.DeletedAtUtc == null &&
        user.IsActive != true &&
        user.DeactivatedAtUtc.HasValue;

    private static void RestorePendingAccountDeletion(TenantUser user)
    {
        user.IsActive = true;
        user.DeleteReason = null;
        user.DeleteConfirm = false;
        user.DeleteRequestedAtUtc = null;
        user.DeleteScheduledAtUtc = null;
        user.DeletedAtUtc = null;
    }

    private static void RestoreSelfDeactivation(TenantUser user)
    {
        user.IsActive = true;
        user.DeactivatedAtUtc = null;
        user.DeactivationReason = null;
    }

    private async Task<bool> FinalizeExpiredAccountDeletionAsync(TenantUser user)
    {
        if (user.DeletedAtUtc.HasValue ||
            !user.DeleteScheduledAtUtc.HasValue ||
            user.DeleteScheduledAtUtc > DateTime.UtcNow)
        {
            return false;
        }

        var now = DateTime.UtcNow;
        user.IsActive = false;
        user.IsBlocked = true;
        user.BlockedAtUtc ??= now;
        user.BlockReason = "Account deleted after 1 month recovery period.";
        user.DeleteConfirm = true;
        user.DeletedAtUtc = now;
        user.DeactivatedAtUtc = null;
        user.DeactivationReason = null;
        user.DisplayName = "Deleted account";
        user.FirstName = "Deleted";
        user.LastName = "Account";
        user.Photo = null;
        user.TwoFactorEnabled = false;
        user.TwoFactorMethod = null;
        user.TwoFactorSecret = null;
        user.Password = null;

        var addresses = await dbContext.UserAddresses.Where(x => x.UserId == user.UserId).ToListAsync();
        dbContext.UserAddresses.RemoveRange(addresses);

        var notifications = await dbContext.UserNotifications.Where(x => x.UserId == user.UserId).ToListAsync();
        dbContext.UserNotifications.RemoveRange(notifications);

        var apps = await dbContext.UserApplications.Where(x => x.UserId == user.UserId && x.IsActive).ToListAsync();
        foreach (var app in apps)
        {
            app.IsActive = false;
        }

        var subscriptions = await dbContext.Subscriptions.Where(x => x.CreatedBy == user.UserId && x.IsActive != false).ToListAsync();
        foreach (var subscription in subscriptions)
        {
            subscription.IsActive = false;
            subscription.IsExpired = true;
        }

        await dbContext.SaveChangesAsync();
        return true;
    }

    private async Task StampSuccessfulLoginAsync(TenantUser user, string loginMethod)
    {
        var now = DateTime.UtcNow;
        user.LastLoginAtUtc = now;
        dbContext.LoginActivities.Add(new LoginActivity
        {
            UserId = user.UserId,
            LoginAtUtc = now,
            LoginMethod = loginMethod,
            IpAddress = ResolveClientIpAddress(),
            UserAgent = Request.Headers.UserAgent.ToString()
        });
        await dbContext.SaveChangesAsync();
    }

    private string? ResolveClientIpAddress()
    {
        var forwardedFor = Request.Headers["X-Forwarded-For"].FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(forwardedFor))
        {
            return forwardedFor.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).FirstOrDefault();
        }

        return HttpContext.Connection.RemoteIpAddress?.ToString();
    }

    private static bool ShouldForceStandardUser(string email) =>
        string.Equals(email.Trim(), ForcedStandardUserEmail, StringComparison.OrdinalIgnoreCase);

    private static string[] ResolveRoles(TenantUser user, string normalizedEmail)
    {
        if (ShouldForceStandardUser(normalizedEmail))
        {
            return ["User"];
        }
        return [user.IsAdmin ? "Admin" : "User"];
    }
}
