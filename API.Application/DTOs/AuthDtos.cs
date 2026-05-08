using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public record RegisterRequest(
    [Required, StringLength(120, MinimumLength = 3)] string FullName,
    [Required, EmailAddress, StringLength(256)] string Email,
    [Required, StringLength(128, MinimumLength = 8)] string Password,
    [StringLength(4_000_000)] string? ProfileImageDataUrl
);

public record LoginRequest(
    [Required, EmailAddress, StringLength(256)] string Email,
    [Required, StringLength(128, MinimumLength = 8)] string Password
);

public record GoogleAuthRequest(
    [Required, StringLength(6000)] string IdToken
);

public record AuthResponse(
    string Token,
    string Email,
    string FullName,
    IEnumerable<string> Roles,
    string? ProfileImageDataUrl
);

public record ForgotPasswordRequest(
    [Required, EmailAddress, StringLength(256)] string Email
);

public record ResetPasswordRequest(
    [Required, EmailAddress, StringLength(256)] string Email,
    [Required, StringLength(6000)] string Token,
    [Required, StringLength(128, MinimumLength = 8)] string NewPassword
);
