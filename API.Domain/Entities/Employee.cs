namespace API.Models;

public partial class Employee
{
    public long EmpId { get; set; }
    public string EmpCode { get; set; } = null!;
    public string FirstName { get; set; } = null!;
    public string? LastName { get; set; }
    public byte[]? Photo { get; set; }
    public string Gender { get; set; } = null!;
    public DateTime Dob { get; set; }
    public string PrimaryEmail { get; set; } = null!;
    public string? AlterEmail { get; set; }
    public string? PrimaryPhone { get; set; }
    public string? AlterPhone { get; set; }
    public int DesignationId { get; set; }
    public int DepartmentId { get; set; }
    public int LocationId { get; set; }
    public string Password { get; set; } = string.Empty;
    public string ConfirmPassword { get; set; } = string.Empty;
    public string AddressLine1 { get; set; } = null!;
    public string? AddressLine2 { get; set; }
    public int? CountryId { get; set; }
    public int? StateId { get; set; }
    public string? District { get; set; }
    public string? ZipCode { get; set; }
    public int? TimeZoneId { get; set; }
    public bool? IsActive { get; set; }
    public bool IsAppUser { get; set; }
    public long? CreatedBy { get; set; }
    public DateTime CreatedOn { get; set; }
    public long? ModifiedBy { get; set; }
    public DateTime? ModifiedOn { get; set; }

    public virtual AddressCountry? Country { get; set; }
    public virtual User? CreatedByNavigation { get; set; }
    public virtual Department Department { get; set; } = null!;
    public virtual Designation Designation { get; set; } = null!;
    public virtual Location Location { get; set; } = null!;
    public virtual User? ModifiedByNavigation { get; set; }
    public virtual AddressState? State { get; set; }
    public virtual TimeZone? TimeZone { get; set; }
    public virtual ICollection<AssignLicense> AssignLicenses { get; } = new List<AssignLicense>();
    public virtual ICollection<TenantUser> TenantUsers { get; } = new List<TenantUser>();
    public virtual ICollection<OrganizationGroupMember> OrganizationGroupMembers { get; } = new List<OrganizationGroupMember>();
}
