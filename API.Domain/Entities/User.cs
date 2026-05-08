namespace API.Models;

public partial class User
{
    public long UserId { get; set; }
    public long TenantUserId { get; set; }
    public string FirstName { get; set; } = null!;
    public string? LastName { get; set; }
    public bool? IsActive { get; set; }
    public long? CreatedBy { get; set; }
    public DateTime CreatedOn { get; set; }

    public virtual ICollection<Device> Devices { get; } = new List<Device>();
    public virtual ICollection<Employee> EmployeeCreatedByNavigations { get; } = new List<Employee>();
    public virtual ICollection<Employee> EmployeeModifiedByNavigations { get; } = new List<Employee>();
    public virtual ICollection<Variable> Variables { get; } = new List<Variable>();
}

