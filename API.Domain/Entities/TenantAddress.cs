namespace API.Models;

public partial class TenantAddress
{
    public long AddressId { get; set; }

    public int TenantId { get; set; }

    public string FullName { get; set; } = null!;

    public string Line1 { get; set; } = null!;

    public string? Line2 { get; set; }

    public string? Landmark { get; set; }

    public string Email { get; set; } = null!;

    public string Phone { get; set; } = null!;

    public int CountryId { get; set; }

    public int StateId { get; set; }

    public string Town { get; set; } = null!;

    public string Pincode { get; set; } = null!;

    public virtual AddressCountry Country { get; set; } = null!;

    public virtual AddressState State { get; set; } = null!;

    public virtual Tenant Tenant { get; set; } = null!;
}
