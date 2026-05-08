namespace API.Models;

public partial class TenantType
{
    public int TenantTypeId { get; set; }

    public string Code { get; set; } = null!;

    public string Name { get; set; } = null!;

    public bool? IsActive { get; set; }

    public virtual ICollection<Tenant> Tenants { get; } = new List<Tenant>();
}
