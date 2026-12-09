using API.Data;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public sealed class BackgroundWorkerLifecycleTests
{
    [Fact]
    public async Task Unconfigured_email_recovery_does_not_open_database_scopes()
    {
        var scopes = new Mock<IServiceScopeFactory>(MockBehavior.Strict);
        using var worker = new EmailRecoveryWorker(scopes.Object, Options.Create(new EmailSettingsOptions()),
            NullLogger<EmailRecoveryWorker>.Instance);
        await worker.StartAsync(default);
        await worker.ExecuteTask!.WaitAsync(TimeSpan.FromSeconds(5));
        scopes.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task Email_recovery_scope_disposal_during_shutdown_is_not_logged_as_failure()
    {
        var scopes = new Mock<IServiceScopeFactory>();
        var logger = new Mock<ILogger<EmailRecoveryWorker>>();
        using var worker = new EmailRecoveryWorker(scopes.Object, Options.Create(ConfiguredSettings()), logger.Object);
        scopes.Setup(x => x.CreateScope()).Returns(() =>
        {
            worker.Dispose();
            throw new ObjectDisposedException("IServiceProvider");
        });
        await worker.StartAsync(default);
        await worker.ExecuteTask!.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.True(worker.ExecuteTask.IsCompletedSuccessfully);
        logger.Verify(x => x.Log(LogLevel.Error, It.IsAny<EventId>(), It.IsAny<It.IsAnyType>(),
            It.IsAny<Exception?>(), It.IsAny<Func<It.IsAnyType, Exception?, string>>()), Times.Never);
    }

    [Fact]
    public async Task Configured_email_recovery_sends_pending_order_and_stops_cleanly()
    {
        var sender = new Mock<IEmailSender>();
        sender.Setup(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var databaseName = Guid.NewGuid().ToString();
        await using var services = new ServiceCollection()
            .AddDbContext<AppDbContext>(options => options.UseInMemoryDatabase(databaseName)
                .ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning)))
            .AddSingleton(sender.Object).AddLogging().AddScoped<IOrderEmailService, OrderEmailService>()
            .BuildServiceProvider();
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.Orders.Add(new Order
        {
            User = new TenantUser { UserName = "customer@example.test", FirstName = "Alice", DisplayName = "Alice" },
            PaymentStatus = PaymentStatus.Paid, Status = OrderStatus.Confirmed
        });
        await db.SaveChangesAsync();
        using var worker = new EmailRecoveryWorker(services.GetRequiredService<IServiceScopeFactory>(),
            Options.Create(ConfiguredSettings()), NullLogger<EmailRecoveryWorker>.Instance);
        await worker.StartAsync(default);
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        while (true)
        {
            await db.Entry(await db.Orders.SingleAsync(timeout.Token)).ReloadAsync(timeout.Token);
            if ((await db.Orders.SingleAsync(timeout.Token)).OrderConfirmationEmailSentAtUtc.HasValue) break;
            await Task.Delay(10, timeout.Token);
        }
        await worker.StopAsync(default);
        await worker.ExecuteTask!.WaitAsync(TimeSpan.FromSeconds(5));
        sender.Verify(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()), Times.Once);
        await db.Entry(await db.Orders.SingleAsync()).ReloadAsync();
        Assert.NotNull((await db.Orders.SingleAsync()).OrderConfirmationEmailSentAtUtc);
    }

    [Fact]
    public async Task Harness_timer_shutdown_cancellation_completes_successfully()
    {
        var scopes = new Mock<IServiceScopeFactory>(MockBehavior.Strict);
        using var provider = new LocalHarnessRuntimeProvider(Options.Create(new HarnessOptions()),
            Mock.Of<IWebHostEnvironment>(), NullLogger<LocalHarnessRuntimeProvider>.Instance,
            new HarnessStateStore(scopes.Object));
        using var cancellation = new CancellationTokenSource();
        // Invoke the loop directly so cancellation occurs after its timer starts,
        // even when BackgroundService schedules ExecuteAsync on a thread pool.
        var execute = typeof(LocalHarnessRuntimeProvider).GetMethod("ExecuteAsync",
            System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic)!;
        var task = (Task)execute.Invoke(provider, [cancellation.Token])!;
        cancellation.Cancel();
        await task.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.True(task.IsCompletedSuccessfully);
        scopes.VerifyNoOtherCalls();
    }

    private static EmailSettingsOptions ConfiguredSettings() => new()
    {
        SmtpServer = "smtp.example.test", From = "sender@example.test", Username = "sender", Password = "test"
    };
}
