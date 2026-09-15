namespace API.Models;

public class UserAddress
{
    public int Id { get; set; }
    public long UserId { get; set; }
    public TenantUser? User { get; set; }
    public string AddressLine { get; set; } = string.Empty;
    public string Area { get; set; } = string.Empty;
    public string Landmark { get; set; } = string.Empty;
    public int CountryId { get; set; }
    public AddressCountry? Country { get; set; }
    public string CountryName { get; set; } = string.Empty;
    public int StateId { get; set; }
    public AddressState? State { get; set; }
    public string StateName { get; set; } = string.Empty;
    public string Pincode { get; set; } = string.Empty;
    public bool IsDefault { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}
