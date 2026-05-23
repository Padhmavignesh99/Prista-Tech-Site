using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public record TenantLookupDto(int Id, string Name);

public record TenantTypeDto(int TenantTypeId, string Code, string Name, bool? IsActive);
public record CountryDto(int CountryId, string Code, string Name, bool? IsActive);
public record StateDto(int StateId, int CountryId, string Name, bool? IsActive);
public record TimeZoneDto(int TimeZoneId, string Name, string? UtcOffset, bool? IsActive);

public record TenantAddressDto(
    long AddressId,
    int TenantId,
    string FullName,
    string Line1,
    string? Line2,
    string? Landmark,
    string Email,
    string Phone,
    int CountryId,
    int StateId,
    string Town,
    string Pincode);

public record TenantUserDto(
    long UserId,
    int TenantId,
    long? EmployeeId,
    string FirstName,
    string? LastName,
    string DisplayName,
    string UserName,
    string? Phone,
    int? CountryId,
    int? TimeZoneId,
    bool IsAdmin,
    bool? IsActive,
    bool IsEmailVerified,
    DateTime CreatedOn);

public record TenantDetailDto(
    int TenantId,
    int TenantTypeId,
    Guid TenantGuid,
    string? Organization,
    string ContactName,
    string? Phone,
    string Email,
    int CountryId,
    string Dbserver,
    string Dbname,
    string Dbusername,
    bool? IsActive,
    IReadOnlyList<TenantAddressDto> Addresses,
    IReadOnlyList<TenantUserDto> Users);

public class CreateTenantRequest
{
    [Range(1, int.MaxValue)]
    public int TenantTypeId { get; set; }

    [Required, MaxLength(200)]
    public string? Organization { get; set; }

    [Required, MaxLength(160)]
    public string? ContactName { get; set; }

    [MaxLength(30)]
    public string? Phone { get; set; }

    [Required, EmailAddress, MaxLength(200)]
    public string? Email { get; set; }

    [Range(1, int.MaxValue)]
    public int CountryId { get; set; }

    [Required, MaxLength(200)]
    public string? Dbserver { get; set; }

    [Required, MaxLength(200)]
    public string? Dbname { get; set; }

    [Required, MaxLength(100)]
    public string? Dbusername { get; set; }

    [Required, MaxLength(200)]
    public string? Dbpassword { get; set; }

    public bool? IsActive { get; set; } = true;
}

public class CreateTenantAddressRequest
{
    [Required, MaxLength(160)] public string? FullName { get; set; }
    [Required, MaxLength(300)] public string? Line1 { get; set; }
    [MaxLength(300)] public string? Line2 { get; set; }
    [MaxLength(160)] public string? Landmark { get; set; }
    [Required, EmailAddress, MaxLength(200)] public string? Email { get; set; }
    [Required, MaxLength(30)] public string? Phone { get; set; }
    [Range(1, int.MaxValue)] public int CountryId { get; set; }
    [Range(1, int.MaxValue)] public int StateId { get; set; }
    [Required, MaxLength(120)] public string? Town { get; set; }
    [Required, MaxLength(20)] public string? Pincode { get; set; }
}

public class CreateTenantUserRequest
{
    [Required, MaxLength(120)] public string? FirstName { get; set; }
    [MaxLength(120)] public string? LastName { get; set; }
    [Required, MaxLength(180)] public string? DisplayName { get; set; }
    [Required, MaxLength(120)] public string? UserName { get; set; }
    [MaxLength(500)] public string? Password { get; set; }
    [MaxLength(30)] public string? Phone { get; set; }
    public int? CountryId { get; set; }
    public int? TimeZoneId { get; set; }
    public long? EmployeeId { get; set; }
    public bool IsAdmin { get; set; }
    public bool? IsActive { get; set; } = true;
    public bool IsEmailVerified { get; set; } = false;
}
