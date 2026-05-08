namespace API.Models;

public partial class Department
{
    public int DepartmentId { get; set; }
    public string Name { get; set; } = null!;
    public bool? IsActive { get; set; }

    public virtual ICollection<Employee> Employees { get; } = new List<Employee>();
}

