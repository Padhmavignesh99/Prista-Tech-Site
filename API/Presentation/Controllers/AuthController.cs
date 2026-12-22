using API.Data;
using API.DTOs;
using API.Models;
using API.Security;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using API.Presentation.Mcp;

namespace API.Controllers;

public sealed record AuthSessionDto(long Id, DateTime LoginAtUtc, DateTime? LastSeenAtUtc, string LoginMethod, string? IpAddress, string? UserAgent, string? DeviceName, decimal? Latitude, decimal? Longitude, decimal? LocationAccuracyMeters, string? TimeZone, bool IsCurrent);

[ApiController]
[Route("api/[controller]")]
public class AuthController(
    AppDbContext dbContext,
    ITokenService tokenService,
    IUserEmailService userEmailService,
    IOptions<GoogleAuthOptions> googleAuthOptions,
    IOptions<JwtOptions> jwtOptions,
    IAntiforgery antiforgery,
    IWebHostEnvironment environment) : ControllerBase
{
    private readonly GoogleAuthOptions _googleAuth = googleAuthOptions.Value;
    private string? _pendingRefreshToken;
    private SecondFactor Factors => HttpContext.RequestServices.GetRequiredService<SecondFactor>();
    private Uri Storefront => PurchasedAppOptions.Origin(HttpContext.RequestServices.GetRequiredService<IOptions<PurchasedAppOptions>>().Value.FrontendOrigin);
    private const string RegisterTenantTypeUserCode = "USER";
    private const string AccountBlockedFallbackReason = "Account blocked by PristaTech admin.";
    private const string AccountBlockedContactMessage = "Please contact the PristaTech admin.";
    private const string InactiveBlockReason = "Account automatically blocked because it was not used for more than 3 months.";
    private const string AccountDeletionExpiredMessage = "Account deletion period expired. Please register again.";
    private static readonly TimeSpan QrLoginLifetime = TimeSpan.FromMinutes(2);

    [AllowAnonymous]
    [EnableRateLimiting("authentication")]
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
            .OrderBy(u => u.DeletedAtUtc != null).ThenBy(u => u.UserId)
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
            // Require ownership of the original mailbox before restoring any account history.
            if (string.IsNullOrEmpty(request.RecoveryChallenge))
            {
                var recovery = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
                var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");
                dbContext.UserTwoFactorCodes.Add(new UserTwoFactorCode
                {
                    UserId = existingUser.UserId, Method = "restore",
                    ChallengeToken = SecondFactor.Digest("restore", recovery), Code = SecondFactor.Verifier(recovery, code),
                    CreatedAtUtc = DateTime.UtcNow, ExpiresAtUtc = DateTime.UtcNow.AddMinutes(10)
                });
                await dbContext.SaveChangesAsync();
                userEmailService.QueueTwoFactorCodeEmail(normalizedEmail, code, existingUser.DisplayName);
                return Accepted(new AuthResponse("", normalizedEmail, "", [], null, true, recovery, "email"));
            }
            var digest = SecondFactor.Digest("restore", request.RecoveryChallenge);
            var proof = await dbContext.UserTwoFactorCodes.SingleOrDefaultAsync(c => c.UserId == existingUser.UserId &&
                c.Method == "restore" && c.ChallengeToken == digest && !c.IsUsed);
            if (proof is null || proof.ExpiresAtUtc <= DateTime.UtcNow)
                return BadRequest("The recovery code expired. Start registration again.");
            if (!SecondFactor.Matches(proof, request.RecoveryChallenge, request.RecoveryCode ?? ""))
            {
                SecondFactor.Fail(proof);
                await dbContext.SaveChangesAsync();
                return BadRequest("The recovery code is invalid.");
            }
            proof.IsUsed = true;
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
            var restoredSessionId = await StampSuccessfulLoginAsync(existingUser, "Register");
            var restoredToken = tokenService.CreateToken(existingUser, restoredRoles, restoredSessionId);
            return AuthSuccess(new AuthResponse(restoredToken, normalizedEmail, existingUser.DisplayName, restoredRoles, ToImageDataUrl(existingUser.Photo), false, null, null));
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
            EmployeeId = null,
            Password = PasswordSecurity.Hash(request.Password),
            Photo = registerPhotoBytes,
            IsAdmin = false,
            IsActive = true,
            IsEmailVerified = false,
            CreatedOn = DateTime.UtcNow
        };

        dbContext.TenantUsers.Add(tenantUser);
        await dbContext.SaveChangesAsync();

        userEmailService.QueueWelcomeEmail(normalizedEmail, tenantUser.DisplayName);
        var roles = new[] { "User" };
        var sessionId = await StampSuccessfulLoginAsync(tenantUser, "Register");
        var token = tokenService.CreateToken(tenantUser, roles, sessionId);
        return AuthSuccess(new AuthResponse(token, normalizedEmail, tenantUser.DisplayName, roles, ToImageDataUrl(tenantUser.Photo), false, null, null));
    }

    [AllowAnonymous]
    [EnableRateLimiting("authentication")]
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var matchingUsers = await dbContext.TenantUsers
            .Where(u => u.UserName == normalizedEmail && u.DeletedAtUtc == null)
            .OrderBy(u => u.UserId)
            .ToListAsync();
        if (matchingUsers.Count == 0)
        {
            await RecordLoginAttemptAsync(normalizedEmail, null, "Failed", "InvalidCredentials", "Password");
            return Unauthorized("Incorrect email or password.");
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
            await RecordLoginAttemptAsync(normalizedEmail, blockedLoginIdentity, "Failed", "AccountBlocked", "Password");
            return Unauthorized(BuildAccountBlockedMessage(blockedLoginIdentity));
        }

        var loginCandidates = matchingUsers.Where(u => u.IsActive == true || u.IsBlocked || IsPendingAccountDeletion(u) || IsSelfDeactivated(u)).ToList();
        if (loginCandidates.Count == 0)
        {
            await RecordLoginAttemptAsync(normalizedEmail, matchingUsers[0], "Failed", "AccountInactive", "Password");
            return Unauthorized("Your account is inactive. Contact admin.");
        }

        var passwordMatchedUsers = loginCandidates
            .Where(u => !string.IsNullOrWhiteSpace(u.Password) && PasswordSecurity.Verify(u.Password, request.Password))
            .ToList();
        var blockedPasswordMatch = passwordMatchedUsers.FirstOrDefault(u => u.IsBlocked);
        if (blockedPasswordMatch is not null)
        {
            await RecordLoginAttemptAsync(normalizedEmail, blockedPasswordMatch, "Failed", "AccountBlocked", "Password");
            return Unauthorized(BuildAccountBlockedMessage(blockedPasswordMatch));
        }
        if (passwordMatchedUsers.Count > 1)
        {
            return BadRequest("Multiple accounts found for this email. Contact support.");
        }
        var user = passwordMatchedUsers.SingleOrDefault();
        if (user is null)
        {
            await RecordLoginAttemptAsync(normalizedEmail, loginCandidates[0], "Failed", "InvalidCredentials", "Password");
            return Unauthorized("Incorrect email or password.");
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

        if (PasswordSecurity.NeedsRehash(user.Password))
        {
            user.Password = PasswordSecurity.Hash(request.Password);
            await dbContext.SaveChangesAsync();
        }

        var roles = ResolveRoles(user);
        if (RequiredFactor(user) is { } method)
        {
            if (method.Length == 0) return Unauthorized("Account verification is unavailable.");
            var challengeToken = await CreateTwoFactorChallengeAsync(user, method, normalizedEmail);
            return AuthSuccess(new AuthResponse(string.Empty, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo), true, challengeToken, method));
        }

        var sessionId = await StampSuccessfulLoginAsync(user, "Password", request.DeviceName, request.Latitude, request.Longitude, request.LocationAccuracyMeters, request.TimeZone);
        var token = tokenService.CreateToken(user, roles, sessionId);
        return AuthSuccess(new AuthResponse(token, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo), false, null, null));
    }

    [AllowAnonymous]
    [EnableRateLimiting("authentication")]
    [HttpPost("qr/start")]
    public async Task<IActionResult> StartQrLogin(StartQrLoginRequest request)
    {
        if (!TryResolveQrApprovalBaseUrl(request.ApprovalBaseUrl, out var approvalBaseUrl))
        {
            return BadRequest(new { message = "QR approval URL must match this application origin and use HTTPS (localhost is allowed for development)." });
        }

        var now = DateTime.UtcNow;
        var expired = await dbContext.AuthQrLoginChallenges
            .Where(x => x.ExpiresAtUtc < now.AddMinutes(-10) || x.ClaimedAtUtc != null)
            .Take(100)
            .ToListAsync();
        dbContext.AuthQrLoginChallenges.RemoveRange(expired);

        var challengeId = Guid.NewGuid();
        var secret = ToBase64Url(RandomNumberGenerator.GetBytes(32));
        dbContext.AuthQrLoginChallenges.Add(new AuthQrLoginChallenge
        {
            AuthQrLoginChallengeId = challengeId,
            SecretHash = SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(secret)),
            CreatedAtUtc = now,
            ExpiresAtUtc = now.Add(QrLoginLifetime),
            RequesterIpAddress = ResolveClientIpAddress(),
            RequesterUserAgent = Request.Headers.UserAgent.ToString()
        });
        await dbContext.SaveChangesAsync();

        var approvalUrl = $"{approvalBaseUrl.TrimEnd('/')}/qr-login#challenge={challengeId:D}&secret={Uri.EscapeDataString(secret)}";
        return Ok(new
        {
            challengeId,
            secret,
            expiresAtUtc = now.Add(QrLoginLifetime),
            qrCodeDataUrl = TotpUtility.BuildQrCodeDataUrl(approvalUrl, 8)
        });
    }

    [Authorize]
    [HttpPost("qr/approve")]
    public async Task<IActionResult> ApproveQrLogin(QrLoginProofRequest request)
    {
        var challenge = await FindValidQrChallengeAsync(request);
        if (challenge is null) return BadRequest(new { message = "This QR code is invalid or has expired." });
        if (challenge.ClaimedAtUtc is not null) return Conflict(new { message = "This QR sign-in was already used." });
        if (challenge.ApprovedAtUtc is not null) return Conflict(new { message = "This QR sign-in was already approved." });

        var rawUserId = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub);
        if (!long.TryParse(rawUserId, out var userId) || userId <= 0) return Unauthorized();

        challenge.ApprovedByUserId = userId;
        challenge.ApprovedAtUtc = DateTime.UtcNow;
        try
        {
            await dbContext.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict(new { message = "This QR sign-in was already changed. Scan a new code." });
        }
        return Ok(new { message = "Sign-in approved. You can return to the other device." });
    }

    [AllowAnonymous]
    [HttpPost("qr/status")]
    public async Task<IActionResult> QrLoginStatus(QrLoginProofRequest request)
    {
        var challenge = await FindValidQrChallengeAsync(request);
        if (challenge is null) return BadRequest(new { message = "This QR code is invalid or has expired." });
        if (challenge.ClaimedAtUtc is not null) return Conflict(new { message = "This QR sign-in was already used." });
        if (!challenge.ApprovedByUserId.HasValue) return Ok(new { status = "pending", expiresAtUtc = challenge.ExpiresAtUtc });

        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(x => x.UserId == challenge.ApprovedByUserId.Value && x.DeletedAtUtc == null);
        if (user is null || user.IsActive != true || user.IsBlocked) return Unauthorized("The approving account is not available.");
        var normalizedEmail = (user.UserName ?? string.Empty).Trim().ToLowerInvariant();
        if (await FindBlockedLoginIdentityAsync(normalizedEmail) is not null) return Unauthorized("The approving account is blocked.");

        challenge.ClaimedAtUtc = DateTime.UtcNow;
        try
        {
            await dbContext.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict(new { message = "This QR sign-in was already used." });
        }

        var roles = ResolveRoles(user);
        if (RequiredFactor(user) is { } method)
        {
            if (method.Length == 0) return Unauthorized("Account verification is unavailable.");
            var proof = await CreateTwoFactorChallengeAsync(user, method, normalizedEmail);
            return Ok(new { status = "approved", auth = new AuthResponse(string.Empty, normalizedEmail,
                user.DisplayName, roles, null, true, proof, method) });
        }
        var sessionId = await StampSuccessfulLoginAsync(user, "QrCode", request.DeviceName, request.Latitude, request.Longitude, request.LocationAccuracyMeters, request.TimeZone);
        var token = tokenService.CreateToken(user, roles, sessionId);
        var qrAuth = PrepareBrowserSession(new AuthResponse(token, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo), false, null, null));
        return Ok(new
        {
            status = "approved",
            auth = qrAuth
        });
    }

    [AllowAnonymous]
    [EnableRateLimiting("authentication")]
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await dbContext.TenantUsers
            .OrderBy(u => u.UserId)
            .FirstOrDefaultAsync(u => u.UserName == normalizedEmail && u.DeletedAtUtc == null);
        if (user is null)
        {
            return Ok(new { message = "If an account exists, a reset link has been sent." });
        }

        var rawToken = ToBase64Url(RandomNumberGenerator.GetBytes(32));
        dbContext.PasswordResets.Add(new PasswordReset
        {
            UserId = user.UserId,
            Token = HashOpaqueToken(rawToken),
            ExpiresAtUtc = DateTime.UtcNow.AddMinutes(30),
            IsUsed = false
        });
        await dbContext.SaveChangesAsync();

        var baseUrl = Storefront.GetLeftPart(UriPartial.Authority);
        var resetLink = $"{baseUrl.TrimEnd('/')}/reset-password#email={Uri.EscapeDataString(normalizedEmail)}&token={Uri.EscapeDataString(rawToken)}";
        userEmailService.QueuePasswordResetEmail(normalizedEmail, resetLink, user.DisplayName);

        return Ok(new { message = "If an account exists, a reset link has been sent." });
    }

    [AllowAnonymous]
    [EnableRateLimiting("authentication")]
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await dbContext.TenantUsers
            .OrderBy(u => u.UserId)
            .FirstOrDefaultAsync(u => u.UserName == normalizedEmail && u.DeletedAtUtc == null);
        if (user is null) return BadRequest("Invalid token or email.");

        var tokenHash = HashOpaqueToken(request.Token);
        var reset = await dbContext.PasswordResets
            .OrderByDescending(x => x.PasswordResetId)
            .FirstOrDefaultAsync(x => x.UserId == user.UserId && x.Token == tokenHash && !x.IsUsed);

        if (reset is null || reset.ExpiresAtUtc < DateTime.UtcNow)
        {
            return BadRequest("Invalid token or email.");
        }

        await dbContext.AuthQrLoginChallenges.Where(x => x.ApprovedByUserId == user.UserId && x.ClaimedAtUtc == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.ClaimedAtUtc, DateTime.UtcNow));
        user.Password = PasswordSecurity.Hash(request.NewPassword);
        reset.IsUsed = true;
        await dbContext.UserTwoFactorCodes.Where(x => x.UserId == user.UserId && !x.IsUsed)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.IsUsed, true));
        await dbContext.PasswordResets.Where(x => x.UserId == user.UserId && !x.IsUsed && x.PasswordResetId != reset.PasswordResetId)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.IsUsed, true));
        var sessions = await dbContext.LoginActivities.Where(x => x.UserId == user.UserId && !x.IsRevoked).ToListAsync();
        foreach (var session in sessions)
        {
            session.IsRevoked = true;
            session.RevokedAtUtc = DateTime.UtcNow;
        }
        await dbContext.UserRefreshTokens.Where(x => x.UserId == user.UserId && x.RevokedAtUtc == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.RevokedAtUtc, DateTime.UtcNow).SetProperty(x => x.RevokedReason, "PasswordChanged"));
        AddSecurityAudit("PasswordReset", user.UserId, user.TenantId, "Success", resourceType: "User", resourceId: user.UserId.ToString());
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
            userId,
            email = normalizedEmail,
            fullName = user.DisplayName,
            roles = ResolveRoles(user),
            isBlocked = false
        });
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        if (long.TryParse(User.FindFirstValue("sessionId"), out var sessionId))
        {
            HttpContext.RequestServices.GetService<HarnessAccessStore>()?.Revoke(sessionId);
            HttpContext.RequestServices.GetService<API.Presentation.Mcp.McpRuntimeCredentials>()?.RevokeSession(sessionId);
            var session = await dbContext.LoginActivities.FirstOrDefaultAsync(x => x.LoginActivityId == sessionId);
            if (session is not null)
            {
                session.IsRevoked = true;
                session.RevokedAtUtc = DateTime.UtcNow;
                AddSecurityAudit("Logout", session.UserId, null, "Success", resourceType: "UserSession", resourceId: sessionId.ToString());
                await dbContext.UserRefreshTokens.Where(x => x.SessionId == sessionId && x.RevokedAtUtc == null)
                    .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.RevokedAtUtc, DateTime.UtcNow).SetProperty(x => x.RevokedReason, "Logout"));
                await dbContext.SaveChangesAsync();
            }
        }
        DeleteBrowserCookie("prista_access", "/api");
        DeleteBrowserCookie("prista_access", "/");
        Response.Cookies.Delete("XSRF-TOKEN");
        DeleteBrowserCookie("prista_antiforgery", "/api");
        DeleteBrowserCookie("prista_antiforgery", "/");
        DeleteBrowserCookie("prista_refresh", "/api/auth");
        return NoContent();
    }

    [Authorize]
    [HttpGet("sessions")]
    public async Task<ActionResult<IEnumerable<AuthSessionDto>>> Sessions()
    {
        var rawUserId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub);
        if (!long.TryParse(rawUserId, out var userId)) return Unauthorized();
        _ = long.TryParse(User.FindFirstValue("sessionId"), out var currentSessionId);
        var sessions = await dbContext.LoginActivities.AsNoTracking().Where(x => x.UserId == userId && !x.IsRevoked)
            .OrderByDescending(x => x.LoginAtUtc).Take(50).ToListAsync();
        return Ok(sessions.Select(x => new AuthSessionDto(x.LoginActivityId, x.LoginAtUtc, x.LastSeenAtUtc, x.LoginMethod, x.IpAddress, x.UserAgent, x.DeviceName, x.Latitude, x.Longitude, x.LocationAccuracyMeters, x.TimeZone, x.LoginActivityId == currentSessionId)));
    }

    [Authorize]
    [HttpDelete("sessions/{sessionId:long}")]
    public async Task<IActionResult> RevokeSession(long sessionId)
    {
        var rawUserId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub);
        if (!long.TryParse(rawUserId, out var userId)) return Unauthorized();
        var session = await dbContext.LoginActivities.FirstOrDefaultAsync(x => x.LoginActivityId == sessionId && x.UserId == userId);
        if (session is null) return NotFound();
        session.IsRevoked = true; session.RevokedAtUtc = DateTime.UtcNow; await dbContext.SaveChangesAsync();
        HttpContext.RequestServices.GetService<HarnessAccessStore>()?.Revoke(sessionId);
        HttpContext.RequestServices.GetService<API.Presentation.Mcp.McpRuntimeCredentials>()?.RevokeSession(sessionId);
        await dbContext.UserRefreshTokens.Where(x => x.SessionId == sessionId && x.RevokedAtUtc == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.RevokedAtUtc, DateTime.UtcNow).SetProperty(x => x.RevokedReason, "SessionRevoked"));
        AddSecurityAudit("SessionRevoked", userId, null, "Success", resourceType: "UserSession", resourceId: sessionId.ToString());
        await dbContext.SaveChangesAsync();
        await dbContext.WorkspacePushDevices.Where(x => x.UserId == userId && x.SessionId == sessionId && x.IsActive)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.IsActive, false));
        return NoContent();
    }

    [AllowAnonymous]
    [EnableRateLimiting("authentication")]
    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh([FromBody] RefreshTokenRequest? request)
    {
        var rawToken = request?.RefreshToken;
        if (string.IsNullOrWhiteSpace(rawToken) && Request.Cookies.TryGetValue("prista_refresh", out rawToken))
        {
            // A cookie must never be exchanged for readable native credentials.
            if (Request.Headers.ContainsKey("X-Prista-Client") || Request.Headers["X-Prista-Refresh"] != "1")
                return StatusCode(StatusCodes.Status403Forbidden);
        }
        if (string.IsNullOrWhiteSpace(rawToken)) return Unauthorized("Refresh token is required.");

        var tokenHash = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
        var stored = await dbContext.UserRefreshTokens
            .Include(x => x.User)
            .Include(x => x.Session)
            .FirstOrDefaultAsync(x => x.TokenHash == tokenHash);
        if (stored is null) return Unauthorized("Invalid refresh token.");

        var now = DateTime.UtcNow;
        if (stored.UsedAtUtc != null || stored.RevokedAtUtc != null)
        {
            await RevokeRefreshTokenFamilyAsync(stored.FamilyId, "RefreshTokenReuse");
            stored.Session.IsRevoked = true;
            HttpContext.RequestServices.GetService<API.Presentation.Mcp.McpRuntimeCredentials>()?.RevokeSession(stored.SessionId);
            stored.Session.RevokedAtUtc = now;
            AddSecurityAudit("RefreshTokenReuse", stored.UserId, stored.User.TenantId, "Failed", "TokenReuse", "UserSession", stored.SessionId.ToString(), "Critical");
            await dbContext.SaveChangesAsync();
            DeleteBrowserCookie("prista_refresh", "/api/auth");
            return Unauthorized("This session has been revoked.");
        }

        if ((stored.User.IsAdmin && RequireAdminProof && (stored.Session.LoginMethod != "TwoFactor" ||
             !SecondFactor.HasAuthenticator(stored.User.TwoFactorEnabled, stored.User.TwoFactorMethod))) ||
            stored.Session.UserId != stored.UserId || stored.ExpiresAtUtc <= now || stored.Session.IsRevoked || stored.User.IsActive != true || stored.User.IsBlocked || stored.User.DeletedAtUtc != null)
        {
            stored.RevokedAtUtc = now;
            stored.RevokedReason = "ExpiredOrInactive";
            await dbContext.SaveChangesAsync();
            return Unauthorized("This session is no longer active.");
        }

        stored.UsedAtUtc = now;
        var (replacement, rawReplacement) = CreateRefreshToken(stored.UserId, stored.SessionId, stored.FamilyId);
        dbContext.UserRefreshTokens.Add(replacement);
        await dbContext.SaveChangesAsync();
        stored.ReplacedByTokenId = replacement.UserRefreshTokenId;
        stored.Session.LastSeenAtUtc = now;
        await dbContext.SaveChangesAsync();

        var roles = ResolveRoles(stored.User);
        var accessToken = tokenService.CreateToken(stored.User, roles, stored.SessionId);
        return AuthSuccess(new AuthResponse(accessToken, stored.User.UserName, stored.User.DisplayName, roles, ToImageDataUrl(stored.User.Photo), false, null, null, stored.UserId, rawReplacement));
    }

    [AllowAnonymous]
    [EnableRateLimiting("authentication")]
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

        var roles = ResolveRoles(user);
        if (RequiredFactor(user) is { } method)
        {
            if (method.Length == 0) return Unauthorized("Account verification is unavailable.");
            var challengeToken = await CreateTwoFactorChallengeAsync(user, method, normalizedEmail);
            return AuthSuccess(new AuthResponse(string.Empty, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo) ?? tokenInfo.Picture, true, challengeToken, method));
        }

        var sessionId = await StampSuccessfulLoginAsync(user, "Google", request.DeviceName, request.Latitude, request.Longitude, request.LocationAccuracyMeters, request.TimeZone);
        var token = tokenService.CreateToken(user, roles, sessionId);
        return AuthSuccess(new AuthResponse(token, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo) ?? tokenInfo.Picture, false, null, null));
    }

    [AllowAnonymous]
    [EnableRateLimiting("authentication")]
    [HttpPost("twofactor/verify")]
    public async Task<IActionResult> VerifyTwoFactor(TwoFactorVerifyRequest request)
    {
        var token = request.TwoFactorToken?.Trim() ?? string.Empty;
        var code = request.Code?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(token) || string.IsNullOrWhiteSpace(code))
        {
            return BadRequest("Code is required.");
        }

        var digest = SecondFactor.Digest("login", token);
        var challenge = await dbContext.UserTwoFactorCodes
            .FirstOrDefaultAsync(x => x.ChallengeToken == digest && !x.IsUsed);
        if (challenge is null || challenge.ExpiresAtUtc <= DateTime.UtcNow)
        {
            return Unauthorized("Two-factor session expired. Please login again.");
        }

        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == challenge.UserId);
        var enrollment = challenge.Method == "admin_setup";
        if (user is null || user.DeletedAtUtc != null ||
            (enrollment ? !user.IsAdmin || !RequireAdminProof || RequiredFactor(user) != "email"
                        : RequiredFactor(user) != challenge.Method))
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
        if (enrollment)
        {
            isValid = await Factors.EnrollAdminAsync(dbContext, user, token, code);
        }
        else if (method == "email")
        {
            isValid = SecondFactor.Matches(challenge, token, code);
        }
        else if (method is "google_authenticator" or "third_party_app")
        {
            isValid = await Factors.VerifyAuthenticatorAsync(dbContext, user, code);
        }

        if (!isValid)
        {
            SecondFactor.Fail(challenge);
            AddSecurityAudit("SecondFactorRejected", user.UserId, user.TenantId, "Failed", "InvalidCode");
            await dbContext.SaveChangesAsync();
            return Unauthorized("Invalid two-factor code.");
        }

        challenge.IsUsed = true;
        if (user.IsAdmin && RequireAdminProof && method == "email")
        {
            if (string.IsNullOrWhiteSpace(user.UserName)) return Unauthorized("Account verification is unavailable.");
            // Mailbox ownership permits initial setup only. No login session or refresh token exists yet.
            var key = TotpUtility.GenerateBase32Secret();
            var proof = Factors.CreateAdminSetup(user.UserId, key);
            var now = DateTime.UtcNow;
            dbContext.UserTwoFactorCodes.Add(new UserTwoFactorCode
            {
                UserId = user.UserId, Method = "admin_setup", Code = "0",
                ChallengeToken = SecondFactor.Digest("login", proof), CreatedAtUtc = now, ExpiresAtUtc = now.AddMinutes(10)
            });
            await dbContext.SaveChangesAsync();
            var uri = TotpUtility.BuildOtpAuthUri("PristaTech", user.UserName, key);
            return AuthSuccess(new AuthResponse(string.Empty, user.UserName, user.DisplayName, [], null, true, proof,
                "admin_setup", SetupQrCodeDataUrl: TotpUtility.BuildQrCodeDataUrl(uri), SetupManualKey: key));
        }
        if (enrollment) await FactorChanges.SaveAsync(dbContext, HttpContext, user, 0);
        else await dbContext.SaveChangesAsync();

        var normalizedEmail = (user.UserName ?? string.Empty).Trim().ToLowerInvariant();
        var roles = ResolveRoles(user);
        var sessionId = await StampSuccessfulLoginAsync(user, "TwoFactor", request.DeviceName, request.Latitude, request.Longitude, request.LocationAccuracyMeters, request.TimeZone);
        var accessToken = tokenService.CreateToken(user, roles, sessionId);
        return AuthSuccess(new AuthResponse(accessToken, normalizedEmail, user.DisplayName, roles, ToImageDataUrl(user.Photo), false, null, null));
    }

    [Authorize]
    [EnableRateLimiting("authentication")]
    [HttpGet("generate-2fa")]
    public async Task<IActionResult> Generate2FA([FromQuery] string? email)
    {
        var currentEmail = User.FindFirstValue(ClaimTypes.Email);
        var normalizedEmail = (string.IsNullOrWhiteSpace(email) ? currentEmail : email)?.Trim().ToLowerInvariant() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(normalizedEmail))
        {
            return BadRequest("Email is required.");
        }

        if (!long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var owner)) return Unauthorized();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == owner && u.UserName == normalizedEmail);
        if (user is null)
        {
            return NotFound("User not found.");
        }

        if (!long.TryParse(User.FindFirstValue("sessionId"), out var session)) return Unauthorized();
        if (user.TwoFactorEnabled) return BadRequest("Verify and remove the active factor first.");
        var secretKey = TotpUtility.GenerateBase32Secret();
        await SecondFactor.IssueEnrollment(dbContext, owner, session, secretKey);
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
    [EnableRateLimiting("authentication")]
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
        if (!long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var owner) ||
            !long.TryParse(User.FindFirstValue("sessionId"), out var session)) return Unauthorized();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == owner && u.UserName == normalizedEmail);
        if (user is null)
        {
            return NotFound("User not found.");
        }

        if (user.TwoFactorEnabled) return BadRequest("Verify and remove the active factor first.");
        if (!await SecondFactor.ConfirmEnrollment(dbContext, owner, session, secretKey, code))
            return BadRequest("Invalid or expired setup code.");
        user.TwoFactorEnabled = true;
        user.TwoFactorMethod = "google_authenticator";
        user.TwoFactorSecret = Factors.Protect(user.UserId, secretKey);
        await FactorChanges.SaveAsync(dbContext, HttpContext, user, session);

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
            var identity = await Google.Apis.Auth.GoogleJsonWebSignature.ValidateAsync(idToken,
                new Google.Apis.Auth.GoogleJsonWebSignature.ValidationSettings { Audience = [_googleAuth.ClientId] });
            return new GoogleTokenInfo(identity.Audience?.ToString() ?? "", identity.Subject, identity.Email,
                identity.Name ?? "", identity.Picture, identity.EmailVerified);
        }
        catch (Google.Apis.Auth.InvalidJwtException) { return null; }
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
            Dbpassword = PasswordSecurity.Hash(Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))),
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

    private bool RequireAdminProof => SecondFactor.RequireAdminProof(environment,
        HttpContext.RequestServices.GetRequiredService<IConfiguration>());

    // Missing or inconsistent enrollment data must never fall back to password-only access.
    private string? RequiredFactor(TenantUser user)
    {
        if (user.IsAdmin && RequireAdminProof && !user.IsEmailVerified &&
            !SecondFactor.HasAuthenticator(user.TwoFactorEnabled, user.TwoFactorMethod)) return string.Empty;
        if (user.TwoFactorEnabled)
            return user.TwoFactorMethod is "email" or "google_authenticator" or "third_party_app"
                ? user.TwoFactorMethod : string.Empty;
        if (user.IsAdmin && RequireAdminProof) return user.IsEmailVerified ? "email" : string.Empty;
        return null;
    }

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
            ChallengeToken = SecondFactor.Digest("login", challengeToken),
            Method = normalizedMethod,
            Code = SecondFactor.Verifier(challengeToken, code),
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

    private async Task<AuthQrLoginChallenge?> FindValidQrChallengeAsync(QrLoginProofRequest request)
    {
        if (request.ChallengeId == Guid.Empty || string.IsNullOrWhiteSpace(request.Secret)) return null;
        var challenge = await dbContext.AuthQrLoginChallenges
            .FirstOrDefaultAsync(x => x.AuthQrLoginChallengeId == request.ChallengeId && x.ExpiresAtUtc > DateTime.UtcNow);
        if (challenge is null) return null;
        var suppliedHash = SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(request.Secret.Trim()));
        return challenge.SecretHash.Length == suppliedHash.Length && CryptographicOperations.FixedTimeEquals(challenge.SecretHash, suppliedHash)
            ? challenge
            : null;
    }

    private bool TryResolveQrApprovalBaseUrl(string value, out string baseUrl)
    {
        baseUrl = string.Empty;
        if (!Uri.TryCreate(value?.Trim(), UriKind.Absolute, out var requested)) return false;
        if (requested.GetLeftPart(UriPartial.Authority) != Storefront.GetLeftPart(UriPartial.Authority) ||
            requested.UserInfo.Length != 0 || requested.AbsolutePath != "/" || requested.Query.Length != 0 || requested.Fragment.Length != 0) return false;
        var isLocal = requested.IsLoopback || string.Equals(requested.Host, "localhost", StringComparison.OrdinalIgnoreCase);
        if (!string.Equals(requested.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase) && !isLocal) return false;

        var originHeader = Request.Headers.Origin.FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(originHeader) && Uri.TryCreate(originHeader, UriKind.Absolute, out var origin))
        {
            if (!string.Equals(requested.Scheme, origin.Scheme, StringComparison.OrdinalIgnoreCase)
                || !string.Equals(requested.Host, origin.Host, StringComparison.OrdinalIgnoreCase)
                || requested.Port != origin.Port)
            {
                return false;
            }
        }

        baseUrl = requested.GetLeftPart(UriPartial.Authority);
        return true;
    }

    private static string ToBase64Url(byte[] bytes) => Convert.ToBase64String(bytes)
        .Replace('+', '-')
        .Replace('/', '_')
        .TrimEnd('=');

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

    private async Task<long> StampSuccessfulLoginAsync(
        TenantUser user,
        string loginMethod,
        string? deviceName = null,
        double? latitude = null,
        double? longitude = null,
        double? locationAccuracyMeters = null,
        string? timeZone = null)
    {
        var now = DateTime.UtcNow;
        user.LastLoginAtUtc = now;
        var session = new LoginActivity
        {
            UserId = user.UserId,
            LoginAtUtc = now,
            LoginMethod = loginMethod,
            IpAddress = ResolveClientIpAddress(),
            UserAgent = Request.Headers.UserAgent.ToString(),
            DeviceName = NormalizeOptional(deviceName, 160),
            // Precise client geolocation is intentionally not retained for ordinary sign-in.
            Latitude = null,
            Longitude = null,
            LocationAccuracyMeters = null,
            TimeZone = NormalizeOptional(timeZone, 100),
            LastSeenAtUtc = now
        };
        dbContext.LoginActivities.Add(session);
        dbContext.UserLoginHistory.Add(CreateLoginHistory(user.UserName, user, "Success", null, loginMethod));
        var (refreshToken, rawRefreshToken) = CreateRefreshToken(user.UserId, 0, Guid.NewGuid());
        refreshToken.Session = session;
        dbContext.UserRefreshTokens.Add(refreshToken);
        _pendingRefreshToken = rawRefreshToken;
        await dbContext.SaveChangesAsync();
        return session.LoginActivityId;
    }

    private IActionResult AuthSuccess(AuthResponse response) => Ok(PrepareBrowserSession(response));

    private AuthResponse PrepareBrowserSession(AuthResponse response)
    {
        if (response.RequiresTwoFactor || string.IsNullOrWhiteSpace(response.Token)) return response;
        if (string.IsNullOrWhiteSpace(response.RefreshToken) && !string.IsNullOrWhiteSpace(_pendingRefreshToken))
        {
            response = response with { RefreshToken = _pendingRefreshToken };
        }
        if (response.UserId == 0)
        {
            var jwt = new System.IdentityModel.Tokens.Jwt.JwtSecurityTokenHandler().ReadJwtToken(response.Token);
            _ = long.TryParse(jwt.Claims.FirstOrDefault(x => x.Type == ClaimTypes.NameIdentifier || x.Type == "sub")?.Value, out var parsedUserId);
            response = response with { UserId = parsedUserId };
        }
        var nativeClient = string.Equals(Request.Headers["X-Prista-Client"], "capacitor", StringComparison.OrdinalIgnoreCase);
        if (nativeClient) return response;

        // Remove cookies issued by older builds at the site root. Root-scoped
        // JWT/antiforgery cookies were sent to every Vite asset and HMR request
        // on localhost and could eventually trigger HTTP 431 responses.
        DeleteBrowserCookie("prista_access", "/");
        DeleteBrowserCookie("prista_antiforgery", "/");
        Response.Cookies.Append("prista_access", response.Token, new CookieOptions
        {
            HttpOnly = true,
            Secure = !environment.IsDevelopment(),
            SameSite = SameSiteMode.Strict,
            Path = "/api",
            Expires = DateTimeOffset.UtcNow.AddMinutes(Math.Max(5, jwtOptions.Value.AccessTokenMinutes))
        });
        if (!string.IsNullOrWhiteSpace(response.RefreshToken))
        {
            Response.Cookies.Append("prista_refresh", response.RefreshToken, new CookieOptions
            {
                HttpOnly = true,
                Secure = !environment.IsDevelopment(),
                SameSite = SameSiteMode.Strict,
                Path = "/api/auth",
                Expires = DateTimeOffset.UtcNow.AddDays(Math.Clamp(jwtOptions.Value.RefreshTokenDays, 1, 90))
            });
        }
        // Authentication ran before this action and still represents the old
        // user (or an anonymous request). Bind the request token to the newly
        // issued access cookie, using the same validation and claim mapping as
        // the JWT authentication middleware on the next API request.
        var bearer = HttpContext.RequestServices.GetRequiredService<IOptionsMonitor<JwtBearerOptions>>()
            .Get(JwtBearerDefaults.AuthenticationScheme);
        HttpContext.User = new System.IdentityModel.Tokens.Jwt.JwtSecurityTokenHandler
        {
            MapInboundClaims = bearer.MapInboundClaims
        }.ValidateToken(response.Token, bearer.TokenValidationParameters, out _);
        var tokens = antiforgery.GetAndStoreTokens(HttpContext);
        if (!string.IsNullOrWhiteSpace(tokens.RequestToken))
        {
            Response.Cookies.Append("XSRF-TOKEN", tokens.RequestToken, new CookieOptions
            {
                HttpOnly = false,
                Secure = !environment.IsDevelopment(),
                SameSite = SameSiteMode.Strict,
                Path = "/",
                Expires = DateTimeOffset.UtcNow.AddMinutes(Math.Max(5, jwtOptions.Value.AccessTokenMinutes))
            });
        }
        return response with { Token = string.Empty, RefreshToken = null };
    }

    private void DeleteBrowserCookie(string name, string path)
    {
        Response.Cookies.Delete(name, new CookieOptions
        {
            Secure = !environment.IsDevelopment(),
            SameSite = SameSiteMode.Strict,
            Path = path
        });
    }

    private string? ResolveClientIpAddress()
    {
        var address = HttpContext.Connection.RemoteIpAddress;
        if (address?.IsIPv4MappedToIPv6 == true) address = address.MapToIPv4();
        return address?.ToString();
    }

    private async Task RecordLoginAttemptAsync(string identifier, TenantUser? user, string status, string? failureReason, string method)
    {
        dbContext.UserLoginHistory.Add(CreateLoginHistory(identifier, user, status, failureReason, method));
        await dbContext.SaveChangesAsync();
    }

    private UserLoginHistory CreateLoginHistory(string? identifier, TenantUser? user, string status, string? failureReason, string method)
    {
        var userAgent = NormalizeOptional(Request.Headers.UserAgent.ToString(), 1000);
        var (browser, operatingSystem, deviceType) = ParseUserAgent(userAgent);
        return new UserLoginHistory
        {
            UserId = user?.UserId,
            TenantId = user?.TenantId,
            LoginStatus = status,
            FailureReasonCode = NormalizeOptional(failureReason, 50),
            LoginMethod = NormalizeOptional(method, 40) ?? "Unknown",
            BrowserName = browser,
            OperatingSystem = operatingSystem,
            DeviceType = deviceType,
            RequestId = NormalizeOptional(HttpContext.TraceIdentifier, 100),
            CreatedAtUtc = DateTime.UtcNow
        };
    }

    private void AddSecurityAudit(string eventType, long? userId, int? tenantId, string result, string? reason = null, string? resourceType = null, string? resourceId = null, string severity = "Information")
    {
        dbContext.SecurityAuditLogs.Add(new SecurityAuditLog
        {
            UserId = userId,
            TenantId = tenantId,
            EventType = eventType,
            Severity = severity,
            ActionResult = result,
            FailureReasonCode = reason,
            ResourceType = resourceType,
            ResourceId = resourceId,
            RequestId = NormalizeOptional(HttpContext.TraceIdentifier, 100),
            OccurredAtUtc = DateTime.UtcNow,
            RetentionUntilUtc = DateTime.UtcNow.AddDays(180)
        });
    }

    private (UserRefreshToken Entity, string RawToken) CreateRefreshToken(long userId, long sessionId, Guid familyId)
    {
        var rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        return (new UserRefreshToken
        {
            UserId = userId,
            SessionId = sessionId,
            TokenHash = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken)),
            FamilyId = familyId,
            CreatedAtUtc = DateTime.UtcNow,
            ExpiresAtUtc = DateTime.UtcNow.AddDays(Math.Clamp(jwtOptions.Value.RefreshTokenDays, 1, 90))
        }, rawToken);
    }

    private async Task RevokeRefreshTokenFamilyAsync(Guid familyId, string reason)
    {
        await dbContext.UserRefreshTokens.Where(x => x.FamilyId == familyId && x.RevokedAtUtc == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.RevokedAtUtc, DateTime.UtcNow).SetProperty(x => x.RevokedReason, reason));
    }

    private static string HashOpaqueToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token))).ToLowerInvariant();

    private static (string Browser, string OperatingSystem, string DeviceType) ParseUserAgent(string? value)
    {
        var userAgent = value ?? string.Empty;
        var browser = userAgent.Contains("Edg/", StringComparison.OrdinalIgnoreCase) ? "Edge"
            : userAgent.Contains("Chrome/", StringComparison.OrdinalIgnoreCase) ? "Chrome"
            : userAgent.Contains("Firefox/", StringComparison.OrdinalIgnoreCase) ? "Firefox"
            : userAgent.Contains("Safari/", StringComparison.OrdinalIgnoreCase) ? "Safari" : "Unknown";
        var os = userAgent.Contains("Android", StringComparison.OrdinalIgnoreCase) ? "Android"
            : userAgent.Contains("iPhone", StringComparison.OrdinalIgnoreCase) || userAgent.Contains("iPad", StringComparison.OrdinalIgnoreCase) ? "iOS"
            : userAgent.Contains("Windows", StringComparison.OrdinalIgnoreCase) ? "Windows"
            : userAgent.Contains("Mac OS", StringComparison.OrdinalIgnoreCase) ? "macOS"
            : userAgent.Contains("Linux", StringComparison.OrdinalIgnoreCase) ? "Linux" : "Unknown";
        var device = userAgent.Contains("Mobile", StringComparison.OrdinalIgnoreCase) || os is "Android" or "iOS" ? "Mobile" : "Desktop";
        return (browser, os, device);
    }

    private static string? NormalizeOptional(string? value, int maxLength)
    {
        var normalized = value?.Trim();
        if (string.IsNullOrEmpty(normalized)) return null;
        return normalized.Length <= maxLength ? normalized : normalized[..maxLength];
    }


    private static string[] ResolveRoles(TenantUser user)
    {
        return [user.IsAdmin ? "Admin" : "User"];
    }
}
