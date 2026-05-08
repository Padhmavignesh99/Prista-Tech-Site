namespace API.Services;

public interface IUserEmailService
{
    void QueueWelcomeEmail(string toEmail, string? fullName = null);
    void QueuePasswordResetEmail(string toEmail, string resetLink, string? fullName = null);
    void QueuePasswordResetSuccessEmail(string toEmail, string? fullName = null);
}
