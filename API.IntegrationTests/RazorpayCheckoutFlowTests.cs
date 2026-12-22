using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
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
            .Returns(async (HttpRequestMessage request, CancellationToken token) =>
            {
                if (request.Method == HttpMethod.Post)
                {
                    var payload = await request.Content!.ReadFromJsonAsync<JsonElement>(token);
                    return new HttpResponseMessage(HttpStatusCode.OK) { Content = JsonContent.Create(new
                    {
                        id = providerOrderId, amount = 355000, currency = "INR", status = "created",
                        receipt = payload.GetProperty("receipt").GetString()
                    }) };
                }
                Assert.Equal("https://api.razorpay.com/v1/payments/" + providerPaymentId, request.RequestUri!.AbsoluteUri);
                return new HttpResponseMessage(HttpStatusCode.OK) { Content = JsonContent.Create(new
                {
                    id = providerPaymentId, order_id = providerOrderId, amount = 355000, currency = "INR",
                    status = "captured", captured = true, amount_refunded = 0
                }) };
            });
        var clientFactory = new Mock<IHttpClientFactory>();
        clientFactory.Setup(factory => factory.CreateClient("SecureGateway")).Returns(() => new HttpClient(handler.Object, false));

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

    private const string TestOrder = "order_test123";
    private const string TestPayment = "pay_test123";
    private const string TestSecret = "fixture-only";
    private const string HookSecret = "synthetic-webhook";

    private static async Task<AppDbContext> Database()
    {
        var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(o => o.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);
        db.Orders.Add(new Order { Id = 1, UserId = 42, TotalAmount = 10, Status = OrderStatus.Pending,
            PaymentStatus = PaymentStatus.Unpaid, RazorpayOrderId = TestOrder });
        await db.SaveChangesAsync();
        return db;
    }

    private static PaymentsController Controller(AppDbContext db, IHttpClientFactory clients, RazorpayOptions? options = null)
    {
        var controller = new PaymentsController(db, clients, Options.Create(options ?? new RazorpayOptions
        {
            KeyId = "rzp_test_fixture", KeySecret = TestSecret, WebhookSecret = HookSecret
        }), new BackgroundTaskQueue(), NullLogger<PaymentsController>.Instance);
        controller.ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, "42")], "test"))
        } };
        return controller;
    }

    private static string Sign(string secret, byte[] data) =>
        Convert.ToHexStringLower(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), data));

    private static VerifyPaymentRequest Checkout() => new()
    {
        OrderId = 1, RazorpayOrderId = TestOrder, RazorpayPaymentId = TestPayment,
        RazorpaySignature = Sign(TestSecret, Encoding.UTF8.GetBytes($"{TestOrder}|{TestPayment}"))
    };

    private static object Payment(string state = "captured", int amount = 1000, string currency = "INR", string orderId = TestOrder, int refunded = 0)
        => new { id = TestPayment, order_id = orderId, status = state, captured = state == "captured", amount, currency, amount_refunded = refunded };

    [Theory]
    [InlineData("authorized", 1000, "INR", TestOrder, 0)]
    [InlineData("captured", 999, "INR", TestOrder, 0)]
    [InlineData("captured", 1000, "USD", TestOrder, 0)]
    [InlineData("captured", 1000, "INR", "order_foreign", 0)]
    [InlineData("captured", 1000, "INR", TestOrder, 100)]
    public async Task Valid_signature_cannot_fulfill_an_unconfirmed_or_mismatched_payment(
        string status, int amount, string currency, string orderId, int refunded)
    {
        await using var db = await Database();
        var handler = new Mock<HttpMessageHandler>();
        handler.Protected().Setup<Task<HttpResponseMessage>>("SendAsync", ItExpr.IsAny<HttpRequestMessage>(), ItExpr.IsAny<CancellationToken>())
            .ReturnsAsync(() => new HttpResponseMessage(HttpStatusCode.OK) { Content = JsonContent.Create(Payment(status, amount, currency, orderId, refunded)) });
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(f => f.CreateClient("SecureGateway")).Returns(() => new HttpClient(handler.Object, false));
        var response = await Controller(db, factory.Object).VerifyPayment(Checkout());
        Assert.True(response is BadRequestObjectResult or ConflictObjectResult);
        Assert.Equal(PaymentStatus.Unpaid, (await db.Orders.SingleAsync()).PaymentStatus);
        Assert.Empty(db.OutboxMessages);
        Assert.Empty(db.Subscriptions);
    }

    [Fact]
    public async Task Invalid_signature_foreign_order_and_closed_order_cannot_dispatch_or_change_payment_state()
    {
        await using var db = await Database();
        var controller = Controller(db, new Mock<IHttpClientFactory>(MockBehavior.Strict).Object);
        var request = Checkout();
        request.RazorpaySignature = "wrong";
        Assert.IsType<BadRequestObjectResult>(await controller.VerifyPayment(request));
        var order = await db.Orders.SingleAsync();
        order.UserId = 43;
        await db.SaveChangesAsync();
        Assert.IsType<ForbidResult>(await controller.VerifyPayment(Checkout()));
        order.UserId = 42;
        order.Status = OrderStatus.Cancelled;
        await db.SaveChangesAsync();
        Assert.IsType<ConflictObjectResult>(await controller.VerifyPayment(Checkout()));
        Assert.Equal(PaymentStatus.Unpaid, order.PaymentStatus);
        Assert.Empty(db.OutboxMessages);
    }

    [Fact]
    public async Task Webhook_rejects_invalid_proofs_and_confirms_once_across_delivery_and_checkout_replays()
    {
        await using var db = await Database();
        var controller = Controller(db, new Mock<IHttpClientFactory>(MockBehavior.Strict).Object);
        Task<IActionResult> Deliver(object entity, bool signed = true)
        {
            var body = JsonSerializer.SerializeToUtf8Bytes(new { @event = "payment.captured", payload = new { payment = new { entity } } });
            controller.Request.Body = new MemoryStream(body);
            controller.Request.Headers["X-Razorpay-Signature"] = signed ? Sign(HookSecret, body) : "bad";
            return controller.RazorpayWebhook();
        }
        Assert.IsType<UnauthorizedResult>(await Deliver(Payment(), false));
        Assert.IsType<BadRequestObjectResult>(await Deliver(Payment(currency: "USD")));
        Assert.IsType<BadRequestObjectResult>(await Deliver(Payment(amount: 999)));
        Assert.Empty(db.OutboxMessages);
        Assert.Empty(db.WebhookReceipts);
        Assert.Empty(db.ChangeTracker.Entries<WebhookReceipt>());
        Assert.IsType<OkObjectResult>(await Deliver(Payment()));
        Assert.IsType<OkResult>(await Deliver(Payment()));
        Assert.IsType<OkObjectResult>(await controller.VerifyPayment(Checkout()));
        var invalidReplay = Checkout();
        invalidReplay.RazorpaySignature = "wrong";
        Assert.IsType<BadRequestObjectResult>(await controller.VerifyPayment(invalidReplay));
        Assert.Single(db.WebhookReceipts);
        Assert.Single(db.PaymentTransactions);
        Assert.Single(db.OutboxMessages);
        Assert.Equal(PaymentStatus.Paid, (await db.Orders.SingleAsync()).PaymentStatus);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Checkout_does_not_bind_a_new_reference_after_ownership_change_or_invalid_provider_response(bool changeOwner)
    {
        await using var db = await Database();
        var order = await db.Orders.SingleAsync();
        order.RazorpayOrderId = null;
        await db.SaveChangesAsync();
        var handler = new Mock<HttpMessageHandler>();
        handler.Protected().Setup<Task<HttpResponseMessage>>("SendAsync", ItExpr.IsAny<HttpRequestMessage>(), ItExpr.IsAny<CancellationToken>())
            .Returns(async (HttpRequestMessage request, CancellationToken token) =>
            {
                var payload = await request.Content!.ReadFromJsonAsync<JsonElement>(token);
                if (changeOwner)
                {
                    order.UserId = 43;
                    await db.SaveChangesAsync(token);
                    order.UserId = 42; // Retain the stale view until the controller reloads the order.
                }
                return new HttpResponseMessage(HttpStatusCode.OK) { Content = JsonContent.Create(new
                {
                    id = TestOrder, amount = changeOwner ? 1000 : 999, currency = "INR", status = "created",
                    receipt = payload.GetProperty("receipt").GetString()
                }) };
            });
        var clients = new Mock<IHttpClientFactory>();
        clients.Setup(f => f.CreateClient("SecureGateway")).Returns(() => new HttpClient(handler.Object, false));
        var result = await Controller(db, clients.Object).CreateRazorpayOrder(new CreateRazorpayOrderRequest { OrderId = 1 }, default);
        if (changeOwner) Assert.IsType<ForbidResult>(result);
        else Assert.Equal(502, Assert.IsType<ObjectResult>(result).StatusCode);
        Assert.Null((await db.Orders.AsNoTracking().SingleAsync()).RazorpayOrderId);
        Assert.Empty(db.PaymentAttempts);
        Assert.Empty(db.PaymentTransactions);
    }

    [Theory]
    [InlineData("processed", TestPayment, 1000, 200)]
    [InlineData("pending", TestPayment, 1000, 200)]
    [InlineData(null, TestPayment, 1000, 502)]
    [InlineData("processed", "pay_foreign", 1000, 502)]
    [InlineData("processed", TestPayment, 900, 502)]
    [InlineData("unavailable", TestPayment, 1000, 502)]
    public async Task Refund_reserves_the_balance_and_only_accepts_matching_provider_proof(
        string? status, string paymentId, int amount, int expected)
    {
        await using var db = await Database();
        var order = await db.Orders.SingleAsync();
        order.PaymentStatus = PaymentStatus.Paid;
        order.RazorpayPaymentId = TestPayment;
        await db.SaveChangesAsync();
        var handler = new Mock<HttpMessageHandler>();
        handler.Protected().Setup<Task<HttpResponseMessage>>("SendAsync", ItExpr.IsAny<HttpRequestMessage>(), ItExpr.IsAny<CancellationToken>())
            .Returns(async (HttpRequestMessage request, CancellationToken token) =>
            {
                Assert.Equal("https://api.razorpay.com/v1/payments/" + TestPayment + "/refund", request.RequestUri!.AbsoluteUri);
                Assert.Equal("processing", (await db.CommerceRefunds.AsNoTracking().SingleAsync(token)).Status);
                Assert.DoesNotContain("internal-only", await request.Content!.ReadAsStringAsync(token));
                if (status == "unavailable") return new HttpResponseMessage(HttpStatusCode.BadGateway);
                return new HttpResponseMessage(HttpStatusCode.OK) { Content = JsonContent.Create(new
                {
                    id = "rfnd_fixture", amount, currency = "INR", payment_id = paymentId, status
                }) };
            });
        var clients = new Mock<IHttpClientFactory>();
        clients.Setup(f => f.CreateClient("SecureGateway")).Returns(() => new HttpClient(handler.Object, false));
        var controller = new RefundsV2Controller(db, clients.Object,
            Options.Create(new RazorpayOptions { KeyId = "rzp_test_fixture", KeySecret = TestSecret }))
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() }
        };
        var refund = new CreateRefundRequest { Amount = 10.001m, Reason = "internal-only" };
        Assert.IsType<BadRequestObjectResult>((await controller.Create(1, refund, default)).Result);
        refund.Amount = 10;
        var result = await controller.Create(1, refund, default);
        Assert.Equal(expected, Assert.IsAssignableFrom<ObjectResult>(result.Result).StatusCode);
        Assert.IsType<ConflictObjectResult>((await controller.Create(1, refund, default)).Result);
        clients.Verify(f => f.CreateClient("SecureGateway"), Times.Once);
        Assert.Equal(expected == 200 ? status : "processing", (await db.CommerceRefunds.SingleAsync()).Status);
        Assert.Equal(expected == 200 ? 1 : 0, await db.OutboxMessages.CountAsync());
    }

    [LocalRefundFact]
    public async Task SqlServer_reserves_a_refund_while_the_gateway_is_still_processing_it()
    {
        var name = "PristaRefundTest_" + Guid.NewGuid().ToString("N");
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer($@"Server=(localdb)\MSSQLLocalDB;Database={name};Integrated Security=true;Pooling=false;Encrypt=false")
            .Options;
        await using var first = new AppDbContext(options);
        Assert.True(await first.Database.EnsureCreatedAsync());
        try
        {
            var order = new Order { UserId = 1, TotalAmount = 10, Status = OrderStatus.Confirmed,
                PaymentStatus = PaymentStatus.Paid, RazorpayOrderId = TestOrder, RazorpayPaymentId = TestPayment };
            first.Orders.Add(order);
            await first.SaveChangesAsync();
            var keys = Options.Create(new RazorpayOptions { KeyId = "rzp_test_fixture", KeySecret = TestSecret });
            var refund = new CreateRefundRequest { Amount = 6, Reason = "fixture" };
            var handler = new Mock<HttpMessageHandler>();
            handler.Protected().Setup<Task<HttpResponseMessage>>("SendAsync", ItExpr.IsAny<HttpRequestMessage>(), ItExpr.IsAny<CancellationToken>())
                .Returns(async (HttpRequestMessage request, CancellationToken token) =>
                {
                    await using var second = new AppDbContext(options);
                    var concurrent = new RefundsV2Controller(second, new Mock<IHttpClientFactory>(MockBehavior.Strict).Object, keys);
                    Assert.IsType<ConflictObjectResult>((await concurrent.Create(order.Id, refund, token)).Result);
                    return new HttpResponseMessage(HttpStatusCode.OK) { Content = JsonContent.Create(new
                    {
                        id = "rfnd_fixture", amount = 600, currency = "INR", payment_id = TestPayment, status = "processed"
                    }) };
                });
            var clients = new Mock<IHttpClientFactory>();
            clients.Setup(f => f.CreateClient("SecureGateway")).Returns(() => new HttpClient(handler.Object, false));
            var controller = new RefundsV2Controller(first, clients.Object, keys)
            {
                ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() }
            };
            Assert.IsType<OkObjectResult>((await controller.Create(order.Id, refund, default)).Result);
            Assert.Equal(6m, await first.CommerceRefunds.SumAsync(r => r.Amount));
            Assert.Equal("processed", (await first.CommerceRefunds.AsNoTracking().SingleAsync()).Status);
        }
        finally { await first.Database.EnsureDeletedAsync(); }
    }

    [SandboxOrderFact]
    public async Task Test_gateway_creates_and_reads_back_one_unpaid_synthetic_order()
    {
        var config = new ConfigurationBuilder().AddUserSecrets(typeof(PaymentsController).Assembly, optional: true)
            .AddEnvironmentVariables().Build();
        var options = config.GetSection("Razorpay").Get<RazorpayOptions>();
        Assert.True(options?.KeyId.StartsWith("rzp_test_", StringComparison.Ordinal) == true &&
            !string.IsNullOrWhiteSpace(options.KeySecret), "Only a Razorpay test account is permitted.");
        await using var db = await Database();
        var order = await db.Orders.SingleAsync();
        order.RazorpayOrderId = null;
        await db.SaveChangesAsync();
        var clients = new ServiceCollection();
        clients.AddHttpClient("SecureGateway").ConfigurePrimaryHttpMessageHandler(() =>
            new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false });
        using var services = clients.BuildServiceProvider();
        var factory = services.GetRequiredService<IHttpClientFactory>();
        var controller = Controller(db, factory, options);
        var request = new CreateRazorpayOrderRequest { OrderId = 1 };
        Assert.IsType<OkObjectResult>(await controller.CreateRazorpayOrder(request, default));
        Assert.IsType<OkObjectResult>(await controller.CreateRazorpayOrder(request, default));
        Assert.Single(db.PaymentAttempts);
        Assert.Equal(PaymentStatus.Unpaid, order.PaymentStatus);
        using var client = factory.CreateClient("SecureGateway");
        client.DefaultRequestHeaders.Authorization = new("Basic",
            Convert.ToBase64String(Encoding.UTF8.GetBytes($"{options!.KeyId}:{options.KeySecret}")));
        using var read = await client.GetAsync("https://api.razorpay.com/v1/orders/" + order.RazorpayOrderId);
        Assert.True(read.IsSuccessStatusCode, $"Provider read returned HTTP {(int)read.StatusCode}.");
        var result = await read.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(result.GetProperty("id").GetString() == order.RazorpayOrderId);
        Assert.Equal(1000, result.GetProperty("amount").GetInt32());
        Assert.Equal(0, result.GetProperty("amount_paid").GetInt32());
        Assert.Equal("INR", result.GetProperty("currency").GetString());
        Assert.Equal("created", result.GetProperty("status").GetString());
    }
}

public sealed class LocalRefundFactAttribute : FactAttribute
{
    public LocalRefundFactAttribute()
    {
        if (Environment.GetEnvironmentVariable("PRISTA_TEST_LOCALDB_REFUNDS") != "1")
            Skip = "Opt in to use a disposable SQL Server LocalDB database.";
    }
}

public sealed class SandboxOrderFactAttribute : FactAttribute
{
    public SandboxOrderFactAttribute()
    {
        if (Environment.GetEnvironmentVariable("PRISTA_TEST_RAZORPAY") != "1")
            Skip = "Opt in to create one unpaid synthetic Razorpay test-mode order.";
    }
}
