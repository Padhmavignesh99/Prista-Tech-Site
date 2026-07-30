namespace API.DTOs;

public record SoftwareLaunchTokenValidationRequest(string SsoToken, int SoftwareAppId);

public record SoftwareAppDto(
    int SoftwareAppId,
    string Code,
    string Name,
    string Subtitle,
    string Description,
    string Category,
    decimal Price,
    bool IsNewRelease,
    bool IsInstalled,
    string? IconBackground,
    string? IconGlyph,
    string? HeroBackground,
    string? HeroKicker,
    DateTime? LicenseStartOn,
    DateTime? LicenseEndOn,
    bool? IsLicenseExpired,
    string? LaunchUrl,
    string? PlanType,
    int? LicenseCount
);
