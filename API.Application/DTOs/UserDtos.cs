using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public class UserUpdateRequest
{
    [Required, StringLength(120, MinimumLength = 3)]
    public string FullName { get; set; } = string.Empty;

    public bool IsActive { get; set; }

    [Required, RegularExpression("^(Admin|User)$", ErrorMessage = "Role must be Admin or User.")]
    public string Role { get; set; } = "User";

    [EmailAddress, StringLength(256)]
    public string? AlternateEmailId { get; set; }

    public bool IsBlocked { get; set; }

    [StringLength(300)]
    public string? BlockReason { get; set; }
}

public class UserCreateRequest
{
    [Required, StringLength(120, MinimumLength = 3)]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress, StringLength(256)]
    public string Email { get; set; } = string.Empty;

    [EmailAddress, StringLength(256)]
    public string? AlternateEmailId { get; set; }

    [Required, StringLength(128, MinimumLength = 8)]
    public string Password { get; set; } = string.Empty;

    [Required, RegularExpression("^(Admin|User)$", ErrorMessage = "Role must be Admin or User.")]
    public string Role { get; set; } = "User";

    public bool IsBlocked { get; set; }

    [StringLength(300)]
    public string? BlockReason { get; set; }
}

public class UserProfileUpdateRequest
{
    [Required, StringLength(120, MinimumLength = 3)]
    public string FullName { get; set; } = string.Empty;

    [StringLength(4_000_000)]
    public string? ProfileImageDataUrl { get; set; }
}

public class DeleteAccountRequest
{
    [Required, RegularExpression("^(delete|deactivate)$")]
    public string Action { get; set; } = "delete";

    [Required, StringLength(120, MinimumLength = 3)]
    public string Reason { get; set; } = string.Empty;

    [StringLength(128, MinimumLength = 8)]
    public string? CurrentPassword { get; set; }

    [Required, RegularExpression("^(DELETE|DEACTIVATE)$")]
    public string Confirmation { get; set; } = string.Empty;

    public bool AcknowledgeActiveSubscriptions { get; set; }

    public bool AcknowledgeCreatedGroups { get; set; }
}

public class UserPasswordResetRequest
{
    [Required, StringLength(128, MinimumLength = 8)]
    public string NewPassword { get; set; } = string.Empty;
}

public class UserBlockRequest
{
    [StringLength(300)]
    public string? Reason { get; set; }
}

public class UserAddressRequest
{
    [Required, StringLength(300, MinimumLength = 5)]
    public string AddressLine { get; set; } = string.Empty;

    [Required, StringLength(120, MinimumLength = 2)]
    public string Area { get; set; } = string.Empty;

    [Required, StringLength(160, MinimumLength = 2)]
    public string Landmark { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int CountryId { get; set; }

    [Range(1, int.MaxValue)]
    public int StateId { get; set; }

    [Required, StringLength(20, MinimumLength = 3)]
    public string Pincode { get; set; } = string.Empty;

    public bool IsDefault { get; set; }
}

public class TwoFactorSetupRequest
{
    [Required, RegularExpression("^(google_authenticator|third_party_app)$")]
    public string Method { get; set; } = "google_authenticator";
}

public sealed class DisableTwoFactorRequest
{
    [Required, RegularExpression("^[0-9]{6}$")]
    public string Code { get; set; } = string.Empty;

    [StringLength(120)]
    public string? ChallengeToken { get; set; }
}

public class TwoFactorVerifySetupRequest
{
    [Required, RegularExpression("^(google_authenticator|third_party_app|email)$")]
    public string Method { get; set; } = "google_authenticator";

    [Required, StringLength(12, MinimumLength = 4)]
    public string Code { get; set; } = string.Empty;

    [StringLength(120)]
    public string? ChallengeToken { get; set; }
}
