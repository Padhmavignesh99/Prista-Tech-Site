namespace API.DTOs;

public record DepartmentDto(int DepartmentId, string Name, bool? IsActive);
public record DesignationDto(int DesignationId, string Name, bool? IsActive);
public record LocationDto(int LocationId, string Name, string AddressLine1, string? City, bool? IsActive);
public record SiteDto(int SiteId, string Name, string AddressLine1, string? City, bool? IsActive);
public record OrgUserDto(long UserId, long TenantUserId, string FirstName, string? LastName, bool? IsActive);
public record DeviceDto(int DeviceId, string Name, Guid Uid, bool? IsActive, long CreatedBy);
public record VariableDto(int VariableId, int DeviceId, string Name, bool? IsActive, long CreatedBy);
public record EmployeeDto(
    long EmpId,
    string EmpCode,
    string FirstName,
    string? LastName,
    string PrimaryEmail,
    int DepartmentId,
    int DesignationId,
    int SiteId,
    string Password,
    string ConfirmPassword,
    bool? IsActive);
public record AssignLicenseDto(
    long AssignLicenseId,
    long EmpId,
    long SubscriptionId,
    bool? IsActive,
    DateTime AssignedOn,
    int AllowedLicenses,
    int AssignedLicenses,
    int RemainingLicenses);

public class UpsertDepartmentRequest
{
    public string Name { get; set; } = string.Empty;
    public bool? IsActive { get; set; } = true;
}

public class UpsertDesignationRequest
{
    public string Name { get; set; } = string.Empty;
    public bool? IsActive { get; set; } = true;
}

public class UpsertSiteRequest
{
    public string Name { get; set; } = string.Empty;
    public string AddressLine1 { get; set; } = string.Empty;
    public string? City { get; set; }
    public bool? IsActive { get; set; } = true;
}

public class UpsertEmployeeRequest
{
    public string EmpCode { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string? LastName { get; set; }
    public string PrimaryEmail { get; set; } = string.Empty;
    public string Gender { get; set; } = "Unknown";
    public DateTime Dob { get; set; } = DateTime.UtcNow.Date;
    public int DesignationId { get; set; }
    public int DepartmentId { get; set; }
    public int SiteId { get; set; }
    public string Password { get; set; } = string.Empty;
    public string ConfirmPassword { get; set; } = string.Empty;
    public string AddressLine1 { get; set; } = "NA";
    public bool? IsActive { get; set; } = true;
}

public class UpsertAssignLicenseRequest
{
    public long EmpId { get; set; }
    public long SubscriptionId { get; set; }
    public bool? IsActive { get; set; } = true;
}
