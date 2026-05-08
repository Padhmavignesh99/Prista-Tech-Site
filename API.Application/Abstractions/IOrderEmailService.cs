namespace API.Services;

public interface IOrderEmailService
{
    Task<OrderEmailSendResult> SendOrderConfirmationIfNeededAsync(int orderId, CancellationToken cancellationToken = default);
    Task<OrderEmailSendResult> SendOrderStatusEmailAsync(int orderId, CancellationToken cancellationToken = default);
}
