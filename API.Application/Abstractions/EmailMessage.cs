namespace API.Services;

public record EmailMessage(
    string ToEmail,
    string Subject,
    string HtmlBody,
    string? TextBody = null,
    string? ToName = null);

