using System.Net;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using API.Controllers;
using API.Data;
using API.DTOs;
using API.Models;
using API.Security;
using API.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.DependencyInjection;
using Moq;
using Moq.Protected;
using Xunit;

namespace API.IntegrationTests;

public sealed class RazorpayCheckoutFlowTests
{
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Razorpay_order_and_valid_signature_confirm_the_paid_order(bool mixedSoftwarePlans)
    {
        const string keySecret = "test-secret-used-only-by-this-test";
        const string providerOrderId = "order_checkout_test_123";
        const string providerPaymentId = "pay_checkout_test_123";

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"razorpay-checkout-{Guid.NewGuid():N}")
            .ConfigureWarnings(warnings => warnings.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        await using var db = new AppDbContext(options);
        var order = new Order
        {
            UserId = 42,
            User = new TenantUser { UserId = 42, UserName = "buyer@example.test", FirstName = "Buyer", DisplayName = "Buyer" },
            ShippingAddress = "Chennai - 600030",
            SubtotalAmount = 3000m,
            ShippingPrice = 10m,
            TotalAmount = 3550m,
            Status = OrderStatus.Pending,
            PaymentStatus = PaymentStatus.Unpaid
        };
        db.Orders.Add(order);
        if (mixedSoftwarePlans)
        {
            var product = new Product
            {
                ProductId = 5, Title = "Maintenance", IsApp = true, IsActive = true,
                Whatisit = "Maintenance", KeyFeatures = "Maintenance", Whereisused = "Industry",
                ProductCategory = new ProductCategory { Title = "Software", Type = "Software" }
            };
            db.Products.Add(product);
            db.ProductPlans.AddRange(
                new ProductPlan { ProductPlanId = 1, ProductId = 5, PlanType = "Individual", DurationInMonths = 3, Price = 300, NoOfLicensesAssigned = 1 },
                new ProductPlan { ProductPlanId = 2, ProductId = 5, PlanType = "Group", DurationInMonths = 3, Price = 3000, NoOfLicensesAssigned = 10 });
            order.Items.AddRange([
                new OrderItem { ProductId = 5, ProductPlanId = 1, PlanType = "Individual Plan", UnitPrice = 300, Quantity = 1 },
                new OrderItem { ProductId = 5, ProductPlanId = 2, PlanType = "Group Plan", UnitPrice = 3000, Quantity = 1 }
            ]);
        }
        await db.SaveChangesAsync();

        var handler = new Mock<HttpMessageHandler>();
        handler.Protected()
            .Setup<Task<HttpResponseMessage>>("SendAsync", ItExpr.IsAny<HttpRequestMessage>(), ItExpr.IsAny<CancellationToken>())
            .ReturnsAsync(new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent($"{{\"id\":\"{providerOrderId}\"}}", Encoding.UTF8, "application/json")
            });
        var clientFactory = new Mock<IHttpClientFactory>();
        clientFactory.Setup(factory => factory.CreateClient(It.IsAny<string>())).Returns(new HttpClient(handler.Object));

        var queue = new BackgroundTaskQueue();
        var controller = new PaymentsController(
            db,
            clientFactory.Object,
            Options.Create(new RazorpayOptions { KeyId = "rzp_test_checkout", KeySecret = keySecret }),
            queue,
            NullLogger<PaymentsController>.Instance)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(
                        [new Claim(ClaimTypes.NameIdentifier, order.UserId.ToString())], "Test"))
                }
            }
        };

        var createResult = await controller.CreateRazorpayOrder(
            new CreateRazorpayOrderRequest { OrderId = order.Id }, CancellationToken.None);
        Assert.IsType<OkObjectResult>(createResult);
        Assert.Equal(providerOrderId, order.RazorpayOrderId);

        var signature = Convert.ToHexStringLower(HMACSHA256.HashData(
            Encoding.UTF8.GetBytes(keySecret),
            Encoding.UTF8.GetBytes($"{providerOrderId}|{providerPaymentId}")));
        var verifyResult = await controller.VerifyPayment(new VerifyPaymentRequest
        {
            OrderId = order.Id,
            RazorpayOrderId = providerOrderId,
            RazorpayPaymentId = providerPaymentId,
            RazorpaySignature = signature
        });

        Assert.IsType<OkObjectResult>(verifyResult);
        Assert.Equal(PaymentStatus.Paid, order.PaymentStatus);
        Assert.Equal(OrderStatus.Confirmed, order.Status);
        Assert.Equal(providerPaymentId, order.RazorpayPaymentId);
        var transaction = await db.PaymentTransactions.SingleAsync(item => item.OrderId == order.Id);
        Assert.Equal(PaymentStatus.Paid, transaction.Status);
        Assert.Equal(providerPaymentId, transaction.ProviderPaymentId);
        var attempt = await db.PaymentAttempts.SingleAsync(item => item.OrderId == order.Id);
        Assert.Equal("captured", attempt.Status);
        Assert.Equal(providerPaymentId, attempt.ProviderPaymentId);
        if (mixedSoftwarePlans)
        {
            var subscriptions = await db.Subscriptions.OrderBy(x => x.ProductPlanId).ToListAsync();
            Assert.Equal(2, subscriptions.Count);
            var individual = subscriptions[0];
            var group = subscriptions[1];
            Assert.Equal("Individual Plan", individual.PlanType);
            Assert.Equal("Group Plan", group.PlanType);
            Assert.Equal(individual.StartOn, group.StartOn);
            Assert.True(group.StartOn <= DateTime.UtcNow);
            Assert.Equal(group.StartOn.AddMonths(3), group.ExpiredOn);
            Assert.Equal(10, group.NoOfLicenses);
        }

        var sender = new Mock<IEmailSender>();
        sender.Setup(x => x.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        using var services = new ServiceCollection()
            .AddSingleton<IOrderEmailService>(new OrderEmailService(db, sender.Object, NullLogger<OrderEmailService>.Instance))
            .BuildServiceProvider();
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        var queuedEmail = await queue.DequeueAsync(timeout.Token);
        await queuedEmail(services, timeout.Token);
        sender.Verify(x => x.SendAsync(It.Is<EmailMessage>(email =>
            email.ToEmail == "buyer@example.test" && email.Subject == $"Order #{order.Id} confirmed"),
            It.IsAny<CancellationToken>()), Times.Once);
        Assert.NotNull(order.OrderConfirmationEmailSentAtUtc);
    }
}
