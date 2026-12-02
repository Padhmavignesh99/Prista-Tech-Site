using System.Net;
using System.Net.Sockets;
using System.Text;
using API.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using MimeKit;
using Xunit;

namespace API.IntegrationTests;

public sealed class SmtpEmailSenderTests
{
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Sender_delivers_multipart_email_and_recovers_from_temporary_rejection(bool rejectFirstAttempt)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(20));
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        var port = ((IPEndPoint)listener.LocalEndpoint).Port;
        var expectedAttempts = rejectFirstAttempt ? 2 : 1;
        var envelopes = new List<string>();
        var messages = new List<string>();
        var server = Task.Run(async () =>
        {
            for (var attempt = 1; attempt <= expectedAttempts; attempt++)
            {
                using var client = await listener.AcceptTcpClientAsync(timeout.Token);
                await using var stream = client.GetStream();
                using var reader = new StreamReader(stream, Encoding.ASCII, leaveOpen: true);
                await using var writer = new StreamWriter(stream, Encoding.ASCII, leaveOpen: true)
                { NewLine = "\r\n", AutoFlush = true };
                await writer.WriteLineAsync("220 localhost SMTP test server");
                while (await reader.ReadLineAsync(timeout.Token) is { } line)
                {
                    if (line.StartsWith("EHLO", StringComparison.Ordinal))
                    {
                        await writer.WriteLineAsync("250-localhost");
                        await writer.WriteLineAsync("250 AUTH PLAIN");
                    }
                    else if (line.StartsWith("AUTH PLAIN", StringComparison.Ordinal))
                        await writer.WriteLineAsync("235 2.7.0 Authenticated");
                    else if (line.StartsWith("MAIL FROM:", StringComparison.Ordinal))
                        await writer.WriteLineAsync("250 2.1.0 Sender accepted");
                    else if (line.StartsWith("RCPT TO:", StringComparison.Ordinal))
                    {
                        envelopes.Add(line);
                        await writer.WriteLineAsync("250 2.1.5 Recipient accepted");
                    }
                    else if (line == "DATA")
                    {
                        if (rejectFirstAttempt && attempt == 1)
                        {
                            await writer.WriteLineAsync("451 4.3.0 Temporary failure");
                            break;
                        }
                        await writer.WriteLineAsync("354 Send message, ending with a dot");
                        var body = new StringBuilder();
                        while (await reader.ReadLineAsync(timeout.Token) is { } bodyLine && bodyLine != ".")
                            body.AppendLine(bodyLine.StartsWith("..", StringComparison.Ordinal) ? bodyLine[1..] : bodyLine);
                        messages.Add(body.ToString());
                        await writer.WriteLineAsync("250 2.0.0 Message accepted");
                    }
                    else if (line == "QUIT")
                    {
                        // Simulate cleanup failing after SMTP has accepted the email.
                        await writer.WriteLineAsync("500 Disconnect command failed");
                        break;
                    }
                    else if (line == "RSET")
                        await writer.WriteLineAsync("250 Reset");
                    else throw new InvalidOperationException("Unexpected SMTP command.");
                }
            }
        }, timeout.Token);

        var sender = new SmtpEmailSender(Options.Create(new EmailSettingsOptions
        {
            SmtpServer = "127.0.0.1", Port = port, EnableSsl = false,
            From = "sender@example.test", Username = "test-user", Password = "test-password"
        }), NullLogger<SmtpEmailSender>.Instance);
        await sender.SendAsync(new EmailMessage("customer@example.test", "Welcome to PristaTech",
            "<p>Hello Alice</p>", "Hello Alice", "Alice"), timeout.Token);
        await server.WaitAsync(timeout.Token);

        Assert.Equal(expectedAttempts, envelopes.Count);
        Assert.All(envelopes, envelope => Assert.Contains("customer@example.test", envelope));
        var rawMessage = Assert.Single(messages);
        using var messageStream = new MemoryStream(Encoding.ASCII.GetBytes(rawMessage));
        var message = MimeMessage.Load(messageStream);
        Assert.Equal("Welcome to PristaTech", message.Subject);
        Assert.Equal("sender@example.test", Assert.Single(message.From.Mailboxes).Address);
        Assert.Equal("customer@example.test", Assert.Single(message.To.Mailboxes).Address);
        Assert.Contains("Hello Alice", message.TextBody);
        Assert.Contains("<p>Hello Alice</p>", message.HtmlBody);
    }
}
