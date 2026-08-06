namespace API.Services;

public sealed class WorkspaceMeetingGatewayOptions
{
    public const string SectionName = "WorkspaceMeetingGateway";
    public string BaseUrl { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public string PublicAppBaseUrl { get; set; } = string.Empty;
    public bool DialInEnabled { get; set; }
    public bool LiveStreamingEnabled { get; set; }
}
