using System.Net;
using System.Text;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace API.Services;

public class UserEmailService(
    IBackgroundTaskQueue taskQueue,
    API.Data.AppDbContext dbContext) : IUserEmailService
{
    public void QueueWelcomeEmail(string toEmail, string? fullName = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeName = fullName?.Trim();

        var pending = new API.Models.OutboxMessage
        {
            Type = EmailRecoveryService.WelcomeEmailType,
            AggregateId = Guid.NewGuid().ToString(),
            PayloadJson = System.Text.Json.JsonSerializer.Serialize(new EmailMessage(
                safeEmail, "Welcome to PristaTech", BuildWelcomeHtml(safeEmail, safeName),
                BuildWelcomeText(safeEmail, safeName), safeName))
        };
        dbContext.OutboxMessages.Add(pending);
        dbContext.SaveChanges();
        var messageId = pending.Id;
        taskQueue.Queue((sp, ct) => sp.GetRequiredService<EmailRecoveryService>().SendWelcomeAsync(messageId, ct));
    }

    public void QueuePasswordResetEmail(string toEmail, string resetLink, string? fullName = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail) || string.IsNullOrWhiteSpace(resetLink))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeName = fullName?.Trim();
        var safeLink = resetLink.Trim();

        taskQueue.Queue(async (sp, ct) =>
        {
            var emailSender = sp.GetRequiredService<IEmailSender>();
            var innerLogger = sp.GetRequiredService<ILogger<UserEmailService>>();

            try
            {
                var subject = "Reset your PristaTech password";
                var html = BuildResetHtml(safeLink, safeName, safeEmail);
                var text = BuildResetText(safeLink, safeName, safeEmail);

                await emailSender.SendAsync(
                    new EmailMessage(
                        ToEmail: safeEmail,
                        Subject: subject,
                        HtmlBody: html,
                        TextBody: text,
                        ToName: safeName),
                    ct);
            }
            catch (Exception ex)
            {
                innerLogger.LogWarning("Failed sending reset email. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    public void QueuePasswordResetSuccessEmail(string toEmail, string? fullName = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeName = fullName?.Trim();

        taskQueue.Queue(async (sp, ct) =>
        {
            var emailSender = sp.GetRequiredService<IEmailSender>();
            var innerLogger = sp.GetRequiredService<ILogger<UserEmailService>>();

            try
            {
                var subject = "Your PristaTech password was changed";
                var html = BuildResetSuccessHtml(safeName, safeEmail);
                var text = BuildResetSuccessText(safeName, safeEmail);

                await emailSender.SendAsync(
                    new EmailMessage(
                        ToEmail: safeEmail,
                        Subject: subject,
                        HtmlBody: html,
                        TextBody: text,
                        ToName: safeName),
                    ct);
            }
            catch (Exception ex)
            {
                innerLogger.LogWarning("Failed sending reset-success email. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    public void QueueEmployeeCreatedEmail(string toEmail, string? fullName = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeName = fullName?.Trim();

        taskQueue.Queue(async (sp, ct) =>
        {
            var emailSender = sp.GetRequiredService<IEmailSender>();
            var innerLogger = sp.GetRequiredService<ILogger<UserEmailService>>();

            try
            {
                var subject = "Your employee account was created";
                var html = BuildEmployeeCreatedHtml(safeName, safeEmail);
                var text = BuildEmployeeCreatedText(safeName, safeEmail);

                await emailSender.SendAsync(
                    new EmailMessage(
                        ToEmail: safeEmail,
                        Subject: subject,
                        HtmlBody: html,
                        TextBody: text,
                        ToName: safeName),
                    ct);
            }
            catch (Exception ex)
            {
                innerLogger.LogWarning("Failed sending employee-created email. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    public void QueueFactorChangeNotice(string toEmail, bool enabled)
    {
        if (string.IsNullOrWhiteSpace(toEmail)) return;
        var action = enabled ? "enabled" : "disabled";
        var text = $"Two-step authentication was {action} on your PristaTech account. Your other devices were signed out. " +
            "If you did not make this change, reset your password and contact support immediately.";
        taskQueue.Queue(async (services, ct) =>
        {
            try
            {
                await services.GetRequiredService<IEmailSender>().SendAsync(new EmailMessage(
                    toEmail.Trim(), "PristaTech account security changed", $"<p>{text}</p>", text), ct);
            }
            catch (Exception ex)
            {
                services.GetRequiredService<ILogger<UserEmailService>>().LogWarning(
                    "Could not send factor change notice. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    public void QueueTwoFactorCodeEmail(string toEmail, string code, string? fullName = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail) || string.IsNullOrWhiteSpace(code))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeName = fullName?.Trim();
        var safeCode = code.Trim();

        taskQueue.Queue(async (sp, ct) =>
        {
            var emailSender = sp.GetRequiredService<IEmailSender>();
            var innerLogger = sp.GetRequiredService<ILogger<UserEmailService>>();

            try
            {
                var subject = "Your PristaTech verification code";
                var html = $"<div style=\"font-family:Arial,sans-serif\"><p>Hi {(string.IsNullOrWhiteSpace(safeName) ? "there" : WebUtility.HtmlEncode(safeName))},</p><p>Your verification code is <b style=\"font-size:18px\">{WebUtility.HtmlEncode(safeCode)}</b>.</p><p>This code expires in 10 minutes.</p></div>";
                var text = $"Your PristaTech verification code is {safeCode}. It expires in 10 minutes.";

                await emailSender.SendAsync(
                    new EmailMessage(
                        ToEmail: safeEmail,
                        Subject: subject,
                        HtmlBody: html,
                        TextBody: text,
                        ToName: safeName),
                    ct);
            }
            catch (Exception ex)
            {
                innerLogger.LogWarning("Failed sending 2FA code email. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    public void QueueEmployeeUpdatedEmail(string toEmail, string? fullName = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeName = fullName?.Trim();

        taskQueue.Queue(async (sp, ct) =>
        {
            var emailSender = sp.GetRequiredService<IEmailSender>();
            var innerLogger = sp.GetRequiredService<ILogger<UserEmailService>>();

            try
            {
                var subject = "Employee profile updated successfully";
                var html = BuildEmployeeUpdatedHtml(safeName, safeEmail);
                var text = BuildEmployeeUpdatedText(safeName, safeEmail);

                await emailSender.SendAsync(
                    new EmailMessage(
                        ToEmail: safeEmail,
                        Subject: subject,
                        HtmlBody: html,
                        TextBody: text,
                        ToName: safeName),
                    ct);
            }
            catch (Exception ex)
            {
                innerLogger.LogWarning("Failed sending employee-updated email. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    public void QueueGroupInviteEmail(string toEmail, string groupName, string? invitedBy = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail) || string.IsNullOrWhiteSpace(groupName))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeGroup = groupName.Trim();
        var safeInvitedBy = invitedBy?.Trim();

        taskQueue.Queue(async (sp, ct) =>
        {
            var emailSender = sp.GetRequiredService<IEmailSender>();
            var innerLogger = sp.GetRequiredService<ILogger<UserEmailService>>();

            try
            {
                var subject = $"Invitation to join {safeGroup}";
                var inviterLine = string.IsNullOrWhiteSpace(safeInvitedBy)
                    ? "A business admin"
                    : WebUtility.HtmlEncode(safeInvitedBy);
                var html = $"""
                    <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111">
                      <h2 style="margin:0 0 8px 0">Group invitation</h2>
                      <p style="margin:0 0 16px 0">{inviterLine} invited you to join <b>{WebUtility.HtmlEncode(safeGroup)}</b> on PristaTech.</p>
                      <p style="margin:0 0 16px 0">Login to your PristaTech account and open Account &gt; Groups to accept the invite.</p>
                      <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
                      <p style="margin:0;color:#666;font-size:12px">If you were not expecting this invitation, you can ignore this email.</p>
                    </div>
                    """;
                var text = $"{safeInvitedBy ?? "A business admin"} invited you to join {safeGroup} on PristaTech. Login and open Account > Groups to accept the invite.";

                await emailSender.SendAsync(
                    new EmailMessage(
                        ToEmail: safeEmail,
                        Subject: subject,
                        HtmlBody: html,
                        TextBody: text,
                        ToName: null),
                    ct);
            }
            catch (Exception ex)
            {
                innerLogger.LogWarning("Failed sending group invite email. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    public void QueueAccountBlockedEmail(string toEmail, string? fullName = null, string? reason = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeName = fullName?.Trim();
        var safeReason = string.IsNullOrWhiteSpace(reason)
            ? "Your PristaTech account was not used for more than 3 months."
            : reason.Trim();

        taskQueue.Queue(async (sp, ct) =>
        {
            var emailSender = sp.GetRequiredService<IEmailSender>();
            var innerLogger = sp.GetRequiredService<ILogger<UserEmailService>>();

            try
            {
                var subject = "Your PristaTech account is blocked";
                var html = BuildAccountBlockedHtml(safeName, safeEmail, safeReason);
                var text = BuildAccountBlockedText(safeName, safeEmail, safeReason);

                await emailSender.SendAsync(
                    new EmailMessage(
                        ToEmail: safeEmail,
                        Subject: subject,
                        HtmlBody: html,
                        TextBody: text,
                        ToName: safeName),
                    ct);
            }
            catch (Exception ex)
            {
                innerLogger.LogWarning("Failed sending account-blocked email. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    public void QueueAccountUnblockedEmail(string toEmail, string? fullName = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeName = fullName?.Trim();

        taskQueue.Queue(async (sp, ct) =>
        {
            var emailSender = sp.GetRequiredService<IEmailSender>();
            var innerLogger = sp.GetRequiredService<ILogger<UserEmailService>>();

            try
            {
                var subject = "Your PristaTech account is unblocked";
                var html = BuildAccountUnblockedHtml(safeName, safeEmail);
                var text = BuildAccountUnblockedText(safeName, safeEmail);

                await emailSender.SendAsync(
                    new EmailMessage(
                        ToEmail: safeEmail,
                        Subject: subject,
                        HtmlBody: html,
                        TextBody: text,
                        ToName: safeName),
                    ct);
            }
            catch (Exception ex)
            {
                innerLogger.LogWarning("Failed sending account-unblocked email. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    public void QueueAccountDeactivatedEmail(string toEmail, string? fullName = null, string? reason = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeName = fullName?.Trim();
        var safeReason = string.IsNullOrWhiteSpace(reason) ? "Account deactivated by request." : reason.Trim();

        taskQueue.Queue(async (sp, ct) =>
        {
            var emailSender = sp.GetRequiredService<IEmailSender>();
            var innerLogger = sp.GetRequiredService<ILogger<UserEmailService>>();

            try
            {
                var subject = "Your PristaTech account is deactivated";
                var html = BuildAccountDeactivatedHtml(safeName, safeEmail, safeReason);
                var text = BuildAccountDeactivatedText(safeName, safeEmail, safeReason);

                await emailSender.SendAsync(
                    new EmailMessage(
                        ToEmail: safeEmail,
                        Subject: subject,
                        HtmlBody: html,
                        TextBody: text,
                        ToName: safeName),
                    ct);
            }
            catch (Exception ex)
            {
                innerLogger.LogWarning("Failed sending account-deactivated email. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    public void QueueAccountDeletionScheduledEmail(string toEmail, string? fullName = null, string? reason = null, DateTime? deleteScheduledAtUtc = null)
    {
        if (string.IsNullOrWhiteSpace(toEmail))
        {
            return;
        }

        var safeEmail = toEmail.Trim();
        var safeName = fullName?.Trim();
        var safeReason = string.IsNullOrWhiteSpace(reason) ? "Account deletion requested." : reason.Trim();
        var scheduledAt = deleteScheduledAtUtc;

        taskQueue.Queue(async (sp, ct) =>
        {
            var emailSender = sp.GetRequiredService<IEmailSender>();
            var innerLogger = sp.GetRequiredService<ILogger<UserEmailService>>();

            try
            {
                var subject = "Your PristaTech account deletion is scheduled";
                var html = BuildAccountDeletionScheduledHtml(safeName, safeEmail, safeReason, scheduledAt);
                var text = BuildAccountDeletionScheduledText(safeName, safeEmail, safeReason, scheduledAt);

                await emailSender.SendAsync(
                    new EmailMessage(
                        ToEmail: safeEmail,
                        Subject: subject,
                        HtmlBody: html,
                        TextBody: text,
                        ToName: safeName),
                    ct);
            }
            catch (Exception ex)
            {
                innerLogger.LogWarning("Failed sending account-deletion email. Failure type {ErrorType}", ex.GetType().Name);
            }
        });
    }

    private static string BuildWelcomeText(string email, string? fullName)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : fullName.Trim();
        return $"Hi {name},\n\nYour PristaTech account ({email}) was created successfully.\n\nYou can now login and start shopping.\n\nThanks,\nPristaTech";
    }

    private static string BuildAccountBlockedText(string? fullName, string email, string reason)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : fullName.Trim();
        return $"Hi {name},\n\nYour PristaTech account ({email}) is blocked.\nReason: {reason}\n\nPlease contact the PristaTech team to unblock your account.\n\nThanks,\nPristaTech";
    }

    private static string BuildAccountBlockedHtml(string? fullName, string email, string reason)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : WebUtility.HtmlEncode(fullName.Trim());
        var safeEmail = WebUtility.HtmlEncode(email);
        var safeReason = WebUtility.HtmlEncode(reason);

        return $"""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111">
              <h2 style="margin:0 0 8px 0">Account blocked</h2>
              <p style="margin:0 0 16px 0">Hi {name},</p>
              <p style="margin:0 0 16px 0">Your PristaTech account (<b>{safeEmail}</b>) is currently blocked.</p>
              <p style="margin:0 0 16px 0"><b>Reason:</b> {safeReason}</p>
              <p style="margin:0 0 16px 0">Please contact the PristaTech team to unblock your account.</p>
              <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
              <p style="margin:0;color:#666;font-size:12px">This message was sent for account security.</p>
            </div>
            """;
    }

    private static string BuildAccountUnblockedText(string? fullName, string email)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : fullName.Trim();
        return $"Hi {name},\n\nYour PristaTech account ({email}) has been unblocked.\n\nYou can now login to your account again.\n\nThanks,\nPristaTech";
    }

    private static string BuildAccountUnblockedHtml(string? fullName, string email)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : WebUtility.HtmlEncode(fullName.Trim());
        var safeEmail = WebUtility.HtmlEncode(email);

        return $"""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111">
              <h2 style="margin:0 0 8px 0">Account unblocked</h2>
              <p style="margin:0 0 16px 0">Hi {name},</p>
              <p style="margin:0 0 16px 0">Your PristaTech account (<b>{safeEmail}</b>) has been unblocked.</p>
              <p style="margin:0 0 16px 0">You can now login to your account again.</p>
              <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
              <p style="margin:0;color:#666;font-size:12px">This message was sent for account security.</p>
            </div>
            """;
    }

    private static string BuildAccountDeactivatedText(string? fullName, string email, string reason)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : fullName.Trim();
        return $"Hi {name},\n\nYour PristaTech account ({email}) has been deactivated.\nReason: {reason}\n\nYou can reactivate your account by logging in again.\n\nThanks,\nPristaTech";
    }

    private static string BuildAccountDeactivatedHtml(string? fullName, string email, string reason)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : WebUtility.HtmlEncode(fullName.Trim());
        var safeEmail = WebUtility.HtmlEncode(email);
        var safeReason = WebUtility.HtmlEncode(reason);

        return $"""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111">
              <h2 style="margin:0 0 8px 0">Account deactivated</h2>
              <p style="margin:0 0 16px 0">Hi {name},</p>
              <p style="margin:0 0 16px 0">Your PristaTech account (<b>{safeEmail}</b>) has been deactivated.</p>
              <p style="margin:0 0 16px 0"><b>Reason:</b> {safeReason}</p>
              <p style="margin:0 0 16px 0">You can reactivate your account by logging in again.</p>
              <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
              <p style="margin:0;color:#666;font-size:12px">This message was sent for account security.</p>
            </div>
            """;
    }

    private static string BuildAccountDeletionScheduledText(string? fullName, string email, string reason, DateTime? deleteScheduledAtUtc)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : fullName.Trim();
        var scheduledLine = deleteScheduledAtUtc.HasValue
            ? $"\nScheduled deletion date (UTC): {deleteScheduledAtUtc.Value:dd MMM yyyy}"
            : string.Empty;
        return $"Hi {name},\n\nYour PristaTech account ({email}) is scheduled for deletion.\nReason: {reason}{scheduledLine}\n\nIf you log in before the scheduled deletion date, the deletion request will be cancelled and your account will stay active.\n\nThanks,\nPristaTech";
    }

    private static string BuildAccountDeletionScheduledHtml(string? fullName, string email, string reason, DateTime? deleteScheduledAtUtc)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : WebUtility.HtmlEncode(fullName.Trim());
        var safeEmail = WebUtility.HtmlEncode(email);
        var safeReason = WebUtility.HtmlEncode(reason);
        var scheduledLine = deleteScheduledAtUtc.HasValue
            ? $"<p style=\"margin:0 0 16px 0\"><b>Scheduled deletion date (UTC):</b> {WebUtility.HtmlEncode(deleteScheduledAtUtc.Value.ToString("dd MMM yyyy"))}</p>"
            : string.Empty;

        return $"""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111">
              <h2 style="margin:0 0 8px 0">Account deletion scheduled</h2>
              <p style="margin:0 0 16px 0">Hi {name},</p>
              <p style="margin:0 0 16px 0">Your PristaTech account (<b>{safeEmail}</b>) is scheduled for deletion.</p>
              <p style="margin:0 0 16px 0"><b>Reason:</b> {safeReason}</p>
              {scheduledLine}
              <p style="margin:0 0 16px 0">If you log in before the scheduled deletion date, the deletion request will be cancelled and your account will stay active.</p>
              <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
              <p style="margin:0;color:#666;font-size:12px">This message was sent for account security.</p>
            </div>
            """;
    }

    private static string BuildWelcomeHtml(string email, string? fullName)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : WebUtility.HtmlEncode(fullName.Trim());
        var safeEmail = WebUtility.HtmlEncode(email);

        var sb = new StringBuilder();
        sb.Append("""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111">
              <h2 style="margin:0 0 8px 0">Welcome to PristaTech</h2>
        """);

        sb.Append($"<p style=\"margin:0 0 16px 0\">Hi {name},</p>");
        sb.Append($"<p style=\"margin:0 0 16px 0\">Your account (<b>{safeEmail}</b>) was created successfully.</p>");
        sb.Append("""
              <p style="margin:0 0 16px 0">You can now login and start shopping.</p>
              <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
              <p style="margin:0;color:#666;font-size:12px">If you didn't create this account, please ignore this email.</p>
            </div>
        """);

        return sb.ToString();
    }

    private static string BuildResetText(string resetLink, string? fullName, string email)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : fullName.Trim();
        return $"Hi {name},\n\nA password reset was requested for {email}.\n\nUse the link below to set a new password:\n{resetLink}\n\nIf you did not request this, you can ignore this email.\n\nThanks,\nPristaTech";
    }

    private static string BuildResetHtml(string resetLink, string? fullName, string email)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : WebUtility.HtmlEncode(fullName.Trim());
        var safeEmail = WebUtility.HtmlEncode(email);
        var safeLink = WebUtility.HtmlEncode(resetLink);

        var sb = new StringBuilder();
        sb.Append("""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111">
              <h2 style="margin:0 0 8px 0">Reset your password</h2>
        """);

        sb.Append($"<p style=\"margin:0 0 16px 0\">Hi {name},</p>");
        sb.Append($"<p style=\"margin:0 0 16px 0\">We received a request to reset the password for <b>{safeEmail}</b>.</p>");
        sb.AppendLine("<p style=\"margin:0 0 16px 0\">Click the button below to choose a new password. This link will expire after use.</p>");
        sb.AppendLine("<p style=\"margin:0 0 24px 0\">");
        sb.AppendLine($"  <a href=\"{safeLink}\" style=\"background:#0b7acf;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;display:inline-block\">Reset Password</a>");
        sb.AppendLine("</p>");
        sb.AppendLine("<hr style=\"border:none;border-top:1px solid #eee;margin:16px 0\"/>");
        sb.AppendLine("<p style=\"margin:0;color:#666;font-size:12px\">If you didn't request a reset, you can ignore this email.</p>");
        sb.AppendLine("</div>");

        return sb.ToString();
    }

    private static string BuildResetSuccessText(string? fullName, string email)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : fullName.Trim();
        return $"Hi {name},\n\nYour PristaTech account ({email}) password was changed successfully.\nIf you didn't make this change, please reset your password again and contact support immediately.\n\nThanks,\nPristaTech";
    }

    private static string BuildResetSuccessHtml(string? fullName, string email)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : WebUtility.HtmlEncode(fullName.Trim());
        var safeEmail = WebUtility.HtmlEncode(email);

        var sb = new StringBuilder();
        sb.Append("""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111">
              <h2 style="margin:0 0 8px 0">Password changed</h2>
        """);

        sb.Append($"<p style=\"margin:0 0 16px 0\">Hi {name},</p>");
        sb.Append($"<p style=\"margin:0 0 16px 0\">Your PristaTech account (<b>{safeEmail}</b>) password was changed successfully.</p>");
        sb.AppendLine("<p style=\"margin:0 0 16px 0\">If you didn't make this change, please reset your password again and contact support immediately.</p>");
        sb.AppendLine("<hr style=\"border:none;border-top:1px solid #eee;margin:16px 0\"/>");
        sb.AppendLine("<p style=\"margin:0;color:#666;font-size:12px\">This message was sent for your security.</p>");
        sb.AppendLine("</div>");

        return sb.ToString();
    }

    private static string BuildEmployeeCreatedText(string? fullName, string email)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : fullName.Trim();
        return $"Hi {name},\n\nYour employee profile was created successfully.\nEmail: {email}\n\nUse the Forgot Password flow to securely set your account password before first sign in.\n\nThanks,\nPristaTech";
    }

    private static string BuildEmployeeCreatedHtml(string? fullName, string email)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : WebUtility.HtmlEncode(fullName.Trim());
        var safeEmail = WebUtility.HtmlEncode(email);

        var sb = new StringBuilder();
        sb.Append("""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111">
              <h2 style="margin:0 0 8px 0">Employee account created</h2>
        """);
        sb.Append($"<p style=\"margin:0 0 16px 0\">Hi {name},</p>");
        sb.Append("<p style=\"margin:0 0 16px 0\">Your employee user account was created successfully.</p>");
        sb.Append($"<p style=\"margin:0 0 8px 0\"><b>Email:</b> {safeEmail}</p>");
        sb.Append("<p style=\"margin:0 0 16px 0\">Use the Forgot Password flow to securely set your account password before first sign in.</p>");
        sb.Append("<hr style=\"border:none;border-top:1px solid #eee;margin:16px 0\"/>");
        sb.Append("<p style=\"margin:0;color:#666;font-size:12px\">If this account was not expected, contact your administrator.</p>");
        sb.Append("</div>");

        return sb.ToString();
    }

    private static string BuildEmployeeUpdatedText(string? fullName, string email)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : fullName.Trim();
        return $"Hi {name},\n\nYour employee user is updated successfully.\nAccount: {email}\n\nThanks,\nPristaTech";
    }

    private static string BuildEmployeeUpdatedHtml(string? fullName, string email)
    {
        var name = string.IsNullOrWhiteSpace(fullName) ? "there" : WebUtility.HtmlEncode(fullName.Trim());
        var safeEmail = WebUtility.HtmlEncode(email);

        var sb = new StringBuilder();
        sb.Append("""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111">
              <h2 style="margin:0 0 8px 0">Employee profile updated</h2>
        """);
        sb.Append($"<p style=\"margin:0 0 16px 0\">Hi {name},</p>");
        sb.Append("<p style=\"margin:0 0 16px 0\">Employees user is updated successfully.</p>");
        sb.Append($"<p style=\"margin:0 0 16px 0\"><b>Account:</b> {safeEmail}</p>");
        sb.Append("<hr style=\"border:none;border-top:1px solid #eee;margin:16px 0\"/>");
        sb.Append("<p style=\"margin:0;color:#666;font-size:12px\">If you did not expect this change, contact your administrator.</p>");
        sb.Append("</div>");

        return sb.ToString();
    }
}
