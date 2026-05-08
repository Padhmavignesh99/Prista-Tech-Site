namespace API.Models;

public partial class Country
{
    public int CountryId { get; set; }
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
    public bool? IsActive { get; set; }

    public virtual ICollection<State> States { get; } = new List<State>();
    public virtual ICollection<Tenant> Tenants { get; } = new List<Tenant>();
    public virtual ICollection<TenantAddress> TenantAddresses { get; } = new List<TenantAddress>();
    public virtual ICollection<TenantUser> TenantUsers { get; } = new List<TenantUser>();
}
