namespace API.Models;

public partial class Designation
{
    public int DesignationId { get; set; }
    public string Name { get; set; } = null!;
    public bool? IsActive { get; set; }

    public virtual ICollection<Employee> Employees { get; } = new List<Employee>();
}

