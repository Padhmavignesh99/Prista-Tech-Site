namespace API.Services;

public sealed class WorkspacePushGatewayOptions
{
    public const string SectionName = "WorkspacePushGateway";
    public bool Enabled { get; set; }
    public string BaseUrl { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
}
