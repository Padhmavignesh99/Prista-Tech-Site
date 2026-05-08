using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MimeKit;

namespace API.Services;

public class SmtpEmailSender(IOptions<EmailSettingsOptions> options, ILogger<SmtpEmailSender> logger) : IEmailSender
{
    private readonly EmailSettingsOptions _options = options.Value;

    public async Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(message.ToEmail))
        {
            throw new InvalidOperationException("Email recipient is missing.");
        }

        if (string.IsNullOrWhiteSpace(_options.SmtpServer) ||
            string.IsNullOrWhiteSpace(_options.From) ||
            string.IsNullOrWhiteSpace(_options.Username) ||
            string.IsNullOrWhiteSpace(_options.Password))
        {
            throw new InvalidOperationException("EmailSettings is not configured (SmtpServer/From/Username/Password).");
        }

        var mime = new MimeMessage();
        mime.From.Add(new MailboxAddress(_options.FromName, _options.From));
        mime.To.Add(new MailboxAddress(message.ToName ?? string.Empty, message.ToEmail));
        mime.Subject = message.Subject;
        mime.Body = new BodyBuilder { HtmlBody = message.HtmlBody, TextBody = message.TextBody }.ToMessageBody();

        var secureSocket = GetSecureSocketOptions(_options.Port, _options.EnableSsl);

        using var smtp = new MailKit.Net.Smtp.SmtpClient();
        smtp.Timeout = 30_000;

        try
        {
            logger.LogInformation("Sending email via SMTP {SmtpServer}:{Port} to {ToEmail}.", _options.SmtpServer, _options.Port, message.ToEmail);
            await smtp.ConnectAsync(_options.SmtpServer, _options.Port, secureSocket, cancellationToken);
            await smtp.AuthenticateAsync(_options.Username, _options.Password, cancellationToken);

            await smtp.SendAsync(mime, cancellationToken);
            logger.LogInformation("Email sent to {ToEmail}.", message.ToEmail);
        }
        finally
        {
            if (smtp.IsConnected)
            {
                await smtp.DisconnectAsync(true, cancellationToken);
            }
        }
    }

    private static SecureSocketOptions GetSecureSocketOptions(int port, bool enableSsl)
    {
        if (!enableSsl)
        {
            return SecureSocketOptions.None;
        }

        // Gmail: 465 = implicit SSL, 587 = STARTTLS.
        if (port == 465)
        {
            return SecureSocketOptions.SslOnConnect;
        }

        return SecureSocketOptions.StartTls;
    }
}
