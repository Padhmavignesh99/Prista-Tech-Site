namespace API.Models;

public partial class Location
{
    public int LocationId { get; set; }
    public string Name { get; set; } = null!;
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string AddressLine1 { get; set; } = null!;
    public string? AddressLine2 { get; set; }
    public string? City { get; set; }
    public int? StateId { get; set; }
    public int? CountryId { get; set; }
    public string? ZipCode { get; set; }
    public string? Fax { get; set; }
    public bool? IsActive { get; set; }

    public virtual AddressCountry? Country { get; set; }
    public virtual ICollection<Employee> Employees { get; } = new List<Employee>();
    public virtual AddressState? State { get; set; }
}
