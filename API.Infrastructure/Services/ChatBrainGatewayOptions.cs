namespace API.Services;

public sealed class ChatBrainGatewayOptions
{
    public const string SectionName = "ChatBrainGateway";
    public bool Enabled { get; set; }
    public string BaseUrl { get; set; } = "https://api.openai.com/v1";
    public string ApiKey { get; set; } = string.Empty;
    public string DefaultModel { get; set; } = "gpt-5-mini";
    public string[] AllowedModels { get; set; } = ["gpt-5-mini"];
    public string[] ImageCapableModels { get; set; } = ["gpt-5-mini"];
    public string[] FileCapableModels { get; set; } = ["gpt-5-mini"];
    public string[] WebSearchModels { get; set; } = ["gpt-5-mini"];
    public string[] ImageGenerationModels { get; set; } = ["gpt-5-mini"];
    public string ImageModel { get; set; } = "gpt-image-1";
    public bool WebSearchEnabled { get; set; } = true;
    public bool ImageGenerationEnabled { get; set; } = true;
    public int TimeoutSeconds { get; set; } = 180;
    public int MaxPromptCharacters { get; set; } = 32000;
    public int MaxAttachments { get; set; } = 5;
    public long MaxAttachmentBytes { get; set; } = 50L * 1024 * 1024;
    public int MaxOutputTokens { get; set; } = 4000;
    public int RequestsPerHour { get; set; } = 30;
}
