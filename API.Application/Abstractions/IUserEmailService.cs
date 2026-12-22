namespace API.Services;

public interface IUserEmailService
{
    void QueueWelcomeEmail(string toEmail, string? fullName = null);
    void QueuePasswordResetEmail(string toEmail, string resetLink, string? fullName = null);
    void QueuePasswordResetSuccessEmail(string toEmail, string? fullName = null);
    void QueueFactorChangeNotice(string toEmail, bool enabled);
    void QueueTwoFactorCodeEmail(string toEmail, string code, string? fullName = null);
    void QueueEmployeeCreatedEmail(string toEmail, string? fullName = null);
    void QueueEmployeeUpdatedEmail(string toEmail, string? fullName = null);
    void QueueGroupInviteEmail(string toEmail, string groupName, string? invitedBy = null);
    void QueueAccountBlockedEmail(string toEmail, string? fullName = null, string? reason = null);
    void QueueAccountUnblockedEmail(string toEmail, string? fullName = null);
    void QueueAccountDeactivatedEmail(string toEmail, string? fullName = null, string? reason = null);
    void QueueAccountDeletionScheduledEmail(string toEmail, string? fullName = null, string? reason = null, DateTime? deleteScheduledAtUtc = null);
}
