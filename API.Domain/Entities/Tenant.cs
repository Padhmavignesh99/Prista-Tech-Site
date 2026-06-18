namespace API.Models;

public partial class Tenant
{
    public int TenantId { get; set; }

    public int TenantTypeId { get; set; }

    public Guid TenantGuid { get; set; }

    public string? Organization { get; set; }

    public string ContactName { get; set; } = null!;

    public string? Phone { get; set; }

    public string Email { get; set; } = null!;

    public int CountryId { get; set; }

    public string Dbserver { get; set; } = null!;

    public string Dbname { get; set; } = null!;

    public string Dbusername { get; set; } = null!;

    public string Dbpassword { get; set; } = null!;

    public bool? IsActive { get; set; }

    // Backward-compatibility with existing project data.
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public virtual AddressCountry Country { get; set; } = null!;

    public virtual ICollection<Subscription> Subscriptions { get; } = new List<Subscription>();

    public virtual ICollection<TenantAddress> TenantAddresses { get; } = new List<TenantAddress>();

    public virtual TenantType TenantType { get; set; } = null!;

    public virtual ICollection<TenantUser> TenantUsers { get; } = new List<TenantUser>();
    public virtual ICollection<OrganizationGroup> OrganizationGroups { get; } = new List<OrganizationGroup>();
}
