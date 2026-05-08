namespace API.Services;

public class EmailSettingsOptions
{
    public const string SectionName = "EmailSettings";

    public string From { get; set; } = string.Empty;
    public string SmtpServer { get; set; } = string.Empty;
    public int Port { get; set; } = 587;
    public bool EnableSsl { get; set; } = true;
    public string? Username { get; set; }
    public string? Password { get; set; }
    public string FromName { get; set; } = "Prista Tech";
}
