using API.Data;
using API.Models;
using API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public sealed class EmailDeliveryTests
{
    [Fact]
    public async Task Missing_smtp_configuration_keeps_order_pending_and_allows_retry()
    {
        await using var db = CreateDb();
        var order = new Order
        {
            User = new TenantUser { UserName = "customer@example.test", FirstName = "Alice", DisplayName = "Alice" },
            PaymentStatus = PaymentStatus.Paid, Status = OrderStatus.Confirmed
        };
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        var smtp = new SmtpEmailSender(Microsoft.Extensions.Options.Options.Create(new EmailSettingsOptions()),
            NullLogger<SmtpEmailSender>.Instance);
        var service = new OrderEmailService(db, smtp, NullLogger<OrderEmailService>.Instance);
        var result = await service.SendOrderConfirmationIfNeededAsync(order.Id);
        Assert.False(result.Sent);
        Assert.Equal("email_not_configured", result.Reason);
        Assert.Null(order.OrderConfirmationEmailSentAtUtc);
        var sender = new Mock<IEmailSender>();
        sender.Setup(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        var configured = new OrderEmailService(db, sender.Object, NullLogger<OrderEmailService>.Instance);
        Assert.True((await configured.SendOrderConfirmationIfNeededAsync(order.Id)).Sent);
    }

    [Fact]
    public async Task Shutdown_cancellation_is_not_reported_as_an_smtp_error()
    {
        await using var db = CreateDb();
        var order = new Order
        {
            User = new TenantUser { UserName = "customer@example.test", FirstName = "Alice", DisplayName = "Alice" },
            PaymentStatus = PaymentStatus.Paid, Status = OrderStatus.Confirmed
        };
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        using var cancellation = new CancellationTokenSource();
        var sender = new Mock<IEmailSender>();
        sender.Setup(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()))
            .Returns<EmailMessage, CancellationToken>((_, token) =>
            {
                cancellation.Cancel();
                return Task.FromCanceled(token);
            });
        var service = new OrderEmailService(db, sender.Object, NullLogger<OrderEmailService>.Instance);
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => service.SendOrderConfirmationIfNeededAsync(order.Id, cancellation.Token));
        Assert.Null(order.OrderConfirmationEmailSentAtUtc);
    }

    private static AppDbContext CreateDb() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase(Guid.NewGuid().ToString())
        .ConfigureWarnings(x => x.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);

    [Fact]
    public async Task Welcome_email_survives_a_lost_queue_and_failed_send_then_is_marked_sent_once()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(x => x.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options;
        await using var db = new AppDbContext(options);
        var service = new UserEmailService(new BackgroundTaskQueue(), db);
        service.QueueWelcomeEmail(" customer@example.test ", " Alice <Smith> ");
        var pending = await db.OutboxMessages.SingleAsync();
        var sender = new Mock<IEmailSender>();
        sender.Setup(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new IOException("Temporary outage"));
        var recovery = new EmailRecoveryService(db, sender.Object, NullLogger<EmailRecoveryService>.Instance);
        await recovery.SendWelcomeAsync(pending.Id, default);
        Assert.Null(pending.ProcessedAtUtc);
        Assert.Equal(1, pending.AttemptCount);
        Assert.Equal(nameof(IOException), pending.LastError);
        Assert.DoesNotContain("Temporary outage", pending.LastError);

        sender.Setup(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        // Use a fresh context to simulate a restart rather than running the queued delegate.
        await using var restartedDb = new AppDbContext(options);
        var restartedRecovery = new EmailRecoveryService(restartedDb, sender.Object, NullLogger<EmailRecoveryService>.Instance);
        await restartedRecovery.SendWelcomeAsync(pending.Id, default);
        await restartedRecovery.SendWelcomeAsync(pending.Id, default);
        var sent = await restartedDb.OutboxMessages.SingleAsync();
        Assert.NotNull(sent.ProcessedAtUtc);
        Assert.Null(sent.LastError);
        Assert.Equal(2, sent.AttemptCount);
        sender.Verify(x => x.SendAsync(It.Is<EmailMessage>(m =>
            m.ToEmail == "customer@example.test" && m.HtmlBody.Contains("&lt;Smith&gt;")),
            It.IsAny<CancellationToken>()), Times.Exactly(2));
    }

    [Theory]
    [InlineData(OrderStatus.Confirmed)]
    [InlineData(OrderStatus.Shipped)]
    [InlineData(OrderStatus.Delivered)]
    public async Task Paid_order_email_can_be_retried_after_failure_without_resending_success(OrderStatus status)
    {
        await using var db = CreateDb();
        var user = new TenantUser { UserName = "customer@example.test", DisplayName = "Alice", FirstName = "Alice" };
        var order = new Order { User = user, PaymentStatus = PaymentStatus.Paid, Status = status };
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        var sender = new Mock<IEmailSender>();
        sender.Setup(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new IOException("Temporary outage"));
        var service = new OrderEmailService(db, sender.Object, NullLogger<OrderEmailService>.Instance);
        Assert.False((await service.SendOrderConfirmationIfNeededAsync(order.Id)).Sent);
        Assert.Null(order.OrderConfirmationEmailSentAtUtc);
        sender.Setup(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        Assert.True((await service.SendOrderConfirmationIfNeededAsync(order.Id)).Sent);
        Assert.Equal("already_sent", (await service.SendOrderConfirmationIfNeededAsync(order.Id)).Reason);
        sender.Verify(x => x.SendAsync(It.Is<EmailMessage>(m => m.ToEmail == user.UserName), It.IsAny<CancellationToken>()), Times.Exactly(2));
    }

    [Theory]
    [InlineData(PaymentStatus.Unpaid, OrderStatus.Pending)]
    [InlineData(PaymentStatus.Paid, OrderStatus.Cancelled)]
    [InlineData(PaymentStatus.Refunded, OrderStatus.Returned)]
    public async Task Ineligible_orders_do_not_send_confirmation(PaymentStatus payment, OrderStatus status)
    {
        await using var db = CreateDb();
        var order = new Order { PaymentStatus = payment, Status = status };
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        var sender = new Mock<IEmailSender>(MockBehavior.Strict);
        var service = new OrderEmailService(db, sender.Object, NullLogger<OrderEmailService>.Instance);
        Assert.False((await service.SendOrderConfirmationIfNeededAsync(order.Id)).Sent);
        sender.VerifyNoOtherCalls();
    }
}
