namespace API.Presentation.Mcp;

public sealed class PurchasedAppOptions
{
    public const string SectionName = "PurchasedApps";
    public string Issuer { get; set; } = "PristaTech";
    public string FrontendOrigin { get; set; } = "http://localhost:4200";
    public List<PurchasedAppConnectorOptions> Connectors { get; set; } = [];

    public static Uri Origin(string value)
    {
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri) || uri.UserInfo.Length != 0 ||
            uri.AbsolutePath != "/" || uri.Query.Length != 0 || uri.Fragment.Length != 0 ||
            !(uri.Scheme == "https" || uri.Scheme == "http" && uri.IsLoopback))
            throw new InvalidOperationException("Connector origins must be HTTPS or HTTP loopback origins without paths or credentials.");
        return uri;
    }
}

public sealed class PurchasedAppConnectorOptions
{
    public int SoftwareAppId { get; set; }
    public string Adapter { get; set; } = "maintenance";
    public string ApiOrigin { get; set; } = "http://localhost:5000";
    public string FrontendOrigin { get; set; } = "http://localhost:4600";
    // A configuration key such as PurchasedAppSecrets:Maintenance, never the secret itself.
    public string SecretReference { get; set; } = "PurchasedAppSecrets:Maintenance";
    public bool Enabled { get; set; }
    // Enable only after the destination implements automatic exchange and session checks.
    public bool SsoEnabled { get; set; }
}
