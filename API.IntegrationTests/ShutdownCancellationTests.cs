using API.Data;
using API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public sealed class ShutdownCancellationTests
{
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Queue_shutdown_completes_without_logging_errors(bool runningWorkItem)
    {
        await using var services = new ServiceCollection().BuildServiceProvider();
        var queue = new BackgroundTaskQueue();
        var started = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        if (runningWorkItem)
            queue.Queue(async (_, token) =>
            {
                started.SetResult();
                await Task.Delay(Timeout.Infinite, token);
            });
        var logger = new Mock<ILogger<QueuedHostedService>>();
        using var worker = new QueuedHostedService(queue,
            services.GetRequiredService<IServiceScopeFactory>(), logger.Object);
        using var cancellation = new CancellationTokenSource();
        var task = Execute(worker, cancellation.Token);
        if (runningWorkItem) await started.Task.WaitAsync(TimeSpan.FromSeconds(5));
        cancellation.Cancel();
        await task.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.True(task.IsCompletedSuccessfully);
        VerifyNoErrors(logger);
    }

    [Fact]
    public async Task Cleanup_shutdown_during_interval_completes_without_logging_errors()
    {
        await using var services = new ServiceCollection()
            .AddDbContext<AppDbContext>(options => options.UseInMemoryDatabase(Guid.NewGuid().ToString()))
            .BuildServiceProvider();
        var logger = new Mock<ILogger<AccountDeletionCleanupService>>();
        using var worker = new AccountDeletionCleanupService(
            services.GetRequiredService<IServiceScopeFactory>(), logger.Object);
        using var cancellation = new CancellationTokenSource();
        // The in-memory query completes synchronously, reaching the interval delay.
        var task = Execute(worker, cancellation.Token);
        Assert.False(task.IsCompleted);
        cancellation.Cancel();
        await task.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.True(task.IsCompletedSuccessfully);
        VerifyNoErrors(logger);
    }

    [Fact]
    public async Task Cleanup_shutdown_during_database_work_completes_without_logging_errors()
    {
        using var cancellation = new CancellationTokenSource();
        var scopes = new Mock<IServiceScopeFactory>();
        scopes.Setup(x => x.CreateScope()).Returns(() =>
        {
            cancellation.Cancel();
            throw new OperationCanceledException(cancellation.Token);
        });
        var logger = new Mock<ILogger<AccountDeletionCleanupService>>();
        using var worker = new AccountDeletionCleanupService(scopes.Object, logger.Object);
        var task = Execute(worker, cancellation.Token);
        await task.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.True(task.IsCompletedSuccessfully);
        VerifyNoErrors(logger);
    }

    private static Task Execute(BackgroundService worker, CancellationToken token) =>
        (Task)worker.GetType().GetMethod("ExecuteAsync",
            System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic)!
            .Invoke(worker, [token])!;

    private static void VerifyNoErrors<T>(Mock<ILogger<T>> logger) =>
        logger.Verify(x => x.Log(LogLevel.Error, It.IsAny<EventId>(), It.IsAny<It.IsAnyType>(),
            It.IsAny<Exception?>(), It.IsAny<Func<It.IsAnyType, Exception?, string>>()), Times.Never);
}
