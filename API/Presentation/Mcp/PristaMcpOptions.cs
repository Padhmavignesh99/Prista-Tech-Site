namespace API.Presentation.Mcp;

public sealed class PristaMcpOptions
{
    public const string SectionName = "ApplicationMcp";
    public bool Enabled { get; set; } = true;
    public string InternalApiBaseUrl { get; set; } = "http://127.0.0.1:5200";
    public int TimeoutSeconds { get; set; } = 55;
    public int MaxResultBytes { get; set; } = 262144;

    public Uri InternalOrigin()
    {
        if (!Uri.TryCreate(InternalApiBaseUrl, UriKind.Absolute, out var uri) ||
            uri.AbsolutePath != "/" || uri.Query.Length != 0 || uri.Fragment.Length != 0 ||
            uri.UserInfo.Length != 0 || (uri.Scheme != "https" && !(uri.Scheme == "http" && uri.IsLoopback)))
            throw new InvalidOperationException("ApplicationMcp:InternalApiBaseUrl must be an HTTPS origin or HTTP loopback origin.");
        return uri;
    }
}
