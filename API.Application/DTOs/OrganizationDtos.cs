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
    long? TenantUserId,
    string EmpCode,
    string FirstName,
    string? LastName,
    string PrimaryEmail,
    int DepartmentId,
    int DesignationId,
    int SiteId,
    string Password,
    string ConfirmPassword,
    string? ProfileImageDataUrl,
    bool? IsActive);
public record AssignLicenseDto(
    long AssignLicenseId,
    long TenantUserId,
    long? EmpId,
    long SubscriptionId,
    bool? IsActive,
    DateTime AssignedOn,
    int? GroupId,
    int AllowedLicenses,
    int AssignedLicenses,
    int RemainingLicenses,
    string? EmpCode,
    string? EmployeeName,
    string? EmployeeEmail,
    string? ProductTitle,
    string? PlanType,
    string? LicenseBundleName);
public record GroupLicenseAssignResultDto(
    int GroupId,
    string GroupName,
    long SubscriptionId,
    int RequestedUsers,
    int AssignedUsers,
    int SkippedUsers,
    int RemainingLicenses);
public record AssignLicensePageDataDto(
    IReadOnlyList<GroupDto> Groups,
    IReadOnlyList<EmployeeDto> Members,
    IReadOnlyList<SubscriptionResponseDto> Licenses,
    IReadOnlyList<AssignLicenseDto> Assignments,
    DateTime GeneratedAtUtc);
public record GroupMemberUserDto(long EmployeeId, long TenantUserId);
public record GroupDto(
    int GroupId,
    string Name,
    string About,
    string Privacy,
    string? Color,
    string? GroupPhotoDataUrl,
    bool RequireAdminApproval,
    bool MuteByDefault,
    bool? IsActive,
    long CreatedByUserId,
    List<long> AdminEmployeeIds,
    List<long> MemberEmployeeIds,
    List<long> MemberTenantUserIds,
    List<long> PendingInviteEmployeeIds,
    int EmployeeCount,
    int PendingInvites,
    bool CanManageMembers,
    List<GroupMemberUserDto>? MemberUsers = null,
    DateTime? LastActivityAtUtc = null,
    int? ParentOrganizationGroupId = null,
    DateTime? MemberJoinedAtUtc = null,
    string MessagePermission = "all-members",
    string? LastMessagePreview = null,
    long? OwnerUserId = null,
    DateTime? CreatedOnUtc = null,
    int UnreadCount = 0);
public record GroupInviteDto(
    long UserInviteId,
    int GroupId,
    string GroupName,
    string Email,
    DateTime CreatedOn,
    bool IsAccepted,
    string InvitedBy);
public class UpsertDepartmentRequest
{
    public string Name { get; set; } = string.Empty;
    public bool? IsActive { get; set; } = true;
}

public class CreateGroupRequest
{
    public string Name { get; set; } = string.Empty;
    public string About { get; set; } = string.Empty;
    public bool? IsActive { get; set; } = true;
    public List<long> MemberEmployeeIds { get; set; } = new();
    public List<long> AdminEmployeeIds { get; set; } = new();
    public bool RequireAdminApproval { get; set; } = true;
    public bool MuteByDefault { get; set; } = false;
    public string MessagePermission { get; set; } = "all-members";
    public string Privacy { get; set; } = "closed";
    public string? Color { get; set; }
    public string? GroupPhotoDataUrl { get; set; }
    public int? ParentOrganizationGroupId { get; set; }
}

public class UpdateGroupRequest
{
    public string Name { get; set; } = string.Empty;
    public string About { get; set; } = string.Empty;
    public bool? IsActive { get; set; } = true;
    public List<long> AdminEmployeeIds { get; set; } = new();
    public bool RequireAdminApproval { get; set; } = true;
    public bool MuteByDefault { get; set; } = false;
    public string? MessagePermission { get; set; }
    public string Privacy { get; set; } = "closed";
    public string? Color { get; set; }
    public string? GroupPhotoDataUrl { get; set; }
    public int? ParentOrganizationGroupId { get; set; }
}

public class AddGroupMembersRequest
{
    public List<long> EmployeeIds { get; set; } = new();
    public List<long> AdminEmployeeIds { get; set; } = new();
    public bool? IsMuted { get; set; }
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
    public long TenantUserId { get; set; }
    public long? EmpId { get; set; }
    public long SubscriptionId { get; set; }
    public int? GroupId { get; set; }
    public bool? IsActive { get; set; } = true;
}

public class GroupLicenseAssignRequest
{
    public int GroupId { get; set; }
    public long SubscriptionId { get; set; }
    public bool? IsActive { get; set; } = true;
    public bool IncludeInactiveEmployees { get; set; } = false;
}

public class CreateGroupInviteRequest
{
    public string Email { get; set; } = string.Empty;
    public long? EmployeeId { get; set; }
    public long? TenantUserId { get; set; }
}

public class BusinessAccessRequest
{
    public string CompanyName { get; set; } = string.Empty;
    public string ContactName { get; set; } = string.Empty;
    public string WorkEmail { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string TeamSize { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
}
