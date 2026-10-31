namespace API.Services;

public sealed class ChatBrainGatewayOptions
{
    public const string SectionName = "ChatBrainGateway";
    public bool Enabled { get; set; }
    public string BaseUrl { get; set; } = "https://api.deepseek.com";
    public string ApiKey { get; set; } = string.Empty;
    public string DefaultModel { get; set; } = "deepseek-flash";
    public string[] AllowedModels { get; set; } = ["deepseek-flash", "deepseek-v4-pro"];
    public string[] ImageCapableModels { get; set; } = ["deepseek-flash"];
    public string[] FileCapableModels { get; set; } = [];
    public string[] WebSearchModels { get; set; } = ["deepseek-v4-pro"];
    public string[] ImageGenerationModels { get; set; } = [];
    public string ImageModel { get; set; } = string.Empty;
    public bool WebSearchEnabled { get; set; } = true;
    public bool ImageGenerationEnabled { get; set; }
    public string ReasoningEffort { get; set; } = "high";
    public int TimeoutSeconds { get; set; } = 180;
    public int MaxPromptCharacters { get; set; } = 32000;
    public int MaxAttachments { get; set; } = 5;
    public long MaxAttachmentBytes { get; set; } = 32L * 1024 * 1024;
    public int MaxOutputTokens { get; set; } = 4000;
    public int RequestsPerHour { get; set; } = 30;
}
