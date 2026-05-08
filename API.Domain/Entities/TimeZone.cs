namespace API.Models;

public partial class TimeZone
{
    public int TimeZoneId { get; set; }
    public string Name { get; set; } = null!;
    public string? UtcOffset { get; set; }
    public bool? IsActive { get; set; }

    public virtual ICollection<Employee> Employees { get; } = new List<Employee>();
    public virtual ICollection<TenantUser> TenantUsers { get; } = new List<TenantUser>();
}
