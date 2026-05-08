namespace API.Models;

public class AddressState
{
    public int Id { get; set; }
    public int CountryId { get; set; }
    public AddressCountry? Country { get; set; }
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}
