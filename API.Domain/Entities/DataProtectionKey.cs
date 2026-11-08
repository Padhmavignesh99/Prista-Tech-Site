namespace API.Models;

public sealed class DataProtectionKey
{
    public Guid DataProtectionKeyId { get; set; }
    public string FriendlyName { get; set; } = "";
    public string Xml { get; set; } = "";
}
