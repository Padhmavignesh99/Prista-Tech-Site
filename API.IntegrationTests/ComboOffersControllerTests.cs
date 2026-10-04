using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using API.Controllers;
using API.Data;
using API.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace API.IntegrationTests;

public sealed class ComboOffersControllerTests
{
    [Fact]
    public void Upsert_request_uses_property_validation_instead_of_record_metadata()
    {
        var request = new ComboOfferUpsertRequest
        {
            HardwareProductId = 1,
            SoftwarePlanId = 2,
            HardwarePrice = 400m,
            SoftwarePrice = 300m,
            DiscountPercent = null,
            OfferStartUtc = DateTime.UtcNow,
            OfferEndUtc = DateTime.UtcNow.AddDays(1),
            IsActive = true
        };
        var results = new List<ValidationResult>();

        Assert.True(Validator.TryValidateObject(request, new ValidationContext(request), results, true));
        Assert.Empty(results);
        Assert.Null(typeof(ComboOfferUpsertRequest).GetProperty("EqualityContract",
            System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic));
    }

    [Fact]
    public async Task Public_list_returns_only_offers_inside_their_active_window()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"combo-offers-{Guid.NewGuid():N}").Options);
        var now = DateTime.UtcNow;
        db.Products.AddRange(
            Product(1, "Live hardware", false),
            Product(2, "Expired hardware", false),
            Product(3, "Scheduled hardware", false),
            Product(10, "Software", true));
        db.ProductPlans.Add(new ProductPlan
        {
            ProductPlanId = 20, ProductId = 10, PlanType = "Individual", DurationInMonths = 6,
            Price = 300m, IsActive = true
        });
        db.ComboOffers.AddRange(
            Offer(1, 1, now.AddHours(-1), now.AddHours(1)),
            Offer(2, 2, now.AddHours(-2), now.AddHours(-1)),
            Offer(3, 3, now.AddHours(1), now.AddHours(2)));
        await db.SaveChangesAsync();

        var controller = new ComboOffersController(db)
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() }
        };
        var response = Assert.IsType<OkObjectResult>(await controller.Get(null, null, CancellationToken.None));
        var json = JsonSerializer.Serialize(response.Value);

        Assert.Contains("Live hardware", json);
        Assert.DoesNotContain("Expired hardware", json);
        Assert.DoesNotContain("Scheduled hardware", json);
    }

    private static Product Product(int id, string title, bool isApp) => new()
    {
        ProductId = id, Title = title, IsApp = isApp, IsActive = true,
        Whatisit = title, KeyFeatures = title, Whereisused = title
    };

    private static ComboOffer Offer(int id, int hardwareId, DateTime start, DateTime end) => new()
    {
        Id = id, HardwareProductId = hardwareId, SoftwarePlanId = 20,
        HardwarePrice = 400m, SoftwarePrice = 300m, OfferStartUtc = start, OfferEndUtc = end, IsActive = true
    };
}
