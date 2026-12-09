namespace API.Services;

public sealed class EmailNotConfiguredException() : InvalidOperationException(
    "EmailSettings is not configured (SmtpServer/From/Username/Password). See API/EMAIL_SETUP.md.");
