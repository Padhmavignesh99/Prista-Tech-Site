using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public record RegisterRequest(
    [Required, StringLength(120, MinimumLength = 3)] string FullName,
    [Required, EmailAddress, StringLength(256)] string Email,
    [EmailAddress, StringLength(256)] string? AlternateEmailId,
    [Required, StringLength(128, MinimumLength = 8)] string Password,
    [StringLength(4_000_000)] string? ProfileImageDataUrl,
    [StringLength(40)] string? TenantTypeCode,
    [StringLength(100)] string? RecoveryChallenge = null,
    [StringLength(6)] string? RecoveryCode = null
);

public record LoginRequest(
    [Required, EmailAddress, StringLength(256)] string Email,
    [Required, StringLength(128, MinimumLength = 8)] string Password,
    [StringLength(160)] string? DeviceName = null,
    [Range(-90, 90)] double? Latitude = null,
    [Range(-180, 180)] double? Longitude = null,
    [Range(0, 100000)] double? LocationAccuracyMeters = null,
    [StringLength(100)] string? TimeZone = null
);

public record StartQrLoginRequest(
    [Required, StringLength(1000)] string ApprovalBaseUrl,
    [StringLength(160)] string? DeviceName = null,
    [Range(-90, 90)] double? Latitude = null,
    [Range(-180, 180)] double? Longitude = null,
    [Range(0, 100000)] double? LocationAccuracyMeters = null,
    [StringLength(100)] string? TimeZone = null);
public record QrLoginProofRequest(
    Guid ChallengeId,
    [Required, StringLength(100)] string Secret,
    [StringLength(160)] string? DeviceName = null,
    [Range(-90, 90)] double? Latitude = null,
    [Range(-180, 180)] double? Longitude = null,
    [Range(0, 100000)] double? LocationAccuracyMeters = null,
    [StringLength(100)] string? TimeZone = null);

public record GoogleAuthRequest(
    [Required, StringLength(6000)] string IdToken,
    [StringLength(160)] string? DeviceName = null,
    [Range(-90, 90)] double? Latitude = null,
    [Range(-180, 180)] double? Longitude = null,
    [Range(0, 100000)] double? LocationAccuracyMeters = null,
    [StringLength(100)] string? TimeZone = null
);

public record AuthResponse(
    string Token,
    string Email,
    string FullName,
    IEnumerable<string> Roles,
    string? ProfileImageDataUrl,
    bool RequiresTwoFactor,
    string? TwoFactorToken,
    string? TwoFactorMethod,
    long UserId = 0,
    string? RefreshToken = null,
    string? SetupQrCodeDataUrl = null,
    string? SetupManualKey = null
);

public record RefreshTokenRequest([StringLength(200)] string? RefreshToken = null);

public record TwoFactorVerifyRequest(
    [Required, StringLength(512)] string TwoFactorToken,
    [Required, StringLength(12)] string Code,
    [StringLength(160)] string? DeviceName = null,
    [Range(-90, 90)] double? Latitude = null,
    [Range(-180, 180)] double? Longitude = null,
    [Range(0, 100000)] double? LocationAccuracyMeters = null,
    [StringLength(100)] string? TimeZone = null
);

public record ForgotPasswordRequest(
    [Required, EmailAddress, StringLength(256)] string Email
);

public record ResetPasswordRequest(
    [Required, EmailAddress, StringLength(256)] string Email,
    [Required, StringLength(6000)] string Token,
    [Required, StringLength(128, MinimumLength = 8)] string NewPassword
);

public record VerifyOtpDto(
    [Required, StringLength(256)] string SecretKey,
    [Required, StringLength(12)] string Code,
    [EmailAddress, StringLength(256)] string? Email
);
