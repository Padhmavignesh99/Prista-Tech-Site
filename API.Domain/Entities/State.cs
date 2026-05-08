namespace API.Models;

public partial class State
{
    public int StateId { get; set; }
    public int CountryId { get; set; }
    public string Name { get; set; } = null!;
    public bool? IsActive { get; set; }

    public virtual Country Country { get; set; } = null!;
    public virtual ICollection<TenantAddress> TenantAddresses { get; } = new List<TenantAddress>();
}
