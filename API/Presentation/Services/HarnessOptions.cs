namespace API.Services;

public sealed class HarnessOptions
{
    public const string SectionName = "DeepSeekHarness";
    public bool Enabled { get; set; } = true;
    public string GatewayUrl { get; set; } = "http://localhost:5300";
    public string[] ParentOrigins { get; set; } = ["http://localhost:4200", "http://127.0.0.1:4200"];
    public string NodeExecutable { get; set; } = "node";
    public string RuntimeScript { get; set; } = "../tools/deepseek-harness/node_modules/@deepseek-ai/dsh/lib/bin.js";
    public string DataDirectory { get; set; } = "App_Data/harness";
    public int IdleMinutes { get; set; } = 30;
    public int StartupSeconds { get; set; } = 120;
    public int MaxProcesses { get; set; } = 8;
}
