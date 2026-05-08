using API.Data;
using API.DTOs;
using API.Models;
using API.Security;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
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
    private const string DefaultTenantSlug = "pristatech";

    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var tenant = await ResolveTenantAsync();
        if (tenant is null)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "No active tenant configuration found." });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        if (await dbContext.TenantUsers.AnyAsync(u => u.TenantId == tenant.TenantId && u.UserName == normalizedEmail))
        {
            return BadRequest(new { message = "Email already exists." });
        }
        if (!TryDecodeBase64(request.ProfileImageDataUrl, out var registerPhotoBytes))
        {
            return BadRequest(new { message = "Invalid profile image format." });
        }

        var tenantUser = new TenantUser
        {
            TenantId = tenant.TenantId,
            FirstName = ExtractFirstName(request.FullName),
            LastName = ExtractLastName(request.FullName),
            DisplayName = request.FullName.Trim(),
            UserName = normalizedEmail,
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
        var token = tokenService.CreateToken(tenantUser, roles);
        return Ok(new AuthResponse(token, normalizedEmail, tenantUser.DisplayName, roles, ToImageDataUrl(tenantUser.Photo)));
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var tenant = await ResolveTenantAsync();
        if (tenant is null)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "No active tenant configuration found." });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await dbContext.TenantUsers
            .FirstOrDefaultAsync(u => u.TenantId == tenant.TenantId && u.UserName == normalizedEmail);
        if (user is null)
        {
            return NotFound("User not found. Please register first.");
        }

        if (user.IsActive != true)
        {
            return Unauthorized("Your account is inactive. Contact admin.");
        }

        if (!PasswordSecurity.Verify(user.Password, request.Password))
        {
            return Unauthorized("Incorrect password.");
        }

        if (!string.IsNullOrWhiteSpace(user.Password) && !user.Password.StartsWith("sha256:", StringComparison.OrdinalIgnoreCase))
        {
            user.Password = PasswordSecurity.Hash(request.Password);
            await dbContext.SaveChangesAsync();
        }

        var roles = new[] { user.IsAdmin ? "Admin" : "User" };
        var token = tokenService.CreateToken(user, roles);
        return Ok(new AuthResponse(token, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo)));
    }

    [AllowAnonymous]
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request)
    {
        var tenant = await ResolveTenantAsync();
        if (tenant is null)
        {
            return Ok(new { message = "If an account exists, a reset link has been sent." });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await dbContext.TenantUsers
            .FirstOrDefaultAsync(u => u.TenantId == tenant.TenantId && u.UserName == normalizedEmail);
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
        var tenant = await ResolveTenantAsync();
        if (tenant is null) return BadRequest("Invalid token or email.");

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await dbContext.TenantUsers
            .FirstOrDefaultAsync(u => u.TenantId == tenant.TenantId && u.UserName == normalizedEmail);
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

    [AllowAnonymous]
    [HttpPost("google")]
    public async Task<IActionResult> GoogleLogin(GoogleAuthRequest request)
    {
        var tenant = await ResolveTenantAsync();
        if (tenant is null)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "No active tenant configuration found." });
        }

        if (string.IsNullOrWhiteSpace(_googleAuth.ClientId))
        {
            return StatusCode(StatusCodes.Status500InternalServerError, "Google login is not configured on server.");
        }

        var tokenInfo = await ValidateGoogleIdTokenAsync(request.IdToken);
        if (tokenInfo is null) return Unauthorized("Invalid Google token.");
        if (!string.Equals(tokenInfo.Audience, _googleAuth.ClientId, StringComparison.Ordinal)) return Unauthorized("Google token audience mismatch.");
        if (!tokenInfo.EmailVerified || string.IsNullOrWhiteSpace(tokenInfo.Email)) return Unauthorized("Google email is not verified.");

        var normalizedEmail = tokenInfo.Email.Trim().ToLowerInvariant();
        var user = await dbContext.TenantUsers
            .FirstOrDefaultAsync(u => u.TenantId == tenant.TenantId && u.UserName == normalizedEmail);
        if (user is null)
        {
            user = new TenantUser
            {
                TenantId = tenant.TenantId,
                FirstName = ExtractFirstName(tokenInfo.Name),
                LastName = ExtractLastName(tokenInfo.Name),
                DisplayName = string.IsNullOrWhiteSpace(tokenInfo.Name) ? normalizedEmail : tokenInfo.Name.Trim(),
                UserName = normalizedEmail,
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

        var roles = new[] { user.IsAdmin ? "Admin" : "User" };
        var token = tokenService.CreateToken(user, roles);
        return Ok(new AuthResponse(token, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo) ?? tokenInfo.Picture));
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

    private async Task<Tenant?> ResolveTenantAsync()
    {
        var tenantSlug = Request.Headers["X-Tenant-Slug"].FirstOrDefault()?.Trim();
        if (!string.IsNullOrWhiteSpace(tenantSlug))
        {
            return await dbContext.Tenants
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Slug == tenantSlug && t.IsActive == true);
        }

        return await dbContext.Tenants
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Slug == DefaultTenantSlug && t.IsActive == true)
            ?? await dbContext.Tenants
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.TenantId == 1 && t.IsActive == true);
    }

    private sealed record GoogleTokenInfo(string Audience, string Subject, string Email, string Name, string? Picture, bool EmailVerified);
}
