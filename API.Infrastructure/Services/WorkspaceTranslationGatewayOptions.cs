namespace API.Services;

public sealed class WorkspaceTranslationGatewayOptions
{
    public const string SectionName = "WorkspaceTranslationGateway";
    public string BaseUrl { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public bool Enabled { get; set; }
}
