namespace API.Services;

public sealed class WorkspaceImageGenerationGatewayOptions
{
    public const string SectionName = "WorkspaceImageGenerationGateway";
    public string BaseUrl { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public bool Enabled { get; set; }
}
